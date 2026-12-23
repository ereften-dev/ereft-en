/**
 * Story videos of "غريبة بس حقيقية" (studio/src/StoryReel.tsx): one real clip per spoken line,
 * scene times that follow the pauses in the voice, and one huge number or phrase per scene.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fetchGeminiContent } from "./env.mjs";

const jsonOf = (data) =>
  JSON.parse((data?.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/^```json\s*/i, "").replace(/```$/i, "").trim());

/* ---------- timing ---------- */

/** Middle of every pause in the voice file, in seconds. */
export function findPauses(audioPath) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", audioPath, "-af", "silencedetect=noise=-35dB:d=0.16", "-f", "null", "-"], { encoding: "utf8" });
  const log = r.stderr || "";
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((s, i) => ({ start: Math.max(0, s), end: ends[i] ?? s + 0.2 }));
}

/** Cuts a long line into two or three shots at a comma or a joining word, so no clip stays on screen too long. */
export function splitIntoShots(lines, maxWords = 9) {
  const JOIN = /^(و|ف|بس|لكن|عشان|بسبب|لحد|اللي|من|في|لأن|وبعد|يعني)/;
  const cut = (line) => {
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return [line];
    let best = null;
    for (let i = 4; i <= words.length - 4; i++) {
      const pause = /[،,:؛.؟?!…]$/.test(words[i - 1]) ? 3 : JOIN.test(words[i]) ? 1 : 0;
      const score = pause - Math.abs(i - words.length / 2) * 0.6;
      if (!best || score > best.score) best = { i, score };
    }
    return best ? [...cut(words.slice(0, best.i).join(" ")), ...cut(words.slice(best.i).join(" "))] : [line];
  };
  // The follow request at the end stays whole.
  return lines.flatMap((l, i) => (i === lines.length - 1 ? [l] : cut(l)));
}

/** Start and end of each line: estimated from its letters, then moved to the nearest real pause. */
export function lineTimes(lines, durationSec, pauses = []) {
  const weights = lines.map((l) => l.replace(/\s/g, "").length + 3);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const cuts = [0];
  let sum = 0;
  for (let i = 0; i < lines.length - 1; i++) {
    sum += weights[i];
    const guess = (sum / total) * durationSec;
    const prev = cuts[cuts.length - 1];
    const near = pauses
      .filter((p) => p.end > prev + 0.8 && p.end < durationSec - 0.5 && Math.abs(p.end - guess) <= 1.3)
      // A long pause is more likely the end of a sentence than a short one.
      .sort((a, b) => Math.abs(a.end - guess) - (a.end - a.start) * 1.5 - (Math.abs(b.end - guess) - (b.end - b.start) * 1.5))[0];
    cuts.push(Math.max(prev + 0.6, near ? near.end - 0.06 : guess));
  }
  cuts.push(durationSec);
  return lines.map((_, i) => ({ startSec: Number(cuts[i].toFixed(2)), endSec: Number(cuts[i + 1].toFixed(2)) }));
}

/** Words with their own times, in groups of up to three that never cross a line or a sentence end. */
export function buildWords(lines, times) {
  const out = [];
  let group = 0;
  lines.forEach((line, li) => {
    const words = line.replace(/\.{2,}|…/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    const { startSec, endSec } = times[li];
    const span = Math.max(0.3, endSec - startSec - 0.12);
    const total = words.reduce((n, w) => n + w.length + 1, 0) || 1;
    let t = startSec;
    let inGroup = 0;
    words.forEach((w, i) => {
      const dur = ((w.length + 1) / total) * span;
      out.push({ text: w.replace(/[.،,؛:]+$/, ""), startSec: Number(t.toFixed(2)), endSec: Number((t + dur).toFixed(2)), group });
      t += dur;
      inGroup++;
      const left = words.length - 1 - i;
      if ((inGroup >= 3 && left !== 1) || /[.؟?!،]$/.test(w)) {
        group++;
        inGroup = 0;
      }
    });
    group++;
  });
  return out;
}

/* ---------- scene plan ---------- */

/** English search words and an optional huge on-screen phrase for every spoken line. */
export async function planScenes({ apiKey, title, lines }) {
  const prompt = `
You are the video editor of a short vertical Arabic facts video titled "${title}".
For EACH spoken line below choose the stock footage shown while it is spoken, and an optional huge on-screen phrase.

LINES:
${lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}

RULES
- "searches": 3 English stock-video searches, from the most exact to the simplest. 1-3 common words each (Pixabay). Name visible things ("ocean storm waves", "earth from space", "human heart animation"). Never a person's name, a brand, a date or an abstract idea. Every search must belong to the place and mood of THIS story (for a girl alone in the Amazon: "rainforest aerial", "jungle river", never a chair in a house). When a line is abstract, search for the place of the story.
- Every line must show something different from the other lines. Line 1 is also the thumbnail: search for the main subject of the title itself (the moon, a plane, a pen), bright and striking.
- "big": only for the 2 to 4 strongest lines, empty for all the others. The one real number or shocking result of the line, in Arabic, 1-3 words and at most 16 characters (e.g. "1670 كم/س", "8 دقايق"). It MUST be stated in that same line: never add a new fact or number. Empty string if the line has none. Empty for the first and the last line. If the line has a number, "big" is that number with its unit. Never cut a name or a phrase in the middle ("ثاني أكسيد" alone is wrong).
- "bigSub": up to 5 Arabic words that explain "big", also taken from the line, without repeating the words of "big". Empty if not needed.

Respond ONLY with JSON: {"scenes":[{"searches":["","",""],"big":"","bigSub":""}]} with exactly ${lines.length} scenes in order.`.trim();
  try {
    const plan = jsonOf(
      await fetchGeminiContent({
        apiKey,
        label: "Story scenes",
        body: { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, responseMimeType: "application/json" } },
      })
    );
    const list = Array.isArray(plan) ? plan : plan?.scenes || Object.values(plan || {}).find(Array.isArray) || [];
    const scenes = lines.map((line, i) => cleanScene(list[i], line, i === 0 || i === lines.length - 1));
    // A line without a search of its own looks for what the line before it (or the opening) shows.
    const first = scenes.find((s) => s.searches.length);
    if (!first) throw new Error("no searches in the answer");
    let prev = first.searches;
    for (const s of scenes) prev = s.searches.length ? s.searches : (s.searches = prev);
    return scenes;
  } catch (err) {
    console.warn(`⚠️  Scene plan failed (${err.message}); using plain scenes.`);
    return lines.map(() => ({ searches: [], big: "", bigSub: "" }));
  }
}

const latinDigits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** Drops an on-screen number that the voice does not say in that line. */
export function cleanScene(scene, line, noBig = false) {
  const searches = (Array.isArray(scene?.searches) ? scene.searches : [])
    .map((s) => String(s || "").replace(/[^a-z0-9\s-]/gi, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 3);
  const numbers = (s) => latinDigits(s).match(/\d+/g) || [];
  const spoken = numbers(line);
  const said = (s) => numbers(s).every((n) => spoken.includes(n));
  const big = String(scene?.big || "").trim();
  const bigSub = String(scene?.bigSub || "").trim();
  const ok = !noBig && big && big.length <= 18 && !/[a-z]/i.test(big) && said(big);
  const repeats = big.split(/\s+/).filter((w) => /\p{L}/u.test(w)).some((w) => bigSub.split(/\s+/).includes(w));
  return { searches, big: ok ? big : "", bigSub: ok && !repeats && bigSub.length <= 34 && said(bigSub) ? bigSub : "" };
}

/* ---------- footage ---------- */

const NOT_FOR_US = /hypno|psychedelic|optical.?illusion|strobe|kaleidoscope|\b(nude|naked|sexy|bikini|lingerie|erotic|beer|wine|whisky|vodka|cocktail|alcohol|casino|cigarette|smoking|weed|cannabis|flag|trump|putin|logo|subscribe|green ?screen|ai[- ]generated|midjourney|cartoon|zombie|mascot|emoji|funny|comic|toy|toys|halloween|chroma ?key|christmas)\b/i;

async function getWithTimeout(url, ms) {
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), ms);
  try {
    const res = await fetch(url, { signal: c.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

async function search(kind, q) {
  const params = new URLSearchParams({ key: process.env.PIXABAY_API_KEY, q, safesearch: "true", per_page: "15" });
  if (kind === "image") params.set("image_type", "photo");
  try {
    const data = JSON.parse((await getWithTimeout(`https://pixabay.com/api/${kind === "video" ? "videos/" : ""}?${params}`, 15000)).toString("utf8"));
    return (data.hits || []).filter((h) => !NOT_FOR_US.test(String(h.tags || "")));
  } catch (err) {
    // The address holds the key, so only the short reason is printed.
    console.warn(`⚠️  Pixabay ${kind} search "${q}" failed: ${String(err.message).slice(0, 60)}`);
    return [];
  }
}

