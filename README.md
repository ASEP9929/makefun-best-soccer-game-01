[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/ASEP9929/makefun-best-soccer-game-01/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/ASEP9929/makefun-best-soccer-game-01/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

# Sunset Strikers — 5-a-side arcade soccer

An entry for [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600): a complete 5-a-side soccer game that runs in a desktop browser from static files, with no network request.

**Sunset Strikers** (orange) take on the **Harbor Waves** (teal) in a three-minute match under the lights. You control the highlighted player — the one nearest the ball switches in automatically — and shape the move: dribble, pass, press, and shoot.

## How to play

- **WASD / arrow keys** — move
- **Click** — pass toward a teammate (the game picks the best-aligned, freest receiver)
- **SPACE** — shoot at goal (aim with the mouse to pick a corner; shots rise)
- **SHIFT** — sprint (drains stamina; a tired player slows down)
- **P** — pause, **M** — mute, **R** — play again after full time

## What's in the game

- **A full match**: kickoff, a 3:00 clock counting down, goals, celebrations, and a full-time result screen.
- **Real football shape**: two teams of five (keeper, defenders, midfielder, forward), formation play, support runs, pressing, and a keeper who tracks the ball and dives at shots.
- **Ball physics**: passes travel to a leading receiver, shots rise off the grass with a shadow, and the keeper can parry a fast shot.
- **Stamina**: sprinting drains the tank; below 25% a player slows until it recovers.
- **Crowd and sound**: the stands bounce and the crowd roars on every goal, confetti falls, and every kick, whistle, and cheer is synthesized with WebAudio — no audio files.
- **Fair kickoffs**: the team taking kickoff gets a short grace period before anyone can steal the ball.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome, for example:

```sh
python3 -m http.server 8080 --directory game
```

No build step, no dependencies, no network requests. The source is split into single-job modules under `game/src/` (`config`, `pitch`, `ball`, `players`, `ai`, `scoreboard`, `audio`, `input`, `render`, `main`), each named for what it does.

## Screenshots

The cover (`1-attack.jpg`) shows a Sunset attack on the Harbor goal, mid-match; then kickoff, a goal celebration, and the full-time result.

## License

MIT — see [LICENSE](LICENSE).
