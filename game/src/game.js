// game.js — Derby Nusantara: the match itself.
// One job: run the state machine (kickoff → play → goal → full time), wire input,
// AI, physics and drawing together, and expose a test handle on window.

import { Controls } from './controls.js';
import { Sound } from './sound.js';
import { Ball } from './ball.js';
import { Team, keeperTarget, supportSpot } from './team.js';
import { Particles, drawBall, drawPitch, drawPlayers, drawStadium } from './stadium.js';
import { drawBanner, drawFullTime, drawPowerBar, drawScoreboard, drawToast, formatClock } from './overlay.js';
import { drawMenu, menuButtonAt } from './menu.js';
import { Penalty } from './penalty.js';
import { applyPose } from './poses.js';
import { MATCH, PHYSICS, PITCH, goalY, pitchCenterX, pitchCenterY } from './settings.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot') || '';
const matchSeconds = Math.max(5, Number(params.get('match')) || MATCH.durationSeconds);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const controls = new Controls(canvas);
const sound = new Sound();
const ball = new Ball();
const garuda = new Team('garuda');
const komodo = new Team('komodo');
const particles = new Particles();
const penalty = new Penalty({ ball, garuda, komodo, particles, sound });

const state = {
  score: { garuda: 0, komodo: 0 },
  clock: matchSeconds,
  phase: 'kickoff',
  phaseT: 0,
  toast: '',
  toastT: 0,
  events: [],
  excitement: 0.15,
  scorer: '',
  shake: 0,
  frozen: false,
};

const world = { state, ball, garuda, komodo, particles, penalty };

let carrier = null;
let aiThinkT = 0;
let switchT = 0;
let prevCharging = false;
let lastPower = 0;
let elapsed = 0;

function resetMatch() {
  state.score = { garuda: 0, komodo: 0 };
  state.clock = matchSeconds;
  state.events = [];
  state.excitement = 0.15;
  state.scorer = '';
  state.toast = '';
  carrier = null;
  startKickoff('garuda');
}

function startKickoff(kickingTeamId) {
  ball.reset(pitchCenterX(), pitchCenterY());
  garuda.resetPositions(pitchCenterX(), pitchCenterY());
  komodo.resetPositions(pitchCenterX(), pitchCenterY());
  // The kicking team's striker stands over the ball.
  const kicking = kickingTeamId === 'garuda' ? garuda : komodo;
  const striker = kicking.players.find((p) => p.role === 'FW');
  if (striker) {
    striker.x = pitchCenterX() + (kicking.def.attacksRight ? -26 : 26);
    striker.y = pitchCenterY();
  }
  state.phase = 'kickoff';
  state.phaseT = 0;
  state.toast = '';
  carrier = null;
}

/** Show the title menu: teams lined up behind the panel, match not started. */
function showMenu() {
  state.score = { garuda: 0, komodo: 0 };
  state.clock = matchSeconds;
  state.events = [];
  state.excitement = 0.15;
  state.scorer = '';
  state.toast = '';
  ball.reset(pitchCenterX(), pitchCenterY());
  garuda.resetPositions(pitchCenterX(), pitchCenterY());
  komodo.resetPositions(pitchCenterX(), pitchCenterY());
  garuda.controlled = null;
  carrier = null;
  state.phase = 'menu';
  state.phaseT = 0;
}

function updateMenu() {
  const click = controls.takeClick();
  let choice = null;
  if (click) choice = menuButtonAt(click.x, click.y);
  if (!choice && (controls.takeKey('Digit1') || controls.takeKey('Enter') || controls.takeKey('Numpad1'))) {
    choice = 'match';
  }
  if (!choice && (controls.takeKey('Digit2') || controls.takeKey('Numpad2'))) choice = 'penalty';
  if (choice === 'match') {
    resetMatch();
  } else if (choice === 'penalty') {
    penalty.reset();
    state.phase = 'penalty';
    state.phaseT = 0;
  }
}

