// 09-camera.js — broadcast follow camera: high on the south side, tracking
// the ball, with shake on shots and goals and a low dramatic angle for shots.
import * as THREE from 'three';
import { clamp, lerp } from './02-random.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.shake = 0;
    this.mode = 'broadcast'; // 'broadcast' | 'low'
    this.target = new THREE.Vector3(0, 0, 0);
    this.pos = new THREE.Vector3(0, 26, -30);
  }

  kick(amount) { this.shake = Math.max(this.shake, amount); }

  update(dt, ball, focus) {
    // focus point: between the ball and the controlled player
    const fx = (ball.pos.x + focus.pos.x) / 2;
    const fz = (ball.pos.z + focus.pos.z) / 2;
    let tx, ty, tz, lx, ly, lz;
    if (this.mode === 'low') {
      tx = ball.pos.x - 13; ty = 5.5; tz = ball.pos.z - 13;
      lx = ball.pos.x + 4; ly = 1.2; lz = ball.pos.z;
    } else {
      tx = fx * 0.55; ty = 25; tz = -31;
      lx = fx * 0.62; ly = 0; lz = 0;
    }
    const k = Math.min(1, dt * 3.2);
    this.pos.x = lerp(this.pos.x, tx, k);
    this.pos.y = lerp(this.pos.y, ty, k);
    this.pos.z = lerp(this.pos.z, tz, k);
    this.target.x = lerp(this.target.x, lx, k);
    this.target.y = lerp(this.target.y, ly, k);
    this.target.z = lerp(this.target.z, lz, k);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const s = this.shake * this.shake;
    const sx = (Math.random() - 0.5) * s * 1.4;
    const sy = (Math.random() - 0.5) * s * 1.0;
    this.camera.position.set(this.pos.x + sx, this.pos.y + sy, this.pos.z);
    this.camera.lookAt(this.target.x + sx, this.target.y + sy, this.target.z);
  }

  // raycast a screen point onto the pitch plane (y=0) for click-to-shoot
  screenToPitch(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return {
      x: clamp(hit.x, -31, 31),
      z: clamp(hit.z, -19, 19),
    };
  }
}
