import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { legalMoves, newGame, playTurn } from '../public/game.js';
import { chooseMove } from '../server.js';
import { cases } from './boards.js';
import { promptVariants, variantRequest } from './prompts.js';

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export async function rollout({ seed, limit, choose }) {
  const random = seededRandom(seed);
  let game = newGame(random);
  let decisions = 0;
  while (game.moves < limit) {
    const options = legalMoves(game.board);
    if (!options.length) break;
    const { direction, source } = await choose(game.board, options);
    if (!options.some(option => option.direction === direction)) {
      throw new Error(`Evaluation policy returned illegal move: ${direction}`);
    }
    if (source === 'nimble') decisions++;
    game = playTurn(game, direction, source, random);
  }
  return {
    seed, score: game.score, largest: Math.max(...game.board.flat()), turns: game.moves,
    termination: legalMoves(game.board).length ? 'turn limit' : 'no moves',
    decisions
  };
}

function nimblePolicy(variant) {
  return board => chooseMove(board, {
    signal: AbortSignal.timeout(60_000),
    fetchDecision: (url, request) => fetch(url, { ...request, body: variantRequest(request.body, variant) })
  });
}

const requestNimble = nimblePolicy('current');

function readComparisonOptions() {
  const args = process.argv.slice(2);
  const rawTurns = args.find(argument => argument.startsWith('--turns='))?.split('=')[1];
  const rawSeeds = args.find(argument => argument.startsWith('--seeds='))?.split('=')[1];
  const limit = Number(rawTurns ?? '40');
  const seeds = rawSeeds === undefined ? [173, 901, 3917] : rawSeeds.split(',').map(Number);
  if (!Number.isSafeInteger(limit) || limit < 1 || seeds.some(seed => !Number.isSafeInteger(seed) || seed < 1 || seed > 0xffffffff)) {
    throw new Error('Use a positive --turns value and comma-separated positive 32-bit --seeds values.');
  }
  return { limit, seeds, fixturesOnly: args.includes('--fixtures-only') };
}

async function comparePrompts() {
  const { limit, seeds, fixturesOnly } = readComparisonOptions();
  const tactical = [];
  const scores = Object.fromEntries(promptVariants.map(name => [name, []]));
  for (const variant of promptVariants) {
    const choose = nimblePolicy(variant);
    let matches = 0;
    for (const fixture of cases) {
      const decision = await choose(fixture.board);
      if (fixture.acceptable.includes(decision?.direction)) matches++;
    }
    tactical.push({ variant, matches, total: cases.length });
    console.log(`${variant}: ${matches}/${cases.length} tactical matches`);
  }
  console.table(tactical);
  if (fixturesOnly) return;
  for (const seed of seeds) {
    const paired = [];
    for (const variant of promptVariants) {
      const result = await rollout({ seed, limit, choose: nimblePolicy(variant) });
      scores[variant].push(result.score);
      paired.push({ variant, ...result });
      console.log(`Seed ${seed} · ${variant} · score ${result.score} · largest ${result.largest}`);
    }
    console.table(paired);
  }
  console.table(promptVariants.map(variant => {
    const values = scores[variant];
    const sum = values.reduce((total, score) => total + score, 0);
    return {
      variant,
      averageScore: Math.round(sum / values.length),
      winsVsCurrent: values.filter((score, index) => score > scores.current[index]).length,
      tiesVsCurrent: values.filter((score, index) => score === scores.current[index]).length
    };
  }));
}

async function run() {
  const fixturesOnly = process.argv.includes('--fixtures-only');
  const fixtureRows = [];
  for (const { name, board, acceptable } of cases) {
    const started = performance.now();
    const result = await requestNimble(board);
    if (result?.source !== 'nimble') throw new Error(`Fixture has no model decision: ${name}`);
    fixtureRows.push({
      board: name, choice: result.direction, expected: acceptable.join(' / '),
      match: acceptable.includes(result.direction), milliseconds: Math.round(performance.now() - started)
    });
  }
  console.table(fixtureRows);
  console.log(`Tactical criteria matched: ${fixtureRows.filter(row => row.match).length}/${fixtureRows.length}`);
  if (fixturesOnly) return;

  const comparisons = [];
  for (const seed of [2048, 4096, 8192]) {
    const randomChoice = seededRandom(seed ^ 0xa531);
    const random = await rollout({
      seed, limit: 30, choose: (_board, options) => ({
        direction: options[Math.floor(randomChoice() * options.length)].direction,
        source: 'random'
      })
    });
    const nimble = await rollout({ seed, limit: 30, choose: requestNimble });
    comparisons.push({ policy: 'random', ...random }, { policy: 'nimble', ...nimble });
  }
  console.table(comparisons);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes('--compare-prompts')) await comparePrompts();
    else await run();
  } catch (error) {
    console.error(`Evaluation stopped: ${error.message} Check that Ollama is running with nimble:latest installed.`);
    process.exitCode = 1;
  }
}
