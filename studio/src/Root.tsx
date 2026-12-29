import React from "react";
import { Composition, Still } from "remotion";
import { NewsReel } from "./NewsReel";
import { SegmentReel } from "./SegmentReel";
import { NewsCover, SegmentCover } from "./Cover";
import { TechLongForm, TechLongFormCover } from "./LongFormVideo";
import { NewsLongForm, NewsLongFormCover } from "./NewsLongForm";
import { StoryReel } from "./StoryReel";
import { TahyeesReel } from "./tahyees/TahyeesReel";
import { TahyeesCast, TahyeesLogo, TahyeesPost, TahyeesStory } from "./tahyees/TahyeesPost";
import { tahyeesPostDefaults, tahyeesReelDefaults } from "./tahyees/defaults";
import { MemePost, MemeReel, MemeStory, memePostDefaults, memeReelDefaults } from "./tahyees/Memes";
import type { StoryReelProps, NewsReelProps, SegmentReelProps, LongFormVideoProps, NewsLongFormProps } from "./types";

const defaultProps: NewsReelProps = {
  brandName: "عرفت إن؟",
  tagline: "أخبار مصر والشرق الأوسط في السريع",
  outroCta: "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
  category: "عاجل",
  categoryBg: "#E63946",
  categoryFg: "#FFFFFF",
  isBreaking: true,
  headline: "عرفت إن؟ أخبار مصر والشرق الأوسط في السريع",
  subheadline: "تغطية فورية لأهم الأحداث بالعامية المصرية الخفيفة",
  tickerText: "تابع أهم أخبار مصر والشرق الأوسط لحظة بلحظة على عرفت إن؟",
  sourceName: "تحرير عرفت إن؟",
  dateLabel: "اليوم",
  mediaMode: "kinetic",
  videoFile: null,
  imageFiles: [],
  voiceoverFile: null,
  newsBedFile: null,
  introStingFile: null,
  whooshFile: null,
  popFile: null,
  outroStingFile: null,
  captions: [
    { text: "عرفت إن الأخبار المهمة", startSec: 0.2, endSec: 2.2 },
    { text: "تقدر تعرفها في ثواني", startSec: 2.2, endSec: 4.5 },
  ],
  durationInFrames: 300,
  outroFrames: 72,
};

const segmentDefaults: SegmentReelProps = {
  brandName: "عرفت إن؟",
  tagline: "أخبار مصر والشرق الأوسط في السريع",
  outroCta: "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
  segmentLabel: "أسعار النهاردة",
  title: "سعر الدهب والدولار النهاردة",
  note: "أسعار عالمية محسوبة بالجنيه",
  dateLabel: "اليوم",
  rows: [
    { kind: "price", label: "الدولار", value: 53.92, decimals: 2, suffix: "جنيه", delta: 0.15, deltaLabel: "▲ +0.15", startSec: 2 },
    { kind: "price", label: "جرام دهب عيار 21", value: 5757, decimals: 0, suffix: "جنيه", delta: -20, deltaLabel: "▼ -20", startSec: 4 },
  ],
  voiceoverFile: null,
  newsBedFile: null,
  introStingFile: null,
  whooshFile: null,
  popFile: null,
  outroStingFile: null,
  captions: [],
  durationInFrames: 300,
  outroFrames: 72,
};

const storyDefaults: StoryReelProps = {
  brandName: "غريبة بس حقيقية",
  brandLogo: "brands/ghariba-bs-haqiqia-logo.jpg",
  segmentLabel: "ماذا يحدث لو؟",
  title: "لو الأرض وقفت فجأة؟",
  accent: "#FF9F1C",
  onAccent: "#0B0719",
  outroShort: "تابعنا… اللي جاي أغرب",
  scenes: [{ startSec: 0, endSec: 8, media: null }],
  words: [],
  voiceoverFile: null,
  newsBedFile: null,
  durationInFrames: 300,
  outroFrames: 72,
};

const clampFrames = (n: unknown) => Math.max(180, Math.min(5400, Number(n) || 300));
const clampLongFrames = (n: unknown) => Math.max(300, Math.min(36000, Number(n) || 9000));

