// Draws the whole "بوابة الوظائف" brand kit: node brands/bawabet-elwazaif/brand-kit/source/build-kit.mjs
// The mark: a gate (arch) with an arrow going up through the doorway = the way in to a job.
import fs from "node:fs"; import { execFileSync } from "node:child_process"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { shot } from "./shot.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), kit = path.dirname(here), root = path.resolve(kit, "../../..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jobs-kit-"));
const COL = { navy: "#0A2A5E", deep: "#071C40", blue: "#1F6FEB", sky: "#7FB2FF", amber: "#FFB020", white: "#FFFFFF", mist: "#C9D8F2", line: "#17407F" };
const font = (f) => pathToFileURL(path.join(root, "studio/public/fonts", f)).href;
const css = `@font-face{font-family:A;src:url(${font("alexandria-arabic.woff2")});font-weight:100 900;unicode-range:U+0600-06FF,U+200C-200E}@font-face{font-family:A;src:url(${font("alexandria-latin.woff2")});font-weight:100 900}
@font-face{font-family:B;src:url(${font("ibm-plex-sans-arabic-700-arabic.woff2")});font-weight:700;unicode-range:U+0600-06FF}@font-face{font-family:B;src:url(${font("ibm-plex-sans-arabic-700-latin.woff2")});font-weight:700}
*{margin:0;box-sizing:border-box}body{font-family:A;font-weight:900;overflow:hidden;position:relative}svg{display:block}`;
const page = (b, body, w, h) => `<!doctype html><meta charset=utf-8><style>${css}body{width:${w}px;height:${h}px;background:${b}}</style><body>${body}</body>`;

/** The gate: a solid arch, a doorway cut out of it, a rising arrow in the doorway. 100 x 100 box. */
const mark = ({ body = COL.blue, door = COL.deep, arrow = COL.amber } = {}) =>
  `<path d="M14 92V46a36 36 0 0 1 72 0v46Z" fill="${body}"/>` +
  `<path d="M31 92V49a19 19 0 0 1 38 0v43Z" fill="${door}"/>` +
  `<path d="M50 84V54M39 65l11-12 11 12" fill="none" stroke="${arrow}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const M = (size, o) => `<svg viewBox="8 6 84 90" height="${size}" width="${(size * 84) / 90}">${mark(o)}</svg>`;
/** Name with the mark beside it. */
const word = (size, { color = COL.white, o = {} } = {}) =>
  `<div dir=rtl style="display:flex;align-items:center;gap:${size * 0.28}px;font-size:${size}px;line-height:1.35;color:${color};white-space:nowrap"><span>بوابة الوظائف</span>${M(size * 1.25, o)}</div>`;
const square = (bg, inner) => `<svg width="1024" height="1024" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${bg}"/>${inner}</svg>`;
const centered = (k, o) => `<g transform="translate(500 500) scale(${k}) translate(-50 -51)">${mark(o)}</g>`;

/** Faint grid behind the covers. */
const grid = (w, h, step) => `<svg width="${w}" height="${h}" style="position:absolute;inset:0"><g stroke="${COL.line}" stroke-width="2" opacity=".55">${Array.from({ length: Math.ceil(w / step) + 1 }, (_, i) => `<path d="M${i * step} 0V${h}"/>`).join("")}${Array.from({ length: Math.ceil(h / step) + 1 }, (_, i) => `<path d="M0 ${i * step}H${w}"/>`).join("")}</g></svg>`;
const cover = (w, h, big, name, sub, handle, note, box) =>
  page(COL.navy, `${grid(w, h, h / 9)}<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 28% 50%,rgba(31,111,235,.45),transparent 62%)"></div>
  <svg width="${big}" height="${big * 1.07}" viewBox="8 6 84 90" style="position:absolute;left:${w * 0.1}px;top:${(h - big * 1.07) / 2}px">${mark()}</svg>
  <div dir=rtl style="position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
   <div style="font-size:${name}px;line-height:1.4;color:${COL.white};white-space:nowrap">بوابة <span style="color:${COL.amber}">الوظائف</span></div>
   <div style="font-size:${sub}px;font-weight:700;color:${COL.mist};margin-top:${name * 0.2}px">${"فرص عمل ومسابقات من مصادر رسمية • التقديم مجاني"}</div>
   <div dir=ltr style="font-family:B;font-weight:700;font-size:${handle}px;color:${COL.amber};margin-top:${handle * 0.55}px">@bawabtelwazaif</div>
   <div style="font-size:${note}px;font-weight:700;color:${COL.sky};margin-top:${note * 0.7}px">صفحة مستقلة غير تابعة لأي جهة حكومية</div></div>`, w, h);

