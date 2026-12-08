// team.js — the two teams: players, formations, control switching, AI and stamina.
// One job: decide where every player runs and who has the ball. No drawing here.

import { FORMATIONS, MATCH, PHYSICS, PITCH, STAMINA, TEAMS, goalY, pitchCenterX, pitchCenterY } from './settings.js';

export class Player {
  constructor(team, spot, index) {
    this.team = team;
    this.role = spot.role;
    this.number = spot.number;
    this.home = spot;
    this.index = index;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.faceX = team.attacksRight ? 1 : -1;
    this.faceY = 0;
    this.stamina = STAMINA.max;
    this.sprinting = false;
    this.stealTime = 0;
    this.kickCooldown = 0;
    this.diveT = 0;
    this.reactT = 0;
    this.alerted = false;
    this.gkHoldT = 0;
    this.runPhase = Math.random() * 6;
    this.moving = false;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }
}

export class Team {
  constructor(teamId) {
    this.def = TEAMS[teamId];
    this.id = teamId;
    this.players = FORMATIONS[teamId].map((spot, i) => new Player(this.def, spot, i));
    this.controlled = null;
    this._switchTimer = 0;
  }

  get keeper() {
    return this.players[0];
  }

  get outfield() {
    return this.players.slice(1);
  }

  ownGoalX() {
    return this.def.attacksRight ? PITCH.x : PITCH.x + PITCH.width;
  }

  targetGoalX() {
    return this.def.attacksRight ? PITCH.x + PITCH.width : PITCH.x;
  }

  /** Pixel spot for a formation slot, mirrored for the team attacking left. */
  spotPixel(spot) {
    const fx = this.def.attacksRight ? spot.x : 1 - spot.x;
    return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + spot.y * PITCH.height };
  }

  resetPositions(ballX, ballY) {
    for (const p of this.players) {
      const s = this.spotPixel(p.home);
      p.x = s.x;
      p.y = s.y;
      p.vx = 0;
      p.vy = 0;
      p.stamina = STAMINA.max;
      p.stealTime = 0;
      p.diveT = 0;
    }
    // Striker takes the kickoff spot beside the ball.
    const striker = this.players.find((p) => p.role === 'FW');
    if (striker) {
      striker.x = ballX + (this.def.attacksRight ? -26 : 26);
      striker.y = ballY;
    }
    this.controlled = this.players.find((p) => p.role === 'FW') ?? this.players[1];
  }

  /** The player closest to the ball, optionally only outfield players. */
  nearestTo(ball, outfieldOnly = false) {
    let best = null;
    let bestD = Infinity;
    const list = outfieldOnly ? this.outfield : this.players;
    for (const p of list) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { player: best, distance: bestD };
  }

  /** Steer a player toward a target at a capped speed. */
  steer(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      p.vx *= Math.exp(-6 * dt);
      p.vy *= Math.exp(-6 * dt);
      p.moving = p.speed > 20;
      return;
    }
    const want = Math.min(speed, dist * 6);
    const ax = (dx / dist) * want - p.vx;
    const ay = (dy / dist) * want - p.vy;
    const accel = PHYSICS.acceleration * dt;
    const aLen = Math.hypot(ax, ay) || 1;
    const scale = Math.min(1, accel / aLen);
    p.vx += ax * scale;
    p.vy += ay * scale;
    const sp = p.speed;
    if (sp > speed) {
      p.vx = (p.vx / sp) * speed;
      p.vy = (p.vy / sp) * speed;
    }
    if (sp > 30) {
      p.faceX = p.vx / sp;
      p.faceY = p.vy / sp;
    }
    p.moving = sp > 30;
    p.runPhase += sp * dt * 0.045;
  }

  /** Keep players inside the pitch and apart from each other. */
  settle(dt, allPlayers) {
    for (const p of this.players) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.width - 14, p.x));
      p.y = Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.height - 14, p.y));
      if (p.kickCooldown > 0) p.kickCooldown -= dt;
      if (p.diveT > 0) p.diveT -= dt;
    }
    for (const p of this.players) {
      for (const q of allPlayers) {
        if (q === p) continue;
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d = Math.hypot(dx, dy);
        const min = MATCH.playerRadius * 2 - 2;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          p.x += nx * push;
          p.y += ny * push;
          q.x -= nx * push;
          q.y -= ny * push;
        }
      }
    }
  }

  updateStamina(p, sprinting, dt) {
    p.sprinting = sprinting;
    if (sprinting && p.stamina > 0) {
      p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrainPerSecond * dt);
    } else {
      p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regenPerSecond * dt);
    }
  }

  sprintSpeed(p, base) {
    if (p.stamina <= STAMINA.exhaustedThreshold) return base;
    return base * PHYSICS.sprintMultiplier;
  }
}

/** Where a support player should stand: home spot pulled toward the ball. */
export function supportSpot(team, p, ball, hasPossession) {
  const s = team.spotPixel(p.home);
  const pull = hasPossession ? 0.3 : 0.16;
  const push = hasPossession ? 0.14 : 0;
  const dir = team.def.attacksRight ? 1 : -1;
  return {
    x: s.x + (ball.x - pitchCenterX()) * pull + dir * push * PITCH.width * 0.1,
    y: s.y + (ball.y - pitchCenterY()) * pull,
  };
}

/** Keeper positioning: on the line, tracking the ball, diving at fast shots. */
export function keeperTarget(team, ball) {
  const gy = goalY();
  const gx = team.ownGoalX() + (team.def.attacksRight ? 26 : -26);
  const y = Math.max(gy.top + 10, Math.min(gy.bottom - 10, ball.y));
  const ballToGoal = team.def.attacksRight
    ? ball.x < PITCH.x + PITCH.width * 0.3
    : ball.x > PITCH.x + PITCH.width * 0.7;
  const incoming = ballToGoal && ball.speed > 420;
  return { x: gx, y, incoming };
}