function minuteLabel() {
  const played = matchSeconds - state.clock;
  const m = Math.floor(played / 60);
  const s = Math.floor(played % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function onGoal(scoringTeamId) {
  const scorerTeam = scoringTeamId === 'garuda' ? garuda : komodo;
  state.score[scoringTeamId]++;
  const scorer = carrier && carrier.team.id === scoringTeamId ? carrier : scorerTeam.players[4];
  const label = `GOL! #${scorer.number} ${scorerTeam.def.name} — ${minuteLabel()}`;
  state.events.push(label);
  state.scorer = `GOOOL!  #${scorer.number} ${scorerTeam.def.name} — ${state.score.garuda}-${state.score.komodo}!`;
  state.phase = 'goal';
  state.phaseT = 0;
  state.excitement = 1;
  state.shake = 9;
  const gy = goalY();
  const gx = scoringTeamId === 'garuda' ? PITCH.x + PITCH.width : PITCH.x;
  particles.confetti(gx, pitchCenterY());
  sound.cheer(2.6);
  sound.goalHorn();
  carrier = null;
}

function passBall(from, tx, ty) {
  ball.launch(tx, ty, PHYSICS.passSpeed, PHYSICS.passLoft, from.team.id);
  particles.dust(ball.x, ball.y, 6);
  sound.pass();
  from.kickCooldown = 0.35;
  carrier = null;
}

function shootBall(from, power) {
  const gy = goalY();
  const goalX = from.team.id === 'garuda' ? PITCH.x + PITCH.width : PITCH.x;
  const aimY = Math.max(gy.top + 14, Math.min(gy.bottom - 14, pitchCenterY() + (controls.mouse.y - pitchCenterY()) * 0.25));
  const speed = PHYSICS.shotMinSpeed + (PHYSICS.shotMaxSpeed - PHYSICS.shotMinSpeed) * power;
  ball.launch(goalX, aimY, speed, PHYSICS.shotLoft * (0.4 + power), from.team.id);
  particles.dust(ball.x, ball.y, 10);
  sound.kick();
  from.kickCooldown = 0.4;
  carrier = null;
}

/** Best teammate to pass to in the direction of the click. */
function pickPassTarget(from, click) {
  const dirX = click.x - from.x;
  const dirY = click.y - from.y;
  const dirLen = Math.hypot(dirX, dirY) || 1;
  let best = null;
  let bestScore = -Infinity;
  const team = from.team.id === 'garuda' ? garuda : komodo;
  for (const mate of team.players) {
    if (mate === from || mate.role === 'GK') continue;
    const mx = mate.x - from.x;
    const my = mate.y - from.y;
    const mLen = Math.hypot(mx, my) || 1;
    const alignment = (dirX * mx + dirY * my) / (dirLen * mLen);
    const forward = mate.team.attacksRight ? mx : -mx;
    const score = alignment * 2 + forward / 400 + mLen / 1200;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function userActions(dt) {
  const me = garuda.controlled;
  if (!me) return;
  // Charged shot: release Space to shoot.
  const charging = controls.chargingShot;
  if (charging) lastPower = controls.chargePower(performance.now());
  if (prevCharging && !charging && lastPower > 0.12 && carrier === me && state.phase === 'play') {
    shootBall(me, lastPower);
  }
  prevCharging = charging;
  if (lastPower > 0 && !charging) lastPower = 0;

  const click = controls.takeClick();
  if (click && state.phase === 'play' && carrier === me && me.kickCooldown <= 0) {
    const goalX = PITCH.x + PITCH.width;
    const inFinalThird = me.x > PITCH.x + (PITCH.width * 2) / 3;
    const clickedAtGoal = Math.hypot(click.x - goalX, click.y - pitchCenterY()) < 130;
    if (inFinalThird && clickedAtGoal) {
      shootBall(me, 0.75);
    } else {
      const target = pickPassTarget(me, click);
      if (target) {
        const lead = 0.25;
        passBall(me, target.x + target.vx * lead, target.y + target.vy * lead);
      }
    }
  }
  if (controls.takeRestart() && state.phase === 'fulltime') resetMatch();
  if (state.phase === 'fulltime' && click) resetMatch();
}

function switchControl(dt) {
  switchT -= dt;
  if (switchT > 0) return;
  switchT = 0.35;
  const hasBall = carrier && carrier.team.id === 'garuda';
  if (hasBall) {
    garuda.controlled = carrier;
    return;
  }
  const { player, distance } = garuda.nearestTo(ball, true);
  if (!player) return;
  const current = garuda.controlled;
  if (!current) {
    garuda.controlled = player;
    return;
  }
  const currentD = Math.hypot(current.x - ball.x, current.y - ball.y);
  if (distance + 40 < currentD) garuda.controlled = player;
}

function moveHuman(dt) {
  const me = garuda.controlled;
  if (!me || state.phase !== 'play') return;
  const move = controls.moveVector();
  const wantSprint = controls.sprinting && (move.x !== 0 || move.y !== 0);
  const speed = wantSprint ? garuda.sprintSpeed(me, PHYSICS.playerSpeed) : PHYSICS.playerSpeed;
  garuda.updateStamina(me, wantSprint, dt);
  if (move.x !== 0 || move.y !== 0) {
    garuda.steer(me, me.x + move.x * 60, me.y + move.y * 60, speed, dt);
  } else {
    me.vx *= Math.exp(-8 * dt);
    me.vy *= Math.exp(-8 * dt);
    me.moving = me.speed > 20;
  }
}

function moveSupport(team, dt, hasPossession) {
  for (const p of team.outfield) {
    if (p === team.controlled || p === carrier) continue;
    const spot = supportSpot(team, p, ball, hasPossession);
    team.steer(p, spot.x, spot.y, PHYSICS.playerSpeed * 0.82, dt);
  }
}

function moveKeeper(team, dt) {
  const keeper = team.keeper;
  const target = keeperTarget(team, ball);
  if (target.incoming) {
    // A keeper is human: first sight of a shot freezes them for a beat,
    // then they dive — so a shot into the corner beats them.
    if (!keeper.alerted) {
      keeper.alerted = true;
      keeper.reactT = 0.22;
    }
    if (keeper.reactT > 0) {
      keeper.reactT -= dt;
      keeper.vx *= Math.exp(-8 * dt);
      keeper.vy *= Math.exp(-8 * dt);
      return;
    }
    if (keeper.diveT <= 0) {
      keeper.diveT = 0.55;
      sound.bounce();
    }
  } else {
    keeper.alerted = false;
    keeper.reactT = 0;
  }
  const speed = keeper.diveT > 0 ? 300 : 210;
  team.steer(keeper, target.x, target.y, speed, dt);
}

function moveAiAttack(team, dt) {
  const goalX = team.targetGoalX();
  const distToGoal = Math.abs(ball.x - goalX);
  aiThinkT -= dt;
  if (carrier && carrier.team.id === team.id) {
    // Dribble toward goal, veering away from the nearest defender.
    const foe = (team.id === 'garuda' ? komodo : garuda).nearestTo(ball, true);
    let ty = pitchCenterY();
    if (foe.player && Math.abs(foe.player.y - ball.y) < 90) {
      ty = ball.y > pitchCenterY() ? PITCH.y + 90 : PITCH.y + PITCH.height - 90;
    }
    team.steer(carrier, goalX, ty, PHYSICS.opponentSpeed, dt);
    if (aiThinkT <= 0) {
      aiThinkT = 0.5;
      if (distToGoal < 330 && carrier.kickCooldown <= 0) {
        shootBall(carrier, 0.55 + Math.random() * 0.3);
      } else if (distToGoal < 520 && Math.random() < 0.4 && carrier.kickCooldown <= 0) {
        const mate = pickPassTarget(carrier, { x: goalX, y: pitchCenterY() + (Math.random() - 0.5) * 200 });
        if (mate) passBall(carrier, mate.x, mate.y);
      }
    }
  }
}

function moveAiDefend(team, dt) {
  // Press the carrier with the two nearest outfield players; others hold shape.
  const pressers = [...team.outfield].sort(
    (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
  );
  for (let i = 0; i < pressers.length; i++) {
    const p = pressers[i];
    if (p === carrier) continue;
    if (i < 2) {
      team.steer(p, ball.x, ball.y, PHYSICS.opponentSpeed * 1.05, dt);
    } else {
      const spot = supportSpot(team, p, ball, false);
      team.steer(p, spot.x, spot.y, PHYSICS.playerSpeed * 0.8, dt);
    }
  }
}

function chaseLooseBall(team, dt) {
  const { player } = team.nearestTo(ball, true);
  if (player && player !== team.controlled) {
    team.steer(player, ball.x, ball.y, PHYSICS.opponentSpeed, dt);
  }
}

function updatePossession(dt) {
  // Who is on the ball?
  if (!carrier && ball.claimDelay <= 0) {
    for (const team of [garuda, komodo]) {
      const { player, distance } = team.nearestTo(ball);
      if (player && distance < 24 && ball.z < 14) {
        carrier = player;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        break;
      }
    }
  }
  if (carrier) {
    // Dribble: the ball rides just ahead of the carrier's feet.
    ball.x = carrier.x + carrier.faceX * 17;
    ball.y = carrier.y + carrier.faceY * 17;
    ball.z = Math.max(0, ball.z - 60 * dt);
    // A nearby opponent can steal it with sustained pressure.
    const foeTeam = carrier.team.id === 'garuda' ? komodo : garuda;
    const { player: tackler, distance } = foeTeam.nearestTo(ball, true);
    if (tackler && distance < PHYSICS.tackleRadius && ball.z < 14) {
      tackler.stealTime += dt;
      if (tackler.stealTime > 1 / PHYSICS.stealChancePerSecond) {
        tackler.stealTime = 0;
        const away = Math.atan2(ball.y - tackler.y, ball.x - tackler.x);
        ball.launch(ball.x + Math.cos(away) * 60, ball.y + Math.sin(away) * 60, 300, 20, foeTeam.id);
        particles.dust(ball.x, ball.y, 8);
        sound.bounce();
        carrier = null;
      }
    } else if (tackler) {
      tackler.stealTime = Math.max(0, tackler.stealTime - dt);
    }
  }
}

function update(dt) {
  elapsed += dt;
  state.excitement = Math.max(0.12, state.excitement - 0.25 * dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 30 * dt);
  if (state.toastT > 0) {
    state.toastT -= dt;
    if (state.toastT <= 0) state.toast = '';
  }
  particles.step(dt);
  sound.muted = controls.muted;

  if (state.phase === 'menu') {
    updateMenu();
    return;
  }
  if (state.phase === 'penalty') {
    const action = penalty.update(dt, controls);
    if (action === 'exit-to-menu') showMenu();
    return;
  }
  if (state.phase === 'kickoff') {
    state.phaseT += dt;
    if (state.phaseT >= MATCH.kickoffBannerSeconds) {
      state.phase = 'play';
      state.phaseT = 0;
    }
    return;
  }
  if (state.phase === 'goal') {
    state.phaseT += dt;
    if (state.phaseT >= MATCH.goalFreezeSeconds) {
      const conceded = state.scorer.includes('GARUDA') ? 'komodo' : 'garuda';
      startKickoff(conceded);
    }
    return;
  }
  if (state.phase === 'fulltime') {
    if (controls.takeRestart()) resetMatch();
    const click = controls.takeClick();
    if (click) resetMatch();
    return;
  }

  // Phase: play.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'fulltime';
    state.phaseT = 0;
    sound.whistle(3);
    return;
  }

  switchControl(dt);
  userActions(dt);
  moveHuman(dt);
  const garudaHasBall = carrier && carrier.team.id === 'garuda';
  const komodoHasBall = carrier && carrier.team.id === 'komodo';
  moveSupport(garuda, dt, garudaHasBall);
  moveSupport(komodo, dt, komodoHasBall);
  moveKeeper(garuda, dt);
  moveKeeper(komodo, dt);
  if (komodoHasBall) moveAiAttack(komodo, dt);
  else if (garudaHasBall) moveAiDefend(komodo, dt);
  if (!carrier) {
    chaseLooseBall(garuda, dt);
    chaseLooseBall(komodo, dt);
  }
  garuda.settle(dt, [...garuda.players, ...komodo.players]);
  komodo.settle(dt, [...garuda.players, ...komodo.players]);
  updatePossession(dt);
  // A keeper who catches the ball must distribute it, not dribble upfield.
  if (carrier && carrier.role === 'GK') {
    carrier.gkHoldT += dt;
    if (carrier.gkHoldT > 0.8) {
      carrier.gkHoldT = 0;
      const team = carrier.team.id === 'garuda' ? garuda : komodo;
      const target = pickPassTarget(carrier, { x: team.targetGoalX(), y: pitchCenterY() });
      if (target) passBall(carrier, target.x, target.y);
    }
  }
  const goal = ball.step(dt);
  if (goal) onGoal(goal);
}

function render() {
  if (state.phase === 'menu') {
    ctx.save();
    drawStadium(ctx, elapsed, state.excitement);
    drawPitch(ctx);
    drawPlayers(ctx, garuda, komodo);
    drawBall(ctx, ball);
    ctx.restore();
    const hover = controls.mouse.inside ? menuButtonAt(controls.mouse.x, controls.mouse.y) : null;
    drawMenu(ctx, hover);
    return;
  }
  if (state.phase === 'penalty') {
    ctx.save();
    penalty.render(ctx, elapsed);
    ctx.restore();
    return;
  }
  ctx.save();
  if (state.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStadium(ctx, elapsed, state.excitement);
  drawPitch(ctx);
  drawPlayers(ctx, garuda, komodo);
  drawBall(ctx, ball);
  particles.draw(ctx);
  ctx.restore();
  drawScoreboard(ctx, { ...state, controlled: garuda.controlled });
  drawPowerBar(ctx, lastPower);
  if (state.phase === 'kickoff') {
    drawBanner(ctx, 'KICK OFF', 'Garuda FC vs Komodo FC — Liga Nusantara');
  } else if (state.phase === 'goal') {
    drawBanner(ctx, 'GOOOL!', state.scorer.replace(/^GOOOL!\s*/, ''));
  } else if (state.phase === 'fulltime') {
    drawFullTime(ctx, state);
  }
  drawToast(ctx, state.toast);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame._last ?? now)) / 1000 || 0.016);
  frame._last = now;
  try {
    if (!state.frozen) update(dt);
    render();
  } catch (err) {
    // One bad frame must never kill the match: log it and keep playing.
    console.error('frame error', err);
  }
  // Test handle: the automated playtest reads the match through this.
  window.__derby = {
    phase: state.phase,
    clock: state.clock,
    score: { ...state.score },
    ball: { x: ball.x, y: ball.y, z: ball.z, speed: ball.speed },
    carrier: carrier ? `${carrier.team.id} #${carrier.number}` : null,
    controlled: garuda.controlled ? `#${garuda.controlled.number}` : null,
    stamina: garuda.controlled ? Math.round(garuda.controlled.stamina) : null,
    particles: particles.count,
    excitement: state.excitement,
    events: [...state.events],
    penalty: state.phase === 'penalty' || state.phase === 'menu' ? penalty.debugState() : null,
    ready: true,
  };
  requestAnimationFrame(frame);
}

// Test-only hook, live only under ?test=1: lets the automated playtest put the
// ball in front of goal and prove the goal flow. Inert in normal play.
if (params.get('test') === '1') {
  window.__test = {
    shootAtGoal() {
      // A realistic shot: into the top corner, where a reacting keeper
      // cannot get — a ball straight at the keeper SHOULD be saved.
      ball.x = PITCH.x + PITCH.width - 260;
      ball.y = pitchCenterY();
      ball.z = 0;
      ball.launch(PITCH.x + PITCH.width, pitchCenterY() - 55, 700, 30, 'garuda');
      carrier = null;
    },
    // Penalty test hooks: start the shootout, shoot at a corner, read it.
    startPenalty() {
      penalty.reset();
      state.phase = 'penalty';
      state.phaseT = 0;
      return penalty.debugState();
    },
    penaltyShoot(topCorner) {
      return penalty.testShoot(topCorner);
    },
    penaltyState: () => penalty.debugState(),
    state: () => window.__derby,
  };
}

// Poses freeze the world into one readable frame for the screenshots.
if (shotName) {
  const ok = applyPose(shotName, world);
  if (ok) {
    state.frozen = true;
    elapsed = 1.0;
  }
}

document.addEventListener('pointerdown', () => sound.unlock(), { once: true });
document.addEventListener('keydown', () => sound.unlock(), { once: true });
if (shotName && state.frozen) {
  // A posed frame renders once; keep the loop alive so the screenshot lands.
  render();
  window.__derby = {
    phase: state.phase,
    clock: state.clock,
    score: { ...state.score },
    ball: { x: ball.x, y: ball.y, z: ball.z, speed: ball.speed },
    carrier: null,
    controlled: garuda.controlled ? `#${garuda.controlled.number}` : null,
    stamina: null,
    particles: particles.count,
    excitement: state.excitement,
    events: [...state.events],
    penalty: state.phase === 'penalty' ? penalty.debugState() : null,
    ready: true,
  };
} else {
  showMenu();
  requestAnimationFrame(frame);
}

export { formatClock };
