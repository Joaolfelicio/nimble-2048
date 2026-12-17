# Move API

`POST /api/move` accepts an application/json body containing a `board`. The server computes legal moves and makes one local decision request when there are multiple choices.

Success returns `{ "direction": "left", "source": "nimble" }` or a forced direction. Invalid input or a terminal board returns 400. An unavailable provider or invalid model choice returns 502. A timed-out provider returns 504.
