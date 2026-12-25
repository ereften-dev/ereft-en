import path from "node:path";
import { ROOT, readJson } from "../lib/env.mjs";
import { fetchTelegramSource } from "./telegram.mjs";
import { fetchRssSource } from "./rss.mjs";
import { fetchYouTubeSource } from "./youtube.mjs";
import { fetchApifySource } from "./apify.mjs";

/**
 * options.includeSeen: keep news already made into videos (for "أهم 5 أخبار النهاردة").
 * options.maxAgeHours: override the age limit in config/sources.json.
 */
export async function fetchAllFreshNews(options = {}) {
  const sourcesPath = options.sourcesFile || path.join(ROOT, "config", "sources.json");
  const seenNewsPath = options.seenNewsFile || path.join(ROOT, "state", "seen-news.json");
  const cfg = readJson(sourcesPath, { sources: [] });
  const state = readJson(seenNewsPath, {
    seenIds: [],
    recentHeadlines: [],
  });

  const seenSet = new Set(state.seenIds || []);
  const maxItemsPerSource = cfg.maxItemsPerSource || 8;
  const maxAgeMs = (options.maxAgeHours || cfg.maxAgeHours || 18) * 60 * 60 * 1000;
  const nowMs = Date.now();

  const enabledSources = (cfg.sources || []).filter((s) => s.enabled);
  console.log(`📡 Fetching news from ${enabledSources.length} enabled source(s)...`);

  const readOne = async (source) => {
    try {
      let items = [];
      if (source.type === "telegram") {
        items = await fetchTelegramSource(source, maxItemsPerSource);
      } else if (source.type === "rss") {
        items = await fetchRssSource(source, source.maxItems || maxItemsPerSource);
      } else if (source.type === "youtube") {
        items = await fetchYouTubeSource(source, maxItemsPerSource);
      } else if (source.type === "apify-x" || source.type === "apify-facebook") {
        items = await fetchApifySource(source, maxItemsPerSource);
      }
      const got = items.length;
      // "match": only titles about this page's subject (a general or all-sports feed); "hoursAhead": the feed's clock is wrong.
      if (source.match) {
        const re = new RegExp(source.match, "iu");
        items = items.filter((i) => re.test(i.title));
      }
      for (const i of items) {
        const ts = new Date(i.publishedAt).getTime() - (source.hoursAhead || 0) * 36e5;
        if (!Number.isNaN(ts)) i.publishedAt = new Date(Math.min(ts, nowMs)).toISOString();
      }
      console.log(`   ✓ ${source.name} (${source.type}): ${items.length}${got > items.length ? ` of ${got}` : ""} item(s)`);
      if (!got) console.warn(`   ⚠️  ${source.name} (${source.type}) gave nothing: is its feed closed? ${source.url || source.handle || ""}`);
      return items;
    } catch (err) {
      console.warn(`   ⚠️  ${source.name} (${source.type}) failed: ${err.message}`);
      return [];
    }
  };
  // Several at a time: there are many sources now (owner 2026-12-25), and one slow site must not hold the others.
  const lists = new Array(enabledSources.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (next < enabledSources.length) {
        const i = next++;
        lists[i] = await readOne(enabledSources[i]);
      }
    })
  );
  const ids = new Set();
  const allItems = lists.flat().filter((i) => !ids.has(i.id) && ids.add(i.id));

  // Filter out seen items & old items
  const fresh = allItems.filter((item) => {
    if (!options.includeSeen && seenSet.has(item.id)) return false;
    const ts = new Date(item.publishedAt).getTime();
    if (!Number.isNaN(ts) && nowMs - ts > maxAgeMs) return false;
    return true;
  });

  // Sort newest first, giving slight boost to items with video/images
  fresh.sort((a, b) => {
    const tDiff = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    return tDiff;
  });

  console.log(`📰 Total fresh unseen candidates: ${fresh.length}`);
  return { fresh, state };
}
