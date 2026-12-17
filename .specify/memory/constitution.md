# Nimble 2048 Constitution

## Core Principles

### I. One Source of Game Rules
Manual and model turns MUST use the same engine for movement, scoring, spawns, and game-over detection.

### II. Player Control
The player MUST be able to pause or take over immediately without losing the current board. A stale response MUST never change the board.

### III. Local Play
Manual play MUST work without Ollama. Automated play MUST use the installed Nimble decision model, with game data staying on the machine.

### IV. Honest Move Attribution
Nimble MUST choose among legal directions when there is a choice. The interface MUST identify forced moves and report errors without substituting a concealed policy.

### V. Reproducible Delivery
The repository MUST include setup instructions, a Spec Kit feature record, and repeatable verification for rules and integration.

## Project Scope
A local browser game with a public source repository and an original presentation.

## Development Workflow
Keep the specification, implementation plan, and task completion aligned with observed behavior.

## Governance
Changes to these principles require updating this document and checking affected feature artifacts.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
