import path from "node:path";
import { ROOT, readJson, writeJson, fetchWithTimeout } from "./lib/env.mjs";
import { fetchAllFreshNews } from "./fetchers/index.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { cairoDateISO, cairoDateLabel, formatDelta, sayPounds } from "./segments.mjs";
import { geminiJson } from "./segments-extra.mjs";

/**
 * More segments (owner 2026-12-07: "اعمل رقم 1 و2 و3 و4 و5 7, 8, و9"):
 *  - quiz:       "سؤال اليوم": a 3-choice question, yesterday's answer said first (state/quiz.json)
 *  - pros:       Egyptian players abroad (Salah, Marmoush...): what the news says about them today
 *  - goldalert:  only when 21k gold moved a lot since the morning price or the last alert
 *  - warning:    "احذر": new scams, fines, warnings in today's news
 *  - wallet:     weekly "قرارات هتأثر على جيبك": price, fee and rule changes of the week
 *  - numbers:    "مصر في أرقام": one World Bank number about Egypt, compared with years before
 *  - table:      Egyptian league table (top 5), when it changed
 *  - difference: "الفرق بين": two things people mix up, from a fixed topic list
 * Every builder returns the same shape as scripts/segments.mjs, or null when there is nothing to make.
 */

const segmentsCfg = () => readJson(path.join(ROOT, "config", "segments.json"));
const brandCfg = () => readJson(path.join(ROOT, "config", "brand.json"));
const statePath = (name) => path.join(ROOT, "state", name);
const clean = (s) => fixLetters(String(s || "")).replace(/\s+/g, " ").trim();
const endDot = (s) => `${clean(s).replace(/[.!؟?]*$/, "")}.`;
const fmt = (n, d = 0) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const ORDINALS = ["أول حاجة", "تاني حاجة", "تالت حاجة", "رابع حاجة", "خامس حاجة"];
const NO_FUSHA = 'No fusha words like "حيث", "التي", "الذي", "تم", "قد".';

/** A second Gemini call on a stronger model to check facts; falls back to the normal model. */
async function factCheckJson(prompt) {
  const model = segmentsCfg().factCheckModel || "gemini-3.8-flash";
  try {
    return await geminiJson(prompt, 0, model);
  } catch (err) {
    console.warn(`⚠️  Fact check on ${model} failed (${String(err.message).slice(0, 120)}); using the normal model.`);
    return geminiJson(prompt, 0);
  }
}

/** Fresh news items (title + text) the model can choose from. */
async function newsPool(maxAgeHours, limit = 40) {
  const { fresh } = await fetchAllFreshNews({ includeSeen: true, maxAgeHours });
  const seen = new Set();
  const out = [];
  for (const item of fresh) {
    const key = String(item.title || "").trim().slice(0, 60);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ index: out.length, id: item.id, sourceName: item.sourceName, title: item.title, text: String(item.text || item.title).slice(0, 500) });
    if (out.length >= limit) break;
  }
  return out;
}

/** Gemini picks from a numbered list; returns [{index,title,line}] that point at real items. */
async function pickFromList(prompt, list, max) {
  const parsed = await geminiJson(prompt);
  const used = new Set();
  return (parsed.picks || [])
    .filter((p) => Number.isInteger(p.index) && list[p.index] && !used.has(p.index) && used.add(p.index))
    .map((p) => ({ ...p, title: clean(p.title), line: clean(p.line) }))
    .filter((p) => p.title && p.line)
    .slice(0, max);
}

