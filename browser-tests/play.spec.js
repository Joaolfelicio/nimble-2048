import { expect, test } from '@playwright/test';

const board = [[2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const storageKey = 'nimble-2048';

async function loadGame(page, tiles = board) {
  await page.goto('/');
  await page.evaluate(({ tiles, storageKey }) => {
    localStorage.setItem(storageKey, JSON.stringify({
      version: 1,
      game: { board: tiles, score: 0, moves: 0, lastMove: null },
      best: 12,
      delay: 1500
    }));
  }, { tiles, storageKey });
  await page.reload();
}

const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
const moves = async page => (await saved(page)).game.moves;

test('manual turns, scoring, storage, and reset', async ({ page }) => {
  await loadGame(page);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#score')).toHaveText('4');
  await expect(page.locator('#last-move')).toHaveText('You · left');
  await page.getByRole('button', { name: 'Move right' }).click();
  const checkpoint = await saved(page);
  expect(checkpoint.game.moves).toBe(2);
  await page.reload();
  expect(await saved(page)).toEqual(checkpoint);
  await page.getByRole('button', { name: 'New game' }).click();
  const reset = await saved(page);
  expect(reset.game.moves).toBe(0);
  expect(reset.game.board.flat().filter(Boolean)).toHaveLength(2);
  expect(reset.best).toBe(12);
});

test('autoplay uses Nimble, pauses, steps once, changes pace, and hands back control', async ({ page }) => {
  await loadGame(page);
  const delay = page.getByLabel('Delay between moves');
  await page.getByRole('button', { name: 'Let Nimble play' }).click();
  await expect.poll(() => moves(page)).toBe(1);
  await expect(page.locator('#last-move')).toHaveText(/^Nimble/);
  await page.getByRole('button', { name: 'Pause Nimble' }).click();
  await expect(page.locator('#mode')).toHaveText('Paused');
  await page.getByRole('button', { name: 'Step once' }).click();
  await expect.poll(() => moves(page)).toBe(2);
  await expect(page.locator('#mode')).toHaveText('Paused');
  await delay.selectOption('200');
  await page.getByRole('button', { name: 'Resume Nimble' }).click();
  await expect.poll(() => moves(page)).toBeGreaterThanOrEqual(4);
  await page.getByRole('button', { name: 'Take over' }).click();
  await expect(page.locator('#mode')).toHaveText('Manual');
  const checkpoint = await saved(page);
  expect(checkpoint.delay).toBe(200);
  await page.reload();
  expect(await saved(page)).toEqual(checkpoint);
  await expect(page.getByRole('button', { name: 'Let Nimble play' })).toBeVisible();
});

test('a model error pauses play and leaves the board available', async ({ page }) => {
  await page.route('**/api/move', route => route.fulfill({
    status: 502, json: { error: 'Could not reach Ollama. Open Ollama and try again.' }
  }));
  await loadGame(page);
  await page.getByRole('button', { name: 'Let Nimble play' }).click();
  await expect(page.locator('#status')).toHaveText(/Could not reach Ollama/);
  expect(await moves(page)).toBe(0);
  await page.keyboard.press('ArrowLeft');
  expect(await moves(page)).toBe(1);
  await expect(page.locator('#mode')).toHaveText('Manual');
});

test('a pending turn keeps the last move visible, and reset aborts it', async ({ page }) => {
  await loadGame(page);
  await page.keyboard.press('ArrowLeft');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const arrived = Promise.withResolvers();
  await page.route('**/api/move', async route => {
    arrived.resolve();
    await gate;
    await route.fulfill({ json: { direction: 'right', source: 'nimble' } }).catch(() => {});
  });
  try {
    await page.getByRole('button', { name: 'Let Nimble play' }).click();
    await arrived.promise;
    await expect(page.locator('#mode')).toHaveText('Nimble thinking');
    await expect(page.locator('#last-move')).toHaveText('You · left');
    const failed = page.waitForEvent('requestfailed', request => request.url().endsWith('/api/move'));
    await page.getByRole('button', { name: 'New game' }).click();
    await failed;
    expect(await moves(page)).toBe(0);
    await expect(page.locator('#mode')).toHaveText('Manual');
  } finally {
    release();
  }
});

test('2048 milestone stays playable and a terminal board offers a reset', async ({ page }) => {
  await loadGame(page, [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#goal')).toHaveText(/You reached 2048/);
  await page.keyboard.press('ArrowDown');
  expect(await moves(page)).toBe(2);

  await loadGame(page, [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
  await expect(page.locator('#goal')).toHaveText(/No moves left/);
  await expect(page.getByRole('button', { name: 'Let Nimble play' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'New game' })).toBeEnabled();
});

test.describe('mobile play', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows swipe guidance and accepts a board swipe', async ({ page, context }) => {
    await loadGame(page);
    await expect(page.getByText('Arrow keys, WASD, or swipe.')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const area = await page.locator('#board').boundingBox();
    const client = await context.newCDPSession(page);
    const y = Math.round(area.y + area.height / 2);
    const right = Math.round(area.x + area.width * 0.75);
    const left = Math.round(area.x + area.width * 0.25);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: right, y }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: left, y }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('#last-move')).toHaveText('You · left');
  });
});
