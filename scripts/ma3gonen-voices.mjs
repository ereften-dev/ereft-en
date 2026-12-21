import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Voices for the cartoon «معجونين» (owner OK 2026-12-21). One recording per character per voice, with
 * all of that character's lines, so 16 lines need only a few of the free daily recordings. Each recording
 * is then cut into lines and Gemini (text) writes down what it hears, to catch missed or extra words.
 *   node scripts/ma3gonen-voices.mjs ideas/ma3gonen/voices-01/cast.json <out folder>
 * Uses only the model in cast.json: the news channels keep their own models. Nothing is published.
 */

const RATE = 24000;
const WIN = 480; // 20 ms
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Cuts at the (count - 1) longest silences. Returns [startSec, endSec] pairs and every silence found. */
export function splitLines(pcm, count) {
  const n = Math.floor(pcm.length / 2);
  const loud = [];
  for (let i = 0; i < n; i += WIN) {
    let peak = 0;
    for (let j = i; j < Math.min(n, i + WIN); j++) peak = Math.max(peak, Math.abs(pcm.readInt16LE(j * 2)));
    loud.push(peak > 400);
  }
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  if (first < 0) return { parts: [], gaps: [] };
  const gaps = [];
  for (let i = first; i <= last; i++) {
    if (loud[i]) continue;
    let e = i;
    while (!loud[e]) e++;
    if (e - i >= 10) gaps.push([i, e]);
    i = e;
  }
  const cuts = [...gaps].sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, count - 1).sort((a, b) => a[0] - b[0]);
  const s = (w) => Number(((w * WIN) / RATE).toFixed(2));
  const parts = [];
  let from = first;
  for (const [a, b] of cuts) {
    parts.push([s(from), s(a)]);
    from = b;
  }
  parts.push([s(from), s(last + 1)]);
  return { parts, gaps: gaps.map(([a, b]) => [s(a), s(b)]) };
}

export const slice = (pcm, [a, b]) =>
  pcm.subarray(Math.max(0, Math.round((a - 0.06) * RATE)) * 2, Math.min(pcm.length, Math.round((b + 0.12) * RATE) * 2));

const plain = (t) =>
  String(t || "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A ]/g, " ").replace(/\s+/g, " ").trim();

async function gemini(model, body) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
  );
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

async function record(model, voiceName, c) {
  const prompt = [
    "Perform only the transcript below. Never read these instructions, the headings or line numbers aloud.",
    `# Performance notes\n${c.direction}\nLeave two full seconds of silence between the separate lines.`,
    `# Transcript\n${c.lines.map((l) => l.text).join("\n\n")}`,
  ].join("\n\n");
  const data = await gemini(model, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } },
  });
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`no audio (${data?.candidates?.[0]?.finishReason || "no reason"})`);
  if (!/rate=24000/.test(part.inlineData.mimeType || "rate=24000")) throw new Error(`unexpected format ${part.inlineData.mimeType}`);
  const buf = Buffer.from(part.inlineData.data, "base64");
  return buf.toString("ascii", 0, 4) === "RIFF" ? buf.subarray(44) : buf;
}

async function hear(pieces) {
  const parts = [{ text: `فيه ${pieces.length} تسجيلات صوت بالترتيب. اكتب اللي بتسمعه في كل واحد بالحرف زي ما اتقال، من غير تصحيح. لو التسجيل فاضي اكتب نص فاضي. رجّع JSON array فيها ${pieces.length} نصوص بس.` }];
  for (const p of pieces) parts.push({ inlineData: { mimeType: "audio/wav", data: wav(p).toString("base64") } });
  const data = await gemini(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", {
    contents: [{ parts }],
    generationConfig: { temperature: 0, responseMimeType: "application/json" },
  });
  return JSON.parse(data.candidates[0].content.parts[0].text);
}

async function main() {
  const [castPath, out] = process.argv.slice(2);
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY missing");
  const cast = JSON.parse(fs.readFileSync(castPath, "utf8"));
  fs.mkdirSync(out, { recursive: true });
  const jobs = Object.entries(cast.characters).flatMap(([id, c]) => c.voices.map((voice) => ({ id, c, voice })));
  const report = { take: cast.take, model: cast.model, requests: 0, recordings: [] };
  const save = () => fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));

  jobs: for (const { id, c, voice } of jobs) {
    let pcm;
    for (let attempt = 1; attempt <= 2 && !pcm; attempt++) {
      if (report.requests >= cast.maxRequests) { console.warn("Recording limit in cast.json reached, stopping."); break jobs; }
      if (report.requests) await sleep(21000); // free per-minute limit
      report.requests++;
      try {
        pcm = await record(c.model || cast.model, voice, c);
      } catch (err) {
        const msg = String(err.message);
        console.warn(`⚠️  ${id} ${voice}: ${msg.slice(0, 220)}`);
        report.recordings.push({ id, voice, error: msg.slice(0, 220) });
        if (/PerDay/.test(msg)) break; // this model is used up today; a character on another model can still go
        if (/\b429\b/.test(msg)) await sleep(45000);
      }
    }
    if (!pcm) continue;
    const { parts, gaps } = splitLines(pcm, c.lines.length);
    const name = `${id}-${voice}`;
    fs.writeFileSync(path.join(out, `${name}.wav`), wav(pcm));
    const r = { id, voice, file: `${name}.wav`, seconds: Number((pcm.length / 2 / RATE).toFixed(2)), gaps };
    let heard = [];
    try {
      heard = await hear(parts.map((p) => slice(pcm, p)));
    } catch (err) {
      r.checkError = String(err.message).slice(0, 220);
    }
    r.lines = c.lines.map((l, i) => ({ shot: l.shot, text: l.text, at: parts[i] || null, heard: heard[i] ?? null, match: plain(heard[i]) === plain(l.text) }));
    report.recordings.push(r);
    save();
    console.log(`✅ ${name} ${r.seconds}s, ${r.lines.filter((l) => l.match).length}/${r.lines.length} lines word for word`);
  }
  save();
  if (!report.recordings.some((r) => r.file)) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
