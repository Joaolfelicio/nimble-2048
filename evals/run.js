import { appendFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { setTimeout as wait } from 'node:timers/promises';
import { legalMoves, newGame, playTurn } from '../public/game.js';
import { chooseMove } from '../server.js';
import { cases } from './boards.js';
import { expectimaxPolicy, expectimaxVariants } from './expectimax.js';
import { fullGameVariants, promptVariants, variantRequest } from './prompts.js';

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export async function rollout({ seed, limit = Infinity, choose, initialGame, onProgress, resume }) {
  const random = seededRandom(seed);
  let game = initialGame ?? newGame(random);
  let decisions = 0;
  let disagreements = 0;
  if (resume) {
    game = resume.game;
    decisions = resume.decisions;
    disagreements = resume.disagreements ?? 0;
    // A successful turn uses one draw for the empty cell and one for the tile value.
    for (let draw = 0; draw < game.moves * 2; draw++) random();
  }
  let largest = Math.max(...game.board.flat());
  while (largest < 2048 && game.moves < limit) {
    const options = legalMoves(game.board);
    if (!options.length) break;
    const { direction, source, preferredDirection } = await choose(game.board, options);
    if (preferredDirection && direction !== preferredDirection) disagreements++;
    if (!options.some(option => option.direction === direction)) {
      throw new Error(`Evaluation policy returned illegal move: ${direction}`);
    }
    if (source === 'nimble') decisions++;
    game = playTurn(game, direction, source, random);
    largest = Math.max(...game.board.flat());
    onProgress?.({ game, decisions, disagreements }, largest);
  }
  const won = largest >= 2048;
  return {
    seed, score: game.score, largest, turns: game.moves, won,
    termination: won ? '2048 reached' : legalMoves(game.board).length ? 'turn limit' : 'no moves',
    decisions, disagreements
  };
}

export function summarizeFullGames(results, variants = fullGameVariants) {
  return variants.map(variant => {
    const games = results.filter(result => result.variant === variant);
    const tiles = games.map(game => game.largest).sort((a, b) => a - b);
    const wins = games.filter(game => game.won).length;
    const middle = Math.floor(tiles.length / 2);
    const median = tiles.length % 2 ? tiles[middle] : (tiles[middle - 1] + tiles[middle]) / 2;
    return {
      variant, games: games.length, wins, winRate: games.length ? wins / games.length : null,
      medianTile: games.length ? median : null, highestTile: tiles.at(-1) ?? null
    };
  });
}

function readCheckpoint(file, configuration) {
  if (!file) return [];
  let contents;
  try {
    contents = readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    appendFileSync(file, JSON.stringify(configuration) + '\n');
    return [];
  }
  const [saved, ...games] = contents.trim().split('\n').map(line => JSON.parse(line));
  if (JSON.stringify(saved) !== JSON.stringify(configuration)) {
    throw new Error('The checkpoint belongs to a different evaluation configuration.');
  }
  return games;
}

async function compareFullGames({ variants = fullGameVariants, policy = nimblePolicy, search } = {}) {
  const args = process.argv.slice(2);
  const rawSeeds = args.find(argument => argument.startsWith('--seeds='))?.split('=')[1];
  const seeds = rawSeeds === undefined ? [173, 901, 3917, 5003, 7919, 104729, 130363, 196613] : rawSeeds.split(',').map(Number);
  const jobs = Number(args.find(argument => argument.startsWith('--jobs='))?.split('=')[1] ?? 1);
  const file = args.find(argument => argument.startsWith('--checkpoint='))?.slice('--checkpoint='.length);
  const progressFile = file ? `${file}.progress` : undefined;
  if (seeds.some(seed => !Number.isSafeInteger(seed) || seed < 1 || seed > 0xffffffff) ||
      new Set(seeds).size !== seeds.length || !Number.isSafeInteger(jobs) || jobs < 1) {
    throw new Error('Use distinct positive 32-bit --seeds values and a positive --jobs value.');
  }
  if (args.some(argument => argument.startsWith('--turns=') || argument === '--fixtures-only')) {
    throw new Error('Full games run to 2048 or no legal moves. Turn limits and fixture-only mode do not apply.');
  }

  const tags = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(10_000) });
  if (!tags.ok) throw new Error(`Ollama returned HTTP ${tags.status} when checking the model.`);
  const model = (await tags.json()).models?.find(entry => entry.name === 'nimble:latest');
  if (!model?.digest) throw new Error('Install nimble:latest in Ollama before starting the benchmark.');
  const configuration = { version: 1, model: model.name, digest: model.digest, seeds, variants, ...(search && { search }) };
  const results = readCheckpoint(file, configuration);
  let progress = {};
  if (progressFile) {
    try {
      progress = JSON.parse(readFileSync(progressFile, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  function saveProgress() {
    if (!progressFile) return;
    const temporary = progressFile + '.tmp';
    writeFileSync(temporary, JSON.stringify(progress));
    renameSync(temporary, progressFile);
  }
  const total = seeds.length * variants.length;
  const pending = variants.flatMap(variant => seeds.map(seed => ({ variant, seed })))
    .filter(({ variant, seed }) => !results.some(game => game.variant === variant && game.seed === seed));
  console.log(`Full-game comparison: ${seeds.length} seeds × ${variants.length} policies. ${results.length}/${total} already complete.`);

  let failed;
  async function worker() {
    while (!failed && pending.length) {
      const { variant, seed } = pending.shift();
      const choose = policy(variant);
      const key = `${variant}/${seed}`;
      try {
        const game = await rollout({
          seed,
          resume: progress[key],
          async choose(board, legal) {
            for (let attempt = 1; ; attempt++) {
              try {
                return await choose(board, legal);
              } catch (error) {
                const transient = error instanceof TypeError || error.name === 'TimeoutError' ||
                  /^Ollama returned HTTP 5\d\d\./.test(error.message);
                if (!transient || attempt >= 3) throw error;
                console.warn(`${variant} / ${seed}: ${error.message} Retrying the same board.`);
                await wait(attempt * 2500);
              }
            }
          },
          onProgress(snapshot, largest) {
            progress[key] = snapshot;
            saveProgress();
            const turn = snapshot.game.moves;
            if (turn % 100 === 0) console.log(`${variant} / ${seed}: turn ${turn}, highest tile ${largest}`);
          }
        });
        const result = { variant, ...game };
        if (file) appendFileSync(file, JSON.stringify(result) + '\n');
        results.push(result);
        delete progress[key];
        saveProgress();
        console.log(`[${results.length}/${total}] ${variant} / ${seed}: ${game.termination} in ${game.turns} turns, highest tile ${game.largest}`);
      } catch (error) {
        failed ??= new Error(`${variant} / ${seed}: ${error.message}`, { cause: error });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(jobs, pending.length) }, worker));
  if (failed) throw failed;
  console.table(summarizeFullGames(results, variants));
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
    if (process.argv.includes('--expectimax')) {
      await compareFullGames({ variants: expectimaxVariants, policy: expectimaxPolicy, search: 'expectimax-v1' });
    } else if (process.argv.includes('--full-games')) await compareFullGames();
    else if (process.argv.includes('--compare-prompts')) await comparePrompts();
    else await run();
  } catch (error) {
    console.error(`Evaluation stopped: ${error.message} Check that Ollama is running with nimble:latest installed.`);
    process.exitCode = 1;
  }
}
