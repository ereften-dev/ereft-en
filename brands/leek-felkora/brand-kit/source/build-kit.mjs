// Draws the whole "ليك في الكورة؟" brand kit: node brands/leek-felkora/brand-kit/source/build-kit.mjs
import fs from "node:fs"; import { execFileSync } from "node:child_process"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { COL, Q, ball, mark, ribbon } from "./mark.mjs"; import { shot } from "./shot.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), kit = path.dirname(here), root = path.resolve(kit, "../../..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kora-kit-"));
const font = (f) => pathToFileURL(path.join(root, "studio/public/fonts", f)).href;
const css = `@font-face{font-family:A;src:url(${font("alexandria-arabic.woff2")});font-weight:100 900;unicode-range:U+0600-06FF,U+200C-200E}@font-face{font-family:A;src:url(${font("alexandria-latin.woff2")});font-weight:100 900}
@font-face{font-family:B;src:url(${font("ibm-plex-sans-arabic-700-arabic.woff2")});font-weight:700;unicode-range:U+0600-06FF}@font-face{font-family:B;src:url(${font("ibm-plex-sans-arabic-700-latin.woff2")});font-weight:700}
*{margin:0;box-sizing:border-box}body{font-family:A;font-weight:900;overflow:hidden;position:relative}svg{display:block}`;
const page = (b, body, w, h) => `<!doctype html><meta charset=utf-8><style>${css}body{width:${w}px;height:${h}px;background:${b}}</style><body>${body}</body>`;
let n = 0;
const M = (size, o = {}) => `<svg viewBox="140 -15 660 965" height="${size}" width="${(size * 660) / 965}">${mark({ id: "k" + n++, ...o })}</svg>`;
/** Wordmark: the name, with the mark standing in for its question mark. */
const word = (size, { color = COL.white, trail = COL.orange } = {}) =>
  `<div dir=rtl style="display:flex;align-items:center;gap:${size * 0.12}px;font-size:${size}px;line-height:1.35;color:${color};white-space:nowrap"><span>ليك في الكورة</span><span style="margin-top:${-size * 0.06}px">${M(size * 1.2, { trail })}</span></div>`;
const square = (bg, inner) => `<svg width="1024" height="1024" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${bg}"/>${inner}</svg>`;
const fit = (k = 0.74) => `transform="translate(500 500) scale(${k}) translate(-506 -467)"`;
const avatar = (bg, o) => square(bg, `<g ${fit()}>${mark({ id: "av" + n++, ...o })}</g>`);

/** Wide cover: one long curling shot across the whole width, pitch lines behind it, the ball landing at the left. */
const cover = (w, h, s, wm, sub, handle, box) => {
  const sw = [[[w * 1.05, h * 0.98], [w * 0.86, h * 0.1], [w * 0.62, -h * 0.02], [w * 0.4, h * 0.1]], [[w * 0.4, h * 0.1], [w * 0.22, h * 0.21], [w * 0.1, h * 0.3], [w * s.bx, h * s.by - s.r * 1.22]]];
  return page(COL.ink, `<svg width="${w}" height="${h}" style="position:absolute;inset:0"><g fill="none" stroke="${COL.ink2}" stroke-width="${h * 0.008}"><path d="M${w / 2} 0V${h}"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.36}"/><rect x="${-w * 0.02}" y="${h * 0.16}" width="${w * 0.15}" height="${h * 0.68}"/><rect x="${w * 0.87}" y="${h * 0.16}" width="${w * 0.15}" height="${h * 0.68}"/></g><path d="${ribbon(sw, s.w0, s.w1)}" fill="${COL.orange}"/>${ball(w * s.bx, h * s.by, s.r, { id: "cv", a: [0.62, 0.12, 0.1] })}</svg>
  <div dir=rtl style="position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center"><div style="font-size:${wm}px;line-height:1.5;color:${COL.white};white-space:nowrap">ليك في الكورة<span style="color:${COL.orange}">؟</span></div><div style="font-size:${sub}px;font-weight:700;color:${COL.cream};margin-top:${wm * 0.24}px">أخبار الكورة المصرية والعالمية أول بأول</div><div dir=ltr style="font-family:B;font-weight:700;font-size:${handle}px;color:${COL.orange};margin-top:${handle * 0.5}px">@leekfelkora</div></div>`, w, h);
};

const icons = { // simple 100-box drawings for the Instagram highlights
  "1-masry": ["الدوري المصري", `<path d="M22 20h56v22q0 26-28 34q-28-8-28-34Z" fill="${COL.ink}"/><path d="M50 28l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="${COL.white}"/>`],
  "2-alamy": ["عالمي", `<circle cx="50" cy="48" r="30" fill="${COL.ink}"/><g fill="none" stroke="${COL.white}" stroke-width="4"><ellipse cx="50" cy="48" rx="13" ry="30"/><path d="M20 48h60M25 33h50M25 63h50"/></g>`],
  "3-mohtarefeen": ["محترفينا", `<path d="M34 18l16 7 16-7 20 13-9 17-9-4v34H32V44l-9 4-9-17Z" fill="${COL.ink}"/><text x="50" y="64" font-size="28" text-anchor="middle" fill="${COL.white}" font-family="A" font-weight="900">10</text>`],
  "4-qanoon": ["القانون", `<rect x="26" y="20" width="32" height="46" rx="5" transform="rotate(-12 42 43)" fill="${COL.ink}"/><rect x="46" y="28" width="32" height="46" rx="5" transform="rotate(10 62 51)" fill="${COL.white}"/>`],
  "5-mawaeed": ["مواعيد", `<circle cx="50" cy="50" r="29" fill="${COL.ink}"/><path d="M50 32v19l13 9" stroke="${COL.white}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="43" y="11" width="14" height="9" rx="3" fill="${COL.ink}"/>`],
};

