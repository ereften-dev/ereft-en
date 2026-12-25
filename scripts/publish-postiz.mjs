/**
 * Postiz Auto-Publisher for عرفت إن؟ (Ereft En)
 * Uploads the 9:16 news reel once to Postiz and publishes/schedules/drafts
 * across connected social channels.
 *
 * Required Env Vars / GitHub Secrets:
 *   POSTIZ_URL                      e.g. https://social.yourdomain.com
 *   POSTIZ_API_KEY                  from Postiz Settings -> API
 *   POSTIZ_MODE                     "draft" (default), "schedule" (+5m) or "now"
 *   POSTIZ_ALLOWED_INTEGRATION_IDS  REQUIRED: comma-separated Postiz integration IDs of the عرفت إن؟ channels
 *   POSTIZ_ONLY_CHANNEL             optional: post to this one channel only (e.g. youtube), no stories (republish.yml)
 *   POSTIZ_DELAY_MINUTES            optional, with "schedule": how many minutes from now (default 5)
 *   POSTIZ_MANUAL_RUN               optional: "true" = run started by hand: ignores our limits and start hours, and is not counted in them
 *
 * Safety (owner 2026-12-06: "نتاكد ان الفيديوهات هتتنشر على قنوات عرفت ان بس"):
 *   1. Nothing is posted unless the allow-list of channel IDs is set (fails closed).
 *   2. Any channel whose name matches blockedAccountNamePatterns (the owner's other business) is never used.
 *   3. If expectedOrganizationName is set in config/postiz-routing.json, the API key must belong to it.
 *   The API key itself belongs to one Postiz organization and can only see that organization's channels.
 * After posting, outputs/<job>/postiz-result.json keeps the uploaded media path and the posts (for cleanup).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, loadEnvFile, readJson } from "./lib/env.mjs";
import { resolveBrand, getBrandArg } from "./lib/brand.mjs";

loadEnvFile();

function normalizeApiBase(baseUrl) {
  const clean = baseUrl.replace(/\/+$/, "");
  if (clean.endsWith("/public/v1")) return clean;
  if (clean.endsWith("/api")) return `${clean}/public/v1`;
  return `${clean}/api/public/v1`;
}

async function postizFetch(baseUrl, apiKey, endpoint, options = {}) {
  const url = `${normalizeApiBase(baseUrl)}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: apiKey,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Postiz API ${endpoint} (${res.status}): ${errText}`);
  }
  return res.json();
}

async function uploadMediaToPostiz(baseUrl, apiKey, filePath, mimeType = "video/mp4") {
  const uploadUrl = `${normalizeApiBase(baseUrl)}/upload`;
  // Prefer curl for large video uploads so Node's 5-minute undici headersTimeout never aborts 16:9 videos.
  try {
    const curlBin = process.platform === "win32" ? "curl.exe" : "curl";
    const out = execFileSync(
      curlBin,
      [
        "-sS",
        "--max-time",
        "900",
        "-w",
        "\n%{http_code}",
        "-H",
        `Authorization: ${apiKey}`,
        "-F",
        `file=@${filePath};type=${mimeType}`,
        uploadUrl,
      ],
      { encoding: "utf8", maxBuffer: 10 * 1024 * 1024, timeout: 920000 }
    );
    const idx = out.lastIndexOf("\n");
    const body = idx >= 0 ? out.slice(0, idx).trim() : out.trim();
    const status = idx >= 0 ? Number(out.slice(idx + 1).trim()) : 200;
    if (status >= 200 && status < 300) {
      return JSON.parse(body);
    }
    throw new Error(`Postiz upload failed (${status}): ${body}`);
  } catch (curlErr) {
    if (/Postiz upload failed/.test(String(curlErr?.message || ""))) throw curlErr;
    console.warn(`⚠️  curl upload unavailable (${curlErr.message}); falling back to fetch...`);
  }

  const form = new FormData();
  const buffer = fs.readFileSync(filePath);
  const blob = new Blob([buffer], { type: mimeType });
  form.append("file", blob, path.basename(filePath));

  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { Authorization: apiKey },
    body: form,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Postiz upload failed (${res.status}): ${errText}`);
  }
  return res.json();
}

function buildProviderSettings(integIdentifier, copyBundle, thumbObj = null) {
  const id = (integIdentifier || "").toLowerCase();
  const rawTitle = (copyBundle.title || "عرفت إن؟").replace(/\s+/g, " ").trim();

  if (id === "youtube") {
    return {
      __type: integIdentifier,
      title: rawTitle.slice(0, 100),
      type: process.env.YOUTUBE_PRIVACY || "public",
      selfDeclaredMadeForKids: "no",
      ...(thumbObj ? { thumbnail: { id: thumbObj.id, path: thumbObj.path } } : {}),
    };
  }
  if (id === "instagram" || id === "instagram-standalone") {
    return { __type: integIdentifier, post_type: "post" };
  }
  if (id === "tiktok" || id === "tiktok-business") {
    return {
      __type: integIdentifier,
      title: rawTitle.slice(0, 90),
      // The عرفت إن؟ TikTok app is still a Sandbox (not audited): TikTok only accepts SELF_ONLY (private) posts.
      // After TikTok approves the app, set the GitHub variable TIKTOK_PRIVACY_LEVEL=PUBLIC_TO_EVERYONE.
      privacy_level: process.env.TIKTOK_PRIVACY_LEVEL || "SELF_ONLY",
      duet: true,
      stitch: true,
      comment: true,
      autoAddMusic: "no",
      brand_content_toggle: false,
      brand_organic_toggle: false,
      content_posting_method: "DIRECT_POST",
    };
  }
  if (id === "facebook") {
    return { __type: integIdentifier, post_type: "post", title: rawTitle.slice(0, 100) };
  }
  return { __type: integIdentifier };
}

// Owner 2026-12-19: more hashtags. The story's own tags come first, then the brand's list (extraHashtags in its routing file).
const HASHTAG_MAX = { instagram: 15, youtube: 12, facebook: 8, tiktok: 8, x: 4 };
export function hashtagsFor(id, copyBundle, extra = []) {
  const max = HASHTAG_MAX[String(id || "").toLowerCase()] || 5;
  const seen = new Set();
  return [...(Array.isArray(copyBundle.hashtags) ? copyBundle.hashtags : []), ...extra]
    .map((t) => String(t).trim())
    .filter((t) => /^#\S+$/.test(t) && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))
    .slice(0, max);
}

function formatCaptionForProvider(integIdentifier, copyBundle, segment = "", extraHashtags = []) {
  const id = (integIdentifier || "").toLowerCase();
  if (id === "threads") return threadsText(copyBundle, segment);
  const tags = hashtagsFor(id, copyBundle, extraHashtags).join(" ");
  const isShort = id === "x";
  const base = isShort ? copyBundle.shortCaption || copyBundle.caption : copyBundle.caption;
  const extra = id === "youtube" ? copyBundle.youtubeExtra : ""; // chapters of a long news video
  const full = [base, extra, tags].filter(Boolean).join("\n\n");

  const limits = { x: 275, tiktok: 1950, instagram: 2150 };
  const limit = limits[id];
  if (!limit || full.length <= limit) return full;
  return `${full.slice(0, limit - 1).trimEnd()}…`;
}

/**
 * YouTube cap (owner 2026-12-07): YouTube limits how many videos a channel can upload in a rolling
 * 24 hours (it blocked us after 9 on 2026-12-06 with uploadLimitExceeded, for about 24 hours).
 * Counts YouTube posts in Postiz from the last 24 hours that did not fail; at maxPer24h, or before
 * startHourCairo (night videos would use the window up), YouTube is skipped.
 * minGapMinutes (owner 2026-12-11) keeps the videos apart; breaking news does not wait for it.
 * Returns a reason string to skip, or "" to post.
 */