function toCandidate(kind, h) {
  if (kind === "image") {
    if (!h.largeImageURL || Math.min(h.imageWidth, h.imageHeight) < 900) return null;
    return { key: `i${h.id}`, kind, url: h.largeImageURL, thumb: h.webformatURL, tags: h.tags };
  }
  const v = [h.videos?.large, h.videos?.medium].find((x) => x?.url && x.size > 0 && x.size < 60e6 && Math.min(x.width, x.height) >= 700);
  if (!v || h.duration < 3) return null;
  return { key: `v${h.id}`, kind, url: v.url, thumb: h.videos?.tiny?.thumbnail || h.videos?.medium?.thumbnail, tags: h.tags, duration: h.duration };
}

async function candidatesFor(scene) {
  const found = [];
  const add = (list) => list.forEach((c) => c && !found.some((f) => f.key === c.key) && found.push(c));
  for (const q of scene.searches) {
    add((await search("video", q)).map((h) => toCandidate("video", h)).filter(Boolean).slice(0, 3));
    if (found.length >= 5) break;
  }
  if (found.length < 3 && scene.searches[0]) add((await search("image", scene.searches[0])).map((h) => toCandidate("image", h)).filter(Boolean).slice(0, 3));
  return found.slice(0, 5);
}

/**
 * Gemini looks at the thumbnails and orders them for each line; clips that do not fit are left out.
 * Three lines per question: with eleven lines and fifty pictures in one question the answer lost count
 * (2026-12-23: a cartoon zombie came out in a true survival story).
 */
