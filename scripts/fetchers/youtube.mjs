import { fetchWithTimeout, stripHtml } from "../lib/env.mjs";

function extractTag(xml, tagName) {
  const rx = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = xml.match(rx);
  return match ? match[1] : "";
}

/**
 * Fetches latest videos from a YouTube channel via its official public Atom RSS feed.
 * Marks video URL as "youtube-video" so prepare-media.mjs can clip it with yt-dlp.
 */
export async function fetchYouTubeSource(source, maxItems = 5) {
  const channelId = String(source.channelId || "").trim();
  if (!channelId) return [];

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetchWithTimeout(feedUrl);
  if (!res.ok) {
    throw new Error(`YouTube RSS fetch failed (${res.status}) for ${channelId}`);
  }
  const xml = await res.text();
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];

  const items = [];
  for (const entry of entries.slice(0, maxItems)) {
    const videoId = stripHtml(extractTag(entry, "yt:videoId"));
    if (!videoId) continue;

    const title = stripHtml(extractTag(entry, "title"));
    const description = stripHtml(extractTag(entry, "media:description"));
    const publishedRaw = stripHtml(extractTag(entry, "published"));
    const publishedAt = publishedRaw
      ? new Date(publishedRaw).toISOString()
      : new Date().toISOString();

    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    items.push({
      id: `yt:${videoId}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: "youtube",
      region: source.region || "middle-east",
      publishedAt,
      title: title.slice(0, 180),
      text: [title, description].filter(Boolean).join("\n").slice(0, 1500),
      url: watchUrl,
      media: [
        { type: "youtube-video", url: watchUrl },
        { type: "image", url: thumbUrl },
      ],
    });
  }

  return items;
}
