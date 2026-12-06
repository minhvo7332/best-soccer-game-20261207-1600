// 12-shots.js — staged, seeded mid-game states for screenshots.
// The cover is never the first frame of play: ?shot=peak drops the camera
// into a cross already in the air, score 2–1, second half, box full.
import { FORMATION } from './01-config.js';
import { mulberry32 } from './02-random.js';

function placeSquad(match, spots) {
  // spots: [{team, idx, x, z}]
  for (const s of spots) {
    const p = match.players.find((q) => q.team === s.team && q.idx === s.idx);
    if (p) { p.place(s.x, s.z); p.facing = s.team === 'home' ? 0 : Math.PI; }
  }
}

export function applyShot(ctx, name, seed) {
  const { match, ball, pitch, camera, hud } = ctx;
  match.rng = mulberry32(seed || 7);
  hud.showMenu(false);
  camera.mode = 'broadcast';

  if (name === 'peak') {
    // COVER: 2nd half, 2–1, a cross hanging in the air for a first-time volley.
    match.setMode('match');
    match.score = { home: 2, away: 1 };
    match.clock = 72;
    match.state = 'play';
    match.kickoffTimer = 0;
    placeSquad(match, [
      { team: 'home', idx: 0, x: -29.5, z: 0 },
      { team: 'home', idx: 1, x: -14, z: -10 },
      { team: 'home', idx: 2, x: -12, z: 8 },
      { team: 'home', idx: 3, x: 23, z: -1 }, // you, at the edge of the box
      { team: 'home', idx: 4, x: 18, z: 7 },
      { team: 'away', idx: 0, x: 29.5, z: -1 },
      { team: 'away', idx: 1, x: 24, z: -6 },
      { team: 'away', idx: 2, x: 25, z: 5 },
      { team: 'away', idx: 3, x: 14, z: -8 },
      { team: 'away', idx: 4, x: 10, z: 4 },
    ]);
    match.controlled = match.players.find((p) => p.team === 'home' && p.idx === 3);
    for (const p of match.players) { p.controlled = p === match.controlled; p.figure.setControlled(p === match.controlled); }
    ball.owner = null;
    ball.pos.set(13, 6.5, -11);
    ball.vel.set(7, 9, 7); // slow, high cross — still hanging at screenshot time
    ball.lastTouch = 'away';
    ball.sync();
    pitch.crowdExcitement = 0.8;
    camera.mode = 'low';
    camera.pos.set(8, 5.5, -14);
    camera.target.set(20, 1.5, -2);
    hud.flash('', 0.01);
    hud.update(match);
    return;
  }

  if (name === 'goal') {
    // Ball in the net, crowd up, confetti falling, GOAL! on screen.
    match.setMode('match');
    match.score = { home: 1, away: 0 };
    match.clock = 131;
    match.state = 'goal';
    match.goalTimer = 2.2;
    match.lastScorer = 'home';
    placeSquad(match, [
      { team: 'home', idx: 0, x: -29.5, z: 0 },
      { team: 'home', idx: 1, x: -6, z: -8 },
      { team: 'home', idx: 2, x: -4, z: 9 },
      { team: 'home', idx: 3, x: 26, z: 1 }, // scorer, arms up by the goal
      { team: 'home', idx: 4, x: 20, z: -5 },
      { team: 'away', idx: 0, x: 30.5, z: 2 },
      { team: 'away', idx: 1, x: 22, z: -7 },
      { team: 'away', idx: 2, x: 24, z: 6 },
      { team: 'away', idx: 3, x: 8, z: -6 },
      { team: 'away', idx: 4, x: 6, z: 5 },
    ]);
    ball.owner = null;
    ball.pos.set(32.6, 0.8, 0.5);
    ball.vel.set(0, 0, 0);
    ball.sync();
    pitch.burst(30, 5, 0);
    pitch.crowdExcitement = 1;
    camera.mode = 'low';
    camera.pos.set(14, 4.5, -13);
    camera.target.set(28, 1.5, 0);
    hud.flash('GOAL!<small>ALLEY CATS 1 – 0 ROOFTOP KINGS</small>', 30);
    hud.update(match);
    return;
  }

  if (name === 'drill') {
    // Volley drill: rings in the goal, a cross on its way in, 120 pts banked.
    match.setMode('drill');
    hud.setMode('drill');
    match.drillScore = 120;
    match.clock = 32;
    match.state = 'play';
    placeSquad(match, [
      { team: 'home', idx: 3, x: 20, z: 0 },
      { team: 'home', idx: 4, x: 12, z: 8 },
      { team: 'home', idx: 1, x: -10, z: -6 },
      { team: 'away', idx: 0, x: 29.5, z: 0 },
      { team: 'away', idx: 3, x: 8, z: -8 },
    ]);
    ball.owner = null;
    ball.pos.set(10, 6, -10);
    ball.vel.set(6, 9.5, 6);
    ball.lastTouch = 'away';
    ball.sync();
    pitch.crowdExcitement = 0.4;
    camera.pos.set(4, 22, -30);
    camera.target.set(14, 0, 0);
    hud.update(match);
    return;
  }

  // 'kickoff' (default): opening formation, 0–0, ball on the spot.
  match.setMode('match');
  match.score = { home: 0, away: 0 };
  match.clock = 180;
  match.state = 'kickoff';
  match.kickoffTimer = 0.9;
  for (const p of match.players) {
    const f = FORMATION[p.team][p.idx];
    p.place(f.x, f.z);
  }
  ball.reset();
  const kicker = match.players.find((p) => p.team === 'home' && p.role === 'att');
  ball.owner = kicker;
  ball.lastTouch = 'home';
  camera.pos.set(0, 25, -31);
  camera.target.set(0, 0, 0);
  hud.update(match);
}
