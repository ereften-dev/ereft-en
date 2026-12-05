import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { NewsReelProps } from "./types";

const FONT_FAMILY = "'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif";

export const NewsReel: React.FC<NewsReelProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentSec = frame / fps;

  const outroFrames = props.outroFrames || 72;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const inOutro = frame >= outroStart;

  const outroOpacity = interpolate(
    frame,
    [outroStart - 8, outroStart + 10],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const topEnter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const headlineEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 15, stiffness: 110 },
  });

  // Active synced caption cue
  const activeCueIndex = props.captions.findIndex(
    (c) => currentSec >= c.startSec && currentSec <= c.endSec + 0.08
  );
  const activeCue = activeCueIndex >= 0 ? props.captions[activeCueIndex] : null;
  const cueAgeFrames = activeCue
    ? Math.max(0, frame - Math.round(activeCue.startSec * fps))
    : 0;
  const cuePop = spring({
    frame: cueAgeFrames,
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  // Pulsing live dot
  const pulse = 0.65 + 0.35 * Math.sin((frame / fps) * Math.PI * 3.5);
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100);

  // Image Ken Burns selector
  const images = props.imageFiles || [];
  const framesPerImage =
    images.length > 0 ? Math.max(1, Math.floor(outroStart / images.length)) : 1;
  const currentImgIdx =
    images.length > 0 ? Math.min(images.length - 1, Math.floor(frame / framesPerImage)) : 0;
  const imgLocalFrame = frame - currentImgIdx * framesPerImage;
  const kenBurnsScale = interpolate(
    imgLocalFrame,
    [0, framesPerImage],
    [1.04, 1.15],
    { extrapolateRight: "clamp" }
  );
  const kenBurnsX = interpolate(
    imgLocalFrame,
    [0, framesPerImage],
    [currentImgIdx % 2 === 0 ? -18 : 18, currentImgIdx % 2 === 0 ? 18 : -18],
    { extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0B0F19",
        fontFamily: FONT_FAMILY,
        direction: "rtl",
        color: "#FFFFFF",
        overflow: "hidden",
      }}
    >
      {/* Load Arabic Cairo Font */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap');`}</style>

      {/* === AUDIO LAYERS === */}
      {props.voiceoverFile ? (
        <Audio src={staticFile(props.voiceoverFile)} volume={1.0} />
      ) : null}
      {props.newsBedFile ? (
        <Audio src={staticFile(props.newsBedFile)} volume={0.12} loop />
      ) : null}
      {props.introStingFile ? (
        <Audio src={staticFile(props.introStingFile)} volume={0.32} />
      ) : null}

      {/* === BACKGROUND / MEDIA LAYER === */}
      {props.mediaMode === "video" && props.videoFile ? (
        <AbsoluteFill>
          {/* Blurred ambient fill */}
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
          {/* Crisp framed foreground video */}
          <div
            style={{
              position: "absolute",
              top: 250,
              left: 44,
              right: 44,
              height: 820,
              borderRadius: 28,
              overflow: "hidden",
              border: `3px solid ${props.isBreaking ? "#E63946" : "rgba(255,183,3,0.55)"}`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.65)",
              backgroundColor: "#000",
            }}
          >
            <OffthreadVideo
              src={staticFile(props.videoFile)}
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        </AbsoluteFill>
      ) : props.mediaMode === "image" && images.length > 0 ? (
        <AbsoluteFill>
          <Img
            src={staticFile(images[currentImgIdx])}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${kenBurnsScale}) translateX(${kenBurnsX}px)`,
            }}
          />
        </AbsoluteFill>
      ) : (
        /* Kinetic Newsroom Mode (Text-Only Fallback) */
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 75% 22%, rgba(230,57,70,0.32), transparent 52%), radial-gradient(circle at 20% 75%, rgba(255,183,3,0.18), transparent 48%), linear-gradient(165deg, #0B0F19 0%, #121A2E 55%, #090D16 100%)",
          }}
        >
          {/* Subtle animated radar grid */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
              backgroundSize: "72px 72px",
              transform: `translateY(${(frame * 0.6) % 72}px)`,
            }}
          />
          {/* Giant subtle watermark "?" */}
          <div
            style={{
              position: "absolute",
              top: 310,
              left: "50%",
              transform: `translateX(-50%) scale(${1 + 0.04 * Math.sin(frame / 25)})`,
              fontSize: 540,
              fontWeight: 900,
              color: "rgba(255,183,3,0.06)",
              lineHeight: 1,
              userSelect: "none",
            }}
          >
            ؟
          </div>
        </AbsoluteFill>
      )}

      {/* Dark readability gradients (top & bottom) */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,15,25,0.88) 0%, rgba(11,15,25,0.18) 26%, rgba(11,15,25,0.28) 54%, rgba(11,15,25,0.95) 82%, rgba(11,15,25,0.99) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* === TOP BRAND & CATEGORY HUD === */}
      <div
        style={{
          position: "absolute",
          top: 86,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          transform: `translateY(${interpolate(topEnter, [0, 1], [-40, 0])}px)`,
          opacity: topEnter,
        }}
      >
        {/* Brand Pill: عرفت إن؟ */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            backgroundColor: "rgba(19,26,42,0.92)",
            border: "2px solid rgba(255,183,3,0.65)",
            padding: "12px 24px",
            borderRadius: 999,
            boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              backgroundColor: "#FFB703",
              color: "#0B0F19",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            ؟
          </div>
          <span style={{ fontSize: 32, fontWeight: 900, letterSpacing: 0.2 }}>
            {props.brandName}
          </span>
        </div>

        {/* Category / Breaking Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: props.categoryBg || "#E63946",
            color: props.categoryFg || "#FFFFFF",
            padding: "12px 26px",
            borderRadius: 999,
            fontSize: 28,
            fontWeight: 900,
            boxShadow: "0 10px 28px rgba(230,57,70,0.45)",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: props.categoryFg || "#FFFFFF",
              opacity: pulse,
              display: "inline-block",
            }}
          />
          <span>{props.category}</span>
        </div>
      </div>

      {/* === HEADLINE CARD === */}
      <div
        style={{
          position: "absolute",
          bottom: 430,
          left: 48,
          right: 48,
          transform: `translateY(${interpolate(headlineEnter, [0, 1], [45, 0])}px)`,
          opacity: inOutro ? 1 - outroOpacity : headlineEnter,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(11,15,25,0.82)",
            borderRight: `8px solid ${props.isBreaking ? "#E63946" : "#FFB703"}`,
            borderRadius: 20,
            padding: "24px 30px",
            boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
          }}
        >
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              lineHeight: 1.32,
              color: "#FFFFFF",
            }}
          >
            {props.headline}
          </div>
          {props.subheadline ? (
            <div
              style={{
                marginTop: 12,
                fontSize: 28,
                fontWeight: 700,
                color: "#CBD5E1",
                lineHeight: 1.4,
              }}
            >
              {props.subheadline}
            </div>
          ) : null}
        </div>
      </div>

      {/* === SYNCED EGYPTIAN CAPTIONS (MOBILE SAFE ZONE) === */}
      {activeCue && !inOutro ? (
        <div
          style={{
            position: "absolute",
            bottom: 240,
            left: 52,
            right: 52,
            display: "flex",
            justifyContent: "center",
            transform: `scale(${interpolate(cuePop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFB703",
              color: "#0B0F19",
              padding: "14px 30px",
              borderRadius: 18,
              fontSize: 40,
              fontWeight: 900,
              textAlign: "center",
              lineHeight: 1.35,
              boxShadow: "0 12px 32px rgba(0,0,0,0.55)",
              maxWidth: "96%",
            }}
          >
            {activeCue.text}
          </div>
        </div>
      ) : null}

      {/* === SOURCE & DATE FOOTER === */}
      <div
        style={{
          position: "absolute",
          bottom: 120,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 24,
          fontWeight: 700,
          color: "#CBD5E1",
          opacity: inOutro ? 1 - outroOpacity : 0.92,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(255,255,255,0.1)",
            padding: "8px 18px",
            borderRadius: 12,
          }}
        >
          المصدر: {props.sourceName}
        </div>
        <div>{props.dateLabel}</div>
      </div>

      {/* === BOTTOM PROGRESS BAR === */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 10,
          backgroundColor: "rgba(255,255,255,0.12)",
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            backgroundColor: props.isBreaking ? "#E63946" : "#FFB703",
          }}
        />
      </div>

      {/* === BRANDED OUTRO CARD === */}
      {outroOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            opacity: outroOpacity,
            background:
              "radial-gradient(circle at 50% 42%, rgba(255,183,3,0.22), transparent 58%), #0B0F19",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 64,
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 170,
              height: 170,
              borderRadius: "50%",
              backgroundColor: "#FFB703",
              color: "#0B0F19",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 112,
              fontWeight: 900,
              boxShadow: "0 0 70px rgba(255,183,3,0.45)",
              marginBottom: 34,
            }}
          >
            ؟
          </div>
          <div style={{ fontSize: 78, fontWeight: 900, color: "#FFFFFF" }}>
            {props.brandName}
          </div>
          <div
            style={{
              marginTop: 22,
              fontSize: 38,
              fontWeight: 800,
              color: "#FFB703",
              lineHeight: 1.45,
              maxWidth: 820,
            }}
          >
            {props.outroCta}
          </div>
          <div
            style={{
              marginTop: 18,
              fontSize: 28,
              fontWeight: 700,
              color: "#94A3B8",
            }}
          >
            {props.tagline}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
