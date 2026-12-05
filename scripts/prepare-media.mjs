import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fetchWithTimeout } from "./lib/env.mjs";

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

function isSharpEnough(filePath) {
  const size = imageSize(filePath);
  if (!size) return false;
  return Math.min(size.w, size.h) >= MIN_IMAGE_SHORT_SIDE;
}

async function fetchOgImage(articleUrl) {
  if (!articleUrl) return null;
  try {
    const res = await fetchWithTimeout(articleUrl, {}, 10000);
    if (!res.ok) return null;
    const html = await res.text();
    const og =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
    return og || null;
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

/**
 * Prepares visual media for Remotion inside studio/public/media/:
 *  - Mode "video":   downloads direct video or YouTube clip, trims/normalizes with ffmpeg (muted)
 *  - Mode "image":   downloads 1-3 news images (or article og:image, or Pexels portrait fallback)
 *  - Mode "kinetic": clean Remotion breaking-news motion graphics (guaranteed fallback!)
 */
export async function prepareNewsMedia(sourceItem, visualKeywords, targetDurationSec, mediaPublicDir) {
  fs.rmSync(mediaPublicDir, { recursive: true, force: true });
  fs.mkdirSync(mediaPublicDir, { recursive: true });

  const mediaList = Array.isArray(sourceItem?.media) ? sourceItem.media : [];
  const clipDuration = Math.min(Math.max(Math.ceil(targetDurationSec + 3), 12), 55);

  // 1. Try VIDEO first (direct mp4 or YouTube)
  const videoItem = mediaList.find((m) => m.type === "video" || m.type === "youtube-video");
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
      await downloadBinary(imageItems[i].url, dest);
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
        await downloadBinary(ogUrl, dest);
        if (isSharpEnough(dest)) downloadedImages.push("media/bg-image-0.jpg");
        else fs.rmSync(dest, { force: true });
      } catch {
        // ignore and continue to fallback
      }
    }
  }

  // 2c. If still no image, try Pexels stock photo fallback (if API key configured)
  if (downloadedImages.length === 0) {
    const pexelsDest = path.join(mediaPublicDir, "bg-image-0.jpg");
    const saved = await fetchPexelsPhoto(visualKeywords, pexelsDest);
    if (saved) {
      downloadedImages.push("media/bg-image-0.jpg");
    }
  }

  if (downloadedImages.length > 0) {
    console.log(`✅ Prepared ${downloadedImages.length} news image(s)`);
    return {
      mediaMode: "image",
      videoFile: null,
      imageFiles: downloadedImages,
    };
  }

  // 3. Guaranteed fallback: Remotion Breaking News Kinetic Typography mode
  console.log(`ℹ️  No external media available — using Remotion Kinetic Newsroom template.`);
  return {
    mediaMode: "kinetic",
    videoFile: null,
    imageFiles: [],
  };
}
