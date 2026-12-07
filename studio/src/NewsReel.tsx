import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";
import type { CaptionCue, KeyNumber, NewsReelProps, StoryLocation } from "./types";
import menaMap from "./mena-map.json";
import { SAFE, SAFE_WIDTH, SafeZoneGuide } from "./safe";
import { NewsCover } from "./Cover";

// Fonts ship inside the project (studio/public/fonts, from Google Fonts, OFL),
// so a render never depends on downloading them. Remotion waits until they load.
// Alexandria: brand, headline, category. IBM Plex Sans Arabic: captions and small text.
const ARABIC_RANGE = "U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+2010-2011, U+FB50-FDFF, U+FE70-FEFC";
const LATIN_RANGE = "U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212";
const DISPLAY = "EreftDisplay";
const BODY = "EreftBody";
for (const subset of ["arabic", "latin"] as const) {
  const unicodeRange = subset === "arabic" ? ARABIC_RANGE : LATIN_RANGE;
  loadFont({
    family: DISPLAY,
    url: staticFile(`fonts/alexandria-${subset}.woff2`),
    weight: "100 900",
    unicodeRange,
  });
  for (const weight of ["500", "700"]) {
    loadFont({
      family: BODY,
      url: staticFile(`fonts/ibm-plex-sans-arabic-${weight}-${subset}.woff2`),
      weight,
      unicodeRange,
    });
  }
}
export const DISPLAY_FONT = `'${DISPLAY}', Tahoma, Arial, sans-serif`;
export const BODY_FONT = `'${BODY}', Tahoma, Arial, sans-serif`;

export const C = {
  bg: "#0B0F19",
  card: "#131A2A",
  red: "#E63946",
  gold: "#FFB703",
  white: "#FFFFFF",
  muted: "#CBD5E1",
};

