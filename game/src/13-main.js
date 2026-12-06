// 13-main.js — wires everything: renderer, lights, match, input, loop.
// Opens on the menu; ENTER kicks off. ?shot=peak|kickoff|goal|drill&seed=N
// stages a screenshot state and sets window.__shotReady when it is settled.
import * as THREE from 'three';
import { Pitch } from './04-pitch.js';
import { Ball } from './06-ball.js';
import { Match } from './08-match.js';
import { updateAI } from './07-ai.js';
import { CameraRig } from './09-camera.js';
import { HUD } from './10-hud.js';
import { AudioSys } from './11-audio.js';
import { Input } from './03-input.js';
import { applyShot } from './12-shots.js';
import { mulberry32 } from './02-random.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1026);
scene.fog = new THREE.Fog(0x0b1026, 90, 190);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 400);
const cameraRig = new CameraRig(camera);

// lights: warm floodlights + cool night fill
scene.add(new THREE.HemisphereLight(0x8fa3ff, 0x1a2416, 0.85));
const key = new THREE.DirectionalLight(0xfff1c4, 1.6);
key.position.set(28, 42, -24);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -45; key.shadow.camera.right = 45;
key.shadow.camera.top = 45; key.shadow.camera.bottom = -45;
key.shadow.camera.far = 120;
scene.add(key);
for (const [x, z] of [[-36, -24], [36, 24]]) {
  const spot = new THREE.SpotLight(0xffe9a8, 900, 90, 0.7, 0.5, 1.6);
  spot.position.set(x, 13, z);
  spot.target.position.set(-x * 0.4, 0, -z * 0.4);
  scene.add(spot, spot.target);
}

const pitch = new Pitch(scene);
const ball = new Ball(scene);
const hud = new HUD();
const audio = new AudioSys();
const input = new Input(canvas);

const match = new Match(ball, pitch, (type, data) => {
  if (type === 'goal') {
    hud.flash(`GOAL!<small>${data.team === 'home' ? 'ALLEY CATS' : 'ROOFTOP KINGS'} ${match.score.home} – ${match.score.away}</small>`, 2.4);
    hud.announce(`Goal! ${match.score.home} to ${match.score.away}`);
    audio.cheer(2.2); audio.whistle(1);
    cameraRig.kick(1);
  } else if (type === 'volley') {
    hud.flash('VOLLEY!<small>first-time strike</small>', 1.1);
    audio.thump();
    cameraRig.kick(0.7);
  } else if (type === 'shoot') {
    audio.thump();
    cameraRig.kick(0.35);
  } else if (type === 'pass') {
    audio.bounce();
  } else if (type === 'tackle') {
    audio.thump();
  } else if (type === 'tackled') {
    audio.thump();
  } else if (type === 'target') {
    hud.flash(`+${data.points} PTS!<small>ring ${data.ring + 1} hit</small>`, 1.2);
    audio.cheer(1.2);
  } else if (type === 'kickoff') {
    audio.whistle(1);
  } else if (type === 'play') {
    hud.showMenu(false);
  } else if (type === 'fulltime') {
    const s = match.score;
    const line = match.mode === 'drill'
      ? `DRILL OVER — ${match.drillScore} PTS`
      : s.home > s.away ? `FULL TIME — ALLEY CATS WIN ${s.home}–${s.away}`
        : s.home < s.away ? `FULL TIME — ROOFTOP KINGS WIN ${s.away}–${s.home}`
          : `FULL TIME — DRAW ${s.home}–${s.away}`;
    hud.flash(line + '<small>press R to play again</small>', 30);
    hud.announce(line);
    audio.whistle(3);
  } else if (type === 'cross') {
    hud.announce('Cross coming in — time your volley');
  }
});
match.addToScene(scene);
match.screenToPitch = (x, y) => cameraRig.screenToPitch(x, y, canvas);

// menu attract state: formations on the pitch behind the title
match.setMode('match');
match.state = 'menu';
hud.showMenu(true);
hud.setMode('match');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);
let framesToReady = -1;
if (shotName) {
  match.rng = mulberry32(seed);
  applyShot({ match, ball, pitch, camera: cameraRig, hud }, shotName, seed);
  framesToReady = 18; // let physics + crowd settle before the screenshot
}

window.addEventListener('keydown', (e) => {
  audio.ensure();
  if (e.key === 'Enter' && match.state === 'menu') {
    match.state = 'kickoff';
    match.kickoff('home');
    hud.showMenu(false);
  }
  if (e.key === '1' && match.state === 'menu') { match.setMode('match'); match.state = 'menu'; hud.setMode('match'); }
  if (e.key === '2' && match.state === 'menu') { match.setMode('drill'); match.state = 'menu'; hud.setMode('drill'); }
  if ((e.key === 'r' || e.key === 'R') && match.state !== 'menu') match.restart();
  if (e.key === 'm' || e.key === 'M') audio.toggleMute();
});
canvas.addEventListener('pointerdown', () => audio.ensure());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// debug / playtest handle
window.__game = { match, ball, pitch, cameraRig, scene, renderer };
window.__shotReady = false;

const clock = new THREE.Clock();
let elapsed = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const state = match.state;
  if (state === 'play' || state === 'kickoff' || state === 'goal') {
    updateAI({ ball, players: match.players, match }, dt);
    match.update(dt, input);
    for (const p of match.players) p.update(dt);
    ball.step(dt);
  } else if (state === 'fulltime') {
    for (const p of match.players) p.update(dt);
    ball.step(dt);
  }
  pitch.update(dt, elapsed);
  cameraRig.update(dt, ball, match.controlled);
  hud.update(match);
  renderer.render(scene, camera);
  input.endFrame();
  if (framesToReady > 0) {
    framesToReady--;
    if (framesToReady === 0) window.__shotReady = true;
  }
}
frame();
