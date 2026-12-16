# forgers-gallery

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/doyokol/forgers-gallery/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/doyokol/forgers-gallery/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**The Forger's Gallery** — a spot-the-difference game about art forgery. You are the
gallery's authenticator: six paintings hang beside their suspect copies, and a forger
has quietly altered 8–9 details in each copy — a repainted sail, a vanished sled, a
clock telling the wrong time, an octopus that gained a bow. Circle every altered
detail, on either picture, before the exhibition opens.

## How to play

- **Click / tap** either painting where the two disagree. Found details get a red-pencil
  ring on both pictures; the counter at the top tracks how many are still hiding.
- **Wrong marks cost** 5 seconds and 40 points. Five wrong marks — or an empty clock —
  and the forgery goes on the wall (the missed details are then revealed).
- **💡 Hint (H)** — a shrinking circle narrows the search, 3 per case, −50 points.
- **◐ Blink-compare (hold B)** — the original flickers over the copy; altered details jump.
- **🔍 Magnifying lens (M)** — a 2.1× lens follows your pointer over either painting.
- **Keyboard** — arrows move a reticle, Tab switches painting, Enter marks, P pauses.
- Streaks pay bonus points; finishing fast and clean earns up to ★★★ per case.
  Progress, stars and best scores persist in `localStorage`.

Six cases — Harbour at Dawn, Alpine Village, The Desert Caravan, The Greenhouse,
The Toy Shop Window, The Coral Reef — every painting drawn from scratch in canvas
vector shapes, with synthesized WebAudio sound. No images, no libraries, no network:
the whole game is the static `game/` folder and plays offline.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Screenshot scenes used for
the entry live at `?shot=play`, `?shot=menu`, `?shot=blink` and `?shot=complete`
(add `&seed=7` for the exact frames in `screenshots/`).

The entrypoint the grader runs is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun
library in `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=g1dy45zy&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
