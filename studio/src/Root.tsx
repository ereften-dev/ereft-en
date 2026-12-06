import React from "react";
import { Composition, Still } from "remotion";
import { NewsReel } from "./NewsReel";
import { SegmentReel } from "./SegmentReel";
import { NewsCover, SegmentCover } from "./Cover";
import type { NewsReelProps, SegmentReelProps } from "./types";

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

const clampFrames = (n: unknown) => Math.max(180, Math.min(5400, Number(n) || 300));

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
    </>
  );
};
