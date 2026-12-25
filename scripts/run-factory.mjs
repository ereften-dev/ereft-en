import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fetchAllFreshNews } from "./fetchers/index.mjs";
import { dropInventedContacts, isRepeatJob, selectAndScriptNews } from "./select-and-script.mjs";
import { askIfRepeat, findRepeat, rememberStory } from "./lib/repeat.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { prepareNewsMedia, prepareStoryImages } from "./prepare-media.mjs";
import { generateStudioAudio, resolveAudioMood } from "./generate-sfx.mjs";

loadEnvFile();

function parseArgs(argv) {
  const args = {
    brand: process.env.BRAND || "ereft-en",
    manualNews: "",
    story: "", // stories/*.json: a short story written and checked by hand, with its own pictures
    voice: "auto",
    concurrency: "2",
    dryRun: false,
    preflight: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--brand=")) args.brand = arg.slice("--brand=".length);
    else if (arg.startsWith("--manual-news=")) args.manualNews = arg.slice("--manual-news=".length);
    else if (arg.startsWith("--story=")) args.story = arg.slice("--story=".length);
    else if (arg.startsWith("--voice=")) args.voice = arg.slice("--voice=".length);
    else if (arg.startsWith("--concurrency=")) args.concurrency = arg.slice("--concurrency=".length);
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--preflight") args.preflight = true;
  }
  return args;
}

