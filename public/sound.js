// Âm thanh tổng hợp bằng WebAudio, không cần file.
let ctx = null; let on = localStorage.getItem('yuhpizza.sound') !== '0'; const last = {};
export const soundOn = () => on;
export function setSound(v) { on = v; localStorage.setItem('yuhpizza.sound', v ? '1' : '0'); }
// iOS chỉ cho phát sau khi người dùng chạm
export function unlockSound() { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); } if (ctx?.state === 'suspended') ctx.resume(); }

function note(f, at, len, vol, type = 'sine', to = f) {
  const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
const S = {
  pop: (n) => note(300 + Math.min(n, 18) * 28, 0, 0.09, 0.09, 'sine', 420 + Math.min(n, 18) * 36),
  coin: () => { note(1180, 0, 0.07, 0.035, 'triangle'); note(1760, 0.035, 0.1, 0.03, 'triangle'); },
  pay: () => note(620, 0, 0.05, 0.035, 'triangle', 480),
  sale: () => { note(880, 0, 0.09, 0.05, 'triangle'); note(1320, 0.07, 0.16, 0.05, 'triangle'); },
  unlock: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.26, 0.08, 'triangle')),
  lift: () => { note(784, 0, 0.12, 0.05, 'sine'); note(1047, 0.1, 0.2, 0.05, 'sine'); },
  stairs: () => [392, 494, 587].forEach((f, i) => note(f, i * 0.06, 0.12, 0.05, 'sine')),
  upgrade: () => [659, 988].forEach((f, i) => note(f, i * 0.07, 0.2, 0.07, 'triangle')),
};
export function play(name, n = 0) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime; if (t - (last[name] ?? -1) < 0.045) return;
  last[name] = t; S[name](n);
}
