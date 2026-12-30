// Music and effects made in code (no outside files, no rights issues). Writes music.wav and sfx.wav, 48 kHz stereo.
import fs from "node:fs";
import path from "node:path";
const TL = await import(process.argv[3] || "./timeline.mjs"); // file URL of another episode's timeline
const { SHOTS, STORY, TOTAL, END_CARD } = TL;
const SR = 48000, N = Math.ceil((TOTAL + 0.5) * SR);
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const track = () => [new Float32Array(N), new Float32Array(N)];
function put(tr, buf, at, g = 1, pan = 0) {
  const o = Math.round(at * SR), l = g * Math.cos(((pan + 1) * Math.PI) / 4) * 1.2, r = g * Math.sin(((pan + 1) * Math.PI) / 4) * 1.2;
  for (let i = 0; i < buf.length && o + i < N; i++) if (o + i >= 0) { tr[0][o + i] += buf[i] * l; tr[1][o + i] += buf[i] * r; }
}
const make = (d, f) => Float32Array.from({ length: Math.round(d * SR) }, (_, i) => f(i / SR));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function pluck(m, d = 1.6, bright = 0.5) { // Karplus-Strong string, oud-like
  const p = SR / hz(m), L = Math.floor(p), b = new Float32Array(L), out = new Float32Array(Math.round(d * SR));
  let lp = 0;
  for (let i = 0; i < L; i++) { lp += (rnd() - lp) * bright; b[i] = lp; }
  let y = 0;
  for (let i = 0; i < out.length; i++) { const k = i % L, v = b[k]; y = 0.5 * (v + b[(k + 1) % L]); b[k] = y * 0.9965; out[i] = v * Math.min(1, (out.length - i) / 4000); }
  return out;
}
const bell = (f, d, g = 1) => make(d, (t) => g * Math.exp((-4.2 * t) / d) * (Math.sin(6.2832 * f * t) + 0.45 * Math.sin(6.2832 * f * 2.76 * t) * Math.exp(-3 * t) + 0.2 * Math.sin(6.2832 * f * 5.4 * t) * Math.exp(-7 * t)) * Math.min(1, t * 400));
const pad = (m, d, g) => make(d, (t) => g * Math.min(1, t / 0.9, (d - t) / 0.9) * [0, 0.12, -0.1].reduce((a, c) => a + Math.sin(6.2832 * hz(m + c) * t), 0) / 3);
function noise(d, env, cut, hp = 0) { let a = 0, b = 0; return make(d, (t) => { const x = rnd(), c = typeof cut === "function" ? cut(t) : cut; a += (x - a) * c; b += (a - b) * hp; return (a - b) * env(t); }); }

const S = Object.fromEntries(SHOTS.map((s) => [s.id, s]));
const at = (id, x = 0) => S[id].start + x, end = (id) => S[id].start + S[id].dur;
const music = track(), sfx = track();

