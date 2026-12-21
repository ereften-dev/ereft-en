// Episode 4 «طعم مشمش». Format: see episode-03-edit/timeline.mjs.
export { FPS, END_CARD, STING, NESH as WHO } from "../episode-01-edit/common.mjs";
import { lay, COOKIE, JAR, LADY, near, END_CARD, STING } from "../episode-01-edit/common.mjs";
export const END_TEXT = ["بتشربوا الشاي", "في إيه؟"];
const TEA = { z: 1.5, x: 0.5, y: 0.45 };
export const SHOTS = [
  { id: 1, parts: [[11, 3.75, 8, 1.05]], sfx: [["clink", 0.05]], lines: [["01a-mama", 0.1, [["هاتوا أي حاجة نشرب فيها…", 0, 1.35], ["إلا فناجين النيش!", 1.35, 2.6]]], ["01b-bartaman", 2.8, [["أي حاجة…", 0, 0.9], ["دي أنا.", 0.95, 1.6]]]] },
  { id: 2, parts: [[6, 4.75, 8, 1.2]], sfx: [["blink", 0.02]], lines: [["02-sherifa", 0.15, [["شاي؟", 0, 0.9], ["في برطمان؟", 0.95, 2.15], ["وقدام الناس؟!", 2.2, 3.6]]]] },
  { id: 3, parts: [[11, 3.9, 6.6, 1, 0, TEA], [11, 6.6, 7.9, 1, 0, { z: 1.9, x: 0.5, y: 0.45 }]], sfx: [["pop", 2.72]], lines: [["03a-guest", 0.1, [["الله!", 0, 0.7], ["الشاي ده فيه طعم مشمش!", 0.75, 2.6]]], ["03b-bartaman", 2.8, [["مشمش؟!", 0, 1.0]]]] },
  { id: 4, parts: [[3, 3.0, 7.4, 1, 0, { z: 1.3, x: 0.45, y: 0.58 }]], sfx: [["drip", 3.7]], lines: [["04-bartaman", 0.35, [["حد افتكر المشمش…", 0, 1.65], ["بعد السنين دي كلها.", 1.75, 3.2]]]] },
  { id: 5, parts: [[5, 4.0, 8, 1.02]], sfx: [], lines: [["05a-cookie", 0.15, [["إنت بتعيّط؟", 0, 1.15]]], ["05b-bartaman", 1.45, [["لأ…", 0, 0.85], ["دي ميّة المواعين.", 0.9, 2.45]]]] },
  { id: 6, parts: [[12, 0, 1.75], [12, 1.75, 6.3, 1, 0, LADY], [12, 6.3, 8]], sfx: [["clink", 6.5]], lines: [["06a-bartaman", 0.35, [["تحبي تدوقي يا هانم؟", 0, 1.25]]], ["06b-sherifa", 1.95, [["أنا براد يا برطمان.", 0, 1.9], ["أنا بصبّ…", 2.0, 3.1], ["ما بشربش.", 3.15, 4.4]]]] },
];
export const SCORE = [["walk", 1, 0, 3, 2.7], ["tender", 4, 0, 5, 0], ["walk", 5, 0, 6, 0], ["tender", 6, 0, 6, 6.2], ["walk", 6, 6.4, "end", 0]];
export const NIGHTS = [[6, 6]];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
