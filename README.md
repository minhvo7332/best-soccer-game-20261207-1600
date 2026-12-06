# Street Volley 3D: first-touch volleys under floodlights

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/minhvo7332/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/minhvo7332/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Built for [make.fun's best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600) ($100 in USDC).

**Thesis:** This entry is 5-a-side street soccer on a walled floodlit court where
the cross is the whole game: the ball comes in high, and a first-touch volley
— timed while it is still in the air — is the fastest way to score. Ground
shots are safe; volleys are decisive.

**Criterion #1, in my own words:** the judge must see, in the screenshots
alone, a recognisable pitch, two goals, two teams in different kits, a ball in
the air, a scoreboard and a clock, and a match that can end — no menu, no
caption, no promise in the README can stand in for a game visibly in progress.

## The game

A 3D WebGL street-soccer match (Three.js, vendored, zero network requests)
under four floodlight towers, with a crowd in the stands that jumps and throws
confetti when the ball crosses the line. You are #10 of the gold Alley Cats
against the red Rooftop Kings, 5v5, 3:00 on the clock.

- **Mechanic:** first-touch volleys — meet a cross while it is still airborne
  and SPACE turns it into a rising strike (faster, higher, camera kick, and a
  VOLLEY! flash). Ground shots, driven passes and slide tackles are the rest
  of the toolkit; sprinting drains stamina, so you pick your runs.
- **World:** a walled street court at night — striped turf with painted boxes
  and arcs, brick walls, floodlight towers, two stands of fans, and a lit
  city skyline behind them.
- **Modes:** Street Match (5v5, 3:00, kickoffs after every goal, full-time
  result) and Volley Drill (60 seconds, crosses keep coming, volley into the
  coloured rings in the goal for 50 points each).
- **Teams:** Alley Cats (gold) vs Rooftop Kings (red), each with a goalkeeper
  who tracks the ball and dives at fast shots, defenders who press, and
  attackers who make support runs. Control follows the ball: you are the
  carrier when your team has it, the nearest defender when it does not.
- **Feel:** a pass that travels with a lead, a shot that rises, a crowd that
  reacts — the stands jump and confetti falls on every goal, and the camera
  shakes on every volley.

## Controls

- **WASD / arrows** move, **SHIFT** sprint (stamina)
- **SPACE** shoot — a volley when the ball is airborne and incoming
- **X** pass to the best forward teammate, **C** slide tackle
- **CLICK** shoot at the clicked spot on the pitch
- **1** Street Match, **2** Volley Drill, **ENTER** kick off, **R** restart, **M** mute

## Run it

```sh
node serve.ts        # http://localhost:8080 — no build step, no network
```

`main.ts` hands the game in (`MAKEFUN_OUTPUT_DIR=out node main.ts`).

## Shots

1. `1-peak.jpg` — cover: 2nd half, 2–1, a cross hanging in the air for a first-time volley at the edge of the box
2. `2-kickoff.jpg` — opening formation, 0–0, ball on the spot
3. `3-goal.jpg` — the ball in the net, crowd up, confetti falling, GOAL!
4. `4-drill.jpg` — Volley Drill: rings in the goal, a cross on its way in, 120 pts banked
