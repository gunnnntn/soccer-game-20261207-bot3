// ball.js — the ball: position, loft height, spin, friction, bounces and goals.
// One job: move the ball and say when it crossed the line. No drawing here.

import { MATCH, PITCH, PHYSICS, goalY } from './settings.js';

export class Ball {
  constructor() {
    this.reset();
  }

  reset(x, y) {
    this.x = x ?? PITCH.x + PITCH.width / 2;
    this.y = y ?? PITCH.y + PITCH.height / 2;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.spin = 0;
    this.lastTouch = null;
    this.trail = [];
    this.claimDelay = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  /** Launch the ball toward (tx, ty) at a speed, with a loft arc. */
  launch(tx, ty, speed, loft, teamId) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * speed;
    this.vy = (dy / len) * speed;
    this.vz = loft;
    this.lastTouch = teamId;
    // A fresh kick must travel before anyone can claim it again, or the
    // passer re-catches their own pass on the next frame.
    this.claimDelay = 0.3;
  }

  /** Advance one step. Returns 'garuda' | 'komodo' | null when a goal is scored. */
  step(dt) {
    if (this.claimDelay > 0) this.claimDelay -= dt;
    this.trail.unshift({ x: this.x, y: this.y, z: this.z });
    if (this.trail.length > 10) this.trail.pop();

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.z > 0) this.vz -= PHYSICS.gravity * dt;
    if (this.z <= 0) {
      if (this.vz < -140) {
        this.vz = -this.vz * PHYSICS.bounceKeep;
        this.z = 0.1;
      } else {
        this.z = 0;
        this.vz = 0;
      }
    }
    this.spin += this.speed * dt * 0.02;

    const drag = Math.exp(-PHYSICS.ballFriction * dt);
    this.vx *= drag;
    this.vy *= drag;
    if (this.speed < 4) {
      this.vx = 0;
      this.vy = 0;
    }

    const r = MATCH.ballRadius;
    const gy = goalY();
    const inMouth = this.y > gy.top && this.y < gy.bottom;
    const lowEnough = this.z < 26;

    // Goal mouths are open; anywhere else the frame bounces the ball back.
    if (this.x < PITCH.x + r) {
      if (inMouth && lowEnough && this.vx < 0) return 'komodo';
      this.x = PITCH.x + r;
      this.vx = Math.abs(this.vx) * PHYSICS.bounceKeep;
    }
    if (this.x > PITCH.x + PITCH.width - r) {
      if (inMouth && lowEnough && this.vx > 0) return 'garuda';
      this.x = PITCH.x + PITCH.width - r;
      this.vx = -Math.abs(this.vx) * PHYSICS.bounceKeep;
    }
    if (this.y < PITCH.y + r) {
      this.y = PITCH.y + r;
      this.vy = Math.abs(this.vy) * PHYSICS.bounceKeep;
    }
    if (this.y > PITCH.y + PITCH.height - r) {
      this.y = PITCH.y + PITCH.height - r;
      this.vy = -Math.abs(this.vy) * PHYSICS.bounceKeep;
    }
    return null;
  }
}
