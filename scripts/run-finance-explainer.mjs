import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson, fetchGeminiContent } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { generateNewTopic, ideasBlock } from "./lib/topic-ideas.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { generateStudioAudio } from "./generate-sfx.mjs";

/**
 * Automated Finance & Investing Explainer Generator for finance brands (e.g. estesmar-3alhady "استثمار على الهادي").
 * Types:
 *   --type=whatis    ("يعني إيه في الفلوس؟" — explains a financial/investing concept simply)
 *   --type=compare   ("تحط فلوسك فين؟" — practical side-by-side money comparison)
 *   --type=moneytip  ("نصيحة لجيبك" — actionable saving, budgeting, or investing tip)
 */

loadEnvFile();

const TYPE_META = {
  whatis: {
    label: "يعني إيه في الفلوس؟",
    segmentType: "emerald-whatis",
    promptHint:
      "Pick ONE popular everyday personal finance or investing concept Egyptians & Arabs hear about and want explained simply (e.g. أذون الخزانة, صناديق الاستثمار في الدهب, الفائدة المركبة, التضخم, الفرق بين السبائك والجنيه الدهب, صندوق الطوارئ, متوسط التكلفة DCA, البورصة للمبتدئين, الوديعة البنكية).",
    rowInstruction:
      "Return 4 short rows explaining the concept step by step (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words').",
  },
  compare: {
    label: "تحط فلوسك فين؟",
    segmentType: "emerald-compare",
    promptHint:
      "Pick ONE practical everyday financial comparison Egyptians & Arabs search for (e.g. الدهب ولا الشهادات البنكية, سبيكة دهب ولا جنيه دهب, أذون الخزانة ولا الشهادات, صندوق دهب ولا دهب فعلي, الشهادة الثابتة ولا المتغيرة, الادخار بالدولار ولا بالدهب, العقار ولا الدهب لمبلغ صغير).",
    rowInstruction:
      "Return 4 crisp comparison rows (each row has kind='stat', label='comparison point in 2-4 words e.g. الأمان / السيولة / العائد / المصنعية', valueText='winner or crisp contrast in 2-4 words', sub='under 7 Arabic words').",
  },
  moneytip: {
    label: "نصيحة لجيبك",
    segmentType: "emerald-tip",
    promptHint:
      "Pick ONE practical, realistic personal finance, budgeting, saving, or gold-buying tip for Egyptian/Arab earners (e.g. قاعدة 50/30/20 للمرتب, إزاي تشتري دهب صح من غير ما تخسر في المصنعية, إزاي تبني صندوق طوارئ في 6 شهور, أخطاء بتضيع فلوسك عند كسر الشهادة البنكية, إزاي تحمي فلوسك من التضخم بمبلغ بسيط).",
    rowInstruction:
      "Return 4 actionable step rows (each row has kind='headline', rank=1..4, text='1 crisp Egyptian Arabic step under 12 words').",
  },
};

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "estesmar-3alhady",
    type: "compare",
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

