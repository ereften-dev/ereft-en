import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, loadEnvFile, readJson, writeJson, fetchGeminiContent, fetchWithTimeout } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { generateNewsVoiceover, pickBrandVoice } from "./generate-voiceover.mjs";
import { generateStudioAudio } from "./generate-sfx.mjs";
import { imageSize } from "./prepare-media.mjs";

/**
 * Long 16:9 news video for "عرفت إن؟" (owner 2026-12-19): one big story told in chapters, from checked facts.
 *
 *   node scripts/run-news-longform.mjs --story=stories/talkha-bridge.json     a story written and checked by hand
 *   node scripts/run-news-longform.mjs --facts="..." --images="url1 url2"     Gemini writes it from these facts ONLY
 *   --voice=Autonoe  --concurrency=2  --dry-run (no render)
 *
 * The output (outputs/ereft-en-longnews-*) has video-16x9.mp4, thumbnail-16x9.png and social-copy.json,
 * which is what publish-postiz.mjs needs.
 */
loadEnvFile();

const GAP_SEC = 0.45;
const OUTRO_SEC = 5;

function arg(name, fallback = "") {
  const hit = process.argv.slice(2).find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
}

const stamp = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

async function geminiJson(prompt, label, model) {
  const data = await fetchGeminiContent({
    apiKey: process.env.GEMINI_API_KEY,
    model,
    label,
    timeoutMs: 90000,
    body: { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: "application/json" } },
  });
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
}

/** Writes the story from the given facts, then a second model removes anything the facts do not say. */
async function storyFromFacts(facts, images, source) {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is missing.");
  const draft = await geminiJson(
    `
You write one long news video for the Egyptian news page "عرفت إن؟", in light Cairo Egyptian Arabic.
Use ONLY the facts below. Never add a number, name, date, cause, accusation or quote that is not there. If the facts are short, the video is short: do not fill.
Say who said each important claim, but write a source's name ONLY if it is a government body (a ministry, an authority, a governorate); never the name of a newspaper, site, channel or agency (owner 2026-12-19). The last chapter says honestly what is not known yet, and asks the viewers one question.
Do not exaggerate (for example "هبوط" must not become "انهيار").

FACTS:
${facts}

Return ONLY JSON:
{"hook":"3-7 words","subtitle":"one line","chapters":[{"chapterTitle":"2-4 words","heading":"5-9 words","bullets":["3-4 bullets, 4-10 words each"],"scriptLines":["4-7 short spoken sentences"]}],
"socialCopy":{"title":"under 90 characters","caption":"the full story as a long post, 900-1500 characters, short paragraphs","threadsParts":["3-5 parts, each under 450 characters"],"hashtags":["#عرفت_إن","2-3 more"]}}
Write 4 or 5 chapters. The first spoken sentence is the strongest fact, with no greeting.`.trim(),
    "Long news script",
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
  );
  // No check = no video: a long news video must not go out with invented details.
  const checked = await geminiJson(
    `
Compare this news script with the facts. Remove or correct every claim, number, name, cause or accusation the facts do not support, everywhere (chapters and socialCopy). Keep the same JSON schema and the Egyptian Arabic.
Return ONLY {"story": <the full corrected JSON>}.
FACTS:
${facts}
SCRIPT:
${JSON.stringify(draft)}`.trim(),
    "Long news fact-check",
    process.env.FACT_CHECK_MODEL || "gemini-3.8-flash"
  );
  if (!checked?.story?.chapters?.length) throw new Error("The fact-check gave no story.");
  return { ...checked.story, images, source };
}

async function downloadImages(urls, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const [i, url] of urls.entries()) {
    if (!/^https?:/.test(url)) {
      // A picture kept in the repo: some news sites refuse downloads from GitHub (Ahram, 403).
      const name = `long-${i}${path.extname(url)}`;
      fs.copyFileSync(path.join(ROOT, url), path.join(dir, name));
      files.push(`media/${name}`);
      continue;
    }
    const res = await fetchWithTimeout(url, { headers: { "User-Agent": "Mozilla/5.0" } }, 30000);
    if (!res.ok) throw new Error(`Image ${i + 1} failed (${res.status}): ${url}`);
    const type = res.headers.get("content-type") || "";
    const name = `long-${i}.${/png/.test(type) ? "png" : /webp/.test(type) ? "webp" : "jpg"}`;
    fs.writeFileSync(path.join(dir, name), Buffer.from(await res.arrayBuffer()));
    const size = imageSize(path.join(dir, name));
    console.log(`🖼️  Image ${i + 1}: ${size ? `${size.w}x${size.h}` : type}`);
    files.push(`media/${name}`);
  }
  return files;
}

function joinAudio(files, out) {
  const inputs = files.flatMap((f) => ["-i", f]);
  const parts = files.map((_, i) => `[${i}:a]aresample=24000,aformat=sample_fmts=s16:channel_layouts=mono${i < files.length - 1 ? `,apad=pad_dur=${GAP_SEC}` : ""}[a${i}]`);
  const filter = `${parts.join(";")};${files.map((_, i) => `[a${i}]`).join("")}concat=n=${files.length}:v=0:a=1[o]`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filter, "-map", "[o]", "-ar", "24000", "-ac", "1", out], { stdio: "inherit" });
}

