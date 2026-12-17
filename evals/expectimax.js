import { legalMoves } from '../public/game.js';
import { chooseMove } from '../server.js';

export const expectimaxVariants = ['expectimax', 'expectimax-nimble'];
const win = 100_000;
const loss = -100_000;

function lineValue(line) {
  let empty = 0;
  let merges = 0;
  let rising = 0;
  let falling = 0;
  let previous = 0;
  let sum = 0;
  for (const tile of line) {
    if (tile === 0) {
      empty++;
      continue;
    }
    const rank = Math.log2(tile);
    if (previous) {
      if (previous === rank) merges++;
      const change = rank ** 3 - previous ** 3;
      rising += Math.max(0, change);
      falling += Math.max(0, -change);
    }
    previous = rank;
    sum += rank ** 3;
  }
  return 45 * empty + 90 * merges - 4 * Math.min(rising, falling) - sum;
}

function evaluate(board) {
  let value = 0;
  for (let index = 0; index < 4; index++) {
    value += lineValue(board[index]) + lineValue(board.map(row => row[index]));
  }
  return value;
}

function isWin(board) {
  return board.some(row => row.some(tile => tile >= 2048));
}

export function evaluateMoves(board, legal = legalMoves(board), depth = board.flat().filter(tile => tile === 0).length <= 4 ? 3 : 2) {
  const cache = new Map();

  function best(next, remaining) {
    const key = remaining + ':' + next.join(';');
    if (cache.has(key)) return cache.get(key);
    const moves = legalMoves(next);
    let value = loss;
    if (moves.length && remaining === 0) value = evaluate(next);
    else for (const move of moves) value = Math.max(value, expected(move.board, remaining - 1));
    cache.set(key, value);
    return value;
  }

  function expected(afterSlide, remaining) {
    if (isWin(afterSlide)) return win;
    const spawned = afterSlide.map(row => row.slice());
    let cells = 0;
    let sum = 0;
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        if (spawned[row][column]) continue;
        cells++;
        spawned[row][column] = 2;
        sum += 0.9 * best(spawned, remaining);
        spawned[row][column] = 4;
        sum += 0.1 * best(spawned, remaining);
        spawned[row][column] = 0;
      }
    }
    return sum / cells;
  }

  return legal.map(({ direction, board: afterSlide }) => ({
    direction, value: expected(afterSlide, depth - 1)
  })).sort((a, b) => b.value - a.value);
}

export function expectimaxPolicy(variant, fetchDecision = fetch) {
  return async (board, legal) => {
    if (legal.length === 1) return { direction: legal[0].direction, source: 'forced' };
    const evaluations = evaluateMoves(board, legal);
    const direction = evaluations[0].direction;
    if (variant === 'expectimax') return { direction, source: 'expectimax' };
    const decision = await chooseMove(board, {
      signal: AbortSignal.timeout(60_000),
      fetchDecision(url, request) {
        const input = JSON.parse(request.body);
        input.state = { evaluations: evaluations.map(({ direction, value }, index) => ({
          direction, expectedValue: value, rank: index + 1
        })) };
        input.questions.move.instructions = 'Choose the direction with the highest expectedValue. Rank 1 is best and breaks ties. Use the supplied evaluations.';
        return fetchDecision(url, { ...request, body: JSON.stringify(input) });
      }
    });
    return { ...decision, preferredDirection: direction };
  };
}
