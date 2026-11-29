[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mama780909-lgtm/fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mama780909-lgtm/fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Rooftop Rumble — a two-player fighting game

Two fighters, one keyboard, one neon rooftop. Kip, the Swift Striker, against
Garr, the Long Reach. First to 2 rounds wins; each round lasts 60 seconds.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step — every sound is synthesized
live with WebAudio.

- **P1 — Kip:** A / D move, W jump, S crouch & block, F snap jab, G rising kick
- **P2 — Garr:** ← / → move, ↑ jump, ↓ crouch & block, `,` long straight, `.` sweep crush
- **Enter** starts the match and rematches; **M** mutes.

Kip is fast with short reach; Garr starts slow but his arms cover half the
roof and his sweep hits hard. Crouching blocks any hit down to 1 chip damage.
Health bars carry a white ghost bar, hits freeze the action for a beat, and
sparks, knockback, screen shake and a synthesized soundscape sell every blow.

## Layout

- `game/index.html` — the page; `game/src/` — one job per file: `config`
  (tuning), `world` (fight logic), `render` (canvas drawing), `input`
  (keyboard), `audio` (synthesized SFX), `shots` (staged screenshot scenes),
  `main` (boot + loop)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game: title, a mid-fight clash,
  the K.O., and the win screen

## License

MIT — see `LICENSE`.
