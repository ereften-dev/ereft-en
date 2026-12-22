// «معجونين» cast book: six new clay characters for future stand-alone episodes, built once in code so they look the same in every episode.
// Each character: build(K, parent) -> { root, face: [eyes...], skin }. Shots are "<id>:<pose>" for sheet.mjs.
export const CAST = [
  { id: "kanaka", name: "الكنكة", color: "#E09A4A", about: "نمّامة البيت. بتعرف كل الأخبار قبل ما القهوة تفور.", voice: "Erinome أو Callirrhoe" },
  { id: "fan", name: "المروحة", color: "#7FC8D8", about: "نَفَسها مقطوع على طول، وبتلف وشها عن أي حد بيكلمها.", voice: "Achernar أو Vindemiatrix" },
  { id: "shibshib", name: "الشبشب", color: "#4F8FE0", about: "سلاح ماما السري. مغرور، وفاكر إنه بيطير لوحده.", voice: "Fenrir أو Algieba" },
  { id: "phone", name: "التليفون الأرضي", color: "#5FB08A", about: "كبير العيلة. حافظ كل النمر، وزعلان إن محدش بيكلمه غير شركة المحمول.", voice: "Rasalgethi أو Iapetus" },
  { id: "fanous", name: "فانوس رمضان", color: "#F2C14E", about: "بيظهر شهر واحد في السنة، وعامل فيها نجم سينما.", voice: "Enceladus أو Sadaltager" },
  { id: "bread", name: "رغيف العيش", color: "#D9A066", about: "طيب وفي كل بيت. بيتنرفز لما حد يقطّعه بإيده.", voice: "Achird أو Zubenelgenubi" },
];
export const POSES = [
  ["front", "هادي"], ["side", "من الجنب"], ["happy", "فرحان"], ["angry", "متعصب"], ["sad", "زعلان"], ["shock", "مخضوض"],
];
const FACE = {
  front: { lid: 0.15 }, side: { lid: 0.2, lx: -0.55, ly: 0.05 }, happy: { lid: 0.3, low: 0.55, brow: 0.55, tilt: 0.25 },
  angry: { lid: 0.38, angry: 1, brow: -0.35, ly: -0.05 }, sad: { lid: 0.5, sad: 1, ly: -0.35, lx: 0.2 }, shock: { lid: 0, brow: 1.15 },
};
const BODY = { front: {}, side: { ry: 0.62 }, happy: { rz: 0.07, y: 0.06, sy: 1.03 }, angry: { rx: 0.1, sy: 0.97, sx: 1.03 }, sad: { rz: -0.06, sy: 0.95, rx: 0.06 }, shock: { sy: 1.06, sx: 0.96, y: 0.1 } };

