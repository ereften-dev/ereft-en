// Episode 12 «حد بيتصل!»: the gossipy coffee pot and the old home phone on the living-room side table. The phone rings at last.
import { builders } from "./cast.js";
export default function (K) {
  const { T, M, put, box, ball, cyl, pill, tube, eyes, blink, talk, ease, pic, clay, sun, env, contact } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  scene.environment = env("#f3dcc0", "#d9b48c", "#7a5238", "#fff4dc", [300, 50, 60, 50]); scene.environmentIntensity = 0.8;
  sun(scene, "#ffd9a8", 2.7, [-5, 9, 8], { size: 7, soft: 10 }); scene.add(new T.HemisphereLight("#ffeedd", "#8a5a3a", 0.75));
  // side table: dark wood, lace doily
  const WOOD = M("#7a4a2a", { roughness: 0.5, clearcoat: 0.4 });
  put(fg, box(9, 0.45, 6, 0.18, 0.01, 1), WOOD, 0, -0.23, 0); put(fg, box(9.3, 0.22, 6.3, 0.1, 0.01, 1), M("#6a3e22", { roughness: 0.5 }), 0, -0.55, 0); put(fg, box(8.6, 9, 5.6, 0.1, 0.01, 1), M("#5e3720", { roughness: 0.6 }), 0, -5.2, 0);
  const lace = pic(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.strokeStyle = "#fff6e2"; c.fillStyle = "rgba(255,246,226,.9)"; c.lineWidth = 7;
    for (const q of [470, 400, 300, 190, 90]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } for (let i = 0; i < 36; i++) { c.save(); c.rotate((i / 36) * Math.PI * 2); c.beginPath(); c.arc(0, 440, 34, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, 90); c.lineTo(0, 400); c.stroke(); c.beginPath(); c.arc(0, 250, 16, 0, 7); c.fill(); c.restore(); } });
  const doily = put(fg, new T.CircleGeometry(3.4, 80), M("#ffffff", { map: lace, transparent: true, opacity: 0.55, roughness: 0.9, bumpScale: 0.5 }), 0, 0.012, 0.3, -Math.PI / 2); doily.scale.set(1.25, 0.95, 1); doily.castShadow = false;
  // room behind: wallpaper, family photo, lamp, window light
  const paper = pic(512, 512, (c) => { c.fillStyle = "#e3c9a0"; c.fillRect(0, 0, 512, 512); c.strokeStyle = "#cfae7f"; c.lineWidth = 10; for (let x = 0; x < 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); } c.fillStyle = "#c79f6c"; for (let y = 32; y < 512; y += 96) for (let x = 32; x < 512; x += 128) { c.beginPath(); c.ellipse(x + (y % 192 ? 64 : 0), y, 12, 20, 0, 0, 7); c.fill(); } });
  paper.repeat.set(5, 5); put(bg, new T.PlaneGeometry(40, 30), M("#ffffff", { map: paper, roughness: 0.95 }), 0, 6, -6);
  const GOLD = M("#c9983f", { roughness: 0.35, metalness: 0.4 }); put(bg, box(3.2, 2.5, 0.2, 0.06, 0.01, 2), GOLD, -2.6, 6.2, -5.8); put(bg, box(2.7, 2.0, 0.2), M("#8fa7a0"), -2.6, 6.2, -5.7);
  for (const [x, c] of [[-3.1, "#5b3b2a"], [-2.2, "#7a4b6a"]]) { put(bg, ball(0.32, 0.01), M("#e8c39a"), x, 6.55, -5.55); put(bg, pill(0.36, 0.4), M(c), x, 5.75, -5.55); }
  put(bg, cyl(0.9, 1.3, 1.5), M("#f1d08a", { emissive: "#e8a94a", emissiveIntensity: 0.9 }), 3.6, 5.6, -4.6); put(bg, cyl(0.1, 0.1, 4), GOLD, 3.6, 3, -4.6);
  put(bg, box(14, 3.2, 1.6, 0.5, 0.05, 1), M("#7c2733", { roughness: 0.85 }), 0, 0.3, -4.8);
  // the two of them
  const K1 = new T.Group(), P1 = new T.Group(); fg.add(K1, P1); K1.position.set(1.6, 0, 0.6); P1.position.set(-1.3, 0, 0.3);
  const kan = builders.kanaka(K, K1), ph = builders.phone(K, P1); kan.root.rotation.y = -0.3; ph.root.rotation.y = 0.22;
  const ek = kan.face[0], ep_ = ph.face[0], hs = ph.root.children.find((g) => g.isGroup && Math.abs(g.position.y - 2.25) < 0.01), hy = hs.position.y;
  contact(fg, 3.4, 2.4, 1.85, 0.02, 0.7, 0.5); contact(fg, 4.2, 3, -1.3, 0.02, 0.4, 0.5);
  // ring: the phone shakes and the handset jumps, in bursts
  const ringing = (t, a, b) => t > a && t < b && (t - a) % 2 < 1.25;
  const S = (o) => (t, v) => { const a = v.kanaka || 0, b = v.phone || 0; talk(kan.root, a, t, { hop: 0.1, sway: 0.04 }); kan.root.rotation.y = -0.3; talk(ph.root, b, t, { hop: 0.06, sway: 0.02 }); ph.root.rotation.y = 0.22;
    hs.position.set(0, hy, -0.15); hs.rotation.set(0, 0, 0); P1.position.x = -1.3;
    if (o.ring && ringing(t, ...o.ring)) { P1.position.x += Math.sin(t * 70) * 0.035; hs.position.y += Math.abs(Math.sin(t * 38)) * 0.09; hs.rotation.z = Math.sin(t * 38) * 0.03; }
    if (o.lift) { const [u, d] = o.lift, k = ease(t, u, u + 0.45) - ease(t, d, d + 0.35); hs.position.y += 5.5 * k; hs.position.x += 0.6 * k; hs.rotation.z = -0.5 * k; }
    if (o.jump != null) { const d = t - o.jump, j = d > 0 ? Math.exp(-3.5 * d) * Math.abs(Math.sin(d * 11)) : 0; ph.root.position.y += j * 0.5; }
    const p = o.k(t), q = o.p(t); p.lx = -(p.lx || 0); q.lx = -(q.lx || 0); /* drawn with the pot on the left, then swapped sides */ ek.set({ ...p, lid: Math.max(p.lid ?? 0.12, blink(t, 2)), brow: (p.brow || 0) + a * 0.35 }); ep_.set({ ...q, lid: Math.max(q.lid ?? 0.4, blink(t, 7)), brow: (q.brow || 0) + b * 0.25 }); };
  const two = { p: [0.3, 3.1, 21.5], at: [0.3, 1.2, 0], to: { p: [0.3, 3.0, 20.5], at: [0.3, 1.25, 0] } }, Kc = { p: [1.4, 2.6, 11.5], at: [1.5, 1.35, 0], to: { p: [1.4, 2.5, 10.8], at: [1.5, 1.4, 0] } }, Pc = { p: [-1.1, 2.7, 11.8], at: [-1.3, 1.3, 0], to: { p: [-1.1, 2.6, 11.0], at: [-1.3, 1.35, 0] } };
  const toP = { lx: 0.75 }, toK = { lx: -0.75 };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: two, act: S({ k: (t) => ({ ...toP, lid: 0, brow: 0.7, low: 0.3 }), p: (t) => ({ lx: t < 1 ? 0 : -0.7, lid: 0.45, sad: 0.4 }) }) },
    2: { cam: two, act: S({ k: (t) => ({ ...toP, lid: 0.25, tilt: 0.5 }), p: (t) => ({ ...toK, ly: -0.3, lid: 0.5, sad: 0.8 }) }) },
    3: { cam: Pc, act: S({ k: () => toP, p: (t) => ({ lx: -0.2, ly: 0.3, lid: 0.45, sad: 1 }) }) },
    4: { cam: two, act: S({ k: (t) => ({ ...toP, lid: 0.05, brow: 0.5 }), p: (t) => ({ ...toK, lid: 0.55, brow: 0.2 }) }) },
    5: { cam: Kc, act: S({ k: (t) => ({ ...toP, lid: 0.2, sad: 1, ly: 0.1 }), p: () => toK }) },
    6: { cam: two, act: S({ ring: [0.15, 99], jump: 0.15, k: (t) => (t < 0.3 ? toP : { ...toP, lid: 0, brow: 1 }), p: (t) => (t < 0.3 ? { ...toK, lid: 0.5 } : { lx: 0, ly: 0.2, lid: 0, brow: 1, low: 0.35 }) }) },
    7: { cam: two, act: S({ ring: [0, 99], k: (t) => ({ lx: 0.5, ly: 0.4, lid: 0, brow: 1 }), p: (t) => ({ ...toK, lid: 0.1, brow: 0.7, angry: 0.3 }) }) },
    8: { cam: Pc, blur: 6, act: S({ ring: [0, 0.35], lift: [0.35, ep.hang ?? 4], k: () => toP, p: (t) => (t < 0.4 ? { lid: 0, brow: 1 } : { lx: -0.2, ly: 0.7, lid: 0, brow: 0.8, low: 0.3 }) }) },
    9: { cam: two, act: S({ k: (t) => ({ ...toP, lid: 0.3, sad: 0.4 }), p: (t) => ({ ...toK, lid: 0.15, brow: 0.5 }) }) },
    10: { cam: Pc, act: S({ k: () => toP, p: (t) => ({ lx: -0.1, ly: -0.4, lid: 0.55, sad: 1 }) }) },
    11: { cam: two, act: S({ k: (t) => ({ ...toP, lid: 0.15, brow: 0.4, low: 0.3 }), p: (t) => ({ ...toK, ly: -0.1, lid: 0.45, sad: 0.6 }) }) },
    12: { cam: two, act: S({ jump: ep.joy ?? 3, k: (t) => ({ ...toP, lid: 0.1, brow: 0.8, low: 0.4 }), p: (t) => (t < (ep.joy ?? 3) ? { ...toK, lid: 0.1, brow: 0.6 } : { lx: -0.2, ly: 0.3, lid: 0.2, low: 0.6, brow: 0.9, tilt: 0.3 }) }) },
  } };
}
export const ep = {};
