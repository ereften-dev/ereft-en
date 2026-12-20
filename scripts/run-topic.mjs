#!/usr/bin/env node
/**
 * Short news video from a TITLE only (owner 2026-12-20):
 *   node scripts/run-topic.mjs --topic="حريق في فرح بالسويس" [--images="url url"] [--concurrency=4]
 * 1. Gemini searches the web (Google Search tool) for the topic and lists the pages it used.
 * 2. We open those pages: article text + pictures (no logos, sharp enough, no duplicates).
 * 3. Gemini writes the story ONLY from those texts (same rules as the hand-made stories).
 * 4. The story file goes to run-factory.mjs --story, which renders the 9:16 video.
 * Nothing is published here; the workflow decides (publish mode).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { ROOT, loadEnvFile, writeJson, fetchWithTimeout, fetchGeminiContent, decodeHtmlEntities, stripHtml } from "./lib/env.mjs";
import { imageSize, isSharpEnough, biggerVariant } from "./prepare-media.mjs";
import { fixLetters } from "./select-and-script.mjs";

loadEnvFile();

const args = { topic: "", images: "", concurrency: "4" };
for (const a of process.argv.slice(2)) {
  if (a.startsWith("--topic=")) args.topic = a.slice(8);
  else if (a.startsWith("--images=")) args.images = a.slice(9);
  else if (a.startsWith("--concurrency=")) args.concurrency = a.slice(14);
}
if (!args.topic.trim()) throw new Error("Give the news title: --topic=...");
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");

const UA = "Mozilla/5.0 (compatible; ereft-en-news-bot/1.0)";
const BAD_IMG = /logo|icon|avatar|sprite|banner|placeholder|pixel|ads?\/|\/ad[s_-]|facebook|twitter|whatsapp|default|favicon|\.svg/i;
const textOf = (data) => (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");

/* ---- 1. search ---- */
// Bing News RSS: free, no key, and the real article address is inside each link (url=...).
// (Gemini's Google Search tool is not free: its quota is 0 on the free key, 2026-12-20.)
async function searchWeb(topic) {
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(topic)}&format=rss&setlang=ar&cc=EG`;
  const res = await fetchWithTimeout(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; ereft-en-news-bot/1.0)" } }, 25000, 2);
  if (!res.ok) throw new Error(`news search failed (${res.status})`);
  const xml = await res.text();
  const maxAgeMs = 4 * 24 * 3600 * 1000;
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map((m) => {
      const link = decodeHtmlEntities((m[1].match(/<link>([^<]+)/) || [])[1] || "");
      const real = (link.match(/[?&]url=([^&]+)/) || [])[1];
      return {
        title: decodeHtmlEntities(stripHtml((m[1].match(/<title>([^<]+)/) || [])[1] || "")),
        description: decodeHtmlEntities(stripHtml((m[1].match(/<description>([\s\S]*?)<\/description>/) || [])[1] || "")),
        url: real ? decodeURIComponent(real) : "",
        date: Date.parse((m[1].match(/<pubDate>([^<]+)/) || [])[1] || ""),
      };
    })
    .filter((i) => i.url && (!Number.isFinite(i.date) || Date.now() - i.date < maxAgeMs));
  const urls = [...new Set(items.map((i) => i.url))].slice(0, 8);
  const notes = items.slice(0, 12).map((i) => `- ${i.title}${i.description ? `: ${i.description}` : ""}`).join("\n");
  return { notes, urls };
}

/* ---- 2. open the pages ---- */
function meta(html, prop) {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i"))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i"));
  return m ? decodeHtmlEntities(m[1]) : "";
}

async function readPage(url) {
  try {
    const res = await fetchWithTimeout(url, { headers: { "User-Agent": UA, "Accept-Language": "ar,en;q=0.5" }, redirect: "follow" }, 20000, 1);
    if (!res.ok) return null;
    const html = await res.text();
    const finalUrl = res.url || url;
    const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => stripHtml(m[1]).trim()).filter((t) => t.length > 40);
    const imgs = new Set();
    const og = meta(html, "og:image");
    if (og) imgs.add(new URL(og, finalUrl).href);
    for (const m of html.matchAll(/<img[^>]+(?:data-src|src)=["']([^"']+\.(?:jpe?g|webp|png)[^"']*)["']/gi)) {
      try { imgs.add(new URL(m[1], finalUrl).href); } catch { /* bad url */ }
    }
    return {
      url: finalUrl,
      host: new URL(finalUrl).host,
      title: meta(html, "og:title") || stripHtml((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ""),
      text: paragraphs.join("\n").slice(0, 5000),
      images: [...imgs].filter((u) => !BAD_IMG.test(u)),
    };
  } catch (err) {
    console.warn(`⚠️  Could not read ${url}: ${err.message}`);
    return null;
  }
}

/* ---- 3. pictures ---- */
async function collectImages(candidates, dir, max = 6) {
  fs.mkdirSync(dir, { recursive: true });
  const seen = new Set();
  const out = [];
  for (const raw of candidates) {
    if (out.length >= max) break;
    for (const url of [...new Set([biggerVariant(raw), raw].filter(Boolean))]) {
      try {
        const res = await fetchWithTimeout(url, { headers: { "User-Agent": UA } }, 20000, 1);
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 15000) continue;
        const hash = crypto.createHash("md5").update(buf).digest("hex");
        if (seen.has(hash)) break;
        const ext = /webp/i.test(url) ? ".webp" : /png/i.test(url) ? ".png" : ".jpg";
        const file = path.join(dir, `${out.length}${ext}`);
        fs.writeFileSync(file, buf);
        if (!isSharpEnough(file)) { fs.rmSync(file); continue; }
        // Same picture in another size (same shape): keep one.
        const s = imageSize(file);
        if (s.w / s.h > 2.2 || s.w / s.h < 0.45) { fs.rmSync(file); break; } // thin banners and strips
        const shape = `${Math.round((s.w / s.h) * 20)}`;
        if (out.some((o) => o.shape === shape && Math.abs(o.bytes - buf.length) < buf.length * 0.5)) { fs.rmSync(file); break; }
        seen.add(hash);
        out.push({ file, shape, bytes: buf.length, from: raw });
        break;
      } catch { /* try the next variant */ }
    }
  }
  return out;
}

/** Gemini looks at the pictures and drops the ones that are not about the event (stock handcuffs, ads, portraits, logos). */
async function vetImages(topic, imgs) {
  if (imgs.length === 0) return imgs;
  const parts = [{
    text: `News topic: "${topic}". Below are ${imgs.length} candidate pictures, numbered 0 to ${imgs.length - 1} in order.
