import React from "react";

/*
 * Each daily segment has its own colour and look (owner 2026-12-13), so a viewer knows
 * "this is the weather" or "this is a warning" from the first frame, and the videos do
 * not all look the same. The logo, the fonts and the outro stay the same everywhere.
 */
export type SegTheme = {
  /** Main colour: label pill, row edges, title line, ticker, progress bar. */
  accent: string;
  /** Text drawn on the accent colour. */
  onAccent: string;
  /** The accent as "r,g,b" for glows and see-through borders. */
  glow: string;
  /** Background: two coloured lights and a three-stop base gradient. */
  spotA: string;
  spotB: string;
  base: [string, string, string];
  /** Moving pattern behind everything. */
  pattern: "grid" | "rain" | "pitch" | "hazard" | "diagonal" | "dots";
  /** Big faint character in the background (the brand "؟" by default). */
  mark: string;
  /** Title placement and row corners. */
  titleAlign: "right" | "center";
  radius: number;
  /** Row card colour. */
  card: string;
};

const GOLD: SegTheme = {
  accent: "#FFB703",
  onAccent: "#0B0F19",
  glow: "255,183,3",
  spotA: "rgba(230,57,70,0.32)",
  spotB: "rgba(255,183,3,0.18)",
  base: ["#0B0F19", "#121A2E", "#090D16"],
  pattern: "grid",
  mark: "؟",
  titleAlign: "right",
  radius: 24,
  card: "rgba(19,26,42,0.94)",
};

const MONEY: SegTheme = {
  ...GOLD,
  spotA: "rgba(255,183,3,0.30)",
  spotB: "rgba(180,120,20,0.22)",
  base: ["#14100A", "#221A0C", "#0E0B06"],
  pattern: "diagonal",
  mark: "$",
  radius: 14,
  card: "rgba(34,26,12,0.94)",
};

const SKY: SegTheme = {
  accent: "#38BDF8",
  onAccent: "#04121F",
  glow: "56,189,248",
  spotA: "rgba(56,189,248,0.34)",
  spotB: "rgba(14,116,144,0.30)",
  base: ["#06182B", "#0B2A47", "#04101F"],
  pattern: "rain",
  mark: "°",
  titleAlign: "center",
  radius: 32,
  card: "rgba(8,34,58,0.92)",
};

const PITCH: SegTheme = {
  accent: "#22C55E",
  onAccent: "#04140A",
  glow: "34,197,94",
  spotA: "rgba(34,197,94,0.30)",
  spotB: "rgba(255,255,255,0.10)",
  base: ["#05170C", "#0A2914", "#030F07"],
  pattern: "pitch",
  mark: "",
  titleAlign: "right",
  radius: 18,
  card: "rgba(8,36,18,0.92)",
};

const ALERT: SegTheme = {
  accent: "#EF4444",
  onAccent: "#FFFFFF",
  glow: "239,68,68",
  spotA: "rgba(239,68,68,0.38)",
  spotB: "rgba(250,204,21,0.20)",
  base: ["#1A0707", "#2A0C0C", "#120404"],
  pattern: "hazard",
  mark: "!",
  titleAlign: "center",
  radius: 8,
  card: "rgba(40,12,12,0.94)",
};

const FUEL: SegTheme = {
  accent: "#F97316",
  onAccent: "#140800",
  glow: "249,115,22",
  spotA: "rgba(249,115,22,0.34)",
  spotB: "rgba(120,53,15,0.30)",
  base: ["#170B04", "#26130A", "#0F0702"],
  pattern: "diagonal",
  mark: "%",
  titleAlign: "right",
  radius: 12,
  card: "rgba(38,19,10,0.94)",
};

const TEAL: SegTheme = {
  accent: "#2DD4BF",
  onAccent: "#031614",
  glow: "45,212,191",
  spotA: "rgba(45,212,191,0.30)",
  spotB: "rgba(59,130,246,0.20)",
  base: ["#041614", "#0A2623", "#020E0D"],
  pattern: "dots",
  mark: "=",
  titleAlign: "right",
  radius: 28,
  card: "rgba(8,38,35,0.92)",
};

const CALM: SegTheme = {
  accent: "#A7F3D0",
  onAccent: "#052E1F",
  glow: "167,243,208",
  spotA: "rgba(16,185,129,0.28)",
  spotB: "rgba(250,204,21,0.14)",
  base: ["#03140F", "#08241B", "#020C09"],
  pattern: "dots",
  mark: "",
  titleAlign: "center",
  radius: 36,
  card: "rgba(6,36,27,0.92)",
};

