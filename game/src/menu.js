// menu.js — the title menu of Derby Nusantara: pick Full Match or Penalty Shootout.
// One job: draw the menu and say which button a click hit. No rules, no input.

import { COLORS, VIEW } from './settings.js';

const BTN = { x: 400, w: 480, h: 84 };

export const MENU_BUTTONS = [
  {
    id: 'match',
    key: '1',
    title: 'FULL MATCH',
    sub: 'Garuda FC vs Komodo FC — 5 lawan 5, 2 menit',
    y: 296,
  },
  {
    id: 'penalty',
    key: '2',
    title: 'PENALTY SHOOTOUT',
    sub: 'Adu penalti 5 tendangan — kalahkan kiper lawan!',
    y: 404,
  },
];

/** Which menu button (if any) sits under canvas point (x, y). */
export function menuButtonAt(x, y) {
  for (const b of MENU_BUTTONS) {
    if (x >= BTN.x && x <= BTN.x + BTN.w && y >= b.y && y <= b.y + BTN.h) return b.id;
  }
  return null;
}

export function drawMenu(ctx, hoverId) {
  // Dim the pitch behind the panel so the text reads at a glance.
  ctx.fillStyle = 'rgba(4,10,16,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('DERBY NUSANTARA', VIEW.width / 2, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Garuda FC vs Komodo FC  •  Liga Nusantara', VIEW.width / 2, 182);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Pilih mode permainan:', VIEW.width / 2, 236);

  for (const b of MENU_BUTTONS) {
    const hover = hoverId === b.id;
    ctx.fillStyle = hover ? 'rgba(245,179,1,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.roundRect(BTN.x, b.y, BTN.w, BTN.h, 10);
    ctx.fill();
    ctx.strokeStyle = hover ? COLORS.gold : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = hover ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(BTN.x, b.y, BTN.w, BTN.h, 10);
    ctx.stroke();
    // Key hint chip on the left.
    ctx.fillStyle = hover ? COLORS.gold : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.roundRect(BTN.x + 16, b.y + 22, 40, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#0b1526';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(b.key, BTN.x + 36, b.y + 43);
    // Title + subtitle.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(b.title, BTN.x + 72, b.y + 32);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(b.sub, BTN.x + 72, b.y + 60);
    ctx.textAlign = 'center';
  }

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD gerak  •  Shift sprint  •  Klik umpan  •  Spasi tembak  •  M bisu', VIEW.width / 2, 540);
  ctx.fillText('Tekan 1 atau Enter untuk Full Match — 2 untuk Adu Penalti', VIEW.width / 2, 572);
}
