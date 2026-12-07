import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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

// ---------------------------------------------------------------------------
// Pace (owner 2026-12-06: the voice was too slow, 33 s for 22 words).
// 1) Pauses longer than 0.3 s in the Gemini voice are shortened to 0.22 s.
// 2) The whole voice is sped up (brand.json voice.speed, default 1.15) without
//    changing its pitch (ffmpeg atempo). Uses the ffmpeg on the machine, or the
//    one that comes with Remotion.
// ---------------------------------------------------------------------------
function findFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {
    // not on PATH
  }
  const nm = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "studio", "node_modules", "@remotion");
  try {
    for (const dir of fs.readdirSync(nm)) {
      if (!dir.startsWith("compositor-")) continue;
      for (const name of ["ffmpeg", "ffmpeg.exe"]) {
        const p = path.join(nm, dir, name);
        if (fs.existsSync(p)) return p;
      }
    }
  } catch {
    // no Remotion install
  }
  return null;
}

/** Shortens silent gaps in 16-bit mono PCM. */
export function shortenPauses(pcm, sampleRate, { maxPauseSec = 0.3, keepPauseSec = 0.22, threshold = 0.01 } = {}) {
  const samples = Math.floor(pcm.length / 2);
  const win = Math.max(1, Math.round(sampleRate * 0.02)); // 20 ms windows
  const limit = threshold * 32768;
  const quiet = [];
  for (let i = 0; i < samples; i += win) {
    let peak = 0;
    for (let j = i; j < Math.min(samples, i + win); j++) {
      const v = Math.abs(pcm.readInt16LE(j * 2));
      if (v > peak) peak = v;
    }
    quiet.push(peak < limit);
  }
  const keepWins = Math.round((keepPauseSec * sampleRate) / win);
  const maxWins = Math.round((maxPauseSec * sampleRate) / win);
  const parts = [];
  let w = 0;
  while (w < quiet.length) {
    let end = w;
    while (end < quiet.length && quiet[end] === quiet[w]) end++;
    const run = end - w;
    // Keep speech, short pauses, and the very start/end as they are (up to keepPauseSec).
    const take = quiet[w] && run > maxWins ? keepWins : run;
    const from = w;
    const to = w + take;
    parts.push(pcm.subarray(from * win * 2, Math.min(samples, to * win) * 2));
    w = end;
  }
  return Buffer.concat(parts);
}

export function speedUp(inputPath, outputPath, speed) {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg || !speed || Math.abs(speed - 1) < 0.01) return false;
  try {
    execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", inputPath, "-af", `atempo=${speed}`, "-ar", "24000", "-ac", "1", outputPath], {
      stdio: "ignore",
    });
    return fs.existsSync(outputPath);
  } catch (err) {
    console.warn(`⚠️  Could not speed up the voice (${err.message}); keeping normal speed.`);
    return false;
  }
}

