# THE WORLD TODAY — Saturday 28 November 2026

[![make.fun bounty](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/Zikri167/makefun-news-image-20261128-v2/rank.svg)](https://make.fun/bounty/news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/Zikri167/makefun-news-image-20261128-v2/reward.svg)](https://make.fun/bounty/news-image-20261128)

A one-page newspaper front page summing up the world's news of
Saturday 28 November 2026, drawn entirely by `main.ts` (Node 22,
standard library only) as a 1024x1024 PNG.

The lead story is the blast beside a school in Asadabad, Kunar,
Afghanistan — 7 pupils killed, nearly 100 injured — drawn as a
sunset scene with layered mountains, the school, a layered fireball
and drifting smoke. Four more stories follow, each with its own
country chip and its own picture: a record drone night over Russia,
a Houthi missile intercepted over Riyadh, an Israeli strike killing
2 MSF staff in Gaza, and the Liberals ending 12 years of Labor in
Victoria, Australia. An IN BRIEF strip covers Taiwan, Spain,
Germany, Kenya, Peru, the US action in the Gulf of Oman, Uganda's
mRNA Ebola vaccine trial and the markets, with a market ticker at
the foot of the page.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `out/entry.png`. The program uses no network, no clock
and no unseeded randomness — two runs write identical bytes.

Entry for the make.fun bounty: https://make.fun/bounty/news-image-20261128
