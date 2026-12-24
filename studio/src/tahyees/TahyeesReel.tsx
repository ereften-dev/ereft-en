import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COVER_INTRO_FRAMES, DISPLAY_FONT, clamp } from "../NewsReel";
import { SAFE, SafeZoneGuide } from "../safe";
import { Character, type Who } from "./Character";
import { Badge, CREAM, Emoji, Fit, INK, Pill, Rays, YELLOW, box } from "./parts";
import type { TahyeesLine, TahyeesReelProps } from "./types";

/*
 * Reel template of «تهييس دوت كوم» (owner 2026-12-24): the two hosts act the joke. Four formats:
 * stage (a scene between the two), news (a joke bulletin behind a desk), chat (messages), list (one card per item).
 * Words appear only when they are said, so the punchline is never read before it is heard.
 */

const SIDE_X: Record<Who, number> = { hayes: 285, heesa: 795 };

/** Mouth shape while speaking: changes every 3 frames, never the same twice in a row. */
const talk = (frame: number): 0 | 1 | 2 => ([2, 1, 2, 0, 1, 2, 1, 0] as const)[Math.floor(frame / 3) % 8];

const isSpeaking = (l: TahyeesLine | undefined, t: number) => Boolean(l && l.words.some((w) => t >= w.startSec - 0.02 && t <= w.endSec + 0.04));

/** Words of a line, each visible from the moment it is said. */
const Spoken: React.FC<{ line: TahyeesLine; t: number; accent: string }> = ({ line, t, accent }) => (
  <>
    {line.words.map((w, i) => {
      const said = t >= w.startSec - 0.04;
      const now = said && t < w.endSec;
      return (
        <React.Fragment key={i}>
          <span style={{ opacity: said ? 1 : 0, textDecoration: now ? "underline" : "none", textDecorationColor: accent, textDecorationThickness: 9, textUnderlineOffset: 14 }}>{w.text}</span>{" "}
        </React.Fragment>
      );
    })}
  </>
);

const Actor: React.FC<{ who: Who; line?: TahyeesLine; t: number; x: number; y: number; width: number; still?: boolean }> = ({ who, line, t, x, y, width, still }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const active = line?.who === who;
  const speaking = !still && active && isSpeaking(line, t);
  const since = line ? frame - Math.round(line.startSec * fps) : 0;
  const hop = active && since >= 0 ? spring({ frame: since, fps, config: { damping: 9, stiffness: 190 } }) : 1;
  const breath = Math.sin((frame + (who === "hayes" ? 0 : 24)) / 13) * 5;
  const blink = (frame + (who === "hayes" ? 0 : 47)) % 103 < 4 && frame > 8;
  const mood = active ? line?.mood ?? "happy" : line?.react ?? "happy";
  const pose = active ? line?.pose ?? "idle" : mood === "shock" ? "cheer" : "idle";
  return (
    <div style={{ position: "absolute", left: x - width / 2, top: y + breath - (active ? 26 * Math.sin(Math.min(1, Math.max(0, hop)) * Math.PI) : 0), width, transformOrigin: "50% 100%", transform: `scale(${active ? 1.05 : 0.95})` }}>
      <Character who={who} mood={mood} pose={pose} mouth={speaking ? talk(frame) : 0} blink={blink} tilt={speaking ? Math.sin(frame / 5) * 3.5 : 0} swing={speaking ? Math.sin(frame / 4) * 10 : 0} flip={who === "heesa"} width={width} />
    </div>
  );
};

/* ---------- sets ---------- */

/** Floor with a quiet row of laughs: the apps cover this part, so nothing here has to be read. */
const Floor: React.FC<{ color: string }> = ({ color }) => (
  <div style={{ position: "absolute", left: -20, right: -20, top: 1475, bottom: -20, backgroundColor: color, borderTop: `8px solid ${INK}`, overflow: "hidden" }}>
    <Laughs />
  </div>
);

