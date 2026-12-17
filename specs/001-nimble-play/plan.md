# Implementation Plan: Manual and Nimble play

## Summary

Build an original responsive browser game and a small local server that asks Ollama's Nimble decision endpoint to choose a direction.

## Technical Context

Node.js 22+ and native browser modules. No runtime dependencies. Node serves static files and proxies only the board decision operation. Browser storage is versioned. Native Node tests cover repeatable engine, controller, and endpoint behavior.

## Constitution Check

One engine handles all turns. The controller discards stale decisions. Providers stay on loopback. The engine identifies forced moves separately, and errors pause automated play.

## Project Structure

### Documentation (this feature)

This directory records requirements, design, verification, and tasks. The repository README provides the operator entry point.

### Source Code (repository root)

- `public/game.js` owns rules and scoring.
- `public/player.js` coordinates automation, timers, and cancellation.
- `src/App.jsx`, `src/useGame.js`, and `src/Inspector.jsx` render the React interface, coordinate saves, and display the exact exchanges.
- `server.js` serves the app and handles board decisions.
- `test/` exercises rules, concurrency, and the local provider contract.

## Complexity Tracking

A local server keeps the browser and API same-origin and avoids exposing the Ollama service.

## Verification and design review

Use Playwright for browser interactions with a controlled test server and a separate opt-in Ollama run. Use the production move adapter to evaluate tactical board fixtures and seeded rollouts. Compare rollout scores with a seeded random legal-move baseline on the same initial seeds. Keep model evaluation separate from correctness tests.

## React inspector and prompt comparisons

Build JSX into the app’s static browser entry point with esbuild. Keep game and autoplay rules shared. Add an optional trace to the existing move endpoint. Keep exchanges in page memory with turn selection separate from game progression. Compare prompt variants through the existing Ollama adapter on the same seeds and turn budget.

## Terminal game evaluation

Reuse the game engine, seeded spawn generator, and Nimble adapter. Pair every prompt with the same set of seeds, end play at the first 2048 tile or when legal moves are exhausted, and report win rate and highest tiles. Record the variant, seed, result, and local model digest in a resumable checkpoint.
