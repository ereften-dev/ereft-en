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
  whatif: {
    label: "ماذا يحدث لو؟",
    segmentType: "mystery-whatif",
    rowKind: "stat",
    promptHint:
      "Pick ONE mind-blowing, scientifically accurate 'What would actually happen if...?' scenario (e.g. ماذا يحدث لو اختفت الجاذبية 5 ثواني, لو توقفت الأرض عن الدوران فجأة, لو اختفى القمر, لو الشمس طفت 8 دقائق, لو تضاعف الأكسجين في الجو, لو اختفى النحل, لو فتحت شباك طيارة في الجو).",
    rowInstruction:
      "Return 4 escalating consequence rows (each row has kind='stat', label='2-4 words stage e.g. أول ثانية / بعد دقيقة', valueText='2-4 words shocking effect', sub='under 7 Arabic words'). Row 4 gives the biggest scientific shock!",
  },
  human_body: {
    label: "أسرار جسم الإنسان",
    segmentType: "mystery-body",
    rowKind: "stat",
    promptHint:
      "Pick ONE bizarre, 100% medically/scientifically verified secret about the human body, brain, memory, eyes, heart, or sleep that most people have no idea is happening inside them right now (e.g. ليه مخك بيمسح صورتك وإنت بتحرك عينك Saccadic masking, حمض المعدة اللي يذوب معدن, ليه جسمك بينتفض قبل النوم Hypnic jerk, الكهرباء اللي في مخك، تجدد خلايا الجسم).",
    rowInstruction:
      "Return 4 crisp rows (each row has kind='stat', label='2-4 words', valueText='2-4 words number/fact', sub='under 7 Arabic words'). Row 4 reveals the mind-blowing medical reason!",
  },
  everyday_secret: {
    label: "قصة كل يوم",
    segmentType: "mystery-everyday",
    rowKind: "stat",
    promptHint:
      "Pick ONE everyday object or tiny design detail people use daily without knowing its real documented origin story (e.g. الخرم الصغير في شباك الطيارة, الفتحة في غطا قلم الجاف Bic, الجيب الصغير في البنطلون الجينز, المسامير النحاس على الجينز, الحروف البارزة على F و J, لون الصندوق الأسود البرتقالي, الخطوط على حواف العملات المعدنية, الدرج اللي تحت البوتاجاز).",
    rowInstruction:
      "Return 4 reveal rows (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words') moving from the wrong common belief to the true documented secret.",
  },
  science_q: {
    label: "سؤال وإجابة صادمة",
    segmentType: "mystery-scienceq",
    rowKind: "stat",
    promptHint:
      "Pick ONE deceptive everyday scientific question whose real verified answer is the exact opposite of what 99% of people think (e.g. ليه الطيور مابتتكهربش على سلك الكهرباء, هل المية فعلاً بتوصل كهرباء ولا الأملاح, إيه أطول كائن حي على الأرض, ليه السماء مش بنفسجي رغم تشتت الضوء, هل الصحراء الكبرى كانت غابة خضراء, أنضف ولا أوسخ حاجة في البيت).",
    rowInstruction:
      "Return 4 rows (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words') busting the common guess and proving the real scientific answer in Row 4.",
  },
  weird_history: {
    label: "أغرب أحداث التاريخ",
    segmentType: "mystery-history",
    rowKind: "headline",
    promptHint:
      "Pick ONE 100% historically documented event or mysterious historical incident that actually happened and sounds unbelievable (e.g. طاعون الرقص سنة 1518, حرب الإيمو في أستراليا 1932, فيضان العسل الأسود في بوسطن 1919, هدنة الكريسماس 1914 وسط الحرب العالمية, العام الذي لم يكن فيه صيف 1816, معركة كارانسيبيش).",
    rowInstruction:
      "Return 4 chronological story-beat rows (each row has kind='headline', rank=1..4, text='1 gripping Egyptian Arabic beat under 12 words'). Beat 4 delivers the astonishing documented outcome.",
  },
  world_changers: {
    label: "شخصيات غيرت العالم",
    segmentType: "mystery-changers",
    rowKind: "headline",
    promptHint:
      "Pick ONE verified, dramatic true story of a real person whose single decision, accidental discovery, or hidden sacrifice changed the world or saved millions of lives (e.g. ستانيسلاف بيتروف الرجل الذي منع حرباً نووية 1983, ألكسندر فليمنج واكتشاف البنسلين بالصدفة, نيلز بوهلين مخترع حزام الأمان الثلاثي اللي تنازل عن براءة الاختراع, جيمس هاريسون صاحب الذراع الذهبية, حكاية إجناتس سيملفايس وغسل اليدين).",
    rowInstruction:
      "Return 4 dramatic story beats (each row has kind='headline', rank=1..4, text='1 gripping Egyptian Arabic beat under 12 words'). Beat 4 reveals the massive impact on the world today.",
  },
  ancient_secrets: {
    label: "أسرار الحضارات القديمة",
    segmentType: "mystery-ancient",
    rowKind: "stat",
    promptHint:
      "Pick ONE verified archaeological or engineering secret of an ancient civilization (Ancient Egypt, Rome, Maya, Babylon, Indus Valley, Nabataeans/Petra, Antikythera mechanism) backed by real archaeology/science — NEVER aliens or pseudoscience (e.g. سر خرسانة الرومان اللي بتعيش آلاف السنين في البحر, آلة أنتيكيثيرا أقدم كمبيوتر فلكي, هندسة نقل أحجار الأهرامات بالرمال المبلولة, نظام مياه البتراء في الصحراء, بطارية أم تقويم المايا الفلكي).",
    rowInstruction:
      "Return 4 discovery rows (each row has kind='stat', label='2-4 words', valueText='2-4 words', sub='under 7 Arabic words') revealing how modern scientists finally cracked the ancient secret.",
  },
  stranger_than_fiction: {
    label: "أغرب من الخيال",
    segmentType: "mystery-fiction",
    rowKind: "headline",
    promptHint:
      "Pick ONE 100% documented true story, bizarre coincidence, or real-life mystery that sounds like a movie plot but happened in real life (e.g. تسوتومو ياماجوتشي الرجل الذي نجا من قنبلتي هيروشيما وناجازاكي رسمياً, فيوليت جيسوب التي نجت من غرق تيتانيك وبريتانيك وأولمبيك, لغز سفينة ماري سيليست, مهران كريمي ناصري الذي عاش 18 سنة في مطار باريس, فريدريك فالنتيش أو لغز D.B. Cooper).",
    rowInstruction:
      "Return 4 suspenseful story beats (each row has kind='headline', rank=1..4, text='1 gripping Egyptian Arabic beat under 12 words'). Beat 4 lands the jaw-dropping real twist.",
  },
  impossible_survival: {
    label: "عاش في المستحيل",
    segmentType: "mystery-survival",
    rowKind: "headline",
    promptHint:
      "Pick ONE verified, famous true survival story of a real person who survived impossible conditions at sea, in the jungle, underground, or in freezing mountains (e.g. خوسيه سلفادور ألفارينجا 438 يوماً تائهاً في المحيط, هاريسون أوكين 60 ساعة في جيب هوائي بسفينة غارقة بقاع المحيط, جوليان كوبكي الوحيدة الناجية من سقوط طائرة في غابات الأمازون, بون ليم 133 يوماً على طوف خشبي, إرنست شاكلتون وطاقم إندورانس في القطب الجنوبي).",
    rowInstruction:
      "Return 4 high-tension survival beats (each row has kind='headline', rank=1..4, text='1 punchy Egyptian Arabic beat under 12 words'). Beat 4 reveals how they miraculously made it out alive!",
  },
  deadly_nature: {
    label: "أخطر مواقف الطبيعة",
    segmentType: "mystery-nature",
    rowKind: "stat",
    promptHint:
      "Pick ONE terrifying yet 100% real natural phenomenon, extreme place on Earth, or deadly force of nature (e.g. بحيرة نيوس الكاميرون وانفجار غاز ثاني أكسيد الكربون الصامت, التيارات الساحبة Rip Currents, أمواج البحر المربّعة Cross Sea, كهف الكريستال العملاق بالمكسيك اللي حرارته قاتلة, صواعق بحيرة ماراكايبو, منطقة الموت في قمة إيفرست).",
    rowInstruction:
      "Return 4 dramatic rows (each row has kind='stat', label='2-4 words', valueText='2-4 words real number/fact', sub='under 7 Arabic words') explaining why it's so dangerous and the science behind it.",
  },
  what_to_do_if: {
    label: "تعمل إيه لو؟",
    segmentType: "mystery-whattodo",
    rowKind: "headline",
    promptHint:
      "Pick ONE life-saving, 100% expert-verified 'What should you actually do if...?' emergency scenario where the common instinct kills people and the scientific rule saves your life (e.g. تعمل إيه لو سحبك تيار بحري لجوه البحر Rip Current, لو عربيتك وقعت في المية وبتغرق, لو شعرك وقف فجأة في مكان مفتوح قبل صاعقة برق, لو وقعت في رمال متحركة, لو شميت ريحة غاز قوي في الشقة, لو أسانسير فقد توازنه).",
    rowInstruction:
      "Return 4 crystal-clear, verified life-saving action steps (each row has kind='headline', rank=1..4, text='1 crisp Egyptian Arabic survival step under 12 words').",
  },
};

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "ghariba-bs-haqiqia",
    type: "whatif",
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

  const isHeadlineKind = meta.rowKind === "headline";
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