const Laughs: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {[0, 1, 2].map((i) => (
        <div key={i} dir="rtl" style={{ position: "absolute", top: 70 + i * 130, right: -160 + (i % 2 ? 1 : -1) * Math.sin(frame / 40) * 40, whiteSpace: "nowrap", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 104, lineHeight: 1.2, color: "rgba(255,255,255,0.2)" }}>هههههههه هاهاها هههههههه هاهاها هههههههه</div>
      ))}
    </>
  );
};

const SetPieces: React.FC<{ set: TahyeesReelProps["set"]; accent: string }> = ({ set, accent }) => {
  const s = { stroke: INK, strokeWidth: 8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const pieces: Record<TahyeesReelProps["set"], React.ReactNode> = {
    home: (
      <g>
        <rect x={400} y={905} width={280} height={250} rx={14} fill="#BFE9F5" {...s} />
        <path d="M540 905 V1155 M400 1030 H680" {...s} fill="none" />
        <path d="M370 885 H710 M404 890 Q420 1000 384 1110 M676 890 Q660 1000 696 1110" {...s} fill="none" />
        <path d="M455 1475 V1390 Q455 1350 495 1350 H585 Q625 1350 625 1390 V1475 Z" fill={accent} {...s} />
        <path d="M430 1475 V1420 Q430 1396 455 1396 V1475 M650 1475 V1420 Q650 1396 625 1396 V1475" fill={accent} {...s} />
      </g>
    ),
    street: (
      <g>
        <path d="M-10 1475 V1060 H150 V980 H330 V1475 Z" fill="#F7D9A8" {...s} />
        <path d="M420 1475 V1010 H640 V1475 Z" fill="#F3B98B" {...s} />
        <path d="M730 1475 V950 H910 V1090 H1090 V1475 Z" fill="#F7D9A8" {...s} />
        {[[190, 1030], [262, 1030], [462, 1060], [558, 1060], [462, 1160], [558, 1160], [780, 1000], [850, 1000], [960, 1140]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={42} height={56} rx={6} fill="#7CCFE3" {...s} strokeWidth={6} />
        ))}
      </g>
    ),
    office: (
      <g>
        <rect x={395} y={900} width={290} height={190} rx={14} fill="#fff" {...s} />
        <path d="M430 1050 L500 990 L550 1020 L648 935" fill="none" {...s} stroke="#E5484D" strokeWidth={12} />
        <rect x={400} y={1300} width={280} height={34} rx={8} fill="#B7794A" {...s} />
        <path d="M430 1334 V1475 M650 1334 V1475" {...s} />
        <rect x={478} y={1205} width={124} height={84} rx={8} fill="#59698F" {...s} />
        <path d="M455 1296 H625" {...s} strokeWidth={14} />
      </g>
    ),
    court: (
      <g>
        <path d="M540 890 V1090 M430 940 H650 M470 1096 H610" {...s} fill="none" strokeWidth={12} />
        <path d="M430 940 L385 1040 H475 Z M650 940 L605 1040 H695 Z" fill={YELLOW} {...s} />
        <path d="M430 1475 V1290 H650 V1475 Z" fill="#B7794A" {...s} />
        <path d="M405 1262 H675 V1296 H405 Z" fill="#D79A66" {...s} />
      </g>
    ),
    studio: null,
    party: (
      <g>
        <path d="M-10 905 Q270 1010 540 905 Q810 1010 1090 905" fill="none" {...s} />
        {[60, 170, 280, 390, 500, 610, 720, 830, 940, 1040].map((x, i) => (
          <path key={x} d={`M${x - 34} ${930 + (i % 5 === 0 || i % 5 === 4 ? 0 : 26)} h68 l-34 66 Z`} fill={[accent, YELLOW, "#7ED6A5", "#FF8A5B", "#9B8CFF"][i % 5]} {...s} strokeWidth={6} />
        ))}
      </g>
    ),
  };
  return <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>{pieces[set]}</svg>;
};

/* ---------- formats ---------- */

type View = { p: TahyeesReelProps; line: TahyeesLine; index: number; t: number };

const usePop = (startSec: number, stiffness = 230) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - Math.round(startSec * fps), fps, config: { damping: 13, stiffness } });
  return { opacity: Math.min(1, s * 1.6), scale: interpolate(s, [0, 1], [0.72, 1]) };
};

