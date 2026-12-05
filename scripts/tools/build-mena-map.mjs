// Builds studio/src/mena-map.json (country outlines of Egypt, the Middle East and North Africa)
// from Natural Earth via the world-atlas package. Run once in a folder with:
//   npm install world-atlas@2 topojson-client@3
//   node build-mena-map.mjs "<repo>/studio/src/mena-map.json"
import fs from "node:fs";
import { feature } from "topojson-client";
const topo = JSON.parse(fs.readFileSync("node_modules/world-atlas/countries-50m.json","utf8"));
const geo = feature(topo, topo.objects.countries);
const B = { w: -25, e: 70, s: 0, n: 48 };
const rings = [];
for (const f of geo.features) {
  const g = f.geometry; if (!g) continue;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  for (const p of polys) for (const ring of p) {
    if (!ring.some(([x,y]) => x>=B.w && x<=B.e && y>=B.s && y<=B.n)) continue;
    // keep detail but drop points closer than 0.08 deg
    const out=[]; let last=null;
    for (const [x,y] of ring) { if (last && Math.hypot(x-last[0],y-last[1])<0.08) continue; out.push([+x.toFixed(2),+y.toFixed(2)]); last=[x,y]; }
    if (out.length>=4) rings.push({ id: f.id, egypt: f.id === "818", pts: out });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify({ bounds: B, rings }));
console.log(rings.length, "rings", fs.statSync(process.argv[2]).size, "bytes");