function remotion(args) {
  const isWin = process.platform === "win32";
  const all = ["remotion", ...args];
  execFileSync(isWin ? "npx.cmd" : "npx", isWin ? all.map((a) => (a.includes(" ") ? `"${a}"` : a)) : all, {
    stdio: "inherit",
    cwd: path.join(ROOT, "studio"),
    shell: isWin,
  });
}

async function main() {
  const brandCtx = resolveBrand("ereft-en");
  const { brand } = brandCtx;
  const storyFile = arg("story");
  const facts = arg("facts").trim();
  if (!storyFile && !facts) throw new Error("Give --story=stories/<file>.json or --facts=\"...\".");
  const urls = arg("images").split(/[\s,]+/).filter((u) => /^https?:\/\//.test(u));
  const story = storyFile ? readJson(path.resolve(ROOT, storyFile)) : await storyFromFacts(facts, urls, arg("source"));
  if (!story?.chapters?.length) throw new Error("The story has no chapters.");
  if (!story.images?.length) throw new Error("The story needs at least one picture.");

  const jobId = `ereft-en-longnews-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const outputDir = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(outputDir, { recursive: true });
  const images = await downloadImages(story.images, path.join(ROOT, "studio", "public", "media"));

  const voiceId = pickBrandVoice(brand.voice, arg("voice", "auto"));
  const chapters = [];
  const captions = [];
  const audio = [];
  let cursor = 0;
  for (const [i, ch] of story.chapters.entries()) {
    const id = `ch${i + 1}`;
    if (i > 0) await new Promise((r) => setTimeout(r, 12000)); // free voice limit per minute
    console.log(`\n🎙️  Chapter ${i + 1}/${story.chapters.length}: ${ch.chapterTitle}`);
    const voice = await generateNewsVoiceover(ch.scriptLines.map(fixLetters), { ...brand.voice, voiceId }, path.join(outputDir, "chapters", id));
    audio.push(voice.audioPath);
    for (const c of voice.captions) captions.push({ text: c.text, startSec: cursor + c.startSec, endSec: cursor + c.endSec });
    chapters.push({
      id,
      chapterTitle: fixLetters(ch.chapterTitle),
      heading: fixLetters(ch.heading),
      bullets: (ch.bullets || []).map(fixLetters),
      imageIdx: ch.imageIdx || [],
      startSec: cursor,
      endSec: cursor + voice.durationSec,
    });
    cursor += voice.durationSec + GAP_SEC;
  }

  const audioDir = path.join(ROOT, "studio", "public", "audio");
  fs.rmSync(audioDir, { recursive: true, force: true });
  fs.mkdirSync(audioDir, { recursive: true });
  joinAudio(audio, path.join(audioDir, "voiceover.wav"));
  const totalSec = cursor + OUTRO_SEC;
  generateStudioAudio(audioDir, totalSec + 3, "default");

  const propsPath = path.join(outputDir, "props.json");
  writeJson(propsPath, {
    brandName: brand.name,
    outroCta: brand.outroCta,
    episodeBadge: story.badge || "الحكاية كاملة",
    hook: fixLetters(story.hook),
    subtitle: fixLetters(story.subtitle || ""),
    dateLabel: new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long", year: "numeric" }).format(new Date()),
    images,
    imageCredit: story.imageCredit || "",
    chapters,
    captions,
    voiceoverFile: "audio/voiceover.wav",
    newsBedFile: "audio/news-bed.wav",
    whooshFile: "audio/whoosh.wav",
    durationInFrames: Math.ceil(totalSec * 30),
    outroFrames: OUTRO_SEC * 30,
  });

  const sc = story.socialCopy || {};
  const chaptersText = chapters.map((c) => `${stamp(c.startSec)} ${c.chapterTitle}`).join("\n");
  writeJson(path.join(outputDir, "social-copy.json"), {
    jobId,
    format: "16:9-longnews",
    title: sc.title || story.hook,
    caption: sc.caption || "",
    shortCaption: sc.threadsParts?.[0] || sc.title || story.hook,
    threadsParts: sc.threadsParts || [],
    hashtags: sc.hashtags || ["#عرفت_إن"],
    sourceName: story.source || "",
    youtubeExtra: `⏱️ الفصول:\n${chaptersText}`,
  });
  fs.writeFileSync(
    path.join(outputDir, "social-copy.md"),
    [`# ${sc.title || story.hook}`, "", ...story.chapters.flatMap((c) => [`## ${c.chapterTitle}`, ...c.scriptLines.map((l) => `- ${l}`), ""]), "## البوست", sc.caption || "", "", "## Threads", ...(sc.threadsParts || [])].join("\n"),
    "utf8"
  );
  if (process.argv.includes("--dry-run")) return;

  console.log(`\n🎬 Rendering the long news video (${stamp(totalSec)})...`);
  remotion(["render", "src/index.ts", "EreftEnLongNews", path.join(outputDir, "video-16x9.mp4"), `--props=${propsPath}`, "--codec=h264", "--crf=21", "--pixel-format=yuv420p", `--concurrency=${arg("concurrency", "2")}`]);
  remotion(["still", "src/index.ts", "EreftEnLongNewsCover", path.join(outputDir, "thumbnail-16x9.png"), `--props=${propsPath}`]);
  fs.writeFileSync(path.join(ROOT, "outputs", ".latest-longnews"), path.relative(ROOT, outputDir).replace(/\\/g, "/"), "utf8");
  console.log(`✅ Long news video ready -> ${outputDir}`);
}

main().catch((err) => {
  console.error("❌ Long news video error:", err.message);
  process.exit(1);
});
