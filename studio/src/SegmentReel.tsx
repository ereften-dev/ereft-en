import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { SegmentReelProps, SegmentRow } from "./types";
import {
  BODY_FONT,
  C,
  Captions,
  DISPLAY_FONT,
  INTRO,
  Intro,
  KineticBackground,
  Outro,
  Ticker,
  clamp,
  formatNumber,
} from "./NewsReel";

/*
 * Daily fixed segments (owner 2026-12-06): gold and dollar prices, Egyptian
 * league results, top 5 news of the day. Same look as the news reel; rows
 * appear one by one while the voice reads them, and stay on screen.
 */

const ROW_GAP = 20;

const rowHeight = (count: number) => (count > 5 ? 150 : count > 3 ? 168 : count > 2 ? 210 : 240);

const PriceRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
  const { fps } = useVideoConfig();
  const count = interpolate(age, [4, 4 + fps * 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const flash = interpolate(age - (4 + fps * 1.1), [0, 12], [1, 0], clamp);
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 34px",
        backgroundColor: "rgba(19,26,42,0.94)",
        borderRadius: 24,
        borderRight: `10px solid ${C.gold}`,
        boxShadow: `0 14px 36px rgba(0,0,0,0.45), 0 0 ${36 * flash}px rgba(255,183,3,${0.7 * flash})`,
      }}
    >
      <div style={{ fontFamily: DISPLAY_FONT, fontSize: 44, fontWeight: 800, color: C.white }}>{row.label}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <span
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: h > 170 ? 84 : 72,
            fontWeight: 900,
            color: C.gold,
            direction: "ltr",
            unicodeBidi: "isolate",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatNumber((row.value || 0) * count, row.decimals || 0)}
        </span>
        <span style={{ fontFamily: BODY_FONT, fontSize: 34, fontWeight: 700, color: C.muted }}>{row.suffix}</span>
      </div>
    </div>
  );
};

const MatchRow: React.FC<{ row: SegmentRow; age: number; h: number }> = ({ row, age, h }) => {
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
        backgroundColor: "rgba(19,26,42,0.94)",
        borderRadius: 24,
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
        backgroundColor: "rgba(19,26,42,0.94)",
        borderRadius: 24,
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
      }}
    >
      <div
        style={{
          flex: "0 0 auto",
          width: 92,
          height: 92,
          borderRadius: "50%",
          backgroundColor: row.rank === 1 ? C.red : C.gold,
          color: row.rank === 1 ? C.white : C.bg,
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
          fontFamily: DISPLAY_FONT,
          fontSize: (row.text || "").length > 34 ? 38 : 44,
          fontWeight: 800,
          color: C.white,
          lineHeight: 1.3,
        }}
      >
        {row.text}
      </div>
    </div>
  );
};

export const SegmentReel: React.FC<SegmentReelProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const outroFrames = props.outroFrames || 72;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const rows = props.rows || [];
  const h = rowHeight(rows.length);

  const hud = spring({ frame: frame - INTRO + 2, fps, config: { damping: 14, stiffness: 130 } });
  const titleIn = spring({ frame: frame - INTRO - 4, fps, config: { damping: 14, stiffness: 140 } });
  const fadeOut = interpolate(frame, [outroStart - 8, outroStart + 4], [1, 0], clamp);
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100);
  const titleWords = props.title.split(/\s+/).filter(Boolean);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: BODY_FONT, direction: "rtl", color: C.white, overflow: "hidden" }}>
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} volume={1.0} /> : null}
      {props.newsBedFile ? <Audio src={staticFile(props.newsBedFile)} volume={0.12} loop /> : null}
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.32} /> : null}

      <KineticBackground />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,15,25,0.7) 0%, rgba(11,15,25,0.2) 30%, rgba(11,15,25,0.35) 60%, rgba(11,15,25,0.96) 86%)",
        }}
      />

      {/* Top bar */}
      <div
        style={{
          position: "absolute",
          top: 84,
          left: 44,
          right: 44,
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
            backgroundColor: "rgba(19,26,42,0.92)",
            border: "2px solid rgba(255,183,3,0.7)",
            padding: "10px 26px 10px 12px",
            borderRadius: 999,
            transform: `translateX(${interpolate(hud, [0, 1], [260, 0])}px)`,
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
            }}
          >
            ؟
          </div>
          <span style={{ fontFamily: DISPLAY_FONT, fontSize: 34, fontWeight: 900 }}>{props.brandName}</span>
        </div>
        <div
          style={{
            backgroundColor: C.gold,
            color: C.bg,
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
      <div style={{ position: "absolute", top: 205, left: 50, right: 50, opacity: fadeOut }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0 18px",
            fontFamily: DISPLAY_FONT,
            fontSize: 70,
            fontWeight: 900,
            lineHeight: 1.25,
          }}
        >
          {titleWords.map((w, i) => {
            const s = spring({ frame: frame - INTRO - 4 - i * 3, fps, config: { damping: 13, stiffness: 170 } });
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
            height: 8,
            width: `${interpolate(titleIn, [0, 1], [0, 44])}%`,
            backgroundColor: C.gold,
            borderRadius: 4,
          }}
        />
        <div style={{ marginTop: 14, fontSize: 32, fontWeight: 500, color: C.muted, opacity: titleIn }}>{props.note}</div>
      </div>

      {/* Rows */}
      <div
        style={{
          position: "absolute",
          top: 520,
          left: 44,
          right: 44,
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
              ) : row.kind === "match" ? (
                <MatchRow row={row} age={age} h={h} />
              ) : (
                <HeadlineRow row={row} age={age} h={h} />
              )}
            </div>
          );
        })}
      </div>

      <Captions captions={props.captions} hideFrom={outroStart} />
      <Ticker
        text={props.tickerText || props.note}
        label={props.segmentLabel}
        date={props.dateLabel}
        accent={C.gold}
        fg={C.bg}
        hideFrom={outroStart}
      />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 10, backgroundColor: "rgba(255,255,255,0.12)" }}>
        <div style={{ width: `${progressPct}%`, height: "100%", backgroundColor: C.gold }} />
      </div>
      <Outro start={outroStart} brandName={props.brandName} cta={props.outroCta} tagline={props.tagline} />
      <Intro accent={C.gold} />
    </AbsoluteFill>
  );
};
