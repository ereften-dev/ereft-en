// Shared by the edit lists of episodes 4 and later.
export const FPS = 24, END_CARD = 3.2, STING = 2.6;
export const NESH = { sherifa: ["شريفة", "#FF8FA6"], cookie: ["كوكي", "#7FB4FF"], bartaman: ["برطمان", "#A8E0B0"], mama: ["ماما", "#FFC233"], guest: ["الضيفة", "#FFB38A"], airfryer: ["الإير فراير", "#FF8A70"] };
export const COOKIE = { z: 1.5, x: 0.334, y: 0.56 }, JAR = { z: 1.5, x: 0.666, y: 0.56 }, LADY = { z: 1.5, x: 0.666, y: 0.5 }, near = (z) => ({ z, x: 0.5, y: 0.5 });
/** sets start and length of every shot, returns the story length */
export function lay(shots) { let t = 0; for (const s of shots) { s.start = t; s.dur = Math.round((s.dur ?? s.parts.reduce((a, [, f, e, k = 1, h = 0]) => a + (e - f) * k + h, 0)) * FPS) / FPS; t += s.dur; } return t; }
export const SOLO = { striped: ["فردة مخططة", "#FF9A5A"], black: ["فردة سودا", "#C9BFD6"], remote: ["الريموت", "#FFC233"], cushion: ["المخدة", "#7FD6C9"], man: ["صاحب البيت", "#F0DCB4"], clock: ["الساعة", "#E8C98A"], melon: ["البطيخة", "#8EDB7A"], lemon: ["الليمونة", "#FFD84A"], mama: ["ماما", "#FFC233"], signal: ["الإشارة", "#FFB347"], bump: ["المطب", "#F2D24A"], driver: ["السواق", "#9CC9FF"], kanaka: ["الكنكة", "#F2B06A"], phone: ["التليفون", "#7FD6A8"], fan: ["المروحة", "#8FD6E6"], shibshib: ["الشبشب", "#7FB2FF"], fanous: ["الفانوس", "#FFD24A"], bread: ["الرغيف", "#E8B27A"], sorsar: ["الصرصار", "#E08A5A"], halla: ["الحلة", "#FF9C86"] };
/** Shots made from voice lines (episodes 8 and later): lines follow each other with a short gap, the subtitles follow the parts of each recording
 *  (voices/lines/parts.json from the cut script). Subtitle chunks are split with "|". sh(id, [[file, text, gap]], { lead, tail, min, sfx }) */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
export function scene(ep) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), `../../../outputs/ma3gonen/episode-${ep}/voices/lines`), pf = path.join(dir, "parts.json"), P = fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, "utf8")) : {};
  const parts = (f) => P[f] || [[0, 1.5]], len = (f) => parts(f).at(-1)[1];
  const subs = (f, text) => { const c = text.split("|").map((s) => s.trim()), p = parts(f); if (c.length === p.length) return c.map((s, i) => [s, p[i][0], i < p.length - 1 ? p[i + 1][0] : p[i][1]]);
    const tot = len(f), w = c.reduce((a, s) => a + s.length, 0); let x = 0; return c.map((s) => { const a = x; x += (s.length / w) * tot; return [s, +a.toFixed(2), +x.toFixed(2)]; }); };
  const sh = (id, lines, o = {}) => { let t = o.lead ?? 0.3; const L = lines.map(([f, text, gap = 0.35], i) => { if (i) t += gap; const at = t; t += len(f); return [f, +at.toFixed(2), subs(f, text)]; });
    const T = (f) => L.find((l) => l[0] === f)[1], E = (f) => T(f) + len(f), s = { id, dur: Math.max(o.min ?? 0, t + (o.tail ?? 0.55)), lines: L, T, E, part: (f, i) => T(f) + parts(f)[i][1] };
    s.sfx = typeof o.sfx === "function" ? o.sfx(T, E, s) : o.sfx || []; return s; };
  return sh;
}
