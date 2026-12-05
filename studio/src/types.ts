export interface CaptionCue {
  text: string;
  startSec: number;
  endSec: number;
}

export interface NewsReelProps {
  brandName: string;
  tagline: string;
  outroCta: string;
  category: string;
  categoryBg: string;
  categoryFg: string;
  isBreaking: boolean;
  headline: string;
  subheadline: string;
  tickerText: string;
  sourceName: string;
  dateLabel: string;
  mediaMode: "video" | "image" | "kinetic";
  videoFile: string | null;
  imageFiles: string[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  introStingFile: string | null;
  captions: CaptionCue[];
  durationInFrames: number;
  outroFrames: number;
}
