// Builds episode 1: subtitle pictures (Chrome), each shot (ffmpeg, a few at a time), then sound and the final mix.
//   run from a copy of brand/source where `npm install` was done:  node <this file> [work folder]
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
const x = promisify(execFile), here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../..");
const EP = process.argv[3] || "01", TL = pathToFileURL(path.join(here, `../episode-${EP}-edit/timeline.mjs`)).href; // 2nd argument: episode number
const { SHOTS, WHO, FPS, STORY, TOTAL, END_CARD, STING, END_TEXT } = await import(TL);
const CLIPS = path.join(root, "outputs/ma3gonen/episode-01/clips"), OUT = path.join(root, `outputs/ma3gonen/episode-${EP}`), BRAND = path.join(here, "../brand"), W = path.resolve(process.argv[2] || "work");
const ff = (a) => x("ffmpeg", ["-y", "-loglevel", "error", ...a], { maxBuffer: 1e8 });
const cwd = process.cwd();
fs.mkdirSync(W, { recursive: true }); fs.mkdirSync("out", { recursive: true });

// subtitles: name in the character's colour above the words, always inside the safe area
const caps = [];
for (const s of SHOTS) for (const [file, at, list] of s.lines) {
  const who = file.split("-")[1];
  for (const [text, a, b] of list) caps.push({ s, who, text, from: at + a, to: Math.min(at + b, s.dur), png: `ep${EP}-cap${caps.length}.png` });
}
const { run } = await import(pathToFileURL(path.join(cwd, "lib.mjs")).href);
await run([
  ...caps.map((c) => [c.png, 1080, 330, `const T=${JSON.stringify(c.text)};let z=78;ctx.font='800 '+z+'px Baloo';const w=ctx.measureText(T).width;if(w>880)z=Math.floor(z*880/w);
    text(ctx,${JSON.stringify(WHO[c.who][0])},540,80,46,${JSON.stringify(WHO[c.who][1])},{stroke:C.ink});text(ctx,T,540,178,z,C.cream,{stroke:C.ink})`]),
  ...(END_TEXT ? [[`ep${EP}-end.png`, 1080, 1920, `const fit=(q,z)=>{ctx.font='800 '+z+'px Baloo';return Math.min(z,Math.floor(z*900/ctx.measureText(q).width))};slab(ctx,W,H,C.teal);ctext(ctx,${JSON.stringify(END_TEXT[0])},540,470,fit(${JSON.stringify(END_TEXT[0])},104),C.cream,{seed:9});ctext(ctx,${JSON.stringify(END_TEXT[1])},540,640,fit(${JSON.stringify(END_TEXT[1])},150),C.yellow,{seed:10});lump(ctx,540,1000,230,{look:[0,.8]});LC(ctx,540,1500,.185)`]] : []),
  [`ep${EP}-corner.png`, 1080, 330, "LC(ctx,800,230,.095)"],
]);