const longNewsDefaults: NewsLongFormProps = {
  brandName: "عرفت إن؟",
  outroCta: "عشان تبقى أول واحد يعرف… تابع عرفت إن؟",
  episodeBadge: "الحكاية كاملة",
  hook: "إيه اللي حصل؟",
  subtitle: "الخبر من أوله لآخره",
  dateLabel: "اليوم",
  images: [],
  imageCredit: "",
  chapters: [{ id: "ch1", chapterTitle: "إيه اللي حصل؟", heading: "الخبر من أوله", bullets: ["أول معلومة"], startSec: 0, endSec: 10 }],
  captions: [],
  voiceoverFile: null,
  newsBedFile: null,
  whooshFile: null,
  durationInFrames: 450,
  outroFrames: 150,
};

const longFormDefaults: LongFormVideoProps = {
  brandName: "تكنولوجيا على الهادي",
  brandLogo: "brands/tech-3alhady-logo.jpg",
  tagline: "أخبار التكنولوجيا والـ AI ببساطة",
  outroCta: "لو عجبك الشرح.. اشترك في تكنولوجيا على الهادي وسيب لنا في الكومنتات تحب نشرح إيه الحلقة الجاية!",
  episodeBadge: "شرح عميق على الهادي",
  toolName: "NotebookLM",
  toolUrl: "https://notebooklm.google.com",
  title: "إزاي تحول أي كتاب أو PDF لبودكاست عربي وملخصات ذكية مجاناً؟",
  thumbnailHook: "الأداة دي هتوفرلك ساعات مذاكرة!",
  subtitle: "دليل كامل لأداة Google NotebookLM المجانية خطوة بخطوة",
  dateLabel: "اليوم",
  siteScreenshotFile: null,
  chapters: [
    {
      id: "ch1",
      layout: "overview",
      chapterTitle: "إيه هي الأداة؟",
      heading: "يعني إيه NotebookLM وليه عامل ضجة؟",
      summary: "مساعد بحثي مجاني من جوجل بيشتغل على ملفاتك إنت بس من غير ما يألف معلومات.",
      startSec: 0,
      endSec: 65,
      bullets: [
        "بترفع له PDF أو لينك يوتيوب أو مستندات وورد",
        "بيرد عليك من مصادرك بس وبيطلعلك رقم الصفحة",
        "مجاني بالكامل بحساب جوجل العادي",
        "بيدعم العربي بشكل ممتاز في التلخيص والأسئلة",
      ],
    },
    {
      id: "ch2",
      layout: "showcase",
      chapterTitle: "جولة في الواجهة",
      heading: "نظرة سريعة جوه NotebookLM",
      summary: "واجهة بسيطة مقسمة لـ 3 أجزاء: المصادر، الشات، والـ Studio.",
      startSec: 65,
      endSec: 135,
      bullets: [
        "قسم المصادر يقبل لحد 50 ملف في النوتبوك الواحد",
        "الشات بيديك استشهادات دقيقة قابلة للضغط",
        "قسم Studio بيحول ملفاتك لبودكاست وخرائط ذهنية",
      ],
    },
    {
      id: "ch3",
      layout: "steps",
      chapterTitle: "الاستخدام عملي",
      heading: "4 خطوات تبدأ بيهم في دقيقتين",
      summary: "من أول فتح الموقع لحد ما تطلع أول ملخص وبودكاست صوتي.",
      startSec: 135,
      endSec: 210,
      bullets: [
        "افتح notebooklm.google.com وسجل بحساب جوجل",
        "اضغط Create New وارفع ملفاتك أو لينكات اليوتيوب",
        "اسأله يعملك ملخص نقط أو أسئلة امتحان على الملف",
        "اضغط Audio Overview عشان يعملك حلقة بودكاست مسموعة",
      ],
    },
    {
      id: "ch4",
      layout: "proscons",
      chapterTitle: "المميزات والعيوب",
      heading: "اللي عجبنا واللي لسه محتاج تطور",
      summary: "مقارنة صريحة قبل ما تعتمد عليها في شغلك أو مذاكرتك.",
      startSec: 210,
      endSec: 280,
      pros: [
        "نسبة الهلوسة شبه معدومة لأنه مقيد بمصادرك",
        "الخطة المجانية سخية جداً مقارنة بأدوات تانية",
        "ميزة البودكاست الصوتي بتسهل المذاكرة في المواصلات",
      ],
      cons: [
        "محتاج إنترنت دايماً ومفيش وضع أوفلاين",
        "ما يقدرش يقرأ ملفات PDF مصورة ضعيفة الجودة بسهولة",
        "مفيش تعديل مباشر جوه ملفاتك الأصلية",
      ],
    },
    {
      id: "ch5",
      layout: "verdict",
      chapterTitle: "الخلاصة",
      heading: "هل فعلاً تستاهل تستخدمها؟",
      summary: "لو طالب، باحث، أو بتتعامل مع ملفات طويلة كل يوم — الأداة دي هتفرق معاك جداً.",
      startSec: 280,
      endSec: 340,
      verdictBadge: "تقييم على الهادي: 9.5 / 10 — أنصح بيها بشدة",
      bullets: [
        "مثالية لطلبة الجامعات وتلخيص المحاضرات",
        "ممتازة لصناع المحتوى في البحث والتحضير",
        "مجانية وآمنة ومدعومة من جوجل مباشرة",
      ],
    },
  ],
  voiceoverFile: null,
  newsBedFile: null,
  introStingFile: null,
  whooshFile: null,
  outroStingFile: null,
  captions: [
    { text: "لو بتضيع ساعات في قراية ملفات طويلة فالأداة دي ليك", startSec: 1, endSec: 5 },
  ],
  durationInFrames: 10500,
  outroFrames: 150,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EreftEnSegment"
        component={SegmentReel}
        durationInFrames={segmentDefaults.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={segmentDefaults}
        calculateMetadata={({ props }) => ({
          durationInFrames: clampFrames(props.durationInFrames),
          fps: 30,
          width: 1080,
          height: 1920,
        })}
      />
      <Composition
        id="StoryReel"
        component={StoryReel}
        durationInFrames={storyDefaults.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={storyDefaults}
        calculateMetadata={({ props }) => ({ durationInFrames: clampFrames(props.durationInFrames) })}
      />
      <Composition
        id="EreftEnNewsReel"
        component={NewsReel}
        durationInFrames={defaultProps.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultProps}
        calculateMetadata={({ props }) => {
          // Up to 3 minutes: the voice is never cut.
          const frames = Math.max(180, Math.min(5400, Number(props.durationInFrames) || 300));
          return {
            durationInFrames: frames,
            fps: 30,
            width: 1080,
            height: 1920,
          };
        }}
      />
      <Still
        id="EreftEnNewsCover"
        component={NewsCover}
        width={1080}
        height={1920}
        defaultProps={defaultProps}
      />
      <Still
        id="EreftEnSegmentCover"
        component={SegmentCover}
        width={1080}
        height={1920}
        defaultProps={segmentDefaults}
      />
      <Composition
        id="TechLongForm"
        component={TechLongForm}
        durationInFrames={longFormDefaults.durationInFrames}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={longFormDefaults}
        calculateMetadata={({ props }) => ({
          durationInFrames: clampLongFrames(props.durationInFrames),
          fps: 30,
          width: 1920,
          height: 1080,
        })}
      />
      <Still
        id="TechLongFormCover"
        component={TechLongFormCover}
        width={1920}
        height={1080}
        defaultProps={longFormDefaults}
      />
      <Composition
        id="EreftEnLongNews"
        component={NewsLongForm}
        durationInFrames={longNewsDefaults.durationInFrames}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={longNewsDefaults}
        calculateMetadata={({ props }) => ({ durationInFrames: Math.max(60, Math.round(props.durationInFrames)) })}
      />
      <Still id="EreftEnLongNewsCover" component={NewsLongFormCover} width={1920} height={1080} defaultProps={longNewsDefaults} />
      <Composition
        id="TahyeesReel"
        component={TahyeesReel}
        durationInFrames={tahyeesReelDefaults.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={tahyeesReelDefaults}
        calculateMetadata={({ props }) => ({ durationInFrames: clampFrames(props.durationInFrames) })}
      />
      <Composition
        id="MemeReel"
        component={MemeReel}
        durationInFrames={memeReelDefaults.durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={memeReelDefaults}
        calculateMetadata={({ props }) => ({ durationInFrames: clampFrames(props.durationInFrames) })}
      />
      <Still id="MemePost" component={MemePost} width={1080} height={1350} defaultProps={memePostDefaults} />
      <Still id="MemeStory" component={MemeStory} width={1080} height={1920} defaultProps={memePostDefaults} />
      <Still id="TahyeesPost" component={TahyeesPost} width={1080} height={1350} defaultProps={tahyeesPostDefaults} />
      <Still id="TahyeesStory" component={TahyeesStory} width={1080} height={1920} defaultProps={tahyeesPostDefaults} />
      <Still id="TahyeesLogo" component={TahyeesLogo} width={1080} height={1080} />
      <Still id="TahyeesCast" component={TahyeesCast} width={1900} height={1040} />
    </>
  );
};
