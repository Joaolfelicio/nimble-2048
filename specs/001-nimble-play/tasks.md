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
- [ ] T009 Document setup in `README.md` and verify the public repository.
