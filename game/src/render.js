// Rooftop Rumble — everything drawn on the canvas.
// The stage, the two fighters (drawn as vector characters, no images),
// particles, HUD and announcements.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, makeRng } from './config.js';

// Fixed skyline so every run looks the same.
const skyRng = makeRng(99);
const BUILDINGS = [];
for (let i = 0; i < 26; i++) {
  BUILDINGS.push({
    x: i * 52 - 20,
    w: 34 + skyRng() * 30,
    h: 90 + skyRng() * 190,
    lit: Array.from({ length: 12 }, () => skyRng() > 0.6),
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241640');
  sky.addColorStop(0.55, '#5c2350');
  sky.addColorStop(0.85, '#c65a3c');
  sky.addColorStop(1, '#e07840');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun and a few early stars.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(1010, 430, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
  ctx.beginPath();
  ctx.arc(1010, 430, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 24; i++) {
    const sx = (i * 173) % VIEW_W;
    const sy = (i * 61) % 150;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Skyline, far layer then near layer.
  for (const layer of [0.55, 0.85]) {
    ctx.fillStyle = layer < 0.7 ? '#3a2350' : '#2a1838';
    for (const b of BUILDINGS) {
      const h = b.h * layer;
      ctx.fillRect(b.x, GROUND_Y - 40 - h, b.w, h + 40);
      if (layer > 0.7) {
        ctx.fillStyle = '#ffd76a';
        b.lit.forEach((on, k) => {
          if (!on) return;
          const wx = b.x + 6 + (k % 3) * 12;
          const wy = GROUND_Y - 40 - h + 10 + Math.floor(k / 3) * 18;
          ctx.fillRect(wx, wy, 6, 8);
        });
        ctx.fillStyle = '#2a1838';
      }
    }
  }

  // Neon signs on the nearest roofs.
  const signs = [
    { x: 150, y: 300, text: 'RAMEN', color: '#ff5d8f' },
    { x: 1060, y: 250, text: '24H', color: '#37e0c8' },
  ];
  ctx.textAlign = 'center';
  ctx.font = '900 30px "Arial Black", sans-serif';
  for (const s of signs) {
    const glow = 0.55 + 0.35 * Math.sin(t / 28 + s.x);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = glow;
    ctx.fillText(s.text, s.x, s.y);
    ctx.globalAlpha = 1;
  }

  // Rooftop floor and parapet.
  ctx.fillStyle = '#4a3a52';
  ctx.fillRect(0, GROUND_Y - 26, VIEW_W, 26);
  ctx.fillStyle = '#5d4a68';
  ctx.fillRect(0, GROUND_Y - 26, VIEW_W, 4);
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#3b2c40');
  floor.addColorStop(1, '#241a28');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 18 + i * 14);
    ctx.lineTo(VIEW_W, GROUND_Y + 18 + i * 14);
    ctx.stroke();
  }
  // Vent boxes and a blinking antenna at the edges.
  ctx.fillStyle = '#332639';
  ctx.fillRect(36, GROUND_Y - 64, 74, 38);
  ctx.fillRect(1170, GROUND_Y - 52, 60, 26);
  ctx.strokeStyle = '#6b5578';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, GROUND_Y - 64);
  ctx.lineTo(90, GROUND_Y - 130);
  ctx.stroke();
  ctx.fillStyle = Math.floor(t / 30) % 2 ? '#ff4757' : '#7a2430';
  ctx.beginPath();
  ctx.arc(90, GROUND_Y - 134, 5, 0, Math.PI * 2);
  ctx.fill();
}

// ---- fighters ------------------------------------------------------------

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const flashing = f.flash > 0;
  const main = flashing ? '#ffffff' : d.color;
  const dark = flashing ? '#ffffff' : d.dark;
  const trim = flashing ? '#ffffff' : d.trim;
  const skin = flashing ? '#ffffff' : (d.name === 'KIP' ? '#f2c89b' : '#8a6f4d');
  const h = f.state === 'crouch' || f.state === 'block' ? d.crouchHeight
    : f.state === 'down' ? 34 : d.height;
  const bob = f.state === 'idle' ? Math.sin((t + (d.name === 'KIP' ? 0 : 20)) / 14) * 2 : 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, d.width * 0.75, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'down') {
    // Lying flat, stars circling.
    ctx.fillStyle = main;
    roundRect(ctx, -d.width * 0.9, -26, d.width * 1.8, 24, 10);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(d.width * 0.95, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i++) {
      const a = t / 12 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(d.width * 0.95 + Math.cos(a) * 24, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const crouch = f.state === 'crouch' || f.state === 'block';
  const hipY = -h * 0.52 + bob;
  const shoulderY = -h * 0.86 + bob;
  const headY = -h * 0.94 + bob;

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.t / 5) * 10 : 0;
  const legSpread = crouch ? 16 : 10;
  limb(ctx, 0, hipY, -legSpread + step, -2, 11, dark);
  limb(ctx, 0, hipY, legSpread - step, -2, 11, dark);
  // Feet.
  ctx.fillStyle = trim;
  ctx.fillRect(-legSpread + step - 8, -8, 18, 7);
  ctx.fillRect(legSpread - step - 9, -8, 18, 7);

  // Torso (jacket).
  ctx.fillStyle = main;
  const torsoH = crouch ? h * 0.42 : h * 0.46;
  roundRect(ctx, -d.width / 2 + 2, shoulderY, d.width - 4, torsoH, 9);
  ctx.fill();
  if (flashing) {
    // A dark rim keeps the white hit-flash readable as a fighter, not a blob.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Belt.
  ctx.fillStyle = dark;
  ctx.fillRect(-d.width / 2 + 2, shoulderY + torsoH - 7, d.width - 4, 7);

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  if (flashing) {
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Hair / headband, distinct per fighter.
  if (d.name === 'KIP') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, headY - 4, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    // Headband with trailing tails.
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-12, headY - 8, 28, 5);
    const wave = Math.sin(t / 8) * 4;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 6);
    ctx.lineTo(-30, headY - 2 + wave);
    ctx.lineTo(-28, headY + 4 + wave);
    ctx.lineTo(-12, headY - 1);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1d1533';
    ctx.beginPath();
    ctx.arc(0, headY - 5, 15, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    // Shoulder pads — the bulky silhouette.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-d.width / 2 + 2, shoulderY + 6, 10, 0, Math.PI * 2);
    ctx.arc(d.width / 2 - 2, shoulderY + 6, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(8, headY - 3, 4, 4);

  // Arms — the pose tells the state.
  const guardY = shoulderY + 12;
  if (f.state === 'attack' && f.move) {
    const mv = f.move;
    const p = Math.min(1, Math.max(0, (f.t - mv.startup) / Math.max(1, mv.active)));
    const reach = 14 + p * mv.range * 0.85;
    if (mv.name.includes('Kick') || mv.name.includes('Crush')) {
      // Extended leg.
      limb(ctx, 0, hipY, reach * 0.9, -26, 12, dark);
      limb(ctx, d.width / 2 - 14, guardY, d.width / 2 - 2, guardY + 16, 9, main);
      ctx.fillStyle = trim;
      ctx.fillRect(reach * 0.9 - 2, -34, 20, 10);
    } else {
      // Extended fist.
      limb(ctx, 0, guardY, reach, guardY + 2, 10, main);
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(reach + 4, guardY + 2, 8, 0, Math.PI * 2);
      ctx.fill();
      // Rear arm stays guarding.
      limb(ctx, -4, guardY, -d.width / 2 + 4, guardY + 14, 9, dark);
    }
  } else if (f.state === 'block') {
    // Both forearms crossed in front — the block reads at a glance.
    limb(ctx, -6, guardY, d.width / 2 + 6, guardY - 6, 10, main);
    limb(ctx, 6, guardY + 14, d.width / 2 + 8, guardY + 8, 10, dark);
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(d.width / 2 + 12, guardY, 22, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'hit') {
    // Recoiling, arms thrown back.
    limb(ctx, 0, guardY, -d.width / 2 - 12, guardY - 14, 9, main);
    limb(ctx, 0, guardY + 6, -d.width / 2 - 8, guardY + 18, 9, dark);
  } else if (f.state === 'win') {
    // Fist raised.
    limb(ctx, 6, guardY, 16, guardY - 42, 10, main);
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(17, guardY - 46, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -6, guardY, -d.width / 2 + 2, guardY + 14, 9, dark);
  } else if (f.state === 'jump') {
    limb(ctx, 0, guardY, d.width / 2 - 4, guardY + 16, 9, main);
    limb(ctx, 0, guardY + 4, -d.width / 2 + 6, guardY + 14, 9, dark);
  } else {
    // Guard: fists up in front of the face.
    limb(ctx, 2, guardY, d.width / 2 - 2, guardY - 14 + bob * 0.5, 9, main);
    limb(ctx, -2, guardY + 8, d.width / 2 - 8, guardY - 6 + bob * 0.5, 9, dark);
  }
  ctx.restore();
}

// ---- particles -----------------------------------------------------------

function drawParticles(ctx, m) {
  for (const p of m.particles) {
    const a = 1 - p.life / p.maxLife;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = p.size * 0.6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + p.life / 10), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + p.life * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// ---- HUD -----------------------------------------------------------------

function healthBar(ctx, x, y, w, frac, ghostFrac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3d1620';
  ctx.fillRect(x, y, w, 20);
  const gw = Math.max(0, w * ghostFrac);
  const hw = Math.max(0, w * frac);
  ctx.fillStyle = '#ffffff';
  if (flip) ctx.fillRect(x + w - gw, y, gw, 20);
  else ctx.fillRect(x, y, gw, 20);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - hw, y, hw, 20);
  else ctx.fillRect(x, y, hw, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 26);
}

function drawHud(ctx, m) {
  const [a, b] = m.fighters;
  ctx.textAlign = 'left';
  ctx.font = '900 22px "Arial Black", sans-serif';
  ctx.fillStyle = a.def.color;
  ctx.fillText('P1 · KIP', 40, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.def.color;
  ctx.fillText('GARR · P2', VIEW_W - 40, 34);

  healthBar(ctx, 40, 44, 500, a.hp / MAX_HP, a.ghost / MAX_HP, a.def.color, false);
  healthBar(ctx, VIEW_W - 540, 44, 500, b.hp / MAX_HP, b.ghost / MAX_HP, b.def.color, true);

  // Round pips under each bar.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = m.wins[0] > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 88, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.wins[1] > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 56 - i * 26, 88, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer in the middle.
  ctx.fillStyle = '#1d1533';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 58, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = m.timer <= 10 ? '#ff4757' : '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = m.timer <= 10 ? '#ff4757' : '#ffffff';
  ctx.font = '900 30px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(m.timer), VIEW_W / 2, 69);

  // Move names, so the match-up reads on screen.
  ctx.font = '700 13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.textAlign = 'left';
  ctx.fillText('F jab · G kick', 40, 112);
  ctx.textAlign = 'right';
  ctx.fillText('comma jab · period kick', VIEW_W - 40, 112);
}

function drawBanner(ctx, m) {
  if (!m.banner) return;
  const b = m.banner;
  const pop = b.t < 10 ? 0.6 + (b.t / 10) * 0.5 : 1.1 - Math.min(0.1, (b.t - 10) / 200);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = '900 92px "Arial Black", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(b.text, 0, 0);
  ctx.fillStyle = b.text === 'K.O.!' ? '#ff4757' : '#ffffff';
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = '700 26px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(b.sub, 0, 46);
  }
  ctx.restore();
}

// ---- overlays ------------------------------------------------------------

function drawTitle(ctx, m, t) {
  ctx.fillStyle = 'rgba(16, 8, 32, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 84px "Arial Black", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('ROOFTOP RUMBLE', VIEW_W / 2, 150);
  const grad = ctx.createLinearGradient(0, 90, 0, 160);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = grad;
  ctx.fillText('ROOFTOP RUMBLE', VIEW_W / 2, 150);
  ctx.font = '700 24px sans-serif';
  ctx.fillStyle = '#e4e0ff';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME  ·  FIRST TO 2 ROUNDS  ·  60 SECONDS', VIEW_W / 2, 196);

  const blink = Math.floor(t / 30) % 2 === 0;
  if (blink) {
    ctx.font = '900 30px "Arial Black", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW_W / 2, 660);
  }

  // Controls, two columns.
  ctx.font = '700 20px sans-serif';
  ctx.fillStyle = '#f5a524';
  ctx.textAlign = 'left';
  ctx.fillText('P1 — KIP, the Swift Striker', 300, 250);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A / D move · W jump · S crouch & block', 300, 282);
  ctx.fillText('F snap jab · G rising kick', 300, 312);
  ctx.fillStyle = '#7c6cf0';
  ctx.fillText('P2 — GARR, the Long Reach', 300, 372);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('← / → move · ↑ jump · ↓ crouch & block', 300, 404);
  ctx.fillText(', long straight · . sweep crush', 300, 434);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '400 16px sans-serif';
  ctx.fillText('Block (crouch) to cut any hit down to 1 chip damage.  M mutes the sound.', 300, 480);
  ctx.textAlign = 'center';
}

function drawWin(ctx, m) {
  const w = m.fighters[m.matchWinner];
  ctx.fillStyle = 'rgba(16, 8, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 88px "Arial Black", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(`${w.def.name} WINS!`, VIEW_W / 2, 300);
  ctx.fillStyle = w.def.color;
  ctx.fillText(`${w.def.name} WINS!`, VIEW_W / 2, 300);
  ctx.font = '700 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Rounds ${m.wins[0]} – ${m.wins[1]}  ·  ${w.def.title}`, VIEW_W / 2, 350);
  ctx.font = '900 28px "Arial Black", sans-serif';
  if (Math.floor(m.phaseT / 30) % 2 === 0) {
    ctx.fillText('PRESS ENTER FOR A REMATCH', VIEW_W / 2, 430);
  }
}

// ---- main draw -----------------------------------------------------------

export function drawScene(ctx, m, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  if (m.shake > 0) {
    const s = m.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, t);
  for (const f of m.fighters) drawFighter(ctx, f, t);
  drawParticles(ctx, m);
  ctx.restore();

  if (m.phase === 'title') {
    // Title text first, HUD on top so the bars stay bright under the dimmer.
    drawTitle(ctx, m, t);
    drawHud(ctx, m);
    return;
  }
  drawHud(ctx, m);
  drawBanner(ctx, m);
  if (m.phase === 'matchEnd') drawWin(ctx, m);
  if (m.phase === 'roundEnd' && m.banner === null) {
    // Between banner and next round, keep the last result readable.
  }
}
