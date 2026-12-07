import path from "node:path";
import { ROOT, readJson, writeJson, fetchWithTimeout } from "./lib/env.mjs";
import { fetchAllFreshNews } from "./fetchers/index.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { cairoDateISO, cairoDateLabel, formatDelta, sayPounds } from "./segments.mjs";

/**
 * More fixed segments (owner 2026-12-06: "نفذ 1,2,3,4,5,6,7,9,10"):
 *  - currencies: Saudi riyal, Kuwaiti dinar, UAE dirham, euro, pound sterling in EGP (+ change vs yesterday)
 *  - prayer:     prayer times in Cairo; in Ramadan the imsakiya (إمساك / فطار)
 *  - trends:     "الناس بتدور على إيه النهاردة؟" (Google Trends Egypt, Gemini writes the lines)
 *  - onthisday:  "حصل في زي النهاردة" (Arabic Wikipedia, Egypt first, Gemini rewrites in عامية)
 *  - fuel:       petrol and diesel prices, only when the news says they changed
 *  - seasons:    days left to Ramadan, the Eids, official holidays and the owner's own dates
 * Every builder returns the same shape as scripts/segments.mjs, or null when there is nothing to make.
 */

const segmentsCfg = () => readJson(path.join(ROOT, "config", "segments.json"));
const brandCfg = () => readJson(path.join(ROOT, "config", "brand.json"));
const statePath = (name) => path.join(ROOT, "state", name);

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toLatinDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));

/** Small Gemini call that must answer JSON. */
/** Gemini JSON answer; tries again (up to 3 times) when the answer is broken JSON or the server is busy. */
export async function geminiJson(prompt, temperature = 0.3, modelOverride = "") {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await geminiJsonOnce(prompt, temperature, modelOverride);
    } catch (err) {
      lastErr = err;
      const retry = err instanceof SyntaxError || /\b(500|502|503|504)\b|fetch failed/.test(String(err.message));
      if (!retry || attempt === 3) break;
      console.warn(`⚠️  Gemini try ${attempt} failed (${String(err.message).slice(0, 100)}); trying again...`);
      await new Promise((r) => setTimeout(r, 4000 * attempt));
    }
  }
  throw lastErr;
}

async function geminiJsonOnce(prompt, temperature, modelOverride) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");
  const model = modelOverride || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature, responseMimeType: "application/json" },
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini error (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/^```json\s*/i, "").replace(/```$/i, "");
  return JSON.parse(raw);
}

/** Keeps yesterday's values as the baseline when re-run on the same day (same rule as prices). */
function rollState(file, snapshot) {
  const prev = readJson(statePath(file), { current: null, previous: null });
  const baseline = prev?.current && prev.current.date !== snapshot.date ? prev.current : prev?.previous || null;
  writeJson(statePath(file), { current: snapshot, previous: baseline, updatedAt: new Date().toISOString() });
  return baseline;
}

