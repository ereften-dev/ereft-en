// Cuts the long recordings of episodes 8 to 11 into lines (times read from the silences). Run from the repo root.
// Longer versions (owner 2026-12-22: "الفترة بتاعتها اطول"): take 12 has all other voices. Writes parts.json (where each part of a line sits) for the subtitles.
import { execFile } from "node:child_process"; import fs from "node:fs"; import { promisify } from "node:util";
const x = promisify(execFile), V = "outputs/ma3gonen/voices-ep08-11", F = { p: "take-10/puck-Puck", q: "take-12/puck-Puck", c: "take-12/charon-Charon", d: "take-12/charon2-Charon", u: "take-12/umbriel-Umbriel", l: "take-12/laomedeia-Laomedeia", m: "take-12/laomedeia2-Laomedeia", s: "take-12/sulafat-Sulafat", t: "take-12/sulafat2-Sulafat" };
const L = {
  "08/01-striped": ["p", [0.28, 1.18], [1.42, 2.84], [3.12, 4.02]], "08/03a-striped": ["p", [4.66, 5.2]], "08/04a-striped": ["p", [5.86, 7.58]], "08/05a-striped": ["p", [8.4, 9.88]], "08/06a-striped": ["p", [10.56, 11.92]], "08/07-striped": ["p", [12.58, 14.92]],
  "11/07-driver": ["p", [15.7, 17.26]], "11/07b-driver": ["q", [6.24, 7.7]],
  "08/02-black": ["c", [0.22, 1.56], [1.82, 3.44]], "08/03b-black": ["c", [4.14, 5.0], [5.56, 6.58], [7.04, 8.18]], "08/04b-black": ["c", [8.92, 10.18]], "08/09a-black": ["c", [11.08, 12.76], [13.42, 15.24], [16.12, 18.04]], "08/09b-striped": ["q", [0.28, 1.18]],
  "08/05b-black": ["c", [18.98, 20.32]], "08/10a-black": ["c", [21.36, 21.9], [22.6, 23.72]], "08/10b-striped": ["q", [1.88, 2.62]], "08/06b-black": ["c", [24.74, 26.86]], "08/11a-black": ["c", [27.78, 29.36]], "08/11b-striped": ["q", [3.36, 4.12], [4.88, 5.48]], "08/08-black": ["c", [30.34, 32.6]],
  "09/08-clock": ["c", [33.56, 36.66]], "09/01a-man": ["d", [0.28, 1.34]], "09/06-man": ["d", [2.1, 2.72], [2.98, 4.1]], "10/08a-man": ["d", [19.22, 20.42]],
  "11/02-bump": ["d", [4.94, 6.42]], "11/03b-bump": ["d", [7.38, 8.2]], "11/09b-bump": ["d", [9.08, 11.06]], "11/04-bump": ["d", [12.0, 12.42], [12.96, 13.86]], "11/10a-bump": ["d", [14.8, 16.12]], "11/08a-bump": ["d", [17.18, 18.26]],
  "09/01b-remote": ["u", [0.24, 1.84]], "09/03-remote": ["u", [2.38, 8.24]], "09/09b-remote": ["u", [8.9, 12.48]], "09/04b-remote": ["u", [13.1, 14.38]], "09/05b-remote": ["u", [15.02, 16.74]], "09/10-remote": ["u", [17.42, 22.38]], "09/11b-remote": ["u", [23.18, 25.38]], "09/12b-remote": ["u", [26.22, 29.2]], "09/07-remote": ["u", [29.88, 32.8]],
  "09/02-cushion": ["l", [0.36, 2.16]], "09/09a-cushion": ["l", [2.98, 4.42]], "09/04a-cushion": ["l", [5.26, 6.44]], "09/05a-cushion": ["l", [7.28, 8.08]], "09/11a-cushion": ["l", [8.92, 10.02]], "09/12a-cushion": ["l", [10.88, 11.66]],
  "10/01-melon": ["m", [0.26, 4.08]], "10/09a-melon": ["m", [5.16, 6.82]], "10/03-melon": ["m", [7.54, 8.64], [9.06, 10.68]], "10/05a-melon": ["m", [11.34, 12.88]], "10/10a-melon": ["m", [13.56, 14.42], [14.78, 16.18]], "10/11-melon": ["m", [16.9, 18.08]], "10/06-melon": ["m", [18.86, 19.92], [20.22, 21.36]], "10/07a-melon": ["m", [21.98, 22.94], [23.38, 24.5]],
  "10/02-lemon": ["s", [0.28, 3.52]], "10/09b-lemon": ["s", [4.12, 7.42]], "10/04-lemon": ["s", [8.1, 10.12], [10.56, 11.46], [12.22, 12.96]], "10/05b-lemon": ["s", [13.52, 14.38], [14.98, 16.74]], "10/10b-lemon": ["s", [17.42, 25.16]], "10/07b-lemon": ["s", [25.76, 27.18]], "10/08b-lemon": ["s", [27.92, 30.16]],
  "11/01-signal": ["t", [0.26, 3.98]], "11/03a-signal": ["t", [4.54, 6.58]], "11/09a-signal": ["t", [7.18, 9.34]], "11/05-signal": ["t", [10.02, 11.74], [12.06, 13.52]], "11/10b-signal": ["t", [14.14, 15.0], [15.38, 16.56]], "11/06-signal": ["t", [17.12, 19.32]], "11/08b-signal": ["t", [19.86, 21.24], [21.82, 22.8]],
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
