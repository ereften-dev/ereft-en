import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY_FONT, DISPLAY_FONT } from "../NewsReel";
import { EMOJI_FONT } from "./parts";

/* «تهييس دوت كوم», look of 2026-12-30: real photos and plain text like a friend's post; the page is only a small mark.
   Reels keep everything between the top 230 and the bottom 400 pixels that the apps cover. */

export type Photo = { file: string; pos: string };
export type MemePostProps = { layout: "meme" | "news" | "price"; photo: Photo; who?: string; setup?: string; twist?: string; headline?: string; comment?: string; says?: string };
export type ChatReelProps = {
  kind: "chat"; name: string; avatar: string; female: boolean; audioFile: string | null; durationInFrames: number;
  messages: { me: boolean; text: string; atSec: number }[]; typing: { me: boolean; fromSec: number; toSec: number }[];
};
export type ReactionReelProps = { kind: "reaction"; audioFile: string | null; durationInFrames: number; steps: { text: string; photo: Photo; fromSec: number; toSec: number; zoom: number }[] };
export type MemeReelProps = ChatReelProps | ReactionReelProps;

const FONT = `${BODY_FONT.split(",")[0]}, ${EMOJI_FONT}`;
const LOGO = "brands/tahyees-dotcom-logo.jpg";
const GREY = "#667085";

const Mark: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <div dir="rtl" style={{ position: "absolute", display: "flex", alignItems: "center", gap: 12, padding: "6px 6px 6px 20px", borderRadius: 99, backgroundColor: "rgba(0,0,0,0.6)", color: "#fff", fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 26, ...style }}>
    <Img src={staticFile(LOGO)} style={{ width: 46, height: 46, borderRadius: "50%" }} />تهييس دوت كوم
  </div>
);

const Pic: React.FC<{ photo: Photo; style?: React.CSSProperties }> = ({ photo, style }) => (
  <Img src={staticFile(photo.file)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos, ...style }} />
);

/** Text gets smaller only when it is long; the photo takes whatever is left. */
const sizeFor = (text: string, big: number) => (text.length > 105 ? big - 12 : text.length > 78 ? big - 6 : big);

const Card: React.FC<MemePostProps> = (p) => {
  const text: React.CSSProperties = { padding: "42px 50px 34px", fontFamily: FONT, fontWeight: 700, lineHeight: 1.52, color: "#111", textWrap: "balance" };
  const all = `${p.who || ""}${p.setup || ""}${p.twist || ""}`;
  return (
    <div dir="rtl" style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", backgroundColor: "#fff", overflow: "hidden" }}>
      {p.layout === "meme" ? (
        <div style={{ ...text, fontSize: sizeFor(all, 56) }}>
          <div>{p.who ? <span style={{ color: GREY }}>{p.who}: </span> : null}{p.setup}</div>
          <div style={{ color: GREY }}>{p.twist}</div>
        </div>
      ) : (
        <div style={{ ...text, fontSize: sizeFor(p.headline || "", 55) }}>{p.headline}</div>
      )}
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        <Pic photo={p.photo} />
        {p.layout === "price" ? (
          <div style={{ position: "absolute", bottom: 105, left: 45, right: 45, textAlign: "center", fontFamily: `${DISPLAY_FONT.split(",")[0]}, ${EMOJI_FONT}`, fontWeight: 800, fontSize: sizeFor(p.says || "", 64), lineHeight: 1.45, color: "#fff", WebkitTextStroke: "14px #000", paintOrder: "stroke fill", whiteSpace: "pre-line" }}>{p.says}</div>
        ) : null}
        <Mark style={{ bottom: 22, left: 22 }} />
      </div>
      {p.layout === "news" ? (
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start", padding: "36px 44px 40px", fontFamily: FONT, color: "#111" }}>
          <Img src={staticFile(LOGO)} style={{ width: 92, height: 92, borderRadius: "50%" }} />
          <div style={{ backgroundColor: "#eff1f4", borderRadius: 34, padding: "18px 34px 22px", maxWidth: 850 }}>
            <div style={{ fontWeight: 700, fontSize: 32 }}>هايص</div>
            <div style={{ fontWeight: 500, fontSize: sizeFor(p.comment || "", 48), lineHeight: 1.45 }}>{p.comment}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** 1080x1350. */
export const MemePost: React.FC<MemePostProps> = (p) => <AbsoluteFill><Card {...p} /></AbsoluteFill>;

/** The same picture as a story, over a blurred copy of its photo. */
export const MemeStory: React.FC<MemePostProps> = (p) => (
  <AbsoluteFill style={{ backgroundColor: "#111", overflow: "hidden" }}>
    <Pic photo={p.photo} style={{ filter: "blur(34px) brightness(0.5)", transform: "scale(1.15)" }} />
    <div style={{ position: "absolute", top: 230, left: 0, width: 1080, height: 1350, transform: "scale(0.94)", transformOrigin: "50% 0", borderRadius: 34, overflow: "hidden" }}><Card {...p} /></div>
  </AbsoluteFill>
);

const Bubble: React.FC<{ me: boolean; at: number; children: React.ReactNode; pad?: string }> = ({ me, at, children, pad = "18px 38px" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = at <= 0 ? 1 : spring({ frame: frame - at * fps, fps, config: { damping: 14, stiffness: 190 } });
  return (
    <div style={{ alignSelf: me ? "flex-start" : "flex-end", flexShrink: 0, maxWidth: 800, padding: pad, borderRadius: 44, backgroundColor: me ? "#0a84ff" : "#fff", color: me ? "#fff" : "#111", fontFamily: FONT, fontWeight: 500, fontSize: 51, lineHeight: 1.45, boxShadow: "0 2px 6px rgba(0,0,0,0.12)", transform: `scale(${s})`, transformOrigin: me ? "100% 100%" : "0% 100%" }}>{children}</div>
  );
};

const ChatReel: React.FC<ChatReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const typing = p.typing.find((x) => t >= x.fromSec && t < x.toSec);
  return (
    <AbsoluteFill dir="rtl" style={{ backgroundColor: "#e9e4dc" }}>
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, height: 150, display: "flex", alignItems: "center", gap: 24, padding: "0 60px", backgroundColor: "#fff", fontFamily: FONT, color: "#111" }}>
        <div style={{ width: 100, height: 100, borderRadius: "50%", backgroundColor: p.female ? "#ffc9d4" : "#cfe3ff", fontSize: 60, fontFamily: EMOJI_FONT, display: "flex", alignItems: "center", justifyContent: "center" }}>{p.avatar}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 48, lineHeight: 1.35 }}>{p.name}</div>
          <div style={{ fontWeight: 500, fontSize: 30, color: "#2a9d50" }}>{typing && !typing.me ? (p.female ? "بتكتب…" : "بيكتب…") : p.female ? "متصلة الآن" : "متصل الآن"}</div>
        </div>
      </div>
      {/* From the top while there is room; when it is full the old messages go up, like a phone. */}
      <div style={{ position: "absolute", top: 380, left: 60, right: 60, height: 1040, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 20, paddingTop: 30, boxSizing: "border-box" }}>
        {p.messages.filter((m) => t >= m.atSec).map((m, i) => <Bubble key={i} me={m.me} at={m.atSec}>{m.text}</Bubble>)}
        {typing ? (
          <Bubble me={typing.me} at={typing.fromSec} pad="30px 40px">
            <div style={{ display: "flex", gap: 14 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 20, height: 20, borderRadius: "50%", backgroundColor: typing.me ? "#fff" : "#8a8f98", opacity: 0.45 + 0.55 * Math.max(0, Math.sin(t * 9 - i * 0.9)) }} />)}</div>
          </Bubble>
        ) : null}
        <div style={{ marginBottom: "auto" }} />
      </div>
      <Mark style={{ bottom: 415, left: 60 }} />
    </AbsoluteFill>
  );
};

