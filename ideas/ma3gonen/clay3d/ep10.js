// Episode 10 «نص ليمونة»: a dry half lemon and a proud watermelon inside a family fridge. The light follows the door.
export default function (K) {
  const { T, M, put, box, ball, cyl, pill, tube, eyes, blink, talk, ease, pic, clay, sun, env, contact } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  const eOn = env("#ffffff", "#dfe9ea", "#a9b8ba", "#ffffff", [210, 10, 110, 50]), eOff = env("#1b2a40", "#111b2c", "#070b14", "#4c7bb0", [230, 90, 14, 60]); scene.environment = eOn;
  const lamp = sun(scene, "#fff3d6", 2.6, [-1.5, 10, 6.5], { size: 7, soft: 10 }), hemi = new T.HemisphereLight("#f4fbff", "#b9c7c4", 0.9); scene.add(hemi);
  const slit = new T.PointLight("#ffe7b0", 0, 14, 1.2); slit.position.set(3.4, 2.4, 5); scene.add(slit);
  const ICE = M("#dfe8e6", { roughness: 0.55 }), GL = new T.MeshPhysicalMaterial({ color: "#bfe0dc", transparent: true, opacity: 0.55, roughness: 0.12, clearcoat: 1 });
  // cabinet and shelves
  put(bg, box(14, 16, 0.5, 0.1, 0.04, 0.6), ICE, 0, 2, -4.4); for (const k of [-1, 1]) put(bg, box(0.6, 16, 9, 0.1, 0.04, 0.6), ICE, k * 4.15, 2, 0); for (let i = 0; i < 5; i++) put(bg, box(7.6, 0.12, 0.3, 0.05, 0.02, 1), M("#cbd8d6"), 0, -3.5 + i * 3, -4.05);
  const bulb = M("#fff6da", { emissive: "#fff0c0", emissiveIntensity: 2.2 }); put(bg, box(1.6, 0.5, 0.5, 0.2, 0.01), bulb, 0, 7.4, -3.7);
  put(fg, box(7.9, 0.22, 7, 0.08, 0.008, 1), GL, 0, -0.12, 0); put(fg, box(7.9, 0.34, 0.24, 0.1, 0.02, 1), M("#f2f5f2"), 0, -0.12, 3.5);
  put(bg, box(7.9, 0.2, 6, 0.08, 0.01, 1), GL, 0, 4.9, -1);
  // family of leftovers behind them
  const pot = new T.Group(); bg.add(pot); pot.position.set(-2.1, 0, -2.4); put(pot, cyl(1.12, 1.05, 1.5), M("#b9bdc2", { metalness: 0.55, roughness: 0.35 }), 0, 0.75, 0); put(pot, cyl(1.18, 1.18, 0.14), M("#c9cdd1", { metalness: 0.5, roughness: 0.3 }), 0, 1.56, 0); put(pot, ball(0.17, 0.01), M("#2f2a2c"), 0, 1.75, 0); for (const k of [-1, 1]) put(pot, clay(new T.TorusGeometry(0.25, 0.07, 12, 30), 0.006, 5), M("#2f2a2c"), k * 1.2, 1.05, 0);
  for (let i = 0; i < 2; i++) { const b = new T.Group(); bg.add(b); b.position.set(2.1 + i * 1.05, 0, -2.6); put(b, cyl(0.42, 0.44, 2.3), new T.MeshPhysicalMaterial({ color: "#8fc4d6", transparent: true, opacity: 0.6, roughness: 0.1, clearcoat: 1 }), 0, 1.15, 0); put(b, cyl(0.17, 0.36, 0.6), new T.MeshPhysicalMaterial({ color: "#8fc4d6", transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 2.55, 0); put(b, cyl(0.2, 0.2, 0.26), M(i ? "#d8382c" : "#3f6fb5"), 0, 2.95, 0); }
  put(bg, box(2.3, 0.95, 1.5, 0.12, 0.02), M("#c9a26c"), -2.2, 5.5, -1.8); for (let i = 0; i < 5; i++) put(bg, ball(0.34, 0.012), M("#f0dfc4"), -3.1 + i * 0.46, 6.12, -1.8).scale.y = 1.25;
  put(bg, cyl(0.72, 0.72, 1.5), new T.MeshPhysicalMaterial({ color: "#d9d08c", transparent: true, opacity: 0.7, roughness: 0.15, clearcoat: 1 }), 0.5, 5.75, -1.9); put(bg, cyl(0.74, 0.74, 0.26), M("#c9983f"), 0.5, 6.6, -1.9); for (let i = 0; i < 5; i++) put(bg, pill(0.17, 0.5), M("#6f8f3a"), 0.2 + (i % 3) * 0.28, 5.4 + (i > 2 ? 0.55 : 0), -1.7, 0.2, 0, i * 0.7);
  put(bg, box(1.9, 0.75, 1.3, 0.1, 0.03), M("#f5efdc"), 2.6, 5.4, -1.8);
  // half lemon: cut face towards us, dry and a bit brown
  const lem = new T.Group(); fg.add(lem); lem.position.set(-1.62, 1.04, 1.3); lem.userData.y = 1.04; lem.userData.rz = 0.06; lem.rotation.x = -0.08;
  const RIND = M("#d9a92c", { roughness: 0.75 }), hg = new T.SphereGeometry(1.02, 70, 50, 0, Math.PI * 2, 0, Math.PI / 2); hg.rotateX(-Math.PI / 2); const h0 = put(lem, clay(hg, 0.05, 2.2), RIND, 0, 0, 0); h0.scale.z = 1.1; put(lem, ball(0.2, 0.02), RIND, 0, 0, -1.12).scale.z = 0.9;
  const face = pic(1024, 1024, (c) => { c.translate(512, 512); c.fillStyle = "#d9a92c"; c.beginPath(); c.arc(0, 0, 512, 0, 7); c.fill(); c.fillStyle = "#efe0a8"; c.beginPath(); c.arc(0, 0, 470, 0, 7); c.fill(); for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * 0.698); const g = c.createRadialGradient(0, 220, 30, 0, 230, 260); g.addColorStop(0, "#e8c74c"); g.addColorStop(0.7, "#d3a336"); g.addColorStop(1, "#b17e2a"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 46); c.quadraticCurveTo(150, 330, 120, 408); c.quadraticCurveTo(0, 452, -120, 408); c.quadraticCurveTo(-150, 330, 0, 46); c.fill(); c.strokeStyle = "rgba(255,240,170,.5)"; c.lineWidth = 5; for (let k = -2; k < 3; k++) { c.beginPath(); c.moveTo(k * 8, 120); c.lineTo(k * 38, 380); c.stroke(); } c.restore(); } c.fillStyle = "#efe0a8"; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); });
  put(lem, clay(new T.CylinderGeometry(1.0, 1.02, 0.1, 80, 1), 0.012, 3), [RIND, M("#ffffff", { map: face, roughness: 0.6 }), RIND], 0, 0, 0.03, Math.PI / 2, 0, 0);
  const el = eyes(lem, { y: 0.14, z: 0.16, r: 0.31, skin: M("#dcb544"), brow: 1.25, bw: 1.05 });
  for (const [x, y, a] of [[-0.42, -0.24, 0.2], [0.42, -0.24, -0.2]]) put(lem, tube([[-0.17, 0.03, 0], [0, -0.04, 0.02], [0.17, 0.03, 0]], 0.018, 0.002, 30, 6), M("#a5782a"), x, y, 0.3, 0, 0, a);
  // watermelon
  const rindT = pic(1024, 512, (c, w, h) => { c.fillStyle = "#6fa53f"; c.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { c.beginPath(); const X = i * 102.4 + 30; for (let y = 0; y <= h; y += 14) c.lineTo(X + 14 * Math.sin(y * 0.09 + i) + 9 * Math.sin(y * 0.21 + i * 3), y); for (let y = h; y >= 0; y -= 14) c.lineTo(X + 44 + 13 * Math.sin(y * 0.1 + i * 2) + 8 * Math.sin(y * 0.24), y); c.fillStyle = "#1f5a2c"; c.fill(); } });
  const GREEN = M("#2c6b33"), mel = new T.Group(); fg.add(mel); mel.position.set(1.12, 1.78, 0.5); mel.userData.y = 1.78;
  const mg = put(mel, ball(1.86, 0.03, 1.4), M("#ffffff", { map: rindT, roughness: 0.42, clearcoat: 0.35 })); mg.scale.set(1.06, 0.97, 1); mg.rotation.y = 1.3; put(mel, tube([[0, 1.75, 0], [0.05, 2.05, 0], [0.24, 2.22, 0.03], [0.4, 2.14, 0.05]], 0.085, 0.012, 40, 5), M("#7a6a34"));
  const em = eyes(mel, { y: 0.35, z: 1.6, r: 0.46, skin: GREEN, brow: 1.28 });
  // what is left of it
  const wed = new T.Group(); fg.add(wed); wed.position.set(1.25, 0.12, 1.1); wed.userData.y = 0.12; const RED = M("#c8322f", { roughness: 0.5 }), PALE = M("#e9e3b4");
  const slab = (q, d, m, y) => { const s = new T.Shape(); s.absarc(0, 0, q, Math.PI + 0.02, 2 * Math.PI - 0.02); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 60 }); g.translate(0, 0, -d / 2); return put(wed, clay(g, 0.012, 3), m, 0, y, 0); };
  slab(1.55, 0.62, GREEN, 1.62); slab(1.42, 0.68, PALE, 1.64); slab(1.3, 0.74, RED, 1.66); for (const [x, y] of [[-0.95, 1.4], [0.95, 1.42], [-0.55, 0.78], [0.55, 0.8], [0, 0.56]]) put(wed, ball(0.075, 0.004), M("#2a1712", { roughness: 0.25 }), x, y, 0.45).scale.set(0.75, 1.2, 0.5);
  const ew = eyes(wed, { y: 1.25, z: 0.42, r: 0.3, skin: RED, brow: 1.25 }); put(fg, cyl(1.5, 1.05, 0.16), M("#e8eef0"), 1.25, 0.08, 1.1).visible = false;
  contact(fg, 2.6, 2, -1.62, 0.01, 1.2, 0.5); contact(fg, 4, 3.2, 1.12, 0.012, 0.6, 0.45);
  const light = (k) => { lamp.intensity = 2.6 * k + 0.1; hemi.intensity = 0.9 * k + 0.13; scene.environment = k > 0.5 ? eOn : eOff; scene.environmentIntensity = k > 0.5 ? 0.85 : 0.55; bulb.emissiveIntensity = 2.2 * k; lamp.color.set(k > 0.5 ? "#fff3d6" : "#7fa8dd"); };
  const S = (o) => (t, v) => { const a = v.lemon || 0, b = v.melon || 0, big = !o.wedge; mel.visible = big && !o.alone; wed.visible = !!o.wedge; const k = typeof o.on === "function" ? o.on(t) : o.on ?? 1; light(k); slit.intensity = o.slit ? o.slit(t) : 0;
    talk(lem, a, t, { hop: 0.08 }); talk(big ? mel : wed, b, t, { hop: 0.1, sway: 0.03 }); if (o.drop) { const y = t < o.drop ? 6 * (1 - t / o.drop) ** 1 : 0, d = t - o.drop, q = d > 0 ? Math.exp(-6 * d) * Math.cos(d * 22) : 0; mel.position.y += y; mel.scale.y *= 1 - q * 0.12; lem.position.y += d > 0 ? Math.abs(Math.sin(d * 11)) * Math.exp(-5 * d) * 0.5 : 0; }
    if (o.jolt != null) { const d = t - o.jolt, j = d > 0 ? Math.exp(-5 * d) * Math.abs(Math.sin(d * 13)) : 0; mel.position.y += j * 0.4; mel.scale.y *= 1 + j * 0.07; mel.scale.x *= 1 - j * 0.03; }
    const p = o.l(t), q = o.m(t); el.set({ ...p, lid: Math.max(p.lid ?? 0.45, blink(t, 3)), brow: (p.brow || 0) + a * 0.3 }); (big ? em : ew).set({ ...q, lid: Math.max(q.lid ?? 0.12, blink(t, 8)), brow: (q.brow || 0) + b * 0.3 }); };
  const two = { p: [0.3, 3.7, 25.5], at: [0.27, 0.9, 0], to: { p: [0.3, 3.5, 24.4], at: [0.27, 0.95, 0] } }, L = { p: [-1.7, 2.2, 12.6], at: [-1.45, 0.5, 0], to: { p: [-1.7, 2.1, 11.8], at: [-1.45, 0.55, 0] } }, Me = { p: [1.5, 3, 16.5], at: [1.1, 1.3, 0], to: { p: [1.4, 2.9, 15.6], at: [1.1, 1.35, 0] } };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: two, act: S({ drop: 0.45, l: (t) => ({ lx: t < 0.5 ? 0 : 0.8, ly: t < 0.5 ? 0 : 0.3, lid: t < 0.5 ? 0.95 : 0, brow: t < 0.5 ? 0 : 1 }), m: (t) => ({ lx: Math.sin(t * 2) * 0.5, lid: 0.35, tilt: 0.6 }) }) },
    2: { cam: L, act: S({ l: (t) => ({ lx: t < 1.6 ? 0.85 : 0.1, ly: 0.2, lid: 0.5, tilt: 0.3 }), m: () => ({ lx: -0.8 }) }) },
    3: { cam: Me, act: S({ l: () => ({ lx: 0.8 }), m: (t) => ({ lx: -0.8, ly: -0.35, lid: 0, brow: 0.8 }) }) },
    4: { cam: L, act: S({ l: (t) => ({ lx: Math.sin(t * 1.4) * 0.3, ly: 0.05, lid: t > 3.2 ? 0.75 : 0.45, sad: 0.6 }), m: () => ({ lx: -0.7 }) }) },
    5: { cam: two, act: S({ l: (t) => ({ lx: t < 2 ? 0.8 : 0, lid: 0.5, tilt: t > 2 ? 0.8 : 0 }), m: (t) => ({ lx: -0.8, ly: -0.3, lid: 0.05, brow: 0.3 }) }) },
    6: { cam: Me, act: S({ on: (t) => (t < 0.7 ? 0 : 1), slit: (t) => (t < 0.7 ? 30 * ease(t, 0.2, 0.6) : 0), l: () => ({ lx: 0.8 }), m: (t) => ({ lx: t < 0.7 ? 0 : 0.5, ly: 0.2, lid: 0, brow: 1, low: t > 0.9 ? 0.4 : 0 }) }) },
    7: { cam: two, act: S({ wedge: true, l: (t) => ({ lx: 0.8, ly: -0.1, lid: 0.45, sad: 0.5 }), m: (t) => ({ lx: t < 2.6 ? 0 : -0.7, ly: -0.3, lid: 0.35, sad: 1 }) }) },
    9: { blur: 1.6, cam: { p: [-1.1, 3.0, 14.2], at: [-1.85, 1.0, -1.0], to: { p: [-1.1, 2.9, 13.3], at: [-1.85, 1.05, -1.0] } }, act: S({ l: (t) => (t < 2.3 ? { lx: 0.85, lid: 0.45 } : t < 4.4 ? { lx: -0.7, ly: 0.1, lid: 0.4, tilt: 0.3 } : { lx: 0.8, lid: 0.5, low: 0.35, tilt: 0.6 }), m: (t) => ({ lx: -0.75, ly: -0.15, lid: t > 2.4 ? 0.05 : 0.2, brow: 0.4 }) }) },
    10: { cam: Me, act: S({ l: () => ({ lx: 0.8 }), m: (t) => ({ lx: -0.8, ly: t < 1.4 ? -0.4 : 0, lid: 0.1, brow: 0.6, sad: 0.8 }) }) },
    12: { cam: L, act: S({ l: (t) => (t < 1.6 ? { lx: 0.85, lid: 0.5 } : t < 4.3 ? { lx: 0.2, ly: 0.45, lid: 0.35, low: 0.3 } : t < 6.3 ? { lx: 0.85, lid: 0.45, tilt: 0.4 } : { lx: 0.85, lid: 0.62, brow: -0.1, tilt: 0.2 }), m: () => ({ lx: -0.8, lid: 0.05, brow: 0.6, sad: 0.6 }) }) },
    11: { cam: Me, act: S({ jolt: 0.1, l: () => ({ lx: 0.8 }), m: (t) => ({ lx: -0.55, ly: -0.3, lid: 0, brow: 1, sad: 0.2 }) }) },
    8: { cam: L, act: S({ wedge: true, on: (t) => (t < (ep.off ?? 4) ? 1 : 0), l: (t) => ({ lx: t < 1.4 ? 0.9 : 0, lid: t > (ep.off ?? 4) ? 0.1 : t < 1.4 ? 0 : 0.35, brow: t < 1.4 ? 0.9 : 0.2, low: t > 1.4 ? 0.35 : 0 }), m: () => ({ lx: -0.8, sad: 0.6 }) }) },
  } };
}
export const ep = {};