async function rankByLooking({ apiKey, title, lines, lists }) {
  const thumbs = await Promise.all(lists.map((list) => Promise.all(list.map((c) => (c.thumb ? getWithTimeout(c.thumb, 12000).catch(() => null) : null)))));
  const askAbout = async (ids) => {
    const parts = [{ text: `You choose the footage of a TRUE, serious short documentary in Arabic titled "${title}".
The whole story: ${lines.join(" ")}

This is stock footage: it never shows the real event, it only has to give the right place, object or mood.
Give every candidate picture a score from 0 to 10 for its line:
9-10 shows exactly what the line talks about; 6-8 the right place, object or mood of this story; 3-5 weak but not wrong; 0-2 wrong.
Always 0: a cartoon, a toy or a funny character; another place or situation than the story (a living room in a jungle story); big written text; a famous person. At most 5: a close portrait of a face (big text covers it; a macro shot of an eye or an organ is fine).` }];
    for (const li of ids) {
      parts.push({ text: `LINE ${li + 1}: ${lines[li]}` });
      lists[li].forEach((c, ci) => {
        parts.push({ text: `line ${li + 1}, picture ${ci} (tags: ${c.tags})` });
        if (thumbs[li][ci]) parts.push({ inlineData: { mimeType: "image/jpeg", data: thumbs[li][ci].toString("base64") } });
      });
    }
    parts.push({ text: `Respond ONLY with JSON, one key per line number, one score per picture in order: {${ids.map((li) => `"${li + 1}":[${lists[li].map(() => "score").join(",")}]`).join(",")}}` });
    const res = jsonOf(
      await fetchGeminiContent({ apiKey, label: "Story clip choice", timeoutMs: 60000, attemptsPerModel: 2, body: { contents: [{ parts }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } } })
    );
    if (!ids.some((li) => Array.isArray(res?.[li + 1]))) throw new Error("no usable answer");
    return ids.map((li) => {
      const scores = Array.isArray(res[li + 1]) ? res[li + 1].map(Number) : [];
      console.log(`   🔎 Line ${li + 1}: ${lists[li].map((c, ci) => `${c.key}=${scores[ci] ?? "?"}`).join(" ") || "no clips found"}`);
      return lists[li].map((c, ci) => ({ ...c, score: scores[ci] || 0 })).filter((c) => c.score >= 3).sort((a, b) => b.score - a.score);
    });
  };
  const groups = [];
  for (let i = 0; i < lists.length; i += 3) groups.push(lists.map((_, j) => j).slice(i, i + 3));
  const answers = await Promise.all(
    groups.map((ids) =>
      askAbout(ids).catch(() => askAbout(ids)).catch((err) => {
        // A clip nobody looked at is not used: these lines take a spare clip that was approved.
        console.warn(`⚠️  Could not look at the clips of lines ${ids.map((i) => i + 1).join(", ")} (${String(err.message).slice(0, 80)}).`);
        return ids.map(() => []);
      })
    )
  );
  return answers.flat();
}

/** Average light of a clip or photo: 16 is black, 235 is white. */
export function brightness(file) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vf", "fps=2,scale=160:-2,format=yuv420p,signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"], { encoding: "utf8" });
  const v = [...(r.stderr || "").matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 128;
}

