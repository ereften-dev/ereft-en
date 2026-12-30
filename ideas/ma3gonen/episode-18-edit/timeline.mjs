// Episode 18 «حلة الضغط»: a ticking-bomb film on the stove. Lines: [voice file, start, [[subtitle, from, to]]], laid out by scene().
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "18", sh = scene(EP), mute = (id, dur, sfx = []) => sh(id, [], { lead: 0, tail: 0, min: dur, sfx });
export const END_TEXT = ["مين في البيت عندكم", "ضغطه بيعلى بسرعة؟"];
export const SHOTS = [
  sh(1, [["01-halla", "أنا هادية…|أنا هادية جدًا."]], { lead: 1.3, tail: 0.35, sfx: [["shake", 0, 0.9], ["steam", 0.3, 0.5, 0.6]] }),
  sh(2, [["02-kanaka", "صباح الفل!|شكلك متضايقة."]], { lead: 0.45, tail: 0.3, sfx: [["slap", 0.05, 2, 0.2]] }),
  sh(3, [["03-halla", "مش متضايقة.|بطبخ كوارع."]], { lead: 0.25, tail: 0.35, sfx: [["steam", 0.05, 0.3, 0.5]] }),
  sh(23, [["19-kanaka", "كوارع؟!|على الصبح كده؟"]], { lead: 0.2, tail: 0.25 }),
  sh(24, [["20-halla", "الكوارع عايزة صبر…|وأنا كلي صبر."]], { lead: 0.2, tail: 0.4, sfx: [["steam", 0, 0.35, 0.5]] }),
  sh(4, [["04-kanaka", "طب مش هقولك…|على اللي سمعته."]], { lead: 0.2, tail: 0.35 }),
  sh(5, [["05-halla", "سمعتي إيه؟"]], { lead: 1.1, tail: 0.4, sfx: [["creak", 0.1], ["steam", 0.8, 0.4, 0.5]] }),
  sh(6, [["06-bread", "متقوليلهاش!|دي على آخرها!"]], { lead: 0.12, tail: 0.25 }),
  sh(7, [["07-kanaka", "سمعت إنهم جابوا…|حلة كهربا."]], { lead: 0.25, tail: 0.5 }),
  sh(25, [["21-bread", "يا ساتر…|قالتها."]], { lead: 0.35, tail: 0.4 }),
  sh(26, [["22-halla", "قولي تاني كده؟"], ["23-kanaka", "حلة… كهربا.|بشاشة!", 0.5]], { lead: 0.7, tail: 0.5, sfx: [["tick", 0.1], ["tick", 0.6]] }),
  sh(8, [["08-halla", "كهربا؟!|بعد عشرين سنة كوارع؟!"]], { lead: 0.35, tail: 0.3, sfx: [["sting", 0], ["shake", 0.1, 2.6], ["steam", 0.2, 2.2, 0.7]] }),
  sh(9, [["09-bread", "هتفرقع!|كله ينزل على الأرض!"]], { lead: 0.1, tail: 0.15, sfx: [["shake", 0, 2.2]] }),
  sh(27, [["24-kanaka", "الله!|صفّارتها بترقص!"]], { lead: 0.15, tail: 0.15, sfx: [["shake", 0, 2.2]] }),
  sh(28, [["25-bread", "دي مش بترقص…|دي بتعدّ!"]], { lead: 0.15, tail: 0.3, sfx: [["shake", 0, 2.4], ["tick", 0.2], ["tick", 0.7], ["tick", 1.2], ["tick", 1.7]] }),
  sh(10, [["10-kanaka", "استني!|دي بتعمل رز بس!"]], { lead: 0.12, tail: 0.25, sfx: [["shake", 0, 0.8]] }),
  sh(11, [["11-halla", "رز بس؟"]], { lead: 0.7, tail: 0.5, sfx: [["steam", 0, 0.7, 0.5], ["shimmer", 0.6]] }),
  sh(29, [["26-halla", "الرز ده…|لعب عيال."]], { lead: 0.25, tail: 0.4, sfx: [["steam", 0.1, 0.5, 0.4]] }),
  sh(12, [["12-kanaka", "آه…|وبتتكلم صيني."]], { lead: 0.25, tail: 0.6 }),
  sh(13, [["13-halla", "صيني؟!|وأنا اللي بصفّر لهم بالعربي!"]], { lead: 0.3, tail: 0.9, sfx: [["sting", 0]] }),
  sh(14, [["14-bread", "النار!|حد يوطّي النار!"]], { lead: 0.1, tail: 0.15, sfx: [["whistle", 0, 2.4], ["shake", 0, 2.2]] }),
  sh(30, [["27-kanaka", "قول لها كلمة حلوة!|بسرعة!"]], { lead: 0.1, tail: 0.15, sfx: [["shake", 0, 2.4], ["whistle", 0, 2.2]] }),
  sh(31, [["28-bread", "إنتي…|إنتي أحسن حلة في المطبخ!"]], { lead: 0.15, tail: 0.2, sfx: [["shake", 0, 2.8]] }),
  sh(32, [["29-halla", "أنا الحلة الوحيدة|في المطبخ!"]], { lead: 0.35, tail: 0.3, sfx: [["sting", 0.1], ["shake", 0, 2.8], ["whistle", 1.6, 1.2]] }),
  mute(15, 1.0, [["whistle", 0, 1.0], ["shake", 0, 1.0], ["heart", 0.1], ["heart", 0.6]]),
  mute(16, 0.6, [["heart", 0.05], ["tick", 0.05], ["shake", 0, 0.6]]),
  mute(17, 0.55, [["heart", 0.05], ["tick", 0.05], ["shake", 0, 0.55]]),
  mute(18, 1.5, [["riser", 0, 1.0], ["heart", 0.3], ["click", 1.02], ["off", 1.05]]),
  sh(19, [["15-mama", "الله!|ريحتها تجنّن…|محدش بيعملها زيّك."]], { lead: 0.9, tail: 0.4 }),
  sh(33, [["30-halla", "سمعتوا؟|زيّي… مفيش."]], { lead: 0.4, tail: 0.45, sfx: [["shimmer", 0.3]] }),
  sh(20, [["16-halla", "أنا هادية."]], { lead: 0.9, tail: 0.6, sfx: [["steam", 0, 1.9, 0.9], ["shimmer", 0.9]] }),
  sh(34, [["31-bread", "الحمد لله…|كنا هنبقى فتّة."]], { lead: 0.35, tail: 0.6 }),
  sh(21, [["17-kanaka", "طب أقولك|على الميكروويف؟"]], { lead: 0.35, tail: 0.15 }),
  sh(22, [["18-bread", "لأ!"]], { lead: 0.08, tail: 1.0, sfx: [["thunk", 0]] }),
];
const s13 = SHOTS.find((s) => s.id === 13); s13.sfx = [["sting", 0], ["shake", 0.1, +(s13.dur - 0.1).toFixed(2)], ["whistle", +(s13.dur - 0.95).toFixed(2), 0.95]];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const MARKS = {};
export const SCORE = [["walk", 2, 0, 5, 0], ["tension", 5, 0, 8, 0], ["tension", 8, 0.2, 11, 0], ["hope", 11, 0.3, 12, 0.3], ["tension", 13, 0.2, 18, 1.0], ["tender", 19, 0.3, 21, 0], ["walk", 21, 0.1, 22, 0], ["walk", 22, 0.5, "end", 0]], NIGHTS = [];
