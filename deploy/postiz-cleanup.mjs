#!/usr/bin/env node
/**
 * عرفت إن؟ — delete our published videos from the self-hosted Postiz uploads (owner 2026-12-06:
 * "الفيديو اللى يتنشر يتمسح من السيرفر عشان مياخدش مساحه").
 *
 * Runs on the server (cron, hourly). Reads the Postiz database (read only) and deletes a file only when ALL are true:
 *   1. the file is a Media row of the "عرفت إن؟" organization (never the other business's organization),
 *   2. every post that uses it is PUBLISHED, and it was published at least MIN_AGE_HOURS ago,
 *   3. no post of ANY organization in QUEUE, DRAFT or ERROR uses it,
 *   4. the path looks like a Postiz upload: /uploads/YYYY/MM/DD/<name>.<mp4|mov|webm|jpg|jpeg|png|webp>.
 * Default is a dry run (prints what it would delete). Add --apply to delete.
 * Nothing is written to the database; only the files go (Postiz keeps the old row, the post stays published).
 *
 *   node postiz-cleanup.mjs            # dry run
 *   node postiz-cleanup.mjs --apply    # delete
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// عرفت إن؟ has its own Postiz (containers ereft-postiz*, 2026-12-06); supports all isolated Ereft En network orgs.
const ORG_NAMES = (process.env.EREFT_ORG_NAME || "Ereft En,عرفت إن؟,Tech 3alhady,Estesmar 3alhady,Leek Felkora,Bawabet El Wazaif,Ghariba Bas Haqiqia,Tahyees Dotcom,Ma3gonen").split(",").map((x) => x.trim()).filter(Boolean);
const ORG_NAME = ORG_NAMES.join(" / ");
const BLOCKED_ORG = /grand|pavilion|جراند|بافيليون/i;
const POSTGRES = process.env.POSTIZ_DB_CONTAINER || "ereft-postiz-postgres";
const APP = process.env.POSTIZ_APP_CONTAINER || "ereft-postiz";
const MIN_AGE_HOURS = Number(process.env.MIN_AGE_HOURS || 2);
const APPLY = process.argv.includes("--apply");
const LOG = path.join(path.dirname(new URL(import.meta.url).pathname), "cleanup.log");
const SAFE_PATH = /^\/uploads\/\d{4}\/\d{2}\/\d{2}\/[A-Za-z0-9._-]+\.(mp4|mov|webm|jpg|jpeg|png|webp)$/;

function log(msg) {
  const line = `${new Date().toISOString()} ${APPLY ? "APPLY" : "DRY"} ${msg}`;
  console.log(line);
  try {
    fs.appendFileSync(LOG, line + "\n");
  } catch {}
}

/** Runs one read-only SQL query in the Postiz database; returns rows of tab-separated text. */
function sql(query) {
  const out = execFileSync(
    "docker",
    ["exec", "-i", POSTGRES, "sh", "-c", 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t -A -F "\t" -v ON_ERROR_STOP=1'],
    { input: `BEGIN READ ONLY;\n${query}\nCOMMIT;\n`, encoding: "utf8" }
  );
  return out
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && l !== "BEGIN" && l !== "COMMIT");
}

const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
const toUploadPath = (p) => {
  const m = String(p || "").match(/\/uploads\/(.+)$/);
  return m ? `/uploads/${m[1].split("?")[0]}` : "";
};

function main() {
  const orgs = sql(`SELECT id, name FROM "Organization" WHERE name IN (${ORG_NAMES.map(lit).join(", ")}) AND "deletedAt" IS NULL;`).map((r) => {
    const [id, name] = r.split("\t");
    return { id, name };
  });
  if (orgs.length === 0) {
    log(`organization "${ORG_NAME}" not found: nothing to do`);
    return;
  }

  // Every live post of every organization that has media: org, state, publish date, image JSON.
  const uses = new Map(); // upload path -> [{org, state, publishDate}]
  for (const r of sql(
    `SELECT "organizationId", state, to_char("publishDate" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), image FROM "Post" WHERE "deletedAt" IS NULL AND image IS NOT NULL AND image <> '' AND image <> '[]';`
  )) {
    const [postOrg, state, publishDate, image] = r.split("\t");
    let list = [];
    try {
      list = JSON.parse(image);
    } catch {
      continue;
    }
    for (const m of Array.isArray(list) ? list : []) {
      const up = toUploadPath(m?.path);
      if (!up) continue;
      if (!uses.has(up)) uses.set(up, []);
      uses.get(up).push({ org: postOrg, state, publishDate });
    }
  }

  for (const org of orgs) {
    if (BLOCKED_ORG.test(org.name)) {
      log(`organization name "${org.name}" looks like the other business: skipped`);
      continue;
    }

    // Our media (path → media id).
    const ours = new Map();
    for (const r of sql(`SELECT id, path FROM "Media" WHERE "organizationId" = ${lit(org.id)} AND path IS NOT NULL;`)) {
      const [id, p] = r.split("\t");
      const up = toUploadPath(p);
      if (up) ours.set(up, id);
    }

    const now = Date.now();
    let candidates = 0;
    let deleted = 0;
    for (const [up, mediaId] of ours) {
      const u = uses.get(up) || [];
      if (u.length === 0) continue; // not used by a post yet (still uploading or a draft not made): keep
      if (u.some((x) => x.org !== org.id)) {
        log(`keep ${up}: also used by another organization`);
        continue;
      }
      if (!u.every((x) => x.state === "PUBLISHED")) continue; // queued, draft or error: keep for now
      const newest = Math.max(...u.map((x) => Date.parse(x.publishDate) || now));
      if (now - newest < MIN_AGE_HOURS * 3600 * 1000) continue;
      if (!SAFE_PATH.test(up)) {
        log(`keep ${up}: unexpected path`);
        continue;
      }
      candidates++;
      const exists = (() => {
        try {
          execFileSync("docker", ["exec", APP, "test", "-f", up]);
          return true;
        } catch {
          return false;
        }
      })();
      if (!exists) continue; // already gone
      if (!APPLY) {
        log(`would delete ${up} (media ${mediaId}, ${u.length} published post(s))`);
        continue;
      }
      execFileSync("docker", ["exec", APP, "rm", "-f", "--", up]);
      deleted++;
      log(`deleted ${up} (media ${mediaId}, ${u.length} published post(s))`);
    }
    log(`organization "${org.name}": ${ours.size} media, ${candidates} published and old enough, ${deleted} deleted`);
  }
}

try {
  main();
} catch (err) {
  log(`error: ${err.message}`);
  process.exitCode = 1;
}
