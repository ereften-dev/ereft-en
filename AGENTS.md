# ereft-en: "عرفت إن؟" automatic news video factory

**This is its own project, not the owner's other business.** Read `../AGENTS.md` first for the owner, the hand-over steps and the never-break rules; its section about the owner's other business does not apply here.

## What this project is

- Pulls Egypt and Middle East news from channels (RSS, YouTube, Telegram, optionally Facebook/X through Apify): `scripts/fetchers/`, channel list in `config/sources.json`.
- Gemini picks the story and writes the script in light Egyptian Arabic, Gemini TTS does the voice-over: `scripts/select-and-script.mjs`, `scripts/generate-voiceover.mjs`.
- Remotion renders one 9:16 video with the "عرفت إن؟" template: `studio/src/NewsReel.tsx`, brand in `config/brand.json`.
- Postiz publishes it: `scripts/publish-postiz.mjs`, routing in `config/postiz-routing.json`.
- Runs on **GitHub Actions**: news 9 times a day (9 videos a day on every platform, owner 2026-12-18), so videos come out from about 10:00 to 23:00 Cairo (since 2026-12-11; every channel posts from 9:00 only), daily segments on their own times. Runs started by hand in GitHub publish live at once and are not counted in the limits (owner 2026-12-19): use publish mode `none` or `draft` for tests. Per-channel limits: `config/postiz-routing.json` (`.github/workflows/news-factory.yml`); whole run: `scripts/run-factory.mjs`. News already used: `state/seen-news.json`.
- Setup steps and secrets: `README.md` and `.env.example`.
- Built in Antigravity in the chat "AI Automated Video News System" (under the owner's other project there); also discussed in the chat "عرفت إن".

## Rules (this folder)

1. **Never publish on the accounts of the owner's other business.** If it shares the Postiz of the owner's other project, `POSTIZ_ALLOWED_INTEGRATION_IDS` must list only the "عرفت إن؟" channels.
2. Publishing posts publicly: the first runs use `draft`, and going live (`now`) needs the owner's OK.
3. No GitHub repo, push or secrets change without the owner's OK.
4. Never print `.env` or the Gemini, Postiz, Pexels or Apify keys.

## Files here

| File | What |
|---|---|
| `TASKS.md` | open work |
| `CHANGES.md` | every change with date |
| `README.md` | how the factory works and how to set it up |
