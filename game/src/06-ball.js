// 06-ball.js — the ball: classic black-and-white panel texture, gravity,
// bounce, rolling friction, and the volley window (airborne + incoming).
import * as THREE from 'three';
import { TUNE, PITCH } from './01-config.js';

function ballTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f8f8f8'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#141414';
  // pentagon patches in a soccer-ball-ish pattern
  const spots = [[32, 32], [96, 20], [160, 36], [224, 28], [64, 96], [128, 108], [192, 92], [16, 100], [240, 100]];
  for (const [x, y] of spots) {
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 14, py = y + Math.sin(a) * 14;
      i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Ball {
  constructor(scene) {
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(TUNE.ballRadius, 20, 16),
      new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.55 })
    );
    this.mesh.castShadow = true;
    scene.add(this.mesh);
    // soft contact shadow: a dark disc that stays on the turf under the ball
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(TUNE.ballRadius * 1.15, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.02;
    scene.add(this.shadow);
    this.pos = new THREE.Vector3(0, TUNE.ballRadius, 0);
    this.vel = new THREE.Vector3();
    this.owner = null; // Player dribbling it, or null when loose
    this.lastTouch = null; // team key of last touch
    this.spin = 0;
    this.reset();
  }

  reset() {
    this.pos.set(0, TUNE.ballRadius, 0);
    this.vel.set(0, 0, 0);
    this.owner = null;
    this.lastTouch = null;
    this.sync();
  }

  // A volley is on when the ball is airborne and travelling toward the player.
  volleyWindow(player) {
    if (this.pos.y < 0.7 || this.owner) return false;
    const dx = this.pos.x - player.pos.x, dz = this.pos.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 1.9) return false;
    const toPlayer = new THREE.Vector3(-dx, 0, -dz).normalize();
    const velH = new THREE.Vector3(this.vel.x, 0, this.vel.z);
    return velH.length() > 3 && velH.normalize().dot(toPlayer) > 0.2;
  }

  shoot(fromPlayer, dir, speed, lift) {
    this.owner = null;
    this.vel.set(dir.x * speed, lift, dir.z * speed);
    this.lastTouch = fromPlayer.team;
    this.pos.y = Math.max(this.pos.y, TUNE.ballRadius + 0.15);
  }

  pass(fromPlayer, targetPos) {
    this.owner = null;
    const dx = targetPos.x - this.pos.x, dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 1;
    const lead = 0.35; // pass ahead of the receiver's run
    this.vel.set((dx / dist) * TUNE.passSpeed, 1.5, (dz / dist) * TUNE.passSpeed);
    this.lastTouch = fromPlayer.team;
  }

  step(dt) {
    if (this.owner) {
      // dribble: glued just ahead of the owner's feet
      const fx = Math.cos(this.owner.facing), fz = -Math.sin(this.owner.facing);
      this.pos.set(
        this.owner.pos.x + fx * 0.85,
        TUNE.ballRadius,
        this.owner.pos.z + fz * 0.85
      );
      this.vel.copy(this.owner.vel).multiplyScalar(0.9);
      this.sync();
      return;
    }
    this.vel.y += TUNE.gravity * dt;
    const drag = 1 - TUNE.airDrag * dt;
    this.vel.x *= drag; this.vel.z *= drag;
    this.pos.addScaledVector(this.vel, dt);
    const r = TUNE.ballRadius;
    if (this.pos.y < r) {
      this.pos.y = r;
      if (this.vel.y < -1.5) this.vel.y = -this.vel.y * TUNE.bounce;
      else this.vel.y = 0;
      // rolling friction on the turf
      const f = Math.max(0, 1 - TUNE.groundFriction * dt);
      this.vel.x *= f; this.vel.z *= f;
    }
    // walls + goal mouths: bounce off the side walls, pass through the goal line
    const inMouth = Math.abs(this.pos.z) < PITCH.goalWidth / 2 && this.pos.y < PITCH.goalHeight;
    if (Math.abs(this.pos.x) > 32 - r && !inMouth) {
      this.pos.x = Math.sign(this.pos.x) * (32 - r);
      this.vel.x *= -0.55;
    }
    if (Math.abs(this.pos.z) > 20 - r) {
      this.pos.z = Math.sign(this.pos.z) * (20 - r);
      this.vel.z *= -0.55;
    }
    // net backstop
    if (Math.abs(this.pos.x) > 32 + PITCH.goalDepth - r) {
      this.pos.x = Math.sign(this.pos.x) * (32 + PITCH.goalDepth - r);
      this.vel.x *= -0.3;
    }
    this.sync();
  }

  sync() {
    this.mesh.position.copy(this.pos);
    this.spin += this.vel.length() * 0.016;
    this.mesh.rotation.set(this.spin * 0.4, this.spin * 0.7, 0);
    this.shadow.position.set(this.pos.x, 0.02, this.pos.z);
    const h = Math.max(0, Math.min(1, 1 - (this.pos.y - TUNE.ballRadius) / 9));
    this.shadow.material.opacity = 0.35 * h;
    const s = 1 + (1 - h) * 0.5;
    this.shadow.scale.set(s, s, 1);
  }
}
