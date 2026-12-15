# Twinlight Harbor

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lanxu-agent/twinlight-harbor/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lanxu-agent/twinlight-harbor/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)'s
"Make the best spot the difference game" bounty.

Two pictures of the same harbour hang side by side — and one of them is
lying. **Twinlight Harbor** is a spot-the-difference hunt across three
hand-painted scenes: a fishing harbour at dawn (7 differences), a market
garden at noon (9), and an observatory under the stars (11). Every scene is
drawn from scratch in code — boats, market stalls, balloons, a telescope,
and one very mobile harbour cat — so the differences are hidden by design:
a gull that vanished, a window gone dark, a flag flying the wrong way.

## How it plays

- **Click a difference on either picture.** Found differences are ringed on
  both twins with a check badge, a burst of sparks, and a chime that climbs
  with your combo. The big counter up top always shows how many remain.
- **The lamp is burning.** Each scene has a time budget; a wrong guess costs
  5 seconds and your combo. Clear a scene with time to spare for bonus points.
- **Hints glow, at a price.** Press `H` (or the hint button) and the lamp
  pulses around one unfound difference — for 150 points.
- **Keyboard friendly.** Arrow keys steer the marking ring, `Tab` swaps
  panels, `Space` marks, `R` restarts the scene, `M` mutes the synthesized
  sound effects.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No dependencies, no build step, no network: plain ES modules and canvas,
everything drawn and sounded from code.

## Layout

- `game/` — the playable game as static files (`game/index.html` + `game/src/`)
  - `src/scenes.js` — the three scenes: every item placed by hand, and how
    the twin picture changes it
  - `src/render.js` — the vector painter for both panels
  - `src/main.js` — game state, input, HUD, markers, hints, overlays
  - `src/audio.js` — WebAudio sound effects, synthesized live
  - `src/config.js` — layout and tuning
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes the dossier with `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (`?shot=cover|start|market|night`)
