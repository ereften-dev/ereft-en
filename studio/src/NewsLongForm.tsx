import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionCue, NewsLongChapter, NewsLongFormProps } from "./types";
import { BODY_FONT, DISPLAY_FONT, clamp } from "./NewsReel";

/**
 * Long 16:9 news video for "عرفت إن؟" (owner 2026-12-19): one big story told in chapters, with the real
 * pictures of the story. Made by scripts/run-news-longform.mjs.
 */
const NAVY = "#0B0F19";
const CARD = "#131A2A";
const GOLD = "#FFB703";
const RED = "#E63946";
const MUTED = "#CBD5E1";
const SIDE = 72;
const INTRO_SEC = 4.2;

const Photo: React.FC<{ src: string; age: number; dur: number; dim?: number; blur?: number }> = ({ src, age, dur, dim = 1, blur = 0 }) => (
  <Img
    src={staticFile(src)}
    style={{
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      filter: `brightness(${dim})${blur ? ` blur(${blur}px)` : ""}`,
      transform: `scale(${interpolate(age, [0, Math.max(60, dur)], [1.04, 1.14], clamp)})`,
    }}
  />
);

const Brand: React.FC<{ name: string; size?: number }> = ({ name, size = 1 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14 * size }}>
    <div
      style={{
        width: 54 * size,
        height: 54 * size,
        borderRadius: "50%",
        backgroundColor: GOLD,
        color: NAVY,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: DISPLAY_FONT,
        fontSize: 34 * size,
        fontWeight: 900,
      }}
    >
      ؟
    </div>
    <span style={{ fontFamily: DISPLAY_FONT, fontSize: 32 * size, fontWeight: 900, color: "#fff" }}>{name}</span>
  </div>
);

const Badge: React.FC<{ text: string; size?: number }> = ({ text, size = 28 }) => (
  <span
    style={{
      backgroundColor: RED,
      color: "#fff",
      fontFamily: DISPLAY_FONT,
      fontSize: size,
      fontWeight: 800,
      borderRadius: 10,
      padding: `${size * 0.3}px ${size * 0.85}px`,
    }}
  >
    {text}
  </span>
);

/** The opening and the thumbnail share one picture, so every platform gets a readable cover from frame 0. */
const Opening: React.FC<NewsLongFormProps & { age: number }> = (p) => (
  <AbsoluteFill style={{ backgroundColor: NAVY }}>
    {p.images[0] ? <Photo src={p.images[0]} age={p.age} dur={INTRO_SEC * 30} dim={0.75} /> : null}
    <AbsoluteFill style={{ background: "linear-gradient(270deg, rgba(11,15,25,0.96) 0%, rgba(11,15,25,0.82) 45%, rgba(11,15,25,0.15) 100%)" }} />
    <AbsoluteFill style={{ padding: `70px ${SIDE}px`, justifyContent: "space-between", alignItems: "flex-start" }}>
      <Brand name={p.brandName} size={1.35} />
      <div style={{ maxWidth: 1180, display: "flex", flexDirection: "column", gap: 30, alignItems: "flex-start" }}>
        <Badge text={p.episodeBadge} size={36} />
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: p.hook.length > 34 ? 96 : 116, fontWeight: 900, lineHeight: 1.22, color: "#fff", textWrap: "balance" }}>{p.hook}</div>
        <div style={{ fontFamily: BODY_FONT, fontSize: 42, fontWeight: 700, color: GOLD, lineHeight: 1.4 }}>{p.subtitle}</div>
      </div>
      <div style={{ fontFamily: BODY_FONT, fontSize: 28, fontWeight: 500, color: MUTED }}>{p.dateLabel}</div>
    </AbsoluteFill>
  </AbsoluteFill>
);