const Bubble: React.FC<View> = ({ p, line, t }) => {
  const pop = usePop(line.startSec);
  const tail = line.who === "hayes" ? 185 : 695;
  return (
    <div style={{ position: "absolute", left: SAFE.side, right: SAFE.side, bottom: 1920 - 838, opacity: pop.opacity, transform: `scale(${pop.scale})`, transformOrigin: `${tail}px 100%` }}>
      <div style={{ ...box("#fff", 60), boxShadow: "none", padding: "26px 44px 30px" }}>
        <Fit text={line.text} height={390} max={80} min={42} style={{ textAlign: "center", color: INK, lineHeight: 1.5 }}><Spoken line={line} t={t} accent={p.accent} /></Fit>
      </div>
      <svg width={90} height={64} viewBox="0 0 90 64" style={{ position: "absolute", left: tail - 45, bottom: -56 }}>
        <path d="M8 0 L45 54 L82 0" fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const Stage: React.FC<View> = (v) => (
  <>
    <SetPieces set={v.p.set} accent={v.p.accent} />
    <Floor color={v.p.accent} />
    <Actor who="hayes" line={v.line} t={v.t} x={SIDE_X.hayes} y={905} width={390} />
    <Actor who="heesa" line={v.line} t={v.t} x={SIDE_X.heesa} y={905} width={390} />
    {v.index > 0 && v.line.emoji ? <Prop e={v.line.emoji} at={v.line.startSec} y={960} /> : null}
  </>
);

const Prop: React.FC<{ e: string; at: number; y: number; size?: number }> = ({ e, at, y, size = 150 }) => {
  const pop = usePop(at + 0.15, 160);
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: pop.opacity, transform: `scale(${pop.scale}) rotate(${Math.sin(frame / 11) * 6}deg)` }}><Emoji e={e} size={size} /></div>;
};

