// Episode 17 «المواجهة»: a cowboy duel on the kitchen floor at sunset. Lines: [voice file, start, [[subtitle, from, to]]], laid out by scene().
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "17", sh = scene(EP), mute = (id, dur, sfx = []) => sh(id, [], { lead: 0, tail: 0, min: dur, sfx });
export const END_TEXT = ["الصرصار لما بيطير", "مين أول واحد بيجري عندكم؟"];
export const SHOTS = [
  mute(1, 2.1, [["wind", 0, 2.6], ["tap", 1.0, 2]]),
  sh(2, [["01-kanaka", "المطبخ ده…|مكانش بيكفّي الاتنين."]], { lead: 0.2, tail: 0.3 }),
  sh(3, [["02-sorsar", "سمعت إنك|بتدوّر عليّا."]], { lead: 1.3, tail: 0.3, sfx: [["tap", 0.15, 3], ["tap", 0.75, 3]] }),
  sh(4, [["03-shibshib", "أنا مبدوّرش على حد.|أنا بنزل عليه."]], { lead: 0.3, tail: 0.4 }),
  sh(5, [["04-sorsar", "ناس كتير قالت كده…|وأنا لسه بفطر هنا كل يوم."]], { lead: 0.2, tail: 0.3 }),
  sh(22, [["17-sorsar", "رشّ… وبودرة…|ومصيدة لزّاقة.|كله جرّبوه."]], { lead: 0.25, tail: 0.3 }),
  sh(23, [["18-shibshib", "بس مجرّبوش…|مقاس أربعة وأربعين."]], { lead: 0.3, tail: 0.45 }),
  sh(6, [["05-shibshib", "النهارده…|آخر فطار."]], { lead: 0.25, tail: 0.4 }),
  sh(7, [["06-kanaka", "يا نهار!|حد يعمل فشار!"]], { lead: 0.1, tail: 0.25 }),
  sh(24, [["19-kanaka", "أنا فلوسي على الشبشب…|لأ استنى…|على الصرصار!"]], { lead: 0.2, tail: 0.3 }),
  sh(8, [["07-sorsar", "أنا عشت|مع الديناصورات."]], { lead: 0.25, tail: 0.4 }),
  sh(9, [["08-shibshib", "والديناصورات…|كان عندها شبشب؟"]], { lead: 0.25, tail: 0.5 }),
  sh(25, [["20-sorsar", "كان عندهم…|نيزك."]], { lead: 0.35, tail: 0.5 }),
  sh(26, [["21-shibshib", "اعتبرني…|النيزك."]], { lead: 0.3, tail: 0.6, sfx: [["boom", 1.6]] }),
  mute(10, 0.85, [["tick", 0.05], ["heart", 0.1]]),
  mute(11, 0.75, [["tick", 0.05], ["heart", 0.1]]),
  mute(12, 0.5, [["tick", 0.05]]),
  sh(13, [["09-kanaka", "تلاتة…|اتنين…"]], { lead: 0.35, tail: 0.3, sfx: [["wind", 0, 2.4], ["heart", 0.2], ["heart", 1.1]] }),
  mute(14, 2.0, [["whoosh", 0], ["riser", 0.1, 1.35], ["whack", 1.5], ["boom", 1.5]]),
  sh(15, [["10-sorsar", "خلّصت؟"]], { lead: 0.9, tail: 0.45, sfx: [["dust", 0.05], ["tap", 0.3, 2]] }),
  sh(16, [["11-shibshib", "دي كانت…|تسخين."]], { lead: 0.3, tail: 0.35 }),
  sh(27, [["22-kanaka", "ده ضرب البلاطة!|البلاطة معملتش حاجة!"]], { lead: 0.15, tail: 0.25 }),
  sh(28, [["23-sorsar", "كانت بلاطة|طيبة."]], { lead: 0.35, tail: 0.6 }),
  sh(17, [["12-sorsar", "طب|دوري أنا."]], { lead: 0.25, tail: 1.6, sfx: [["creak", 1.1]] }),
  sh(18, [["13-kanaka", "يا نهار أبيض!|ده بيطير!"]], { lead: 0.15, tail: 0.2, sfx: [["flap", 0, 2.6]] }),
  sh(19, [["14-shibshib", "بيطير؟!|محدش قال لي إنه بيطير!"]], { lead: 0.25, tail: 0.15, sfx: [["flap", 0, 3.2], ["sting", 0.05]] }),
  sh(29, [["24-sorsar", "محدش سألني."]], { lead: 0.3, tail: 0.45, sfx: [["flap", 0, 2.2]] }),
  sh(20, [["15-mama", "صرصار!|هاتوا الشبشب!"]], { lead: 0.5, tail: 0.5, sfx: [["flap", 0, 3], ["slap", 0.1, 9, 0.3]] }),
  sh(30, [["25-kanaka", "اجري يا بطل!|اجري!"], ["26-sorsar", "رايح فين؟|لسه هنفطر!", 0.2]], { lead: 0.15, tail: 0.3, sfx: [["flap", 0, 3.6], ["slap", 0.1, 11, 0.3]] }),
  sh(31, [["27-mama", "فين الشبشب؟!|كان هنا!"]], { lead: 0.35, tail: 0.3 }),
  sh(21, [["16-shibshib", "قولولها…|الشبشب مش موجود."]], { lead: 0.5, tail: 1.5 }),
  sh(32, [["28-sorsar", "بس أنا…|شايفه."]], { lead: 0.35, tail: 1.1 }),
];
const last = SHOTS.find((s) => s.id === 21); last.sfx = [["thunk", 0.05], ["tap", +(last.dur - 1.25).toFixed(2), 3], ["blink", +(last.dur - 0.7).toFixed(2)]];
const wing = SHOTS.find((s) => s.id === 17); wing.sfx = [["creak", +(wing.dur - 1.6).toFixed(2)], ["flap", +(wing.dur - 1.1).toFixed(2), 1.1]];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const MARKS = {};
export const SCORE = [["western", 1, 0.2, 10, 0], ["western", 15, 0.6, 17, 0.6], ["tension", 18, 0, 21, 0], ["sad", 21, 0.2, "end", 0]], NIGHTS = [];
