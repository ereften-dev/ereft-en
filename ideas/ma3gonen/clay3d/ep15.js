// Episode 15 «عيش ناشف»: the bread and the coffee pot on the breakfast tray. The bread tries to dry itself out and it works too well.
import { builders } from "./cast.js";
import { kitchen } from "./kitchen.js";
export default function (K) {
  const { T, M, put, box, ball, cyl, eyes, blink, talk, ease, clay, contact } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg); kitchen(K, scene, fg, bg, false);
  // tray with a plate of ful and taameya
  const TRAY = M("#c9cdd1", { metalness: 0.6, roughness: 0.3 }); put(fg, cyl(4.6, 4.5, 0.14, 0.004), TRAY, 0, 0.07, 0.4); put(fg, clay(new T.TorusGeometry(4.55, 0.09, 12, 90), 0.004, 4), TRAY, 0, 0.15, 0.4, Math.PI / 2);
  put(fg, cyl(1.1, 0.7, 0.55), M("#3f6fb5", { roughness: 0.3, clearcoat: 0.6 }), -0.2, 0.42, -2.0); put(fg, cyl(0.95, 0.95, 0.06), M("#8a5a2c", { roughness: 0.5 }), -0.2, 0.68, -2.0); for (let i = 0; i < 5; i++) put(fg, ball(0.08, 0.004), M("#f2e6b0"), -0.6 + i * 0.2, 0.72, -1.8 - (i % 2) * 0.3);
  for (let i = 0; i < 4; i++) { const t = put(fg, ball(0.38, 0.05, 2.4), M("#6b4a24", { roughness: 0.9 }), 1.0 + (i % 2) * 0.75, 0.42, -1.9 + Math.floor(i / 2) * 0.6); t.scale.y = 0.7; }
  const B1 = new T.Group(), K1 = new T.Group(); fg.add(B1, K1); B1.position.set(-1.55, 0.14, 0.7); K1.position.set(1.6, 0.14, 0.9);
  const br = builders.bread(K, B1), kn = builders.kanaka(K, K1); kn.root.rotation.y = 0.35; const eb = br.face[0], ek = kn.face[0], crust = br.root.children.find((m) => m.material?.map);
  contact(fg, 3.6, 1.6, -1.55, 0.16, 0.8, 0.45); contact(fg, 3.2, 2.4, 1.8, 0.16, 0.9, 0.5);
  const DRY = new T.Color("#c39a6c"), WH = new T.Color("#ffffff");
  const S = (o) => (t, v) => { const a = v.bread || 0, b = v.kanaka || 0, d = typeof o.dry === "function" ? o.dry(t) : o.dry || 0;
    talk(br.root, a * (1 - d * 0.6), t, { hop: 0.08, sway: 0.03 }); br.root.rotation.y = 0; talk(kn.root, b, t, { hop: 0.1, sway: 0.04 }); kn.root.rotation.y = 0.35;
    crust.material.color.copy(WH).lerp(DRY, d); br.root.scale.multiply(new T.Vector3(1 - 0.05 * d, 1 - 0.04 * d, 1 - 0.25 * d)); br.root.rotation.z = (o.shake ? Math.sin(t * 40) * 0.02 * o.shake(t) : 0) + d * 0.04;
    o.fx?.(t); const p = o.b(t), q = o.k(t); eb.set({ ...p, lid: Math.max(p.lid ?? 0.2, blink(t, 4)), brow: (p.brow || 0) + a * 0.3 }); ek.set({ ...q, lid: Math.max(q.lid ?? 0.15, blink(t, 1)), brow: (q.brow || 0) + b * 0.35 }); };
  const two = { p: [-0.1, 3.6, 23.5], at: [-0.1, 1.6, 0], to: { p: [-0.1, 3.5, 22.5], at: [-0.1, 1.65, 0] } }, Bc = { p: [-1.4, 2.9, 12], at: [-1.5, 1.85, 0], to: { p: [-1.4, 2.8, 11.2], at: [-1.5, 1.9, 0] } }, Kc = { p: [1.85, 2.6, 11.5], at: [1.85, 1.4, 0], to: { p: [1.85, 2.5, 10.7], at: [1.85, 1.45, 0] } };
  const toK = { lx: 0.75 }, toB = { lx: -0.75 }, dried = () => 1, dry = (t) => ease(t, ep.dry ?? 1.5, (ep.dry ?? 1.5) + 1.2);
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: two, act: S({ b: (t) => ({ ...toK, lid: 0.25, sad: 0.6 }), k: (t) => (t < 1.6 ? { ...toB, lid: 0.1 } : { ...toB, lid: 0.3, low: 0.4, brow: 0.5 }) }) },
    2: { cam: Bc, act: S({ b: (t) => ({ lx: 0.3, ly: -0.1, lid: 0.3, angry: 0.9, brow: -0.2 }), k: () => toB }) },
    3: { cam: Kc, act: S({ b: () => toK, k: (t) => ({ ...toB, lid: 0.35, low: 0.3, tilt: 0.4 }) }) },
    4: { cam: two, act: S({ b: (t) => ({ ...toK, lid: 0.15, brow: 0.6 }), k: (t) => ({ ...toB, ly: 0.2, lid: 0.3, brow: 0.6, tilt: 0.5 }) }) },
    5: { cam: Bc, act: S({ dry, shake: (t) => (t > (ep.dry ?? 1.5) ? 1 : 0), b: (t) => (t < (ep.dry ?? 1.5) ? { lx: 0.2, ly: 0.3, lid: 0.45, low: 0.4, brow: 0.5, angry: 0.3 } : { lx: 0, ly: 0, lid: 0.75, angry: 0.8, brow: -0.2 }), k: () => toB }) },
    6: { cam: two, act: S({ dry: dried, b: (t) => (t < 2.3 ? { ...toK, lid: 0.5, angry: 0.3 } : { ...toK, lid: 0, brow: 1 }), k: (t) => ({ ...toB, lid: 0, brow: 1 }) }) },
    7: { cam: two, act: S({ dry: dried, shake: (t) => (t > 2.6 ? 1 : 0), b: (t) => (t < 2.5 ? { ...toK, lid: 0, brow: 0.8, sad: 0.4 } : { lx: 0, ly: 0.2, lid: 0, brow: 1, sad: 1 }), k: (t) => ({ ...toB, lid: 0.35, low: 0.4, brow: 0.4 }) }) },
    8: { cam: two, act: S({ dry: dried, b: (t) => (t < 2.6 ? { lx: 0.4, ly: 0.6, lid: 0, brow: 1 } : { ...toK, lid: 0.4, sad: 1 }), k: (t) => ({ lx: -0.2, ly: 0.6, lid: 0, brow: 1 }) }) },
    9: { cam: { p: [1.75, 2.5, 9.6], at: [1.8, 1.4, 0], to: { p: [1.75, 2.45, 9.0], at: [1.8, 1.42, 0] } }, act: S({ dry: dried, b: () => toK, k: (t) => ({ lx: 0, ly: 0, lid: 0.35, low: 0.3, brow: 0.3, tilt: 0.5 }) }) },
  } };
}
export const ep = {};
