// The "ليك في الكورة؟" mark: a question mark drawn as the path of a curling shot; its dot is the ball.
// Owner 2026-12-18: the colours of the pitch and the grass.
export const COL = { mowA: "#0F5527", mowB: "#187536", lime: "#5FE37F", green: "#2BB24C", grass: "#1E9E3E", dark: "#0A3D1C", night: "#062812", line: "#14552B", white: "#FFFFFF", sun: "#FFD60A" };

const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const P = (1 + Math.sqrt(5)) / 2;
const ICO = [[0,1,P],[0,-1,P],[0,1,-P],[0,-1,-P],[1,P,0],[-1,P,0],[1,-P,0],[-1,-P,0],[P,0,1],[-P,0,1],[P,0,-1],[-P,0,-1]];
const dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const rot = ([x, y, z], ax, ay, az) => {
  [y, z] = [y*Math.cos(ax)-z*Math.sin(ax), y*Math.sin(ax)+z*Math.cos(ax)];
  [x, z] = [x*Math.cos(ay)+z*Math.sin(ay), -x*Math.sin(ay)+z*Math.cos(ay)];
  [x, y] = [x*Math.cos(az)-y*Math.sin(az), x*Math.sin(az)+y*Math.cos(az)];
  return [x, y, z];
};
const f = (n) => n.toFixed(2);

/** A real football (truncated icosahedron) seen from the front. */
export function ball(cx, cy, r, { fill = COL.white, panel = COL.night, id = "b", a = [0.42, 0.3, 0.15] } = {}) {
  const V = ICO.map((v) => rot(v, ...a));
  const to = (p) => [cx + p[0] * r, cy - p[1] * r];
  const arc = (p, q, n = 8) => Array.from({ length: n }, (_, i) => norm(mix(p, q, i / n)));
  let pent = "", seams = "";
  V.forEach((v, i) => {
    const nb = V.filter((w) => Math.abs(dist(v, w) - 2) < 1e-6);
    const c = norm(v), ux = norm(mix(nb[0], v, 0).map((x, k) => x - c[k] * (nb[0][0]*c[0]+nb[0][1]*c[1]+nb[0][2]*c[2])));
    const uy = [c[1]*ux[2]-c[2]*ux[1], c[2]*ux[0]-c[0]*ux[2], c[0]*ux[1]-c[1]*ux[0]];
    const dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
    const pts = nb.map((w) => norm(mix(v, w, 0.34))).sort((p, q) => Math.atan2(dot(p,uy),dot(p,ux)) - Math.atan2(dot(q,uy),dot(q,ux)));
    const ring = pts.flatMap((p, k) => arc(p, pts[(k + 1) % 5])).map((p) => (p[2] < 0 ? (() => { const l = Math.hypot(p[0], p[1]); return [p[0]/l, p[1]/l, 0]; })() : p));
    if (c[2] > -0.28) pent += `<path d="M${ring.map((p) => to(p).map(f).join(" ")).join("L")}Z"/>`;
    V.slice(i + 1).forEach((w) => {
      if (Math.abs(dist(v, w) - 2) > 1e-6) return;
      const s = arc(norm(mix(v, w, 0.34)), norm(mix(v, w, 0.66)), 10).filter((p) => p[2] > -0.02);
      if (s.length > 1) seams += `<path d="M${s.map((p) => to(p).map(f).join(" ")).join("L")}"/>`;
    });
  });
  return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><g clip-path="url(#${id})"><g fill="${panel}">${pent}</g><g fill="none" stroke="${panel}" stroke-width="${r * 0.055}" stroke-linecap="round">${seams}</g></g>`;
}

/** Ribbon of changing width along a cubic path. */
export function ribbon(segs, w0, w1, { from = 0, to = 1, off = 0, n = 160, ease = 0.8 } = {}) {
  const at = (t) => {
    const k = Math.min(segs.length - 1, Math.floor(t * segs.length)), u = t * segs.length - k, [a, b, c, d] = segs[k], m = 1 - u;
    const p = [0, 1].map((i) => m*m*m*a[i] + 3*m*m*u*b[i] + 3*m*u*u*c[i] + u*u*u*d[i]);
    const g = [0, 1].map((i) => 3*m*m*(b[i]-a[i]) + 6*m*u*(c[i]-b[i]) + 3*u*u*(d[i]-c[i]));
    const l = Math.hypot(...g) || 1;
    return { p, nrm: [-g[1] / l, g[0] / l] };
  };
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = from + (to - from) * (i / n), { p, nrm } = at(t), w = (w0 + (w1 - w0) * Math.pow(t, ease)) / 2, o = off * w * 2;
    L.push([p[0] + nrm[0] * (o + w), p[1] + nrm[1] * (o + w)]); R.push([p[0] + nrm[0] * (o - w), p[1] + nrm[1] * (o - w)]);
  }
  return "M" + [...L, ...R.reverse()].map((p) => p.map(f).join(" ")).join("L") + "Z";
}

// Arabic question mark in a 1000 box: tail at the right, over the top, round the left, down to the ball.
export const Q = [
  [[748, 352], [748, 190], [640, 92], [500, 92]],
  [[500, 92], [350, 92], [252, 186], [252, 306]],
  [[252, 306], [252, 452], [474, 448], [500, 604]],
];
/** Mown pitch behind the logo: stripes in two greens (owner 2026-12-19). 1000x1000 box. */
export const pitch = () => `<rect width="1000" height="1000" fill="${COL.mowA}"/>` + [1, 3, 5].map((i) => `<rect x="${(i * 1000) / 7}" width="${1000 / 7}" height="1000" fill="${COL.mowB}"/>`).join("");
/** Mark in a 1000x1000 box. */
export function mark({ trail = COL.night, ballFill = COL.white, panel = COL.night, id = "m" } = {}) {
  return `<path d="${ribbon(Q, 40, 186)}" fill="${trail}"/>${ball(512, 782, 152, { fill: ballFill, panel, id, a: [0.62, 0.12, 0.1] })}`;
}
/** The chosen logo (owner 2026-12-18, idea 3): the name, with the ball as the dot of its question mark. 1000x1000 box, needs the Alexandria font as "A". */
export function nameLogo(id = "nl") {
  return `<g font-family="A" font-weight="900" fill="${COL.white}" text-anchor="middle" direction="rtl"><text x="500" y="430" font-size="190">ليك في</text><text x="575" y="720" font-size="190">الكورة</text></g><g transform="translate(92 566) scale(.215)"><path d="${ribbon(Q, 60, 215)}" fill="${COL.lime}"/>${ball(512, 815, 175, { id, a: [0.62, 0.12, 0.1], panel: COL.dark })}</g>`;
}
