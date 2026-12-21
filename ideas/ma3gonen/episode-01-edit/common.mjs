// Shared by the edit lists of episodes 4 and later.
export const FPS = 24, END_CARD = 3.2, STING = 2.6;
export const NESH = { sherifa: ["شريفة", "#FF8FA6"], cookie: ["كوكي", "#7FB4FF"], bartaman: ["برطمان", "#A8E0B0"], mama: ["ماما", "#FFC233"], guest: ["الضيفة", "#FFB38A"], airfryer: ["الإير فراير", "#FF8A70"] };
export const COOKIE = { z: 1.5, x: 0.334, y: 0.56 }, JAR = { z: 1.5, x: 0.666, y: 0.56 }, LADY = { z: 1.5, x: 0.666, y: 0.5 }, near = (z) => ({ z, x: 0.5, y: 0.5 });
/** sets start and length of every shot, returns the story length */
export function lay(shots) { let t = 0; for (const s of shots) { s.start = t; s.dur = Math.round((s.dur ?? s.parts.reduce((a, [, f, e, k = 1, h = 0]) => a + (e - f) * k + h, 0)) * FPS) / FPS; t += s.dur; } return t; }
export const SOLO = { striped: ["فردة مخططة", "#FF9A5A"], black: ["فردة سودا", "#C9BFD6"], remote: ["الريموت", "#FFC233"], cushion: ["المخدة", "#7FD6C9"], man: ["صاحب البيت", "#F0DCB4"], clock: ["الساعة", "#E8C98A"], melon: ["البطيخة", "#8EDB7A"], lemon: ["الليمونة", "#FFD84A"], mama: ["ماما", "#FFC233"], signal: ["الإشارة", "#FFB347"], bump: ["المطب", "#F2D24A"], driver: ["السواق", "#9CC9FF"] };
