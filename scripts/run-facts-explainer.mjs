import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson, fetchGeminiContent } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { generateStudioAudio } from "./generate-sfx.mjs";

/**
 * High-Retention Weird-But-True Facts, Mysteries & Survival Generator for "غريبة بس حقيقية" (ghariba-bs-haqiqia).
 * Pillars (covering all 15 owner topics):
 *   --type=science_whatif   (ماذا يحدث لو؟ • حقائق غريبة عن جسم الإنسان • أسئلة علمية بإجابات غير متوقعة)
 *   --type=everyday_secret  (حاجات بنستخدمها كل يوم ومش عارفين قصتها ولا اتعملت ليه)
 *   --type=history_mystery  (أغرب أحداث التاريخ • قصص غامضة • أسرار الحضارات القديمة • شخصيات غيرت العالم • قصص حقيقية أغرب من الخيال)
 *   --type=survival         (قصص نجاة حقيقية • أشخاص عاشوا في ظروف مستحيلة • أخطر مواقف الطبيعة • ماذا تفعل لو حصل كذا؟)
 */

loadEnvFile();

const stripPhones = (s) => String(s || "").replace(/\+?\d[\d\s\-()]{7,}\d/g, "").replace(/\s{2,}/g, " ").trim();

const TYPE_META = {
  science_whatif: {
    label: "علوم وماذا لو؟",
    segmentType: "mystery-science",
    promptHint:
      "Pick ONE jaw-dropping, 100% scientifically verified topic from: (a) 'What would actually happen if...?' (ماذا يحدث لو اختفت الجاذبية 5 ثواني / لو الشمس طفت / لو الأرض وقفت عن الدوران لحظة / لو الإنسان ما نامش 10 أيام), OR (b) bizarre verified human body & brain facts, OR (c) everyday scientific questions with completely unexpected real answers.",
    rowInstruction:
      "Return 4 suspense-building rows (each row has kind='stat', label='2-4 words stage/clue', valueText='2-4 words shocking fact/number', sub='under 7 Arabic words'). Row 4 reveals the final mind-blowing scientific payoff!",
  },
  everyday_secret: {
    label: "سر كل يوم",
    segmentType: "mystery-everyday",
    promptHint:
      "Pick ONE everyday object or design detail everyone sees daily without knowing its real, documented origin story or hidden purpose (e.g. الخرم الصغير في شباك الطيارة, الفتحة في غطا قلم الجاف Bic, الجيب الصغير في البنطلون الجينز, الحروف البارزة على زرار F و J, النتوءات النحاس على جيوب الجينز, لون الصندوق الأسود البرتقالي, هامش الكراسة).",
    rowInstruction:
      "Return 4 short reveal rows (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words') building from the common wrong guess to the true documented reason.",
  },
  history_mystery: {
    label: "أغرب من الخيال",
    segmentType: "mystery-history",
    promptHint:
      "Pick ONE 100% historically documented event, mystery, ancient civilization secret, or world-changing historical figure story that sounds stranger than fiction (e.g. طاعون الرقص سنة 1518, حرب الإيمو في أستراليا, الرجل اللي نجا من قنبلتي هيروشيما وناجازاكي Tsutomu Yamaguchi, سفينة ماري سيليست, سر خرسانة الرومان اللي بتقوى في البحر, خطأ غير مقصود اخترع البنسلين أو الميكروويف).",
    rowInstruction:
      "Return 4 chronological story-beat rows (each row has kind='headline', rank=1..4, text='1 gripping Egyptian Arabic story beat under 12 words'). Beat 4 delivers the astonishing documented outcome.",
  },
  survival: {
    label: "نجاة ومستحيل",
    segmentType: "mystery-survival",
    promptHint:
      "Pick EITHER: (a) ONE verified, famous real-life survival story of a person who survived impossible conditions in nature/sea/jungle/mountains (e.g. José Salvador Alvarenga 438 days adrift, Juliane Koepcke surviving a plane crash in the Amazon, Aron Ralston in Bluejohn Canyon, Ernest Shackleton's Endurance crew, Harrison Okene 60 hours in a sunken tugboat air pocket), OR (b) 'ماذا تفعل لو؟' life-saving science in one of nature's deadliest situations (سحب التيار البحري Rip Current, رمال متحركة, صاعقة برق في مكان مفتوح, تسرب غاز).",
    rowInstruction:
      "Return 4 high-tension rows (each row has kind='headline', rank=1..4, text='1 punchy Egyptian Arabic beat or survival step under 12 words'). Beat 4 gives the decisive survival secret!",
  },
};

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "ghariba-bs-haqiqia",
    type: "science_whatif",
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

