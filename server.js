import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { legalMoves, validBoard } from './public/game.js';

const model = 'nimble:latest';
const endpoint = 'http://127.0.0.1:11434/v1/systemone';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['../dist/app.js', 'text/javascript; charset=utf-8']]
]);

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function parseMoveRequest(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk.toString('utf8');
    if (body.length > 4096) return null;
  }
  try {
    const input = JSON.parse(body);
    return validBoard(input?.board) ? { board: input.board, inspect: input.inspect === true } : null;
  } catch {
    return null;
  }
}

function preview(move) {
  const tiles = move.board.flat();
  return {
    boardAfterSlide: move.board,
    mergePoints: move.points,
    emptyCells: tiles.filter(tile => tile === 0).length
  };
}

export async function chooseMove(board, { fetchDecision = fetch, signal, onTrace } = {}) {
  const options = legalMoves(board);
  if (options.length === 0) return null;
  if (options.length === 1) return { direction: options[0].direction, source: 'forced' };

  const criteria = Object.fromEntries(options.map(({ direction }) => [direction, `Slide ${direction}`]));
  const outcomes = Object.fromEntries(options.map(move => [move.direction, preview(move)]));
  const request = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      state: { board, outcomes },
      questions: {
        move: {
          type: 'choice',
          instructions: 'Choose the best legal 2048 move toward building a 2048 tile. Prefer preserving high tiles together along an edge with the largest in a corner, leaving room for future moves, and making productive merges. The outcomes show the deterministic board after each slide, before a new tile appears.',
          criteria
        }
      }
    })
  };
  const trace = { request: { url: endpoint, ...request }, response: null };
  onTrace?.(trace);
  const response = await fetchDecision(endpoint, { ...request, signal });
  const body = await response.text();
  trace.response = { status: response.status, body };

  if (!response.ok) {
    if (response.status === 404) throw new Error('Nimble is unavailable. Check that Ollama supports the decision API and run ollama pull nimble.');
    throw new Error(`Ollama returned HTTP ${response.status}.`);
  }
  const result = JSON.parse(body);
  const direction = result?.answers?.move?.choice;
  if (typeof direction !== 'string' || !Object.hasOwn(criteria, direction)) {
    throw new Error('Nimble returned an invalid move.');
  }
  return { direction, source: 'nimble' };
}

export function gameServer({ fetchDecision = fetch } = {}) {
  return createServer(async (req, res) => {
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '')) {
      return json(res, 403, { error: 'This game is served locally.' });
    }
    if (req.method === 'GET' && assets.has(req.url)) {
      const [name, type] = assets.get(req.url);
      try {
        const content = await readFile(new URL(`./public/${name}`, import.meta.url));
        res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
        return res.end(content);
      } catch {
        return json(res, 500, { error: 'Game files could not be loaded.' });
      }
    }
    if (req.method !== 'POST' || req.url !== '/api/move') {
      return json(res, 404, { error: 'Page not found.' });
    }
    if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
      return json(res, 403, { error: 'Use the local game page to request a move.' });
    }
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return json(res, 415, { error: 'Send the board as JSON.' });
    }

    const disconnected = new AbortController();
    res.on('close', () => disconnected.abort());
    const timeout = AbortSignal.timeout(60_000);
    let trace;
    try {
      const input = await parseMoveRequest(req);
      if (!input) return json(res, 400, { error: 'Send a valid 4×4 board.' });
      const result = await chooseMove(input.board, {
        fetchDecision,
        signal: AbortSignal.any([timeout, disconnected.signal]),
        onTrace: input.inspect ? value => { trace = value; } : undefined
      });
      if (res.destroyed) return;
      if (!result) return json(res, 400, { error: 'This board has no legal moves.' });
      return json(res, 200, { ...result, trace });
    } catch (error) {
      if (res.destroyed) return;
      if (timeout.aborted) return json(res, 504, { error: 'Nimble timed out. Try again or take over.', trace });
      const message = error instanceof TypeError
        ? 'Could not reach Ollama. Open Ollama and try again.'
        : 'Nimble could not play. ' + error.message;
      return json(res, 502, { error: message, trace });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 2048);
  gameServer().listen(port, '127.0.0.1', () => {
    console.log(`Nimble 2048 is ready at http://127.0.0.1:${port}`);
  });
}
