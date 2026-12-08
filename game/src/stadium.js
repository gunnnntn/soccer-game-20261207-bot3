// stadium.js — everything the eye sees on the field: pitch, stands, crowd, players,
// the ball, dust and confetti. One job: draw the world. No rules, no input.

import { COLORS, CROWD, MATCH, PITCH, TEAMS, VIEW, goalY } from './settings.js';

/** Deterministic pseudo-random from an integer seed (stable crowd, stable poses). */
export function seeded(index, salt = 0) {
  let t = (index * 2654435761 + salt * 40503) >>> 0;
  t ^= t >>> 15;
  t = (t * 2246822519) >>> 0;
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}

const CROWD_COLORS = ['#e11d2e', '#2563eb', '#f5f5f5', '#f5b301', '#ff8a80', '#90caf9', '#ffe082', '#ffffff'];

function crowdDots() {
  const dots = [];
  let i = 0;
  const pushRow = (x0, y0, x1, y1, rows, cols, horizontal) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = horizontal ? x0 + ((x1 - x0) * (c + 0.5)) / cols : x0 + r * 13;
        const y = horizontal ? y0 + r * 13 : y0 + ((y1 - y0) * (c + 0.5)) / cols;
        dots.push({ x, y, i: i++, tint: CROWD_COLORS[i % CROWD_COLORS.length] });
      }
    }
  };
  pushRow(20, 74, VIEW.width - 20, 74, CROWD.rowsTop, 112, true);
  pushRow(20, VIEW.height - 52, VIEW.width - 20, VIEW.height - 52, CROWD.rowsBottom, 112, true);
  pushRow(14, PITCH.y + 8, 14, PITCH.y + PITCH.height - 8, CROWD.colsSide, 40, false);
  pushRow(VIEW.width - 66, PITCH.y + 8, VIEW.width - 66, PITCH.y + PITCH.height - 8, CROWD.colsSide, 40, false);
  return dots;
}

const CROWD_DOTS = crowdDots();

export function drawStadium(ctx, time, excitement) {
  ctx.fillStyle = COLORS.stand;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stand floors.
  ctx.fillStyle = COLORS.standSeat;
  ctx.fillRect(8, 70, VIEW.width - 16, PITCH.y - 78);
  ctx.fillRect(8, PITCH.y + PITCH.height + 8, VIEW.width - 16, VIEW.height - PITCH.y - PITCH.height - 16);
  ctx.fillRect(8, PITCH.y, PITCH.x - 16, PITCH.height);
  ctx.fillRect(PITCH.x + PITCH.width + 8, PITCH.y, PITCH.x - 16, PITCH.height);

  // The crowd: dots that bounce higher as excitement rises (a goal makes them jump).
  for (const d of CROWD_DOTS) {
    const wave = Math.sin(time * 2.2 + d.i * 0.35) * 1.2;
    const jump = excitement * (5 + 5 * seeded(d.i, 7)) * Math.abs(Math.sin(time * 9 + d.i));
    ctx.fillStyle = d.tint;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump + wave * excitement, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand rails.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8.5, 70.5, VIEW.width - 17, PITCH.y - 78);
  ctx.strokeRect(8.5, PITCH.y + PITCH.height + 8.5, VIEW.width - 17, VIEW.height - PITCH.y - PITCH.height - 17);
}

function drawGoalNet(ctx, gx, gyTop, gyBottom, facingRight) {
  const depth = PITCH.goalDepth;
  const x0 = facingRight ? gx : gx - depth;
  const x1 = facingRight ? gx + depth : gx;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x0, gyTop, depth, gyBottom - gyTop);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let x = x0; x <= x1; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, gyTop);
    ctx.lineTo(x, gyBottom);
    ctx.stroke();
  }
  for (let y = gyTop; y <= gyBottom; y += 6) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gx, gyTop);
  ctx.lineTo(facingRight ? gx + depth : gx - depth, gyTop);
  ctx.lineTo(facingRight ? gx + depth : gx - depth, gyBottom);
  ctx.lineTo(gx, gyBottom);
  ctx.stroke();
}

