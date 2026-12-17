# Nimble 2048

A local tile-merging game you can play yourself or hand over to Nimble through Ollama. The same board stays in play as you switch between them.

## Start the app

Install Node.js 22 or newer, then run:

```sh
git clone https://github.com/Joaolfelicio/nimble-2048.git
cd nimble-2048
npm ci
npm start
```

Open [127.0.0.1:2048](http://127.0.0.1:2048). Use the arrow keys, WASD, on-screen controls, or a swipe. Combine matching tiles to reach 2048 and continue for a higher score. The React interface is built automatically on startup. Manual play runs without Ollama.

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

## Inspect Nimble turns

Select **Show Nimble inspector** to see the original request and response bodies, the chosen direction, and the model’s probabilities. Select a previous turn from the inspector’s dropdown. Exchanges stay in the current page session and clear on reload or a new game. Forced moves explain why no Ollama request was needed.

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

### Compare decision prompts

```sh
npm run eval:nimble -- --compare-prompts
npm run eval:nimble -- --compare-prompts --turns=80 --seeds=173,901,3917,5003,7919
```

This compares the current prompt, a one-example prompt, a three-example prompt, and a prompt with computed board features. The variants use matching starting seeds and turn limits. The runner reports tactical matches, score and largest tile per seed, and score wins or ties versus the current prompt. Use `--fixtures-only` for a quick check. These comparisons describe the tested seeds and do not establish full-game win rates.

In the first local run, every prompt matched all four tactical fixtures. Scores after 40 turns varied by seed:

| Prompt | Seed 173 | Seed 901 | Seed 3917 | Mean |
| --- | ---: | ---: | ---: | ---: |
| Current | 356 | 340 | 340 | 345 |
| One-shot | 360 | 248 | 340 | 316 |
| Few-shot | 364 | 248 | 248 | 287 |
| Computed board features | 352 | 244 | 252 | 283 |

The game uses the current prompt from this comparison. It reached a 64 tile on all three seeds.

### Compare complete games

```sh
npm run eval:nimble -- --full-games --checkpoint=nimble-full-games.jsonl
```

Each prompt plays the same eight seeds until it creates 2048 or runs out of legal moves. The comparison reports wins, win rate, median highest tile, and best highest tile. The checkpoint records the model digest and each completed game. Its companion progress file saves unfinished boards after every turn. Rerun the same command to continue from the saved boards. Use `--seeds` to select a different seed set and `--jobs` to limit concurrent games.

The researched variant asks Nimble to keep high tiles ordered from a corner, preserve empty space, bring similar tile values together, and prioritize opening the board when crowded. It adapts the position heuristics in [Rodgers and Levine's 2048 study](https://phil.rodgers.ai/papers/2048_CIG2014.pdf#page=2) and [Robert Xiao's expectimax implementation](https://github.com/nneonneo/2048-ai).

See the [40-game benchmark results](evals/results/2026-12-17-full-games.md) for the win rates and per-seed highest tiles.

### Compare expectimax and Nimble

```sh
npm run eval:nimble -- --expectimax --checkpoint=nimble-expectimax.jsonl
```

The solver averages over all possible next tile positions using the game's 90% two and 10% four spawn probabilities. It looks two moves ahead, or three when four or fewer cells are empty. Direct expectimax takes the first-ranked move. The assisted policy sends the same legal directions, values, and ranks to Nimble and uses the model's choice. The checkpoint keeps completed games and allows an interrupted game to resume.

See the [expectimax benchmark results](evals/results/expectimax-full-games.md) for the paired game outcomes and Nimble’s agreement rate.

The [Spec Kit feature](specs/001-nimble-play/spec.md) includes the [plan](specs/001-nimble-play/plan.md), [tasks](specs/001-nimble-play/tasks.md), and [verification guide](specs/001-nimble-play/quickstart.md).
