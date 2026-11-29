// Rooftop Rumble — the fight itself, no drawing and no DOM here.
// Pure state + fixed 60 Hz steps, so the same code runs in the browser
// and in a headless Node self-test.

import {
  GROUND_Y, STAGE_LEFT, STAGE_RIGHT, ROUND_TIME, ROUNDS_TO_WIN,
  GRAVITY, MAX_HP, HITSTOP_KO, INTRO_ROUND_FRAMES, INTRO_FIGHT_FRAMES,
  ROUND_END_FRAMES, GHOST_CATCHUP, KIP, GARR, makeRng,
} from './config.js';

export const PHASES = ['title', 'intro', 'fight', 'roundEnd', 'matchEnd'];

export function makeFighter(def, x, dir) {
  return {
    def,
    x, y: GROUND_Y, vx: 0, vy: 0, dir,
    hp: MAX_HP, ghost: MAX_HP,
    state: 'idle', t: 0,
    move: null, hasHit: false,
    flash: 0, onGround: true,
    blocking: false,
  };
}

export function createMatch(seed = 7) {
  const rng = makeRng(seed);
  return {
    rng,
    phase: 'title',
    phaseT: 0,
    round: 1,
    wins: [0, 0],
    timer: ROUND_TIME,
    timerTick: 0,
    hitstop: 0,
    shake: 0,
    banner: null, // { text, sub, t, dur }
    fighters: [
      makeFighter(KIP, 430, 1),
      makeFighter(GARR, 850, -1),
    ],
    particles: [],
    roundWinner: -1, // 0 | 1 | -1 draw | -2 none yet
    matchWinner: -1,
    koSlowmo: 0,
  };
}

export function startMatch(m) {
  m.fighters[0] = makeFighter(KIP, 430, 1);
  m.fighters[1] = makeFighter(GARR, 850, -1);
  m.round = 1;
  m.wins = [0, 0];
  m.matchWinner = -1;
  m.roundWinner = -2;
  m.particles = [];
  m.hitstop = 0;
  m.shake = 0;
  beginRound(m);
}

export function beginRound(m) {
  const [a, b] = m.fighters;
  a.x = 430; b.x = 850;
  for (const f of m.fighters) {
    f.y = GROUND_Y; f.vx = 0; f.vy = 0;
    f.hp = MAX_HP; f.ghost = MAX_HP;
    f.state = 'idle'; f.t = 0; f.move = null; f.hasHit = false;
    f.flash = 0; f.onGround = true; f.blocking = false;
  }
  a.dir = 1; b.dir = -1;
  m.timer = ROUND_TIME;
  m.timerTick = 0;
  m.phase = 'intro';
  m.phaseT = 0;
  m.roundWinner = -2;
  m.banner = { text: `ROUND ${m.round}`, sub: '', t: 0, dur: INTRO_ROUND_FRAMES };
}

// ---- particles -----------------------------------------------------------

export function spawnSparks(m, x, y, n, color, speed = 6) {
  for (let i = 0; i < n; i++) {
    const ang = m.rng() * Math.PI * 2;
    const sp = (0.3 + m.rng() * 0.7) * speed;
    m.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.5,
      life: 0, maxLife: 14 + Math.floor(m.rng() * 10),
      size: 2 + m.rng() * 3, color,
    });
  }
}

export function spawnDust(m, x, y, n) {
  for (let i = 0; i < n; i++) {
    m.particles.push({
      kind: 'dust', x: x + (m.rng() - 0.5) * 30, y: y - m.rng() * 4,
      vx: (m.rng() - 0.5) * 2.4, vy: -0.4 - m.rng() * 0.8,
      life: 0, maxLife: 18 + Math.floor(m.rng() * 12),
      size: 3 + m.rng() * 4, color: '#cbb9a0',
    });
  }
}

export function spawnRing(m, x, y, color) {
  m.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0, maxLife: 16, size: 8, color });
}

// ---- combat --------------------------------------------------------------

function bodyBox(f) {
  const h = f.state === 'crouch' || f.state === 'block' ? f.def.crouchHeight
    : f.state === 'down' ? 34 : f.def.height;
  const w = f.def.width;
  return { x0: f.x - w / 2, x1: f.x + w / 2, y0: f.y - h, y1: f.y };
}

function attackBox(f) {
  const mv = f.move;
  const reach = mv.range;
  const x0 = f.dir === 1 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  const h = f.state === 'crouch' ? f.def.crouchHeight : f.def.height;
  return { x0, x1: x0 + reach, y0: f.y - h * 0.82, y1: f.y - h * 0.2 };
}

