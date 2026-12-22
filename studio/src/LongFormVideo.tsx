import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { CaptionCue, LongFormChapter, LongFormVideoProps } from "./types";
import { BODY_FONT, C, DISPLAY_FONT, clamp } from "./NewsReel";

const CHAPTER_ACCENTS: Record<LongFormChapter["layout"], { accent: string; secondary: string; glow: string; num: string }> = {
  overview: { accent: "#00E5FF", secondary: "#8B5CF6", glow: "0,229,255", num: "01" },
  showcase: { accent: "#38BDF8", secondary: "#06B6D4", glow: "56,189,248", num: "02" },
  steps: { accent: "#A855F7", secondary: "#38BDF8", glow: "168,85,247", num: "03" },
  proscons: { accent: "#F472B6", secondary: "#34D399", glow: "244,114,182", num: "04" },
  verdict: { accent: "#34D399", secondary: "#00E5FF", glow: "52,211,153", num: "05" },
};

const PARTICLES = [
  { x: 12, y: 18, size: 7, speedX: 0.18, speedY: -0.14, phase: 0 },
  { x: 28, y: 72, size: 5, speedX: -0.12, speedY: -0.19, phase: 1.4 },
  { x: 46, y: 30, size: 9, speedX: 0.14, speedY: 0.11, phase: 2.1 },
  { x: 64, y: 80, size: 6, speedX: -0.16, speedY: -0.12, phase: 3.2 },
  { x: 78, y: 24, size: 8, speedX: 0.11, speedY: 0.15, phase: 4.5 },
  { x: 88, y: 64, size: 6, speedX: -0.14, speedY: -0.17, phase: 5.1 },
  { x: 35, y: 52, size: 4, speedX: 0.21, speedY: -0.09, phase: 2.7 },
  { x: 70, y: 46, size: 5, speedX: -0.19, speedY: 0.13, phase: 0.9 },
];

