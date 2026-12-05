import { decodeHtmlEntities, fetchWithTimeout, stripHtml } from "../lib/env.mjs";

function extractTag(xml, tagName) {
  const rx = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = xml.match(rx);
  if (!match) return "";
  // Unwrap <![CDATA[...]]> (BBC Arabic and many other feeds), otherwise
  // stripHtml() treats the whole CDATA block as one tag and deletes the text.
  return match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

/**
 * Feeds send small thumbnails; the video is 1080x1920, so ask the site for a
 * big copy of the same picture (checked 2026-12-05):
 *  - Sky News Arabia: .../images/v1/YYYY/MM/DD/<id>/95/53/<file>  -> 1900/1069
 *  - BBC Arabic:      ichef.bbci.co.uk/ace/ws/240/...             -> ws/1536
 */
export function biggerImageUrl(url) {
  return String(url || "")
    .replace(
      /^(https?:\/\/images\.skynewsarabia\.com\/images\/v1\/\d{4}\/\d{2}\/\d{2}\/\d+\/)\d+\/\d+\//i,
      "$11900/1069/"
    )
    .replace(/^(https?:\/\/ichef\.bbci\.co\.uk\/ace\/ws\/)\d+\//i, "$11536/");
}

function extractMediaFromItem(itemXml) {
  const media = [];

  // <enclosure url="..." type="image/jpeg" /> or video/mp4
  const encRegex = /<enclosure\s+([^>]+)\/?>/gi;
  let m;
  while ((m = encRegex.exec(itemXml)) !== null) {
    const attrs = m[1];
    const url = attrs.match(/url=["']([^"']+)["']/i)?.[1];
    const type = attrs.match(/type=["']([^"']+)["']/i)?.[1] || "";
    if (url) {
      media.push({
        type: /video/i.test(type) ? "video" : "image",
        url: biggerImageUrl(decodeHtmlEntities(url)),
      });
    }
  }

  // <media:content url="..." medium="image|video" />
  const mcRegex = /<media:(?:content|thumbnail)\s+([^>]+)\/?>/gi;
  while ((m = mcRegex.exec(itemXml)) !== null) {
    const attrs = m[1];
    const url = attrs.match(/url=["']([^"']+)["']/i)?.[1];
    const medium = attrs.match(/(?:medium|type)=["']([^"']+)["']/i)?.[1] || "";
    if (url && !media.some((x) => x.url === url)) {
      media.push({
        type: /video/i.test(medium) ? "video" : "image",
        url: biggerImageUrl(decodeHtmlEntities(url)),
      });
    }
  }

  // Inline <img src="..."> inside description/content
  const decoded = decodeHtmlEntities(itemXml);
  const imgMatch = decoded.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch && !media.some((x) => x.url === biggerImageUrl(imgMatch[1]))) {
    media.push({ type: "image", url: biggerImageUrl(imgMatch[1]) });
  }

  return media;
}

/**
 * Zero-dependency RSS 2.0 & Atom fetcher.
 * Works for Arabic news sites AND RSSHub bridges (Facebook / X).
 */
export async function fetchRssSource(source, maxItems = 8) {
  if (!source.url) return [];
  const res = await fetchWithTimeout(source.url);
  if (!res.ok) {
    throw new Error(`RSS fetch failed (${res.status}) for ${source.url}`);
  }
  const xml = await res.text();

  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blocks = isAtom
    ? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []
    : xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];

  const items = [];
  for (const block of blocks.slice(0, maxItems)) {
    const title = stripHtml(extractTag(block, "title"));
    const rawDesc =
      extractTag(block, "content:encoded") ||
      extractTag(block, "description") ||
      extractTag(block, "summary") ||
      extractTag(block, "content");
    const description = stripHtml(rawDesc);

    let link = stripHtml(extractTag(block, "link"));
    if (!link) {
      link = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || "";
    }
    const guid = stripHtml(extractTag(block, "guid") || extractTag(block, "id")) || link || title;
    const rawDate =
      stripHtml(extractTag(block, "pubDate")) ||
      stripHtml(extractTag(block, "published")) ||
      stripHtml(extractTag(block, "updated"));
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const media = extractMediaFromItem(block);
    const fullText = [title, description].filter(Boolean).join("\n").slice(0, 1500);
    if (!title && !description) continue;

    items.push({
      id: `rss:${source.id}:${guid.slice(0, 180)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: "rss",
      region: source.region || "middle-east",
      publishedAt,
      title: title.slice(0, 180),
      text: fullText,
      url: link,
      media,
    });
  }

  return items;
}