function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function startAttack(f, move) {
  f.state = 'attack';
  f.t = 0;
  f.move = move;
  f.hasHit = false;
  f.vx = 0;
}

function applyHit(m, atk, def, blocked) {
  const mv = atk.move;
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1);
    def.state = 'block';
    def.t = 0;
    def.move = null;
    def.lastBlockstun = mv.blockstun;
    def.vx = atk.dir * 1.2;
    def.blocking = true;
    const bx = def.x - atk.dir * (def.def.width / 2 + 4);
    spawnSparks(m, bx, def.y - def.def.height * 0.55, 7, '#9fd8ff', 4.5);
    spawnRing(m, bx, def.y - def.def.height * 0.55, '#bfe6ff');
    m.hitstop = Math.max(m.hitstop, 3);
  } else {
    def.hp = Math.max(0, def.hp - mv.damage);
    def.state = 'hit';
    def.t = 0;
    def.move = null;
    def.lastHitstun = mv.hitstun;
    def.lastHitHeavy = mv.damage >= 10;
    def.flash = 6;
    def.vx = atk.dir * mv.knockback;
    if (mv.launch) { def.vy = mv.launch; def.onGround = false; }
    const hx = def.x - atk.dir * (def.def.width / 2);
    spawnSparks(m, hx, def.y - def.def.height * 0.6, mv.damage >= 10 ? 16 : 11, '#ffd23e', 7);
    spawnSparks(m, hx, def.y - def.def.height * 0.6, 5, '#ffffff', 5);
    m.hitstop = Math.max(m.hitstop, mv.hitstop);
    m.shake = Math.max(m.shake, mv.damage >= 10 ? 9 : 4);
  }
  atk.hasHit = true;
}

function stepFighter(m, f, foe, input) {
  f.t++;
  if (f.flash > 0) f.flash--;

  // The white ghost bar trails real health.
  if (f.ghost > f.hp) f.ghost = Math.max(f.hp, f.ghost - GHOST_CATCHUP);

  const busy = f.state === 'attack' || f.state === 'hit' || f.state === 'block' || f.state === 'down' || f.state === 'win';
  const canAct = f.onGround && !busy && m.phase === 'fight';

  if (canAct) {
    // Face the opponent whenever free.
    f.dir = foe.x >= f.x ? 1 : -1;
    if (input.down) {
      if (f.state !== 'crouch') { f.state = 'crouch'; f.t = 0; }
      f.vx = 0;
      f.blocking = true;
    } else {
      f.blocking = false;
      if (input.light) startAttack(f, f.def.light);
      else if (input.heavy) startAttack(f, f.def.heavy);
      else if (input.left || input.right) {
        const want = input.left ? -1 : 1;
        // Walking backwards still faces the foe.
        f.vx = want * f.def.walkSpeed;
        if (f.state !== 'walk') { f.state = 'walk'; f.t = 0; }
      } else {
        f.vx = 0;
        if (f.state !== 'idle') { f.state = 'idle'; f.t = 0; }
      }
      if (input.jump && f.onGround) {
        f.vy = f.def.jumpVel;
        f.onGround = false;
        f.state = 'jump';
        f.t = 0;
        spawnDust(m, f.x, f.y, 5);
      }
    }
  } else if (f.state === 'crouch' && !input.down) {
    f.state = 'idle'; f.t = 0; f.blocking = false;
  }

  // Attack timing: active frames resolve the hit, then recovery ends it.
  if (f.state === 'attack' && f.move) {
    const mv = f.move;
    const activeStart = mv.startup;
    const activeEnd = mv.startup + mv.active;
    if (f.t > activeStart && f.t <= activeEnd && !f.hasHit && foe.state !== 'down') {
      const foeBlocking = foe.blocking && foe.onGround && foe.dir === -f.dir;
      if (boxesOverlap(attackBox(f), bodyBox(foe))) applyHit(m, f, foe, foeBlocking);
    }
    if (f.t >= mv.startup + mv.active + mv.recovery) {
      f.state = 'idle'; f.t = 0; f.move = null;
    }
  }

  // Stun ends.
  if (f.state === 'hit' && f.move === null) {
    const stun = f.lastHitstun || 11;
    if (f.t >= stun && f.onGround) { f.state = 'idle'; f.t = 0; }
  }
  if (f.state === 'block') {
    const stun = f.lastBlockstun || 8;
    if (f.t >= stun) { f.state = input.down ? 'crouch' : 'idle'; f.t = 0; f.blocking = !!input.down; }
  }

  // Physics.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y; f.vy = 0; f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.t = 0; }
      else if (f.state === 'hit') { /* stays in hitstun on the ground */ }
      spawnDust(m, f.x, f.y, 6);
    }
  }
  f.x += f.vx;
  // Friction on the ground while stunned or blocking.
  if (f.onGround && (f.state === 'hit' || f.state === 'block')) f.vx *= 0.82;
  if (f.x < STAGE_LEFT) f.x = STAGE_LEFT;
  if (f.x > STAGE_RIGHT) f.x = STAGE_RIGHT;
}

