import { fetchWithTimeout, stripHtml } from "../lib/env.mjs";

/**
 * Scrapes public Telegram channel web preview (https://t.me/s/<handle>)
 * Extracts text, images, and direct video URLs with zero API keys required.
 */
export async function fetchTelegramSource(source, maxItems = 8) {
  const handle = String(source.handle || "").replace(/^@/, "").trim();
  if (!handle) return [];

  const url = `https://t.me/s/${encodeURIComponent(handle)}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Telegram fetch failed (${res.status}) for @${handle}`);
  }
  const html = await res.text();

  // Split by message widget blocks
  const blocks = html.split(/<div class="tgme_widget_message_wrap /);
  blocks.shift();

  const items = [];
  for (const block of blocks) {
    const postMatch = block.match(/data-post="([^"]+)"/);
    if (!postMatch) continue;
    const postKey = postMatch[1]; // e.g. AJA_Egypt/12345

    const dateMatch = block.match(/<time[^>]+datetime="([^"]+)"/);
    const publishedAt = dateMatch ? new Date(dateMatch[1]).toISOString() : new Date().toISOString();

    // Extract text
    const textMatch = block.match(
      /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/
    );
    const text = textMatch ? stripHtml(textMatch[1]) : "";

    // Extract media (videos & photos)
    const media = [];

    const videoRegex = /<video[^>]+src="([^"]+)"/g;
    let vMatch;
    while ((vMatch = videoRegex.exec(block)) !== null) {
      if (vMatch[1] && !media.some((m) => m.url === vMatch[1])) {
        media.push({ type: "video", url: vMatch[1].replace(/&amp;/g, "&") });
      }
    }

    const photoRegex = /tgme_widget_message_photo_wrap[^>]+style="[^"]*background-image:url\('([^']+)'\)/g;
    let pMatch;
    while ((pMatch = photoRegex.exec(block)) !== null) {
      if (pMatch[1] && !media.some((m) => m.url === pMatch[1])) {
        media.push({ type: "image", url: pMatch[1].replace(/&amp;/g, "&") });
      }
    }

    if (!text && media.length === 0) continue;
    // Skip very short non-news messages unless they have media
    if (text.length < 30 && media.length === 0) continue;

    const firstLine = text.split(/\n/)[0] || text.slice(0, 120);
    items.push({
      id: `tg:${postKey}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: "telegram",
      region: source.region || "middle-east",
      publishedAt,
      title: firstLine.slice(0, 160),
      text: text.slice(0, 1500),
      url: `https://t.me/${postKey}`,
      media,
    });
  }

  // Return newest first
  return items.reverse().slice(0, maxItems);
}
