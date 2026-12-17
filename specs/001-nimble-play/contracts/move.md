# Move API

`POST /api/move` accepts an application/json body containing a `board`. The server computes legal moves and makes one local decision request when there are multiple choices.

Success returns `{ "direction": "left", "source": "nimble" }` or a forced direction. Invalid input or a terminal board returns 400. An unavailable provider or invalid model choice returns 502. A timed-out provider returns 504.

Pass `"inspect": true` alongside `board` to receive a `trace` when an Ollama exchange was attempted. The trace contains `request.url`, `request.method`, `request.headers`, and the original JSON string in `request.body`. `response` contains the upstream status and original text body, or is null when no response was received. Error responses can include a trace. Forced turns have no trace.
