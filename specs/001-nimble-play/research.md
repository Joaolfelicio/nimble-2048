# Research

- [Ollama's Nimble model card](https://ollama.com/library/nimble) specifies `POST /v1/systemone`, a choice question with at least two options, and a typed chosen value. A singleton legal move is forced by the game engine.
- Include the current grid and deterministic previews before spawning. Useful facts include merge points, free cells and the largest tile's position. Nimble makes the final choice.
- Use cancellation and an identity check for pending work, since completion can race with a pause or reset. Schedule at most one timer and one active decision per controller.
