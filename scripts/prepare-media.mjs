import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, fetchWithTimeout } from "./lib/env.mjs";

function hasCommand(cmd) {
  try {
    execFileSync(cmd, ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function downloadBinary(url, destPath) {
  const res = await fetchWithTimeout(url, {}, 25000);
  if (!res.ok) throw new Error(`Download failed (${res.status}) for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error(`Downloaded file too small (${buf.length} bytes)`);
  fs.writeFileSync(destPath, buf);
  return destPath;
}

/** Width and height of a JPEG, PNG or WebP file (null if unknown). */
export function imageSize(filePath) {
  try {
    const b = fs.readFileSync(filePath);
    if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") {
      return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    }
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (kind === "VP8L") {
        const bits = b.readUInt32LE(21);
        return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {
    // unreadable: treat as unknown
  }
  return null;
}

// The video is 1080x1920 and pictures fill it. A picture whose short side is
// under this many pixels would be blown up more than ~2x and look blurry
// (Telegram's public pages give 180-320 px pictures), so it is not used.
const MIN_IMAGE_SHORT_SIDE = 600;
// Owner 2026-12-13: the news' own picture beats a stock one. Egyptian sites give 640x427 to 768x432
// pictures, which the rule above threw away, so half the videos got stock photos. A wide picture is
// shown whole in a frame about 960 px wide (withFits), so 620 px of width is enough for it.
const MIN_FRAMED_WIDTH = 540;

export function isSharpEnough(filePath) {
  const size = imageSize(filePath);
  if (!size) return false;
  if (size.w / size.h > 0.8) return size.w >= MIN_FRAMED_WIDTH;
  return Math.min(size.w, size.h) >= MIN_IMAGE_SHORT_SIDE;
}

/** A bigger copy of the same picture where the site has one (Masrawy: /img/large/ is 768 px, /img/original/ 1280 px). */
export function biggerVariant(url) {
  const u = String(url || "");
  if (/^https?:\/\/media\.gemini\.media\/img\/large\//i.test(u)) return u.replace(/\/img\/large\//i, "/img/original/");
  // Youm7: /large/ is 380 px, /xlarge/ 550 px (2026-12-19).
  if (/^https?:\/\/img\.youm7\.com\/large\//i.test(u)) return u.replace(/\/large\//i, "/xlarge/");
  return "";
}

/** Downloads the picture, trying its bigger copy first. */
async function downloadPicture(url, destPath) {
  const big = biggerVariant(url);
  if (big) {
    try {
      return await downloadBinary(big, destPath);
    } catch {
      // the bigger copy is missing: use the normal one
    }
  }
  return downloadBinary(url, destPath);
}

async function fetchOgImage(articleUrl) {
  if (!articleUrl) return null;
  try {
    const res = await fetchWithTimeout(articleUrl, {}, 10000);
    if (!res.ok) return null;
    const html = await res.text();
    const og =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
    // A site's logo or share icon is not the news picture.
    if (!og || /logo|socail|social|share.?icon|default/i.test(og)) return null;
    return new URL(og.replace(/&amp;/g, "&"), articleUrl).href;
  } catch {
    return null;
  }
}

async function fetchPexelsPhoto(keywords, destPath) {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey || !keywords) return null;
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(keywords)}&orientation=portrait&per_page=3`;
    const res = await fetchWithTimeout(url, { headers: { Authorization: apiKey } }, 12000);
    if (!res.ok) return null;
    const data = await res.json();
    const photoUrl = data?.photos?.[0]?.src?.large2x || data?.photos?.[0]?.src?.portrait;
    if (!photoUrl) return null;
    await downloadBinary(photoUrl, destPath);
    return destPath;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Pixabay (owner 2026-12-06): free stock videos and photos, commercial use OK.
// Used only when the news itself has no sharp picture or video. Needs the
// PIXABAY_API_KEY secret; without it this step is skipped.
// ---------------------------------------------------------------------------
async function pixabaySearch(kind, query) {
  const apiKey = process.env.PIXABAY_API_KEY;
  if (!apiKey || !query) return [];
  const base = kind === "video" ? "https://pixabay.com/api/videos/" : "https://pixabay.com/api/";
  const params = new URLSearchParams({ key: apiKey, q: query.slice(0, 100), safesearch: "true", per_page: "20" });
  if (kind === "photo") {
    params.set("image_type", "photo");
    // Wide pictures are shown whole in a frame, so any orientation is fine (Egyptian pictures are few).
    params.set("min_width", "1000");
  }
  try {
    const res = await fetchWithTimeout(`${base}?${params}`, {}, 15000);
    if (!res.ok) {
      console.warn(`⚠️  Pixabay ${kind} search failed (${res.status})`);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data?.hits) ? data.hits : [];
  } catch (err) {
    console.warn(`⚠️  Pixabay ${kind} search failed: ${err.message}`);
    return [];
  }
}

// Owner 2026-12-06 (run 5): a Fayoum story got the Giza pyramids, Karnak and a boy
// on a donkey cart. A stock picture must only show the TYPE of scene, never a
// person or a landmark that the viewer could take for the real place or people.
const BANNED_TAGS =
  /\b(pyramids?|sphinx|temples?|karnak|luxor|giza|pharaoh\w*|mosques?|church\w*|monuments?|person|people|man|men|woman|women|boy|girls?|child\w*|kids?|portrait|face|selfie|model|crowd|dubai|burj|khalifa|emirates|abu dhabi|dhabi|doha|qatar|riyadh|jeddah|mecca|makkah|kaaba|istanbul|new york|manhattan|paris|eiffel|london|big ben|tokyo|singapore|hong kong|shanghai|las vegas|chicago|toronto|sydney|statue|towers?|skyscrapers?|landmarks?|syringes?|needles?|injections?|vaccin\w*|pills?|drugs?|blood|weapons?|guns?)\b/i;
// Owner 2026-12-06 (news-6): a Riyadh story got a Dubai tower. A real city's tower or
// skyline is taken for the place in the news, so famous cities and towers are banned too.

// 2026-12-19: an Esperance match got an American football player and Real Madrid's stadium. On Pixabay
// "football" is often the American game, so football stories search "soccer", and a picture must be tagged
// soccer and show no other game, no player or team, and no known stadium.
const SOCCER = /\b(soccer|futsal)\b/i;
const NOT_OUR_FOOTBALL =
  /\b(tennis|swimming|athletics|running|track|volleyball|handball|hockey|golf|cricket|collage|table|american|nfl|quarterback|touchdown|super bowl|helmets?|rugby|gridiron|baseball|basketball|players?|footballers?|teams?|athletes?|goalkeepers?|jerseys?|bernab[eé]u|madrid|barcelona|camp nou|wembley|anfield|old trafford|allianz|san siro|maracan[aã]|signal iduna|arena|sea|ocean|islands?|mountains?|norway|lofoten|henningsv\w*|aerial|drone)\b/i;

// Owner 2026-12-19: every picture and clip should look Egyptian or Arab (streets, places, people).
export const EGYPT_TAG = /\b(egypt|egyptian|egyptians|cairo|alexandria|mansoura|aswan|arab|arabs|arabic|arabian|middle east|middle eastern|nile|saudi|jordan|morocco|moroccan|tunisia|souk|bazaar)\b/i;
const PEOPLE_TAG = /\b(person|people|man|men|woman|women|boy|girls?|child\w*|kids?|portrait|face|crowd)\b/i;

export function isNeutral(hit, query) {
  const tags = String(hit.tags || "");
  // Never an animal or bird unless the search asked for it (an "egyptian" search once returned an Egyptian goose).
  const am = tags.match(/\b(geese|goose|ducks?|ducklings?|birds?|animals?|wildlife|insects?|spiders?|snakes?|fish|chicks?|chickens?|cats?|dogs?|puppy|kitten)\b/i);
  if (am && !String(query).toLowerCase().split(/\s+/).includes(am[1].toLowerCase())) return false;
  if (SOCCER.test(query) && (!SOCCER.test(tags) || NOT_OUR_FOOTBALL.test(tags))) return false;
  const asked = String(query).toLowerCase().split(/\s+/);
  // People are fine when the picture is tagged Egyptian or Arab (stock photos of local life), never otherwise.
  const m = tags.match(BANNED_TAGS);
  if (m && EGYPT_TAG.test(tags) && PEOPLE_TAG.test(m[1])) {
    const rest = tags.replace(new RegExp(`\\b${m[1]}\\b`, "gi"), "").match(BANNED_TAGS);
    return !rest || asked.includes(rest[1].toLowerCase());
  }
  // Allowed only if the search itself asked for it (e.g. "crowd" for a crowd story).
  return !m || String(query).toLowerCase().split(/\s+/).includes(m[1].toLowerCase());
}

/** Search words from most to least specific: "a b c" -> "a b c", "a b", "a". */
/** Searches that ask for an Egyptian or Arab look first (marked egypt: true), then the plain ones. */
export function regionLadder(keywords) {
  const words = String(keywords || "").replace(/[^a-z0-9\s-]/gi, " ").replace(/\bfootball\b/gi, "soccer").split(/\s+/).filter(Boolean).slice(0, 3);
  const base = words.join(" ");
  const first = words.slice(0, 2).join(" ");
  const asks = SOCCER.test(base) ? [`egypt ${base}`, "egypt soccer", "egyptian soccer", "arab soccer"] : [`egypt ${base}`, `egyptian ${first}`, `arab ${first}`, `egypt ${words[0] || ""}`];
  return [...new Set(asks.map((q) => q.trim()))].filter((q) => q.split(" ").length > 1).map((q) => ({ q, egypt: true })).concat(queryLadder(keywords).map((q) => ({ q, egypt: false })));
}

export function queryLadder(keywords) {
  const text = String(keywords || "").replace(/[^a-z0-9\s-]/gi, " ").replace(/\bfootball\b/gi, "soccer");
  const words = text.split(/\s+/).filter(Boolean).slice(0, 4);
  // Every step of a football search keeps the word "soccer".
  if (SOCCER.test(text)) return [...new Set([words.join(" "), "soccer stadium", "soccer ball grass", "soccer ball", "soccer field"])];
  const out = [];
  for (let n = words.length; n >= 1; n--) out.push(words.slice(0, n).join(" "));
  return out;
}

async function fetchPixabayVideo(keywords, mediaPublicDir, clipDuration) {
  if (!process.env.PIXABAY_API_KEY || !hasCommand("ffmpeg")) return null;
  for (const { q, egypt } of regionLadder(keywords)) {
    const hits = (await pixabaySearch("video", q)).filter((h) => isNeutral(h, q) && (!egypt || EGYPT_TAG.test(String(h.tags || ""))));
    // Long enough clips first; skip tiny or huge files.
    const usable = hits
      .map((h) => {
        const v = h.videos?.large?.url && h.videos.large.size < 60e6 ? h.videos.large : h.videos?.medium;
        return v?.url && v.height >= 720 ? { hit: h, v } : null;
      })
      .filter(Boolean)
      .sort((a, b) => Number(b.hit.duration >= 8) - Number(a.hit.duration >= 8));
    for (const { hit, v } of usable.slice(0, 3)) {
      const rawPath = path.join(mediaPublicDir, "raw-stock.mp4");
      const finalPath = path.join(mediaPublicDir, "bg-video.mp4");
      try {
        await downloadBinary(v.url, rawPath);
        // Fill the 1080x1920 frame (crop the sides) and loop short clips to the full length.
        execFileSync(
          "ffmpeg",
          ["-y", "-stream_loop", "-1", "-i", rawPath, "-t", String(clipDuration), "-an",
            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920", "-r", "30",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", finalPath],
          { stdio: "ignore" }
        );
        fs.rmSync(rawPath, { force: true });
        console.log(`✅ Pixabay stock video (no watermark) "${q}" (id ${hit.id}, by ${hit.user}) -> media/bg-video.mp4`);
        return { file: "media/bg-video.mp4", credit: `Pixabay: فيديو ${hit.id} (${hit.user})` };
      } catch (err) {
        fs.rmSync(rawPath, { force: true });
        console.warn(`⚠️  Pixabay video ${hit.id} failed: ${err.message}`);
      }
    }
  }
  return null;
}

async function fetchPixabayPhotos(keywords, mediaPublicDir) {
  if (!process.env.PIXABAY_API_KEY) return null;
  const files = [];
  const credits = [];
  for (const { q, egypt } of regionLadder(keywords)) {
    const hits = (await pixabaySearch("photo", q)).filter((h) => h.largeImageURL && isNeutral(h, q) && (!egypt || EGYPT_TAG.test(String(h.tags || ""))));
    // Tall pictures first, they fill a 9:16 frame best.
    hits.sort((a, b) => b.imageHeight / b.imageWidth - a.imageHeight / a.imageWidth);
    for (const hit of hits.slice(0, 5)) {
      if (files.length >= 3) break;
      if (credits.some((c) => c.startsWith(`${hit.id} `))) continue;
      const filename = `bg-image-${files.length}.jpg`;
      const dest = path.join(mediaPublicDir, filename);
      try {
        await downloadBinary(hit.largeImageURL, dest);
        if (!isSharpEnough(dest)) {
          fs.rmSync(dest, { force: true });
          continue;
        }
        files.push(`media/${filename}`);
        credits.push(`${hit.id} (${hit.user})`);
      } catch {
        fs.rmSync(dest, { force: true });
      }
    }
    if (files.length) console.log(`✅ ${files.length} Pixabay stock photo(s), last search "${q}"`);
    // Football searches all ask for the same kind of scene, so they go on until there are three pictures.
    if (files.length >= 3 || (files.length && !SOCCER.test(q) && !egypt)) break;
  }
  return files.length ? { files, credit: `Pixabay: صور ${credits.join("، ")}` } : null;
}

/**
 * Wide pictures are shown whole in a frame instead of being stretched to fill
 * the tall 1080x1920 screen (owner 2026-12-06: that looked blurry).
 */
function withFits(mediaPublicDir, result) {
  const ratios = result.imageFiles.map((f) => {
    const s = imageSize(path.join(mediaPublicDir, path.basename(f)));
    return s ? Number((s.w / s.h).toFixed(3)) : 16 / 9;
  });
  return { ...result, imageRatios: ratios, imageFits: ratios.map((r) => (r > 0.8 ? "frame" : "cover")) };
}

/** The pictures of a story written by hand (stories/*.json), kept in the repo: all of them, in their order. */
export function prepareStoryImages(images, mediaPublicDir) {
  fs.rmSync(mediaPublicDir, { recursive: true, force: true });
  fs.mkdirSync(mediaPublicDir, { recursive: true });
  const files = images.map((file, i) => {
    const name = `bg-image-${i}${path.extname(file)}`;
    fs.copyFileSync(path.join(ROOT, file), path.join(mediaPublicDir, name));
    return `media/${name}`;
  });
  return withFits(mediaPublicDir, { mediaMode: "image", videoFile: null, imageFiles: files });
}

/**
 * Prepares visual media for Remotion inside studio/public/media/:
 *  - Mode "video":   downloads direct video or YouTube clip, trims/normalizes with ffmpeg (muted)
 *  - Mode "image":   downloads 1-3 news images (or article og:image, or Pexels portrait fallback)
 *  - Mode "stock-video": Pixabay stock clip, already cropped to 1080x1920 (full screen)
 *  - Mode "kinetic": clean Remotion breaking-news motion graphics (guaranteed fallback!)
 */
export async function prepareNewsMedia(sourceItem, visualKeywords, targetDurationSec, mediaPublicDir) {
  fs.rmSync(mediaPublicDir, { recursive: true, force: true });
  fs.mkdirSync(mediaPublicDir, { recursive: true });

  // NO_SOURCE_MEDIA=1 (jobs brand, owner 2026-12-20): never use the news site's own picture or video (it belongs to
  // the site and may carry a logo). The video keeps the brand's own blue template with the job notice card.
  if (process.env.NO_SOURCE_MEDIA === "1") {
    console.log(`ℹ️  NO_SOURCE_MEDIA=1 — using the brand's own template, no news picture.`);
    return { mediaMode: "kinetic", videoFile: null, imageFiles: [] };
  }

  const mediaList = Array.isArray(sourceItem?.media) ? sourceItem.media : [];
  const clipDuration = Math.min(Math.max(Math.ceil(targetDurationSec + 3), 12), 55);

  // 1. Try VIDEO first (direct mp4 or YouTube)
  // Owner 2026-12-19: no watermark. A clip from a Telegram channel or YouTube carries that channel's logo,
  // so it is used only if ALLOW_SOURCE_VIDEO=1. A clean stock clip (Pixabay) is used instead (step 2c).
  const videoItem = process.env.ALLOW_SOURCE_VIDEO === "1" ? mediaList.find((m) => m.type === "video" || m.type === "youtube-video") : null;
  if (videoItem && hasCommand("ffmpeg")) {
    try {
      const rawPath = path.join(mediaPublicDir, "raw-video.mp4");
      const finalPath = path.join(mediaPublicDir, "bg-video.mp4");

      if (videoItem.type === "youtube-video") {
        if (hasCommand("yt-dlp")) {
          console.log(`🎬 Downloading YouTube news clip via yt-dlp...`);
          execFileSync(
            "yt-dlp",
            [
              "-f",
              "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best",
              "--download-sections",
              `*0-${clipDuration}`,
              "--merge-output-format",
              "mp4",
              "-o",
              rawPath,
              videoItem.url,
            ],
            { stdio: "inherit" }
          );
        }
      } else {
        console.log(`🎬 Downloading direct news video...`);
        await downloadBinary(videoItem.url, rawPath);
      }

      if (fs.existsSync(rawPath)) {
        // Normalize to clean H.264 MP4 without audio so voiceover is crystal clear
        execFileSync(
          "ffmpeg",
          [
            "-y",
            "-i",
            rawPath,
            "-t",
            String(clipDuration),
            "-an",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "22",
            "-pix_fmt",
            "yuv420p",
            finalPath,
          ],
          { stdio: "ignore" }
        );
        fs.unlinkSync(rawPath);
        console.log(`✅ Prepared news video -> media/bg-video.mp4`);
        return {
          mediaMode: "video",
          videoFile: "media/bg-video.mp4",
          imageFiles: [],
        };
      }
    } catch (err) {
      console.warn(`⚠️  Video preparation failed (${err.message}), falling back to images...`);
    }
  }

  // 2. Try IMAGES from the news item
  const imageItems = mediaList.filter((m) => m.type === "image").slice(0, 3);
  const downloadedImages = [];
  for (let i = 0; i < imageItems.length; i++) {
    try {
      const filename = `bg-image-${downloadedImages.length}.jpg`;
      const dest = path.join(mediaPublicDir, filename);
      await downloadPicture(imageItems[i].url, dest);
      if (!isSharpEnough(dest)) {
        const s = imageSize(dest);
        console.log(`ℹ️  Image #${i} skipped: too small (${s ? `${s.w}x${s.h}` : "unknown size"}), it would look blurry.`);
        fs.rmSync(dest, { force: true });
        continue;
      }
      downloadedImages.push(`media/${filename}`);
    } catch (err) {
      console.warn(`⚠️  Image #${i} download failed: ${err.message}`);
    }
  }

  // 2b. If RSS item had no image, try og:image from the article page
  // A Telegram post page (t.me) gives the channel's logo, never use it as a picture:
  // use the article linked inside the post instead, if there is one.
  const ogPageUrl =
    sourceItem?.articleUrl ||
    (/^https?:\/\/(t\.me|telegram\.me)\//i.test(sourceItem?.url || "") ? "" : sourceItem?.url);
  if (downloadedImages.length === 0 && ogPageUrl) {
    const ogUrl = await fetchOgImage(ogPageUrl);
    if (ogUrl) {
      try {
        const dest = path.join(mediaPublicDir, "bg-image-0.jpg");
        await downloadPicture(ogUrl, dest);
        if (isSharpEnough(dest)) downloadedImages.push("media/bg-image-0.jpg");
        else fs.rmSync(dest, { force: true });
      } catch {
        // ignore and continue to fallback
      }
    }
  }

  // 2c. No sharp picture from the news: Pixabay stock video, then Pixabay photos.
  // NO_STOCK_MEDIA=1 (jobs brand): random stock photos (sharks, cave divers) never fit a job ad, so use the clean typography template.
  if (downloadedImages.length === 0 && process.env.NO_STOCK_MEDIA !== "1") {
    const stockVideo = await fetchPixabayVideo(visualKeywords, mediaPublicDir, clipDuration);
    if (stockVideo) {
      return { mediaMode: "stock-video", videoFile: stockVideo.file, imageFiles: [], credit: stockVideo.credit };
    }
    const stockPhotos = await fetchPixabayPhotos(visualKeywords, mediaPublicDir);
    if (stockPhotos) {
      return withFits(mediaPublicDir, { mediaMode: "image", videoFile: null, imageFiles: stockPhotos.files, credit: stockPhotos.credit });
    }
  }

  // 2d. If still no image, try Pexels stock photo fallback (if API key configured)
  if (downloadedImages.length === 0 && process.env.NO_STOCK_MEDIA !== "1") {
    const pexelsDest = path.join(mediaPublicDir, "bg-image-0.jpg");
    const saved = await fetchPexelsPhoto(visualKeywords, pexelsDest);
    if (saved) {
      downloadedImages.push("media/bg-image-0.jpg");
    }
  }

  if (downloadedImages.length > 0) {
    console.log(`✅ Prepared ${downloadedImages.length} news image(s)`);
    return withFits(mediaPublicDir, { mediaMode: "image", videoFile: null, imageFiles: downloadedImages });
  }

  // 3. Guaranteed fallback: Remotion Breaking News Kinetic Typography mode
  console.log(`ℹ️  No external media available — using Remotion Kinetic Newsroom template.`);
  return {
    mediaMode: "kinetic",
    videoFile: null,
    imageFiles: [],
  };
}
