// overlay.js — everything drawn over the game: scoreboard, clock, stamina and power
// bars, goal banners, toasts and the full-time panel. One job: the HUD. No rules.

import { COLORS, HUD, TEAMS, VIEW } from './settings.js';

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(255,255,255,0.18)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, VIEW.width, HUD.height);
  ctx.fillStyle = COLORS.hudLine;
  ctx.fillRect(0, HUD.height - 3, VIEW.width, 3);

  ctx.textBaseline = 'middle';
  // Left: competition label.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIGA NUSANTARA  •  DERBY', 20, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Garuda FC vs Komodo FC — 5 lawan 5', 20, 42);

  // Centre: team chips, score, clock. Chips leave a gap for the score.
  const cx = VIEW.width / 2;
  const chip = (team, rectX, textX, align) => {
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.roundRect(rectX, 12, 118, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.fillText(team.name, textX, 26);
  };
  chip(TEAMS.garuda, cx - 196, cx - 90, 'right');
  chip(TEAMS.komodo, cx + 78, cx + 90, 'left');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.garuda}  -  ${state.score.komodo}`, cx, 24);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`⏱ ${formatClock(state.clock)}`, cx, 50);

  // Right: stamina of the player you control.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const label = state.controlled ? `STAMINA  #${state.controlled.number} ${state.controlled.role}` : 'STAMINA';
  ctx.fillText(label, VIEW.width - 20, 20);
  bar(ctx, VIEW.width - 220, 30, 200, 10, (state.controlled?.stamina ?? 100) / 100, '#22c55e');
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('WASD gerak  •  Shift sprint  •  Klik umpan  •  Spasi tembak', VIEW.width - 20, 50);
}

export function drawPowerBar(ctx, power) {
  if (power <= 0.02) return;
  const w = 260;
  const h = 14;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 96;
  ctx.fillStyle = 'rgba(6,12,20,0.72)';
  ctx.fillRect(x - 12, y - 26, w + 24, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TENAGA TEMBAKAN', VIEW.width / 2, y - 12);
  const color = power < 0.5 ? '#22c55e' : power < 0.8 ? COLORS.gold : '#e11d2e';
  bar(ctx, x, y, w, h, power, color);
}

export function drawBanner(ctx, title, sub) {
  ctx.fillStyle = COLORS.bannerBg;
  ctx.fillRect(0, VIEW.height / 2 - 86, VIEW.width, 172);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 24);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 + 40);
  }
}

export function drawToast(ctx, text) {
  if (!text) return;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  const x = (VIEW.width - w) / 2;
  const y = HUD.height + 14;
  ctx.fillStyle = 'rgba(6,12,20,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y + 17);
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(4,10,16,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 62px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(`GARUDA ${state.score.garuda} - ${state.score.komodo} KOMODO`, VIEW.width / 2, 300);
  const winner =
    state.score.garuda > state.score.komodo
      ? 'GARUDA FC MENANG! 🏆'
      : state.score.komodo > state.score.garuda
        ? 'KOMODO FC MENANG! 🏆'
        : 'SERI — DERBY YANG SENGIT!';
  ctx.fillStyle = '#22c55e';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(winner, VIEW.width / 2, 366);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Tekan R atau klik untuk main lagi', VIEW.width / 2, 440);
  if (state.events.length > 0) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const lines = state.events.slice(-4);
    lines.forEach((event, i) => {
      ctx.fillText(event, VIEW.width / 2, 500 + i * 26);
    });
  }
}
