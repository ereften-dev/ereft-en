import path from "node:path";
import { ROOT, readJson, fetchGeminiContent } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { findRepeat, onePerStory } from "./lib/repeat.mjs";

/**
 * Uses Gemini to:
 *  1. Deduplicate semantically against recentHeadlines
 *  2. Apply Safety & Quality Gate (no ads, spam, rumors, graphic violence)
 *  3. Pick the single most engaging Egypt / Middle East news item
 *  4. Write a fact-locked 25–40s Cairo Egyptian Arabic script that opens with the fact itself (owner 2026-12-11)
 *  5. Generate headline, category, visual search keywords, and social copy for all platforms
 */
const MAX_CANDIDATES = 40;

/** Sources take turns, newest first in each, so one busy site does not push the others out. */
function takeTurns(items, max) {
  const bySource = new Map();
  for (const item of items) {
    if (!bySource.has(item.sourceId)) bySource.set(item.sourceId, []);
    bySource.get(item.sourceId).push(item);
  }
  const lists = [...bySource.values()];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  return Array.from({ length: longest }, (_, n) => lists.map((l) => l[n]).filter(Boolean)).flat().slice(0, max);
}

/**
 * Owner 2026-12-06: Egypt first. Up to 40 news go to Gemini, newest first,
 * with at least 26 places kept for Egyptian channels when they have news.
 */
export function pickCandidates(candidates, niche = "news") {
  if (niche === "tech") {
    const ar = candidates.filter((c) => c.region === "tech-ar");
    const global = candidates.filter((c) => c.region !== "tech-ar");
    const chosen = [...takeTurns(ar, 20), ...takeTurns(global, MAX_CANDIDATES - Math.min(20, ar.length))];
    const rest = candidates.filter((c) => !chosen.includes(c));
    return [...chosen, ...rest]
      .slice(0, MAX_CANDIDATES)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }
  const egypt = candidates.filter((c) => c.region === "egypt");
  const other = candidates.filter((c) => c.region !== "egypt");
  const chosen = [...takeTurns(egypt, 26), ...takeTurns(other, MAX_CANDIDATES - Math.min(26, egypt.length))];
  const rest = candidates.filter((c) => !chosen.includes(c));
  return [...chosen, ...rest]
    .slice(0, MAX_CANDIDATES)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

// Gemini sometimes writes Persian letters (e.g. "شارکنا" with ک). Arabic only.
export function fixLetters(text) {
  return String(text ?? "")
    .replace(/ک/g, "ك")
    .replace(/[یى](?=[\u0600-\u06FF])/g, "ي")
    .replace(/ی/g, "ى")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

function fixAllLetters(value) {
  if (typeof value === "string") return fixLetters(value);
  if (Array.isArray(value)) return value.map(fixAllLetters);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fixAllLetters(v)]));
  }
  return value;
}

const toLatinDigits = (t) =>
  String(t ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/(\d)٫(?=\d)/g, "$1.");
const normalizeAr = (t) =>
  toLatinDigits(t)
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

/** The big number is shown only if its digits are written in the news item itself. */
export function checkKeyNumber(keyNumber, itemText) {
  if (!keyNumber || keyNumber.value === undefined || keyNumber.value === null) return null;
  const value = Number(toLatinDigits(String(keyNumber.value)).replace(/[,،٬\s]/g, ""));
  if (!Number.isFinite(value) || value <= 0) return null;
  const digits = toLatinDigits(itemText).replace(/(\d)[,،٬](?=\d{3})/g, "$1");
  const found = (digits.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (!found.includes(value)) return null;
  if (value >= 1900 && value <= 2100 && Number.isInteger(value)) return null; // a year, not a story number
  const label = String(keyNumber.label || "").trim();
  if (!label) return null;
  return {
    value,
    decimals: Number.isInteger(value) ? 0 : Math.min(2, String(value).split(".")[1].length),
    prefix: String(keyNumber.prefix || "").trim().slice(0, 12),
    suffix: String(keyNumber.suffix || "").trim().slice(0, 18),
    label: label.slice(0, 60),
  };
}

/**
 * Jobs (owner 2026-12-20): the news feed gives only a 150-character snippet, so the full text of the article is
 * read for the best candidates. That is what lets the description carry every detail (conditions, documents, how to apply).
 */
const decodeEntities = (s) =>
  String(s)
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

export async function fetchArticleText(link, maxChars = 2400, title = "") {
  try {
    let target = String(link || "").replace(/&amp;/g, "&");
    const m = target.match(/[?&]url=([^&]+)/);
    if (m) target = decodeURIComponent(m[1]);
    if (!/^https?:\/\//.test(target)) return "";
    const res = await fetch(target, {
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0 (compatible; BawabetBot/1.0)", "accept-language": "ar,en;q=0.5" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.log(`ℹ️  Article not readable (HTTP ${res.status}): ${new URL(target).hostname}`);
      return "";
    }
    let html = await res.text();
    html = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>|<aside[\s\S]*?<\/aside>/gi, "");
    const paraList = (scope) =>
      [...scope.matchAll(/<(?:p|li|h2|h3)[^>]*>([\s\S]*?)<\/(?:p|li|h2|h3)>/gi)]
        .map((x) => decodeEntities(x[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())
        .filter((t) => t.length > 25 && !/اقرأ أيضا|اقرأ ايضا|شارك الخبر|تابعنا على|جميع الحقوق|الأكثر قراءة|إقرأ أيضًا/.test(t));
    // Pages hold many <article> cards (related news): take the block with the most text, or the whole page.
    const blocks = [...html.matchAll(/<article[\s\S]*?<\/article>/gi)].map((x) => paraList(x[0]));
    blocks.push(paraList(html));
    const paras = blocks.sort((p, q) => q.join("").length - p.join("").length)[0] || [];
    // Start at the article's own heading: before it come menu and other news headlines.
    const head = String(title || "").trim().slice(0, 20);
    const from = head ? paras.findIndex((p) => p.startsWith(head) && p.length <= String(title).length + 6) : -1;
    if (from > 0) paras.splice(0, from);
    let out = "";
    for (const p of paras) {
      if (out.length + p.length > maxChars) break;
      out += `${p}\n`;
    }
    return out.trim();
  } catch (e) {
    console.log(`ℹ️  Article not readable (${e.name}): ${String(link).slice(0, 80)}`);
    return "";
  }
}

/** A job only the employer's current staff can take (the EgyptAir ad of 2026-12-20) is of no use to the public. */
export const isInternalJobAd = (text) =>
  /(إ|ا)علان(ا)?\s+(ال)?داخلي|من بين العاملين|للعاملين (بها|بالشركة|بالبنك|بالهيئة|بالوزارة) فقط/.test(String(text || ""));

const JOB_COMMON_WORDS = new Set(
  "يعلن تعلن اعلان اعلنت بيعلن بتعلن عن علي في من مع الي حتي وظيفه وظايف وظائف فرصه فرص عمل جديد جديده خاليه شاغره مطلوب التقديم تقديم التفاصيل تفاصيل الشروط شروط رابط مصر عاجل خلال".split(" ")
);
const jobWords = (t) =>
  new Set(
    normalizeAr(t)
      .split(/[^\p{L}\p{N}]+/u)
      .map((w) => w.replace(/^(وال|بال|لل|ال)/, ""))
      .filter((w) => w.length > 1 && !JOB_COMMON_WORDS.has(w) && !/^\d+$/.test(w))
  );
const jobCounts = (t) =>
  (normalizeAr(t).replace(/(\d)[.,،٬](?=\d{3}(?!\d))/g, "$1").replace(/(\d+) ?(الف|الاف)(?!\p{L})/gu, "$1000").match(/\d+/g) || []).map(Number).filter((n) => n >= 100 && !(n >= 1990 && n <= 2100));

/**
 * The same opening carried by another site, or chosen again: the same number of jobs (the ministry's "9355 وظيفة"
 * is on ten sites at once) or nearly the same words as a headline already used.
 */
export function isRepeatJob(headline, recentHeadlines = []) {
  const words = jobWords(headline);
  const counts = jobCounts(headline);
  return recentHeadlines.some((h) => {
    const used = jobCounts(h);
    if (used.some((n) => counts.includes(n))) return true;
    if (used.length && counts.length) return false; // another bulletin of the same body, with its own number
    const other = jobWords(h);
    const small = Math.min(words.size, other.size);
    if (small < 2) return false;
    return [...words].filter((w) => other.has(w)).length / small >= 0.7;
  });
}

const CONTACT_RE = /(?:https?:\/\/|www\.)[^\s،؛)]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|eg|gov|edu|info|me|ly|co|io)\b[^\s،؛)]*|\+?\d[\d -]{3,}\d/gi;
const bareContact = (c) => c.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[./]+$/, "");