For each, decide if it can illustrate THIS news story honestly: a photo of the event, the place, the damage, the rescue, or a very close scene.
Reject (keep=false): logos, ads, screenshots with big text, stock/illustration pictures of other things (handcuffs, gavels, generic crowds), portraits of people, pictures of a different event, very blurry ones, pictures with a visible watermark of a news site or a channel logo.
Respond ONLY with JSON: {"pictures": [{"index": 0, "keep": true, "why": "short"}]}`,
  }];
  for (const [i, img] of imgs.entries()) {
    parts.push({ text: `Picture ${i}:` });
    parts.push({ inline_data: { mime_type: /\.webp$/i.test(img.file) ? "image/webp" : /\.png$/i.test(img.file) ? "image/png" : "image/jpeg", data: fs.readFileSync(img.file).toString("base64") } });
  }
  try {
    const data = await fetchGeminiContent({
      apiKey,
      label: "Picture check",
      timeoutMs: 120000,
      body: { contents: [{ parts }], generationConfig: { temperature: 0, responseMimeType: "application/json" } },
    });
    const verdict = JSON.parse(textOf(data).replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    const keep = new Set((verdict.pictures || []).filter((p) => p.keep === true).map((p) => p.index));
    for (const p of verdict.pictures || []) console.log(`   picture ${p.index}: ${p.keep ? "keep" : "drop"} (${p.why || ""})`);
    return imgs.filter((_, i) => keep.has(i));
  } catch (err) {
    console.warn(`⚠️  Picture check failed (${err.message}); keeping all pictures.`);
    return imgs;
  }
}

/* ---- 4. write the story ---- */
async function writeStory(topic, notes, pages) {
  const sources = pages.map((p, i) => `--- page ${i + 1} (${p.host}) ---\n${p.title}\n${p.text}`).join("\n\n");
  const prompt = `
You write a short news video (about 35-40 seconds) for the Egyptian channel "عرفت إن؟", in light Cairo Egyptian Arabic (عامية مصرية بسيطة).
TOPIC: ${topic}

