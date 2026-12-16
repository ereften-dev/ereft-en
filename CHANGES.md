# ereft-en ("عرفت إن؟") change log

Newest at the bottom. One line per change: `YYYY-MM-DD HH:MM | agent | what changed | where`.

2026-12-05 | Gemini | Factory built: scripts, studio, config, GitHub workflow (recorded by Claude) | ereft-en
2026-12-05 | Claude | Project files added (AGENTS, CLAUDE, GEMINI, TASKS, CHANGES), git started | ereft-en
2026-12-05 | Claude | Removed the source name from the video footer; date stays | studio/src/NewsReel.tsx
2026-12-05 | Claude | Social captions no longer mention the source (Gemini prompt + fallback) | scripts/select-and-script.mjs
2026-12-05 | Claude | TASKS: owner wants one step at a time; new GitHub + Gmail accounts noted; Postiz on hold | TASKS.md
2026-12-05 | Claude | 3-hour automatic run turned off until the owner tests by hand | .github/workflows/news-factory.yml
2026-12-05 | Claude | Pushed to GitHub ereften-dev/ereft-en (private), branch main | git remote origin
2026-12-05 | Claude | GEMINI_API_KEY secret added on GitHub by the owner (recorded) | TASKS.md
2026-12-05 | Claude | Gemini models -> gemini-3.5-flash-lite (text) and gemini-3.8-flash-lite-tts (voice); old ones shut down | .env.example, workflow, brand.json, scripts
2026-12-05 | Claude | Noted: chosen Gemini models are free tier; keep billing off | TASKS.md
2026-12-05 | Claude | RSS reader unwraps CDATA (BBC works); Telegram channels fixed: ajanews, AlArabiya, alqaheranews, alhadath_brk; Sky News Telegram off | scripts/fetchers/rss.mjs, config/sources.json
2026-12-05 | Claude | Telegram: photos, video frames, link pictures, article link; no t.me logo as picture; &rlm; removed | scripts/fetchers/telegram.mjs, scripts/prepare-media.mjs, scripts/lib/env.mjs
2026-12-05 | Claude | Render now runs inside studio/ (first GitHub test failed there); checked with a local render | scripts/run-factory.mjs
2026-12-05 | Claude | Second GitHub test run worked end to end (video made, story recorded) | TASKS.md
2026-12-05 | Claude | Bigger pictures from Sky News (1900x1069) and BBC (1536) instead of thumbnails | scripts/fetchers/rss.mjs
2026-12-05 | Claude | New motion graphics and fonts (Alexandria + IBM Plex Sans Arabic, bundled) in the video template | studio/src/NewsReel.tsx, studio/public/fonts, studio/package.json
2026-12-06 | Claude | Third GitHub test run with the new template worked; issues noted | TASKS.md
2026-12-06 | Claude | Gemini script strictly fact-locked (no invented lines); shortest video 12 s | scripts/select-and-script.mjs, config/brand.json
2026-12-06 | Claude | Pictures under 600 px (short side) are no longer used (Telegram 180-320 px stills looked blurry and carried other channels logos) | scripts/prepare-media.mjs
2026-12-06 | Claude | Egypt first: Gemini prefers prices, government decisions and Egyptian football; 30 news sent (18 places kept for Egyptian channels) | scripts/select-and-script.mjs
2026-12-06 | Claude | Egyptian sources added: اليوم السابع (3 sections), مصراوي (Egypt, economy, sports; old 404 link off), المصري اليوم; الشروق and الأهرام have no working RSS, added but off | config/sources.json
2026-12-06 | Claude | RSS reader understands Arabic dates (اليوم السابع: "الأحد، 06 ديسمبر 2026 12:00 ص") | scripts/fetchers/rss.mjs
2026-12-06 | Claude | Gemini also gives a hook question, a viewers' question, the key number and the place; code keeps the number/place only if written in the news | scripts/select-and-script.mjs
2026-12-06 | Claude | Breaking news only if another outlet reports it (else Gemini picks again once, else no video) | scripts/select-and-script.mjs, scripts/run-factory.mjs
2026-12-06 | Claude | Persian letters (ک ی) changed to Arabic in everything Gemini writes | scripts/select-and-script.mjs
2026-12-06 | Claude | One fixed brand voice (Zephyr) instead of a random one | scripts/run-factory.mjs, workflow
2026-12-06 | Claude | Pixabay stock video (full screen, looped) then stock photos when the news has no sharp picture; needs PIXABAY_API_KEY secret | scripts/prepare-media.mjs, workflow, .env.example, README.md
2026-12-06 | Claude | Video: hook question in the first 2 s, counting number card, small map with pulsing pin, viewers' question before the outro, full-screen stock video | studio/src/NewsReel.tsx, studio/src/types.ts, studio/src/mena-map.json, scripts/tools/build-mena-map.mjs
2026-12-06 | Claude | Daily segments: gold + dollar, Egyptian league results, top 5 news; new video template and a manual-only workflow with no publishing | scripts/segments.mjs, scripts/run-segment.mjs, config/segments.json, studio/src/SegmentReel.tsx, studio/src/Root.tsx, .github/workflows/daily-segments.yml
2026-12-06 | Claude | Voice never cut by the length cap; pauses shortened and voice sped up 1.15x | scripts/generate-voiceover.mjs, scripts/run-factory.mjs, scripts/run-segment.mjs, studio/src/Root.tsx, config/brand.json
2026-12-06 | Claude | One fixed female voice (Zephyr, Edge backup ar-EG-SalmaNeural); English style note no longer read aloud | scripts/generate-voiceover.mjs, config/brand.json, .github/workflows/news-factory.yml
2026-12-06 | Claude | Wide pictures in a frame; Pixabay vertical only, landmarks and people filtered; search-word split bug fixed | studio/src/NewsReel.tsx, studio/src/types.ts, scripts/prepare-media.mjs
2026-12-06 | Claude | Caption fallback for misspelled field; hook adds no describing words; shorter script limits | scripts/select-and-script.mjs
2026-12-06 | Claude | Segments: shorter prices script, top 5 in عامية, league date + results ticker, bigger rows | scripts/segments.mjs, scripts/run-segment.mjs, studio/src/SegmentReel.tsx
2026-12-06 | Claude | Voice samples workflow: same sentence in every female Gemini voice + Edge Salma, to pick one | .github/workflows/voice-samples.yml, scripts/voice-samples.mjs, scripts/generate-voiceover.mjs (exports)
2026-12-06 | Claude | Stock pictures: no famous cities/towers/skyscrapers; subtitles never cross a sentence; league caption no "النهاردة" for another day | scripts/prepare-media.mjs, scripts/select-and-script.mjs, scripts/generate-voiceover.mjs, scripts/segments.mjs
2026-12-06 | Claude | Voices: Autonoe and Gacrux take turns (owner picked them from the samples), replacing Zephyr | config/brand.json, scripts/generate-voiceover.mjs, scripts/run-factory.mjs, scripts/run-segment.mjs, .github/workflows/news-factory.yml

