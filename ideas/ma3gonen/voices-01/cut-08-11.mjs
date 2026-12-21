// Cuts the long recordings of episodes 8 to 11 into lines (times read from the silences). Run from the repo root.
// Voices still to record (free limit): charon, umbriel, laomedeia, sulafat. Add their times to L, then run again.
import { execFile } from "node:child_process"; import fs from "node:fs"; import { promisify } from "node:util";
const x = promisify(execFile), V = "outputs/ma3gonen/voices-ep08-11", F = { p: "take-10/puck-Puck" };
const L = {
  "08/01-striped": ["p", [0.28, 1.18], [1.42, 2.84], [3.12, 4.02]], "08/03a-striped": ["p", [4.66, 5.2]], "08/04a-striped": ["p", [5.86, 7.58]], "08/05a-striped": ["p", [8.4, 9.88]], "08/06a-striped": ["p", [10.56, 11.92]], "08/07-striped": ["p", [12.58, 14.92]],
  "11/07-driver": ["p", [15.7, 17.26]],
};
const PAUSE = 0.26; // silence kept between the parts of one line
const jobs = Object.entries(L).map(([n, [k, ...r]]) => async () => {
  const [ep, name] = n.split("/"), out = `outputs/ma3gonen/episode-${ep}/voices/lines/${name}.wav`; fs.mkdirSync(`outputs/ma3gonen/episode-${ep}/voices/lines`, { recursive: true });
  const f = r.map(([a, b], i) => `[0:a]atrim=${Math.max(0, a - 0.05)}:${b + 0.09},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse,apad=pad_dur=${i < r.length - 1 ? PAUSE - 0.14 : 0.02}[p${i}]`);
  await x("ffmpeg", ["-y", "-loglevel", "error", "-i", `${V}/${F[k]}.wav`, "-filter_complex", `${f.join(";")};${r.map((_, i) => `[p${i}]`).join("")}concat=n=${r.length}:v=0:a=1`, out]);
  return [n, (await x("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out])).stdout.trim()];
});
const res = []; await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { while (jobs.length) res.push(await jobs.shift()()); }));
console.log(res.sort().map(([n, d]) => `${n} ${Number(d).toFixed(2)}`).join("\n"));