const ChapterView: React.FC<{ chapter: NewsLongChapter; index: number; age: number; dur: number; images: string[]; credit: string }> = ({
  chapter,
  index,
  age,
  dur,
  images,
  credit,
}) => {
  const { fps } = useVideoConfig();
  const per = Math.max(1, Math.ceil(dur / Math.max(1, images.length)));
  const shown = Math.min(images.length - 1, Math.floor(age / per));
  const photoAge = age - shown * per;
  const bullets = chapter.bullets.slice(0, 4);
  const step = (dur * 0.78) / Math.max(1, bullets.length);
  return (
    <div style={{ position: "absolute", top: 138, bottom: 226, left: SIDE, right: SIDE, display: "flex", gap: 48 }}>
      <div style={{ flex: "0 0 52%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 28, fontWeight: 800, color: GOLD }}>
          {index + 1}. {chapter.chapterTitle}
        </div>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 54, fontWeight: 900, lineHeight: 1.28, color: "#fff", marginBottom: 10 }}>{chapter.heading}</div>
        {bullets.map((b, i) => {
          const from = 8 + i * step;
          const pop = spring({ frame: age - from, fps, config: { damping: 16, stiffness: 130 } });
          const active = age >= from && (i === bullets.length - 1 || age < from + step);
          return (
            <div
              key={i}
              style={{
                opacity: pop,
                transform: `translateX(${interpolate(pop, [0, 1], [36, 0])}px)`,
                backgroundColor: CARD,
                borderRight: `8px solid ${active ? GOLD : "#334155"}`,
                borderRadius: 14,
                padding: "18px 26px",
                fontFamily: BODY_FONT,
                fontSize: 32,
                fontWeight: 700,
                lineHeight: 1.4,
                color: active ? "#fff" : MUTED,
              }}
            >
              {b}
            </div>
          );
        })}
      </div>
      <div style={{ flex: 1, position: "relative", borderRadius: 20, overflow: "hidden", backgroundColor: CARD }}>
        {images[shown] ? <Photo key={images[shown]} src={images[shown]} age={photoAge} dur={per} /> : null}
        {credit ? (
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              padding: "12px 22px",
              backgroundColor: "rgba(11,15,25,0.82)",
              fontFamily: BODY_FONT,
              fontSize: 22,
              fontWeight: 500,
              color: MUTED,
            }}
          >
            {credit}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Caption: React.FC<{ captions: CaptionCue[]; sec: number }> = ({ captions, sec }) => {
  const cue = captions.find((c) => sec >= c.startSec && sec < c.endSec);
  if (!cue) return null;
  return (
    <div style={{ position: "absolute", bottom: 122, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <span style={{ backgroundColor: GOLD, color: NAVY, fontFamily: BODY_FONT, fontSize: 40, fontWeight: 700, borderRadius: 12, padding: "10px 32px" }}>{cue.text}</span>
    </div>
  );
};

const Progress: React.FC<{ chapters: NewsLongChapter[]; sec: number }> = ({ chapters, sec }) => (
  <div style={{ position: "absolute", bottom: 32, left: SIDE, right: SIDE, display: "flex", gap: 12 }}>
    {chapters.map((c) => {
      const pct = interpolate(sec, [c.startSec, c.endSec], [0, 100], clamp);
      return (
        <div key={c.id} style={{ flex: c.endSec - c.startSec, minWidth: 0 }}>
          <div style={{ fontFamily: BODY_FONT, fontSize: 21, fontWeight: 500, color: pct > 0 && pct < 100 ? "#fff" : "#94A3B8", whiteSpace: "nowrap", overflow: "hidden", marginBottom: 8 }}>
            {c.chapterTitle}
          </div>
          <div style={{ height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", backgroundColor: GOLD }} />
          </div>
        </div>
      );
    })}
  </div>
);

export const NewsLongForm: React.FC<NewsLongFormProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const sec = frame / fps;
  const outroStart = Math.max(1, durationInFrames - props.outroFrames);
  const introFrames = Math.round(INTRO_SEC * fps);
  const { chapters, images } = props;
  let idx = 0;
  chapters.forEach((c, i) => {
    if (sec >= c.startSec) idx = i;
  });
  const ch = chapters[idx];
  const from = idx === 0 ? introFrames : Math.round(ch.startSec * fps);
  const until = idx === chapters.length - 1 ? outroStart : Math.round(chapters[idx + 1].startSec * fps);
  const own = (ch.imageIdx || []).map((i) => images[i]).filter(Boolean);
  const chapterImages = own.length ? own : images.length ? [images[idx % images.length]] : [];

  return (
    <AbsoluteFill style={{ direction: "rtl", backgroundColor: NAVY, overflow: "hidden" }}>
      {props.voiceoverFile ? <Audio src={staticFile(props.voiceoverFile)} /> : null}
      {props.newsBedFile ? <Audio src={staticFile(props.newsBedFile)} volume={(f) => (f > outroStart ? 0.14 : 0.05)} loop /> : null}
      {props.whooshFile
        ? chapters.slice(1).map((c) => (
            <Sequence key={c.id} from={Math.round(c.startSec * fps)} durationInFrames={18}>
              <Audio src={staticFile(props.whooshFile!)} volume={0.2} />
            </Sequence>
          ))
        : null}

      {frame >= outroStart ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 40, textAlign: "center", padding: 120 }}>
          <Brand name={props.brandName} size={2.6} />
          <div style={{ fontFamily: BODY_FONT, fontSize: 46, fontWeight: 700, color: GOLD }}>{props.outroCta}</div>
        </AbsoluteFill>
      ) : (
        <>
          {frame < introFrames ? (
            <Opening {...props} age={frame} />
          ) : (
            <>
              {chapterImages[0] ? <Photo src={chapterImages[0]} age={0} dur={60} dim={0.22} blur={40} /> : null}
              <div style={{ position: "absolute", top: 42, left: SIDE, right: SIDE, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Brand name={props.brandName} />
                <Badge text={props.episodeBadge} />
              </div>
              <ChapterView chapter={ch} index={idx} age={frame - from} dur={until - from} images={chapterImages} credit={props.imageCredit} />
              <Progress chapters={chapters} sec={sec} />
            </>
          )}
          <Caption captions={props.captions} sec={sec} />
        </>
      )}
    </AbsoluteFill>
  );
};

export const NewsLongFormCover: React.FC<NewsLongFormProps> = (props) => (
  <AbsoluteFill style={{ direction: "rtl" }}>
    <Opening {...props} age={0} />
  </AbsoluteFill>
);
