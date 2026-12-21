// Episode 2 edit list, made only from clean moments of the episode 1 clips (no new Flow clips).
// parts: [clip, from, to, slow-down, hold first frame, { z: zoom, x, y: centre 0-1, rev: play backwards }]
export const FPS = 24;
export const WHO = { sherifa: ["شريفة", "#FF8FA6"], cookie: ["كوكي", "#7FB4FF"], bartaman: ["برطمان", "#A8E0B0"], mama: ["ماما", "#FFC233"], child: ["الحفيد", "#FFC233"] };
export const END_TEXT = ["علبة البسكوت عندكم", "فيها إيه؟"];
const C = { z: 1.5, x: 0.3, y: 0.56 };
export const SHOTS = [
  { id: 1, parts: [[13, 2.3, 3.2], [13, 7, 8, 2.8], [13, 7, 8, 4.5, 0, { z: 1.3, x: 0.5, y: 0.45, rev: true }]], sfx: [["pop", 0.05]], lines: [
    ["01a-cookie", 0.55, [["يا هانم…", 0, 1.0], ["هو أنا كنت إيه زمان؟", 1.0, 3.0]]],
    ["01b-sherifa", 3.7, [["علبة بسكوت يا بنتي.", 0, 2.85], ["ومستوردة!", 2.95, 4.4]]]] },
  { id: 2, parts: [[1, 2, 8, 1.3]], sfx: [["shimmer", 0.2]], lines: [["02-sherifa", 0.2, [["يوم العيد،", 0, 1.4], ["سنة تلاتة وتسعين.", 1.4, 3.6], ["فتحوكي…", 3.7, 5.1], ["وخلصتي في سبع دقايق.", 5.2, 7.35]]]] },
  { id: 3, parts: [[5, 0, 5.1, 1, 0, C]], sfx: [], lines: [["03-cookie", 0.15, [["خلاص! أنا هرجع لأصلي.", 0, 2.4], ["من النهارده… بسكوت وبس!", 2.4, 4.85]]]] },
  { id: 4, parts: [[5, 1.8, 8]], sfx: [], lines: [
    ["04a-bartaman", 0.2, [["يا كوكي، إنتي جواكي", 0, 1.7], ["اتناشر بكرة خيط.", 1.7, 3.4]]],
    ["04b-cookie", 3.75, [["دول…", 0, 0.95], ["ضيوف!", 0.95, 2.3]]]] },
  { id: 5, parts: [[3, 0.8, 5.0]], sfx: [["drip", 0.1]], lines: [["05-bartaman", 0.35, [["بصي… أنا كنت مربى مشمش.", 0, 2.55], ["حد فاكر؟", 2.55, 3.7]]]] },
  { id: 6, parts: [[5, 4.4, 7.9, 1, 0, { z: 1.25, x: 0.5, y: 0.56 }]], sfx: [], lines: [["06a-cookie", 0.4, [["وزعلت؟", 0, 1.1]]], ["06b-bartaman", 2.05, [["أول أسبوع بس.", 0, 1.3]]]] },
  { id: 7, parts: [[7, 5.8, 8, 1.65], [4, 0, 0.4, 1.5, 1.7, { z: 1.3, x: 0.3, y: 0.56 }]], shake: 4, shakeFrom: 3.7, sfx: [["steps", 0.05], ["blink", 3.65], ["rattle", 3.8], ["rattle", 4.6]], lines: [
    ["07a-child", 1.1, [["تيتة! لقيت علبة بسكوت!", 0, 2.4]]], ["07b-cookie", 3.85, [["سمعت؟ قال بسكوت!", 0, 1.95]]]] },
  { id: 8, parts: [[5, 0, 1.1, 1, 0, C], [5, 3.0, 4.2, 1.9, 0, C]], sfx: [["pop", 0.02], ["fall", 2.2]], lines: [["08-child", 0.75, [["إيه ده؟", 0, 0.8], ["خيط!", 0.8, 1.7]]]] },
  { id: 9, parts: [[5, 4.3, 7.7], [5, 0, 1.9, 1.4, 0, C]], sfx: [["blink", 3.42]], lines: [
    ["09a-mama", 0.2, [["سيبها يا حبيبي!", 0, 1.3], ["دي أهم علبة في البيت!", 1.3, 3.1]]], ["09b-cookie", 3.55, [["أنا؟ أهم علبة في البيت؟", 0, 2.4]]]] },
  { id: 10, parts: [[10, 5.75, 8, 1.85]], sfx: [], lines: [["10-sherifa", 0.3, [["على الأقل إنتي…", 0, 1.9], ["بيفتحوكي.", 2.0, 3.7]]]] },
  { id: 11, parts: [[12, 0, 5]], sfx: [], lines: [["11-bartaman", 0.6, [["يا هانم، اللي مبيتفتحش…", 0, 2.35], ["ده اللي خايفين عليه.", 2.35, 4.1]]]] },
  { id: 12, parts: [[13, 7, 8, 2.1], [13, 7, 8, 2.3, 0, { z: 1.3, x: 0.5, y: 0.62, rev: true }]], sfx: [["rattle", 0.05]], lines: [["12-cookie", 0.4, [["يعني أنا خيط…", 0, 1.65], ["بس بطعم البسكوت!", 1.65, 3.7]]]] },
];
// music: [mood, from shot, offset, to shot, offset]
export const SCORE = [["night", 1, 0, 3, 0], ["walk", 3, 0, 7, -0.1], ["sad", 8, 1.9, 9, 3.3], ["hope", 9, 3.3, 10, 0], ["tender", 10, 0, 12, 0], ["walk", 12, 1.9, "end", 0]];
export const NIGHTS = [[1, 2], [11, 12]];
export const END_CARD = 3.2, STING = 2.6;
let t = 0;
for (const s of SHOTS) {
  s.start = t;
  s.dur = Math.round(s.parts.reduce((a, [, f, e, k = 1, h = 0]) => a + (e - f) * k + h, 0) * FPS) / FPS;
  t += s.dur;
}
export const STORY = t;
export const TOTAL = t + END_CARD + STING;