const jobs = [
  ["profile-avatar-1024x1024.png", 1024, 1024, page(COL.orange, avatar(COL.orange), 1024, 1024)],
  ["profile-avatar-dark-1024x1024.png", 1024, 1024, page(COL.ink, avatar(COL.ink, { trail: COL.orange }), 1024, 1024)],
  ["youtube-banner-2560x1440.png", 2560, 1440, cover(2560, 1440, { bx: 0.15, by: 0.72, r: 150, w0: 60, w1: 250 }, 138, 48, 34, { x: 507, y: 508, w: 1546, h: 423 })],
  ["facebook-cover-1640x924.png", 1640, 924, cover(1640, 924, { bx: 0.15, by: 0.74, r: 100, w0: 36, w1: 150 }, 124, 42, 30, { x: 180, y: 200, w: 1280, h: 524 })],
  ["logo-horizontal-light.png", 1800, 480, page("transparent", `<div style="height:480px;display:grid;place-items:center">${word(210)}</div>`, 1800, 480), true],
  ["logo-horizontal-dark.png", 1800, 480, page("transparent", `<div style="height:480px;display:grid;place-items:center">${word(210, { color: COL.ink })}</div>`, 1800, 480), true],
  ["logo-mark-transparent.png", 1000, 1000, page("transparent", `<svg width="1000" height="1000" viewBox="0 0 1000 1000"><g ${fit(0.98)}>${mark({ trail: COL.orange })}</g></svg>`, 1000, 1000), true],
  // 600 px wide: headless Chrome cannot open a very small window, and YouTube shrinks it itself
  ["youtube-watermark-600x600.png", 600, 600, page("transparent", `<svg width="600" height="600" viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="496" fill="${COL.orange}"/><g ${fit(0.74)}>${mark()}</g></svg>`, 600, 600), true],
  ...Object.entries(icons).map(([k, [t, svg]]) => [`instagram-highlight-${k}.png`, 1080, 1080, page(COL.orange, `<svg width="620" height="620" viewBox="0 0 100 100" style="position:absolute;left:230px;top:240px">${svg}</svg>`, 1080, 1080)]),
  ["logo-options.png", 1800, 900, page("#EDE7DC", `<div dir=rtl style="display:flex;justify-content:center;gap:70px;padding-top:110px;color:${COL.ink};text-align:center">${[
    ["1", `<g ${fit()}>${mark({ id: "o1" })}</g>`],
    ["2", `<path d="M500 150C700 150 840 275 840 450S700 750 500 750c-33 0-66-3-97-11L245 850l23-158C190 625 160 540 160 450 160 275 300 150 500 150Z" fill="${COL.ink}"/>${ball(500, 450, 205, { id: "o2", a: [0.62, 0.12, 0.1] })}`],
    ["3", `${ball(500, 520, 300, { id: "o3", a: [1, 0.3, 0.5] })}<rect x="280" y="420" width="440" height="170" rx="85" fill="${COL.ink}"/><path d="M370 528q40-62 80 0M550 528q40-62 80 0" stroke="${COL.orange}" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M185 500a318 318 0 0 1 630 0" stroke="${COL.ink}" stroke-width="40" fill="none"/><rect x="140" y="450" width="88" height="165" rx="40" fill="${COL.ink}"/><rect x="772" y="450" width="88" height="165" rx="40" fill="${COL.ink}"/><path d="M816 600q0 150-180 158" stroke="${COL.ink}" stroke-width="26" fill="none"/><rect x="560" y="724" width="104" height="66" rx="33" fill="${COL.ink}"/>`],
  ].map(([t, g]) => `<div><svg width="490" height="490" viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="500" fill="${COL.orange}"/>${g}</svg><div style="font-size:70px;margin-top:24px">${t}</div></div>`).join("")}</div>`, 1800, 900)],
];
// 4 at a time
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = queue.shift()); ) await shot(j[3], path.join(kit, j[0]), j[1], j[2], { transparent: j[4], tmp }); }));
for (const a of ["profile-avatar-1024x1024", "profile-avatar-dark-1024x1024"]) { // the platforms take the avatar as JPG
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(kit, a + ".png"), "-q:v", "2", path.join(kit, a + ".jpg")]);
  fs.rmSync(path.join(kit, a + ".png"));
}
fs.writeFileSync(path.join(kit, "logo-mark.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="140 -15 660 965">${mark({ trail: COL.orange })}</svg>`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log("kit:", jobs.length, "pictures");
