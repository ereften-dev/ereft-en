import path from "node:path";
import { ROOT, readJson, fetchGeminiContent } from "./lib/env.mjs";

/**
 * Uses Gemini to:
 *  1. Deduplicate semantically against recentHeadlines
 *  2. Apply Safety & Quality Gate (no ads, spam, rumors, graphic violence)
 *  3. Pick the single most engaging Egypt / Middle East news item
 *  4. Write a fact-locked 25–40s Cairo Egyptian Arabic script that opens with the fact itself (owner 2026-12-11)
 *  5. Generate headline, category, visual search keywords, and social copy for all platforms
 */
const MAX_CANDIDATES = 30;

/**
 * Owner 2026-12-06: Egypt first. Up to 30 news go to Gemini, newest first,
 * with at least 18 places kept for Egyptian channels when they have news.
 */
export function pickCandidates(candidates) {
  const egypt = candidates.filter((c) => c.region === "egypt");
  const other = candidates.filter((c) => c.region !== "egypt");
  const chosen = [...egypt.slice(0, 18), ...other.slice(0, MAX_CANDIDATES - Math.min(18, egypt.length))];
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
export function cleanSocialCopy(raw, headline) {
  const sc = raw && typeof raw === "object" ? raw : {};
  const pick = (re) => {
    const key = Object.keys(sc).find((k) => re.test(k) && typeof sc[k] === "string" && sc[k].trim());
    return key ? sc[key].trim() : "";
  };
  const shortCaption = String(sc.shortCaption || "").trim() || pick(/short/i);
  const caption = String(sc.caption || "").trim() || pick(/^(?!short)c\w*p\w*tion$|^(?!short).*cap/i) || shortCaption || headline;
  const hashtags = Array.isArray(sc.hashtags) && sc.hashtags.length ? sc.hashtags : ["#عرفت_إن", "#أخبار_مصر"];
  return {
    title: String(sc.title || "").trim() || headline,
    caption,
    shortCaption: shortCaption || caption.slice(0, 220),
    hashtags,
  };
}

export async function selectAndScriptNews(candidates, recentHeadlines = [], manualNews = "", excludeIds = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");
  }

  const brand = readJson(path.join(ROOT, "config", "brand.json"));
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const isManual = Boolean(manualNews && manualNews.trim());
  if (excludeIds.length) candidates = candidates.filter((c) => !excludeIds.includes(c.id));
  const shown = isManual ? [] : pickCandidates(candidates);
  const topCandidates = isManual
    ? [
        {
          index: 0,
          id: `manual:${Date.now()}`,
          sourceName: "تحرير عرفت إن؟",
          sourceType: "manual",
          region: "egypt",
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
        text: item.text.slice(0, 500),
        hasVideo: item.media.some((m) => m.type === "video" || m.type === "youtube-video"),
        hasImage: item.media.some((m) => m.type === "image"),
      }));

  if (topCandidates.length === 0) {
    return null;
  }

  const prompt = `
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
  let isBreaking = Boolean(parsed.isBreaking) || parsed.category === "عاجل";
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
  const location = checkLocation(parsed.location, itemText);
  if (parsed.location && !location) console.log(`ℹ️  Map dropped (place not in the item or outside the map): ${JSON.stringify(parsed.location)}`);
  const hook = checkHook(parsed.hook, itemText);
  if (parsed.hook && !hook) console.log(`ℹ️  Opening text dropped (too long, or a number that is not in the item): ${parsed.hook}`);
  const asQuestion = (q, maxWords) => {
    const t = String(q || "").trim().replace(/[?؟]+$/, "");
    if (!t || t.split(/\s+/).length > maxWords) return "";
    return `${t}؟`;
  };
  let category = parsed.category || "مصر";
  if (!isBreaking && category === "عاجل") category = chosen.region === "egypt" ? "مصر" : "الشرق الأوسط";

  return {
    sourceItem: chosen,
    category,
    isBreaking,
    confirmedBy,
    hook,
    engagementQuestion: asQuestion(parsed.engagementQuestion, 12),
    keyNumber,
    location,
    headline: parsed.headline || chosen.title,
    subheadline: parsed.subheadline || "",
    tickerText: parsed.tickerText || parsed.headline || chosen.title,
    visualKeywords: parsed.visualKeywords || "middle east breaking news city",
    scriptLines: (Array.isArray(parsed.scriptLines) ? parsed.scriptLines.filter(Boolean) : []).map((l, i) => (i === 0 ? stripOpener(l) : l)),
    socialCopy: cleanSocialCopy(parsed.socialCopy, parsed.headline || chosen.title),
  };
}
