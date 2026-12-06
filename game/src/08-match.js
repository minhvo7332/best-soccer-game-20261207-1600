// 08-match.js — the match itself: states (menu/kickoff/play/goal/fulltime),
// score + clock, kickoffs, goals, tackles, passes, volleys, and the drill mode.
import * as THREE from 'three';
import { PITCH, MATCH, TUNE, FORMATION, NAMES } from './01-config.js';
import { Player } from './05-players.js';
import { clamp, mulberry32, range } from './02-random.js';

export class Match {
  constructor(ball, pitch, onEvent) {
    this.ball = ball;
    this.pitch = pitch;
    this.onEvent = onEvent; // (type, data) -> HUD / audio / camera
    this.rng = mulberry32(7);
    this.mode = 'match'; // 'match' | 'drill'
    this.state = 'menu';
    this.score = { home: 0, away: 0 };
    this.clock = MATCH.durationSec;
    this.goalTimer = 0;
    this.lastScorer = null;
    this.drillScore = 0;
    this.drillTimer = 0;
    this.crossTimer = 0;
    this.targets = [];
    this.players = [];
    this.controlled = null;
    this.buildTeams();
  }

  buildTeams() {
    this.players = [];
    for (const team of ['home', 'away']) {
      for (let i = 0; i < MATCH.playersPerTeam; i++) {
        const role = FORMATION[team][i].role;
        const number = role === 'gk' ? 1 : team === 'home' ? [7, 4, 8, 10, 11][i] : [9, 2, 5, 10, 7][i];
        const p = new Player(team, i, role, number, NAMES[team][i], false);
        this.players.push(p);
      }
    }
    // you are home #10 (attacker, idx 3)
    this.controlled = this.players.find((p) => p.team === 'home' && p.idx === 3);
    this.controlled.controlled = true;
    this.controlled.figure.setControlled(true);
    for (const p of this.players) p.figure.group.visible = true;
  }

  addToScene(scene) {
    for (const p of this.players) scene.add(p.figure.group);
  }

  setMode(mode) {
    this.mode = mode;
    this.score = { home: 0, away: 0 };
    this.drillScore = 0;
    if (mode === 'drill') {
      this.clock = MATCH.drillSec;
      this.buildTargets();
    } else {
      this.clock = MATCH.durationSec;
      this.clearTargets();
    }
    this.kickoff(mode === 'drill' ? 'away' : 'home');
  }

