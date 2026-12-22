#!/usr/bin/env node
/**
 * Daily report of the 4 projects (owner 2026-12-20): one table per project,
 * one row per video published that Cairo day, one column per platform with its engagement.
 *
 *   node scripts/daily-report.mjs              today (Cairo)
 *   node scripts/daily-report.mjs 2026-12-19   a given day
 *
 * Reads posts and per-post numbers from the self-hosted Postiz over SSH (the API keys never leave
 * the server). Writes reports/daily-YYYY-MM-DD.md and prints it.
 * Needs the SSH key ~/.ssh/gp_oracle. Postiz does not give numbers for TikTok (uploaded by hand): shown as "يدوي".
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { ROOT } from "./lib/env.mjs";

const HOST = "ubuntu@193.122.76.79";
const KEY = path.join(os.homedir(), ".ssh", "gp_oracle");
const BASE = "https://ereft-en.193-122-76-79.sslip.io/api/public/v1";
const BRANDS = [
  ["Ereft En", "عرفت إن؟"],
  ["Tech 3alhady", "تكنولوجيا على الهادي"],
  ["Estesmar 3alhady", "استثمار على الهادي"],
  ["Leek Felkora", "ليك في الكورة؟"],
  ["Bawabet El Wazaif", "بوابة الوظائف"],
  ["Ghariba Bas Haqiqia", "غريبة بس حقيقية"],
];
const PLATFORMS = [
  ["facebook", "فيسبوك"],
  ["instagram", "إنستجرام"],
  ["youtube", "يوتيوب"],
  ["threads", "Threads"],
];
const FS = "\u001f";

const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
const day = process.argv[2] || cairoToday();
if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Give the day as YYYY-MM-DD.");

// Runs on the server: one line per post, with its numbers from the Postiz API.
const remote = `
set -u
DAY='${day}'
PSQL() { docker exec ereft-postiz-postgres psql -U ereft -d ereft_postiz -At -F $'\\x1f' -c "$1"; }
for NAME in ${BRANDS.map(([n]) => `'${n}'`).join(" ")}; do
  OID=$(PSQL "select id from \\"Organization\\" where name='$NAME'" | head -1)
  [ -z "$OID" ] && continue
  KEY=$(PSQL "select \\"apiKey\\" from \\"Organization\\" where id='$OID'" | head -1)
  PSQL "select p.id, i.\\"providerIdentifier\\", p.state, to_char((p.\\"publishDate\\" at time zone 'UTC') at time zone 'Africa/Cairo','HH24:MI'), coalesce(p.\\"group\\",''), replace(replace(split_part(p.content, E'\\n', 1),E'\\r',' '),'${FS}',' '), coalesce(p.\\"releaseURL\\",''), coalesce(left(replace(p.error,E'\\n',' '),120),'') from \\"Post\\" p join \\"Integration\\" i on i.id=p.\\"integrationId\\" where p.\\"organizationId\\"='$OID' and p.\\"deletedAt\\" is null and p.\\"parentPostId\\" is null and ((p.\\"publishDate\\" at time zone 'UTC') at time zone 'Africa/Cairo')::date='$DAY' order by p.\\"publishDate\\"" | while IFS=$'\\x1f' read -r ID PROV STATE TM GRP TITLE URL ERR; do
    STATS=''
    if [ "$STATE" = "PUBLISHED" ]; then STATS=$(curl -s -m 25 -H "Authorization: $KEY" "${BASE}/analytics/post/$ID?date=7" | tr -d '\\n\\r'); fi
    printf '%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\x1f%s\\n' "$NAME" "$ID" "$PROV" "$STATE" "$TM" "$GRP" "$TITLE" "$URL" "$ERR" "$STATS"
  done
done
`;

const raw = execFileSync("ssh", ["-o", "BatchMode=yes", "-i", KEY, HOST, "bash -s"], { input: remote, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const posts = raw
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [org, id, provider, state, time, group, title, url, error, stats] = line.split(FS);
    return { org, id, provider, state, time, group, title, url, error, stats };
  });

/** One short text with the numbers Postiz returned for a post. */
function numbers(p) {
  if (p.state === "ERROR") return "❌ فشل";
  if (p.state !== "PUBLISHED") return p.state === "QUEUE" ? "⏳ في الدور" : p.state;
  let list;
  try { list = JSON.parse(p.stats || "[]"); } catch { list = []; }
  if (!Array.isArray(list) || !list.length) return "✅ (لسه مفيش أرقام)";
  const pick = (re) => {
    const hit = list.find((x) => re.test(String(x.label)));
    return hit ? Number(hit.total) || 0 : null;
  };
  const views = pick(/view|impression|plays?/i);
  const likes = pick(/like|reaction/i);
  const comments = pick(/comment|repl/i);
  const shares = pick(/share|repost|quote/i);
  const parts = [];
  if (views !== null) parts.push(`👁 ${views}`);
  if (likes !== null) parts.push(`❤ ${likes}`);
  if (comments !== null) parts.push(`💬 ${comments}`);
  if (shares !== null) parts.push(`↗ ${shares}`);
  const total = [views, likes, comments, shares].reduce((a, b) => a + (b || 0), 0);
  return { text: parts.join(" · ") || "✅", total };
}

