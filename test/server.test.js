import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chooseMove, gameServer } from '../server.js';

const board = [[2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const forced = [[0, 0, 0, 0], [4, 8, 16, 32], [8, 16, 32, 64], [16, 32, 64, 128]];

test('passes only legal criteria and uses the actual choice returned by Nimble', async () => {
  const result = await chooseMove(board, {
    async fetchDecision(endpoint, request) {
      assert.equal(endpoint, 'http://127.0.0.1:11434/v1/systemone');
      const input = JSON.parse(request.body);
      assert.equal(input.model, 'nimble:latest');
      assert.equal(input.questions.move.type, 'choice');
      assert.deepEqual(Object.keys(input.questions.move.criteria).sort(), ['down', 'left', 'right']);
      assert.deepEqual(input.state.outcomes.left.boardAfterSlide[0], [4, 4, 0, 0]);
      return Response.json({ answers: { move: { choice: 'right' } } });
    }
  });
  assert.deepEqual(result, { direction: 'right', source: 'nimble' });
});

test('forced moves do not call the model', async () => {
  const result = await chooseMove(forced, {
    fetchDecision() { assert.fail('A forced move requires no choice'); }
  });
  assert.deepEqual(result, { direction: 'up', source: 'forced' });
});

test('rejects an illegal direction from Ollama', async () => {
  await assert.rejects(chooseMove(board, {
    async fetchDecision() { return Response.json({ answers: { move: { choice: 'up' } } }); }
  }), /invalid move/);
});

test('serves the app and recovers from unavailable Ollama through the same-origin API', async t => {
  const server = gameServer({ async fetchDecision() { throw new TypeError('Connection refused'); } });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Let Nimble play/);
  const post = (body, origin = url) => fetch(url + '/api/move', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body)
  });
  assert.equal((await post({ board }, 'http://other.example')).status, 403);
  assert.equal((await post({ board: [] })).status, 400);
  const response = await post({ board });
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /Could not reach Ollama/);
});
