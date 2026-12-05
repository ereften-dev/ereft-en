# عرفت إن؟ (`ereft-en`) — مصنع أخبار مصر والشرق الأوسط الأوتوماتيكي 📰🎬

سيستم أوتوماتيكي بالكامل شغال **100% على GitHub Actions** (صفر استهلاك لجهازك أو لأي VPS) لسحب أخبار **مصر والشرق الأوسط** من القنوات الإخبارية (فيديو / صور / نص)، وإعادة صياغتها بالعامية المصرية الخفيفة مع فويس أوفر **Gemini TTS**، وريندر فيديو مقاس `9:16` بتمبيليت **عرفت إن؟** الموحد عبر **Remotion**، والنشر الأوتوماتيك على السوشيال ميديا عن طريق **Postiz**.

---

## التشغيل على GitHub Actions (3 خطوات بس)

### 1. ارفع الفولدر على GitHub Repo جديد
اعمل Repo جديد على GitHub (مثلاً `ereft-en`) وارفع عليه محتويات الفولدر ده.

### 2. أضف الـ Secrets في إعدادات الـ Repo
ادخل على: `Settings` ← `Secrets and variables` ← `Actions` ← `New repository secret`:

| Secret Name | مطلوب؟ | الوصف |
|---|---|---|
| `GEMINI_API_KEY` | **إجباري** | مفتاح Google AI Studio المجاني (لاختيار الخبر + السكريبت المصري + الفويس أوفر) |
| `POSTIZ_URL` | للنشر التلقائي | رابط Postiz بتاعك (مثل `https://social.yourdomain.com`) |
| `POSTIZ_API_KEY` | للنشر التلقائي | مفتاح API من إعدادات Postiz |
| `PEXELS_API_KEY` | اختياري | لصور خلفية مجانية تلقائية للأخبار النصية اللي من غير صور |
| `APIFY_TOKEN` | اختياري | فقط لو هتسحب من صفحات Facebook أو X عبر Apify |

> **مهم جداً لو بتستخدم نفس Postiz بتاع مشروعك التاني:**
> أضف Variable في `Variables` باسم `POSTIZ_ALLOWED_INTEGRATION_IDS` وحط فيه IDs قنوات **عرفت إن؟** بس (مفصولة بفاصلة)، عشان السيستم ما ينشرش أبداً على حسابات the owner's other business بالغلط!

### 3. التشغيل التلقائي أو اليدوي
- **أوتوماتيك:** شغال تلقائياً كل **3 ساعات** (`0 */3 * * *`) — تقدر تعدل الجدول من `.github/workflows/news-factory.yml`.
- **تشغيل يدوي:** ادخل على تبويب **Actions** ← **عرفت إن؟ — Autonomous News Video Factory** ← **Run workflow** (وتقدر تكتب أي خبر يدوي في `manual_news` أو تسيبه فاضي يسحب أوتوماتيك، وتختار `draft` لأول تجربة قبل `now`).

---

## تعديل القنوات الإخبارية (`config/sources.json`)
تقدر تضيف أو توقف أي مصدر بتغيير `"enabled": true / false`:
- **Telegram (`type: "telegram"`):** حط `handle` القناة العامة فقط (شغال مجاناً للنص والصور والفيديو).
- **مواقع أخبار / RSSHub (`type: "rss"`):** حط رابط الـ RSS (شغال للمواقع الإخبارية وكمان لأي صفحة Facebook أو X مربوطة بـ RSSHub).
- **YouTube (`type: "youtube"`):** حط `channelId` (اللي بيبدأ بـ `UC...`) — السيستم بيسحب اللقطة تلقائياً بـ `yt-dlp`.
- **Facebook / X عبر Apify (`type: "apify-facebook"` / `"apify-x"`):** حط `APIFY_TOKEN` وفعّل المصدر.

---

## هيكل المشروع
- `config/brand.json` — هوية **عرفت إن؟** والألوان والخط والأصوات.
- `config/sources.json` — قائمة القنوات الإخبارية.
- `config/postiz-routing.json` — توزيع النشر على المنصات (`9:16`).
- `scripts/` — محركات السحب، الفلترة والسكريبت، الفويس أوفر، تجهيز الميديا، الريندر، والنشر.
- `studio/` — مشروع Remotion وتمبيليت الأخبار الموحد (`NewsReel.tsx`).
- `state/seen-news.json` — سجل الأخبار المنشورة لمنع التكرار تماماً.
