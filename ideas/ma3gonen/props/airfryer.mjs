// Renders the clay air fryer to PNG frames with a see-through background (three.js in Chrome).
//   from a folder with three + puppeteer-core:  node <this file> <out folder> <poses.json>
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { createRequire } from "node:module";
const p = (await import(pathToFileURL(createRequire(process.cwd() + "/").resolve("puppeteer-core")).href)).default, here = path.dirname(fileURLToPath(import.meta.url));
const srv = http.createServer((q, s) => { const u = q.url.split("?")[0], f = u === "/" ? path.join(here, "airfryer.html") : path.join(process.cwd(), path.normalize(u)); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", f.endsWith("js") ? "text/javascript" : "text/html"); fs.createReadStream(f).pipe(s); }).listen(0, "127.0.0.1");
await new Promise((r) => srv.on("listening", r));
const [out, file] = process.argv.slice(2), { place, frames } = JSON.parse(fs.readFileSync(file)); fs.mkdirSync(out, { recursive: true });
const b = await p.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }), g = await b.newPage();
g.on("pageerror", (e) => console.log("ERR", e.message)); g.on("console", (m) => /error/i.test(m.type()) && console.log(m.text()));
await g.goto(`http://127.0.0.1:${srv.address().port}/`); await g.waitForFunction("window.ready", { timeout: 40000 });
await g.evaluate((o) => window.place(o), place);
for (const [i, f] of frames.entries()) fs.writeFileSync(path.join(out, String(i).padStart(4, "0") + ".png"), Buffer.from((await g.evaluate((q) => { window.pose(q); return window.shot(); }, f)).split(",")[1], "base64"));
await b.close(); srv.close(); console.log(frames.length, "frames");
