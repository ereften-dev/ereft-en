// Episode 6 «حرامي بالليل». night-* and fridge-* are the daylight clips turned to night (props/night-kitchen.sh).
export { FPS, END_CARD, STING, NESH as WHO } from "../episode-01-edit/common.mjs";
import { lay, COOKIE, JAR, LADY, near, END_CARD, STING } from "../episode-01-edit/common.mjs";
export const END_TEXT = ["مين حرامي التلاجة", "في بيتكم؟"];
export const SHOTS = [
  { id: 1, parts: [[1, 0, 3.5, 1.05]], sfx: [["steps", 0.35], ["creak", 1.0]], lines: [["01-sherifa", 1.95, [["سمعتوا الصوت ده؟", 0, 1.5]]]] },
  { id: 2, parts: [["night-05", 0.05, 1.75, 1, 0, JAR], [1, 3.5, 6.7, 1, 0, near(1.35)]], sfx: [], lines: [["02a-bartaman", 0.15, [["ده النيش بيزيّق.", 0, 1.4]]], ["02b-sherifa", 1.8, [["النيش ما بيزيّقش", 0, 1.6], ["من غير سبب!", 1.6, 3.0]]]] },
  { id: 3, parts: [["night-05", 0.2, 3.5, 1, 0, COOKIE]], sfx: [["steps", 0.02]], lines: [["03-cookie", 0.25, [["يا هانم…", 0, 0.95], ["فيه حد في المطبخ!", 1.0, 2.9]]]] },
  { id: 4, parts: [["night-02", 1.0, 2.05, 1, 0, near(1.6)], ["night-02", 2.05, 5.6, 1]], sfx: [["fall", 0.0]], lines: [["04-sherifa", 0.15, [["حرامي!", 0, 1.0], ["وأكيد جاي عشاني…", 1.05, 2.7], ["أنا صيني أصلي!", 2.75, 4.1]]]] },
  { id: 5, parts: [["night-05", 1.85, 4.75, 1, 0, JAR]], sfx: [["steps", 0.1], ["steps", 1.5]], lines: [["05-bartaman", 0.2, [["أنا شايفه…", 0, 0.92], ["ماشي على طراطيف صوابعه.", 0.95, 2.5]]]] },
  { id: 6, parts: [["night-07", 5.8, 6.6], ["fridge-07", 6.6, 8, 1.85]], sfx: [["steps", 0.0], ["fridge", 0.8], ["crinkle", 0.95], ["crinkle", 2.6]], lines: [["06-mama", 1.2, [["حتة واحدة بس…", 0, 1.05], ["ومن بكرة رجيم.", 1.05, 2.1]]]] },
  { id: 7, parts: [[1, 4.6, 7.0, 1, 0, near(1.2)]], sfx: [["blink", 0.02]], lines: [["07-sherifa", 0.2, [["دي ماما!", 0, 0.95], ["بتاكل إيه؟", 1.0, 1.95]]]] },
  { id: 8, parts: [["fridge-05", 0.5, 1.7, 1, 0, COOKIE], ["fridge-05", 4.2, 6.4, 1, 0, { z: 1.75, x: 0.334, y: 0.58 }]], sfx: [["crinkle", 0], ["pop", 1.2]], lines: [["08-cookie", 0.15, [["بسكوت…", 0, 1.05], ["ومن غيري؟!", 1.1, 2.3]]]] },
];
export const SCORE = [["night", 1, 0, 3, 0], ["sad", 3, 0.2, 5, 0], ["night", 5, 0, 6, 0.8], ["walk", 6, 0.85, 8, 1.15], ["walk", 8, 2.5, "end", 0]];
export const NIGHTS = [[1, 8]];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