const V = `fps=${FPS},scale=1080:1920:flags=lanczos,setsar=1`;
async function shot(s) {
  const inputs = [], f = [];
  s.parts.forEach(([clip, a, b, k = 1, hold = 0, o = {}], i) => {
    inputs.push("-ss", String(a), "-t", String(b - a), "-i", /^\d+$/.test(clip) ? path.join(CLIPS, `shot-${String(clip).padStart(2, "0")}.mp4`) : path.join(root, `outputs/ma3gonen/new-shots/${clip}.mp4`));
    f.push(`[${i}:v]${o.rev ? "reverse," : ""}${o.z ? `crop=iw/${o.z}:ih/${o.z}:iw*${o.x}-ow/2:ih*${o.y}-oh/2,` : ""}setpts=(PTS-STARTPTS)*${k},${V}${hold ? `,tpad=start_mode=clone:start_duration=${hold}` : ""}[p${i}]`);
  });
  let n = s.parts.length;
  f.push(`${s.parts.map((_, i) => `[p${i}]`).join("")}concat=n=${n}:v=1:a=0,tpad=stop_mode=clone:stop_duration=1${s.shake ? `,crop=1056:1878:'12+${s.shakeFrom ? s.shake : 10}*sin(n*2.6)*gte(t,${s.shakeFrom || 0})':'21+${s.shakeFrom ? s.shake * 0.6 : 6}*sin(n*3.7)*gte(t,${s.shakeFrom || 0})',scale=1080:1920,setsar=1` : ""}[v0]`);
  const mine = caps.filter((c) => c.s === s);
  inputs.push("-i", `out/ep${EP}-corner.png`); f.push(`[v0][${n++}:v]overlay=0:0[v1]`);
  mine.forEach((c, i) => { inputs.push("-i", `out/${c.png}`); f.push(`[v${i + 1}][${n++}:v]overlay=0:1290:enable='between(t,${c.from.toFixed(3)},${(c.to - 0.01).toFixed(3)})'[v${i + 2}]`); });
  await ff([...inputs, "-filter_complex", f.join(";"), "-map", `[v${mine.length + 1}]`, "-frames:v", String(Math.round(s.dur * FPS)), "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-threads", "4", "-pix_fmt", "yuv420p", "-video_track_timescale", "12288", path.join(W, `s${s.id}.mp4`)]);
}
const TAG = ["-colorspace", "smpte170m", "-color_trc", "iec61966-2-1", "-color_primaries", "bt709", "-color_range", "tv"]; // same as the clips, so the joined file never changes format midway
const card = (args, dur, name) => ff([...args, "-vf", `${V},scale=out_color_matrix=smpte170m:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=smpte170m:color_trc=iec61966-2-1:color_primaries=bt709`, "-frames:v", String(Math.round(dur * FPS)), "-r", String(FPS), "-an", ...TAG, "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-video_track_timescale", "12288", path.join(W, name)]);
const jobs = [...SHOTS.map((s) => () => shot(s)), () => card(["-loop", "1", "-framerate", String(FPS), "-i", END_TEXT ? `out/ep${EP}-end.png` : path.join(BRAND, "end-card.png")], END_CARD, "end.mp4"), () => card(["-i", path.join(BRAND, "logo-sting.mp4")], STING, "sting.mp4"), () => x("node", [path.join(here, "sound.mjs"), W, TL])];
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
fs.writeFileSync(path.join(W, "list.txt"), [...SHOTS.map((s) => `s${s.id}`), "end", "sting"].map((n) => `file '${n}.mp4'`).join("\n"));

// voices are the loudest thing: every line is set to the same level, music dips under them
const lines = SHOTS.flatMap((s) => s.lines.map(([file, at]) => ({ file: path.join(OUT, `voices/lines/${file}.wav`), at: s.start + at, soft: EP === "01" && /08-|12c-/.test(file) ? -2 : 0 })));
await Promise.all(lines.map(async (l) => {
  const r = await x("ffmpeg", ["-hide_banner", "-nostats", "-i", l.file, "-af", "apad=pad_dur=3,ebur128", "-f", "null", "-"], { maxBuffer: 1e8 });
  l.gain = -16 + l.soft - Number([...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()[1]);
}));
const a = lines.map((l, i) => `[${i + 1}:a]aresample=48000,highpass=f=80,volume=${l.gain.toFixed(1)}dB,alimiter=limit=0.7:level=0,adelay=${Math.round(l.at * 1000)}:all=1[l${i}]`);
const m = lines.length + 1;
a.push(`${lines.map((_, i) => `[l${i}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${TOTAL},pan=stereo|c0=c0|c1=c0,asplit[vo][key]`);
a.push(`[${m}:a]volume=-3dB[mu];[mu][key]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=500[duck];[vo][duck][${m + 1}:a]amix=inputs=3:normalize=0[mix]`);
const wav = path.join(W, "mix.wav");
await ff(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono:d=0.1", ...lines.flatMap((l) => ["-i", l.file]), "-i", path.join(W, "music.wav"), "-i", path.join(W, "sfx.wav"), "-filter_complex", a.join(";"), "-map", "[mix]", "-t", String(TOTAL), wav]);
const r = await x("ffmpeg", ["-hide_banner", "-nostats", "-i", wav, "-af", "ebur128", "-f", "null", "-"], { maxBuffer: 1e8 });
const loud = Number([...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()[1]);
const final = path.join(OUT, `episode-${EP}-v1.mp4`);
await ff(["-f", "concat", "-safe", "0", "-i", path.join(W, "list.txt"), "-i", wav, "-map", "0:v", "-map", "1:a", "-vf", "format=yuv420p", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "18", // one encode for the whole film: joined pieces changed format at the logo
   "-af", `volume=${(-14.5 - loud).toFixed(1)}dB,alimiter=limit=0.84:level=0,aresample=48000`, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
console.log("done", final, "story", STORY.toFixed(2), "total", TOTAL.toFixed(2));
