import { gameServer } from '../server.js';

const live = process.env.LIVE_NIMBLE === '1';
const server = gameServer(live ? {} : {
  async fetchDecision(_url, { body }) {
    const { questions } = JSON.parse(body);
    const [choice] = Object.keys(questions.move.criteria);
    return Response.json({ answers: { move: { choice } } });
  }
});

server.listen(Number(process.env.PORT), '127.0.0.1');
