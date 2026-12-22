// Episode 12 «حد بيتصل!» (owner OK 2026-12-22). Lines: [voice file, start, [[subtitle, from, to]]], laid out by scene().
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "12", sh = scene(EP), rings = (a, b) => { const r = []; for (let t = a; t < b - 0.3; t += 2) r.push(["ring", +t.toFixed(2)]); return r; };
export const END_TEXT = ["آخر مرة التليفون الأرضي", "رن عندكم كان إمتى؟"];
const s8 = sh(8, [["11-mama", "ألو؟…|لأ… مش عايزين.|شكرًا."]], { lead: 1.0, tail: 1.0 }), hang = +(s8.E("11-mama") + 0.25).toFixed(2); s8.sfx = [["ring", 0], ["thunk", 0.4], ["thunk", hang + 0.3]];
const s6 = sh(6, [["08-phone", "بيرن!|أنا اللي برن!"]], { lead: 1.0, tail: 0.4 }), s7 = sh(7, [["09-kanaka", "ردّوا بسرعة!|أكيد خبر جامد!"], ["10-phone", "بالراحة…|وطّوا صوتكم…|عشان أسمع."]], { tail: 0.4 });
s6.sfx = rings(0.15, s6.dur); s7.sfx = rings(0, s7.dur);
export const SHOTS = [
  sh(1, [["01-kanaka", "عرفت آخر خبر؟|بنت الدور التالت اتخطبت!"]], { lead: 0.5 }),
  sh(2, [["02-phone", "لأ…|محدش بيقولي حاجة."], ["03-kanaka", "ما إنت لو حد بيكلمك كنت عرفت."]]),
  sh(3, [["04-phone", "آخر مكالمة جت لي…|من سنة ونص."]]),
  sh(4, [["05-kanaka", "وكانت مين؟"], ["06-phone", "واحد بيسأل:|مش ده الفرن؟"]]),
  sh(5, [["07-kanaka", "يا حرام!"]], { tail: 0.8 }),
  s6, s7, s8,
  sh(9, [["12-phone", "كانوا مين؟"], ["13-kanaka", "شركة المحمول…|عاملين عرض."]]),
  sh(10, [["14-phone", "حتى العروض…|بتيجي لي غلط؟"]], { tail: 0.8 }),
  sh(11, [["15-kanaka", "ولا يهمك…|أنا هقول للبيت كله إن حد كلّمك."], ["16-phone", "…وقولي إنه كان مهم."]]),
  sh(12, [["17-kanaka", "مهم؟|ده كان من برّه!"], ["18-phone", "أنا…|بيكلّموني من برّه!"]], { tail: 1.3 }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur, S_ = (id) => SHOTS.find((s) => s.id === id);
export const MARKS = { hang, joy: +S_(12).T("18-phone").toFixed(2) };
export const SCORE = [["walk", 1, 0, 5, D(5) - 0.2], ["walk", 9, 0.3, 10, 0], ["sad", 10, 0, 11, 0], ["walk", 11, 0, 12, 0], ["hope", 12, 0.2, "end", 0]], NIGHTS = [];
