import React from "react";

/*
 * «هايص» and «هيصة», the two hosts of «تهييس دوت كوم» (owner 2026-12-24: the two characters of the old logo,
 * drawn again in a newer style). Drawn here from zero as vectors, so the face, the arms and the mouth can move.
 */

export type Who = "hayes" | "heesa";
export type Mood = "happy" | "shock" | "angry" | "smug" | "sad" | "think";
export type Pose = "idle" | "wave" | "point" | "shrug" | "hips" | "cheer";

const INK = "#1B2440";
const SKIN = "#FFD8B0";
const SKIN_SHADE = "#F6BC8A";
const GOLD = "#F2B632";

type LookProps = {
  who: Who;
  mood?: Mood;
  pose?: Pose;
  /** 0 closed, 1 half open, 2 wide open */
  mouth?: 0 | 1 | 2;
  blink?: boolean;
  /** Small lean of the head, in degrees. */
  tilt?: number;
  /** Extra swing of the raised arm, in degrees. */
  swing?: number;
  /** Mirror the figure, so it faces the other one. */
  flip?: boolean;
  width?: number;
};

const stroke = { stroke: INK, strokeWidth: 7, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Shoulder angles per pose: 0 hangs down, positive swings outwards and up. */
const ARMS: Record<Pose, [near: number, far: number]> = {
  idle: [16, 16],
  wave: [128, 16],
  point: [96, 20],
  shrug: [74, 74],
  hips: [36, 36],
  cheer: [126, 126],
};

const Arm: React.FC<{ side: 1 | -1; angle: number; sleeve: string }> = ({ side, angle, sleeve }) => {
  const x = 200 + side * 58;
  return (
    <g transform={`rotate(${-side * angle} ${x} 402)`}>
      <path d={`M${x} 402 L${x + side * 5} 484`} stroke={INK} strokeWidth={43} strokeLinecap="round" fill="none" />
      <path d={`M${x} 402 L${x + side * 5} 484`} stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
      <circle cx={x + side * 5} cy={508} r={21} fill={SKIN} {...stroke} />
    </g>
  );
};

const Eye: React.FC<{ x: number; mood: Mood; blink?: boolean }> = ({ x, mood, blink }) => {
  const y = 236;
  if (blink) return <path d={`M${x - 22} ${y + 4} q22 16 44 0`} fill="none" {...stroke} />;
  const wide = mood === "shock";
  const ry = wide ? 34 : 29;
  const look = mood === "think" ? [7, -11] : mood === "smug" ? [8, 5] : mood === "sad" ? [0, 9] : [4, 2];
  return (
    <g>
      <ellipse cx={x} cy={y} rx={wide ? 30 : 26} ry={ry} fill="#fff" {...stroke} strokeWidth={6} />
      <circle cx={x + look[0]} cy={y + look[1]} r={wide ? 9 : 14} fill={INK} />
      <circle cx={x + look[0] + 5} cy={y + look[1] - 5} r={wide ? 3 : 5} fill="#fff" />
      {/* Heavy eyelid for the tired, proud look. */}
      {mood === "smug" ? <path d={`M${x - 29} ${y + 1} V${y - 32} H${x + 29} V${y + 1} Z`} fill={SKIN} /> : null}
      {mood === "smug" ? <path d={`M${x - 26} ${y + 1} H${x + 26}`} {...stroke} strokeWidth={6} /> : null}
    </g>
  );
};

const Brow: React.FC<{ x: number; side: 1 | -1; mood: Mood; color: string }> = ({ x, side, mood, color }) => {
  const y = mood === "shock" ? 176 : mood === "think" && side === 1 ? 176 : 190;
  const slope = mood === "angry" ? 13 : mood === "sad" ? -11 : mood === "smug" && side === 1 ? -9 : 0;
  return <path d={`M${x - side * 21} ${y + slope} Q${x} ${y - 10} ${x + side * 21} ${y - slope}`} fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" />;
};

const Mouth: React.FC<{ open: 0 | 1 | 2; mood: Mood }> = ({ open, mood }) => {
  if (open === 0) {
    const d = mood === "sad" || mood === "angry" ? "M180 322 q20 -13 40 0" : mood === "shock" ? "" : "M176 314 q24 20 48 0";
    if (!d) return <ellipse cx={200} cy={320} rx={11} ry={13} fill="#7A1F2E" {...stroke} strokeWidth={6} />;
    return <path d={d} fill="none" {...stroke} />;
  }
  const h = open === 1 ? 17 : 34;
  return (
    <g>
      <path d={`M170 308 Q200 ${302} 230 308 Q228 ${312 + h} 200 ${312 + h} Q172 ${312 + h} 170 308 Z`} fill="#7A1F2E" {...stroke} strokeWidth={6} />
      {open === 2 ? <ellipse cx={200} cy={338} rx={16} ry={7} fill="#FF7B86" /> : null}
    </g>
  );
};

/** One curled half of the moustache, mirrored for the other side. */
const Moustache: React.FC<{ color: string; small?: boolean }> = ({ color, small }) => {
  const half = "M200 286 C186 268 156 270 142 286 C132 298 116 298 110 286 C106 276 116 268 124 274 C116 256 92 266 94 288 C97 316 138 320 160 306 C178 296 190 300 200 298 Z";
  return (
    <g transform={small ? "translate(200 290) scale(0.72) translate(-200 -290)" : undefined}>
      <path d={half} fill={color} />
      <path d={half} fill={color} transform="matrix(-1 0 0 1 400 0)" />
    </g>
  );
};

const TopHat: React.FC<{ band: string; small?: boolean }> = ({ band, small }) => (
  <g transform={small ? "rotate(17 262 108) translate(262 112) scale(0.62) translate(-200 -128)" : "rotate(-8 200 128)"}>
    <path d="M136 128 L126 22 Q200 4 274 22 L264 128 Z" fill="#2B3557" {...stroke} />
    <path d="M133 96 L136 128 L264 128 L267 96 Q200 112 133 96 Z" fill={band} {...stroke} strokeWidth={6} />
    <path d="M150 36 Q153 62 156 82" stroke="#5E6C9C" strokeWidth={9} strokeLinecap="round" fill="none" />
    <path d="M92 124 Q200 158 308 124 Q312 142 292 148 Q200 172 108 148 Q88 142 92 124 Z" fill="#2B3557" {...stroke} />
  </g>
);

export const Character: React.FC<LookProps> = ({ who, mood = "happy", pose = "idle", mouth = 0, blink, tilt = 0, swing = 0, flip, width = 400 }) => {
  const he = who === "hayes";
  const hair = he ? "#7A4A2B" : "#2A2140";
  const accent = he ? "#19B5C9" : "#FF5A6E";
  const [near, far] = ARMS[pose];
  return (
    <svg width={width} height={(width * 640) / 400} viewBox="0 0 400 640" style={{ overflow: "visible", transform: flip ? "scaleX(-1)" : undefined }}>
      {/* legs and shoes */}
      <g {...stroke}>
        <path d="M168 520 V598 M232 520 V598" stroke={INK} strokeWidth={he ? 41 : 30} fill="none" />
        <path d="M168 520 V594 M232 520 V594" stroke={he ? "#4A5A8C" : SKIN} strokeWidth={he ? 28 : 17} fill="none" />
        <path d="M190 612 H140 Q132 590 156 586 H190 Z" fill={he ? "#8A4B2C" : accent} />
        <path d="M210 612 H260 Q268 590 244 586 H210 Z" fill={he ? "#8A4B2C" : accent} />
      </g>
      {/* long hair falls behind the body */}
      {he ? null : <path d="M84 200 C58 300 62 396 96 428 C140 452 260 452 304 428 C338 396 342 300 316 200 Z" fill={hair} {...stroke} />}
      <Arm side={-1} angle={far} sleeve={he ? "#FFFFFF" : "#FFE9C9"} />
      {/* body */}
      {he ? (
        <g>
          <path d="M142 388 Q200 366 258 388 L264 536 Q200 552 136 536 Z" fill="#FFFFFF" {...stroke} />
          <path d="M142 388 Q160 380 176 378 L200 452 L224 378 Q240 380 258 388 L264 536 Q200 552 136 536 Z" fill={accent} {...stroke} />
          <path d="M200 452 V543" {...stroke} strokeWidth={6} />
          <circle cx={216} cy={478} r={6} fill={GOLD} stroke={INK} strokeWidth={3} />
          <circle cx={216} cy={510} r={6} fill={GOLD} stroke={INK} strokeWidth={3} />
        </g>
      ) : (
        <g>
          <path d="M146 388 Q200 366 254 388 L258 462 L292 548 Q200 574 108 548 L142 462 Z" fill={accent} {...stroke} />
          <path d="M142 462 Q200 480 258 462" fill="none" {...stroke} strokeWidth={6} />
          {[[150, 520], [188, 536], [228, 530], [262, 522], [170, 496], [216, 498]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={6} fill="#FFE9C9" />
          ))}
        </g>
      )}
      <Arm side={1} angle={near + swing} sleeve={he ? "#FFFFFF" : "#FFE9C9"} />
      {/* bow tie */}
      <g transform="translate(200 392)">
        <path d="M0 0 L-38 -20 V20 Z M0 0 L38 -20 V20 Z" fill={he ? "#FF5A6E" : GOLD} {...stroke} strokeWidth={6} />
        <circle r={10} fill={he ? "#FF5A6E" : GOLD} {...stroke} strokeWidth={6} />
      </g>
      {/* head */}
      <g transform={`rotate(${tilt} 200 350)`}>
        <circle cx={88} cy={248} r={22} fill={SKIN} {...stroke} />
        <circle cx={312} cy={248} r={22} fill={SKIN} {...stroke} />
        <path d="M88 226 C88 140 138 112 200 112 C262 112 312 140 312 226 C312 318 264 362 200 362 C136 362 88 318 88 226 Z" fill={SKIN} {...stroke} />
        <ellipse cx={118} cy={286} rx={17} ry={11} fill={SKIN_SHADE} />
        <ellipse cx={282} cy={286} rx={17} ry={11} fill={SKIN_SHADE} />
        {/* fringe */}
        {he ? (
          <path d="M82 218 C74 140 124 98 200 98 C276 98 326 140 318 218 C306 196 296 178 278 166 C270 184 254 178 246 162 C234 184 208 184 198 160 C186 182 160 184 150 164 C140 182 122 182 114 170 C100 182 90 200 82 218 Z" fill={hair} {...stroke} />
        ) : (
          <path d="M80 262 C62 150 120 94 200 94 C280 94 338 150 320 262 C312 214 296 184 262 158 C226 182 150 190 118 172 C100 194 88 224 80 262 Z" fill={hair} {...stroke} />
        )}
        <Brow x={152} side={-1} mood={mood} color={hair} />
        <Brow x={248} side={1} mood={mood} color={hair} />
        <Eye x={152} mood={mood} blink={blink} />
        <Eye x={248} mood={mood} blink={blink} />
        {/* monocle */}
        <circle cx={248} cy={236} r={44} fill="rgba(170,230,255,0.22)" stroke={INK} strokeWidth={15} />
        <circle cx={248} cy={236} r={44} fill="none" stroke={GOLD} strokeWidth={8} />
        <path d="M222 214 l12 -11" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
        <path d="M288 256 C322 300 312 352 262 384" fill="none" stroke={INK} strokeWidth={8} strokeDasharray="1 11" strokeLinecap="round" />
        <Mouth open={mouth} mood={mood} />
        <Moustache color={he ? "#4A2A17" : hair} small={!he} />
        <TopHat band={accent} small={!he} />
      </g>
    </svg>
  );
};
