// Tiny synthesized sound effects for The Forger's Gallery.
// Everything is generated with WebAudio oscillators: no audio files,
// no network, and the game stays silent until the first user gesture.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function unlockAudio() {
  ensure();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() {
    tone(660, 0, 0.07, 'triangle', 0.08);
  },
  found(streak = 1) {
    const base = 523.25 * Math.pow(1.0595, Math.min(streak - 1, 8));
    tone(base, 0, 0.16, 'sine', 0.18);
    tone(base * 1.25, 0.07, 0.18, 'sine', 0.18);
    tone(base * 1.5, 0.14, 0.26, 'triangle', 0.16);
  },
  wrong() {
    tone(160, 0, 0.22, 'square', 0.07, 110);
    tone(90, 0, 0.26, 'sine', 0.14, 64);
  },
  hint() {
    tone(1180, 0, 0.3, 'sine', 0.07, 1560);
    tone(1560, 0.12, 0.34, 'sine', 0.06, 1180);
  },
  tick() {
    tone(980, 0, 0.05, 'square', 0.045);
  },
  stamp() {
    tone(72, 0, 0.3, 'sine', 0.3, 44);
    tone(240, 0.01, 0.12, 'triangle', 0.12, 140);
  },
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.16));
    tone(1318.5, 0.56, 0.7, 'sine', 0.14);
  },
  fail() {
    tone(392, 0, 0.3, 'triangle', 0.14);
    tone(330, 0.2, 0.3, 'triangle', 0.14);
    tone(262, 0.4, 0.55, 'triangle', 0.15);
  },
};
