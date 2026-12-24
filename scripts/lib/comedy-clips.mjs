/**
 * Short Pixabay clips of animals and things for the screen behind the news desk of «تهييس دوت كوم» (owner 2026-12-24).
 * Free for commercial use, no watermark. Never people: a real face must not end up inside a joke.
 * No key, no match or a failed download = the emoji stays on the screen.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fetchWithTimeout } from "./env.mjs";

const NOT_US = /\b(person|people|man|men|woman|women|boys?|girls?|child\w*|kids?|bab(y|ies)|portrait|faces?|selfie|model|crowd|famil(y|ies)|couple|hands?|bride|wedding|soldier|police|army|war|gun|weapon\w*|blood|dead|church|mosque|temple|cross|jesus|christmas|santa|flag|protest|hospital|doctor|beer|wine|alcohol|cocktail|cigarette|smoking|bikini|sexy|pig|pork|logo|halloween|ghosts?|spooky|scary|horror|skulls?|skeletons?|zombies?|witch|pumpkins?|cemetery|grave|corona|virus|3d|render(ed|ing)?|ai generated)\b/i;

/** A clip is right only when the thing asked for is one of its first three tags (2026-12-25: "fridge" brought a Halloween ghost). */
export function clipFits(hit, query) {
  const tags = String(hit.tags || "").toLowerCase();
  const nouns = String(query).toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const main = tags.split(",").slice(0, 3).join(",");
  return nouns.length > 0 && nouns.every((w) => new RegExp(`\\b${w.replace(/s$/, "")}(s|es)?\\b`).test(main)) && !NOT_US.test(tags) && !NOT_US.test(query);
}

/** Puts clip-<n>.mp4 in `dir` for up to `max` lines and sets line.clipFile on them. */
export async function addClips(lines, clips, dir, publicPrefix, max = 3) {
  fs.rmSync(dir, { recursive: true, force: true });
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return 0;
  fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (let i = 1; i < lines.length && n < max; i++) {
    const q = String(clips[i] || "").toLowerCase().replace(/[^a-z ]/g, " ").trim().split(/\s+/).slice(0, 2).join(" ");
    if (!q) continue;
    const raw = path.join(dir, `raw-${i}.mp4`);
    try {
      const res = await fetchWithTimeout(`https://pixabay.com/api/videos/?${new URLSearchParams({ key, q, safesearch: "true", per_page: "30" })}`, {}, 12000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const hit = ((await res.json()).hits || []).find((h) => clipFits(h, q) && (h.videos?.small?.url || h.videos?.tiny?.url));
      if (!hit) { console.log(`   🎞️  "${q}": no clip fits, the emoji stays.`); continue; }
      const file = await fetchWithTimeout(hit.videos.small?.url || hit.videos.tiny.url, {}, 30000);
      if (!file.ok) throw new Error(`download HTTP ${file.status}`);
      fs.writeFileSync(raw, Buffer.from(await file.arrayBuffer()));
      // Exactly as long as its line, so it never stops moving. Its first second is often a fade from black.
      const sec = Math.max(1, (lines[i + 1]?.startSec ?? lines[i].endSec + 1.5) - lines[i].startSec + 0.3);
      execFileSync("ffmpeg", ["-y", "-stream_loop", "-1", ...(hit.duration > 4 ? ["-ss", "1"] : []), "-i", raw, "-t", sec.toFixed(2), "-an", "-vf", "scale=680:600:force_original_aspect_ratio=increase,crop=680:600", "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", path.join(dir, `clip-${i}.mp4`)], { stdio: "ignore" });
      lines[i].clipFile = `${publicPrefix}/clip-${i}.mp4`;
      n++;
      console.log(`   🎞️  Line ${i + 1}: Pixabay "${q}" (id ${hit.id}, tags ${hit.tags})`);
    } catch (err) {
      console.warn(`⚠️  Clip "${q}": ${String(err.message).replace(key, "***")}; the emoji stays.`);
    } finally {
      fs.rmSync(raw, { force: true });
    }
  }
  return n;
}
