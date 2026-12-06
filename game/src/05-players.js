// 05-players.js — one player figure: capsule body in team kit, head,
// numbered back, running legs. Animates run cycle, kick swing and slide.
import * as THREE from 'three';
import { TEAMS } from './01-config.js';

function numberTexture(num, shirtCss) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = shirtCss; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(num), 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class PlayerFigure {
  constructor(teamKey, number) {
    const team = TEAMS[teamKey];
    this.group = new THREE.Group();
    const shirtCss = '#' + team.shirt.toString(16).padStart(6, '0');
    const shirt = new THREE.MeshStandardMaterial({ color: team.shirt, roughness: 0.75 });
    const shorts = new THREE.MeshStandardMaterial({ color: team.shorts, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: team.skin, roughness: 0.7 });

    // torso with number on the back
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.5), shirt);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.group.add(torso);
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.9),
      new THREE.MeshBasicMaterial({ map: numberTexture(number, shirtCss) })
    );
    back.position.set(0, 1.15, -0.26);
    back.rotation.y = Math.PI;
    this.group.add(back);
    // head + hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), skin);
    head.position.y = 1.88;
    head.castShadow = true;
    this.group.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 1 }));
    hair.position.y = 1.94;
    this.group.add(hair);
    // arms
    this.armL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.75, 8), shirt);
    this.armL.position.set(-0.52, 1.2, 0);
    this.armR = this.armL.clone();
    this.armR.position.x = 0.52;
    this.group.add(this.armL, this.armR);
    // legs (pivot at hip for the run cycle)
    this.legL = new THREE.Group(); this.legR = new THREE.Group();
    for (const [leg, x] of [[this.legL, -0.22], [this.legR, 0.22]]) {
      leg.position.set(x, 0.72, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.7, 8), shorts);
      thigh.position.y = -0.32;
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 8), new THREE.MeshStandardMaterial({ color: team.socks, roughness: 0.8 }));
      sock.position.y = -0.85;
      leg.add(thigh, sock);
      this.group.add(leg);
    }
    // direction marker: a small cone above the head for the controlled player
    this.marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.55, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.marker.position.y = 2.55;
    this.marker.visible = false;
    this.marker.rotation.x = Math.PI;
    this.group.add(this.marker);
    this.runPhase = Math.random() * 6;
    this.kickT = 0;
    this.slideT = 0;
    this.bobY = 0;
  }

  setControlled(on) { this.marker.visible = on; }

  animate(dt, speed, kicking, sliding) {
    const moving = speed > 0.6;
    if (moving) this.runPhase += dt * speed * 1.9;
    const swing = moving ? Math.sin(this.runPhase) * 0.75 : 0;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.8;
    this.armR.rotation.x = swing * 0.8;
    this.group.position.y = 0;
    this.bobY = moving ? Math.abs(Math.sin(this.runPhase)) * 0.07 : 0;
    if (kicking) this.kickT = 1;
    if (this.kickT > 0) {
      this.kickT = Math.max(0, this.kickT - dt * 4);
      this.legR.rotation.x = -1.2 * Math.sin(this.kickT * Math.PI);
    }
    if (sliding) this.slideT = 1;
    if (this.slideT > 0) {
      this.slideT = Math.max(0, this.slideT - dt * 2.2);
      this.group.rotation.x = 0.9 * Math.sin(this.slideT * Math.PI);
    } else {
      this.group.rotation.x = 0;
    }
    this.marker.rotation.y += dt * 3;
  }
}

// A player on the pitch: position, velocity, stamina, role, team.
export class Player {
  constructor(teamKey, idx, role, number, name, controlled = false) {
    this.team = teamKey;
    this.idx = idx;
    this.role = role;
    this.number = number;
    this.name = name;
    this.controlled = controlled;
    this.figure = new PlayerFigure(teamKey, number);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.facing = teamKey === 'home' ? 0 : Math.PI; // radians, 0 = +x
    this.stamina = 100;
    this.tackleCd = 0;
    this.hasBall = false;
    this.speed = 0;
  }

  place(x, z) {
    this.pos.set(x, 0, z);
    this.vel.set(0, 0, 0);
    this.figure.group.position.copy(this.pos);
    this.figure.group.position.y += this.figure.bobY;
  }

  update(dt) {
    this.pos.addScaledVector(this.vel, dt);
    // keep inside the court
    this.pos.x = Math.max(-31.5, Math.min(31.5, this.pos.x));
    this.pos.z = Math.max(-19.5, Math.min(19.5, this.pos.z));
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.4) {
      const target = Math.atan2(-this.vel.z, this.vel.x);
      let d = target - this.facing;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.facing += d * Math.min(1, dt * 10);
    }
    this.figure.group.position.copy(this.pos);
    this.figure.group.position.y += this.figure.bobY;
    this.figure.group.rotation.y = this.facing + Math.PI / 2;
    this.tackleCd = Math.max(0, this.tackleCd - dt);
  }
}
