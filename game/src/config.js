// Rooftop Rumble — configuration.
// Every number that tunes the fight lives here so the world, the renderer
// and the shot stager all agree on one source of truth.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const ROUND_TIME = 60; // seconds per round
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 0.75;
export const MAX_HP = 100;

// One frame of hitstop freezes both fighters; heavier hits freeze longer.
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_KO = 26;

// Frames shown for each announcement.
export const INTRO_ROUND_FRAMES = 70;
export const INTRO_FIGHT_FRAMES = 34;
export const ROUND_END_FRAMES = 110;

// How fast the white "ghost" bar catches up to real health.
export const GHOST_CATCHUP = 0.55;

// A move: startup frames before it can hit, active frames where it can,
// recovery frames after, plus its reach, damage, push and stun.
export function makeMove(o) {
  return {
    name: o.name,
    startup: o.startup,
    active: o.active,
    recovery: o.recovery,
    range: o.range,
    damage: o.damage,
    knockback: o.knockback,
    hitstun: o.hitstun,
    blockstun: o.blockstun,
    hitstop: o.hitstop,
    launch: o.launch || 0,
  };
}

// Kip — the swift striker. Quick hands, short reach, dances in and out.
export const KIP = {
  name: 'KIP',
  title: 'the Swift Striker',
  color: '#f5a524',
  dark: '#9a5b06',
  trim: '#fff3d6',
  walkSpeed: 4.4,
  jumpVel: -13.5,
  width: 46,
  height: 112,
  crouchHeight: 74,
  light: makeMove({
    name: 'Snap Jab', startup: 4, active: 3, recovery: 7,
    range: 66, damage: 5, knockback: 3.2, hitstun: 11, blockstun: 7,
    hitstop: HITSTOP_LIGHT,
  }),
  heavy: makeMove({
    name: 'Rising Kick', startup: 10, active: 4, recovery: 15,
    range: 88, damage: 10, knockback: 7.5, hitstun: 17, blockstun: 11,
    hitstop: HITSTOP_HEAVY, launch: -6,
  }),
};

// Garr — the long reach. Slow to start, but his arms cover half the roof.
export const GARR = {
  name: 'GARR',
  title: 'the Long Reach',
  color: '#7c6cf0',
  dark: '#3f3491',
  trim: '#e4e0ff',
  walkSpeed: 3.2,
  jumpVel: -12.5,
  width: 58,
  height: 124,
  crouchHeight: 82,
  light: makeMove({
    name: 'Long Straight', startup: 8, active: 3, recovery: 11,
    range: 100, damage: 6, knockback: 4, hitstun: 12, blockstun: 8,
    hitstop: HITSTOP_LIGHT,
  }),
  heavy: makeMove({
    name: 'Sweep Crush', startup: 15, active: 5, recovery: 21,
    range: 124, damage: 13, knockback: 11, hitstun: 20, blockstun: 13,
    hitstop: HITSTOP_HEAVY, launch: -8,
  }),
};

// Deterministic RNG (mulberry32) so staged screenshots reproduce exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
