export interface CaptionCue {
  text: string;
  startSec: number;
  endSec: number;
}

export interface KeyNumber {
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
  label: string;
}

export interface StoryLocation {
  name: string;
  lat: number;
  lon: number;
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
  mediaMode: "video" | "stock-video" | "image" | "kinetic";
  videoFile: string | null;
  imageFiles: string[];
  /** Per picture: "cover" fills the screen, "frame" shows a wide picture whole in a frame. */
  imageFits?: ("cover" | "frame")[];
  /** Per picture: width / height. */
  imageRatios?: number[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  introStingFile: string | null;
  captions: CaptionCue[];
  /** Big bold question shown in the first 2 seconds, before the headline. */
  hook?: string;
  /** Question to the viewers, shown before the outro. */
  engagementQuestion?: string;
  /** Main number of the story, counted up on screen. */
  keyNumber?: KeyNumber | null;
  /** Where the story happens: small map with a pulsing pin. */
  location?: StoryLocation | null;
  /** Where a stock background came from (not shown on screen). */
  mediaCredit?: string;
  durationInFrames: number;
  outroFrames: number;
}

/** One line of a daily segment (prices, league results, top 5). */
export interface SegmentRow {
  kind: "price" | "match" | "headline";
  /** When this row appears (seconds from the start). */
  startSec: number;
  // price
  label?: string;
  value?: number;
  decimals?: number;
  suffix?: string;
  // match
  home?: string;
  away?: string;
  homeScore?: number;
  awayScore?: number;
  // headline
  rank?: number;
  text?: string;
}

export interface SegmentReelProps {
  brandName: string;
  tagline: string;
  outroCta: string;
  segmentLabel: string;
  title: string;
  note: string;
  dateLabel: string;
  /** Crawling text at the bottom (headlines, results or the price note). */
  tickerText?: string;
  rows: SegmentRow[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  introStingFile: string | null;
  captions: CaptionCue[];
  durationInFrames: number;
  outroFrames: number;
}
