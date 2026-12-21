// Episode 11 «الإشارة والمطب». MARKS.yellow is when the light turns yellow in the last shot.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "11";
export const END_TEXT = ["بتقفوا للإشارة", "ولا للمطب؟"], MARKS = { yellow: 3.4 };
export const SHOTS = [
  { id: 1, dur: 4.6, sfx: [["whoosh", 0.25], ["whoosh", 1.9], ["horn", 2.1]], lines: [["01-signal", 0.4, [["أحمر!", 0, 0.7], ["أحمر يا جماعة!", 0.8, 2.1], ["محدش شايفني؟!", 2.2, 3.7]]]] },
  { id: 2, dur: 3.0, sfx: [], lines: [["02-bump", 0.4, [["ريّحي نفسك يا أستاذة.", 0, 2.2]]]] },
  { id: 3, dur: 3.8, sfx: [], lines: [["03a-signal", 0.2, [["أنا القانون!", 0, 1.3]]], ["03b-bump", 1.8, [["وأنا المطب.", 0, 1.4]]]] },
  { id: 4, dur: 5.2, sfx: [["brake", 0.5], ["thunk", 1.35], ["thunk", 2.35]], lines: [["04-bump", 2.8, [["شفتي؟", 0, 0.7], ["ده اسمه احترام.", 0.8, 2.2]]]] },
  { id: 5, dur: 4.8, sfx: [], lines: [["05-signal", 0.3, [["عشر سنين واقفة…", 0, 1.7], ["ومحدش وقف لي مرة.", 1.8, 3.8]]]] },
  { id: 6, dur: 4.2, sfx: [["brake", 0.5], ["shimmer", 1.4]], lines: [["06-signal", 1.4, [["وقف!", 0, 0.7], ["وقف عشاني!", 0.8, 2.2]]]] },
  { id: 7, dur: 3.2, sfx: [["cough", 0.05]], lines: [["07-driver", 0.7, [["البنزين خلص يا جدعان!", 0, 1.7]]]] },
  { id: 8, dur: 5.6, sfx: [["key", 3.4]], lines: [["08a-bump", 0.4, [["معلش يا أستاذة.", 0, 1.6]]], ["08b-signal", 2.3, [["أنا هقلب أصفر…", 0, 1.5], ["من الزعل.", 1.6, 2.8]]]] },
];
export const SCORE = [["walk", 1, 0, 4, 0], ["walk", 4, 2.7, 5, 0], ["sad", 5, 0.2, 6, 0], ["hope", 6, 1.2, 7, 0], ["sad", 7, 2.3, 8, 0], ["tender", 8, 0, 8, 5.2], ["walk", 8, 5.3, "end", 0]], NIGHTS = [[1, 8]];
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
