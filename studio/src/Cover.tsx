import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type { NewsReelProps, SegmentReelProps } from "./types";
import { BODY_FONT, C, DISPLAY_FONT, KineticBackground } from "./NewsReel";

/**
 * Scroll-stopping 9:16 cover thumbnails (1080x1920) rendered via `remotion still`
 * right after each video so TikTok, Instagram Reels, and YouTube Shorts profiles
 * stay visually consistent.
 */

const BrandPill: React.FC<{ brandName: string }> = ({ brandName }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 16,
      backgroundColor: "rgba(19,26,42,0.95)",
      border: `3px solid ${C.gold}`,
      padding: "12px 30px 12px 14px",
      borderRadius: 999,
      boxShadow: "0 14px 36px rgba(0,0,0,0.5)",
    }}
  >
    <div
      style={{
        width: 56,
        height: 56,
        borderRadius: "50%",
        backgroundColor: C.gold,
        color: C.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: DISPLAY_FONT,
        fontSize: 38,
        fontWeight: 900,
      }}
    >
      ؟
    </div>
    <span style={{ fontFamily: DISPLAY_FONT, fontSize: 38, fontWeight: 900, color: C.white }}>{brandName}</span>
  </div>
);

export const NewsCover: React.FC<NewsReelProps> = (props) => {
  const accent = props.isBreaking ? C.red : C.gold;
  const coverText = (props.hook || props.headline || "").trim();
  const hasImage = props.mediaMode === "image" && props.imageFiles && props.imageFiles.length > 0;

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
      {hasImage ? (
        <Img
          src={staticFile(props.imageFiles[0])}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.65) saturate(1.1)" }}
        />
      ) : (
        <KineticBackground />
      )}

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,15,25,0.85) 0%, rgba(11,15,25,0.35) 36%, rgba(11,15,25,0.92) 78%, rgba(11,15,25,0.98) 100%)",
        }}
      />

      {/* Decorative accent border */}
      <div
        style={{
          position: "absolute",
          inset: 28,
          borderRadius: 36,
          border: `4px solid ${accent}`,
          opacity: 0.55,
          pointerEvents: "none",
        }}
      />

      {/* Top Bar */}
      <div
        style={{
          position: "absolute",
          top: 90,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <BrandPill brandName={props.brandName} />
        <div
          style={{
            backgroundColor: props.categoryBg || C.red,
            color: props.categoryFg || C.white,
            padding: "14px 32px",
            borderRadius: 999,
            fontFamily: DISPLAY_FONT,
            fontSize: 34,
            fontWeight: 900,
            boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
          }}
        >
          {props.category}
        </div>
      </div>

      {/* Center Punchy Headline / Hook */}
      <div
        style={{
          position: "absolute",
          left: 64,
          right: 64,
          bottom: 340,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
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
              color: C.gold,
              lineHeight: 1.35,
              textShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            {props.headline}
          </div>
        ) : null}
      </div>

      {/* Bottom Tagline */}
      <div
        style={{
          position: "absolute",
          bottom: 96,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid rgba(255,255,255,0.2)",
          paddingTop: 26,
        }}
      >
        <span style={{ fontFamily: BODY_FONT, fontSize: 34, fontWeight: 700, color: C.muted }}>{props.tagline}</span>
        <span style={{ fontFamily: DISPLAY_FONT, fontSize: 30, fontWeight: 800, color: C.gold }}>{props.dateLabel}</span>
      </div>
    </AbsoluteFill>
  );
};

export const SegmentCover: React.FC<SegmentReelProps> = (props) => {
  const previewRows = (props.rows || []).slice(0, 3);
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
      <KineticBackground />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(255,183,3,0.16) 0%, rgba(11,15,25,0.88) 62%, rgba(11,15,25,0.98) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 28,
          borderRadius: 36,
          border: `4px solid ${C.gold}`,
          opacity: 0.55,
          pointerEvents: "none",
        }}
      />

      {/* Top Bar */}
      <div
        style={{
          position: "absolute",
          top: 90,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <BrandPill brandName={props.brandName} />
        <div
          style={{
            backgroundColor: C.gold,
            color: C.bg,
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
      <div
        style={{
          position: "absolute",
          top: 320,
          left: 64,
          right: 64,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        <div style={{ width: 140, height: 12, borderRadius: 6, backgroundColor: C.gold }} />
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 94,
            fontWeight: 900,
            lineHeight: 1.22,
            color: C.white,
            textShadow: "0 12px 36px rgba(0,0,0,0.8)",
          }}
        >
          {props.title}
        </div>
        <div style={{ fontFamily: BODY_FONT, fontSize: 38, fontWeight: 700, color: C.gold }}>{props.dateLabel}</div>

        {/* Preview badges */}
        {previewRows.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 28 }}>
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
                    backgroundColor: "rgba(19,26,42,0.92)",
                    borderRight: `8px solid ${C.gold}`,
                    borderRadius: 20,
                    padding: "22px 28px",
                    fontFamily: DISPLAY_FONT,
                    fontSize: 40,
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
          position: "absolute",
          bottom: 96,
          left: 64,
          right: 64,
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
    </AbsoluteFill>
  );
};