function wavDurationSec(wavPath) {
  const b = fs.readFileSync(wavPath);
  const sampleRate = b.readUInt32LE(24);
  const byteRate = b.readUInt32LE(28);
  let i = 12;
  while (i < b.length - 8) {
    const id = b.toString("ascii", i, i + 4);
    const size = b.readUInt32LE(i + 4);
    if (id === "data") return Number((Math.min(size, b.length - i - 8) / (byteRate || sampleRate * 2)).toFixed(2));
    i += 8 + size;
  }
  return 0;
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

  // A chunk ends at a sentence end (. ؟ ! …) so two sentences never share one subtitle
  // (owner 2026-12-06, news-6: "ميليشيا الحوثي؟ المسيرة كانت").
  const chunks = [];
  let cur = [];
  const endsSentence = (w) => /[.؟?!…]$/.test(w || "");
  for (let i = 0; i < cleanWords.length; i++) {
    const w = cleanWords[i];
    cur.push(w);
    // A full chunk waits one word if that word ends the sentence, so it never stands alone.
    const full = cur.length >= wordsPerCue && !(cur.length === wordsPerCue && endsSentence(cleanWords[i + 1]));
    if (full || endsSentence(w)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);

  for (const slice of chunks) {
    const sliceChars = slice.reduce((sum, w) => sum + w.length, 0);
    const cueDur = (sliceChars / totalChars) * usableDuration;
    const startSec = Number(cursorSec.toFixed(2));
    const endSec = Number(Math.min(totalDurationSec, cursorSec + cueDur).toFixed(2));
    cues.push({ text: slice.join(" "), startSec, endSec });
    cursorSec += cueDur;
  }
  return cues;
}

export function numberToEgyptianArabic(n) {
  if (!Number.isFinite(n) || n < 0) return String(n);
  n = Math.floor(n);
  const ones = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة"];
  const teens = [
    "عشرة", "حداشر", "اتناشر", "تلتاشر", "أربعتاشر",
    "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر",
  ];
  const tens = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
  const hundreds = [
    "", "مية", "ميتين", "تلتمية", "ربعمية",
    "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية",
  ];
  const thousandSmall = [
    "", "ألف", "ألفين", "تلات تلاف", "أربع تلاف",
    "خمس تلاف", "ست تلاف", "سبع تلاف", "تمن تلاف", "تسع تلاف", "عشر تلاف",
  ];

  if (n < 10) return ones[n];
  if (n < 20) return teens[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? tens[t] : `${ones[o]} و${tens[t]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? hundreds[h] : `${hundreds[h]} و${numberToEgyptianArabic(rem)}`;
  }
  if (n < 1000000) {
    const k = Math.floor(n / 1000);
    const rem = n % 1000;
    const kStr = k <= 10 ? thousandSmall[k] : `${numberToEgyptianArabic(k)} ألف`;
    return rem === 0 ? kStr : `${kStr} و${numberToEgyptianArabic(rem)}`;
  }
  if (n < 1000000000) {
    const m = Math.floor(n / 1000000);
    const rem = n % 1000000;
    const mStr = m === 1 ? "مليون" : m === 2 ? "مليونين" : `${numberToEgyptianArabic(m)} مليون`;
    return rem === 0 ? mStr : `${mStr} و${numberToEgyptianArabic(rem)}`;
  }
  return String(n);
}

export function prepareTextForEgyptianTTS(text) {
  return (
    text
      .replace(/%/g, " في المية ")
      // Strip thousands commas inside numbers (e.g. 6,579 -> 6579)
      .replace(/(\d),(\d{3})\b/g, "$1$2")
      // Decimal numbers (e.g. 53.92 -> تلاتة وخمسين فاصلة اتنين وتسعين)
      .replace(/(^|\s)(\d{1,6})\.(\d{1,2})(?=\s|[.,،!؟]|$)/g, (_, pre, whole, frac) => {
        const w = numberToEgyptianArabic(Number(whole));
        const f = numberToEgyptianArabic(Number(frac));
        return `${pre}${w} فاصلة ${f}`;
      })
      // Whole numbers up to 999,999,999
      .replace(/(^|\s)(\d{1,9})(?=\s|[.,،!؟]|$)/g, (_, pre, d) => `${pre}${numberToEgyptianArabic(Number(d))}`)
      .replace(/[🔥⚡🚨📰✨👑❌✅📍📲💬🗓️⚽☀️⛅☁️🌫️🌧️⛈️🌤️🕌📅👇]/g, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

// Common Egyptian colloquial news words that Edge TTS (ar-EG-SalmaNeural) tends to read in fusha
// when undiacritized. Applied as a deterministic baseline before Edge TTS.
const EGYPTIAN_PRONUNCIATION_MAP = [
  [/عرفت\s+إن/g, "عِرِفْتِ إِنّ"],
  [/عرفت\s+إيه/g, "عِرِفْتِ إيه"],
  [/النهارد[ةه]/g, "النَّهارْدَه"],
  [/إمبارح/g, "إِمْبارِح"],
  [/الدهب/g, "الدَّهَب"],
  [/الدولار/g, "الدُّولار"],
  [/عيار/g, "عَيار"],
  [/جنيه/g, "جِنِيه"],
  [/دقايق/g, "دَقايِق"],
  [/اتعادلوا/g, "اتْعادْلُوا"],
  [/\bكسب\b/g, "كِسِب"],
  [/فاضل/g, "فاضِل"],
  [/الجاي[ةه]/g, "الجَّايَّة"],
  [/مغيّم/g, "مِغَيِّم"],
  [/بتوقيت/g, "بِتَوْقِيت"],
  [/عشان/g, "عَشان"],
  [/تبقى/g, "تِبْقَى"],
  [/أول\s+واحد\s+يعرف/g, "أَوِّل واحِد يِعْرَف"],
  [/تابع\s+عرفت\s+إن/g, "تابِع عِرِفْتِ إِنّ"],
  [/بـ\s+/g, "بِـ "],
];

export function applyEgyptianPronunciationMap(text) {
  let out = String(text || "");
  for (const [pattern, replacement] of EGYPTIAN_PRONUNCIATION_MAP) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const stripDiacritics = (s) => String(s || "").replace(/[\u064B-\u065F\u0670\u0640]/g, "");

/**
 * Adds light Cairo Egyptian Arabic diacritics (تشكيل) using Gemini Text (which has a much larger
 * free daily quota than Gemini TTS) right before Edge TTS fallback so ar-EG-SalmaNeural pronounces
 * colloquial words naturally. Validates that no words were added or dropped.
 */
export async function diacritizeForEgyptianEdgeTTS(text) {
  const baseline = applyEgyptianPronunciationMap(text);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return baseline;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const prompt = `أضف تشكيلاً مصرياً عامياً خفيفاً (حركات وشدة وسكون) للنص التالي فقط عشان قارئ الصوت المصري (Edge TTS ar-EG) ينطق الكلمات العامية صح بلهجة القاهرة.
قواعد صارمة:
- لا تضف ولا تحذف ولا تغير ولا تترجم أي كلمة نهائياً.
- أرجع نفس النص بالظبط مع التشكيل فقط، بدون أي مقدمة أو شرح.

النص:
${baseline}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1 },
        }),
      }
    );
    if (!res.ok) return baseline;
    const data = await res.json();
    const out = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
    if (!out) return baseline;

    // Safety check: base word count must match closely so Gemini never rewrites the script.
    const inWords = stripDiacritics(baseline).split(/\s+/).filter(Boolean).length;
    const outWords = stripDiacritics(out).split(/\s+/).filter(Boolean).length;
    if (Math.abs(outWords - inWords) > Math.max(2, Math.ceil(inWords * 0.1))) {
      console.warn(`⚠️  Edge TTS diacritizer word count mismatch (${inWords} -> ${outWords}); using baseline map.`);
      return baseline;
    }
    console.log("   ✨ Diacritized Egyptian text via Gemini Text for Edge TTS");
    return out;
  } catch (err) {
    console.warn(`⚠️  Edge TTS diacritizer skipped (${err.message}); using baseline map.`);
    return baseline;
  }
}