async function generateFactsContent(type, brand, seenTopics, forcedTopic = "") {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const meta = TYPE_META[type];
  if (!meta) throw new Error(`Unknown facts type "${type}".`);

  const primaryTag = brand.primaryHashtag || "#غريبة_بس_حقيقية";
  const prompt = `
You are the Master Storyteller & Fact Researcher for the viral Egyptian Arabic curiosity channel "${brand.name}" (${brand.englishName}).
Pillar: "${type}" (${meta.label}).

=== ALREADY COVERED TOPICS (DO NOT REPEAT ANY OF THESE) ===
${seenTopics.length ? seenTopics.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(None yet)"}

=== TASK ===
${forcedTopic ? `Tell this exact verified topic/story: "${forcedTopic}"` : meta.promptHint}

=== HIGH-RETENTION STORYTELLING RULES (CRITICAL) ===
1. **0-2 SECOND OPEN-LOOP HOOK:** The very FIRST spoken sentence MUST drop the viewer directly into the shock, paradox, or impossible situation in 6-11 words (NO greeting, NO "هل تعلم", NO "أهلاً بيكم"). Hold back the final twist/answer until the penultimate sentence so the viewer CANNOT swipe away before the end!
2. **100% VERIFIED REALITY ("غريبة بس حقيقية"):** Every date, name, scientific mechanism, and survival rule MUST be 100% real and documented. Zero internet myths or fabricated urban legends.
3. **Egyptian Arabic Narration:** Natural, suspenseful, crystal-clear Cairo Egyptian Arabic (عامية مصرية مشوقة وسلسة), 5 to 7 short spoken lines (7-14 words each, ~55-80 words total -> 30-45s), ending with the exact CTA line: "${brand.outroCta}".
4. Never include any phone numbers or URLs.
5. ${meta.rowInstruction}
6. Write socialCopy:
   * "title": Scroll-stopping YouTube Shorts Arabic title under 70 chars (curiosity gap, no emoji, no hashtags).
   * "caption": 2 gripping Egyptian Arabic lines teasing the mystery + engagement question for comments (no links).
   * "shortCaption": Threads post in Egyptian Arabic (<220 chars, no hashtags, ends with a mind-bending question).
   * "hashtags": ["${primaryTag}", "#معلومات_غريبة", ...3 topic-specific Arabic hashtags].

Respond ONLY with valid JSON:
{
  "topicKey": "short-unique-english-slug",
  "title": "عنوان صادم وقصير على الشاشة (3-7 كلمات)",
  "note": "سطر تشويقي قصير تحت العنوان",
  "tickerText": "ملخص مشوق في جملة واحدة للشريط السفلي",
  "rows": [
    { "kind": "stat", "label": "...", "valueText": "...", "sub": "..." }
  ],
  "scriptLines": [
    "الهوك الصادم المباشر في أول ثانية...",
    "...",
    "كشف السر أو المفاجأة في الآخر...",
    "${brand.outroCta}"
  ],
  "socialCopy": {
    "title": "...",
    "caption": "...",
    "shortCaption": "...",
    "hashtags": ["${primaryTag}", "#معلومات_غريبة", "#حقائق_علمية"]
  }
}
`.trim();

  const data = await fetchGeminiContent({
    apiKey,
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    label: `Facts Story (${type})`,
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.6, responseMimeType: "application/json" },
    },
  });
  const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "")
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const draft = JSON.parse(raw);

  // Second-model strict reality & myth-buster verification
  try {
    const checkPrompt = `
Verify this Egyptian Arabic "Weird But True" ("غريبة بس حقيقية") script for 100% scientific, historical, and factual accuracy.
Reject urban legends, fake dates, or dangerous survival myths.
If everything is 100% true and documented, return {"ok": true}.
If any detail is exaggerated or inaccurate, return {"ok": false, "fixed": <the corrected full JSON object with the exact same schema>}.
JSON:
${JSON.stringify(draft)}
`.trim();
    const checkRes = await fetchGeminiContent({
      apiKey,
      model: process.env.FACT_CHECK_MODEL || "gemini-3.8-flash",
      label: `Facts Fact-Check (${type})`,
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
      console.log("🔍 Fact-check refined a scientific/historical detail.");
      return verdict.fixed;
    }
    console.log("✅ Weird-but-true fact-check passed 100%.");
  } catch (err) {
    console.warn(`⚠️  Fact-check skipped (${err.message}); keeping draft.`);
  }

  return draft;
}