export function cairoNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false })
      .formatToParts(now).map((p) => [p.type, p.value])
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) % 24 };
}

/**
 * Is this channel off in the config? "disabled": true = until changed; "pausedOn": "YYYY-MM-DD" = that Cairo day only,
 * then it goes on by itself. Runs started by hand are held back too.
 */
export function isPaused(cfg, now = new Date()) {
  if (!cfg) return false;
  return Boolean(cfg.disabled) || (Boolean(cfg.pausedOn) && cfg.pausedOn === now.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }));
}

/**
 * Long 16:9 videos (owner 2026-12-24) are posted even when maxPer24h is used up, and are not counted in it;
 * minGapMinutes still holds, so they may be scheduled a little later.
 */
export function youtubeSkipReason(posts, cfg = {}, now = new Date(), { isBreaking = false, isLongForm = false } = {}) {
  const cap = Number(cfg.maxPer24h ?? cfg.dailyCap ?? 8);
  const startHour = Number(cfg.startHourCairo ?? 0);
  if (cairoNow(now).hour < startHour) return `before ${startHour}:00 Cairo`;
  const since = now.getTime() - 24 * 3600 * 1000;
  const recent = (posts || [])
    .filter((p) => (p.integration?.providerIdentifier || "").toLowerCase() === "youtube" && p.state !== "ERROR" && !p.deletedAt)
    .map((p) => ({ t: new Date(p.publishDate).getTime(), uncounted: isManualPost(p) || postSettings(p).longForm === true }))
    .filter(({ t }) => t >= since && t <= now.getTime() + 3600 * 1000);
  const times = recent.map(({ t }) => t);
  const used = recent.filter(({ uncounted }) => !uncounted).length;
  if (used >= cap && !isLongForm) return `${used}/${cap} YouTube videos in the last 24 hours already`;
  const today = countToday(recent.filter(({ uncounted }) => !uncounted), now);
  if (cfg.maxPerDay != null && today >= Number(cfg.maxPerDay) && !isLongForm) return `${today}/${cfg.maxPerDay} YouTube videos today already`;
  const minGap = Number(cfg.minGapMinutes ?? 0);
  if (minGap > 0 && times.length && !isBreaking) {
    const ago = Math.max(0, Math.round((now.getTime() - Math.max(...times)) / 60000));
    if (ago < minGap) return `last YouTube video was ${ago}m ago (min gap ${minGap}m)`;
  }
  return "";
}

