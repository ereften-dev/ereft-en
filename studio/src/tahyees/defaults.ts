import type { TahyeesPostProps, TahyeesReelProps } from "./types";

const brand = { brandName: "تهييس دوت كوم", accent: "#19B5C9", onAccent: "#FFFFFF", soft: "#D9F4F7" };

export const tahyeesReelDefaults: TahyeesReelProps = {
  ...brand, format: "stage", set: "home", segmentLabel: "هايص وهيصة", title: "مين أكل آخر حتة؟", titleEmoji: "🍕", outroShort: "تهييسة جديدة كل يوم",
  lines: [{ who: "hayes", text: "مين أكل آخر حتة؟", startSec: 0, endSec: 2, words: [] }],
  voiceoverFile: null, bedFile: null, durationInFrames: 180, outroFrames: 66,
};

export const tahyeesPostDefaults: TahyeesPostProps = { ...brand, layout: "question", segmentLabel: "سؤال مستفز", headline: "الشاي بلبن ولا اللبن بشاي؟", sub: "", emoji: "☕" };
