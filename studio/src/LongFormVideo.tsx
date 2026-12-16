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
import type { LongFormChapter, LongFormVideoProps } from "./types";
import { BODY_FONT, C, DISPLAY_FONT, clamp } from "./NewsReel";

const CHAPTER_ACCENTS: Record<LongFormChapter["layout"], { accent: string; glow: string; tag: string }> = {
  overview: { accent: "#00E5FF", glow: "0,229,255", tag: "الفصل 01" },
  showcase: { accent: "#38BDF8", glow: "56,189,248", tag: "الفصل 02" },
  steps: { accent: "#A855F7", glow: "168,85,247", tag: "الفصل 03" },
  proscons: { accent: "#F472B6", glow: "244,114,182", tag: "الفصل 04" },
  verdict: { accent: "#34D399", glow: "52,211,153", tag: "الخلاصة" },
};

const CyberCanvas: React.FC<{ accent: string; glow: string }> = ({ accent, glow }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 82% 20%, rgba(${glow},0.22), transparent 46%), radial-gradient(circle at 18% 82%, rgba(139,92,246,0.22), transparent 46%), linear-gradient(155deg, #050814 0%, #0A1229 55%, #040711 100%)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage:
            "linear-gradient(rgba(0,229,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.045) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          transform: `translate(${(frame * 0.25) % 64}px, ${(frame * 0.35) % 64}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 5,
          background: `linear-gradient(90deg, transparent, ${accent}, #8B5CF6, transparent)`,
          opacity: 0.85,
        }}
      />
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
      top: 42,
      left: 72,
      right: 72,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      zIndex: 10,
    }}
  >
    {/* Brand Pill (Right in RTL) */}
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        backgroundColor: "rgba(10,16,36,0.88)",
        border: `2px solid rgba(${glow},0.55)`,
        padding: "8px 24px 8px 10px",
        borderRadius: 999,
        boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
      }}
    >
      {brandLogo ? (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            overflow: "hidden",
            border: `2px solid ${accent}`,
            backgroundColor: "#050814",
          }}
        >
          <Img src={staticFile(brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ) : null}
      <span style={{ fontFamily: DISPLAY_FONT, fontSize: 26, fontWeight: 900, color: C.white }}>{brandName}</span>
    </div>

    {/* Chapter + Tool Pill (Left in RTL) */}
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          padding: "10px 24px",
          borderRadius: 999,
          backgroundColor: `rgba(${glow},0.16)`,
          border: `1.5px solid rgba(${glow},0.6)`,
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
          backgroundColor: "rgba(139,92,246,0.22)",
          border: "1.5px solid rgba(168,85,247,0.6)",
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