const Clip: React.FC<{ file: string; at: number }> = ({ file, at }) => {
  const { fps } = useVideoConfig();
  return <Sequence from={Math.round(at * fps)}><OffthreadVideo muted src={staticFile(file)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence>;
};

const News: React.FC<View> = (v) => (
  <>
    {/* the screen behind the desk */}
    <div style={{ ...box("#CDEFF7", 36), position: "absolute", left: 370, width: 340, top: 890, height: 300, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {v.line.clipFile ? <Clip file={v.line.clipFile} at={v.line.startSec} /> : <Prop e={v.line.emoji || v.p.titleEmoji} at={v.line.startSec} y={48} size={160} />}
    </div>
    <Actor who="hayes" line={v.line} t={v.t} x={SIDE_X.hayes - 30} y={900} width={390} />
    <Actor who="heesa" line={v.line} t={v.t} x={SIDE_X.heesa + 30} y={900} width={390} />
    <div style={{ position: "absolute", left: -20, right: -20, top: 1330, height: 700, backgroundColor: v.p.accent, borderTop: `8px solid ${INK}`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, height: 500 }}><Laughs /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 34, backgroundColor: YELLOW, borderBottom: `8px solid ${INK}` }} />
      <div style={{ position: "absolute", top: 72, left: 0, right: 0, display: "flex", justifyContent: "center" }}><Pill text="أخبار هزار… مش حقيقية" bg="#fff" fg={INK} size={44} /></div>
    </div>
  </>
);

const Chat: React.FC<View> = ({ p, index, t }) => {
  const shown = p.lines.slice(0, index + 1).slice(-5);
  const first = index + 1 - shown.length;
  return (
    <>
      <div style={{ ...box("#EFE7DA", 54), position: "absolute", left: SAFE.side, right: SAFE.side, top: 350, height: 890, overflow: "hidden" }}>
        <div dir="rtl" style={{ height: 104, backgroundColor: p.accent, borderBottom: `8px solid ${INK}`, display: "flex", alignItems: "center", gap: 20, padding: "0 34px" }}>
          <Emoji e={p.titleEmoji} size={58} />
          <Fit text={p.title} height={78} max={44} min={26} style={{ flex: 1, color: p.onAccent, whiteSpace: "nowrap", lineHeight: 1.6 }} />
        </div>
        {/* Old messages slide away under the header, never over it. */}
        <div style={{ position: "absolute", top: 104, left: 26, right: 26, bottom: 0, paddingBottom: 30, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 20 }}>
          {shown.map((l, i) => <Message key={first + i} p={p} line={l} t={t} last={first + i === index} />)}
        </div>
      </div>
      <Floor color={p.accent} />
      {p.chatNames ? null : (
        <>
          <Actor who="hayes" line={p.lines[index]} t={t} x={SIDE_X.hayes - 20} y={1215} width={260} />
          <Actor who="heesa" line={p.lines[index]} t={t} x={SIDE_X.heesa + 20} y={1215} width={260} />
        </>
      )}
      {p.chatNames ? (["hayes", "heesa"] as Who[]).map((w) => {
        const on = p.lines[index].who === w;
        const jump = on && isSpeaking(p.lines[index], t) ? Math.abs(Math.sin(t * 9)) * 24 : 0;
        return <div key={w} style={{ position: "absolute", top: 1275 - jump, left: SIDE_X[w] - 130, width: 260, textAlign: "center", transform: `scale(${on ? 1.12 : 0.9})` }}><Emoji e={p.chatNames?.[w]?.avatar} size={190} /></div>;
      }) : null}
    </>
  );
};

const Message: React.FC<{ p: TahyeesReelProps; line: TahyeesLine; t: number; last: boolean }> = ({ p, line, t, last }) => {
  const pop = usePop(line.startSec);
  const mine = line.who === "hayes";
  const name = p.chatNames?.[line.who]?.name ?? (mine ? "هايص" : "هيصة");
  return (
    <div dir="rtl" style={{ alignSelf: mine ? "flex-start" : "flex-end", flexShrink: 0, maxWidth: 690, opacity: pop.opacity, transform: `scale(${pop.scale})`, transformOrigin: mine ? "0% 100%" : "100% 100%" }}>
      <div style={{ ...box(mine ? "#fff" : "#D8F5C8", 34), borderWidth: 6, boxShadow: `0 7px 0 rgba(27,36,64,0.35)`, padding: "10px 30px 16px", fontFamily: DISPLAY_FONT, color: INK }}>
        <div style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.5, color: mine ? "#0C8296" : "#C2334A" }}>{name}</div>
        <div style={{ fontSize: 46, fontWeight: 800, lineHeight: 1.45, textWrap: "balance" }}>{last ? <Spoken line={line} t={t} accent={p.accent} /> : line.text}</div>
      </div>
    </div>
  );
};

const List: React.FC<View> = ({ p, line, index, t }) => {
  let at = index;
  while (at > 0 && !p.lines[at].card) at--;
  const card = p.lines[at].card;
  const number = p.lines.slice(0, at + 1).filter((l) => l.card).length;
  const pop = usePop(p.lines[at].startSec, 170);
  return (
    <>
      <Floor color={p.accent} />
      {card ? (
        <div style={{ position: "absolute", left: SAFE.side, right: SAFE.side, top: 360, height: 545, opacity: pop.opacity, transform: `scale(${pop.scale}) rotate(${number % 2 ? -1.4 : 1.4}deg)` }}>
          <div style={{ ...box("#fff", 56), height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: "40px 40px 26px" }}>
            <Emoji e={card.emoji} size={230} />
            <Fit text={card.title} height={190} max={92} min={46} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.4 }} />
          </div>
          <div style={{ ...box(p.accent, 999), position: "absolute", top: -46, left: 40, width: 116, height: 116, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 62, color: p.onAccent }}>{number}</div>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: SAFE.side, width: 505, top: 975, minHeight: 200 }}>
        <div style={{ ...box(YELLOW, 40), padding: "18px 30px 24px" }}>
          <Fit text={line.text} height={430} max={58} min={36} style={{ textAlign: "center", color: INK, lineHeight: 1.5 }}><Spoken line={line} t={t} accent="#fff" /></Fit>
        </div>
      </div>
      <Actor who={line.who} line={line} t={t} x={800} y={930} width={365} />
    </>
  );
};

