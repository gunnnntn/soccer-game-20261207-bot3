// poses.js — deterministic screenshot poses (?shot=cover|goal|kickoff|fulltime|menu|penalty).
// One job: put the world into a fixed, readable state for each screenshot.
// The poses are real renders of the game's own code, never edited pictures.

import { PITCH, pitchCenterX, pitchCenterY } from './settings.js';
import { seeded } from './stadium.js';

function placeLineup(garuda, komodo) {
  garuda.resetPositions(pitchCenterX(), pitchCenterY());
  komodo.resetPositions(pitchCenterX(), pitchCenterY());
}

function seededConfetti(particles, x, y) {
  const colors = ['245,179,1', '225,29,46', '37,99,235', '255,255,255', '34,197,94'];
  for (let i = 0; i < 110; i++) {
    const a = -Math.PI / 2 + (seeded(i, 21) - 0.5) * 2.4;
    const sp = 160 + seeded(i, 22) * 320;
    particles.list.push({
      x: x + (seeded(i, 23) - 0.5) * 500,
      y: y - seeded(i, 24) * 160,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.4,
      life: seeded(i, 25) * 0.9,
      maxLife: 2.2,
      size: 3 + seeded(i, 26) * 3,
      color: colors[i % colors.length],
      gravity: 300,
      shape: 'rect',
      rot: seeded(i, 27) * Math.PI,
      vr: (seeded(i, 28) - 0.5) * 12,
    });
  }
}

function spreadForAttack(garuda, komodo, ball) {
  // A readable attacking move: Garuda pushing right, Komodo tracking back.
  const g = garuda.players;
  const k = komodo.players;
  const cx = pitchCenterX();
  const cy = pitchCenterY();
  const spots = [
    [cx - 430, cy],
    [cx - 260, cy - 130],
    [cx - 240, cy + 140],
    [cx - 60, cy - 40],
    [cx + 40, cy + 30],
  ];
  g.forEach((p, i) => {
    p.x = spots[i][0];
    p.y = spots[i][1];
    p.faceX = 1;
    p.faceY = 0.1;
  });
  const kspots = [
    [cx + 430, cy],
    [cx + 250, cy - 120],
    [cx + 230, cy + 130],
    [cx + 60, cy - 90],
    [cx - 40, cy + 110],
  ];
  k.forEach((p, i) => {
    p.x = kspots[i][0];
    p.y = kspots[i][1];
    p.faceX = -1;
    p.faceY = 0;
  });
  ball.x = cx + 90;
  ball.y = cy + 10;
  ball.z = 6;
  ball.vx = 420;
  ball.vy = -60;
  ball.trail = [];
  for (let i = 1; i <= 10; i++) {
    ball.trail.push({ x: ball.x - i * 14, y: ball.y + i * 2, z: Math.max(0, 6 - i) });
  }
  garuda.controlled = g[4];
}

export const POSES = {
  kickoff(world) {
    const { state, ball, garuda, komodo } = world;
    placeLineup(garuda, komodo);
    ball.reset(pitchCenterX(), pitchCenterY());
    state.score = { garuda: 0, komodo: 0 };
    state.clock = 120;
    state.phase = 'kickoff';
    state.phaseT = 0;
    state.toast = '';
    state.events = [];
    state.excitement = 0.15;
    state.scorer = '';
  },

  cover(world) {
    const { state, ball, garuda, komodo } = world;
    placeLineup(garuda, komodo);
    spreadForAttack(garuda, komodo, ball);
    state.score = { garuda: 1, komodo: 0 };
    state.clock = 73;
    state.phase = 'play';
    state.phaseT = 0;
    state.toast = 'Garuda menyerang — umpan terobosan ke #9!';
    state.events = ['00:47  GOL! #9 Garuda — tendangan keras dari kotak penalti'];
    state.excitement = 0.45;
    state.scorer = '';
  },

  goal(world) {
    const { state, ball, garuda, komodo, particles } = world;
    placeLineup(garuda, komodo);
    const cx = pitchCenterX();
    const cy = pitchCenterY();
    ball.reset(PITCH.x + PITCH.width - 40, cy + 8);
    ball.vx = 120;
    const scorer = garuda.players[4];
    scorer.x = PITCH.x + PITCH.width - 150;
    scorer.y = cy - 30;
    scorer.faceX = 1;
    seededConfetti(particles, cx, 240);
    state.score = { garuda: 2, komodo: 1 };
    state.clock = 41;
    state.phase = 'goal';
    state.phaseT = 0;
    state.toast = '';
    state.events = [
      '00:47  GOL! #9 Garuda — tendangan keras dari kotak penalti',
      '01:19  GOL! #9 Garuda — sundulan dari umpan silang!',
    ];
    state.excitement = 1;
    state.scorer = 'GOOOL!  #9 GARUDA — 2-1!';
  },

  fulltime(world) {
    const { state, ball, garuda, komodo } = world;
    placeLineup(garuda, komodo);
    ball.reset(pitchCenterX(), pitchCenterY());
    state.score = { garuda: 2, komodo: 1 };
    state.clock = 0;
    state.phase = 'fulltime';
    state.phaseT = 0;
    state.toast = '';
    state.events = [
      "00:47  GOL! #9 Garuda — tendangan keras dari kotak penalti",
      '01:19  GOL! #9 Garuda — sundulan dari umpan silang!',
      "01:52  GOL! #10 Komodo — tembakan melambung tak terbendung",
    ];
    state.excitement = 0.3;
    state.scorer = '';
  },

  menu(world) {
    const { state, ball, garuda, komodo } = world;
    placeLineup(garuda, komodo);
    ball.reset(pitchCenterX(), pitchCenterY());
    garuda.controlled = null;
    state.score = { garuda: 0, komodo: 0 };
    state.clock = 120;
    state.phase = 'menu';
    state.phaseT = 0;
    state.toast = '';
    state.events = [];
    state.excitement = 0.15;
    state.scorer = '';
  },

  penalty(world) {
    const { state, penalty } = world;
    state.score = { garuda: 0, komodo: 0 };
    state.clock = 120;
    state.phase = 'penalty';
    state.phaseT = 0;
    state.toast = '';
    state.events = [];
    state.excitement = 0.5;
    state.scorer = '';
    penalty.pose();
  },
};

export function applyPose(name, world) {
  const pose = POSES[name];
  if (!pose) return false;
  pose(world);
  return true;
}
