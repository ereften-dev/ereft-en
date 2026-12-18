// Green logo ideas (owner 2026-12-18: colours of the pitch and the grass). node logo-options-green.mjs <out folder>
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { Q, ball, ribbon } from "./mark.mjs"; import { shot } from "./shot.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2] || path.dirname(here), root = path.resolve(here, "../../../..");
const G = { grass: "#1E9E3E", light: "#2BB24C", dark: "#0A3D1C", night: "#062812", white: "#FFFFFF", sun: "#FFD60A" };
const A = [0.62, 0.12, 0.1];
const font = (f) => pathToFileURL(path.join(root, "studio/public/fonts", f)).href;
const face = `@font-face{font-family:A;src:url(${font("alexandria-arabic.woff2")});font-weight:100 900}@font-face{font-family:A;src:url(${font("alexandria-latin.woff2")});font-weight:100 900;unicode-range:U+0020-007E}`;
const stripes = (a = G.grass, b = G.light) => `<rect width="1000" height="1000" fill="${a}"/>` + [0, 2, 4, 6].map((i) => `<rect x="${i * 143}" width="143" height="1000" fill="${b}"/>`).join("");
const q = (trail, o) => `<path d="${ribbon(Q, 40, 186)}" fill="${trail}"/>${ball(512, 782, 152, { a: A, panel: G.dark, ...o })}`;
const fit = (k, x = 506, y = 467, dy = 500) => `transform="translate(500 ${dy}) scale(${k}) translate(-${x} -${y})"`;
export const logos = [
  // 1 shot question mark on mown grass
  `${stripes()}<g ${fit(0.74)}>${q(G.white, { id: "g1" })}</g>`,
  // 2 the pitch from above: the centre circle, the halfway line and the ball on the spot
  `<rect width="1000" height="1000" fill="${G.grass}"/><g fill="none" stroke="#fff" stroke-width="30"><path d="M0 500H215M785 500H1000" opacity=".95"/><circle cx="500" cy="500" r="285"/></g>${ball(500, 500, 178, { id: "g2", a: A, panel: G.dark })}`,
  // 3 the name itself, with the ball as the dot of the question mark
  `<rect width="1000" height="1000" fill="${G.dark}"/><g font-family="A" font-weight="900" fill="#fff" text-anchor="middle" direction="rtl"><text x="500" y="430" font-size="190">ليك في</text><text x="575" y="720" font-size="190">الكورة</text></g><g transform="translate(92 566) scale(.215)"><path d="${ribbon(Q, 60, 215)}" fill="${G.light}"/>${ball(512, 815, 175, { id: "g3", a: A, panel: G.dark })}</g>`,
  // 4 club-style badge
  `<rect width="1000" height="1000" fill="${G.night}"/><path d="M500 95C610 165 735 190 850 185V500C850 705 700 840 500 915 300 840 150 705 150 500V185C265 190 390 165 500 95Z" fill="#fff"/><clipPath id="sh"><path d="M500 137C610 200 720 223 814 221V500C814 682 682 803 500 875 318 803 186 682 186 500V221C280 223 390 200 500 137Z"/></clipPath><g clip-path="url(#sh)">${stripes()}</g><g ${fit(0.56, 506, 467, 505)}>${q(G.white, { id: "g4" })}</g>`,
  // 5 corner flag planted in the corner arc, the ball beside it
  `${stripes(G.light, G.grass)}<path d="M0 800H1000V1000H0Z" fill="${G.dark}"/><g><rect x="330" y="170" width="34" height="640" rx="17" fill="#fff"/><path d="M364 190C470 130 560 260 720 200C690 290 700 350 730 440C590 490 480 370 364 430Z" fill="${G.sun}"/><text x="538" y="388" font-family="A" font-weight="900" font-size="210" text-anchor="middle" fill="${G.dark}">؟</text></g>${ball(640, 700, 135, { id: "g5", a: A, panel: G.dark })}`,
  // 6 commentator ball
  `<rect width="1000" height="1000" fill="${G.light}"/>${ball(500, 520, 300, { id: "g6", a: [1, 0.3, 0.5], panel: G.dark })}<rect x="280" y="420" width="440" height="170" rx="85" fill="${G.night}"/><path d="M370 528q40-62 80 0M550 528q40-62 80 0" stroke="${G.sun}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M185 500a318 318 0 0 1 630 0" stroke="${G.night}" stroke-width="40" fill="none"/><rect x="140" y="450" width="88" height="165" rx="40" fill="${G.night}"/><rect x="772" y="450" width="88" height="165" rx="40" fill="${G.night}"/><path d="M816 600q0 150-180 158" stroke="${G.night}" stroke-width="26" fill="none"/><rect x="560" y="724" width="104" height="66" rx="33" fill="${G.sun}"/>`,
];
const svg = (g, size, id) => `<svg width="${size}" height="${size}" viewBox="0 0 1000 1000"><clipPath id="${id}"><circle cx="500" cy="500" r="500"/></clipPath><g clip-path="url(#${id})">${g}</g></svg>`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kora-opt-"));
await shot(`<!doctype html><meta charset=utf-8><style>${face}*{margin:0}body{background:#F3F5EF;font-family:A;width:1800px;height:1400px;overflow:hidden}</style><div dir=rtl style="display:grid;grid-template-columns:repeat(3,1fr);gap:40px 0;padding-top:50px;justify-items:center">${logos.map((g, i) => `<div style="display:flex;flex-direction:column;align-items:center"><div>${svg(g, 500, "c" + i)}</div><div style="display:flex;gap:26px;align-items:center;margin-top:16px;font-size:56px;font-weight:900;color:${G.night}">${i + 1} ${svg(g.replaceAll('id="g', 'id="s').replaceAll("url(#g", "url(#s"), 64, "t" + i)}</div></div>`).join("")}</div>`, path.join(out, "logo-options-green.png"), 1800, 1400, { tmp });
fs.rmSync(tmp, { recursive: true, force: true });
