import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEnvFile } from "./lib/env.mjs";
import {
  generateWithEdgeTTS,
  generateWithElevenLabs,
  generateWithGeminiTTS,
  prepareTextForEgyptianTTS,
  speedUp,
} from "./generate-voiceover.mjs";

/**
 * Voice samples (owner 2026-12-06): "عايز كذا voice over لصوت بنت بتتكلم مصري عامية عشان اختار منهم".
 * Records the same Egyptian sentence with each female Gemini voice (same speed-up as the videos)
 * plus the Edge backup voice, so the owner can listen and pick one.
 *   node scripts/voice-samples.mjs [--voices=Zephyr,Kore,...]
 * Output: outputs/voice-samples/<n>-<voice>.wav. Nothing is published.
 */

loadEnvFile();

const FEMALE_VOICES = [
  "Zephyr", "Kore", "Leda", "Aoede", "Callirrhoe", "Autonoe", "Despina",
  "Erinome", "Laomedeia", "Achernar", "Gacrux", "Pulcherrima", "Vindemiatrix", "Sulafat",
];

const SAMPLE = [
  "عرفت إن سعر جرام الدهب عيار 21 النهاردة وصل 5757 جنيه؟",
  "والدولار بقى بـ 53 جنيه و92 قرش.",
  "يعني لو ناوي تشتري شبكة، الأحسن تستنى شوية وتتابع الأسعار.",
  "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
].join(" ");

const voicesArg = process.argv.find((a) => a.startsWith("--voices="));
let voices = voicesArg ? voicesArg.slice(9).split(",").map((v) => v.trim()).filter(Boolean) : FEMALE_VOICES;

// --models=auto (or a comma list): the same voices on every Gemini voice model. Owner 2026-12-06:
// each model has its own free limit (10 voices a day), so 2-3 models with the same voices give 20-30 a day.
const modelsArg = process.argv.find((a) => a.startsWith("--models="));
let models = [process.env.GEMINI_TTS_MODEL || ""];
if (modelsArg) {
  const want = modelsArg.slice(9).trim();
  if (want === "auto") {
    const key = encodeURIComponent(process.env.GEMINI_API_KEY || "");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${key}`);
    const list = (await res.json()).models || [];
    models = list.map((m) => String(m.name).replace(/^models\//, "")).filter((n) => /tts/i.test(n));
  } else {
    models = want.split(",").map((m) => m.trim()).filter(Boolean);
  }
  console.log(`🎛️  Voice models: ${models.join(", ")}`);
  if (!voicesArg) voices = ["Autonoe", "Gacrux"];
}
// --models=elevenlabs (owner 2026-12-07): also records the ElevenLabs backup voice (alone, it records only that one).
const wantEleven = models.includes("elevenlabs");
models = models.filter((m) => m !== "elevenlabs");
const jobs = models.flatMap((model) => voices.map((voice) => ({ model, voice })));
const skipModels = new Set();

const outDir = path.join(ROOT, "outputs", "voice-samples");
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = prepareTextForEgyptianTTS(SAMPLE);
const done = [];

function finish(rawPath, name) {
  const finalPath = path.join(outDir, `${name}.wav`);
  if (!speedUp(rawPath, finalPath, 1.15)) fs.copyFileSync(rawPath, finalPath.replace(/\.wav$/, path.extname(rawPath)));
  fs.rmSync(rawPath, { force: true });
  done.push(name);
  console.log(`✅ ${name}`);
}

for (let i = 0; i < jobs.length; i++) {
  const { model, voice } = jobs[i];
  if (skipModels.has(model)) continue;
  if (model) process.env.GEMINI_TTS_MODEL = model;
  const name = `${String(i + 1).padStart(2, "0")}-${modelsArg ? `${model}-` : ""}${voice}`;
  const tmpDir = path.join(outDir, `tmp-${voice}`);
  fs.mkdirSync(tmpDir, { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await generateWithGeminiTTS(text, { voiceId: voice }, tmpDir);
      finish(r.audioPath, name);
      break;
    } catch (err) {
      const limited = /\b429\b|RESOURCE_EXHAUSTED/.test(err.message);
      console.warn(`⚠️  ${voice} try ${attempt}: ${err.message.slice(0, 200)}`);
      if (/PerDay/.test(err.message)) {
        skipModels.add(model); // daily limit used up: no point waiting
        console.warn(`   ↳ ${model}: daily limit used up today, skipped`);
        break;
      }
      if (!limited || attempt === 3) break;
      await sleep(65000); // free tier: wait for the per-minute limit to reset
    }
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (i < jobs.length - 1) await sleep(21000); // stay under the free per-minute limit
}

if (wantEleven) {
  try {
    const brand = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "brand.json"), "utf8"));
    const tmpDir = path.join(outDir, "tmp-eleven");
    fs.mkdirSync(tmpDir, { recursive: true });
    const r = await generateWithElevenLabs(text, brand.voice || {}, tmpDir);
    finish(r.audioPath, "98-ElevenLabs");
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    console.warn(`⚠️  ElevenLabs: ${err.message}`);
  }
}

try {
  const tmpDir = path.join(outDir, "tmp-edge");
  fs.mkdirSync(tmpDir, { recursive: true });
  const r = await generateWithEdgeTTS(text, { edgeFallbackVoice: "ar-EG-SalmaNeural" }, tmpDir);
  finish(r.audioPath, "99-Edge-Salma");
  fs.rmSync(tmpDir, { recursive: true, force: true });
} catch (err) {
  console.warn(`⚠️  Edge Salma: ${err.message}`);
}

console.log(`\n🎧 ${done.length} sample(s) in ${outDir}`);
if (!done.length) process.exit(1);
