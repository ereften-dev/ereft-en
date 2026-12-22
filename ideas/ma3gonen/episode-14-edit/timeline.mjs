// Episode 14 «نجم الموسم» (owner OK 2026-12-22): the Ramadan lantern and the bread at sunset. Publish before Ramadan (about 8 Feb 2027).
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "14", sh = scene(EP);
export const END_TEXT = ["الفانوس عندكم بينزل", "من فوق الدولاب إمتى؟"];
export const SHOTS = [
  sh(1, [["01-fanous", "أنا رجعت!|وسّعوا للنجم!"]], { lead: 1.3, sfx: [["fall", 0.1], ["thunk", 0.75], ["dust", 0.8]] }),
  sh(2, [["02-bread", "أهلًا…|إنت كنت فين السنة دي كلها؟"], ["03-fanous", "فوق الدولاب.|ده مكان النجوم."]]),
  sh(3, [["04-bread", "وأنا هنا كل يوم…|فطار وغدا وعشا."], ["05-fanous", "ده اسمه شغل…|مش نجومية."]]),
  sh(4, [["06-fanous", "الناس بتتصور معايا!|بيحطوني في الستوري!"]], { sfx: [["shimmer", 0.3]] }),
  sh(5, [["07-bread", "وأنا بيحطوني في الشنطة…|جنب الطعمية."]]),
  sh(6, [["08-bread", "نجومية إيه…|وإنت شغال بالحجارة؟"], ["09-fanous", "دي حجارة مستوردة!"]]),
  sh(7, [["10-fanous", "شُفت؟|أنا بنوّر!"]], { lead: 0.9, sfx: [["key", 0.3], ["shimmer", 0.5]] }),
  sh(8, [["11-mama", "المدفع ضرب!|فين العيش؟!"]], { lead: 1.5, tail: 0.4, sfx: [["boom", 0.1]] }),
  sh(9, [["12-bread", "شُفت؟|النجم الحقيقي…|هو اللي بيتاكل."]], { lead: 0.5, tail: 1.4, sfx: [["whoosh", 0.3]] }),
  sh(10, [["13-fanous", "…طب حد يصوّرني؟"]], { lead: 0.8, tail: 1.4 }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur, S_ = (id) => SHOTS.find((s) => s.id === id);
export const MARKS = { take: S_(9).E("12-bread") - 0.2, on: 0.3, cannon: 0.1 };
export const SCORE = [["hope", 1, 0.8, 2, 0], ["walk", 2, 0, 7, 0], ["hope", 7, 0.4, 8, 0], ["walk", 8, 1.2, 9, D(9)], ["sad", 10, 0, "end", 0]], NIGHTS = [];
