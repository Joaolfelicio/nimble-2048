import { legalMoves } from '../public/game.js';

const examples = [
  'Example: left keeps the largest tile in its current corner and creates 3 spaces. Down takes that tile out of the corner and gives a small merge. Choose left.',
  'Example: up and left both keep the largest tile anchored. Up leaves 4 spaces and offers another merge next turn, while left leaves only 1 space. Choose up.',
  'Example: right creates a 2048 tile immediately. Up makes a smaller merge and preserves the previous corner. Choose right.'
];

export const promptVariants = ['current', 'one-shot', 'few-shot', 'board-features'];
export const fullGameVariants = [...promptVariants, 'researched-strategy'];

const researchedStrategy = [
  'The goal is to create a 2048 tile. Prefer a move that achieves this immediately.',
  'For other moves, keep the highest tile in a corner when there is room to maneuver. Keep the next largest tiles beside it, descending along the edge and then back along the next row.',
  'Favor empty cells and neighboring tiles of equal or similar value so there are future merges. On a crowded board, favor creating space and keeping legal moves available over holding the corner at all costs.',
  'Compare the stated outcomes before the random spawn. A large immediate merge is only useful if the resulting board stays playable.'
].join(' ');

function snakeAlignment(board, startRow, startColumn) {
  const total = board.flat().reduce((sum, value) => sum + value, 0);
  if (!total) return 0;
  function alignment(transpose) {
    let rank = 0;
    let score = 0;
    for (let row = 0; row < 4; row++) {
      for (let offset = 0; offset < 4; offset++) {
        const col = row % 2 === 0 ? offset : 3 - offset;
        const y = startRow === 0 ? (transpose ? col : row) : 3 - (transpose ? col : row);
        const x = startColumn === 0 ? (transpose ? row : col) : 3 - (transpose ? row : col);
        score += board[y][x] * 0.65 ** rank;
        rank++;
      }
    }
    return score / total;
  }
  return Math.round(100 * Math.max(alignment(false), alignment(true)));
}

function addStrategicFacts(state) {
  const largest = Math.max(...state.board.flat());
  const corners = [[0, 0], [0, 3], [3, 0], [3, 3]];
  const anchored = corners.find(([row, col]) => state.board[row][col] === largest);
  const anchor = anchored ?? corners.reduce((best, corner) =>
    state.board[corner[0]][corner[1]] > state.board[best[0]][best[1]] ? corner : best
  );
  const [row, col] = anchor;
  state.targetCorner = { row, column: col, largestAlreadyThere: Boolean(anchored) };
  for (const outcome of Object.values(state.outcomes)) {
    const board = outcome.boardAfterSlide;
    const max = Math.max(...board.flat());
    const next = legalMoves(board);
    outcome.largestTile = max;
    outcome.largestAtTargetCorner = board[row][col] === max;
    outcome.snakeAlignment = snakeAlignment(board, row, col);
    outcome.directionsWithNextMerge = next.filter(move => move.points > 0).length;
  }
}

export function variantRequest(body, variant) {
  if (variant === 'current') return body;
  const input = JSON.parse(body);
  const move = input.questions.move;
  if (variant === 'one-shot' || variant === 'few-shot') {
    move.instructions += '\n' + examples.slice(0, variant === 'one-shot' ? 1 : examples.length).join('\n');
  } else if (variant === 'researched-strategy') {
    move.instructions = researchedStrategy;
  } else if (variant === 'board-features') {
    addStrategicFacts(input.state);
    move.instructions += ' When possible, immediately create 2048. Otherwise preserve the largest tile in its existing corner, favor more empty cells and higher snakeAlignment (tiles descending from the target corner), and prefer options with more directionsWithNextMerge when other facts are similar.';
  } else {
    throw new Error(`Unknown prompt variant: ${variant}`);
  }
  return JSON.stringify(input);
}
