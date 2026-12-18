import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type { NewsReelProps, SegmentReelProps } from "./types";
import { BODY_FONT, C, DISPLAY_FONT, KineticBackground } from "./NewsReel";
import { brandThemeFor, brandVars, themeFor } from "./themes";
import { SAFE, SafeZoneGuide } from "./safe";

/**
 * Everything on the cover sits inside the safe area (owner 2026-12-08): the platform buttons cover the
 * edges in the first frames, and the Instagram profile grid crops the cover to 3:4 (about 240 px off top and bottom).
 */
const safeFrame: React.CSSProperties = {
  position: "absolute",
  top: SAFE.top,
  bottom: SAFE.bottom,
  left: SAFE.side,
  right: SAFE.side,
  display: "flex",
  flexDirection: "column",
  gap: 36,
};

/**
 * Scroll-stopping 9:16 cover thumbnails (1080x1920) rendered via `remotion still`
 * right after each video so TikTok, Instagram Reels, and YouTube Shorts profiles
 * stay visually consistent.
 */

const BrandPill: React.FC<{ brandName: string; mark?: string; logo?: string; accent?: string; onAccent?: string; cardBg?: string }> = ({
  brandName,
  mark = "؟",
  logo,
  accent = C.gold,
  onAccent = C.bg,
  cardBg = "rgba(19,26,42,0.95)",
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 16,
      backgroundColor: cardBg,
      border: `3px solid ${accent}`,
      padding: "10px 26px 10px 12px",
      borderRadius: 999,
      boxShadow: "0 14px 36px rgba(0,0,0,0.5)",
      maxWidth: 620,
    }}
  >
    <div
      style={{
        width: 60,
        height: 60,
        flex: "0 0 auto",
        borderRadius: "50%",
        overflow: "hidden",
        backgroundColor: logo ? "#050814" : accent,
        border: logo ? `2px solid ${accent}` : "none",
        color: onAccent,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: DISPLAY_FONT,
        fontSize: 36,
        fontWeight: 900,
      }}
    >
      {logo ? <Img src={staticFile(logo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : mark}
    </div>
    <span style={{ fontFamily: DISPLAY_FONT, fontSize: brandName.length > 14 ? 30 : 38, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>
      {brandName}
    </span>
  </div>
);

export const NewsCover: React.FC<NewsReelProps> = (props) => {
  const T = brandThemeFor(props.brandStyle);
  const accent = props.isBreaking ? C.red : T.accent;
  const coverText = (props.hook || props.headline || "").trim();
  const hasImage = props.mediaMode === "image" && props.imageFiles && props.imageFiles.length > 0;

  return (
    <AbsoluteFill
      style={{
        ...brandVars(props.brandStyle),
        backgroundColor: T.base[0],
        fontFamily: BODY_FONT,
        direction: "rtl",
        color: C.white,
        overflow: "hidden",
      }}
    >
      {hasImage ? (
        <Img
          src={staticFile(props.imageFiles[0])}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.65) saturate(1.1)" }}
        />
      ) : (
        <KineticBackground theme={T} />
      )}

      <AbsoluteFill
        style={{
          background:
            props.brandStyle === "cyber-tech"
              ? "linear-gradient(180deg, rgba(5,8,20,0.82) 0%, rgba(5,8,20,0.28) 38%, rgba(5,8,20,0.92) 78%, rgba(5,8,20,0.98) 100%)"
              : "linear-gradient(180deg, rgba(var(--brand-bg-rgb, 11,15,25),0.85) 0%, rgba(var(--brand-bg-rgb, 11,15,25),0.35) 36%, rgba(var(--brand-bg-rgb, 11,15,25),0.92) 78%, rgba(var(--brand-bg-rgb, 11,15,25),0.98) 100%)",
        }}
      />

      <div style={safeFrame}>
      {/* Top Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <BrandPill brandName={props.brandName} mark={props.brandMark || T.mark || "؟"} logo={props.brandLogo} accent={T.accent} onAccent={T.onAccent} cardBg={T.card} />
        <div
          style={{
            backgroundColor: props.categoryBg || C.red,
            color: props.categoryFg || C.white,
            padding: "14px 32px",
            borderRadius: props.brandStyle === "cyber-tech" ? 18 : 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 34,
            fontWeight: 900,
            boxShadow:
              props.brandStyle === "cyber-tech"
                ? `0 10px 28px rgba(0,0,0,0.45), 0 0 24px rgba(${T.glow},0.28)`
                : "0 12px 30px rgba(0,0,0,0.5)",
          }}
        >
          {props.category}
        </div>
      </div>

      {/* Center Punchy Headline / Hook */}
      {props.brandStyle === "cyber-tech" ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", overflow: "hidden" }}>
          <div
            style={{
              backgroundColor: "rgba(12,19,41,0.82)",
              border: `2px solid rgba(${T.glow},0.42)`,
              borderTop: `8px solid ${accent}`,
              borderRadius: 28,
              padding: "44px 40px",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              boxShadow: `0 24px 64px rgba(0,0,0,0.6), 0 0 40px rgba(${T.glow},0.14)`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: accent, boxShadow: `0 0 14px ${accent}` }} />
              <span style={{ fontFamily: BODY_FONT, fontSize: 30, fontWeight: 700, color: accent }}>تحديث تكنولوجيا</span>
            </div>
            <div
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: coverText.length > 52 ? 68 : 80,
                fontWeight: 900,
                lineHeight: 1.26,
                color: C.white,
              }}
            >
              {coverText}
            </div>
            {props.hook && props.headline && props.hook !== props.headline ? (
              <div
                style={{
                  fontFamily: BODY_FONT,
                  fontSize: 36,
                  fontWeight: 600,
                  color: "#CBD5E1",
                  lineHeight: 1.4,
                  borderRight: `5px solid #8B5CF6`,
                  paddingRight: 20,
                }}
              >
                {props.headline}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 24, overflow: "hidden" }}>
          <div
            style={{
              width: 140,
              height: 12,
              borderRadius: 6,
              backgroundColor: accent,
            }}
          />
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: coverText.length > 52 ? 78 : 92,
              fontWeight: 900,
              lineHeight: 1.24,
              color: C.white,
              textShadow: "0 12px 38px rgba(0,0,0,0.85)",
            }}
          >
            {coverText}
          </div>
          {props.hook && props.headline && props.hook !== props.headline ? (
            <div
              style={{
                fontFamily: BODY_FONT,
                fontSize: 40,
                fontWeight: 700,
                color: T.accent,
                lineHeight: 1.35,
                textShadow: "0 6px 20px rgba(0,0,0,0.85)",
              }}
            >
              {props.headline}
            </div>
          ) : null}
        </div>
      )}

      {/* Bottom Tagline */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid rgba(255,255,255,0.2)",
          paddingTop: 26,
        }}
      >
        <span style={{ fontFamily: BODY_FONT, fontSize: 34, fontWeight: 700, color: C.muted }}>{props.tagline}</span>
        <span style={{ fontFamily: DISPLAY_FONT, fontSize: 30, fontWeight: 800, color: T.accent }}>{props.dateLabel}</span>
      </div>
      </div>
      <SafeZoneGuide show={props.showSafeZone} />
    </AbsoluteFill>
  );
};

