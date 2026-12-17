# Data Model

- Game.board is a 4×4 array of zeroes or powers of two. Zero denotes an empty cell.
- Game.score and Game.moves are nonnegative integers. Game.lastMove is null or a direction and its player, Nimble, or forced source.
- Save.version is 1. Save.game, Save.best, and Save.delay survive reloads. Automation state is session-only.
- Decision.direction is up, right, down, or left. Decision.source is nimble or forced.
