# Feature Specification: Manual and Nimble play

**Status**: Accepted for implementation

## User Scenarios & Testing

### User Story 1 - Play 2048 manually (P1)
As a player, I can slide numbered tiles, merge equal tiles, and try to reach 2048.

**Independent test**: With Ollama offline, start a game and move using keys or direction buttons. Observe a legal move, score update after a merge, and a new tile. Reload and continue.

### User Story 2 - Watch Nimble play (P1)
As a player, I can hand Nimble my current board and control the pace of play.

**Independent test**: Start Nimble mid-game. Observe legal consecutive moves with two different delays. Pause, single-step, resume, then take over and move on the same board.

### User Story 3 - Recover and start over (P2)
As a player, I can see when the game ends or Nimble is unavailable, and keep playing or start a new board.

**Independent test**: Stop Ollama during autoplay. Verify the board remains playable and the error is visible. Start a fresh game and verify best score persists.

### Edge Cases

- An ineffective input leaves board and score intact.
- Each tile merges at most once per move. A successful move spawns one tile.
- A direction chosen for an old board is discarded after pause, takeover, or reset.
- A board with one available move advances as a forced move. A board with none ends the game.
- The first 2048 tile is celebrated, and play can continue.
- Unavailable or invalid browser storage falls back to a fresh board.

## Requirements

### Functional Requirements

- **FR-001** Provide keyboard and on-screen direction controls for a 4×4 board.
- **FR-002** Track score, best score, 2048 milestone, and game over.
- **FR-003** Use the local Nimble model to choose among legal moves. Show the most recent move and its source.
- **FR-004** Provide selectable turn delays, start/resume, pause, single-step, and takeover.
- **FR-005** Save current game, best score, and speed in the browser. Restore in manual control.
- **FR-006** Report a model failure and allow manual play to continue.
- **FR-007** Publish public source and local startup instructions.

### Key Entities
Game stores the grid, score, move count, and recent move. Preferences store best score and turn delay. A move decision carries a direction and source.

## Success Criteria

### Measurable Outcomes

- A fresh game starts with two tiles, and legal manual moves work with Ollama offline.
- Two or more legal directions are ranked by locally installed Nimble through its decision API.
- Changing the delay updates the next scheduled turn. Single-step commits at most one move.
- Pause, takeover, and reset prevent pending automated results from changing the board.
- An anonymous GitHub viewer can access the source and its quickstart.

## Assumptions

The initial release runs on the player's machine. The public deliverable is the repository.

## Verification additions

- **FR-008** Provide separate unit, HTTP integration, and browser test suites. The default verification path uses a controlled provider, and live browser verification uses the installed model.
- **FR-009** Provide an opt-in live model evaluation that reports move quality on fixed boards and performance on seeded games.
- **FR-010** Keep input guidance visible beside the board and the last completed move visible while Nimble thinks. Announce errors and game milestones.

## React inspector and model experiments

- **FR-011** Use React to render the game and preserve existing saves and controls.
- **FR-012** Provide a toggleable inspector that displays the original Ollama request and response, including returned probabilities. Keep completed exchanges selectable until reset or reload. Distinguish forced turns from model decisions.
- **FR-013** Compare zero-shot, one-shot, few-shot, and computed-feature prompts using paired seeds and identical turn limits. Report per-seed scores and tactical matches.

## Terminal game evaluation

- **FR-014** Run each prompt on the same set of at least eight seeds. Mark the game as a win when it first creates 2048, or as a loss when it runs out of moves.
- **FR-015** Report win rate and the distribution of highest tiles, with a checkpoint for completed games. Keep capped prompt comparisons available.
- **FR-016** Compare a separately labeled prompt informed by published 2048 position heuristics.

## Expectimax comparison

- **FR-017** Compare direct expectimax selection with Nimble selection from the same ranked expectimax evaluations. Use the eight benchmark seeds and the same terminal conditions.
- **FR-018** Report win rate, highest tiles by seed, and the number of assisted turns where Nimble differs from the solver’s first choice.
