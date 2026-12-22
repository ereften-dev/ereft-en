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

/** Facts of a job opening, shown as a notice card in the jobs brand ("" = not in the announcement). */
export interface JobCard {
  employer: string;
  position: string;
  count: string;
  qualification: string;
  place: string;
  deadline: string;
  apply: string;
}

export type NewsReelProps = {
  brandName: string;
  brandStyle?: string;
  jobCard?: JobCard | null;
  brandMark?: string;
  brandLogo?: string;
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
  whooshFile?: string | null;
  popFile?: string | null;
  outroStingFile?: string | null;
  captions: CaptionCue[];
  /** The fact itself in a few words, shown very big in the first 2 seconds, before the headline. */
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
  /** Draw the platform-covered zones in red (layout check only). */
  showSafeZone?: boolean;
  outroFrames: number;
};

/** One line of a daily/weekly segment (prices, weather, fixtures, league results, top 5, weekly). */
export interface SegmentRow {
  kind: "price" | "match" | "fixture" | "weather" | "headline" | "stat" | "event";
  /** When this row appears (seconds from the start). */
  startSec: number;
  // price
  label?: string;
  value?: number;
  decimals?: number;
  suffix?: string;
  delta?: number;
  deltaLabel?: string;
  // match / fixture
  home?: string;
  away?: string;
  homeScore?: number;
  awayScore?: number;
  kickoff?: string;
  leagueName?: string;
  // weather
  city?: string;
  tempMax?: number;
  tempMin?: number;
  condition?: string;
  icon?: string;
  // headline
  rank?: number;
  text?: string;
  // stat (prayer time, days left): label + big text value + small line under the label
  valueText?: string;
  sub?: string;
  // event ("حصل في زي النهاردة"): year + text
  year?: string;
}

export type SegmentReelProps = {
  /** No voice: text on screen + louder music (owner 2026-12-07, saves the free voice limit). */
  silent?: boolean;
  brandName: string;
  brandStyle?: "default" | "cyber-tech";
  brandMark?: string;
  brandLogo?: string;
  tagline: string;
  outroCta: string;
  segmentLabel: string;
  /** Segment key from config/segments.json: picks its colours and look (themes.tsx). */
  segmentType?: string;
  title: string;
  note: string;
  dateLabel: string;
  /** Crawling text at the bottom (headlines, results or the price note). */
  tickerText?: string;
  rows: SegmentRow[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  introStingFile: string | null;
  whooshFile?: string | null;
  popFile?: string | null;
  outroStingFile?: string | null;
  captions: CaptionCue[];
  durationInFrames: number;
  /** Draw the platform-covered zones in red (layout check only). */
  showSafeZone?: boolean;
  outroFrames: number;
};

export interface LongFormChapter {
  id: string;
  layout: "overview" | "showcase" | "steps" | "proscons" | "verdict";
  chapterTitle: string;
  heading: string;
  summary: string;
  startSec: number;
  endSec: number;
  bullets?: string[];
  pros?: string[];
  cons?: string[];
  verdictBadge?: string;
}

export type LongFormVideoProps = {
  brandName: string;
  brandStyle?: string;
  brandLogo?: string;
  tagline: string;
  outroCta: string;
  episodeBadge: string;
  toolName: string;
  toolUrl?: string;
  title: string;
  thumbnailHook: string;
  subtitle: string;
  dateLabel: string;
  siteScreenshotFile?: string | null;
  chapters: LongFormChapter[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  introStingFile?: string | null;
  whooshFile?: string | null;
  outroStingFile?: string | null;
  captions: CaptionCue[];
  durationInFrames: number;
  outroFrames: number;
};

export interface NewsLongChapter {
  id: string;
  chapterTitle: string;
  heading: string;
  bullets: string[];
  /** Which of the story's pictures this chapter shows. */
  imageIdx?: number[];
  startSec: number;
  endSec: number;
}

export type NewsLongFormProps = {
  brandName: string;
  outroCta: string;
  episodeBadge: string;
  hook: string;
  subtitle: string;
  dateLabel: string;
  images: string[];
  imageCredit: string;
  chapters: NewsLongChapter[];
  captions: CaptionCue[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  whooshFile: string | null;
  durationInFrames: number;
  outroFrames: number;
};

/** One spoken line of a story video and what is on screen while it is said (StoryReel.tsx). */
export type StoryScene = {
  startSec: number;
  endSec: number;
  big?: string;
  bigSub?: string;
  media?: { kind: "video" | "image"; file: string } | null;
};

export type StoryWord = { text: string; startSec: number; endSec: number; group: number };

export type StoryReelProps = {
  brandName: string;
  brandLogo: string;
  segmentLabel: string;
  title: string;
  accent: string;
  onAccent: string;
  outroShort: string;
  scenes: StoryScene[];
  words: StoryWord[];
  voiceoverFile: string | null;
  newsBedFile: string | null;
  whooshFile?: string | null;
  outroStingFile?: string | null;
  durationInFrames: number;
  outroFrames: number;
  showSafeZone?: boolean;
};
