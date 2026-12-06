// 04-pitch.js — the floodlit street court: striped turf with painted lines,
// goals with nets, floodlight towers, brick walls, stands full of fans,
// a city skyline, and the confetti burst for goals.
import * as THREE from 'three';
import { PITCH } from './01-config.js';
import { mulberry32, range } from './02-random.js';

function pitchTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 640;
  const g = c.getContext('2d');
  const W = 1024, H = 640, m = 28; // margin in px (apron)
  // mowing stripes
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? '#2f7a4c' : '#2a6f45';
    g.fillRect(m + (i * (W - 2 * m)) / 16, m, (W - 2 * m) / 16 + 1, H - 2 * m);
  }
  // asphalt apron
  g.strokeStyle = '#23272e'; g.lineWidth = 56;
  g.strokeRect(m - 28, m - 28, W - 2 * m + 56, H - 2 * m + 56);
  const px = (x) => m + ((x + PITCH.length / 2) / PITCH.length) * (W - 2 * m);
  const pz = (z) => m + ((z + PITCH.width / 2) / PITCH.width) * (H - 2 * m);
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.fillStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 4;
  g.strokeRect(px(-32), pz(-20), px(32) - px(-32), pz(20) - pz(-20)); // boundary
  g.beginPath(); g.moveTo(px(0), pz(-20)); g.lineTo(px(0), pz(20)); g.stroke(); // halfway
  g.beginPath(); g.arc(px(0), pz(0), 62, 0, Math.PI * 2); g.stroke(); // centre circle
  g.beginPath(); g.arc(px(0), pz(0), 5, 0, Math.PI * 2); g.fill(); // centre spot
  for (const s of [-1, 1]) { // penalty boxes + goal boxes + arcs + spots
    const x0 = s * 32, x1 = s * (32 - 13), x2 = s * (32 - 5.5);
    g.strokeRect(Math.min(px(x0), px(x1)), pz(-15), Math.abs(px(x1) - px(x0)), pz(15) - pz(-15));
    g.strokeRect(Math.min(px(x0), px(x2)), pz(-9), Math.abs(px(x2) - px(x0)), pz(9) - pz(-9));
    g.beginPath(); g.arc(px(s * (32 - 8)), pz(0), 5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px(s * (32 - 13)), pz(0), 52, s > 0 ? Math.PI * 0.62 : -Math.PI * 0.38, s > 0 ? Math.PI * 1.38 : Math.PI * 0.38); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function windowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1226'; g.fillRect(0, 0, 64, 128);
  const rng = mulberry32(99);
  for (let y = 8; y < 120; y += 14) for (let x = 8; x < 56; x += 14) {
    g.fillStyle = rng() < 0.45 ? (rng() < 0.7 ? '#ffd98a' : '#9fd8ff') : '#131a33';
    g.fillRect(x, y, 9, 9);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Pitch {
  constructor(scene) {
    this.scene = scene;
    this.crowdExcitement = 0; // 0..1, decays; drives the stands jumping
    this.confettiLife = 0;
    const rng = mulberry32(20261207);

    // ground: turf plane + dark apron around it
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH.length + 14, PITCH.width + 14),
      new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.9, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // goals: posts, crossbar, net
    this.goals = [];
    for (const s of [-1, 1]) {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.35, metalness: 0.4 });
      const postGeo = new THREE.CylinderGeometry(0.12, 0.12, PITCH.goalHeight, 10);
      for (const z of [-PITCH.goalWidth / 2, PITCH.goalWidth / 2]) {
        const p = new THREE.Mesh(postGeo, mat);
        p.position.set(0, PITCH.goalHeight / 2, z);
        p.castShadow = true;
        group.add(p);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, PITCH.goalWidth + 0.24, 10), mat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0, PITCH.goalHeight, 0);
      bar.castShadow = true;
      group.add(bar);
      // net: back + sides + top, semi-transparent grid
      const netMat = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.35, side: THREE.DoubleSide, wireframe: true });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalWidth, PITCH.goalHeight, 10, 6), netMat);
      back.position.set(s * -PITCH.goalDepth, PITCH.goalHeight / 2, 0);
      back.rotation.y = Math.PI / 2;
      group.add(back);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalDepth, PITCH.goalWidth, 4, 10), netMat);
      top.rotation.x = -Math.PI / 2;
      top.position.set(s * -PITCH.goalDepth / 2, PITCH.goalHeight, 0);
      group.add(top);
      for (const z of [-PITCH.goalWidth / 2, PITCH.goalWidth / 2]) {
        const side = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalDepth, PITCH.goalHeight, 4, 6), netMat);
        side.position.set(s * -PITCH.goalDepth / 2, PITCH.goalHeight / 2, z);
        group.add(side);
      }
      group.position.set(s * PITCH.length / 2, 0, 0);
      scene.add(group);
      this.goals.push(group);
    }

    // floodlight towers at the four corners
    this.lamps = [];
    for (const [x, z] of [[-36, -24], [36, -24], [-36, 24], [36, 24]]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 13, 8),
        new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.7, metalness: 0.5 })
      );
      pole.position.set(x, 6.5, z);
      scene.add(pole);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.1, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff2c0, emissiveIntensity: 2.2 })
      );
      head.position.set(x, 13.2, z);
      head.lookAt(0, 0, 0);
      scene.add(head);
      this.lamps.push(head);
    }

    // brick walls around the court
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x6e3b2e, roughness: 0.95 });
    const wallGeoL = new THREE.BoxGeometry(PITCH.length + 16, PITCH.wallHeight, 0.6);
    for (const z of [-PITCH.width / 2 - 8, PITCH.width / 2 + 8]) {
      const w = new THREE.Mesh(wallGeoL, wallMat);
      w.position.set(0, PITCH.wallHeight / 2, z);
      scene.add(w);
    }
    const wallGeoS = new THREE.BoxGeometry(0.6, PITCH.wallHeight, PITCH.width + 16);
    for (const x of [-PITCH.length / 2 - 8, PITCH.length / 2 + 8]) {
      const w = new THREE.Mesh(wallGeoS, wallMat);
      w.position.set(x, PITCH.wallHeight / 2, 0);
      scene.add(w);
    }

    // stands + crowd on both long sides
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1c2438, roughness: 0.9 });
    this.crowd = [];
    const fanGeo = new THREE.BoxGeometry(0.55, 0.9, 0.45);
    const fanPalette = [0xffd23f, 0x4cc9f0, 0xf72585, 0xffffff, 0x90be6d, 0xff9f1c];
    const fanMesh = new THREE.InstancedMesh(fanGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), 420);
    // per-instance colour via setColorAt
    const dummy = new THREE.Object3D();
    let idx = 0;
    const fanSpots = [];
    for (const side of [-1, 1]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(PITCH.length + 10, 2.2, 5), standMat);
      stand.position.set(0, 1.1, side * (PITCH.width / 2 + 11));
      scene.add(stand);
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 70; i++) {
          const x = -((PITCH.length + 8) / 2) + (i + 0.5) * ((PITCH.length + 8) / 70) + range(rng, -0.3, 0.3);
          const z = side * (PITCH.width / 2 + 9.2 + r * 1.5);
          const y = 2.4 + r * 0.75;
          fanSpots.push({ x, y, z, phase: rng() * Math.PI * 2 });
          dummy.position.set(x, y, z);
          dummy.updateMatrix();
          fanMesh.setMatrixAt(idx, dummy.matrix);
          fanMesh.setColorAt(idx, new THREE.Color(fanPalette[Math.floor(rng() * fanPalette.length)]));
          idx++;
        }
      }
    }
    fanMesh.count = idx;
    if (fanMesh.instanceColor) fanMesh.instanceColor.needsUpdate = true;
    fanMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(fanMesh);
    this.fanMesh = fanMesh;
    this.fanSpots = fanSpots;
    this.fanDummy = dummy;

    // city skyline silhouettes
    const winTex = windowTexture();
    const skyMat = new THREE.MeshStandardMaterial({ map: winTex, color: 0x8a93b8, roughness: 1, emissive: 0x223, emissiveIntensity: 0.4 });
    for (let i = 0; i < 14; i++) {
      const h = range(rng, 10, 30);
      const b = new THREE.Mesh(new THREE.BoxGeometry(range(rng, 6, 12), h, 6), skyMat);
      const angle = (i / 14) * Math.PI * 2;
      b.position.set(Math.cos(angle) * 95, h / 2 - 1, Math.sin(angle) * 78);
      scene.add(b);
    }

    // confetti points (hidden until a goal)
    const N = 320;
    this.confettiPos = new Float32Array(N * 3);
    this.confettiVel = [];
    for (let i = 0; i < N; i++) this.confettiVel.push(new THREE.Vector3());
    const confGeo = new THREE.BufferGeometry();
    confGeo.setAttribute('position', new THREE.BufferAttribute(this.confettiPos, 3));
    const confCols = new Float32Array(N * 3);
    const palette = [new THREE.Color(0xffd23f), new THREE.Color(0xd7263d), new THREE.Color(0x4cc9f0), new THREE.Color(0xffffff)];
    for (let i = 0; i < N; i++) {
      const c = palette[i % palette.length];
      confCols[i * 3] = c.r; confCols[i * 3 + 1] = c.g; confCols[i * 3 + 2] = c.b;
    }
    confGeo.setAttribute('color', new THREE.BufferAttribute(confCols, 3));
    this.confetti = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0 }));
    this.confetti.frustumCulled = false;
    scene.add(this.confetti);
    this.confettiN = N;
  }

  burst(x, y, z) {
    const rng = mulberry32((Math.random() * 1e9) | 0);
    for (let i = 0; i < this.confettiN; i++) {
      this.confettiPos[i * 3] = x; this.confettiPos[i * 3 + 1] = y; this.confettiPos[i * 3 + 2] = z;
      this.confettiVel[i].set(range(rng, -6, 6), range(rng, 4, 13), range(rng, -6, 6));
    }
    this.confetti.geometry.attributes.position.needsUpdate = true;
    this.confetti.material.opacity = 1;
    this.confettiLife = 2.4;
    this.crowdExcitement = 1;
  }

  update(dt, t) {
    // crowd jump: excitement decays over ~3s
    this.crowdExcitement = Math.max(0, this.crowdExcitement - dt / 3);
    const e = this.crowdExcitement;
    if (e > 0.01) {
      for (let i = 0; i < this.fanSpots.length; i++) {
        const f = this.fanSpots[i];
        const jump = Math.max(0, Math.sin(t * 9 + f.phase)) * 0.55 * e;
        this.fanDummy.position.set(f.x, f.y + jump, f.z);
        this.fanDummy.updateMatrix();
        this.fanMesh.setMatrixAt(i, this.fanDummy.matrix);
      }
      this.fanMesh.instanceMatrix.needsUpdate = true;
    }
    // confetti fall
    if (this.confettiLife > 0) {
      this.confettiLife -= dt;
      for (let i = 0; i < this.confettiN; i++) {
        this.confettiVel[i].y -= 9 * dt;
        this.confettiPos[i * 3] += this.confettiVel[i].x * dt;
        this.confettiPos[i * 3 + 1] += this.confettiVel[i].y * dt;
        this.confettiPos[i * 3 + 2] += this.confettiVel[i].z * dt;
        if (this.confettiPos[i * 3 + 1] < 0.1) { this.confettiPos[i * 3 + 1] = 0.1; this.confettiVel[i].set(0, 0, 0); }
      }
      this.confetti.geometry.attributes.position.needsUpdate = true;
      this.confetti.material.opacity = Math.max(0, this.confettiLife / 2.4);
    }
  }
}