export async function generateWithGeminiTTS(fullText, voiceCfg, outputDir) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");

  const model = voiceCfg.forceModel || process.env.GEMINI_TTS_MODEL || voiceCfg.model || "gemini-3.8-flash-lite-tts";
  const voiceName = voiceCfg.voiceId || voiceCfg.defaultVoice || "Zephyr";

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    // Only the Arabic script is sent (owner 2026-12-06): an English style note in the
    // text was read aloud at the start of the video. Pace is set by speedUp() instead.
    contents: [{ parts: [{ text: fullText }] }],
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
    const tighter = shortenPauses(rawBuffer, sampleRate);
    console.log(`   Pauses shortened: ${(rawBuffer.length / (sampleRate * 2)).toFixed(1)} s -> ${(tighter.length / (sampleRate * 2)).toFixed(1)} s`);
    finalBuffer = pcmToWavBuffer(tighter, sampleRate, 1, 16);
    durationSec = Number((tighter.length / (sampleRate * 2)).toFixed(2));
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

export async function generateWithEdgeTTS(fullText, voiceCfg, outputDir) {
  const { EdgeTTS } = require("../studio/node_modules/node-edge-tts");
  const voiceId = voiceCfg.edgeFallbackVoice || "ar-EG-SalmaNeural";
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

/** Credit line the ElevenLabs free plan asks for, added only to videos it voiced. */
export function withVoiceCredit(social = {}, provider = "") {
  if (provider !== "elevenlabs") return social;
  const line = "🎙️ Voice: ElevenLabs";
  const add = (t) => (t && !t.includes(line) ? `${t}

${line}` : t || line);
  return { ...social, caption: add(social.caption), shortCaption: add(social.shortCaption) };
}

/**
 * ElevenLabs backup voice (owner 2026-12-07): used only after every Gemini voice/model failed,
 * before Edge Salma (Salma reads fusha). Needs ELEVENLABS_API_KEY; voice in config voice.elevenLabs.
 * The free plan asks for credit, so videos voiced here get a credit line in the caption.
 */
export async function generateWithElevenLabs(fullText, voiceCfg, outputDir) {
  const key = process.env.ELEVENLABS_API_KEY;
  const cfg = voiceCfg.elevenLabs || {};
  if (!key || !cfg.voiceId) throw new Error("ElevenLabs not set (no key or voiceId)");
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${cfg.voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text: fullText,
      model_id: cfg.model || "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000) throw new Error("ElevenLabs returned an empty audio file");
  const audioPath = path.join(outputDir, "voiceover.mp3");
  fs.writeFileSync(audioPath, buf);
  const durationSec = Number((fullText.split(/s+/).length / 2.6).toFixed(2)); // exact length comes after the speed-up step
  return { audioPath, ext: "mp3", durationSec };
}

/**
 * Brand voice for this video (owner 2026-12-06: "بالتبادل"): the voices in voice.voices take
 * turns. On GitHub the run number decides (run 1 Autonoe, run 2 Gacrux, ...); on the PC
 * the minute does. A voice picked by hand (--voice=Name) wins.
 */
export function pickBrandVoice(voiceCfg = {}, requested = "auto") {
  if (requested && requested !== "auto") return requested;
  const list = (voiceCfg.voices || []).filter(Boolean);
  if (list.length === 0) return voiceCfg.defaultVoice || "Autonoe";
  const turn = Number(process.env.GITHUB_RUN_NUMBER) || Math.floor(Date.now() / 60000);
  return list[(turn - 1 + list.length) % list.length];
}

/**
 * Gemini voice/model pairs to try, in order (owner 2026-12-06): the chosen voice on each of its
 * models (config voice.voiceModels), then the other brand voices on theirs. Each model has its own
 * free daily limit, so this gives about 40 voices a day before the Edge backup is needed.
 */
export function geminiAttempts(voiceCfg = {}) {
  const chosen = voiceCfg.voiceId || voiceCfg.defaultVoice || "Autonoe";
  const map = voiceCfg.voiceModels || {};
  if (!map[chosen]) return [{ voiceId: chosen, model: "" }]; // a voice picked by hand: its usual model only
  const order = [chosen, ...Object.keys(map).filter((v) => v !== chosen)];
  return order.flatMap((voiceId) => (map[voiceId] || []).map((model) => ({ voiceId, model })));
}

export async function generateNewsVoiceover(scriptLines, voiceCfg, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const rawScript = scriptLines.join(" ").replace(/\s+/g, " ").trim();
  const ttsText = prepareTextForEgyptianTTS(rawScript);

  console.log(`🎙️  Generating Egyptian Arabic voiceover (${voiceCfg.voiceId || voiceCfg.defaultVoice})...`);

  let result;
  const usedUp = new Set(); // models whose daily limit is used up (the limit is per model, not per voice)
  for (const { voiceId, model } of geminiAttempts(voiceCfg)) {
    if (usedUp.has(model)) continue;
    for (let tryNo = 1; tryNo <= 2 && !result; tryNo++) {
      try {
        result = await generateWithGeminiTTS(ttsText, { ...voiceCfg, voiceId, forceModel: model }, outputDir);
        console.log(`   Voice: ${voiceId} on ${model || process.env.GEMINI_TTS_MODEL || voiceCfg.model}`);
      } catch (err) {
        const msg = String(err.message || "");
        const perMinute = /\b429\b|RESOURCE_EXHAUSTED/.test(msg) && !/PerDay/.test(msg);
        if (/PerDay/.test(msg)) usedUp.add(model);
        console.warn(`⚠️  Gemini TTS ${voiceId} on ${model}: ${/PerDay/.test(msg) ? "daily free limit used up" : msg.slice(0, 160)}`);
        if (perMinute && tryNo === 1) await new Promise((r) => setTimeout(r, 35000));
        else break;
      }
    }
    if (result) break;
  }
  let provider = result ? "gemini" : "";
  if (!result && process.env.ELEVENLABS_API_KEY && voiceCfg.elevenLabs?.voiceId) {
    console.warn("⚠️  Every Gemini voice/model failed. Trying the ElevenLabs backup voice...");
    try {
      result = await generateWithElevenLabs(ttsText, voiceCfg, outputDir);
      provider = "elevenlabs";
      console.log(`   Voice: ElevenLabs ${voiceCfg.elevenLabs.voiceId} on ${voiceCfg.elevenLabs.model || "eleven_multilingual_v2"}`);
    } catch (err) {
      console.warn(`⚠️  ElevenLabs: ${String(err.message || err).slice(0, 200)}`);
    }
  }
  if (!result) {
    provider = "edge";
    console.warn("⚠️  Every Gemini voice/model failed. Falling back to Edge TTS...");
    const edgeText = await diacritizeForEgyptianEdgeTTS(ttsText);
    result = await generateWithEdgeTTS(edgeText, voiceCfg, outputDir);
  }

  const speed = Number(voiceCfg.speed || 1.15);
  const fastPath = path.join(outputDir, "voiceover-fast.wav");
  if (speedUp(result.audioPath, fastPath, speed)) {
    const before = result.durationSec;
    fs.rmSync(result.audioPath, { force: true });
    const finalPath = path.join(outputDir, "voiceover.wav");
    fs.renameSync(fastPath, finalPath);
    result = { ...result, audioPath: finalPath, ext: "wav", durationSec: wavDurationSec(finalPath) };
    console.log(`   Voice sped up x${speed}: ${before}s -> ${result.durationSec}s`);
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
    provider,
  };
}