/** Downloads one clip or photo per scene into mediaDir; a scene with nothing fitting borrows a neighbour's clip. */
export async function fetchSceneMedia({ apiKey, title, scenes, lines, seconds, mediaDir, publicPrefix }) {
  fs.rmSync(mediaDir, { recursive: true, force: true });
  fs.mkdirSync(mediaDir, { recursive: true });
  if (!process.env.PIXABAY_API_KEY) {
    console.warn("⚠️  PIXABAY_API_KEY is missing: no footage.");
    return scenes.map(() => null);
  }
  // The last line only asks to follow: it goes back to the opening clip, so the video loops smoothly.
  const last = scenes.length - 1;
  const loops = last > 0;
  scenes.forEach((s, i) => console.log(`   🔎 Search ${i + 1}: ${s.searches.join(" | ")}`));
  const lists = await Promise.all(scenes.map((s, i) => (loops && i === last ? [] : candidatesFor(s))));
  const ranked = await rankByLooking({ apiKey, title, lines: loops ? lines.slice(0, last) : lines, lists: loops ? lists.slice(0, last) : lists });
  if (loops) {
    ranked.push([]);
    seconds = seconds.map((s, i) => (i === 0 ? Math.max(s, seconds[last]) : s));
  }
  // Clips Gemini liked for other lines: a line with nothing of its own takes the nearest spare one.
  const spare = (i) => ranked.map((list, j) => ({ list: list.slice(1).filter((c) => c.score >= 6), d: Math.abs(i - j) })).filter((x) => x.d > 0).sort((a, b) => a.d - b.d).flatMap((x) => x.list);
  // Good clips of the line, then good spare ones, then the line's own weak ones.
  const choices = (i) => [...ranked[i].filter((c) => c.score >= 6), ...spare(i), ...ranked[i].filter((c) => c.score < 6)];
  const used = new Set();
  const out = [];
  for (let i = 0; i < scenes.length; i++) {
    let done = null;
    let dark = null;
    for (const c of (loops && i === last ? [] : choices(i)).filter((x) => !used.has(x.key)).slice(0, 6)) {
      const raw = path.join(mediaDir, `raw-${i}`);
      try {
        fs.writeFileSync(raw, await getWithTimeout(c.url, 60000));
        const name = `scene-${i}.${c.kind === "video" ? "mp4" : "jpg"}`;
        const fill = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920";
        // Many stock clips fade in from black and out to black, so the first and last moments are not used.
        const need = seconds[i] + 0.6;
        const skip = c.kind === "video" ? Math.min(1.5, Math.max(0.5, (c.duration - need) / 2)) : 0;
        const args =
          c.kind === "video"
            ? ["-y", "-stream_loop", "-1", "-ss", String(skip), "-i", raw, "-t", String(need), "-an", "-vf", fill, "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", path.join(mediaDir, name)]
            : ["-y", "-i", raw, "-vf", fill, "-frames:v", "1", "-q:v", "2", path.join(mediaDir, name)];
        execFileSync("ffmpeg", args, { stdio: "ignore" });
        // The opening clip is also the thumbnail, so it has to be brighter than the others.
        const light = brightness(path.join(mediaDir, name));
        if (light < (i === 0 ? 62 : 44)) {
          console.log(`   🌑 Scene ${i + 1}: ${c.key} is too dark (${Math.round(light)}).`);
          const kept = `dark-${name}`;
          if (!dark || light > dark.light) {
            fs.renameSync(path.join(mediaDir, name), path.join(mediaDir, kept));
            dark = { light, key: c.key, media: { kind: c.kind, file: `${publicPrefix}/${kept}`, seconds: seconds[i] } };
          }
          continue;
        }
        used.add(c.key);
        done = { kind: c.kind, file: `${publicPrefix}/${name}`, seconds: seconds[i] };
        console.log(`   🎞️  Scene ${i + 1}: Pixabay ${c.kind} ${c.key.slice(1)} (${c.tags})`);
        break;
      } catch (err) {
        console.warn(`⚠️  Scene ${i + 1}: clip ${c.key} failed (${String(err.message).slice(0, 80)})`);
      } finally {
        fs.rmSync(raw, { force: true });
      }
    }
    if (!done && dark) {
      used.add(dark.key);
      done = dark.media;
    }
    if (!done && loops && i === last && out[0]) done = { ...out[0] };
    if (!done) console.warn(`⚠️  Scene ${i + 1}: nothing fitting found.`);
    out.push(done);
  }
  return borrowNeighbours(out, seconds);
}

/** An empty scene shows the nearest scene's picture; a video is reused only if it is long enough. */
export function borrowNeighbours(media, seconds) {
  return media.map((m, i) => {
    if (m) return { kind: m.kind, file: m.file };
    const near = media
      .map((x, j) => ({ x, d: Math.abs(i - j) }))
      .filter(({ x }) => x && (x.kind === "image" || x.seconds + 0.5 >= seconds[i]))
      .sort((a, b) => a.d - b.d)[0];
    return near ? { kind: near.x.kind, file: near.x.file } : null;
  });
}