const STORY: SegTheme = {
  accent: "#A78BFA",
  onAccent: "#12082A",
  glow: "167,139,250",
  spotA: "rgba(167,139,250,0.32)",
  spotB: "rgba(236,72,153,0.18)",
  base: ["#0E0820", "#1A1036", "#080514"],
  pattern: "grid",
  mark: "؟",
  titleAlign: "right",
  radius: 24,
  card: "rgba(26,16,54,0.92)",
};

const CYBER_TECH: SegTheme = {
  accent: "#00E5FF",
  onAccent: "#050814",
  glow: "0,229,255",
  spotA: "rgba(0,229,255,0.28)",
  spotB: "rgba(139,92,246,0.34)",
  base: ["#050814", "#0B122B", "#040712"],
  pattern: "grid",
  mark: "⚡",
  titleAlign: "right",
  radius: 20,
  card: "rgba(12,19,41,0.88)",
};

const EMERALD_WEALTH: SegTheme = {
  accent: "#F5C451",
  onAccent: "#04110D",
  glow: "245,196,81",
  spotA: "rgba(245,196,81,0.26)",
  spotB: "rgba(16,185,129,0.30)",
  base: ["#04110D", "#082018", "#030B08"],
  pattern: "grid",
  mark: "🪙",
  titleAlign: "right",
  radius: 20,
  card: "rgba(9,28,22,0.90)",
};

// "ليك في الكورة؟": the pitch at night, grass green (owner 2026-12-18).
const KORA_NIGHT: SegTheme = {
  accent: "#3DCB5E",
  onAccent: "#062812",
  glow: "61,203,94",
  spotA: "rgba(61,203,94,0.30)",
  spotB: "rgba(255,255,255,0.08)",
  base: ["#083519", "#0D4A24", "#052410"],
  pattern: "pitch",
  mark: "؟",
  titleAlign: "right",
  radius: 16,
  card: "rgba(8,46,22,0.95)",
};

// "بوابة الوظائف": navy + amber (owner 2026-12-20).
const JOBS_NAVY: SegTheme = {
  accent: "#FFB020",
  onAccent: "#071C40",
  glow: "255,176,32",
  spotA: "rgba(31,111,235,0.35)",
  spotB: "rgba(255,255,255,0.08)",
  base: ["#0A2A5E", "#0D3578", "#071C40"],
  pattern: "diagonal",
  mark: "↑",
  titleAlign: "right",
  radius: 16,
  card: "rgba(7,28,64,0.95)",
};

// "غريبة بس حقيقية": midnight mystery indigo + electric amber & magenta (owner 2026-12-22).
const MYSTERY_AMBER: SegTheme = {
  accent: "#FF8A00",
  onAccent: "#0B0719",
  glow: "255,138,0",
  spotA: "rgba(255,138,0,0.30)",
  spotB: "rgba(217,70,239,0.28)",
  base: ["#0B0719", "#160D33", "#070412"],
  pattern: "dots",
  mark: "؟!",
  titleAlign: "right",
  radius: 22,
  card: "rgba(21,13,46,0.92)",
};

