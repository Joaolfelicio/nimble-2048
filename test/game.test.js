import test from 'node:test';
import assert from 'node:assert/strict';
import { legalMoves, newGame, playTurn, slide, validBoard } from '../public/game.js';

const blank = [0, 0, 0, 0];

test('a row merges once per tile and scores every resulting tile', () => {
  const result = slide([[2, 2, 4, 4], [4, 4, 8, 0], blank, blank], 'left');
  assert.deepEqual(result.board, [[4, 8, 0, 0], [8, 8, 0, 0], blank, blank]);
  assert.equal(result.points, 20);
});

test('direction determines merge priority', () => {
  const board = [[2, 0, 0, 0], [2, 0, 0, 0], [2, 0, 0, 0], blank];
  assert.deepEqual(slide(board, 'down').board.map(row => row[0]), [0, 0, 2, 4]);
  assert.deepEqual(slide(board, 'up').board.map(row => row[0]), [4, 2, 0, 0]);
  assert.deepEqual(slide([[2, 2, 2, 0], blank, blank, blank], 'right').board[0], [0, 0, 2, 4]);
});

test('ineffective turns never spawn and successful turns spawn one tile', () => {
  const initial = newGame(() => 0);
  assert.equal(initial.board.flat().filter(Boolean).length, 2);
  assert.strictEqual(playTurn(initial, 'up', 'you'), initial);
  const next = playTurn(initial, 'left', 'you', () => 0);
  assert.deepEqual(next.board[0], [4, 2, 0, 0]);
  assert.equal(next.board.flat().filter(Boolean).length, 2);
  assert.equal(next.score, 4);
  assert.equal(next.moves, 1);
  assert.deepEqual(next.lastMove, { direction: 'left', source: 'you' });
  assert.deepEqual(initial.board[0], [2, 2, 0, 0]);
});

test('recognizes terminal boards and rejects malformed boards', () => {
  const terminal = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]];
  assert.equal(validBoard(terminal), true);
  assert.deepEqual(legalMoves(terminal), []);
  assert.equal(validBoard([[3, 0, 0, 0], blank, blank, blank]), false);
  assert.equal(validBoard([[null, 0, 0, 0], blank, blank, blank]), false);
});
