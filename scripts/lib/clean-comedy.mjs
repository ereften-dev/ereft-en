/**
 * What «تهييس دوت كوم» never jokes about (owner 2026-12-24): politics, religion, illness, real people.
 * Also: sex, drugs, violence, body shaming, regions or nationalities, phone numbers and links.
 * Checked in code after the model's own check; a hit throws the joke away.
 */
const WORDS = {
  religion: "الله والله ربنا رب يارب النبي نبي محمد عيسى موسى الرسول قرآن القران إنجيل توراة مسجد جامع كنيسة شيخ قسيس صلاة يصلي بيصلي صلي صوم صيام رمضان حج عمرة حرام حلال دعاء ادعي إمام جنة جهنم الجنة النار ملاك شيطان إبليس جن عفريت مسلم مسيحي يهودي إسلام مسيحية صليب حجاب محجبة نقاب فتوى آمين",
  politics: "سياسة رئيس الرئيس حكومة وزير الوزير وزارة برلمان انتخابات انتخاب مرشح حزب ثورة مظاهرة جيش الجيش شرطة الشرطة ظابط ضابط عسكري مخابرات دستور نظام_الحكم إسرائيل فلسطين غزة حرب الحرب إرهاب إرهابي معارضة سجن السجن معتقل",
  illness: "سرطان مرض مريض مرضى مستشفى إيدز كورونا سكر_الدم اكتئاب مكتئب انتحار انتحر ينتحر جلطة شلل مشلول إعاقة معاق متخلف توحد منغولي زهايمر صرع مجنون مجنونة عبيط وفاة جنازة عزاء ميت مات موت الموت المرحوم",
  adult: "سكس جنس جنسي عريان عريانة مثير بورن خمرة خمور بيرة ويسكي حشيش مخدرات بانجو سكران سيجارة سجاير شيشة ارجيلة معسل تحرش اغتصاب قتل يقتل دبح مسدس سلاح",
  insults: "حمار حمارة كلب كلبة زبالة قذر وسخ غبي غبية أهبل هبلة تخين تخينة تخان بدينة قزم أقرع عانس مطلقة صعيدي صعايدة فلاح فلاحين زنجي",
  brand: "بيبسي كوكاكولا كولا سبرايت نسكافيه نستله شيبسي ماكدونالدز كنتاكي ايفون سامسونج فودافون اورنج اتصالات اوبر امازون نتفليكس الاهلي الزمالك",
};
const norm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
const LIST = new Map(Object.entries(WORDS).flatMap(([topic, w]) => w.split(" ").map((x) => [norm(x.replace(/_/g, " ")), topic])));
// Everyday words that only look like the ones above.
const FINE = new Set(["نبيع", "موتور", "جامعه", "لجنه", "عمره", "النار"].map(norm));

/** First forbidden word of a text, or "". */
export const forbiddenIn = (text) => hits(text)[0] || "";
/** Every forbidden topic a text touches (used on headlines, where a dog is only a dog). */
export const forbiddenTopics = (text) => [...new Set(hits(text).map((h) => h.split(":")[0]))];

function hits(text) {
  const found = [];
  for (const raw of norm(text).split(/[^\p{L}]+/u)) {
    if (!raw || FINE.has(raw)) continue;
    const forms = [raw, raw.replace(/^[وفبلك](?=\p{L}{3})/u, ""), raw.replace(/^[وف]?(ال|بال|لل)(?=\p{L}{3})/u, "")];
    for (const f of forms) if (LIST.has(f)) { found.push(`${LIST.get(f)}: ${raw}`); break; }
  }
  if (/https?:|www\.|\.com|(?:\+?\d[\s-]?){8,}/i.test(text)) found.push("link or phone number");
  return found;
}
