// Synthesised sound: soft plucks, a crash thump and a victory chime. No audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export const isMuted = () => muted;

function tone(freq, at, dur, type = 'sine', gain = 0.08) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.02);
  } catch { /* sound is decoration; never break the duel */ }
}

export const playCardSound = () => { tone(520, 0, 0.16, 'triangle'); tone(780, 0.06, 0.18, 'triangle'); };
export const kindleSound = () => { tone(300, 0, 0.2, 'sawtooth', 0.03); tone(660, 0.08, 0.22, 'triangle'); };
export const crashSound = () => { tone(110, 0, 0.4, 'sine', 0.16); tone(73, 0.05, 0.5, 'sine', 0.14); };
export const novaSound = () => [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle'));
export const victorySound = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.45, 'triangle', 0.1));
export const defeatSound = () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.5, 'sine', 0.1));