export const SegmentCover: React.FC<SegmentReelProps> = (props) => {
  const T = themeFor(props.segmentType);
  const previewRows = (props.rows || []).slice(0, 5);
  return (
    <AbsoluteFill
      style={{
        ...brandVars(props.brandStyle),
        backgroundColor: T.base[0],
        fontFamily: BODY_FONT,
        direction: "rtl",
        color: C.white,
        overflow: "hidden",
      }}
    >
      <KineticBackground theme={T} />
      <AbsoluteFill
        style={{
          background:
            `radial-gradient(circle at 50% 30%, rgba(${T.glow},0.16) 0%, rgba(0,0,0,0.72) 62%, rgba(0,0,0,0.9) 100%)`,
        }}
      />

      <div style={safeFrame}>
      {/* Top Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <BrandPill brandName={props.brandName} mark={props.brandMark || "؟"} logo={props.brandLogo} accent={T.accent} onAccent={T.onAccent} cardBg={T.card} />
        <div
          style={{
            backgroundColor: T.accent,
            color: T.onAccent,
            padding: "14px 32px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 34,
            fontWeight: 900,
          }}
        >
          {props.segmentLabel}
        </div>
      </div>

      {/* Main Title */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, overflow: "hidden" }}>
        <div style={{ width: 140, height: 12, borderRadius: 6, backgroundColor: T.accent }} />
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: (props.title || "").length > 28 ? 78 : 90,
            fontWeight: 900,
            lineHeight: 1.22,
            color: C.white,
            textShadow: "0 12px 36px rgba(0,0,0,0.8)",
          }}
        >
          {props.title}
        </div>
        <div style={{ fontFamily: BODY_FONT, fontSize: 38, fontWeight: 700, color: T.accent }}>{props.dateLabel}</div>

        {/* Preview badges */}
        {previewRows.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
            {previewRows.map((r, i) => {
              const summary =
                r.kind === "price"
                  ? `${r.label ?? ""}: ${r.value ?? ""} ${r.suffix ?? ""}${r.deltaLabel ? ` (${r.deltaLabel})` : ""}`.trim()
                  : r.kind === "weather"
                  ? `${r.icon || "🌤️"} ${r.city ?? ""}: ${r.tempMax ?? ""}° / ${r.tempMin ?? ""}°`
                  : r.kind === "fixture"
                  ? `⚽ ${r.home ?? ""} × ${r.away ?? ""} — ${r.kickoff ?? ""}`
                  : r.kind === "match"
                  ? `${r.home ?? ""} ${r.homeScore ?? 0} - ${r.awayScore ?? 0} ${r.away ?? ""}`
                  : r.kind === "stat"
                  ? `${r.label ?? ""}${r.valueText ? ` — ${r.valueText}` : ""}`
                  : r.kind === "event"
                  ? `${r.year ? `${r.year}: ` : ""}${r.text ?? ""}`
                  : `${r.rank != null ? `${r.rank}. ` : ""}${r.text ?? r.label ?? ""}`;
              if (!summary) return null;
              return (
                <div
                  key={i}
                  style={{
                    backgroundColor: T.card,
                    borderRight: `8px solid ${T.accent}`,
                    borderRadius: 20,
                    padding: "18px 26px",
                    fontFamily: DISPLAY_FONT,
                    fontSize: 36,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    fontWeight: 800,
                    color: C.white,
                    boxShadow: "0 12px 28px rgba(0,0,0,0.45)",
                  }}
                >
                  {summary}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Bottom Tagline */}
      <div
        style={{
          borderTop: "2px solid rgba(255,255,255,0.2)",
          paddingTop: 26,
          fontFamily: BODY_FONT,
          fontSize: 34,
          fontWeight: 700,
          color: C.muted,
          textAlign: "center",
        }}
      >
        {props.tagline}
      </div>
      </div>
      <SafeZoneGuide show={props.showSafeZone} />
    </AbsoluteFill>
  );
};
