import { DIRECTIONS, legalMoves, newGame, playTurn, validBoard } from './game.js';
import { createPlayer, PACES } from './player.js';

const storageKey = 'nimble-2048';
const board = document.querySelector('#board');
const pace = document.querySelector('#pace');
const status = document.querySelector('#status');
const lastMove = document.querySelector('#last-move');
const goal = document.querySelector('#goal');
const mode = document.querySelector('#mode');
const primary = document.querySelector('#start');
const step = document.querySelector('#step');
const takeover = document.querySelector('#takeover');
const directionButtons = [...document.querySelectorAll('[data-direction]')];

function readSave() {
  try {
    const save = JSON.parse(localStorage.getItem(storageKey));
    if (save?.version !== 1) return {};
    const { game, best, delay } = save;
    const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
    const move = game?.lastMove;
    const validMove = move === null ||
      (DIRECTIONS.includes(move?.direction) && ['you', 'nimble', 'forced'].includes(move?.source));
    return {
      game: validBoard(game?.board) && game.board.flat().some(Boolean) &&
        nonnegative(game.score) && nonnegative(game.moves) && validMove ? game : undefined,
      best: nonnegative(best) ? best : undefined,
      delay: PACES.includes(delay) ? delay : undefined
    };
  } catch {
    return {};
  }
}

const saved = readSave();
let game = saved.game ?? newGame();
let best = Math.max(saved.best ?? 0, game.score);
pace.value = saved.delay ?? 700;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, game, best, delay: Number(pace.value) }));
  } catch {
    // Play is still available when this browser blocks storage.
  }
}

const tiles = Array.from({ length: 16 }, () => {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.setAttribute('aria-hidden', 'true');
  board.append(tile);
  return tile;
});
const sources = { you: 'You', nimble: 'Nimble', forced: 'Only legal move' };
const sourceText = ({ source, direction }) => `${sources[source]} · ${direction}`;
const gameOver = () => legalMoves(game.board).length === 0;

function render() {
  const values = game.board.flat();
  const { mode: current, thinking, error } = player.state;
  const running = current === 'running';
  const over = gameOver();

  tiles.forEach((tile, index) => {
    const value = values[index];
    tile.textContent = value || '';
    tile.dataset.value = value;
    tile.toggleAttribute('data-large', value >= 1000);
    tile.toggleAttribute('data-goal', value >= 2048);
  });
  const rows = game.board.map(row => row.map(value => value || 'empty').join(', '));
  board.setAttribute('aria-label', 'Game board. ' + rows.map((row, index) => `Row ${index + 1}: ${row}.`).join(' '));
  document.querySelector('#score').textContent = game.score;
  document.querySelector('#best').textContent = best;
  let goalText = 'Slide and merge matching tiles to reach 2048.';
  const reachedGoal = Math.max(...values) >= 2048;
  if (over) goalText = reachedGoal ? 'You reached 2048. No moves left.' : 'No moves left. Start a new game.';
  else if (reachedGoal) goalText = 'You reached 2048. Keep merging!';
  if (goal.textContent !== goalText) goal.textContent = goalText;

  const modeText = thinking ? 'Nimble thinking' : running ? 'Nimble playing' :
    current === 'paused' ? 'Paused' : 'Manual';
  if (mode.textContent !== modeText) mode.textContent = modeText;
  mode.toggleAttribute('data-running', running);
  primary.firstChild.textContent = running ? 'Pause Nimble ' : current === 'paused' ? 'Resume Nimble ' : 'Let Nimble play ';
  primary.lastElementChild.textContent = running ? 'Ⅱ' : '▶';
  primary.disabled = over || (thinking && !running);
  step.disabled = over || running || thinking;
  takeover.disabled = current === 'manual';
  directionButtons.forEach(button => { button.disabled = over; });
  const moveText = game.lastMove ? sourceText(game.lastMove) : '';
  if (lastMove.textContent !== moveText) lastMove.textContent = moveText;
  if (status.textContent !== error) status.textContent = error;
}

function applyMove({ direction, source }) {
  const next = playTurn(game, direction, source);
  if (next === game) return;
  game = next;
  best = Math.max(best, game.score);
  save();
  if (gameOver() && player.state.mode !== 'manual') player.pause();
  render();
}

const player = createPlayer({
  delay: () => Number(pace.value),
  notify: render,
  async decide(signal) {
    const response = await fetch('/api/move', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board: game.board }),
      signal
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result;
  },
  commit: applyMove
});

function manualMove(direction) {
  if (gameOver()) return;
  if (player.state.mode !== 'manual') player.takeOver();
  applyMove({ direction, source: 'you' });
}

primary.addEventListener('click', () => {
  if (player.state.mode === 'running') player.pause();
  else player.start();
});
step.addEventListener('click', () => player.singleStep());
takeover.addEventListener('click', () => {
  player.takeOver();
  primary.focus();
});
pace.addEventListener('change', () => {
  player.changePace();
  save();
});
document.querySelector('#reset').addEventListener('click', () => {
  game = newGame();
  player.takeOver();
  save();
});
directionButtons.forEach(button => button.addEventListener('click', () => manualMove(button.dataset.direction)));

const keys = { ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left', ArrowDown: 'down', s: 'down', ArrowRight: 'right', d: 'right' };
document.addEventListener('keydown', event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (!Object.hasOwn(keys, key) || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('select, input, textarea, [contenteditable]')) return;
  event.preventDefault();
  manualMove(keys[key]);
});

let swipe;
board.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || !event.isPrimary) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  board.setPointerCapture(event.pointerId);
});
board.addEventListener('pointercancel', () => { swipe = undefined; });
board.addEventListener('pointerup', event => {
  if (swipe?.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  swipe = undefined;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  manualMove(direction);
});

save();
render();
