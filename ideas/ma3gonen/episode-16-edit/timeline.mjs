// Episode 16 «النور قطع»: a spooky film in the living room. Lines: [voice file, start, [[subtitle, from, to]]], laid out by scene().
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "16", sh = scene(EP), mute = (id, dur, sfx = []) => sh(id, [], { lead: 0, tail: 0, min: dur, sfx });
export const END_TEXT = ["لما النور بيقطع عندكم", "مين أول واحد بيصرخ؟"];
export const SHOTS = [
  sh(1, [["01-fan", "أنا…|بقف ليه؟"]], { lead: 2.0, tail: 0.35, sfx: [["hum", 0, 1.1], ["click", 1.05], ["spindown", 1.1]] }),
  sh(2, [["02-shibshib", "النور قطع."]], { lead: 0.35, tail: 0.35, sfx: [["wind", 0, 1.8]] }),
  sh(3, [["03-fan", "يا ماما!|أنا بخاف من الضلمة!"]], { lead: 0.12, tail: 0.25 }),
  sh(4, [["04-shibshib", "اهدي…|أنا معاكي."]], { lead: 0.25, tail: 0.35 }),
  sh(5, [["05-fan", "إنت فين؟"]], { lead: 0.6, tail: 0.6, sfx: [["blink", 0.2], ["blink", 0.45]] }),
  sh(22, [["20-shibshib", "أنا هنا."], ["21-fan", "هنا فين؟!|كل حاجة سودا!", 0.25], ["22-shibshib", "ما أنا مش باين…|دي موهبة.", 0.3]], { lead: 0.3, tail: 0.45, sfx: [["blink", 0.1]] }),
  sh(6, [["06-fan", "إيه الصوت ده؟"]], { lead: 1.25, tail: 0.3, sfx: [["scratch", 0.1], ["creak", 0.7]] }),
  sh(7, [["07-shibshib", "ده…|الهوا."]], { lead: 0.35, tail: 0.35 }),
  sh(8, [["08-fan", "هوا إيه؟!|الهوا أنا…|وأنا واقفة!"]], { lead: 0.15, tail: 0.35 }),
  sh(23, [["23-fan", "يمكن الفاتورة؟|إنتوا دفعتوا الفاتورة؟"]], { lead: 0.2, tail: 0.25 }),
  sh(24, [["24-shibshib", "متبصّيليش.|أنا شبشب."]], { lead: 0.45, tail: 0.6 }),
  sh(9, [["09-fanous", "حد قال…|نور؟"]], { lead: 0.9, tail: 0.15, sfx: [["match", 0.35], ["shimmer", 0.6]] }),
  mute(10, 0.95, [["sting", 0], ["rattle", 0.15]]),
  sh(11, [["10-fanous", "متخافوش…|النجم وصل."]], { lead: 0.25, tail: 0.35, sfx: [["shimmer", 1.2]] }),
  sh(25, [["25-fan", "إنت مش بتطلع|في رمضان بس؟"]], { lead: 0.2, tail: 0.25 }),
  sh(26, [["26-fanous", "النجم…|بيعمل ظهور خاص."]], { lead: 0.25, tail: 0.4, sfx: [["shimmer", 0.9]] }),
  sh(12, [["11-fan", "بُصّوا…|على الحيطة!"]], { lead: 0.55, tail: 0.25, sfx: [["creak", 0]] }),
  sh(13, [["12-shibshib", "ده وحش!|وإيده طويلة!"]], { lead: 0.75, tail: 0.4, sfx: [["sting", 0.1]] }),
  sh(14, [["13-fanous", "وحش؟!|في المشهد بتاعي؟"]], { lead: 0.2, tail: 0.3 }),
  sh(15, [["14-fan", "روح اضربه!|مش إنت السلاح السري؟"]], { lead: 0.15, tail: 0.25 }),
  sh(16, [["15-shibshib", "السلاح السري…|بيشتغل بالنهار بس."]], { lead: 0.3, tail: 0.4 }),
  sh(27, [["27-fanous", "خلاص…|أنا هواجهه.|بس صوّروني من اليمين."]], { lead: 0.25, tail: 0.35 }),
  sh(28, [["28-fan", "ده بيقرّب!"]], { lead: 0.8, tail: 0.2, sfx: [["steps", 0], ["heart", 0.3], ["heart", 1.1]] }),
  mute(17, 2.1, [["riser", 0, 2.1], ["steps", 0.2], ["steps", 1.1]]),
  sh(18, [["16-kanaka", "مساء الخير…|هو النور قاطع عندكم|إنتوا كمان؟"]], { lead: 0.75, tail: 0.3, sfx: [["pop", 0.3]] }),
  sh(19, [["17-fan", "إنتي؟!"]], { lead: 0.35, tail: 0.45 }),
  sh(29, [["29-kanaka", "أيوه أنا!|العمارة كلها ضلمة…|وأم حسن بتصوّت|من الدور التالت!"]], { lead: 0.2, tail: 0.3 }),
  sh(30, [["30-shibshib", "طب وإيه الإيد|الطويلة دي؟"]], { lead: 0.25, tail: 0.25 }),
  sh(31, [["31-kanaka", "دي إيدي!|بتاعة القهوة!"]], { lead: 0.2, tail: 0.4, sfx: [["clink", 0.1]] }),
  sh(20, [["18-fan", "النور جه!"]], { lead: 0.75, tail: 0.45, sfx: [["click", 0.15], ["spinup", 0.2]] }),
  sh(32, [["32-shibshib", "على فكرة…|أنا كنت لسه هاضربه."], ["33-fan", "آه…|بالنهار.", 0.4]], { lead: 0.3, tail: 0.5 }),
  sh(21, [["19-fanous", "طب…|ممكن تقطعوه تاني؟"]], { lead: 0.55, tail: 1.2 }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur;
export const MARKS = {};
export const SCORE = [["walk", 1, 0, 1, 1.05], ["horror", 2, 0, 9, 0.2], ["hope", 11, 0, 25, 0], ["walk", 25, 0, 12, 0], ["horror", 12, 0, 27, 0.2], ["western", 27, 0.2, 28, 0], ["horror", 28, 0, 17, 0.4], ["walk", 18, 0.35, 19, 0], ["walk", 29, 0.1, 20, 0], ["walk", 20, 0.2, 21, 0], ["sad", 21, 0, "end", 0]], NIGHTS = [[2, 9]];
