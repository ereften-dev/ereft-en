import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY_FONT, COVER_INTRO_FRAMES, DISPLAY_FONT, clamp } from "./NewsReel";
import { SAFE, SAFE_WIDTH, SafeZoneGuide } from "./safe";
import type { StoryReelProps, StoryScene, StoryWord } from "./types";

/*
 * Story template of "غريبة بس حقيقية" (owner 2026-12-23: "غير شكل التيمبليت ده خالص").
 * One full-screen clip per spoken line, word-by-word captions, one huge number or phrase per scene,
 * and the brand stamp with the cat on the reveal. No cards, no ticker, no date.
 */

const BG = "#0B0719";
const SHADOW = "0 4px 10px rgba(0,0,0,0.9), 0 0 34px rgba(0,0,0,0.75)";

/** Text at the largest size that really fits its box: measured in the browser once the font is there. */
const FitText: React.FC<{ text: string; height: number; max: number; min: number; style: React.CSSProperties; children?: React.ReactNode }> = ({ text, height, max, min, style, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(max);
  useLayoutEffect(() => {
    const wait = delayRender("Fitting text");
    document.fonts
      .load(`900 ${max}px ${DISPLAY_FONT}`, text)
      .catch(() => [])
      .then(() => {
        const el = ref.current;
        let s = max;
        if (el) {
          el.style.fontSize = `${s}px`;
          while (s > min && (el.scrollHeight > height || el.scrollWidth > el.clientWidth)) {
            s -= 4;
            el.style.fontSize = `${s}px`;
          }
        }
        setSize(s);
        continueRender(wait);
      });
  }, [text, height, max, min]);
  return (
    <div ref={ref} style={{ ...style, fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: size }}>
      {children ?? text}
    </div>
  );
};

/** Full-screen clip or photo with a slow push-in, so nothing on screen ever stands still. */
const SceneMedia: React.FC<{ scene: StoryScene; index: number; frames: number }> = ({ scene, index, frames }) => {
  const frame = useCurrentFrame();
  const zoomIn = index % 2 === 0;
  const drift = interpolate(frame, [0, frames], zoomIn ? [1.04, 1.16] : [1.16, 1.04], clamp);
  // A quick punch on each cut, except on the very first frame (it is the cover).
  const punch = index === 0 ? 0 : interpolate(frame, [0, 8], [0.14, 0], clamp);
  const style: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", transform: `scale(${drift + punch})` };
  if (scene.media?.kind === "video") return <OffthreadVideo src={staticFile(scene.media.file)} muted style={style} />;
  if (scene.media?.kind === "image") return <Img src={staticFile(scene.media.file)} style={style} />;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, #3B1C6B 0%, ${BG} 70%)` }} />;
};

/** Three or four words at a time; the word being spoken sits on the accent colour. */
const WordCaptions: React.FC<{ words: StoryWord[]; accent: string; onAccent: string }> = ({ words, accent, onAccent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (!words.length) return null;
  const last = words[words.length - 1];
  if (t > last.endSec + 0.3) return null;
  let cur = words.findIndex((w) => t < w.endSec);
  if (cur < 0) cur = words.length - 1;
  const group = words.filter((w) => w.group === words[cur].group);
  const s = spring({ frame: frame - Math.round(group[0].startSec * fps), fps, config: { damping: 14, stiffness: 210 } });
  const chars = group.reduce((n, w) => n + w.text.length, 0);
  const longest = Math.max(...group.map((w) => w.text.length));
  return (
    <div
      dir="rtl"
      style={{
        position: "absolute",
        left: SAFE.side,
        right: SAFE.side,
        bottom: SAFE.bottom + 20,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "10px 16px",
        fontFamily: DISPLAY_FONT,
        fontSize: Math.min(chars > 26 ? 66 : 76, Math.floor((SAFE_WIDTH - 32) / (longest * 0.8))),
        fontWeight: 900,
        lineHeight: 1.45,
        transform: `scale(${interpolate(s, [0, 1], [0.86, 1], clamp)})`,
      }}
    >
      {group.map((w, i) => {
        const active = w === words[cur];
        return (
          <span
            key={i}
            style={{
              padding: "0 16px",
              borderRadius: 18,
              color: active ? onAccent : "#FFFFFF",
              backgroundColor: active ? accent : "transparent",
              textShadow: active ? "none" : SHADOW,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** The scene's shocking number or phrase, huge in the upper half. */
const BigFact: React.FC<{ scene: StoryScene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!scene.big) return null;
  const s = spring({ frame: frame - 8, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <div dir="rtl" style={{ position: "absolute", top: 430, left: SAFE.side, right: SAFE.side, textAlign: "center", opacity: Math.min(1, s), transform: `scale(${interpolate(s, [0, 1], [0.4, 1], clamp)}) rotate(-2deg)` }}>
      <FitText text={scene.big} height={330} max={230} min={64} style={{ margin: "0 50px", lineHeight: 1.3, color: accent, textShadow: SHADOW }} />
      {scene.bigSub ? (
        <div style={{ marginTop: 6, fontFamily: BODY_FONT, fontSize: 48, fontWeight: 700, lineHeight: 1.45, color: "#FFFFFF", textShadow: SHADOW }}>{scene.bigSub}</div>
      ) : null}
    </div>
  );
};

/** "غريبة بس حقيقية" stamp with the cat: lands on the reveal line of every video. */
const TruthStamp: React.FC<{ logo: string; name: string; accent: string; onAccent: string }> = ({ logo, name, accent, onAccent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 26, fps, config: { damping: 12, stiffness: 220 } });
  return (
    <div dir="rtl" style={{ position: "absolute", top: 860, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "14px 34px 14px 44px", borderRadius: 999, backgroundColor: accent, opacity: Math.min(1, s), transform: `scale(${interpolate(s, [0, 1], [0.5, 1], clamp)}) rotate(-4deg)`, boxShadow: "0 18px 50px rgba(0,0,0,0.6)" }}>
        {logo ? <Img src={staticFile(logo)} style={{ width: 130, height: 130, borderRadius: "50%", border: `6px solid ${onAccent}` }} /> : null}
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 56, fontWeight: 900, lineHeight: 1.5, color: onAccent }}>{name}</div>
      </div>
    </div>
  );
};

/**
 * Opening scene and thumbnail. Every platform takes its cover from the first frames, and profile grids cut it
 * to 3:4 (y 240-1680) or to a square (y 420-1500), so label, title and cat all sit between y 440 and y 1270 (two caption lines start at y 1290).
 */
const HookTitle: React.FC<{ props: StoryReelProps }> = ({ props }) => {
  const words = props.title.split(/\s+/).filter(Boolean);
  return (
    <div dir="rtl" style={{ position: "absolute", top: 440, height: 830, left: SAFE.side, right: SAFE.side, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ padding: "4px 36px", borderRadius: 999, backgroundColor: props.accent, color: props.onAccent, fontFamily: DISPLAY_FONT, fontSize: 46, fontWeight: 900, lineHeight: 1.6 }}>{props.segmentLabel}</div>
      <FitText text={props.title} height={440} max={164} min={60} style={{ width: "100%", boxSizing: "border-box", padding: "0 18px", textAlign: "center", lineHeight: 1.34, color: "#FFFFFF", textShadow: SHADOW }}>
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span style={{ color: words.length > 2 && i >= words.length - 2 ? props.accent : "#FFFFFF" }}>{w}</span>{" "}
          </React.Fragment>
        ))}
      </FitText>
      {props.brandLogo ? <Img src={staticFile(props.brandLogo)} style={{ width: 240, height: 240, borderRadius: "50%", border: `8px solid ${props.accent}`, boxShadow: "0 16px 44px rgba(0,0,0,0.6)" }} /> : null}
    </div>
  );
};

/** One bar per scene, like stories, plus the segment name and the cat. */
const TopBar: React.FC<{ props: StoryReelProps; end: number }> = ({ props, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div style={{ position: "absolute", top: SAFE.top, left: SAFE.side, right: SAFE.side }}>
      <div dir="rtl" style={{ display: "flex", gap: 8 }}>
        {props.scenes.map((s, i) => {
          const to = i === props.scenes.length - 1 ? end : s.endSec;
          return (
            <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.32)" }}>
              <div style={{ width: `${interpolate(t, [s.startSec, Math.max(s.startSec + 0.1, to)], [0, 100], clamp)}%`, height: "100%", backgroundColor: props.accent, marginRight: 0 }} />
            </div>
          );
        })}
      </div>
      {/* The opening scene already shows the label and the cat. */}
      <div dir="rtl" style={{ marginTop: 22, display: t < (props.scenes[0]?.endSec ?? 0) ? "none" : "flex", alignItems: "center", gap: 16 }}>
        {props.brandLogo ? <Img src={staticFile(props.brandLogo)} style={{ width: 76, height: 76, borderRadius: "50%", border: `4px solid ${props.accent}` }} /> : null}
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 36, fontWeight: 800, lineHeight: 1.5, color: "#FFFFFF", textShadow: SHADOW }}>{props.segmentLabel}</div>
      </div>
    </div>
  );
};

/** Last seconds: the cat over the closing clip with the follow line. */
const StoryOutro: React.FC<{ props: StoryReelProps }> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  return (
    <AbsoluteFill dir="rtl" style={{ backgroundColor: `rgba(11,7,25,${0.8 * Math.min(1, s)})`, alignItems: "center" }}>
      <div style={{ marginTop: 430, transform: `scale(${Math.min(1.04, s)})` }}>
        {props.brandLogo ? <Img src={staticFile(props.brandLogo)} style={{ width: 420, height: 420, borderRadius: "50%", border: `12px solid ${props.accent}` }} /> : null}
      </div>
      <div style={{ marginTop: 34, fontFamily: DISPLAY_FONT, fontSize: 88, fontWeight: 900, lineHeight: 1.45, color: "#FFFFFF", opacity: Math.min(1, s) }}>{props.brandName}</div>
      <div style={{ marginTop: 14, padding: "8px 44px", borderRadius: 999, backgroundColor: props.accent, fontFamily: DISPLAY_FONT, fontSize: 48, fontWeight: 900, lineHeight: 1.6, color: props.onAccent, opacity: Math.min(1, s) }}>{props.outroShort}</div>
    </AbsoluteFill>
  );
};

