// Episode 10 «نص ليمونة». MARKS.off is when the fridge door closes in the last shot.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "10";
export const END_TEXT = ["إيه أقدم حاجة", "في تلاجتكم؟"], MARKS = { off: 4.3 };
export const SHOTS = [
  { id: 1, dur: 4.0, sfx: [["fridge", 0.0], ["thunk", 0.45], ["clink", 0.5]], lines: [["01-melon", 0.8, [["وسّعوا! وسّعوا!", 0, 1.4], ["البطيخة وصلت!", 1.5, 2.9]]]] },
  { id: 2, dur: 4.4, sfx: [], lines: [["02-lemon", 0.3, [["براحة يا اختي…", 0, 1.5], ["ده أنا هنا من رمضان.", 1.6, 3.6]]]] },
  { id: 3, dur: 3.6, sfx: [["pop", 0.05]], lines: [["03-melon", 0.2, [["من رمضان؟!", 0, 1.2], ["ومحدش عصرك؟", 1.3, 2.8]]]] },
  { id: 4, dur: 5.4, sfx: [], lines: [["04-lemon", 0.3, [["كل يوم يفتحوا الباب…", 0, 1.8], ["يبصوا لي…", 1.9, 3.0], ["ويقفلوا.", 3.1, 4.3]]]] },
  { id: 5, dur: 5.4, sfx: [], lines: [["05a-melon", 0.2, [["بيدوّروا على إيه؟", 0, 1.4]]], ["05b-lemon", 1.9, [["ولا حاجة.", 0, 0.9], ["دول بيفتحوا التلاجة يفكروا.", 1.0, 3.2]]]] },
  { id: 6, dur: 3.6, sfx: [["fridge", 0.55], ["shimmer", 0.75]], lines: [["06-melon", 0.85, [["النور نوّر!", 0, 1.0], ["جايين ياخدوني!", 1.1, 2.5]]]] },
  { id: 7, dur: 5.8, sfx: [["fall", 0.02]], lines: [["07a-melon", 0.4, [["خلّصوني…", 0, 1.1], ["في قعدة واحدة.", 1.2, 2.7]]], ["07b-lemon", 3.4, [["الشهرة وحشة يا اختي.", 0, 2.1]]]] },
  { id: 8, dur: 5.4, sfx: [["fridge", 0.02], ["fridge", 4.3]], lines: [["08a-mama", 0.2, [["حد شاف نص الليمونة؟", 0, 1.6]]], ["08b-lemon", 2.0, [["هششش…", 0, 0.9], ["ولا كأني هنا.", 1.0, 2.2]]]] },
];
export const SCORE = [["walk", 1, 0.6, 2, 0], ["walk", 2, 0, 4, 0], ["sad", 4, 0.2, 5, 0], ["walk", 5, 0, 6, 0], ["hope", 6, 0.7, 7, 0], ["sad", 7, 0.1, 8, 0], ["walk", 8, 1.8, 8, 4.2], ["walk", 8, 5.1, "end", 0]], NIGHTS = [];
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
