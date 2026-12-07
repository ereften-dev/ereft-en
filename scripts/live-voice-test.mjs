import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEnvFile } from "./lib/env.mjs";
import { prepareTextForEgyptianTTS } from "./generate-voiceover.mjs";

/**
 * Test only (owner 2026-12-07): can Gemini's Live voice models (same key, their own free limit)
 * be a backup voice after the TTS models and before Edge Salma?
 * Finds every model with bidiGenerateContent, asks each to read the same Egyptian text with
 * Autonoe and Gacrux, and saves outputs/voice-samples/live-<model>-<voice>.wav. Nothing is published.
 *   node scripts/live-voice-test.mjs
 */

loadEnvFile();
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("GEMINI_API_KEY missing");

const SAMPLE = [
  "عرفت إن سعر جرام الدهب عيار 21 النهاردة وصل 5757 جنيه؟",
  "والدولار بقى بـ 53 جنيه و92 قرش.",
  "يعني لو ناوي تشتري شبكة، الأحسن تستنى شوية وتتابع الأسعار.",
  "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
].join(" ");
const text = prepareTextForEgyptianTTS(SAMPLE);

const SYSTEM = [
  "انتي مذيعة أخبار مصرية بتتكلمي عامية مصرية طبيعية وبحماس خفيف.",
  "كل اللي هيتبعتلك نص مكتوب، ومهمتك تقريه بصوت عالي زي ما هو بالظبط، كلمة كلمة.",
  "متزوديش ولا كلمة، ومتشيليش ولا كلمة، ومتردّيش عليه ومتعلقيش، ومتقوليش أي حاجة قبله ولا بعده.",
].join(" ");

const outDir = path.join(ROOT, "outputs", "voice-samples");
fs.mkdirSync(outDir, { recursive: true });

function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function liveSay(model, voice) {
  return new Promise((resolve, reject) => {
    const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(KEY)}`;
    const ws = new WebSocket(url);
    const chunks = [];
    let transcript = "";
    const timer = setTimeout(() => { ws.close(); reject(new Error("timeout 90s")); }, 90000);
    ws.onopen = () => ws.send(JSON.stringify({
      setup: {
        model: `models/${model}`,
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
        },
        systemInstruction: { parts: [{ text: SYSTEM }] },
        outputAudioTranscription: {},
      },
    }));
    ws.onmessage = async (ev) => {
      const raw = typeof ev.data === "string" ? ev.data : Buffer.from(await ev.data.arrayBuffer?.() ?? ev.data).toString("utf8");
      const msg = JSON.parse(raw);
      if (msg.setupComplete) {
        ws.send(JSON.stringify({ clientContent: { turns: [{ role: "user", parts: [{ text }] }], turnComplete: true } }));
        return;
      }
      const sc = msg.serverContent;
      if (sc?.outputTranscription?.text) transcript += sc.outputTranscription.text;
      for (const p of sc?.modelTurn?.parts || []) if (p.inlineData?.data) chunks.push(Buffer.from(p.inlineData.data, "base64"));
      if (sc?.turnComplete) { clearTimeout(timer); ws.close(); resolve({ pcm: Buffer.concat(chunks), transcript }); }
    };
    ws.onerror = (e) => { clearTimeout(timer); reject(new Error(`socket error: ${e.message || "unknown"}`)); };
    ws.onclose = (e) => { clearTimeout(timer); if (e.code !== 1000 && e.code !== 1005) reject(new Error(`closed ${e.code}: ${String(e.reason).slice(0, 300)}`)); };
  });
}

const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(KEY)}`);
const models = ((await res.json()).models || [])
  .filter((m) => (m.supportedGenerationMethods || []).includes("bidiGenerateContent"))
  .map((m) => m.name.replace(/^models\//, ""));
console.log(`🎛️  Live models: ${models.join(", ") || "none"}`);

let saved = 0;
for (const model of models) {
  for (const voice of ["Autonoe", "Gacrux"]) {
    const t0 = Date.now();
    try {
      const { pcm, transcript } = await liveSay(model, voice);
      if (pcm.length < 4800) throw new Error("no audio came back");
      const name = `live-${model}-${voice}.wav`;
      fs.writeFileSync(path.join(outDir, name), wav(pcm));
      saved++;
      console.log(`✅ ${name}: ${(pcm.length / 48000).toFixed(1)}s audio in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      console.log(`   said: ${transcript.slice(0, 300)}`);
    } catch (err) {
      console.warn(`⚠️  ${model} ${voice}: ${String(err.message).slice(0, 300)}`);
    }
    await new Promise((r) => setTimeout(r, 4000));
  }
}
console.log(`\n🎧 ${saved} Live sample(s) in ${outDir}`);
if (!saved) process.exit(1);