export const StoryReel: React.FC<StoryReelProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const outroStart = durationInFrames - props.outroFrames;
  const scenes = props.scenes;
  // The last line is the follow request, so the reveal is the line before it.
  const revealIndex = scenes.length > 2 ? scenes.length - 2 : scenes.length - 1;
  const from = (i: number) => (i === 0 ? 0 : Math.round(scenes[i].startSec * fps));
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      {scenes.map((scene, i) => {
        const start = from(i);
        // The last clip keeps playing under the outro.
        const end = i === scenes.length - 1 ? durationInFrames : from(i + 1);
        const frames = Math.max(1, end - start);
        return (
          <Sequence key={i} from={start} durationInFrames={frames}>
            <SceneMedia scene={scene} index={i} frames={frames} />
          </Sequence>
        );
      })}
      {/* Darker at the top and behind the captions, so white text reads on any clip. */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,3,14,0.55) 0%, rgba(5,3,14,0.18) 26%, rgba(5,3,14,0.06) 50%, rgba(5,3,14,0.45) 72%, rgba(5,3,14,0.62) 100%)" }} />
      <Sequence durationInFrames={outroStart}>
        {frame >= COVER_INTRO_FRAMES ? <TopBar props={props} end={outroStart / fps} /> : null}
        {scenes.map((scene, i) => {
          const start = from(i);
          const end = i === scenes.length - 1 ? outroStart : from(i + 1);
          if (end <= start) return null;
          return (
            <Sequence key={i} from={start} durationInFrames={end - start}>
              {i === 0 ? <HookTitle props={props} /> : <BigFact scene={scene} accent={props.accent} />}
              {i === revealIndex && i > 0 ? <TruthStamp logo={props.brandLogo} name={props.brandName} accent={props.accent} onAccent={props.onAccent} /> : null}
              {props.whooshFile && i > 0 ? <Audio src={staticFile(props.whooshFile)} volume={0.28} /> : null}
            </Sequence>
          );
        })}
        {frame >= COVER_INTRO_FRAMES ? <WordCaptions words={props.words} accent={props.accent} onAccent={props.onAccent} /> : null}
      </Sequence>
      <Sequence from={outroStart}>
        <StoryOutro props={props} />
        {props.outroStingFile ? <Audio src={staticFile(props.outroStingFile)} volume={0.3} /> : null}
      </Sequence>
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} /> : null}
      {props.newsBedFile ? <Audio src={staticFile(props.newsBedFile)} volume={0.09} /> : null}
      <SafeZoneGuide show={props.showSafeZone} />
    </AbsoluteFill>
  );
};
