// Episode 11 «الإشارة والمطب», longer version (owner 2026-12-22). MARKS.yellow is when the light turns yellow in the last shot.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD } from "../episode-01-edit/common.mjs";
import { STING } from "../episode-01-edit/common.mjs";
const EP = "11", sh = scene(EP);
export const END_TEXT = ["بتقفوا للإشارة", "ولا للمطب؟"];
const last = sh(8, [["08a-bump", "معلش يا أستاذة."], ["08b-signal", "أنا هقلب أصفر…|من الزعل."]], { tail: 1.2 }), yellow = +last.part("08b-signal", 0).toFixed(2); last.sfx = [["key", yellow]];
export const SHOTS = [
  sh(1, [["01-signal", "أحمر!|أحمر يا جماعة!|محدش شايفني؟!"]], { lead: 0.4, sfx: [["whoosh", 0.25], ["whoosh", 1.9], ["horn", 2.1]] }),
  sh(2, [["02-bump", "ريّحي نفسك يا أستاذة."]], { lead: 0.4 }),
  sh(3, [["03a-signal", "أنا القانون!"], ["03b-bump", "وأنا المطب."]]),
  sh(9, [["09a-signal", "أنا عندي تلات ألوان!|إنت عندك إيه؟"], ["09b-bump", "أنا عندي…|عفشة عربيتك."]]),
  sh(4, [["04-bump", "شفتي؟|ده اسمه احترام."]], { lead: 2.8, sfx: [["brake", 0.5], ["thunk", 1.35], ["thunk", 2.35]] }),
  sh(5, [["05-signal", "عشر سنين واقفة…|ومحدش وقف لي مرة."]]),
  sh(10, [["10a-bump", "جرّبي تبقي مطب يومين."], ["10b-signal", "وأتداس؟!|أنا إشارة محترمة!"]]),
  sh(6, [["06-signal", "وقف!|وقف عشاني!"]], { lead: 1.4, sfx: [["brake", 0.5], ["shimmer", 1.4]] }),
  sh(7, [["07-driver", "البنزين خلص يا جدعان!"], ["07b-driver", "حد معاه جركن يا جماعة؟", 0.45]], { lead: 0.7, sfx: [["cough", 0.05]] }),
  last,
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur;
export const MARKS = { yellow };
export const SCORE = [["walk", 1, 0, 4, 0], ["walk", 4, 2.7, 5, 0], ["sad", 5, 0.2, 10, 0], ["walk", 10, 0, 6, 0], ["hope", 6, 1.2, 7, 0], ["sad", 7, D(7) - 1.0, 8, 0], ["tender", 8, 0, 8, D(8) - 0.4], ["walk", 8, D(8) - 0.3, "end", 0]], NIGHTS = [[1, 8]];
