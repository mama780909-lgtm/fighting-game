// Rooftop Rumble — keyboard input.
// P1 on the left hand (A/D/W/S + F/G), P2 on the arrows + comma/period.
// Tracks held keys and edge-triggered presses (an attack fires once per
// key press, never while the key is held down).

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown',
  light: 'Comma', heavy: 'Period',
};

// Keys the page must not scroll or otherwise steal while playing.
export const GAME_CODES = new Set([
  ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
  'Enter', 'Space', 'KeyM',
]);

function emptyPad() {
  return { left: false, right: false, jump: false, down: false, light: false, heavy: false };
}

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const input = {
    held,
    pressed,
    // Snapshot both pads for one world step; light/heavy are edges.
    snapshot() {
      const pad = (map) => {
        const p = emptyPad();
        for (const [action, code] of Object.entries(map)) {
          if (action === 'light' || action === 'heavy') p[action] = pressed.has(code);
          else p[action] = held.has(code);
        }
        return p;
      };
      return [pad(P1_KEYS), pad(P2_KEYS)];
    },
    // Call after each world step so a press is consumed exactly once.
    endStep() { pressed.clear(); },
    attach(target) {
      target.addEventListener('keydown', (e) => {
        if (!GAME_CODES.has(e.code)) return;
        e.preventDefault();
        if (!e.repeat) pressed.add(e.code);
        held.add(e.code);
      });
      target.addEventListener('keyup', (e) => {
        held.delete(e.code);
      });
      target.addEventListener('blur', () => {
        held.clear();
        pressed.clear();
      });
    },
  };
  return input;
}
