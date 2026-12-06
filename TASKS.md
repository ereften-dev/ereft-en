# ereft-en ("عرفت إن؟") task list (Claude, Codex, Gemini)

Status marks: `[ ]` not started, `[~] <Agent>` in progress, `[x] <Agent> <date>` done, `[!]` blocked (write why).
Write every request here **before** starting. Keep the owner's own words where possible.

---

## Now
Owner 2026-12-05: "خلينا نمشي خطوه خطوه" — one step at a time, each only after the owner's OK.
- [x] Claude 2026-12-05: owner made a new GitHub account and a new Gmail for "عرفت إن؟" and the private repo https://github.com/ereften-dev/ereft-en. Folder pushed there (remote `origin`, branch `main`, signed in as `ereften-dev`). The other GitHub sign-in saved on this PC is not used here. No secrets added yet. `assets/brand/` (3 images, not ours) is not pushed.
- [x] Claude 2026-12-05: the owner made a Gemini API key on the new Gmail (Google AI Studio) and added it himself as the `GEMINI_API_KEY` repository secret on GitHub. (A first key was pasted in chat; the owner was told to delete it and make a new one. Not confirmed which key is in the secret.)
- [x] Claude 2026-12-05: "ارخص واحد" — `gemini-2.5-flash` was shut down 2026-12-01 and `gemini-2.5-flash-preview-tts` shuts down 2026-12-18, so both were swapped for the cheapest current ones: text `gemini-3.5-flash-lite`, voice `gemini-3.8-flash-lite-tts` (supports Egyptian Arabic; same 4 voices). Not tested yet: the TTS call still uses the old generateContent request shape; if it fails, the Microsoft Edge voice takes over.
  Owner: "مش الارخص انا عاوز المجانى" — both models are on the Gemini **free tier** (Google may use free-tier content to improve its products). Stay free: never turn on billing in AI Studio for this key. Free daily limits are not on the docs pages; see https://aistudio.google.com/rate-limit.
- [ ] Owner wants the run every **30 minutes** instead of 3 hours, later (not now; the automatic run stays off until a manual test). Before turning it on: a private repo gets 2,000 free Actions minutes a month and 48 runs a day would use far more (measure one run first); a public repo has free minutes.
- [x] Claude 2026-12-05: fetch-only test on the PC (nothing written or published): of 7 channels only Sky News RSS returned news (8 in 18 h). BBC: code bug; Al Jazeera net: no answer from this PC; Masrawy: 404; Telegram AJA_Egypt and skynewsarabia: not public; AlArabiya_Eg: last post 2026-11-17.
- [x] Claude 2026-12-05: "اعمل 1 و 2" — (1) RSS reader now unwraps CDATA, so BBC Arabic works (`scripts/fetchers/rss.mjs`); (2) Telegram: `ajanews` (الجزيرة), `AlArabiya` (العربية), `alqaheranews` (القاهرة الإخبارية) and `alhadath_brk` (الحدث عاجل) work; Sky News has no public Telegram channel (turned off; RSS kept). Retest: 6 channels gave 8 news each = 48 (8 is the per-channel cap), 13 in the last hour.
- [x] Claude 2026-12-05: "أيوه صلحها" — Telegram now picks up photos, the still frame of videos and the picture of shared links; the first article link in a post is kept (`articleUrl`) and a t.me page is never used for a picture (it gives the channel logo); `&rlm;` and similar marks are removed. Retest: 31 of 48 news have a picture (القاهرة الإخبارية 8/8, العربية 7/8; الجزيرة and الحدث عاجل post text only).
  Limits: Telegram videos show "Media is too big" in the public page, so no video file, only its still frame. Telegram pictures are small (about 640 px wide). ara.tv article pages answer 403 to the script.
