import assert from 'node:assert/strict';
import test from 'node:test';
import { cases } from '../evals/boards.js';
import { rollout, seededRandom } from '../evals/run.js';
import { legalMoves, validBoard } from '../public/game.js';

test('tactical fixtures expose multiple legal choices and valid expected directions', () => {
  for (const { board, acceptable, name } of cases) {
    assert.equal(validBoard(board), true, name);
    const directions = legalMoves(board).map(option => option.direction);
    assert.ok(directions.length > 1, name);
    assert.ok(acceptable.length > 0 && acceptable.length <= directions.length, name);
    assert.ok(acceptable.every(direction => directions.includes(direction)), name);
  }
});

test('seeded rollouts are reproducible and enforce the turn budget', async () => {
  const makeRollout = () => {
    const random = seededRandom(124);
    return rollout({
      seed: 2048, limit: 10, choose: (_board, options) => ({
        direction: options[Math.floor(random() * options.length)].direction,
        source: 'nimble'
      })
    });
  };
  const first = await makeRollout();
  assert.deepEqual(await makeRollout(), first);
  assert.equal(first.turns, 10);
  assert.equal(first.decisions, 10);
  assert.equal(first.termination, 'turn limit');
});

test('rollouts fail visibly on illegal moves', async () => {
  await assert.rejects(rollout({
    seed: 2048, limit: 1, choose: () => ({ direction: 'invalid', source: 'nimble' })
  }), /illegal move/);
});
