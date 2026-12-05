import React from "react";
import { Composition } from "remotion";
import { NewsReel } from "./NewsReel";
import type { NewsReelProps } from "./types";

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
  captions: [
    { text: "عرفت إن الأخبار المهمة", startSec: 0.2, endSec: 2.2 },
    { text: "تقدر تعرفها في ثواني", startSec: 2.2, endSec: 4.5 },
  ],
  durationInFrames: 300,
  outroFrames: 72,
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="EreftEnNewsReel"
      component={NewsReel}
      durationInFrames={defaultProps.durationInFrames}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => {
        const frames = Math.max(180, Math.min(2100, Number(props.durationInFrames) || 300));
        return {
          durationInFrames: frames,
          fps: 30,
          width: 1080,
          height: 1920,
        };
      }}
    />
  );
};