/** Living animated Cyber/Emerald canvas with drifting bokeh orbs, perspective grid, and floating particles */
const CyberCanvas: React.FC<{ accent: string; secondary?: string; glow: string; isEmerald?: boolean; isMystery?: boolean }> = ({
  accent,
  secondary = "#8B5CF6",
  glow,
  isEmerald = false,
  isMystery = false,
}) => {
  const frame = useCurrentFrame();
  const orb1X = 80 + Math.sin(frame / 90) * 8;
  const orb1Y = 20 + Math.cos(frame / 110) * 6;
  const orb2X = 18 + Math.cos(frame / 100) * 9;
  const orb2Y = 82 + Math.sin(frame / 85) * 7;
  const sweepX = ((frame * 6) % 2600) - 400;
  const bgGradient = isEmerald
    ? `radial-gradient(circle at ${orb1X}% ${orb1Y}%, rgba(${glow},0.26), transparent 44%), radial-gradient(circle at ${orb2X}% ${orb2Y}%, rgba(16,185,129,0.24), transparent 46%), linear-gradient(155deg, #030D0A 0%, #082018 52%, #020907 100%)`
    : isMystery
      ? `radial-gradient(circle at ${orb1X}% ${orb1Y}%, rgba(${glow},0.28), transparent 44%), radial-gradient(circle at ${orb2X}% ${orb2Y}%, rgba(217,70,239,0.25), transparent 46%), linear-gradient(155deg, #080514 0%, #160D33 52%, #06030F 100%)`
      : `radial-gradient(circle at ${orb1X}% ${orb1Y}%, rgba(${glow},0.26), transparent 44%), radial-gradient(circle at ${orb2X}% ${orb2Y}%, rgba(139,92,246,0.24), transparent 46%), linear-gradient(155deg, #040712 0%, #091128 52%, #030610 100%)`;

  return (
    <AbsoluteFill
      style={{
        background: bgGradient,
      }}
    >
      {/* Moving cyber grid */}
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage: `linear-gradient(rgba(${glow},0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(${glow},0.055) 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
          transform: `translate(${(frame * 0.35) % 64}px, ${(frame * 0.45) % 64}px)`,
        }}
      />

      {/* Subtle diagonal light sweep */}
      <div
        style={{
          position: "absolute",
          top: -200,
          bottom: -200,
          left: sweepX,
          width: 260,
          background: `linear-gradient(90deg, transparent, rgba(${glow},0.06), transparent)`,
          transform: "skewX(-22deg)",
        }}
      />

      {/* Floating data particles */}
      {PARTICLES.map((p, idx) => {
        const px = (p.x + (frame * p.speedX) / 10 + 100) % 100;
        const py = (p.y + (frame * p.speedY) / 10 + 100) % 100;
        const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(frame / 22 + p.phase));
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: `${px}%`,
              top: `${py}%`,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: idx % 2 === 0 ? accent : secondary,
              opacity: alpha,
              boxShadow: `0 0 ${p.size * 3}px ${idx % 2 === 0 ? accent : secondary}`,
            }}
          />
        );
      })}

      {/* Top neon accent bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 5,
          background: `linear-gradient(90deg, transparent, ${accent}, ${secondary}, transparent)`,
          opacity: 0.92,
        }}
      />
    </AbsoluteFill>
  );
};

/** Live pulsing audio waveform equalizer bars */
const LiveWaveform: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const bars = [0.4, 0.85, 0.6, 1.0, 0.5, 0.9, 0.7, 0.45, 0.8, 0.55];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, height: 28, padding: "0 6px" }}>
      {bars.map((base, i) => {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(frame * 0.22 + i * 0.75));
        const h = Math.max(6, Math.round(26 * base * wave));
        return (
          <div
            key={i}
            style={{
              width: 4,
              height: h,
              borderRadius: 99,
              backgroundColor: i % 3 === 0 ? "#A855F7" : accent,
              boxShadow: `0 0 8px ${accent}`,
            }}
          />
        );
      })}
    </div>
  );
};

/** 0 - 5.2s High-Energy Cinematic Hook Intro Sequence */
const HookIntro: React.FC<{
  brandName: string;
  brandLogo?: string;
  toolName: string;
  episodeBadge: string;
  thumbnailHook: string;
  subtitle: string;
  introFrames: number;
}> = ({ brandName, brandLogo, toolName, episodeBadge, thumbnailHook, subtitle, introFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoPop = spring({ frame: frame - 2, fps, config: { damping: 11, stiffness: 150 } });
  const badgePop = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 160 } });
  const subPop = spring({ frame: frame - 32, fps, config: { damping: 14, stiffness: 130 } });

  // Fast neon wipe exit in the last 14 frames
  const exitProgress = interpolate(frame, [introFrames - 14, introFrames], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const scaleOut = interpolate(exitProgress, [0, 1], [1, 1.08]);
  const fadeOut = interpolate(exitProgress, [0, 1], [1, 0]);

  const hookWords = (thumbnailHook || "").trim().split(/\s+/).filter(Boolean);
  const ringRot = frame * 1.4;

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 100px",
        textAlign: "center",
        transform: `scale(${scaleOut})`,
        opacity: fadeOut,
        zIndex: 25,
      }}
    >
      {/* Spinning HUD Tech Rings behind center */}
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: "50%",
          border: "2px dashed rgba(0,229,255,0.22)",
          transform: `rotate(${ringRot}deg) scale(${0.85 + 0.15 * logoPop})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 620,
          borderRadius: "50%",
          border: "2px solid rgba(168,85,247,0.24)",
          borderTopColor: "#00E5FF",
          borderBottomColor: "#A855F7",
          transform: `rotate(${-ringRot * 1.3}deg) scale(${0.85 + 0.15 * logoPop})`,
        }}
      />

      {/* Brand Mascot + Name Row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          backgroundColor: "rgba(10,16,38,0.88)",
          border: "2px solid rgba(0,229,255,0.6)",
          borderRadius: 999,
          padding: "10px 30px 10px 14px",
          boxShadow: "0 0 40px rgba(0,229,255,0.28)",
          transform: `scale(${logoPop})`,
          marginBottom: 28,
        }}
      >
        {brandLogo ? (
          <div
            style={{
              width: 66,
              height: 66,
              borderRadius: "50%",
              overflow: "hidden",
              border: "3px solid #00E5FF",
              backgroundColor: "#050814",
            }}
          >
            <Img src={staticFile(brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : null}
        <span style={{ fontFamily: DISPLAY_FONT, fontSize: 32, fontWeight: 900, color: C.white }}>{brandName}</span>
        <LiveWaveform accent="#00E5FF" />
      </div>

      {/* Episode + Tool Badges */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: badgePop,
          transform: `translateY(${interpolate(badgePop, [0, 1], [24, 0])}px)`,
          marginBottom: 28,
        }}
      >
        <span
          style={{
            backgroundColor: "#00E5FF",
            color: "#050814",
            padding: "10px 28px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 28,
            fontWeight: 900,
            boxShadow: "0 0 28px rgba(0,229,255,0.5)",
          }}
        >
          {episodeBadge}
        </span>
        <span
          style={{
            backgroundColor: "rgba(139,92,246,0.3)",
            border: "2px solid #A855F7",
            color: "#FFFFFF",
            padding: "10px 28px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 28,
            fontWeight: 900,
            direction: "ltr",
            boxShadow: "0 0 24px rgba(168,85,247,0.45)",
          }}
        >
          {toolName}
        </span>
      </div>

      {/* Kinetic Word-by-Word Hook Explosion */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "12px 22px",
          maxWidth: 1460,
          marginBottom: 26,
        }}
      >
        {hookWords.map((word, idx) => {
          const wSpring = spring({ frame: frame - 14 - idx * 4, fps, config: { damping: 11, stiffness: 170 } });
          const isHighlight = idx === hookWords.length - 1 || idx === 0;
          return (
            <span
              key={idx}
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: hookWords.length > 6 ? 82 : 96,
                fontWeight: 900,
                lineHeight: 1.15,
                color: isHighlight ? "#00E5FF" : "#FFFFFF",
                textShadow: isHighlight
                  ? "0 0 42px rgba(0,229,255,0.65), 0 10px 30px rgba(0,0,0,0.9)"
                  : "0 10px 36px rgba(0,0,0,0.9)",
                opacity: wSpring,
                transform: `translateY(${interpolate(wSpring, [0, 1], [48, 0])}px) scale(${interpolate(wSpring, [0, 1], [0.82, 1])})`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>

      {/* Subtitle Pill */}
      <div
        style={{
          fontFamily: BODY_FONT,
          fontSize: 34,
          fontWeight: 700,
          color: "#E2E8F0",
          backgroundColor: "rgba(12,19,44,0.84)",
          border: "1.5px solid rgba(0,229,255,0.35)",
          borderRadius: 20,
          padding: "16px 36px",
          maxWidth: 1240,
          opacity: subPop,
          transform: `translateY(${interpolate(subPop, [0, 1], [20, 0])}px)`,
        }}
      >
        {subtitle}
      </div>

      {/* Neon Wipe Bar on Exit */}
      {exitProgress > 0 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.45), rgba(168,85,247,0.5), transparent)",
            transform: `translateX(${interpolate(exitProgress, [0, 1], [1920, -1920])}px)`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** 1.8s Animated Chapter Transition Bumper (Chapters 2..5) */
const ChapterBumper: React.FC<{
  chapterNum: string;
  chapterTitle: string;
  heading: string;
  accent: string;
  glow: string;
  ageFrames: number;
  bumperFrames: number;
}> = ({ chapterNum, chapterTitle, heading, accent, glow, ageFrames, bumperFrames }) => {
  const { fps } = useVideoConfig();
  const pop = spring({ frame: ageFrames, fps, config: { damping: 12, stiffness: 160 } });
  const fadeOut = interpolate(ageFrames, [bumperFrames - 12, bumperFrames], [1, 0], clamp);
  const lineW = interpolate(ageFrames, [4, 24], [0, 520], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: 100,
        opacity: fadeOut,
        zIndex: 20,
      }}
    >
      {/* Giant translucent chapter watermark number */}
      <div
        style={{
          position: "absolute",
          fontFamily: DISPLAY_FONT,
          fontSize: 440,
          fontWeight: 900,
          color: `rgba(${glow},0.1)`,
          transform: `scale(${interpolate(pop, [0, 1], [0.75, 1.05])})`,
          direction: "ltr",
        }}
      >
        {chapterNum}
      </div>

      <div
        style={{
          padding: "10px 30px",
          borderRadius: 999,
          backgroundColor: `rgba(${glow},0.18)`,
          border: `2px solid ${accent}`,
          fontFamily: DISPLAY_FONT,
          fontSize: 28,
          fontWeight: 900,
          color: accent,
          transform: `scale(${pop})`,
          marginBottom: 22,
        }}
      >
        الفصل {chapterNum}
      </div>

      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontSize: 82,
          fontWeight: 900,
          color: C.white,
          textShadow: `0 0 40px rgba(${glow},0.45)`,
          transform: `translateY(${interpolate(pop, [0, 1], [34, 0])}px)`,
          marginBottom: 18,
        }}
      >
        {chapterTitle}
      </div>

      <div style={{ width: lineW, height: 6, borderRadius: 3, backgroundColor: accent, boxShadow: `0 0 20px ${accent}`, marginBottom: 22 }} />

      <div
        style={{
          fontFamily: BODY_FONT,
          fontSize: 34,
          fontWeight: 600,
          color: "#CBD5E1",
          maxWidth: 1260,
          opacity: interpolate(ageFrames, [10, 22], [0, 1], clamp),
        }}
      >
        {heading}
      </div>
    </AbsoluteFill>
  );
};