- [ ] Not asked yet: Masrawy link or another Egyptian site; turn off AlArabiya_Eg.
- [x] Claude 2026-12-05: first manual run on GitHub (run 47570979613, Postiz off): fetch, Gemini script (`gemini-3.5-flash-lite`) and Gemini voice (`gemini-3.8-flash-lite-tts`, voice Sulafat) all worked; the render failed because Remotion was started from the repo root, not `studio/`. Fixed in `scripts/run-factory.mjs` (runs inside `studio/`; also works on Windows). Checked by rendering the same story on the PC: 23 s video OK.
- [x] Claude 2026-12-05: "أيوه صلحها" — blurry pictures: the RSS reader now asks Sky News for 1900x1069 (was 95x53) and BBC for 1536 wide (was 240) (`biggerImageUrl` in `scripts/fetchers/rss.mjs`). Checked: all pictures download (47-734 KB) and a rendered frame is sharp. Telegram pictures stay about 640 wide (no bigger copy offered).
- [x] Claude 2026-12-05: second GitHub run (Postiz off) worked end to end: 25 s video `reel-9x16.mp4` (4.5 MB) in the artifact; the bot recorded the story in `state/seen-news.json` (pulled to the PC). Render took about 1.5 minutes.
- [x] Claude 2026-12-05: "عاوز الفيديو يكون فيه موشن جرفيك شويه اكتر واحترافى شويه" + "وغير الخط" — `studio/src/NewsReel.tsx` rewritten: intro (gold "؟" pop + two sweeping bars), top bar slides in, headline panel wipes in with words rising one by one and a light sweep, captions light up word by word with the voice, news ticker at the bottom (label + date + crawling `tickerText`), image crossfades, outro wipe with spinning ring. Fonts: Alexandria (titles) and IBM Plex Sans Arabic (text), shipped in `studio/public/fonts` (no download at render). Local test render: 23 s video in 71 s. Not yet run on GitHub.
- [x] Claude 2026-12-06: third GitHub run (Postiz off) with the new template worked: breaking story from القاهرة الإخبارية (Telegram picture), fonts and motion render fine on GitHub; story recorded and pulled.
- [x] Claude 2026-12-06: "أيوه صلحه" — Gemini prompt is now strictly fact-locked (every line must restate a fact in the item; no filler like investigations or officials; short item = short script, 20-85 words, 2-6 lines + CTA; same rule for headline, ticker and captions) in `scripts/select-and-script.mjs`. Shortest video lowered from 18 to 12 s (`config/brand.json`) so a short script has no dead air. Not tested with Gemini yet (the key is only on GitHub): test with a manual run using the one-line Hormuz story.
- [x] Claude 2026-12-06: "والصوره مغبشه" — run 3's picture was a Telegram 180x320 video still (Telegram's public pages give 180-320 px), blown up 6x, and it is the channel's own designed graphic (their logo + their headline baked in). `scripts/prepare-media.mjs` now measures every downloaded picture and drops any whose short side is under 600 px; the video then uses the next option (article picture, Pexels if a key is set, else the plain motion background). Checked: Hormuz story -> plain background, sharp, no other channel's logo; Sky story -> 1900x1069 picture kept.
- [ ] Owner decides: add a free Pexels key (`PEXELS_API_KEY` secret) so stories without a good picture get a stock photo instead of the plain background.
- [ ] Seen in run 3: (a) Gemini added a line not in the source ("التحقيقات والجهات الرسمية بتكثف متابعة التفاصيل…"), the source was one sentence; (b) the Telegram picture carries the channel's own logo (القاهرة الإخبارية), so the source shows on screen.
- [ ] Seen in run 2: Gemini wrote a Persian letter in the caption ("شارکنا" with ک); the same Sky News story was picked again because run 1 failed before recording it (expected).
- [x] Claude 2026-12-05: "اقفله لحد ما نجرب" — the 3-hour automatic run is off (commented out in `.github/workflows/news-factory.yml`); runs only by hand from Actions until the owner says to turn it back on.
- [ ] Owner decides: start with the channel list in `config/sources.json` or with a local test render (`reel-9x16.mp4`).
- [x] Claude 2026-12-06: "نفذهم كلهم واوعا تنسا حاجه منهم" — the 8 content ideas:
  1. Egypt first: Gemini prefers prices, dollar, gold, petrol, government decisions, Egyptian football; add Egyptian sources (اليوم السابع, مصراوي fixed link, الشروق, الأهرام).
  2. Fixed daily segments: gold + dollar price in the morning (animated numbers), Egyptian league results at night, "أهم 5 أخبار النهاردة" at the end of the day.
  3. Stock video/photo backgrounds instead of the plain background: Pixabay (Pexels stopped giving keys); the owner adds the `PIXABAY_API_KEY` secret.
  4. A big counting number when the story has a number; a small map with a pulsing pin when it is about a place.
  5. Hook in the first 2 seconds: a big bold question from the story before the headline.
  6. Breaking news only if at least 2 channels report it.
  7. One fixed brand voice instead of a random one.
  8. An engagement question on screen before the outro.
  Done (details in CHANGES.md). Checked on the PC: Egyptian feeds fetch (اليوم السابع with pictures; مصراوي and المصري اليوم text only), test renders of hook / number / map / question / stock video, a full prices video and a league frame.
  Not tested yet (keys are only on GitHub): Gemini's new fields and Egypt-first choice, the 2-channel breaking rule with real news, Pixabay (no key yet), the top 5 (needs Gemini).
  Limits: الشروق and الأهرام have no working RSS (off). Gold is the world price in pounds without workmanship, and the dollar is the world mid rate updated once a day, not the bank rate; both say so on screen. The free league data (TheSportsDB) has only the Egyptian Premier League.
