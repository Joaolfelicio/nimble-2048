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
- `public/app.js` binds the UI and storage.
- `server.js` serves the app and handles board decisions.
- `test/` exercises rules, concurrency, and the local provider contract.

## Complexity Tracking

A local server keeps the browser and API same-origin and avoids exposing the Ollama service.

## Verification and design review

Use Playwright for browser interactions with a controlled test server and a separate opt-in Ollama run. Use the production move adapter to evaluate tactical board fixtures and seeded rollouts. Compare rollout scores with a seeded random legal-move baseline on the same initial seeds. Keep model evaluation separate from correctness tests.
