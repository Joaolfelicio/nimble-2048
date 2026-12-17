export const DIRECTIONS = ['up', 'right', 'down', 'left'];
const SIZE = 4;

export function validBoard(board) {
  return Array.isArray(board) && board.length === SIZE && board.every(
    row => Array.isArray(row) && row.length === SIZE && row.every(
      tile => tile === 0 || (Number.isSafeInteger(tile) && tile >= 2 && 2 ** Math.round(Math.log2(tile)) === tile)
    )
  );
}

export function slide(board, direction) {
  if (!DIRECTIONS.includes(direction)) return { board, points: 0, changed: false };

  const next = board.map(row => row.slice());
  const vertical = direction === 'up' || direction === 'down';
  const reverse = direction === 'right' || direction === 'down';
  let points = 0;
  let changed = false;

  for (let line = 0; line < SIZE; line++) {
    const positions = Array.from({ length: SIZE }, (_, offset) => {
      const index = reverse ? SIZE - 1 - offset : offset;
      return vertical ? [index, line] : [line, index];
    });
    const values = positions.map(([row, col]) => board[row][col]).filter(Boolean);
    const merged = [];
    for (let index = 0; index < values.length; index++) {
      const value = values[index];
      if (value === values[index + 1]) {
        merged.push(value * 2);
        points += value * 2;
        index++;
      } else {
        merged.push(value);
      }
    }
    positions.forEach(([row, col], index) => {
      next[row][col] = merged[index] ?? 0;
      changed ||= next[row][col] !== board[row][col];
    });
  }
  return { board: next, points, changed };
}

export function legalMoves(board) {
  return DIRECTIONS.map(direction => ({ direction, ...slide(board, direction) }))
    .filter(move => move.changed);
}

function spawn(board, random) {
  const empty = [];
  board.forEach((row, y) => row.forEach((tile, x) => {
    if (tile === 0) empty.push([y, x]);
  }));
  if (empty.length === 0) return;
  const [y, x] = empty[Math.floor(random() * empty.length)];
  board[y][x] = random() < 0.9 ? 2 : 4;
}

export function newGame(random = Math.random) {
  const board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  spawn(board, random);
  spawn(board, random);
  return { board, score: 0, moves: 0, lastMove: null };
}

export function playTurn(game, direction, source, random = Math.random) {
  const result = slide(game.board, direction);
  if (!result.changed) return game;
  spawn(result.board, random);
  return {
    board: result.board,
    score: game.score + result.points,
    moves: game.moves + 1,
    lastMove: { direction, source }
  };
}
