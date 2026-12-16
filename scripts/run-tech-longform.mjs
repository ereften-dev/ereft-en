import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson, fetchGeminiContent } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { generateStudioAudio } from "./generate-sfx.mjs";

/**
 * Long-Form 16:9 (1920x1080) Deep-Dive Video Generator for "تكنولوجيا على الهادي" (tech-3alhady).
 * Produces a 5-7 minute multi-chapter Egyptian Arabic explainer on a real AI tool or technology,
 * designed for regular YouTube (16:9) & Facebook videos (NOT Shorts).
 *
 * Usage:
 *   node scripts/run-tech-longform.mjs --brand=tech-3alhady
 *   node scripts/run-tech-longform.mjs --brand=tech-3alhady --topic="Google NotebookLM"
 *   node scripts/run-tech-longform.mjs --brand=tech-3alhady --voice=Fenrir --concurrency=2
 *   node scripts/run-tech-longform.mjs --brand=tech-3alhady --dry-run
 */

loadEnvFile();

const CHAPTER_GAP_SEC = 0.45;
const LAYOUT_ORDER = ["overview", "showcase", "steps", "proscons", "verdict"];

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "tech-3alhady",
    topic: "",
    voice: "auto",
    concurrency: "2",
    dryRun: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--brand=")) args.brand = arg.slice("--brand=".length);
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
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatTimestamp(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function findFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {
    // Fallback to Remotion's bundled ffmpeg
  }
  const nm = path.join(ROOT, "studio", "node_modules", "@remotion");
  try {
    for (const dir of fs.readdirSync(nm)) {
      if (!dir.startsWith("compositor-")) continue;
      for (const name of ["ffmpeg", "ffmpeg.exe"]) {
        const p = path.join(nm, dir, name);
        if (fs.existsSync(p)) return p;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function findChromeBinary() {
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : ["/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium"];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function tryCaptureToolScreenshot(toolUrl, outPngPath) {
  if (!toolUrl || !/^https?:\/\//i.test(toolUrl)) return false;
  const chrome = findChromeBinary();
  if (!chrome) {
    console.log("ℹ️  No local Chrome/Chromium binary found for tool screenshot; using clean Cyber UI card.");
    return false;
  }
  try {
    console.log(`📸 Capturing website screenshot: ${toolUrl}`);
    execFileSync(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        "--window-size=1280,800",
        "--virtual-time-budget=6000",
        `--screenshot=${outPngPath}`,
        toolUrl,
      ],
      { stdio: "ignore", timeout: 25000 }
    );
    if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 8000) {
      console.log(`✅ Captured tool screenshot (${Math.round(fs.statSync(outPngPath).size / 1024)} KB)`);
      return true;
    }
  } catch (err) {
    console.warn(`⚠️  Tool screenshot skipped (${err.message}); falling back to clean Cyber UI card.`);
  }
  return false;
}

function concatChapterAudio(chapterAudioPaths, finalWavPath, gapSec = CHAPTER_GAP_SEC) {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) throw new Error("ffmpeg is required to concatenate chapter voiceovers.");
  if (!chapterAudioPaths.length) throw new Error("No chapter audio files to concatenate.");

  const inputs = [];
  const filterParts = [];
  for (let i = 0; i < chapterAudioPaths.length; i++) {
    inputs.push("-i", chapterAudioPaths[i]);
    const padFilter = i < chapterAudioPaths.length - 1 ? `,apad=pad_dur=${gapSec}` : "";
    filterParts.push(`[${i}:a]aresample=24000,aformat=sample_fmts=s16:channel_layouts=mono${padFilter}[a${i}]`);
  }
  const concatInputs = chapterAudioPaths.map((_, i) => `[a${i}]`).join("");
  const filterComplex = `${filterParts.join(";")};${concatInputs}concat=n=${chapterAudioPaths.length}:v=0:a=1[outa]`;

  execFileSync(
    ffmpeg,
    ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filterComplex, "-map", "[outa]", "-ar", "24000", "-ac", "1", finalWavPath],
    { stdio: "inherit" }
  );
}

async function generateLongFormContent(brand, seenTopics, forcedTopic = "") {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const primaryTag = brand.primaryHashtag || "#تكنولوجيا_على_الهادي";

  const prompt = `
You are the Lead Tech Educator & High-Retention YouTube Scriptwriter for "${brand.name}" (${brand.englishName}).
We are producing a **6 to 8 minute (16:9 YouTube) Deep-Dive Explainer Video** in **natural, engaging Cairo Egyptian Arabic (عامية مصرية رايقة وسلسة ومثقفة وشيقة)**.

=== ALREADY COVERED DEEP-DIVE TOPICS (DO NOT REPEAT) ===
${seenTopics.length ? seenTopics.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(None yet)"}

=== TASK ===
${
  forcedTopic
    ? `Create a comprehensive 5-chapter deep-dive about: "${forcedTopic}"`
    : `Pick ONE real, genuinely popular, verified AI tool or new technology that Egyptian/Arab students, freelancers, or tech-curious viewers will love learning in depth (e.g. Google NotebookLM, Perplexity AI, Cursor AI, Gamma App, Notion AI, Claude Projects, n8n Automation, Obsidian, Local LLMs with Ollama, Napkin AI). Never invent a fake tool or fake URL.`
}

=== STRICT RETENTION & STRUCTURE REQUIREMENTS ===
1. Structure the episode into **EXACTLY 5 chapters** in this exact layout order:
   - Chapter 1 (\`layout: "overview"\`): **KILLER 0-15s PATTERN-INTERRUPT HOOK** (open immediately with a bold relatable pain point, jaw-dropping benefit, or myth-busting question — NO generic "أهلاً بيكم في حلقة جديدة") + **OPEN LOOP** teasing a hidden trick or honest verdict coming in Chapter 4/5 so viewers stay till the end + what the tool/tech actually is. Include 4 crisp \`bullets\`.
   - Chapter 2 (\`layout: "showcase"\`): Inside the interface / core features / how it actually works under the hood with concrete real-life examples. End with a 1-sentence curiosity bridge to Chapter 3. Include 3 crisp \`bullets\`.
   - Chapter 3 (\`layout: "steps"\`): Practical 4-step walkthrough to start using it today + one pro trick most beginners miss. End with a 1-sentence bridge to the honest pros/cons. Include EXACTLY 4 crisp \`bullets\` (one per step).
   - Chapter 4 (\`layout: "proscons"\`): Brutally honest pros vs cons & free vs paid reality (no sugarcoating). End with a 1-sentence bridge to the final verdict. Include 3 \`pros\` and 3 \`cons\`.
   - Chapter 5 (\`layout: "verdict"\`): Pay off the open loop, clearly say who should use it (and who shouldn't), give the final rating out of 10, and close with a warm YouTube CTA: "${brand.outroCta}". Include \`verdictBadge\` (e.g. "تقييم على الهادي: 9 / 10") and 3 \`bullets\`.
2. **Spoken script length:** Target **780 to 960 Arabic words total** across the 5 chapters (~155 to 195 words per chapter, split into 9 to 12 punchy, conversational Egyptian Arabic sentences in \`scriptLines\` per chapter). That produces a genuinely rich **6 to 8 minute** YouTube video!
3. **Retention pacing:**
   - Every sentence should feel like a smart friend explaining over coffee — concrete examples (مذاكرة جامعة، شغل فريلانس، تلخيص تقارير، توفير وقت), rhetorical questions ("طب ده معناه إنك مش هتحتاج...؟"), and zero robotic filler.
4. **On-screen text:** Keep every \`heading\` (4-8 words), \`summary\` (10-16 words), and every bullet/pro/con (5-11 words) crisp and scannable on 1920x1080.
5. **100% factual accuracy:** Only state verified features and real free-tier limits.
6. **YouTube SEO \`socialCopy\`:**
   - \`title\`: High-CTR YouTube Arabic title under 75 chars (curiosity + clear payoff, no hashtags).
   - \`thumbnailHook\`: 3 to 5 punchy, scroll-stopping Arabic words for the 16:9 thumbnail & opening kinetic hook.
   - \`description\`: Rich Egyptian Arabic YouTube description (2 short paragraphs + engaging question for comments; chapters will be appended automatically).
   - \`hashtags\`: ["${primaryTag}", "#تكنولوجيا", "#ذكاء_اصطناعي", ...2 specific tags].

Respond ONLY with valid JSON (no markdown fences):
{
  "topicKey": "short unique English slug e.g. google-notebooklm",
  "toolName": "Exact English Name e.g. NotebookLM",
  "toolUrl": "https://official-website.com",
  "title": "عنوان الحلقة الرئيسي على الشاشة",
  "thumbnailHook": "3-5 كلمات قوية للصورة المصغرة",
  "subtitle": "وصف مختصر في سطر واحد تحت العنوان",
  "chapters": [
    {
      "id": "ch1",
      "layout": "overview",
      "chapterTitle": "إيه هي الأداة؟",
      "heading": "...",
      "summary": "...",
      "bullets": ["...", "...", "...", "..."],
      "scriptLines": ["جملة 1...", "جملة 2...", "..."]
    },
    {
      "id": "ch2",
      "layout": "showcase",
      "chapterTitle": "جولة جوه الأداة",
      "heading": "...",
      "summary": "...",
      "bullets": ["...", "...", "..."],
      "scriptLines": ["..."]
    },
    {
      "id": "ch3",
      "layout": "steps",
      "chapterTitle": "خطوات البداية",
      "heading": "...",
      "summary": "...",
      "bullets": ["...", "...", "...", "..."],
      "scriptLines": ["..."]
    },
    {
      "id": "ch4",
      "layout": "proscons",
      "chapterTitle": "المميزات والعيوب",
      "heading": "...",
      "summary": "...",
      "pros": ["...", "...", "..."],
      "cons": ["...", "...", "..."],
      "scriptLines": ["..."]
    },
    {
      "id": "ch5",
      "layout": "verdict",
      "chapterTitle": "الخلاصة والتقييم",
      "heading": "...",
      "summary": "...",
      "verdictBadge": "تقييم على الهادي: 9 / 10",
      "bullets": ["...", "...", "..."],
      "scriptLines": ["...", "${brand.outroCta}"]
    }
  ],
  "socialCopy": {
    "title": "...",
    "description": "...",
    "hashtags": ["${primaryTag}", "#تكنولوجيا", "#ذكاء_اصطناعي"]
  }
}
`.trim();

  let draft = null;
  let lastErr = null;
  for (let attempt = 1; attempt <= 2 && !draft; attempt++) {
    try {
      const data = await fetchGeminiContent({
        apiKey,
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        label: `Tech Long-Form Deep-Dive (attempt ${attempt})`,
        body: {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
          },
        },
      });
      const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "")
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      draft = JSON.parse(raw);
    } catch (err) {
      lastErr = err;
      console.warn(`⚠️  Long-form script attempt ${attempt} failed (${err.message}); retrying...`);
    }
  }
  if (!draft) throw lastErr || new Error("Failed to generate valid long-form JSON script.");

  // Second-model technical accuracy check
  try {
    const checkPrompt = `
Verify this Egyptian Arabic 5-chapter tech deep-dive script for factual accuracy (real tool URL, real features, real free/paid details, no hallucinated claims).
If everything is accurate, return {"ok": true}.
If anything is inaccurate, return {"ok": false, "fixed": <the corrected full JSON object with the exact same schema>}.
JSON:
${JSON.stringify(draft)}
`.trim();
    const checkRes = await fetchGeminiContent({
      apiKey,
      model: process.env.FACT_CHECK_MODEL || "gemini-3.8-flash",
      label: "Long-Form Fact-Check",
      body: {
        contents: [{ parts: [{ text: checkPrompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 8192, responseMimeType: "application/json" },
      },
    });
    const checkRaw = (checkRes?.candidates?.[0]?.content?.parts?.[0]?.text || "")
      .replace(/^```json\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const verdict = JSON.parse(checkRaw);
    if (verdict && verdict.ok === false && verdict.fixed) {
      console.log("🔍 Fact-check refined a technical detail in the deep-dive script.");
      return verdict.fixed;
    }
    console.log("✅ Long-form technical fact-check passed.");
  } catch (err) {
    console.warn(`⚠️  Long-form fact-check skipped (${err.message}); keeping draft.`);
  }

  return draft;
}

async function main() {
  const args = parseArgs(process.argv);
  const brandCtx = resolveBrand(args.brand);
  const brand = brandCtx.brand;

  const seenLongformFile = path.join(brandCtx.stateDir, "seen-longform.json");
  const state = readJson(seenLongformFile, { seenTopics: [], lastRunAt: null });

  const content = await generateLongFormContent(brand, state.seenTopics || [], args.topic);
  const rawChapters = Array.isArray(content.chapters) ? content.chapters.slice(0, 5) : [];
  if (rawChapters.length < 3) {
    throw new Error(`Expected 5 chapters from Gemini, got ${rawChapters.length}.`);
  }

  const jobId = `${brandCtx.slug}-deepdive-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  const chaptersDir = path.join(outputDir, "chapters");
  fs.mkdirSync(chaptersDir, { recursive: true });

  console.log(`\n🎬 Long-Form 16:9 Deep-Dive: "${content.title}" (${content.toolName || "Tech"})`);

  // Optional real website screenshot for the showcase chapter
  const mediaPublicDir = path.join(ROOT, "studio", "public", "media");
  fs.mkdirSync(mediaPublicDir, { recursive: true });
  const sitePublicPath = path.join(mediaPublicDir, "longform-site.png");
  fs.rmSync(sitePublicPath, { force: true });
  let siteScreenshotFile = null;
  if (tryCaptureToolScreenshot(content.toolUrl, sitePublicPath)) {
    siteScreenshotFile = "media/longform-site.png";
    fs.copyFileSync(sitePublicPath, path.join(outputDir, "site-screenshot.png"));
  }

  // Generate voiceover chapter-by-chapter for crisp sync & long-form stability
  const chosenVoice = pickBrandVoice(brand.voice, args.voice);
  const voiceCfg = { ...(brand.voice || {}), voiceId: chosenVoice };

  const builtChapters = [];
  const allCaptions = [];
  const chapterAudioPaths = [];
  let cursorSec = 0;

  for (let i = 0; i < rawChapters.length; i++) {
    const ch = rawChapters[i];
    const chId = ch.id || `ch${i + 1}`;
    const layout = LAYOUT_ORDER.includes(ch.layout) ? ch.layout : LAYOUT_ORDER[i % LAYOUT_ORDER.length];
    const chDir = path.join(chaptersDir, chId);
    fs.mkdirSync(chDir, { recursive: true });

    const lines = (ch.scriptLines || []).map((l) => fixLetters(l)).filter(Boolean);
    if (!lines.length) {
      lines.push(fixLetters(ch.summary || ch.heading || ch.chapterTitle || "نكمل مع بعض."));
    }

    console.log(`\n🎙️  Chapter ${i + 1}/${rawChapters.length} [${layout}] "${ch.chapterTitle}" (${lines.length} lines)...`);
    if (i > 0) {
      // Gentle 12s pause between chapters so Gemini Free Tier TTS doesn't trip RPM rate limits
      await new Promise((r) => setTimeout(r, 12000));
    }
    const vRes = await generateNewsVoiceover(lines, voiceCfg, chDir);
    chapterAudioPaths.push(vRes.audioPath);

    const startSec = Number(cursorSec.toFixed(2));
    const endSec = Number((cursorSec + vRes.durationSec).toFixed(2));

    for (const cue of vRes.captions || []) {
      allCaptions.push({
        text: cue.text,
        startSec: Number((cursorSec + cue.startSec).toFixed(2)),
        endSec: Number((cursorSec + cue.endSec).toFixed(2)),
      });
    }

    builtChapters.push({
      id: chId,
      layout,
      chapterTitle: fixLetters(ch.chapterTitle || `فصل ${i + 1}`),
      heading: fixLetters(ch.heading || ch.chapterTitle || ""),
      summary: fixLetters(ch.summary || ""),
      startSec,
      endSec,
      bullets: Array.isArray(ch.bullets) ? ch.bullets.map((b) => fixLetters(b)).filter(Boolean) : undefined,
      pros: Array.isArray(ch.pros) ? ch.pros.map((p) => fixLetters(p)).filter(Boolean) : undefined,
      cons: Array.isArray(ch.cons) ? ch.cons.map((c) => fixLetters(c)).filter(Boolean) : undefined,
      verdictBadge: ch.verdictBadge ? fixLetters(ch.verdictBadge) : undefined,
    });

    cursorSec += vRes.durationSec + (i < rawChapters.length - 1 ? CHAPTER_GAP_SEC : 0);
  }

  const totalVoiceSec = Number(cursorSec.toFixed(2));
  const finalVoicePath = path.join(outputDir, "voiceover.wav");
  concatChapterAudio(chapterAudioPaths, finalVoicePath, CHAPTER_GAP_SEC);
  console.log(`\n🔊 Concatenated ${builtChapters.length} chapters -> ${finalVoicePath} (${totalVoiceSec.toFixed(1)}s)`);

  // Prepare studio public audio + bed + SFX
  const audioPublicDir = path.join(ROOT, "studio", "public", "audio");
  fs.rmSync(audioPublicDir, { recursive: true, force: true });
  fs.mkdirSync(audioPublicDir, { recursive: true });
  fs.copyFileSync(finalVoicePath, path.join(audioPublicDir, "voiceover.wav"));

  const fps = brand.video?.fps || 30;
  const outroSec = 5.0; // Room for YouTube End-Screen elements
  const totalSec = Math.max(45, totalVoiceSec + outroSec + 0.5);
  const durationInFrames = Math.ceil(totalSec * fps);
  const outroFrames = Math.ceil(outroSec * fps);
  generateStudioAudio(audioPublicDir, totalSec + 4, "economy");

  const remotionProps = {
    brandName: brand.name,
    brandLogo: brand.logo || "",
    tagline: brand.tagline,
    outroCta: brand.outroCta,
    episodeBadge: "شرح عميق على الهادي",
    toolName: content.toolName || content.topicKey || "AI Tool",
    toolUrl: content.toolUrl || "",
    title: fixLetters(content.title || "شرح تكنولوجيا على الهادي"),
    thumbnailHook: fixLetters(content.thumbnailHook || content.title || "شرح كامل على الهادي"),
    subtitle: fixLetters(content.subtitle || ""),
    dateLabel: formatCairoDate(),
    siteScreenshotFile,
    chapters: builtChapters,
    voiceoverFile: "audio/voiceover.wav",
    newsBedFile: "audio/news-bed.wav",
    introStingFile: "audio/intro-sting.wav",
    whooshFile: "audio/whoosh.wav",
    outroStingFile: "audio/outro-sting.wav",
    captions: allCaptions,
    durationInFrames,
    outroFrames,
  };

  const propsPath = path.join(outputDir, "props.json");
  writeJson(propsPath, remotionProps);

  // Build YouTube chapters text (required to start at 00:00)
  const ytChaptersText = builtChapters
    .map((ch, idx) => `${idx === 0 ? "00:00" : formatTimestamp(ch.startSec)} ${ch.chapterTitle}`)
    .join("\n");
  fs.writeFileSync(path.join(outputDir, "youtube-chapters.txt"), ytChaptersText + "\n", "utf8");

  const sc = content.socialCopy || {};
  const hashtags =
    Array.isArray(sc.hashtags) && sc.hashtags.length
      ? sc.hashtags
      : [brand.primaryHashtag || "#تكنولوجيا_على_الهادي", "#تكنولوجيا", "#ذكاء_اصطناعي"];
  const brandLinks = brand.links || {};
  const socialLinksLines = [
    brandLinks.youtube ? `📺 تابعنا على يوتيوب: ${brandLinks.youtube}` : "",
    brandLinks.facebook ? `📘 تابعنا على فيسبوك: ${brandLinks.facebook}` : "",
  ].filter(Boolean);

  const fullYoutubeDescription = [
    fixLetters(sc.description || content.subtitle || content.title),
    content.toolUrl ? `\n🔗 رابط الأداة: ${content.toolUrl}` : "",
    `\n⏱️ فصول الحلقة:\n${ytChaptersText}`,
    socialLinksLines.length ? `\n${socialLinksLines.join("\n")}` : "",
    `\n${hashtags.join(" ")}`,
  ]
    .filter(Boolean)
    .join("\n");

  const socialBundle = {
    jobId,
    format: "16:9-longform",
    title: fixLetters(sc.title || content.title),
    thumbnailHook: remotionProps.thumbnailHook,
    toolName: remotionProps.toolName,
    toolUrl: remotionProps.toolUrl,
    description: fullYoutubeDescription,
    chaptersText: ytChaptersText,
    hashtags,
  };
  writeJson(path.join(outputDir, "social-copy.json"), socialBundle);
  fs.writeFileSync(
    path.join(outputDir, "social-copy.md"),
    [
      `# ${socialBundle.title}`,
      "",
      `**المدة:** ${formatTimestamp(totalSec)} | **الصوت:** ${chosenVoice} | **الأداة:** ${remotionProps.toolName}`,
      remotionProps.toolUrl ? `**الرابط:** ${remotionProps.toolUrl}` : "",
      "",
      "## فصول اليوتيوب (Chapters)",
      "```",
      ytChaptersText,
      "```",
      "",
      "## وصف اليوتيوب وفيسبوك",
      fullYoutubeDescription,
    ]
      .filter(Boolean)
      .join("\n"),
    "utf8"
  );

  writeJson(path.join(outputDir, "longform-job.json"), {
    jobId,
    brand: brandCtx.slug,
    topicKey: content.topicKey || content.toolName || content.title,
    toolName: remotionProps.toolName,
    voice: chosenVoice,
    durationSec: Number(totalSec.toFixed(2)),
    chaptersCount: builtChapters.length,
    hasSiteScreenshot: Boolean(siteScreenshotFile),
    createdAt: new Date().toISOString(),
  });

  if (!args.dryRun) {
    const videoOutPath = path.join(outputDir, "video-16x9.mp4");
    const thumbOutPath = path.join(outputDir, "thumbnail-16x9.png");
    const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
    const isWin = process.platform === "win32";

    const renderArgs = [
      "remotion",
      "render",
      "src/index.ts",
      "TechLongForm",
      videoOutPath,
      `--props=${propsPath}`,
      "--codec=h264",
      "--crf=20",
      "--pixel-format=yuv420p",
      `--concurrency=${args.concurrency}`,
    ];
    console.log(
      `\n🎬 Rendering 16:9 Long-Form Video (${formatTimestamp(totalSec)}, ${durationInFrames} frames)...`
    );
    execFileSync(npxCmd, isWin ? renderArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : renderArgs, {
      stdio: "inherit",
      cwd: path.join(ROOT, "studio"),
      shell: isWin,
    });
    console.log(`✅ Rendered 16:9 video -> ${videoOutPath}`);

    const stillArgs = ["remotion", "still", "src/index.ts", "TechLongFormCover", thumbOutPath, `--props=${propsPath}`];
    try {
      execFileSync(npxCmd, isWin ? stillArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : stillArgs, {
        stdio: "inherit",
        cwd: path.join(ROOT, "studio"),
        shell: isWin,
      });
      console.log(`🖼️  Rendered 16:9 YouTube thumbnail -> ${thumbOutPath}`);
    } catch (err) {
      console.warn(`⚠️  Thumbnail skipped: ${err.message}`);
    }

    const topicEntry = fixLetters(content.topicKey || content.toolName || content.title);
    const nextTopics = [topicEntry, ...(state.seenTopics || []).filter((t) => t !== topicEntry)].slice(0, 200);
    writeJson(seenLongformFile, { seenTopics: nextTopics, lastRunAt: new Date().toISOString() });
    console.log(`💾 Updated ${path.relative(ROOT, seenLongformFile)}`);
  } else {
    console.log("🧪 Dry run complete — skipped Remotion render & seen-longform state update.");
  }
}

main().catch((err) => {
  console.error("❌ Long-Form Deep-Dive Error:", err.message);
  process.exit(1);
});