/**
 * A website, email or phone number that is not written in the item was made up by the model (run 50668951634 added
 * the ministry's old address): the part of the line that holds it is removed. The last date to apply is checked too.
 */
export function dropInventedContacts(text, itemText, phonesOnly = false) {
  const hay = toLatinDigits(itemText).toLowerCase();
  const hayDigits = hay.replace(/(\d)[ ,٬-]+(?=\d)/g, "$1");
  // Phone numbers are never posted, even when the item has them (owner 2026-12-20, after a post with two mobiles).
  const isPhone = (c) => /^[+\d -]+$/.test(c) && c.replace(/\D/g, "").length >= 8;
  const invented = (c) =>
    isPhone(c) ||
    (!phonesOnly && (/^[+\d -]+$/.test(c) ? !hayDigits.includes(c.replace(/\D/g, "")) : !hay.includes(bareContact(c))));
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => {
      const latin = toLatinDigits(line);
      if (!phonesOnly && /آخر ميعاد للتقديم/.test(line)) {
        const year = new Date().getFullYear();
        const bad = (latin.match(/\d+/g) || []).some((n) => +n !== year && +n !== year + 1 && !new RegExp(`(^|\\D)0?${+n}(\\D|$)`).test(hay));
        return bad ? "📅 آخر ميعاد للتقديم: راجع الإعلان الأصلي" : line;
      }
      if (!(latin.match(CONTACT_RE) || []).some(invented)) return line;
      const label = latin.match(/^[^:：\d]{1,40}[:：](?!\/\/)\s*/)?.[0] || "";
      const kept = latin
        .slice(label.length)
        .split(/(?=،\s)|(?=\s(?:أو|او)\s)|(?=\sو\s?[+\d])/)
        .filter((part) => !(part.match(CONTACT_RE) || []).some(invented))
        .join("")
        .replace(/^[\s،]*(?:(?:أو|او)\s)?\s*/, "")
        .replace(/[\s،]+$/, "")
        .replace(/(?:^|\s*(?:أو|او|،)?\s*)(?:عن طريق |من خلال )?(?:التواصل|الاتصال|اتصل|كلم)\s*(?:على|ب|مع)?\s*(?:ال)?(?:رقم|رقمين|ارقام|أرقام|تليفون|موبايل|هاتف|واتساب)?(?:ين)?\s*[:.]?$/, "")
        .trim();
      return kept ? label + kept : null;
    })
    .filter((line) => line !== null)
    .join("\n");
}

/** Removes empty detail lines ("غير محدد") and a leaked instruction label from the generated description. */
export function tidyJobCaption(caption) {
  const empty = /[:：]\s*(غير محدد|غير مذكور|غير متاح|غير متوفر|لا يوجد|لا توجد)\s*\.?\s*$/;
  return String(caption || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*الفرصة في جملة واضحة\s*[:：]\s*/, ""))
    .map((l) => (/آخر ميعاد/.test(l) && empty.test(l) ? "📅 آخر ميعاد للتقديم: الإعلان ما حددش آخر ميعاد، راجع الإعلان الأصلي" : l))
    .filter((l) => !empty.test(l))
    .filter((l) => !/المكان\s*[:：]\s*(مصر|في مصر)\s*\.?\s*$/.test(l) && !/طريقة التقديم\s*[:：]\s*عبر (الإعلان|القنوات|الموقع) (الرسمي|الرسمية)[^:]{0,20}$/.test(l))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const HASHTAG_GENERIC = new Set(["وظائف", "فرص_عمل", "وظائف_مصر", "وظائف_حكومية", "وظائف_القطاع_الخاص", "وظائف_خريجين", "توظيف", "التقديم_مجاني", "وظائف_خالية", "مصر", "شغل"]);
/** Hashtags that name the employer, the job or the place are kept only if those words are written in the item. */
export function checkJobHashtags(tags, itemText, primaryTag) {
  const hay = normalizeAr(itemText);
  const hayWords = new Set(hay.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => w.replace(/^ال/, "")));
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(tags) ? tags : []) {
    const t = String(raw).trim().replace(/\s+/g, "_");
    if (!/^#[\p{L}\p{N}_]+$/u.test(t) || t.length > 40 || seen.has(t.toLowerCase())) continue;
    const body = t.slice(1);
    const words = normalizeAr(body).split("_").filter((w) => w.length > 1).map((w) => w.replace(/^ال/, ""));
    const generic = t === primaryTag || HASHTAG_GENERIC.has(body);
    const grounded = words.length > 0 && words.filter((w) => w === "وظايف" || w === "وظائف" || hayWords.has(w) || [...hayWords].some((h) => h.length > 3 && (h.includes(w) || w.includes(h)))).length / words.length >= 0.6;
    if (generic || grounded) {
      seen.add(t.toLowerCase());
      out.push(t);
    }
  }
  return out;
}

/**
 * Jobs card (owner 2026-12-20): the facts of the opening shown as a notice on screen. Every field
 * is kept only if its words and digits are written in the item itself; otherwise it is dropped (never guessed).
 */
const JOB_CARD_MAX = { employer: 44, position: 50, count: 28, qualification: 56, place: 40, deadline: 32, apply: 52 };
export function checkJobCard(card, itemText) {
  if (!card || typeof card !== "object") return null;
  const hay = normalizeAr(itemText);
  const hayWords = new Set(hay.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => w.replace(/^ال/, "")));
  const hayDigits = new Set((hay.match(/\d+/g) || []).map(Number));
  const out = {};
  for (const [key, max] of Object.entries(JOB_CARD_MAX)) {
    const raw = String(card[key] ?? "").replace(/\s+/g, " ").trim();
    if (!raw || raw.length > max) {
      if (raw) console.log(`ℹ️  Job card "${key}" dropped (too long): ${raw}`);
      out[key] = "";
      continue;
    }
    const norm = normalizeAr(raw);
    const nums = (norm.match(/\d+/g) || []).map(Number);
    const words = norm.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !/^\d+$/.test(w)).map((w) => w.replace(/^ال/, ""));
    const wordsOk = words.length === 0 || words.filter((w) => hayWords.has(w) || [...hayWords].some((h) => h.length > 3 && (h.includes(w) || w.includes(h)))).length / words.length >= 0.6;
    const numsOk = nums.every((n) => hayDigits.has(n));
    if (!wordsOk || !numsOk) {
      console.log(`ℹ️  Job card "${key}" dropped (not written in the item): ${raw}`);
      out[key] = "";
      continue;
    }
    out[key] = raw;
  }
  const filled = Object.values(out).filter(Boolean).length;
  return out.position || out.employer ? (filled >= 2 ? out : null) : null;
}

/**
 * Owner 2026-12-11: YouTube viewers swiped away in the first 2 seconds, so every video opens with
 * the fact or number itself, on screen and in the voice. No "عرفت إن" and no greeting before it.
 */
export function stripOpener(text) {
  const t = String(text || "").trim();
  const rest = t.replace(/^(?:يا ترى\s+)?(?:هل\s+)?عرفت(?:وا)?\s+إن(?:ه|ها|ك)?\s*[؟?،,:.…]*\s*/, "").trim();
  if (!rest || rest === t) return t;
  return rest.replace(/[؟?]\s*$/, ".");
}

