# ereft-en ("عرفت إن؟") task list (Claude, Codex, Gemini)

Status marks: `[ ]` not started, `[~] <Agent>` in progress, `[x] <Agent> <date>` done, `[!]` blocked (write why).
Write every request here **before** starting. Keep the owner's own words where possible.

---

## Now
- [ ] Owner decides: start with the channel list in `config/sources.json` or with a local test render (`reel-9x16.mp4`).
- [ ] Owner decides: Postiz Cloud, or the Postiz already used by the owner's other project (then `POSTIZ_ALLOWED_INTEGRATION_IDS` = only the "عرفت إن؟" channels).

- [x] Claude 2026-12-05: "مش محتاجين نكتب مصدر الخبر" — remove the source line from the video (`studio/src/NewsReel.tsx`); keep the date.
- [x] Claude 2026-12-05: "شيله منها كمان" — no source in the social captions either (`scripts/select-and-script.mjs`). The internal `social-copy.md` still notes the source for the owner.

## Later / ideas (not started, the owner decides)
- Install `studio/` packages and do a local dry run.
- Polish the look of `studio/src/NewsReel.tsx`.
- Make the GitHub repo and add the secrets (`GEMINI_API_KEY`, `POSTIZ_URL`, `POSTIZ_API_KEY`); a private repo has 2,000 free Actions minutes a month.

---

## Done
- [x] Gemini 2026-12-05 (recorded by Claude from the Antigravity chats): the whole factory built (fetchers, Gemini script and voice-over, Remotion template, Postiz publishing, GitHub Actions every 3 hours). Not run or published yet.
- [x] Claude 2026-12-05: project files added (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `TASKS.md`, `CHANGES.md`) and git started (local only).
