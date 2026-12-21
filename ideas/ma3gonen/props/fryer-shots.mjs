// Makes fryer-a to fryer-d in outputs/ma3gonen/new-shots. Run from a folder with three + puppeteer-core.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../.."), O = path.join(root, "outputs/ma3gonen/new-shots"), C = path.join(root, "outputs/ma3gonen/episode-01/clips/shot-05.mp4");
const N = fs.readFileSync(path.join(here, "night-kitchen.sh"), "utf8").match(/^N="(.*)"/m)[1], place = { fov: 24, x: 0.86, y: 3.4, z: 15.2, ty: 1.6, ry: 0.08 };
const e = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, inn = (t, a, b) => (t > a && t < b ? 1 : 0), bl = (t, ...at) => Math.max(0, ...at.map((x) => 1 - Math.abs(t - x) / 0.13)), say = (t, a, b) => inn(t, a, b) * Math.abs(Math.sin(t * 15)) * 0.03;
const S = {
  a: [5.5, 0, (t) => ({ lid: Math.max(0.42 - 0.3 * e(t, 3.2, 3.5), bl(t, 1.7, 4.15)), lx: t < 3.1 ? 0.1 + 0.4 * e(t, 1.6, 1.9) : 0.75 - 1.4 * e(t, 4.1, 4.3), ly: -0.35 * e(t, 4.1, 4.3), brow: 0.2 + 0.4 * inn(t, 0.4, 3), tilt: 0.7, bob: say(t, 0.45, 2.9) + say(t, 4.4, 4.8), led: 0.65 + 0.35 * Math.sin(t * 9) })],
  b: [1.5, 0.2, (t) => ({ lid: Math.max(0.3, bl(t, 1.1)), lx: 0.5, angry: 0.7, brow: -0.1, bob: say(t, 0.28, 0.8) * 1.6, led: 1 })],
  c: [2.6, 3, (t) => ({ lid: 0.1 + 0.3 * e(t, 0.8, 1.6), lx: 0.2 - 0.5 * e(t, 0.7, 1.1), ly: -0.75 * e(t, 0.8, 1.3), low: 0.25, brow: 0.25 - 0.3 * e(t, 0.8, 1.4), angry: -0.8, bob: say(t, 0.4, 2) * 0.7 - 0.04 * e(t, 0.9, 1.8), led: 0.45 })],
  d: [4, 3.9, (t) => (t < 0.58 ? { lid: 0.42, lx: 0.3, tilt: 0.6, brow: 0.2, led: 1 } : { led: 0, lid: t < 1.9 ? bl(t, 1.2) * 0.9 : e(t, 1.9, 2.8), lx: 0, ly: 0.1 - 0.3 * e(t, 1.9, 2.8), brow: 0.9 - 1.1 * e(t, 1.7, 2.7), angry: -0.5, bob: -0.05 * e(t, 1.9, 2.8) })],
};
await Promise.all(Object.entries(S).map(async ([k, [dur, from, f]]) => {
  const d = `fr-${k}`; fs.writeFileSync(`${d}.json`, JSON.stringify({ place, frames: Array.from({ length: Math.ceil(dur * 12) }, (_, i) => f(i / 12)) }));
  execFileSync("node", [path.join(here, "airfryer.mjs"), d, `${d}.json`]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(from), "-t", String(dur), "-i", C, "-framerate", "12", "-i", `${d}/%04d.png`, "-filter_complex", `[1]fps=24,scale=720:1280:flags=area,gblur=0.5[a];[0][a]overlay=eof_action=repeat${k === "d" ? `,format=gbrp,split[x][y];[y]${N},format=gbrp[z];[x][z]overlay=enable='gte(t,0.58)'` : ""},format=yuv420p`, "-t", String(dur), "-an", "-r", "24", "-c:v", "libx264", "-preset", "fast", "-crf", "14", path.join(O, `fryer-${k}.mp4`)]);
}));
console.log("fryer shots done");
