import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer } from '../public/player.js';

function setup(delay = () => 700) {
  const commits = [];
  const decisions = [];
  const player = createPlayer({
    delay,
    notify() {},
    decide(signal) {
      const { promise, resolve, reject } = Promise.withResolvers();
      decisions.push({ signal, resolve, reject });
      return promise;
    },
    commit(decision) { commits.push(decision); }
  });
  return { player, commits, decisions };
}

test('pause and takeover abort requests and discard even late successful results', async () => {
  const { player, commits, decisions } = setup();
  player.start();
  player.pause();
  player.start();
  player.takeOver();
  for (const request of decisions) {
    assert.equal(request.signal.aborted, true);
    request.resolve('left');
  }
  await Promise.resolve();
  assert.deepEqual(commits, []);
  assert.equal(player.state.mode, 'manual');
});

test('single-step applies exactly one move and stays paused', async () => {
  const { player, commits, decisions } = setup();
  player.singleStep();
  player.singleStep();
  assert.equal(decisions.length, 1);
  decisions[0].resolve('down');
  await Promise.resolve();
  assert.deepEqual(commits, ['down']);
  assert.deepEqual(player.state, { mode: 'paused', thinking: false, error: '' });
});

test('provider errors pause the game and allow retry', async () => {
  const { player, commits, decisions } = setup();
  player.start();
  decisions[0].reject(new Error('Ollama offline'));
  await Promise.resolve();
  assert.equal(player.state.mode, 'paused');
  assert.match(player.state.error, /offline/);
  player.singleStep();
  decisions[1].resolve('up');
  await Promise.resolve();
  assert.deepEqual(commits, ['up']);
  assert.equal(player.state.error, '');
});

test('changing delay replaces the scheduled timer and never overlaps turns', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let delay = 1500;
  const { player, decisions } = setup(() => delay);
  player.start();
  t.mock.timers.tick(2000);
  assert.equal(decisions.length, 1);
  decisions[0].resolve('left');
  await Promise.resolve();
  delay = 200;
  player.changePace();
  t.mock.timers.tick(199);
  assert.equal(decisions.length, 1);
  t.mock.timers.tick(1);
  assert.equal(decisions.length, 2);
  player.pause();
});
