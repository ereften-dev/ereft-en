import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson, fetchGeminiContent } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { generateNewTopic, ideasBlock } from "./lib/topic-ideas.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { generateStudioAudio } from "./generate-sfx.mjs";
import { buildFootballToday } from "./football-today.mjs";

/**
 * Automated football explainer generator for "ليك في الكورة؟" (leek-felkora).
 * Types:
 *   --type=whatis    ("يعني إيه في الكورة؟" — a football term explained simply)
 *   --type=rules     ("القانون بيقول إيه؟" — one case from the Laws of the Game)
 *   --type=compare   ("تختار إيه؟" — two football ideas side by side, never clubs or players)
 *   --type=today     ("حصل في الكورة في يوم زي النهاردة" — football events of this day, facts from Wikipedia only)
 */

loadEnvFile();

const ROWS_STAT =
  "Return 4 short rows (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words').";

const TYPE_META = {
  today: {
    label: "زي النهاردة في الكورة",
    segmentType: "kora-today",
    promptHint: "",
    rowInstruction: "",
  },
  whatis: {
    label: "يعني إيه في الكورة؟",
    segmentType: "kora-whatis",
    promptHint:
      "Pick ONE football term fans hear from commentators and want explained simply (e.g. الضغط العالي, المهاجم الوهمي, خط الدفاع المتقدم, الهدف المتوقع xG, البوكس تو بوكس, الهجمة المرتدة, البناء من الخلف, الشرط الجزائي, الإعارة مع نية الشراء, فارق الأهداف والمواجهات المباشرة).",
    rowInstruction: ROWS_STAT + " The rows explain the term step by step.",
  },
  rules: {
    label: "القانون بيقول إيه؟",
    segmentType: "kora-rules",
    promptHint:
      "Pick ONE situation from the Laws of the Game that fans argue about (e.g. التسلل, لمسة اليد, إمتى الـ VAR يتدخل, ميزة إتاحة الفرصة, الحارس والكورة الراجعة من زميله, الوقت الضايع, ضربة الجزاء لو اتلعبت مرتين, الهدف من رمية التماس المباشرة).",
    rowInstruction: ROWS_STAT + " The rows give the cases and what the referee gives in each.",
  },
  compare: {
    label: "تختار إيه؟",
    segmentType: "kora-compare",
    promptHint:
      "Pick ONE football comparison of IDEAS that starts a friendly debate (e.g. 4-3-3 ولا 3-5-2, الاستحواذ ولا المرتدات, مهاجم صريح ولا وهمي, ضغط عالي ولا دفاع متأخر, دوري ولا كاس, لاعب مهاري ولا لاعب مجهود). Never compare clubs, real players or fans.",
    rowInstruction: ROWS_STAT + " Each label is a comparison point and valueText is the crisp contrast.",
  },
};

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "leek-felkora",
    type: "whatis",
    topic: "",
    voice: "auto",
    concurrency: "2",
    dryRun: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--brand=")) args.brand = arg.slice("--brand=".length);
    else if (arg.startsWith("--type=")) args.type = arg.slice("--type=".length);
    else if (arg.startsWith("--topic=")) args.topic = arg.slice("--topic=".length);
    else if (arg.startsWith("--voice=")) args.voice = arg.slice("--voice=".length);
    else if (arg.startsWith("--concurrency=")) args.concurrency = arg.slice("--concurrency=".length);
    else if (arg === "--dry-run") args.dryRun = true;
  }
  return args;
}

