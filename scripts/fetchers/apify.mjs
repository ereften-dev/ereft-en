import { fetchWithTimeout } from "../lib/env.mjs";

/**
 * Optional Apify adapter for Facebook Pages ("apify-facebook") and X/Twitter ("apify-x").
 * Requires APIFY_TOKEN in .env / GitHub Secrets.
 */
export async function fetchApifySource(source, maxItems = 5) {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    console.log(`ℹ️  Skipping ${source.name} (${source.type}) — APIFY_TOKEN not set.`);
    return [];
  }

  let actorId = "";
  let input = {};

  if (source.type === "apify-x") {
    actorId = "apidojo~tweet-scraper";
    input = {
      twitterHandles: [String(source.handle || "").replace(/^@/, "")],
      maxItems,
      sort: "Latest",
    };
  } else if (source.type === "apify-facebook") {
    actorId = "apify~facebook-posts-scraper";
    input = {
      startUrls: [{ url: source.url }],
      resultsLimit: maxItems,
    };
  } else {
    return [];
  }

  const endpoint = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=60`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    65000
  );

  if (!res.ok) {
    throw new Error(`Apify ${source.type} error (${res.status})`);
  }

  const rows = await res.json();
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => {
      const text = (row.fullText || row.text || row.message || "").trim();
      const url = row.url || row.postUrl || source.url || "";
      const id = row.id || row.postId || url || text.slice(0, 80);
      const publishedAt = row.createdAt || row.time || new Date().toISOString();
      const media = [];

      if (Array.isArray(row.media)) {
        for (const m of row.media) {
          if (typeof m === "string") media.push({ type: "image", url: m });
          else if (m?.videoUrl) media.push({ type: "video", url: m.videoUrl });
          else if (m?.thumbnail || m?.url) media.push({ type: "image", url: m.thumbnail || m.url });
        }
      }
      if (row.videoUrl) media.unshift({ type: "video", url: row.videoUrl });
      if (row.imageUrl) media.push({ type: "image", url: row.imageUrl });

      return {
        id: `${source.type}:${source.id}:${id}`,
        sourceId: source.id,
        sourceName: source.name,
        sourceType: source.type,
        region: source.region || "middle-east",
        publishedAt: new Date(publishedAt).toISOString(),
        title: text.split(/\n/)[0].slice(0, 160),
        text: text.slice(0, 1500),
        url,
        media,
      };
    })
    .filter((item) => item.text.length >= 25);
}
