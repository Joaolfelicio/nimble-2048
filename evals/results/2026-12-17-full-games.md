# Nimble full-game comparison

Run on December 16–17, 2026, with `nimble:latest` (model digest prefix `13ae0a506102`).
Each prompt played the same eight seeds under the same spawn rules. Each game ended at the first 2048 tile or when legal moves ran out.
Six games finished before Ollama returned a server error. Those results were retained, and the remaining games ran one at a time.

| Prompt | Wins | Win rate | Median highest tile | Best tile | Seeds above baseline tile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 0/8 | 0% | 128 | 256 | — |
| One-shot | 0/8 | 0% | 192 | 512 | 4 |
| Few-shot | 0/8 | 0% | 192 | 512 | 5 |
| Computed board features | 0/8 | 0% | 256 | 512 | 6 |
| Researched strategy | 0/8 | 0% | 192 | 512 | 4 |

The median averages the two middle outcomes, so it can fall between tile sizes.

## Highest tile by seed

| Seed | Current | One-shot | Few-shot | Computed board features | Researched strategy |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 173 | 256 | 256 | 512 | 512 | 128 |
| 901 | 256 | 128 | 128 | 256 | 512 |
| 3917 | 256 | 64 | 128 | 256 | 256 |
| 5003 | 64 | 128 | 128 | 256 | 128 |
| 7919 | 128 | 256 | 512 | 256 | 128 |
| 104729 | 128 | 128 | 256 | 256 | 256 |
| 130363 | 128 | 256 | 128 | 256 | 512 |
| 196613 | 128 | 512 | 256 | 256 | 128 |

The benchmark recorded 9,282 turns across the 40 completed games.

The researched prompt favors descending tiles anchored in a corner, free cells, and adjacent tiles with similar values. These heuristics draw on [Rodgers and Levine’s study](https://phil.rodgers.ai/papers/2048_CIG2014.pdf#page=2) and [Robert Xiao’s 2048 AI](https://github.com/nneonneo/2048-ai).

The [per-game data](2026-12-17-full-games.jsonl) includes the full model digest, turns, scores, and termination reasons.