const out = [`# التقرير اليومي — ${day}`, "", "_الأرقام من المنصات نفسها عن طريق Postiz لحظة التقرير؛ الفيديوهات الجديدة بتكبر بعد كام ساعة._", ""];
const grand = { videos: 0, views: 0, likes: 0, comments: 0 };

for (const [orgName, label] of BRANDS) {
  const mine = posts.filter((p) => p.org === orgName);
  // One row per video: the posts of one video go out in the same minute (the group id differs per platform).
  const rows = new Map();
  for (const p of mine) {
    const key = p.time + (/\/stories\//.test(p.url) ? "|story" : "");
    if (!rows.has(key)) rows.set(key, { time: p.time, title: p.title, by: {} });
    const r = rows.get(key);
    r.by[p.provider] = p;
    if (p.time < r.time) r.time = p.time;
    if (p.provider === "youtube" || p.provider === "facebook") r.title = p.title || r.title;
  }
  const list = [...rows.values()].sort((a, b) => a.time.localeCompare(b.time));
  const published = mine.filter((p) => p.state === "PUBLISHED").length;
  const failed = mine.filter((p) => p.state === "ERROR").length;
  out.push(`## ${label}`, "");
  out.push(`**${list.length}** فيديو · **${published}** بوست نزل${failed ? ` · ❌ ${failed} فشل` : ""}`, "");
  if (!list.length) { out.push("_مفيش بوستات النهارده._", ""); continue; }
  out.push(`| # | الساعة | الفيديو | ${PLATFORMS.map(([, n]) => n).join(" | ")} |`, `|---|---|---|${PLATFORMS.map(() => "---").join("|")}|`);
  list.forEach((r, i) => {
    grand.videos += 1;
    const cells = PLATFORMS.map(([id]) => {
      const p = r.by[id];
      if (!p) return "—";
      const n = numbers(p);
      const text = typeof n === "string" ? n : n.text;
      if (typeof n !== "string") {
        const get = (re) => { try { const l = JSON.parse(p.stats || "[]").find((x) => re.test(String(x.label))); return l ? Number(l.total) || 0 : 0; } catch { return 0; } };
        grand.views += get(/view|impression|plays?/i);
        grand.likes += get(/like|reaction/i);
        grand.comments += get(/comment|repl/i);
      }
      return p.url ? `[${text}](${p.url})` : text;
    });
    const isStory = Object.values(r.by).some((p) => /\/stories\//.test(p.url));
    const title = ((isStory ? "📱 ستوري: " : "") + (r.title || "")).replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 70);
    out.push(`| ${i + 1} | ${r.time} | ${title} | ${cells.join(" | ")} |`);
  });
  out.push("");
}

out.push("## الإجمالي", "", `- الفيديوهات: **${grand.videos}**`, `- مشاهدات: **${grand.views}** · لايكات: **${grand.likes}** · تعليقات: **${grand.comments}**`, "", "_تيك توك بيترفع يدوي، فمش في الجداول._", "");

const dir = path.join(ROOT, "reports");
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `daily-${day}.md`);
fs.writeFileSync(file, out.join("\n"));
console.log(out.join("\n"));
console.log(`\n(saved: ${file})`);
