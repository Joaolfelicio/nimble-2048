# Nimble 2048

A local tile-merging game you can play yourself or hand over to Nimble through Ollama. The same board stays in play as you switch between them.

## Start the app

Install Node.js 22 or newer, then run:

```sh
git clone https://github.com/Joaolfelicio/nimble-2048.git
cd nimble-2048
npm start
```

Open [127.0.0.1:2048](http://127.0.0.1:2048). Use the arrow keys, WASD, on-screen controls, or a swipe. Combine matching tiles to reach 2048 and continue for a higher score. Manual play has no runtime dependencies beyond Node.js and a browser.

## Download Nimble in Ollama

Open Ollama 0.40.0 or newer, then download the model and verify it is installed:

```sh
ollama pull nimble
ollama list
```

With Ollama running, choose a delay and select **Let Nimble play**. Use **Pause Nimble**, **Step once**, or **Take over**. An arrow key, swipe, or direction button also takes over. The delay starts after each completed turn. The first move can take longer while the model loads.

The app saves your board, best score, and turn delay in your browser. It returns to manual control after a reload. Set `PORT` before running `npm start` to choose a different loopback port.

## How Nimble plays

The game computes legal directions and their immediate outcomes. [Nimble](https://ollama.com/library/nimble) selects among those directions through Ollama's local decision endpoint. A single legal direction is played as a forced move. If Ollama is unavailable or returns an invalid answer, autoplay pauses and you can keep playing manually.

## Test and evaluate

```sh
npm ci
npm run test:unit
npm run test:integration
npx playwright install chromium
npm run test:browser
```

The unit suite covers rules, turn pacing, cancellation, and evaluation fixtures. The integration suite checks the HTTP and provider contracts. Browser tests exercise keyboard and touch input, saves, autoplay controls, and failure recovery. GitHub Actions runs all three suites with controlled provider responses.

To run browser tests against the installed model, start Ollama and run `LIVE_NIMBLE=1 npm run test:browser`. If you already have Chrome installed, you can set `PLAYWRIGHT_CHANNEL=chrome` when running the browser suite.

To evaluate model behavior through Ollama, run `npm run eval:nimble`. It reports tactical matches and latency, then compares scores, largest tiles, and turns on three seeded games per policy, capped at 30 turns. The baseline selects uniformly from legal moves. Add `-- --fixtures-only` to skip games. The tactical labels are intended moves for four specific situations. The scores describe these bounded runs.

The [Spec Kit feature](specs/001-nimble-play/spec.md) includes the [plan](specs/001-nimble-play/plan.md), [tasks](specs/001-nimble-play/tasks.md), and [verification guide](specs/001-nimble-play/quickstart.md).
