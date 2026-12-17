# Expectimax full-game comparison

Both policies played the same eight seeds as the [prompt benchmark](2026-12-17-full-games.md). Games ended at 2048 or when legal moves ran out. The search used two moves of lookahead, or three with at most four empty cells. It averaged over possible tile positions and values using the game’s spawn probabilities. The assisted policy sent Nimble those same ranked values and used the answer it returned.

| Policy | Win rate | Median highest tile | Best tile | Mean turns to 2048 |
| --- | ---: | ---: | ---: | ---: |
| Expectimax | 8/8 (100%) | 2048 | 2048 | 969.9 |
| Nimble with expectimax | 8/8 (100%) | 2048 | 2048 | 959.5 |

Nimble selected the solver’s first-ranked move on 7,624 of 7,674 decisions (99.35%). Forced turns are excluded from this count. The hybrid retried transient Ollama errors on the same board.

| Seed | Expectimax turns | Assisted turns | Assisted moves differing from rank 1 |
| ---: | ---: | ---: | ---: |
| 173 | 965 | 964 | 7 |
| 901 | 980 | 950 | 4 |
| 3917 | 1032 | 951 | 6 |
| 5003 | 955 | 959 | 2 |
| 7919 | 960 | 960 | 6 |
| 104729 | 962 | 964 | 9 |
| 130363 | 939 | 950 | 6 |
| 196613 | 966 | 978 | 10 |

All 16 games reached a highest tile of 2048 at the stopping point.
The [per-game records](expectimax-full-games.jsonl) include the Nimble model digest and termination details.
