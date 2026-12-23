/**
 * "حصل في يوم زي النهاردة في الكورة" (owner 2026-12-20): football events of this day in history.
 * Facts come ONLY from Wikipedia's "on this day" lists (Arabic first, English as a second source);
 * Gemini only rewrites them in light Egyptian Arabic. No event for the day = no video.
 */
import { fetchGeminiContent } from "./lib/env.mjs";
import { fixLetters } from "./select-and-script.mjs";

const AR_FOOTBALL = /كرة القدم|كأس العالم|كأس الأمم|دوري أبطال|الاتحاد الدولي لكرة القدم|الفيفا|اليويفا|الأهلي|الزمالك|ريال مدريد|برشلونة|ليفربول|مانشستر|يوفنتوس|بايرن/;
const AR_PLAYER = /لاعب كرة قدم|مدرب كرة قدم|لاعبة كرة قدم/;
const EN_PLAYER = /footballer|association football|soccer player|football manager/i;
const AR_NOT = /كرة القدم الأمريكية|كرة القدم الأسترالية|الرجبي|كرة القدم الكندية|الكريكت|كرة السلة|كرة اليد|الهوكي/;
const EN_FOOTBALL = /\bassociation football\b|\bfootball\b|\bsoccer\b|\bFIFA\b|\bUEFA\b|Africa Cup of Nations|Premier League|La Liga|Serie A|Champions League|Ballon d'Or|Al Ahly|Zamalek/i;
const EN_NOT = /American football|Canadian football|Australian rules|rugby|NFL|Gaelic|cricket|Super Bowl|college football/i;
const DARK = /مقتل|قتل|قتلى|مجزرة|مذبحة|وفاة|توفي|اغتيال|مصرع|انتحار|ضحايا|كارثة|\bdied\b|\bkilled\b|\bdeaths?\b|\bdisaster\b|stampede|\bmurder/i;
const EGYPT = /مصر|المصري|الأهلي|الزمالك|صلاح|Egypt|Ahly|Zamalek|Salah/i;
const ARAB = /العرب|السعودية|الإمارات|قطر|المغرب|تونس|الجزائر|السودان|العراق|Morocco|Tunisia|Algeria|Saudi|Qatar|Africa/i;

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "ereft-en-news-bot/1.0" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  return res.json();
}

/** Football events of one calendar day. year: current year, to count "how many years ago". */
export async function footballEventsOfDay(month, day, thisYear) {
  const found = [];
  for (const [lang, test, not] of [["ar", AR_FOOTBALL, AR_NOT], ["en", EN_FOOTBALL, EN_NOT]]) {
    try {
      const data = await getJson(`https://api.wikimedia.org/feed/v1/wikipedia/${lang}/onthisday/all/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`);
      for (const kind of ["events", "births", "selected"]) {
        for (const e of data?.[kind] || []) {
          const text = String(e.text || "").trim();
          const year = Number(e.year);
          if (!text || !Number.isFinite(year) || year < 1860 || year >= thisYear) continue;
          if (not.test(text) || DARK.test(text)) continue;
          // A birth counts only when the person is a footballer; an event needs a football word.
          const ok = kind === "births" ? (lang === "ar" ? AR_PLAYER : EN_PLAYER).test(text) : test.test(text);
          if (!ok) continue;
          found.push({ lang, kind, year, text });
        }
      }
    } catch (err) {
      console.warn(`⚠️  Wikipedia ${lang} on-this-day failed (${err.message}).`);
    }
  }
  // Same year in both languages = same event: keep the Arabic one.
  const seen = new Set();
  const unique = found.filter((e) => (seen.has(e.year) ? false : seen.add(e.year)));
  const rank = (e) => (EGYPT.test(e.text) ? 0 : ARAB.test(e.text) ? 1 : 2);
  const born = (e) => (e.kind === "births" ? 1 : 0); // events first, birthdays only fill the gaps
  return unique.sort((a, b) => born(a) - born(b) || rank(a) - rank(b) || b.year - a.year).slice(0, 10).map((e, index) => ({ index, ...e, yearsAgo: thisYear - e.year }));
}

