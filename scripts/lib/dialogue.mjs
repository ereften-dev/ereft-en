/**
 * Two-voice dialogues for «تهييس دوت كوم»: one Gemini TTS call per character (the free daily limit counts calls),
 * then the lines are found by their pauses, checked, and put in order, so voice and mouth always fit.
 * Backup: Edge TTS, one call per line with a man's and a woman's voice.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import { fetchGeminiContent } from "./env.mjs";
import { diacritizeForEgyptianEdgeTTS, prepareTextForEgyptianTTS, shortenPauses } from "../generate-voiceover.mjs";

const require = createRequire(import.meta.url);
const SR = 24000;

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const decode = (file, filter = "") =>
  execFileSync("ffmpeg", ["-v", "error", "-i", file, ...(filter ? ["-af", filter] : []), "-ar", String(SR), "-ac", "1", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });

/**
 * The voice at the level of the other brands' reels (about -16 LUFS; Gemini's comes out near -22, too quiet on a phone).
 * Only the level changes: the length stays the same, so words and mouths still fit. If it cannot be measured, nothing changes.
 */
export function levelVoice(pcm, file, target = -16) {
  fs.writeFileSync(file, wav(pcm));
  const heard = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
  const now = Number([...String(heard.stderr || "").matchAll(/^\s+I:\s+(-?[\d.]+) LUFS/gm)].pop()?.[1]);
  if (!Number.isFinite(now) || now < -50) { console.warn("⚠️  The voice level could not be measured; it stays as it is."); return pcm; }
  const gain = Math.max(-12, Math.min(12, target - now));
  const out = decode(file, `volume=${gain.toFixed(1)}dB,alimiter=limit=0.7:level=false`);
  console.log(`   🔊 Voice ${now} LUFS, ${gain >= 0 ? "+" : ""}${gain.toFixed(1)} dB`);
  return out.length >= pcm.length ? out.subarray(0, pcm.length) : Buffer.concat([out, Buffer.alloc(pcm.length - out.length)]);
}

/* ---------- who speaks when ---------- */

const WIN = 0.02;

/** Loudness and pitch every 20 ms (pitch 0 = no clear voice). */
export function analyse(pcm) {
  const n = Math.floor(pcm.length / 2);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = pcm.readInt16LE(i * 2) / 32768;
  // 4 kHz is enough for the pitch of a voice, and six times quicker.
  const step = 6;
  const sr = SR / step;
  const y = new Float32Array(Math.floor(n / step));
  for (let i = 0; i < y.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += x[i * step + k]; y[i] = s / step; }
  const hop = Math.round(sr * WIN);
  const size = Math.round(sr * 0.04);
  const loud = [];
  const pitch = [];
  for (let at = 0; at + hop <= y.length; at += hop) {
    let peak = 0;
    for (let i = at; i < at + hop; i++) peak = Math.max(peak, Math.abs(y[i]));
    loud.push(peak);
    let best = 0;
    let bestLag = 0;
    if (peak > 0.03 && at + size + sr / 70 < y.length) {
      for (let lag = Math.floor(sr / 400); lag <= Math.ceil(sr / 70); lag++) {
        let a = 0, b = 0, c = 0;
        for (let i = at; i < at + size; i++) { a += y[i] * y[i + lag]; b += y[i] * y[i]; c += y[i + lag] * y[i + lag]; }
        const r = a / Math.sqrt(b * c + 1e-9);
        if (r > best + 0.02) { best = r; bestLag = lag; }
      }
    }
    pitch.push(best > 0.75 ? sr / bestLag : 0);
  }
  return { loud, pitch };
}

