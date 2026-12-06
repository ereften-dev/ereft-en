import path from "node:path";
import { ROOT, readJson, fetchWithTimeout } from "./lib/env.mjs";
import { fetchAllFreshNews } from "./fetchers/index.mjs";
import { fixLetters, pickCandidates } from "./select-and-script.mjs";

/**
 * Daily fixed segments (owner 2026-12-06):
 *  - prices: gold and dollar in the morning, numbers count up on screen
 *  - league: Egyptian league results at night
 *  - top5:   "أهم 5 أخبار النهاردة" at the end of the day
 *
 * Each builder returns the same shape:
 *   { label, title, note, rows, scriptLines, social }
 * scriptLines[0] is the opening line, scriptLines[1..rows.length] read the rows
 * one by one (row i appears on screen while line i+1 is spoken), and the last
 * line is the brand call to action.
 * Prices and league scripts are written by code from the data, so no fact can be
 * invented. Only the top 5 uses Gemini (fact-locked, like the normal news).
 */

const segmentsCfg = () => readJson(path.join(ROOT, "config", "segments.json"));
const brandCfg = () => readJson(path.join(ROOT, "config", "brand.json"));

/** "2026-12-06" in Cairo time. */
export function cairoDateISO(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(date);
}

export function cairoDateLabel(date = new Date()) {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

const fmt = (n, decimals = 0) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

// Spoken forms: the voice reads "اتنين صفر" better than "2 - 0", and plain
// digits better than "6,579".
const SCORE_WORDS = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة"];
const sayScore = (n) => SCORE_WORDS[n] ?? String(n);
const sayPounds = (value) => {
  const pounds = Math.floor(value);
  const piasters = Math.round((value - pounds) * 100);
  return piasters ? `${pounds} جنيه و${piasters} قرش` : `${pounds} جنيه`;
};

/* ------------------------------------------------------------------ */
/* Gold and dollar                                                      */
/* ------------------------------------------------------------------ */
export async function buildPricesSegment() {
  const cfg = segmentsCfg().prices;
  const brand = brandCfg();

  const fxRes = await fetchWithTimeout(cfg.usdRateUrl, {}, 15000);
  if (!fxRes.ok) throw new Error(`Dollar rate source failed (${fxRes.status})`);
  const fx = await fxRes.json();
  const egp = Number(fx?.rates?.EGP);
  if (!Number.isFinite(egp) || egp < 10 || egp > 500) throw new Error(`Odd dollar rate: ${egp}`);

  const goldRes = await fetchWithTimeout(cfg.goldUsdOunceUrl, {}, 15000);
  if (!goldRes.ok) throw new Error(`Gold price source failed (${goldRes.status})`);
  const gold = await goldRes.json();
  const ounceUsd = Number(gold?.price);
  if (!Number.isFinite(ounceUsd) || ounceUsd < 500 || ounceUsd > 20000) throw new Error(`Odd gold price: ${ounceUsd}`);

  const GRAMS_PER_OUNCE = 31.1035;
  const g24 = (ounceUsd * egp) / GRAMS_PER_OUNCE;
  const g21 = (g24 * 21) / 24;
  const g18 = (g24 * 18) / 24;
  const round = (n) => Math.round(n);

  const rows = [
    { kind: "price", label: "الدولار", value: Number(egp.toFixed(2)), decimals: 2, suffix: "جنيه" },
    { kind: "price", label: "جرام دهب عيار 24", value: round(g24), decimals: 0, suffix: "جنيه" },
    { kind: "price", label: "جرام دهب عيار 21", value: round(g21), decimals: 0, suffix: "جنيه" },
    { kind: "price", label: "جرام دهب عيار 18", value: round(g18), decimals: 0, suffix: "جنيه" },
    { kind: "price", label: "أوقية الدهب عالمياً", value: Number(ounceUsd.toFixed(0)), decimals: 0, suffix: "دولار" },
  ];

  const scriptLines = [
    "عرفت إن ده سعر الدهب والدولار النهاردة؟",
    `الدولار بـ ${sayPounds(Number(egp.toFixed(2)))}.`,
    `وجرام الدهب عيار 24 بـ ${round(g24)} جنيه.`,
    `وعيار 21 بـ ${round(g21)}.`,
    `وعيار 18 بـ ${round(g18)}، من غير مصنعية.`,
    // The world ounce price is shown on screen only (shorter video, owner 2026-12-06).
    brand.outroCta,
  ];

  const dateLabel = cairoDateLabel();
  const lines = rows.map((r) => `${r.label}: ${fmt(r.value, r.decimals)} ${r.suffix}`);
  return {
    label: cfg.label,
    title: cfg.title,
    note: cfg.note,
    rows,
    scriptLines,
    sourceNote: `Dollar: open.er-api.com (${fx.time_last_update_utc || "?"}); gold: gold-api.com (${gold.updatedAt || "?"})`,
    social: {
      title: `سعر الدهب والدولار النهاردة ${dateLabel}`,
      caption: `سعر الدهب والدولار النهاردة ${dateLabel}:\n${lines.join("\n")}\n(${cfg.note})\nإنت شايف الأسعار رايحة على فين؟ قولنا في الكومنتات 👇`,
      shortCaption: `الدولار ${fmt(egp, 2)} جنيه، وجرام عيار 21 حوالي ${fmt(round(g21))} جنيه (سعر عالمي من غير مصنعية).`,
      hashtags: ["#عرفت_إن", "#سعر_الدهب", "#سعر_الدولار", "#أسعار_النهاردة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Egyptian league results                                              */
/* ------------------------------------------------------------------ */
export async function buildLeagueSegment(dateISO = cairoDateISO()) {
  const cfg = segmentsCfg().league;
  const brand = brandCfg();
  const url = `https://www.thesportsdb.com/api/v1/json/${cfg.theSportsDbKey}/eventsday.php?d=${dateISO}&l=${cfg.theSportsDbLeagueId}`;
  const res = await fetchWithTimeout(url, {}, 15000);
  if (!res.ok) throw new Error(`League results source failed (${res.status})`);
  const data = await res.json();
  const ar = (name) => {
    const n = cfg.teamsAr[name];
    if (!n) console.warn(`⚠️  No Arabic name for team "${name}" (add it to config/segments.json)`);
    return n || name;
  };

  const finished = (data?.events || []).filter(
    (e) =>
      e.intHomeScore !== null &&
      e.intAwayScore !== null &&
      e.intHomeScore !== "" &&
      /^(FT|AET|PEN|Match Finished)$/i.test(String(e.strStatus || "FT"))
  );
  if (finished.length === 0) {
    console.log(`ℹ️  No finished Egyptian league matches on ${dateISO}. No video.`);
    return null;
  }

  const matches = finished.slice(0, 6).map((e) => ({
    kind: "match",
    home: ar(e.strHomeTeam),
    away: ar(e.strAwayTeam),
    homeScore: Number(e.intHomeScore),
    awayScore: Number(e.intAwayScore),
  }));

  const say = (m) => {
    if (m.homeScore === m.awayScore) {
      return m.homeScore === 0
        ? `${m.home} و${m.away} اتعادلوا من غير أهداف.`
        : `${m.home} و${m.away} اتعادلوا ${sayScore(m.homeScore)} ${sayScore(m.awayScore)}.`;
    }
    const [w, l, ws, ls] =
      m.homeScore > m.awayScore
        ? [m.home, m.away, m.homeScore, m.awayScore]
        : [m.away, m.home, m.awayScore, m.homeScore];
    return `${w} كسب ${l} ${sayScore(ws)} ${sayScore(ls)}.`;
  };

  // Matches of another day (--date) must not say "النهاردة".
  const isToday = dateISO === cairoDateISO();
  const dateLabel = cairoDateLabel(new Date(`${dateISO}T12:00:00Z`));
  const when = isToday ? "النهاردة" : `يوم ${dateLabel}`;
  const opener =
    matches.length === 1 ? `عرفت إن دي نتيجة ماتش الدوري المصري ${when}؟` : `عرفت إن دي نتايج الدوري المصري ${when}؟`;
  return {
    label: cfg.label,
    title: isToday ? (matches.length === 1 ? "نتيجة الدوري المصري النهاردة" : cfg.title) : "نتايج الدوري المصري",
    note: `الدوري المصري • ${dateLabel}`,
    dateLabel,
    tickerText: matches.map((m) => `${m.home} ${m.homeScore} - ${m.awayScore} ${m.away}`).join("  ◆  "),
    rows: matches,
    scriptLines: [opener, ...matches.map(say), brand.outroCta],
    sourceNote: `TheSportsDB eventsday ${dateISO}`,
    social: {
      // Another day's matches (--date) must not say "النهاردة" (owner 2026-12-06, league-6).
      title: isToday ? `نتايج الدوري المصري النهاردة ${dateLabel}` : `نتايج الدوري المصري ${when}`,
      caption: `${isToday ? `نتايج الدوري المصري النهاردة ${dateLabel}` : `نتايج الدوري المصري ${when}`}:\n${matches
        .map((m) => `${m.home} ${m.homeScore} - ${m.awayScore} ${m.away}`)
        .join("\n")}\nمين أحسن فريق ${isToday ? "النهاردة" : "في الجولة دي"} في رأيك؟ 👇`,
      shortCaption: matches.map((m) => `${m.home} ${m.homeScore}-${m.awayScore} ${m.away}`).join(" | ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#الدوري_المصري", ...(isToday ? ["#نتايج_النهاردة"] : []), "#كورة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Top 5 news of the day (Gemini, fact-locked)                          */
/* ------------------------------------------------------------------ */
export async function buildTop5Segment() {
  const cfg = segmentsCfg().top5;
  const brand = brandCfg();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");

  const { fresh } = await fetchAllFreshNews({ includeSeen: true, maxAgeHours: cfg.maxAgeHours });
  if (fresh.length < 5) {
    console.log(`ℹ️  Only ${fresh.length} news today, not enough for a top 5. No video.`);
    return null;
  }
  const shown = pickCandidates(fresh).map((item, idx) => ({
    index: idx,
    sourceName: item.sourceName,
    region: item.region,
    publishedAt: item.publishedAt,
    title: item.title,
    text: item.text.slice(0, 400),
  }));

  const prompt = `
You are the news editor of the short-video channel "${brand.name}" (Egypt and the Middle East).
From the news items below, choose the 5 MOST IMPORTANT different stories of today for Egyptian viewers.
- EGYPT FIRST: prices (gold, dollar, petrol, food), Egyptian government decisions that touch daily life, Egyptian football; then other big Egypt news; then big Middle East events.
- Never two items about the same event. No ads, rumors or gore.
- For each story write, in light Cairo Egyptian Arabic:
  * "title": 4 to 8 words for the screen that carry the actual fact, not a vague label. Good: "اللحوم ممكن تغلى بسبب النقل التقيل". Bad: "تحذير من ارتفاع الأسعار".
  * "line": ONE spoken sentence of 8 to 14 words in Egyptian colloquial Arabic (عامية مصرية), the way a young Cairo presenter talks. Use words like "قال", "بيقول", "اللي", "دلوقتي", "هيحصل". Do NOT write formal fusha like "حذر", "أعلنت", "أكد" at the start, "التي", "الذي", "قد".
    Example: "نقيب الفلاحين بيقول إن الخضار واللحوم ممكن تغلى بسبب قواعد النقل التقيل الجديدة."
- STRICTLY FACT-LOCKED: every word must restate facts written in that item's title or text. Never add numbers, names, places, reasons, reactions or anything not written there.
- Order them from most to least important.

NEWS ITEMS:
${JSON.stringify(shown, null, 2)}

Respond ONLY with JSON: {"stories": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini top 5 error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/^```json\s*/i, "").replace(/```$/i, "");
  const parsed = JSON.parse(raw);
  const seenIdx = new Set();
  const stories = (parsed.stories || [])
    .filter((s) => Number.isInteger(s.index) && shown[s.index] && !seenIdx.has(s.index) && seenIdx.add(s.index))
    .map((s) => ({ ...s, title: fixLetters(s.title).trim(), line: fixLetters(s.line).trim() }))
    .filter((s) => s.title && s.line)
    .slice(0, 5);
  if (stories.length < 3) {
    console.log(`ℹ️  Gemini gave only ${stories.length} usable stories. No video.`);
    return null;
  }

  const ordinals = ["أول خبر", "تاني خبر", "تالت خبر", "رابع خبر", "خامس خبر"];
  const rows = stories.map((s, i) => ({ kind: "headline", rank: i + 1, text: s.title }));
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: stories.length === 5 ? cfg.title : `أهم ${stories.length} أخبار النهاردة`,
    note: `ملخص اليوم • ${dateLabel}`,
    tickerText: stories.map((s) => s.title).join("  ◆  "),
    rows,
    scriptLines: [
      `عرفت إن دي أهم ${stories.length === 5 ? "5" : stories.length} أخبار النهاردة؟`,
      ...stories.map((s, i) => `${ordinals[i]}: ${s.line.replace(/[.!؟?]*$/, "")}.`),
      brand.outroCta,
    ],
    sourceNote: stories.map((s) => `${shown[s.index].sourceName}: ${shown[s.index].title}`).join(" | "),
    social: {
      title: `أهم أخبار النهاردة ${dateLabel}`,
      caption: `أهم أخبار النهاردة ${dateLabel}:\n${stories.map((s, i) => `${i + 1}. ${s.title}`).join("\n")}\nأنهي خبر فيهم شاغلك أكتر؟ 👇`,
      shortCaption: stories.map((s, i) => `${i + 1}. ${s.title}`).join(" ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#أخبار_مصر", "#ملخص_اليوم", "#أهم_الأخبار"],
    },
  };
}