/** First line and thumbnail: the title between y 440 and 1245, so no profile grid cuts it. */
const Opening: React.FC<View> = ({ p, line, t }) => {
  const frame = useCurrentFrame();
  const wide = p.title.length;
  return (
    <>
      <Floor color={p.accent} />
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center" }}><Pill text={p.segmentLabel} bg={p.accent} fg={p.onAccent} size={52} tilt={-2} /></div>
      <div style={{ position: "absolute", top: 460, left: SAFE.side, right: SAFE.side }}>
        <div style={{ ...box("#fff", 60), height: 380, padding: "20px 40px", display: "flex", alignItems: "center" }}>
          <Fit text={p.title} height={300} max={wide < 14 ? 148 : 124} min={56} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.36 }} />
        </div>
      </div>
      <Actor who="hayes" line={line} t={t} x={270} y={880} width={385} still={frame < COVER_INTRO_FRAMES} />
      <Actor who="heesa" line={line} t={t} x={810} y={880} width={385} still={frame < COVER_INTRO_FRAMES} />
      <div style={{ position: "absolute", top: 890, left: 0, right: 0, textAlign: "center", transform: `rotate(${Math.sin(frame / 10) * 5}deg)` }}><Emoji e={p.titleEmoji} size={165} /></div>
    </>
  );
};

const Outro: React.FC<{ p: TahyeesReelProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 11, stiffness: 150 } });
  return (
    <AbsoluteFill>
      <Rays soft={p.accent} accent="#fff" turn={frame / 3} cy="40%" />
      <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${s})` }}>
        <Badge size={500} bg={CREAM} />
        <div style={{ ...box("#fff", 50), marginTop: 44, padding: "2px 60px", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 84, lineHeight: 1.6, color: INK }}>{p.brandName}</div>
        <div style={{ marginTop: 40 }}><Pill text={p.outroShort} bg={YELLOW} fg={INK} size={46} /></div>
      </div>
    </AbsoluteFill>
  );
};

export const TahyeesReel: React.FC<TahyeesReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const outroStart = durationInFrames - p.outroFrames;
  let index = 0;
  p.lines.forEach((l, i) => { if (t >= l.startSec) index = i; });
  const line = p.lines[index];
  const view: View = { p, line, index, t };
  const Format = { stage: Stage, news: News, chat: Chat, list: List }[p.format];
  const punch = p.punchSec ? Math.round(p.punchSec * fps) : 0;
  const shake = punch && frame >= punch && frame < punch + 12 ? Math.sin(frame * 2.4) * (12 - (frame - punch)) : 0;
  return (
    <AbsoluteFill data-canvas="" style={{ backgroundColor: p.soft }}>
      <Sequence durationInFrames={outroStart}>
        <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
          <Rays soft={p.soft} accent={p.accent} turn={frame / 6} />
          {index === 0 ? <Opening {...view} /> : (
            <>
              <Format {...view} />
              <div style={{ position: "absolute", top: SAFE.top, right: SAFE.side }}><Pill text={p.segmentLabel} bg={p.accent} fg={p.onAccent} size={42} /></div>
              {p.format === "stage" || p.format === "news" ? <Bubble {...view} /> : null}
            </>
          )}
        </AbsoluteFill>
      </Sequence>
      <Sequence from={outroStart}><Outro p={p} /></Sequence>
      {p.lines.map((l, i) => (i > 0 && p.popFile ? <Sequence key={i} from={Math.round(l.startSec * fps)} durationInFrames={12}><Audio src={staticFile(p.popFile)} volume={0.22} /></Sequence> : null))}
      {punch && p.rimshotFile ? <Sequence from={punch}><Audio src={staticFile(p.rimshotFile)} volume={0.5} /></Sequence> : null}
      {p.whooshFile ? <Sequence from={outroStart}><Audio src={staticFile(p.whooshFile)} volume={0.35} /></Sequence> : null}
      {p.voiceoverFile ? <Audio src={staticFile(p.voiceoverFile)} /> : null}
      {p.bedFile ? <Audio src={staticFile(p.bedFile)} volume={0.13} /> : null}
      <SafeZoneGuide show={p.showSafeZone} />
    </AbsoluteFill>
  );
};
