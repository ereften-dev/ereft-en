// Cinema version of the clay kit (episodes 16 and later): moving camera with keys, real depth of field with focus pulls, glow, colour grade,
// and posed acting. Characters still move 12 pictures a second like stop motion; the camera moves 24 a second.
import * as K from "./kit.js";
export * from "./kit.js";
const { T, r, W, H, ease, blink, noise, put, M, pic } = K;
r.setPixelRatio(1); r.setSize(W, H);
const SS = 1.25, RW = Math.round(W * SS), RH = Math.round(H * SS), HF = T.HalfFloatType, BW = W / 4, BH = H / 4;
const A = new T.WebGLRenderTarget(RW, RH, { type: HF, samples: 4, depthTexture: new T.DepthTexture(RW, RH, T.UnsignedIntType) });
const B = new T.WebGLRenderTarget(W, H, { type: HF }), G1 = new T.WebGLRenderTarget(BW, BH, { type: HF }), G2 = new T.WebGLRenderTarget(BW, BH, { type: HF });
const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
const VS = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
const mat = (uniforms, fragmentShader, tone = false) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: tone });
const dof = mat({ c: { value: A.texture }, d: { value: A.depthTexture }, near: { value: 0.1 }, far: { value: 100 }, focus: { value: 10 }, ap: { value: 0.8 } }, `
  uniform sampler2D c,d;uniform float near,far,focus,ap;varying vec2 u;const float MX=22.;
  float lin(vec2 p){float z=texture2D(d,p).x;return near*far/(far-z*(far-near));}
  float coc(float z){return clamp(ap*60.*abs(z-focus)/z-.6,0.,MX);}
  void main(){vec3 col=min(texture2D(c,u).rgb,vec3(6.));float cz=lin(u),cs=coc(cz),tot=1.,rad=.9,an=0.;
    for(int i=0;i<130;i++){if(rad>MX)break;vec2 p=u+vec2(cos(an),sin(an))*rad/vec2(${W}.,${H}.);vec3 s=min(texture2D(c,p).rgb,vec3(6.));float sz=lin(p),ss=coc(sz);if(sz>cz)ss=min(ss,cs*2.);
      col+=mix(col/tot,s,smoothstep(rad-.6,rad+.6,ss));tot+=1.;an+=2.39996;rad+=2./rad;}
    gl_FragColor=vec4(col/tot,1.);}`);
const bright = mat({ c: { value: B.texture }, th: { value: 1 } }, "uniform sampler2D c;uniform float th;varying vec2 u;void main(){vec3 s=texture2D(c,u).rgb;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(th,th*2.2,l),1.);}");
const blur = mat({ c: { value: null }, dir: { value: new T.Vector2() } }, "uniform sampler2D c;uniform vec2 dir;varying vec2 u;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float g=exp(-float(i*i)/32.);s+=texture2D(c,u+dir*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}");
const last = mat({ c: { value: B.texture }, g: { value: G1.texture }, glow: { value: 0.5 }, sh: { value: new T.Color() }, hi: { value: new T.Color() }, con: { value: 1 }, sat: { value: 1 }, vig: { value: 0.5 }, n: { value: 0 }, fade: { value: 1 } }, `
  uniform sampler2D c,g;uniform float glow,con,sat,vig,n,fade;uniform vec3 sh,hi;varying vec2 u;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){gl_FragColor=vec4(texture2D(c,u).rgb+texture2D(g,u).rgb*glow,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 s=gl_FragColor.rgb;float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,sat);s=(s-.5)*con+.5;s+=sh*(1.-smoothstep(0.,.55,l))+hi*smoothstep(.4,1.,l);
    vec2 q=(u-vec2(.5,.52))*vec2(.8,1.);s*=1.-vig*smoothstep(.28,.72,length(q));s+=(h(gl_FragCoord.xy*.5+n*17.)-.5)*.045;gl_FragColor=vec4(clamp(s,0.,1.)*fade,1.);}`, true);
const pass = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(qs, qc); };

