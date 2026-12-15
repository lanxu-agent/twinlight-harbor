// Tiny synthesized sound effects; no audio files, everything is WebAudio.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration */ }
}

export const sfx = {
  found(combo = 0) {
    const base = 660 + Math.min(combo, 6) * 60;
    tone(base, 0.16, 'sine', 0.14); tone(base * 1.5, 0.22, 'sine', 0.12, 0.07);
  },
  miss() { tone(180, 0.2, 'square', 0.06, 0, 120); },
  hint() { tone(880, 0.3, 'triangle', 0.1, 0, 1320); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, i * 0.12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, i * 0.14)); },
  click() { tone(520, 0.07, 'sine', 0.07); },
};