function formatCairoDate() {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

async function generateFootballContent(type, brand, seenTopics, forcedTopic = "", ideas = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const meta = TYPE_META[type];
  if (!meta) throw new Error(`Unknown football explainer type "${type}". Use: whatis, rules, compare.`);

  if (type === "today") {
    const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
    return buildFootballToday(brand, iso);
  }

  const primaryTag = brand.primaryHashtag || "#ليك_في_الكورة";
  const prompt = `
You are the Football Educator & Egyptian Arabic Scriptwriter for "${brand.name}" (${brand.englishName}).
Segment type: "${type}" (${meta.label}).

=== ALREADY COVERED TOPICS (DO NOT REPEAT) ===
${seenTopics.length ? seenTopics.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(None yet)"}

=== TASK ===
${forcedTopic ? `Use this exact topic: "${forcedTopic}"` : meta.promptHint}
${ideasBlock(ideas)}

Write a super clear, friendly, accurate 25-40 second explainer in **light Cairo Egyptian Arabic (عامية مصرية بلغة جمهور الكورة)**:
- FIRST LINE opens directly with the core question or hook in 5-10 words (no greeting, no "أهلاً بيكم").
- 100% accurate and timeless: no match results, league tables, transfer news, player statistics or records, and no claim about a specific match. For rules, follow the current IFAB Laws of the Game; leave out anything you are not sure of.
- Neutral: never side with or mock a club, a player, a referee or fans.
- 4 to 6 short spoken lines (6-14 words each), ending with the exact CTA as the last line: "${brand.outroCta}".
- ${meta.rowInstruction}
- Write socialCopy:
  * "title": YouTube Shorts search-friendly Egyptian Arabic title under 70 chars (no emoji, no hashtags).
  * "caption": concise Egyptian Arabic summary + engagement question for comments.
  * "shortCaption": Threads post in casual Egyptian Arabic (<220 chars, no hashtags, ends with a question).
  * "hashtags": ["${primaryTag}", "#كورة", "#كرة_القدم"].

Respond ONLY with valid JSON:
{
  "topicKey": "short unique English or Arabic topic slug",
  "title": "عنوان جذاب قصير على الشاشة (3-7 كلمات)",
  "note": "سطر توضيحي قصير تحت العنوان",
  "tickerText": "ملخص سريع في جملة واحدة للشريط السفلي",
  "rows": [
    { "kind": "stat", "label": "...", "valueText": "...", "sub": "..." }
  ],
  "scriptLines": [
    "الجملة الأولى المباشرة.",
    "...",
    "${brand.outroCta}"
  ],
  "socialCopy": {
    "title": "...",
    "caption": "...",
    "shortCaption": "...",
    "hashtags": ["${primaryTag}", "#كورة", "#كرة_القدم"]
  }
}
`.trim();

  const data = await fetchGeminiContent({
    apiKey,
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    label: `Football Explainer (${type})`,
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, responseMimeType: "application/json" },
    },
  });
  const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "")
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const draft = JSON.parse(raw);

  // Second-model accuracy check
  try {
    const checkPrompt = `
Verify this Egyptian Arabic football explainer for accuracy (terms used correctly, rules match the current IFAB Laws of the Game, no invented statistics, results or records).
A missing condition that makes a rule wrong counts as an error. Example: "a hand in a natural position is never an offence" is wrong, because a deliberate handball is always an offence. Words like never, always, "مفيش حاجة" need the main exception in the script and on the card, in the same short length.
If accurate, return {"ok": true}.
If anything needs correction, return {"ok": false, "fixed": <the corrected full JSON object with the exact same schema>}.
JSON:
${JSON.stringify(draft)}
`.trim();
    const checkRes = await fetchGeminiContent({
      apiKey,
      model: process.env.FACT_CHECK_MODEL || "gemini-3.8-flash",
      label: `Football Fact-Check (${type})`,
      body: {
        contents: [{ parts: [{ text: checkPrompt }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      },
    });
    const checkRaw = (checkRes?.candidates?.[0]?.content?.parts?.[0]?.text || "")
      .replace(/^```json\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const verdict = JSON.parse(checkRaw);
    if (verdict && verdict.ok === false && verdict.fixed) {
      console.log("🔍 Football fact-check refined a detail.");
      return verdict.fixed;
    }
    console.log("✅ Football fact-check passed.");
  } catch (err) {
    console.warn(`⚠️  Football fact-check skipped (${err.message}); keeping draft.`);
  }

  return draft;
}

async function main() {
  const args = parseArgs(process.argv);
  const brandCtx = resolveBrand(args.brand);
  const brand = brandCtx.brand;
  const meta = TYPE_META[args.type];
  if (!meta) throw new Error(`Unknown football explainer type "${args.type}".`);

  const topicState = readJson(brandCtx.seenTopicsFile, { seenTopics: [], lastRunAt: null });
  const seenTopics = topicState.seenTopics || [];
  const content = args.type === "today"
    ? await generateFootballContent(args.type, brand, seenTopics, args.topic)
    : await generateNewTopic({
        brandCtx, type: args.type, seen: seenTopics, forcedTopic: args.topic,
        generate: (ideas, topic) => generateFootballContent(args.type, brand, seenTopics, topic, ideas),
      });
  if (!content) {
    console.log("ℹ️  Only topics that were already used came back. No video this time.");
    return;
  }
  if (!content) {
    // "on this day" with no football event: a day without this video, not an error.
    console.log("ℹ️  No video for this segment today.");
    return;
  }

  const scriptLines = (content.scriptLines || []).map((l) => fixLetters(l)).filter(Boolean);
  const jobId = `${brandCtx.slug}-${args.type}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n⚽ Football Explainer [${meta.label}]: "${content.title}"`);

  const chosenVoice = pickBrandVoice(brand.voice, args.voice);
  const voiceResult = await generateNewsVoiceover(
    scriptLines,
    { ...(brand.voice || {}), voiceId: chosenVoice },
    outputDir
  );

  const audioPublicDir = path.join(ROOT, "studio", "public", "audio");
  fs.rmSync(audioPublicDir, { recursive: true, force: true });
  fs.mkdirSync(audioPublicDir, { recursive: true });
  fs.copyFileSync(voiceResult.audioPath, path.join(audioPublicDir, voiceResult.audioFilename));

  const fps = brand.video?.fps || 30;
  const outroSec = brand.video?.outroSec || 2.4;
  const totalSec = Math.max(brand.video?.minDurationSec || 14, voiceResult.durationSec + outroSec + 0.6);
  const durationInFrames = Math.ceil(totalSec * fps);
  const outroFrames = Math.ceil(outroSec * fps);
  generateStudioAudio(audioPublicDir, totalSec + 3, "sports");

  const rawRows = Array.isArray(content.rows) ? content.rows.slice(0, 5) : [];
  const stepSec = Math.max(2.2, (voiceResult.durationSec - 1.5) / Math.max(1, rawRows.length));
  const rows = rawRows.map((r, i) => ({
    ...r,
    kind: r.kind || "stat",
    rank: r.rank ?? i + 1,
    label: r.label ? fixLetters(r.label) : undefined,
    valueText: r.valueText ? fixLetters(r.valueText) : undefined,
    sub: r.sub ? fixLetters(r.sub) : undefined,
    text: r.text ? fixLetters(r.text) : undefined,
    startSec: Number((0.8 + i * stepSec).toFixed(2)),
  }));

  const remotionProps = {
    brandName: brand.name,
    brandStyle: brand.stylePreset || "kora-night",
    brandMark: brand.mark || "؟",
    brandLogo: brand.logo || "",
    tagline: brand.tagline,
    outroCta: brand.outroCta,
    segmentLabel: meta.label,
    segmentType: meta.segmentType,
    title: fixLetters(content.title || meta.label),
    note: fixLetters(content.note || ""),
    dateLabel: formatCairoDate(),
    tickerText: fixLetters(content.tickerText || content.title || ""),
    rows,
    voiceoverFile: `audio/${voiceResult.audioFilename}`,
    newsBedFile: "audio/news-bed.wav",
    introStingFile: "audio/intro-sting.wav",
    whooshFile: "audio/whoosh.wav",
    popFile: "audio/pop.wav",
    outroStingFile: "audio/outro-sting.wav",
    captions: voiceResult.captions,
    durationInFrames,
    outroFrames,
  };

  const propsPath = path.join(outputDir, "props.json");
  writeJson(propsPath, remotionProps);
  writeJson(path.join(outputDir, "segment-job.json"), {
    jobId,
    brand: brandCtx.slug,
    type: args.type,
    topicKey: content.topicKey || content.title,
    voice: chosenVoice,
    durationSec: Number(totalSec.toFixed(2)),
    createdAt: new Date().toISOString(),
  });

  const sc = content.socialCopy || {};
  // No links to our own pages in any caption, on any brand or platform (owner 2026-12-20).
  const brandLinks = {};
  const channelFooter = [
    brandLinks.youtube ? `📺 ${brand.youtubeLinkLabel || "الفيديوهات الطويلة على يوتيوب"}: ${brandLinks.youtube}` : "",
    brandLinks.facebook ? `📘 تابعنا على فيسبوك: ${brandLinks.facebook}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const baseCaption = fixLetters(sc.caption || content.title);
  const fullCaption = channelFooter ? `${baseCaption}\n\n${channelFooter}`.trim() : baseCaption;

  const socialBundle = {
    jobId,
    title: fixLetters(sc.title || content.title),
    caption: fullCaption,
    shortCaption: fixLetters(sc.shortCaption || sc.caption || content.title),
    hashtags: Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : [brand.primaryHashtag || "#ليك_في_الكورة"],
  };
  writeJson(path.join(outputDir, "social-copy.json"), socialBundle);
  fs.writeFileSync(
    path.join(outputDir, "social-copy.md"),
    [
      `# ${remotionProps.title}`,
      "",
      `**الفقرة:** ${meta.label} | **البراند:** ${brand.name}`,
      "",
      "## السكريبت",
      scriptLines.map((l) => `- ${l}`).join("\n"),
      "",
      "## الكابشن",
      socialBundle.caption,
      "",
      "## Threads",
      socialBundle.shortCaption,
      "",
      "## الهاشتاجات",
      socialBundle.hashtags.join(" "),
    ].join("\n"),
    "utf8"
  );

  if (!args.dryRun) {
    const videoOutPath = path.join(outputDir, "reel-9x16.mp4");
    const coverOutPath = path.join(outputDir, "cover.png");
    const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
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
    console.log(`\n🎬 Rendering 9:16 Football Explainer (${totalSec.toFixed(1)}s, ${durationInFrames} frames)...`);
    execFileSync(npxCmd, isWin ? renderArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : renderArgs, {
      stdio: "inherit",
      cwd: path.join(ROOT, "studio"),
      shell: isWin,
    });
    console.log(`✅ Rendered video -> ${videoOutPath}`);

    const stillArgs = ["remotion", "still", "src/index.ts", "EreftEnSegmentCover", coverOutPath, `--props=${propsPath}`];
    try {
      execFileSync(npxCmd, isWin ? stillArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : stillArgs, {
        stdio: "inherit",
        cwd: path.join(ROOT, "studio"),
        shell: isWin,
      });
      console.log(`🖼️  Rendered cover -> ${coverOutPath}`);
    } catch (err) {
      console.warn(`⚠️  Cover skipped: ${err.message}`);
    }

    fs.writeFileSync(brandCtx.latestJobFile, path.relative(ROOT, outputDir).replace(/\\/g, "/"), "utf8");

    const topicEntry = fixLetters(content.topicKey || content.title);
    const nextTopics = [topicEntry, ...(topicState.seenTopics || []).filter((t) => t !== topicEntry)].slice(0, 300);
    writeJson(brandCtx.seenTopicsFile, { seenTopics: nextTopics, lastRunAt: new Date().toISOString() });
    console.log(`💾 Updated ${path.relative(ROOT, brandCtx.seenTopicsFile)}`);
  } else {
    console.log("🧪 Dry run complete — skipped Remotion render & topic state update.");
  }
}

main().catch((err) => {
  console.error("❌ Football Explainer Error:", err.message);
  process.exit(1);
});