const lerp = (a, b, k) => a + (b - a) * k, v3 = (a, b, k) => a.map((q, i) => lerp(q, b[i], k));
/** Camera keys: cam([time, position, look-at, { fov, roll, f (focus point), ap (blur strength), cut }], ..., { hand, shake: [from, to, size], lin }) */
export function cam(...ks) {
  const o = Array.isArray(ks.at(-1)) ? {} : ks.pop(); let q = { fov: 26, roll: 0, ap: 0.8 };
  const L = ks.map(([t, p, at, x = {}]) => { q = { ...q, f: at, ...x }; return { t, p, at, ...q }; });
  return (t) => {
    let i = 0; while (i < L.length - 1 && t >= L[i + 1].t) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)];
    const u = b === a ? 0 : (t - a.t) / (b.t - a.t), k = o.lin ? Math.max(0, Math.min(1, u)) : ease(u, 0, 1), c = { p: v3(a.p, b.p, k), at: v3(a.at, b.at, k), f: v3(a.f, b.f, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), ap: lerp(a.ap, b.ap, k) };
    const d = Math.hypot(...c.p.map((n, j) => n - c.at[j])), h = (o.hand ?? 0.35) * d * 0.0045 * (c.fov / 26);
    c.at = c.at.map((n, j) => n + h * noise(t * 0.9 + j * 9.1, j * 3.3, 1.7)); c.p = c.p.map((n, j) => n + h * 0.6 * noise(t * 0.7 + j * 5.7, 4.1, j * 2.9));
    if (o.shake) { const [f, e, s] = o.shake, w = (t > f && t < e ? 1 : 0) * (o.decay ? Math.exp(-o.decay * (t - f)) : 1); c.at = c.at.map((n, j) => n + w * s * d * 0.012 * noise(t * 13 + j * 7, j, 0.4)); c.roll += w * s * 0.012 * noise(t * 11, 8, 2); }
    return c;
  };
}
/** Poses over time: keys([time, pose], ...). A pose keeps what the one before it had; s = seconds to get there. Big looks to the side blink on the way. */
export function keys(...L) {
  let q = {}; const P = L.map(([t, p]) => { q = { ...q, s: 0.2, ...p }; return [t, q]; });
  return (t) => { let i = 0; while (i < P.length - 1 && t >= P[i + 1][0]) i++; const [t0, b] = P[i], a = i ? P[i - 1][1] : b, k = ease(t, t0, t0 + b.s), out = {}; if (k >= 1 || !i) return { ...b };
    for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) out[n] = lerp(a[n] ?? (n === "lid" ? 0.12 : 0), b[n] ?? (n === "lid" ? 0.12 : 0), k);
    if (Math.abs((a.lx || 0) - (b.lx || 0)) > 0.6) out.lid = Math.max(out.lid || 0, Math.sin(Math.PI * k) * 0.85); return out; };
}
/** One character: actor(holder, built, { ry, seed, hop }) -> (t, voice 0..1, pose). Pose: the eye values plus x y z (moves), rx ry rz (turns), sq (stretch > 0, squash < 0), jit (tremble). */
export function actor(holder, b, { ry = 0, seed = 1, hop = 0.09, blinks = true } = {}) {
  const base = holder.position.clone(), root = b.root, rx0 = root.userData.rx || 0;
  return (t, v = 0, p = {}) => { const k = v * (0.55 + 0.45 * Math.sin(t * 17 + seed)), br = Math.sin(t * 2.3 + seed * 1.9) * 0.008, sq = (p.sq || 0) + k * 0.07 + br, j = p.jit || 0;
    holder.position.set(base.x + (p.x || 0) + j * 0.05 * Math.sin(t * 71 + seed), base.y + (p.y || 0) + k * hop, base.z + (p.z || 0));
    root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5); root.rotation.set(rx0 + (p.rx || 0) - k * 0.03, ry + (p.ry || 0), (p.rz || 0) + Math.sin(t * 5.3 + seed) * 0.035 * v + j * 0.02 * Math.sin(t * 63 + seed));
    for (const e of b.face) e.set({ ...p, lid: Math.max(p.lid ?? 0.12, blinks && !p.stare ? blink(t, seed) : 0), brow: (p.brow || 0) + v * 0.35 }); };
}
export const jolt = (t, at, size = 0.5, f = 12, d = 4) => (t > at ? Math.exp(-d * (t - at)) * Math.abs(Math.sin((t - at) * f)) * size : 0);
export const hops = (t, a, b, n, h = 0.5) => (t > a && t < b ? Math.abs(Math.sin(((t - a) / (b - a)) * n * Math.PI)) * h : 0);
/** Soft puffs (dust, steam): puffs(parent, count, colour) -> (t, fn(i, k 0..1) -> { p, s, a } | null, period) */
const soft = pic(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.5, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
export function puffs(parent, n, color) { const L = Array.from({ length: n }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color, transparent: true, depthWrite: false })); parent.add(s); s.visible = false; return s; });
  const f = (fn) => L.forEach((s, i) => { const q = fn(i); s.visible = !!q && q.a > 0.003; if (s.visible) { s.position.set(...q.p); s.scale.setScalar(q.s); s.material.opacity = q.a; } }); f.off = () => L.forEach((s) => (s.visible = false)); return f; }

export function frame(ep, id, t, v, n) {
  const s = ep.shots[id], c = ep.camera, at = Math.floor(t * 12 + 0.001) / 12; ep.before?.(at, id); s.act(at, v, n); const m = s.cam(t), g = { ...ep.look, ...s.look, ...(s.live?.(at) || {}) };
  c.fov = m.fov; c.position.set(...m.p); c.up.set(0, 1, 0); c.lookAt(...m.at); c.rotateZ(m.roll); c.near = 0.3; c.far = 90; c.updateProjectionMatrix(); c.updateMatrixWorld();
  const dir = c.getWorldDirection(new T.Vector3()); dof.uniforms.focus.value = Math.max(0.5, new T.Vector3(...m.f).sub(c.position).dot(dir)); dof.uniforms.ap.value = m.ap; dof.uniforms.near.value = c.near; dof.uniforms.far.value = c.far;
  r.toneMappingExposure = g.exp ?? 1; r.setClearColor(g.sky ?? "#000000", 1); r.setRenderTarget(A); r.clear(); r.render(ep.scene, c); pass(dof, B);
  bright.uniforms.th.value = g.th ?? 1; pass(bright, G1); for (const k of [1, 2.2]) { blur.uniforms.c.value = G1.texture; blur.uniforms.dir.value.set(k / BW, 0); pass(blur, G2); blur.uniforms.c.value = G2.texture; blur.uniforms.dir.value.set(0, k / BH); pass(blur, G1); }
  const q = last.uniforms; q.glow.value = g.glow ?? 0.5; q.sh.value.setRGB(...(g.sh || [0, 0, 0])); q.hi.value.setRGB(...(g.hi || [0, 0, 0])); q.con.value = g.con ?? 1.04; q.sat.value = g.sat ?? 1.05; q.vig.value = g.vig ?? 0.55; q.n.value = n % 7; q.fade.value = g.fade ?? 1; pass(last, null);
  return r.domElement.toDataURL("image/jpeg", 0.95);
}