const icons = { // simple 100-box drawings for the Instagram highlights
  "1-fors-elyom": ["فرص النهاردة", `<rect x="20" y="30" width="60" height="42" rx="7" fill="${COL.navy}"/><path d="M38 30v-6a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v6" fill="none" stroke="${COL.navy}" stroke-width="6"/><path d="M20 50h60" stroke="${COL.white}" stroke-width="4"/><rect x="45" y="46" width="10" height="9" rx="2" fill="${COL.amber}"/>`],
  "2-hokomeya": ["وظائف حكومية", `<path d="M50 16 18 34h64Z" fill="${COL.navy}"/><g fill="${COL.navy}"><rect x="24" y="40" width="9" height="28"/><rect x="45.5" y="40" width="9" height="28"/><rect x="67" y="40" width="9" height="28"/><rect x="18" y="72" width="64" height="8" rx="2"/></g>`],
  "3-qeta3-khas": ["قطاع خاص", `<g fill="${COL.navy}"><rect x="24" y="30" width="26" height="50" rx="2"/><rect x="54" y="46" width="22" height="34" rx="2"/></g><g fill="${COL.white}"><rect x="30" y="38" width="5" height="5"/><rect x="39" y="38" width="5" height="5"/><rect x="30" y="49" width="5" height="5"/><rect x="39" y="49" width="5" height="5"/><rect x="30" y="60" width="5" height="5"/><rect x="39" y="60" width="5" height="5"/></g>`],
  "4-tahzeer": ["احذر النصب", `<path d="M50 16 88 82H12Z" fill="${COL.navy}"/><path d="M50 40v22" stroke="${COL.white}" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="72" r="5" fill="${COL.white}"/>`],
  "5-tqaddam": ["إزاي تتقدم", `<rect x="26" y="16" width="48" height="66" rx="6" fill="${COL.navy}"/><path d="M36 38h28M36 50h28M36 62h16" stroke="${COL.white}" stroke-width="5" stroke-linecap="round"/><path d="M60 72l7 7 13-15" fill="none" stroke="${COL.amber}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`],
};

const jobs = [
  ["profile-avatar-1024x1024.png", 1024, 1024, page(COL.navy, square(COL.navy, `<circle cx="500" cy="500" r="470" fill="${COL.deep}"/>${centered(7.2)}`), 1024, 1024)],
  ["logo-symbol-1024x1024.png", 1024, 1024, page(COL.navy, square(COL.navy, centered(8.4)), 1024, 1024)],
  ["youtube-banner-2560x1440.png", 2560, 1440, cover(2560, 1440, 520, 150, 52, 40, 34, { x: 720, y: 330, w: 1500, h: 780 })],
  ["facebook-cover-1640x924.png", 1640, 924, cover(1640, 924, 340, 108, 38, 30, 24, { x: 470, y: 160, w: 1100, h: 600 })],
  ["logo-horizontal-light.png", 1800, 480, page("transparent", `<div style="height:480px;display:grid;place-items:center">${word(210)}</div>`, 1800, 480), true],
  ["logo-horizontal-dark.png", 1800, 480, page("transparent", `<div style="height:480px;display:grid;place-items:center">${word(210, { color: COL.navy, o: { body: COL.navy, door: "#FFFFFF", arrow: COL.blue } })}</div>`, 1800, 480), true],
  ["logo-mark-transparent.png", 1000, 1000, page("transparent", `<svg width="1000" height="1000" viewBox="0 0 1000 1000">${centered(9)}</svg>`, 1000, 1000), true],
  ["youtube-watermark-600x600.png", 600, 600, page("transparent", `<svg width="600" height="600" viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="496" fill="${COL.navy}"/>${centered(6.6)}</svg>`, 600, 600), true],
  ...Object.entries(icons).map(([k, [t, svg]]) => [`instagram-highlight-${k}.png`, 1080, 1080, page(COL.amber, `<svg width="620" height="620" viewBox="0 0 100 100" style="position:absolute;left:230px;top:240px">${svg}</svg>`, 1080, 1080)]),
];
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = queue.shift()); ) await shot(j[3], path.join(kit, j[0]), j[1], j[2], { transparent: j[4], tmp }); }));
for (const a of ["profile-avatar-1024x1024", "logo-symbol-1024x1024"]) { // the platforms take the avatar as JPG
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(kit, a + ".png"), "-q:v", "2", path.join(kit, a + ".jpg")]);
  fs.rmSync(path.join(kit, a + ".png"));
}
fs.writeFileSync(path.join(kit, "logo-mark.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 6 84 90">${mark()}</svg>`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log("kit:", jobs.length, "pictures");
