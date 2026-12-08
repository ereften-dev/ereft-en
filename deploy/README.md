# عرفت إن؟ on the server: its own Postiz + cleanup

عرفت إن؟ has its **own Postiz**, fully separate from the owner's other business (owner 2026-12-06:
"مش عايز اي حاجة تبقى ليها علاقة بالاتنين ببعض"). It only shares the server machine and Caddy.

| What | Where |
|---|---|
| Address | https://ereft-en.193-122-76-79.sslip.io (Caddy -> 127.0.0.1:4017) |
| Folder on the server | `~/ereft-en-postiz/` (copy of `deploy/postiz/docker-compose.yaml`) |
| Secrets | `~/ereft-en-postiz/.env` (chmod 600; JWT, DB passwords, developer app keys). On the PC: `.env.postiz` (git-ignored) |
| Containers | `ereft-postiz`, `ereft-postiz-postgres`, `ereft-postiz-redis`, `ereft-temporal`, `ereft-temporal-db`, `ereft-temporal-es` (network `ereft-postiz-net`) |
| Organization | `Ereft En` (registration is closed: `DISABLE_REGISTRATION=true` in .env) |
| Developer apps (عرفت إن accounts only) | Google Cloud project `ereft-en-postiz` (YouTube, in production), Meta app `Ereft En Postiz` (`1518658911325178`, Facebook + Instagram, Live), Meta app `Ereft En Threads` (`1044305732036186` / Threads App ID `4693941637543366`, `@ereft.en` as accepted Threads Tester, Unpublished mode posts publicly to own account), TikTok app `Ereft En Postiz` (`7716259577787926536`, Sandbox `ereft-en` currently paused in `postiz-routing.json` while Production app is In Review) |
| Legal pages for the apps | `/privacy`, `/terms` and the TikTok verification file, served by Caddy from `/srv/ereft-en-legal/` |

Change a key: edit `~/ereft-en-postiz/.env` (back it up first), then `cd ~/ereft-en-postiz && docker compose up -d postiz`.

## What runs

| What | Where |
|---|---|
| Script | `~/ereft-en-cleanup/postiz-cleanup.mjs` (copy of `deploy/postiz-cleanup.mjs`) |
| Log | `~/ereft-en-cleanup/cleanup.log` |
| Cron | `15 * * * * cd /home/ubuntu/ereft-en-cleanup && /usr/bin/node postiz-cleanup.mjs --apply` (hourly) |
| Crontab backup before adding it | `~/ereft-en-cleanup/crontab.bak-2026-12-06-1958` |

## What it deletes (and never)

It reads the Postiz database (read-only transaction) and deletes a file only when **all** are true:

1. the file is a `Media` row of the organization `Ereft En` (a name with Grand/Pavilion stops it);
2. every post that uses it is `PUBLISHED`, at least 2 hours ago;
3. no post of any other organization uses it, and none is `QUEUE`, `DRAFT` or `ERROR`;
4. the path is a normal Postiz upload (`/uploads/YYYY/MM/DD/<name>.<ext>`).

It never writes to the database. It works on the عرفت إن؟ Postiz only (containers `ereft-postiz-postgres`
and `ereft-postiz`), so the other project's Postiz and its archive script are not involved.

## Commands

```
ssh -i ~/.ssh/gp_oracle ubuntu@193.122.76.79
cd ~/ereft-en-cleanup && node postiz-cleanup.mjs          # dry run: shows what it would delete
tail -20 ~/ereft-en-cleanup/cleanup.log
```

Update the script: copy `deploy/postiz-cleanup.mjs` to `~/ereft-en-cleanup/` (scp), then run the dry run.
Remove it: `crontab -e`, delete the two `ereft-en` lines.
