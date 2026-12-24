import type { Mood, Pose, Who } from "./Character";

export type TahyeesWord = { text: string; startSec: number; endSec: number };

/** One spoken line. `card` opens a new card in a list video; `name`/`avatar` are for chats between other "people" (the fridge, the sofa...). */
export type TahyeesLine = {
  who: Who;
  text: string;
  mood?: Mood;
  pose?: Pose;
  /** Face of the other one while this line is said. */
  react?: Mood;
  emoji?: string;
  card?: { title: string; emoji: string } | null;
  /** News desk: a stock clip on the screen instead of the emoji. */
  clipFile?: string;
  startSec: number;
  endSec: number;
  words: TahyeesWord[];
};

export type TahyeesReelProps = {
  format: "stage" | "news" | "chat" | "list";
  set: "home" | "street" | "office" | "court" | "studio" | "party";
  brandName: string;
  segmentLabel: string;
  title: string;
  titleEmoji: string;
  accent: string;
  onAccent: string;
  soft: string;
  /** Names and pictures of the two sides of a chat. */
  chatNames?: Partial<Record<Who, { name: string; avatar: string }>>;
  outroShort: string;
  lines: TahyeesLine[];
  voiceoverFile: string | null;
  bedFile: string | null;
  popFile?: string | null;
  whooshFile?: string | null;
  rimshotFile?: string | null;
  /** When the last joke lands (seconds). */
  punchSec?: number;
  durationInFrames: number;
  outroFrames: number;
  showSafeZone?: boolean;
};

export type TahyeesPostProps = {
  layout: "question" | "choices" | "compare" | "note" | "receipt" | "notify" | "poll";
  noteStyle?: "dictionary" | "law" | "ad" | "certificate";
  brandName: string;
  segmentLabel: string;
  accent: string;
  onAccent: string;
  soft: string;
  headline: string;
  sub?: string;
  emoji?: string;
  body?: string;
  footer?: string;
  options?: { emoji?: string; text: string; value?: string; percent?: number }[];
  sides?: { label: string; emoji: string; text: string }[];
};
