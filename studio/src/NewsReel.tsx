import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";
import type { CaptionCue, NewsReelProps } from "./types";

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
const DISPLAY_FONT = `'${DISPLAY}', Tahoma, Arial, sans-serif`;
const BODY_FONT = `'${BODY}', Tahoma, Arial, sans-serif`;

const C = {
  bg: "#0B0F19",
  card: "#131A2A",
  red: "#E63946",
  gold: "#FFB703",
  white: "#FFFFFF",
  muted: "#CBD5E1",
};

// Main content waits for the intro to finish.
const INTRO = 22;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ */
/* Intro: gold "؟" pops in, two bars sweep across and wipe it away     */
/* ------------------------------------------------------------------ */
const Intro: React.FC<{ accent: string }> = ({ accent }) => {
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
const ImageSlides: React.FC<{ images: string[]; endFrame: number }> = ({ images, endFrame }) => {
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

const KineticBackground: React.FC = () => {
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
  hideFrom: number;
}> = ({ headline, subheadline, accent, hideFrom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - INTRO;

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
        bottom: 470,
        left: 44,
        right: 44,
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
const Captions: React.FC<{ captions: CaptionCue[]; hideFrom: number }> = ({ captions, hideFrom }) => {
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
        bottom: 250,
        left: 50,
        right: 50,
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
const Ticker: React.FC<{ text: string; label: string; date: string; accent: string; fg: string; hideFrom: number }> = ({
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
        left: 0,
        right: 0,
        bottom: 46,
        height: 92,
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
const Outro: React.FC<{ start: number; brandName: string; cta: string; tagline: string }> = ({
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
/* The reel                                                            */
/* ------------------------------------------------------------------ */
export const NewsReel: React.FC<NewsReelProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const outroFrames = props.outroFrames || 72;
  const outroStart = Math.max(0, durationInFrames - outroFrames);
  const accent = props.isBreaking ? C.red : C.gold;
  const images = props.imageFiles || [];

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
      {/* === AUDIO === */}
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} volume={1.0} /> : null}
      {props.newsBedFile ? <Audio src={staticFile(props.newsBedFile)} volume={0.12} loop /> : null}
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.32} /> : null}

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
              top: 240,
              left: 44,
              right: 44,
              height: 820,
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
      ) : props.mediaMode === "image" && images.length > 0 ? (
        <ImageSlides images={images} endFrame={outroStart} />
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
          top: 84,
          left: 44,
          right: 44,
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
        hideFrom={outroStart}
      />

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
      <Intro accent={accent} />
    </AbsoluteFill>
  );
};