/* ------------------------------------------------------------------ */
/* 2. Currencies vs the Egyptian pound                                  */
/* ------------------------------------------------------------------ */
export async function buildCurrenciesSegment() {
  const all = segmentsCfg();
  const cfg = all.currencies;
  const brand = brandCfg();

  const res = await fetchWithTimeout(all.prices.usdRateUrl, {}, 15000);
  if (!res.ok) throw new Error(`Currency rates source failed (${res.status})`);
  const rates = (await res.json())?.rates || {};
  const egpPerUsd = Number(rates.EGP);
  if (!Number.isFinite(egpPerUsd) || egpPerUsd < 10 || egpPerUsd > 500) throw new Error(`Odd EGP rate: ${egpPerUsd}`);

  const date = cairoDateISO();
  const snapshot = { date };
  const list = [];
  for (const c of cfg.list) {
    const perUsd = Number(rates[c.code]);
    if (!Number.isFinite(perUsd) || perUsd <= 0) continue;
    const egp = Number((egpPerUsd / perUsd).toFixed(2));
    snapshot[c.code] = egp;
    list.push({ ...c, egp });
  }
  if (list.length < 3) throw new Error("Too few currency rates returned.");
  const baseline = rollState("last-currencies.json", snapshot);

  const rows = list.map((c) => ({
    kind: "price",
    label: c.name,
    value: c.egp,
    decimals: 2,
    suffix: "جنيه",
    ...formatDelta(c.egp, baseline?.[c.code], 2, 0.02),
  }));
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: cfg.note,
    dateLabel,
    tickerText: list.map((c) => `${c.name}: ${c.egp.toFixed(2)} جنيه`).join("  ◆  "),
    rows,
    scriptLines: [
      "عرفت إن ده سعر العملات قصاد الجنيه النهاردة؟",
      ...list.map((c, i) => `${i ? "و" : ""}${c.spoken || c.name} بـ ${sayPounds(c.egp)}.`),
      brand.outroCta,
    ],
    sourceNote: `open.er-api.com (${date})`,
    social: {
      title: `سعر العملات النهاردة ${dateLabel}`,
      caption: `سعر العملات قصاد الجنيه النهاردة ${dateLabel}:\n${list
        .map((c) => `${c.flag || "💱"} ${c.name}: ${c.egp.toFixed(2)} جنيه`)
        .join("\n")}\n(${cfg.note})\nإنت محتاج أنهي عملة فيهم؟ 👇`,
      shortCaption: list.map((c) => `${c.name} ${c.egp.toFixed(2)}`).join(" | "),
      hashtags: ["#عرفت_إن", "#سعر_الريال", "#أسعار_العملات", "#الجنيه_المصري"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 5. Prayer times (and the Ramadan imsakiya)                           */
/* ------------------------------------------------------------------ */
function to12h(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = ((h + 11) % 12) + 1;
  return { h, m, h12, text: `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "ص" : "م"}` };
}

/** "5 و5 دقايق", "4 ونص", "6 إلا ربع" — how a Cairo presenter reads a prayer time (the prayer name says the part of day). */
function sayTime({ m, h12 }) {
  if (m === 45) return `${(h12 % 12) + 1} إلا ربع`;
  const unit = m === 1 ? "دقيقة" : m === 2 ? "دقيقتين" : m <= 10 ? `${m} دقايق` : `${m} دقيقة`;
  const mins = m === 0 ? "" : m === 15 ? " وربع" : m === 30 ? " ونص" : m === 2 || m === 1 ? ` و${unit}` : ` و${unit}`;
  return `${h12}${mins}`;
}

export async function buildPrayerSegment() {
  const cfg = segmentsCfg().prayer;
  const brand = brandCfg();
  const [y, mo, d] = cairoDateISO().split("-");
  const url = `https://api.aladhan.com/v1/timingsByCity/${d}-${mo}-${y}?city=${encodeURIComponent(cfg.city)}&country=Egypt&method=${cfg.method}`;
  const res = await fetchWithTimeout(url, {}, 15000);
  if (!res.ok) throw new Error(`Prayer times source failed (${res.status})`);
  const data = (await res.json())?.data;
  const t = data?.timings;
  if (!t?.Fajr || !t?.Maghrib) throw new Error("Prayer times source gave no times.");
  const clean = (s) => String(s).slice(0, 5);
  const hijri = data.date?.hijri || {};
  const isRamadan = Number(hijri.month?.number) === 9;
  const dateLabel = cairoDateLabel();

  const items = isRamadan
    ? [
        ["الإمساك", clean(t.Imsak)],
        ["الفجر", clean(t.Fajr)],
        ["المغرب (الفطار)", clean(t.Maghrib)],
        ["العشا", clean(t.Isha)],
      ]
    : [
        ["الفجر", clean(t.Fajr)],
        ["الضهر", clean(t.Dhuhr)],
        ["العصر", clean(t.Asr)],
        ["المغرب", clean(t.Maghrib)],
        ["العشا", clean(t.Isha)],
      ];
  const times = items.map(([name, hhmm]) => ({ name, ...to12h(hhmm) }));
  const rows = times.map((x) => ({ kind: "stat", label: x.name, valueText: x.text }));
  const ramadanDay = Number(hijri.day);

  const scriptLines = isRamadan
    ? [
        `عرفت إن ده ميعاد الفطار والسحور النهاردة، يوم ${ramadanDay} رمضان؟`,
        ...times.map((x) => `${x.name.replace(" (الفطار)", "")} الساعة ${sayTime(x)}.`),
        brand.outroCta,
      ]
    : [
        "عرفت إن دي مواعيد الصلاة النهاردة في القاهرة؟",
        ...times.map((x) => `${x.name} الساعة ${sayTime(x)}.`),
        brand.outroCta,
      ];

  return {
    label: isRamadan ? "إمساكية رمضان" : cfg.label,
    title: isRamadan ? `إمساكية يوم ${ramadanDay} رمضان` : cfg.title,
    note: cfg.note,
    dateLabel,
    tickerText: times.map((x) => `${x.name} ${x.text}`).join("  ◆  "),
    rows,
    scriptLines,
    sourceNote: `aladhan.com method ${cfg.method} (${cfg.city})`,
    social: {
      title: isRamadan ? `إمساكية يوم ${ramadanDay} رمضان ${dateLabel}` : `مواعيد الصلاة النهاردة ${dateLabel}`,
      caption: `${isRamadan ? `إمساكية يوم ${ramadanDay} رمضان` : "مواعيد الصلاة النهاردة في القاهرة"} (${dateLabel}):\n${times
        .map((x) => `🕌 ${x.name}: ${x.text}`)
        .join("\n")}\n(${cfg.note})\n${isRamadan ? "بتفطر فين النهاردة؟ 👇" : "شاركها مع حد بتحبه 👇"}`,
      shortCaption: times.map((x) => `${x.name} ${x.text}`).join(" | "),
      hashtags: isRamadan
        ? ["#عرفت_إن", "#إمساكية_رمضان", "#رمضان", "#مواعيد_الصلاة"]
        : ["#عرفت_إن", "#مواعيد_الصلاة", "#القاهرة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 4. Google Trends Egypt: "الناس بتدور على إيه النهاردة؟"               */
/* ------------------------------------------------------------------ */
const xmlText = (s) =>
  String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

async function fetchTrends(url) {
  const res = await fetchWithTimeout(url, { headers: { "User-Agent": "Mozilla/5.0" } }, 15000);
  if (!res.ok) throw new Error(`Google Trends failed (${res.status})`);
  const xml = await res.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, body]) => ({
    query: xmlText(body.match(/<title>([\s\S]*?)<\/title>/)?.[1]),
    traffic: xmlText(body.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/)?.[1]),
    news: [...body.matchAll(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/g)].map((m) => xmlText(m[1])).slice(0, 3),
  }));
}

export async function buildTrendsSegment() {
  const cfg = segmentsCfg().trends;
  const brand = brandCfg();
  const items = (await fetchTrends(cfg.rssUrl)).filter((x) => x.query).slice(0, 15);
  if (items.length < 3) {
    console.log(`ℹ️  Only ${items.length} Google trends. No video.`);
    return null;
  }
  const shown = items.map((x, index) => ({ index, ...x }));
  const prompt = `
You write for the Egyptian short-video channel "${brand.name}". Below are today's top Google searches in Egypt, each with the news headlines Google attached to it (headlines may be in English).
Choose the 5 searches most interesting for Egyptian viewers. Skip: adult content, gambling and betting, ads, private people (not public figures), deaths of private people, gore, and anything without a news headline that explains it unless the search itself is clear (e.g. a match "X vs Y").
For each chosen search write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 2 to 6 words for the screen naming WHAT people searched for, in Arabic letters (translate team and person names into the usual Arabic spelling). Example: "ماتش لاتسيو وأتالانتا".
- "line": ONE spoken sentence of 8 to 16 words saying why people searched for it, using ONLY facts written in its headlines. Example: "ناس كتير دورت على ماتش لاتسيو وأتالانتا في الدوري الإيطالي النهاردة." If the headlines do not explain it, only say that many people searched for it.
STRICTLY FACT-LOCKED: never add a score, number, name, reason or result that is not written in that search's headlines. No fusha words like "حيث", "التي", "الذي", "قد".

SEARCHES:
${JSON.stringify(shown, null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();
  const parsed = await geminiJson(prompt);
  const used = new Set();
  const picks = (parsed.picks || [])
    .filter((p) => Number.isInteger(p.index) && shown[p.index] && !used.has(p.index) && used.add(p.index))
    .map((p) => ({ ...p, title: fixLetters(String(p.title || "")).trim(), line: fixLetters(String(p.line || "")).trim() }))
    .filter((p) => p.title && p.line)
    .slice(0, 5);
  if (picks.length < 3) {
    console.log(`ℹ️  Gemini kept only ${picks.length} trends. No video.`);
    return null;
  }
  const ordinals = ["أول حاجة", "تاني حاجة", "تالت حاجة", "رابع حاجة", "خامس حاجة"];
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `${cfg.note} • ${dateLabel}`,
    dateLabel,
    tickerText: picks.map((p) => p.title).join("  ◆  "),
    rows: picks.map((p, i) => ({ kind: "headline", rank: i + 1, text: p.title })),
    scriptLines: [
      "عرفت إن دي أكتر حاجات المصريين دوّروا عليها النهاردة؟",
      ...picks.map((p, i) => `${ordinals[i]}: ${p.line.replace(/[.!؟?]*$/, "")}.`),
      brand.outroCta,
    ],
    sourceNote: picks.map((p) => `Google Trends EG: ${shown[p.index].query} (${shown[p.index].traffic})`).join(" | "),
    social: {
      title: `الناس بتدور على إيه النهاردة؟ ${dateLabel}`,
      caption: `أكتر حاجات المصريين دوّروا عليها النهاردة (${dateLabel}):\n${picks
        .map((p, i) => `${i + 1}. ${p.title}`)
        .join("\n")}\nإنت دورت على إيه النهاردة؟ 👇`,
      shortCaption: picks.map((p, i) => `${i + 1}. ${p.title}`).join(" ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#تريند_مصر", "#جوجل", "#الناس_بتدور_على_إيه"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 6. "حصل في زي النهاردة" (Arabic Wikipedia, Egypt first)               */
/* ------------------------------------------------------------------ */
const EGYPT_RE = /مصر|المصري|المصرية|القاهرة|الإسكندرية|السويس|سيناء|أسوان|الأقصر|عبد الناصر|السادات|محمد علي باشا|النيل|الأهرام/;
const ARAB_RE = /العرب|السعودية|الإمارات|الكويت|قطر|البحرين|عمان|الأردن|سوريا|لبنان|فلسطين|العراق|اليمن|ليبيا|تونس|الجزائر|المغرب|السودان|الجامعة العربية/;
const DARK_RE = /مقتل|قتل|قتلى|مجزرة|مذبحة|إعدام|اغتيال|انفجار|تفجير|انتحار|إبادة|ضحايا|مصرع/;

export async function buildOnThisDaySegment() {
  const cfg = segmentsCfg().onthisday;
  const brand = brandCfg();
  const [, mo, d] = cairoDateISO().split("-");
  const res = await fetchWithTimeout(
    `https://api.wikimedia.org/feed/v1/wikipedia/ar/onthisday/events/${mo}/${d}`,
    { headers: { "User-Agent": "ereft-en-news-bot/1.0" } },
    20000
  );
  if (!res.ok) throw new Error(`Wikipedia on-this-day failed (${res.status})`);
  const events = ((await res.json())?.events || [])
    .filter((e) => e.text && Number.isFinite(Number(e.year)) && !DARK_RE.test(e.text))
    .map((e) => ({ year: Number(e.year), text: String(e.text).trim() }));
  const egypt = events.filter((e) => EGYPT_RE.test(e.text));
  const arab = events.filter((e) => !EGYPT_RE.test(e.text) && ARAB_RE.test(e.text));
  const rest = events.filter((e) => !EGYPT_RE.test(e.text) && !ARAB_RE.test(e.text));
  const pool = [...egypt, ...arab, ...rest].slice(0, 12);
  if (pool.length < 2) {
    console.log("ℹ️  Too few events on Wikipedia for today. No video.");
    return null;
  }
  const shown = pool.map((e, index) => ({ index, ...e }));
  const prompt = `
You write for the Egyptian short-video channel "${brand.name}". Below are events that happened on this day in history (from Arabic Wikipedia).
Choose the 3 most interesting for Egyptian viewers, Egypt first, then the Arab world, then famous world events. Prefer achievements, inventions, big political moments, sport and culture; avoid wars and deaths if there are other choices.
For each write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 5 to 10 words for the screen with the fact (no year in it).
- "line": ONE spoken sentence of 10 to 18 words that starts with "سنة <year>" and restates the event. Example: "سنة 1869 اتفتحت قناة السويس للملاحة لأول مرة."
STRICTLY FACT-LOCKED: only facts written in that event's text. Never add numbers, names, places or reasons. No fusha words like "حيث", "التي", "الذي", "تم".

EVENTS:
${JSON.stringify(shown, null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();

  let picks;
  try {
    const parsed = await geminiJson(prompt);
    const used = new Set();
    picks = (parsed.picks || [])
      .filter((p) => Number.isInteger(p.index) && shown[p.index] && !used.has(p.index) && used.add(p.index))
      .map((p) => ({ ...shown[p.index], title: fixLetters(String(p.title || "")).trim(), line: fixLetters(String(p.line || "")).trim() }))
      .filter((p) => p.title && p.line && p.line.includes(String(p.year)))
      .slice(0, 3);
  } catch (err) {
    console.warn(`⚠️  Gemini on-this-day failed (${err.message}). Using Wikipedia text as is.`);
    picks = [];
  }
  if (picks.length < 2) {
    picks = shown.slice(0, 3).map((e) => ({ ...e, title: e.text.length > 90 ? `${e.text.slice(0, 90).replace(/s+S*$/, "")}…` : e.text, line: `سنة ${e.year}: ${e.text}` }));
  }
  picks.sort((a, b) => a.year - b.year);

  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `${dateLabel} • من ويكيبيديا`,
    dateLabel,
    tickerText: picks.map((p) => `${p.year}: ${p.title}`).join("  ◆  "),
    rows: picks.map((p) => ({ kind: "event", year: String(p.year), text: p.title })),
    scriptLines: [
      "عرفت إيه اللي حصل في يوم زي النهاردة؟",
      ...picks.map((p) => `${p.line.replace(/[.!؟?]*$/, "")}.`),
      brand.outroCta,
    ],
    sourceNote: picks.map((p) => `ويكيبيديا ${p.year}: ${p.text}`).join(" | "),
    social: {
      title: `حصل في زي النهاردة • ${dateLabel}`,
      caption: `حصل في يوم زي النهاردة (${dateLabel}):\n${picks.map((p) => `📅 ${p.year}: ${p.title}`).join("\n")}\nكنت تعرف المعلومة دي؟ 👇`,
      shortCaption: picks.map((p) => `${p.year}: ${p.title}`).join(" | ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#حصل_في_زي_النهاردة", "#تاريخ", "#معلومة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 7. Petrol and diesel prices, only when they change                   */
/* ------------------------------------------------------------------ */
const FUEL_RE = /بنزين|البنزين|السولار|سولار/;
const PRICE_WORD_RE = /سعر|أسعار|اسعار|لتر|جنيه|زيادة|تحريك|لجنة التسعير/;

export async function buildFuelSegment() {
  const cfg = segmentsCfg().fuel;
  const brand = brandCfg();
  const { fresh } = await fetchAllFreshNews({ includeSeen: true, maxAgeHours: cfg.maxAgeHours || 24 });
  const related = fresh.filter((n) => FUEL_RE.test(`${n.title} ${n.text}`) && PRICE_WORD_RE.test(`${n.title} ${n.text}`));
  if (related.length === 0) {
    console.log("ℹ️  No news about petrol prices. No video.");
    return null;
  }
  const shown = related.slice(0, 8).map((n, index) => ({
    index,
    sourceName: n.sourceName,
    publishedAt: n.publishedAt,
    title: n.title,
    text: String(n.text || "").slice(0, 900),
  }));
  const prompt = `
Below are news items that mention petrol (بنزين) or diesel (سولار). Decide if they report NEW official fuel prices in EGYPT that apply now (a decision of the Egyptian fuel pricing committee / وزارة البترول).
If yes, list each fuel product and its NEW price per litre in Egyptian pounds exactly as written in the text.
Allowed names: "بنزين 95", "بنزين 92", "بنزين 80", "سولار", "غاز السيارات". Skip anything else.
Never guess or calculate a number: every price must be written in the item's text. If the news is about another country, about expectations or rumors, or has no prices, answer isNewEgyptPrices false.

NEWS:
${JSON.stringify(shown, null, 2)}

Respond ONLY with JSON: {"isNewEgyptPrices": true, "sourceIndex": 0, "items": [{"name": "بنزين 92", "price": 19.25}]}
`.trim();
  const parsed = await geminiJson(prompt, 0);
  if (!parsed?.isNewEgyptPrices) {
    console.log("ℹ️  The news does not give new Egyptian petrol prices. No video.");
    return null;
  }
  const src = shown[parsed.sourceIndex] || shown[0];
  const srcText = toLatinDigits(`${src.title} ${src.text}`);
  const allowed = new Set(["بنزين 95", "بنزين 92", "بنزين 80", "سولار", "غاز السيارات"]);
  // Safety: a price is kept only if that exact number is written in the news text.
  const items = (parsed.items || [])
    .map((x) => ({ name: String(x.name || "").trim(), price: Number(x.price) }))
    .filter((x) => allowed.has(x.name) && Number.isFinite(x.price) && x.price > 3 && x.price < 200)
    .filter((x) => {
      const n = x.price;
      const forms = [String(n), n.toFixed(2), n.toFixed(1), n.toFixed(2).replace(".", ","), String(n).replace(".", ",")];
      return forms.some((f) => srcText.includes(f));
    });
  if (items.length < 2) {
    console.log(`ℹ️  Only ${items.length} petrol price(s) could be checked against the news text. No video.`);
    return null;
  }

  const prev = readJson(statePath("last-fuel.json"), { prices: {} });
  const changed = items.some((x) => prev.prices?.[x.name] !== x.price);
  if (!changed) {
    console.log("ℹ️  Petrol prices are the same as the last video. No video.");
    return null;
  }
  writeJson(statePath("last-fuel.json"), {
    prices: Object.fromEntries(items.map((x) => [x.name, x.price])),
    previous: prev.prices || {},
    source: `${src.sourceName}: ${src.title}`,
    updatedAt: new Date().toISOString(),
  });

  const order = ["بنزين 95", "بنزين 92", "بنزين 80", "سولار", "غاز السيارات"];
  items.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  const rows = items.map((x) => ({
    kind: "price",
    label: x.name,
    value: x.price,
    decimals: Number.isInteger(x.price) ? 0 : 2,
    suffix: "جنيه",
    ...formatDelta(x.price, prev.prices?.[x.name], 2, 0.01),
  }));
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: cfg.note,
    dateLabel,
    tickerText: items.map((x) => `${x.name}: ${x.price} جنيه للتر`).join("  ◆  "),
    rows,
    scriptLines: [
      "عرفت إن أسعار البنزين والسولار اتغيرت؟",
      ...items.map((x, i) => `${i ? "و" : ""}${x.name} بقى بـ ${sayPounds(x.price)} للتر.`),
      brand.outroCta,
    ],
    sourceNote: `${src.sourceName}: ${src.title}`,
    social: {
      title: `أسعار البنزين الجديدة ${dateLabel}`,
      caption: `أسعار البنزين والسولار الجديدة (${dateLabel}):\n${items
        .map((x) => `⛽ ${x.name}: ${x.price} جنيه للتر`)
        .join("\n")}\nالزيادة دي هتأثر عليك إزاي؟ 👇`,
      shortCaption: items.map((x) => `${x.name} ${x.price}`).join(" | "),
      hashtags: ["#عرفت_إن", "#أسعار_البنزين", "#البنزين", "#مصر"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 9. Seasons and holidays: days left                                   */
/* ------------------------------------------------------------------ */
const HOLIDAY_AR = {
  "Sham El-Nessim": "شم النسيم",
  "Easter Monday": "شم النسيم",
  "Islamic New Year": "رأس السنة الهجرية",
  "Prophet Muhammad's Birthday (Tentative Date)": "المولد النبوي",
  "Prophet Muhammad's Birthday": "المولد النبوي",
};

const daysBetween = (fromISO, toISO) => Math.round((Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) / 86400000);
const gregLabel = (iso) =>
  new Intl.DateTimeFormat("ar-EG", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T00:00:00Z`));

async function hijriToISO(day, month, year) {
  const res = await fetchWithTimeout(`https://api.aladhan.com/v1/hToG/${day}-${month}-${year}`, {}, 15000);
  if (!res.ok) return null;
  const g = (await res.json())?.data?.gregorian?.date; // DD-MM-YYYY
  if (!g) return null;
  const [dd, mm, yyyy] = g.split("-");
  return `${yyyy}-${mm}-${dd}`;
}

export async function buildSeasonsSegment() {
  const cfg = segmentsCfg().seasons;
  const brand = brandCfg();
  const today = cairoDateISO();
  const year = Number(today.slice(0, 4));
  const events = [];

  // Official holidays (Nager.Date; it has no Eid dates, those come from the Hijri calendar below).
  for (const y of [year, year + 1]) {
    try {
      const res = await fetchWithTimeout(`https://date.nager.at/api/v3/PublicHolidays/${y}/EG`, {}, 15000);
      if (!res.ok) continue;
      for (const h of await res.json()) {
        const name = /[؀-ۿ]/.test(h.localName) ? h.localName : HOLIDAY_AR[h.name] || HOLIDAY_AR[h.localName];
        if (!name) continue;
        events.push({ name, date: h.date, tentative: /Tentative/i.test(h.name) || /Islamic|Prophet/i.test(h.name) });
      }
    } catch (err) {
      console.warn(`⚠️  Holidays ${y}: ${err.message}`);
    }
  }

  // Ramadan and the two Eids (expected dates; the real start depends on the moon sighting).
  try {
    const [d, mo, yy] = today.split("-").reverse();
    const res = await fetchWithTimeout(`https://api.aladhan.com/v1/gToH/${d}-${mo}-${yy}`, {}, 15000);
    const hYear = Number((await res.json())?.data?.hijri?.year);
    if (Number.isFinite(hYear)) {
      for (const hy of [hYear, hYear + 1]) {
        const list = [
          ["رمضان", 1, 9],
          ["عيد الفطر", 1, 10],
          ["وقفة عرفات", 9, 12],
          ["عيد الأضحى", 10, 12],
        ];
        for (const [name, hd, hm] of list) {
          const iso = await hijriToISO(hd, hm, hy);
          if (iso) events.push({ name, date: iso, tentative: true });
        }
      }
    }
  } catch (err) {
    console.warn(`⚠️  Hijri dates: ${err.message}`);
  }

  // The owner's own dates (exams, school start, ...), config/segments.json seasons.custom.
  for (const c of cfg.custom || []) {
    if (c?.name && /^\d{4}-\d{2}-\d{2}$/.test(c.date || "")) events.push({ name: c.name, date: c.date, tentative: Boolean(c.tentative) });
  }

  const seen = new Set();
  const upcoming = events
    .map((e) => ({ ...e, days: daysBetween(today, e.date) }))
    .filter((e) => e.days >= 0 && e.days <= (cfg.maxDaysAhead || 200))
    .sort((a, b) => a.days - b.days)
    .filter((e) => !seen.has(e.name) && seen.add(e.name))
    .slice(0, cfg.count || 5);
  if (upcoming.length < 2) {
    console.log(`ℹ️  Only ${upcoming.length} upcoming occasion(s). No video.`);
    return null;
  }

  const left = (n) => (n === 0 ? "النهاردة" : n === 1 ? "بكرة" : n === 2 ? "بعد بكرة" : `فاضل ${n} يوم`);
  const sayLeft = (n) => (n === 0 ? "النهاردة" : n === 1 ? "بكرة" : n === 2 ? "بعد بكرة" : `فاضل ${n} يوم`);
  const rows = upcoming.map((e) => ({
    kind: "stat",
    label: e.name,
    valueText: left(e.days),
    sub: `${gregLabel(e.date)}${e.tentative ? " (متوقع)" : ""}`,
  }));
  const first = upcoming[0];
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: cfg.note,
    dateLabel,
    tickerText: upcoming.map((e) => `${e.name}: ${left(e.days)}`).join("  ◆  "),
    rows,
    scriptLines: [
      first.days > 2 ? `عرفت إن فاضل ${first.days} يوم بس على ${first.name}؟` : `عرفت إن ${first.name} ${left(first.days)}؟`,
      ...upcoming.map((e) => `${e.name}: ${sayLeft(e.days)}${e.tentative ? " تقريباً" : ""}، يوم ${gregLabel(e.date)}.`),
      brand.outroCta,
    ],
    sourceNote: "date.nager.at (EG holidays) + aladhan.com (Hijri) + config seasons.custom",
    social: {
      title: `فاضل كام يوم؟ ${dateLabel}`,
      caption: `المناسبات الجاية (${dateLabel}):\n${upcoming
        .map((e) => `🗓️ ${e.name}: ${left(e.days)} (${gregLabel(e.date)}${e.tentative ? "، متوقع" : ""})`)
        .join("\n")}\nمستني أنهي مناسبة فيهم؟ 👇`,
      shortCaption: upcoming.map((e) => `${e.name}: ${left(e.days)}`).join(" | "),
      hashtags: ["#عرفت_إن", "#المناسبات", "#الإجازات", "#مصر"],
    },
  };
}
