// Episode 8 «فردة شراب», longer version (owner 2026-12-22). Lines: [voice file, start, [[subtitle, from, to]]], laid out by scene().
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, scene, END_CARD } from "../episode-01-edit/common.mjs";
import { STING } from "../episode-01-edit/common.mjs";
const EP = "08", sh = scene(EP);
export const END_TEXT = ["عندكم كام فردة شراب", "من غير أختها؟"];
export const SHOTS = [
  sh(1, [["01-striped", "يا أخويا!|يا فردتي التانية!|إنت فين؟"]], { lead: 0.4, sfx: [["creak", 0.1]] }),
  sh(2, [["02-black", "ما تتعبش نفسك…|الغسالة كلته."]]),
  sh(3, [["03a-striped", "كلته؟!"], ["03b-black", "دي عادتها.|تاخد اتنين…|وترجّع واحد."]], { sfx: [["fall", 0]] }),
  sh(4, [["04a-striped", "يعني أنا هبقى فوطة تلميع؟!"], ["04b-black", "لو حظك حلو."]]),
  sh(9, [["09a-black", "أنا شفت فرد قبلك…|واحدة بقت جوانتي للمطبخ…|وواحدة لبسوها لرجل الكرسي."], ["09b-striped", "يا نهار أبيض!", 0.3]], { sfx: (T) => [["fall", T("09b-striped") - 0.05]] }),
  sh(5, [["05a-striped", "وإنت لوحدك من إمتى؟"], ["05b-black", "من العيد الكبير.", 0.45]]),
  sh(6, [["06a-striped", "طب ما نبقى جوز!"], ["06b-black", "إنت مخطط، وأنا سادة!"]], { sfx: [["pop", 0.05]] }),
  sh(11, [["11a-black", "وكمان مقاسك أصغر مني."], ["11b-striped", "هشد نفسي…|شوية."]], { tail: 0.9 }),
  sh(7, [["07-striped", "تحت البنطلون…|محدش بيشوف."]]),
  sh(10, [["10a-black", "استنى!|المشبك بيفك!"], ["10b-striped", "امسك فيّا!", 0.45]], { lead: 1.1, tail: 1.3, sfx: (T, E) => [["whoosh", 0.4], ["whoosh", E("10a-black") - 0.2], ["pop", E("10a-black") + 0.08]] }),
  sh(8, [["08-black", "بس ما تقولش لحد|إني لابس ألوان."]], { lead: 0.9, tail: 0.9, sfx: [["thunk", 0.02]] }),
];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
const D = (id) => SHOTS.find((s) => s.id === id).dur;
const S_ = (id) => SHOTS.find((s) => s.id === id);
export const MARKS = { gust: 0.5, pop: +(S_(10).E("10a-black") + 0.08).toFixed(2), gasp: S_(9).T("09b-striped"), stretch: S_(11).T("11b-striped") };
export const SCORE = [["sad", 1, 0.2, 2, 0], ["walk", 2, 0, 9, 0], ["sad", 9, 0.2, 6, 0], ["tender", 6, 0, 7, 0], ["walk", 7, 0, 10, 0.3], ["tender", 8, 0.1, 8, D(8) - 0.4], ["walk", 8, D(8) - 0.3, "end", 0]], NIGHTS = [];