const ReactionReel: React.FC<ReactionReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = p.steps.find((x) => t < x.toSec) || p.steps[p.steps.length - 1];
  const last = s === p.steps[p.steps.length - 1];
  const inside = t - s.fromSec;
  const push = interpolate(inside, [0, s.toSec - s.fromSec], [0, 0.07], { extrapolateRight: "clamp" });
  // The last picture lands with a short shake.
  const shake = last && inside < 0.4 ? Math.sin(inside * 70) * 16 * (1 - inside / 0.4) : 0;
  return (
    <AbsoluteFill dir="rtl" style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Pic photo={s.photo} style={{ filter: "blur(30px) brightness(0.45)", transform: "scale(1.15)" }} />
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, height: 1290, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ margin: "0 60px", padding: "24px 36px 28px", borderRadius: 26, backgroundColor: "#fff", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: sizeFor(s.text, 57), lineHeight: 1.5, color: "#111", whiteSpace: "pre-line" }}>{s.text}</div>
        <div style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", transform: `translateX(${shake}px)` }}>
          <Pic photo={s.photo} style={{ transform: `scale(${s.zoom + push})`, transformOrigin: s.photo.pos }} />
        </div>
      </div>
      <Mark style={{ bottom: 420, left: 40 }} />
    </AbsoluteFill>
  );
};

export const MemeReel: React.FC<MemeReelProps> = (p) => (
  <AbsoluteFill>
    {p.kind === "chat" ? <ChatReel {...p} /> : <ReactionReel {...p} />}
    {p.audioFile ? <Audio src={staticFile(p.audioFile)} /> : null}
  </AbsoluteFill>
);

const cat: Photo = { file: "brands/tahyees/judge.jpg", pos: "50% 50%" };
export const memePostDefaults: MemePostProps = { layout: "meme", photo: cat, who: "المدير", setup: "إحنا هنا مش شركة… إحنا عيلة", twist: "أنا بعد ما سألت العيلة على المرتب:" };
export const memeReelDefaults: MemeReelProps = { kind: "reaction", audioFile: null, durationInFrames: 90, steps: [{ text: "أنا قبل ما أكلم خدمة العملاء:\nهتكلم بهدوء واحترام", photo: cat, fromSec: 0, toSec: 3, zoom: 1 }] };