/** Segment type (config/segments.json key) -> look. Unknown types keep the brand gold. */
const BY_TYPE: Record<string, SegTheme> = {
  prices: MONEY,
  goldalert: MONEY,
  currencies: { ...MONEY, accent: "#FACC15", glow: "250,204,21", mark: "€" },
  weather: SKY,
  seasons: { ...SKY, pattern: "dots", mark: "°" },
  fixtures: PITCH,
  league: PITCH,
  table: { ...PITCH, titleAlign: "center" },
  pros: { ...PITCH, accent: "#84CC16", glow: "132,204,22" },
  warning: ALERT,
  fuel: FUEL,
  wallet: TEAL,
  numbers: TEAL,
  difference: { ...TEAL, mark: "≠" },
  prayer: CALM,
  onthisday: STORY,
  weekly: STORY,
  top5: STORY,
  trends: { ...STORY, accent: "#F472B6", glow: "244,114,182", mark: "#" },
  quiz: { ...STORY, titleAlign: "center" },
  "cyber-tech": CYBER_TECH,
  "cyber-whatis": {
    accent: "#38BDF8",
    onAccent: "#041326",
    glow: "56,189,248",
    spotA: "rgba(56,189,248,0.34)",
    spotB: "rgba(14,165,233,0.22)",
    base: ["#041326", "#0A2547", "#030D1B"],
    pattern: "dots",
    mark: "؟",
    titleAlign: "center",
    radius: 28,
    card: "rgba(8,30,58,0.90)",
  },
  "cyber-compare": {
    accent: "#C084FC",
    onAccent: "#140626",
    glow: "192,132,252",
    spotA: "rgba(192,132,252,0.34)",
    spotB: "rgba(236,72,153,0.22)",
    base: ["#110622", "#1E0B3B", "#090414"],
    pattern: "diagonal",
    mark: "⇄",
    titleAlign: "center",
    radius: 12,
    card: "rgba(30,12,58,0.92)",
  },
  "cyber-tip": {
    accent: "#34D399",
    onAccent: "#03150E",
    glow: "52,211,153",
    spotA: "rgba(52,211,153,0.30)",
    spotB: "rgba(0,229,255,0.18)",
    base: ["#03150E", "#08281C", "#020E09"],
    pattern: "dots",
    mark: "✓",
    titleAlign: "right",
    radius: 32,
    card: "rgba(6,38,26,0.92)",
  },
  "cyber-aitool": {
    accent: "#F472B6",
    onAccent: "#190616",
    glow: "244,114,182",
    spotA: "rgba(244,114,182,0.34)",
    spotB: "rgba(0,229,255,0.24)",
    base: ["#14071D", "#230C33", "#0B0412"],
    pattern: "grid",
    mark: "✦",
    titleAlign: "center",
    radius: 22,
    card: "rgba(32,12,48,0.92)",
  },
  "emerald-wealth": EMERALD_WEALTH,
  "emerald-whatis": {
    accent: "#34D399",
    onAccent: "#03150E",
    glow: "52,211,153",
    spotA: "rgba(52,211,153,0.32)",
    spotB: "rgba(245,196,81,0.20)",
    base: ["#03130D", "#07261C", "#020C08"],
    pattern: "dots",
    mark: "؟",
    titleAlign: "center",
    radius: 28,
    card: "rgba(7,34,24,0.92)",
  },
  "emerald-compare": {
    accent: "#F5C451",
    onAccent: "#120D03",
    glow: "245,196,81",
    spotA: "rgba(245,196,81,0.34)",
    spotB: "rgba(16,185,129,0.24)",
    base: ["#0B120C", "#162418", "#070C08"],
    pattern: "diagonal",
    mark: "⇄",
    titleAlign: "center",
    radius: 14,
    card: "rgba(18,32,22,0.94)",
  },
  "emerald-tip": {
    accent: "#10B981",
    onAccent: "#03140E",
    glow: "16,185,129",
    spotA: "rgba(16,185,129,0.32)",
    spotB: "rgba(56,189,248,0.18)",
    base: ["#031310", "#082520", "#020C0A"],
    pattern: "dots",
    mark: "✓",
    titleAlign: "right",
    radius: 30,
    card: "rgba(7,34,29,0.92)",
  },
  "kora-night": KORA_NIGHT,
  "kora-whatis": { ...KORA_NIGHT, accent: "#FFD60A", glow: "255,214,10", spotA: "rgba(255,214,10,0.18)", titleAlign: "center" },
  "kora-rules": { ...KORA_NIGHT, accent: "#FFFFFF", glow: "255,255,255", mark: "!", radius: 8 },
  "kora-today": { ...KORA_NIGHT, accent: "#3DCB5E", mark: "📅", titleAlign: "right" },
  "kora-compare": { ...KORA_NIGHT, pattern: "diagonal", mark: "×", titleAlign: "center" },
  "mystery-amber": MYSTERY_AMBER,
  "mystery-whatif": { ...MYSTERY_AMBER, accent: "#FF9F1C", glow: "255,159,28", spotA: "rgba(255,159,28,0.32)", spotB: "rgba(168,85,247,0.28)", pattern: "dots", mark: "؟!", titleAlign: "center", radius: 26 },
  "mystery-body": { ...MYSTERY_AMBER, accent: "#22D3EE", onAccent: "#06141F", glow: "34,211,238", spotA: "rgba(34,211,238,0.30)", spotB: "rgba(217,70,239,0.22)", base: ["#071120", "#10233D", "#050B16"], pattern: "dots", mark: "🧬", titleAlign: "center", radius: 24 },
  "mystery-everyday": { ...MYSTERY_AMBER, accent: "#FACC15", onAccent: "#0D081E", glow: "250,204,21", spotA: "rgba(250,204,21,0.30)", spotB: "rgba(217,70,239,0.24)", base: ["#0D081E", "#1A103C", "#080514"], pattern: "grid", mark: "🔍", titleAlign: "right", radius: 20 },
  "mystery-scienceq": { ...MYSTERY_AMBER, accent: "#38BDF8", onAccent: "#051324", glow: "56,189,248", spotA: "rgba(56,189,248,0.32)", spotB: "rgba(255,138,0,0.22)", base: ["#071224", "#0E2242", "#040B17"], pattern: "grid", mark: "؟", titleAlign: "center", radius: 28 },
  "mystery-history": { ...MYSTERY_AMBER, accent: "#E879F9", onAccent: "#120620", glow: "232,121,249", spotA: "rgba(232,121,249,0.32)", spotB: "rgba(255,138,0,0.22)", base: ["#110620", "#210C3C", "#0A0314"], pattern: "diagonal", mark: "⏳", titleAlign: "center", radius: 16, card: "rgba(28,12,48,0.92)" },
  "mystery-changers": { ...MYSTERY_AMBER, accent: "#F59E0B", onAccent: "#140A02", glow: "245,158,11", spotA: "rgba(245,158,11,0.32)", spotB: "rgba(139,92,246,0.22)", base: ["#120B05", "#24160A", "#0B0603"], pattern: "dots", mark: "★", titleAlign: "right", radius: 22, card: "rgba(32,20,10,0.92)" },
  "mystery-ancient": { ...MYSTERY_AMBER, accent: "#FBBF24", onAccent: "#140D04", glow: "251,191,36", spotA: "rgba(251,191,36,0.32)", spotB: "rgba(180,83,9,0.26)", base: ["#140E06", "#261A0B", "#0C0803"], pattern: "diagonal", mark: "☥", titleAlign: "center", radius: 14, card: "rgba(34,24,10,0.92)" },
  "mystery-fiction": { ...MYSTERY_AMBER, accent: "#C084FC", onAccent: "#120622", glow: "192,132,252", spotA: "rgba(192,132,252,0.34)", spotB: "rgba(244,114,182,0.24)", base: ["#10051E", "#1F0A3A", "#090312"], pattern: "dots", mark: "✦", titleAlign: "center", radius: 24, card: "rgba(26,10,48,0.92)" },
  "mystery-survival": { ...MYSTERY_AMBER, accent: "#FB7185", onAccent: "#18050D", glow: "251,113,133", spotA: "rgba(244,63,94,0.34)", spotB: "rgba(255,138,0,0.24)", base: ["#160612", "#280B1E", "#0E030B"], pattern: "hazard", mark: "!", titleAlign: "center", radius: 14, card: "rgba(36,10,26,0.92)" },
  "mystery-nature": { ...MYSTERY_AMBER, accent: "#34D399", onAccent: "#03160E", glow: "52,211,153", spotA: "rgba(52,211,153,0.30)", spotB: "rgba(245,158,11,0.22)", base: ["#04150E", "#0A281C", "#020D08"], pattern: "rain", mark: "⚡", titleAlign: "center", radius: 18, card: "rgba(8,36,24,0.92)" },
  "mystery-whattodo": { ...MYSTERY_AMBER, accent: "#EF4444", onAccent: "#FFFFFF", glow: "239,68,68", spotA: "rgba(239,68,68,0.36)", spotB: "rgba(250,204,21,0.24)", base: ["#1A0608", "#2C0B10", "#110305"], pattern: "hazard", mark: "⚠", titleAlign: "right", radius: 12, card: "rgba(40,10,14,0.94)" },
};