2026-12-06 | Gemini | GitHub Actions fast-fail preflight (`--preflight`) + `actions/cache@v4` for `studio/node_modules` & Remotion browser | .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml, scripts/run-factory.mjs
2026-12-06 | Gemini | Gold & dollar delta vs yesterday (`state/last-prices.json`, green/red badge on PriceRow, spoken change in Egyptian Arabic, workflow commit step) | scripts/segments.mjs, studio/src/SegmentReel.tsx, studio/src/types.ts, .github/workflows/daily-segments.yml
2026-12-06 | Gemini | Sound design upgrade: mood-aware news beds (`urgent`/`sports`/`economy`/`default`), procedural `whoosh.wav`, `pop.wav`, `outro-sting.wav`, and audio ducking | scripts/generate-sfx.mjs, studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, scripts/run-factory.mjs, scripts/run-segment.mjs
2026-12-06 | Gemini | Auto 9:16 cover thumbnails (`cover.png`) via Remotion Stills (`EreftEnNewsCover`, `EreftEnSegmentCover`) + Artifact upload | studio/src/Cover.tsx, studio/src/Root.tsx, scripts/run-factory.mjs, scripts/run-segment.mjs, .github/workflows/*.yml
2026-12-06 | Gemini | New daily/weekly segments: `weather` (Open-Meteo Egypt), `fixtures` (today's football matches in Cairo time), `weekly` (Friday top 5 summary) + WeatherRow/FixtureRow UI | config/segments.json, scripts/segments.mjs, scripts/run-segment.mjs, studio/src/SegmentReel.tsx, .github/workflows/daily-segments.yml2026-12-06 | Claude | New segments: currencies, prayer/imsakiya, Google trends, on this day, fuel price change, seasons countdown; weather in عامية; fixtures sorted with Salah/Marmoush first; weekly = 7 stories; stat and event rows | scripts/segments-extra.mjs, scripts/segments.mjs, scripts/run-segment.mjs, config/segments.json, studio/src/SegmentReel.tsx, studio/src/types.ts, .github/workflows/daily-segments.yml
2026-12-06 | Claude | History cleaned (other-business mentions, author name) and force-pushed; repo switched to Public | git history, AGENTS.md, README.md, .env.example, scripts/publish-postiz.mjs

2026-12-06 | Gemini | Fix GitHub Actions rebase error (`--autostash`) when `npm install` dirties working tree before pushing state files | .github/workflows/daily-segments.yml, .github/workflows/news-factory.yml

2026-12-06 | Gemini | Fix `SegmentCover` preview badges for `stat` (prayer/seasons) and `event` (onthisday) rows so `undefined` never appears on `cover.png` | studio/src/Cover.tsx

2026-12-06 | Gemini | Ban syringes/needles/injections/drugs/weapons in Pixabay stock tags (`BANNED_TAGS`) after news-8 money-in-syringe photo | scripts/prepare-media.mjs2026-12-06 | Claude | Noted the new Instagram account ereft.en and what is left (Arabic name, Business, link to the Facebook Page) | TASKS.md
2026-12-06 | Claude | Noted the new TikTok account @ereft.en | TASKS.md
2026-12-06 | Claude | Postiz publishing fails closed (allow-list required, other-business names blocked, org check), draft by default, keeps media path; Postiz step added to segments workflow | scripts/publish-postiz.mjs, config/postiz-routing.json, .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml
2026-12-06 | Claude | Server: hourly cleanup deletes only published عرفت إن؟ videos from the Postiz uploads (read-only DB checks), crontab backed up | deploy/postiz-cleanup.mjs, deploy/README.md, server ~/ereft-en-cleanup + crontab
2026-12-06 | Claude | عرفت إن؟ got its own Postiz on the server (own DB, uploads, Temporal, developer apps; Caddy address ereft-en.193-122-76-79.sslip.io, legal pages); 4 channels connected and allow-listed; TikTok private until app review; cleanup moved to the new Postiz | deploy/postiz/docker-compose.yaml, deploy/README.md, deploy/postiz-cleanup.mjs, config/postiz-routing.json, scripts/publish-postiz.mjs, .gitignore, server ~/ereft-en-postiz + /etc/caddy/Caddyfile
2026-12-06 | Claude | First Postiz test (draft): 4 drafts made on the عرفت إن؟ channels only, in its own Postiz | TASKS.md (GitHub run 47697931804)
2026-12-06 | Claude | First live Postiz run: YouTube, Facebook, Instagram published; TikTok needs app review (unaudited app posts only to private accounts) | TASKS.md (GitHub run 47698613541)
2026-12-06 | Claude | Postiz: publish now by default; every video also posted as a Facebook and Instagram Story | scripts/publish-postiz.mjs, config/postiz-routing.json, .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml
2026-12-06 | Claude | Automatic schedules ON: news every hour, daily segments on their times, all publish now | .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml, README.md, AGENTS.md
2026-12-06 | Claude | Postiz public API limit 30 -> 300 posts/hour (hourly runs + stories went over it); stories for the first 2 videos | deploy/postiz/docker-compose.yaml, server ~/ereft-en-postiz
2026-12-06 | Claude | Voice samples can record Autonoe and Gacrux on every Gemini voice model (--models=auto), to find more free voices a day | scripts/voice-samples.mjs, .github/workflows/voice-samples.yml
2026-12-06 | Claude | Voice: each brand voice tries the Gemini models the owner approved (each has its own free daily limit) before the Edge backup | config/brand.json, scripts/generate-voiceover.mjs
2026-12-07 | Claude | Automatic times for prayer (3:30), currencies (9:05), trends (19:00), on this day (20:00) | .github/workflows/daily-segments.yml
2026-12-07 | Claude | Eight new segments (quiz, pros, gold alert, warning, wallet, numbers, league table, difference) with times; quiz and difference fact-checked by a second model | scripts/segments-more.mjs, scripts/segments-extra.mjs, scripts/run-segment.mjs, scripts/generate-sfx.mjs, config/segments.json, .github/workflows/daily-segments.yml
2026-12-07 | Claude | Safe area: all text and boxes kept away from the platform buttons, top bar and caption | studio/src/safe.tsx, studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, studio/src/types.ts
2026-12-07 | Claude | Gemini JSON calls retry on broken JSON or busy server (a quiz test failed on broken JSON); test state removed | scripts/segments-extra.mjs, state/
2026-12-07 | Claude | Silent segments (text + music, no voice): quiz, league table, Egypt in numbers, seasons | config/segments.json, scripts/run-segment.mjs, studio/src/SegmentReel.tsx, studio/src/types.ts

2026-12-07 | Gemini | Expand `numberToEgyptianArabic` (hundreds/thousands/millions/decimals) + add Egyptian pronunciation map and Gemini Text diacritizer before Edge TTS fallback | scripts/generate-voiceover.mjs
2026-12-07 | Claude | ElevenLabs removed at the owner's request (the free plan needs a credit line in the caption): code reverted, GitHub secret ELEVENLABS_API_KEY deleted. Backup stays Edge Salma | scripts/generate-voiceover.mjs, scripts/run-factory.mjs, scripts/run-segment.mjs, scripts/voice-samples.mjs, config/brand.json, .github/workflows/*.yml

2026-12-07 | Claude | Test script for Gemini Live voice models as a backup voice (voice-samples models=live); nothing in the videos changed | scripts/live-voice-test.mjs, .github/workflows/voice-samples.yml

2026-12-07 | Claude | Fewer posts while the pages are new (owner): news every 2 hours; paused schedules for Egypt in numbers, pros, quiz, difference, trends, top 5 (still runnable by hand) | .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml

2026-12-07 | Claude | YouTube daily cap: at most 5 YouTube videos a day (Cairo), none before 9:00 Cairo; counted from Postiz posts that did not fail | scripts/publish-postiz.mjs, config/postiz-routing.json

2026-12-07 | Claude | Stories only for the important videos (prices, currencies, weather, fixtures, breaking news), config storiesFor | scripts/publish-postiz.mjs, config/postiz-routing.json

2026-12-07 23:03 | Gemini | Baked 9:16 cover (`NewsCover`/`SegmentCover`) into frames 0..4 (0.16s) of every video + added `thumbnailTimestamp: 50` for Instagram/TikTok in Postiz publisher | studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, scripts/publish-postiz.mjs

2026-12-07 | Claude | YouTube cap now 8 in any rolling 24 hours (YouTube blocked after 9 on 2026-12-06), still none before 9:00 Cairo; channel phone-verified by the owner | scripts/publish-postiz.mjs, config/postiz-routing.json
2026-12-08 00:41 | Gemini | Added Facebook rate-limit & error-cooldown guard (`maxPer24h: 6`, `minGapMinutes: 180`, `errorCooldownMinutes: 360`, `disableStories: true`) | config/postiz-routing.json, scripts/publish-postiz.mjs
2026-12-08 01:31 | Gemini | Raised YouTube rolling 24h cap (`youtube.maxPer24h`) from 8 to 15 | config/postiz-routing.json

2026-12-08 15:50 | Gemini | Paused TikTok until app approval, set Facebook to 15 posts + 15 stories per 24h (all videos as FB stories, 180m error cooldown), and raised YouTube rolling 24h cap to 20 | config/postiz-routing.json, scripts/publish-postiz.mjs, TASKS.md
2026-12-08 16:07 | Gemini | Added automatic retry + free backup Gemini text models (gemini-3.8-flash, gemini-2.5-flash-lite) on 503/429/timeout and GET retry on fetchWithTimeout | scripts/lib/env.mjs, scripts/select-and-script.mjs, scripts/segments.mjs, scripts/segments-extra.mjs, TASKS.md
2026-12-08 16:29 | Claude | Moved news and segment cover contents (brand pill, category, title, rows, tagline/date) inside the safe area; segment covers show up to 5 rows | studio/src/Cover.tsx, TASKS.md
2026-12-08 16:31 | Gemini | Connected Threads (@ereft.en) on Ereft En Postiz (meta app Ereft En Threads) and added its integration ID cmxesqd9w0001pd7dvdcke26f to allowedIntegrationIds | config/postiz-routing.json, TASKS.md

2026-12-08 16:33 | Gemini | Synced handover docs (TASKS.md, deploy/README.md) with Threads app details, TikTok pause/review status, and Instagram healthy status | TASKS.md, deploy/README.md
2026-12-08 16:42 | Gemini | Paused Facebook for 48h cooldown (Meta Sentry 368/1390008), pre-configured safe warm-up (6 posts/24h, 180m gap, 1440m error cooldown, stories off), and generalized channel/story disabled check | config/postiz-routing.json, scripts/publish-postiz.mjs, TASKS.md
2026-12-08 18:22 | Claude | Lowered YouTube rolling 24h cap from 20 to 9 (YouTube blocks the new channel after ~10 uploads/24h) | config/postiz-routing.json, TASKS.md
2026-12-10 00:38 | Claude | New manual workflow: publish the video of an earlier run to one channel (optionally past our YouTube cap for that video) | .github/workflows/republish.yml, scripts/publish-postiz.mjs, TASKS.md
2026-12-10 00:45 | Claude | Published the petrol price rise video (run 48422435729) on YouTube, Instagram and Threads, checked first | TASKS.md
2026-12-11 20:31 | Claude | New opening (the fact very big from the first moment, no logo intro, no عرفت إن first), story choice prefers what touches people directly, YouTube 8 per 24h with a 90 min gap and no daily segments | scripts/select-and-script.mjs, scripts/publish-postiz.mjs, scripts/segments*.mjs, scripts/run-*.mjs, studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, config/postiz-routing.json, TASKS.md
2026-12-11 20:40 | Claude | After the first sample: script and opening must be rewritten in Egyptian (no copied fusha title), number in the opening, routine small gold/dollar moves are not picked | scripts/select-and-script.mjs
2026-12-11 20:50 | Claude | Facebook back on (6/24h, 180m gap, from 9:00, never posts if the checks fail), Instagram 8/24h 60m gap (prayer, weather always), Threads 6/24h 120m gap with Egyptian text + question + one hashtag; news runs 8 a day in daytime; league results next morning, table 10:20 | scripts/publish-postiz.mjs, scripts/select-and-script.mjs, config/postiz-routing.json, .github/workflows/news-factory.yml, .github/workflows/daily-segments.yml, AGENTS.md, TASKS.md
2026-12-13 07:25 | Claude | Egyptian news only; YouTube titles in search words; gap-held posts scheduled instead of lost (YouTube gap 75); news sites' own pictures kept (wide 620 px+, Masrawy original size); own colours and background for each daily segment | scripts/select-and-script.mjs, scripts/publish-postiz.mjs, scripts/prepare-media.mjs, scripts/run-segment.mjs, config/postiz-routing.json, studio/src/themes.tsx, studio/src/SegmentReel.tsx, studio/src/Cover.tsx, studio/src/NewsReel.tsx, studio/src/types.ts, TASKS.md
2026-12-16 06:55 | Gemini | Added Multi-Brand support (`--brand=<slug>`) and first new brand `tech-3alhady` («تكنولوجيا على الهادي»): Cyber Tech visual theme, 9 verified Tech/AI RSS feeds, tech Egyptian Arabic news prompt, automated fact-checked tech explainers (`whatis`/`compare`/`techtip`), male+female voice sample preset, and manual test workflow (no publish, `ereft-en` untouched) | scripts/lib/brand.mjs, brands/tech-3alhady/*, scripts/fetchers/index.mjs, scripts/select-and-script.mjs, scripts/run-factory.mjs, scripts/run-tech-explainer.mjs, scripts/publish-postiz.mjs, scripts/voice-samples.mjs, studio/src/types.ts, studio/src/themes.tsx, studio/src/Cover.tsx, studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, .github/workflows/tech-3alhady.yml, TASKS.md
2026-12-16 07:10 | Gemini | Removed outer edge frame (`inset: 28`) from all covers for strict Safe Zone compliance and redesigned `cyber-tech` NewsCover with a centered Cyber Glass Card | studio/src/Cover.tsx, CHANGES.md
2026-12-16 16:50 | Gemini | Adopted Logo #6 (Chill Cyber Astronaut sipping neon coffee) for `tech-3alhady` (`brands/tech-3alhady/logo.jpg`, `studio/public/brands/tech-3alhady-logo.jpg`) and wired `brandLogo` into covers, top brand pills, and outro | brands/tech-3alhady/brand.json, brands/tech-3alhady/logo.jpg, studio/public/brands/tech-3alhady-logo.jpg, scripts/run-factory.mjs, scripts/run-tech-explainer.mjs, studio/src/types.ts, studio/src/Cover.tsx, studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, CHANGES.md
2026-12-16 17:15 | Gemini | Generated full high-res Brand Kit for `tech-3alhady` (YouTube 2560x1440 banner, Facebook 1640x924 cover, 1024x1024 avatar, ready-to-paste social bios, and downloadable ZIP bundle) | brands/tech-3alhady/brand-kit/*, CHANGES.md
2026-12-16 18:56 | Gemini | Created isolated Postiz organization `Tech 3alhady`, activated `@tech3alhady` Threads Tester, allow-listed all 4 connected `tech-3alhady` channels (IG/FB/YT/Threads) in routing, and wired optional `draft` Postiz publishing step into `tech-3alhady.yml` | brands/tech-3alhady/postiz-routing.json, .github/workflows/tech-3alhady.yml, CHANGES.md
2026-12-16 19:01 | Gemini | Updated `postiz-cleanup.mjs` (repo + server `~/ereft-en-cleanup/` with backup) to clean published media for both `Ereft En` and `Tech 3alhady` organizations | deploy/postiz-cleanup.mjs, server ~/ereft-en-cleanup, CHANGES.md
2026-12-16 19:20 | Gemini | Fixed Remotion composition ID (`EreftEnSegmentReel` -> `EreftEnSegment`) in `scripts/run-tech-explainer.mjs` | scripts/run-tech-explainer.mjs, CHANGES.md
2026-12-16 19:24 | Gemini | Gave each `tech-3alhady` segment (`cyber-whatis`, `cyber-compare`, `cyber-tip`) its own distinct palette, background pattern, watermark mark, card radius, and title alignment | studio/src/themes.tsx, CHANGES.md
2026-12-16 19:50 | Gemini | Set `tech-3alhady` brand voices to `Fenrir`, `Charon`, and `Orus` alternating (owner selection from samples) | brands/tech-3alhady/brand.json, CHANGES.md
2026-12-16 19:58 | Gemini | Enabled automatic daily schedule (6/day Cairo: 3 news + whatis/compare/techtip), live `now` publishing, and duplicate-prevention state commits for `tech-3alhady` | .github/workflows/tech-3alhady.yml, TASKS.md, CHANGES.md
2026-12-16 20:04 | Gemini | Removed `voice-samples` option and step from `tech-3alhady.yml` (owner request) | .github/workflows/tech-3alhady.yml, CHANGES.md
2026-12-16 20:06 | Gemini | Removed legacy `voice-samples.yml` workflow from Actions (owner request) | .github/workflows/voice-samples.yml, CHANGES.md
2026-12-16 20:24 | Gemini | Added `Autonoe` and `Gacrux` alongside `Fenrir`, `Charon`, and `Orus` in `brands/tech-3alhady/brand.json` (5 alternating voices) | brands/tech-3alhady/brand.json, CHANGES.md
2026-12-16 20:31 | Gemini | Removed `republish.yml` workflow from Actions (owner request) | .github/workflows/republish.yml, CHANGES.md
2026-12-16 20:38 | Gemini | Added `aitool` ("أداة AI مجانية النهاردة") segment with distinct pink-violet Cyber theme (`cyber-aitool`), fact-check, YouTube allow-list, and scheduled it for 21:30 Cairo tonight & daily | scripts/run-tech-explainer.mjs, studio/src/themes.tsx, brands/tech-3alhady/postiz-routing.json, .github/workflows/tech-3alhady.yml, CHANGES.md
2026-12-16 20:51 | Gemini | Fixed `StatRow` text overflow & overlapping in `SegmentReel.tsx` (overflow hidden, 2-line clamp on `sub`, auto-sizing `valueText`, shorter `aitool` sub prompt) and cleared old `Tech 3alhady` DRAFT posts in Postiz | studio/src/SegmentReel.tsx, scripts/run-tech-explainer.mjs, CHANGES.md
2026-12-16 20:55 | Gemini | Enlarged `Outro` end-card logo by 50% (230 -> 345px) for branded image logos, added 2-line overflow guard to `HeadlineRow` in `SegmentReel.tsx`, deleted test Run #12 posts on YouTube/Threads/Postiz, and reset `seen-topics.json` for clean republish | studio/src/NewsReel.tsx, studio/src/SegmentReel.tsx, brands/tech-3alhady/state/seen-topics.json, CHANGES.md

2026-12-16 21:40 | Gemini | Added manual-only 16:9 (1920x1080) 5-7 min multi-chapter deep-dive video engine (`deepdive`) for `tech-3alhady`: `TechLongForm` + `TechLongFormCover` (5 chapter layouts, live chapter progress bar, YouTube end-screen), `scripts/run-tech-longform.mjs` (chapter-by-chapter TTS + ffmpeg concat + YouTube chapters + optional live site screenshot), `seen-longform.json`, and manual-only non-publishing workflow step | studio/src/LongFormVideo.tsx, studio/src/Root.tsx, studio/src/types.ts, scripts/run-tech-longform.mjs, brands/tech-3alhady/state/seen-longform.json, .github/workflows/tech-3alhady.yml, TASKS.md, CHANGES.md