/** Middle pitch of the lower and the higher voice, and the border between them. */
export function voiceSplit(pitch) {
  const v = pitch.filter(Boolean).map(Math.log);
  if (v.length < 20) return null;
  const s = [...v].sort((a, b) => a - b);
  let lo = s[Math.floor(s.length * 0.15)];
  let hi = s[Math.floor(s.length * 0.85)];
  for (let k = 0; k < 15; k++) {
    const mid = (lo + hi) / 2;
    const L = v.filter((p) => p < mid), H = v.filter((p) => p >= mid);
    if (!L.length || !H.length) return null;
    lo = L.reduce((a, b) => a + b, 0) / L.length;
    hi = H.reduce((a, b) => a + b, 0) / H.length;
  }
  // Two voices nearer than about four semitones are not told apart by pitch.
  return hi - lo > 0.23 ? { border: (lo + hi) / 2, low: Math.exp(lo), high: Math.exp(hi) } : null;
}

/**
 * Start and end of every line. A line can only start after a pause; the choice of pauses is the one where the lengths
 * fit the letters best and that are the longest: between two speakers the pause is longer than inside a line.
 * The pitch is only reported. Acting moves it (a shouting hayes was higher than a dry heesa, 2026-12-24).
 */
export function alignLines(lines, pcm) {
  const { loud, pitch } = analyse(pcm);
  const total = loud.length;
  const quiet = loud.map((l) => l < 0.012);
  const first = quiet.indexOf(false);
  const last = quiet.lastIndexOf(false) + 1;
  const cuts = [{ end: first, start: first }]; // end = where the quiet begins, start = where speech begins again
  for (let i = first; i < last; ) {
    if (!quiet[i]) { i++; continue; }
    let e = i;
    while (e < last && quiet[e]) e++;
    if (e - i >= 5) cuts.push({ end: i, start: e });
    i = e;
  }
  cuts.push({ end: last, start: last });
  const split = voiceSplit(pitch);
  const low = [0], high = [0];
  for (let i = 0; i < total; i++) {
    const p = pitch[i] ? Math.log(pitch[i]) : 0;
    low.push(low[i] + (split && p && p < split.border ? 1 : 0));
    high.push(high[i] + (split && p && p >= split.border ? 1 : 0));
  }
  const weight = lines.map((l) => l.text.replace(/[^\p{L}\p{N}]/gu, "").length + 3);
  const sum = weight.reduce((a, b) => a + b, 0);
  const speech = last - first;
  const N = lines.length, M = cuts.length;
  const cost = Array.from({ length: N + 1 }, () => new Float64Array(M).fill(Infinity));
  const from = Array.from({ length: N + 1 }, () => new Int32Array(M).fill(-1));
  cost[0][0] = 0;
  for (let i = 1; i <= N; i++) {
    const want = (weight[i - 1] / sum) * speech;
    for (let j = i; j < M; j++) {
      if (i === N && j !== M - 1) continue;
      for (let k = i - 1; k < j; k++) {
        if (!Number.isFinite(cost[i - 1][k])) continue;
        const a = cuts[k].start, b = cuts[j].end;
        const len = Math.max(1, b - a);
        let c = Math.log(len / want) ** 2 * 2;
        if (j < M - 1) c -= Math.min(0.6, (cuts[j].start - cuts[j].end) * WIN) * 1.5;
        if (cost[i - 1][k] + c < cost[i][j]) { cost[i][j] = cost[i - 1][k] + c; from[i][j] = k; }
      }
    }
  }
  if (!Number.isFinite(cost[N][M - 1])) return null; // fewer pauses than lines
  const out = [];
  for (let i = N, j = M - 1; i > 0; i--) {
    const k = from[i][j];
    out.unshift({ startSec: cuts[k].start * WIN, endSec: cuts[j].end * WIN });
    j = k;
  }
  const share = out.map((t, i) => {
    const a = Math.round(t.startSec / WIN), b = Math.round(t.endSec / WIN);
    const lo = low[b] - low[a], hi = high[b] - high[a];
    return lo + hi ? (lines[i].who === "hayes" ? lo : hi) / (lo + hi) : 1;
  });
  return { times: out, voices: split, match: share.reduce((a, b) => a + b, 0) / share.length };
}