// Main content waits for the intro to finish.
export const INTRO = 22;
// First 5 frames (0..4, ~0.16s at 30fps) show the 9:16 cover so TikTok, Instagram,
// Facebook, and YouTube Shorts pick a crisp branded thumbnail instead of a blank frame 0.
export const COVER_INTRO_FRAMES = 5;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ */
/* Intro: gold "؟" pops in, two bars sweep across and wipe it away     */
/* ------------------------------------------------------------------ */
export const Intro: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (frame > INTRO + 10) return null;

  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 160 } });
  const bar1 = interpolate(frame, [4, 20], [width * 1.2, -width * 1.4], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const bar2 = interpolate(frame, [7, 24], [width * 1.2, -width * 1.4], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const fade = interpolate(frame, [INTRO - 4, INTRO + 6], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ backgroundColor: C.bg, opacity: fade }} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          opacity: interpolate(frame, [12, 18], [1, 0], clamp),
        }}
      >
        <div
          style={{
            width: 220,
            height: 220,
            borderRadius: "50%",
            backgroundColor: C.gold,
            color: C.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: DISPLAY_FONT,
            fontSize: 150,
            fontWeight: 900,
            transform: `scale(${pop}) rotate(${interpolate(pop, [0, 1], [-25, 0])}deg)`,
            boxShadow: `0 0 0 ${interpolate(frame, [0, 14], [0, 60], clamp)}px rgba(255,183,3,${interpolate(
              frame,
              [0, 14],
              [0.35, 0],
              clamp
            )})`,
          }}
        >
          ؟
        </div>
      </AbsoluteFill>
      {/* Sweeping bars */}
      <div
        style={{
          position: "absolute",
          top: -400,
          height: 2800,
          width: 520,
          left: 0,
          backgroundColor: accent,
          transform: `translateX(${bar1}px) rotate(18deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -400,
          height: 2800,
          width: 300,
          left: 0,
          backgroundColor: C.gold,
          transform: `translateX(${bar2}px) rotate(18deg)`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Background media                                                    */
/* ------------------------------------------------------------------ */
// Wide pictures (owner 2026-12-06: a 1200x675 picture stretched to fill the tall
// screen looked blurry) are shown whole in a frame at about their own size, over a
// blurred copy of themselves. Tall pictures still fill the screen.
const ImageSlides: React.FC<{ images: string[]; fits?: ("cover" | "frame")[]; ratios?: number[]; endFrame: number }> = ({
  images,
  fits,
  ratios,
  endFrame,
}) => {
  const frame = useCurrentFrame();
  const per = Math.max(1, Math.floor(endFrame / images.length));
  const xfade = 14;

  return (
    <AbsoluteFill>
      {images.map((src, i) => {
        const start = i * per;
        const local = frame - start;
        if (local < -xfade || local > per + xfade) return null;
        const opacity = i === 0 ? 1 : interpolate(local, [-xfade, 0], [0, 1], clamp);
        const scale = interpolate(local, [0, per], [1.06, 1.18], clamp);
        const dir = i % 2 === 0 ? 1 : -1;
        const x = interpolate(local, [0, per], [-24 * dir, 24 * dir], clamp);
        if (fits?.[i] === "frame") {
          const ratio = ratios?.[i] || 16 / 9; // width / height
          const w = SAFE_WIDTH;
          const h = Math.min(560, Math.round(w / ratio));
          return (
            <AbsoluteFill key={src} style={{ opacity }}>
              <Img
                src={staticFile(src)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  filter: "blur(30px) brightness(0.45)",
                  transform: "scale(1.15)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: SAFE.top + 100,
                  left: SAFE.side,
                  width: w,
                  height: h,
                  borderRadius: 22,
                  overflow: "hidden",
                  border: "3px solid rgba(255,183,3,0.7)",
                  boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
                  backgroundColor: "#000",
                }}
              >
                <Img
                  src={staticFile(src)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform: `scale(${interpolate(local, [0, per], [1.0, 1.08], clamp)})`,
                  }}
                />
              </div>
            </AbsoluteFill>
          );
        }
        return (
          <AbsoluteFill key={src} style={{ opacity }}>
            <Img
              src={staticFile(src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: `scale(${scale}) translateX(${x}px)`,
              }}
            />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export const KineticBackground: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 75% 22%, rgba(230,57,70,0.32), transparent 52%), radial-gradient(circle at 20% 75%, rgba(255,183,3,0.18), transparent 48%), linear-gradient(165deg, #0B0F19 0%, #121A2E 55%, #090D16 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          transform: `translateY(${(frame * 0.6) % 72}px)`,
        }}
      />
      {/* Rotating rings behind the big "؟" */}
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 330 - i * 60,
            left: "50%",
            width: 560 + i * 120,
            height: 560 + i * 120,
            marginLeft: -(280 + i * 60),
            borderRadius: "50%",
            border: `3px dashed rgba(255,183,3,${0.12 - i * 0.04})`,
            transform: `rotate(${(i ? -1 : 1) * frame * 0.4}deg)`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          top: 330,
          left: "50%",
          transform: `translateX(-50%) scale(${1 + 0.04 * Math.sin(frame / 25)})`,
          fontFamily: DISPLAY_FONT,
          fontSize: 480,
          fontWeight: 900,
          color: "rgba(255,183,3,0.08)",
          lineHeight: 1.1,
        }}
      >
        ؟
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Headline card: panel wipes in, words rise one by one, light sweep   */
/* ------------------------------------------------------------------ */
const HeadlineCard: React.FC<{
  headline: string;
  subheadline: string;
  accent: string;
  start: number;
  hideFrom: number;
}> = ({ headline, subheadline, accent, start, hideFrom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - start;
  if (frame >= hideFrom + 6) return null;

  const panel = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const barGrow = interpolate(f, [4, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const words = headline.split(/\s+/).filter(Boolean);
  const subIn = interpolate(f, [10 + words.length * 2, 22 + words.length * 2], [0, 1], clamp);
  const out = interpolate(frame, [hideFrom - 8, hideFrom + 4], [1, 0], clamp);

  // Light sweep every 4 seconds
  const cycle = (f - 30) % (fps * 4);
  const sweepX = f > 30 ? interpolate(cycle, [0, 22], [-40, 140], clamp) : -40;

  return (
    <div
      style={{
        position: "absolute",
        bottom: SAFE.bottom + 300,
        left: SAFE.side,
        right: SAFE.side,
        opacity: out,
        transform: `translateY(${interpolate(out, [0, 1], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          backgroundColor: "rgba(11,15,25,0.86)",
          padding: "26px 34px 24px 30px",
          transformOrigin: "right center",
          transform: `scaleX(${panel})`,
          boxShadow: "0 18px 44px rgba(0,0,0,0.55)",
        }}
      >
        {/* accent bar on the right edge (RTL start) */}
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            width: 10,
            height: `${barGrow * 100}%`,
            backgroundColor: accent,
          }}
        />
        {/* thin gold line on top */}
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            height: 4,
            width: `${barGrow * 38}%`,
            backgroundColor: C.gold,
          }}
        />
        {/* light sweep */}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${sweepX}%`,
            width: "22%",
            background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.13), transparent)",
            transform: "skewX(-18deg)",
          }}
        />
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0 16px",
            fontFamily: DISPLAY_FONT,
            fontSize: 54,
            fontWeight: 800,
            lineHeight: 1.38,
            color: C.white,
          }}
        >
          {words.map((w, i) => {
            const s = spring({
              frame: f - 6 - i * 2,
              fps,
              config: { damping: 14, stiffness: 170 },
            });
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [34, 0])}px)`,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
        {subheadline ? (
          <div
            style={{
              marginTop: 12,
              fontFamily: BODY_FONT,
              fontSize: 30,
              fontWeight: 500,
              color: C.muted,
              lineHeight: 1.45,
              opacity: subIn,
              transform: `translateX(${interpolate(subIn, [0, 1], [-20, 0])}px)`,
            }}
          >
            {subheadline}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Captions: the box pops per line, words light up as they are spoken */
/* ------------------------------------------------------------------ */
export const Captions: React.FC<{ captions: CaptionCue[]; hideFrom: number }> = ({ captions, hideFrom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (frame >= hideFrom) return null;

  const cue = captions.find((c) => t >= c.startSec && t <= c.endSec + 0.08);
  if (!cue) return null;

  const age = frame - Math.round(cue.startSec * fps);
  const pop = spring({ frame: age, fps, config: { damping: 13, stiffness: 200 } });
  const words = cue.text.split(/\s+/).filter(Boolean);
  const progress = (t - cue.startSec) / Math.max(0.1, cue.endSec - cue.startSec);
  const spoken = Math.min(words.length, Math.floor(progress * words.length) + 1);

  return (
    <div
      style={{
        position: "absolute",
        bottom: SAFE.bottom + 110,
        left: SAFE.side,
        right: SAFE.side,
        display: "flex",
        justifyContent: "center",
        transform: `translateY(${interpolate(pop, [0, 1], [24, 0])}px) scale(${interpolate(
          pop,
          [0, 1],
          [0.9, 1]
        )})`,
        opacity: pop,
      }}
    >
      <div
        style={{
          backgroundColor: C.gold,
          padding: "14px 30px",
          borderRadius: 18,
          maxWidth: "96%",
          boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 12px",
          fontFamily: BODY_FONT,
          fontSize: 42,
          fontWeight: 700,
          lineHeight: 1.4,
        }}
      >
        {words.map((w, i) => {
          const isCurrent = i === spoken - 1;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: i < spoken ? C.bg : "rgba(11,15,25,0.38)",
                transform: `scale(${isCurrent ? 1.08 : 1})`,
                borderBottom: isCurrent ? `5px solid ${C.red}` : "5px solid transparent",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* News ticker at the bottom                                          */
/* ------------------------------------------------------------------ */
export const Ticker: React.FC<{ text: string; label: string; date: string; accent: string; fg: string; hideFrom: number }> = ({
  text,
  label,
  date,
  accent,
  fg,
  hideFrom,
}) => {
  const frame = useCurrentFrame();
  const f = frame - INTRO - 6;
  const slide = interpolate(f, [0, 12], [140, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [hideFrom - 8, hideFrom + 4], [1, 0], clamp);
  const items = Array.from({ length: 10 }, () => text);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.side,
        right: SAFE.side,
        bottom: SAFE.bottom,
        height: 92,
        borderRadius: 18,
        overflow: "hidden",
        transform: `translateY(${slide}px)`,
        opacity: out,
        display: "flex",
        flexDirection: "row",
      }}
    >
      {/* Label block (right side) */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          backgroundColor: accent,
          color: fg,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 26px",
          minWidth: 190,
        }}
      >
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 30, fontWeight: 900, lineHeight: 1.1 }}>{label}</div>
        <div style={{ fontFamily: BODY_FONT, fontSize: 20, fontWeight: 500, opacity: 0.9 }}>{date}</div>
      </div>
      {/* Crawl */}
      <div
        style={{
          position: "relative",
          flex: 1,
          overflow: "hidden",
          backgroundColor: "rgba(11,15,25,0.92)",
          borderTop: `3px solid ${C.gold}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            whiteSpace: "nowrap",
            transform: `translateX(${Math.max(0, f) * 3.2}px)`,
            fontFamily: BODY_FONT,
            fontSize: 32,
            fontWeight: 700,
            color: C.white,
          }}
        >
          {items.map((t, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center" }}>
              <span style={{ padding: "0 22px" }}>{t}</span>
              <span style={{ color: C.gold, fontSize: 26 }}>◆</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Outro                                                               */
/* ------------------------------------------------------------------ */
export const Outro: React.FC<{ start: number; brandName: string; cta: string; tagline: string }> = ({
  start,
  brandName,
  cta,
  tagline,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const f = frame - start;
  if (f < -12) return null;

  // Gold wipe, then dark panel
  const wipe = interpolate(f, [-12, 2], [width, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const dark = interpolate(f, [-4, 8], [width, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const logo = spring({ frame: f - 6, fps, config: { damping: 10, stiffness: 140 } });
  const name = spring({ frame: f - 14, fps, config: { damping: 14, stiffness: 140 } });
  const ctaIn = spring({ frame: f - 22, fps, config: { damping: 15, stiffness: 120 } });
  const tagIn = interpolate(f, [32, 44], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ backgroundColor: C.gold, transform: `translateX(${-wipe}px)` }} />
      <AbsoluteFill
        style={{
          transform: `translateX(${-dark}px)`,
          background: "radial-gradient(circle at 50% 42%, rgba(255,183,3,0.22), transparent 58%), #0B0F19",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 64,
          textAlign: "center",
        }}
      >
        <div style={{ position: "relative", width: 230, height: 230, marginBottom: 40 }}>
          <div
            style={{
              position: "absolute",
              inset: -26,
              borderRadius: "50%",
              border: "4px dashed rgba(255,183,3,0.55)",
              transform: `rotate(${f * 2}deg) scale(${logo})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              backgroundColor: C.gold,
              color: C.bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: DISPLAY_FONT,
              fontSize: 150,
              fontWeight: 900,
              transform: `scale(${logo})`,
              boxShadow: "0 0 80px rgba(255,183,3,0.45)",
            }}
          >
            ؟
          </div>
        </div>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 92,
            fontWeight: 900,
            color: C.white,
            opacity: name,
            transform: `translateY(${interpolate(name, [0, 1], [40, 0])}px)`,
          }}
        >
          {brandName}
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: BODY_FONT,
            fontSize: 40,
            fontWeight: 700,
            color: C.gold,
            lineHeight: 1.5,
            maxWidth: 860,
            opacity: ctaIn,
            transform: `translateY(${interpolate(ctaIn, [0, 1], [30, 0])}px)`,
          }}
        >
          {cta}
        </div>
        <div
          style={{
            marginTop: 26,
            height: 4,
            width: `${tagIn * 260}px`,
            backgroundColor: C.red,
          }}
        />
        <div
          style={{
            marginTop: 18,
            fontFamily: BODY_FONT,
            fontSize: 30,
            fontWeight: 500,
            color: "#94A3B8",
            opacity: tagIn,
          }}
        >
          {tagline}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Hook: a big bold question in the first 2 seconds                    */
/* ------------------------------------------------------------------ */
const HOOK_FRAMES = 56;

const Hook: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - INTRO + 6;
  const end = HOOK_FRAMES + 6;
  if (f < 0 || f > end + 10) return null;
  const words = text.replace(/[?؟]+$/, "").split(/\s+/).filter(Boolean);
  const dim = interpolate(f, [0, 6, end - 2, end + 8], [0, 1, 1, 0], clamp);
  const qPop = spring({ frame: f - 4, fps, config: { damping: 9, stiffness: 150 } });
  const out = interpolate(f, [end - 4, end + 6], [1, 0], clamp);
  const zoom = interpolate(f, [0, end], [1, 1.06]);
  return (
    <AbsoluteFill style={{ backgroundColor: `rgba(11,15,25,${0.72 * dim})`, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: 920,
          textAlign: "center",
          opacity: out,
          transform: `scale(${zoom}) translateY(${interpolate(out, [0, 1], [-40, 0])}px)`,
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 250,
            fontWeight: 900,
            lineHeight: 1,
            color: C.gold,
            transform: `scale(${qPop}) rotate(${interpolate(qPop, [0, 1], [-25, 0])}deg)`,
            textShadow: "0 12px 40px rgba(0,0,0,0.6)",
            marginBottom: 10,
          }}
        >
          ؟
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "0 22px",
            fontFamily: DISPLAY_FONT,
            fontSize: words.length > 5 ? 84 : 98,
            fontWeight: 900,
            lineHeight: 1.3,
            color: C.white,
            textShadow: "0 8px 30px rgba(0,0,0,0.7)",
          }}
        >
          {words.map((w, i) => {
            const sp = spring({ frame: f - 8 - i * 3, fps, config: { damping: 12, stiffness: 190 } });
            const last = i === words.length - 1;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  opacity: sp,
                  transform: `translateY(${interpolate(sp, [0, 1], [60, 0])}px) scale(${interpolate(sp, [0, 1], [1.4, 1])})`,
                }}
              >
                {w}
                {last ? <span style={{ color: accent }}>؟</span> : null}
              </span>
            );
          })}
        </div>
        <div
          style={{
            margin: "26px auto 0",
            height: 10,
            width: `${interpolate(f, [14, 34], [0, 62], clamp)}%`,
            backgroundColor: accent,
            borderRadius: 6,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Key number: a big number that counts up                              */
/* ------------------------------------------------------------------ */
export function formatNumber(value: number, decimals: number) {
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

const NumberCard: React.FC<{ data: KeyNumber; from: number; to: number; accent: string }> = ({ data, from, to, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - from;
  if (f < 0 || frame > to + 10) return null;
  const pop = spring({ frame: f, fps, config: { damping: 13, stiffness: 150 } });
  const out = interpolate(frame, [to - 6, to + 6], [1, 0], clamp);
  const count = interpolate(f, [4, 4 + fps * 1.3], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const done = f > 4 + fps * 1.3;
  const shown = formatNumber(data.value * count, data.decimals);
  const flash = done ? interpolate(f - (4 + fps * 1.3), [0, 10], [1, 0], clamp) : 0;
  const digits = (data.prefix + shown + data.suffix).length;
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + 420,
        left: SAFE.side,
        right: SAFE.side,
        display: "flex",
        justifyContent: "center",
        opacity: pop * out,
        transform: `scale(${interpolate(pop, [0, 1], [0.6, 1]) * interpolate(out, [0, 1], [0.9, 1])})`,
      }}
    >
      <div
        style={{
          position: "relative",
          minWidth: 560,
          padding: "26px 54px 30px",
          backgroundColor: "rgba(11,15,25,0.9)",
          border: `4px solid ${C.gold}`,
          borderRadius: 28,
          textAlign: "center",
          boxShadow: `0 24px 60px rgba(0,0,0,0.6), 0 0 ${50 * flash}px rgba(255,183,3,${0.9 * flash})`,
        }}
      >
        <div
          style={{
            direction: "rtl",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            gap: 14,
            fontFamily: DISPLAY_FONT,
            fontWeight: 900,
            color: C.gold,
            lineHeight: 1.1,
          }}
        >
          {data.prefix ? <span style={{ fontSize: 80 }}>{data.prefix}</span> : null}
          <span style={{ fontSize: digits > 11 ? 120 : 160, fontVariantNumeric: "tabular-nums", direction: "ltr", unicodeBidi: "isolate" }}>{shown}</span>
          {data.suffix ? (
            <span style={{ fontSize: data.suffix.length > 4 ? 54 : 80, color: C.white, direction: "rtl" }}>{data.suffix}</span>
          ) : null}
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: DISPLAY_FONT,
            fontSize: 44,
            fontWeight: 800,
            color: C.white,
          }}
        >
          {data.label}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -4,
            right: 40,
            left: 40,
            height: 8,
            borderRadius: 4,
            backgroundColor: accent,
            transformOrigin: "right",
            transform: `scaleX(${count})`,
          }}
        />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Map: Egypt / Middle East outline, zooms in, pin pulses on the place  */
