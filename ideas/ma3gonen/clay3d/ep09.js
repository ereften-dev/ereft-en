// Episode 9 «أبو كيس»: an old remote in its plastic bag, a cushion and a stopped wall clock.
export default function (K) {
  const { T, M, put, box, ball, cyl, pill, tube, eyes, blink, talk, ease, pic, clay, sun, env, contact, RoundedBoxGeometry, noise } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  scene.environment = env("#e8c79a", "#b98a5c", "#6b4632", "#fff3d0", [330, 50, 60, 50]); scene.environmentIntensity = 0.8;
  sun(scene, "#ffd49a", 2.8, [5, 8, 9], { size: 8 }); scene.add(new T.HemisphereLight("#ffe9c8", "#8a4d33", 0.75));
  const sofa = [new T.Group(), new T.Group()], wall = [new T.Group(), new T.Group()]; fg.add(sofa[0], wall[0]); bg.add(sofa[1], wall[1]);
  // sofa: burgundy, gold trim, crochet cover
  const BUR = M("#7c2733", { roughness: 0.85 }), GOLD = M("#c9983f", { roughness: 0.4, metalness: 0.25 });
  put(sofa[0], box(11, 1.4, 5, 0.45, 0.05, 1), BUR, 0, -0.72, 0.4); put(sofa[0], box(11, 6, 4.4, 0.3, 0.05, 1), BUR, 0, -4.3, 0.3); for (const g of [0, 1]) put(sofa[g], g ? box(11, 5.2, 1.3, 0.6, 0.07, 0.9) : new T.BufferGeometry(), BUR, 0, 2, -2.2);
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) put(sofa[1], ball(0.12, 0.01), GOLD, i * 1.45 + (j ? 0.72 : 0), 2 + j * 1.3, -1.5);
  const lace = pic(1024, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "#fff4dc"; c.lineWidth = 9; for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const X = 60 + x * 113, Y = 55 + y * 100; for (const q of [44, 26]) { c.beginPath(); c.arc(X, Y, q, 0, 7); c.stroke(); } for (let a = 0; a < 8; a++) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 44 * Math.cos(a * 0.785), Y + 44 * Math.sin(a * 0.785)); c.stroke(); } } });
  put(sofa[1], new T.PlaneGeometry(5.6, 2.5), M("#ffffff", { map: lace, alphaMap: null, transparent: true, side: T.DoubleSide }), 0.6, 3.6, -1.44).castShadow = false;
  const paper = pic(512, 512, (c) => { c.fillStyle = "#c9b27e"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#b99c62"; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + (y % 2 ? 64 : 0), Y = y * 128 + 64; for (let a = 0; a < 6; a++) { c.beginPath(); c.ellipse(X + 22 * Math.cos(a * 1.047), Y + 22 * Math.sin(a * 1.047), 17, 9, a * 1.047, 0, 7); c.fill(); } c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); } }); paper.repeat.set(5, 5);
  for (const g of [sofa[1], wall[1]]) put(g, new T.PlaneGeometry(26, 26), M("#ffffff", { map: paper, roughness: 0.95 }), 0, 6, -4.6);
  put(sofa[1], box(2.6, 3.2, 0.2, 0.08, 0.02, 2), GOLD, -2.4, 7.4, -4.4); put(sofa[1], box(2.1, 2.7, 0.2, 0.05, 0.02, 2), M("#5d8c86"), -2.4, 7.4, -4.32); put(sofa[1], ball(0.55, 0.05), M("#e8c98a"), -2.4, 7.1, -4.25).scale.z = 0.3;
  put(sofa[1], cyl(0.75, 1.15, 1.3), M("#f1d08a", { emissive: "#e8a94a", emissiveIntensity: 0.8 }), 3.3, 6.4, -3.6); put(sofa[1], cyl(0.09, 0.09, 4), GOLD, 3.3, 4.2, -3.6);
  // the remote: dark body, coloured buttons, eyes where the screen should be
  const rem = new T.Group(); sofa[0].add(rem); rem.position.set(-1.12, 0.02, 1.2); rem.userData.y = 0.02; rem.userData.rz = 0.05; rem.rotation.x = -0.1;
  const BODY = M("#3b3a46", { roughness: 0.6 }), in1 = new T.Group(); rem.add(in1);
  put(in1, box(1.62, 4.3, 0.62, 0.28, 0.022, 1.8, 14), BODY, 0, 2.18, 0);
  const pw = put(in1, cyl(0.19, 0.2, 0.16), M("#d8382c", { emissive: "#ff2a12", emissiveIntensity: 0 }), -0.42, 3.88, 0.34, Math.PI / 2); put(in1, cyl(0.12, 0.12, 0.14), M("#e9b13e"), 0.42, 3.88, 0.34, Math.PI / 2);
  const bc = ["#e9e0cd", "#e9e0cd", "#e9e0cd", "#e9e0cd", "#e9e0cd", "#e9e0cd", "#3f9a86", "#e07a35", "#4c79b8"]; for (let i = 0; i < 9; i++) put(in1, box(0.32, 0.24, 0.16, 0.07, 0.008, 6, 6), M(bc[i]), -0.46 + (i % 3) * 0.46, 1.62 - Math.floor(i / 3) * 0.42, 0.34);
  put(in1, box(0.95, 0.2, 0.05, 0.05, 0.004, 6, 4), M("#b9b2a4"), 0, 0.36, 0.33);
  const er = eyes(in1, { y: 2.78, z: 0.32, r: 0.35, skin: BODY, brow: 1.28 });
  // plastic bag: thin, crinkled, tied with a rubber band
  const bagG = new RoundedBoxGeometry(1.98, 4.75, 0.98, 26, 0.34); { const p = bagG.attributes.position, n = bagG.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y > 1.75 ? 1 - (y - 1.75) * 0.1 : 1, d = 0.05 * noise(x * 2.2, y * 1.6, z * 2) + 0.035 * Math.abs(noise(x * 5 + 7, y * 3.4, z * 4)); p.setXYZ(i, x * k + n.getX(i) * d, y + n.getY(i) * d, z * k + n.getZ(i) * d); } bagG.computeVertexNormals(); }
  const bag = put(rem, bagG, new T.MeshPhysicalMaterial({ color: "#f3f7f6", transparent: true, opacity: 0.17, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, specularIntensity: 1, envMapIntensity: 2.4, depthWrite: false }), 0, 2.2, 0); bag.castShadow = false; bag.renderOrder = 5;
  for (const [x, y, l, a] of [[-0.88, 3.2, 1.1, 0.04], [0.87, 1.5, 1.3, -0.04]]) { const m = put(rem, pill(0.014, l, 0.004), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.42 }), x, y, 0.5, 0, 0, a); m.castShadow = false; m.renderOrder = 6; }
  put(rem, clay(new T.TorusGeometry(0.62, 0.05, 14, 70), 0.008, 6), M("#d9632b"), 0, 4.42, 0, Math.PI / 2).scale.set(1.2, 0.72, 1);
  put(rem, clay(new T.ConeGeometry(0.62, 0.62, 30, 6, true), 0.05, 4), new T.MeshPhysicalMaterial({ color: "#f3f7f6", transparent: true, opacity: 0.3, roughness: 0.15, clearcoat: 1, side: T.DoubleSide }), 0, 4.72, 0, Math.PI).scale.z = 0.6;
  // the cushion
  const cus = new T.Group(); sofa[0].add(cus); cus.position.set(1.42, 1.72, 0.55); cus.userData.y = 1.72; cus.userData.rz = -0.1; cus.rotation.x = -0.12;
  const TEAL = M("#2a7d78", { roughness: 0.9, sheen: 0.8 }), cg = K.pillow(3.3, 3.3, 1.75)
  put(cus, clay(cg, 0.035, 1.6), TEAL); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { put(cus, ball(0.15, 0.01), GOLD, a * 1.5, b * 1.5, 0); for (let i = -1; i < 2; i++) put(cus, pill(0.045, 0.32, 0.004), GOLD, a * 1.62 + i * 0.07, b * 1.5 - 0.28, 0, 0, 0, i * 0.2); });
  for (let i = 0; i < 6; i++) { const a = i * 1.047; put(cus, ball(0.17, 0.01), M("#eac65e"), 0.02 + 0.3 * Math.cos(a), -0.72 + 0.3 * Math.sin(a), 0.84).scale.z = 0.4; } put(cus, ball(0.16, 0.01), M("#d9632b"), 0.02, -0.72, 0.9).scale.z = 0.5;
  const ec = eyes(cus, { y: 0.35, z: 0.68, r: 0.42, skin: TEAL });
  // wall clock, stopped
  const ck = new T.Group(); wall[0].add(ck); ck.position.set(0, 0.4, -4); const WOOD = M("#8a5330"), FACE = M("#f3e7cb", { roughness: 0.6 });
  put(ck, clay(new T.TorusGeometry(1.75, 0.26, 26, 100), 0.03, 2), WOOD); put(ck, cyl(1.72, 1.72, 0.3), FACE, 0, 0, -0.05, Math.PI / 2);
  for (let i = 0; i < 12; i++) put(ck, box(0.09, i % 3 ? 0.18 : 0.32, 0.08, 0.03, 0.004, 6, 4), M("#4a2b1c"), 1.4 * Math.sin(i * 0.5236), 1.4 * Math.cos(i * 0.5236), 0.14, 0, 0, -i * 0.5236);
  const h1 = put(ck, box(0.1, 0.74, 0.07, 0.04, 0.006, 5, 5), M("#2b1a14"), 0.24, -0.86, 0.22, 0, 0, 2.86), h2 = put(ck, box(0.08, 1.0, 0.07, 0.03, 0.006, 5, 5), M("#2b1a14"), -0.36, -0.86, 0.25, 0, 0, -2.75), sec = new T.Group(); ck.add(sec); sec.position.set(0, -0.42, 0.3); put(sec, box(0.035, 1.05, 0.04, 0.015, 0.002, 5, 4), M("#d8382c"), 0, 0.45, 0); put(ck, ball(0.11, 0.006), M("#c9983f"), 0, -0.42, 0.3);
  const ek = eyes(ck, { y: 0.42, z: 0.12, r: 0.38, skin: FACE });
  const on = (s) => { sofa.forEach((g) => (g.visible = s)); wall.forEach((g) => (g.visible = !s)); };
  const S = (fr, fc, hit) => (t, v) => { on(true); const a = v.remote || 0, b = v.cushion || 0; talk(rem, a, t, { hop: 0.12 }); talk(cus, b, t, { hop: 0.1, sway: 0.04 }); const p = fr(t), q = fc(t);
    if (hit != null) { const d = t - hit, j = d > 0 && d < 0.55 ? Math.exp(-7 * d) * Math.cos(d * 38) : 0; rem.rotation.z += j * 0.34; rem.position.y += Math.abs(j) * 0.35; }
    er.set({ ...p, lid: Math.max(p.lid ?? 0.3, blink(t, 1)), brow: (p.brow || 0) + a * 0.3 }); ec.set({ ...q, lid: Math.max(q.lid ?? 0.12, blink(t, 6)), brow: (q.brow || 0) + b * 0.3 }); pw.material.emissiveIntensity = p.on ? 1.6 + Math.sin(t * 11) * 0.6 : 0; };
  const two = { p: [0.35, 3.6, 22.5], at: [0.38, 1.2, 0], to: { p: [0.35, 3.5, 21.5], at: [0.38, 1.25, 0] } }, Rm = { p: [-1.6, 3.7, 14.4], at: [-1.02, 1.75, 0], to: { p: [-1.5, 3.6, 13.6], at: [-1.02, 1.8, 0] } }, Cu = { p: [1.9, 3, 15], at: [1.42, 1, 0], to: { p: [1.8, 2.9, 14], at: [1.42, 1.1, 0] } };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: Rm, act: (t, v, n) => S(() => { const h = ep.hit ?? 2; return t < h ? { lx: 0, ly: 0.5, sad: 0.7, lid: 0.1 } : t < h + 0.5 ? { lid: 1, sad: 1 } : { ly: 0.2, sad: 1, lid: 0.2 }; }, (t) => ({ lx: -0.8, lid: 0 }), ep.hit)(t, v) },
    2: { cam: Cu, act: S(() => ({ lx: 0.7, sad: 0.6 }), (t) => ({ lx: t < 1 ? -0.8 : 0, brow: 0.3, angry: 0.2 })) },
    3: { cam: Rm, act: S((t) => ({ lx: t < 1.5 ? 0.7 : Math.sin(t * 3) * 0.6, ly: t < 1.5 ? 0 : 0.35, sad: 0.5, lid: 0.35 }), () => ({ lx: -0.7 })) },
    4: { cam: two, act: S((t) => ({ lx: t < 2 ? 0.8 : 0, lid: t < 2 ? 0.25 : 0.45, brow: 0.2, tilt: t < 2 ? 0 : 0.6 }), () => ({ lx: -0.85, tilt: 0.7 })) },
    5: { cam: two, act: S((t) => ({ lx: t < 1.1 ? 0.7 : 0, ly: t < 1.1 ? 0 : 0.1, lid: 0.5, tilt: 0.4 }), (t) => ({ lx: -0.8, lid: t > 2.2 ? 0 : 0.2, brow: t > 2.2 ? 1 : 0 })) },
    6: { cam: two, act: S((t) => ({ lx: 0, ly: 0.6, lid: 0, brow: 0.7 }), () => ({ ly: 0.6, lid: 0, brow: 0.6 })) },
    7: { cam: Rm, act: S((t) => ({ on: true, lx: Math.sin(t * 2.4) * 0.4, ly: 0.2, lid: 0, brow: 1, low: 0.35 }), () => ({ lx: -0.8, lid: 0 })) },
    9: { cam: two, act: S((t) => (t < 2.2 ? { lx: 0.75, lid: 0.35, sad: 0.4 } : t < 4.2 ? { lx: 0.7, lid: 0.42, tilt: 0.5, brow: 0.2 } : { lx: 0.6, ly: 0.15, lid: 0.3, low: 0.4, brow: 0.6, tilt: 0.4 }), (t) => ({ lx: -0.8, sad: t < 2.2 ? 0.6 : 0.3, lid: t > 4.6 ? 0 : 0.12, brow: t > 4.6 ? 0.8 : 0.2 })) },
    10: { cam: Rm, act: S((t) => ({ lx: 0.35 * Math.sin(t * 0.9), ly: 0.45, lid: 0.3, low: 0.45, brow: 0.35, tilt: 0.2 * Math.sin(t * 0.7) }), () => ({ lx: -0.8, lid: 0.2 })), blur: 4 },
    11: { cam: two, act: S((t) => (t < 1.8 ? { lx: 0.75, lid: 0.3 } : t < 3.0 ? { lx: 0.2, ly: -0.5, lid: 0.55, sad: 0.9 } : { lx: 0.7, lid: 0.35, tilt: 0.6, low: 0.3, brow: 0.4 }), (t) => ({ lx: -0.85, lid: t > 3.4 ? 0 : 0.15, brow: t > 3.4 ? 0.9 : 0.3 })) },
    12: { cam: two, act: S((t) => (t < 1.4 ? { lx: 0.75, lid: 0.3 } : t < 2.4 ? { lx: -0.2, ly: 0.75, lid: 0.2, brow: 0.5 } : { lx: 0.6, ly: -0.1, lid: 0.55, tilt: 0.7, brow: 0.2 }), (t) => (t < 1.3 ? { lx: -0.3, ly: 0.75, lid: 0.1, brow: 0.4 } : { lx: -0.8, lid: t > 3.6 ? 0.05 : 0.2, brow: t > 3.6 ? 0.7 : 0.2, sad: 0.3 })) },
    8: { blur: 3, cam: { p: [0, 0.2, 13], at: [0, -0.35, -4], to: { p: [0, 0.2, 11.4], at: [0, -0.25, -4] } }, act: (t, v) => { on(false); const a = v.clock || 0; ck.rotation.z = Math.sin(t * 1.2) * 0.04; sec.rotation.z = 2.2 + (Math.floor(t * 1.5) % 2) * 0.09; const d = 0.62 + 0.3 * Math.sin(t * 1.4 + 1.2); ek.set({ lx: Math.sin(t) * 0.3, ly: -0.3, lid: Math.min(0.98, d - a * 0.3), low: 0.3, sad: 0.7, brow: -0.1 + a * 0.4 }); } },
  } };

}
export const ep = { hit: 2 };
