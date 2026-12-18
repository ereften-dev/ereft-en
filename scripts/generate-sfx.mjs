import fs from "node:fs";
import path from "node:path";

/**
 * Pure Node.js procedural WAV synthesizer for studio news audio (royalty-free, zero copyright risk):
 *  - news-bed.wav: mood-aware rhythmic newsroom pulse (urgent / sports / economy / default)
 *  - intro-sting.wav: crisp 0.9s breaking-news chime
 *  - whoosh.wav: smooth 0.42s transition sweep for hook & panels
 *  - pop.wav: clean 0.22s percussive chime for number card, map pin, question card & segment rows
 *  - outro-sting.wav: warm 1.1s resolving brand outro chord
 */
function writeMonoWav(filePath, samplesFloat32, sampleRate = 24000) {
  const numSamples = samplesFloat32.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samplesFloat32[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

/** Map Arabic news category or segment type to a music mood. */
export function resolveAudioMood(categoryOrType = "", isBreaking = false) {
  if (isBreaking) return "urgent";
  const s = String(categoryOrType || "").toLowerCase();
  if (s.includes("عاجل") || s.includes("urgent") || s.includes("warning")) return "urgent";
  if (s.includes("رياض") || s.includes("league") || s.includes("fixtures") || s.includes("sport") || /كور|دوري|منتخب|محترفين|انتقالات/.test(s) || s.includes("pros") || s.includes("table")) return "sports";
  if (s.includes("اقتصاد") || s.includes("prices") || s.includes("goldalert") || s.includes("wallet") || s.includes("أسعار") || s.includes("econ")) return "economy";
  return "default";
}

const MOOD_PRESETS = {
  urgent: { bpm: 126, root: 58.27, pad: [116.54, 174.61, 233.08], tickFreq: 1046.5, tickGain: 0.065, pulseGain: 0.32 },
  sports: { bpm: 120, root: 65.41, pad: [130.81, 196.0, 261.63], tickFreq: 987.77, tickGain: 0.055, pulseGain: 0.30 },
  economy: { bpm: 100, root: 55.0, pad: [110.0, 164.81, 220.0], tickFreq: 783.99, tickGain: 0.035, pulseGain: 0.22 },
  default: { bpm: 112, root: 55.0, pad: [110.0, 164.81, 220.0], tickFreq: 880.0, tickGain: 0.05, pulseGain: 0.28 },
};

export function generateStudioAudio(audioPublicDir, durationSec = 55, mood = "default") {
  const sr = 24000;
  const preset = MOOD_PRESETS[mood] || MOOD_PRESETS.default;

  // 1. Mood-aware newsroom tension pulse bed
  const bedSamples = new Float32Array(Math.ceil(durationSec * sr));
  const beatDur = 60 / preset.bpm;

  for (let i = 0; i < bedSamples.length; i++) {
    const t = i / sr;
    const beatPos = (t % beatDur) / beatDur;
    const subPulse = Math.exp(-beatPos * 7.5) * Math.sin(2 * Math.PI * preset.root * t) * preset.pulseGain;
    const pad =
      (Math.sin(2 * Math.PI * preset.pad[0] * t) * 0.11 +
        Math.sin(2 * Math.PI * preset.pad[1] * t) * 0.08 +
        Math.sin(2 * Math.PI * preset.pad[2] * t) * 0.055) *
      (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.25 * t));
    const tickPos = (t % (beatDur / 2)) / (beatDur / 2);
    const tick = Math.exp(-tickPos * 28) * Math.sin(2 * Math.PI * preset.tickFreq * t) * preset.tickGain;

    // Gentle fade in & out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (durationSec - t) / 1.5);
    bedSamples[i] = (subPulse + pad + tick) * fadeIn * fadeOut;
  }
  writeMonoWav(path.join(audioPublicDir, "news-bed.wav"), bedSamples, sr);

  // 2. Crisp 0.9s breaking-news intro sting
  const stingDur = 0.9;
  const stingSamples = new Float32Array(Math.ceil(stingDur * sr));
  for (let i = 0; i < stingSamples.length; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 4.2);
    const tone1 = Math.sin(2 * Math.PI * 523.25 * t) * 0.35; // C5
    const tone2 = t > 0.14 ? Math.sin(2 * Math.PI * 659.25 * t) * 0.35 : 0; // E5
    const tone3 = t > 0.28 ? Math.sin(2 * Math.PI * 783.99 * t) * 0.4 : 0; // G5
    stingSamples[i] = (tone1 + tone2 + tone3) * env * 0.55;
  }
  writeMonoWav(path.join(audioPublicDir, "intro-sting.wav"), stingSamples, sr);

  // 3. Smooth 0.42s transition whoosh (low-pass filtered noise + downward sweep)
  const whooshDur = 0.42;
  const whooshSamples = new Float32Array(Math.ceil(whooshDur * sr));
  let lp = 0;
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let i = 0; i < whooshSamples.length; i++) {
    const t = i / sr;
    const p = t / whooshDur;
    const env = Math.sin(Math.PI * p) * Math.exp(-p * 1.4);
    const alpha = 0.04 + 0.16 * Math.sin(Math.PI * p);
    lp += alpha * (nextRand() - lp);
    const sweepFreq = 420 - 280 * p;
    const body = Math.sin(2 * Math.PI * sweepFreq * t) * 0.18;
    whooshSamples[i] = (lp * 0.85 + body) * env * 0.55;
  }
  writeMonoWav(path.join(audioPublicDir, "whoosh.wav"), whooshSamples, sr);

  // 4. Clean 0.22s percussive pop/chime for cards & rows
  const popDur = 0.22;
  const popSamples = new Float32Array(Math.ceil(popDur * sr));
  for (let i = 0; i < popSamples.length; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 22);
    const freq = 580 + 360 * Math.exp(-t * 35);
    const chime = Math.sin(2 * Math.PI * freq * t) * 0.5 + Math.sin(2 * Math.PI * 1174.66 * t) * 0.2;
    popSamples[i] = chime * env * 0.45;
  }
  writeMonoWav(path.join(audioPublicDir, "pop.wav"), popSamples, sr);

  // 5. Warm 1.1s resolving brand outro sting
  const outroDur = 1.1;
  const outroSamples = new Float32Array(Math.ceil(outroDur * sr));
  for (let i = 0; i < outroSamples.length; i++) {
    const t = i / sr;
    const attack = Math.min(1, t / 0.04);
    const env = attack * Math.exp(-t * 2.8);
    const n1 = Math.sin(2 * Math.PI * 392.0 * t) * 0.3; // G4
    const n2 = t > 0.12 ? Math.sin(2 * Math.PI * 523.25 * t) * 0.35 : 0; // C5
    const n3 = t > 0.24 ? Math.sin(2 * Math.PI * 659.25 * t) * 0.35 : 0; // E5
    outroSamples[i] = (n1 + n2 + n3) * env * 0.45;
  }
  writeMonoWav(path.join(audioPublicDir, "outro-sting.wav"), outroSamples, sr);
}