function formatCairoDate() {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      day: "numeric",
      month: "long",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const brandCtx = resolveBrand(args.brand);
  const brand = brandCtx.brand;
  const statePath = brandCtx.seenNewsFile;
  const state = readJson(statePath, { seenIds: [], recentHeadlines: [], lastRunAt: null });

  let candidates = [];
  const story = args.story ? readJson(path.resolve(ROOT, args.story)) : null;
  if (args.story && (!story?.scriptLines?.length || !story.images?.length)) throw new Error("The story file needs scriptLines and images.");
  if (!args.manualNews && !story) {
    const fetched = await fetchAllFreshNews({
      sourcesFile: brandCtx.sourcesFile,
      seenNewsFile: brandCtx.seenNewsFile,
    });
    candidates = fetched.fresh;
    if (args.preflight) {
      const hasNews = candidates.length > 0;
      console.log(`⚡ Preflight: ${candidates.length} fresh unseen news item(s).`);
      if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `has_news=${hasNews}\n`, "utf8");
      }
      return;
    }
    if (candidates.length === 0) {
      console.log("ℹ️  No fresh unseen news found in this cycle. Exiting cleanly.");
      return;
    }
  } else {
    if (args.preflight) {
      console.log("⚡ Preflight: manual news provided.");
      if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, "has_news=true\n", "utf8");
      }
      return;
    }
    console.log("✍️  Running in manual news mode.");
  }

  // 1. Select best story & generate Egyptian Arabic script
  const usedStories = state.recentStories || [];
  let scripted = story || await selectAndScriptNews(candidates, state.recentHeadlines || [], args.manualNews, [], brandCtx, usedStories);
  // Breaking news reported by one channel only is not used (owner 2026-12-06):
  // ask Gemini once more without that story.
  if (scripted?.unconfirmedBreakingId) {
    scripted = await selectAndScriptNews(candidates, state.recentHeadlines || [], args.manualNews, [
      scripted.unconfirmedBreakingId,
    ], brandCtx, usedStories);
    if (scripted?.unconfirmedBreakingId) scripted = null;
  }
  // The same story is never posted twice (owner 2026-12-25), on any page: words and numbers first, then the model reads both.
  if (!args.manualNews && !story) {
    const tried = [];
    let tries = 0;
    while (scripted) {
      const item = scripted.sourceItem;
      const used =
        (brand.niche === "jobs" && isRepeatJob(scripted.headline, state.recentHeadlines || []) && { headline: scripted.headline }) ||
        findRepeat({ title: scripted.headline, text: `${item.title}\n${item.text}` }, usedStories, brand.niche) ||
        (await askIfRepeat({
          apiKey: process.env.GEMINI_API_KEY,
          model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
          item, scripted, stories: usedStories, niche: brand.niche,
        }));
      if (!used) break;
      console.log(`⏭️  Already posted ("${used.headline || used.title}"), not again: "${scripted.headline}"`);
      // The copies of this story on other sites go out with it.
      tried.push(item.id, ...candidates.filter((c) => findRepeat(c, [{ title: item.title, text: item.text.slice(0, 300) }], brand.niche)).map((c) => c.id));
      scripted = tries++ < 3
        ? await selectAndScriptNews(candidates, state.recentHeadlines || [], "", tried, brandCtx, usedStories)
        : null;
      if (scripted?.unconfirmedBreakingId) scripted = null;
    }
  }
  if (!scripted) {
    console.log("ℹ️  No suitable news story selected this cycle. Exiting cleanly.");
    return;
  }

  const jobPrefix = brandCtx.isDefault ? "news" : `${brandCtx.slug}-news`;
  const jobId = `${jobPrefix}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n📰 Selected Story [${scripted.category}] from ${scripted.sourceItem.sourceName}:`);
  console.log(`   "${scripted.headline}"\n`);

  // 2. Choose voice & generate Egyptian Arabic voiceover
  // Autonoe and Gacrux take turns (owner 2026-12-06); another voice only if picked by hand.
  const chosenVoice =
    pickBrandVoice(brand.voice, args.voice);

  const voiceResult = await generateNewsVoiceover(
    scripted.scriptLines,
    { ...(brand.voice || {}), voiceId: chosenVoice },
    outputDir
  );

  // 3. Prepare audio & visual media inside studio/public/
  const audioPublicDir = path.join(ROOT, "studio", "public", "audio");
  const mediaPublicDir = path.join(ROOT, "studio", "public", "media");
  fs.rmSync(audioPublicDir, { recursive: true, force: true });
  fs.mkdirSync(audioPublicDir, { recursive: true });

  fs.copyFileSync(voiceResult.audioPath, path.join(audioPublicDir, voiceResult.audioFilename));

  const fps = brand.video?.fps || 30;
  const outroSec = brand.video?.outroSec || 2.4;
  // Never cut the voice (owner 2026-12-06: the top 5 lost its last story).
  // The video is as long as the voice; maxDurationSec only warns.
  const totalSec = Math.max(brand.video?.minDurationSec || 12, voiceResult.durationSec + outroSec + 0.6);
  if (totalSec > (brand.video?.maxDurationSec || 60)) {
    console.warn(`⚠️  Video is ${totalSec.toFixed(1)} s, longer than the ${brand.video?.maxDurationSec || 60} s target (voice not cut).`);
  }
  const durationInFrames = Math.ceil(totalSec * fps);
  const outroFrames = Math.ceil(outroSec * fps);

  const mood = resolveAudioMood(scripted.category, scripted.isBreaking);
  generateStudioAudio(audioPublicDir, totalSec + 3, mood);

  const mediaPrep = story ? prepareStoryImages(story.images, mediaPublicDir) : await prepareNewsMedia(
    scripted.sourceItem,
    scripted.visualKeywords,
    totalSec,
    mediaPublicDir
  );

  // 4. Build Remotion props & save metadata
  const catStyle = brand.categories?.[scripted.category] || { bg: brand.colors?.accentRed || "#E63946", fg: "#FFFFFF" };
  const remotionProps = {
    brandName: brand.name,
    brandStyle: brand.stylePreset || "default",
    brandMark: brand.mark || "؟",
    brandLogo: brand.logo || "",
    tagline: brand.tagline,
    outroCta: brand.outroCta,
    category: scripted.category,
    categoryBg: catStyle.bg,
    categoryFg: catStyle.fg,
    isBreaking: scripted.isBreaking,
    headline: scripted.headline,
    subheadline: scripted.subheadline,
    tickerText: scripted.tickerText,
    sourceName: scripted.sourceItem.sourceName,
    dateLabel: scripted.dateLabel || formatCairoDate(),
    mediaMode: mediaPrep.mediaMode,
    videoFile: mediaPrep.videoFile,
    imageFiles: mediaPrep.imageFiles,
    imageFits: mediaPrep.imageFits || [],
    imageRatios: mediaPrep.imageRatios || [],
    voiceoverFile: `audio/${voiceResult.audioFilename}`,
    newsBedFile: "audio/news-bed.wav",
    introStingFile: "audio/intro-sting.wav",
    whooshFile: "audio/whoosh.wav",
    popFile: "audio/pop.wav",
    outroStingFile: "audio/outro-sting.wav",
    captions: voiceResult.captions,
    hook: scripted.hook || "",
    engagementQuestion: scripted.engagementQuestion || "",
    keyNumber: scripted.keyNumber || null,
    location: scripted.location || null,
    jobCard: scripted.jobCard || null,
    mediaCredit: mediaPrep.credit || "",
    durationInFrames,
    outroFrames,
  };

  const propsPath = path.join(outputDir, "props.json");
  writeJson(propsPath, remotionProps);
  writeJson(path.join(outputDir, "news-job.json"), {
    jobId,
    createdAt: new Date().toISOString(),
    voice: chosenVoice,
    mediaMode: mediaPrep.mediaMode,
    durationSec: Number(totalSec.toFixed(2)),
    ...scripted,
  });

  // Save social copy bundle (JSON + readable Markdown)
  // No links to our own pages in any caption, on any brand or platform (owner 2026-12-20).
  const brandLinks = {};
  const channelFooter = [
    brandLinks.youtube ? `📺 ${brand.youtubeLinkLabel || "الفيديوهات الطويلة على يوتيوب"}: ${brandLinks.youtube}` : "",
    brandLinks.facebook ? `📘 تابعنا على فيسبوك: ${brandLinks.facebook}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  // No phone numbers in any caption, on any brand (owner 2026-12-20).
  const baseCaption = dropInventedContacts(scripted.socialCopy?.caption || "", "", true);
  if (scripted.socialCopy?.shortCaption) scripted.socialCopy.shortCaption = dropInventedContacts(scripted.socialCopy.shortCaption, "", true);
  const fullCaption = channelFooter ? `${baseCaption}\n\n${channelFooter}`.trim() : baseCaption;

  const socialBundle = {
    jobId,
    sourceName: scripted.sourceItem.sourceName,
    sourceUrl: scripted.sourceItem.url,
    ...scripted.socialCopy,
    caption: fullCaption,
  };
  writeJson(path.join(outputDir, "social-copy.json"), socialBundle);
  const md = [
    `# ${scripted.headline}`,
    "",
    `**التصنيف:** ${scripted.category} | **المصدر:** ${scripted.sourceItem.sourceName}`,
    "",
    "## السكريبت (عامية مصرية)",
    scripted.scriptLines.map((l) => `- ${l}`).join("\n"),
    "",
    "## على الشاشة",
    `- كلام البداية: ${scripted.hook || "(مفيش)"}`,
    `- الرقم: ${scripted.keyNumber ? `${scripted.keyNumber.prefix}${scripted.keyNumber.value} ${scripted.keyNumber.suffix} (${scripted.keyNumber.label})` : "(مفيش)"}`,
    `- المكان: ${scripted.location ? scripted.location.name : "(مفيش)"}`,
    `- سؤال التفاعل: ${scripted.engagementQuestion || "(مفيش)"}`,
    ...(scripted.confirmedBy?.length ? [`- عاجل، أكدته كمان: ${scripted.confirmedBy.join("، ")}`] : []),
    ...(mediaPrep.credit ? [`- الخلفية: ${mediaPrep.credit}`] : []),
    "",
    "## الكابشن (TikTok / Reels / Facebook / YouTube)",
    socialBundle.caption,
    "",
    "## الكابشن المختصر (X / Threads)",
    socialBundle.shortCaption,
    "",
    "## الهاشتاجات",
    (socialBundle.hashtags || []).join(" "),
  ].join("\n");
  fs.writeFileSync(path.join(outputDir, "social-copy.md"), md, "utf8");

  // 5. Render 9:16 video with Remotion
  const videoOutPath = path.join(outputDir, "reel-9x16.mp4");
  if (!args.dryRun) {
    console.log(`\n🎬 Rendering 9:16 News Reel (${totalSec.toFixed(1)}s, ${durationInFrames} frames)...`);
    const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
    // Run inside studio/: Remotion finds src/index.ts, remotion.config.ts and
    // public/ (voice-over, images) relative to the folder it runs in.
    // Output and props paths are absolute, so they still land in outputs/.
    const isWin = process.platform === "win32";
    const renderArgs = [
      "remotion",
      "render",
      "src/index.ts",
      "EreftEnNewsReel",
      videoOutPath,
      `--props=${propsPath}`,
      "--codec=h264",
      "--crf=19",
      "--pixel-format=yuv420p",
      `--concurrency=${args.concurrency}`,
    ];
    execFileSync(
      npxCmd,
      // Windows needs a shell to start npx.cmd, so quote paths with spaces there.
      isWin ? renderArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : renderArgs,
      {
        stdio: "inherit",
        cwd: path.join(ROOT, "studio"),
        shell: isWin,
      }
    );
    console.log(`✅ Rendered video -> ${videoOutPath}`);

    // 5b. Render 9:16 cover thumbnail (cover.png)
    const coverOutPath = path.join(outputDir, "cover.png");
    const stillArgs = [
      "remotion",
      "still",
      "src/index.ts",
      "EreftEnNewsCover",
      coverOutPath,
      `--props=${propsPath}`,
    ];
    try {
      execFileSync(
        npxCmd,
        isWin ? stillArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : stillArgs,
        {
          stdio: "inherit",
          cwd: path.join(ROOT, "studio"),
          shell: isWin,
        }
      );
      console.log(`🖼️  Rendered cover thumbnail -> ${coverOutPath}`);
    } catch (coverErr) {
      console.warn(`⚠️  Cover thumbnail skipped: ${coverErr.message}`);
    }

    // Mark latest job for Postiz publisher
    fs.writeFileSync(
      brandCtx.latestJobFile,
      path.relative(ROOT, outputDir).replace(/\\/g, "/"),
      "utf8"
    );

    // Update seen-news.json so this story is never repeated
    const nextSeenIds = [
      scripted.sourceItem.id,
      ...(state.seenIds || []).filter((id) => id !== scripted.sourceItem.id),
    ].slice(0, 400);
    const nextHeadlines = [
      scripted.headline,
      ...(state.recentHeadlines || []).filter((h) => h !== scripted.headline),
    ].slice(0, 40);

    writeJson(statePath, {
      seenIds: nextSeenIds,
      recentHeadlines: nextHeadlines,
      recentStories: [rememberStory(scripted), ...usedStories].slice(0, 120),
      lastRunAt: new Date().toISOString(),
    });
    console.log(`💾 Updated ${path.relative(ROOT, statePath)}`);
  } else {
    console.log("🧪 Dry run complete — skipped Remotion render & state update.");
  }
}

main().catch((err) => {
  console.error("❌ News Factory Error:", err.message);
  process.exit(1);
});
