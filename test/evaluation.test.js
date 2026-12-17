import assert from 'node:assert/strict';
import test from 'node:test';
import { cases } from '../evals/boards.js';
import { rollout, seededRandom } from '../evals/run.js';
import { variantRequest } from '../evals/prompts.js';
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

test('prompt variants preserve candidate directions and add the intended context', () => {
  const board = cases[0].board;
  const outcomes = Object.fromEntries(legalMoves(board).map(move => [move.direction, {
    boardAfterSlide: move.board, mergePoints: move.points
  }]));
  const body = JSON.stringify({
    state: { board, outcomes },
    questions: { move: { instructions: 'Choose a move.', criteria: outcomes } }
  });
  assert.equal(variantRequest(body, 'current'), body);
  const one = JSON.parse(variantRequest(body, 'one-shot'));
  const few = JSON.parse(variantRequest(body, 'few-shot'));
  const features = JSON.parse(variantRequest(body, 'board-features'));
  assert.equal(one.questions.move.instructions.match(/Example:/g).length, 1);
  assert.equal(few.questions.move.instructions.match(/Example:/g).length, 3);
  for (const result of [one, few, features]) {
    assert.deepEqual(result.questions.move.criteria, outcomes);
    assert.deepEqual(result.state.board, board);
  }
  assert.deepEqual(features.state.targetCorner, { row: 0, column: 0, largestAlreadyThere: true });
  assert.equal(features.state.outcomes.left.largestTile, 2048);
  assert.equal(features.state.outcomes.left.largestAtTargetCorner, true);
  assert.ok(features.state.outcomes.left.snakeAlignment > features.state.outcomes.right.snakeAlignment);
});
