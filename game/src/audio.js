// Tiny WebAudio synth: no audio files, every sound is two oscillators.
// Muted until the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  summon: () => { tone(220, 0.16, 'triangle', 0.1, 440); tone(880, 0.1, 'sine', 0.05, null, 0.06); },
  spell: () => tone(990, 0.22, 'sine', 0.08, 1560),
  hit: () => tone(140, 0.14, 'square', 0.07, 70),
  heroHit: () => { tone(98, 0.3, 'sawtooth', 0.1, 55); tone(196, 0.2, 'square', 0.06, 98, 0.03); },
  death: () => tone(420, 0.3, 'triangle', 0.08, 90),
  bloom: () => { tone(523, 0.14, 'sine', 0.06); tone(784, 0.18, 'sine', 0.06, null, 0.09); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.09, null, i * 0.16)),
  turn: () => tone(440, 0.1, 'triangle', 0.05, 587),
};
