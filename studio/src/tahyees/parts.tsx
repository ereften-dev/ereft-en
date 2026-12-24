import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useVideoConfig } from "remotion";
import { DISPLAY_FONT } from "../NewsReel";
import { Character } from "./Character";

export const INK = "#1B2440";
export const CREAM = "#FFF6E3";
export const YELLOW = "#FFC93C";
export const EMOJI_FONT = "'Noto Color Emoji','Segoe UI Emoji','Apple Color Emoji',sans-serif";

/** Text at the largest size that fits its box, measured once the font is there. */
export const Fit: React.FC<{ text: string; height: number; max: number; min?: number; weight?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ text, height, max, min = 30, weight = 900, style, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(max);
  const { width } = useVideoConfig();
  useLayoutEffect(() => {
    const wait = delayRender("Fitting text");
    document.fonts
      .load(`${weight} ${max}px ${DISPLAY_FONT}`, text)
      .catch(() => [])
      // The page gets its real size a moment after the first paint: measuring before that made every text tiny.
      .then(async () => {
        const canvas = ref.current?.closest<HTMLElement>("[data-canvas]");
        for (let i = 0; canvas && canvas.clientWidth < width && i < 200; i++) await new Promise((r) => setTimeout(r, 10));
      })
      .then(() => {
        const el = ref.current;
        let s = max;
        if (el) {
          el.style.fontSize = `${s}px`;
          while (s > min && (el.scrollHeight > height || el.scrollWidth > el.clientWidth + 1)) {
            s -= 3;
            el.style.fontSize = `${s}px`;
          }
        }
        setSize(s);
        continueRender(wait);
      });
  }, [text, height, max, min, weight, width]);
  return (
    <div ref={ref} dir="rtl" style={{ lineHeight: 1.45, textWrap: "balance", ...style, fontFamily: DISPLAY_FONT, fontWeight: weight, fontSize: size }}>
      {children ?? text}
    </div>
  );
};

export const Emoji: React.FC<{ e?: string; size: number; style?: React.CSSProperties }> = ({ e, size, style }) =>
  e ? <span style={{ fontFamily: EMOJI_FONT, fontSize: size, lineHeight: 1.15, display: "inline-block", ...style }}>{e}</span> : null;

/** Comic background: soft rays from behind the characters and a dotted corner. */
export const Rays: React.FC<{ soft: string; accent: string; turn?: number; cy?: string }> = ({ soft, accent, turn = 0, cy = "62%" }) => (
  <AbsoluteFill style={{ backgroundColor: soft, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: "50%", top: cy, width: 3000, height: 3000, marginLeft: -1500, marginTop: -1500, borderRadius: "50%", opacity: 0.2, transform: `rotate(${turn}deg)`, background: `repeating-conic-gradient(${accent} 0deg 9deg, transparent 9deg 18deg)` }} />
    <div style={{ position: "absolute", inset: 0, opacity: 0.16, backgroundImage: `radial-gradient(${INK} 5px, transparent 5.5px)`, backgroundSize: "34px 34px", maskImage: "linear-gradient(215deg, #000 0%, transparent 32%)", WebkitMaskImage: "linear-gradient(215deg, #000 0%, transparent 32%)" }} />
  </AbsoluteFill>
);

/** White box with a thick ink line and a hard shadow: the look of every card and bubble. */
export const box = (bg = "#fff", radius = 44): React.CSSProperties => ({ backgroundColor: bg, border: `8px solid ${INK}`, borderRadius: radius, boxShadow: `0 14px 0 ${INK}`, boxSizing: "border-box" });

export const Pill: React.FC<{ text: string; bg: string; fg: string; size?: number; tilt?: number }> = ({ text, bg, fg, size = 46, tilt = 0 }) => (
  <div dir="rtl" style={{ ...box(bg, 999), boxShadow: `0 8px 0 ${INK}`, borderWidth: 6, padding: "2px 36px", color: fg, fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: size, lineHeight: 1.6, whiteSpace: "nowrap", transform: `rotate(${tilt}deg)` }}>{text}</div>
);

/** The two faces in a circle. */
export const Badge: React.FC<{ size: number; bg?: string }> = ({ size, bg = "#19B5C9" }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", backgroundColor: bg, border: `${Math.max(4, size * 0.03)}px solid ${INK}`, boxSizing: "border-box", overflow: "hidden", position: "relative" }}>
    <div style={{ position: "absolute", left: size * -0.03, top: size * 0.24 }}><Character who="hayes" mood="happy" mouth={1} width={size * 0.55} /></div>
    <div style={{ position: "absolute", left: size * 0.43, top: size * 0.24 }}><Character who="heesa" mood="happy" mouth={1} width={size * 0.55} flip /></div>
  </div>
);
