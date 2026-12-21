// Episode 2: writes the Flow pack (start/end pictures from clean moments of episode 1, plus one prompt per shot).
//   node ideas/ma3gonen/make-ep2.mjs   -> outputs/ma3gonen/flow-pack-02/
import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
const x = promisify(execFile), C = "outputs/ma3gonen/episode-01/clips/shot-", O = "outputs/ma3gonen/flow-pack-02";
const STYLE = "Handmade claymation stop-motion film, visible fingerprints in the clay, miniature handcrafted set of an Egyptian home, soft shadows, shallow depth of field, vertical 9:16. The camera is completely still. The set, the objects and their number stay exactly as in the pictures. No text, no speech, no music.";
const S = "The clay below her eyes stays smooth and plain above the roses.", K = "The clay below their eyes stays smooth and plain. They stand still on the counter.";
const only = "Only the pupils, eyelids and eyebrows move";
export const SHOTS = [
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
fs.mkdirSync(O, { recursive: true });
const n = (i) => String(i + 1).padStart(2, "0"), jobs = [];
SHOTS.forEach(([a, t, b, u], i) => jobs.push([a, t, `${n(i)}-start.png`], [b, u, `${n(i)}-end.png`]));
await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift()); ) await x("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(j[1]), "-i", `${C}${j[0]}.mp4`, "-frames:v", "1", "-vf", "scale=1080:1920:flags=lanczos", `${O}/${j[2]}`]); }));
fs.writeFileSync(`${O}/prompts.txt`, "\uFEFF" + SHOTS.map((s, i) => `===== ${n(i)} =====  (${n(i)}-start.png + ${n(i)}-end.png)\r\n${STYLE} ${s[4]}\r\n`).join("\r\n"));