const ChapterProgressBar: React.FC<{
  chapters: LongFormChapter[];
  currentSec: number;
  totalSec: number;
  accent: string;
}> = ({ chapters, currentSec, totalSec, accent }) => (
  <div
    style={{
      position: "absolute",
      bottom: 34,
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
        <div key={ch.id || idx} style={{ flex: span / Math.max(1, totalSec), display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              fontFamily: BODY_FONT,
              fontSize: 18,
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

const ChapterSlide: React.FC<{
  chapter: LongFormChapter;
  ageFrames: number;
  siteScreenshotFile?: string | null;
  toolName: string;
  toolUrl?: string;
}> = ({ chapter, ageFrames, siteScreenshotFile, toolName, toolUrl }) => {
  const { fps } = useVideoConfig();
  const theme = CHAPTER_ACCENTS[chapter.layout] || CHAPTER_ACCENTS.overview;
  const enter = spring({ frame: ageFrames, fps, config: { damping: 14, stiffness: 130 } });
  const bullets = (chapter.bullets || []).slice(0, 4);
  const pros = (chapter.pros || []).slice(0, 4);
  const cons = (chapter.cons || []).slice(0, 4);

  const headerBlock = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: DISPLAY_FONT, fontSize: 54, fontWeight: 900, color: C.white, lineHeight: 1.2 }}>
        {chapter.heading}
      </div>
      <div style={{ fontFamily: BODY_FONT, fontSize: 28, fontWeight: 500, color: "#CBD5E1", lineHeight: 1.45, maxWidth: 1520 }}>
        {chapter.summary}
      </div>
    </div>
  );

  if (chapter.layout === "showcase") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 32, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "flex", gap: 36, minHeight: 0, alignItems: "stretch" }}>
          {/* Right column: Callout cards */}
          <div style={{ flex: "0 0 42%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
            {bullets.map((b, i) => {
              const s = spring({ frame: ageFrames - 10 - i * 10, fps, config: { damping: 14, stiffness: 140 } });
              return (
                <div
                  key={i}
                  style={{
                    backgroundColor: "rgba(12,19,41,0.88)",
                    border: `1.5px solid rgba(${theme.glow},0.38)`,
                    borderRight: `8px solid ${theme.accent}`,
                    borderRadius: 20,
                    padding: "20px 26px",
                    fontFamily: BODY_FONT,
                    fontSize: 26,
                    fontWeight: 700,
                    color: C.white,
                    lineHeight: 1.35,
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [40, 0])}px)`,
                  }}
                >
                  {b}
                </div>
              );
            })}
          </div>

          {/* Left column: Glowing Browser Window with live site screenshot */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#0B1124",
              borderRadius: 24,
              border: `2px solid rgba(${theme.glow},0.5)`,
              boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 40px rgba(${theme.glow},0.16)`,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              opacity: enter,
            }}
          >
            <div
              style={{
                height: 44,
                backgroundColor: "rgba(15,23,48,0.96)",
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
                    transform: `scale(${interpolate(ageFrames, [0, 300], [1.0, 1.06], clamp)})`,
                  }}
                />
              ) : (
                <div style={{ textAlign: "center", padding: 40 }}>
                  <div style={{ fontFamily: DISPLAY_FONT, fontSize: 64, fontWeight: 900, color: theme.accent, direction: "ltr" }}>{toolName}</div>
                  {toolUrl ? <div style={{ fontFamily: BODY_FONT, fontSize: 26, color: "#94A3B8", marginTop: 14, direction: "ltr" }}>{toolUrl}</div> : null}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chapter.layout === "proscons") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 32, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "flex", gap: 34, minHeight: 0 }}>
          {/* Pros */}
          <div
            style={{
              flex: 1,
              backgroundColor: "rgba(6,38,26,0.68)",
              border: "2px solid rgba(52,211,153,0.45)",
              borderRadius: 26,
              padding: "30px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ fontFamily: DISPLAY_FONT, fontSize: 36, fontWeight: 900, color: "#34D399" }}>✓ المميزات الحقيقية</div>
            {pros.map((item, i) => {
              const s = spring({ frame: ageFrames - 8 - i * 10, fps, config: { damping: 14, stiffness: 140 } });
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    backgroundColor: "rgba(5,20,14,0.7)",
                    borderRadius: 16,
                    padding: "16px 22px",
                    fontFamily: BODY_FONT,
                    fontSize: 26,
                    fontWeight: 700,
                    color: C.white,
                    opacity: s,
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
              backgroundColor: "rgba(42,10,24,0.68)",
              border: "2px solid rgba(244,63,94,0.45)",
              borderRadius: 26,
              padding: "30px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ fontFamily: DISPLAY_FONT, fontSize: 36, fontWeight: 900, color: "#FB7185" }}>✕ العيوب والحدود بصراحة</div>
            {cons.map((item, i) => {
              const s = spring({ frame: ageFrames - 12 - i * 10, fps, config: { damping: 14, stiffness: 140 } });
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    backgroundColor: "rgba(24,6,14,0.7)",
                    borderRadius: 16,
                    padding: "16px 22px",
                    fontFamily: BODY_FONT,
                    fontSize: 26,
                    fontWeight: 700,
                    color: C.white,
                    opacity: s,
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
      <div style={{ display: "flex", flexDirection: "column", gap: 32, height: "100%" }}>
        {headerBlock}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 26, alignContent: "center" }}>
          {bullets.map((step, i) => {
            const s = spring({ frame: ageFrames - 8 - i * 12, fps, config: { damping: 13, stiffness: 140 } });
            return (
              <div
                key={i}
                style={{
                  backgroundColor: "rgba(20,10,42,0.88)",
                  border: `2px solid rgba(${theme.glow},0.42)`,
                  borderRadius: 24,
                  padding: "28px 30px",
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [28, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    flex: "0 0 auto",
                    borderRadius: 20,
                    backgroundColor: theme.accent,
                    color: "#050814",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: DISPLAY_FONT,
                    fontSize: 40,
                    fontWeight: 900,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ fontFamily: BODY_FONT, fontSize: 28, fontWeight: 700, color: C.white, lineHeight: 1.38 }}>{step}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Overview or Verdict layout
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, height: "100%", justifyContent: "center" }}>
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
          }}
        >
          {chapter.verdictBadge}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {bullets.map((b, i) => {
          const s = spring({ frame: ageFrames - 8 - i * 10, fps, config: { damping: 14, stiffness: 140 } });
          return (
            <div
              key={i}
              style={{
                backgroundColor: "rgba(12,19,41,0.86)",
                border: `1.5px solid rgba(${theme.glow},0.35)`,
                borderRight: `10px solid ${theme.accent}`,
                borderRadius: 22,
                padding: "24px 32px",
                fontFamily: DISPLAY_FONT,
                fontSize: 32,
                fontWeight: 800,
                color: C.white,
                lineHeight: 1.35,
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [50, 0])}px)`,
              }}
            >
              {b}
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

  const activeIndex = Math.max(
    0,
    chapters.findIndex((c) => currentSec >= c.startSec && currentSec < c.endSec)
  );
  const activeChapter = chapters[activeIndex] || chapters[chapters.length - 1];
  const theme = CHAPTER_ACCENTS[activeChapter?.layout || "overview"];
  const chapterAge = activeChapter ? Math.max(0, frame - Math.round(activeChapter.startSec * fps)) : frame;
  const inOutro = frame >= outroStart;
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
      {props.introStingFile ? <Audio src={staticFile(props.introStingFile)} volume={0.28} /> : null}
      {props.whooshFile
        ? chapters.slice(1).map((ch, idx) => (
            <Sequence key={idx} from={Math.max(0, Math.round(ch.startSec * fps))} durationInFrames={18}>
              <Audio src={staticFile(props.whooshFile!)} volume={0.22} />
            </Sequence>
          ))
        : null}
      {props.outroStingFile && outroStart > 0 ? (
        <Sequence from={outroStart} durationInFrames={45}>
          <Audio src={staticFile(props.outroStingFile)} volume={0.28} />
        </Sequence>
      ) : null}

      <CyberCanvas accent={theme.accent} glow={theme.glow} />

      {!inOutro && activeChapter ? (
        <>
          <TopHud
            brandName={props.brandName}
            brandLogo={props.brandLogo}
            toolName={props.toolName}
            chapterTitle={activeChapter.chapterTitle}
            accent={theme.accent}
            glow={theme.glow}
          />
          <div style={{ position: "absolute", top: 130, bottom: 118, left: 72, right: 72 }}>
            <ChapterSlide
              chapter={activeChapter}
              ageFrames={chapterAge}
              siteScreenshotFile={props.siteScreenshotFile}
              toolName={props.toolName}
              toolUrl={props.toolUrl}
            />
          </div>
          <ChapterProgressBar chapters={chapters} currentSec={currentSec} totalSec={totalSec} accent={theme.accent} />
        </>
      ) : (
        /* 16:9 YouTube End Screen (leaves clean space on left/right for YT end-screen cards) */
        <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, textAlign: "center", padding: 80 }}>
          {props.brandLogo ? (
            <div
              style={{
                width: 280,
                height: 280,
                borderRadius: "50%",
                overflow: "hidden",
                border: "5px solid #00E5FF",
                boxShadow: "0 0 80px rgba(0,229,255,0.45)",
                transform: `scale(${outroPop})`,
              }}
            >
              <Img src={staticFile(props.brandLogo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ) : null}
          <div style={{ fontFamily: DISPLAY_FONT, fontSize: 74, fontWeight: 900, color: C.white }}>{props.brandName}</div>
          <div style={{ fontFamily: BODY_FONT, fontSize: 34, fontWeight: 700, color: "#00E5FF", maxWidth: 1100 }}>{props.outroCta}</div>
          <div style={{ fontFamily: BODY_FONT, fontSize: 26, color: "#94A3B8" }}>اشترك في القناة وفعل الجرس عشان يوصلك كل شرح جديد على الهادي 🔔</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** 16:9 (1920x1080) Scroll-Stopping YouTube Thumbnail */
export const TechLongFormCover: React.FC<LongFormVideoProps> = (props) => (
  <AbsoluteFill style={{ direction: "rtl", fontFamily: BODY_FONT, color: C.white, overflow: "hidden" }}>
    <CyberCanvas accent="#00E5FF" glow="0,229,255" />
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
              backgroundColor: "#00E5FF",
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
              backgroundColor: "rgba(139,92,246,0.28)",
              border: "2px solid #A855F7",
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

        <div style={{ fontFamily: BODY_FONT, fontSize: 36, fontWeight: 700, color: "#00E5FF", lineHeight: 1.35 }}>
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
          backgroundColor: "rgba(10,16,36,0.78)",
          border: "3px solid rgba(0,229,255,0.45)",
          borderRadius: 42,
          padding: "46px 36px",
          boxShadow: "0 30px 90px rgba(0,0,0,0.65), 0 0 60px rgba(0,229,255,0.18)",
        }}
      >
        {props.brandLogo ? (
          <div
            style={{
              width: 340,
              height: 340,
              borderRadius: "50%",
              overflow: "hidden",
              border: "6px solid #00E5FF",
              boxShadow: "0 0 60px rgba(0,229,255,0.45)",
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
