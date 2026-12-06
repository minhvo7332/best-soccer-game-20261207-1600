// 01-config.js — every tuning number, team and colour in one place.
export const PITCH = {
  length: 64, // x: -32..32, goals at each end
  width: 40,  // z: -20..20
  goalWidth: 10,
  goalHeight: 3,
  goalDepth: 2.4,
  wallHeight: 3.2,
};

export const MATCH = {
  durationSec: 180, // 3:00 street match
  drillSec: 60,
  playersPerTeam: 5,
};

export const TEAMS = {
  home: { name: 'ALLEY CATS', short: 'CATS', shirt: 0xffc21c, shorts: 0x1a1a2e, socks: 0xffc21c, skin: 0xc68863 },
  away: { name: 'ROOFTOP KINGS', short: 'KINGS', shirt: 0xd7263d, shorts: 0x111122, socks: 0xd7263d, skin: 0x8d5524 },
};

export const TUNE = {
  playerSpeed: 9.5,
  sprintSpeed: 13.0,
  aiSpeed: 8.2,
  gkSpeed: 9.0,
  accel: 46,
  friction: 9,
  staminaDrain: 24, // per second while sprinting
  staminaRegen: 15,
  tackleCost: 12,
  tackleCooldown: 1.1,
  tackleRange: 1.7,
  dribbleRange: 1.25,
  passSpeed: 20,
  shotSpeed: 27,
  volleySpeed: 31,
  volleyLift: 8.5,
  shotLift: 4.5,
  ballRadius: 0.36,
  gravity: -24,
  bounce: 0.55,
  airDrag: 0.10,
  groundFriction: 1.9,
  goalResetSec: 2.6,
};

export const FORMATION = {
  // home (x, z) for a 5v5: GK, 2 defenders, 2 attackers; away mirrored.
  home: [
    { x: -29.5, z: 0, role: 'gk' },
    { x: -18, z: -9, role: 'def' },
    { x: -18, z: 9, role: 'def' },
    { x: -8, z: -6, role: 'att' },
    { x: -8, z: 6, role: 'att' },
  ],
  away: [
    { x: 29.5, z: 0, role: 'gk' },
    { x: 18, z: -9, role: 'def' },
    { x: 18, z: 9, role: 'def' },
    { x: 8, z: -6, role: 'att' },
    { x: 8, z: 6, role: 'att' },
  ],
};

export const NAMES = {
  home: ['Rex “Rocket”', 'Milo', 'Dee', 'YOU', 'Kiko'],
  away: ['Vince', 'Marco “Wall”', 'Tariq', 'Leo', 'Bruno'],
};
