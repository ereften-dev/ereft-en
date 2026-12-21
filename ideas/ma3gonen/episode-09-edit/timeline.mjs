// Episode 9 «أبو كيس».
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "09";
export const END_TEXT = ["الريموت عندكم", "لابس كيس؟"], MARKS = { hit: 2.0 };
export const SHOTS = [
  { id: 1, dur: 3.9, sfx: [["thunk", 2.0], ["rattle", 2.05]], lines: [["01a-man", 0.2, [["الريموت ده مش شغال!", 0, 1.7]]], ["01b-remote", 2.2, [["آه! ضهري!", 0, 1.4]]]] },
  { id: 2, dur: 2.8, sfx: [], lines: [["02-cushion", 0.2, [["قولهم إن البطارية خلصت!", 0, 2.2]]]] },
  { id: 3, dur: 6.4, sfx: [["rattle", 0.02]], lines: [["03-remote", 0.25, [["بقالي سنة بقول!", 0, 1.5], ["بيبدّلوا اليمين مكان الشمال…", 1.6, 4.0], ["ويقولوا اتصلّح!", 4.1, 5.7]]]] },
  { id: 4, dur: 4.0, sfx: [["crinkle", 1.9]], lines: [["04a-cushion", 0.2, [["ولابس كيس ليه؟", 0, 1.5]]], ["04b-remote", 2.0, [["عشان أفضل جديد.", 0, 1.7]]]] },
  { id: 5, dur: 3.9, sfx: [], lines: [["05a-cushion", 0.2, [["من إمتى؟", 0, 0.9]]], ["05b-remote", 1.3, [["من ألفين وتسعة.", 0, 1.8]]]] },
  { id: 6, dur: 3.0, sfx: [["steps", 1.9]], lines: [["06-man", 0.2, [["خلاص!", 0, 0.7], ["هاتوا بطارية الساعة!", 0.8, 2.4]]]] },
  { id: 7, dur: 3.7, sfx: [["key", 0.02], ["beep", 0.3], ["shimmer", 0.5]], lines: [["07-remote", 0.6, [["يا سلام!", 0, 1.0], ["أنا رجعت شباب!", 1.1, 2.7]]]] },
  { id: 8, dur: 5.0, sfx: [["off", 0.1]], lines: [["08-clock", 0.9, [["هي…", 0, 0.9], ["الساعة…", 1.0, 2.1], ["كام؟", 2.2, 3.3]]]] },
];
export const SCORE = [["walk", 1, 0, 1, 1.9], ["walk", 2, 0, 5, 3.0], ["walk", 6, 0, 7, 0], ["hope", 7, 0.3, 8, 0], ["sad", 8, 0.4, 8, 4.4], ["walk", 8, 4.6, "end", 0]], NIGHTS = [];
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
