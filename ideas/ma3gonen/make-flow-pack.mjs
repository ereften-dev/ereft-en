// Flow pack for the owner to make by hand: start/end pictures from clean moments of episode 1, one prompt per shot,
// and one page (index.html) with copy buttons. Nothing is sent to Flow from here.
//   node ideas/ma3gonen/make-flow-pack.mjs   -> outputs/ma3gonen/flow-pack/
import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
const x = promisify(execFile), C = "outputs/ma3gonen/episode-01/clips/shot-", O = "outputs/ma3gonen/flow-pack";
const STYLE = "Handmade claymation stop-motion film, visible fingerprints in the clay, miniature handcrafted set of an Egyptian home, soft shadows, shallow depth of field, vertical 9:16. The camera is completely still. The set, the objects and their number stay exactly as in the pictures. No text, no speech, no music.";
const S = "The clay below her eyes stays smooth and plain above the roses.", K = "The clay below their eyes stays smooth and plain. They stand still on the counter.";
const only = "Only the pupils, eyelids and eyebrows move";
const EP2 = [
  ["13", 7.0, "13", 7.75, `Night. A blue tin box peeks up below a white clay teapot. ${only}: the tin looks up at the teapot, curious, and the teapot slowly looks down at the tin. ${S}`],
  ["01", 2.0, "01", 7.5, `Night. The white clay teapot remembers something beautiful from long ago. ${only}: she looks far away, half closes her eyes proudly, then looks to the side. ${S}`],
  ["04", 0, "04", 0.25, `Daylight kitchen. The closed blue tin box is very determined, the green glass jar beside it is worried. ${only}: the tin lowers her eyebrows with resolve, the jar slowly looks at her. The lid stays closed. ${K}`],
  ["05", 0, "05", 3.0, `Daylight kitchen. The open tin full of thread spools and the green glass jar have a calm argument. ${only}: they look at each other, the jar blinks slowly, the tin looks away, embarrassed. The lid stays open and still. ${K}`],
  ["03", 0.25, "03", 7.0, `The green glass jar on the dish rack tells an old sad story. ${only}: he looks up remembering, then lowers his eyes and blinks slowly. The glass below his eyes stays smooth and plain.`],
  ["05", 4.5, "05", 7.75, `Daylight kitchen. The open tin is sad, the green glass jar comforts her. ${only}: the tin looks down, then up at the jar; the jar closes his eyes gently. The lid stays open and still. ${K}`],
  ["07", 7.0, "04", 0, `Daylight kitchen. The closed blue tin and the green glass jar have their eyes shut, pretending to be ordinary objects. ${only}: the tin opens her eyes very wide with sudden joy, then the jar opens his eyes and looks at her. The lid stays closed. ${K}`],
  ["05", 0.25, "05", 5.0, `Daylight kitchen. The open tin is full of hope, then her hope disappears. ${only}: she looks up with wide happy eyes, holds, then her eyebrows fall. The green glass jar watches her with pity. The lid stays open and still. ${K}`],
  ["05", 5.0, "05", 1.5, `Daylight kitchen. The open tin slowly becomes proud and happy. ${only}: her sad eyes grow wide, her eyebrows rise, and the green glass jar looks at her and relaxes. The lid stays open and still. ${K}`],
  ["10", 7.0, "10", 7.75, `The white clay teapot behind the cabinet glass listens to a happy sound from another room. ${only}: she looks to the side, sighs, and lowers her eyes. The glass doors stay closed. ${S}`],
  ["12", 0, "12", 7.75, `Night, blue moonlight. The green glass jar outside the cabinet and the white clay teapot inside look at each other through the glass, like old friends. ${only}. ${S}`],
  ["13", 7.75, "13", 7.0, `Night. The blue tin box below the white clay teapot is cheerful again. ${only}: the tin blinks twice and looks at the viewer, the teapot looks down at her and rolls her eyes. ${S}`],
];
const EP3 = [
  ["10", 7.0, "10", 7.75, `Day. The white clay teapot behind the cabinet glass hears shocking news. ${only}: her sleepy eyes suddenly open wide, freeze, then she blinks twice in disbelief. The glass doors stay closed. ${S}`],
  ["02", 0.25, "02", 7.0, `Day. The white clay teapot is offended and worried. ${only}: she looks down at herself, then to the side, and her eyebrows slowly fall. ${S}`],
  ["04", 0.25, "04", 0, `Daylight kitchen. The closed blue tin is bursting with gossip, the green glass jar beside her is not impressed. ${only}: the tin's eyes jump from side to side, excited; the jar slowly looks at her and half closes his eyes. The lid stays closed. ${K}`],
  ["05", 3.0, "05", 5.0, `Daylight kitchen. The open tin understands bad news. ${only}: she looks at the green glass jar with worry, he looks away, then both look down. The lid stays open and still. ${K}`],
  ["03", 7.0, "03", 0.25, `The green glass jar on the dish rack confesses a secret he kept for years. ${only}: he looks down shyly, blinks slowly, then looks up with soft hopeful eyes. The glass below his eyes stays smooth and plain.`],
  ["12", 7.75, "12", 0, `Night, blue moonlight. The green glass jar outside the cabinet tells the white clay teapot inside something she always dreamed of. ${only}: her eyes slowly open wide, he looks down. ${S}`],
  ["01", 7.5, "01", 2.0, `Night. The white clay teapot cannot sleep, torn between joy and sadness. ${only}: she looks up, then to the side, then lowers her eyes and blinks slowly. ${S}`],
  ["13", 7.0, "13", 7.75, `Night. The blue tin box below the white clay teapot says goodbye. ${only}: the tin looks up with big sad eyes and blinks; the teapot looks down at her, moved. ${S}`],
  ["04", 0, "07", 7.0, `Morning kitchen. The closed blue tin and the green glass jar hear footsteps. ${only}: they look at each other in alarm, then both close their eyes tightly and stay frozen like ordinary objects. The lid stays closed. ${K}`],
  ["02", 7.0, "02", 0.25, `Day. The white clay teapot gets ready to leave her home, brave but emotional. ${only}: she looks slowly to the left, then to the right, saying goodbye, then lifts her eyebrows proudly. ${S}`],
  ["10", 7.75, "10", 7.0, `Day. The white clay teapot behind the cabinet glass finally understands that she is loved. ${only}: her sad eyes soften, open wide, and she blinks slowly, deeply moved. The glass doors stay closed. ${S}`],
  ["12", 0, "12", 0, `Night, blue moonlight. The white clay teapot inside the cabinet teases the green glass jar outside. ${only}: she raises one eyebrow at him; he quickly looks away, embarrassed, then peeks back at her. ${S}`],
];
const P = { day: ["02", 0.25], night: ["01", 2.0], glass: ["10", 7.0], jar: ["03", 0.25], open: ["05", 0.25], shut: ["04", 0], moon: ["12", 0], tin: ["13", 7.0], tea: ["11", 7.0] };
const same = (k, text) => [...P[k], ...P[k], text];
const T = "The white clay teapot", G = "The green glass jar on the dish rack", J = "The glass below his eyes stays smooth and plain.";
const BANK = [
  same("day", `Day. ${T} laughs. ${only}: her eyes squeeze into happy curves, her eyebrows bounce, then she calms down and looks at the viewer. ${S}`),
  same("day", `Day. ${T} is jealous and suspicious. ${only}: she narrows her eyes, looks sharply to the side, then back at the viewer. ${S}`),
  same("day", `Day. ${T} is shocked. ${only}: her eyes open very wide, her eyebrows shoot up, she holds still, then blinks quickly. ${S}`),
  same("day", `Day. ${T} talks to the viewer calmly, like telling a story. ${only}: small natural eyebrow movements, soft blinks, eyes on the viewer. ${S}`),
  same("night", `Night. ${T} is frightened by a noise. ${only}: her eyes dart left, right and up, wide open. ${S}`),
  same("night", `Night. ${T} falls asleep. ${only}: her eyelids get heavy, close, open a little once, then she returns to the first look. ${S}`),
  same("glass", `Day. ${T} behind the cabinet glass is bored of waiting. ${only}: she looks up, rolls her eyes slowly, sighs. The glass doors stay closed. ${S}`),
  same("jar", `${G} laughs quietly. ${only}: his eyes become happy curves, his eyebrows bounce, then he looks at the viewer. ${J}`),
  same("jar", `${G} talks to the viewer calmly, tired but kind. ${only}: small natural eyebrow movements and slow blinks. ${J}`),
  same("jar", `${G} is shocked. ${only}: his eyes open very wide, he holds still, then blinks twice. ${J}`),
  same("open", `Daylight kitchen. The open tin and the green glass jar laugh together. ${only}: their eyes become happy curves, they look at each other, then at the viewer. The lid stays open and still. ${K}`),
  same("open", `Daylight kitchen. The open tin and the green glass jar have a small fight. ${only}: they frown at each other, then both look away in opposite directions. The lid stays open and still. ${K}`),
  same("shut", `Daylight kitchen. The closed blue tin talks excitedly to the viewer while the green glass jar listens. ${only}: she blinks fast with bouncing eyebrows; he watches her calmly. The lid stays closed. ${K}`),
  same("moon", `Night, blue moonlight. The green glass jar outside the cabinet and the white clay teapot inside talk quietly. ${only}: soft blinks and small eyebrow movements, eyes on each other. ${S}`),
  same("tin", `Night. The blue tin box and the white clay teapot above her both look at the viewer in surprise. ${only}: they look at each other, then together at the viewer, eyes wide. ${S}`),
  same("tea", `The glass jar full of dark red tea sits on a round tray held by two hands with green sleeves. ${only}: he looks at the viewer proudly, then blinks. The hands hold the tray completely still. Nobody else is in the room. The glass below his eyes stays smooth and plain.`),
  same("day", `Day. ${T} is deeply sad and close to tears. ${only}: her eyebrows rise in the middle, she looks down, blinks slowly, then looks up at the viewer. ${S}`),
  same("night", `Night. ${T} has a clever idea. ${only}: she looks up thinking, one eyebrow rises, then she looks at the viewer with sly half closed eyes. ${S}`),
  same("open", `Daylight kitchen. The open tin whispers a secret to the green glass jar. ${only}: she looks at him, then checks left and right; he listens with wide eyes. The lid stays open and still. ${K}`),
  same("moon", `Night, blue moonlight. The green glass jar outside the cabinet and the white clay teapot inside laugh together. ${only}: their eyes become happy curves, then they look at each other warmly. ${S}`),
];
// quick page: one picture and one send per shot, 4 results each (40 credits), most useful first
const QUICK = [3, 8, 13, 11, 18, 0, 2, 7, 9, 16, 10, 12, 1, 19, 4, 17, 14, 5, 6, 15];
const PACKS = [["2", "الحلقة 2: أصلي بسكوت", EP2], ["3", "الحلقة 3: هدية العروسة", EP3], ["b", "بنك التعبيرات", BANK]];
const n = (i) => String(i + 1).padStart(2, "0"), jobs = [], cards = [];
fs.mkdirSync(O, { recursive: true });
for (const [id, title, list] of PACKS) {
  cards.push(`<h2>${title} <small>${list.length} لقطة</small></h2>`);
  list.forEach(([a, t, b, u, text], i) => {
    const k = `${id}-${n(i)}`;
    jobs.push([a, t, `${k}-start.png`], [b, u, `${k}-end.png`]);
    cards.push(`<article id="${k}"><div class="pics"><figure><img src="${k}-start.png" alt=""><figcaption dir="ltr">${k}-start</figcaption></figure><figure><img src="${k}-end.png" alt=""><figcaption dir="ltr">${k}-end</figcaption></figure></div><div><h3 dir="ltr">${k}</h3><textarea readonly dir="ltr" rows="7">${STYLE} ${text}</textarea><button>انسخ البرومبت</button> <label><input type="checkbox"> اتبعتت</label></div></article>`);
  });
}
const total = PACKS.reduce((a, p) => a + p[2].length, 0);
fs.writeFileSync(`${O}/index.html`, `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>معجونين: حزمة Flow</title><style>
body{font:17px/1.6 "Segoe UI",Tahoma,sans-serif;max-width:900px;margin:0 auto;padding:20px;background:#FFF6E8;color:#2B1A1F}
header{position:sticky;top:0;background:#12666B;color:#FFF1DA;padding:12px 18px;border-radius:0 0 12px 12px;z-index:2}header b{color:#FFC233}
article{display:flex;gap:18px;background:#fff;border:1px solid #e5d6bf;border-radius:12px;padding:14px;margin:12px 0}article>div:last-child{flex:1;min-width:0}article.done{opacity:.45}
.pics{display:flex;gap:8px}figure{margin:0}img{height:210px;border-radius:8px;display:block}figcaption{font-size:12px;text-align:center}h3{margin:0;text-align:right}
textarea{width:100%;box-sizing:border-box;font:13px/1.45 Consolas,monospace;border:1px solid #ddd;border-radius:8px;padding:8px;resize:vertical}
button{font:inherit;font-weight:700;background:#FF7434;color:#2B1A1F;border:0;border-radius:8px;padding:7px 16px;cursor:pointer}label{margin-inline-start:14px;cursor:pointer}</style>
<header>قبل كل إرسال: <b>Veo 3.1 Lite</b>، 9:16، 8 ثواني، ومكتوب <b>10 credits</b> للقطة الواحدة. اتبعت: <b id="c">0</b> من ${total}</header>
<p>صورة البداية وصورة النهاية موجودين في نفس الفولدر بنفس الرقم. لو ظهرت شاشة دفع أو رسالة «unusual activity»، وقّف.</p>
${cards.join("\n")}
<script>
const K="ma3gonen-flow",s=new Set(JSON.parse(localStorage.getItem(K)||"[]")),c=document.getElementById("c");
const show=()=>{c.textContent=s.size;document.querySelectorAll("article").forEach(a=>{const d=s.has(a.id);a.classList.toggle("done",d);a.querySelector("input").checked=d})};
document.querySelectorAll("article").forEach(a=>{a.querySelector("input").onchange=e=>{e.target.checked?s.add(a.id):s.delete(a.id);localStorage.setItem(K,JSON.stringify([...s]));show()};
a.querySelector("button").onclick=e=>{const t=a.querySelector("textarea");t.select();const ok=document.execCommand("copy");e.target.textContent=ok?"اتنسخ ✓":"انسخ بـ Ctrl+C";setTimeout(()=>e.target.textContent="انسخ البرومبت",1500)}});show();
</script></html>`);
const main = fs.readFileSync(`${O}/index.html`, "utf8"), css = main.match(/<style>[\s\S]*?<\/style>/)[0], js = main.match(/<script>[\s\S]*<\/script>/)[0].replace("ma3gonen-flow", "ma3gonen-quick");
const quick = QUICK.map((b, i) => `<article id="q-${n(i)}"><div class="pics"><figure><img src="b-${n(b)}-start.png" alt=""><figcaption dir="ltr">b-${n(b)}-start</figcaption></figure></div><div><h3>${i + 1}</h3><textarea readonly dir="ltr" rows="7">${STYLE} ${BANK[b][4]}</textarea><button>انسخ البرومبت</button> <label><input type="checkbox"> اتبعتت</label></div></article>`);
fs.writeFileSync(`${O}/quick.html`, `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>معجونين: 20 إرسال</title>${css}
<header>Video، Frames، 9:16، <b>Veo 3.1 Lite</b>، <b>x4</b>، ومكتوب <b>40 credits</b>. اتبعت: <b id="c">0</b> من ${QUICK.length}</header>
<p>لكل رقم: حط نفس الصورة في Start وفي End، الصق البرومبت، ودوس السهم. مترتبين بالأهم، فأي عدد ينفع. لو ظهرت شاشة دفع أو رسالة «unusual activity»، وقّف.</p>
${quick.join("\n")}
${js}</html>`);
await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift()); ) await x("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(j[1]), "-i", `${C}${j[0]}.mp4`, "-frames:v", "1", "-vf", "scale=1080:1920:flags=lanczos", `${O}/${j[2]}`]); }));
console.log(total, "shots");
