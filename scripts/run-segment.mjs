import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson } from "./lib/env.mjs";
import { generateNewsVoiceover, pickBrandVoice, withVoiceCredit } from "./generate-voiceover.mjs";
import { generateStudioAudio, resolveAudioMood } from "./generate-sfx.mjs";
import {
  buildFixturesSegment,
  buildLeagueSegment,
  buildPricesSegment,
  buildTop5Segment,
  buildWeatherSegment,
  buildWeeklySegment,
  cairoDateLabel,
} from "./segments.mjs";
import {
  buildCurrenciesSegment,
  buildFuelSegment,
  buildOnThisDaySegment,
  buildPrayerSegment,
  buildSeasonsSegment,
  buildTrendsSegment,
} from "./segments-extra.mjs";
import {
  buildDifferenceSegment,
  buildGoldAlertSegment,
  buildNumbersSegment,
  buildProsSegment,
  buildQuizSegment,
  buildTableSegment,
  buildWalletSegment,
  buildWarningSegment,
} from "./segments-more.mjs";

/**
 * Daily fixed segments (owner 2026-12-06), one video each:
 *   node scripts/run-segment.mjs --type=prices   gold and dollar (morning)
 *   node scripts/run-segment.mjs --type=league   Egyptian league results (night)
 *   node scripts/run-segment.mjs --type=top5     "أهم 5 أخبار النهاردة" (end of day)
 *   also: weather, fixtures, weekly, currencies, prayer, trends, onthisday, fuel, seasons,
 *         quiz, pros, goldalert, warning, wallet, numbers, table, difference (scripts/segments-more.mjs)
 * Options: --date=YYYY-MM-DD (league only), --voice=Name, --dry-run (no render).
 * Output: outputs/<segment-...>/reel-9x16.mp4 + social-copy.md/json + segment-job.json.
 * Nothing is published here.
 */

loadEnvFile();

function parseArgs(argv) {
  const args = { type: "", date: "", voice: "auto", concurrency: "2", dryRun: false, silent: false };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--type=")) args.type = arg.slice(7);
    else if (arg.startsWith("--date=")) args.date = arg.slice(7);
    else if (arg.startsWith("--voice=")) args.voice = arg.slice(8);
    else if (arg.startsWith("--concurrency=")) args.concurrency = arg.slice(14);
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--silent") args.silent = true;
  }
  return args;
}

/**
 * Row i is read by scriptLines[i + 1]; it appears when that line starts.
 * Rows with no spoken line (the world ounce price) appear 0.8 s after the row before.
 */
function rowStartTimes(scriptLines, rowCount, durationSec) {
  const counts = scriptLines.map((l) => l.split(/\s+/).filter(Boolean).length);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const spokenRows = Math.max(0, scriptLines.length - 2); // minus opener and call to action
  const starts = [];
  let before = counts[0];
  for (let i = 0; i < rowCount; i++) {
    if (i >= spokenRows && i > 0) {
      starts.push(Number((starts[i - 1] + 0.8).toFixed(2)));
      continue;
    }
    starts.push(Number(((before / total) * durationSec).toFixed(2)));
    before += counts[i + 1] || 0;
  }
  return starts;
}