export const themeFor = (type?: string): SegTheme => BY_TYPE[String(type || "")] || GOLD;
export const brandThemeFor = (style?: string): SegTheme =>
  style === "cyber-tech" ? CYBER_TECH : style === "emerald-wealth" ? EMERALD_WEALTH : style === "kora-night" ? KORA_NIGHT : style === "jobs-navy" ? JOBS_NAVY : style === "mystery-amber" ? MYSTERY_AMBER : GOLD;

/** Shared template colours (captions, question card, shadows) for a brand; the other brands keep the defaults. */
export const brandVars = (style?: string): React.CSSProperties =>
  style === "kora-night"
    ? ({ "--brand-gold": "#3DCB5E", "--brand-gold-rgb": "61,203,94", "--brand-bg": "#062812", "--brand-bg-rgb": "6,40,18", "--brand-card-rgb": "8,46,22" } as React.CSSProperties)
    : style === "mystery-amber"
      ? ({ "--brand-gold": "#FF8A00", "--brand-gold-rgb": "255,138,0", "--brand-bg": "#0B0719", "--brand-bg-rgb": "11,7,25", "--brand-card-rgb": "21,13,46" } as React.CSSProperties)
    : {};

export const SegThemeContext = React.createContext<SegTheme>(GOLD);
export const useSegTheme = () => React.useContext(SegThemeContext);
export const BRAND_THEME = GOLD;
export { CYBER_TECH, EMERALD_WEALTH, KORA_NIGHT, JOBS_NAVY, MYSTERY_AMBER };
