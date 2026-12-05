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

    // First outside link in the post (e.g. the article on ara.tv / hdth.tv),
    // used later to fetch the article's own picture.
    const articleUrl =
      (textMatch?.[1] || "")
        .match(/<a[^>]+href="(https?:\/\/[^"]+)"/gi)
        ?.map((a) => a.match(/href="([^"]+)"/i)[1].replace(/&amp;/g, "&"))
        .find((href) => !/^https?:\/\/(t\.me|telegram\.me)\//i.test(href)) || "";

    // Extract media (videos & photos)
    const media = [];
    const addMedia = (type, rawUrl) => {
      const url = String(rawUrl || "").replace(/&amp;/g, "&");
      if (url && !media.some((m) => m.url === url)) media.push({ type, url });
    };

    // Small videos come with a direct <video src>. Big ones show
    // "Media is too big" in the web preview: there is no video file then.
    for (const m of block.matchAll(/<video[^>]+src="([^"]+)"/g)) addMedia("video", m[1]);

    // Photos (single photos and albums)
    for (const m of block.matchAll(
      /tgme_widget_message_photo_wrap[^>]+style="[^"]*background-image:url\('([^']+)'\)/g
    )) {
      addMedia("image", m[1]);
    }

    // Still frame of a video (used as a picture when the video itself is not available)
    for (const m of block.matchAll(
      /tgme_widget_message_video_thumb"[^>]*style="[^"]*background-image:url\('([^']+)'\)/g
    )) {
      addMedia("image", m[1]);
    }

    // Picture of a shared article link (Al Arabiya, Al Hadath post links like this)
    for (const m of block.matchAll(/link_preview_image"[^>]*style="[^"]*background-image:url\('([^']+)'\)/g)) {
      addMedia("image", m[1]);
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
      articleUrl,
      media,
    });
  }

  // Return newest first
  return items.reverse().slice(0, maxItems);
}