export function drawPitch(ctx) {
  const { x, y, width: w, height: h } = PITCH;
  ctx.fillStyle = COLORS.grassEdge;
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  // Mow stripes.
  for (let i = 0; i < w / PITCH.stripeWidth; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(x + i * PITCH.stripeWidth, y, PITCH.stripeWidth, h);
  }
  // Faint grass speckle (deterministic).
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(x + seeded(i, 3) * w, y + seeded(i, 11) * h, 3, 2);
  }
  const gy = goalY();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, spots, arcs, corners — both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 168), cy - 138, 168, 276);
    ctx.strokeRect(Math.min(gx, gx + dir * 72), cy - 78, 72, 156);
    ctx.beginPath();
    ctx.arc(gx + dir * 118, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 168, cy, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    for (const [cornerY, startAngle, endAngle] of side === 0
      ? [[y, 0, Math.PI / 2], [y + h, -Math.PI / 2, 0]]
      : [[y, Math.PI / 2, Math.PI], [y + h, Math.PI, (Math.PI * 3) / 2]]) {
      ctx.beginPath();
      ctx.arc(gx, cornerY, 16, startAngle, endAngle);
      ctx.stroke();
    }
  }
  // Goals with nets, outside the touchlines.
  drawGoalNet(ctx, x, gy.top, gy.bottom, false);
  drawGoalNet(ctx, x + w, gy.top, gy.bottom, true);
}

export function drawPlayer(ctx, p, isControlled) {
  const r = MATCH.playerRadius;
  const team = p.team;
  const keeperShirt = p.role === 'GK' ? (p.team.id === 'garuda' ? '#f5b301' : '#22c55e') : team.shirt;
  const keeperDark = p.role === 'GK' ? '#b8860b' : team.shirtDark;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.85, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs (two boots, scissoring while running).
  const swing = p.moving ? Math.sin(p.runPhase) * 5 : 0;
  const px = -p.faceY;
  const py = p.faceX;
  ctx.fillStyle = '#141414';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(p.x + px * s * 5 + p.faceX * swing * s, p.y + r * 0.55 + py * s * 5 + p.faceY * swing * s, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Torso (kit) with number.
  ctx.fillStyle = keeperShirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = keeperDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Head above the shoulders.
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 3, p.y - r - 3 + p.faceY * 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.hair;
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 3, p.y - r - 5 + p.faceY * 3, 6, Math.PI, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * (r + 2), p.y + p.faceY * (r + 2));
  ctx.lineTo(p.x + p.faceX * (r + 8), p.y + p.faceY * (r + 8));
  ctx.stroke();
  // Controlled player: gold ring and marker.
  if (isControlled) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 22);
    ctx.lineTo(p.x - 7, p.y - r - 32);
    ctx.lineTo(p.x + 7, p.y - r - 32);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawPlayers(ctx, garuda, komodo) {
  const controlled = garuda.controlled;
  for (const p of [...garuda.players, ...komodo.players]) {
    drawPlayer(ctx, p, p === controlled);
  }
}

export function drawBall(ctx, ball) {
  // Trail: the ball must read at speed.
  for (let i = ball.trail.length - 1; i >= 0; i--) {
    const t = ball.trail[i];
    const alpha = 0.16 * (1 - i / ball.trail.length);
    if (alpha <= 0.01) continue;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z, MATCH.ballRadius * (1 - i * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass and shrinks as the ball rises.
  const lift = Math.min(1, ball.z / 120);
  ctx.fillStyle = `rgba(0,0,0,${(0.32 * (1 - lift * 0.6)).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5, MATCH.ballRadius * (1 - lift * 0.35), MATCH.ballRadius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height.
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, MATCH.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, MATCH.ballRadius - 0.75, 0, Math.PI * 2);
  ctx.stroke();
  // Pentagon patches, rotating with the spin.
  ctx.fillStyle = '#1c1c1c';
  for (let k = 0; k < 5; k++) {
    const a = ball.spin + (k * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5, by + Math.sin(a) * 5, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export class Particles {
  constructor() {
    this.list = [];
  }

  get count() {
    return this.list.length;
  }

  dust(x, y, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 90;
      this.list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        life: 0, maxLife: 0.45 + Math.random() * 0.3,
        size: 2 + Math.random() * 2.5, color: '200,220,180', gravity: 60, shape: 'dot',
      });
    }
  }

  confetti(x, y, n = 90) {
    const colors = ['245,179,1', '225,29,46', '37,99,235', '255,255,255', '34,197,94'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const sp = 160 + Math.random() * 320;
      this.list.push({
        x: x + (Math.random() - 0.5) * 120, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, maxLife: 1.4 + Math.random() * 1.2,
        size: 3 + Math.random() * 3, color: colors[i % colors.length],
        gravity: 300, shape: 'rect', rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12,
      });
    }
  }

  step(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-1.2 * dt);
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.life < p.maxLife);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = `rgba(${p.color},${alpha.toFixed(3)})`;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.fillStyle = `rgba(${p.color},${(alpha * 0.7).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
