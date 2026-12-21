// Clay kit for «معجونين»: hand-pressed clay materials, the channel's eyes and brows, soft light, blurred background.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { T, RoundedBoxGeometry };
export const W = 1080, H = 1920;
export const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1.4); r.setSize(W, H); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }, sm = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), h = (a, b, c) => hash(X + a, Y + b, Z + c); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1; }
let gid = 0;
export function clay(g, amp = 0.012, f = 3) { const p = g.attributes.position, n = g.attributes.normal, o = ++gid * 3.7; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = amp * (noise(x * f + o, y * f, z * f) + 0.45 * noise(x * f * 2.7, y * f * 2.7 + o, z * f * 2.7)); p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d); } g.computeVertexNormals(); return g; }
let sd = 3; export const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
export const pic = (w, h, f, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
const bump = pic(1024, 1024, (b) => { b.fillStyle = "#808080"; b.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { const v = R() > 0.5 ? 255 : 0; b.fillStyle = `rgba(${v},${v},${v},.03)`; b.beginPath(); b.arc(R() * 1024, R() * 1024, 1 + R() * 9, 0, 7); b.fill(); }
  for (let i = 0; i < 26; i++) { b.save(); b.translate(R() * 1024, R() * 1024); b.rotate(R() * 6); b.scale(1, 1.5); b.beginPath(); b.arc(0, 0, 46, 0, 7); b.clip(); for (let k = 3; k < 60; k += 6) { b.strokeStyle = "rgba(40,40,40,.28)"; b.lineWidth = 2; b.beginPath(); b.arc(6, 14, k, 0, 7); b.stroke(); } b.restore(); } }, false);
export const M = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.66, bumpMap: bump, bumpScale: 4, clearcoat: 0.1, clearcoatRoughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, ...o });
export const WHITE = M("#efe9dd", { roughness: 0.35, bumpScale: 0.4 }), PUP = M("#2a1712", { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15, bumpScale: 0.2 }), BROW = M("#3a2218");
export const put = (parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
export const box = (w, h, d, rad = 0.08, amp = 0.012, f = 2.5, seg = 10) => clay(new RoundedBoxGeometry(w, h, d, seg, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), amp, f);
/** soft square cushion */
export const pillow = (w, h, d, n = 4.5, amp = 0.035, f = 1.6) => { const g = new T.SphereGeometry(1, 150, 110), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, y), a = Math.atan2(y, x), c = Math.cos(a), s = Math.sin(a), b = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n) * (1 - 0.05 * Math.cos(2 * a) ** 2), e = Math.sin((Math.min(1, q) * Math.PI) / 2); p.setXYZ(i, (w / 2) * e * b * c, (h / 2) * e * b * s, (d / 2) * Math.sign(z) * Math.abs(z) ** 0.85); } g.computeVertexNormals(); return clay(g, amp, f); };
export const ball = (q, amp = 0.012, f = 3) => clay(new T.SphereGeometry(q, 64, 48), amp, f);
export const cyl = (a, b, h, amp = 0.01, f = 3, open = false) => clay(new T.CylinderGeometry(a, b, h, 56, 8, open), amp, f);
export const pill = (q, len, amp = 0.01, f = 4) => clay(new T.CapsuleGeometry(q, len, 14, 36), amp, f);
export const tube = (pts, q, amp = 0.008, seg = 80, f = 4) => clay(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))), seg, q, 24), amp, f);
/** The channel's eyes: white balls, dark pupils, clay lids in the skin colour, brown brows. */
export function eyes(parent, { x = 0, y = 0, z = 0, r: q = 0.3, gap = 1.02, skin, ry = 0, rx = 0, brow = 1.25, bw = 1 } = {}) {
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); parent.add(g);
  const L = [-1, 1].map((k) => {
    const e = new T.Group(); e.position.set(k * q * gap, 0, 0); g.add(e); put(e, ball(q, q * 0.012, 5 / q / 3), WHITE);
    const look = new T.Group(); e.add(look); const p = put(look, new T.SphereGeometry(q * 0.48, 40, 30), PUP, 0, 0, q * 0.87); p.scale.z = 0.36;
    const h = put(look, new T.SphereGeometry(q * 0.11, 20, 16), new T.MeshBasicMaterial({ color: "#fff" }), -q * 0.15, q * 0.185, q * 1.03); h.castShadow = false; h.scale.z = 0.4;
    const lid = () => { const m = skin.clone(); m.side = T.DoubleSide; return put(e, clay(new T.SphereGeometry(q * 1.08, 60, 40, 0, Math.PI * 2, 0, Math.PI / 2), q * 0.014, 1.6 / q), m); };
    const b = new T.Group(); b.position.set(k * q * gap * 1.08, q * brow, q * 0.55); g.add(b);
    const s = q * bw, pts = [[-0.72, -0.09, 0], [-0.24, 0.12, 0.09], [0.3, 0.135, 0.09], [0.75, -0.06, 0]].map((v) => v.map((n) => n * s));
    put(b, tube(pts, s * 0.185, s * 0.018, 40, 2.2 / s), BROW); [pts[0], pts[3]].forEach((v) => put(b, new T.SphereGeometry(s * 0.188, 20, 16), BROW, ...v));
    return { look, h, up: lid(), lo: lid(), b, k, by: b.position.y };
  });
  /** lx, ly look -1..1; lid 0 open..1 shut; low lower lid; brow up/down; sad raises the inner ends, angry lowers them */
  g.set = ({ lx = 0, ly = 0, lid = 0.12, low = 0, brow: up = 0, sad = 0, angry = 0, tilt = 0 } = {}) => L.forEach((e) => {
    e.look.rotation.set(-ly * 0.62, lx * 0.62, 0); e.up.rotation.x = -1.15 + Math.min(1, lid) * 1.72; const lw = Math.max(low, (lid - 0.62) * 2.1); e.h.visible = lid < 0.75; e.lo.rotation.x = Math.PI + 1.2 - lw * 0.95; e.lo.visible = lw > 0.02;
    e.b.position.y = e.by + q * (up * 0.42 + (e.k > 0 ? tilt * 0.35 : 0)); e.b.rotation.z = e.k * (angry * 0.42 - sad * 0.42); });
  g.set(); return g;
}
/** natural blinking: 0..1 lid to add at time t */
export const blink = (t, s = 0) => { let v = 0; for (let k = 0, at = 0.9 + s * 0.7; k < 30 && at < t + 1; k++, at += 1.9 + 1.7 * hash(k, s, 3)) { const d = Math.abs(t - at); if (d < 0.13) v = Math.max(v, 1 - d / 0.13); } return v; };
export const ease = (t, a, b) => sm(Math.max(0, Math.min(1, (t - a) / (b - a))));
/** talking body: hops and squashes with the voice */
export const talk = (o, v, t, { hop = 0.05, sway = 0.03, base = [1, 1, 1] } = {}) => { const k = v * (0.6 + 0.4 * Math.sin(t * 17)); o.scale.set(base[0] * (1 - k * 0.035), base[1] * (1 + k * 0.06), base[2] * (1 - k * 0.035)); o.rotation.z = (o.userData.rz || 0) + Math.sin(t * 5.3) * sway * v; o.position.y = (o.userData.y || 0) + k * hop; };
const pm = new T.PMREMGenerator(r);
export const env = (a, c, d, spot = "#fffbe8", at = [150, 60, 46, 62]) => pm.fromEquirectangular(Object.assign(pic(512, 256, (x) => { const l = x.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, a); l.addColorStop(0.5, c); l.addColorStop(1, d); x.fillStyle = l; x.fillRect(0, 0, 512, 256); x.fillStyle = spot; x.filter = "blur(6px)"; x.fillRect(...at); }), { mapping: T.EquirectangularReflectionMapping })).texture;
export const sun = (s, color, k, p, o = {}) => { const l = new T.DirectionalLight(color, k); l.position.set(...p); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = o.soft ?? 8; l.shadow.blurSamples = 25; const q = o.size ?? 6; Object.assign(l.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 0.1, far: 40 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; s.add(l); if (o.to) { l.target.position.set(...o.to); s.add(l.target); } return l; };
/** soft dark patch under things that stand on the floor */
export const contact = (parent, w, d, x, y, z, a = 0.7) => { const t = pic(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, `rgba(25,14,8,${a})`); g.addColorStop(1, "rgba(25,14,8,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }); const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; };

// one finished frame: blurred background, sharp foreground, light grain and vignette
const out = document.createElement("canvas"); out.width = W; out.height = H; document.body.append(out); const o = out.getContext("2d");
const grain = [0, 1, 2].map(() => { const c = document.createElement("canvas"); c.width = W / 2; c.height = H / 2; const x = c.getContext("2d"), d = x.createImageData(W / 2, H / 2); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 13; } x.putImageData(d, 0, 0); return c; });
const vig = o.createRadialGradient(W / 2, H * 0.48, W * 0.55, W / 2, H * 0.5, H * 0.72); vig.addColorStop(0, "rgba(20,8,4,0)"); vig.addColorStop(1, "rgba(20,8,4,.5)");
export function frame(ep, id, t, v, n) {
  const s = ep.shots[id], c = ep.camera, m = s.cam, k = m.to ? ease(t, 0, m.dur || 5) : 0, l = (a, b) => a.map((q, i) => q + ((b || a)[i] - q) * k);
  s.act(t, v, n); c.fov = m.fov ?? 26; c.position.set(...l(m.p, m.to?.p)); c.lookAt(...l(m.at, m.to?.at)); c.updateProjectionMatrix();
  const F = ep.fg, B = ep.bg; o.globalCompositeOperation = "source-over"; o.filter = "none";
  B.visible = true; F.visible = false; r.render(ep.scene, c); o.filter = `blur(${s.blur ?? 5}px)`; o.drawImage(r.domElement, -10, -18, W + 20, H + 36); o.filter = "none";
  F.visible = true; B.visible = false; r.render(ep.scene, c); o.drawImage(r.domElement, 0, 0, W, H);
  s.over?.(o, t, v); o.fillStyle = vig; o.fillRect(0, 0, W, H); o.globalCompositeOperation = "overlay"; o.drawImage(grain[n % 3], 0, 0, W, H); o.globalCompositeOperation = "source-over";
  return out.toDataURL("image/jpeg", 0.95);
}