/** The opening words on screen: up to 8 words, and every number in them must be in the news item. */
export function checkHook(hook, itemText) {
  const t = stripOpener(hook).replace(/[.،…\s]+$/, "");
  if (!t || t.split(/\s+/).length > 8) return "";
  const nums = (s) => (toLatinDigits(s).replace(/(\d)[,،٬](?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const known = new Set(nums(itemText));
  return nums(t).every((n) => known.has(n)) ? t : "";
}

/** "فاز بسبعة أهداف" for a 4-3 match says the wrong result: the total goals of a match are not a win's score. */
export function misleadingGoals(text) {
  return /(فاز|يفوز|فوز|كسب|يكسب|هزم|يهزم|تغلب|يتغلب)[^.،]*\sب(ـ?\s*\d+|ثلاثة|تلاتة|أربعة|خمسة|ستة|سبعة|ثمانية|تمانية|تسعة)\s+أهداف(?!\s*(مقابل|لـ|دون|من غير|بدون|نظيفة|بلا))/.test(String(text || ""));
}

/** The map is shown only if the place name is written in the news item and the point makes sense. */
export function checkLocation(location, itemText) {
  if (!location || !location.name) return null;
  const lat = Number(location.lat);
  const lon = Number(location.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  // The map covers Egypt, the Middle East and North Africa.
  if (lat < 5 || lat > 45 || lon < -20 || lon > 65) return null;
  const name = String(location.name).trim();
  const words = normalizeAr(name).split(/\s+/).filter((w) => w.length > 2);
  const hay = normalizeAr(itemText);
  if (!words.length || !words.some((w) => hay.includes(w.replace(/^ال/, "")))) return null;
  return { name: name.slice(0, 30), lat, lon };
}

/**
 * Owner 2026-12-06: breaking news only if at least 2 channels report it.
 * A confirming item must come from another outlet (another source name) and
 * share at least two meaningful words with the chosen item.
 */
export function confirmingSources(chosen, others) {
  const words = (t) =>
    new Set(
      normalizeAr(t)
        .split(/[^\u0600-\u06FF0-9a-z]+/i)
        .map((w) => w.replace(/^(وال|بال|لل|فال|ال|و)/, ""))
        .filter((w) => w.length >= 3)
    );
  const mine = words(`${chosen.title} ${chosen.text}`);
  const names = new Set();
  for (const o of others) {
    if (!o || o.sourceName === chosen.sourceName) continue;
    const theirs = words(`${o.title} ${o.text}`);
    let shared = 0;
    for (const w of theirs) if (mine.has(w)) shared++;
    if (shared >= 2) names.add(o.sourceName);
  }
  return [...names];
}

/**
 * Run 5: Gemini wrote "catption" instead of "caption", so the long caption was empty.
 * Every field falls back to a close one, so no caption is ever empty.
 */
export function cleanSocialCopy(raw, headline, defaultHashtags = ["#عرفت_إن", "#أخبار_مصر"]) {
  const sc = raw && typeof raw === "object" ? raw : {};
  const pick = (re) => {
    const key = Object.keys(sc).find((k) => re.test(k) && typeof sc[k] === "string" && sc[k].trim());
    return key ? sc[key].trim() : "";
  };
  const shortCaption = String(sc.shortCaption || "").trim() || pick(/short/i);
  const caption = String(sc.caption || "").trim() || pick(/^(?!short)c\w*p\w*tion$|^(?!short).*cap/i) || shortCaption || headline;
  const hashtags = Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : defaultHashtags;
  return {
    title: String(sc.title || "").trim() || headline,
    caption,
    shortCaption: shortCaption || caption.slice(0, 220),
    hashtags,
  };
}

function buildTechNewsPrompt(brand, recentHeadlines, topCandidates) {
  const primaryTag = brand.primaryHashtag || "#تكنولوجيا_على_الهادي";
  const cats = ["ذكاء اصطناعي", "موبايلات", "شركات تك", "أمن سيبراني", "تطبيقات"];
  return `
You are the Tech Editor & Egyptian Arabic Scriptwriter for the short-form channel "${brand.name}" (${brand.englishName}) — simplifying technology, AI, smartphones, apps, and digital safety for Egyptian and Arab viewers.

=== RECENTLY PUBLISHED HEADLINES (DO NOT REPEAT THESE STORIES) ===
${recentHeadlines.length ? recentHeadlines.map((h, i) => `${i + 1}. ${h}`).join("\n") : "(None yet)"}

=== CANDIDATE TECH ITEMS (Arabic & English) ===
${JSON.stringify(topCandidates, null, 2)}

=== YOUR TASK ===
1. Pick the SINGLE best, freshest, most interesting tech/AI/smartphone/app/cybersecurity story for everyday users in Egypt and the Arab world.
   - PREFER: major AI tools/updates (OpenAI, Google Gemini, Meta, Anthropic, Apple Intelligence), useful WhatsApp/Instagram/iPhone/Android updates, major phone launches, important cybersecurity/privacy warnings, or big consumer tech breakthroughs.
   - AVOID: obscure B2B enterprise deals, boring earnings calls, minor gadget deals in the US only, ads, sponsored promos, or anything semantically duplicating RECENTLY PUBLISHED HEADLINES.
   - Strongly prefer items that have image/video media when quality is similar.
   - If ALL candidates are duplicates or irrelevant, return { "skip": true, "reason": "..." }.

2. Write a clear, friendly, energetic short-form script in **light, natural Cairo Egyptian Arabic (عامية مصرية خفيفة وسهلة)** — translate English source items accurately into natural Egyptian Arabic:
   - FIRST LINE IS THE MAIN FACT/UPDATE AT ONCE (5 to 10 words, viewers leave in 2 seconds): e.g. "واتساب نزل ميزة جديدة بتحمي رسايلك بالذكاء الاصطناعي." or "جوجل حدثت جيميناي عشان يعمل مهامك على الموبايل لوحده.". NEVER start with a greeting, "خبر مهم", or "عرفت إن".
   - Explain the fact simply ("على الهادي") so even a non-technical person gets why it matters, WITHOUT inventing any spec, price, release date, or feature not written in the item (STRICTLY FACT-LOCKED).
   - Keep well-known English tech names pronounced naturally in Arabic script where helpful (e.g. "أبل", "جوجل", "سامسونج", "واتساب", "آيفون", "أندرويد", "الذكاء الاصطناعي").
   - Length: 25 to 65 Arabic words (2 to 5 short spoken lines of 6-14 words each, plus the final CTA line).
   - End with the CTA as its own final line: "${brand.outroCta}"

3. Choose ONE category from: ${cats.map((c) => `"${c}"`).join(", ")}.
4. "visualKeywords": 2-3 simple English words for a sleek TECH stock background video if needed, e.g. "futuristic microchip neon", "smartphone glowing dark", "artificial intelligence circuit", "cybersecurity code screen". Never landmarks or people.
5. HOOK: 3 to 7 words stating the core tech update/fact in Egyptian Arabic (if there is a key number in the item, include it in Western digits).
6. ENGAGEMENT QUESTION: one short Egyptian Arabic question (4-10 words, ending with "؟") asking viewers their opinion, e.g. "هتجرب الميزة الجديدة دي ولا لأ؟".
7. KEY NUMBER: if the item has a standout spec/price/percentage/billion-dollar number written in the text, return {"value": number, "prefix": "", "suffix": "جيجا"|"%"|"مليار دولار"|..., "label": "2-6 Arabic words"}; otherwise null.
8. "location": always null for tech stories.
9. Write social copy in Egyptian Arabic (never mention the source site name):
   - "title": YouTube Shorts search-friendly Egyptian Arabic title under 70 chars (no hashtags, no emoji, no clickbait).
   - "caption": engaging Egyptian Arabic summary + question for comments.
   - "shortCaption": Threads post in casual Egyptian Arabic (1-2 sentences + specific question, under 220 chars, no hashtags).
   - "hashtags": start with "${primaryTag}", then 2-3 relevant Arabic tech hashtags like "#تكنولوجيا", "#ذكاء_اصطناعي".

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "skip": false,
  "selectedIndex": 0,
  "category": "ذكاء اصطناعي",
  "isBreaking": false,
  "confirmingIndexes": [],
  "hook": "المعلومة التقنية في 3 لـ 7 كلمات",
  "engagementQuestion": "سؤال للتعليقات؟",
  "keyNumber": null,
  "location": null,
  "headline": "عنوان قصير وواضح من 5 لـ 10 كلمات",
  "subheadline": "جملة توضيحية قصيرة سطر واحد",
  "tickerText": "ملخص تقني قصير في جملة واحدة",
  "visualKeywords": "futuristic ai microchip neon",
  "scriptLines": [
    "المعلومة الأهم فوراً.",
    "...",
    "${brand.outroCta}"
  ],
  "socialCopy": {
    "title": "عنوان يوتيوب بحثي أقل من 70 حرف",
    "caption": "كابشن جذاب بالعامية المصرية + سؤال للتعليقات",
    "shortCaption": "بوست Threads بالعامية المصرية + سؤال محدد أقل من 220 حرف",
    "hashtags": ["${primaryTag}", "#تكنولوجيا", "#ذكاء_اصطناعي"]
  }
}
`.trim();
}

function buildFinanceNewsPrompt(brand, recentHeadlines, topCandidates) {
  const primaryTag = brand.primaryHashtag || "#استثمار_على_الهادي";
  const cats = ["دهب ودولار", "بنوك وشهادات", "بورصة واستثمار", "معاشات ومرتبات", "أسواق وأسعار"];
  return `
You are the Finance Editor & Egyptian Arabic Scriptwriter for the short-form channel "${brand.name}" (${brand.englishName}) — simplifying gold, dollar, bank certificates, pensions, stocks, and everyday money news for Egyptian & Arab viewers.

=== RECENTLY PUBLISHED HEADLINES (DO NOT REPEAT) ===
${recentHeadlines.length ? recentHeadlines.map((h, i) => `${i + 1}. ${h}`).join("\n") : "(None yet)"}

=== CANDIDATE FINANCE NEWS ITEMS ===
${JSON.stringify(topCandidates, null, 2)}

=== YOUR TASK ===
1. Pick the SINGLE best, freshest, highest-impact finance/economy story for Egyptian & Arab viewers:
   - Priority: Egyptian gold & dollar moves, Central Bank of Egypt interest rate & bank CDs (شهادات البنوك), pensions & salaries (المعاشات والمرتبات), EGX / global gold & Fed rate moves that affect savers, everyday prices & practical investing updates.
   - Strongly prefer items with concrete numbers, percentages, or prices.
   - REJECT ads, sponsored promos, crypto scams, unverified rumors, or duplicates.
   - If ALL candidates are duplicates or unusable, return { "skip": true, "reason": "..." }.

2. Write a crystal-clear, calm, engaging short-form script in **light Cairo Egyptian Arabic (عامية مصرية رايقة ومثقفة)**:
   - FIRST LINE IS THE HOOK FACT/NUMBER ITSELF (5 to 10 words, no greeting, no "أهلاً بيكم").
   - STRICTLY FACT-LOCKED: every number, rate, and claim must come directly from the item (never invent prices or promise guaranteed returns).
   - Length: 25 to 65 Arabic words (2 to 5 short spoken lines, 6-14 words each) + final CTA line: "${brand.outroCta}".
   - Category MUST be one of: ${cats.join(" | ")}.

Respond ONLY with valid JSON:
{
  "selectedIndex": 0,
  "category": "دهب ودولار",
  "isBreaking": false,
  "confirmingIndexes": [],
  "hook": "5-8 كلمات مباشرة بالرقم أو الخبر",
  "headline": "عنوان قصير واضح (4-9 كلمات)",
  "subheadline": "جملة واحدة إضافية من الخبر",
  "tickerText": "ملخص في سطر واحد للشريط السفلي",
  "keyNumber": { "value": 0, "prefix": "", "suffix": "", "label": "" },
  "location": null,
  "engagementQuestion": "سؤال تفاعلي قصير للمشاهدين (مثال: شايف الدهب هيكمل صعود ولا ده وقت جني أرباح؟)",
  "scriptLines": [
    "الجملة الأولى المباشرة بالرقم أو القرار.",
    "...",
    "${brand.outroCta}"
  ],
  "visualKeywords": ["gold bars finance", "stock market chart", "banking money"],
  "socialCopy": {
    "title": "عنوان يوتيوب بحثي أقل من 70 حرف",
    "caption": "كابشن جذاب بالعامية المصرية + سؤال للتعليقات",
    "shortCaption": "بوست Threads بالعامية المصرية + سؤال محدد أقل من 220 حرف",
    "hashtags": ["${primaryTag}", "#الدهب", "#الاقتصاد", "#فلوسك"]
  }
}
`.trim();
}

/**
 * A stronger model reads the football script before the voice (2026-12-19: the first live video said "البطولة
 * الأبدية" and gave a match's seven goals to the winner). It may change only the texts. If it fails, the draft stays.
 */
async function editFootballText(apiKey, parsed, itemText) {
  const { hook, headline, subheadline, tickerText, engagementQuestion, scriptLines, socialCopy } = parsed;
  const draft = { hook, headline, subheadline, tickerText, engagementQuestion, scriptLines, socialCopy };
  try {
    const data = await fetchGeminiContent({
      apiKey,
      model: process.env.FACT_CHECK_MODEL || "gemini-3.8-flash",
      label: "Football text check",
      timeoutMs: 60000,
      body: {
        contents: [{ parts: [{ text: `
You are the copy editor of an Egyptian football channel. Compare the DRAFT with the NEWS ITEM and correct it:
- Every score, name, number and claim must be in the news item. Remove what is not there.
- Fix words that are wrong, meaningless or insulting in Egyptian Arabic (real mistakes found before: "البطولة الأبدية", "بهدلة الفوز").
- For a 4-3 match never write "بسبعة أهداف" or "برباعية" for the winner: write 4-3.
- Keep the style, the length, the number of scriptLines and the last scriptLine. Change only what is wrong. hook: 3 to 7 words.
Return ONLY the full corrected JSON with the same keys.
NEWS ITEM:
${itemText}
DRAFT:
${JSON.stringify(draft)}`.trim() }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      },
    });
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const fixed = fixAllLetters(JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)));
    if (!Array.isArray(fixed.scriptLines) || !fixed.scriptLines.length || !fixed.headline) throw new Error("incomplete answer");
    for (const k of Object.keys(draft)) if (fixed[k]) parsed[k] = fixed[k];
    console.log(JSON.stringify(fixed) === JSON.stringify(draft) ? "✅ Football text check: nothing to correct." : "🔍 Football text check corrected the script.");
  } catch (err) {
    console.warn(`⚠️  Football text check skipped (${err.message}); keeping the draft.`);
  }
}

function buildFootballNewsPrompt(brand, recentHeadlines, topCandidates) {
  const primaryTag = brand.primaryHashtag || "#ليك_في_الكورة";
  const cats = Object.keys(brand.categories || {});
  return `
You are the Football Editor & Egyptian Arabic Scriptwriter for the short-form channel "${brand.name}" (${brand.englishName}) — Egyptian and world football news for Egyptian & Arab fans.

=== RECENTLY PUBLISHED HEADLINES (DO NOT REPEAT) ===
${recentHeadlines.length ? recentHeadlines.map((h, i) => `${i + 1}. ${h}`).join("\n") : "(None yet)"}

=== CANDIDATE ITEMS (Arabic & English) ===
${JSON.stringify(topCandidates, null, 2)}

=== YOUR TASK ===
1. Pick the SINGLE best, freshest FOOTBALL story:
   - FOOTBALL ONLY: never another sport (tennis, handball, basketball, boxing, Formula 1, darts) and never politics or general news, even when it is in a sports feed.
   - Priority: Al Ahly, Zamalek and the other Egyptian clubs; the Egyptian national team; Egyptian players abroad (Salah, Marmoush and others); then CAF competitions; then the biggest world stories (Champions League, Premier League, La Liga, major transfers, World Cup).
   - Prefer confirmed facts: results, scorers, official signings, line-ups, injuries announced by a club, fixtures and draws.
   - REJECT transfer rumours with no club or official statement behind them, betting content, ads, players' private lives, fan violence footage, old results, live blogs, opinion columns and anything duplicating RECENTLY PUBLISHED HEADLINES.
   - Strongly prefer items that have image media when quality is similar.
   - If no candidate is a usable football story, return { "skip": true, "reason": "..." }.

2. Write an energetic short-form script in **light, natural Cairo Egyptian Arabic (عامية مصرية بلغة جمهور الكورة)**; translate English items accurately:
   - FIRST LINE IS THE FACT OR THE SCORE ITSELF (5 to 10 words, no greeting, no "خبر عاجل"): e.g. "الأهلي كسب 2-1 وطلع صدارة الدوري.".
   - MATCH RESULTS: write the score itself (e.g. "4-3") in the first line, in "hook" and in "headline". Never give the total goals of a match as a team's goals: for 4-3 never write "فاز بسبعة أهداف".
   - Use plain, common words, and the real names of competitions as they are in the item. Read every on-screen text again: each sentence must make sense to an Egyptian fan.
   - NEUTRAL: the viewers support different clubs. Never take a side, mock a club, a player, a referee or fans, and never blame anyone.
   - STRICTLY FACT-LOCKED: every score, name, minute, date, fee and quote must be written in the item. Never add form, history, league position or expectations from your own memory. If the item calls it a report or talks, say "بحسب تقارير" or "فيه مفاوضات", never as done.
   - Length: 25 to 65 Arabic words (2 to 5 short spoken lines, 6-14 words each) + final CTA line: "${brand.outroCta}".
   - Category MUST be one of: ${cats.join(" | ")}.

3. "isBreaking" is always false and "location" is always null.
4. "keyNumber": only a number that is written in the item and is the heart of the story (goals, fee, matches); never a score, a year or a date; otherwise null.
5. "visualKeywords": 2-3 simple English words for a football STOCK background with no real team or player, e.g. "football stadium night", "soccer ball grass", "football training pitch".
6. Never mention the source or any news outlet in the script or the captions.

Respond ONLY with valid JSON:
{
  "skip": false,
  "selectedIndex": 0,
  "category": "${cats[0] || "الدوري المصري"}",
  "isBreaking": false,
  "confirmingIndexes": [],
  "hook": "الخبر أو النتيجة في 3 لـ 7 كلمات",
  "headline": "عنوان قصير واضح (4-9 كلمات)",
  "subheadline": "جملة واحدة إضافية من الخبر",
  "tickerText": "ملخص في سطر واحد للشريط السفلي",
  "keyNumber": null,
  "location": null,
  "engagementQuestion": "سؤال رأي قصير للجمهور (مثال: تتوقع النتيجة كام؟)",
  "scriptLines": [
    "الخبر أو النتيجة فوراً.",
    "...",
    "${brand.outroCta}"
  ],
  "visualKeywords": "football stadium night",
  "socialCopy": {
    "title": "عنوان يوتيوب بحثي بأسماء الفرق أو اللاعيبة أقل من 70 حرف",
    "caption": "كابشن بالعامية المصرية + سؤال للتعليقات",
    "shortCaption": "بوست Threads بالعامية المصرية + سؤال محدد أقل من 220 حرف",
    "hashtags": ["${primaryTag}", "#اسم_الفريق_أو_البطولة", "#كورة"]
  }
}
`.trim();
}

function buildJobsNewsPrompt(brand, recentHeadlines, topCandidates) {
  const primaryTag = brand.primaryHashtag || "#بوابة_الوظائف";
  const cats = Object.keys(brand.categories || {});
  return `
You are the Jobs Editor & Egyptian Arabic Scriptwriter for the short-form channel "${brand.name}" (${brand.englishName}) — job openings officially announced in Egypt. The channel is independent and not part of any government body.

=== RECENTLY PUBLISHED HEADLINES (DO NOT REPEAT) ===
${recentHeadlines.length ? recentHeadlines.map((h, i) => `${i + 1}. ${h}`).join("\n") : "(None yet)"}

=== TODAY (Cairo) ===
${new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" })}

=== CANDIDATE ITEMS ===
${JSON.stringify(topCandidates, null, 2)}

=== YOUR TASK ===
1. Pick the SINGLE best item that is a REAL job opening or an official recruitment announcement in Egypt (a government body, an authority, a company, a university, a training programme with a real announcement):
   - Prefer: announcements from ministries, authorities, universities, banks and big companies; the Ministry of Labour employment bulletin; items that state who can apply, how and until when.
   - REJECT: anything that asks the applicant to pay money, to send ID or bank data by chat, offers "guaranteed" jobs or visas abroad from an unnamed agent, vague "we need staff" posts with no employer, opinion pieces, announcements whose last date to apply is before TODAY, INTERNAL announcements open only to the employer's current staff ("إعلان داخلي", "من بين العاملين"), and duplicates of RECENTLY PUBLISHED HEADLINES.
   - If no candidate is a usable job announcement, return { "skip": true, "reason": "..." }.

2. Write a clear short-form script in **light, natural Cairo Egyptian Arabic (عامية مصرية بسيطة)**:
   - FIRST LINE IS THE OPPORTUNITY ITSELF (5 to 10 words, no greeting): e.g. "وزارة كذا بتعلن عن ٢٠٠ وظيفة لخريجي الهندسة.".
   - STRICTLY FACT-LOCKED: employer, number of jobs, qualifications, salary, place, how to apply and dates must all be written in the item. Never add anything from memory. If a detail is not in the item, leave it out; never guess.
   - Say WHO can apply (qualification, age, place) and HOW (the official link, the directorate or the address written in the item). Never invent a link, an email or a phone number.
   - Give the LAST DATE to apply if the item has one, written as a date ("آخر يوم ٣٠ ديسمبر"). If the item has no date, say "الإعلان ما حددش آخر ميعاد، بصّ على الإعلان الأصلي".
   - Write "التقديم مجاني" once and "اتأكد من الإعلان الأصلي" once, in the lines before the CTA.
   - Never take or ask for CVs, emails or fees; never promise a job.
   - Length: 30 to 70 Arabic words (3 to 6 short spoken lines, 6-14 words each) + final CTA line: "${brand.outroCta}".
   - Category MUST be one of: ${cats.join(" | ")}.

3. "isBreaking" is always false and "location" is always null.
4. "keyNumber": only a number written in the item that is the heart of it (number of jobs, salary); never a date; otherwise null.
5. "visualKeywords": 2-3 simple English words for a STOCK background with no real person or logo, e.g. "office desk laptop", "job interview handshake", "city office building".
6. Name the employer in the script. Do not name the news outlet that carried the announcement.
7. "jobCard": the facts shown on screen as a job notice. Each field is SHORT, in Arabic, copied from the item (same words and numbers), or "" if the item does not say it. Never guess, never translate a number. employer = who is hiring; position = the job title in Arabic only, at most 6 words, no English and no brackets; count = how many jobs (like "٢٠٠ وظيفة") or ""; qualification = who can apply (degree, age) in a few words; place = city or governorate; deadline = the last date to apply as written in the item (like "٣٠ ديسمبر") or ""; apply = how to apply in a few words (like "عبر موقع الشركة") or "".

8. "socialCopy.caption" is the post's DESCRIPTION and must hold ALL the details of the opening that the item gives, so a person can apply from the description alone. Write it in simple Egyptian Arabic, in this layout (one detail per line, if the item does not say a detail, DELETE that whole line; never write "غير محدد" or "غير مذكور" or "عبر القنوات الرسمية"; copy words and numbers from the item, never guess):
   First line: one plain sentence about the opening (employer + job), WITHOUT any label or prefix.
   🏢 الجهة: ...
   💼 الوظيفة: ... (Arabic job title only, no English in brackets; the specialities / the list of jobs if several)
   📌 المهام: ... (the duties of the job, 2 to 4 short points from the item, if it lists them)
   👥 العدد: ...
   🎓 المطلوب: ... (degree, age, experience, conditions)
   💰 المرتب والمميزات: ... (only if written)
   📍 المكان: ... (a real city or governorate written in the item; never just "مصر")
   📅 آخر ميعاد للتقديم: ... (if the item has none write: الإعلان ما حددش آخر ميعاد، راجع الإعلان الأصلي)
   📝 طريقة التقديم: ... (the website, address or email ONLY exactly as written in the item; NEVER a phone or mobile number; never make one up; never a vague phrase like "عبر الإعلان الرسمي" or "عبر القنوات الرسمية": if there is no real link or address, delete this line)
   📄 المستندات المطلوبة: ... (only if written)
   Last lines: "التقديم مجاني. اتأكد من الإعلان الأصلي قبل ما تقدم." and "بوابة الوظائف صفحة مستقلة غير تابعة لأي جهة حكومية."
9. "socialCopy.hashtags" (8 to 10): the first is ${primaryTag}; then hashtags that DESCRIBE THIS opening, built from the item: the employer (like #وظائف_مصر_للطيران), the speciality or job (like #وظائف_معلمين), the place (like #وظائف_القاهرة), the sector (#وظائف_حكومية or #وظائف_القطاع_الخاص), who can apply (like #وظائف_خريجين); then #وظائف #فرص_عمل. Words joined with _ and no spaces; every name must be written in the item.

Respond ONLY with valid JSON:
{
  "skip": false,
  "selectedIndex": 0,
  "category": "${cats[0] || "وظائف حكومية"}",
  "isBreaking": false,
  "confirmingIndexes": [],
  "hook": "الفرصة في 3 لـ 7 كلمات",
  "headline": "عنوان قصير واضح (4-9 كلمات)",
  "subheadline": "جملة واحدة: مين يقدر يقدم",
  "tickerText": "آخر ميعاد للتقديم + التقديم مجاني",
  "keyNumber": null,
  "location": null,
  "jobCard": { "employer": "", "position": "", "count": "", "qualification": "", "place": "", "deadline": "", "apply": "" },
  "engagementQuestion": "سؤال قصير للجمهور (مثال: مين من صحابك محتاج الفرصة دي؟)",
  "scriptLines": [
    "الفرصة فوراً.",
    "...",
    "${brand.outroCta}"
  ],
  "visualKeywords": "office desk laptop",
  "socialCopy": {
    "title": "عنوان يوتيوب بحثي باسم الجهة والتخصص أقل من 70 حرف",
    "caption": "الوصف الكامل (انظر القاعدة 8)",
    "shortCaption": "بوست Threads بالعامية: الجهة + الوظيفة + المكان + آخر ميعاد + التقديم مجاني، أقل من 400 حرف",
    "hashtags": ["${primaryTag}", "#وظائف_اسم_الجهة", "#وظائف_التخصص", "#وظائف_المحافظة", "#وظائف", "#فرص_عمل"]
  }
}
`.trim();
}

/**
 * How every jobs video ends (owner 2026-12-25): the follow line exactly as written in brand.json, and before it
 * always "free to apply, check the original announcement", also when the model left it out.
 */
export function endJobScript(lines, cta) {
  const body = lines.filter((l) => !(/تابع/.test(l) && /بوابة الوظائف/.test(l)));
  if (!body.length) return lines;
  const said = body.join(" ");
  const free = /مجاني|مجانا|مجانًا|من غير رسوم|بدون رسوم/.test(said);
  const check = /(الإعلان|الاعلان) (الأصلي|الاصلي|الرسمي)/.test(said);
  if (!free && !check) body.push("التقديم مجاني، واتأكد من الإعلان الأصلي.");
  else if (!free) body.push("التقديم مجاني.");
  else if (!check) body.push("اتأكد من الإعلان الأصلي قبل ما تقدم.");
  return [...body, cta];
}

export async function selectAndScriptNews(candidates, recentHeadlines = [], manualNews = "", excludeIds = [], brandCtx = null, usedStories = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");
  }

  const ctx = brandCtx || resolveBrand();
  const brand = ctx.brand || readJson(path.join(ROOT, "config", "brand.json"));
  const niche = brand.niche || "news";
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const isManual = Boolean(manualNews && manualNews.trim());
  if (excludeIds.length) candidates = candidates.filter((c) => !excludeIds.includes(c.id));
  // Jobs: several searches return the same article, and the same opening is on many sites.
  if (niche === "jobs" && !isManual) {
    const ids = new Set();
    candidates = candidates.filter((c) => !ids.has(c.id) && ids.add(c.id) && !isRepeatJob(c.title, recentHeadlines));
  }
  // A story already told is not offered again. For "عرفت إن؟" the copies on other sites stay: they confirm breaking news.
  if (!isManual) {
    const before = candidates.length;
    candidates = candidates.filter((c) => !findRepeat(c, usedStories, niche));
    if (candidates.length < before) console.log(`⏭️  ${before - candidates.length} item(s) tell a story already used.`);
    if (niche !== "news") candidates = onePerStory(candidates, niche);
  }
  let shown = isManual ? [] : pickCandidates(candidates, niche);
  if (niche === "jobs" && !isManual) {
    // The feed snippet is tiny: read the full article of each candidate so the description can hold every detail.
    await Promise.all(shown.map(async (item) => {
      const full = await fetchArticleText(item.url, 2400, item.title);
      if (full.length > String(item.text || "").length) item.text = full;
      item.articleRead = full.length > 300;
      console.log(`📰 ${full ? full.length : 0} chars read from the article: ${String(item.title).slice(0, 60)}`);
    }));
    shown = shown.filter((item) => {
      const internal = isInternalJobAd(`${item.title}\n${item.text}`);
      if (internal) console.log(`⏭️  Internal job ad (staff only), not used: ${item.title}`);
      // Read in full, it can turn out to be an opening already posted under another title.
      const used = internal ? null : findRepeat(item, usedStories, niche);
      if (used) console.log(`⏭️  Already posted (${used.headline || used.title}): ${item.title}`);
      return !internal && !used;
    });
    // Without the article we cannot tell who may apply, how, or until when: use the readable ones when there are enough.
    const readable = shown.filter((item) => item.articleRead);
    if (readable.length >= 3) shown = readable;
  }
  const topCandidates = isManual
    ? [
        {
          index: 0,
          id: `manual:${Date.now()}`,
          sourceName: `تحرير ${brand.name}`,
          sourceType: "manual",
          region: niche === "tech" ? "tech-ar" : "egypt",
          publishedAt: new Date().toISOString(),
          title: manualNews.slice(0, 120),
          text: manualNews,
          hasVideo: false,
          hasImage: false,
        },
      ]
    : shown.map((item, idx) => ({
        index: idx,
        id: item.id,
        sourceName: item.sourceName,
        sourceType: item.sourceType,
        region: item.region,
        publishedAt: item.publishedAt,
        title: item.title,
        text: item.text.slice(0, niche === "jobs" ? 2400 : 500),
        hasVideo: item.media.some((m) => m.type === "video" || m.type === "youtube-video"),
        hasImage: item.media.some((m) => m.type === "image"),
      }));

  if (topCandidates.length === 0) {
    return null;
  }

  const prompt =
    niche === "tech"
      ? buildTechNewsPrompt(brand, recentHeadlines, topCandidates)
      : niche === "finance"
        ? buildFinanceNewsPrompt(brand, recentHeadlines, topCandidates)
        : niche === "jobs"
        ? buildJobsNewsPrompt(brand, recentHeadlines, topCandidates)
        : niche === "football"
        ? buildFootballNewsPrompt(brand, recentHeadlines, topCandidates)
        : `
You are the Executive News Producer & Egyptian Arabic Scriptwriter for the viral short-form news channel "${brand.name}" (${brand.englishName}) covering Egypt & the Middle East.

=== RECENTLY PUBLISHED HEADLINES (DO NOT REPEAT THESE STORIES) ===
${recentHeadlines.length ? recentHeadlines.map((h, i) => `${i + 1}. ${h}`).join("\n") : "(None yet)"}

=== CANDIDATE NEWS ITEMS ===
${JSON.stringify(topCandidates, null, 2)}

=== YOUR TASK ===
1. Pick the SINGLE best, freshest, highest-impact news story about Egypt or the Middle East.
   - EGYPT FIRST (owner's rule). Highest priority, in this order: real price changes in Egypt (petrol and fuel, bread, electricity, food, transport; gold and the dollar only for a big move), Egyptian government decisions that touch daily life (laws, fees, schools, salaries, pensions, transport), Egyptian football (Al Ahly, Zamalek, the national team, the league). Then other important Egypt news, then big Middle East events.
   - TOUCHES PEOPLE DIRECTLY (owner's rule, 2026-12-11): ask "does an ordinary Egyptian's money, work, school, health, travel or day change because of this?". Prefer price changes, salaries and pensions, exams and school dates, jobs people can apply for, fees and fines, deadlines, warnings, holidays, services and big football decisions.
   - AVOID, unless nothing else is usable: officials' visits, meetings, conferences and ceremonies, protocols and partnerships, statistics about a government campaign, factory openings and investments with no effect on people now.
   - NOT NEWS: routine daily price updates. Gold moving less than 50 EGP a gram, the dollar moving a few piasters, "prices today" lists and "prices stable" items are never picked: the channel already has its own daily price videos.
   - EGYPTIAN NEWS ONLY (owner's rule, 2026-12-13): the viewers are Egyptians. A story that happens outside Egypt is picked ONLY if it is a huge regional event Egyptians follow (a war or ceasefire, a big disaster in an Arab country, a Gulf or Arab decision about Egyptian workers, visas, Hajj or Umrah) or if NO Egyptian item is usable. Never an accident, a crime, an explosion, a fire or local news in a foreign country (e.g. a factory blast near Belgrade, a helicopter crash in Somalia): if only such items are left, return skip.
   - Strongly prefer items that have video or image media when quality is similar.
   - REJECT ads, sponsored promos, unverified rumors, graphic gore, hate speech, or anything semantically duplicating RECENTLY PUBLISHED HEADLINES.
   - If ALL candidates are duplicates or unsafe, return { "skip": true, "reason": "..." }.
   - When two stories are similar in impact, prefer the one whose text gives MORE concrete facts.
   - BREAKING ("isBreaking": true, category "عاجل") ONLY if at least one OTHER outlet in the list (a different sourceName) reports the same event. Put the indexes of those other items in "confirmingIndexes". If no other outlet has it, it is not breaking: set isBreaking false, confirmingIndexes [] and pick a normal category.

2. Write a punchy, engaging short-form news script in **light, natural Cairo Egyptian Arabic (عامية مصرية خفيفة ومثقفة)**:
   - THE FIRST LINE IS THE FACT ITSELF (viewers leave in 2 seconds): 5 to 10 words that say the most important fact or number at once, starting with the thing people care about, e.g. "بنزين 92 بقى بـ 24 جنيه ونص." or "امتحانات الإعدادية هتبدأ يوم 16 يناير.". NEVER start with "عرفت إن", a greeting, a question, "قرار جديد", "خبر مهم", the name of a ministry or an official, or any introduction. The next lines give the details.
   - REWRITE, never copy the item's title or its fusha. Speak like an Egyptian telling a friend: "نزل / طلع / زاد" not "انخفض / ينخفض / ارتفع", "النهاردة" not "اليوم", "الدهب" not "الذهب", "حوالي" not "بنحو", "هيبدأ" not "سيبدأ", "عشان" not "بسبب / من أجل", and never "بحلول", "حيث", "قام بـ", "تم", "يذكر أن".
   - STRICTLY FACT-LOCKED (most important rule):
     * Every sentence must restate a fact that is written in the chosen item's title or text. You may only rephrase it in Egyptian Arabic.
     * NEVER add anything that is not written there: no investigations, officials, reactions, reasons, consequences, numbers, places, times, names, background or "expected" next steps.
     * NEVER use filler that sounds like news, e.g. "التحقيقات جارية", "الجهات المختصة بتتابع", "وسط حالة من القلق", "ومتوقع إن", unless the item itself says it.
     * If the item gives only one or two facts, write a SHORT script. Do not stretch it.
   - Length: as long as the facts allow, from about 20 up to 60 Arabic words (the video should stay under about 35 seconds). Fewer facts = fewer words.
   - Break the script into 2 to 5 short spoken lines (each 6–14 words), plus the final CTA line.
   - End with the CTA as its own final line: "${brand.outroCta}"
   - The same fact lock applies to headline, subheadline, tickerText and the social captions: nothing that is not in the item.
   - Before answering, check each line against the item text and delete any line that adds information.

3. Choose ONE category from: "عاجل", "مصر", "الشرق الأوسط", "اقتصاد", "تكنولوجيا", "رياضة", "ترند".
4. "visualKeywords": 2-3 simple English words for a STOCK background video that shows the TYPE of scene, e.g. "rain window storm", "gold jewelry shop", "football stadium night", "oil tanker sea", "money banknotes", "hospital corridor", "fighter jet sky". NEVER a place name, a country, a city skyline, a tower or a landmark (no pyramids, temples, mosques, skyscrapers) or people; never a sound or an abstract idea.
5. HOOK: "hook" is the same first fact in 3 to 7 words, shown very big on screen from the first moment. It STATES the fact, it does not ask and does not tease: e.g. "بنزين 92 بـ 24.5 جنيه" or "امتحانات الإعدادية 16 يناير" or "الأهلي: سامي قمصان مدرب لآخر الموسم". If the story's main fact is a number, the number must be in the hook, in Western digits exactly as in the item ("الدهب نزل 60 جنيه", never just "سعر الدهب بينزل"). Same Egyptian wording as the script, never the item's title copied. Never start it with "عرفت إن". No facts that are not in the item, and NO added describing words that the item does not use (no "مرعبة", "صادم", "خطير", "كارثة", "غامض" unless the item itself says so).
6. ENGAGEMENT QUESTION: "engagementQuestion" is one short question (4 to 10 words, ends with "؟") asking viewers their opinion in the comments, shown on screen before the outro, e.g. "شايف القرار ده في صالحك؟". It asks an opinion; it must not state any new fact.
7. KEY NUMBER: if the story's most important fact is a number written in the item (a price, a percentage, a count, a score, an amount), give it in "keyNumber": {"value": the number exactly as written in the item (Western digits, no commas), "prefix": text before it like "$" or "" , "suffix": unit after it like "جنيه" or "%" or "مليار دولار", "label": what it is in 2 to 6 words}. Never a year, a date or an hour. If there is no such number, "keyNumber": null.
8. PLACE: if the story happens in one specific city, area or country written in the item (in Egypt, the Middle East or North Africa), give "location": {"name": the place in Arabic as written, "lat": latitude, "lon": longitude} (approximate coordinates of that place). Otherwise "location": null.
9. Write tailored social media captions + hashtags in Egyptian Arabic for TikTok, Instagram, Facebook, YouTube Shorts, Threads, and X — do NOT mention the source or any news outlet name.
   - "shortCaption" is a Threads post (owner's rule): write it like an Egyptian telling friends something and asking them, NOT a headline. 1 or 2 short sentences in عامية with the key fact, then one specific question people can answer from their own life, e.g. "بنزين 92 بقى بـ 24.5 جنيه من النهاردة.. هتقلل مشاوير العربية ولا مفيش فرق معاك؟". No "شاركنا رأيك", no hashtags in it.
   - First hashtag "#عرفت_إن", second the most specific topic of the story.
   - "title" is the YouTube title (owner's rule, 2026-12-13): people also find Shorts by SEARCH, so start with the words an Egyptian types in YouTube search, then the fact with its number, in simple Egyptian words: e.g. "سعر تذكرة الأتوبيس في القاهرة بقى 22 جنيه", "مواعيد امتحانات الإعدادية 2027 الترم الأول", "سعر البنزين النهاردة بعد الزيادة الجديدة", "نتيجة ماتش الأهلي والزمالك". Under 70 characters, no hashtags, no emoji, no "عاجل", no clickbait and no question, never the item's title copied.

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "skip": false,
  "selectedIndex": 0,
  "category": "مصر",
  "isBreaking": false,
  "confirmingIndexes": [],
  "hook": "المعلومة نفسها في 3 لـ 7 كلمات",
  "engagementQuestion": "سؤال للتعليقات؟",
  "keyNumber": {"value": 25, "prefix": "", "suffix": "%", "label": "نسبة الزيادة"},
  "location": {"name": "القاهرة", "lat": 30.04, "lon": 31.24},
  "headline": "عنوان قصير وخاطف من 5 لـ 10 كلمات بالكتير",
  "subheadline": "جملة توضيحية قصيرة سطر واحد",
  "tickerText": "شريط أخبار قصير ملخص في جملة واحدة",
  "visualKeywords": "cairo skyline economy egypt",
  "scriptLines": [
    "المعلومة أو الرقم الأهم فوراً.",
    "...",
    "...",
    "${brand.outroCta}"
  ],
  "socialCopy": {
    "title": "عنوان يوتيوب بكلام الناس بيدوروا بيه + الرقم (أقل من 70 حرف)",
    "caption": "كابشن جذاب بالعامية المصرية + سؤال للتفاعل في التعليقات (من غير ذكر المصدر)",
    "shortCaption": "كلام مصري لـ Threads: المعلومة وبعدها سؤال محدد للناس، أقل من 220 حرف",
    "hashtags": ["#عرفت_إن", "#موضوع_الخبر", "#أخبار_مصر"]
  }
}
`.trim();

  const data = await fetchGeminiContent({
    apiKey,
    model,
    label: "Gemini Director",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    },
  });
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = fixAllLetters(JSON.parse(cleaned));

  if (parsed.skip) {
    console.log(`⏭️  Gemini skipped all candidates: ${parsed.reason || "No suitable news"}`);
    return null;
  }

  const chosen = isManual
    ? {
        id: topCandidates[0].id,
        sourceName: topCandidates[0].sourceName,
        sourceType: "manual",
        region: "egypt",
        publishedAt: topCandidates[0].publishedAt,
        title: parsed.headline,
        text: manualNews,
        url: "",
        media: [],
      }
    : shown[parsed.selectedIndex] || shown[0];

  const itemText = `${chosen.title}\n${chosen.text}`;
  if (niche === "football") await editFootballText(apiKey, parsed, itemText);
  let isBreaking = niche === "tech" || niche === "football" || niche === "jobs" ? false : Boolean(parsed.isBreaking) || parsed.category === "عاجل";
  let confirmedBy = [];
  if (isBreaking && !isManual) {
    const pointed = (Array.isArray(parsed.confirmingIndexes) ? parsed.confirmingIndexes : []).map((i) => shown[i]);
    confirmedBy = confirmingSources(chosen, pointed);
    if (confirmedBy.length === 0) confirmedBy = confirmingSources(chosen, candidates);
    if (confirmedBy.length === 0) {
      console.log(`⏭️  Breaking story reported by one channel only (${chosen.sourceName}), not used: "${parsed.headline}"`);
      return { unconfirmedBreakingId: chosen.id };
    }
    console.log(`✅ Breaking story confirmed by: ${chosen.sourceName} + ${confirmedBy.join(", ")}`);
  }
  const keyNumber = checkKeyNumber(parsed.keyNumber, itemText);
  if (parsed.keyNumber && !keyNumber) console.log(`ℹ️  Number card dropped (not found in the item): ${JSON.stringify(parsed.keyNumber)}`);
  const location = niche === "tech" ? null : checkLocation(parsed.location, itemText);
  if (niche !== "tech" && parsed.location && !location) console.log(`ℹ️  Map dropped (place not in the item or outside the map): ${JSON.stringify(parsed.location)}`);
  if (niche === "football" && misleadingGoals(parsed.hook)) parsed.hook = "";
  if (niche === "football" && misleadingGoals(parsed.headline)) parsed.headline = "";
  const hook = checkHook(parsed.hook, itemText);
  if (parsed.hook && !hook) console.log(`ℹ️  Opening text dropped (too long, or a number that is not in the item): ${parsed.hook}`);
  const asQuestion = (q, maxWords) => {
    const t = String(q || "").trim().replace(/[?؟]+$/, "");
    if (!t || t.split(/\s+/).length > maxWords) return "";
    return `${t}؟`;
  };
  const defaultCat = niche === "tech" ? "تكنولوجيا" : "مصر";
  let category = parsed.category || defaultCat;
  if (niche === "jobs" && !brand.categories?.[category]) category = "وظائف حكومية";
  if (niche === "football" && !brand.categories?.[category]) category = chosen.region === "egypt" ? "الدوري المصري" : "كورة عالمية";
  if (!isBreaking && category === "عاجل") category = niche === "tech" ? "ذكاء اصطناعي" : chosen.region === "egypt" ? "مصر" : "الشرق الأوسط";
  const defaultTags = niche === "tech"
    ? [brand.primaryHashtag || "#تكنولوجيا_على_الهادي", "#تكنولوجيا", "#ذكاء_اصطناعي"]
    : niche === "jobs"
    ? [brand.primaryHashtag || "#بوابة_الوظائف", "#وظائف", "#فرص_عمل"]
    : niche === "football"
    ? [brand.primaryHashtag || "#ليك_في_الكورة", "#كورة", "#كرة_القدم"]
    : niche === "finance"
    ? [brand.primaryHashtag || "#استثمار_على_الهادي", "#الاقتصاد", "#فلوسك"]
    : ["#عرفت_إن", "#أخبار_مصر"];

  return {
    sourceItem: chosen,
    category,
    isBreaking,
    confirmedBy,
    hook,
    engagementQuestion: asQuestion(parsed.engagementQuestion, 12),
    keyNumber,
    location,
    jobCard: niche === "jobs" ? checkJobCard(parsed.jobCard && { ...parsed.jobCard, apply: dropInventedContacts(parsed.jobCard.apply, itemText, true) }, itemText) : null,
    headline: parsed.headline || chosen.title,
    subheadline: parsed.subheadline || "",
    tickerText: parsed.tickerText || parsed.headline || chosen.title,
    visualKeywords: parsed.visualKeywords || (niche === "tech" ? "futuristic microchip neon technology" : "middle east breaking news city"),
    // No phone numbers in the voice-over (owner 2026-12-20).
    scriptLines: ((lines) => (niche === "jobs" ? endJobScript(lines, brand.outroCta) : lines))(
      (Array.isArray(parsed.scriptLines) ? parsed.scriptLines.filter(Boolean) : [])
        .map((l, i) => (i === 0 ? stripOpener(l) : l))
        .map((l) => dropInventedContacts(l, "", true))
        .filter(Boolean)
    ),
    socialCopy: (() => {
      const sc = cleanSocialCopy(parsed.socialCopy, parsed.headline || chosen.title, defaultTags);
      if (niche === "jobs") {
        const tags = checkJobHashtags(sc.hashtags, itemText, brand.primaryHashtag || "#بوابة_الوظائف");
        sc.hashtags = tags.length >= 2 ? tags : defaultTags;
        sc.caption = tidyJobCaption(dropInventedContacts(sc.caption, itemText));
        sc.shortCaption = dropInventedContacts(sc.shortCaption, itemText) || sc.caption.split("\n")[0];
      }
      return sc;
    })(),
  };
}