// Keep bodies from passing through each other.
function separate(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minGap && a.state !== 'down' && b.state !== 'down') {
    const push = (minGap - Math.abs(dx)) / 2;
    const s = dx >= 0 ? 1 : -1;
    a.x -= push * s;
    b.x += push * s;
    a.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, a.x));
    b.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, b.x));
  }
}

function endRound(m, winner) {
  // winner: 0 | 1 | -1 for a draw.
  m.roundWinner = winner;
  if (winner >= 0) {
    m.wins[winner]++;
    const loser = m.fighters[1 - winner];
    const victor = m.fighters[winner];
    if (loser.hp <= 0) {
      loser.state = 'down'; loser.t = 0; loser.vx = 0;
      victor.state = 'win'; victor.t = 0; victor.move = null;
      m.banner = { text: 'K.O.!', sub: `${victor.def.name} takes the round`, t: 0, dur: ROUND_END_FRAMES };
      m.hitstop = Math.max(m.hitstop, HITSTOP_KO);
      m.shake = 12;
    } else {
      victor.state = 'win'; victor.t = 0; victor.move = null;
      m.banner = { text: 'TIME UP', sub: `${victor.def.name} takes the round`, t: 0, dur: ROUND_END_FRAMES };
    }
  } else {
    m.banner = { text: 'DRAW', sub: 'no one takes this round', t: 0, dur: ROUND_END_FRAMES };
  }
  m.phase = 'roundEnd';
  m.phaseT = 0;
}

// One fixed step. `inputs` is [{left,right,jump,down,light,heavy}, ...]
// for P1 and P2; light/heavy are edge-triggered (true only on the frame pressed).
export function step(m, inputs) {
  m.phaseT++;
  if (m.banner) {
    m.banner.t++;
    if (m.banner.t >= m.banner.dur) m.banner = null;
  }
  if (m.shake > 0) m.shake = Math.max(0, m.shake - 0.6);

  // Particles always drift, even in hitstop.
  for (const p of m.particles) {
    p.life++;
    p.x += p.vx; p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'dust') { p.vy -= 0.02; p.vx *= 0.96; }
  }
  m.particles = m.particles.filter((p) => p.life < p.maxLife);

  if (m.phase === 'intro') {
    if (m.phaseT === INTRO_ROUND_FRAMES) {
      m.banner = { text: 'FIGHT!', sub: '', t: 0, dur: INTRO_FIGHT_FRAMES };
    }
    if (m.phaseT >= INTRO_ROUND_FRAMES + INTRO_FIGHT_FRAMES) {
      m.phase = 'fight';
      m.phaseT = 0;
    }
    return;
  }

  if (m.phase === 'roundEnd') {
    // Let the downed fighter settle and the banner read.
    for (const f of m.fighters) { f.t++; if (f.flash > 0) f.flash--; }
    if (m.phaseT >= ROUND_END_FRAMES) {
      if (m.wins[0] >= ROUNDS_TO_WIN || m.wins[1] >= ROUNDS_TO_WIN) {
        m.matchWinner = m.wins[0] >= ROUNDS_TO_WIN ? 0 : 1;
        m.phase = 'matchEnd';
        m.phaseT = 0;
        m.banner = null;
      } else {
        if (m.roundWinner !== -1) m.round++;
        beginRound(m);
      }
    }
    return;
  }

  if (m.phase !== 'fight') return;

  // Round clock: one second per 60 steps.
  m.timerTick++;
  if (m.timerTick >= 60) {
    m.timerTick = 0;
    m.timer--;
    if (m.timer <= 0) {
      m.timer = 0;
      const [a, b] = m.fighters;
      endRound(m, a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1);
      return;
    }
  }

  // Hitstop freezes the fighters, not the particles.
  if (m.hitstop > 0) { m.hitstop--; return; }

  const [a, b] = m.fighters;
  stepFighter(m, a, b, inputs[0]);
  stepFighter(m, b, a, inputs[1]);
  separate(a, b);

  // A fighter's health hitting zero ends the round at once.
  for (let i = 0; i < 2; i++) {
    if (m.fighters[i].hp <= 0 && m.phase === 'fight') {
      endRound(m, 1 - i);
      return;
    }
  }
}