const beat = 60 / 104, walk = [38, 45, 43, 45, 39, 46, 43, 42], mel = [62, 0, 66, 67, 69, 0, 67, 66, 63, 0, 66, 63, 62, 0, 0, 0, 69, 0, 70, 69, 67, 0, 66, 67, 66, 63, 62, 0, 62, 0, 0, 0];
function walkOn(from, to) {
  for (let i = 0, t = from; t < to; i++, t += beat / 2) {
    if (i % 2 === 0) put(music, pluck(walk[(i / 2) % 8], 0.9, 0.3), t, 0.62, -0.15);
    else put(music, noise(0.05, (x) => Math.exp(-90 * x), 0.7, 0.3), t, 0.1, 0.35);
    if (mel[i % 32]) put(music, pluck(mel[i % 32], 1.1, 0.55), t + 0.004, 0.32, 0.2);
  }
}
const MOOD = {
  walk: walkOn,
  night: (a, b) => { [50, 57, 62].forEach((m, i) => put(music, pad(m, b - a + 0.4, 0.06), a, 1, (i - 1) * 0.3)); [69, 0, 66, 67, 0, 62, 0, 0].forEach((m, i, l) => { for (let t = a + 0.6 + i * 0.95; m && t < b - 0.3; t += l.length * 0.95) put(music, bell(hz(m), 2.2, 0.06), t, 1, 0.25); }); },
  sad: (a, b) => [62, 60, 58, 57, 50].forEach((m, i) => { if (a + i * 0.8 < b) put(music, pluck(m, 2, 0.35), a + i * 0.8, 0.5, 0.1); }),
  hope: (a, b) => { [50, 57, 62, 66].forEach((m, i) => put(music, pad(m, b - a + 0.5, 0.07), a, 1, (i - 1.5) * 0.3)); [62, 66, 69, 74, 78].forEach((m, i) => put(music, bell(hz(m), 2, 0.06), a + 0.1 + i * 0.3, 1, 0.3 - i * 0.12)); },
  tender: (a, b) => { [50, 57, 62, 65].forEach((m, i) => put(music, pad(m, b - a + 0.5, 0.06), a, 1, (i - 1.5) * 0.3)); [69, 65, 67, 64, 0, 65, 69, 74].forEach((m, i) => { const t = a + 0.3 + i * 1.15; if (m && t < b) put(music, bell(hz(m), 2.4, 0.06), t, 1, 0.2); }); },
  // film moods (episodes 16 to 18): spooky drone with a heartbeat, a lonely cowboy guitar and whistle, a ticking bomb that climbs
  horror: (a, b) => { [38, 39, 45].forEach((m, i) => put(music, pad(m, b - a + 0.5, 0.11), a, 1, (i - 1) * 0.5)); for (let t = a + 0.2; t < b - 0.3; t += 1.05) for (const [d, g] of [[0, 0.42], [0.2, 0.28]]) put(music, make(0.22, (x) => g * Math.sin(6.2832 * (58 - 60 * x) * x) * Math.exp(-16 * x)), t + d); [74, 75, 0, 68, 69, 0, 0, 0].forEach((m, i, l) => { for (let t = a + 0.7 + i * 0.7; m && t < b - 0.4; t += l.length * 0.7) put(music, bell(hz(m), 1.7, 0.05), t, 1, i % 2 ? 0.6 : -0.6); }); },
  western: (a, b) => { const tw = (m, d, g) => { const p = pluck(m, d, 0.8); return p.map((q, i) => g * q * (0.72 + 0.28 * Math.sin((6.2832 * 6.2 * i) / SR))); }; const q = 0.46; [38, 0, 45, 50, 0, 45, 0, 0, 38, 0, 45, 48, 0, 46, 45, 0].forEach((m, i, l) => { for (let t = a + i * q; m && t < b - 0.2; t += l.length * q) put(music, tw(m, 1.8, 0.75), t, 0.62, -0.25); });
    const wh = (m, d) => { let ph = 0; return make(d, (x) => { ph += hz(m) * (1 + 0.012 * Math.sin(6.2832 * 5.4 * x) * Math.min(1, x * 3) - 0.05 * Math.exp(-22 * x)) / SR; return 0.075 * Math.sin(6.2832 * ph) * Math.min(1, x * 14, (d - x) * 9); }); }; [[0, 74, 0.8], [2, 79, 0.4], [3, 74, 1.6], [8, 72, 0.8], [10, 70, 0.4], [11, 69, 1.8]].forEach(([i, m, d]) => { for (let t = a + i * q; t < b - 0.6; t += 16 * q) put(music, wh(m, Math.min(d, b - t)), t, 1, 0.35); }); },
  tension: (a, b) => { const n = b - a; for (let t = a, i = 0; t < b - 0.05; i++) { const k = (t - a) / n; put(music, make(0.05, (x) => 0.3 * Math.sin(6.2832 * (i % 2 ? 1500 : 1900) * x) * Math.exp(-90 * x)), t, 0.5 + k * 0.5, 0.3); put(music, pluck(38 + Math.floor(k * 7), 0.4, 0.4), t, 0.45 + 0.25 * k, -0.2); t += 0.42 - 0.2 * k; } let ph = 0; put(music, make(n, (x) => { ph += hz(50 + (12 * x) / n) / SR; return 0.05 * (x / n) * (Math.sin(6.2832 * ph) + 0.4 * Math.sin(12.566 * ph)) * Math.min(1, (n - x) * 20); }), a); },
};
const endHit = () => [38, 50, 57, 62, 66, 69].forEach((m, i) => put(music, pluck(m, 2.4, 0.5), STORY + END_CARD - 0.25 + i * 0.03, 0.45, (i - 3) * 0.15));
if (TL.SCORE) {
  for (const [mood, s1, o1, s2, o2] of TL.SCORE) MOOD[mood](at(s1, o1), s2 === "end" ? STORY + END_CARD - 0.4 : at(s2, o2));
  endHit();
} else {
// 1 night hush
put(music, pad(50, at(2) + 0.8, 0.1), 0);
[[0.55, 74], [2.2, 69], [3.55, 75]].forEach(([t, m]) => put(music, bell(hz(m), 1.8, 0.07), t, 1, 0.3));
// 2-6 playful walk in D hijaz, 104 bpm, stops dead at the doorbell
for (let i = 0, t = at(2); t < at(7) - 0.12; i++, t += beat / 2) {
  if (i % 2 === 0) put(music, pluck(walk[(i / 2) % 8], 0.9, 0.3), t, 0.62, -0.15);
  else put(music, noise(0.05, (x) => Math.exp(-90 * x), 0.7, 0.3), t, 0.1, 0.35);
  const m = mel[i % 32];
  if (m) put(music, pluck(m, 1.1, 0.55), t + 0.004, 0.32, 0.2);
}
// 8 hope: rising light, cut off when the hand takes the paper
[50, 57, 62, 66, 69].forEach((m, i) => put(music, pad(m, at(9, 2.2) - at(8, 0.9) - i * 0.25, 0.075), at(8, 0.9 + i * 0.25), 1, (i - 2) * 0.25));
[62, 66, 69, 74, 78, 81, 86].forEach((m, i) => put(music, bell(hz(m), 2.2, 0.06), at(8, 1.3 + i * 0.32), 1, 0.4 - i * 0.12));
// 10-11 deflated, slow
[[10, 1.7, 62], [10, 2.5, 60], [10, 3.3, 58], [10, 4.1, 57], [11, 0.1, 50], [11, 1.2, 57], [11, 2.3, 58], [11, 3.4, 57]].forEach(([s, t, m]) => put(music, pluck(m, 2, 0.35), at(s, t), 0.5, 0.1));
// 12 tender
[50, 57, 62, 65].forEach((m, i) => put(music, pad(m, S[12].dur + 0.6, 0.06), at(12), 1, (i - 1.5) * 0.3));
[[0.2, 69], [1.4, 65], [2.6, 67], [3.8, 64], [6.1, 65], [6.6, 69], [7.1, 74]].forEach(([t, m]) => put(music, bell(hz(m), 2.4, 0.065), at(12, t), 1, 0.2));
// 13 and end: the walk comes back
for (let i = 0, t = at(13, 3.3); t < STORY + END_CARD - 0.4; i++, t += beat / 2) {
  if (i % 2 === 0) put(music, pluck(walk[(i / 2) % 8], 0.9, 0.3), t, 0.62, -0.15);
  if (mel[i % 32]) put(music, pluck(mel[i % 32], 1.1, 0.55), t, 0.34, 0.2);
}
[38, 50, 57, 62, 66, 69].forEach((m, i) => put(music, pluck(m, 2.4, 0.5), STORY + END_CARD - 0.25 + i * 0.03, 0.45, (i - 3) * 0.15));
}

