// The kitchen table of episodes 14 (sunset in Ramadan) and 15 (breakfast in the morning): oilcloth, blue wall tiles, a window.
export function kitchen(K, scene, fg, bg, sunset) {
  const { T, M, put, box, ball, cyl, pill, pic, sun, env } = K;
  scene.environment = sunset ? env("#ffb27a", "#c9785a", "#4a2a2a", "#ffd9a0", [200, 40, 80, 50]) : env("#fff4dc", "#dfe9e6", "#9a8a78", "#ffffff", [200, 40, 80, 50]); scene.environmentIntensity = 0.85;
  sun(scene, sunset ? "#ffad6b" : "#fff2d6", 2.8, [6, 8, 7], { size: 7, soft: 10 }); scene.add(new T.HemisphereLight(sunset ? "#ffc9a0" : "#f4fbff", "#8a6a50", 0.8));
  const cloth = pic(1024, 1024, (c, w, h) => { c.fillStyle = "#f6f1e4"; c.fillRect(0, 0, w, h); c.fillStyle = sunset ? "rgba(200,60,60,.55)" : "rgba(60,120,190,.5)"; for (let i = 0; i < 8; i++) { c.fillRect(i * 128, 0, 64, h); c.fillRect(0, i * 128, w, 64); } for (let i = 0; i < 60; i++) { c.fillStyle = "rgba(90,140,70,.5)"; c.beginPath(); c.arc(K.R() * w, K.R() * h, 6, 0, 7); c.fill(); } });
  cloth.repeat.set(3, 3); put(fg, box(13, 0.4, 8, 0.1, 0.006, 1), M("#ffffff", { map: cloth, roughness: 0.4, clearcoat: 0.4 }), 0, -0.2, 0); put(fg, box(13, 9, 0.2, 0.05, 0.01, 1), M("#ffffff", { map: cloth, roughness: 0.4 }), 0, -4.6, 4.0);
  const tile = pic(512, 512, (c, w, h) => { c.fillStyle = "#e9f1f2"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2f6fae"; c.lineWidth = 10; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = "#2f6fae"; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.ellipse(w / 2 + Math.cos(a) * 80, h / 2 + Math.sin(a) * 80, 50, 22, a, 0, 7); } c.fill(); c.strokeStyle = "#b9c8cc"; c.lineWidth = 6; c.strokeRect(0, 0, w, h); });
  tile.repeat.set(12, 7); put(bg, new T.PlaneGeometry(36, 21), M("#ffffff", { map: tile, roughness: 0.3, clearcoat: 0.6 }), 0, 7, -5);
  put(bg, box(5, 5.2, 0.4, 0.1, 0.01), M("#e7e1d1"), 3.4, 7.2, -4.8); put(bg, box(4.4, 4.6, 0.2), M(sunset ? "#ff9a5a" : "#cfe8ff", { emissive: sunset ? "#ff7a3a" : "#bfe0ff", emissiveIntensity: 0.9 }), 3.4, 7.2, -4.7); put(bg, box(0.2, 4.6, 0.3), M("#e7e1d1"), 3.4, 7.2, -4.6);
  put(bg, box(16, 1.2, 3, 0.1, 0.02), M("#c9a26c"), 0, 0.2, -3.6); for (let i = 0; i < 4; i++) put(bg, cyl(0.5, 0.45, 1.3), M(["#d8382c", "#3f9a86", "#e9b13e", "#3f6fb5"][i]), -5 + i * 1.3, 1.45, -3.8);
  return {};
}
/** a clay hand coming from above, fingers down, for picking things up */
export function hand(K, parent) {
  const { T, M, put, box, pill } = K, g = new T.Group(); parent.add(g); const SK = M("#c98a64", { roughness: 0.7 });
  put(g, box(1.5, 1.6, 0.6, 0.3, 0.02, 2), SK, 0, 0, 0); for (let i = 0; i < 4; i++) put(g, pill(0.17, 0.75, 0.01), SK, -0.54 + i * 0.36, -1.1 - (i === 1 || i === 2 ? 0.12 : 0), 0.05);
  put(g, pill(0.19, 0.6, 0.01), SK, 0.85, -0.55, 0.2, 0, 0, 0.7); put(g, pill(0.55, 3.2, 0.02), M("#3f6fb5", { roughness: 0.85 }), 0, 2.5, 0); g.visible = false; return g;
}