/** Words of each line with their own times, by their letters. */
export function spreadWords(text, startSec, endSec) {
  const words = text.split(/\s+/).filter(Boolean);
  const size = (w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[.،؟?!…:]$/.test(w) ? 2 : 0);
  const total = words.reduce((n, w) => n + size(w), 0) || 1;
  let t = startSec;
  return words.map((w) => {
    const d = (size(w) / total) * (endSec - startSec);
    const r = { text: w, startSec: Number(t.toFixed(2)), endSec: Number((t + d).toFixed(2)) };
    t += d;
    return r;
  });
}

const plain = (t) => t.normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640\u0653-\u0655]/g, "").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}]/gu, "");

/** 0-1: how much of the letters (in pairs) two texts share. */
export function sameWords(a, b) {
  const pairs = (t) => { const p = plain(t); return Array.from({ length: Math.max(0, p.length - 1) }, (_, i) => p.slice(i, i + 2)); };
  const A = pairs(a), B = pairs(b), size = A.length + B.length;
  let same = 0;
  for (const p of A) { const i = B.indexOf(p); if (i >= 0) { same++; B.splice(i, 1); } }
  return size ? (2 * same) / size : 1;
}

/** The recording cut at every pause: [{ startSec, endSec }]. Crumbs under 0.14 s go to the nearer neighbour. */
function piecesOf(pcm) {
  const { loud } = analyse(pcm);
  const out = [];
  for (let i = 0; i < loud.length; ) {
    if (loud[i] < 0.012) { i++; continue; }
    let e = i, q = 0;
    while (e + q < loud.length && q < 8) if (loud[e + q] < 0.012) q++; else { e += q + 1; q = 0; }
    out.push({ startSec: i * WIN, endSec: e * WIN });
    i = e + q;
  }
  for (let i = 0; i < out.length && out.length > 1; ) {
    if (out[i].endSec - out[i].startSec >= 0.14) { i++; continue; }
    const before = i ? out[i].startSec - out[i - 1].endSec : Infinity;
    const after = i < out.length - 1 ? out[i + 1].startSec - out[i].endSec : Infinity;
    const k = before <= after ? i - 1 : i;
    out.splice(k, 2, { startSec: out[k].startSec, endSec: out[k + 1].endSec });
    i = Math.max(0, k);
  }
  return out;
}

/** Which pieces belong to which line, by the words heard in them. Returns [{ startSec, endSec, score }] or null. */
export function groupPieces(lines, pieces, heard) {
  const N = lines.length, M = pieces.length;
  if (M < N) return null;
  const best = Array.from({ length: N + 1 }, () => new Float64Array(M + 1).fill(-Infinity));
  const from = Array.from({ length: N + 1 }, () => new Int32Array(M + 1));
  const score = (i, k, j) => { const t = heard.slice(k, j).join(" "); return Math.max(sameWords(lines[i].text, t), sameWords(lines[i].say || lines[i].text, t)); };
  best[0][0] = 0;
  for (let i = 1; i <= N; i++) for (let j = i; j <= M - (N - i); j++) for (let k = i - 1; k < j; k++) {
    if (best[i - 1][k] === -Infinity) continue;
    const v = best[i - 1][k] + score(i - 1, k, j);
    if (v > best[i][j]) { best[i][j] = v; from[i][j] = k; }
  }
  const out = [];
  for (let i = N, j = M; i > 0; i--) {
    const k = from[i][j];
    out.unshift({ startSec: pieces[k].startSec, endSec: pieces[j - 1].endSec, score: score(i - 1, k, j) });
    j = k;
  }
  return out;
}

