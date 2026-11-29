// Rooftop Rumble — sound effects, all synthesized with WebAudio.
// No audio files, no network: every sound is an oscillator or a burst
// of filtered noise built at play time.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Created on the first user gesture; browsers keep it suspended until then.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  tone({ type = 'sine', from = 440, to = 440, dur = 0.12, vol = 0.5, when = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.08, vol = 0.4, freq = 1200, when = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  swing() {
    this.ensure();
    this.noise({ dur: 0.09, vol: 0.22, freq: 2400 });
  }

  hit(heavy) {
    this.ensure();
    this.tone({ type: 'square', from: heavy ? 170 : 220, to: 70, dur: 0.14, vol: 0.5 });
    this.noise({ dur: heavy ? 0.16 : 0.1, vol: heavy ? 0.55 : 0.4, freq: 900 });
  }

  block() {
    this.ensure();
    this.tone({ type: 'triangle', from: 1250, to: 900, dur: 0.09, vol: 0.35 });
    this.noise({ dur: 0.06, vol: 0.25, freq: 3600 });
  }

  jump() {
    this.ensure();
    this.tone({ type: 'sine', from: 280, to: 620, dur: 0.14, vol: 0.25 });
  }

  bell() {
    this.ensure();
    this.tone({ type: 'sine', from: 1180, to: 1180, dur: 0.5, vol: 0.4 });
    this.tone({ type: 'sine', from: 880, to: 880, dur: 0.7, vol: 0.35, when: 0.12 });
  }

  ko() {
    this.ensure();
    this.tone({ type: 'sine', from: 140, to: 38, dur: 0.7, vol: 0.7 });
    this.noise({ dur: 0.5, vol: 0.5, freq: 300 });
    this.tone({ type: 'sawtooth', from: 220, to: 55, dur: 0.5, vol: 0.25, when: 0.05 });
  }
}
