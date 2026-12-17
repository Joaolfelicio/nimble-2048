import { gameServer } from '../server.js';

const live = process.env.LIVE_NIMBLE === '1';
const server = gameServer(live ? {} : {
  async fetchDecision(_url, { body }) {
    const { questions } = JSON.parse(body);
    const choices = Object.keys(questions.move.criteria);
    const probabilities = Object.fromEntries(choices.map((direction, index) =>
      [direction, index === 0 ? 0.75 : 0.25 / (choices.length - 1)]
    ));
    return Response.json({ answers: { move: { choice: choices[0], probabilities } } });
  }
});

server.listen(Number(process.env.PORT), '127.0.0.1');
