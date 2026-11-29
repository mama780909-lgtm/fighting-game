// Rooftop Rumble — entry point.
// Boots the canvas, runs the 60 Hz loop, and wires input, sound and the
// staged screenshot scenes (?shot=title|clash|ko|win&seed=7).

import { VIEW_W, VIEW_H } from './config.js';
import { createMatch, startMatch, step } from './world.js';
import { drawScene } from './render.js';
import { createInput } from './input.js';
import { Sfx } from './audio.js';
import { stageShot, SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const sfx = new Sfx();
const input = createInput();
input.attach(window);

if (shotName && SHOT_NAMES.includes(shotName)) {
  // Screenshot mode: pose the scene and paint one frame. No loop, no sound.
  document.title = `Rooftop Rumble — ${shotName}`;
  const staged = stageShot(shotName, seed);
  drawScene(ctx, staged, 40);
  // One more paint on the next frame in case the first landed before layout.
  requestAnimationFrame(() => drawScene(ctx, staged, 40));
} else {
  const match = createMatch(seed);
  let frame = 0;
  let last = performance.now();
  let acc = 0;
  const STEP_MS = 1000 / 60;

  // Sound edges: remember what each fighter was doing last step.
  let prev = ['', ''];
  let prevPhase = match.phase;
  let prevBanner = null;

  function playEdges() {
    for (let i = 0; i < 2; i++) {
      const f = match.fighters[i];
      if (f.state !== prev[i]) {
        if (f.state === 'attack') sfx.swing();
        if (f.state === 'hit') sfx.hit(f.lastHitHeavy === true);
        if (f.state === 'block') sfx.block();
        if (f.state === 'jump') sfx.jump();
        prev[i] = f.state;
      }
    }
    if (match.phase !== prevPhase) {
      if (match.phase === 'fight') sfx.bell();
      if (match.phase === 'roundEnd' && match.banner && match.banner.text === 'K.O.!') sfx.ko();
      prevPhase = match.phase;
    }
    if (match.banner && match.banner !== prevBanner) prevBanner = match.banner;
  }

  function startOrRematch() {
    sfx.ensure();
    if (match.phase === 'title' || match.phase === 'matchEnd') {
      startMatch(match);
      prev = ['idle', 'idle'];
      prevPhase = match.phase;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') startOrRematch();
    if (e.code === 'KeyM') sfx.setMuted(!sfx.muted);
  });
  canvas.addEventListener('pointerdown', () => startOrRematch());

  function loop(now) {
    requestAnimationFrame(loop);
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      if (match.phase !== 'title') {
        const pads = input.snapshot();
        step(match, pads);
        input.endStep();
        playEdges();
      } else {
        // Title screen: keep the fighters idling and the ghost bars alive.
        input.endStep();
      }
    }
    drawScene(ctx, match, frame++);
  }
  requestAnimationFrame(loop);
}
