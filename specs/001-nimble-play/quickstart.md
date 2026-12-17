# Verification Quickstart

1. Run `npm test`, then `npm start` using Node.js 22 or later.
2. At http://127.0.0.1:2048, use an arrow key and a direction button. Reload and verify the board survives.
3. With Ollama running and `nimble:latest` installed, start Nimble. Change pace, pause, step once, resume, then take over.
4. Verify that missing Ollama produces a visible status and the board accepts manual input.
5. Open the public GitHub repository without an authenticated session and verify the README and app files are present.

To run Spec Kit's prerequisite check from a fresh checkout, select this feature explicitly:

```sh
SPECIFY_FEATURE_DIRECTORY=specs/001-nimble-play .specify/scripts/bash/check-prerequisites.sh --require-tasks
```

For repeatable checks, run `npm ci`, `npm test`, `npx playwright install chromium`, and `npm run test:browser`. Use `LIVE_NIMBLE=1 npm run test:browser` with Ollama running to verify the live decision path. Run `npm run eval:nimble` to measure tactical choices and bounded game scores.

With the React app running, open **Show Nimble inspector** and select **Step once**. Check that a model decision shows the request, the full response, and the option probabilities. Step again and select the previous turn. In the delay selector, check that there is space between the chevron and the right border.