/** Segments stay off YouTube unless their type is in youtube.segments (owner 2026-12-11). News always passes. */
export function youtubeSegmentSkip(outputDir, cfg = {}) {
  if (!Array.isArray(cfg.segments)) return "";
  let type = "";
  try { type = JSON.parse(fs.readFileSync(path.join(outputDir, "segment-job.json"), "utf8")).type; } catch { return ""; }
  return cfg.segments.includes(type) ? "" : `the "${type}" segment is not for YouTube (config youtube.segments)`;
}

/** The segment type of this video ("weather", "prayer"...), or "" for a news video. */
function segmentType(outputDir) {
  try { return JSON.parse(fs.readFileSync(path.join(outputDir, "segment-job.json"), "utf8")).type || ""; } catch { return ""; }
}

/**
 * Limits for Instagram and Threads (owner 2026-12-11: about 20 videos a day on new accounts got almost no
 * views). Same settings as YouTube: maxPer24h, startHourCairo, minGapMinutes. Stories are not counted.
 * Segment types in alwaysSegments (prayer times, weather) are posted whatever the limits say.
 */
export function channelSkipReason(posts, provider, cfg = {}, now = new Date(), { isBreaking = false, segment = "" } = {}) {
  if (segment && (cfg.alwaysSegments || []).includes(segment)) return "";
  const startHour = Number(cfg.startHourCairo ?? 0);
  if (cairoNow(now).hour < startHour) return `before ${startHour}:00 Cairo`;
  const recent = (posts || [])
    .filter((p) => (p.integration?.providerIdentifier || "").toLowerCase() === provider && p.state !== "ERROR" && p.state !== "DRAFT" && !p.deletedAt && !isStoryPost(p))
    .map((p) => ({ t: new Date(p.publishDate).getTime(), manual: isManualPost(p) }))
    .filter(({ t }) => t >= now.getTime() - 24 * 3600 * 1000 && t <= now.getTime() + 3600 * 1000);
  const times = recent.map(({ t }) => t);
  const used = recent.filter(({ manual }) => !manual).length;
  const cap = Number(cfg.maxPer24h ?? Infinity);
  if (used >= cap) return `${used}/${cap} ${provider} posts in the last 24 hours already`;
  const today = countToday(recent.filter(({ manual }) => !manual), now);
  if (cfg.maxPerDay != null && today >= Number(cfg.maxPerDay)) return `${today}/${cfg.maxPerDay} ${provider} posts today already`;
  const minGap = Number(cfg.minGapMinutes ?? 0);
  if (minGap > 0 && times.length && !isBreaking) {
    const ago = Math.max(0, Math.round((now.getTime() - Math.max(...times)) / 60000));
    if (ago < minGap) return `last ${provider} post was ${ago}m ago (min gap ${minGap}m)`;
  }
  return "";
}

/**
 * A channel held back only by minGapMinutes does not lose the story (owner 2026-12-13: on 12 Dec a story
 * was skipped everywhere because YouTube's last video was 86 of 90 minutes ago). If the gap ends within
 * maxWait minutes, returns the minutes to wait; the post is then scheduled in Postiz for that time.
 * Returns 0 when the skip is for another reason (daily limit, night) or the wait is too long.
 */
export function gapWaitMinutes(reason, maxWait = 60) {
  const m = String(reason || "").match(/was (\d+)m ago \(min gap (\d+)m\)/);
  if (!m) return 0;
  const wait = Number(m[2]) - Number(m[1]);
  return wait > 0 && wait <= maxWait ? wait : 0;
}

/**
 * Threads text (owner 2026-12-11): people's talk and a question, with ONE hashtag (Threads turns only one
 * into a topic, the rest is plain text). News uses the short caption; segments use the full one, because
 * their short caption is only a list of numbers.
 */
