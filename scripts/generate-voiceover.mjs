import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function pcmToWavBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function buildCaptionsFromTextAndDuration(fullText, totalDurationSec, wordsPerCue = 4) {
  const cleanWords = fullText
    .replace(/\.\.\./g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleanWords.length === 0 || totalDurationSec <= 0) return [];

  const totalChars = cleanWords.reduce((sum, w) => sum + w.length, 0) || 1;
  const cues = [];
  let cursorSec = 0.12;
  const usableDuration = Math.max(1, totalDurationSec - 0.24);

  for (let i = 0; i < cleanWords.length; i += wordsPerCue) {
    const slice = cleanWords.slice(i, i + wordsPerCue);
    const sliceChars = slice.reduce((sum, w) => sum + w.length, 0);
    const cueDur = (sliceChars / totalChars) * usableDuration;
    const startSec = Number(cursorSec.toFixed(2));
    const endSec = Number(Math.min(totalDurationSec, cursorSec + cueDur).toFixed(2));
    cues.push({ text: slice.join(" "), startSec, endSec });
    cursorSec += cueDur;
  }
  return cues;
}

function numberToEgyptianArabic(n) {
  const ones = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة"];
  const teens = [
    "عشرة", "حداشر", "اتناشر", "تلتاشر", "أربعتاشر",
    "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر",
  ];
  const tens = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
  if (n < 10) return ones[n];
  if (n < 20) return teens[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? tens[t] : `${ones[o]} و${tens[t]}`;
  }
  if (n === 100) return "مية";
  return String(n);
}

function prepareTextForEgyptianTTS(text) {
  return text
    .replace(/%/g, " في المية ")
    .replace(/(^|\s)(\d{1,2})(?=\s|[.,،!؟]|$)/g, (_, pre, d) => `${pre}${numberToEgyptianArabic(Number(d))}`)
    .replace(/[🔥⚡🚨📰✨👑❌✅📍📲💬]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function generateWithGeminiTTS(fullText, voiceCfg, outputDir) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");

  const model = process.env.GEMINI_TTS_MODEL || voiceCfg.model || "gemini-2.5-flash-preview-tts";
  const voiceName = voiceCfg.voiceId || voiceCfg.defaultVoice || "Zephyr";
  const styleInstructions =
    voiceCfg.styleInstructions ||
    "Read aloud in energetic, natural Cairo Egyptian Arabic like a smart short-form news explainer.";

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    contents: [{ parts: [{ text: `${styleInstructions}\n\n${fullText}` }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini TTS API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    throw new Error(`Gemini TTS returned no audio data.`);
  }

  const mimeType = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
  const rawBuffer = Buffer.from(part.inlineData.data, "base64");
  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;

  let finalBuffer = rawBuffer;
  let ext = "wav";
  let durationSec = 0;

  if (/pcm|L16/i.test(mimeType)) {
    finalBuffer = pcmToWavBuffer(rawBuffer, sampleRate, 1, 16);
    durationSec = Number((rawBuffer.length / (sampleRate * 2)).toFixed(2));
  } else if (/wav/i.test(mimeType)) {
    durationSec = Number(((rawBuffer.length - 44) / (sampleRate * 2)).toFixed(2));
  } else {
    ext = "mp3";
    durationSec = Number((fullText.split(/\s+/).length / 2.6).toFixed(2));
  }

  const audioPath = path.join(outputDir, `voiceover.${ext}`);
  fs.writeFileSync(audioPath, finalBuffer);
  return { audioPath, ext, durationSec };
}

async function generateWithEdgeTTS(fullText, voiceCfg, outputDir) {
  const { EdgeTTS } = require("../studio/node_modules/node-edge-tts");
  const voiceId = voiceCfg.edgeFallbackVoice || "ar-EG-ShakirNeural";
  const audioPath = path.join(outputDir, "voiceover.mp3");
  const tts = new EdgeTTS({
    voice: voiceId,
    lang: "ar-EG",
    rate: "+8%",
    pitch: "+0Hz",
    saveSubtitles: true,
    timeout: 30000,
  });

  await tts.ttsPromise(fullText, audioPath);

  const rawSubPath = `${audioPath}.json`;
  let durationSec = Number((fullText.split(/\s+/).length / 2.6).toFixed(2));
  if (fs.existsSync(rawSubPath)) {
    const timings = JSON.parse(fs.readFileSync(rawSubPath, "utf8"));
    if (Array.isArray(timings) && timings.length > 0) {
      durationSec = Number((timings[timings.length - 1].end / 1000).toFixed(2));
    }
    fs.unlinkSync(rawSubPath);
  }
  return { audioPath, ext: "mp3", durationSec };
}

export async function generateNewsVoiceover(scriptLines, voiceCfg, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const rawScript = scriptLines.join(" ").replace(/\s+/g, " ").trim();
  const ttsText = prepareTextForEgyptianTTS(rawScript);

  console.log(`🎙️  Generating Egyptian Arabic voiceover (${voiceCfg.voiceId || voiceCfg.defaultVoice})...`);

  let result;
  try {
    result = await generateWithGeminiTTS(ttsText, voiceCfg, outputDir);
  } catch (err) {
    console.warn(`⚠️  Gemini TTS failed (${err.message}). Falling back to Edge TTS...`);
    result = await generateWithEdgeTTS(ttsText, voiceCfg, outputDir);
  }

  const captions = buildCaptionsFromTextAndDuration(rawScript, result.durationSec, 4);
  const captionsPath = path.join(outputDir, "captions.json");
  fs.writeFileSync(captionsPath, JSON.stringify(captions, null, 2), "utf8");

  console.log(`✅ Voiceover ready (~${result.durationSec}s, ${captions.length} caption cues) -> ${result.audioPath}`);
  return {
    audioPath: result.audioPath,
    audioFilename: path.basename(result.audioPath),
    captions,
    durationSec: result.durationSec,
  };
}