async function main() {
  const args = parseArgs(process.argv);
  const builders = {
    prices: () => buildPricesSegment(),
    weather: () => buildWeatherSegment(),
    fixtures: () => buildFixturesSegment(args.date || undefined),
    league: () => buildLeagueSegment(args.date || undefined),
    top5: () => buildTop5Segment(),
    weekly: () => buildWeeklySegment(),
    currencies: () => buildCurrenciesSegment(),
    prayer: () => buildPrayerSegment(),
    trends: () => buildTrendsSegment(),
    onthisday: () => buildOnThisDaySegment(),
    fuel: () => buildFuelSegment(),
    seasons: () => buildSeasonsSegment(),
    quiz: () => buildQuizSegment(),
    pros: () => buildProsSegment(),
    goldalert: () => buildGoldAlertSegment(),
    warning: () => buildWarningSegment(),
    wallet: () => buildWalletSegment(),
    numbers: () => buildNumbersSegment(),
    table: () => buildTableSegment(),
    difference: () => buildDifferenceSegment(),
  };
  if (!builders[args.type]) {
    throw new Error(`Unknown --type "${args.type}". Use one of: ${Object.keys(builders).join(", ")}.`);
  }

  const brand = readJson(path.join(ROOT, "config", "brand.json"));
  const segment = await builders[args.type]();
  if (!segment) {
    console.log("ℹ️  Nothing to make for this segment now. Exiting cleanly.");
    return;
  }

  const jobId = `segment-${args.type}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });
  console.log(`\n📅 Segment "${segment.title}" with ${segment.rows.length} row(s)`);

  // Silent segments (owner 2026-12-07, idea 2): text on screen + music, no voice. Saves the free daily voice limit.
  const silent = args.silent || (readJson(path.join(ROOT, "config", "segments.json"), {}).silentSegments || []).includes(args.type);
  const audioPublicDir = path.join(ROOT, "studio", "public", "audio");
  fs.rmSync(audioPublicDir, { recursive: true, force: true });
  fs.mkdirSync(audioPublicDir, { recursive: true });

  let voice = "none (silent)";
  let voiceResult;
  let silentStarts = null;
  if (silent) {
    // Reading pace: each row stays alone long enough to read it, then a hold at the end to think / comment.
    const fpsGuess = brand.video?.fps || 30;
    let t = 22 / fpsGuess + 1.6; // after the intro, time to read the title
    silentStarts = segment.rows.map((r) => {
      const start = t;
      const words = String(r.text || r.label || "").split(/\s+/).length + (r.valueText ? 2 : 0) + (r.home ? 3 : 0);
      t += Math.min(3.6, 1.3 + words * 0.28);
      return Number(start.toFixed(2));
    });
    const hold = args.type === "quiz" ? 6 : 3;
    voiceResult = { audioPath: null, audioFilename: null, captions: [], durationSec: Number((t + hold).toFixed(2)) };
    console.log(`🔇 Silent segment: text + music, ${voiceResult.durationSec}s before the outro.`);
  } else {
    // Same brand voices as the news videos, taking turns.
    voice = pickBrandVoice(brand.voice, args.voice);
    voiceResult = await generateNewsVoiceover(segment.scriptLines, { ...(brand.voice || {}), voiceId: voice }, outputDir);
    fs.copyFileSync(voiceResult.audioPath, path.join(audioPublicDir, voiceResult.audioFilename));
    segment.social = withVoiceCredit(segment.social, voiceResult.provider);
  }

  const fps = brand.video?.fps || 30;
  const outroSec = brand.video?.outroSec || 2.4;
  // Never cut the voice: the video is as long as the voice.
  const totalSec = Math.max(brand.video?.minDurationSec || 12, voiceResult.durationSec + outroSec + 0.6);
  if (totalSec > (brand.video?.maxDurationSec || 60)) {
    console.warn(`⚠️  Segment is ${totalSec.toFixed(1)} s, longer than the ${brand.video?.maxDurationSec || 60} s target (voice not cut).`);
  }
  generateStudioAudio(audioPublicDir, totalSec + 3, resolveAudioMood(args.type));

  const starts = silentStarts || rowStartTimes(segment.scriptLines, segment.rows.length, voiceResult.durationSec);
  const props = {
    brandName: brand.name,
    tagline: brand.tagline,
    outroCta: brand.outroCta,
    segmentLabel: segment.label,
    title: segment.title,
    note: segment.note,
    dateLabel: segment.dateLabel || cairoDateLabel(),
    tickerText: segment.tickerText || segment.note,
    rows: segment.rows.map((r, i) => ({ ...r, startSec: starts[i] })),
    voiceoverFile: voiceResult.audioFilename ? `audio/${voiceResult.audioFilename}` : null,
    silent,
    newsBedFile: "audio/news-bed.wav",
    introStingFile: "audio/intro-sting.wav",
    whooshFile: "audio/whoosh.wav",
    popFile: "audio/pop.wav",
    outroStingFile: "audio/outro-sting.wav",
    captions: voiceResult.captions,
    durationInFrames: Math.ceil(totalSec * fps),
    outroFrames: Math.ceil(outroSec * fps),
  };

  const propsPath = path.join(outputDir, "props.json");
  writeJson(propsPath, props);
  writeJson(path.join(outputDir, "segment-job.json"), {
    jobId,
    type: args.type,
    createdAt: new Date().toISOString(),
    voice,
    durationSec: Number(totalSec.toFixed(2)),
    dataSources: segment.sourceNote,
    ...segment,
  });
  writeJson(path.join(outputDir, "social-copy.json"), { jobId, ...segment.social });
  fs.writeFileSync(
    path.join(outputDir, "social-copy.md"),
    [
      `# ${segment.title}`,
      "",
      `**الفقرة:** ${segment.label} | **البيانات من:** ${segment.sourceNote}`,
      "",
      "## السكريبت",
      segment.scriptLines.map((l) => `- ${l}`).join("\n"),
      "",
      "## الكابشن",
      segment.social.caption,
      "",
      "## الكابشن المختصر",
      segment.social.shortCaption,
      "",
      "## الهاشتاجات",
      segment.social.hashtags.join(" "),
    ].join("\n"),
    "utf8"
  );

  if (args.dryRun) {
    console.log(`🧪 Dry run: props written to ${propsPath}, no render.`);
    return;
  }

  const videoOutPath = path.join(outputDir, "reel-9x16.mp4");
  const isWin = process.platform === "win32";
  const renderArgs = [
    "remotion",
    "render",
    "src/index.ts",
    "EreftEnSegment",
    videoOutPath,
    `--props=${propsPath}`,
    "--codec=h264",
    "--crf=19",
    "--pixel-format=yuv420p",
    `--concurrency=${args.concurrency}`,
  ];
  console.log(`\n🎬 Rendering segment (${totalSec.toFixed(1)}s)...`);
  execFileSync(isWin ? "npx.cmd" : "npx", isWin ? renderArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : renderArgs, {
    stdio: "inherit",
    cwd: path.join(ROOT, "studio"),
    shell: isWin,
  });
  console.log(`✅ Rendered segment -> ${videoOutPath}`);

  // Render 9:16 cover thumbnail (cover.png)
  const coverOutPath = path.join(outputDir, "cover.png");
  const stillArgs = [
    "remotion",
    "still",
    "src/index.ts",
    "EreftEnSegmentCover",
    coverOutPath,
    `--props=${propsPath}`,
  ];
  try {
    execFileSync(isWin ? "npx.cmd" : "npx", isWin ? stillArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : stillArgs, {
      stdio: "inherit",
      cwd: path.join(ROOT, "studio"),
      shell: isWin,
    });
    console.log(`🖼️  Rendered segment cover -> ${coverOutPath}`);
  } catch (coverErr) {
    console.warn(`⚠️  Segment cover skipped: ${coverErr.message}`);
  }
}

main().catch((err) => {
  console.error("❌ Segment Error:", err.message);
  process.exit(1);
});