async function generateFinanceContent(type, brand, seenTopics, forcedTopic = "", ideas = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const meta = TYPE_META[type];
  if (!meta) throw new Error(`Unknown finance explainer type "${type}". Use: whatis, compare, moneytip.`);

  const primaryTag = brand.primaryHashtag || "#استثمار_على_الهادي";
  const prompt = `
You are the Personal Finance Educator & Egyptian Arabic Scriptwriter for "${brand.name}" (${brand.englishName}).
Segment type: "${type}" (${meta.label}).

=== ALREADY COVERED TOPICS (DO NOT REPEAT) ===
${seenTopics.length ? seenTopics.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(None yet)"}

=== TASK ===
${forcedTopic ? `Use this exact topic: "${forcedTopic}"` : meta.promptHint}
${ideasBlock(ideas)}

Write a super clear, calm, accurate 25-40 second explainer in **light Cairo Egyptian Arabic (عامية مصرية رايقة ومثقفة)**:
- FIRST LINE opens directly with the core financial question or hook in 5-10 words (no greeting, no "أهلاً بيكم").
- 100% financially accurate and educational — never promise guaranteed profits or invent fake bank interest rates.
- 4 to 6 short spoken lines (6-14 words each), ending with the exact CTA as the last line: "${brand.outroCta}".
- ${meta.rowInstruction}
- Write socialCopy:
  * "title": YouTube Shorts search-friendly Egyptian Arabic title under 70 chars (no emoji, no hashtags).
  * "caption": concise Egyptian Arabic summary + engagement question for comments.
  * "shortCaption": Threads post in casual Egyptian Arabic (<220 chars, no hashtags, ends with a question).
  * "hashtags": ["${primaryTag}", "#استثمار", "#الدهب", "#فلوسك"].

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
    "hashtags": ["${primaryTag}", "#استثمار", "#فلوسك"]
  }
}
`.trim();

  const data = await fetchGeminiContent({
    apiKey,
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    label: `Finance Explainer (${type})`,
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
Verify this Egyptian Arabic personal finance explainer for accuracy (no fabricated bank rates, no guaranteed-return promises, accurate Egyptian financial terms).
If accurate, return {"ok": true}.
If anything needs correction, return {"ok": false, "fixed": <the corrected full JSON object with the exact same schema>}.
JSON:
${JSON.stringify(draft)}
`.trim();
    const checkRes = await fetchGeminiContent({
      apiKey,
      model: process.env.FACT_CHECK_MODEL || "gemini-3.8-flash",
      label: `Finance Fact-Check (${type})`,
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
      console.log("🔍 Finance fact-check refined a detail.");
      return verdict.fixed;
    }
    console.log("✅ Finance fact-check passed.");
  } catch (err) {
    console.warn(`⚠️  Finance fact-check skipped (${err.message}); keeping draft.`);
  }

  return draft;
}

async function main() {
  const args = parseArgs(process.argv);
  const brandCtx = resolveBrand(args.brand);
  const brand = brandCtx.brand;
  const meta = TYPE_META[args.type];
  if (!meta) throw new Error(`Unknown finance explainer type "${args.type}".`);

  const topicState = readJson(brandCtx.seenTopicsFile, { seenTopics: [], lastRunAt: null });
  const seenTopics = topicState.seenTopics || [];
  const content = await generateNewTopic({
    brandCtx, type: args.type, seen: seenTopics, forcedTopic: args.topic,
    generate: (ideas, topic) => generateFinanceContent(args.type, brand, seenTopics, topic, ideas),
  });
  if (!content) {
    console.log("ℹ️  Only topics that were already used came back. No video this time.");
    return;
  }

  const scriptLines = (content.scriptLines || []).map((l) => fixLetters(l)).filter(Boolean);
  const jobId = `${brandCtx.slug}-${args.type}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n🪙 Finance Explainer [${meta.label}]: "${content.title}"`);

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
  generateStudioAudio(audioPublicDir, totalSec + 3, "economy");

  const rawRows = Array.isArray(content.rows) ? content.rows.slice(0, 5) : [];
  const stepSec = Math.max(2.2, (voiceResult.durationSec - 1.5) / Math.max(1, rawRows.length));
  const rows = rawRows.map((r, i) => ({
    ...r,
    kind: r.kind || (args.type === "moneytip" ? "headline" : "stat"),
    rank: r.rank ?? i + 1,
    label: r.label ? fixLetters(r.label) : undefined,
    valueText: r.valueText ? fixLetters(r.valueText) : undefined,
    sub: r.sub ? fixLetters(r.sub) : undefined,
    text: r.text ? fixLetters(r.text) : undefined,
    startSec: Number((0.8 + i * stepSec).toFixed(2)),
  }));

  const remotionProps = {
    brandName: brand.name,
    brandStyle: brand.stylePreset || "emerald-wealth",
    brandMark: brand.mark || "🪙",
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
    brandLinks.youtube ? `📺 الفيديوهات الطويلة على يوتيوب: ${brandLinks.youtube}` : "",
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
    hashtags: Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : [brand.primaryHashtag || "#استثمار_على_الهادي"],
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
    console.log(`\n🎬 Rendering 9:16 Finance Explainer (${totalSec.toFixed(1)}s, ${durationInFrames} frames)...`);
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
  console.error("❌ Finance Explainer Error:", err.message);
  process.exit(1);
});
