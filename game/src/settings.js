// settings.js — every number that tunes Derby Nusantara: pitch, teams, physics, balance.
// One job: constants. No DOM, no canvas, no side effects, so tests can import it in Node.

export const VIEW = { width: 1280, height: 720 };

export const HUD = { height: 64 };

export const PITCH = {
  x: 96,
  y: 116,
  width: 1088,
  height: 548,
  goalMouth: 132,
  goalDepth: 26,
  stripeWidth: 136,
};

export const MATCH = {
  durationSeconds: 120,
  goalFreezeSeconds: 2.6,
  kickoffBannerSeconds: 1.8,
  ballRadius: 9,
  playerRadius: 13,
};

export const PENALTY = {
  spotDistance: 190,
  rounds: 5,
  kickTimeoutSeconds: 2.5,
  bannerSeconds: 1.8,
  runupSeconds: 0.7,
};

export const TEAMS = {
  garuda: {
    id: 'garuda',
    name: 'GARUDA',
    fullName: 'Garuda FC',
    shirt: '#e11d2e',
    shirtDark: '#a3121f',
    shorts: '#ffffff',
    socks: '#e11d2e',
    skin: '#e8b98a',
    hair: '#1c1c1c',
    attacksRight: true,
  },
  komodo: {
    id: 'komodo',
    name: 'KOMODO',
    fullName: 'Komodo FC',
    shirt: '#2563eb',
    shirtDark: '#1d4fb8',
    shorts: '#0f2a5c',
    socks: '#2563eb',
    skin: '#d9a06b',
    hair: '#2b1a0e',
    attacksRight: false,
  },
};

// Formation spots as fractions of the pitch (0..1), from the team's own goal.
// Five-a-side: keeper, two defenders, one midfielder, one striker.
export const FORMATIONS = {
  garuda: [
    { role: 'GK', number: 1, x: 0.05, y: 0.5 },
    { role: 'DF', number: 4, x: 0.28, y: 0.24 },
    { role: 'DF', number: 5, x: 0.28, y: 0.76 },
    { role: 'MF', number: 10, x: 0.52, y: 0.5 },
    { role: 'FW', number: 9, x: 0.74, y: 0.5 },
  ],
  komodo: [
    { role: 'GK', number: 1, x: 0.05, y: 0.5 },
    { role: 'DF', number: 4, x: 0.28, y: 0.24 },
    { role: 'DF', number: 5, x: 0.28, y: 0.76 },
    { role: 'MF', number: 10, x: 0.52, y: 0.5 },
    { role: 'FW', number: 9, x: 0.74, y: 0.5 },
  ],
};

export const PHYSICS = {
  playerSpeed: 235,
  sprintMultiplier: 1.45,
  opponentSpeed: 218,
  keeperSpeed: 250,
  acceleration: 2400,
  friction: 3.2,
  ballFriction: 0.55,
  ballMaxSpeed: 900,
  passSpeed: 620,
  shotMinSpeed: 520,
  shotMaxSpeed: 980,
  shotLoft: 150,
  passLoft: 26,
  gravity: 520,
  bounceKeep: 0.62,
  tackleRadius: 26,
  stealChancePerSecond: 1.6,
  keeperDiveSpeed: 430,
};

export const STAMINA = {
  max: 100,
  sprintDrainPerSecond: 34,
  regenPerSecond: 16,
  exhaustedThreshold: 12,
};

export const CROWD = {
  rowsTop: 3,
  rowsBottom: 3,
  colsSide: 4,
  excitementDecayPerSecond: 0.25,
  goalExcitement: 1,
};

export const COLORS = {
  grassA: '#2f9e44',
  grassB: '#2b8f3d',
  grassEdge: '#1f7a2e',
  line: 'rgba(255,255,255,0.92)',
  stand: '#14261a',
  standSeat: '#0d1a11',
  hudBg: '#0b1526',
  hudLine: '#f5b301',
  bannerBg: 'rgba(6,12,20,0.72)',
  gold: '#f5b301',
  white: '#ffffff',
  ink: '#0b1526',
};

export function pitchCenterX() {
  return PITCH.x + PITCH.width / 2;
}

export function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}

export function goalY() {
  return { top: pitchCenterY() - PITCH.goalMouth / 2, bottom: pitchCenterY() + PITCH.goalMouth / 2 };
}
