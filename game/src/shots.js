// Rooftop Rumble — staged screenshot scenes.
// Each scene builds a real match state (the same objects the live game
// steps) and poses it, so a screenshot is a render of the game's own code.
// ?shot=title|clash|ko|win&seed=7 — the seed keeps every capture identical.

import { createMatch, spawnSparks, spawnRing } from './world.js';

export const SHOT_NAMES = ['title', 'clash', 'ko', 'win'];

function poseClash(m) {
  const [kip, garr] = m.fighters;
  m.phase = 'fight';
  m.phaseT = 200;
  m.timer = 47;
  m.round = 1;
  // Kip's snap jab is one frame into its active window, fist out.
  kip.x = 620;
  kip.state = 'attack';
  kip.t = kip.def.light.startup + 1;
  kip.move = kip.def.light;
  kip.hasHit = true;
  kip.dir = 1;
  // Garr reels from the hit, white flash on, health already chipped.
  garr.x = 700;
  garr.state = 'hit';
  garr.t = 3;
  garr.flash = 5;
  garr.dir = -1;
  garr.hp = 88;
  garr.ghost = 96;
  garr.lastHitstun = 11;
  m.hitstop = 4;
  m.shake = 0;
  spawnSparks(m, 672, 600 - 70, 20, '#ffd23e', 8);
  spawnSparks(m, 672, 600 - 70, 6, '#ffffff', 6);
  spawnRing(m, 672, 600 - 70, '#ffe9a8');
  // Let the burst travel a few frames so the still shows it spread out.
  for (const p of m.particles) {
    p.x += p.vx * 6;
    p.y += p.vy * 6;
    p.life = p.kind === 'ring' ? 8 : 6;
  }
}

function poseKo(m) {
  const [kip, garr] = m.fighters;
  m.phase = 'roundEnd';
  m.phaseT = 24;
  m.round = 2;
  m.wins = [1, 0];
  m.timer = 12;
  kip.x = 590;
  kip.hp = 62;
  kip.ghost = 62;
  kip.state = 'win';
  kip.t = 24;
  kip.dir = 1;
  garr.x = 780;
  garr.hp = 0;
  garr.ghost = 9;
  garr.state = 'down';
  garr.t = 30;
  garr.dir = -1;
  m.banner = { text: 'K.O.!', sub: 'KIP takes the round', t: 24, dur: 110 };
  m.hitstop = 0;
  m.shake = 0;
  spawnSparks(m, 740, 600 - 60, 12, '#ffd23e', 6);
  spawnSparks(m, 700, 600 - 20, 6, '#ffffff', 4);
  for (const p of m.particles) {
    p.x += p.vx * 5;
    p.y += p.vy * 5;
    p.life = 5;
  }
}

function poseWin(m) {
  const [kip, garr] = m.fighters;
  m.phase = 'matchEnd';
  m.phaseT = 10; // rematch prompt visible (it blinks on a 30-frame cycle)
  m.matchWinner = 0;
  m.round = 3;
  m.wins = [2, 1];
  m.timer = 34;
  kip.x = 560;
  kip.hp = 45;
  kip.ghost = 45;
  kip.state = 'win';
  kip.t = 45;
  kip.dir = 1;
  garr.x = 830;
  garr.hp = 0;
  garr.ghost = 11;
  garr.state = 'down';
  garr.t = 50;
  garr.dir = -1;
  m.banner = null;
  m.shake = 0;
}

export function stageShot(name, seed = 7) {
  const m = createMatch(seed);
  if (name === 'title') {
    m.phase = 'title';
    m.phaseT = 0;
    return m;
  }
  if (name === 'clash') { poseClash(m); return m; }
  if (name === 'ko') { poseKo(m); return m; }
  if (name === 'win') { poseWin(m); return m; }
  throw new Error(`unknown shot: ${name}`);
}
