// Episode 13 «ناموسة الساعة 3» (owner OK 2026-12-22). A dark bedroom at night; the mosquito is only a buzz and a speck.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "13", sh = scene(EP);
export const END_TEXT = ["الشبشب عندكم", "بيصيب ولا بيطيش؟"];
const hit = sh(7, [["10-fan", "…دي…|أنا."]], { lead: 1.6, tail: 0.6, sfx: [["whoosh", 0.1], ["whack", 0.75], ["rattle", 0.8]] });
export const SHOTS = [
  sh(1, [["01-fan", "أنا بلف… من الساعة تسعة…|ومحدش قال لي شكرًا."]], { lead: 0.5 }),
  sh(2, [["02-shibshib", "سامعة؟|ناموسة.|شغلي بدأ."]], { lead: 1.2, sfx: [["buzz", 0.0]] }),
  sh(3, [["03-fan", "ده شغلي أنا!|أنا اللي بطيّرها!"], ["04-shibshib", "إنتي بتطيّريها…|أنا بخلّص عليها."]]),
  sh(4, [["05-fan", "إنت؟|ده إنت بتنام تحت السرير!"], ["06-shibshib", "ده كمين…|مش نوم."]]),
  sh(5, [["07-fan", "هي هنا!|على الحيطة!"]], { lead: 1.0, sfx: [["buzz", 0.0]] }),
  sh(6, [["08-fan", "طب وريني يا بطل."], ["09-shibshib", "واحد…|اتنين…", 0.5]], { tail: 0.2 }),
  hit,
  sh(8, [["11-fan", "أنا اللي بلف…|ولا الأوضة اللي بتلف؟"]], { lead: 0.4 }),
  sh(9, [["12-shibshib", "مكانتش قصدي…|كانت جنبك!"]]),
  sh(10, [["13-mama", "مين اللي ضرب المروحة|الساعة تلاتة؟!"]], { lead: 0.7, tail: 0.6, sfx: [["thunk", 0.2]] }),
  sh(11, [["14-shibshib", "الناموسة."]], { lead: 0.5, tail: 2.0, sfx: (T, E) => [["buzz", E("14-shibshib") + 0.1]] }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur, S_ = (id) => SHOTS.find((s) => s.id === id);
export const MARKS = { jump: 0.4, hit: 0.75 };
export const SCORE = [["night", 1, 0, 6, 0], ["walk", 6, 0, 6, D(6)], ["sad", 8, 0, 9, D(9)], ["walk", 11, 0.4, "end", 0]], NIGHTS = [[1, 11]];