/** Gemini writes down what it hears in every clip; it is not told the text. */
async function hear(pcm, clips, model) {
  const at = (sec) => Math.max(0, Math.min(pcm.length, Math.round(sec * SR) * 2));
  const data = await fetchGeminiContent({
    apiKey: process.env.GEMINI_API_KEY,
    ...(model ? { model } : {}),
    label: "Clip check",
    body: {
      contents: [{ role: "user", parts: [
        ...clips.flatMap((p, i) => [{ text: `Clip ${i + 1}:` }, { inlineData: { mimeType: "audio/wav", data: wav(pcm.subarray(at(p.startSec - 0.04), at(p.endSec + 0.06))).toString("base64") } }]),
        { text: `Write down exactly what is said in each of these ${clips.length} Egyptian Arabic clips, numbers in words. A clip can be a single word. Answer only with JSON, one entry per clip number: {"1":"text of clip 1","2":"text of clip 2", ...}` },
      ] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json" },
    },
  });
  const answer = JSON.parse(data.candidates[0].content.parts[0].text.replace(/^```json\s*|```\s*$/g, ""));
  const heard = clips.map((_, i) => String(answer[i + 1] ?? ""));
  const empty = heard.filter((t) => !t).length;
  if (empty > clips.length * 0.3) throw new Error(`${empty} of ${clips.length} clips without text: ${JSON.stringify(answer).slice(0, 300)}`);
  return heard;
}

/** Where every line is, cut by the words heard. */
async function findLines(lines, pcm) {
  const pieces = piecesOf(pcm);
  if (pieces.length < lines.length) throw new Error("the voice has fewer pauses than lines");
  const byPause = alignLines(lines, pcm)?.times;
  let heard;
  try {
    heard = await hear(pcm, pieces);
  } catch (err) {
    console.warn(`⚠️  Clip check skipped (${String(err.message).slice(0, 200)}). Lines cut by their pauses.`);
    if (!byPause) throw new Error("the voice has fewer pauses than lines");
    return byPause;
  }
  const times = groupPieces(lines, pieces, heard);
  console.log(`   Heard as written: ${times.map((t) => `${Math.round(t.score * 100)}%`).join(" ")} (${pieces.length} pieces)`);
  const wrong = times.flatMap((t, i) => (t.score < 0.5 ? [i + 1] : []));
  if (!wrong.length) return times;
  // The listener sometimes puts the right words under the wrong clip number, and three good recordings were thrown
  // away for it (2026-12-25). So the lines are cut by their pauses and another model hears each whole line.
  if (byPause) {
    const again = await hear(pcm, byPause, "gemini-3.8-flash").catch(() => null);
    const scores = again?.map((t, i) => Math.max(sameWords(lines[i].text, t), sameWords(lines[i].say || lines[i].text, t)));
    if (scores) console.log(`   Second listening, whole lines: ${scores.map((x) => `${Math.round(x * 100)}%`).join(" ")}`);
    // Stricter than above: a cut by pauses can be a word or two off.
    if (scores?.every((x) => x >= 0.75)) return byPause;
  }
  throw new Error(`lines not heard as written: ${wrong.join(", ")} | ${heard.join(" / ")}`);
}

/* ---------- voices ---------- */

/** How a line is said (speechMetadata.style, never read aloud). Short: a long style changes the voice itself (Google's guide, 2026-12-24). */
const STYLE = { happy: "cheerful", shock: "shocked", angry: "annoyed", smug: "deadpan", sad: "sad", think: "curious" };

/** All lines of one character in one call with one voice: with two voices in one call Gemini mixed them up (2026-12-24). */
async function geminiLines(lines, voice, model, outputDir) {
  const styled = /-3\.8-/.test(model); // only these take a style per line
  const text = (l) => prepareTextForEgyptianTTS(l.say || l.text);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(180000),
    body: JSON.stringify({
      contents: [{ role: "user", parts: styled ? lines.map((l) => ({ text: text(l), speechMetadata: { style: STYLE[l.mood] || STYLE.happy } })) : [{ text: lines.map(text).join("\n\n") }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    }),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${res.status}: ${(await res.text()).slice(0, 1500)}`);
  const part = (await res.json())?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error("Gemini TTS returned no audio.");
  const sound = Buffer.from(part.inlineData.data, "base64");
  if (/pcm|L16/i.test(part.inlineData.mimeType || "L16") && sound.toString("ascii", 0, 4) !== "RIFF") return sound;
  const file = path.join(outputDir, "voice-answer"); // some answers are a whole WAV file
  fs.writeFileSync(file, sound);
  const pcm = decode(file);
  fs.rmSync(file, { force: true });
  return pcm;
}

/** Both characters equally loud (speech at about -20 dB), never clipped. */
function level(clips) {
  let sum = 0, n = 0, peak = 1;
  for (const c of clips) for (let i = 0; i + 1 < c.length; i += 2) {
    const v = Math.abs(c.readInt16LE(i));
    if (v > 330) { sum += v * v; n++; }
    if (v > peak) peak = v;
  }
  const gain = Math.min(3300 / Math.sqrt(sum / n || 1), 30000 / peak);
  return clips.map((c) => { const o = Buffer.alloc(c.length & ~1); for (let i = 0; i < o.length; i += 2) o.writeInt16LE(Math.round(c.readInt16LE(i) * gain), i); return o; });
}

/** Middle pitch of a character over all his lines, in Hz. */
function middlePitch(clips) {
  const v = clips.flatMap((c) => analyse(c).pitch).filter(Boolean).sort((a, b) => a - b);
  return v.length > 20 ? v[v.length >> 1] : 0;
}

/** Higher (factor > 1) or lower voice at the same speed. */
function shift(clips, factor, outputDir) {
  if (Math.abs(factor - 1) < 0.02) return clips;
  const file = path.join(outputDir, "voice-shift.wav");
  const out = clips.map((c) => { fs.writeFileSync(file, wav(c)); return decode(file, `asetrate=${Math.round(SR * factor)},aresample=${SR},atempo=${(1 / factor).toFixed(4)}`); });
  fs.rmSync(file, { force: true });
  return out;
}

/** Heesa must sound clearly higher than Hayes: when acting brings the two close, her voice goes up and his a little down. */
export function apart(hayes, heesa, outputDir) {
  const a = middlePitch(hayes), b = middlePitch(heesa);
  if (!a || !b) return { hayes, heesa };
  const missing = 1.45 / (b / a);
  const up = missing > 1 ? Math.min(1.26, missing ** 0.7) : 1;
  const down = missing > 1 ? Math.max(0.9, 1 / missing ** 0.3) : 1;
  const out = { hayes: shift(hayes, down, outputDir), heesa: shift(heesa, up, outputDir) };
  console.log(`   Pitch hayes ${Math.round(a)} Hz, heesa ${Math.round(b)} Hz → ${Math.round(middlePitch(out.hayes))} / ${Math.round(middlePitch(out.heesa))} Hz`);
  return out;
}

/** The lines one after the other with a short pause: every start time is exact. */
function join(clips, gapSec = 0.26) {
  const gap = Buffer.alloc(Math.round(SR * gapSec) * 2);
  const parts = [], times = [];
  let at = 0;
  for (const c of clips) {
    times.push({ startSec: at, endSec: at + c.length / 2 / SR });
    parts.push(c, gap);
    at += (c.length + gap.length) / 2 / SR;
  }
  return { pcm: Buffer.concat(parts), times };
}

async function edgeLine(text, voice, file) {
  try {
    execFileSync("edge-tts", ["--voice", voice, "--rate=+10%", "--text", text, "--write-media", file], { stdio: "ignore", timeout: 60000 });
  } catch {
    const { EdgeTTS } = require("../../studio/node_modules/node-edge-tts");
    await new EdgeTTS({ voice, lang: "ar-EG", rate: "+10%", timeout: 60000 }).ttsPromise(text, file);
  }
  return decode(file, "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse");
}

const MAX_TTS_CALLS = 5; // per video: the free daily limit is small

/** Returns { pcm, times, engine }. */
export async function speakDialogue(lines, voiceCfg, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const speed = Number(voiceCfg.speed || 1.08);
  const cast = [...new Set(lines.map((l) => l.who))];
  const usedUp = new Set();
  let calls = 0;

  const character = async (own, voice) => {
    for (const model of voiceCfg.models) {
      for (let tryNo = 1; tryNo <= 2 && !usedUp.has(model) && calls < MAX_TTS_CALLS; tryNo++) {
        try {
          calls++;
          const rawFile = path.join(outputDir, "voice-raw.wav");
          fs.writeFileSync(rawFile, wav(await geminiLines(own, voice, model, outputDir)));
          const pcm = decode(rawFile, `atempo=${speed}`);
          fs.rmSync(rawFile, { force: true });
          const found = await findLines(own, pcm);
          const at = (sec) => Math.max(0, Math.min(pcm.length, Math.round(sec * SR) * 2));
          const clips = found.map((t) => shortenPauses(pcm.subarray(at(t.startSec - 0.04), at(t.endSec + 0.06)), SR, { maxPauseSec: 0.45, keepPauseSec: 0.3 }));
          console.log(`   Voice ${voice} on ${model}: ${own.length} lines`);
          return { clips: level(clips), name: `${model}:${voice}` };
        } catch (err) {
          const msg = String(err.message || "");
          const daily = /PerDay/.test(msg);
          if (daily) usedUp.add(model);
          console.warn(`⚠️  ${voice} on ${model}: ${daily ? "daily free limit used up" : msg.replace(/\s+/g, " ").slice(0, 300)}`);
          if (!daily && /\b429\b|\b50[03]\b/.test(msg) && tryNo === 1) await new Promise((r) => setTimeout(r, 35000));
          else break;
        }
      }
    }
    return null;
  };

  if (process.env.GEMINI_API_KEY && !voiceCfg.edgeOnly) {
    for (const voices of voiceCfg.pairs) {
      const said = {};
      for (const who of cast) {
        said[who] = await character(lines.filter((l) => l.who === who), voices[who]);
        if (!said[who]) break;
      }
      if (cast.every((who) => said[who])) {
        if (cast.length === 2) {
          const both = apart(said.hayes.clips, said.heesa.clips, outputDir);
          for (const who of cast) said[who].clips = both[who];
        }
        const next = Object.fromEntries(cast.map((who) => [who, 0]));
        return { ...join(lines.map((l) => said[l.who].clips[next[l.who]++])), engine: `gemini:${cast.map((who) => said[who].name).join("+")}` };
      }
    }
    console.warn("⚠️  No Gemini voice worked. Using Edge TTS.");
  }
  const clips = [];
  for (const [i, l] of lines.entries()) {
    const file = path.join(outputDir, `edge-${i}.mp3`);
    const text = await diacritizeForEgyptianEdgeTTS(prepareTextForEgyptianTTS(l.say || l.text));
    clips.push(await edgeLine(text, voiceCfg.edge[l.who], file));
    fs.rmSync(file, { force: true });
  }
  return { ...join(clips, 0.28), engine: "edge" };
}

export async function dialogueVoice(lines, voiceCfg, outputDir) {
  const { pcm: said, times, engine } = await speakDialogue(lines, voiceCfg, outputDir);
  const audioPath = path.join(outputDir, "voiceover.wav");
  const pcm = levelVoice(said, audioPath);
  fs.writeFileSync(audioPath, wav(pcm));
  const durationSec = pcm.length / 2 / SR;
  const timed = lines.map((l, i) => {
    const startSec = i === 0 ? 0 : Number(times[i].startSec.toFixed(2));
    const endSec = Number(times[i].endSec.toFixed(2));
    return { ...l, startSec, endSec, words: spreadWords(l.text, times[i].startSec, endSec) };
  });
  return { audioPath, durationSec, lines: timed, engine };
}

/* ---------- sounds of the comedy template ---------- */

/** Light bouncing music, a "ba-dum-tss" for the last joke, a pop and a whoosh. All made here, so no rights. */
export function comedySounds(dir, seconds) {
  fs.mkdirSync(dir, { recursive: true });
  const save = (name, x) => {
    const b = Buffer.alloc(x.length * 2);
    x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), i * 2));
    fs.writeFileSync(path.join(dir, name), wav(b));
  };
  let seed = 7;
  const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const tone = (x, at, f, len, gain, shape = "pluck") => {
    const s = Math.floor(at * SR), n = Math.floor(len * SR);
    for (let i = 0; i < n && s + i < x.length; i++) {
      const t = i / SR;
      const w = 2 * Math.PI * f * t;
      const v = shape === "tuba" ? Math.sin(w) + 0.35 * Math.sin(2 * w) + 0.12 * Math.sin(3 * w) : Math.sin(w) + 0.4 * Math.sin(3 * w) * Math.exp(-t * 18);
      x[s + i] += v * gain * Math.min(1, t / 0.006) * Math.exp(-t * (shape === "tuba" ? 6 : 9)) * Math.min(1, (len - t) / 0.02);
    }
  };
  const bed = new Float32Array(Math.ceil(seconds * SR));
  const beat = 60 / 116;
  const N = (m) => 440 * 2 ** ((m - 69) / 12);
  // C, A minor, F, G: tuba on the beat, plucked chord off the beat, a small tune on top.
  const chords = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]];
  const tune = [76, 0, 79, 76, 0, 72, 74, 0, 72, 0, 76, 72, 0, 69, 71, 0, 72, 0, 77, 76, 0, 72, 69, 0, 71, 74, 0, 79, 0, 77, 74, 71];
  for (let b = 0; b * beat < seconds; b++) {
    const c = chords[Math.floor(b / 4) % 4];
    tone(bed, b * beat, N(b % 2 ? c[0] - 5 : c[0]), 0.34, 0.34, "tuba");
    for (const m of c.slice(1)) tone(bed, (b + 0.5) * beat, N(m), 0.16, 0.1);
    for (const h of [0, 1]) { const m = tune[(b * 2 + h) % 32]; if (m) tone(bed, (b + h / 2) * beat, N(m), 0.24, 0.12); }
  }
  for (let i = 0; i < bed.length; i++) bed[i] *= Math.min(1, i / SR / 0.3) * Math.min(1, (seconds - i / SR) / 0.8);
  save("bed.wav", bed);

  const rim = new Float32Array(Math.floor(1.3 * SR));
  const drum = (at, f, g) => { for (let i = 0; i < 0.2 * SR; i++) { const t = i / SR; rim[Math.floor(at * SR) + i] += Math.sin(2 * Math.PI * (f * t - 120 * t * t)) * g * Math.exp(-t * 22) + noise() * 0.25 * g * Math.exp(-t * 60); } };
  drum(0, 190, 0.7); drum(0.16, 130, 0.8);
  let hp = 0;
  for (let i = 0; i < 0.9 * SR; i++) { const t = i / SR; const v = noise(); hp = 0.75 * hp + 0.25 * v; rim[Math.floor(0.34 * SR) + i] += (v - hp) * 0.42 * Math.exp(-t * 5.5); }
  save("rimshot.wav", rim);

  const pop = new Float32Array(Math.floor(0.14 * SR));
  for (let i = 0; i < pop.length; i++) { const t = i / SR; pop[i] = Math.sin(2 * Math.PI * (320 * t + 2400 * t * t)) * 0.6 * Math.exp(-t * 32) * Math.min(1, t / 0.003); }
  save("pop.wav", pop);

  const whoosh = new Float32Array(Math.floor(0.42 * SR));
  let lp = 0;
  for (let i = 0; i < whoosh.length; i++) { const p = i / whoosh.length; lp += (0.04 + 0.2 * Math.sin(Math.PI * p)) * (noise() - lp); whoosh[i] = lp * Math.sin(Math.PI * p) * 0.8; }
  save("whoosh.wav", whoosh);
}
