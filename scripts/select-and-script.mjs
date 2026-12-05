import path from "node:path";
import { ROOT, readJson } from "./lib/env.mjs";

/**
 * Uses Gemini to:
 *  1. Deduplicate semantically against recentHeadlines
 *  2. Apply Safety & Quality Gate (no ads, spam, rumors, graphic violence)
 *  3. Pick the single most engaging Egypt / Middle East news item
 *  4. Write a fact-locked 25–40s Cairo Egyptian Arabic script starting with "عرفت إن..."
 *  5. Generate headline, category, visual search keywords, and social copy for all platforms
 */
export async function selectAndScriptNews(candidates, recentHeadlines = [], manualNews = "") {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env or GitHub Secrets.");
  }

  const brand = readJson(path.join(ROOT, "config", "brand.json"));
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const isManual = Boolean(manualNews && manualNews.trim());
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
    : candidates.slice(0, 20).map((item, idx) => ({
        index: idx,
        id: item.id,
        sourceName: item.sourceName,
        sourceType: item.sourceType,
        region: item.region,
        publishedAt: item.publishedAt,
        title: item.title,
        text: item.text.slice(0, 650),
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
   - Prefer stories with strong relevance to Egyptian/Arab viewers (economy, major decisions, breaking regional events, tech, trending news, sports).
   - Strongly prefer items that have video or image media when quality is similar.
   - REJECT ads, sponsored promos, unverified rumors, graphic gore, hate speech, or anything semantically duplicating RECENTLY PUBLISHED HEADLINES.
   - If ALL candidates are duplicates or unsafe, return { "skip": true, "reason": "..." }.
   - When two stories are similar in impact, prefer the one whose text gives MORE concrete facts.

2. Write a punchy, engaging short-form news script in **light, natural Cairo Egyptian Arabic (عامية مصرية خفيفة ومثقفة)**:
   - MUST start naturally with a hook like "عرفت إن..." (e.g. "عرفت إن البنك المركزي النهاردة..." or "عرفت إن فيه قرار جديد...").
   - STRICTLY FACT-LOCKED (most important rule):
     * Every sentence must restate a fact that is written in the chosen item's title or text. You may only rephrase it in Egyptian Arabic.
     * NEVER add anything that is not written there: no investigations, officials, reactions, reasons, consequences, numbers, places, times, names, background or "expected" next steps.
     * NEVER use filler that sounds like news, e.g. "التحقيقات جارية", "الجهات المختصة بتتابع", "وسط حالة من القلق", "ومتوقع إن", unless the item itself says it.
     * If the item gives only one or two facts, write a SHORT script. Do not stretch it.
   - Length: as long as the facts allow, from about 20 up to 85 Arabic words. Fewer facts = fewer words.
   - Break the script into 2 to 6 short spoken lines (each 6–16 words), plus the final CTA line.
   - End with the CTA as its own final line: "${brand.outroCta}"
   - The same fact lock applies to headline, subheadline, tickerText and the social captions: nothing that is not in the item.
   - Before answering, check each line against the item text and delete any line that adds information.

3. Choose ONE category from: "عاجل", "مصر", "الشرق الأوسط", "اقتصاد", "تكنولوجيا", "رياضة", "ترند".
4. Provide 2-3 clean English visual keywords (for stock photo fallback if the item has no media).
5. Write tailored social media captions + hashtags in Egyptian Arabic for TikTok, Instagram, Facebook, YouTube Shorts, Threads, and X — do NOT mention the source or any news outlet name.

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "skip": false,
  "selectedIndex": 0,
  "category": "مصر",
  "isBreaking": false,
  "headline": "عنوان قصير وخاطف من 5 لـ 10 كلمات بالكتير",
  "subheadline": "جملة توضيحية قصيرة سطر واحد",
  "tickerText": "شريط أخبار قصير ملخص في جملة واحدة",
  "visualKeywords": "cairo skyline economy egypt",
  "scriptLines": [
    "عرفت إن ...",
    "...",
    "...",
    "${brand.outroCta}"
  ],
  "socialCopy": {
    "title": "عنوان مناسب ليوتيوب وتيك توك (أقل من 85 حرف)",
    "caption": "كابشن جذاب بالعامية المصرية + سؤال للتفاعل في التعليقات (من غير ذكر المصدر)",
    "shortCaption": "نسخة مختصرة أقل من 220 حرف لـ X و Threads (من غير ذكر المصدر)",
    "hashtags": ["#عرفت_إن", "#أخبار_مصر", "#الشرق_الأوسط", "#عاجل"]
  }
}
`.trim();

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini Director API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleaned);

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
    : candidates[parsed.selectedIndex] || candidates[0];

  return {
    sourceItem: chosen,
    category: parsed.category || "مصر",
    isBreaking: Boolean(parsed.isBreaking),
    headline: parsed.headline || chosen.title,
    subheadline: parsed.subheadline || "",
    tickerText: parsed.tickerText || parsed.headline || chosen.title,
    visualKeywords: parsed.visualKeywords || "middle east breaking news city",
    scriptLines: Array.isArray(parsed.scriptLines) ? parsed.scriptLines.filter(Boolean) : [],
    socialCopy: parsed.socialCopy || {
      title: parsed.headline,
      caption: parsed.headline,
      shortCaption: parsed.headline,
      hashtags: ["#عرفت_إن", "#أخبار_مصر", "#الشرق_الأوسط"],
    },
  };
}
