/**
 * Two-voice dialogues for «تهييس دوت كوم»: one Gemini TTS call per video (the free daily limit counts calls),
 * then the start of every line is found in the sound itself, so the right character moves his mouth.
 * Backup: Edge TTS, one call per line with a man's and a woman's voice.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { fetchGeminiContent } from "./env.mjs";
import { diacritizeForEgyptianEdgeTTS, prepareTextForEgyptianTTS, shortenPauses } from "../generate-voiceover.mjs";

const require = createRequire(import.meta.url);
const SR = 24000;
const SPEAKER = { hayes: "Hayes", heesa: "Heesa" };

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const decode = (file, filter = "") =>
  execFileSync("ffmpeg", ["-v", "error", "-i", file, ...(filter ? ["-af", filter] : []), "-ar", String(SR), "-ac", "1", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });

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
 * fit the letters best and the voice (low = hayes, high = heesa) fits the speaker of the line. An actor who shouts
 * gets a higher voice, so when `heard` (starts heard by hearLines) is there it counts more than the pitch.
 */
export function alignLines(lines, pcm, heard = null) {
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
        const lo = low[b] - low[a], hi = high[b] - high[a];
        if (lo + hi > 4) c += ((lines[i - 1].who === "hayes" ? hi : lo) / (lo + hi)) * (heard ? 1.5 : 5);
        if (heard) c += Math.min(4, ((a * WIN - heard[i - 1]) / 0.6) ** 2 * 0.6);
        // A longer pause is more likely the change of a line.
        if (j < M - 1) c -= Math.min(0.4, (cuts[j].start - cuts[j].end) * WIN) * 0.8;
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

/** Gemini listens to the recording and says when each line starts (about half a second exact). null = no usable answer. */
export async function hearLines(lines, pcm) {
  const seconds = pcm.length / 2 / SR;
  try {
    const data = await fetchGeminiContent({
      apiKey: process.env.GEMINI_API_KEY,
      label: "Line times",
      timeoutMs: 60000,
      body: {
        contents: [{ parts: [
          { inlineData: { mimeType: "audio/wav", data: wav(pcm).toString("base64") } },
          { text: `This recording is ${seconds.toFixed(1)} seconds long. These ${lines.length} lines are said in it, in this order:\n${lines.map((l, i) => `${i + 1}. ${l.text}`).join("\n")}\nWhen does the first word of each line start? Answer only with JSON: {"starts":[seconds with one decimal, one number per line]}` },
        ] }],
        generationConfig: { temperature: 0, responseMimeType: "application/json" },
      },
    });
    const starts = JSON.parse(data.candidates[0].content.parts[0].text.replace(/^```json\s*|```\s*$/g, "")).starts.map(Number);
    const fine = starts.length === lines.length && starts.every((s, i) => s >= 0 && s < seconds && (i === 0 || s > starts[i - 1]));
    if (!fine) console.warn(`⚠️  Line times not usable: ${JSON.stringify(starts)}`);
    return fine ? starts : null;
  } catch (err) {
    console.warn(`⚠️  Line times skipped (${err.message}).`);
    return null;
  }
}

/* ---------- voices ---------- */

/** How a line is said. Goes in speechMetadata.style, which the voice follows and never reads aloud. */
const STYLE = {
  happy: "cheerful and lively, Egyptian comedy sketch",
  shock: "shocked and exaggerated, Egyptian comedy sketch",
  angry: "comically annoyed, Egyptian comedy sketch",
  smug: "dry, deadpan and very confident, Egyptian comedy sketch",
  sad: "comically sad and dramatic, Egyptian comedy sketch",
  think: "curious and suspicious, Egyptian comedy sketch",
};

async function geminiDialogue(lines, voices, model, outputDir) {
  const labels = /-3\.1-|-2\.5-/.test(model); // the older voices read the speaker from the text itself
  const single = new Set(lines.map((l) => l.who)).size === 1;
  const prebuilt = (who) => ({ prebuiltVoiceConfig: { voiceName: voices[who] } });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(180000),
    body: JSON.stringify({
      // The 3.8 voices want one part per line with its speaker (2026-12-24: "must specify speech_metadata.speaker").
      contents: [{ role: "user", parts: labels && !single ? [{ text: lines.map((l) => `${SPEAKER[l.who]}: ${prepareTextForEgyptianTTS(l.say || l.text)}`).join("\n") }] : lines.map((l) => ({ text: prepareTextForEgyptianTTS(l.say || l.text), ...(labels ? {} : { speechMetadata: { ...(single ? {} : { speaker: SPEAKER[l.who] }), style: STYLE[l.mood] || STYLE.happy } }) })) }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: single
          ? { voiceConfig: prebuilt(lines[0].who) }
          : { multiSpeakerVoiceConfig: { speakerVoiceConfigs: Object.keys(SPEAKER).map((who) => ({ speaker: SPEAKER[who], voiceConfig: prebuilt(who) })) } },
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${res.status}: ${(await res.text()).slice(0, 1500)}`);
  const part = (await res.json())?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error("Gemini TTS returned no audio.");
  const sound = Buffer.from(part.inlineData.data, "base64");
  const mime = part.inlineData.mimeType || "L16";
  if (/pcm|L16/i.test(mime) && sound.toString("ascii", 0, 4) !== "RIFF") return sound;
  // Two voices come back as a whole WAV file, not as raw sound (2026-12-24).
  const file = path.join(outputDir, "voice-answer");
  fs.writeFileSync(file, sound);
  const pcm = decode(file);
  fs.rmSync(file, { force: true });
  return pcm;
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

/** Returns { pcm, times, engine }. */
export async function speakDialogue(lines, voiceCfg, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const speed = Number(voiceCfg.speed || 1.08);
  const usedUp = new Set();
  if (process.env.GEMINI_API_KEY && !voiceCfg.edgeOnly) {
    for (const voices of voiceCfg.pairs) {
      for (const model of voiceCfg.models) {
        if (usedUp.has(model)) continue;
        for (let tryNo = 1; tryNo <= 2; tryNo++) {
          try {
            const raw = shortenPauses(await geminiDialogue(lines, voices, model, outputDir), SR, { maxPauseSec: 0.55, keepPauseSec: 0.4 });
            const rawFile = path.join(outputDir, "voice-raw.wav");
            fs.writeFileSync(rawFile, wav(raw));
            const pcm = decode(rawFile, `atempo=${speed}`);
            fs.rmSync(rawFile, { force: true });
            const heard = await hearLines(lines, pcm);
            const found = alignLines(lines, pcm, heard);
            if (!found) throw new Error("the voice has fewer pauses than lines");
            const show = (a) => a.map((s) => s.toFixed(1)).join(" ");
            console.log(`   Line starts: heard ${heard ? show(heard) : "-"} | by pitch ${show((alignLines(lines, pcm)?.times || []).map((t) => t.startSec))} | used ${show(found.times.map((t) => t.startSec))}`);
            // Clearly the wrong speakers. Acting moves the pitch, so good readings came out at 60-75% (2026-12-24).
            if (found.match < 0.5) throw new Error(`the voices do not fit the speakers (${Math.round(found.match * 100)}%)`);
            console.log(`   Voices ${voices.hayes} + ${voices.heesa} on ${model}; pitch ${found.voices ? `${Math.round(found.voices.low)}/${Math.round(found.voices.high)} Hz` : "one voice"}, speaker match ${Math.round(found.match * 100)}%`);
            return { pcm, times: found.times, engine: `gemini:${model}:${voices.hayes}+${voices.heesa}` };
          } catch (err) {
            const msg = String(err.message || "");
            const daily = /PerDay/.test(msg);
            if (daily) usedUp.add(model);
            console.warn(`⚠️  ${voices.hayes}+${voices.heesa} on ${model}: ${daily ? "daily free limit used up" : msg.replace(/\s+/g, " ").slice(0, 300)}`);
            if (!daily && /\b429\b|\b50[03]\b/.test(msg) && tryNo === 1) await new Promise((r) => setTimeout(r, 35000));
            else break;
          }
        }
      }
    }
    console.warn("⚠️  No Gemini voice worked. Using Edge TTS.");
  }
  const gap = Buffer.alloc(Math.round(SR * 0.28) * 2);
  const parts = [];
  const times = [];
  let at = 0;
  for (const [i, l] of lines.entries()) {
    const file = path.join(outputDir, `edge-${i}.mp3`);
    const text = await diacritizeForEgyptianEdgeTTS(prepareTextForEgyptianTTS(l.say || l.text));
    const pcm = await edgeLine(text, voiceCfg.edge[l.who], file);
    fs.rmSync(file, { force: true });
    times.push({ startSec: at, endSec: at + pcm.length / 2 / SR });
    parts.push(pcm, gap);
    at += (pcm.length + gap.length) / 2 / SR;
  }
  return { pcm: Buffer.concat(parts), times, engine: "edge" };
}

export async function dialogueVoice(lines, voiceCfg, outputDir) {
  const { pcm, times, engine } = await speakDialogue(lines, voiceCfg, outputDir);
  const audioPath = path.join(outputDir, "voiceover.wav");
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