Use ONLY the facts in the HEADLINES and PAGES below. Never add a number, name, place, cause or quote that is not there.
- If the pages disagree on a number, write the range ("بين ٦ و٨") and not one number. A cause told by only one side (a contractor, a witness, a neighbour) is "حسب فلان" and not a fact. Say clearly what is not known yet (investigation, final cause, names).
- Write a source's name ONLY if it is a government body (ministry, authority, civil defence, governorate, police statement). Never a newspaper, site, channel or news agency.
- No graphic detail, no names of injured or dead, no blame on a person or a group. Be calm and neutral.
- Do not use the word "سرادق". Use plain words (مكان الحفل، الفرح، الشادر is also avoided).
- If the news has a date or a day, say it as a date ("يوم ١٩ ديسمبر") and not as a weekday only. Today is ${new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long", year: "numeric" }).format(new Date())}.
- scriptLines: 6 to 8 spoken lines (8-20 words each). Line 1 is the fact itself, with no greeting. The line before the last asks the viewers a question. The LAST line is exactly: "عشان تبقى أول واحد يعرف… تابع عرفت إن؟".
- Numbers in Arabic-Indic digits are fine; keep them correct.
- "hook": the fact in 3-6 words. "headline": 4-8 words. "subheadline": under 10 words. "tickerText": one sentence.
- "location": {"name": "<city in Arabic>", "lat": <number>, "lon": <number>} only if the place is a clear Egyptian or Arab city/town in the news; else null.
- "socialCopy": title (under 70 chars, no emoji), caption (Egyptian Arabic, emojis ok, short lines: what happened, what is known, what is not known, a question), shortCaption (under 220 chars for Threads, ends with a question), hashtags (4 tags, "#عرفت_إن" first, the rest about the story).
- "visualKeywords": 3 English words for a stock-photo search if pictures are missing.

HEADLINES FROM THE SEARCH:
${notes}

PAGES:
${sources}

Respond ONLY with JSON:
{"hook":"","headline":"","subheadline":"","tickerText":"","engagementQuestion":"","category":"مصر","location":null,"scriptLines":[""],"socialCopy":{"title":"","caption":"","shortCaption":"","hashtags":[""]},"visualKeywords":[""]}
`.trim();
  const data = await fetchGeminiContent({
    apiKey,
    label: "Topic story",
    timeoutMs: 120000,
    body: { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, responseMimeType: "application/json" } },
  });
  return JSON.parse(textOf(data).replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
}

async function main() {
  const topic = args.topic.trim();
  console.log(`🔎 Topic: ${topic}`);
  const { notes, urls } = await searchWeb(topic);
  console.log(`🔗 Found ${urls.length} news page(s).`);
  if (!urls.length) throw new Error("ما لقيتش أخبار كفاية عن الموضوع ده. جرّب عنوان تاني أو اكتب المعلومات في خانة facts.");

  const pages = (await Promise.all(urls.map(readPage))).filter((p) => p && p.text.length > 200);
  console.log(`📄 Read ${pages.length} article(s): ${pages.map((p) => p.host).join(", ")}`);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const dir = path.join(ROOT, "outputs", `topic-${stamp}`);
  const given = args.images.split(/\s+/).filter(Boolean);
  const candidates = [...given, ...pages.flatMap((p) => p.images.slice(0, 8))];
  const collected = await collectImages(candidates, path.join(dir, "img"), 8);
  const images = await vetImages(topic, collected);
  console.log(`🖼️  ${images.length} usable picture(s).`);
  if (!images.length) throw new Error("ما لقيتش صور مناسبة. حط لينكات صور في خانة images وجرّب تاني.");

  const story = await writeStory(topic, notes, pages);
  const scriptLines = (story.scriptLines || []).map((l) => fixLetters(String(l)).trim()).filter(Boolean);
  if (scriptLines.length < 4) throw new Error("The story came back too short.");
  const sc = story.socialCopy || {};
  const slug = `topic-${stamp}`;
  const storyFile = {
    format: "short",
    sourceItem: { id: slug, sourceName: "", url: "" },
    images: images.map((i) => path.relative(ROOT, i.file).replace(/\\/g, "/")),
    category: story.category || "مصر",
    isBreaking: false,
    hook: fixLetters(story.hook || story.headline || topic),
    headline: fixLetters(story.headline || topic),
    subheadline: fixLetters(story.subheadline || ""),
    tickerText: fixLetters(story.tickerText || story.headline || topic),
    engagementQuestion: fixLetters(story.engagementQuestion || ""),
    keyNumber: null,
    location: story.location && story.location.name && Number.isFinite(Number(story.location.lat)) && Number.isFinite(Number(story.location.lon)) ? story.location : null,
    scriptLines,
    socialCopy: {
      title: fixLetters(sc.title || story.headline || topic),
      caption: fixLetters(sc.caption || story.headline || topic),
      shortCaption: fixLetters(sc.shortCaption || sc.caption || topic),
      hashtags: Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : ["#عرفت_إن"],
    },
    visualKeywords: story.visualKeywords || [],
  };
  const storyPath = path.join(dir, "story.json");
  writeJson(storyPath, storyFile);
  fs.writeFileSync(path.join(dir, "research-notes.md"), `# ${topic}\n\n${notes}\n\n## Pages\n${pages.map((p) => `- ${p.url}`).join("\n")}\n`, "utf8");
  console.log(`📝 Story written: ${path.relative(ROOT, storyPath)}\n${scriptLines.map((l) => `   • ${l}`).join("\n")}`);

  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts", "run-factory.mjs"), `--story=${path.relative(ROOT, storyPath)}`, `--concurrency=${args.concurrency}`], {
    stdio: "inherit",
    cwd: ROOT,
  });
  if (run.status !== 0) process.exit(run.status || 1);
}

main().catch((err) => {
  console.error("❌ Topic video error:", err.message);
  process.exit(1);
});
