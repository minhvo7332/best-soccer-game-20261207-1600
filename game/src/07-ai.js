// 07-ai.js — brains for the nine AI players: press, support runs, GK dives,
// AI carriers that dribble, pass under pressure and shoot from range.
import { TUNE, PITCH, FORMATION } from './01-config.js';
import { clamp } from './02-random.js';

function steer(p, tx, tz, speed, dt) {
  const dx = tx - p.pos.x, dz = tz - p.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.15) { p.vel.multiplyScalar(Math.max(0, 1 - TUNE.friction * dt)); return; }
  const want = Math.min(speed, d * 4);
  p.vel.x += (dx / d) * want * TUNE.accel * dt * 0.12;
  p.vel.z += (dz / d) * want * TUNE.accel * dt * 0.12;
  const sp = Math.hypot(p.vel.x, p.vel.z);
  const max = speed;
  if (sp > max) { p.vel.x *= max / sp; p.vel.z *= max / sp; }
}

function goalX(team) { return team === 'home' ? PITCH.length / 2 : -PITCH.length / 2; }
function ownGoalX(team) { return team === 'home' ? -PITCH.length / 2 : PITCH.length / 2; }

// Where an AI player wants to be when its team does NOT have the ball.
function defensiveSpot(p, ball, home) {
  const gx = ownGoalX(p.team);
  const bx = clamp(ball.pos.x, -30, 30);
  const bz = clamp(ball.pos.z, -18, 18);
  // goal-side of the ball, shifted toward our own goal
  return { x: clamp(bx * 0.55 + gx * 0.35 + home.x * 0.15, -30, 30), z: clamp(bz * 0.6 + home.z * 0.4, -18, 18) };
}

function attackingSpot(p, ball, home) {
  const gx = goalX(p.team);
  const dir = p.team === 'home' ? 1 : -1;
  return {
    x: clamp(ball.pos.x * 0.4 + gx * 0.25 + home.x * 0.35 + dir * 4, -30, 30),
    z: clamp(ball.pos.z * 0.5 + home.z * 0.5, -18, 18),
  };
}

export function updateAI(ctx, dt) {
  const { ball, players, match } = ctx;
  const carrier = ball.owner;
  const ballLoose = !carrier;
  const ballTeam = carrier ? carrier.team : (ball.lastTouch || 'home');

  for (const p of players) {
    if (p.controlled) continue;
    const home = FORMATION[p.team][p.idx];
    const myGoal = ownGoalX(p.team);
    const theirGoal = goalX(p.team);

    // --- goalkeeper: hug the line, track the ball, dive at fast shots ---
    if (p.role === 'gk') {
      const targetZ = clamp(ball.pos.z * 0.55, -4.5, 4.5);
      const targetX = myGoal + (p.team === 'home' ? 1.6 : -1.6);
      let speed = TUNE.gkSpeed;
      // dive: ball screaming toward our goal
      const incoming = ball.vel.x * (p.team === 'home' ? -1 : 1) > 14 &&
        Math.abs(ball.pos.x - myGoal) < 16 && Math.abs(ball.pos.z) < 7;
      if (incoming && ball.pos.y < 3.2) {
        // sprint to the intercept point
        steer(p, myGoal + (p.team === 'home' ? 0.8 : -0.8), clamp(ball.pos.z, -4.5, 4.5), 12, dt);
        p.figure.animate(dt, p.speed, false, false);
        continue;
      }
      steer(p, targetX, targetZ, speed, dt);
      p.figure.animate(dt, p.speed, false, false);
      continue;
    }

    // --- outfield: chase a loose ball when closest of my team ---
    if (ballLoose) {
      const mates = players.filter((q) => q.team === p.team && q.role !== 'gk');
      const closest = mates.reduce((a, b) =>
        (Math.hypot(b.pos.x - ball.pos.x, b.pos.z - ball.pos.z) <
         Math.hypot(a.pos.x - ball.pos.x, a.pos.z - ball.pos.z) ? b : a));
      if (closest === p) {
        steer(p, ball.pos.x, ball.pos.z, TUNE.aiSpeed + 0.6, dt);
        p.figure.animate(dt, p.speed, false, false);
        continue;
      }
    }

    // --- carrier: dribble at goal, shoot in range, pass when pressed ---
    if (carrier === p) {
      const distGoal = Math.hypot(theirGoal - p.pos.x, p.pos.z);
      const presser = players.find((q) => q.team !== p.team && q.role !== 'gk' &&
        Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 2.2);
      if (distGoal < 17 && Math.abs(p.pos.z) < 10 && match.rng() < dt * 1.4) {
        match.aiShoot(p);
      } else if (presser && match.rng() < dt * 2.2) {
        match.aiPass(p);
      } else {
        // dribble: aim at the far post, swing wide of the nearest defender
        const dz = p.pos.z > 0 ? -3 : 3;
        steer(p, theirGoal - (p.team === 'home' ? 3 : -3), clamp(p.pos.z * 0.7 + dz, -14, 14), TUNE.aiSpeed, dt);
      }
      p.figure.animate(dt, p.speed, false, false);
      continue;
    }

    // --- everyone else: press or support ---
    if (ballTeam !== p.team) {
      // defending: nearest outfield presses the carrier, rest go goal-side
      const mates = players.filter((q) => q.team === p.team && q.role !== 'gk' && !q.controlled);
      const carrierPos = carrier ? carrier.pos : ball.pos;
      const closest = mates.reduce((a, b) =>
        (Math.hypot(b.pos.x - carrierPos.x, b.pos.z - carrierPos.z) <
         Math.hypot(a.pos.x - carrierPos.x, a.pos.z - carrierPos.z) ? b : a));
      if (closest === p) {
        steer(p, carrierPos.x, carrierPos.z, TUNE.aiSpeed + 0.8, dt);
      } else {
        const s = defensiveSpot(p, ball, home);
        steer(p, s.x, s.z, TUNE.aiSpeed * 0.8, dt);
      }
    } else {
      // attacking support run
      const s = attackingSpot(p, ball, home);
      steer(p, s.x, s.z, TUNE.aiSpeed * 0.85, dt);
    }
    p.figure.animate(dt, p.speed, false, false);
  }
}
