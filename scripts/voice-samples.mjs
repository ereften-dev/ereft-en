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

const SAMPLE = [
  "عرفت إن سعر جرام الدهب عيار 21 النهاردة وصل 5757 جنيه؟",
  "والدولار بقى بـ 53 جنيه و92 قرش.",
  "يعني لو ناوي تشتري شبكة، الأحسن تستنى شوية وتتابع الأسعار.",
  "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
].join(" ");

const voicesArg = process.argv.find((a) => a.startsWith("--voices="));
const voices = voicesArg ? voicesArg.slice(9).split(",").map((v) => v.trim()).filter(Boolean) : FEMALE_VOICES;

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

for (let i = 0; i < voices.length; i++) {
  const voice = voices[i];
  const name = `${String(i + 1).padStart(2, "0")}-${voice}`;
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
      if (!limited || attempt === 3) break;
      await sleep(65000); // free tier: wait for the per-minute limit to reset
    }
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (i < voices.length - 1) await sleep(21000); // stay under the free per-minute limit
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