- [ ] Owner: make a free Pixabay account, copy the key from https://pixabay.com/api/docs/ and add it as the `PIXABAY_API_KEY` repository secret.
- [ ] Owner decides: turn on the daily segment times (9:00 prices, 22:00 top 5, 23:30 league, Cairo) in `.github/workflows/daily-segments.yml` after testing them by hand.
- [~] Claude 2026-12-06: owner: "نظبط postiz عشان ننشر الفيديوهات اول ما تتعمل فى github، نتاكد ان الفيديوهات هتتنشر على قنوات عرفت ان بس، والفيديو اللى يتنشر يتمسح من السيرفر" + "نكتب ديسكريبشن وهاشتاجز لكل فيديو خاص بيه" (already: Gemini writes caption + hashtags per video in social-copy.json; publish uses them).
  Done: publishing now fails closed: no post unless POSTIZ_ALLOWED_INTEGRATION_IDS is set; channels named Grand/Pavilion/جراند/بافيليون are always skipped; optional expectedOrganizationName check; default mode draft; outputs/<job>/postiz-result.json keeps the uploaded media path. Segments workflow now has the same Postiz step. Tested against a fake Postiz (empty list refused; only allowed channels posted; a GP channel added by mistake skipped).
  Found in Postiz source: an API key belongs to ONE Postiz organization and only sees its channels; the public API has no media delete, and deleting in the app only hides it (file stays on disk).
  Waiting on the owner: separate Postiz organization "عرفت إن؟" in the same self-hosted Postiz (on the other business's server), its channels, API key + secrets; OK to add a cleanup job on that server that deletes only عرفت إن؟ files after they are published.

- [x] Claude 2026-12-06: "Yes, fix all" (problems seen in test runs 4, 5, top5-1, prices-2, league-3):
  1. The voice is never cut: the video is as long as the voice (+ outro); over 60 s only logs a warning (`scripts/run-factory.mjs`, `scripts/run-segment.mjs`, `studio/src/Root.tsx`).
  2. Voice faster: pauses between sentences cut to 0.22 s and the voice sped up 1.15x with ffmpeg atempo (`scripts/generate-voiceover.mjs`, `config/brand.json` voice.speed).
  3. Prices video shorter: no "بحوالي", ounce stays on screen only (about 28 s, was 50) (`scripts/segments.mjs`).
  4. Wide pictures shown in a gold frame over a blurred copy, not stretched (`studio/src/NewsReel.tsx`, `scripts/prepare-media.mjs`).
  5. Pixabay: only vertical photos at least 1600 high; results with landmarks (pyramids, temples, mosques...) or people dropped; Gemini asks for a scene type, not a place. Also fixed a bug from the last commit: search words were split on the letter "s" (`scripts/prepare-media.mjs`, `scripts/select-and-script.mjs`).
  6. Empty caption when Gemini misspells "caption": now matched, with a fallback (`cleanSocialCopy` in `scripts/select-and-script.mjs`).
  7. Hook may not add describing words not in the news (مرعبة، صادم، خطير...).
  8. Top 5 in عامية with fusha words banned; ticker shows the 5 titles, not the date.
  9. League: an old date is said ("يوم ...") and shown in the ticker date; results crawl in the ticker; bigger rows when there are few matches.
- [x] Claude 2026-12-06: "أنا عايز أثبت صوت واحد يكون صوت بنت مصري عاميه" + "مش محتاج خالص إن الأخبار تتقال بالإنجليش في الأول" — the English style note was sent inside the voice text, so it was read aloud; removed. Voice fixed to Zephyr (female); the workflow has no voice choice; the Edge backup voice is now ar-EG-SalmaNeural (Egyptian female).
- [ ] Owner: run news, top5, prices and league again on GitHub and listen to the voice (Claude cannot hear audio). Not tested on the PC (keys only on GitHub): Gemini voice without the style note (accent), top 5 in عامية, Pixabay filter, caption fallback.

- [x] Claude 2026-12-06: owner listened to the samples: "06-Autonoe, 11-Gacrux انا استقريت على الصوتين دول", used "بالتبادل" — the two voices take turns (GitHub run number: odd Autonoe, even Gacrux; `pickBrandVoice` in `scripts/generate-voiceover.mjs`, `config/brand.json`); the news workflow can also force one of them.
- [x] Gemini 2026-12-06: "نفذ 2,3,4,5,6" — (2) GitHub Actions fast-fail preflight (`--preflight`) + `actions/cache@v4` for `studio/node_modules` & Remotion browser; (3) Gold/dollar price delta vs yesterday (`state/last-prices.json`, green/red badge + Egyptian Arabic voiceover delta); (4) Sound design (category moods `urgent`/`sports`/`economy`/`default`, `whoosh.wav`/`pop.wav`/`outro-sting.wav`, audio ducking); (5) Auto 9:16 cover thumbnails (`cover.png` via `EreftEnNewsCover` & `EreftEnSegmentCover` Remotion Stills); (6) New segments: `weather` (Open-Meteo Egypt), `fixtures` (today's matches in Cairo time), `weekly` (Friday top 5 from `seen-news.json` + week's feeds). Verified locally (`node --check`, `tsc --noEmit`, live preflight/prices/weather/fixtures, and Remotion cover still renders). Postiz untouched; not pushed to GitHub yet (waiting for owner's OK).
- [x] Claude 2026-12-06: "عايز تبعتلي كذا voice over لصوت بنت بتتكلم باللغة المصرية العامية عشان اختار منهم" — new manual workflow "Voice samples" (`.github/workflows/voice-samples.yml`, `scripts/voice-samples.mjs`): the same Egyptian sentence in all 14 female Gemini voices + Edge Salma, same 1.15x speed as the videos. Owner runs it from Actions, listens, picks; then set `defaultVoice` in `config/brand.json`.
- [x] Claude 2026-12-06 (owner: "اه"): fixed (a) stock pictures: famous cities, towers and skyscrapers banned in Pixabay tags and in the Gemini visualKeywords rule (`scripts/prepare-media.mjs`, `scripts/select-and-script.mjs`); (b) a subtitle chunk now ends at a sentence end, and a last lone word joins the chunk before it (`scripts/generate-voiceover.mjs`); (c) the 25 Nov league date came from the date typed in the run, not a bug, but the league caption/title said "النهاردة" for another day: fixed (`scripts/segments.mjs`). Seen in news-6 / top5-5 / prices-4 / league-6 (new code worked: Zephyr, no cut, prices 22 s): (a) Riyadh story showed a Dubai tower from Pixabay; (b) a caption chunk crossed two sentences; (c) league results were from 25 Nov (11 days old). Owner to say whether to fix.

- [x] Claude 2026-12-06: "نفذ 1,2,3,4,5,6,7,9,10" (new fixed segments; Gemini had already built weather, fixtures and weekly, reviewed and kept). All manual-only in "Daily & Weekly Segments" (no schedule, no publishing):
  1. weather: words now عامية (شمس وصافي، شوية سحاب، مغيّم، شبورة، مطر) and a fog tip.
  2. currencies: riyal, Kuwaiti dinar, dirham, euro, sterling in EGP with change vs yesterday (`state/last-currencies.json`, committed by the workflow).
  3. fixtures: matches sorted by time, Egyptian league first, then Salah's (Liverpool) and Marmoush's (Manchester City) matches marked ⭐ (`fixtures.egyptianPlayers` in `config/segments.json`, update if they move club); about 80 more Arabic team names; the voice says "الساعة 6 ونص المغرب".
  4. trends: "الناس بتدور على إيه النهاردة؟" from Google Trends Egypt; Gemini picks 5 and writes lines only from Google's attached headlines (skips adult, gambling, private people).
  5. prayer: Cairo prayer times (aladhan, Egyptian method); in Ramadan it becomes the imsakiya (إمساك، فجر، فطار، عشا).
  6. onthisday: "حصل في يوم زي النهاردة" from Arabic Wikipedia, Egypt first, killings/massacres skipped, Gemini rewrites in عامية fact-locked (falls back to Wikipedia text).
  7. fuel: only when the news reports new Egyptian petrol prices; Gemini extracts them and each price must be written in the news text; no video if same as last time (`state/last-fuel.json`). Not tested (needs Gemini + a real price change).
  9. seasons: "فاضل كام يوم؟" next 5 occasions: official holidays (date.nager.at), Ramadan, Eids and Arafat (Hijri calendar, marked متوقع), plus the owner's own dates in `seasons.custom` (empty: add confirmed exam dates there).
  10. weekly: now "الأسبوع في دقيقة" with 7 stories.
  New video rows: "stat" (prayer times, days left) and "event" (year + event). Files: `scripts/segments-extra.mjs`, `scripts/segments.mjs`, `scripts/run-segment.mjs`, `config/segments.json`, `studio/src/SegmentReel.tsx`, `studio/src/types.ts`, `.github/workflows/daily-segments.yml`.
  Tested on the PC (dry run + stills): weather, currencies, fixtures, prayer, seasons, onthisday (Wikipedia text, no Gemini), 7-row layout. Not tested: trends, fuel, onthisday with Gemini (keys only on GitHub).
- [ ] Owner: run each new segment once from Actions and check; then decide their automatic times.

- [x] Claude 2026-12-06: "حوله Public" + "نضّف الاتنين وبعدين Public" — checked all history first (no keys, no .env, no personal emails). Mentions of the owner's other business were replaced in every past version (AGENTS.md, README.md, .env.example, publish-postiz.mjs) and the commit author "GP Agents" became "Ereft En Agents <agents@ereft-en.local>" (git filter-branch, force-pushed; backup bundle kept on the PC in the session scratchpad). Repo is now **Public** (unlimited free Actions minutes; secrets stay hidden). Local git identity of this folder is now "Ereft En Agents".
  Left: GitHub still shows the old commits if someone opens their exact ID, and the 17 old Actions runs link to them. Deleting those runs (and their artifacts) removes the links; a full purge needs GitHub Support.

- [~] Owner 2026-12-06: social accounts for "عرفت إن؟". Instagram made: `ereft.en` (bio set, name "Ereft En" to be changed to "عرفت إن؟", still a personal account: switch to Business and link to the "عرفت إن؟" Facebook Page only). TikTok made: `@ereft.en` (bio set; name to change to "عرفت إن؟"; switch to Business). Facebook Page username: in progress. Never link to the owner's other business accounts.

## Later / ideas (not started, the owner decides)
- Install `studio/` packages and do a local dry run.
- Polish the look of `studio/src/NewsReel.tsx`.
- Make the GitHub repo and add the secrets (`GEMINI_API_KEY`, `POSTIZ_URL`, `POSTIZ_API_KEY`); a private repo has 2,000 free Actions minutes a month.

---

## Done
- [x] Gemini 2026-12-05 (recorded by Claude from the Antigravity chats): the whole factory built (fetchers, Gemini script and voice-over, Remotion template, Postiz publishing, GitHub Actions every 3 hours). Not run or published yet.
- [x] Claude 2026-12-05: project files added (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `TASKS.md`, `CHANGES.md`) and git started (local only).
- [x] Claude 2026-12-05: "مش محتاجين نكتب مصدر الخبر" — remove the source line from the video (`studio/src/NewsReel.tsx`); keep the date.
- [x] Claude 2026-12-05: "شيله منها كمان" — no source in the social captions either (`scripts/select-and-script.mjs`). The internal `social-copy.md` still notes the source for the owner.