async function main() {
  const args = parseArgs(process.argv);
  const brandCtx = resolveBrand(args.brand);
  const brand = brandCtx.brand;
  const meta = TYPE_META[args.type];
  if (!meta) throw new Error(`Unknown facts type "${args.type}".`);

  const topicState = readJson(brandCtx.seenTopicsFile, { seenTopics: [], lastRunAt: null });
  const content = await generateFactsContent(args.type, brand, topicState.seenTopics || [], args.topic);

  const scriptLines = (content.scriptLines || []).map((l) => stripPhones(fixLetters(l))).filter(Boolean);
  const jobId = `${brandCtx.slug}-${args.type}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n🏮 Weird-But-True [${meta.label}]: "${content.title}"`);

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
  const totalSec = Math.max(brand.video?.minDurationSec || 18, voiceResult.durationSec + outroSec + 0.6);
  const durationInFrames = Math.ceil(totalSec * fps);
  const outroFrames = Math.ceil(outroSec * fps);
  generateStudioAudio(audioPublicDir, totalSec + 3, "breaking");

  const isHeadlineKind = args.type === "history_mystery" || args.type === "survival";
  const rawRows = Array.isArray(content.rows) ? content.rows.slice(0, 5) : [];
  const stepSec = Math.max(2.4, (voiceResult.durationSec - 1.5) / Math.max(1, rawRows.length));
  const rows = rawRows.map((r, i) => ({
    ...r,
    kind: r.kind || (isHeadlineKind ? "headline" : "stat"),
    rank: r.rank ?? i + 1,
    label: r.label ? fixLetters(r.label) : undefined,
    valueText: r.valueText ? fixLetters(r.valueText) : undefined,
    sub: r.sub ? fixLetters(r.sub) : undefined,
    text: r.text ? fixLetters(r.text) : undefined,
    startSec: Number((0.8 + i * stepSec).toFixed(2)),
  }));

  const remotionProps = {
    brandName: brand.name,
    brandStyle: brand.stylePreset || "mystery-amber",
    brandMark: brand.mark || "؟!",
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
  const socialBundle = {
    jobId,
    title: stripPhones(fixLetters(sc.title || content.title)),
    caption: stripPhones(fixLetters(sc.caption || content.title)),
    shortCaption: stripPhones(fixLetters(sc.shortCaption || sc.caption || content.title)),
    hashtags: Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : [brand.primaryHashtag || "#غريبة_بس_حقيقية"],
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
    console.log(`\n🎬 Rendering 9:16 Weird-But-True Reel (${totalSec.toFixed(1)}s, ${durationInFrames} frames)...`);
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
    const nextTopics = [topicEntry, ...(topicState.seenTopics || []).filter((t) => t !== topicEntry)].slice(0, 400);
    writeJson(brandCtx.seenTopicsFile, { seenTopics: nextTopics, lastRunAt: new Date().toISOString() });
    console.log(`💾 Updated ${path.relative(ROOT, brandCtx.seenTopicsFile)}`);
  } else {
    console.log("🧪 Dry run complete — skipped Remotion render & topic state update.");
  }
}

main().catch((err) => {
  console.error("❌ Weird-But-True Generator Error:", err.message);
  process.exit(1);
});
