# SKYDUEL — Canyon Run

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Lightbeteceh/best-flight-game-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Lightbeteceh/best-flight-game-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A bold, flat-shaded flight race through a faceted red-rock canyon.
Twelve striped gates, one rival ace on your wing, no brakes.

![SKYDUEL action](screenshots/1-action.jpg)

## Play

Open `game/index.html` in any desktop browser. Fully offline — no
network, no build step, no dependencies.

- **Steer** — Arrow keys / A,D, or mouse
- **Climb / dive** — Up / Down arrows
- **Throttle** — W / S
- **Boost** — Space (refills when you clear a gate)
- **Camera** — C toggles chase view and cockpit view
- **Pause** — P · **Restart** — R · **Title** — T
- **Difficulty** — 1 Rookie, 2 Ace, 3 Legend on the title screen

Clear each numbered ring, stay off the canyon walls, and beat the
rival to the chequered finish line. Dead-centre gates score triple.
Crashing costs points and time while you recover.

## How it is built

- `game/sim.js` — deterministic simulation (seeded course, gate
  scoring, rival AI with rubber-banding, crash/respawn). Pure logic,
  no DOM, so it runs identically in the browser and under Node.
- `game/render.js` — flat-colour poster renderer on a 1280×800 canvas:
  banded sky, faceted canyon walls, striped physical gates, a huge
  hero aeroplane, big readable HUD numerals. No gradients, no glow.
- `game/app.js` — keyboard/mouse input, screens, main loop, plus
  deterministic staged scenes (`?shot=action|cockpit|title|finish`)
  used to capture the screenshots from the real engine.
- `test/unit.mjs` — simulation tests: `node test/unit.mjs`
- `main.ts` — entry builder (Node 22, standard library only) that
  assembles `game/` + `screenshots/` and writes the dossier with the
  kit's `buildDossier` from `vendor/makefun-game.ts`.

Fonts are Liberation Serif Bold and Liberation Sans Bold (SIL OFL 1.1),
bundled in `game/fonts/` so the game renders identically offline.
