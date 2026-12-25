import React from "react";
import { AbsoluteFill } from "remotion";
import { DISPLAY_FONT } from "../NewsReel";
import { Character, type Mood, type Pose, type Who } from "./Character";
import { Badge, CREAM, Emoji, Fit, INK, Pill, Rays, YELLOW, box } from "./parts";
import type { TahyeesPostProps } from "./types";

/* Picture posts of «تهييس دوت كوم», 1080x1350 (4:5): one joke that is read in three seconds. */

const Host: React.FC<{ who: Who; mood: Mood; pose: Pose; left?: number; right?: number; bottom: number; width: number; mouth?: 0 | 1 | 2; flip?: boolean }> = ({ who, mood, pose, left, right, bottom, width, mouth = 1, flip }) => (
  <div style={{ position: "absolute", left, right, bottom, width, height: (width * 640) / 400 }}><Character who={who} mood={mood} pose={pose} mouth={mouth} width={width} flip={flip} /></div>
);

const Headline: React.FC<{ p: TahyeesPostProps; height: number; max?: number; bg?: string }> = ({ p, height, max = 92, bg = "#fff" }) => (
  <div style={{ ...box(bg, 50), height, padding: "14px 44px", display: "flex", alignItems: "center" }}>
    <Fit text={p.headline} height={height - 56} max={max} min={38} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.42 }} />
  </div>
);

const Question: React.FC<{ p: TahyeesPostProps }> = ({ p }) => (
  <>
    <div style={{ position: "absolute", top: 180, left: 70, right: 70 }}>
      <Headline p={p} height={440} max={108} />
      {p.sub ? <div style={{ display: "flex", justifyContent: "center", marginTop: 44 }}><div style={{ ...box(YELLOW, 40), boxShadow: `0 8px 0 ${INK}`, maxWidth: 860, padding: "4px 40px" }}><Fit text={p.sub} height={150} max={50} min={32} weight={800} style={{ textAlign: "center", color: INK }} /></div></div> : null}
    </div>
    <Host who="hayes" mood="think" pose="idle" left={95} bottom={-60} width={310} mouth={0} />
    <Host who="heesa" mood="shock" pose="shrug" right={95} bottom={-60} width={310} flip mouth={0} />
    <div style={{ position: "absolute", bottom: 210, left: 0, right: 0, textAlign: "center" }}><Emoji e={p.emoji} size={210} /></div>
  </>
);

const Choices: React.FC<{ p: TahyeesPostProps }> = ({ p }) => (
  <>
    <div style={{ position: "absolute", top: 170, left: 70, right: 70 }}><Headline p={p} height={230} max={76} /></div>
    <div dir="rtl" style={{ position: "absolute", top: 455, left: 70, right: 70, bottom: 130, display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: "38px 30px" }}>
      {(p.options || []).slice(0, 4).map((o, i) => (
        <div key={i} style={{ ...box("#fff", 44), position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "26px 26px 14px" }}>
          <Emoji e={o.emoji} size={138} />
          <Fit text={o.text} height={128} max={50} min={30} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.4 }} />
          <div style={{ ...box(p.accent, 999), borderWidth: 6, boxShadow: "none", position: "absolute", top: -22, right: 22, width: 78, height: 78, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 42, color: p.onAccent }}>{i + 1}</div>
        </div>
      ))}
    </div>
  </>
);