/* ------------------------------------------------------------------ */
type MapRing = { id: string; egypt: boolean; pts: [number, number][] };
const MAP_PATH = (menaMap.rings as unknown as MapRing[])
  .map((r) => "M" + r.pts.map(([x, y]) => `${x},${-y}`).join("L") + "Z")
  .join("");

const MapCard: React.FC<{ place: StoryLocation; from: number; to: number; accent: string }> = ({ place, from, to, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - from;
  if (f < 0 || frame > to + 10) return null;
  const W = 360;
  const H = 300;
  const inP = spring({ frame: f, fps, config: { damping: 15, stiffness: 140 } });
  const out = interpolate(frame, [to - 6, to + 6], [1, 0], clamp);
  // Zoom from a wide view (about 44 degrees) to a close one (about 14 degrees).
  const span = interpolate(f, [0, fps * 1.4], [44, 14], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const cosLat = Math.cos((place.lat * Math.PI) / 180);
  const k = W / span;
  const sx = k * cosLat;
  const tx = W / 2 - place.lon * sx;
  const ty = H / 2 + place.lat * k;
  const pinIn = spring({ frame: f - fps * 1.2, fps, config: { damping: 8, stiffness: 160 } });
  const ring = (offset: number) => ((f - fps * 1.3 + offset) % 36) / 36;
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + 100,
        left: SAFE.side,
        width: W,
        opacity: inP * out,
        transform: `translateX(${interpolate(inP, [0, 1], [-80, 0])}px)`,
      }}
    >
      <div
        style={{
          width: W,
          height: H,
          borderRadius: 22,
          overflow: "hidden",
          border: `3px solid ${C.gold}`,
          boxShadow: "0 18px 44px rgba(0,0,0,0.6)",
          backgroundColor: "#0A1E33",
          position: "relative",
        }}
      >
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <g transform={`translate(${tx},${ty}) scale(${sx},${k})`}>
            <path d={MAP_PATH} fill="#2A3550" stroke="#8FA3C7" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          </g>
          {f > fps * 1.2
            ? [0, 12, 24].map((o) => (
                <circle
                  key={o}
                  cx={W / 2}
                  cy={H / 2}
                  r={10 + 46 * ring(o)}
                  fill="none"
                  stroke={accent}
                  strokeWidth={4}
                  opacity={1 - ring(o)}
                />
              ))
            : null}
          <g transform={`translate(${W / 2},${H / 2}) scale(${pinIn})`}>
            <circle r={13} fill={accent} stroke="#fff" strokeWidth={4} />
          </g>
        </svg>
      </div>
      <div
        style={{
          marginTop: -24,
          marginRight: 24,
          marginLeft: 24,
          position: "relative",
          backgroundColor: accent,
          color: C.white,
          borderRadius: 999,
          padding: "8px 18px",
          textAlign: "center",
          fontFamily: DISPLAY_FONT,
          fontSize: 32,
          fontWeight: 800,
          boxShadow: "0 10px 24px rgba(0,0,0,0.5)",
        }}
      >
        📍 {place.name}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Engagement question before the outro                                 */
/* ------------------------------------------------------------------ */
const QuestionCard: React.FC<{ text: string; from: number; to: number; accent: string }> = ({ text, from, to, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - from;
  if (f < 0 || frame > to + 4) return null;
  const pop = spring({ frame: f, fps, config: { damping: 12, stiffness: 150 } });
  const out = interpolate(frame, [to - 6, to + 2], [1, 0], clamp);
  const bob = Math.sin((f / fps) * Math.PI * 2) * 6;
  const words = text.replace(/[?؟]+$/, "").split(/\s+/).filter(Boolean);
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + 330,
        left: SAFE.side,
        right: SAFE.side,
        opacity: pop * out,
        transform: `scale(${interpolate(pop, [0, 1], [0.7, 1])})`,
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: C.gold,
          color: C.bg,
          borderRadius: 34,
          padding: "40px 44px 44px",
          textAlign: "center",
          boxShadow: "0 28px 70px rgba(0,0,0,0.6)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -46,
            right: "50%",
            transform: `translateX(50%) translateY(${bob}px)`,
            width: 92,
            height: 92,
            borderRadius: "50%",
            backgroundColor: accent,
            color: C.white,
            border: "6px solid #fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: DISPLAY_FONT,
            fontSize: 60,
            fontWeight: 900,
          }}
        >
          ؟
        </div>
        <div style={{ fontFamily: BODY_FONT, fontSize: 34, fontWeight: 700, marginTop: 18, opacity: 0.8 }}>
          رأيك إيه؟
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "0 16px",
            fontFamily: DISPLAY_FONT,
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.35,
            marginTop: 6,
          }}
        >
          {words.map((w, i) => {
            const sp = spring({ frame: f - 4 - i * 2, fps, config: { damping: 14, stiffness: 180 } });
            return (
              <span key={i} style={{ display: "inline-block", opacity: sp, transform: `translateY(${interpolate(sp, [0, 1], [26, 0])}px)` }}>
                {w}
                {i === words.length - 1 ? "؟" : ""}
              </span>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 18,
            display: "inline-block",
            backgroundColor: C.bg,
            color: C.white,
            borderRadius: 999,
            padding: "10px 30px",
            fontFamily: BODY_FONT,
            fontSize: 32,
            fontWeight: 700,
          }}
        >
          اكتب رأيك في الكومنتات 👇
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* The reel                                                            */
/* ------------------------------------------------------------------ */
export const NewsReel: React.FC<NewsReelProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const outroFrames = props.outroFrames || 72;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const accent = props.isBreaking ? C.red : C.gold;
  const images = props.imageFiles || [];

  // Timeline: intro -> hook question (2 s) -> story -> viewers' question -> outro.
  const hook = (props.hook || "").trim();
  const contentStart = hook ? INTRO + HOOK_FRAMES : INTRO;
  const question = (props.engagementQuestion || "").trim();
  const questionFrames = Math.round(fps * 3.2);
  const questionStart =
    question && outroStart - questionFrames > contentStart + fps * 4 ? outroStart - questionFrames : outroStart;
  const span = Math.max(1, questionStart - contentStart);
  const numberFrom = contentStart + Math.round(span * 0.28);
  const numberTo = Math.max(numberFrom + Math.round(fps * 3), contentStart + Math.round(span * 0.82));

  const hud = spring({ frame: frame - INTRO + 2, fps, config: { damping: 14, stiffness: 130 } });
  const pulse = 0.6 + 0.4 * Math.sin((frame / fps) * Math.PI * 3.5);
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: C.bg,
        fontFamily: BODY_FONT,
        direction: "rtl",
        color: C.white,
        overflow: "hidden",
      }}
    >
      {/* === AUDIO (with ducking + transition SFX) === */}
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} volume={1.0} /> : null}
      {props.newsBedFile ? (
        <Audio
          src={staticFile(props.newsBedFile)}
          volume={(f) => {
            if (f < INTRO + 10) return interpolate(f, [0, INTRO + 10], [0.22, 0.085], clamp);
            if (f > outroStart - 12) return interpolate(f, [outroStart - 12, outroStart + 6], [0.085, 0.2], clamp);
            return 0.085;
          }}
          loop
        />
      ) : null}
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.32} /> : null}
      {props.whooshFile && contentStart > 0 ? (
        <Sequence from={contentStart} durationInFrames={18}>
          <Audio src={staticFile(props.whooshFile)} volume={0.28} />
        </Sequence>
      ) : null}
      {props.popFile && props.keyNumber ? (
        <Sequence from={numberFrom} durationInFrames={12}>
          <Audio src={staticFile(props.popFile)} volume={0.3} />
        </Sequence>
      ) : null}
      {props.popFile && props.location ? (
        <Sequence from={contentStart + 8} durationInFrames={12}>
          <Audio src={staticFile(props.popFile)} volume={0.26} />
        </Sequence>
      ) : null}
      {props.popFile && questionStart < outroStart ? (
        <Sequence from={questionStart} durationInFrames={12}>
          <Audio src={staticFile(props.popFile)} volume={0.32} />
        </Sequence>
      ) : null}
      {props.outroStingFile && outroStart > 0 ? (
        <Sequence from={outroStart} durationInFrames={36}>
          <Audio src={staticFile(props.outroStingFile)} volume={0.3} />
        </Sequence>
      ) : null}

      {/* === BACKGROUND === */}
      {props.mediaMode === "video" && props.videoFile ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(props.videoFile)}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "blur(26px) brightness(0.42)",
              transform: "scale(1.12)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: SAFE.top + 100,
              left: SAFE.side,
              right: SAFE.side,
              height: 560,
              borderRadius: 24,
              overflow: "hidden",
              border: `3px solid ${props.isBreaking ? C.red : "rgba(255,183,3,0.6)"}`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.65)",
              backgroundColor: "#000",
              transform: `scale(${interpolate(hud, [0, 1], [0.94, 1])})`,
            }}
          >
            <OffthreadVideo
              src={staticFile(props.videoFile)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        </AbsoluteFill>
      ) : props.mediaMode === "stock-video" && props.videoFile ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(props.videoFile)}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.78) saturate(1.05)",
              transform: `scale(${interpolate(frame, [0, durationInFrames], [1.02, 1.1])})`,
            }}
          />
        </AbsoluteFill>
      ) : props.mediaMode === "image" && images.length > 0 ? (
        <ImageSlides images={images} fits={props.imageFits} ratios={props.imageRatios} endFrame={outroStart} />
      ) : (
        <KineticBackground />
      )}

      {/* Readability gradient + vignette */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,15,25,0.85) 0%, rgba(11,15,25,0.12) 24%, rgba(11,15,25,0.2) 50%, rgba(11,15,25,0.94) 76%, rgba(11,15,25,1) 100%)",
        }}
      />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(0,0,0,0.55)" }} />

      {/* === TOP BAR === */}
      <div
        style={{
          position: "absolute",
          top: SAFE.top,
          left: SAFE.side,
          right: SAFE.side,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* Brand (right) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            backgroundColor: "rgba(19,26,42,0.92)",
            border: "2px solid rgba(255,183,3,0.7)",
            padding: "10px 26px 10px 12px",
            borderRadius: 999,
            transform: `translateX(${interpolate(hud, [0, 1], [260, 0])}px)`,
            opacity: hud,
          }}
        >
          <div
            style={{
              width: 50,
              height: 50,
              borderRadius: "50%",
              backgroundColor: C.gold,
              color: C.bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: DISPLAY_FONT,
              fontSize: 34,
              fontWeight: 900,
              transform: `rotate(${interpolate(hud, [0, 1], [-180, 0])}deg)`,
            }}
          >
            ؟
          </div>
          <span style={{ fontFamily: DISPLAY_FONT, fontSize: 34, fontWeight: 900 }}>{props.brandName}</span>
        </div>

        {/* Category (left) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: props.categoryBg || C.red,
            color: props.categoryFg || C.white,
            padding: "12px 28px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 30,
            fontWeight: 800,
            transform: `translateX(${interpolate(hud, [0, 1], [-260, 0])}px)`,
            opacity: hud,
            boxShadow: props.isBreaking ? `0 0 ${18 + 18 * pulse}px rgba(230,57,70,0.8)` : "none",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: props.categoryFg || C.white,
              opacity: pulse,
              display: "inline-block",
            }}
          />
          <span>{props.category}</span>
        </div>
      </div>

      <HeadlineCard
        headline={props.headline}
        subheadline={props.subheadline}
        accent={accent}
        start={contentStart}
        hideFrom={questionStart}
      />

      {props.keyNumber ? <NumberCard data={props.keyNumber} from={numberFrom} to={numberTo} accent={accent} /> : null}
      {props.location ? (
        <MapCard place={props.location} from={contentStart + 8} to={questionStart} accent={accent} />
      ) : null}
      {questionStart < outroStart ? (
        <QuestionCard text={question} from={questionStart} to={outroStart} accent={accent} />
      ) : null}

      <Captions captions={props.captions} hideFrom={outroStart} />

      <Ticker
        text={props.tickerText || props.headline}
        label={props.isBreaking ? "عاجل" : "الآن"}
        date={props.dateLabel}
        accent={props.isBreaking ? C.red : props.categoryBg || C.red}
        fg={props.isBreaking ? C.white : props.categoryFg || C.white}
        hideFrom={outroStart}
      />

      {/* Progress bar */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 10, backgroundColor: "rgba(255,255,255,0.12)" }}>
        <div style={{ width: `${progressPct}%`, height: "100%", backgroundColor: accent, marginRight: 0 }} />
      </div>

      <Outro start={outroStart} brandName={props.brandName} cta={props.outroCta} tagline={props.tagline} />
      {hook ? <Hook text={hook} accent={accent} /> : null}
      <Intro accent={accent} />
      {frame < COVER_INTRO_FRAMES ? <NewsCover {...props} /> : null}
      <SafeZoneGuide show={props.showSafeZone} />
    </AbsoluteFill>
  );
};