const latinDigits = (s) => String(s ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

/** Keeps the picks we can trust. When none is left, "problem" says why (for the log and the next try). */
export function readPicks(raw, events) {
  const answer = JSON.parse(String(raw).trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
  const list = Array.isArray(answer) ? answer : answer?.picks || [];
  if (!list.length) return { picks: [], problem: "it had no picks" };
  const used = new Set();
  const problems = [];
  const picks = [];
  for (const p of list) {
    const index = /^\d+$/.test(latinDigits(p?.index)) ? Number(latinDigits(p.index)) : -1;
    const event = events[index];
    if (!event || used.has(index)) { problems.push(`index ${p?.index} is not in the list or is repeated`); continue; }
    const title = fixLetters(latinDigits(p.title)).trim();
    const line = fixLetters(latinDigits(p.line)).trim();
    // The sentence must carry the right year and the right "years ago".
    if (!title || !line.includes(String(event.year)) || !line.includes(String(event.yearsAgo))) {
      problems.push(`the line of event ${index} must have a title, the year ${event.year} and the number ${event.yearsAgo}`);
      continue;
    }
    used.add(index);
    picks.push({ ...event, title, line });
  }
  return { picks: picks.slice(0, 3), problem: problems.join("; ").slice(0, 300) };
}

/** Gemini rewrites up to 3 of the events in Egyptian Arabic. Returns the same shape as the other football types. */
export async function buildFootballToday(brand, dateISO) {
  const [y, mo, d] = dateISO.split("-").map(Number);
  const events = await footballEventsOfDay(mo, d, y);
  if (!events.length) {
    console.log("ℹ️  No football event on Wikipedia for this day. No video.");
    return null;
  }
  const prompt = `
You write for the Egyptian football short-video channel "${brand.name}". Below are football events that happened on this day in history (from Wikipedia; text may be English).
Choose up to 3, the most interesting for Egyptian football fans (Egypt first, then Arab/African, then famous world events). Skip anything sad, violent or political.
For each write, in light Cairo Egyptian Arabic (عامية مصرية):
- "title": 5 to 10 words for the screen with the fact (no year in it).
- "line": ONE spoken sentence of 12 to 20 words that starts exactly with "من <yearsAgo> سنة، في <year>،" and then states the event. Example: "من 20 سنة، في 2006، مصر كسبت كأس الأمم الأفريقية على أرضها."
An event with kind "births" is a footballer's birthday: say who was born (use words like "اتولد"), never add what he did later unless the text says so.
STRICTLY FACT-LOCKED: only facts written in that event's text. Never add scores, numbers, names, places, or reasons that are not there. No fusha words like "حيث", "التي", "الذي", "تم". Write club and player names the way Egyptian fans say them.

EVENTS:
${JSON.stringify(events, null, 2)}

Respond ONLY with JSON: {"picks": [{"index": 0, "title": "...", "line": "..."}]}
`.trim();

  // One bad answer is not the end of the segment (2026-12-23: the only try came back unusable and the run failed).
  let picks = [];
  let problem = "";
  for (let tryNo = 1; tryNo <= 3 && !picks.length; tryNo++) {
    const again = problem ? `\n\nYour last answer could not be used: ${problem}. Pick at least 1 event (birthdays are fine when there is nothing else) and follow the "line" format exactly.` : "";
    try {
      const data = await fetchGeminiContent({
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        label: "Football on-this-day",
        body: { contents: [{ parts: [{ text: prompt + again }] }], generationConfig: { temperature: 0.3, responseMimeType: "application/json" } },
      });
      const read = readPicks(data?.candidates?.[0]?.content?.parts?.[0]?.text || "", events);
      picks = read.picks;
      problem = read.problem;
    } catch (err) {
      problem = String(err.message).slice(0, 160);
    }
    if (!picks.length) console.warn(`⚠️  Football on-this-day, try ${tryNo}/3: ${problem}`);
  }
  if (!picks.length) throw new Error(`no usable answer for "on this day" after 3 tries (${problem})`);
  picks.sort((a, b) => b.year - a.year);
  const tag = brand.primaryHashtag || "#ليك_في_الكورة";
  const dateLabel = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long" }).format(new Date(`${dateISO}T12:00:00Z`));
  return {
    topicKey: `football-today-${dateISO}`,
    title: "حصل في الكورة في يوم زي النهاردة",
    note: dateLabel,
    tickerText: picks.map((p) => `${p.year}: ${p.title}`).join("  ◆  "),
    rows: picks.map((p) => ({ kind: "event", year: String(p.year), text: p.title })),
    scriptLines: ["حصل إيه في الكورة في يوم زي النهاردة؟", ...picks.map((p) => `${p.line.replace(/[.!؟?]*$/, "")}.`), brand.outroCta],
    socialCopy: {
      title: `حصل في الكورة في يوم زي النهاردة • ${dateLabel}`,
      caption: `حصل في الكورة في يوم زي النهاردة (${dateLabel}):\n${picks.map((p) => `📅 ${p.year}: ${p.title}`).join("\n")}\n\nكنت فاكر الحاجة دي؟ قولنا في التعليقات 👇`,
      shortCaption: `حصل في الكورة في يوم زي النهاردة: ${picks.map((p) => `${p.year}: ${p.title}`).join(" | ")}`.slice(0, 200) + " كنت فاكر؟",
      hashtags: [tag, "#زي_النهاردة", "#كورة", "#كرة_القدم", "#تاريخ_الكورة"],
    },
  };
}
