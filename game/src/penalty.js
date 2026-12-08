// penalty.js — the Penalty Shootout mode of Derby Nusantara.
// One job: run a 5-kick shootout (you shoot, then you keep) and draw it.
// No match rules here: the ball, keeper dive and goal detection are reused
// from ball.js / team.js, and the stadium drawing from stadium.js.

import { COLORS, PENALTY, PITCH, PHYSICS, VIEW, goalY, pitchCenterY } from './settings.js';
import { drawBall, drawPlayer, drawPitch, drawStadium } from './stadium.js';
import { drawBanner, drawPowerBar } from './overlay.js';

const GOAL_RIGHT_X = PITCH.x + PITCH.width;
const GOAL_LEFT_X = PITCH.x;
const SPOT_DIST = PENALTY.spotDistance;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class Penalty {
  constructor(world) {
    this.ball = world.ball;
    this.garuda = world.garuda;
    this.komodo = world.komodo;
    this.particles = world.particles;
    this.sound = world.sound;
    this.reset();
  }

  reset() {
    this.score = { garuda: 0, komodo: 0 };
    this.kicks = { garuda: 0, komodo: 0 };
    this.round = 1;
    this.turn = 'shoot'; // 'shoot': you take the kick. 'defend': the AI shoots, you keep.
    this.suddenDeath = false;
    this.phase = 'aim'; // aim | runup | flight | banner | done
    this.phaseT = 0;
    this.banner = '';
    this.bannerSub = '';
    this.result = '';
    this.power = 0;
    this.charging = false;
    this.aim = { x: GOAL_RIGHT_X, y: pitchCenterY() };
    this.keeperDiveTarget = null;
    this.keeperReactT = 0;
    this.flightT = 0;
    this.aiTarget = null;
    this.keeperTouched = false;
    this.diveT = 0;
    this.diveTargetY = pitchCenterY();
    this.placeKick();
  }

  get shooter() {
    return this.turn === 'shoot' ? this.garuda.players[4] : this.komodo.players[4];
  }

  get keeper() {
    return this.turn === 'shoot' ? this.komodo.players[0] : this.garuda.players[0];
  }

  get attackingRight() {
    return this.turn === 'shoot';
  }

  get goalX() {
    return this.attackingRight ? GOAL_RIGHT_X : GOAL_LEFT_X;
  }

  get spotX() {
    return this.attackingRight ? GOAL_RIGHT_X - SPOT_DIST : GOAL_LEFT_X + SPOT_DIST;
  }

  /** Put shooter, keeper and ball on their marks for the current kick. */
  placeKick() {
    const cy = pitchCenterY();
    const shooter = this.shooter;
    const keeper = this.keeper;
    const dir = this.attackingRight ? 1 : -1;
    shooter.x = this.spotX - dir * 26;
    shooter.y = cy;
    shooter.vx = 0;
    shooter.vy = 0;
    shooter.faceX = dir;
    shooter.faceY = 0;
    shooter.moving = false;
    keeper.x = this.goalX + (this.attackingRight ? -10 : 10);
    keeper.y = cy;
    keeper.vx = 0;
    keeper.vy = 0;
    keeper.faceX = -dir;
    keeper.faceY = 0;
    keeper.diveT = 0;
    keeper.reactT = 0;
    keeper.alerted = false;
    keeper.moving = false;
    this.ball.reset(this.spotX, cy);
    this.ball.trail = [];
    this.aim = { x: this.goalX, y: cy };
    this.power = 0;
    this.charging = false;
    this.keeperDiveTarget = null;
    this.keeperReactT = 0;
    this.flightT = 0;
    this.aiTarget = null;
    this.keeperTouched = false;
    this.diveT = 0;
    const team = this.turn === 'shoot' ? this.garuda : this.komodo;
    team.controlled = this.turn === 'shoot' ? shooter : keeper;
    this.phase = this.turn === 'shoot' ? 'aim' : 'runup';
    this.phaseT = 0;
  }

  /** Launch the ball from the spot toward (tx, ty) at the given power (0..1). */
  launchShot(tx, ty, power) {
    const speed = PHYSICS.shotMinSpeed + (PHYSICS.shotMaxSpeed - PHYSICS.shotMinSpeed) * power;
    const loft = PHYSICS.shotLoft * (0.3 + power * 0.5);
    this.ball.launch(tx, ty, speed, loft, this.shooter.team.id);
    this.particles.dust(this.ball.x, this.ball.y, 10);
    this.sound.kick();
    this.phase = 'flight';
    this.phaseT = 0;
    this.flightT = 0;
    // The AI keeper reads the shot late and with error: a corner beats them,
    // a shot straight at them gets saved.
    if (this.turn === 'shoot') {
      this.keeperReactT = 0.22;
      const gy = goalY();
      this.keeperDiveTarget = clamp(ty + (Math.random() - 0.5) * 150, gy.top + 8, gy.bottom - 8);
    }
  }

  /** Player shoots: release Space (charged) or click (fixed power). */
  playerShoot(power) {
    const gy = goalY();
    const aimY = clamp(this.aim.y, gy.top - 34, gy.bottom + 34);
    this.launchShot(this.goalX + 6, aimY, power);
  }

  /** The AI picks its corner, runs up, and shoots at your goal. */
  aiShoot() {
    const gy = goalY();
    const pick = Math.random();
    const corner = pick < 0.42 ? gy.top + 18 + Math.random() * 22
      : pick < 0.84 ? gy.bottom - 40 + Math.random() * 22
      : pitchCenterY() + (Math.random() - 0.5) * 40;
    this.aiTarget = { x: this.goalX - 6, y: corner };
    this.launchShot(this.aiTarget.x, this.aiTarget.y, 0.55 + Math.random() * 0.35);
  }

  /** Resolve one kick: 'goal' | 'save' | 'miss'. Advances score, round and turn. */
  resolveKick(outcome) {
    const scoringTeam = this.turn === 'shoot' ? 'garuda' : 'komodo';
    if (outcome === 'goal') this.score[scoringTeam]++;
    this.kicks[scoringTeam]++;
    const youScored = outcome === 'goal' && this.turn === 'shoot';
    const youSaved = outcome === 'save' && this.turn === 'defend';
    if (youScored || youSaved) {
      this.particles.confetti(this.goalX, pitchCenterY());
      this.sound.cheer(2.2);
      this.sound.goalHorn();
    } else if (outcome === 'goal') {
      this.sound.cheer(1.2);
    }
    const kickNo = this.kicks.garuda + this.kicks.komodo;
    const label = outcome === 'goal' ? 'GOL!' : outcome === 'save' ? 'DITANGKAP KIPER!' : 'MELESET!';
    this.banner = label;
    this.bannerSub = `${scoringTeam === 'garuda' ? 'Garuda' : 'Komodo'} ${this.score.garuda} - ${this.score.komodo} Komodo  •  Tendangan ${kickNo} dari ${this.suddenDeath ? 'sudden death' : '10'}`;
    this.phase = 'banner';
    this.phaseT = 0;
  }

  /** True when the shootout is decided. Called from advance(), when this.round
   *  is already the NEXT round to play: rounds 1-5 can only end early when the
   *  trailer cannot catch up; after round 5 (or in sudden death) any lead ends it. */
  isDecided() {
    if (this.round <= 5) {
      // Early finish: the trailer cannot catch up with its kicks left.
      const left = { garuda: 5 - this.kicks.garuda, komodo: 5 - this.kicks.komodo };
      if (this.score.garuda - this.score.komodo > left.komodo) return true;
      if (this.score.komodo - this.score.garuda > left.garuda) return true;
      return false;
    }
    // Round 5 done (both kicked) or sudden death: any lead decides.
    return this.score.garuda !== this.score.komodo;
  }

  advance() {
    if (this.turn === 'shoot') {
      this.turn = 'defend';
    } else {
      this.turn = 'shoot';
      this.round++;
      if (this.round > 5 && this.score.garuda === this.score.komodo) this.suddenDeath = true;
    }
    if (this.isDecided()) {
      this.phase = 'done';
      this.phaseT = 0;
      const won = this.score.garuda > this.score.komodo;
      this.result = won ? 'GARUDA FC MENANG ADU PENALTI! 🏆' : 'KOMODO FC MENANG ADU PENALTI! 🏆';
      this.sound.whistle(3);
      return;
    }
    this.placeKick();
  }

  /** One frame of the shootout. Returns 'exit-to-menu' when the player leaves. */
  update(dt, controls) {
    const gy = goalY();
    // Leaving from the result panel: R or click goes back to the menu.
    if (this.phase === 'done') {
      if (controls.takeRestart()) return 'exit-to-menu';
      if (controls.takeClick()) return 'exit-to-menu';
      return null;
    }
    if (this.phase === 'banner') {
      this.phaseT += dt;
      this.particles.step(dt);
      if (this.phaseT >= 1.8) this.advance();
      return null;
    }
    if (this.phase === 'aim') {
      // Aim follows the mouse, clamped around the goal mouth.
      const m = controls.mouse;
      if (m.inside) {
        this.aim.x = clamp(m.x, this.goalX - 30, this.goalX + 70);
        this.aim.y = clamp(m.y, gy.top - 34, gy.bottom + 34);
      }
      // Charged shot: hold Space, release to shoot.
      const charging = controls.chargingShot;
      if (charging) this.power = controls.chargePower(performance.now());
      if (this.charging && !charging && this.power > 0.12) {
        this.playerShoot(this.power);
        this.power = 0;
      }
      this.charging = charging;
      const click = controls.takeClick();
      if (click) this.playerShoot(0.75);
      return null;
    }
    if (this.phase === 'runup') {
      // The AI shooter walks up to the ball, then shoots.
      const shooter = this.shooter;
      const team = this.turn === 'shoot' ? this.garuda : this.komodo;
      const dir = this.attackingRight ? 1 : -1;
      team.steer(shooter, this.ball.x - dir * 26, this.ball.y, PHYSICS.opponentSpeed, dt);
      shooter.x += shooter.vx * dt;
      shooter.y += shooter.vy * dt;
      // You are the keeper: the mouse slides you along the line, click dives.
      // The slide is deliberately slower than the ball: you must anticipate
      // a corner during the run-up, not just chase the ball after it is hit.
      const keeper = this.keeper;
      const m = controls.mouse;
      if (m.inside) {
        const targetY = clamp(m.y, gy.top + 6, gy.bottom - 6);
        keeper.y += clamp(targetY - keeper.y, -260 * dt, 260 * dt);
        keeper.faceX = this.attackingRight ? -1 : 1;
      }
      if (controls.takeClick() || controls.chargingShot) {
        if (this.diveT <= 0) {
          this.diveT = 0.55;
          this.diveTargetY = this.ball.y;
          this.sound.bounce();
        }
      }
      if (this.diveT > 0) {
        this.diveT -= dt;
        keeper.y += clamp(this.diveTargetY - keeper.y, -PHYSICS.keeperDiveSpeed * dt, PHYSICS.keeperDiveSpeed * dt);
      }
      this.phaseT += dt;
      if (this.phaseT >= 0.7) this.aiShoot();
      return null;
    }
    if (this.phase === 'flight') {
      this.flightT += dt;
      const keeper = this.keeper;
      // The AI keeper reacts late, then dives at the ball's line.
      if (this.turn === 'shoot' && this.keeperDiveTarget !== null) {
        if (this.keeperReactT > 0) {
          this.keeperReactT -= dt;
        } else {
          this.komodo.steer(keeper, keeper.x, this.keeperDiveTarget, PHYSICS.keeperDiveSpeed, dt);
          keeper.x += keeper.vx * dt;
          keeper.y += keeper.vy * dt;
        }
      }
      // The human keeper CANNOT slide once the ball is hit: the kick is decided
      // by where you stood during the run-up plus a committed dive. (A slide
      // that tracks the ball in flight makes every save automatic.)
      if (this.turn === 'defend') {
        // A click (or Space) during the flight starts a dive at the ball's
        // line at that moment: a quick read can still save it.
        if (controls.takeClick() || controls.chargingShot) {
          if (this.diveT <= 0) {
            this.diveT = 0.55;
            this.diveTargetY = this.ball.y;
            this.sound.bounce();
          }
        }
        if (this.diveT > 0) {
          this.diveT -= dt;
          keeper.y += clamp(this.diveTargetY - keeper.y, -PHYSICS.keeperDiveSpeed * dt, PHYSICS.keeperDiveSpeed * dt);
        }
      }
      const goal = this.ball.step(dt);
      if (goal) {
        this.resolveKick('goal');
        return null;
      }
      // A keeper who gets a hand to it saves it.
      const d = Math.hypot(this.ball.x - keeper.x, this.ball.y - keeper.y);
      const nearLine = Math.abs(this.ball.x - this.goalX) < 110;
      if (!this.keeperTouched && d < 30 && this.ball.z < 30 && nearLine) {
        this.keeperTouched = true;
        this.ball.vx = -this.ball.vx * 0.25;
        this.ball.vy = (Math.random() - 0.5) * 260;
        this.resolveKick('save');
        return null;
      }
      // Dead ball or time out: it missed.
      if (this.flightT > 2.5 || (this.flightT > 0.6 && this.ball.speed < 40 && this.ball.z === 0)) {
        this.resolveKick(this.keeperTouched ? 'save' : 'miss');
        return null;
      }
      this.particles.step(dt);
      return null;
    }
    return null;
  }

  drawHud(ctx) {
    ctx.fillStyle = COLORS.hudBg;
    ctx.fillRect(0, 0, VIEW.width, 64);
    ctx.fillStyle = COLORS.hudLine;
    ctx.fillRect(0, 61, VIEW.width, 3);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIGA NUSANTARA  •  ADU PENALTI', 20, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px system-ui, sans-serif';
    const roundLabel = this.suddenDeath ? `Sudden death — ronde ${this.round}` : `Ronde ${Math.min(this.round, 5)} dari 5`;
    ctx.fillText(roundLabel, 20, 42);
    const cx = VIEW.width / 2;
    ctx.fillStyle = '#e11d2e';
    ctx.beginPath();
    ctx.roundRect(cx - 196, 12, 118, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(cx + 78, 12, 118, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('GARUDA', cx - 90, 26);
    ctx.textAlign = 'left';
    ctx.fillText('KOMODO', cx + 90, 26);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.score.garuda}  -  ${this.score.komodo}`, cx, 24);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const turnLabel = this.phase === 'done' ? 'SELESAI' : this.turn === 'shoot' ? 'Giliran Garuda menendang' : 'Giliran Komodo menendang — kamu jadi kiper!';
    ctx.fillText(turnLabel, cx, 50);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(this.turn === 'shoot' ? 'ARAHKAN MOUSE  •  SPASI TEMBAK' : 'GERAKKAN MOUSE — KIPER  •  KLIK MENUKIK', VIEW.width - 20, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('R — kembali ke menu', VIEW.width - 20, 42);
  }

  render(ctx, elapsed) {
    drawStadium(ctx, elapsed, 0.3);
    drawPitch(ctx);
    drawPlayer(ctx, this.shooter, this.turn === 'shoot');
    drawPlayer(ctx, this.keeper, this.turn === 'defend');
    drawBall(ctx, this.ball);
    this.particles.draw(ctx);
    this.drawHud(ctx);
    if (this.phase === 'aim') {
      // Aim crosshair + dotted guide from the ball to the target.
      ctx.strokeStyle = 'rgba(245,179,1,0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.ball.x, this.ball.y);
      ctx.lineTo(this.aim.x, this.aim.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(this.aim.x, this.aim.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.aim.x - 18, this.aim.y);
      ctx.lineTo(this.aim.x + 18, this.aim.y);
      ctx.moveTo(this.aim.x, this.aim.y - 18);
      ctx.lineTo(this.aim.x, this.aim.y + 18);
      ctx.stroke();
      // Hint on a dark pill so it reads over the crowd, like the match toast.
      const hint = 'Arahkan ke sudut gawang — tahan Spasi untuk tenaga, lepas untuk menembak';
      ctx.font = 'bold 14px system-ui, sans-serif';
      const hw = ctx.measureText(hint).width + 36;
      ctx.fillStyle = 'rgba(6,12,20,0.78)';
      ctx.beginPath();
      ctx.roundRect((VIEW.width - hw) / 2, 78, hw, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, VIEW.width / 2, 95);
    }
    drawPowerBar(ctx, this.power);
    if (this.phase === 'banner') {
      drawBanner(ctx, this.banner, this.bannerSub);
    }
    if (this.phase === 'runup') {
      const hint = 'Komodo bersiap menendang — posisikan kiper dengan mouse!';
      ctx.font = 'bold 16px system-ui, sans-serif';
      const hw = ctx.measureText(hint).width + 36;
      ctx.fillStyle = 'rgba(6,12,20,0.78)';
      ctx.beginPath();
      ctx.roundRect((VIEW.width - hw) / 2, 78, hw, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, VIEW.width / 2, 95);
    }
    if (this.phase === 'done') {
      ctx.fillStyle = 'rgba(4,10,16,0.82)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ADU PENALTI SELESAI', VIEW.width / 2, 210);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(`GARUDA ${this.score.garuda} - ${this.score.komodo} KOMODO`, VIEW.width / 2, 300);
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(this.result, VIEW.width / 2, 366);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Tekan R atau klik untuk kembali ke menu', VIEW.width / 2, 440);
    }
  }

  /** Fixed readable state for the ?shot=penalty screenshot (real render, frozen). */
  pose() {
    this.score = { garuda: 2, komodo: 1 };
    this.kicks = { garuda: 2, komodo: 2 };
    this.round = 3;
    this.turn = 'shoot';
    this.suddenDeath = false;
    this.phase = 'aim';
    this.phaseT = 0;
    this.placeKick();
    this.aim = { x: this.goalX, y: pitchCenterY() - 52 };
    this.power = 0.62;
  }

  debugState() {
    return {
      phase: this.phase,
      score: { ...this.score },
      kicks: { ...this.kicks },
      round: this.round,
      turn: this.turn,
      suddenDeath: this.suddenDeath,
      result: this.result,
    };
  }

  /** Test-only hook (live only under ?test=1): shoot at a corner at once. */
  testShoot(topCorner) {
    if (this.phase !== 'aim') return false;
    const gy = goalY();
    this.aim = { x: this.goalX, y: topCorner ? gy.top + 12 : gy.bottom - 12 };
    this.playerShoot(0.9);
    return true;
  }
}
