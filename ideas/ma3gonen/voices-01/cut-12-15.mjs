// Cuts the long recordings of episodes 12 to 15 into lines (times read from the silences). Run from the repo root.
// Take 13 (2026-12-22) has all voices but the phone and the lantern, which are take 14 (2026-12-29); the quiet slipper and some lines were placed by a finer loudness look, not the take report.
import { execFile } from "node:child_process"; import fs from "node:fs"; import { promisify } from "node:util";
const x = promisify(execFile), V = "outputs/ma3gonen/voices-ep12-15", F = { k: "take-13/kanaka-Erinome", K: "take-13/kanaka2-Erinome", f: "take-13/fan-Achernar", s: "take-13/shibshib-Fenrir", b: "take-13/bread-Achird", B: "take-13/bread2-Achird", m: "take-13/mama-Despina", p: "take-14/phone-Rasalgethi", q: "take-15/phone-Rasalgethi", n: "take-14/fanous-Enceladus" };
const L = {
  "12/01-kanaka": ["k", [0.28, 3.84]], "12/03-kanaka": ["k", [4.42, 7.26]], "12/05-kanaka": ["k", [7.82, 8.96]], "12/07-kanaka": ["k", [9.6, 10.72]], "12/09-kanaka": ["k", [11.36, 13.5]], "12/13-kanaka": ["k", [14.08, 15.3], [15.6, 16.52]], "12/15-kanaka": ["k", [17.12, 20.52]], "12/17-kanaka": ["k", [21.08, 21.62], [22.14, 23.48]],
  "12/11-mama": ["m", [0.25, 0.75], [1.55, 1.75], [2.1, 2.9], [3.0, 3.45]], "13/13-mama": ["m", [4.1, 6.05]], "14/11-mama": ["m", [6.6, 7.5], [7.8, 8.6]], "15/12-mama": ["m", [9.25, 10.7], [11.2, 11.9]],
  "13/01-fan": ["f", [0.35, 3.1], [3.8, 5.2], [6.0, 9.4]], "13/03-fan": ["f", [10.35, 12.95]], "13/05-fan": ["f", [14.1, 15.8]], "13/07-fan": ["f", [16.9, 18.25]], "13/08-fan": ["f", [18.9, 20.9]], "13/10-fan": ["f", [21.7, 23.25]], "13/11-fan": ["f", [23.9, 25.6]],
  "13/02-shibshib": ["s", [0.25, 0.8], [1.75, 2.7], [3.75, 4.7]], "13/04-shibshib": ["s", [5.65, 6.85], [7.8, 9.2]], "13/06-shibshib": ["s", [10.9, 11.75], [12.25, 13.05]], "13/09-shibshib": ["s", [16.3, 16.75], [18.15, 18.7]], "13/12-shibshib": ["s", [23.7, 25.7]], "13/14-shibshib": ["s", [32.05, 32.95]],
  "14/02-bread": ["b", [0.26, 3.22]], "14/04-bread": ["b", [4.0, 8.6]], "14/07-bread": ["b", [9.38, 12.4]], "14/08-bread": ["b", [13.2, 16.04]], "14/12-bread": ["b", [16.78, 21.0]],
  "15/01-bread": ["B", [0.3, 1.5]], "15/03-bread": ["B", [2.2, 7.2]], "15/05-bread": ["B", [7.95, 9.4]], "15/07-bread": ["B", [10.05, 10.9], [11.6, 13.1]], "15/09-bread": ["B", [13.75, 14.45], [14.95, 16.2]], "15/11-bread": ["B", [16.8, 17.45], [17.85, 18.35], [18.9, 19.9]], "15/13-bread": ["B", [20.6, 22.1]],
  "15/02-kanaka": ["K", [0.28, 1.54], [1.92, 4.32]], "15/04-kanaka": ["K", [5.05, 6.55], [7.1, 8.8]], "15/06-kanaka": ["K", [9.35, 11.15]], "15/08-kanaka": ["K", [11.75, 12.3], [13.05, 14.85]], "15/10-kanaka": ["K", [15.5, 18.8]], "15/14-kanaka": ["K", [19.65, 20.4], [21.05, 22.6]],
  "12/02-phone": ["p", [0.27, 0.92], [1.26, 3.02]], "12/04-phone": ["p", [3.77, 5.49], [6.1, 7.64]], "12/06-phone": ["p", [8.4, 9.73], [10.07, 11.1]], "12/08-phone": ["q", [0.34, 1.34], [1.64, 2.86]], "12/10-phone": ["p", [14.96, 16.04], [16.4, 17.2], [17.56, 18.44]], "12/12-phone": ["p", [19.23, 20.02]], "12/14-phone": ["p", [20.79, 22.9]], "12/16-phone": ["p", [24.02, 25.38]], "12/18-phone": ["p", [26.66, 27.07], [28, 29.33]],
  "14/01-fanous": ["n", [0.28, 1.08], [1.42, 2.78]], "14/03-fanous": ["n", [3.61, 4.59], [5.25, 6.83]], "14/05-fanous": ["n", [7.74, 9.32], [9.83, 10.68]], "14/06-fanous": ["n", [11.6, 13.13], [13.48, 14.81]], "14/09-fanous": ["n", [15.76, 17.19]], "14/10-fanous": ["n", [18.2, 18.72], [19.28, 20.16]], "14/13-fanous": ["n", [21.35, 23.06]],
};
const PAUSE = 0.26; // silence kept between the parts of one line
const jobs = Object.entries(L).map(([n, [k, ...r]]) => async () => {
  const [ep, name] = n.split("/"), out = `outputs/ma3gonen/episode-${ep}/voices/lines/${name}.wav`; fs.mkdirSync(`outputs/ma3gonen/episode-${ep}/voices/lines`, { recursive: true });
  const f = r.map(([a, b], i) => `[0:a]atrim=${Math.max(0, a - 0.05)}:${b + 0.09},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse,apad=pad_dur=${i < r.length - 1 ? PAUSE - 0.14 : 0.02}[p${i}]`);
  await x("ffmpeg", ["-y", "-loglevel", "error", "-i", `${V}/${F[k]}.wav`, "-filter_complex", `${f.join(";")};${r.map((_, i) => `[p${i}]`).join("")}concat=n=${r.length}:v=0:a=1`, out]);
  return [n, (await x("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out])).stdout.trim()];
});
const parts = {}; for (const [n, [, ...r]] of Object.entries(L)) { const [ep, name] = n.split("/"); let x = 0; (parts[ep] ||= {})[name] = r.map(([a, b], i) => { const s = x, d = b + 0.09 - Math.max(0, a - 0.05); x += d + (i < r.length - 1 ? PAUSE - 0.14 : 0); return [+s.toFixed(3), +(s + d).toFixed(3)]; }); }
for (const [ep, o] of Object.entries(parts)) { const f = `outputs/ma3gonen/episode-${ep}/voices/lines/parts.json`; fs.mkdirSync(f.replace("/parts.json", ""), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1)); }
const res = []; await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { while (jobs.length) res.push(await jobs.shift()()); }));
console.log(res.sort().map(([n, d]) => `${n} ${Number(d).toFixed(2)}`).join("\n"));