const TopHud: React.FC<{
  brandName: string;
  brandLogo?: string;
  toolName: string;
  chapterTitle: string;
  accent: string;
  glow: string;
}> = ({ brandName, brandLogo, toolName, chapterTitle, accent, glow }) => (
  <div
    style={{
      position: "absolute",
      top: 34,
      left: 72,
      right: 72,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      zIndex: 10,
    }}
  >
    {/* Brand Pill + Live Waveform (Right in RTL) */}
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        backgroundColor: "rgba(10,16,36,0.9)",
        border: `2px solid rgba(${glow},0.55)`,
        padding: "8px 22px 8px 10px",
        borderRadius: 999,
        boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
      }}
    >
      {brandLogo ? (
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: "50%",
            overflow: "hidden",
            border: `2px solid ${accent}`,
            backgroundColor: "#050814",
          }}
        >
          <Img src={staticFile(brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ) : null}
      <span style={{ fontFamily: DISPLAY_FONT, fontSize: 25, fontWeight: 900, color: C.white }}>{brandName}</span>
      <LiveWaveform accent={accent} />
    </div>

    {/* Chapter + Tool Pill (Left in RTL) */}
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          padding: "10px 24px",
          borderRadius: 999,
          backgroundColor: `rgba(${glow},0.18)`,
          border: `1.5px solid rgba(${glow},0.65)`,
          fontFamily: DISPLAY_FONT,
          fontSize: 22,
          fontWeight: 800,
          color: accent,
        }}
      >
        {chapterTitle}
      </div>
      <div
        style={{
          padding: "10px 24px",
          borderRadius: 999,
          backgroundColor: "rgba(139,92,246,0.24)",
          border: "1.5px solid rgba(168,85,247,0.65)",
          fontFamily: DISPLAY_FONT,
          fontSize: 22,
          fontWeight: 900,
          color: "#FFFFFF",
          direction: "ltr",
        }}
      >
        {toolName}
      </div>
    </div>
  </div>
);

