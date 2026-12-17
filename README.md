# Nimble 2048

A local tile-merging game you can play yourself or hand over to Nimble through Ollama. The same board stays in play as you switch between them.

## Run locally

Install Node.js 22 or newer. Clone this repository, then run:

```sh
npm start
```

Open [127.0.0.1:2048](http://127.0.0.1:2048). The game has no npm dependencies. Use the arrow keys, WASD, on-screen controls, or a swipe. Combine matching tiles to reach 2048 and continue for a higher score.

For autoplay, start Ollama with decision-model support (0.40.0 or newer for `nimble:latest`) and install Nimble if needed:

```sh
ollama pull nimble
```

Choose a turn delay and select **Let Nimble play**. Use **Pause Nimble**, **Step once**, or **Take over** at any point. An arrow key, swipe, or direction button also takes over. The delay is measured after a completed turn. The first move can take longer while the model loads.

The app saves your board, best score, and turn delay in your browser. It returns to manual control after a reload. Set `PORT` before running `npm start` to choose a different loopback port.

## How Nimble plays

The game computes legal directions and their immediate outcomes. [Nimble](https://ollama.com/library/nimble) selects among those directions through Ollama’s local decision endpoint. A single legal direction is played as a forced move. If Ollama is unavailable or returns an invalid answer, autoplay pauses and you can keep playing manually.

## Development

Run `npm test` for the rules, turn controls, and local API tests. No installed model is required for these tests. The [Spec Kit feature](specs/001-nimble-play/spec.md) includes the [plan](specs/001-nimble-play/plan.md), [tasks](specs/001-nimble-play/tasks.md), and a [live verification guide](specs/001-nimble-play/quickstart.md).
