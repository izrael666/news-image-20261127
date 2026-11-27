# The World Today — Friday 27 November 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/izrael666/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/izrael666/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A one-page newspaper that sums up Friday 27 November 2026 in a single picture:
Black Friday crowds and clicks, climate finance, OPEC+ in Vienna, EU energy
support, Japan holding rates — plus 9 brief items and 36 regional stories
across the Middle East, Europe, Africa, Asia-Pacific, the Americas, and
markets & tech. Fifty stories in all, drawn as a front page.

## How it works

`main.ts` (Node 22, standard library only) draws the page pixel by pixel
— masthead, lead story with a globe, four featured stories, the brief band,
six regional sections, a markets strip and a footer — then encodes it as a
PNG with its own CRC32 and zlib code. Nothing is fetched from the network;
the same input always writes the same bytes.

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `out/entry.png` (1024x1024, under 1 MiB) and runs a self-check:
PNG signature, dimensions, the 1 MiB cap and the 50-story count.

## Files

- `main.ts` — the program that draws the front page
- `LICENSE` — MIT
- `.makefun/owner.json` — the entrant's wallet
