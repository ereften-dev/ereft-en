import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { SegmentReelProps, SegmentRow } from "./types";
import {
  BODY_FONT,
  C,
  COVER_INTRO_FRAMES,
  DISPLAY_FONT,
  INTRO,
  KineticBackground,
  Outro,
  Ticker,
  clamp,
  formatNumber,
} from "./NewsReel";
import { SegmentCover } from "./Cover";
import { SAFE, SafeZoneGuide } from "./safe";
import { brandVars, SegThemeContext, themeFor, useSegTheme } from "./themes";

/*
 * Daily & weekly fixed segments: gold & dollar prices (with delta vs yesterday),
 * Egypt weather, today's fixtures, Egyptian league results, top 5 & weekly summary.
 */

const ROW_GAP = 20;

const rowHeight = (count: number) => (count > 6 ? 124 : count > 5 ? 150 : count > 3 ? 168 : count > 2 ? 210 : 240);

/** Label on the right, big text value on the left (prayer time, "فاضل 12 يوم", tech explainers). */
const StatRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: age - 6, fps, config: { damping: 11, stiffness: 170 } });
  const flash = interpolate(age - 6, [0, 14], [1, 0], clamp);
  const valLen = (row.valueText || "").length;
  const valSize = valLen > 14 ? 32 : valLen > 9 ? 40 : h > 170 ? 60 : 50;
  const subLen = (row.sub || "").length;
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 18,
        padding: "12px 30px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        borderRight: `10px solid ${T.accent}`,
        boxShadow: `0 14px 36px rgba(0,0,0,0.45), 0 0 ${30 * flash}px rgba(${T.glow},${0.6 * flash})`,
        overflow: "hidden",
      }}
    >
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, minWidth: 0, overflow: "hidden" }}>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: (row.label || "").length > 16 ? 32 : 38,
            fontWeight: 800,
            color: C.white,
            lineHeight: 1.4,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {row.label}
        </div>
        {row.sub ? (
          <div
            style={{
              fontFamily: BODY_FONT,
              fontSize: subLen > 45 ? 21 : 24,
              fontWeight: 600,
              color: C.muted,
              lineHeight: 1.32,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {row.sub}
          </div>
        ) : null}
      </div>
      <div
        style={{
          flex: "0 1 auto",
          maxWidth: "44%",
          textAlign: "left",
          fontFamily: DISPLAY_FONT,
          fontSize: valSize,
          fontWeight: 900,
          lineHeight: 1.45, // Arabic tails (ج ي ع) were cut at 1.15
          color: T.accent,
          transform: `scale(${interpolate(pop, [0, 1], [0.6, 1])})`,
          opacity: pop,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {row.valueText}
      </div>
    </div>
  );
};

/** Year badge + what happened ("حصل في زي النهاردة"). */
const EventRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const badge = spring({ frame: age - 2, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <div
      style={{
        minHeight: h,
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "18px 26px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      <div
        style={{
          flex: "0 0 auto",
          backgroundColor: T.accent,
          color: T.onAccent,
          borderRadius: 18,
          padding: "12px 22px",
          fontFamily: DISPLAY_FONT,
          fontSize: 48,
          fontWeight: 900,
          direction: "ltr",
          transform: `scale(${badge})`,
        }}
      >
        {row.year}
      </div>
      <div style={{ fontFamily: DISPLAY_FONT, fontSize: (row.text || "").length > 60 ? 34 : 38, fontWeight: 800, color: C.white, lineHeight: 1.35 }}>
        {row.text}
      </div>
    </div>
  );
};

const PriceRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const count = interpolate(age, [4, 4 + fps * 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const flash = interpolate(age - (4 + fps * 1.1), [0, 12], [1, 0], clamp);
  const hasDelta = Boolean(row.deltaLabel);
  const deltaBg =
    row.delta && row.delta > 0
      ? "rgba(16,185,129,0.22)"
      : row.delta && row.delta < 0
      ? "rgba(230,57,70,0.22)"
      : "rgba(148,163,184,0.2)";
  const deltaFg =
    row.delta && row.delta > 0 ? "#34D399" : row.delta && row.delta < 0 ? "#FF6B78" : C.muted;

  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 34px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        borderRight: `10px solid ${T.accent}`,
        boxShadow: `0 14px 36px rgba(0,0,0,0.45), 0 0 ${36 * flash}px rgba(${T.glow},${0.7 * flash})`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 42, fontWeight: 800, color: C.white }}>{row.label}</div>
        {hasDelta ? (
          <div
            style={{
              alignSelf: "flex-start",
              backgroundColor: deltaBg,
              color: deltaFg,
              borderRadius: 999,
              padding: "4px 16px",
              fontFamily: BODY_FONT,
              fontSize: 26,
              fontWeight: 700,
              direction: "ltr",
              unicodeBidi: "isolate",
            }}
          >
            {row.deltaLabel}
          </div>
        ) : null}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <span
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: h > 170 ? 82 : 70,
            fontWeight: 900,
            color: T.accent,
            direction: "ltr",
            unicodeBidi: "isolate",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatNumber((row.value || 0) * count, row.decimals || 0)}
        </span>
        <span style={{ fontFamily: BODY_FONT, fontSize: 32, fontWeight: 700, color: C.muted }}>{row.suffix}</span>
      </div>
    </div>
  );
};

const WeatherRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: age - 4, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 30px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        borderRight: "10px solid #38BDF8",
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ fontSize: 56, transform: `scale(${pop})` }}>{row.icon || "🌤️"}</div>
        <div>
          <div style={{ fontFamily: DISPLAY_FONT, fontSize: 44, fontWeight: 900, color: C.white }}>{row.city}</div>
          <div style={{ fontFamily: BODY_FONT, fontSize: 28, fontWeight: 700, color: C.muted }}>{row.condition}</div>
        </div>
      </div>
      <div
        style={{
          direction: "ltr",
          display: "flex",
          alignItems: "baseline",
          gap: 14,
          backgroundColor: "rgba(56,189,248,0.16)",
          border: "2px solid rgba(56,189,248,0.45)",
          borderRadius: 20,
          padding: "12px 24px",
        }}
      >
        <span style={{ fontFamily: DISPLAY_FONT, fontSize: 64, fontWeight: 900, color: T.accent }}>{row.tempMax}°</span>
        <span style={{ fontFamily: BODY_FONT, fontSize: 36, fontWeight: 700, color: C.muted }}>/ {row.tempMin}°</span>
      </div>
    </div>
  );
};

const FixtureRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const badgeIn = spring({ frame: age - 8, fps, config: { damping: 12, stiffness: 160 } });
  const team = (name: string | undefined) => (
    <div
      style={{
        flex: 1,
        textAlign: "center",
        fontFamily: DISPLAY_FONT,
        fontSize: (name || "").length > 12 ? 34 : 42,
        fontWeight: 800,
        color: C.white,
        lineHeight: 1.2,
      }}
    >
      {name}
    </div>
  );
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "0 22px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        borderRight: `8px solid ${T.accent}`,
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      {team(row.home)}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          backgroundColor: T.accent,
          color: T.onAccent,
          borderRadius: 18,
          padding: "10px 20px",
          minWidth: 205,
          transform: `scale(${interpolate(badgeIn, [0, 1], [0.5, 1])})`,
          opacity: badgeIn,
        }}
      >
        <span style={{ fontFamily: DISPLAY_FONT, fontSize: 38, fontWeight: 900 }}>{row.kickoff}</span>
        {row.leagueName ? (
          <span style={{ fontFamily: BODY_FONT, fontSize: 20, fontWeight: 700, opacity: 0.85 }}>{row.leagueName}</span>
        ) : null}
      </div>
      {team(row.away)}
    </div>
  );
};

const MatchRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const scoreIn = spring({ frame: age - 10, fps, config: { damping: 10, stiffness: 170 } });
  const hs = row.homeScore ?? 0;
  const as = row.awayScore ?? 0;
  const team = (name: string | undefined, won: boolean) => (
    <div
      style={{
        flex: 1,
        textAlign: "center",
        fontFamily: DISPLAY_FONT,
        fontSize: (name || "").length > 12 ? 36 : 44,
        fontWeight: won ? 900 : 700,
        color: won ? C.white : C.muted,
        lineHeight: 1.2,
      }}
    >
      {name}
    </div>
  );
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "0 22px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      {team(row.home, hs > as)}
      <div
        style={{
          direction: "ltr",
          display: "flex",
          alignItems: "center",
          gap: 10,
          backgroundColor: "#10B981",
          color: C.bg,
          borderRadius: 18,
          padding: "10px 24px",
          fontFamily: DISPLAY_FONT,
          fontSize: 62,
          fontWeight: 900,
          transform: `scale(${interpolate(scoreIn, [0, 1], [0.4, 1])})`,
          opacity: scoreIn,
          minWidth: 190,
          justifyContent: "center",
        }}
      >
        {/* home team is on the right in RTL, so its score goes on the right */}
        <span>{as}</span>
        <span style={{ fontSize: 44 }}>-</span>
        <span>{hs}</span>
      </div>
      {team(row.away, as > hs)}
    </div>
  );
};

const HeadlineRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const T = useSegTheme();
  const { fps } = useVideoConfig();
  const badge = spring({ frame: age - 2, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "0 26px",
        backgroundColor: T.card,
        borderRadius: T.radius,
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      <div
        style={{
          flex: "0 0 auto",
          width: 92,
          height: 92,
          borderRadius: "50%",
          backgroundColor: row.rank === 1 ? C.red : T.accent,
          color: row.rank === 1 ? C.white : T.onAccent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: DISPLAY_FONT,
          fontSize: 56,
          fontWeight: 900,
          transform: `scale(${badge}) rotate(${interpolate(badge, [0, 1], [-90, 0])}deg)`,
        }}
      >
        {row.rank}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: DISPLAY_FONT,
          fontSize: (row.text || "").length > 52 ? 32 : (row.text || "").length > 34 ? 36 : 42,
          fontWeight: 800,
          color: C.white,
          lineHeight: 1.28,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {row.text}
      </div>
    </div>
  );
};

export const SegmentReel: React.FC<SegmentReelProps> = (props) => {
  const T = themeFor(props.segmentType);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const outroFrames = props.outroFrames || 72;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const rows = props.rows || [];
  // Rows fit between the title and the ticker, inside the safe area (owner 2026-12-07).
  const titleTop = SAFE.top + 92;
  const titleFont = props.title.length > 40 ? 52 : 60;
  const titleLines = Math.max(1, Math.ceil(props.title.length / (titleFont > 55 ? 22 : 28)));
  const titleBlock = titleLines * titleFont * 1.25 + 8 + 12 + 44 + 26;
  const rowsBottom = SAFE.bottom + 92 + 20; // ticker + gap (no captions in segments: the rows show the words)
  const rowsSpace = 1920 - titleTop - titleBlock - rowsBottom;
  const h = Math.max(84, Math.min(rowHeight(rows.length), Math.floor((rowsSpace - ROW_GAP * Math.max(0, rows.length - 1)) / Math.max(1, rows.length))));

  const hud = spring({ frame: frame - INTRO + 2, fps, config: { damping: 14, stiffness: 130 } });
  const titleIn = spring({ frame: frame - INTRO + 4, fps, config: { damping: 14, stiffness: 140 } });
  const fadeOut = interpolate(frame, [outroStart - 8, outroStart + 4], [1, 0], clamp);
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100);
  const titleWords = props.title.split(/\s+/).filter(Boolean);

  return (
    <SegThemeContext.Provider value={T}>
    <AbsoluteFill style={{ ...brandVars(props.brandStyle), backgroundColor: T.base[0], fontFamily: BODY_FONT, direction: "rtl", color: C.white, overflow: "hidden" }}>
      {/* === AUDIO (with ducking + row pop & outro SFX) === */}
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} volume={1.0} /> : null}
      {props.newsBedFile ? (
        <Audio
          src={staticFile(props.newsBedFile)}
          volume={(f) => {
            const bed = props.silent ? 0.42 : 0.085; // no voice to duck under: the music carries the video
            if (f < INTRO + 10) return interpolate(f, [0, INTRO + 10], [0.22, bed], clamp);
            if (f > outroStart - 12) return interpolate(f, [outroStart - 12, outroStart + 6], [bed, 0.2], clamp);
            return bed;
          }}
          loop
        />
      ) : null}
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.32} /> : null}
      {props.popFile
        ? rows.map((row, i) => {
            const start = Math.max(INTRO + 10, Math.round(row.startSec * fps));
            if (start >= outroStart) return null;
            return (
              <Sequence key={`pop-${i}`} from={start} durationInFrames={12}>
                <Audio src={staticFile(props.popFile!)} volume={0.26} />
              </Sequence>
            );
          })
        : null}
      {props.outroStingFile && outroStart > 0 ? (
        <Sequence from={outroStart} durationInFrames={36}>
          <Audio src={staticFile(props.outroStingFile)} volume={0.3} />
        </Sequence>
      ) : null}

      <KineticBackground theme={T} />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.25) 60%, rgba(0,0,0,0.85) 86%)",
        }}
      />

      {/* Top bar */}
      <div
        style={{
          position: "absolute",
          top: SAFE.top,
          left: SAFE.side,
          right: SAFE.side,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: hud,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            backgroundColor: "rgba(var(--brand-card-rgb, 19,26,42),0.92)",
            border: `2px solid rgba(${T.glow},0.7)`,
            padding: "10px 26px 10px 12px",
            borderRadius: 999,
            transform: `translateX(${interpolate(hud, [0, 1], [260, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              flex: "0 0 auto",
              borderRadius: "50%",
              overflow: "hidden",
              backgroundColor: props.brandLogo ? "#050814" : T.accent,
              border: props.brandLogo ? `2px solid ${T.accent}` : "none",
              color: T.onAccent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: DISPLAY_FONT,
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            {props.brandLogo ? <Img src={staticFile(props.brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (props.brandMark || "؟")}
          </div>
          <span style={{ fontFamily: DISPLAY_FONT, fontSize: props.brandName.length > 14 ? 26 : 34, fontWeight: 900, whiteSpace: "nowrap" }}>
            {props.brandName}
          </span>
        </div>
        <div
          style={{
            backgroundColor: T.accent,
            color: T.onAccent,
            padding: "12px 28px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 30,
            fontWeight: 800,
            transform: `translateX(${interpolate(hud, [0, 1], [-260, 0])}px)`,
          }}
        >
          {props.segmentLabel}
        </div>
      </div>

      {/* Title */}
      <div style={{ position: "absolute", top: titleTop, left: SAFE.side, right: SAFE.side, opacity: fadeOut }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: T.titleAlign === "center" ? "center" : "flex-start",
            textAlign: T.titleAlign,
            gap: "0 18px",
            fontFamily: DISPLAY_FONT,
            fontSize: titleFont,
            fontWeight: 900,
            lineHeight: 1.25,
          }}
        >
          {titleWords.map((w, i) => {
            const s = spring({ frame: frame - INTRO + 4 - i, fps, config: { damping: 13, stiffness: 170 } });
            return (
              <span
                key={i}
                style={{ display: "inline-block", opacity: s, transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)` }}
              >
                {w}
              </span>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 10,
            marginRight: T.titleAlign === "center" ? "auto" : 0,
            marginLeft: T.titleAlign === "center" ? "auto" : 0,
            height: 8,
            width: `${interpolate(titleIn, [0, 1], [0, 44])}%`,
            backgroundColor: T.accent,
            borderRadius: 4,
          }}
        />
        <div style={{ marginTop: 12, fontSize: 28, fontWeight: 500, color: C.muted, opacity: titleIn, textAlign: T.titleAlign, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{props.note}</div>
      </div>

      {/* Rows */}
      <div
        style={{
          position: "absolute",
          top: titleTop + titleBlock,
          left: SAFE.side,
          right: SAFE.side,
          display: "flex",
          flexDirection: "column",
          gap: ROW_GAP,
          opacity: fadeOut,
        }}
      >
        {rows.map((row, i) => {
          const start = Math.max(INTRO + 10, Math.round(row.startSec * fps));
          const age = frame - start;
          const s = spring({ frame: age, fps, config: { damping: 14, stiffness: 150 } });
          return (
            <div
              key={i}
              style={{
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [-140, 0])}px) scale(${interpolate(s, [0, 1], [0.92, 1])})`,
              }}
            >
              {row.kind === "price" ? (
                <PriceRow row={row} age={age} h={h} />
              ) : row.kind === "weather" ? (
                <WeatherRow row={row} age={age} h={h} />
              ) : row.kind === "fixture" ? (
                <FixtureRow row={row} age={age} h={h} />
              ) : row.kind === "match" ? (
                <MatchRow row={row} age={age} h={h} />
              ) : row.kind === "stat" ? (
                <StatRow row={row} age={age} h={h} />
              ) : row.kind === "event" ? (
                <EventRow row={row} age={age} h={h} />
              ) : (
                <HeadlineRow row={row} age={age} h={h} />
              )}
            </div>
          );
        })}
      </div>

      <Ticker
        text={props.tickerText || props.note}
        label={props.segmentLabel}
        date={props.dateLabel}
        accent={T.accent}
        fg={T.onAccent}
        hideFrom={outroStart}
      />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 10, backgroundColor: "rgba(255,255,255,0.12)" }}>
        <div style={{ width: `${progressPct}%`, height: "100%", backgroundColor: T.accent }} />
      </div>
      <Outro start={outroStart} brandName={props.brandName} cta={props.outroCta} tagline={props.tagline} mark={props.brandMark || "؟"} logo={props.brandLogo} theme={T} />
      {frame < COVER_INTRO_FRAMES ? <SegmentCover {...props} /> : null}
      <SafeZoneGuide show={props.showSafeZone} />
    </AbsoluteFill>
    </SegThemeContext.Provider>
  );
};
