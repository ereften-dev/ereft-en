// Episode 10 «نص ليمونة», longer version (owner 2026-12-22). MARKS.off is when the fridge door closes in the last shot.
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD } from "../episode-01-edit/common.mjs";
import { STING } from "../episode-01-edit/common.mjs";
const EP = "10", sh = scene(EP);
export const END_TEXT = ["إيه أقدم حاجة", "في تلاجتكم؟"];
const last = sh(8, [["08a-man", "حد شاف نص الليمونة؟"], ["08b-lemon", "هششش…|ولا كأني هنا.", 0.4]], { tail: 1.2 }), off = +(last.E("08b-lemon") + 0.3).toFixed(2); last.sfx = [["fridge", 0.02], ["fridge", off]];
export const SHOTS = [
  sh(1, [["01-melon", "وسّعوا! وسّعوا!|البطيخة وصلت!"]], { lead: 0.8, sfx: [["fridge", 0], ["thunk", 0.45], ["clink", 0.5]] }),
  sh(2, [["02-lemon", "براحة يا اختي…|ده أنا هنا من رمضان."]]),
  sh(3, [["03-melon", "من رمضان؟!|ومحدش عصرك؟"]], { sfx: [["pop", 0.05]] }),
  sh(9, [["09a-melon", "وإيه اللي جنبك ده؟"], ["09b-lemon", "دي حلة محشي من الخميس اللي فات…|بنعتبرها جارة."]]),
  sh(4, [["04-lemon", "كل يوم يفتحوا الباب…|يبصوا لي…|ويقفلوا."]]),
  sh(5, [["05a-melon", "بيدوّروا على إيه؟"], ["05b-lemon", "ولا حاجة.|دول بيفتحوا التلاجة يفكروا."]]),
  sh(10, [["10a-melon", "طب وأنا…|هيعملوا بيّا إيه؟"]], { tail: 0.35 }),
  sh(12, [["10b-lemon", "هيقطّعوكي…|ويحطّوكي قدام التليفزيون…|وكل واحد ياخد حتة…|ويقول: مش مسكّرة."]], { lead: 0.25, tail: 0.3 }),
  sh(11, [["11-melon", "مش مسكّرة؟!"]], { lead: 0.25, tail: 0.7, sfx: [["pop", 0.05]] }),
  sh(6, [["06-melon", "النور نوّر!|جايين ياخدوني!"]], { lead: 0.85, sfx: [["fridge", 0.55], ["shimmer", 0.75]] }),
  sh(7, [["07a-melon", "خلّصوني…|في قعدة واحدة."]], { lead: 0.4, tail: 1.1, sfx: [["fall", 0.02]] }), // the lemon's answer «الشهرة وحشة» was heard as another word three times: left out
  last,
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur;
export const MARKS = { off };
export const SCORE = [["walk", 1, 0.6, 2, 0], ["walk", 2, 0, 4, 0], ["sad", 4, 0.2, 5, 0], ["walk", 5, 0, 11, 0.6], ["hope", 6, 0.7, 7, 0], ["sad", 7, 0.1, 8, 0], ["walk", 8, 1.8, 8, off - 0.1], ["walk", 8, off + 0.6, "end", 0]], NIGHTS = [];