/** Floating Kinetic Subtitle Pill with word-by-word active highlight */
const KineticCaptionBar: React.FC<{
  captions: CaptionCue[];
  currentSec: number;
  accent: string;
  glow: string;
}> = ({ captions, currentSec, accent, glow }) => {
  const cue = captions.find((c) => currentSec >= c.startSec && currentSec <= c.endSec);
  if (!cue || !cue.text) return null;

  const words = cue.text.trim().split(/\s+/).filter(Boolean);
  const progress = Math.max(0, Math.min(1, (currentSec - cue.startSec) / Math.max(0.15, cue.endSec - cue.startSec)));
  const activeWordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));

  return (
    <div
      style={{
        position: "absolute",
        bottom: 98,
        left: 120,
        right: 120,
        display: "flex",
        justifyContent: "center",
        zIndex: 12,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(6,10,24,0.92)",
          border: `1.5px solid rgba(${glow},0.55)`,
          borderRadius: 18,
          padding: "12px 30px",
          boxShadow: `0 12px 36px rgba(0,0,0,0.65), 0 0 24px rgba(${glow},0.16)`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 10px",
          maxWidth: 1520,
        }}
      >
        {words.map((w, idx) => {
          const isCurrent = idx === activeWordIdx;
          const isSpoken = idx < activeWordIdx;
          return (
            <span
              key={idx}
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: 30,
                fontWeight: isCurrent ? 900 : 700,
                color: isCurrent ? accent : isSpoken ? "#FFFFFF" : "#94A3B8",
                textShadow: isCurrent ? `0 0 18px rgba(${glow},0.65)` : "none",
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

const ChapterProgressBar: React.FC<{
  chapters: LongFormChapter[];
  currentSec: number;
  totalSec: number;
  accent: string;
}> = ({ chapters, currentSec, totalSec, accent }) => (
  <div
    style={{
      position: "absolute",
      bottom: 26,
      left: 72,
      right: 72,
      display: "flex",
      gap: 12,
      zIndex: 10,
    }}
  >
    {chapters.map((ch, idx) => {
      const span = Math.max(1, ch.endSec - ch.startSec);
      const pct = Math.max(0, Math.min(100, ((currentSec - ch.startSec) / span) * 100));
      const active = currentSec >= ch.startSec && currentSec < ch.endSec;
      const done = currentSec >= ch.endSec;
      return (
        <div key={ch.id || idx} style={{ flex: span / Math.max(1, totalSec), display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              fontFamily: BODY_FONT,
              fontSize: 17,
              fontWeight: active ? 700 : 500,
              color: active ? "#FFFFFF" : done ? "#94A3B8" : "#64748B",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {idx + 1}. {ch.chapterTitle}
          </div>
          <div style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", backgroundColor: active ? accent : done ? "#38BDF8" : "transparent" }} />
          </div>
        </div>
      );
    })}
  </div>
);

/**
 * Helper: spreads item reveals progressively across the chapter's real duration
 * so the screen evolves dynamically every 10-15s instead of sitting static!
 */
function getPacedItemState(ageFrames: number, contentDurationFrames: number, index: number, totalItems: number, fps: number) {
  const safeDur = Math.max(90, contentDurationFrames);
  // First item appears right away; remaining items space across the first 78% of the chapter
  const interval = totalItems > 1 ? Math.floor((safeDur * 0.76) / totalItems) : safeDur;
  const startFrame = index === 0 ? 6 : Math.min(safeDur - 45, 6 + index * interval);
  const nextStartFrame = index < totalItems - 1 ? 6 + (index + 1) * interval : safeDur + 100;
  const revealed = ageFrames >= startFrame;
  const isActive = ageFrames >= startFrame && ageFrames < nextStartFrame;
  const pop = revealed ? spring({ frame: ageFrames - startFrame, fps, config: { damping: 13, stiffness: 145 } }) : 0;
  return { revealed, isActive, pop, ageSinceReveal: Math.max(0, ageFrames - startFrame) };
}

const ChapterSlide: React.FC<{
  chapter: LongFormChapter;
  ageFrames: number;
  contentDurationFrames: number;
  siteScreenshotFile?: string | null;
  toolName: string;
  toolUrl?: string;
}> = ({ chapter, ageFrames, contentDurationFrames, siteScreenshotFile, toolName, toolUrl }) => {
  const { fps } = useVideoConfig();
  const theme = CHAPTER_ACCENTS[chapter.layout] || CHAPTER_ACCENTS.overview;
  const enter = spring({ frame: ageFrames, fps, config: { damping: 14, stiffness: 135 } });
  const bullets = (chapter.bullets || []).slice(0, 4);
  const pros = (chapter.pros || []).slice(0, 4);
  const cons = (chapter.cons || []).slice(0, 4);

  const headerBlock = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [26, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: DISPLAY_FONT, fontSize: 50, fontWeight: 900, color: C.white, lineHeight: 1.18 }}>
        {chapter.heading}
      </div>
      <div style={{ fontFamily: BODY_FONT, fontSize: 26, fontWeight: 500, color: "#CBD5E1", lineHeight: 1.4, maxWidth: 1560 }}>
        {chapter.summary}
      </div>
    </div>
  );

  if (chapter.layout === "showcase") {
    const scanY = (ageFrames * 4) % 680;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 26, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "flex", gap: 34, minHeight: 0, alignItems: "stretch" }}>
          {/* Right column: Paced Spotlight Callout cards */}
          <div style={{ flex: "0 0 43%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
            {bullets.map((b, i) => {
              const { isActive, pop } = getPacedItemState(ageFrames, contentDurationFrames, i, bullets.length, fps);
              return (
                <div
                  key={i}
                  style={{
                    backgroundColor: isActive ? "rgba(14,26,56,0.96)" : "rgba(10,16,36,0.78)",
                    border: isActive ? `2px solid ${theme.accent}` : `1.5px solid rgba(${theme.glow},0.28)`,
                    borderRight: `9px solid ${isActive ? theme.accent : `rgba(${theme.glow},0.45)`}`,
                    boxShadow: isActive ? `0 14px 40px rgba(0,0,0,0.55), 0 0 28px rgba(${theme.glow},0.24)` : "none",
                    borderRadius: 20,
                    padding: "20px 26px",
                    fontFamily: BODY_FONT,
                    fontSize: 25,
                    fontWeight: 700,
                    color: isActive ? C.white : "#CBD5E1",
                    lineHeight: 1.35,
                    opacity: pop * (isActive ? 1 : 0.78),
                    transform: `translateX(${interpolate(pop, [0, 1], [44, 0])}px) scale(${isActive ? 1.02 : 1})`,
                  }}
                >
                  {b}
                </div>
              );
            })}
          </div>

          {/* Left column: Glowing Browser Window with live site screenshot + breathing Ken Burns */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#0B1124",
              borderRadius: 24,
              border: `2px solid rgba(${theme.glow},0.55)`,
              boxShadow: `0 24px 70px rgba(0,0,0,0.68), 0 0 44px rgba(${theme.glow},0.2)`,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              opacity: enter,
              transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
            }}
          >
            <div
              style={{
                height: 44,
                backgroundColor: "rgba(15,23,48,0.98)",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 20px",
                direction: "ltr",
              }}
            >
              <div style={{ display: "flex", gap: 8 }}>
                <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#F43F5E" }} />
                <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#FACC15" }} />
                <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#22C55E" }} />
              </div>
              <div style={{ fontFamily: BODY_FONT, fontSize: 16, color: "#94A3B8" }}>{toolUrl || toolName}</div>
              <div style={{ width: 40 }} />
            </div>
            <div style={{ flex: 1, position: "relative", overflow: "hidden", backgroundColor: "#060A17", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {siteScreenshotFile ? (
                <Img
                  src={staticFile(siteScreenshotFile)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "top center",
                    transform: `scale(${interpolate(ageFrames, [0, Math.max(300, contentDurationFrames)], [1.0, 1.09], clamp)})`,
                  }}
                />
              ) : (
                <div style={{ textAlign: "center", padding: 40 }}>
                  <div style={{ fontFamily: DISPLAY_FONT, fontSize: 68, fontWeight: 900, color: theme.accent, textShadow: `0 0 36px rgba(${theme.glow},0.45)`, direction: "ltr" }}>
                    {toolName}
                  </div>
                  {toolUrl ? <div style={{ fontFamily: BODY_FONT, fontSize: 26, color: "#94A3B8", marginTop: 14, direction: "ltr" }}>{toolUrl}</div> : null}
                </div>
              )}
              {/* Moving cyber scanline across browser preview */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: scanY,
                  height: 3,
                  background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`,
                  opacity: 0.45,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chapter.layout === "proscons") {
    const totalPairs = pros.length + cons.length;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 26, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "flex", gap: 32, minHeight: 0 }}>
          {/* Pros */}
          <div
            style={{
              flex: 1,
              backgroundColor: "rgba(6,38,26,0.7)",
              border: "2px solid rgba(52,211,153,0.48)",
              borderRadius: 26,
              padding: "26px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ fontFamily: DISPLAY_FONT, fontSize: 34, fontWeight: 900, color: "#34D399" }}>✓ المميزات الحقيقية</div>
            {pros.map((item, i) => {
              const { isActive, pop } = getPacedItemState(ageFrames, contentDurationFrames, i, totalPairs, fps);
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    backgroundColor: isActive ? "rgba(8,46,30,0.95)" : "rgba(5,20,14,0.72)",
                    border: isActive ? "2px solid #34D399" : "1px solid rgba(52,211,153,0.22)",
                    boxShadow: isActive ? "0 0 26px rgba(52,211,153,0.28)" : "none",
                    borderRadius: 16,
                    padding: "16px 22px",
                    fontFamily: BODY_FONT,
                    fontSize: 25,
                    fontWeight: 700,
                    color: C.white,
                    opacity: pop * (isActive ? 1 : 0.8),
                    transform: `translateY(${interpolate(pop, [0, 1], [22, 0])}px) scale(${isActive ? 1.02 : 1})`,
                  }}
                >
                  <span style={{ color: "#34D399", fontSize: 28, fontWeight: 900 }}>✓</span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>

          {/* Cons */}
          <div
            style={{
              flex: 1,
              backgroundColor: "rgba(42,10,24,0.7)",
              border: "2px solid rgba(244,63,94,0.48)",
              borderRadius: 26,
              padding: "26px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ fontFamily: DISPLAY_FONT, fontSize: 34, fontWeight: 900, color: "#FB7185" }}>✕ العيوب والحدود بصراحة</div>
            {cons.map((item, i) => {
              const { isActive, pop } = getPacedItemState(ageFrames, contentDurationFrames, pros.length + i, totalPairs, fps);
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    backgroundColor: isActive ? "rgba(58,12,30,0.95)" : "rgba(24,6,14,0.72)",
                    border: isActive ? "2px solid #FB7185" : "1px solid rgba(244,63,94,0.22)",
                    boxShadow: isActive ? "0 0 26px rgba(244,63,94,0.28)" : "none",
                    borderRadius: 16,
                    padding: "16px 22px",
                    fontFamily: BODY_FONT,
                    fontSize: 25,
                    fontWeight: 700,
                    color: C.white,
                    opacity: pop * (isActive ? 1 : 0.8),
                    transform: `translateY(${interpolate(pop, [0, 1], [22, 0])}px) scale(${isActive ? 1.02 : 1})`,
                  }}
                >
                  <span style={{ color: "#FB7185", fontSize: 26, fontWeight: 900 }}>✕</span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (chapter.layout === "steps") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 26, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignContent: "center" }}>
          {bullets.map((step, i) => {
            const { isActive, pop } = getPacedItemState(ageFrames, contentDurationFrames, i, bullets.length, fps);
            return (
              <div
                key={i}
                style={{
                  backgroundColor: isActive ? "rgba(32,14,68,0.95)" : "rgba(18,10,38,0.8)",
                  border: isActive ? `2.5px solid ${theme.accent}` : `1.5px solid rgba(${theme.glow},0.32)`,
                  boxShadow: isActive ? `0 14px 40px rgba(0,0,0,0.55), 0 0 32px rgba(${theme.glow},0.3)` : "none",
                  borderRadius: 24,
                  padding: "26px 28px",
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  opacity: pop * (isActive ? 1 : 0.78),
                  transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px) scale(${isActive ? 1.025 : 1})`,
                }}
              >
                <div
                  style={{
                    width: 70,
                    height: 70,
                    flex: "0 0 auto",
                    borderRadius: 20,
                    backgroundColor: theme.accent,
                    color: "#050814",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: DISPLAY_FONT,
                    fontSize: 38,
                    fontWeight: 900,
                    boxShadow: isActive ? `0 0 24px ${theme.accent}` : "none",
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ fontFamily: BODY_FONT, fontSize: 27, fontWeight: 700, color: C.white, lineHeight: 1.35 }}>{step}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Overview or Verdict layout with voice-paced spotlight cards
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, height: "100%", justifyContent: "center" }}>
      {headerBlock}
      {chapter.verdictBadge ? (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "12px 30px",
            borderRadius: 999,
            backgroundColor: theme.accent,
            color: "#050814",
            fontFamily: DISPLAY_FONT,
            fontSize: 28,
            fontWeight: 900,
            boxShadow: `0 0 28px rgba(${theme.glow},0.5)`,
          }}
        >
          {chapter.verdictBadge}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {bullets.map((b, i) => {
          const { isActive, pop } = getPacedItemState(ageFrames, contentDurationFrames, i, bullets.length, fps);
          return (
            <div
              key={i}
              style={{
                backgroundColor: isActive ? "rgba(14,26,56,0.96)" : "rgba(10,16,36,0.78)",
                border: isActive ? `2px solid ${theme.accent}` : `1.5px solid rgba(${theme.glow},0.28)`,
                borderRight: `10px solid ${isActive ? theme.accent : `rgba(${theme.glow},0.45)`}`,
                boxShadow: isActive ? `0 14px 40px rgba(0,0,0,0.55), 0 0 28px rgba(${theme.glow},0.26)` : "none",
                borderRadius: 20,
                padding: "22px 30px",
                display: "flex",
                alignItems: "center",
                gap: 18,
                fontFamily: DISPLAY_FONT,
                fontSize: 30,
                fontWeight: 800,
                color: isActive ? C.white : "#CBD5E1",
                lineHeight: 1.32,
                opacity: pop * (isActive ? 1 : 0.78),
                transform: `translateX(${interpolate(pop, [0, 1], [50, 0])}px) scale(${isActive ? 1.018 : 1})`,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  flex: "0 0 auto",
                  borderRadius: "50%",
                  backgroundColor: isActive ? theme.accent : "#475569",
                  boxShadow: isActive ? `0 0 14px ${theme.accent}` : "none",
                }}
              />
              <span>{b}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TechLongForm: React.FC<LongFormVideoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentSec = frame / fps;
  const outroFrames = props.outroFrames || 150;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const totalSec = Math.max(1, outroStart / fps);
  const chapters = props.chapters || [];

  const HOOK_INTRO_FRAMES = Math.min(156, Math.max(90, Math.round(5.2 * fps))); // ~5.2s cinematic hook intro
  const BUMPER_FRAMES = Math.round(1.8 * fps); // 1.8s kinetic chapter title card

  const activeIndex = Math.max(
    0,
    chapters.findIndex((c) => currentSec >= c.startSec && currentSec < c.endSec)
  );
  const activeChapter = chapters[activeIndex] || chapters[chapters.length - 1];
  const isEmerald = props.brandStyle === "emerald-wealth";
  const isMystery = props.brandStyle === "mystery-amber";
  const rawTheme = CHAPTER_ACCENTS[activeChapter?.layout || "overview"];
  const theme = isEmerald
    ? { ...rawTheme, accent: "#F5C451", secondary: "#10B981", glow: "245,196,81" }
    : isMystery
      ? { ...rawTheme, accent: "#FF8A00", secondary: "#D946EF", glow: "255,138,0" }
      : rawTheme;
  const chapterStartFrame = activeChapter ? Math.round(activeChapter.startSec * fps) : 0;
  const chapterEndFrame = activeChapter ? Math.round(activeChapter.endSec * fps) : outroStart;
  const chapterAge = Math.max(0, frame - chapterStartFrame);

  const inHookIntro = frame < HOOK_INTRO_FRAMES;
  const inOutro = frame >= outroStart;
  const inChapterBumper = !inHookIntro && !inOutro && activeIndex > 0 && chapterAge < BUMPER_FRAMES;

  const contentAge = activeIndex === 0 ? Math.max(0, frame - HOOK_INTRO_FRAMES) : Math.max(0, chapterAge - BUMPER_FRAMES);
  const contentDurationFrames =
    activeIndex === 0
      ? Math.max(90, chapterEndFrame - HOOK_INTRO_FRAMES)
      : Math.max(90, chapterEndFrame - chapterStartFrame - BUMPER_FRAMES);

  const outroAge = Math.max(0, frame - outroStart);
  const outroPop = spring({ frame: outroAge, fps, config: { damping: 12, stiffness: 130 } });

  return (
    <AbsoluteFill style={{ direction: "rtl", fontFamily: BODY_FONT, color: C.white, overflow: "hidden" }}>
      {/* Audio */}
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} volume={1.0} /> : null}
      {props.newsBedFile ? (
        <Audio
          src={staticFile(props.newsBedFile)}
          volume={(f) => {
            if (f < 45) return interpolate(f, [0, 45], [0.16, 0.06], clamp);
            if (f > outroStart - 15) return interpolate(f, [outroStart - 15, outroStart + 15], [0.06, 0.16], clamp);
            return 0.06;
          }}
          loop
        />
      ) : null}
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.3} /> : null}
      {props.whooshFile ? (
        <>
          <Sequence from={Math.max(0, HOOK_INTRO_FRAMES - 8)} durationInFrames={18}>
            <Audio src={staticFile(props.whooshFile)} volume={0.24} />
          </Sequence>
          {chapters.slice(1).map((ch, idx) => (
            <Sequence key={idx} from={Math.max(0, Math.round(ch.startSec * fps))} durationInFrames={18}>
              <Audio src={staticFile(props.whooshFile!)} volume={0.24} />
            </Sequence>
          ))}
        </>
      ) : null}
      {props.outroStingFile && outroStart > 0 ? (
        <Sequence from={outroStart} durationInFrames={45}>
          <Audio src={staticFile(props.outroStingFile)} volume={0.3} />
        </Sequence>
      ) : null}

      <CyberCanvas accent={theme.accent} secondary={theme.secondary} glow={theme.glow} isEmerald={isEmerald} isMystery={isMystery} />

      {inHookIntro ? (
        <HookIntro
          brandName={props.brandName}
          brandLogo={props.brandLogo}
          toolName={props.toolName}
          episodeBadge={props.episodeBadge}
          thumbnailHook={props.thumbnailHook || props.title}
          subtitle={props.subtitle}
          introFrames={HOOK_INTRO_FRAMES}
        />
      ) : inOutro ? (
        /* 16:9 YouTube End Screen (leaves clean space on left/right for YT end-screen cards) */
        <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, textAlign: "center", padding: 80 }}>
          {props.brandLogo ? (
            <div
              style={{
                width: 280,
                height: 280,
                borderRadius: "50%",
                overflow: "hidden",
                border: "5px solid #00E5FF",
                boxShadow: "0 0 80px rgba(0,229,255,0.5)",
                transform: `scale(${outroPop})`,
              }}
            >
              <Img src={staticFile(props.brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ) : null}
          <div style={{ fontFamily: DISPLAY_FONT, fontSize: 72, fontWeight: 900, color: C.white }}>{props.brandName}</div>
          <div style={{ fontFamily: BODY_FONT, fontSize: 32, fontWeight: 700, color: "#00E5FF", maxWidth: 1080 }}>{props.outroCta}</div>
          <div style={{ fontFamily: BODY_FONT, fontSize: 25, color: "#94A3B8" }}>اشترك في القناة وفعل الجرس عشان يوصلك كل شرح جديد على الهادي 🔔</div>
        </AbsoluteFill>
      ) : inChapterBumper && activeChapter ? (
        <>
          <ChapterBumper
            chapterNum={theme.num}
            chapterTitle={activeChapter.chapterTitle}
            heading={activeChapter.heading}
            accent={theme.accent}
            glow={theme.glow}
            ageFrames={chapterAge}
            bumperFrames={BUMPER_FRAMES}
          />
          <ChapterProgressBar chapters={chapters} currentSec={currentSec} totalSec={totalSec} accent={theme.accent} />
        </>
      ) : activeChapter ? (
        <>
          <TopHud
            brandName={props.brandName}
            brandLogo={props.brandLogo}
            toolName={props.toolName}
            chapterTitle={activeChapter.chapterTitle}
            accent={theme.accent}
            glow={theme.glow}
          />
          <div style={{ position: "absolute", top: 120, bottom: 180, left: 72, right: 72 }}>
            <ChapterSlide
              chapter={activeChapter}
              ageFrames={contentAge}
              contentDurationFrames={contentDurationFrames}
              siteScreenshotFile={props.siteScreenshotFile}
              toolName={props.toolName}
              toolUrl={props.toolUrl}
            />
          </div>
          <KineticCaptionBar captions={props.captions || []} currentSec={currentSec} accent={theme.accent} glow={theme.glow} />
          <ChapterProgressBar chapters={chapters} currentSec={currentSec} totalSec={totalSec} accent={theme.accent} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** 16:9 (1920x1080) Scroll-Stopping YouTube Thumbnail */
export const TechLongFormCover: React.FC<LongFormVideoProps> = (props) => {
  const isEmerald = props.brandStyle === "emerald-wealth";
  const isMystery = props.brandStyle === "mystery-amber";
  const primary = isEmerald ? "#F5C451" : isMystery ? "#FF8A00" : "#00E5FF";
  const secondary = isEmerald ? "#10B981" : isMystery ? "#D946EF" : "#A855F7";
  const glow = isEmerald ? "245,196,81" : isMystery ? "255,138,0" : "0,229,255";
  const badgeBg = isEmerald ? "rgba(16,185,129,0.28)" : isMystery ? "rgba(217,70,239,0.28)" : "rgba(139,92,246,0.28)";
  const cardBg = isEmerald ? "rgba(7,24,18,0.82)" : isMystery ? "rgba(18,10,40,0.84)" : "rgba(10,16,36,0.78)";
  return (
  <AbsoluteFill style={{ direction: "rtl", fontFamily: BODY_FONT, color: C.white, overflow: "hidden" }}>
    <CyberCanvas accent={primary} secondary={secondary} glow={glow} isEmerald={isEmerald} isMystery={isMystery} />
    <div
      style={{
        position: "absolute",
        inset: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 54,
      }}
    >
      {/* Right side: Bold YouTube Thumbnail Hook + Tool Badge */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              backgroundColor: primary,
              color: "#050814",
              padding: "10px 26px",
              borderRadius: 999,
              fontFamily: DISPLAY_FONT,
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            {props.episodeBadge || "الشرح الكامل"}
          </span>
          <span
            style={{
              backgroundColor: badgeBg,
              border: `2px solid ${secondary}`,
              color: "#FFFFFF",
              padding: "10px 26px",
              borderRadius: 999,
              fontFamily: DISPLAY_FONT,
              fontSize: 30,
              fontWeight: 900,
              direction: "ltr",
            }}
          >
            {props.toolName}
          </span>
        </div>

        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: (props.thumbnailHook || props.title).length > 36 ? 82 : 96,
            fontWeight: 900,
            lineHeight: 1.18,
            color: "#FFFFFF",
            textShadow: "0 12px 40px rgba(0,0,0,0.85)",
          }}
        >
          {props.thumbnailHook || props.title}
        </div>

        <div style={{ fontFamily: BODY_FONT, fontSize: 36, fontWeight: 700, color: primary, lineHeight: 1.35 }}>
          {props.subtitle}
        </div>
      </div>

      {/* Left side: Large Glowing Astronaut Logo + Brand Name */}
      <div
        style={{
          flex: "0 0 540px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          backgroundColor: cardBg,
          border: `3px solid rgba(${glow},0.48)`,
          borderRadius: 42,
          padding: "46px 36px",
          boxShadow: `0 30px 90px rgba(0,0,0,0.65), 0 0 60px rgba(${glow},0.2)`,
        }}
      >
        {props.brandLogo ? (
          <div
            style={{
              width: 340,
              height: 340,
              borderRadius: "50%",
              overflow: "hidden",
              border: `6px solid ${primary}`,
              boxShadow: `0 0 60px rgba(${glow},0.45)`,
            }}
          >
            <Img src={staticFile(props.brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : null}
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 44, fontWeight: 900, color: C.white }}>{props.brandName}</div>
      </div>
    </div>
  </AbsoluteFill>
  );
};
