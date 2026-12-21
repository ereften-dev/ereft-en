// Episode 8 «فردة شراب». Lines: [voice file, start, [[subtitle, from, to]]].
export { FPS, END_CARD, STING, SOLO as WHO } from "../episode-01-edit/common.mjs";
import { lay, END_CARD, STING } from "../episode-01-edit/common.mjs";
const EP = "08";
export const END_TEXT = ["عندكم كام فردة شراب", "من غير أختها؟"], MARKS = {};
export const SHOTS = [
  { id: 1, dur: 4.5, sfx: [["creak", 0.1]], lines: [["01-striped", 0.4, [["يا أخويا!", 0, 0.9], ["يا فردتي التانية!", 1.0, 2.6], ["إنت فين؟", 2.7, 3.7]]]] },
  { id: 2, dur: 3.6, sfx: [], lines: [["02-black", 0.3, [["ما تتعبش نفسك…", 0, 1.4], ["الغسالة كلته.", 1.5, 3.0]]]] },
  { id: 3, dur: 4.8, sfx: [["fall", 0.0]], lines: [["03a-striped", 0.2, [["كلته؟!", 0, 0.8]]], ["03b-black", 1.2, [["دي عادتها.", 0, 1.0], ["تاخد اتنين…", 1.1, 2.1], ["وترجّع واحد.", 2.2, 3.3]]]] },
  { id: 4, dur: 3.9, sfx: [], lines: [["04a-striped", 0.2, [["يعني أنا هبقى فوطة تلميع؟!", 0, 1.9]]], ["04b-black", 2.3, [["لو حظك حلو.", 0, 1.3]]]] },
  { id: 5, dur: 4.2, sfx: [], lines: [["05a-striped", 0.2, [["وإنت لوحدك من إمتى؟", 0, 1.7]]], ["05b-black", 2.1, [["من العيد الكبير.", 0, 1.6]]]] },
  { id: 6, dur: 4.5, sfx: [["pop", 0.05]], lines: [["06a-striped", 0.2, [["طب ما نبقى جوز!", 0, 1.5]]], ["06b-black", 1.9, [["إنت مخطط،", 0, 1.0], ["وأنا سادة!", 1.1, 2.3]]]] },
  { id: 7, dur: 3.2, sfx: [], lines: [["07-striped", 0.25, [["تحت البنطلون…", 0, 1.1], ["محدش بيشوف.", 1.15, 2.5]]]] },
  { id: 8, dur: 4.2, sfx: [["thunk", 0.02]], lines: [["08-black", 0.9, [["بس ما تقولش لحد", 0, 1.3], ["إني لابس ألوان.", 1.35, 2.7]]]] },
];
export const SCORE = [["sad", 1, 0.2, 2, 0], ["walk", 2, 0, 4, 0], ["sad", 4, 0.2, 5, 0], ["tender", 5, 0, 6, 0], ["walk", 6, 0, 7, 2.9], ["tender", 8, 0.1, 8, 3.8], ["walk", 8, 3.9, "end", 0]], NIGHTS = [];
for (const s of SHOTS) s.parts = [[`ep${EP}-${s.id}`, 0, s.dur]]; // rendered by clay3d/render.mjs
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