const Compare: React.FC<{ p: TahyeesPostProps }> = ({ p }) => (
  <>
    <div style={{ position: "absolute", top: 170, left: 70, right: 70 }}><Headline p={p} height={200} max={74} /></div>
    <div dir="rtl" style={{ position: "absolute", top: 425, left: 70, right: 70, height: 545, display: "flex", gap: 30 }}>
      {(p.sides || []).slice(0, 2).map((s, i) => (
        <div key={i} style={{ ...box(i ? "#FFE1DC" : "#DFF6E4", 44), flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ backgroundColor: i ? "#FF5A6E" : "#35B36B", borderBottom: `8px solid ${INK}` }}><Fit text={s.label} height={92} max={50} min={30} style={{ textAlign: "center", color: "#fff", lineHeight: 1.7 }} /></div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "8px 28px" }}>
            <Emoji e={s.emoji} size={165} />
            <Fit text={s.text} height={205} max={54} min={30} style={{ width: "100%", textAlign: "center", color: INK, marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
    <Host who="hayes" mood="shock" pose="shrug" left={110} bottom={-165} width={310} mouth={0} />
    <Host who="heesa" mood="happy" pose="point" right={110} bottom={-165} width={310} flip mouth={2} />
  </>
);

const NOTE = {
  dictionary: { paper: "#FFFDF4", hosts: ["smug", "point"] as [Mood, Pose] },
  law: { paper: "#FFF8DC", hosts: ["angry", "point"] as [Mood, Pose] },
  ad: { paper: "#FFFFFF", hosts: ["happy", "cheer"] as [Mood, Pose] },
  certificate: { paper: "#FFFBEA", hosts: ["happy", "cheer"] as [Mood, Pose] },
};

const Note: React.FC<{ p: TahyeesPostProps }> = ({ p }) => {
  const style = p.noteStyle || "dictionary";
  const look = NOTE[style];
  return (
    <>
      <div style={{ ...box(look.paper, 40), position: "absolute", top: 185, left: 70, right: 70, height: 790, padding: 22 }}>
        <div style={{ height: "100%", boxSizing: "border-box", border: style === "dictionary" ? "none" : `5px ${style === "ad" ? "dashed" : "double"} ${p.accent}`, borderWidth: style === "certificate" || style === "law" ? 12 : 5, borderRadius: 24, padding: "22px 30px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly" }}>
          {p.emoji ? <Emoji e={p.emoji} size={128} /> : null}
          <Fit text={p.headline} height={190} max={96} min={42} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.36 }} />
          <div style={{ width: 200, height: 9, borderRadius: 9, backgroundColor: p.accent }} />
          <Fit text={p.body || ""} height={290} max={60} min={32} weight={700} style={{ width: "100%", textAlign: "center", color: INK, lineHeight: 1.5 }} />
        </div>
      </div>
      {p.footer ? <div style={{ position: "absolute", top: 1020, left: 340, right: 70 }}><div style={{ ...box(YELLOW, 36), boxShadow: `0 8px 0 ${INK}`, padding: "6px 30px" }}><Fit text={p.footer} height={138} max={44} min={28} weight={800} style={{ textAlign: "center", color: INK }} /></div></div> : null}
      <Host who={style === "ad" || style === "law" ? "heesa" : "hayes"} mood={look.hosts[0]} pose={look.hosts[1]} left={50} bottom={-190} width={290} mouth={2} />
    </>
  );
};

const Receipt: React.FC<{ p: TahyeesPostProps }> = ({ p }) => {
  const rows = (p.options || []).slice(0, 6);
  return (
    <>
      <div style={{ position: "absolute", top: 170, left: 225, width: 630, transform: "rotate(-1.6deg)", filter: `drop-shadow(0 12px 0 ${INK})` }}>
        <div style={{ backgroundColor: "#fff", padding: "34px 44px 62px", clipPath: "polygon(0 0,100% 0,100% 97%,95% 100%,90% 97%,85% 100%,80% 97%,75% 100%,70% 97%,65% 100%,60% 97%,55% 100%,50% 97%,45% 100%,40% 97%,35% 100%,30% 97%,25% 100%,20% 97%,15% 100%,10% 97%,5% 100%,0 97%)" }}>
          <Fit text={p.headline} height={150} max={60} min={34} style={{ textAlign: "center", color: INK, lineHeight: 1.4 }} />
          <div style={{ borderTop: `5px dashed ${INK}`, margin: "16px 0" }} />
          {rows.map((o, i) => (
            <div key={i} dir="rtl" style={{ display: "flex", alignItems: "center", gap: 18, minHeight: 82, fontFamily: DISPLAY_FONT, color: INK }}>
              <div style={{ flex: 1, fontWeight: 700, fontSize: o.text.length > 26 ? 31 : 36, lineHeight: 1.4 }}>{o.text}</div>
              <div style={{ fontWeight: 900, fontSize: 36, whiteSpace: "nowrap" }}>{o.value}</div>
            </div>
          ))}
          <div style={{ borderTop: `5px dashed ${INK}`, margin: "16px 0" }} />
          <Fit text={p.footer || ""} height={150} max={50} min={32} style={{ textAlign: "center", color: "#D92D43" }} />
        </div>
      </div>
      <Host who="hayes" mood="shock" pose="cheer" left={-15} bottom={-110} width={300} mouth={0} />
      <Host who="heesa" mood="smug" pose="hips" right={-15} bottom={-110} width={300} flip mouth={0} />
    </>
  );
};

const Notify: React.FC<{ p: TahyeesPostProps }> = ({ p }) => (
  <>
    <div style={{ position: "absolute", top: 175, left: 130, right: 130, height: 1150, borderRadius: 90, border: `14px solid ${INK}`, background: `linear-gradient(200deg, ${p.accent} 0%, #243056 85%)`, overflow: "hidden" }}>
      <div style={{ margin: "26px auto 0", width: 190, height: 40, borderRadius: 40, backgroundColor: INK }} />
      <div style={{ marginTop: 16 }}><Fit text={p.sub || "3:00 الفجر"} height={130} max={86} min={40} style={{ textAlign: "center", color: "#fff", lineHeight: 1.4 }} /></div>
      <div style={{ padding: "18px 34px", display: "flex", flexDirection: "column", gap: 34 }}>
        {(p.options || []).slice(0, 4).map((o, i) => (
          <div key={i} dir="rtl" style={{ backgroundColor: "rgba(255,255,255,0.96)", borderRadius: 36, border: `6px solid ${INK}`, padding: "20px 28px", minHeight: 196, boxSizing: "border-box", display: "flex", gap: 24, alignItems: "center" }}>
            <Emoji e={p.emoji} size={104} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 32, color: "#0C8296", lineHeight: 1.5 }}>{p.headline}</div>
              <Fit text={o.text} height={132} max={48} min={30} weight={800} style={{ color: INK, lineHeight: 1.4 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
    <Host who="hayes" mood="shock" pose="cheer" left={10} bottom={-255} width={300} mouth={0} />
  </>
);

const Poll: React.FC<{ p: TahyeesPostProps }> = ({ p }) => {
  const colors = [p.accent, "#FF8A5B", "#7ED6A5", "#9B8CFF"];
  return (
    <>
      <div style={{ position: "absolute", top: 170, left: 70, right: 70 }}><Headline p={p} height={240} max={74} /></div>
      <div style={{ ...box("#fff", 44), position: "absolute", top: 465, left: 70, right: 70, height: 590, padding: "20px 40px", display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>
        {(p.options || []).slice(0, 4).map((o, i) => (
          <div key={i} dir="rtl">
            <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
              <div style={{ flex: 1 }}><Fit text={o.text} height={62} max={42} min={25} weight={800} style={{ color: INK, whiteSpace: "nowrap" }} /></div>
              <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 44, color: INK }}>{o.percent}%</div>
            </div>
            <div style={{ height: 40, borderRadius: 40, border: `6px solid ${INK}`, backgroundColor: "#EEF1F6", overflow: "hidden" }}><div style={{ width: `${o.percent ? Math.max(3, Math.min(100, o.percent)) : 0}%`, height: "100%", backgroundColor: colors[i] }} /></div>
          </div>
        ))}
      </div>
      <Host who="hayes" mood="smug" pose="hips" left={110} bottom={-235} width={280} mouth={0} />
      <Host who="heesa" mood="happy" pose="cheer" right={110} bottom={-235} width={280} flip mouth={2} />
      {p.footer ? <div style={{ position: "absolute", bottom: 130, left: 380, width: 320 }}><Fit text={p.footer} height={130} max={36} min={24} weight={800} style={{ textAlign: "center", color: INK }} /></div> : null}
    </>
  );
};

const PostBody: React.FC<TahyeesPostProps> = (p) => {
  const Layout = { question: Question, choices: Choices, compare: Compare, note: Note, receipt: Receipt, notify: Notify, poll: Poll }[p.layout];
  return (
    <>
      <Layout p={p} />
      <div dir="rtl" style={{ position: "absolute", top: 44, left: 70, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Pill text={p.segmentLabel} bg={p.accent} fg={p.onAccent} size={46} tilt={-1.5} />
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 34, color: INK }}>{p.brandName}</div>
          <Badge size={92} bg={CREAM} />
        </div>
      </div>
    </>
  );
};

export const TahyeesPost: React.FC<TahyeesPostProps> = (p) => (
  <AbsoluteFill data-canvas="">
    <Rays soft={p.soft} accent={p.accent} cy="58%" turn={4.5} />
    <PostBody {...p} />
  </AbsoluteFill>
);

/** The same picture as a story, 1080x1920: all of it between the top 230 and the bottom 400 the apps cover, on a floor. */
export const TahyeesStory: React.FC<TahyeesPostProps> = (p) => (
  <AbsoluteFill data-canvas="">
    <Rays soft={p.soft} accent={p.accent} cy="50%" turn={4.5} />
    <div style={{ position: "absolute", top: 230, left: 0, width: 1080, height: 1350, transform: "scale(0.955)", transformOrigin: "50% 0", clipPath: "inset(0 -60px 0 -60px)" }}><PostBody {...p} /></div>
    <div style={{ position: "absolute", left: -20, right: -20, top: 1512, bottom: -20, backgroundColor: p.accent, borderTop: `8px solid ${INK}`, overflow: "hidden" }}>
      {[0, 1, 2].map((i) => <div key={i} dir="rtl" style={{ position: "absolute", top: 40 + i * 130, right: i % 2 ? -200 : -120, whiteSpace: "nowrap", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 104, lineHeight: 1.2, color: "#fff", opacity: 0.22 }}>هههههههه هاهاها هههههههه هاهاها هههههههه</div>)}
    </div>
  </AbsoluteFill>
);

/** Profile picture (1080x1080) and the sheet of the two characters. */
export const TahyeesLogo: React.FC = () => (
  <AbsoluteFill data-canvas="">
    <Rays soft="#19B5C9" accent="#FFFFFF" cy="50%" />
    <Host who="hayes" mood="happy" pose="idle" left={45} bottom={20} width={490} mouth={2} />
    <Host who="heesa" mood="happy" pose="idle" right={45} bottom={20} width={490} flip mouth={2} />
    <div style={{ position: "absolute", bottom: 200, left: 170, right: 170 }}>
      <div style={{ ...box("#fff", 50), padding: "0 30px" }}><Fit text="تهييس دوت كوم" height={150} max={92} style={{ textAlign: "center", color: INK, whiteSpace: "nowrap", lineHeight: 1.55 }} /></div>
    </div>
  </AbsoluteFill>
);

const LOOKS: [Who, Mood, Pose, 0 | 1 | 2][] = [
  ["hayes", "happy", "wave", 2], ["heesa", "happy", "hips", 1], ["hayes", "shock", "cheer", 0], ["heesa", "shock", "shrug", 2], ["hayes", "smug", "point", 1],
  ["heesa", "smug", "point", 0], ["hayes", "angry", "hips", 2], ["heesa", "angry", "point", 2], ["hayes", "sad", "idle", 0], ["heesa", "think", "idle", 0],
];
export const TahyeesCast: React.FC = () => (
  <AbsoluteFill>
    <Rays soft={CREAM} accent={YELLOW} cy="50%" />
    <div style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "26px 70px", paddingTop: 40 }}>
      {LOOKS.map(([who, mood, pose, mouth], i) => <Character key={i} who={who} mood={mood} pose={pose} mouth={mouth} width={290} flip={i % 2 === 1} />)}
    </div>
  </AbsoluteFill>
);
