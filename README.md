# TIDELEDGER — a fishing day, kept in a ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mertazyzik/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mertazyzik/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**TIDELEDGER** is an original fishing game built for the
[make.fun bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
You fish a dusk lake from a lantern-lit dock: the fish you can see
swimming under the water are the fish that can bite, each with its own
depth, temper and price. Every catch is counted in the ledger panel
beside the water — logbook, day worth, quota and shop — so the day's
story is always on screen.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. No build step, no
network requests, no libraries — plain static files.

| Input | Action |
|---|---|
| Hold SPACE / mouse, release | Charge the cast, throw the bobber |
| SPACE / click on the BITE | Strike and hook the fish |
| Hold SPACE / mouse | Reel in — let go when it surges |
| A / D or 1-3, or click a tab | Change spot (Reed Shallows, Lantern Deep, Moon Channel) |
| W / S | Set the lure depth |
| L / TAB | Logbook & shop overlay |
| Click panel buttons | Sell the creel, buy bait and rods |
| ENTER | Start / fish tomorrow |
| P / M / R | Pause / mute / restart the day |

## The game

- **Water you can read** — three spots with their own light and depth
  bands, visible fish with species colours and patterns, light rays,
  weed, ripples, rain and mist. Weather turns through the day and
  changes how eagerly fish bite.
- **A cast with intent** — aim with the mouse, charge the power meter,
  set the lure depth with W/S, and watch interested fish drift over
  with a "?" before they nibble, then bite.
- **A fight you read, not mash** — hold to reel, watch the tension bar,
  and let go when the fish surges or the line snaps. Tired fish come
  to hand; strong ones run the spool empty if you let them.
- **Eight invented species** — Ember Minnow to the legendary Golden
  Ledgerfish, each weighed, priced and entered in the logbook with
  rarity, spot and time.
- **A day worth counting** — dawn-to-dusk clock, daily quota, catch
  counter, coins and day worth always visible; sell the creel and buy
  glow grubs, moon shrimp and better rods in the shop.
- **Sound** — synthesised WebAudio only (cast whoosh, bobber plop,
  bite bell, reel clicks, catch arpeggio); no audio files. `M` mutes.
- **Staging** — `?shot=cover|title|catch|log&seed=1` poses the real
  game for screenshots.

## Layout

- `game/` — the static game: `index.html` plus one-job modules in
  `src/` (`config`, `random`, `species`, `audio`, `game`, `render`,
  `shots`, `main`).
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only): copies
  `game/` + `screenshots/` to `/output` and writes `dossier.json`. It
  clears only the contents of the output directory, never the
  directory itself (the grader mounts `/output`).
- `screenshots/` — four real renders of the game in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
