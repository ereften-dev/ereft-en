// Episode 15 «عيش ناشف» (owner OK 2026-12-22): the bread and the coffee pot on the breakfast tray. MARKS.dry: when the bread starts drying out.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "15", sh = scene(EP);
export const END_TEXT = ["العيش الناشف عندكم", "بيروح فين؟"];
export const SHOTS = [
  sh(1, [["01-bread", "هو النهارده فول؟"], ["02-kanaka", "فول وطعمية…|يعني إنت أول واحد هيتقطّع."]], { lead: 0.5 }),
  sh(2, [["03-bread", "بكره الحركة دي!|يقطّعوني بإيدهم…|من غير ما يستأذنوا!"]]),
  sh(3, [["04-kanaka", "يا حبيبي دي عادة البيت…|محدش بياكل الفول بالشوكة."]]),
  sh(4, [["05-bread", "طب ما ياكلوه بالمعلقة!"], ["06-kanaka", "وبعدين يمسحوا الطبق بإيه؟"]]),
  sh(5, [["07-bread", "عندي فكرة…|هعمل نفسي ناشف."]], { tail: 1.4, sfx: (T, E) => [["creak", E("07-bread") + 0.05]] }),
  sh(6, [["08-kanaka", "ناشف؟!|ده إنت كده هتروح للفراخ!"], ["09-bread", "الفراخ؟!|اللي فوق السطوح؟"]]),
  sh(7, [["10-kanaka", "أو يحمّصوك…|ويقرمشوك قدام التليفزيون."], ["11-bread", "لأ لأ!|خلاص… قطّعوني!"]], { sfx: (T) => [["pop", T("11-bread")]] }),
  sh(8, [["12-mama", "مين ساب العيش بره الكيس؟|نِشِف!"], ["13-bread", "…أنا لسه بفكّر!", 0.5]], { lead: 0.6, tail: 0.8, sfx: [["steps", 0.0]] }),
  sh(9, [["14-kanaka", "أنا قلت له…|بس هو ما بيسمعش الكلام."]], { tail: 1.0 }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur, S_ = (id) => SHOTS.find((s) => s.id === id);
export const MARKS = { dry: S_(5).E("07-bread") - 0.3 };
export const SCORE = [["walk", 1, 0, 5, 0], ["hope", 5, 0.3, 6, 0], ["walk", 6, 0, 7, D(7)], ["sad", 8, 0.6, 9, 0], ["walk", 9, 0, "end", 0]], NIGHTS = [];
