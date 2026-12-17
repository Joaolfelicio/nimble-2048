import assert from 'node:assert/strict';
import test from 'node:test';
import { cases } from '../evals/boards.js';
import { evaluateMoves, expectimaxPolicy } from '../evals/expectimax.js';
import { rollout, seededRandom, summarizeFullGames } from '../evals/run.js';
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
  const researched = JSON.parse(variantRequest(body, 'researched-strategy'));
  assert.match(researched.questions.move.instructions, /neighboring tiles of equal or similar value/);
  for (const result of [one, few, features, researched]) {
    assert.deepEqual(result.questions.move.criteria, outcomes);
    assert.deepEqual(result.state.board, board);
  }
  assert.deepEqual(features.state.targetCorner, { row: 0, column: 0, largestAlreadyThere: true });
  assert.equal(features.state.outcomes.left.largestTile, 2048);
  assert.equal(features.state.outcomes.left.largestAtTargetCorner, true);
  assert.ok(features.state.outcomes.left.snakeAlignment > features.state.outcomes.right.snakeAlignment);
});

test('full play stops on the move that creates 2048', async () => {
  const board = [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  let calls = 0;
  const result = await rollout({
    seed: 173,
    initialGame: { board, score: 0, moves: 0, lastMove: null },
    choose() {
      calls++;
      return { direction: 'left', source: 'nimble' };
    }
  });
  assert.equal(calls, 1);
  assert.equal(result.won, true);
  assert.equal(result.largest, 2048);
  assert.equal(result.termination, '2048 reached');
  assert.equal(result.turns, 1);
});

test('full play records a blocked board as a loss without asking Nimble', async () => {
  const board = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]];
  const result = await rollout({
    seed: 173,
    initialGame: { board, score: 0, moves: 0, lastMove: null },
    choose() { assert.fail('The board has no legal moves'); }
  });
  assert.equal(result.won, false);
  assert.equal(result.largest, 4);
  assert.equal(result.termination, 'no moves');
});

test('full-game comparison summarizes win rate and highest tiles', () => {
  const [current, oneShot] = summarizeFullGames([
    { variant: 'current', won: false, largest: 512 },
    { variant: 'current', won: true, largest: 2048 },
    { variant: 'current', won: false, largest: 256 }
  ]);
  assert.equal(current.wins, 1);
  assert.equal(current.winRate, 1 / 3);
  assert.equal(current.highestTile, 2048);
  assert.equal(current.medianTile, 512);
  assert.equal(oneShot.winRate, null);
  assert.equal(oneShot.highestTile, null);
});

test('resuming a saved board reproduces the uninterrupted seeded game', async () => {
  const choose = (_board, options) => ({ direction: options[0].direction, source: 'nimble' });
  let progress;
  await rollout({ seed: 173, limit: 6, choose, onProgress: snapshot => { progress = snapshot; } });
  assert.equal(progress.game.moves, 6);
  const resumed = await rollout({ seed: 173, limit: 20, choose, resume: progress });
  const complete = await rollout({ seed: 173, limit: 20, choose });
  assert.deepEqual(resumed, complete);
});

test('expectimax scores only legal moves and prioritizes an immediate win', () => {
  const board = cases[0].board;
  const ranked = evaluateMoves(board, legalMoves(board), 1);
  assert.deepEqual(ranked.map(move => move.direction).sort(), legalMoves(board).map(move => move.direction).sort());
  assert.ok(cases[0].acceptable.includes(ranked[0].direction));
  assert.ok(ranked[0].value > ranked.at(-1).value);
});

test('the assisted policy sends the shared evaluation and applies Nimble’s choice', async () => {
  const board = cases[0].board;
  const legal = legalMoves(board);
  const expected = evaluateMoves(board, legal);
  const direct = await expectimaxPolicy('expectimax')(board, legal);
  assert.equal(direct.direction, expected[0].direction);
  const assisted = expectimaxPolicy('expectimax-nimble', async (_url, request) => {
    const input = JSON.parse(request.body);
    assert.deepEqual(input.state.evaluations, expected.map(({ direction, value }, index) => ({
      direction, expectedValue: value, rank: index + 1
    })));
    return Response.json({ answers: { move: { choice: expected.at(-1).direction } } });
  });
  assert.deepEqual(await assisted(board, legal), {
    direction: expected.at(-1).direction, source: 'nimble', preferredDirection: expected[0].direction
  });
});