  buildTargets() {
    // three rings hung in the away goal mouth: volley one for points
    const scene = this.pitch.scene;
    this.clearTargets();
    const colors = [0xffd23f, 0x4cc9f0, 0xf72585];
    const spots = [{ z: -3, y: 1.2 }, { z: 0, y: 2.2 }, { z: 3, y: 1.2 }];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9, 0.12, 10, 24),
        new THREE.MeshBasicMaterial({ color: colors[i] })
      );
      ring.position.set(31.2, spots[i].y, spots[i].z);
      ring.rotation.y = Math.PI / 2;
      scene.add(ring);
      this.targets.push(ring);
    }
  }

  clearTargets() {
    for (const t of this.targets) this.pitch.scene.remove(t);
    this.targets = [];
  }

  kickoff(kickingTeam) {
    // formations, ball centre, kicking team's attacker on the ball
    for (const p of this.players) {
      const f = FORMATION[p.team][p.idx];
      p.place(f.x, f.z);
      p.stamina = 100;
      p.tackleCd = 0;
      p.hasBall = false;
    }
    this.ball.reset();
    const kicker = this.players.find((p) => p.team === kickingTeam && p.role === 'att');
    this.ball.owner = kicker;
    this.ball.lastTouch = kickingTeam;
    kicker.hasBall = true;
    this.state = 'kickoff';
    this.kickoffTimer = 0.9;
    this.switchControl();
    this.onEvent('kickoff', { team: kickingTeam });
  }

  switchControl() {
    // control follows the ball: the owner when we have it, else our nearest outfielder
    const ball = this.ball;
    let next = this.controlled;
    if (ball.owner && ball.owner.team === 'home') {
      next = ball.owner;
    } else {
      const mates = this.players.filter((p) => p.team === 'home' && p.role !== 'gk');
      const ref = ball.owner ? ball.owner.pos : ball.pos;
      next = mates.reduce((a, b) =>
        (Math.hypot(b.pos.x - ref.x, b.pos.z - ref.z) < Math.hypot(a.pos.x - ref.x, a.pos.z - ref.z) ? b : a));
    }
    if (next !== this.controlled) {
      this.controlled.controlled = false;
      this.controlled.figure.setControlled(false);
      this.controlled = next;
      this.controlled.controlled = true;
      this.controlled.figure.setControlled(true);
    }
  }

  // --- player actions (human) ---
  humanShoot(volley, aimPoint) {
    const p = this.controlled;
    const ball = this.ball;
    if (ball.owner !== p && !volley) return false;
    const gx = PITCH.length / 2; // we attack +x
    let dir;
    if (aimPoint) {
      const dx = aimPoint.x - ball.pos.x, dz = aimPoint.z - ball.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      dir = { x: dx / d, z: dz / d };
    } else {
      // aim at the far post, biased by movement
      const post = p.pos.z > 0 ? -3.4 : 3.4;
      const dx = gx - ball.pos.x, dz = post - ball.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      dir = { x: dx / d, z: dz / d };
    }
    if (volley) {
      ball.shoot(p, dir, TUNE.volleySpeed, TUNE.volleyLift);
      this.onEvent('volley', { player: p });
    } else {
      ball.shoot(p, dir, TUNE.shotSpeed, TUNE.shotLift);
      this.onEvent('shoot', { player: p });
    }
    p.figure.animate(0, 0, true, false);
    return true;
  }

  humanPass() {
    const p = this.controlled;
    const ball = this.ball;
    if (ball.owner !== p) return false;
    // best mate: forward-most in our facing cone
    const fx = Math.cos(p.facing), fz = -Math.sin(p.facing);
    let best = null, bestScore = -1;
    for (const m of this.players) {
      if (m.team !== 'home' || m === p || m.role === 'gk') continue;
      const dx = m.pos.x - p.pos.x, dz = m.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      const score = (dx * fx + dz * fz) / d * 2 + (m.pos.x / 32) - d / 60;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best) return false;
    ball.pass(p, best.pos);
    this.onEvent('pass', { from: p, to: best });
    return true;
  }

  humanTackle() {
    const p = this.controlled;
    if (p.tackleCd > 0 || p.stamina < TUNE.tackleCost) return false;
    p.tackleCd = TUNE.tackleCooldown;
    p.stamina -= TUNE.tackleCost;
    p.figure.animate(0, 0, false, true);
    const ball = this.ball;
    if (ball.owner && ball.owner.team !== 'home') {
      const d = Math.hypot(ball.owner.pos.x - p.pos.x, ball.owner.pos.z - p.pos.z);
      if (d < TUNE.tackleRange) {
        const victim = ball.owner;
        victim.hasBall = false;
        ball.owner = null;
        ball.vel.set((this.rng() - 0.5) * 8, 3, (this.rng() - 0.5) * 8);
        ball.lastTouch = 'home';
        this.onEvent('tackle', { player: p });
        return true;
      }
    }
    return false;
  }

  aiShoot(p) {
    const gx = p.team === 'home' ? PITCH.length / 2 : -PITCH.length / 2;
    const post = p.pos.z > 0 ? -3.4 : 3.4;
    const dx = gx - this.ball.pos.x, dz = post - this.ball.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const volley = this.ball.volleyWindow(p);
    this.ball.shoot(p, { x: dx / d, z: dz / d }, volley ? TUNE.volleySpeed : TUNE.shotSpeed, volley ? TUNE.volleyLift : TUNE.shotLift);
    p.figure.animate(0, 0, true, false);
    this.onEvent(volley ? 'volley' : 'shoot', { player: p });
  }

  aiPass(p) {
    const mates = this.players.filter((m) => m.team === p.team && m !== p && m.role !== 'gk');
    if (!mates.length) return;
    const to = mates[Math.floor(this.rng() * mates.length)];
    this.ball.pass(p, to.pos);
    this.onEvent('pass', { from: p, to });
  }

  // --- per-frame update ---
  update(dt, input) {
    if (this.state === 'menu') return;
    if (this.state === 'kickoff') {
      this.kickoffTimer -= dt;
      if (this.kickoffTimer <= 0) { this.state = 'play'; this.onEvent('play', {}); }
    }
    if (this.state === 'goal') {
      this.goalTimer -= dt;
      if (this.goalTimer <= 0) this.kickoff(this.lastScorer === 'home' ? 'away' : 'home');
      return;
    }
    if (this.state === 'fulltime') return;
    if (this.state !== 'play') return;

    const ball = this.ball;
    const p = this.controlled;

    // --- human movement ---
    const ax = input.axis();
    const sprinting = input.sprint && p.stamina > 1 && (ax.x || ax.z);
    const speed = sprinting ? TUNE.sprintSpeed : TUNE.playerSpeed;
    p.vel.x += ax.x * speed * TUNE.accel * dt * 0.14;
    p.vel.z += ax.z * speed * TUNE.accel * dt * 0.14;
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (sp > speed) { p.vel.x *= speed / sp; p.vel.z *= speed / sp; }
    if (!ax.x && !ax.z) p.vel.multiplyScalar(Math.max(0, 1 - TUNE.friction * dt));
    if (sprinting) p.stamina = Math.max(0, p.stamina - TUNE.staminaDrain * dt);
    else p.stamina = Math.min(100, p.stamina + TUNE.staminaRegen * dt);
    p.figure.animate(dt, p.speed, false, false);

    // --- human actions ---
    if (input.wasPressed(' ')) {
      if (ball.volleyWindow(p)) this.humanShoot(true, null);
      else if (ball.owner === p) this.humanShoot(false, null);
    }
    if (input.wasPressed('x')) this.humanPass();
    if (input.wasPressed('c')) this.humanTackle();
    const click = input.consumeClick();
    if (click && ball.owner === p) {
      const aim = this.screenToPitch(click.clientX, click.clientY);
      if (aim) this.humanShoot(false, aim);
    }

    // --- possession: loose ball pickup + pass interception ---
    if (!ball.owner) {
      for (const q of this.players) {
        const d = Math.hypot(q.pos.x - ball.pos.x, q.pos.z - ball.pos.z);
        if (d < TUNE.dribbleRange && ball.pos.y < 1.3) {
          ball.owner = q; q.hasBall = true; ball.lastTouch = q.team;
          if (q.team === 'home') this.switchControl();
          break;
        }
        // intercept a fast pass
        if (d < 1.0 && ball.pos.y < 1.0 && Math.hypot(ball.vel.x, ball.vel.z) > 8 && this.rng() < 0.5) {
          ball.owner = q; q.hasBall = true; ball.vel.set(0, 0, 0); ball.lastTouch = q.team;
          if (q.team === 'home') this.switchControl();
          break;
        }
      }
    } else {
      ball.owner.hasBall = true;
    }

    // --- AI tackle attempts on the carrier ---
    if (ball.owner && ball.owner.team === 'home') {
      for (const q of this.players) {
        if (q.team === 'away' && q.role !== 'gk' && q.tackleCd <= 0) {
          const d = Math.hypot(q.pos.x - ball.owner.pos.x, q.pos.z - ball.owner.pos.z);
          if (d < 1.3 && this.rng() < dt * 1.8) {
            q.tackleCd = TUNE.tackleCooldown;
            q.figure.animate(0, 0, false, true);
            ball.owner.hasBall = false;
            ball.owner = null;
            ball.vel.set((this.rng() - 0.5) * 9, 2.5, (this.rng() - 0.5) * 9);
            ball.lastTouch = 'away';
            this.onEvent('tackled', { player: q });
            break;
          }
        }
      }
    }

    // --- goal? ---
    if (Math.abs(ball.pos.x) > 32 && Math.abs(ball.pos.z) < PITCH.goalWidth / 2 && ball.pos.y < PITCH.goalHeight) {
      this.goal(ball.pos.x > 0 ? 'home' : 'away');
      return;
    }
    // ball behind the goal line outside the mouth: dead ball, kickoff to the other side
    if (Math.abs(ball.pos.x) > 33.5) {
      this.kickoff(ball.pos.x > 0 ? 'away' : 'home');
      return;
    }

    // --- clock ---
    this.clock -= dt;
    if (this.mode === 'drill') {
      this.drillTimer -= dt;
      this.crossTimer -= dt;
      if (this.crossTimer <= 0) { this.crossTimer = 4; this.drillCross(); }
      if (this.clock <= 0) { this.clock = 0; this.fullTime(); return; }
    } else if (this.clock <= 0) {
      this.clock = 0;
      this.fullTime();
      return;
    }

    // --- drill target hits ---
    if (this.mode === 'drill' && !ball.owner && Math.abs(ball.pos.x) > 31) {
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        const dz = ball.pos.z - t.position.z, dy = ball.pos.y - t.position.y;
        if (Math.hypot(dz, dy) < 1.1) {
          this.drillScore += 50;
          this.onEvent('target', { points: 50, ring: i });
          ball.pos.set(0, 0.4, 0); ball.vel.set(0, 0, 0);
          break;
        }
      }
    }
    this.switchControlThrottled(dt);
  }

  switchControlThrottled(dt) {
    this._swT = (this._swT || 0) - dt;
    if (this._swT <= 0) { this._swT = 0.4; this.switchControl(); }
  }

  drillCross() {
    // a winger floats a cross in for a first-time volley
    const side = this.rng() < 0.5 ? -1 : 1;
    this.ball.owner = null;
    this.ball.pos.set(18 + range(this.rng, -4, 4), 4.5 + range(this.rng, 0, 2), side * 13);
    const target = this.controlled.pos;
    const dx = target.x - this.ball.pos.x, dz = target.z - this.ball.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    this.ball.vel.set((dx / d) * 9, -1, (dz / d) * 9);
    this.ball.lastTouch = 'away';
    this.onEvent('cross', {});
  }

  goal(team) {
    this.score[team]++;
    this.lastScorer = team;
    this.state = 'goal';
    this.goalTimer = TUNE.goalResetSec;
    this.ball.owner = null;
    this.pitch.burst(this.ball.pos.x * 0.8, 4, this.ball.pos.z);
    this.onEvent('goal', { team, score: { ...this.score } });
  }

  fullTime() {
    this.state = 'fulltime';
    this.onEvent('fulltime', { score: { ...this.score }, drillScore: this.drillScore });
  }

  restart() {
    this.score = { home: 0, away: 0 };
    this.drillScore = 0;
    this.clock = this.mode === 'drill' ? MATCH.drillSec : MATCH.durationSec;
    this.kickoff('home');
  }

  // filled in by main.js (needs the camera)
  screenToPitch() { return null; }
}
