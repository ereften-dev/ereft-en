import path from "node:path";
import { ROOT, readJson, writeJson, fetchWithTimeout } from "./lib/env.mjs";
import { fetchAllFreshNews } from "./fetchers/index.mjs";
import { fixLetters, pickCandidates } from "./select-and-script.mjs";

/**
 * Daily & weekly fixed segments:
 *  - prices:   gold and dollar in the morning, with delta vs yesterday (state/last-prices.json)
 *  - weather:  Egypt weather today (Open-Meteo, free, no key)
 *  - fixtures: Today's key football matches in Cairo time (TheSportsDB)
 *  - league:   Egyptian league results at night
 *  - top5:     "أهم 5 أخبار النهاردة" at the end of the day (Gemini, fact-locked)
 *  - weekly:   "أهم 5 أخبار الأسبوع ده" on Friday night (Gemini, fact-locked)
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
export const sayPounds = (value) => {
  const pounds = Math.floor(value);
  const piasters = Math.round((value - pounds) * 100);
  return piasters ? `${pounds} جنيه و${piasters} قرش` : `${pounds} جنيه`;
};

export function formatDelta(current, previous, decimals = 0, threshold = 0) {
  if (!Number.isFinite(previous)) return { delta: undefined, deltaLabel: undefined };
  const diff = Number((current - previous).toFixed(decimals));
  if (Math.abs(diff) < threshold) return { delta: 0, deltaLabel: "ثابت" };
  const sign = diff > 0 ? "+" : "-";
  const arrow = diff > 0 ? "▲" : "▼";
  return { delta: diff, deltaLabel: `${arrow} ${sign}${fmt(Math.abs(diff), decimals)}` };
}

/* ------------------------------------------------------------------ */
/* Gold and dollar (with delta vs yesterday)                            */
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

  const todayISO = cairoDateISO();
  const todaySnapshot = {
    date: todayISO,
    egp: Number(egp.toFixed(2)),
    g24: round(g24),
    g21: round(g21),
    g18: round(g18),
    ounceUsd: Number(ounceUsd.toFixed(0)),
  };

  // Compare against yesterday (keep previous baseline if re-run on the same day)
  const pricesStatePath = path.join(ROOT, "state", "last-prices.json");
  const prevState = readJson(pricesStatePath, { current: null, previous: null });
  const baseline =
    prevState?.current && prevState.current.date !== todayISO ? prevState.current : prevState?.previous || null;

  writeJson(pricesStatePath, {
    current: todaySnapshot,
    previous: baseline,
    updatedAt: new Date().toISOString(),
  });

  const dEgp = formatDelta(todaySnapshot.egp, baseline?.egp, 2, 0.02);
  const d24 = formatDelta(todaySnapshot.g24, baseline?.g24, 0, 2);
  const d21 = formatDelta(todaySnapshot.g21, baseline?.g21, 0, 2);
  const d18 = formatDelta(todaySnapshot.g18, baseline?.g18, 0, 2);
  const dOunce = formatDelta(todaySnapshot.ounceUsd, baseline?.ounceUsd, 0, 2);

  const rows = [
    { kind: "price", label: "الدولار", value: todaySnapshot.egp, decimals: 2, suffix: "جنيه", ...dEgp },
    { kind: "price", label: "جرام دهب عيار 24", value: todaySnapshot.g24, decimals: 0, suffix: "جنيه", ...d24 },
    { kind: "price", label: "جرام دهب عيار 21", value: todaySnapshot.g21, decimals: 0, suffix: "جنيه", ...d21 },
    { kind: "price", label: "جرام دهب عيار 18", value: todaySnapshot.g18, decimals: 0, suffix: "جنيه", ...d18 },
    { kind: "price", label: "أوقية الدهب عالمياً", value: todaySnapshot.ounceUsd, decimals: 0, suffix: "دولار", ...dOunce },
  ];

  // Mention significant changes vs yesterday naturally in Egyptian Arabic
  let dollarLine = `الدولار بـ ${sayPounds(todaySnapshot.egp)}.`;
  if (Number.isFinite(dEgp.delta) && Math.abs(dEgp.delta) >= 0.05) {
    const dir = dEgp.delta > 0 ? "زاد" : "نزل";
    dollarLine = `الدولار ${dir} عن إمبارح ووصل لـ ${sayPounds(todaySnapshot.egp)}.`;
  }

  let g21Line = `وعيار 21 بـ ${todaySnapshot.g21}.`;
  if (Number.isFinite(d21.delta) && Math.abs(d21.delta) >= 5) {
    const dir = d21.delta > 0 ? "زاد" : "نزل";
    g21Line = `وعيار 21 ${dir} ${Math.abs(d21.delta)} جنيه ووصل لـ ${todaySnapshot.g21}.`;
  }

  const scriptLines = [
    "عرفت إن ده سعر الدهب والدولار النهاردة؟",
    dollarLine,
    `وجرام الدهب عيار 24 بـ ${todaySnapshot.g24} جنيه.`,
    g21Line,
    `وعيار 18 بـ ${todaySnapshot.g18}، من غير مصنعية.`,
    // The world ounce price is shown on screen only (shorter video, owner 2026-12-06).
    brand.outroCta,
  ];

  const dateLabel = cairoDateLabel();
  const lines = rows.map(
    (r) => `${r.label}: ${fmt(r.value, r.decimals)} ${r.suffix}${r.deltaLabel ? ` (${r.deltaLabel})` : ""}`
  );
  return {
    label: cfg.label,
    title: cfg.title,
    note: baseline ? `${cfg.note} • مقارنة بـ ${baseline.date}` : cfg.note,
    rows,
    scriptLines,
    sourceNote: `Dollar: open.er-api.com (${fx.time_last_update_utc || "?"}); gold: gold-api.com (${gold.updatedAt || "?"})`,
    social: {
      title: `سعر الدهب والدولار النهاردة ${dateLabel}`,
      caption: `سعر الدهب والدولار النهاردة ${dateLabel}:\n${lines.join("\n")}\n(${cfg.note})\nإنت شايف الأسعار رايحة على فين؟ قولنا في الكومنتات 👇`,
      shortCaption: `الدولار ${fmt(egp, 2)} جنيه، وجرام عيار 21 حوالي ${fmt(round(g21))} جنيه${d21.deltaLabel ? ` (${d21.deltaLabel})` : ""}.`,
      hashtags: ["#عرفت_إن", "#سعر_الدهب", "#سعر_الدولار", "#أسعار_النهاردة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Egypt Weather Today (Open-Meteo, 100% free, no API key)             */
/* ------------------------------------------------------------------ */
function describeWeatherCode(code) {
  // Egyptian colloquial (owner 2026-12-06: no fusha on screen or in the voice).
  if (code === 0) return { text: "شمس وصافي", icon: "☀️" };
  if (code === 1 || code === 2) return { text: "شوية سحاب", icon: "⛅" };
  if (code === 3) return { text: "مغيّم", icon: "☁️" };
  if (code === 45 || code === 48) return { text: "شبورة", icon: "🌫️" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { text: "مطر", icon: "🌧️" };
  if (code >= 95) return { text: "رعد وعواصف", icon: "⛈️" };
  return { text: "جو معتدل", icon: "🌤️" };
}

export async function buildWeatherSegment() {
  const cfg = segmentsCfg().weather;
  const brand = brandCfg();
  const cities = cfg.cities || [];

  const rows = [];
  for (const city of cities) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=Africa%2FCairo&forecast_days=1`;
    const res = await fetchWithTimeout(url, {}, 12000);
    if (!res.ok) throw new Error(`Weather API failed for ${city.name} (${res.status})`);
    const data = await res.json();
    const maxT = Math.round(Number(data?.daily?.temperature_2m_max?.[0]));
    const minT = Math.round(Number(data?.daily?.temperature_2m_min?.[0]));
    const code = Number(data?.daily?.weathercode?.[0] ?? 0);
    if (!Number.isFinite(maxT) || !Number.isFinite(minT)) continue;
    const desc = describeWeatherCode(code);
    rows.push({
      kind: "weather",
      city: city.name,
      tempMax: maxT,
      tempMin: minT,
      condition: desc.text,
      icon: desc.icon,
      code,
    });
  }

  if (rows.length === 0) {
    console.log("ℹ️  No weather data returned. No video.");
    return null;
  }

  const cairo = rows[0];
  let tip = "الجو لطيف النهاردة، يومك جميل إن شاء الله.";
  if (rows.some((r) => r.code === 45 || r.code === 48)) tip = "فيه شبورة الصبح، خلي بالك وإنت سايق على الطرق السريعة.";
  else if (cairo.code >= 51) tip = "في فرص أمطار النهاردة، خلي بالك وإنت نازل.";
  else if (cairo.tempMax >= 34) tip = "الجو حر النهاردة، اشرب مية كتير وابعد عن الشمس.";
  else if (cairo.tempMin <= 14) tip = "الجو هيبرد بالليل، متنساش تاخد جاكيت معاك.";

  const scriptLines = [
    "عرفت إن ده طقس مصر النهاردة؟",
    ...rows.map((r) => `${r.city}: العظمى ${r.tempMax} والصغرى ${r.tempMin}، والجو ${r.condition}.`),
    tip,
    brand.outroCta,
  ];

  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `${cfg.note} • ${dateLabel}`,
    dateLabel,
    tickerText: rows.map((r) => `${r.icon} ${r.city}: ${r.tempMax}° / ${r.tempMin}° (${r.condition})`).join("  ◆  "),
    rows: rows.map(({ code, ...rest }) => rest),
    scriptLines,
    sourceNote: `Open-Meteo forecast (${cairoDateISO()})`,
    social: {
      title: `طقس مصر النهاردة ${dateLabel}`,
      caption: `طقس مصر النهاردة ${dateLabel}:\n${rows
        .map((r) => `${r.icon} ${r.city}: العظمى ${r.tempMax}° / الصغرى ${r.tempMin}° (${r.condition})`)
        .join("\n")}\n${tip}\nالجو عامل إيه في محافظتك النهاردة؟ 👇`,
      shortCaption: `طقس النهاردة: القاهرة ${cairo.tempMax}°/${cairo.tempMin}° (${cairo.condition}).`,
      hashtags: ["#عرفت_إن", "#طقس_مصر", "#الأرصاد", "#حالة_الطقس"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Today's Football Fixtures in Cairo Time (TheSportsDB)                */
/* ------------------------------------------------------------------ */
function formatCairoKickoff(dateEvent, strTime) {
  if (!strTime || strTime === "00:00:00") return "لسه متحددش";
  const cleanTime = strTime.slice(0, 8);
  const dt = new Date(`${dateEvent}T${cleanTime}Z`);
  if (Number.isNaN(dt.getTime())) return strTime.slice(0, 5);
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    hour: "numeric",
    minute: "2-digit",
  }).format(dt);
}

/** "الساعة 10 بالليل", "الساعة 6 ونص المغرب": how the voice says a kickoff. */
function sayCairoKickoff(dateEvent, strTime) {
  if (!strTime || strTime === "00:00:00") return "والميعاد لسه متحددش";
  const dt = new Date(`${dateEvent}T${strTime.slice(0, 8)}Z`);
  if (Number.isNaN(dt.getTime())) return "";
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(dt)
    .split(":")
    .map(Number);
  const h12 = ((h + 11) % 12) + 1;
  const mins = m === 0 ? "" : m === 15 ? " وربع" : m === 30 ? " ونص" : m === 45 ? "" : ` و${m} دقيقة`;
  const hour = m === 45 ? `${(h12 % 12) + 1} إلا ربع` : `${h12}${mins}`;
  const part = h < 12 ? "الصبح" : h < 15 ? "الضهر" : h < 18 ? "العصر" : h < 20 ? "المغرب" : "بالليل";
  return `الساعة ${hour} ${part}`;
}

export async function buildFixturesSegment(dateISO = cairoDateISO()) {
  const allCfg = segmentsCfg();
  const cfg = allCfg.fixtures;
  const teamsAr = allCfg.league?.teamsAr || {};
  const brand = brandCfg();
  const ar = (name) => teamsAr[name] || name;

  const collected = [];
  for (const lg of cfg.leagues || []) {
    try {
      const url = `https://www.thesportsdb.com/api/v1/json/${cfg.theSportsDbKey}/eventsday.php?d=${dateISO}&l=${lg.id}`;
      const res = await fetchWithTimeout(url, {}, 12000);
      if (!res.ok) continue;
      const data = await res.json();
      const upcoming = (data?.events || []).filter((e) => {
        const st = String(e.strStatus || "").trim();
        return !/^(FT|AET|PEN|Match Finished|Postponed|Cancelled|PST|CANC)$/i.test(st);
      });
      for (const e of upcoming) {
        // Owner 2026-12-06: Salah's and Marmoush's matches come first (config fixtures.egyptianPlayers).
        const player = (cfg.egyptianPlayers || {})[e.strHomeTeam] || (cfg.egyptianPlayers || {})[e.strAwayTeam] || "";
        collected.push({
          kind: "fixture",
          player,
          priority: lg.id === (allCfg.league?.theSportsDbLeagueId || "4829") ? 0 : player ? 1 : 2,
          home: ar(e.strHomeTeam),
          away: ar(e.strAwayTeam),
          kickoff: formatCairoKickoff(e.dateEvent || dateISO, e.strTime),
          spokenKickoff: sayCairoKickoff(e.dateEvent || dateISO, e.strTime),
          ts: String(e.strTimestamp || `${e.dateEvent || dateISO}T${e.strTime || "23:59:59"}`),
          leagueName: player ? `⭐ ${player}` : lg.name,
        });
      }
    } catch (err) {
      console.warn(`⚠️  Fixtures fetch failed for ${lg.name}: ${err.message}`);
    }
  }

  const fixtures = collected
    .map((m, i) => ({ ...m, i }))
    .sort((a, b) => a.priority - b.priority || a.ts.localeCompare(b.ts) || a.i - b.i)
    .slice(0, 6)
    .sort((a, b) => a.ts.localeCompare(b.ts))
    .map(({ i, priority, ts, spokenKickoff, ...m }) => ({ ...m, spokenKickoff }));
  if (fixtures.length === 0) {
    console.log(`ℹ️  No scheduled football fixtures found on ${dateISO}. No video.`);
    return null;
  }

  const isToday = dateISO === cairoDateISO();
  const dateLabel = cairoDateLabel(new Date(`${dateISO}T12:00:00Z`));
  const when = isToday ? "النهاردة" : `يوم ${dateLabel}`;

  const scriptLines = [
    `عرفت إن دي أهم ماتشات ${when} بتوقيت القاهرة؟`,
    ...fixtures.map((m) => `${m.home} ضد ${m.away}${m.player ? ` (ماتش ${m.player})` : ""}، ${m.spokenKickoff}.`),
    brand.outroCta,
  ];

  return {
    label: cfg.label,
    title: isToday ? cfg.title : `ماتشات يوم ${dateLabel}`,
    note: `بتوقيت القاهرة • ${dateLabel}`,
    dateLabel,
    tickerText: fixtures.map((m) => `${m.home} × ${m.away} (${m.kickoff})`).join("  ◆  "),
    rows: fixtures,
    scriptLines,
    sourceNote: `TheSportsDB fixtures ${dateISO}`,
    social: {
      title: `أهم ماتشات ${when} ${dateLabel}`,
      caption: `جدول أهم ماتشات ${when} بتوقيت القاهرة (${dateLabel}):\n${fixtures
        .map((m) => `⚽ ${m.home} × ${m.away} — ${m.kickoff} (${m.leagueName})`)
        .join("\n")}\nبتتفرج على أنهي ماتش النهاردة؟ 👇`,
      shortCaption: fixtures.map((m) => `${m.home} × ${m.away} (${m.kickoff})`).join(" | ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#ماتشات_النهاردة", "#كورة", "#الدوري_المصري"],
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
/* Shared Gemini Top-5 builder (used by Top 5 daily & Weekly summary)   */
/* ------------------------------------------------------------------ */
async function summarizeTop5WithGemini(shown, periodLabel, brand, count = 5) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");

  const prompt = `
You are the news editor of the short-video channel "${brand.name}" (Egypt and the Middle East).
From the news items below, choose the ${count} MOST IMPORTANT different stories of ${periodLabel} for Egyptian viewers.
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
  return (parsed.stories || [])
    .filter((s) => Number.isInteger(s.index) && shown[s.index] && !seenIdx.has(s.index) && seenIdx.add(s.index))
    .map((s) => ({ ...s, title: fixLetters(s.title).trim(), line: fixLetters(s.line).trim() }))
    .filter((s) => s.title && s.line)
    .slice(0, count);
}

/* ------------------------------------------------------------------ */
/* Top 5 news of the day (Gemini, fact-locked)                          */
/* ------------------------------------------------------------------ */
export async function buildTop5Segment() {
  const cfg = segmentsCfg().top5;
  const brand = brandCfg();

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

  const stories = await summarizeTop5WithGemini(shown, "today", brand);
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

/* ------------------------------------------------------------------ */
/* Weekly Top 5 Summary (Friday night, uses seen-news + week's feeds)   */
/* ------------------------------------------------------------------ */
export async function buildWeeklySegment() {
  const cfg = segmentsCfg().weekly;
  const brand = brandCfg();

  const state = readJson(path.join(ROOT, "state", "seen-news.json"), { recentHeadlines: [] });
  const fromState = (state.recentHeadlines || []).slice(0, 25).map((h) => ({
    sourceName: "أرشيف عرفت إن؟",
    region: "egypt",
    publishedAt: new Date().toISOString(),
    title: h,
    text: h,
  }));

  const { fresh } = await fetchAllFreshNews({ includeSeen: true, maxAgeHours: cfg.maxAgeHours || 168 });
  const combined = [...fromState, ...pickCandidates(fresh)];
  const dedup = [];
  const seenTitles = new Set();
  for (const item of combined) {
    const key = String(item.title || "").trim().slice(0, 60);
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    dedup.push(item);
    if (dedup.length >= 35) break;
  }

  if (dedup.length < 5) {
    console.log(`ℹ️  Only ${dedup.length} weekly stories available, not enough for weekly summary. No video.`);
    return null;
  }

  const shown = dedup.map((item, idx) => ({
    index: idx,
    sourceName: item.sourceName,
    region: item.region,
    publishedAt: item.publishedAt,
    title: item.title,
    text: String(item.text || item.title).slice(0, 400),
  }));

  const count = cfg.count || 7;
  const stories = await summarizeTop5WithGemini(shown, "this week", brand, count);
  if (stories.length < 3) {
    console.log(`ℹ️  Gemini gave only ${stories.length} usable weekly stories. No video.`);
    return null;
  }

  const ordinals = ["أول خبر", "تاني خبر", "تالت خبر", "رابع خبر", "خامس خبر", "سادس خبر", "سابع خبر"];
  const rows = stories.map((s, i) => ({ kind: "headline", rank: i + 1, text: s.title }));
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `ملخص الأسبوع • ${dateLabel}`,
    tickerText: stories.map((s) => s.title).join("  ◆  "),
    rows,
    scriptLines: [
      `عرفت إن دي أهم ${stories.length} أخبار حصلت الأسبوع ده في دقيقة؟`,
      ...stories.map((s, i) => `${ordinals[i]}: ${s.line.replace(/[.!؟?]*$/, "")}.`),
      brand.outroCta,
    ],
    sourceNote: stories.map((s) => `${shown[s.index].sourceName}: ${shown[s.index].title}`).join(" | "),
    social: {
      title: `ملخص أهم أخبار الأسبوع • ${dateLabel}`,
      caption: `أهم ${stories.length} أخبار الأسبوع ده:\n${stories.map((s, i) => `${i + 1}. ${s.title}`).join("\n")}\nأكتر خبر لفت انتباهك الأسبوع ده كان إيه؟ 👇`,
      shortCaption: stories.map((s, i) => `${i + 1}. ${s.title}`).join(" ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#ملخص_الأسبوع", "#أخبار_مصر", "#أهم_الأخبار"],
    },
  };
}
