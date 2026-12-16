import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEnvFile } from "./lib/env.mjs";
import {
  generateWithEdgeTTS,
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

// Energetic male + female voices for tech-3alhady (excluding ereft-en's Autonoe & Gacrux)
const TECH_MIXED_VOICES = [
  "Puck", "Fenrir", "Charon", "Orus", "Alnilam",
  "Zephyr", "Kore", "Aoede", "Leda", "Laomedeia",
];

const brandArg = process.argv.find((a) => a.startsWith("--brand="));
const brandSlug = brandArg ? brandArg.slice(8).trim() : "";
const isTechBrand = brandSlug === "tech-3alhady";

const SAMPLE = isTechBrand
  ? [
      "شركة جوجل حدثت الذكاء الاصطناعي النهاردة عشان يعمل مهامك على الموبايل لوحده.",
      "يعني تقدر تفتح تطبيق، تحجز، وتلخص ملفاتك بصوتك في ثواني.",
      "الميزة هتوصل تدريجياً لموبايلات أندرويد الجديدة الشهر الجاي.",
      "عشان تفهم التكنولوجيا بالراحة… تابع تكنولوجيا على الهادي.",
    ].join(" ")
  : [
      "عرفت إن سعر جرام الدهب عيار 21 النهاردة وصل 5757 جنيه؟",
      "والدولار بقى بـ 53 جنيه و92 قرش.",
      "يعني لو ناوي تشتري شبكة، الأحسن تستنى شوية وتتابع الأسعار.",
      "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
    ].join(" ");

const voicesArg = process.argv.find((a) => a.startsWith("--voices="));
let voices = voicesArg
  ? voicesArg.slice(9).split(",").map((v) => v.trim()).filter(Boolean)
  : isTechBrand
  ? TECH_MIXED_VOICES
  : FEMALE_VOICES;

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

for (const [edgeId, edgeLabel] of isTechBrand
  ? [["ar-EG-ShakirNeural", "98-Edge-Shakir-Male"], ["ar-EG-SalmaNeural", "99-Edge-Salma-Female"]]
  : [["ar-EG-SalmaNeural", "99-Edge-Salma"]]) {
  try {
    const tmpDir = path.join(outDir, `tmp-${edgeLabel}`);
    fs.mkdirSync(tmpDir, { recursive: true });
    const r = await generateWithEdgeTTS(text, { edgeFallbackVoice: edgeId }, tmpDir);
    finish(r.audioPath, edgeLabel);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (err) {
    console.warn(`⚠️  ${edgeLabel}: ${err.message}`);
  }
}

console.log(`\n🎧 ${done.length} sample(s) in ${outDir}`);
if (!done.length) process.exit(1);