export const builders = {
  kanaka(K, p) { // brass coffee pot with a long wooden handle
    const { T, M, put, clay, eyes, tube, ball } = K, root = new T.Group(); p.add(root);
    const BR = M("#c9843c", { metalness: 0.55, roughness: 0.38, clearcoat: 0.3 }), pts = [[0.02, 0], [0.92, 0], [1.0, 0.08], [0.98, 0.5], [0.86, 1.25], [0.8, 1.6], [0.86, 1.86], [1.02, 2.06], [1.08, 2.14]].map(([x, y]) => new T.Vector2(x, y));
    const body = put(root, clay(new T.LatheGeometry(pts, 90), 0.018, 2.2), BR); body.material = BR.clone(); body.material.side = T.DoubleSide;
    put(root, clay(new T.CircleGeometry(0.98, 60), 0.01, 3), M("#7b4a26", { roughness: 0.8 }), 0, 1.98, 0, -Math.PI / 2);
    for (let i = 0; i < 7; i++) put(root, ball(0.1 + (i % 3) * 0.03, 0.006), M("#a8743f", { roughness: 0.9 }), Math.cos(i * 1.7) * 0.45, 2.0, Math.sin(i * 1.7) * 0.45).scale.y = 0.4;
    put(root, ball(0.26, 0.012), BR, -1.0, 2.1, 0.0).scale.set(1.1, 0.35, 0.8);
    put(root, tube([[0.82, 1.45, 0], [1.35, 1.75, 0], [1.9, 2.35, 0], [2.3, 2.95, 0]], 0.13, 0.01, 50, 4), M("#4a2c1c", { roughness: 0.55 }));
    put(root, ball(0.17, 0.01), M("#4a2c1c"), 2.33, 3.0, 0);
    put(root, tube([[-0.98, 0.45, 0.3], [0, 0.45, 1.02], [0.98, 0.45, 0.3]].map(([x, y, z]) => [x * 0.99, y, z]), 0.035, 0.004, 40, 6), M("#e0b15a", { metalness: 0.7, roughness: 0.3 }));
    const e = eyes(root, { y: 1.12, z: 0.8, r: 0.35, skin: BR, brow: 1.25, rx: -0.06 }); return { root, face: [e], cx: 0.6 };
  },
  fan(K, p) { // desk fan: the face is the middle cap, the blades go round it like petals
    const { T, M, put, box, clay, eyes, tube, ball, cyl, pill } = K, root = new T.Group(); p.add(root);
    const PL = M("#7fc8d8", { roughness: 0.4, clearcoat: 0.5 }), CREAM = M("#f2ead6", { roughness: 0.45 }), MET = M("#d9dde0", { metalness: 0.75, roughness: 0.3 });
    put(root, box(2.4, 0.45, 1.7, 0.22, 0.02, 1.5), PL, 0, 0.22, 0); for (let i = 0; i < 3; i++) put(root, box(0.3, 0.1, 0.16, 0.04, 0.004), M(["#ff7434", "#f2ead6", "#f2ead6"][i]), -0.55 + i * 0.55, 0.47, 0.72);
    put(root, pill(0.2, 1.7), PL, 0, 1.5, -0.1); const head = new T.Group(); root.add(head); head.position.set(0, 3.55, 0);
    put(head, pill(0.62, 0.7), PL, 0, 0, -0.65, Math.PI / 2);
    put(head, clay(new T.TorusGeometry(1.72, 0.07, 14, 90), 0.006, 4), MET, 0, 0, 0.12);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; put(head, tube([[Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.42], [Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0.3], [Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0.12]], 0.025, 0.002, 12, 8), MET); }
    const BL = new T.MeshPhysicalMaterial({ color: "#8fd0de", transparent: true, opacity: 0.92, roughness: 0.25, clearcoat: 1 });
    for (let i = 0; i < 3; i++) { const b = new T.Group(); head.add(b); b.rotation.z = (i / 3) * Math.PI * 2 + 0.4; const m = put(b, ball(0.55, 0.01), BL, 0, 1.12, 0.05); m.scale.set(0.95, 0.75, 0.12); m.rotation.y = 0.35; }
    put(head, cyl(0.86, 0.9, 0.26), CREAM, 0, 0, 0.32, Math.PI / 2);
    const e = eyes(head, { y: 0.08, z: 0.58, r: 0.3, gap: 1.02, skin: CREAM, brow: 1.2 }); return { root, face: [e] };
  },
  shibshib(K, p) { // plastic slipper standing on its heel
    const { T, M, put, clay, eyes, tube } = K, root = new T.Group(); p.add(root);
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.95, 0, 0.92, 1.3, 0.78, 2.0); sh.bezierCurveTo(0.7, 2.6, 1.0, 3.25, 0.55, 3.55); sh.bezierCurveTo(0.2, 3.78, -0.2, 3.78, -0.55, 3.55); sh.bezierCurveTo(-1.0, 3.25, -0.7, 2.6, -0.78, 2.0); sh.bezierCurveTo(-0.92, 1.3, -0.95, 0, 0, 0);
    const sole = (d, m, z, s = 1) => { const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 6, curveSegments: 50 }); g.translate(0, 0, -d / 2); const o = put(root, clay(g, 0.012, 2.5), m, 0, 0.08, z); o.scale.set(s, s, 1); return o; };
    const BLUE = M("#3f7fd6", { roughness: 0.42, clearcoat: 0.4 }); sole(0.18, M("#f3efe4", { roughness: 0.6 }), -0.2); sole(0.16, BLUE, 0.02, 0.97);
    for (let i = 0; i < 26; i++) put(root, K.ball(0.05, 0.002), M("#2f68b8"), (K.R() - 0.5) * 1.1, 0.5 + K.R() * 1.0, 0.17).scale.z = 0.4;
    const RED = M("#e0453a", { roughness: 0.4, clearcoat: 0.4 }), st = new T.Group(); root.add(st); // flip-flop V strap: from both sides of the waist down to the toe post
    const arm = (k) => put(st, tube([[k * 0.84, 2.0, 0.1], [k * 0.62, 1.72, 0.42], [k * 0.3, 1.2, 0.46], [k * 0.05, 0.78, 0.3]], 0.15, 0.008, 50, 4), RED); arm(-1); arm(1);
    for (const k of [-1, 1]) put(st, K.ball(0.16, 0.006), RED, k * 0.84, 2.0, 0.12).scale.z = 0.6; put(st, K.ball(0.2, 0.008), RED, 0, 0.74, 0.28).scale.set(1, 0.85, 0.7);
    root.userData.rx = -0.18;
    const e = eyes(root, { y: 2.95, z: 0.28, r: 0.27, gap: 1.03, skin: BLUE, brow: 1.22 }); return { root, face: [e] };
  },
  phone(K, p) { // old rotary phone; the dial sits where a mouth would be
    const { T, M, put, box, clay, eyes, tube, ball, cyl, pic } = K, root = new T.Group(); p.add(root);
    const G = M("#2e7357", { roughness: 0.38, clearcoat: 0.55 }), CREAM = M("#efe6cf", { roughness: 0.5 });
    const b = put(root, box(2.9, 1.5, 2.3, 0.45, 0.02, 1.4), G, 0, 0.78, 0); b.scale.set(1, 1, 1);
    put(root, box(2.5, 0.9, 1.8, 0.4, 0.015, 1.4), G, 0, 1.55, -0.15);
    const dialT = pic(512, 512, (c) => { c.translate(256, 256); c.fillStyle = "#efe6cf"; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.fill(); c.font = "bold 40px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; for (let i = 0; i < 10; i++) { const a = -2.2 + i * 0.43; c.fillStyle = "#3a2a22"; c.fillText(String((i + 1) % 10), Math.cos(a) * 160, Math.sin(a) * 160); } c.fillStyle = "#c9b98f"; c.beginPath(); c.arc(0, 0, 70, 0, 7); c.fill(); });
    const dial = new T.Group(); root.add(dial); dial.position.set(0, 0.86, 1.18); dial.rotation.x = -0.25;
    put(dial, cyl(0.78, 0.8, 0.1), [CREAM, M("#ffffff", { map: dialT, roughness: 0.5 }), CREAM], 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 10; i++) { const a = -2.2 + i * 0.43; put(dial, clay(new T.TorusGeometry(0.12, 0.03, 10, 24), 0.003, 6), M("#d8cfb4"), Math.cos(a) * 0.5, -Math.sin(a) * 0.5, 0.07); }
    const hs = new T.Group(); root.add(hs); hs.position.set(0, 2.25, -0.15);
    put(hs, tube([[-1.4, 0.15, 0], [-0.8, 0.42, 0], [0.8, 0.42, 0], [1.4, 0.15, 0]], 0.2, 0.01, 50, 3), G); for (const k of [-1, 1]) { put(hs, cyl(0.46, 0.4, 0.5), G, k * 1.42, 0.02, 0); put(hs, cyl(0.46, 0.46, 0.04), M("#24614a"), k * 1.42, -0.24, 0); }
    for (const k of [-1, 1]) put(root, box(0.35, 0.3, 0.6, 0.1, 0.006), CREAM, k * 1.15, 2.05, -0.15);
    const cord = []; for (let i = 0; i <= 90; i++) { const t = i / 90; cord.push([-1.6 - Math.sin(t * 3) * 0.3 + 0.12 * Math.cos(t * 70), 1.0 - t * 0.95 + 0.12 * Math.sin(t * 70), -0.6 + t * 0.4]); } put(root, tube(cord, 0.045, 0.004, 400, 6), M("#24614a"));
    const e = eyes(root, { y: 1.62, z: 1.0, r: 0.27, gap: 1.12, skin: G, brow: 1.22, rx: -0.15 }); return { root, face: [e] };
  },
  fanous(K, p) { // Ramadan lantern: brass frame, coloured glass, a candle glow inside
    const { T, M, put, clay, eyes, tube, ball, cyl } = K, root = new T.Group(); p.add(root);
    const BR = M("#b8862f", { metalness: 0.65, roughness: 0.35, clearcoat: 0.3 }), N = 6, R0 = 0.95;
    put(root, cyl(0.6, 0.78, 0.35), BR, 0, 0.18, 0); put(root, cyl(R0 + 0.08, 0.66, 0.4), BR, 0, 0.55, 0);
    const cols = ["#e5484d", "#2fa36b", "#f2c14e", "#3f7fd6", "#e5484d", "#2fa36b"];
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, w = 2 * R0 * Math.sin(Math.PI / N); const g = new T.Mesh(clay(new T.BoxGeometry(w * 0.92, 1.7, 0.04, 6, 12, 1), 0.006, 3), new T.MeshPhysicalMaterial({ color: cols[i], transparent: true, opacity: 0.72, roughness: 0.15, clearcoat: 1, emissive: cols[i], emissiveIntensity: 0.8 }));
      g.position.set(Math.sin(a) * R0 * Math.cos(Math.PI / N), 1.6, Math.cos(a) * R0 * Math.cos(Math.PI / N)); g.rotation.y = a; root.add(g);
      const c = (i / N) * Math.PI * 2 + Math.PI / N; put(root, cyl(0.06, 0.06, 1.8), BR, Math.sin(c) * R0, 1.6, Math.cos(c) * R0); }
    put(root, clay(new T.TorusGeometry(R0, 0.07, 10, N, Math.PI * 2), 0.004, 4), BR, 0, 0.75, 0, Math.PI / 2, 0, Math.PI / N);
    put(root, clay(new T.TorusGeometry(R0, 0.07, 10, N, Math.PI * 2), 0.004, 4), BR, 0, 2.47, 0, Math.PI / 2, 0, Math.PI / N);
    put(root, cyl(0.12, R0 + 0.1, 0.9, 0.012, 3), BR, 0, 2.95, 0); put(root, ball(0.16, 0.01), BR, 0, 3.45, 0);
    put(root, clay(new T.TorusGeometry(0.34, 0.06, 12, 40), 0.004, 5), BR, 0, 3.82, 0);
    put(root, cyl(0.16, 0.16, 0.6), M("#fff4d8"), 0, 1.1, 0); const fl = put(root, ball(0.12, 0.004), new T.MeshBasicMaterial({ color: "#ffd27a" }), 0, 1.5, 0); fl.scale.y = 1.8;
    const glow = new T.PointLight("#ffb347", 6, 6, 1.6); glow.position.set(0, 1.55, 0); root.add(glow);
    const e = eyes(root, { y: 1.8, z: 0.9, r: 0.28, gap: 1.06, skin: BR, brow: 1.25 }); return { root, face: [e] };
  },
  bread(K, p) { // round baladi bread standing on its edge, puffed, bran specks
    const { T, M, put, clay, eyes, pic } = K, root = new T.Group(); p.add(root);
    const crust = pic(1024, 1024, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 520); g.addColorStop(0, "#e2b178"); g.addColorStop(0.6, "#cf9257"); g.addColorStop(1, "#a96b38"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${90 + K.R() * 40},${50 + K.R() * 25},${20},${0.25 + K.R() * 0.4})`; c.save(); c.translate(K.R() * w, K.R() * h); c.rotate(K.R() * 6); c.fillRect(0, 0, 3 + K.R() * 7, 2 + K.R() * 3); c.restore(); }
      for (let i = 0; i < 22; i++) { c.fillStyle = "rgba(120,62,24,.35)"; c.beginPath(); c.ellipse(K.R() * w, K.R() * h, 20 + K.R() * 50, 12 + K.R() * 30, K.R() * 3, 0, 7); c.fill(); }
      for (let i = 0; i < 400; i++) { c.fillStyle = "rgba(245,235,215,.5)"; c.beginPath(); c.arc(K.R() * w, K.R() * h, 1 + K.R() * 2.5, 0, 7); c.fill(); } });
    const g = clay(new T.SphereGeometry(1.75, 90, 70), 0.05, 1.3); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const z = pp.getZ(i); pp.setZ(i, z * 0.26 * (1 + 0.15 * Math.sin(pp.getX(i) * 2.1) * Math.cos(pp.getY(i) * 1.7))); } g.computeVertexNormals();
    put(root, g, M("#ffffff", { map: crust, roughness: 0.78, bumpScale: 6 }), 0, 1.78, 0);
    const e = eyes(root, { y: 2.0, z: 0.48, r: 0.33, gap: 1.05, skin: M("#d29a5e", { roughness: 0.8 }), brow: 1.25 }); return { root, face: [e] };
  },
};

export default function (K) {
  const { T, M, put, box, sun, env, contact, pic } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  scene.environment = env("#fff6e8", "#f1dcc4", "#b99678", "#fffdf2", [140, 40, 70, 60]); scene.environmentIntensity = 0.8;
  sun(scene, "#fff0d6", 2.8, [-5, 9, 8], { size: 6, soft: 12, to: [0, 1.5, 0] }); scene.add(new T.HemisphereLight("#fff8ee", "#c9a88a", 0.75));
  const rim = new T.DirectionalLight("#ffd9b0", 1.2); rim.position.set(6, 5, -6); scene.add(rim);
  // studio: warm clay backdrop and floor
  const wall = pic(1024, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#f3dcc0"); g.addColorStop(1, "#e3b98f"); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.05 + K.R() * 0.06})`; c.beginPath(); c.arc(K.R() * w, K.R() * h, 30 + K.R() * 120, 0, 7); c.fill(); } });
  put(bg, box(70, 40, 0.5, 0.1, 0.05, 0.4), M("#ffffff", { map: wall }), 0, 14, -9);
  put(fg, box(60, 0.4, 80, 0.15, 0.02, 0.6), M("#e8c9a6", { roughness: 0.8 }), 0, -0.2, 0);
  const cam = new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots = {}, tan = Math.tan((26 / 2) * Math.PI / 180);
  const made = CAST.map((c) => { const holder = new T.Group(); fg.add(holder); const b = builders[c.id](K, holder); holder.visible = false; contact(holder, 4.2, 2.6, b.cx || 0, 0.01, 0.1, 0.45);
    const box3 = new T.Box3().setFromObject(b.root), s = box3.getSize(new T.Vector3()), m = box3.getCenter(new T.Vector3()); return { c, holder, b, s, m }; });
  for (const { c, holder, b, s, m } of made) for (const [pose] of POSES) {
    const d = Math.max(s.y / (0.62 * 2 * tan), s.x / (0.86 * 2 * tan * (K.W / K.H))) + s.z / 2, at = [m.x, m.y * 0.98, 0];
    shots[`${c.id}:${pose}`] = { blur: 6, cam: { fov: 26, p: [at[0], at[1] + d * 0.12, d], at },
      act(t) { for (const o of made) o.holder.visible = o.holder === holder; const q = BODY[pose]; b.root.rotation.set((q.rx || 0) + (b.root.userData.rx || 0), q.ry || 0, q.rz || 0); b.root.position.y = q.y || 0; b.root.scale.set(q.sx || 1, q.sy || 1, q.sx || 1); b.face.forEach((e) => e.set(FACE[pose])); } };
  }
  return { scene, fg, bg, camera: cam, shots };
}
export const ep = {};
