// Episode 8 «فردة شراب»: two single socks on a rooftop washing line, then rolled together in a drawer.
export default function (K) {
  const { T, M, put, box, ball, cyl, pill, tube, eyes, blink, talk, ease, pic, clay, sun, env, r } = K;
  const scene = new T.Scene(), fg = new T.Group(), bg = new T.Group(); scene.add(fg, bg);
  scene.environment = env("#bcd3e6", "#e9cf9f", "#a8764c"); scene.environmentIntensity = 0.7;
  sun(scene, "#ffd9a0", 3, [-6, 8, 9], { size: 9 }); scene.add(new T.HemisphereLight("#dcecff", "#c08a5a", 0.7));
  const roof = [new T.Group(), new T.Group()], draw = [new T.Group(), new T.Group()]; fg.add(roof[0], draw[0]); bg.add(roof[1], draw[1]);
  // sock: a tube that bends at the heel and closes at the toe
  const TEAL = "#1f7f7b", ORG = "#e2672b", CRM = "#f0dcb4", BLK = "#4a4450";
  const stripes = pic(1024, 64, (c) => { const cols = [ORG, CRM, TEAL, CRM]; for (let i = 0; i < 16; i++) { c.fillStyle = cols[i % 4]; c.fillRect(i * 64, 0, 65, 64); } c.fillStyle = TEAL; c.fillRect(900, 0, 124, 64); });
  const plain = pic(1024, 64, (c) => { c.fillStyle = BLK; c.fillRect(0, 0, 1024, 64); c.fillStyle = "#5f5866"; c.fillRect(905, 0, 119, 64); });
  function sock(tex, skin, side, len) {
    const g = new T.Group(), curve = new T.CatmullRomCurve3([[0, 0, 0], [0, -0.7, 0.02], [0, -1.5 * len, 0], [0.06 * side, -2.05 * len, 0.03], [0.42 * side, -2.42 * len, 0.05], [0.95 * side, -2.5 * len, 0.06], [1.5 * side, -2.48 * len, 0.06]].map((v) => new T.Vector3(...v)));
    const S = 140, N = 48, geo = new T.TubeGeometry(curve, S, 0.62, N), p = geo.attributes.position, c = new T.Vector3();
    for (let i = 0; i <= S; i++) { const u = i / S; curve.getPointAt(u, c); let k = 1 + 0.05 * Math.sin(u * 9) + 0.14 * Math.exp(-(((u - 0.68) / 0.09) ** 2)) - 0.12 * u; if (u > 0.86) k *= Math.sqrt(Math.max(0.0004, 1 - ((u - 0.86) / 0.14) ** 2)); for (let j = 0; j <= N; j++) { const n = i * (N + 1) + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k * 0.74); } }
    put(g, clay(geo, 0.03, 2.4), M("#ffffff", { map: tex, roughness: 0.85, sheen: 0.8 }));
    const cuff = M(skin, { roughness: 0.85 }); const cu = put(g, clay(new T.TorusGeometry(0.6, 0.13, 20, 70), 0.02, 5), cuff, 0, 0.02, 0, Math.PI / 2); cu.scale.set(1, 0.76, 1.5);
    put(g, new T.CircleGeometry(0.56, 40), new T.MeshBasicMaterial({ color: "#1c1010" }), 0, 0.03, 0, -Math.PI / 2).scale.set(1, 0.76, 1);
    return g;
  }
  const A = new T.Group(), B = new T.Group(); roof[0].add(A, B); A.position.x = -1.02; B.position.x = 1.02;
  A.add(sock(stripes, ORG, -1, 1)); B.add(sock(plain, BLK, 1, 1.06));
  const ea = eyes(A, { y: -0.92, z: 0.42, r: 0.36, skin: M(ORG, { roughness: 0.85 }), brow: 1.3 }), eb = eyes(B, { y: -1.0, z: 0.42, r: 0.34, skin: M(BLK, { roughness: 0.85 }), brow: 1.24, bw: 0.98 });
  // a small darn on the old sock
  const patch = put(B, box(0.42, 0.36, 0.07, 0.05, 0.012, 5), M("#8c5a3c"), 0.62, -2.52, 0.47, -0.05, 0.1, 0.12); [-0.11, 0, 0.11].forEach((x) => put(patch, pill(0.013, 0.1, 0), M(CRM), x, 0.18, 0.03));
  // rope and wooden pegs
  put(roof[0], tube([[-7, 0.62, 0], [-3, 0.27, 0], [0, 0.16, 0], [3, 0.27, 0], [7, 0.62, 0]], 0.045, 0.006, 160, 9), M("#d9c39a"));
  const wood = M("#c08a4e"), PG = []; [[A, -0.3], [A, 0.3], [B, -0.3], [B, 0.3]].forEach(([q, x]) => { const g = new T.Group(); g.position.set(x, 0.14, 0.66); g.userData.p = g.position.clone(); PG.push(g); q.add(g); [-1, 1].forEach((k) => put(g, box(0.09, 0.6, 0.1, 0.035, 0.006, 6), wood, k * 0.05, 0, 0, 0, 0, k * 0.07)); put(g, cyl(0.035, 0.035, 0.2, 0.002), M("#8d8d92", { metalness: 0.5, roughness: 0.4 }), 0, 0.05, 0.03, 0, 0, Math.PI / 2); });
  // other washing further along
  put(roof[1], box(2.1, 2.9, 0.12, 0.05, 0.05, 1.1), M("#e7ddc6"), -4.5, -1.2, -1.4, 0, 0.12, 0.02); put(roof[1], box(1.9, 2.3, 0.12, 0.05, 0.05, 1.2), M("#c9584a"), 4.3, -0.9, -1.6, 0, -0.1, -0.02);
  // sky, city, dishes, water tank
  const sky = pic(16, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#5fa6c9"); g.addColorStop(0.55, "#bfdcd8"); g.addColorStop(1, "#f7d9a4"); c.fillStyle = g; c.fillRect(0, 0, 16, 512); });
  put(roof[1], new T.PlaneGeometry(60, 40), new T.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, 2, -22).castShadow = false;
  const cloud = M("#fff6e6", { roughness: 0.9 }); [[-4, 5.2, 1.1], [4.4, 6.6, 1.3], [1, 3.6, 0.7]].forEach(([x, y, q]) => [[0, 0, 1], [1, 0.1, 0.8], [-1, 0, 0.75], [0.4, 0.5, 0.8]].forEach(([a, b, k]) => put(roof[1], ball(q * k, 0.05, 1), cloud, x + a * q, y + b * q, -18)));
  const wall = ["#d8b98a", "#c99a6c", "#e3cba2", "#b98560", "#d2a77c"]; let rs = 11; const R = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 15; i++) { const w = 1.6 + R() * 1.6, h = 4 + R() * 4.2, x = -9 + i * 1.3, z = -9 - (i % 3) * 2.4; put(roof[1], box(w, h, 1.6, 0.08, 0.05, 0.9, 5), M(wall[i % 5]), x, -7.2 + h / 2, z);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) if (R() > 0.25) put(roof[1], box(0.36, 0.5, 0.1, 0.04, 0.01, 4, 3), M(R() > 0.7 ? "#f3c25c" : "#4b5a5c"), x + (a - 0.5) * w * 0.48, -7.6 + h - b * 1.05, z + 0.84);
    if (i % 2) { const d = put(roof[1], clay(new T.SphereGeometry(0.5, 30, 20, 0, 6.3, 0, 0.9), 0.01, 3), M("#e9e4d8", { side: T.DoubleSide }), x, -6.75 + h, z + 0.2, -1.9, 0.5, 0); put(roof[1], cyl(0.05, 0.05, 0.6), M("#77706a"), x, -7 + h, z); } }
  put(roof[1], box(16, 1.6, 0.5, 0.1, 0.06, 0.8), M("#cda479"), 0, -5.1, -3.4); put(roof[1], box(16.4, 0.26, 0.8, 0.08, 0.04, 1.2), M("#e6cfa6"), 0, -4.25, -3.4);
  [[-2.6, "#b65a35"], [2.9, "#b65a35"]].forEach(([x, c]) => { put(roof[1], cyl(0.5, 0.36, 0.75), M(c), x, -3.75, -3.3); for (let i = 0; i < 9; i++) put(roof[1], pill(0.09, 0.6, 0.02), M(i % 2 ? "#4f8a4a" : "#6aa155"), x + Math.sin(i * 2.4) * 0.26, -3 + (i % 3) * 0.12, -3.3 + Math.cos(i * 2.4) * 0.2, Math.cos(i * 2.4) * 0.6, 0, -Math.sin(i * 2.4) * 0.7); });
  // the drawer: both rolled into one ball
  const D = new T.Group(); draw[0].add(D); D.position.set(0, 0.25, 0);
  const half = pic(512, 512, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = [ORG, CRM, TEAL, CRM][i % 4]; c.fillRect(0, i * 32, 512, 33); } });
  const S1 = put(D, ball(1.02, 0.05, 1.6), M("#ffffff", { map: half, roughness: 0.85 }), -0.62, 0, 0); S1.scale.set(0.95, 0.94, 0.9); S1.rotation.z = 0.5;
  const S2 = put(D, ball(1.06, 0.05, 1.6), M(BLK, { roughness: 0.85 }), 0.62, 0.03, 0.02); S2.scale.set(0.97, 0.96, 0.9);
  const wrap = put(D, clay(new T.TorusGeometry(0.9, 0.17, 20, 80), 0.025, 4), M(ORG, { roughness: 0.85 }), 0.02, 0, 0, 0, Math.PI / 2, 0); wrap.scale.set(0.92, 1.02, 1.3);
  const da = eyes(D, { x: -0.76, y: 0.16, z: 0.8, r: 0.3, skin: M(ORG, { roughness: 0.85 }), ry: -0.12 }), db = eyes(D, { x: 0.8, y: 0.18, z: 0.82, r: 0.29, skin: M(BLK, { roughness: 0.85 }), ry: 0.12, bw: 0.98 });
  const oak = M("#a8693a"), oak2 = M("#8b5229"); put(draw[0], box(8, 0.3, 6, 0.08, 0.03, 1), oak2, 0, -0.92, 0); put(draw[0], box(8, 1.25, 0.4, 0.1, 0.03, 1), oak, 0, -1.35, 2.3); put(draw[0], box(8.4, 7, 0.3, 0.1, 0.03, 1), oak2, 0, -5.6, 2.2); put(draw[0], cyl(0.26, 0.3, 0.4), M("#e8c56b"), 0, -1.35, 2.62, Math.PI / 2);
  put(draw[1], box(9, 7, 0.4, 0.1, 0.05, 0.8), oak2, 0, 2.4, -3); [[-2.6, "#7d9bb5"], [2.7, "#c9584a"], [-1.6, "#e7ddc6"], [1.3, "#5b8f6a"]].forEach(([x, c], i) => { const q = put(draw[1], ball(0.78, 0.05, 2), M(c, { roughness: 0.85 }), x, -0.1 + (i > 1 ? 0.1 : 0), -1.5 - (i > 1 ? 0.6 : 0)); q.scale.y = 0.85; });
  const on = (roofOn) => { roof.forEach((g) => (g.visible = roofOn)); draw.forEach((g) => (g.visible = !roofOn)); };
  const sway = (g, t, v, s) => { g.rotation.z = Math.sin(t * 1.5 + s) * 0.035 + v * Math.sin(t * 19) * 0.045; g.rotation.x = Math.sin(t * 1.1 + s * 2) * 0.03; g.scale.set(1 - v * 0.03, 1 + v * 0.05, 1); };
  // fx(t, a, b) moves them after the sway: wind, a peg that pops, stretching
  const line = (fa, fb, fx) => (t, v) => { on(true); const a = v.striped || 0, b = v.black || 0; A.position.set(-1.02, 0, 0); B.position.set(1.02, 0, 0); PG.forEach((g) => { g.visible = true; g.position.copy(g.userData.p); g.rotation.set(0, 0, 0); }); sway(A, t, a, 0); sway(B, t, b, 1.7); fx?.(t, a, b); const pa = fa(t, a), pb = fb(t, b); ea.set({ ...pa, lid: Math.max(pa.lid ?? 0.08, blink(t, 1)), brow: (pa.brow || 0) + a * 0.35 }); eb.set({ ...pb, lid: Math.max(pb.lid ?? 0.42, blink(t, 4)), brow: (pb.brow || 0) + b * 0.25 }); };
  const two = { p: [0, -1.1, 15.4], at: [0, -1.35, 0], to: { p: [0, -1.1, 14.6], at: [0, -1.35, 0] } }, L = { p: [-1.5, -0.9, 9.6], at: [-1.15, -1.25, 0], to: { p: [-1.4, -0.9, 9], at: [-1.15, -1.25, 0] } }, Rr = { p: [1.6, -0.9, 9.8], at: [1.2, -1.35, 0], to: { p: [1.5, -0.9, 9.2], at: [1.2, -1.35, 0] } };
  // B hangs from one peg: turn it round that peg
  const hang = (g, th, px, py) => { g.rotation.z += th; const c = Math.cos(g.rotation.z), s = Math.sin(g.rotation.z); g.position.x += px - (px * c - py * s); g.position.y += py - (px * s + py * c); };
  const gust = (t) => { const d = t - (ep.gust ?? 0.5); return d > 0 ? Math.min(1, d * 6) * Math.exp(-0.45 * d) : 0; }, pop = () => ep.pop ?? 3.2;
  const wind = (t) => { const w = gust(t); for (const [g, s] of [[A, 0], [B, 1.3]]) { g.rotation.z += w * (0.07 + 0.05 * Math.sin(t * 9 + s)); g.rotation.x += w * 0.16; } return w; };
  const gasp = (t) => { const d = t - (ep.gasp ?? 6.7); if (d > 0) { const j = Math.exp(-5 * d) * Math.abs(Math.sin(d * 13)); A.position.y += j * 0.3; A.scale.y *= 1 + j * 0.06; } };
  return { scene, fg, bg, camera: new T.PerspectiveCamera(26, K.W / K.H, 0.1, 100), shots: {
    1: { cam: L, act: line((t) => ({ lx: Math.sin(t * 2.6) * 0.9, ly: -0.1, brow: 0.5, sad: 0.5, lid: 0 }), () => ({ lx: 0 })) },
    2: { cam: two, act: line((t) => ({ lx: 0.9, sad: 0.4, lid: 0.02 }), (t) => ({ lx: -0.7 * ease(t, 0.3, 0.7), lid: 0.5 })) },
    3: { cam: two, act: line((t) => ({ lx: 0.8, brow: 0.8, lid: 0, sad: 0.6 }), (t) => ({ lx: t < 1.2 ? -0.7 : 0.1, ly: t < 1.2 ? 0 : 0.6, lid: 0.45 })) },
    4: { cam: L, act: line((t) => ({ lx: t < 2 ? 0 : 0.8, ly: t < 2 ? -0.4 : 0, brow: 0.7, sad: 0.9, lid: 0 }), () => ({ lx: -0.6 })) },
    5: { cam: Rr, act: line(() => ({ lx: 0.9, sad: 0.4 }), (t) => ({ lx: t < 1.9 ? -0.8 : 0.2, ly: t < 1.9 ? 0 : -0.5, lid: 0.55, sad: 0.5 })) },
    6: { cam: two, act: line((t) => ({ lx: 0.9, brow: 0.5, lid: 0 }), (t) => ({ lx: -0.9, ly: t > 2 ? -0.4 : 0, lid: 0.2, angry: 0.5, tilt: 0.6 })) },
    7: { cam: L, act: line((t) => ({ lx: t < 1.6 ? 0.9 : 0, lid: 0.45, tilt: 0.9, low: 0.3 }), () => ({ lx: -0.8, lid: 0.15 })) },
    9: { cam: two, act: line((t) => { const g = ep.gasp ?? 6.7; return t < g - 0.1 ? { lx: 0.9, lid: Math.max(0, 0.12 - t * 0.03), brow: Math.min(0.8, t * 0.15), sad: 0.4 } : { lx: 0.3, ly: 0.2, lid: 0, brow: 1, sad: 0.8 }; }, (t) => (t < 2.2 ? { lx: 0.3, ly: 0.55, lid: 0.35 } : t < 4.3 ? { lx: -0.85, lid: 0.3, brow: 0.4 } : { lx: -0.5, ly: -0.5, lid: 0.5, sad: 0.7 }), (t) => gasp(t)) },
    10: { cam: { p: [0, -1.0, 16.4], at: [0, -1.4, 0], to: { p: [0, -1.0, 15.2], at: [0, -1.4, 0] } }, act: line((t) => { const w = gust(t), q = pop(); return t < q ? { lx: 0.9, ly: w > 0.2 ? 0.4 : 0, lid: w > 0.2 ? 0 : 0.1, brow: w > 0.2 ? 0.9 : 0.2, sad: 0.3 } : t < q + 1.3 ? { lx: 0.9, ly: 0.1, lid: 0, brow: 0.7, angry: 0.45 } : { lx: 0.8, lid: 0.3, low: 0.4, brow: 0.3 }; }, (t) => { const w = gust(t), q = pop(); return t < q ? { lx: w > 0.2 ? -0.4 : -0.6, ly: w > 0.2 ? 0.75 : 0, lid: w > 0.2 ? 0 : 0.4, brow: w > 0.2 ? 1 : 0 } : t < q + 1.3 ? { lx: -0.9, ly: 0.1, lid: 0, brow: 1 } : { lx: -0.8, lid: 0.35, low: 0.35, brow: 0.3 }; }, (t) => {
      wind(t); const q = pop(), d = t - q, g = PG[3], w = gust(t);
      if (d < 0) { const k = ease(t, (ep.gust ?? 0.5) + 0.3, q); g.position.y += 0.3 * k; g.rotation.z = Math.sin(t * 31) * 0.12 * k * w; }
      else { g.position.x += 2.6 * d; g.position.y += 0.3 + 3.2 * d - 5.5 * d * d; g.rotation.z = 9 * d; g.visible = d < 1.3; const th = -0.27 * (1 - Math.exp(-2.4 * d) * Math.cos(5.2 * d)); hang(B, th, -0.3, 0.14); A.rotation.z += 0.13 * ease(t, q + 0.25, q + 0.8); } }) },
    11: { cam: two, act: line((t) => { const s = ep.stretch ?? 2.4; return t < s ? { lx: 0.9, lid: 0.15, sad: 0.5, brow: 0.2 } : t < s + 1.3 ? { lx: 0.4, ly: 0.3, lid: 0.6, brow: 1, angry: 0.3 } : { lx: 0.9, lid: 0.25, low: 0.45, brow: 0.4 }; }, (t) => { const s = ep.stretch ?? 2.4; return t < s ? { lx: -0.8, lid: 0.45, tilt: 0.6 } : { lx: -0.7, ly: -0.55, lid: 0.15, brow: 0.6 }; }, (t) => { const k = ease(t, ep.stretch ?? 2.4, (ep.stretch ?? 2.4) + 1.2), j = Math.sin(t * 30) * 0.012 * (k > 0 && k < 1 ? 1 : 0); A.scale.y *= 1 + 0.2 * k + j; A.scale.x *= 1 - 0.07 * k; A.scale.z *= 1 - 0.07 * k; }) },
    8: { blur: 7, cam: { p: [0, 2.9, 15], at: [0, -0.35, 0], to: { p: [0, 2.7, 14], at: [0, -0.3, 0] } }, act: (t, v) => { on(false); const b = v.black || 0; D.scale.set(1 - b * 0.02, 1 + b * 0.05, 1); D.rotation.z = Math.sin(t * 2) * 0.015; da.set({ lx: 0.6, ly: 0.05, low: 0.55, lid: Math.max(0.25, blink(t, 2)), brow: 0.4 }); db.set({ lx: t < 1.2 ? -0.7 : 0, ly: 0.05, lid: Math.max(0.4, blink(t, 5)), brow: b * 0.3, tilt: 0.5 }); } },
  } };
}
export const ep = {};