/* ------------------------------------------------------------------ */
/* 1. سؤال اليوم                                                        */
/* ------------------------------------------------------------------ */
export async function buildQuizSegment() {
  const cfg = segmentsCfg().quiz;
  const brand = brandCfg();
  const today = cairoDateISO();
  const state = readJson(statePath("quiz.json"), { current: null, history: [] });
  const prev = state.current && state.current.date !== today ? state.current : null;
  const recent = (state.history || []).slice(0, 60).map((q) => q.question);

  const prompt = `
You write a daily quiz for the Egyptian short-video channel "${brand.name}".
Write 3 DIFFERENT multiple-choice questions, each with exactly 3 options, about WELL-KNOWN, settled facts (world geography, history, science, the human body, animals, famous places, sport records). Fun and surprising for Egyptians.
Rules: the answer must be 100% certain, easy to check in an encyclopedia, and never change over time (no current prices, officials, rankings, borders disputes or news). No politics, religion or people's private lives. Exactly ONE option is right and the other two are clearly wrong. Options short (1 to 4 words). Avoid trick questions.
Write in light Cairo Egyptian Arabic (عامية مصرية). Each question at most 48 characters. ${NO_FUSHA}
Do not repeat any of these recent questions: ${JSON.stringify(recent)}
Respond ONLY with JSON: {"questions": [{"question": "...", "options": ["...", "...", "..."], "answerIndex": 0, "fact": "one short sentence (max 14 words) explaining the answer"}]}
`.trim();
  const candidates = ((await geminiJson(prompt, 0.8)).questions || [])
    .map((x) => ({ question: clean(x.question).replace(/[؟?]*$/, "؟"), options: (x.options || []).map(clean).filter(Boolean).slice(0, 3), answerIndex: Number(x.answerIndex), fact: clean(x.fact) }))
    .filter((x) => x.question.length > 5 && x.question.length <= 60 && x.options.length === 3 && x.answerIndex >= 0 && x.answerIndex <= 2);
  // Second, independent check (owner 2026-12-07: a test question was wrong): another model answers it alone;
  // the question is used only if it gets the same answer, is sure, and only one option is right.
  let q = null;
  for (const c of candidates) {
    const check = await factCheckJson(`
Answer this multiple-choice question yourself, carefully. Question: ${c.question}
Options: 0) ${c.options[0]}  1) ${c.options[1]}  2) ${c.options[2]}
Respond ONLY with JSON: {"answerIndex": 0, "onlyOneCorrect": true, "certain": true, "why": "short reason in English"}
"onlyOneCorrect" is false if two options could be right, none is right, or the question is unclear. "certain" is false if you are not fully sure.
`.trim());
    const ok = Number(check.answerIndex) === c.answerIndex && check.onlyOneCorrect === true && check.certain === true;
    console.log(`   Quiz check: "${c.question}" -> ${ok ? "OK" : `rejected (${check.why || "different answer"})`}`);
    if (ok) { q = c; break; }
  }
  if (!q) {
    console.log("ℹ️  No quiz question passed the check. No video.");
    return null;
  }
  const { question, options, answerIndex } = q;
  const NUM = ["واحد", "اتنين", "تلاتة"];
  writeJson(statePath("quiz.json"), {
    current: { date: today, question, options, answerIndex, fact: q.fact },
    history: [{ date: today, question }, ...(state.history || [])].slice(0, 120),
  });

  const opener = prev
    ? `إجابة سؤال امبارح كانت رقم ${NUM[prev.answerIndex]}: ${prev.options[prev.answerIndex]}. وسؤال النهاردة: ${question}`
    : `سؤال النهاردة من عرفت إن: ${question}`;
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: question,
    note: prev ? `إجابة امبارح: ${prev.options[prev.answerIndex]}` : "اكتب رقم إجابتك في الكومنتات",
    dateLabel,
    tickerText: prev ? `إجابة سؤال امبارح: ${prev.options[prev.answerIndex]}  ◆  ${prev.fact || ""}` : "اكتب رقم إجابتك في الكومنتات، والإجابة بكرة",
    rows: options.map((o, i) => ({ kind: "headline", rank: i + 1, text: o })),
    scriptLines: [opener, ...options.map((o, i) => `${NUM[i]}: ${o}.`), "اكتب رقم إجابتك في الكومنتات، والإجابة الصح بكرة. تابع عرفت إن؟"],
    sourceNote: `Gemini quiz (checked twice); answer: ${options[answerIndex]} (${q.fact})`,
    social: {
      title: `سؤال اليوم: ${question}`,
      caption: `سؤال اليوم 🤔\n${question}\n1. ${options[0]}\n2. ${options[1]}\n3. ${options[2]}\nاكتب رقم إجابتك في الكومنتات 👇 والإجابة بكرة!${prev ? `\n\nإجابة سؤال امبارح: ${prev.options[prev.answerIndex]}` : ""}`,
      shortCaption: `سؤال اليوم: ${question} 1. ${options[0]} 2. ${options[1]} 3. ${options[2]}`.slice(0, 220),
      hashtags: ["#عرفت_إن", "#سؤال_اليوم", "#معلومات_عامة", "#تحدي"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 2. المحترفين المصريين                                               */
/* ------------------------------------------------------------------ */
export async function buildProsSegment() {
  const cfg = segmentsCfg().pros;
  const brand = brandCfg();
  const names = cfg.players || [];
  const pool = (await newsPool(cfg.maxAgeHours || 20, 120)).filter((n) => names.some((p) => `${n.title} ${n.text}`.includes(p)));
  const seenState = readJson(statePath("pros-seen.json"), { ids: [] });
  const fresh = pool.filter((n) => !seenState.ids.includes(n.id)).map((n, index) => ({ ...n, index }));
  if (fresh.length === 0) {
    console.log("ℹ️  No news about the Egyptian players abroad. No video.");
    return null;
  }
  const prompt = `
You write for the Egyptian short-video channel "${brand.name}". Below are today's news items that mention Egyptian football players abroad (${names.join("، ")}).
Choose up to 3 items about what a player DID or what happened to him (goal, assist, match, injury, transfer, record, award). One item per player. Skip items where the player is only mentioned in passing.
For each write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 3 to 8 words for the screen, starting with the player's name.
- "line": ONE spoken sentence of 10 to 18 words with the news.
STRICTLY FACT-LOCKED: use ONLY facts written in that item (no score, minute, number or team that is not written). ${NO_FUSHA}

NEWS:
${JSON.stringify(fresh.map(({ id, ...rest }) => rest), null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();
  const picks = await pickFromList(prompt, fresh, 3);
  if (picks.length === 0) {
    console.log("ℹ️  Gemini found no real news about the players. No video.");
    return null;
  }
  writeJson(statePath("pros-seen.json"), { ids: [...picks.map((p) => fresh[p.index].id), ...seenState.ids].slice(0, 300) });
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `${dateLabel} • من الأخبار`,
    dateLabel,
    tickerText: picks.map((p) => p.title).join("  ◆  "),
    rows: picks.map((p, i) => ({ kind: "headline", rank: i + 1, text: p.title })),
    scriptLines: ["عرفت المحترفين المصريين عملوا إيه النهاردة؟", ...picks.map((p) => endDot(p.line)), brand.outroCta],
    sourceNote: picks.map((p) => `${fresh[p.index].sourceName}: ${fresh[p.index].title}`).join(" | "),
    social: {
      title: `المحترفين المصريين النهاردة • ${dateLabel}`,
      caption: `أخبار المحترفين المصريين النهاردة:\n${picks.map((p) => `⚽ ${p.title}`).join("\n")}\nمين أحسن محترف مصري دلوقتي؟ 👇`,
      shortCaption: picks.map((p) => p.title).join(" | ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#المحترفين_المصريين", "#محمد_صلاح", "#كورة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 3. تنبيه الدهب                                                       */
/* ------------------------------------------------------------------ */
export async function buildGoldAlertSegment() {
  const cfg = segmentsCfg().goldalert;
  const priceCfg = segmentsCfg().prices;
  const brand = brandCfg();
  const fx = await (await fetchWithTimeout(priceCfg.usdRateUrl, {}, 15000)).json();
  const egp = Number(fx?.rates?.EGP);
  const gold = await (await fetchWithTimeout(priceCfg.goldUsdOunceUrl, {}, 15000)).json();
  const ounceUsd = Number(gold?.price);
  if (!(egp > 10 && egp < 500) || !(ounceUsd > 500 && ounceUsd < 20000)) throw new Error(`Odd prices: dollar ${egp}, ounce ${ounceUsd}`);
  const g24 = Math.round((ounceUsd * egp) / 31.1035);
  const g21 = Math.round((g24 * 21) / 24);
  const today = cairoDateISO();

  const alert = readJson(statePath("gold-alert.json"), null);
  const morning = readJson(statePath("last-prices.json"), {})?.current;
  const ref = alert?.date === today ? alert : morning?.date === today ? { g21: morning.g21, g24: morning.g24, from: "الصبح" } : null;
  if (!ref) {
    writeJson(statePath("gold-alert.json"), { date: today, g21, g24, from: "آخر تنبيه", at: new Date().toISOString() });
    console.log(`ℹ️  No gold price from this morning to compare with (21k now ${g21}). Saved as the reference. No video.`);
    return null;
  }
  const diff = g21 - ref.g21;
  if (Math.abs(diff) < (cfg.threshold || 50)) {
    console.log(`ℹ️  21k gold moved ${diff} EGP since ${ref.from || "the last alert"} (alert from ${cfg.threshold || 50}). No video.`);
    return null;
  }
  writeJson(statePath("gold-alert.json"), { date: today, g21, g24, from: "آخر تنبيه", at: new Date().toISOString() });
  const up = diff > 0;
  const since = ref.from === "الصبح" ? "من الصبح" : "من آخر تنبيه";
  const d21 = formatDelta(g21, ref.g21, 0, 1);
  const d24 = formatDelta(g24, ref.g24, 0, 1);
  const dateLabel = cairoDateLabel();
  const headline = `الدهب ${up ? "طلع" : "نزل"} ${Math.abs(diff)} جنيه ${since}`;
  return {
    label: cfg.label,
    title: headline,
    note: `${priceCfg.note}`,
    dateLabel,
    tickerText: `${headline}  ◆  عيار 21 بـ ${fmt(g21)} جنيه  ◆  عيار 24 بـ ${fmt(g24)} جنيه`,
    rows: [
      { kind: "price", label: "جرام دهب عيار 21", value: g21, decimals: 0, suffix: "جنيه", ...d21 },
      { kind: "price", label: "جرام دهب عيار 24", value: g24, decimals: 0, suffix: "جنيه", ...d24 },
      { kind: "price", label: "أوقية الدهب عالمياً", value: Math.round(ounceUsd), decimals: 0, suffix: "دولار" },
    ],
    scriptLines: [
      `تنبيه! عرفت إن الدهب ${up ? "طلع" : "نزل"} ${Math.abs(diff)} جنيه ${since}؟`,
      `جرام عيار 21 بقى بـ ${g21} جنيه.`,
      `وعيار 24 بـ ${g24}، من غير مصنعية.`,
      brand.outroCta,
    ],
    sourceNote: `Dollar: open.er-api.com (${egp}); gold: gold-api.com (${ounceUsd}); compared with ${ref.from} ${ref.g21}`,
    social: {
      title: `تنبيه: ${headline}`,
      caption: `🚨 ${headline}\nجرام عيار 21: ${fmt(g21)} جنيه (${d21.deltaLabel})\nجرام عيار 24: ${fmt(g24)} جنيه\n(${priceCfg.note})\nهتشتري ولا هتستنى؟ 👇`,
      shortCaption: `${headline}: عيار 21 بـ ${fmt(g21)} جنيه.`,
      hashtags: ["#عرفت_إن", "#سعر_الدهب", "#الدهب_النهاردة", "#تنبيه"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 4. احذر                                                              */
/* ------------------------------------------------------------------ */
export async function buildWarningSegment() {
  const cfg = segmentsCfg().warning;
  const brand = brandCfg();
  const seenState = readJson(statePath("warnings-seen.json"), { ids: [] });
  const pool = (await newsPool(cfg.maxAgeHours || 24, 60)).filter((n) => !seenState.ids.includes(n.id)).map((n, index) => ({ ...n, index }));
  if (pool.length < 3) {
    console.log("ℹ️  Too few news items. No video.");
    return null;
  }
  const prompt = `
You write the segment "احذر" for the Egyptian short-video channel "${brand.name}": things people in Egypt must watch out for.
From the news below choose up to 3 items that are a WARNING useful to ordinary people: a new scam or fraud method, a new fine or penalty, a fake product or fake news the authorities denied, a weather or health warning, a deadline people must not miss. Skip crime stories about one person, politics, war and sports.
For each write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 3 to 8 words for the screen.
- "line": ONE spoken sentence of 10 to 20 words telling people what to watch out for, the way an Egyptian talks to a friend (e.g. "خلّي بالك، وزارة الصحة بتحذر إن مشروبات الطاقة بكترة بتتعب القلب وبتعلّي الضغط."). Never copy the headline's fusha words (تناول، سلبا، تؤثر، يجب).
STRICTLY FACT-LOCKED: use ONLY facts written in that item (no numbers, places or amounts that are not written). ${NO_FUSHA}
If NO item is a real warning, return {"picks": []}.

NEWS:
${JSON.stringify(pool.map(({ id, ...rest }) => rest), null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();
  const picks = await pickFromList(prompt, pool, 3);
  if (picks.length === 0) {
    console.log("ℹ️  No real warnings in today's news. No video.");
    return null;
  }
  writeJson(statePath("warnings-seen.json"), { ids: [...picks.map((p) => pool[p.index].id), ...seenState.ids].slice(0, 300) });
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `${dateLabel} • من الأخبار`,
    dateLabel,
    tickerText: picks.map((p) => p.title).join("  ◆  "),
    rows: picks.map((p, i) => ({ kind: "headline", rank: i + 1, text: p.title })),
    scriptLines: [picks.length > 1 ? "احذر! عرفت إن في حاجات لازم تاخد بالك منها النهاردة؟" : "احذر! عرفت إن في حاجة لازم تاخد بالك منها النهاردة؟", ...picks.map((p) => endDot(p.line)), "ابعت الفيديو ده لأهلك وصحابك، وتابع عرفت إن؟"],
    sourceNote: picks.map((p) => `${pool[p.index].sourceName}: ${pool[p.index].title}`).join(" | "),
    social: {
      title: `احذر! ${picks[0].title}`,
      caption: `⚠️ احذر:\n${picks.map((p) => `• ${p.title}`).join("\n")}\nابعتها لحد يهمك 👇`,
      shortCaption: `احذر: ${picks.map((p) => p.title).join(" | ")}`.slice(0, 220),
      hashtags: ["#عرفت_إن", "#احذر", "#تحذير", "#مصر"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 5. قرارات هتأثر على جيبك (weekly)                                   */
/* ------------------------------------------------------------------ */
export async function buildWalletSegment() {
  const cfg = segmentsCfg().wallet;
  const brand = brandCfg();
  const state = readJson(statePath("seen-news.json"), { recentHeadlines: [] });
  const archive = (state.recentHeadlines || []).slice(0, 60).map((h) => ({ sourceName: "أرشيف عرفت إن؟", title: h, text: h }));
  const pool = [...archive, ...(await newsPool(cfg.maxAgeHours || 168, 80))].map((n, index) => ({ ...n, index }));
  if (pool.length < 5) {
    console.log("ℹ️  Too few news items this week. No video.");
    return null;
  }
  const prompt = `
You write the weekly segment "قرارات هتأثر على جيبك" for the Egyptian short-video channel "${brand.name}".
From this week's news below choose up to 5 DECISIONS or CHANGES in Egypt that touch people's money: new prices (bread, electricity, internet, transport, medicine, fuel), new fees, taxes, salaries, pensions, subsidies, bank interest, rules for cars, phones or travel. Skip anything that is only a plan or a rumor, unless the item says it was decided.
For each write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 3 to 8 words for the screen.
- "line": ONE spoken sentence of 10 to 20 words with what changed.
STRICTLY FACT-LOCKED: use ONLY numbers and facts written in that item. ${NO_FUSHA}
If fewer than 2 real decisions exist, return {"picks": []}.

NEWS:
${JSON.stringify(pool.map(({ id, ...rest }) => rest), null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();
  const picks = await pickFromList(prompt, pool, 5);
  if (picks.length < 2) {
    console.log(`ℹ️  Only ${picks.length} money decisions this week. No video.`);
    return null;
  }
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `قرارات الأسبوع • ${dateLabel}`,
    dateLabel,
    tickerText: picks.map((p) => p.title).join("  ◆  "),
    rows: picks.map((p, i) => ({ kind: "headline", rank: i + 1, text: p.title })),
    scriptLines: [`عرفت إن دي أهم ${picks.length} قرارات الأسبوع ده هتأثر على جيبك؟`, ...picks.map((p, i) => `${ORDINALS[i]}: ${endDot(p.line)}`), brand.outroCta],
    sourceNote: picks.map((p) => `${pool[p.index].sourceName}: ${pool[p.index].title}`).join(" | "),
    social: {
      title: `قرارات الأسبوع اللي هتأثر على جيبك • ${dateLabel}`,
      caption: `💸 قرارات الأسبوع ده اللي هتأثر على جيبك:\n${picks.map((p, i) => `${i + 1}. ${p.title}`).join("\n")}\nأكتر قرار هيأثر عليك؟ 👇`,
      shortCaption: picks.map((p, i) => `${i + 1}. ${p.title}`).join(" ").slice(0, 220),
      hashtags: ["#عرفت_إن", "#قرارات_جديدة", "#الأسعار", "#جيبك"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 7. مصر في أرقام (World Bank, free, no key)                           */
/* ------------------------------------------------------------------ */
export async function buildNumbersSegment() {
  const cfg = segmentsCfg().numbers;
  const brand = brandCfg();
  const used = readJson(statePath("numbers-used.json"), { ids: [] });
  const list = cfg.indicators || [];
  const next = list.find((x) => !used.ids.includes(x.id)) || list[0];
  if (!next) return null;
  const res = await fetchWithTimeout(`https://api.worldbank.org/v2/country/EGY/indicator/${next.id}?format=json&per_page=80`, {}, 20000);
  if (!res.ok) throw new Error(`World Bank failed (${res.status})`);
  const series = ((await res.json())?.[1] || []).filter((r) => Number.isFinite(r.value)).map((r) => ({ year: Number(r.date), value: r.value }));
  if (series.length < 2) {
    console.log(`ℹ️  World Bank has no data for ${next.id}. No video.`);
    writeJson(statePath("numbers-used.json"), { ids: [next.id, ...used.ids].slice(0, list.length - 1) });
    return null;
  }
  series.sort((a, b) => b.year - a.year);
  const latest = series[0];
  const older = series.find((r) => r.year <= latest.year - 10) || series[series.length - 1];
  const round = (v) => (next.decimals != null ? Number(v.toFixed(next.decimals)) : Math.round(v));
  const say = (v) => (next.scale ? `${fmt(v / next.scale.div, next.scale.decimals ?? 1)} ${next.scale.word}` : `${fmt(round(v), next.decimals || 0)}${next.unit ? ` ${next.unit}` : ""}`);
  writeJson(statePath("numbers-used.json"), { ids: [next.id, ...used.ids].slice(0, Math.max(1, list.length - 1)) });
  const dateLabel = cairoDateLabel();
  const valueText = say(latest.value);
  const olderText = say(older.value);
  const up = latest.value > older.value;
  return {
    label: cfg.label,
    title: next.title,
    note: `البنك الدولي • آخر رقم سنة ${latest.year}`,
    dateLabel,
    tickerText: `${next.title}: ${valueText} سنة ${latest.year}  ◆  وكان ${olderText} سنة ${older.year}`,
    rows: [
      { kind: "stat", label: `سنة ${latest.year}`, valueText, sub: next.title },
      { kind: "stat", label: `سنة ${older.year}`, valueText: olderText, sub: up ? "كان أقل" : "كان أكتر" },
    ],
    scriptLines: [
      `عرفت إن ${next.spoken}؟`,
      `سنة ${latest.year} الرقم كان ${valueText}.`,
      `ولو رجعنا لسنة ${older.year} هنلاقيه كان ${olderText}.`,
      brand.outroCta,
    ],
    sourceNote: `World Bank ${next.id}: ${latest.year}=${latest.value}, ${older.year}=${older.value}`,
    social: {
      title: `مصر في أرقام: ${next.title}`,
      caption: `📊 مصر في أرقام:\n${next.title}\n${latest.year}: ${valueText}\n${older.year}: ${olderText}\n(المصدر: البنك الدولي)\nكنت متوقع الرقم ده؟ 👇`,
      shortCaption: `${next.title}: ${valueText} سنة ${latest.year}، وكان ${olderText} سنة ${older.year}.`,
      hashtags: ["#عرفت_إن", "#مصر_في_أرقام", "#معلومة", "#أرقام"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 8. ترتيب الدوري المصري (TheSportsDB free key: top 5 only)           */
/* ------------------------------------------------------------------ */
export async function buildTableSegment() {
  const cfg = segmentsCfg().table;
  const league = segmentsCfg().league;
  const brand = brandCfg();
  const nameAr = (n) => league.teamsAr?.[n] || n;
  const now = new Date();
  const y = Number(cairoDateISO().slice(0, 4));
  const season = Number(cairoDateISO().slice(5, 7)) >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
  const res = await fetchWithTimeout(`https://www.thesportsdb.com/api/v1/json/${league.theSportsDbKey}/lookuptable.php?l=${league.theSportsDbLeagueId}&s=${season}`, {}, 20000);
  if (!res.ok) throw new Error(`League table failed (${res.status})`);
  const table = ((await res.json())?.table || []).slice(0, 5);
  if (table.length < 3) {
    console.log("ℹ️  No league table yet. No video.");
    return null;
  }
  const updated = new Date(String(table[0].dateUpdated || "").replace(" ", "T") + "Z");
  if (!Number.isNaN(updated.getTime()) && now - updated > (cfg.maxAgeDays || 5) * 86400000) {
    console.log(`ℹ️  The free league table was last updated ${table[0].dateUpdated}: too old to post. No video.`);
    return null;
  }
  const signature = table.map((r) => `${r.idTeam}:${r.intPoints}:${r.intPlayed}`).join("|");
  const last = readJson(statePath("league-table.json"), {});
  if (last.signature === signature) {
    console.log("ℹ️  The league table did not change since the last video. No video.");
    return null;
  }
  writeJson(statePath("league-table.json"), { signature, at: now.toISOString() });
  const rows = table.map((r) => ({
    kind: "stat",
    label: `${r.intRank}. ${nameAr(r.strTeam)}`,
    valueText: `${r.intPoints} نقطة`,
    sub: `لعب ${r.intPlayed} • فرق الأهداف ${r.intGoalDifference}`,
  }));
  const RANK = ["الأول", "التاني", "التالت", "الرابع", "الخامس"];
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: cfg.title,
    note: `أول 5 في الجدول • ${dateLabel}`,
    dateLabel,
    tickerText: table.map((r) => `${r.intRank}. ${nameAr(r.strTeam)} ${r.intPoints}`).join("  ◆  "),
    rows,
    scriptLines: [
      "عرفت إن ده ترتيب الدوري المصري دلوقتي؟",
      ...table.map((r, i) => `${i === 0 ? "في الصدارة" : `وفي المركز ${RANK[i]}`} ${nameAr(r.strTeam)} بـ ${r.intPoints} نقطة.`),
      brand.outroCta,
    ],
    sourceNote: `TheSportsDB table ${season}, updated ${table[0].dateUpdated || "?"}`,
    social: {
      title: `ترتيب الدوري المصري • ${dateLabel}`,
      caption: `🏆 ترتيب الدوري المصري دلوقتي:\n${table.map((r) => `${r.intRank}. ${nameAr(r.strTeam)}: ${r.intPoints} نقطة (لعب ${r.intPlayed})`).join("\n")}\nمين هياخد الدوري السنة دي؟ 👇`,
      shortCaption: table.map((r) => `${r.intRank}. ${nameAr(r.strTeam)} ${r.intPoints}`).join(" | "),
      hashtags: ["#عرفت_إن", "#الدوري_المصري", "#ترتيب_الدوري", "#كورة"],
    },
  };
}

/* ------------------------------------------------------------------ */
/* 9. الفرق بين                                                         */
/* ------------------------------------------------------------------ */
export async function buildDifferenceSegment() {
  const cfg = segmentsCfg().difference;
  const brand = brandCfg();
  const used = readJson(statePath("difference-used.json"), { done: [] });
  const topics = cfg.topics || [];
  const topic = topics.find((t) => !used.done.includes(t.join(" | "))) || null;
  if (!topic) {
    console.log("ℹ️  All 'الفرق بين' topics were used. Add more in config/segments.json. No video.");
    return null;
  }
  const [a, b] = topic;
  const prompt = `
You write the segment "الفرق بين" for the Egyptian short-video channel "${brand.name}".
Explain simply the difference between "${a}" and "${b}" for ordinary Egyptians.
Write in light Cairo Egyptian Arabic (عامية مصرية). Only general, settled facts; no prices, rates, dates or numbers that change over time; no advice about what to buy or invest in. ${NO_FUSHA}
Respond ONLY with JSON: {"points": [{"title": "3 to 7 words for the screen", "line": "ONE spoken sentence of 10 to 18 words"}], "tip": "one short closing sentence (max 12 words) to remember the difference"}
Give exactly 3 points: the first about "${a}", the second about "${b}", the third the key difference.
`.trim();
  // Written, then checked by a second model (owner 2026-12-07: a test video had a wrong point); one rewrite if needed.
  let parsed = null;
  let points = [];
  let feedback = "";
  for (let round = 1; round <= 2; round++) {
    parsed = await geminiJson(feedback ? `${prompt}
A fact checker found these mistakes in your last answer, fix them: ${feedback}` : prompt, 0.4);
    points = (parsed.points || []).map((p) => ({ title: clean(p.title), line: clean(p.line) })).filter((p) => p.title && p.line).slice(0, 3);
    if (points.length < 3) continue;
    const check = await factCheckJson(`
You are a strict fact checker. These sentences (Egyptian Arabic) explain the difference between "${a}" and "${b}" in Egypt.
${points.map((p, i) => `${i + 1}. ${p.title}: ${p.line}`).join("\n")}
Tip: ${clean(parsed.tip)}
Is every sentence correct, clear and not misleading for ordinary people in Egypt?
Respond ONLY with JSON: {"ok": true, "problems": ["short description in English of each wrong or misleading sentence"]}
`.trim());
    console.log(`   Difference check round ${round}: ${check.ok === true ? "OK" : (check.problems || []).join("; ")}`);
    if (check.ok === true) break;
    feedback = (check.problems || []).join("; ") || "something was wrong";
    points = [];
  }
  if (points.length < 3) {
    console.log("ℹ️  The explanation did not pass the fact check. No video.");
    return null;
  }
  writeJson(statePath("difference-used.json"), { done: [topic.join(" | "), ...used.done].slice(0, 500) });
  const tip = clean(parsed.tip);
  const dateLabel = cairoDateLabel();
  return {
    label: cfg.label,
    title: `الفرق بين ${a} و${b}`,
    note: tip || cfg.title,
    dateLabel,
    tickerText: points.map((p) => p.title).join("  ◆  "),
    rows: points.map((p, i) => ({ kind: "headline", rank: i + 1, text: p.title })),
    scriptLines: [`عرفت الفرق بين ${a} و${b}؟`, ...points.map((p) => endDot(p.line)), tip ? `${endDot(tip)} تابع عرفت إن؟` : brand.outroCta],
    sourceNote: `Gemini explainer: ${a} / ${b}`,
    social: {
      title: `الفرق بين ${a} و${b}`,
      caption: `🤔 الفرق بين ${a} و${b}:\n${points.map((p) => `• ${p.title}`).join("\n")}${tip ? `\n💡 ${tip}` : ""}\nعايز نشرح الفرق بين إيه المرة الجاية؟ 👇`,
      shortCaption: `الفرق بين ${a} و${b}: ${points.map((p) => p.title).join(" | ")}`.slice(0, 220),
      hashtags: ["#عرفت_إن", "#الفرق_بين", "#معلومة", "#اعرف_أكتر"],
    },
  };
}
