# Tasks: Manual and Nimble play

## Phase 1: Setup

- [x] T001 Set up the dependency-free local entry point in `package.json` and `server.js`.

## Phase 2: User Story 1

- [x] T002 [US1] Implement shared rules, including Game.board, Game.score, and Game.moves, in `public/game.js`.
- [x] T003 [US1] Build the board and manual controls in `public/index.html`, `public/style.css`, and `public/app.js`.
- [x] T004 [US1] Persist Save.version, Save.game, Save.best, and Save.delay in `public/app.js`.

## Phase 3: User Story 2

- [x] T005 [US2] Implement the local decision API, including Decision.direction and Decision.source, in `server.js`.
- [x] T006 [US2] Implement pacing, cancellation, and Game.lastMove attribution in `public/player.js` and `public/app.js`.

## Phase 4: User Story 3 and delivery

- [x] T007 [US3] Surface offline, reset, goal, and game-over states in `public/app.js`.
- [x] T008 Verify game rules, interrupted turns, and provider request behavior in `test/`. Perform the browser quickstart with the installed model.
- [x] T009 Document setup in `README.md` and verify the public repository.

## Phase 5: Design review and repeatable verification

- [x] T010 Apply mobile discoverability and status feedback findings in `public/`.
- [x] T011 Provide separate unit, integration, and browser commands in `package.json`, plus a browser test suite and CI.
- [x] T012 Add opt-in model evaluations with tactical fixtures and seeded games in `evals/`.
- [x] T013 Update `README.md` and rerun automated, browser, and live model checks before pushing.

## Phase 6: React and the Nimble inspector

- [x] T014 Migrate the interface to React and preserve controls and existing saves.
- [x] T015 Add an inspector toggle, turn history, exact Ollama payloads, and probability display.
- [x] T016 Inset the chevrons in the delay and turn dropdowns.
- [x] T017 Run and document paired live prompt comparisons and verify React and the inspector in browser tests.

## Phase 7: Full-game prompt benchmark

- [x] T018 Add a researched-strategy variant and cite the 2048 strategy references.
- [x] T019 Implement terminal-game rollouts, win-rate and tile summaries, and checkpointing.
- [x] T020 Run all paired games, publish the measured outcomes, and verify the benchmark.

## Phase 8: Expectimax comparison

- [x] T021 Implement expectimax and pass the same ranked move evaluations to Nimble.
- [x] T022 Run both policies on the original eight seeds and publish terminal outcomes and model disagreements.
