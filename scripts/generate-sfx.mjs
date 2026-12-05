import fs from "node:fs";
import path from "node:path";

/**
 * Pure Node.js procedural WAV synthesizer for studio news audio:
 *  - news-bed.wav: subtle, low-energy rhythmic newsroom pulse (royalty-free, zero copyright risk)
 *  - intro-sting.wav: crisp 0.9s breaking-news chime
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

export function generateStudioAudio(audioPublicDir, durationSec = 55) {
  const sr = 24000;

  // 1. Subtle newsroom tension pulse bed
  const bedSamples = new Float32Array(Math.ceil(durationSec * sr));
  const bpm = 112;
  const beatDur = 60 / bpm;

  for (let i = 0; i < bedSamples.length; i++) {
    const t = i / sr;
    const beatPos = (t % beatDur) / beatDur;
    const subPulse = Math.exp(-beatPos * 7.5) * Math.sin(2 * Math.PI * 55 * t) * 0.28;
    const pad =
      (Math.sin(2 * Math.PI * 110 * t) * 0.12 +
        Math.sin(2 * Math.PI * 164.81 * t) * 0.08 +
        Math.sin(2 * Math.PI * 220 * t) * 0.06) *
      (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.25 * t));
    const tickPos = (t % (beatDur / 2)) / (beatDur / 2);
    const tick = Math.exp(-tickPos * 28) * Math.sin(2 * Math.PI * 880 * t) * 0.05;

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
}
