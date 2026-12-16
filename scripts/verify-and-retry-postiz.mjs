/**
 * Post-Publish Verification & Anti-Spam Delayed Retry for Postiz.
 *
 * After publish-postiz.mjs sends posts to Postiz:
 *   1. Waits (--wait-sec=180) so platforms (YouTube/Facebook/IG/Threads) finish processing.
 *   2. Checks every created post's live status via Postiz /posts.
 *   3. If ALL platforms succeeded (PUBLISHED or intentionally scheduled QUEUE):
 *      - With --cleanup-on-success, deletes video-16x9.mp4 (and thumbnail-16x9.png) from the
 *        job folder so GitHub Actions does NOT upload/store the large video artifact.
 *   4. If ANY platform failed (ERROR):
 *      - Inspects the failure reason. If it's a quota/spam/policy/format/auth error
 *        (e.g. uploadLimitExceeded, rate limit, spam, aspect ratio, duration, 401/403),
 *        refuses to retry (zero spam risk!) and keeps the video artifact for manual review.
 *      - If it's a transient network/5xx/timeout error, schedules ONE single delayed retry
 *        (+45 minutes by default, --retry-delay-min=45) ONLY for that failed platform,
 *        reusing the already-uploaded Postiz media ID.
 *
 * Usage:
 *   node scripts/verify-and-retry-postiz.mjs <outputs/jobId> --wait-sec=180 --retry-delay-min=45 --cleanup-on-success
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEnvFile, readJson, writeJson } from "./lib/env.mjs";

loadEnvFile();

const NON_RETRYABLE_PATTERNS = [
  /limit/i,
  /quota/i,
  /uploadLimitExceeded/i,
  /spam/i,
  /policy/i,
  /copyright/i,
  /blocked/i,
  /restricted/i,
  /too long/i,
  /duration/i,
  /aspect/i,
  /ratio/i,
  /unsupported/i,
  /invalid/i,
  /unauthorized/i,
  /forbidden/i,
  /token/i,
  /\b401\b/,
  /\b403\b/,
];

function parseArgs(argv) {
  const args = {
    jobDir: "",
    waitSec: 180,
    retryDelayMin: 45,
    cleanupOnSuccess: false,
  };
  for (const a of argv.slice(2)) {
    if (a.startsWith("--wait-sec=")) args.waitSec = Math.max(0, Number(a.slice("--wait-sec=".length)) || 0);
    else if (a.startsWith("--retry-delay-min=")) args.retryDelayMin = Math.max(15, Number(a.slice("--retry-delay-min=".length)) || 45);
    else if (a === "--cleanup-on-success") args.cleanupOnSuccess = true;
    else if (!a.startsWith("--") && !args.jobDir) args.jobDir = a;
  }
  return args;
}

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

function extractPostIds(response) {
  const ids = [];
  const list = Array.isArray(response) ? response : response ? [response] : [];
  for (const item of list) {
    if (item?.postId) ids.push(String(item.postId));
    else if (item?.id) ids.push(String(item.id));
  }
  return ids;
}

function isNonRetryableError(errText = "") {
  return NON_RETRYABLE_PATTERNS.some((rx) => rx.test(String(errText || "")));
}

async function main() {
  const args = parseArgs(process.argv);
  const baseUrl = process.env.POSTIZ_URL;
  const apiKey = process.env.POSTIZ_API_KEY;
  if (!args.jobDir || !baseUrl || !apiKey) {
    console.log("ℹ️  Missing jobDir or Postiz credentials — skipping post-publish verification.");
    return;
  }

  const outputDir = path.resolve(ROOT, args.jobDir);
  const resultPath = path.join(outputDir, "postiz-result.json");
  if (!fs.existsSync(resultPath)) {
    console.log("ℹ️  No postiz-result.json found — skipping verification.");
    return;
  }

  const pubResult = readJson(resultPath);
  const entries = Array.isArray(pubResult.created) ? pubResult.created : [];
  if (entries.length === 0) {
    console.log("ℹ️  No created Postiz posts to verify.");
    return;
  }

  if (args.waitSec > 0) {
    console.log(`⏳ Waiting ${args.waitSec}s for platforms to finish processing...`);
    await new Promise((r) => setTimeout(r, args.waitSec * 1000));
  }

  const start = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const end = new Date(Date.now() + 3 * 3600 * 1000).toISOString();
  const list = await postizFetch(baseUrl, apiKey, `/posts?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`);
  const posts = Array.isArray(list) ? list : list.posts || [];
  const byId = new Map(posts.map((p) => [String(p.id), p]));

  let allOk = true;
  const report = [];

  for (const entry of entries) {
    const postIds = extractPostIds(entry.response);
    for (const pid of postIds) {
      const live = byId.get(pid);
      const state = String(live?.state || "UNKNOWN").toUpperCase();
      const errMsg = String(live?.error || live?.errorMessage || "");

      if (state === "PUBLISHED" || state === "QUEUE") {
        console.log(`   ✅ ${entry.channel} (${pid}): ${state}`);
        report.push({ channel: entry.channel, postId: pid, state, action: "ok" });
        continue;
      }

      if (state === "ERROR") {
        allOk = false;
        if (isNonRetryableError(errMsg)) {
          console.warn(`   ⛔ ${entry.channel} (${pid}): ERROR (${errMsg.slice(0, 140)}) — non-retryable (anti-spam guard). Skipping retry.`);
          report.push({ channel: entry.channel, postId: pid, state, error: errMsg, action: "skipped_non_retryable" });
        } else if (entry.payload) {
          const retryAt = new Date(Date.now() + args.retryDelayMin * 60 * 1000).toISOString();
          const retryPayload = {
            ...entry.payload,
            type: "schedule",
            date: retryAt,
          };
          try {
            const retryRes = await postizFetch(baseUrl, apiKey, "/posts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(retryPayload),
            });
            console.log(`   🔁 ${entry.channel} (${pid}) failed transiently — scheduled ONE safe delayed retry at ${retryAt} (+${args.retryDelayMin}m).`);
            report.push({ channel: entry.channel, postId: pid, state, error: errMsg, action: "scheduled_retry", retryAt, retryRes });
          } catch (retryErr) {
            console.warn(`   ⚠️  Could not schedule delayed retry for ${entry.channel}: ${retryErr.message}`);
            report.push({ channel: entry.channel, postId: pid, state, error: errMsg, action: "retry_failed", retryError: retryErr.message });
          }
        } else {
          console.warn(`   ⚠️  ${entry.channel} (${pid}): ERROR (no saved payload for retry).`);
          report.push({ channel: entry.channel, postId: pid, state, error: errMsg, action: "no_payload" });
        }
      } else {
        // Still processing / unknown state — keep artifact just in case, don't duplicate post!
        allOk = false;
        console.log(`   ⏳ ${entry.channel} (${pid}): state=${state} (keeping artifact as safety backup; no duplicate retry).`);
        report.push({ channel: entry.channel, postId: pid, state, action: "pending" });
      }
    }
  }

  writeJson(path.join(outputDir, "postiz-verify.json"), {
    verifiedAt: new Date().toISOString(),
    allOk,
    report,
  });

  if (allOk && args.cleanupOnSuccess) {
    for (const file of ["video-16x9.mp4", "thumbnail-16x9.png"]) {
      const p = path.join(outputDir, file);
      if (fs.existsSync(p)) {
        fs.rmSync(p, { force: true });
        console.log(`🧹 Verified all platforms — removed ${file} so GitHub won't store the large video artifact.`);
      }
    }
  } else if (allOk) {
    console.log("✅ All platforms verified cleanly!");
  } else {
    console.log("ℹ️  At least one platform is pending or needed a delayed retry — keeping backup artifact on GitHub for 2 days.");
  }
}

main().catch((err) => {
  console.warn(`⚠️  Post-publish verification warning: ${err.message}`);
  // Never fail the whole GitHub Action if verification itself hits a transient hiccup
});
