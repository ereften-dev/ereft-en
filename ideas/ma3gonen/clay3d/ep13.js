// Episode 13 «ناموسة الساعة 3»: the tired desk fan and the cocky slipper on a bedroom floor at night, and one mosquito.
import { builders } from "./cast.js";
export default function (K) {
  const { T, M, put, box, ball, cyl, pill, tube, eyes, blink, talk, ease, pic, clay, sun, env, contact } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  scene.environment = env("#26345e", "#3b3a5e", "#1a1626", "#9fb6ff", [60, 40, 70, 60]); scene.environmentIntensity = 0.85;
  const moon = sun(scene, "#9db4ff", 2.3, [-7, 9, 7], { size: 8, soft: 12 }); scene.add(new T.HemisphereLight("#7d8fc9", "#3a2a2a", 0.85));
  const lamp = new T.PointLight("#ffb36b", 14, 16, 1.6); lamp.position.set(4.5, 3.5, 2.5); scene.add(lamp);
  const door = new T.PointLight("#ffd9a0", 0, 30, 1.2); door.position.set(5, 4, 7); scene.add(door);
  // tiled floor
  const tiles = pic(1024, 1024, (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? "#cdbb9c" : "#d8c8aa"; c.fillRect(x * 256, y * 256, 256, 256); c.fillStyle = "rgba(120,90,60,.25)"; for (let i = 0; i < 40; i++) c.fillRect(x * 256 + K.R() * 256, y * 256 + K.R() * 256, 3, 3); } c.strokeStyle = "#a8957a"; c.lineWidth = 6; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 256, 0); c.lineTo(i * 256, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 256); c.lineTo(w, i * 256); c.stroke(); } });
  tiles.repeat.set(4, 4); put(fg, box(40, 0.4, 30, 0.05, 0.004, 1), M("#ffffff", { map: tiles, roughness: 0.55, clearcoat: 0.3 }), 0, -0.2, 0);
  // room: wall, window with moon, bed corner, rug
  put(bg, box(40, 24, 0.4, 0.05, 0.02, 0.8), M("#4b5b8a", { roughness: 0.9 }), 0, 10, -7); put(bg, box(40, 1.2, 0.5, 0.05, 0.01), M("#3a466b"), 0, 0.6, -6.7);
  put(bg, box(4.2, 5, 0.3, 0.08, 0.01), M("#2c3554"), -4, 7, -6.7); put(bg, box(3.6, 4.4, 0.2), M("#9fc0ff", { emissive: "#7f9fe6", emissiveIntensity: 0.55 }), -4, 7, -6.6); put(bg, box(0.18, 4.4, 0.3), M("#2c3554"), -4, 7, -6.5); put(bg, box(3.6, 0.18, 0.3), M("#2c3554"), -4, 7, -6.5);
  put(bg, ball(0.55, 0.01), new T.MeshBasicMaterial({ color: "#fff6d8" }), -3.3, 8.2, -6.45);
  const BED = M("#7b5a8c", { roughness: 0.9, sheen: 0.8 }); put(bg, box(9, 2.6, 7, 0.6, 0.06, 0.8), BED, 7.5, 1.3, -2.5); put(bg, box(9.2, 0.9, 7.2, 0.4, 0.06, 0.8), M("#e9dfc9"), 7.5, 2.9, -2.5);
  put(bg, box(2.4, 2.2, 2, 0.2, 0.02, 1), M("#6b4a32"), 4.6, 1.1, -5); const lampShade = put(bg, cyl(0.5, 0.8, 0.9), M("#f7c98a", { emissive: "#ffb36b", emissiveIntensity: 1.1 }), 4.6, 3.1, -5); put(bg, cyl(0.08, 0.08, 0.9), M("#c9983f"), 4.6, 2.4, -5);
  put(fg, new T.CircleGeometry(4.2, 60), M("#8a3a4a", { roughness: 0.95 }), 0.2, 0.012, 0.6, -Math.PI / 2).scale.set(1.3, 0.85, 1);
  // the fan and the slipper
  const F1 = new T.Group(), S1 = new T.Group(); fg.add(F1, S1); F1.position.set(-1.55, 0, 0); S1.position.set(1.55, 0, 0.6);
  const fan = builders.fan(K, F1), sb = builders.shibshib(K, S1); fan.root.rotation.y = 0.25; const ef = fan.face[0], es = sb.face[0];
  const head = fan.root.children.find((g) => g.isGroup && Math.abs(g.position.y - 3.55) < 0.01), blades = head.children.filter((g) => g.isGroup && g !== ef); blades.forEach((b) => (b.userData.a = b.rotation.z));
  contact(fg, 3.6, 2.6, -1.55, 0.02, 0, 0.55); const sc = contact(fg, 2.4, 1.6, 1.55, 0.02, 0.7, 0.55);
  // the mosquito: a speck with two shiny wings
  const mq = new T.Group(); fg.add(mq); put(mq, pill(0.05, 0.16, 0.002), M("#2b2420", { roughness: 0.4 }), 0, 0, 0, 0, 0, Math.PI / 2); put(mq, ball(0.05, 0.002), M("#2b2420"), 0.14, 0.02, 0);
  const wing = new T.MeshPhysicalMaterial({ color: "#dfe8ff", transparent: true, opacity: 0.5, roughness: 0.1 }), wg = [-1, 1].map((k) => { const w = put(mq, new T.SphereGeometry(0.1, 16, 10), wing, 0, 0.06, k * 0.05); w.scale.set(1.2, 0.2, 0.6); w.castShadow = false; return w; });
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) put(mq, tube([[0, 0, 0], [0.04 * (i - 1), -0.12, k * 0.08], [0.06 * (i - 1), -0.2, k * 0.12]], 0.008, 0.001, 10, 3), M("#2b2420"), 0.02 * (i - 1), -0.02, 0);
  const fly = (t, c, r = 1) => { mq.visible = true; mq.position.set(c[0] + r * Math.sin(t * 2.1) + 0.3 * Math.sin(t * 5.7), c[1] + 0.5 * r * Math.sin(t * 3.3 + 1), c[2] + 0.4 * Math.cos(t * 1.7)); mq.rotation.y = Math.cos(t * 2.1) > 0 ? 0 : Math.PI; wg.forEach((w, i) => (w.rotation.x = Math.sin(t * 90 + i * 3) * 0.6)); };
  const HEADW = new T.Vector3(-1.55, 3.55, 0.6);
  const S = (o) => (t, v) => { const a = v.fan || 0, b = v.shibshib || 0; mq.visible = false; door.intensity = o.door ? o.door(t) : 0; lampShade.material.emissiveIntensity = 1.1;
    talk(fan.root, a, t, { hop: 0.04, sway: 0.02 }); fan.root.rotation.y = 0.25; fan.root.position.y += Math.sin(t * 2.2) * 0.03; head.rotation.set(0, 0, 0); head.rotation.y = o.turn ? o.turn(t) : Math.sin(t * 0.7) * 0.18;
    const spin = o.spin ? o.spin(t) : t * 8.5; blades.forEach((g) => (g.rotation.z = g.userData.a + spin));
    S1.position.set(1.55, 0, 0.6); S1.rotation.set(0, 0, 0); sb.root.position.set(0, 0, 0); talk(sb.root, b, t, { hop: 0.08, sway: 0.03 }); sb.root.rotation.x = -0.18; sc.visible = true;
    o.fx?.(t);
    const p = o.f(t), q = o.s(t); ef.set({ ...p, lid: Math.max(p.lid ?? 0.4, blink(t, 3)), brow: (p.brow || 0) + a * 0.3 }); es.set({ ...q, lid: Math.max(q.lid ?? 0.2, blink(t, 8)), brow: (q.brow || 0) + b * 0.3 }); };
  // after the slap the slipper sits by the fan, leaning
  const after = () => { S1.position.set(0.15, 0, 0.9); S1.rotation.z = 0.22; sc.visible = false; };
  const dizzy = (t, k = 1) => ({ lx: Math.sin(t * 4.2) * 0.6 * k, ly: Math.cos(t * 4.2) * 0.5 * k, lid: 0.35, brow: 0.4 });
  const two = { p: [0, 2.9, 24], at: [0, 1.3, 0], to: { p: [0, 2.8, 22.8], at: [0, 1.35, 0] } }, Fc = { p: [-1.2, 4.2, 13.5], at: [-1.45, 2.6, 0], to: { p: [-1.2, 4.1, 12.6], at: [-1.45, 2.65, 0] } }, Sc = { p: [1.3, 2.8, 11.5], at: [1.5, 1.6, 0], to: { p: [1.3, 2.7, 10.7], at: [1.5, 1.65, 0] } };
  const toS = { lx: 0.7 }, toF = { lx: -0.7 };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: Fc, act: S({ f: (t) => ({ lx: 0.2, ly: -0.2, lid: 0.55, sad: 0.8 }), s: () => ({ lid: 1 }) }) },
    2: { cam: Sc, act: S({ fx: (t) => fly(t, [0.4, 3.2, 1.5], 1.2), f: () => toS, s: (t) => (t < 0.6 ? { lid: 1 } : { lx: -0.4 + 0.3 * Math.sin(t * 2), ly: 0.5, lid: 0.25, brow: 0.5, angry: 0.3 }) }) },
    3: { cam: two, act: S({ f: (t) => ({ ...toS, lid: 0.2, angry: 0.6 }), s: (t) => ({ ...toF, lid: 0.45, tilt: 0.6, brow: 0.2 }) }) },
    4: { cam: two, act: S({ f: (t) => ({ ...toS, ly: -0.2, lid: 0.3, brow: 0.6, low: 0.3 }), s: (t) => ({ ...toF, lid: 0.4, angry: 0.4, brow: 0.1 }) }) },
    5: { cam: Fc, act: S({ fx: (t) => { if (t < 0.9) fly(t, [-0.2, 4.2, 1], 1); else { mq.visible = true; mq.position.set(-0.05, 4.4, 0.4); mq.rotation.y = Math.PI; wg.forEach((w) => (w.rotation.x = 0.3)); } }, turn: () => 0.45, f: (t) => ({ lx: 0.7, ly: 0.4, lid: 0, brow: 1 }), s: () => toF }) },
    6: { cam: Sc, act: S({ fx: (t) => { const k = ease(t, 1.2, 2.2); sb.root.scale.y *= 1 - 0.12 * k; sb.root.scale.x *= 1 + 0.05 * k; }, f: () => toS, s: (t) => (t < 1.2 ? { lx: -0.7, lid: 0.4, tilt: 0.5 } : { lx: -0.6, ly: 0.45, lid: 0.55, angry: 0.8, brow: -0.2 }) }) },
    7: { cam: { p: [0, 3.2, 24.5], at: [-0.1, 1.9, 0] }, act: S({
      spin: (t) => { const h = ep.hit ?? 0.75; return t < h ? t * 8.5 : h * 8.5 + 2.5 * (1 - Math.exp(-2.5 * (t - h))); },
      turn: (t) => { const d = t - (ep.hit ?? 0.75); return d > 0 ? Math.sin(d * 14) * 0.35 * Math.exp(-2 * d) : 0; },
      fx: (t) => { const j = ep.jump ?? 0.4, h = ep.hit ?? 0.75; if (t < j) { sb.root.scale.y *= 1 - 0.15 * ease(t, 0, j); return; } sc.visible = false;
        if (t < h) { const k = (t - j) / (h - j), x0 = 1.55, z0 = 0.6; S1.position.set(x0 + (HEADW.x + 0.9 - x0) * k, 4.2 * Math.sin(k * Math.PI * 0.62) + (HEADW.y - 0.6) * k * k * 0.3, z0 + (HEADW.z + 0.4 - z0) * k); S1.rotation.z = 2.2 * k; return; }
        const d = t - h, k = Math.min(1, d / 0.45); after(); S1.position.y += (1 - k) * 3.2 * (1 - k); S1.rotation.z = 0.22 + (1 - k) * 1.6; head.position.x = Math.sin(d * 30) * 0.05 * Math.exp(-4 * d); },
      f: (t) => (t < (ep.hit ?? 0.75) ? { lx: 0.6, ly: 0.2, lid: 0, brow: 1 } : t < 1.5 ? { lid: 1, sad: 1 } : dizzy(t)), s: (t) => (t < (ep.hit ?? 0.75) ? { lx: -0.6, ly: 0.4, lid: 0.3, angry: 1 } : { lx: -0.6, ly: 0.4, lid: 0, brow: 1 }) }) },
    8: { cam: Fc, act: S({ spin: () => 0, turn: (t) => Math.sin(t * 2.6) * 0.25, fx: (t) => { after(); head.rotation.z = Math.sin(t * 3) * 0.08; }, f: (t) => ({ ...dizzy(t), lid: 0.3 }), s: () => toF }) },
    9: { cam: { p: [0.2, 2.8, 13], at: [-0.3, 1.8, 0], to: { p: [0.2, 2.7, 12.2], at: [-0.3, 1.85, 0] } }, act: S({ spin: () => 0, turn: () => 0.1, fx: after, f: (t) => ({ ...dizzy(t, 0.5) }), s: (t) => ({ lx: -0.5, ly: 0.3, lid: 0.45, sad: 0.8, tilt: 0.5 }) }) },
    10: { cam: { p: [-0.6, 3.1, 19], at: [-0.7, 2.0, 0] }, act: S({ door: (t) => 16 * ease(t, 0.1, 0.35) * (1 - ease(t, (ep.lightOff ?? 99), (ep.lightOff ?? 99) + 0.3)), spin: () => 0, turn: () => 0, fx: after, f: (t) => (t < 0.3 ? dizzy(t, 0.3) : { lx: 0.5, ly: 0.1, lid: 0, brow: 1 }), s: (t) => (t < 0.3 ? { lx: -0.5, lid: 0.4 } : { lx: 0.7, ly: 0.1, lid: 0, brow: 1 }) }) },
    11: { cam: { p: [0.2, 2.6, 11.6], at: [-0.1, 1.9, 0], to: { p: [0.2, 2.5, 10.6], at: [-0.1, 1.95, 0] } }, act: S({ spin: () => 0, turn: () => 0.1, fx: (t) => { after(); if (t > 1.6) fly(t, [-0.6, 2.9, 2.2], 0.9); }, f: (t) => ({ lx: 0.5, lid: 0.5, angry: 0.5 }), s: (t) => (t < 1.6 ? { lx: 0.9, ly: 0.2, lid: 0.35, tilt: 0.6 } : { lx: -0.5 + 0.4 * Math.sin(t * 2.1), ly: 0.4, lid: 0.1, brow: 0.8 }) }) },
  } };
}
export const ep = {};
