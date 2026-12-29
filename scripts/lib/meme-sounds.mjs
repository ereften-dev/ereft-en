/** Sound effects for the reels of «تهييس دوت كوم», all made here in code, so no rights: message pings, typing, hold music, a low hit, a scream. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const R = 48000;

function tone(a, at, len, f0, f1, gain, second = 0) {
  let ph = 0;
  const n = len * R, s = Math.floor(at * R);
  for (let i = 0; i < n && s + i < a.length; i++) {
    const k = i / n;
    ph += (2 * Math.PI * (f0 + (f1 - f0) * k)) / R;
    a[s + i] += gain * Math.min(1, k * 20) * (1 - k) ** 1.5 * (Math.sin(ph) + second * Math.sin(2 * ph));
  }
}

function scream(a, at, len = 1.5) {
  let ph = 0;
  const s = Math.floor(at * R);
  for (let i = 0; i < len * R && s + i < a.length; i++) {
    const q = i / (len * R), f = q < 0.2 ? 650 + q * 3000 : 1250 - (q - 0.2) * 750;
    ph += ((2 * Math.PI * f) / R) * (1 + 0.03 * Math.sin((i / R) * 2 * Math.PI * 27));
    let v = 0;
    for (let h = 1; h < 8; h++) v += Math.sin(ph * h) / h ** 0.7;
    a[s + i] += Math.min(1, q * 15) * (1 - q) ** 0.6 * (v * 0.5 + (Math.random() - 0.5) * 0.7);
  }
}

const boom = (a, at) => { tone(a, at, 0.9, 130, 55, 1.1, 0.5); tone(a, at, 0.25, 880, 1100, 0.4); };

function save(a, file) {
  let peak = 0.01;
  for (const v of a) peak = Math.max(peak, Math.abs(v));
  const b = Buffer.alloc(44 + a.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + a.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(a.length * 2, 40);
  a.forEach((v, i) => b.writeInt16LE(Math.round((v / peak) * 0.8 * 32767), 44 + i * 2));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.raw.wav`, b);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${file}.raw.wav`, "-af", "loudnorm=I=-16:TP=-1.5", "-ar", String(R), file]);
  fs.rmSync(`${file}.raw.wav`, { force: true });
}

export function chatSounds(file, { messages, typing, totalSec }) {
  const a = new Float64Array(Math.ceil(totalSec * R));
  messages.forEach((m, i) => {
    if (i === messages.length - 1) return boom(a, m.atSec);
    if (m.me) return tone(a, m.atSec, 0.12, 420, 760, 0.6);
    tone(a, m.atSec, 0.12, 880, 900, 0.6); tone(a, m.atSec + 0.09, 0.18, 1175, 1175, 0.6);
  });
  for (const t of typing) for (let u = t.fromSec + 0.05; u < t.toSec - 0.08; u += 0.13) tone(a, u, 0.025, 2200, 1500, 0.1);
  save(a, file);
}

export function reactionSounds(file, { steps, end, totalSec }) {
  const a = new Float64Array(Math.ceil(totalSec * R));
  const tune = [523, 659, 784, 659, 587, 698, 880, 698];
  const last = steps.at(-1).fromSec;
  tone(a, 0, 0.3, 300, 240, 0.4);
  // Calm waiting music from the second picture, cut dead by the last one.
  for (let i = 0, t = steps[1].fromSec; t < last - 0.2; t += 0.24, i++) tone(a, t, 0.22, tune[i % 8], tune[i % 8], 0.3, 0.3);
  if (end === "scream") scream(a, last + 0.05);
  else boom(a, last);
  save(a, file);
}
