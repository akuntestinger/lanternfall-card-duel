// Procedural WebAudio sounds: soft plucks for cards, a low drum for Gate
// damage and a short pentatonic figure for victory or defeat. No audio files.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type = 'sine', gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sounds = {
  select() { tone(660, 0, 0.09, 'triangle', 0.06); },
  play() { tone(392, 0, 0.16, 'triangle', 0.1); tone(587, 0.05, 0.18, 'sine', 0.08); },
  keeper() { tone(311, 0, 0.16, 'triangle', 0.09); tone(466, 0.05, 0.16, 'sine', 0.07); },
  kindle() { tone(880, 0, 0.2, 'sawtooth', 0.03); tone(1175, 0.06, 0.22, 'sine', 0.06); },
  hit() { tone(98, 0, 0.34, 'sine', 0.22); tone(147, 0.02, 0.24, 'triangle', 0.12); },
  blocked() { tone(523, 0, 0.14, 'square', 0.04); },
  error() { tone(185, 0, 0.14, 'square', 0.05); },
  win() { [523, 587, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.11)); },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.17, 0.42, 'triangle', 0.1)); },
};