// effects
const night = (a, b) => { for (let t = a; t < b - 0.4; t += 0.62 + rnd() * 0.09) for (let k = 0; k < 3; k++) put(sfx, make(0.035, (x) => 0.022 * Math.sin(6.2832 * 4300 * x) * Math.sin((3.1416 * x) / 0.035)), t + k * 0.055, 1, 0.6); };
for (const [a, b] of TL.NIGHTS || [[1, 1], [12, 13]]) night(at(a), end(b));
const FX = {
  blink: (t) => [0, 0.09].forEach((d) => put(sfx, make(0.06, (x) => 0.25 * Math.sin(6.2832 * (900 + 5000 * x) * x) * Math.exp(-55 * x)), t + d)),
  drip: (t) => put(sfx, make(0.16, (x) => 0.3 * Math.sin(6.2832 * (700 * x + 5200 * x * x)) * Math.exp(-26 * x) * Math.min(1, x * 300)), t, 1, 0.2),
  rattle: (t) => { for (let k = 0; k < 11; k++) put(sfx, bell(1500 + rnd() * 700, 0.09, 0.13), t + k * 0.075 + rnd() * 0.012, 1, rnd() * 0.3); },
  pop: (t) => { put(sfx, make(0.14, (x) => 0.55 * Math.sin(6.2832 * (260 * x + 2600 * x * x)) * Math.exp(-24 * x)), t); put(sfx, bell(1250, 0.6, 0.16), t + 0.02); },
  bell: (t) => { [[659.3, 0], [523.3, 0.55]].forEach(([f, d]) => put(sfx, make(1.8, (x) => 0.4 * Math.exp(-2.6 * x) * Math.min(1, x * 250) * (Math.sin(6.2832 * f * x) + 0.12 * Math.sin(6.2832 * 3 * f * x) * Math.exp(-6 * x))), t + d)); },
  steps: (t) => [0, 0.36, 0.7].forEach((d, i) => put(sfx, noise(0.13, (x) => (0.8 + i * 0.35) * Math.exp(-32 * x), 0.05), t + d, 1, -0.5 + i * 0.25)),
  key: (t) => [0, 0.12, 0.34].forEach((d) => { put(sfx, bell(2600 + rnd() * 500, 0.07, 0.14), t + d); put(sfx, noise(0.03, (x) => 0.35 * Math.exp(-120 * x), 0.5), t + d); }),
  creak: (t) => { let ph = 0; put(sfx, make(1.1, (x) => { ph += (75 + 60 * Math.sin(3.1 * x) + 12 * Math.sin(41 * x)) / SR; return 0.09 * (((ph % 1) * 2 - 1) ** 3) * Math.sin((3.1416 * x) / 1.1); }), t, 1, 0.4); },
  shimmer: (t) => { for (let k = 0; k < 16; k++) put(sfx, bell(2100 + 170 * k + rnd() * 80, 0.9, 0.022), t + k * 0.11, 1, 0.7 - k * 0.09); },
  paper: (t) => { for (let k = 0; k < 9; k++) put(sfx, noise(0.07, (x) => 0.3 * Math.exp(-50 * x), 0.75, 0.25), t + k * 0.055 + rnd() * 0.02, 0.5 + 0.4 * Math.abs(rnd()), 0.2); },
  thunk: (t) => { put(sfx, make(0.3, (x) => 0.65 * Math.sin(6.2832 * (95 - 70 * x) * x) * Math.exp(-17 * x)), t); put(sfx, noise(0.08, (x) => 0.5 * Math.exp(-55 * x), 0.25), t); [1900, 2350].forEach((f, i) => put(sfx, bell(f, 0.4, 0.05), t + 0.03 + i * 0.05)); },
  fall: (t) => put(sfx, make(0.7, (x) => 0.2 * Math.sin(6.2832 * (420 * x - 210 * x * x)) * Math.exp(-3 * x) * Math.min(1, x * 80)), t),
  beep: (t) => [0, 0.16].forEach((d) => put(sfx, make(0.1, (x) => 0.16 * Math.sin(6.2832 * 1870 * x) * Math.min(1, x * 300, (0.1 - x) * 300)), t + d, 1, -0.3)),
  off: (t) => { put(sfx, noise(0.05, (x) => 0.7 * Math.exp(-90 * x), 0.5), t); put(sfx, make(1.1, (x) => 0.22 * Math.sin(6.2832 * (300 * x - 118 * x * x)) * Math.exp(-2.2 * x) * Math.min(1, x * 60)), t + 0.03); },
  fridge: (t) => { put(sfx, noise(0.16, (x) => 0.7 * Math.exp(-26 * x), 0.12), t); put(sfx, make(1.6, (x) => 0.03 * (Math.sin(6.2832 * 100 * x) + 0.5 * Math.sin(6.2832 * 200 * x)) * Math.min(1, x * 6, (1.6 - x) * 3)), t + 0.1); },
  crinkle: (t) => { for (let k = 0; k < 16; k++) put(sfx, noise(0.045, (x) => 0.22 * Math.exp(-70 * x), 0.85, 0.35), t + k * 0.06 + rnd() * 0.03, 0.4 + 0.5 * Math.abs(rnd()), 0.5); },
  whoosh: (t) => put(sfx, noise(0.9, (x) => 0.75 * Math.exp(-(((x - 0.42) / 0.2) ** 2)), (x) => 0.05 + 0.16 * Math.exp(-(((x - 0.4) / 0.2) ** 2))), t, 1, 0.1),
  horn: (t) => [0, 0.2].forEach((d) => put(sfx, make(0.15, (x) => 0.1 * (Math.sign(Math.sin(6.2832 * 392 * x)) + Math.sign(Math.sin(6.2832 * 494 * x))) * Math.min(1, x * 200, (0.15 - x) * 200)), t + d, 0.6, 0.4)),
  brake: (t) => put(sfx, make(0.6, (x) => 0.06 * Math.sin(6.2832 * (2300 * x - 700 * x * x) + 3 * Math.sin(6.2832 * 31 * x)) * Math.min(1, x * 30, (0.6 - x) * 8)), t, 1, 0.2),
  cough: (t) => [0, 0.13, 0.24, 0.42].forEach((d, i) => put(sfx, noise(0.12, (x) => (0.9 - i * 0.15) * Math.exp(-28 * x), 0.06), t + d)),
  // episodes 12-15: an old phone bell (a burst of 1.25 s), a mosquito, a slipper slap, the iftar cannon, a soft dust puff
  ring: (t) => put(sfx, make(1.25, (x) => { const s = Math.exp(-((x % 0.045) * 38)); return 0.11 * s * Math.min(1, (1.25 - x) * 20) * (Math.sin(6.2832 * 1180 * x) + 0.7 * Math.sin(6.2832 * 1490 * x) + 0.25 * Math.sin(6.2832 * 2950 * x)); }), t, 1, 0.25),
  buzz: (t) => { let ph = 0; put(sfx, make(1.7, (x) => { ph += (610 + 45 * Math.sin(6.2832 * 6.5 * x) + 30 * Math.sin(6.2832 * 1.3 * x)) / SR; return 0.045 * ((ph % 1) * 2 - 1) * Math.min(1, x * 5, (1.7 - x) * 5) * (0.6 + 0.4 * Math.sin(6.2832 * 0.8 * x)); }), t, 1, -0.4); },
  whack: (t) => { put(sfx, noise(0.1, (x) => 1.1 * Math.exp(-55 * x), 0.6, 0.2), t); put(sfx, make(0.25, (x) => 0.5 * Math.sin(6.2832 * (140 - 80 * x) * x) * Math.exp(-20 * x)), t); },
  boom: (t) => { put(sfx, make(2.2, (x) => 0.75 * Math.sin(6.2832 * (52 - 14 * x) * x) * Math.exp(-2.2 * x) * Math.min(1, x * 200)), t); put(sfx, noise(1.8, (x) => 0.55 * Math.exp(-2.6 * x), 0.03), t); },
  dust: (t) => put(sfx, noise(0.5, (x) => 0.18 * Math.exp(-7 * x) * Math.min(1, x * 40), 0.08), t, 1, 0.1),
  clink: (t) => [2900, 3650].forEach((f, i) => put(sfx, bell(f, 0.7, 0.09), t + i * 0.13, 1, 0.3 - i * 0.6)),
};
Object.assign(FX, {
  // episodes 16 to 18
  click: (t) => { put(sfx, noise(0.03, (x) => 0.9 * Math.exp(-150 * x), 0.7), t); put(sfx, make(0.09, (x) => 0.4 * Math.sin(6.2832 * 210 * x) * Math.exp(-50 * x)), t); },
  hum: (t, d = 1) => put(sfx, noise(d, (x) => 0.16 * Math.min(1, x * 8, (d - x) * 5), 0.07), t, 1, -0.2),
  spindown: (t) => { let ph = 0; put(sfx, make(1.8, (x) => { ph += (150 * Math.exp(-1.7 * x)) / SR; return 0.16 * Math.sin(6.2832 * ph) * Math.exp(-1.1 * x) * Math.min(1, x * 40); }), t, 1, -0.2); },
  spinup: (t) => { let ph = 0; put(sfx, make(1.6, (x) => { ph += (40 + 130 * Math.min(1, x)) / SR; return 0.13 * Math.sin(6.2832 * ph) * Math.min(1, x * 4, (1.6 - x) * 3); }), t, 1, -0.2); },
  scratch: (t) => { for (const d of [0, 0.16, 0.3, 0.62, 0.74]) put(sfx, noise(0.11, (x) => 0.55 * Math.sin((3.1416 * x) / 0.11) * (0.5 + 0.5 * Math.sin(6.2832 * 85 * x)), 0.55, 0.3), t + d, 1, 0.7); },
  sting: (t) => { [62, 63, 68, 69, 74, 75].forEach((m, i) => { let ph = 0; put(sfx, make(1.1, (x) => { ph += hz(m) * (1 + 0.006 * Math.sin(38 * x + i)) / SR; return 0.075 * ((ph % 1) * 2 - 1) * Math.exp(-3.2 * x) * Math.min(1, x * 90); }), t, 1, (i - 2.5) * 0.25); }); FX.thunk(t); },
  riser: (t, d = 1.5) => { let ph = 0; put(sfx, make(d, (x) => { ph += (110 + 520 * (x / d) ** 2) / SR; return 0.13 * (x / d) ** 1.6 * ((ph % 1) * 2 - 1) * Math.min(1, (d - x) * 40); }), t); put(sfx, noise(d, (x) => 0.5 * (x / d) ** 2.2 * Math.min(1, (d - x) * 40), (x) => 0.03 + 0.35 * (x / d)), t); },
  match: (t) => put(sfx, noise(0.7, (x) => 0.6 * Math.min(1, x * 30) * Math.exp(-5 * x), (x) => 0.55 - 0.45 * Math.min(1, x * 2.5), 0.12), t),
  tick: (t) => put(sfx, bell(2100, 0.07, 0.32), t),
  heart: (t) => [[0, 0.8], [0.18, 0.55]].forEach(([d, g]) => put(sfx, make(0.25, (x) => g * Math.sin(6.2832 * (62 - 70 * x) * x) * Math.exp(-14 * x)), t + d)),
  wind: (t, d = 3) => put(sfx, noise(d, (x) => 0.55 * Math.min(1, x * 1.5, (d - x) * 1.5) * (0.6 + 0.4 * Math.sin(1.9 * x + 1)), (x) => 0.02 + 0.018 * Math.sin(2.3 * x)), t, 1, -0.3),
  tap: (t, n = 3) => { for (let k = 0; k < n; k++) put(sfx, make(0.07, (x) => 0.3 * Math.sin(6.2832 * 620 * x) * Math.exp(-70 * x)), t + k * 0.13, 1, 0.3); },
  slap: (t, n = 1, g = 0.32) => { for (let k = 0; k < n; k++) { put(sfx, noise(0.07, (x) => 0.75 * Math.exp(-60 * x), 0.4, 0.1), t + k * g); put(sfx, make(0.09, (x) => 0.3 * Math.sin(6.2832 * 170 * x) * Math.exp(-40 * x)), t + k * g); } },
  flap: (t, d = 1.5) => put(sfx, make(d, (x) => 0.17 * Math.sign(Math.sin(6.2832 * 46 * x)) * (0.5 + 0.5 * Math.sin(6.2832 * 23 * x)) * Math.min(1, x * 8, (d - x) * 6)), t, 0.8, 0.2),
  steam: (t, d = 1, g = 1) => put(sfx, noise(d, (x) => 0.4 * g * Math.min(1, x * 12, (d - x) * 2.5), 0.8, 0.3), t),
  whistle: (t, d = 1.2) => { let ph = 0; put(sfx, make(d, (x) => { ph += (2150 + 260 * Math.min(1, x * 2) + 40 * Math.sin(6.2832 * 13 * x)) / SR; return 0.13 * Math.sin(6.2832 * ph) * Math.min(1, x * 6, (d - x) * 10); }), t, 1, 0.1); FX.steam(t, d, 0.7); },
  shake: (t, d = 1) => { for (let x = 0; x < d; x += 0.055) put(sfx, bell(700 + rnd() * 500, 0.08, 0.13), t + x, 1, rnd() * 0.4); },
});
for (const s of SHOTS) for (const [n, t, ...z] of s.sfx) FX[n](s.start + t, ...z);
[0, 0.2, 0.42].forEach((d, i) => put(sfx, make(0.16, (x) => (0.5 - i * 0.1) * Math.sin(6.2832 * (150 + i * 40) * x) * Math.exp(-24 * x)), STORY + END_CARD + 0.28 + d));

function write(file, [l, r]) {
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const k = peak > 0.9 ? 0.9 / peak : 1, b = Buffer.alloc(44 + N * 4);
  b.write("RIFF", 0); b.writeUInt32LE(36 + N * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(l[i] * k * 32767), 44 + i * 4); b.writeInt16LE(Math.round(r[i] * k * 32767), 46 + i * 4); }
  fs.writeFileSync(file, b);
  console.log(path.basename(file), "peak", peak.toFixed(2));
}
const out = process.argv[2];
write(path.join(out, "music.wav"), music);
write(path.join(out, "sfx.wav"), sfx);
