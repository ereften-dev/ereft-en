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
const AR_MONTHS = {
  "يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4, "ابريل": 4, "إبريل": 4, "مايو": 5, "يونيو": 6,
  "يوليو": 7, "أغسطس": 8, "اغسطس": 8, "سبتمبر": 9, "أكتوبر": 10, "اكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12,
};

/**
 * Feed dates: normal English dates, or Arabic ones like "الأحد، 06 ديسمبر 2026 12:00 ص"
 * (اليوم السابع), which are Cairo time. Arabic digits are accepted too.
 */
export function parseFeedDate(raw) {
  const text = String(raw).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const m = text.match(/(\d{1,2})\s+([؀-ۿ]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*([صم])?)?/);
  if (m && AR_MONTHS[m[2]]) {
    let hour = Number(m[4] || 0);
    if (m[6] === "م" && hour < 12) hour += 12;
    if (m[6] === "ص" && hour === 12) hour = 0;
    // Cairo is UTC+2 (no summer time since 2024 changes aside, close enough for "how old is it").
    const utc = Date.UTC(Number(m[3]), AR_MONTHS[m[2]] - 1, Number(m[1]), hour - 2, Number(m[5] || 0));
    return new Date(utc);
  }
  return new Date(text);
}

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

/** The real article address inside a Bing News redirect link, or "" for any other link. */
export function bingArticleUrl(link) {
  if (!/^https?:\/\/(www\.)?bing\.com\/news\/apiclick/i.test(String(link || ""))) return "";
  try {
    const target = new URL(link).searchParams.get("url") || "";
    return /^https?:\/\//.test(target) ? target : "";
  } catch {
    return "";
  }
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
    // Bing News wraps every link in a redirect whose "tid" changes on each fetch, so the same article looked new
    // every time (one job ad was made twice, 2026-12-20). Use the article's own address as link and id.
    const bingTarget = bingArticleUrl(link);
    if (bingTarget) link = bingTarget;
    const guid = bingTarget || stripHtml(extractTag(block, "guid") || extractTag(block, "id")) || link || title;
    const rawDate =
      stripHtml(extractTag(block, "pubDate")) ||
      stripHtml(extractTag(block, "published")) ||
      stripHtml(extractTag(block, "updated"));
    const parsedDate = rawDate ? parseFeedDate(rawDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const media = extractMediaFromItem(block);
    const fullText = [title, description].filter(Boolean).join("\n").slice(0, 1500);
    if (!title && !description) continue;

    items.push({
      id: bingTarget ? `rss:bing:${guid.slice(0, 300)}` : `rss:${source.id}:${guid.slice(0, 180)}`,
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