export function threadsText(copyBundle, segment = "") {
  const limit = 495;
  const full = String(copyBundle.caption || "").trim();
  const short = String(copyBundle.shortCaption || "").trim();
  const strip = (t) => t.replace(/(^|\s)#[^\s#]+/g, "$1").replace(/[ \t]+\n/g, "\n").trim();
  let text = strip(segment ? full || short : short || full);
  const tags = (Array.isArray(copyBundle.hashtags) ? copyBundle.hashtags : []).filter((t) => /^#\S+$/.test(String(t)));
  const tag = tags.find((t) => t !== "#عرفت_إن") || tags[0] || "";
  const room = limit - (tag ? tag.length + 2 : 0);
  if (text.length > room) text = `${text.slice(0, room - 1).trimEnd()}…`;
  return [text, tag].filter(Boolean).join("\n\n");
}

function postSettings(p) {
  let s = p?.settings;
  if (typeof s === "string") {
    try { s = JSON.parse(s); } catch { s = null; }
  }
  return s || {};
}

/**
 * Posts of a run started by hand in GitHub (owner 2026-12-19): never counted in the daily limits. They still
 * count for minGapMinutes, so an automatic video right after one is scheduled a little later, not lost.
 */
export function isManualPost(p) {
  return postSettings(p).manualRun === true;
}

/** How many of these posts ({ t }) are of the same Cairo day (maxPerDay: a late GitHub run never loses its place). */
function countToday(list, now) {
  const today = cairoNow(now).day;
  return list.filter(({ t }) => cairoNow(new Date(t)).day === today).length;
}

function isStoryPost(p) {
  if (!p) return false;
  if (/\/stories\//.test(String(p.releaseURL || ""))) return true;
  return String(postSettings(p).post_type || "").toLowerCase() === "story";
}

/**
 * Facebook rate-limit & cooldown guard (owner 2026-12-08). Enforces:
 *   1. Backoff for errorCooldownMinutes after any Facebook ERROR so retries do not extend Meta's block.
 *   2. At least minGapMinutes between non-error Facebook posts (when > 0, for kind === "post").
 *   3. Rolling 24-hour caps: maxPer24h for posts/Reels, maxStoriesPer24h for Stories.
 *   4. maxPerDay (optional): posts of the same Cairo day, so a late GitHub run never loses its place.
 * Returns a reason string to skip, or "" to post.
 */
export function facebookSkipReason(posts, cfg = {}, now = new Date(), { kind = "post" } = {}) {
  if (kind === "story" && cfg.disableStories) return "Facebook stories paused in config";
  const startHour = Number(cfg.startHourCairo ?? 0);
  if (cairoNow(now).hour < startHour) return `before ${startHour}:00 Cairo`;
  const nowMs = now.getTime();
  const postCap = Number(cfg.maxPer24h ?? 15);
  const storyCap = Number(cfg.maxStoriesPer24h ?? 15);
  const minGapMin = Number(cfg.minGapMinutes ?? 0);
  const errCooldownMin = Number(cfg.errorCooldownMinutes ?? 180);
  const fbPosts = (posts || []).filter(
    (p) => (p.integration?.providerIdentifier || "").toLowerCase() === "facebook" && !p.deletedAt
  );

  if (errCooldownMin > 0) {
    let latestErrMs = -Infinity;
    for (const p of fbPosts) {
      if (p.state !== "ERROR") continue;
      const t = new Date(p.publishDate).getTime();
      if (Number.isFinite(t) && t <= nowMs + 3600 * 1000 && t > latestErrMs) latestErrMs = t;
    }
    if (latestErrMs > -Infinity) {
      const agoMin = Math.max(0, Math.round((nowMs - latestErrMs) / 60000));
      if (agoMin < errCooldownMin) {
        return `Facebook had an error ${agoMin}m ago (cooldown ${errCooldownMin}m)`;
      }
    }
  }

  const okPosts = fbPosts.filter((p) => p.state !== "ERROR");
  const hasSettings = fbPosts.some((p) => p.settings != null);
  const since = nowMs - 24 * 3600 * 1000;
  const inWindow = (arr) =>
    arr.filter((p) => {
      if (isManualPost(p)) return false;
      const t = new Date(p.publishDate).getTime();
      return Number.isFinite(t) && t >= since && t <= nowMs + 3600 * 1000;
    });

  if (kind === "story") {
    if (storyCap <= 0) return "Facebook stories cap is 0";
    if (hasSettings) {
      const used = inWindow(okPosts.filter(isStoryPost)).length;
      return used >= storyCap ? `${used}/${storyCap} Facebook stories in the last 24 hours already` : "";
    }
    const combinedCap = postCap + storyCap;
    const used = inWindow(okPosts).length;
    return used >= combinedCap ? `${used}/${combinedCap} Facebook posts+stories in the last 24 hours already` : "";
  }

  const targetPosts = hasSettings ? okPosts.filter((p) => !isStoryPost(p)) : okPosts;

  // The daily limit comes before the gap: a post held back only by the gap is scheduled, not skipped.
  const effectiveCap = hasSettings ? postCap : postCap + (cfg.disableStories ? 0 : storyCap);
  const used = inWindow(targetPosts).length;
  if (used >= effectiveCap) return `${used}/${effectiveCap} Facebook posts in the last 24 hours already`;

  if (cfg.maxPerDay != null) {
    const today = cairoNow(now).day;
    const usedToday = targetPosts.filter((p) => !isManualPost(p) && !isStoryPost(p) && cairoNow(new Date(p.publishDate)).day === today).length;
    if (usedToday >= Number(cfg.maxPerDay)) return `${usedToday}/${cfg.maxPerDay} Facebook posts today already`;
  }

  if (minGapMin > 0) {
    let latestOkMs = -Infinity;
    for (const p of targetPosts) {
      const t = new Date(p.publishDate).getTime();
      if (Number.isFinite(t) && t <= nowMs + 3600 * 1000 && t > latestOkMs) latestOkMs = t;
    }
    if (latestOkMs > -Infinity) {
      const agoMin = Math.max(0, Math.round((nowMs - latestOkMs) / 60000));
      if (agoMin < minGapMin) {
        return `last Facebook post was ${agoMin}m ago (min gap ${minGapMin}m)`;
      }
    }
  }

  return "";
}

/**
 * When a post's story goes up (owner 2026-12-25: "أي بوست يتعمل ينزل بعدها كاستوري بعد 30 دقيقة", all projects;
 * then for تهييس دوت كوم and عرفت إن؟: "ينزلوا الاستوري مع البوست", storyDelayMinutes 0).
 * `post` is the Postiz payload already sent for the same platform. No post = no story ("").
 */
export function storyDate(post, delayMinutes, now = Date.now()) {
  if (!post) return "";
  const from = post.type === "schedule" ? new Date(post.date).getTime() : now;
  return new Date(from + delayMinutes * 60 * 1000).toISOString();
}

/**
 * Which videos also go up as a story (owner 2026-12-07: stories count toward the Facebook and Instagram
 * limits, so only the important ones): segment types in storiesFor.segments, and breaking news if
 * storiesFor.breakingNews. No storiesFor in the config = every video (the old behaviour).
 */
export function wantsStory(outputDir, storiesFor) {
  if (!storiesFor) return true;
  const read = (name) => {
    try { return JSON.parse(fs.readFileSync(path.join(outputDir, name), "utf8")); } catch { return null; }
  };
  const seg = read("segment-job.json");
  if (seg) return (storiesFor.segments || []).includes(seg.type);
  const props = read("props.json");
  return Boolean(storiesFor.breakingNews && props?.isBreaking);
}

async function main() {
  const posArgs = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const outputDirArg = posArgs[0];
  if (!outputDirArg) {
    console.error("Usage: node scripts/publish-postiz.mjs <outputs/jobId> [--brand=<slug>]");
    process.exit(1);
  }

  const brandCtx = resolveBrand(getBrandArg());
  const baseUrl = process.env.POSTIZ_URL;
  const apiKey = process.env.POSTIZ_API_KEY;
  const mode = (process.env.POSTIZ_MODE || "draft").toLowerCase();

  if (!baseUrl || !apiKey) {
    console.log("ℹ️  POSTIZ_URL or POSTIZ_API_KEY not set — skipping Postiz publish.");
    return;
  }

  const outputDir = path.resolve(ROOT, outputDirArg);
  const routing = readJson(brandCtx.routingFile);
  const copyBundle = readJson(path.join(outputDir, "social-copy.json"));
  if (!copyBundle.caption && copyBundle.description) {
    copyBundle.caption = copyBundle.description;
  }
  const longFormPath = path.join(outputDir, "video-16x9.mp4");
  const isLongForm = fs.existsSync(longFormPath);
  // A picture post (تهييس دوت كوم, owner 2026-12-24): the folder holds post-4x5.png and no video.
  const picturePath = path.join(outputDir, "post-4x5.png");
  const isPicture = !isLongForm && fs.existsSync(picturePath);
  const videoPath = isLongForm ? longFormPath : isPicture ? picturePath : path.join(outputDir, routing.videoFile || "reel-9x16.mp4");
  const thumbPath = path.join(outputDir, "thumbnail-16x9.png");

  if (!fs.existsSync(videoPath)) {
    throw new Error(`Rendered file not found at ${videoPath}`);
  }

  console.log("📡 Connecting to Postiz...");
  try {
    const me = await postizFetch(baseUrl, apiKey, "/me");
    const orgName = String(me?.organization?.name || "");
    console.log(`   ↳ Postiz organization: "${orgName}"`);
    if (routing.expectedOrganizationName && orgName.trim() !== routing.expectedOrganizationName.trim()) {
      throw new Error(`Refusing to publish: the API key belongs to "${orgName}", not "${routing.expectedOrganizationName}".`);
    }
  } catch (err) {
    if (/Refusing/.test(err.message)) throw err;
    if (routing.expectedOrganizationName) throw new Error(`Refusing to publish: could not check the Postiz organization (${err.message}).`);
    console.warn(`⚠️  Could not read the Postiz organization (${err.message}).`);
  }
  const allIntegrations = await postizFetch(baseUrl, apiKey, "/integrations");
  if (!Array.isArray(allIntegrations) || allIntegrations.length === 0) {
    console.warn("⚠️  No connected social channels found in Postiz.");
    return;
  }

  // Optional allow-list so sharing Postiz with the owner's other project never cross-posts!
  const envAllowed = (process.env.POSTIZ_ALLOWED_INTEGRATION_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedIds = new Set([...(routing.allowedIntegrationIds || []), ...envAllowed].map(String));
  if (allowedIds.size === 0) {
    throw new Error(
      "Refusing to publish: POSTIZ_ALLOWED_INTEGRATION_IDS is empty. Add the IDs of the عرفت إن؟ channels (GitHub Variables)."
    );
  }
  const namePatterns = (routing.allowedAccountNamePatterns || []).map((p) => p.toLowerCase());
  const blocked = (routing.blockedAccountNamePatterns || []).map((p) => String(p).toLowerCase()).filter(Boolean);

  const integrations = allIntegrations.filter((i) => {
    if (i.disabled) return false;
    if (!allowedIds.has(String(i.id))) return false;
    const label = `${i.name || ""} ${i.profile || ""}`.toLowerCase();
    if (blocked.some((pat) => label.includes(pat))) {
      console.warn(`   ⛔ Skipped ${i.identifier} "${i.name}": its name matches a blocked pattern.`);
      return false;
    }
    if (
      namePatterns.length > 0 &&
      !namePatterns.some((pat) => String(i.name || "").toLowerCase().includes(pat))
    ) {
      return false;
    }
    return true;
  });

  if (integrations.length === 0) {
    console.warn("⚠️  No Postiz integrations matched allowed filters.");
    return;
  }
  console.log(
    `   ↳ Target channels: ${integrations.map((i) => `${i.identifier}(${i.name}:${i.id})`).join(", ")}`
  );

  console.log(`⬆️  Uploading ${path.basename(videoPath)} to Postiz...`);
  const mediaObj = await uploadMediaToPostiz(baseUrl, apiKey, videoPath, isPicture ? "image/png" : "video/mp4");
  let thumbObj = null;
  if (isLongForm && fs.existsSync(thumbPath)) {
    try {
      console.log(`⬆️  Uploading ${path.basename(thumbPath)} (YouTube thumbnail) to Postiz...`);
      thumbObj = await uploadMediaToPostiz(baseUrl, apiKey, thumbPath, "image/png");
    } catch (thumbErr) {
      console.warn(`⚠️  Thumbnail upload skipped (${thumbErr.message})`);
    }
  }

  const postType = mode === "draft" ? "draft" : mode === "schedule" ? "schedule" : "now";
  const delayMinutes = Math.max(5, Number(process.env.POSTIZ_DELAY_MINUTES) || 5);
  const publishDate = new Date(Date.now() + delayMinutes * 60 * 1000).toISOString();

  let youtubeSkip = "";
  let facebookSkip = "";
  let facebookStorySkip = "";
  const channelSkip = {}; // instagram, threads
  const segment = segmentType(outputDir);
  if (postType === "now") {
    try {
      const start = new Date(Date.now() - 30 * 3600 * 1000).toISOString();
      const end = new Date(Date.now() + 3600 * 1000).toISOString();
      const list = await postizFetch(baseUrl, apiKey, `/posts?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`);
      const recentPosts = list.posts || list;
      const now = new Date();
      let isBreaking = false;
      try { isBreaking = Boolean(readJson(path.join(outputDir, "props.json")).isBreaking); } catch { /* no props: not breaking */ }
      for (const provider of ["instagram", "threads"]) {
        if (routing[provider]) channelSkip[provider] = channelSkipReason(recentPosts, provider, routing[provider], now, { isBreaking, segment });
      }
      if (routing.youtube) {
        youtubeSkip = youtubeSkipReason(recentPosts, routing.youtube, now, { isBreaking, isLongForm });
      }
      if (routing.facebook) {
        facebookSkip = facebookSkipReason(recentPosts, routing.facebook, now, { kind: "post" });
        facebookStorySkip = facebookSkipReason(recentPosts, routing.facebook, now, { kind: "story" });
      }
    } catch (err) {
      console.warn(`⚠️  Could not count recent Postiz posts (${err.message}); posting without rate-limit checks, and not on Facebook.`);
      // Facebook blocked the page for posting too fast (2026-12-07): never post there without the checks.
      facebookSkip = facebookStorySkip = "could not check the last Facebook posts";
    }
  }

  const onlyChannel = (process.env.POSTIZ_ONLY_CHANNEL || "").trim().toLowerCase();
  // A run started by hand in GitHub is posted at once, whatever our limits say (owner 2026-12-19).
  const manualRun = process.env.POSTIZ_MANUAL_RUN === "true";
  if (manualRun) {
    if (youtubeSkip && (!onlyChannel || onlyChannel === "youtube")) {
      console.log(`   ↳ Our YouTube limit ignored for this video (${youtubeSkip}).`);
      youtubeSkip = "";
    }
    // After a Facebook error the stop stays: posting then makes Meta's block of the page longer.
    if (facebookSkip && !/had an error|could not check/.test(facebookSkip) && (!onlyChannel || onlyChannel === "facebook")) {
      console.log(`   ↳ Our Facebook limit ignored for this video (${facebookSkip}).`);
      facebookSkip = "";
    }
    for (const k of Object.keys(channelSkip)) {
      if (channelSkip[k] && (!onlyChannel || onlyChannel === k)) {
        console.log(`   ↳ Our ${k} limit ignored for this video (${channelSkip[k]}).`);
        channelSkip[k] = "";
      }
    }
  }
  // Which segments belong on YouTube is not a limit, so it holds for manual runs too.
  youtubeSkip = youtubeSegmentSkip(outputDir, routing.youtube) || youtubeSkip;

  let createdCount = 0;
  let attempted = onlyChannel ? 1 : 0; // a video asked for by hand must be posted
  const created = [];
  for (const [channelKey, route] of Object.entries(routing.channels || {})) {
    if (onlyChannel && route.postizIntegration !== onlyChannel) continue;
    if (route.disabled || isPaused(routing[route.postizIntegration])) {
      console.log(`   ⏭️  ${channelKey} skipped: paused in config (postiz-routing.json)`);
      continue;
    }
    if (isPicture && /^(youtube|tiktok)/.test(route.postizIntegration)) {
      console.log(`   ⏭️  ${channelKey} skipped: a picture post, and this channel takes videos.`);
      continue;
    }
    const matching = integrations.filter((i) => {
      const id = (i.identifier || "").toLowerCase();
      return id === route.postizIntegration || id.startsWith(`${route.postizIntegration}-`);
    });
    if (matching.length === 0) continue;
    let channelType = postType;
    let channelDate = publishDate;
    const gapReason = { youtube: youtubeSkip, facebook: facebookSkip }[route.postizIntegration] ?? channelSkip[route.postizIntegration];
    const wait = postType === "now" ? gapWaitMinutes(gapReason, Number(routing.lateMaxWaitMinutes ?? 60)) : 0;
    if (wait) {
      channelType = "schedule";
      channelDate = new Date(Date.now() + (wait + 2) * 60 * 1000).toISOString();
      console.log(`   ⏰ ${channelKey}: ${gapReason}, so it is scheduled for ${channelDate} instead of skipped.`);
    } else if (route.postizIntegration === "youtube" && youtubeSkip) {
      console.log(`   ⏭️  ${channelKey} skipped: ${youtubeSkip}`);
      continue;
    }
    if (!wait && route.postizIntegration === "facebook" && facebookSkip) {
      console.log(`   ⏭️  ${channelKey} skipped: ${facebookSkip}`);
      continue;
    }
    if (!wait && channelSkip[route.postizIntegration]) {
      console.log(`   ⏭️  ${channelKey} skipped: ${channelSkip[route.postizIntegration]}`);
      continue;
    }

    const payload = {
      type: channelType,
      date: channelDate,
      shortLink: false,
      tags: [],
      posts: matching.map((integ) => {
        const providerId = (integ.identifier || "").toLowerCase();
        const supportsCoverTimestamp =
          !isPicture && ["instagram", "instagram-standalone", "tiktok", "tiktok-business"].includes(providerId);
        // Frames 0..4 (~0..167ms at 30fps) contain the 9:16 branded cover, so 50ms lands cleanly on it.
        const mediaItem = supportsCoverTimestamp
          ? { id: mediaObj.id, path: mediaObj.path, thumbnailTimestamp: 50 }
          : { id: mediaObj.id, path: mediaObj.path };
        return {
          integration: { id: integ.id },
          // A long news story goes to Threads as a thread: the video first, then the parts as replies.
          value:
            providerId === "threads" && copyBundle.threadsParts?.length
              ? copyBundle.threadsParts.map((content, i) => ({ content: String(content).slice(0, 495), image: i === 0 ? [mediaItem] : [] }))
              : [{ content: formatCaptionForProvider(integ.identifier, copyBundle, segment, routing.extraHashtags || []), image: [mediaItem] }],
          settings: {
            ...buildProviderSettings(integ.identifier, copyBundle, thumbObj),
            ...(manualRun ? { manualRun: true } : {}),
            ...(isLongForm && providerId === "youtube" ? { longForm: true } : {}), // not counted in youtube.maxPer24h
          },
        };
      }),
    };

    attempted++;
    try {
      const response = await postizFetch(baseUrl, apiKey, "/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      createdCount += matching.length;
      created.push({ channel: channelKey, provider: route.postizIntegration, integrations: matching.map((i) => i.id), payload, response });
      console.log(`   ✅ [${channelType.toUpperCase()}] ${channelKey} -> ${matching.length} account(s)`);
    } catch (err) {
      console.warn(`   ⚠️  Failed to post to ${channelKey}: ${err.message}`);
    }
  }

  // Stories (owner 2026-12-06: "كل فيديو يتعمل ينزل كستوري في المنصات اللي بتسمح بالستوري"): same video,
  // on the allowed channels whose Postiz provider can post stories (Facebook Page, Instagram).
  // A failed story only logs a warning; it never fails the run.
  const storyOk = wantsStory(outputDir, routing.storiesFor);
  // storyDelayMinutes: the story follows its own post, that many minutes later (0 = together with it), and only if
  // the post was sent; then the post's limits are the story's limits too. Long 16:9 videos have no story (60 seconds
  // at most). Without the setting: the old way, on its own limits, whether or not its post was sent.
  const followsPost = routing.storyDelayMinutes != null;
  const storyDelay = Number(routing.storyDelayMinutes ?? 0);
  let storyMedia = mediaObj;
  const storyPicture = path.join(outputDir, "story-9x16.png");
  for (const [storyKey, route] of Object.entries(onlyChannel || isLongForm || (isPicture && !followsPost) ? {} : routing.stories || {})) {
    if (route.disabled || isPaused(routing[route.postizIntegration])) {
      console.log(`   ⏭️  ${storyKey} skipped: paused in config (postiz-routing.json)`);
      continue;
    }
    const matching = integrations.filter((i) => (i.identifier || "").toLowerCase() === route.postizIntegration);
    if (matching.length === 0) continue;
    const parent = created.find((c) => c.provider === route.postizIntegration)?.payload;
    if (followsPost && !parent) {
      console.log(`   ⏭️  ${storyKey} skipped: its post was not sent.`);
      continue;
    }
    if (route.postizIntegration === "facebook") {
      if (!storyOk && !routing.facebook?.allVideosAsStories) {
        console.log(`   ⏭️  ${storyKey} skipped: not one of the story videos (config storiesFor).`);
        continue;
      }
      if (routing.facebook?.disableStories || (facebookStorySkip && !followsPost)) {
        const reason = routing.facebook?.disableStories ? "Facebook stories paused in config" : facebookStorySkip;
        console.log(`   ⏭️  ${storyKey} skipped: ${reason}`);
        continue;
      }
    } else if (!storyOk) {
      console.log(`   ⏭️  ${storyKey} skipped: not one of the story videos (config storiesFor).`);
      continue;
    }
    // With no delay it goes the way its post goes: now, or at the same later time as a post that waits for the gap.
    const storyType = !followsPost || postType !== "now" ? postType : storyDelay ? "schedule" : parent.type;
    const storyAt = followsPost ? storyDate(parent, storyDelay) : publishDate;
    if (isPicture && storyMedia === mediaObj && fs.existsSync(storyPicture)) {
      try {
        storyMedia = await uploadMediaToPostiz(baseUrl, apiKey, storyPicture, "image/png");
      } catch (err) {
        console.warn(`   ⚠️  Story picture not uploaded (${err.message}); the post's own picture is used.`);
      }
    }
    const payload = {
      type: storyType,
      date: storyAt,
      shortLink: false,
      tags: [],
      posts: matching.map((integ) => ({
        integration: { id: integ.id },
        value: [{ content: copyBundle.title || "عرفت إن؟", image: [{ id: storyMedia.id, path: storyMedia.path }] }],
        settings: { __type: integ.identifier, post_type: "story", ...(manualRun ? { manualRun: true } : {}) },
      })),
    };
    try {
      const response = await postizFetch(baseUrl, apiKey, "/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      created.push({ channel: storyKey, integrations: matching.map((i) => i.id), response });
      console.log(`   ✅ [${storyType.toUpperCase()}] ${storyKey} -> ${matching.length} account(s)${storyType === "now" ? " with its post" : followsPost ? ` at ${storyAt}` : ""}`);
    } catch (err) {
      console.warn(`   ⚠️  Story failed on ${storyKey}: ${err.message}`);
    }
  }

  fs.writeFileSync(
    path.join(outputDir, "postiz-result.json"),
    JSON.stringify(
      { at: new Date().toISOString(), mode: postType, media: { id: mediaObj.id, path: mediaObj.path, name: mediaObj.name }, posts: created },
      null,
      2
    )
  );
  console.log(`\n🚀 Postiz publishing done: ${createdCount} post(s) sent as [${postType}].`);
  // Every channel may be inside its limits (night videos, 2026-12-11): that is normal, not a failed run.
  if (createdCount === 0 && attempted > 0) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("❌ Postiz publisher error:", err.message);
    process.exit(1);
  });
}
