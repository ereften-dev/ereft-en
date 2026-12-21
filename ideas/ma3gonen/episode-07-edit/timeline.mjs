// Episode 7 «الإير فراير». fryer-* are clip 5 with the 3D clay air fryer (props/airfryer.*) standing where the tin stands.
export { FPS, END_CARD, STING, NESH as WHO } from "../episode-01-edit/common.mjs";
import { lay, COOKIE, JAR, LADY, near, END_CARD, STING } from "../episode-01-edit/common.mjs";
export const END_TEXT = ["إيه أقدم حاجة", "لسه شغالة في بيتكم؟"];
const FRY = { z: 1.45, x: 0.36, y: 0.52 };
export const SHOTS = [
  { id: 1, parts: [[5, 0, 4.6, 1, 0, COOKIE]], sfx: [["pop", 0.02]], lines: [["01-cookie", 0.12, [["شفت الجديدة؟", 0, 0.95], ["الإير فراير!", 1.0, 2.7], ["بتنوّر لوحدها!", 2.8, 4.3]]]] },
  { id: 2, parts: [[2, 3.0, 6.1, 1]], sfx: [], lines: [["02-sherifa", 0.15, [["جهاز بالكهربا؟", 0, 1.45], ["إحنا بيت محترم!", 1.5, 2.85]]]] },
  { id: 3, parts: [["fryer-a", 0, 5.4]], sfx: [["beep", 0.05], ["beep", 4.05]], lines: [["03a-airfryer", 0.45, [["أنا بعمل كل حاجة…", 0, 1.55], ["في ربع ساعة.", 1.6, 2.6]]], ["03b-bartaman", 3.15, [["بتعملي شاي؟", 0, 0.95]]], ["03c-airfryer", 4.4, [["…لأ.", 0, 0.8]]]] },
  { id: 4, parts: [[5, 1.0, 2.55, 1, 0, COOKIE], ["fryer-b", 0, 1.4, 1, 0, FRY]], sfx: [["beep", 1.55]], lines: [["04a-cookie", 0.12, [["طب بتخيّطي؟", 0, 1.35]]], ["04b-airfryer", 1.85, [["لأ!", 0, 0.85]]]] },
  { id: 5, parts: [[10, 5.75, 8, 2.08], ["fryer-c", 0, 2.5, 1, 0, FRY]], sfx: [["fall", 4.75]], lines: [["05a-sherifa", 0.12, [["أنا هنا من سنة تسعة وتمانين", 0, 2.3], ["من غير خدش.", 2.3, 3.65], ["وإنتي؟", 3.7, 4.4]]], ["05b-airfryer", 5.0, [["أنا…", 0, 0.75], ["ضماني سنة.", 0.8, 1.85]]]] },
  { id: 6, parts: [["fryer-d", 0, 3.9]], sfx: [["off", 0.55]], lines: [["06-mama", 0.95, [["النور قطع! خلاص،", 0, 1.35], ["نعمل شاي على البوتاجاز.", 1.35, 2.85]]]] },
  { id: 7, parts: [[12, 0, 1.45], [12, 1.45, 4.3, 1, 0, LADY], [12, 6.6, 8, 1]], sfx: [], lines: [["07a-bartaman", 0.3, [["هي نامت؟", 0, 1.0]]], ["07b-sherifa", 1.7, [["لأ يا برطمان…", 0, 1.35], ["دي فصلت.", 1.4, 2.75]]]] },
];
export const SCORE = [["walk", 1, 0, 3, 4.0], ["walk", 4, 0, 5, 4.7], ["sad", 5, 4.9, 6, 0.5], ["night", 6, 1.0, 7, 0], ["tender", 7, 0, 7, 4.2], ["walk", 7, 4.4, "end", 0]];
export const NIGHTS = [[7, 7]];
export const STORY = lay(SHOTS), TOTAL = STORY + END_CARD + STING;
