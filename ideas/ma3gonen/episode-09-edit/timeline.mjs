// Episode 9 «أبو كيس», longer version (owner 2026-12-22). MARKS.hit is the slap in shot 1.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD } from "../episode-01-edit/common.mjs";
import { STING } from "../episode-01-edit/common.mjs";
const EP = "09", sh = scene(EP), crinkle = (f) => (T) => [["crinkle", T(f) + 0.1]];
export const END_TEXT = ["الريموت عندكم", "لابس كيس؟"];
export const SHOTS = [
  sh(1, [["01a-man", "الريموت ده مش شغال!"], ["01b-remote", "آه!|ضهري!", 0.55]], { lead: 0.2, sfx: (T, E) => [["thunk", E("01a-man") + 0.15], ["rattle", E("01a-man") + 0.2]] }),
  sh(2, [["02-cushion", "قولهم إن البطارية خلصت!"]]),
  sh(3, [["03-remote", "بقالي سنة بقول!|بيبدّلوا اليمين مكان الشمال…|ويقولوا اتصلّح!"]], { sfx: [["rattle", 0.02]] }),
  sh(9, [["09a-cushion", "وعشان كده بيضربوك؟"], ["09b-remote", "ده مش ضرب يا بنتي…|دي صيانة مصرية."]]),
  sh(4, [["04a-cushion", "ولابس كيس ليه؟"], ["04b-remote", "عشان أفضل جديد."]], { sfx: crinkle("04b-remote") }),
  sh(5, [["05a-cushion", "من إمتى؟"], ["05b-remote", "من ألفين وتسعة.", 0.45]]),
  sh(10, [["10-remote", "الكيس ده حضر معايا تلات أفراح…|وسبوعين…|وكاس العالم."]], { lead: 0.4 }),
  sh(11, [["11a-cushion", "وما اتقطعش؟"], ["11b-remote", "اتقطع…|فلبّسوني كيس فوقه."]], { sfx: crinkle("11b-remote") }),
  sh(6, [["06-man", "خلاص!|هاتوا بطارية الساعة!"]], { sfx: (T, E) => [["steps", E("06-man") - 0.2]] }),
  sh(12, [["12a-cushion", "والساعة؟"], ["12b-remote", "الساعة؟|محدش بيبص لها أصلًا."]]),
  sh(7, [["07-remote", "يا سلام!|أنا رجعت شباب!"]], { lead: 0.6, sfx: [["key", 0.02], ["beep", 0.3], ["shimmer", 0.5]] }),
  sh(8, [["08-clock", "هي…|الساعة…|كام؟"]], { lead: 0.9, tail: 1.0, sfx: [["off", 0.1]] }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur;
export const MARKS = { hit: SHOTS[0].E("01a-man") + 0.15 };
export const SCORE = [["walk", 1, 0, 1, MARKS.hit - 0.1], ["walk", 2, 0, 10, 0], ["tender", 10, 0.2, 11, 0], ["walk", 11, 0, 7, 0], ["hope", 7, 0.3, 8, 0], ["sad", 8, 0.4, 8, D(8) - 0.6], ["walk", 8, D(8) - 0.4, "end", 0]], NIGHTS = [];
