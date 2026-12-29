// Episode 14 «نجم الموسم»: the Ramadan lantern comes down from the top of the cupboard and plays the star; the bread is the one they really want at iftar.
import { builders } from "./cast.js";
import { kitchen, hand } from "./kitchen.js";
export default function (K) {
  const { T, M, put, box, ball, cyl, eyes, blink, talk, ease, clay, contact } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg); kitchen(K, scene, fg, bg, true);
  // iftar table: dates, a jug of qamar el-din, a plate
  put(fg, cyl(1.2, 0.9, 0.2), M("#f4efe4", { roughness: 0.3, clearcoat: 0.7 }), -0.1, 0.1, -2.2); for (let i = 0; i < 6; i++) { const d = put(fg, ball(0.22, 0.02), M("#5a2a1a", { roughness: 0.35, clearcoat: 0.6 }), -0.5 + (i % 3) * 0.4, 0.33, -2.4 + Math.floor(i / 3) * 0.4); d.scale.set(0.8, 0.7, 1.3); }
  put(fg, cyl(0.6, 0.7, 1.9), new T.MeshPhysicalMaterial({ color: "#f0a24a", transparent: true, opacity: 0.85, roughness: 0.15, clearcoat: 1 }), -3.6, 0.95, -2.6);
  const B1 = new T.Group(), F1 = new T.Group(); fg.add(B1, F1); B1.position.set(-1.45, 0, 0.6); F1.position.set(1.45, 0, 0.6);
  const br = builders.bread(K, B1), fa = builders.fanous(K, F1), eb = br.face[0], ef = fa.face[0], glow = fa.root.children.find((o) => o.isPointLight), flame = fa.root.children.find((o) => o.material?.isMeshBasicMaterial && o.material.color.getHexString() === "ffd27a");
  const bs = contact(fg, 3.6, 1.6, -1.45, 0.02, 0.8, 0.45), fs = contact(fg, 3, 2.6, 1.45, 0.02, 0.6, 0.5); const H = hand(K, fg);
  // dust that puffs off when it lands
  const DU = M("#d9cfc0", { roughness: 1, transparent: true, opacity: 0.7 }), dust = Array.from({ length: 14 }, (_, i) => { const m = put(fg, ball(0.16 + (i % 3) * 0.06, 0.02), DU.clone(), 0, 0, 0); m.castShadow = false; m.userData.a = (i / 14) * Math.PI * 2; m.userData.h = 0.3 + (i % 4) * 0.9; return m; });
  const S = (o) => (t, v) => { const a = v.bread || 0, b = v.fanous || 0; dust.forEach((m) => (m.visible = false)); H.visible = false;
    talk(br.root, a, t, { hop: 0.08, sway: 0.03 }); talk(fa.root, b, t, { hop: 0.1, sway: 0.04 }); B1.position.set(-1.45, 0, 0.6); B1.visible = !o.gone; bs.visible = !o.gone; F1.position.set(1.45, 0, 0.6); F1.rotation.set(0, 0, 0); fs.visible = true;
    const k = typeof o.on === "function" ? o.on(t) : o.on ? 1 : 0; glow.intensity = 9 * k + 0.4 * (1 - k); flame.visible = k > 0.2; flame.scale.set(1, 1.8 + Math.sin(t * 13) * 0.25, 1);
    if (o.jump != null) { const d = t - o.jump, j = d > 0 ? Math.exp(-4 * d) * Math.abs(Math.sin(d * 12)) : 0; br.root.position.y += j * 0.6; fa.root.position.y += j * 0.5; }
    o.fx?.(t); const p = o.b(t), q = o.f(t); eb.set({ ...p, lid: Math.max(p.lid ?? 0.25, blink(t, 4)), brow: (p.brow || 0) + a * 0.3 }); ef.set({ ...q, lid: Math.max(q.lid ?? 0.1, blink(t, 2)), brow: (q.brow || 0) + b * 0.35 }); };
  const land = (t) => { const L = 0.75; if (t < L) { const k = t / L; F1.position.y = 9 * (1 - k * k); fs.visible = k > 0.7; F1.rotation.z = Math.sin(t * 9) * 0.06; return; } const d = t - L, j = Math.exp(-5 * d) * Math.abs(Math.cos(d * 13)); fa.root.scale.y *= 1 - j * 0.12; fa.root.scale.x *= 1 + j * 0.06;
    dust.forEach((m) => { if (d > 0.9) return; m.visible = true; const r = 0.9 + d * 1.6, a = m.userData.a; m.position.set(1.45 + Math.cos(a) * r, m.userData.h + d * 0.8, 0.6 + Math.sin(a) * r * 0.6); m.scale.setScalar(1 + d * 1.5); m.material.opacity = 0.7 * (1 - d / 0.9); }); };
  const take = (t) => { const T0 = 0.1, G = 0.7, X = ep.take ?? 3.5; H.visible = true; const down = ease(t, T0, G), up = ease(t, G + 0.2, X) * 1.4 + ease(t, X, X + 0.6) * 9; H.position.set(-1.45, 12 - 8.2 * down + up, 0.9); if (t > G) { B1.position.y = up; bs.visible = up < 0.5; } const s = ease(t, 0.35, 0.8); F1.position.x = 1.45 + 0.8 * s; F1.rotation.z = -0.12 * s * (1 - ease(t, 0.8, 1.6)); };
  const two = { p: [-0.25, 3.8, 23], at: [-0.25, 2.1, 0], to: { p: [-0.25, 3.7, 22], at: [-0.25, 2.15, 0] } }, Bc = { p: [-1.5, 2.9, 12], at: [-1.6, 1.85, 0], to: { p: [-1.5, 2.8, 11.2], at: [-1.6, 1.9, 0] } }, Fc = { p: [1.5, 3.3, 13], at: [1.6, 2.0, 0], to: { p: [1.5, 3.2, 12.2], at: [1.6, 2.05, 0] } };
  const toF = { lx: 0.75 }, toB = { lx: -0.75 };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: { p: [-0.2, 4.0, 24], at: [-0.2, 2.3, 0] }, act: S({ fx: land, b: (t) => (t < 0.8 ? { lx: 0.4, ly: 0.6, lid: 0.3 } : { ...toF, lid: 0, brow: 1 }), f: (t) => (t < 0.8 ? { lid: 0.9 } : { lx: -0.3, ly: 0.2, lid: 0, brow: 0.9, low: 0.3 }) }) },
    2: { cam: two, act: S({ b: (t) => ({ ...toF, lid: 0.3, tilt: 0.3 }), f: (t) => ({ ...toB, lid: 0.35, tilt: 0.6, brow: 0.5 }) }) },
    3: { cam: two, act: S({ b: (t) => ({ ...toF, lid: 0.4, sad: 0.5 }), f: (t) => ({ ...toB, lid: 0.45, tilt: 0.7, low: 0.2 }) }) },
    4: { cam: Fc, act: S({ b: () => toF, f: (t) => ({ lx: Math.sin(t * 1.6) * 0.4, ly: 0.2, lid: 0.15, brow: 0.8, low: 0.45 }) }) },
    5: { cam: Bc, act: S({ b: (t) => ({ lx: 0.4, ly: -0.2, lid: 0.45, sad: 0.6 }), f: () => toB }) },
    6: { cam: two, act: S({ b: (t) => ({ ...toF, lid: 0.35, low: 0.4, tilt: 0.5 }), f: (t) => (t < 2.6 ? { ...toB, lid: 0.3 } : { ...toB, lid: 0, brow: 0.9, angry: 0.6 }) }) },
    7: { cam: Fc, act: S({ on: (t) => ease(t, ep.on ?? 0.3, (ep.on ?? 0.3) + 0.15), b: () => toF, f: (t) => (t < (ep.on ?? 0.3) ? { lid: 0.3 } : { lx: -0.6, lid: 0.2, low: 0.5, brow: 0.9 }) }) },
    8: { cam: two, act: S({ on: true, jump: ep.cannon ?? 0.1, b: (t) => ({ lx: 0.2, ly: 0.5, lid: 0, brow: 1 }), f: (t) => ({ lx: -0.2, ly: 0.5, lid: 0, brow: 1 }) }) },
    9: { cam: { p: [0, 4.2, 23], at: [0, 2.6, 0] }, act: S({ on: true, fx: take, b: (t) => ({ lx: 0.6, ly: -0.3, lid: 0.35, low: 0.35, brow: 0.3, tilt: 0.5 }), f: (t) => ({ lx: -0.5, ly: 0.4, lid: 0, brow: 0.9, sad: 0.6 }) }) },
    10: { cam: Fc, act: S({ on: true, gone: true, b: () => ({}), f: (t) => ({ lx: -0.4 + Math.sin(t * 0.9) * 0.3, ly: 0.1, lid: 0.45, sad: 1, brow: 0.2 }) }) },
  } };
}
export const ep = {};
