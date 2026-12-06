# عرفت إن؟ on the server: Postiz cleanup

The videos are published through the self-hosted Postiz on the shared Oracle server
(container `gp-content-postiz`, uploads in the Docker volume `gp-content_postiz-uploads`, mounted at `/uploads`).
عرفت إن؟ has its own Postiz **organization** named `عرفت إن؟`: its API key only sees its own channels.

## What runs

| What | Where |
|---|---|
| Script | `~/ereft-en-cleanup/postiz-cleanup.mjs` (copy of `deploy/postiz-cleanup.mjs`) |
| Log | `~/ereft-en-cleanup/cleanup.log` |
| Cron | `15 * * * * cd /home/ubuntu/ereft-en-cleanup && /usr/bin/node postiz-cleanup.mjs --apply` (hourly) |
| Crontab backup before adding it | `~/ereft-en-cleanup/crontab.bak-2026-12-06-1958` |

## What it deletes (and never)

It reads the Postiz database (read-only transaction) and deletes a file only when **all** are true:

1. the file is a `Media` row of the organization `عرفت إن؟` (a name with Grand/Pavilion stops it);
2. every post that uses it is `PUBLISHED`, at least 2 hours ago;
3. no post of any other organization uses it, and none is `QUEUE`, `DRAFT` or `ERROR`;
4. the path is a normal Postiz upload (`/uploads/YYYY/MM/DD/<name>.<ext>`).

It never writes to the database and never touches files of the other organization.
Until the organization `عرفت إن؟` exists it does nothing ("not found: nothing to do").

Note: `~/GP-content/archive-old-uploads.sh` (the other project, daily 03:30) moves every `.mp4` older than 3 days
that is not in a `QUEUE` post to its Drive archive. Our published videos are deleted long before that;
a عرفت إن؟ draft left for more than 3 days would be moved there too.

## Commands

```
ssh -i ~/.ssh/gp_oracle ubuntu@193.122.76.79
cd ~/ereft-en-cleanup && node postiz-cleanup.mjs          # dry run: shows what it would delete
tail -20 ~/ereft-en-cleanup/cleanup.log
```

Update the script: copy `deploy/postiz-cleanup.mjs` to `~/ereft-en-cleanup/` (scp), then run the dry run.
Remove it: `crontab -e`, delete the two `ereft-en` lines.
