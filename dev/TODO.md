# Lampa N — the full to-do list (13 Dec 2026, for Tony to review)

Device for now: **Google TV Chromecast** (TCL later). Details of each item: `dev/PLAN-performance.md`.

## Done 14 Dec (3.23–3.26, on GitHub)
- 3.23 memory stays level over long use (trailer page swapped every 30 videos); 3.24 Up/Down ~10% faster (Lampa's background hidden under Lampa N); 3.25 Lampa's background off everywhere (Tony), Series/Films posters ready on first opening; 3.26 the first trailer after a swap ~0.8 s quicker. Numbers below (items 2, 5, A11, A14, speed study).
- ~~Tomorrow first: switch the Chromecast to the GitHub Pages loader~~ — **done 14 Dec morning**: Extensions has `https://aboaghi1989-creator.github.io/Lampa/loader-n.js`, the Mac entry is deleted, checked with the Mac server off.

## Done 14 Dec, midday (3.29–3.31, player 1.7)
- 3.29: home rows wait while the splash goes (HERO→home 0.2–0.5 s vs 0.9–1.4 s, 8 runs; t78).
- 3.30: Episodes & more after the player went on to later episodes now stands on the episode that was playing (was: the one picked in the list). Seen on the Chromecast (E5 → Next → Episodes & more → E6).
- 3.31 + player 1.7: the same-dub rule (B0).
- Tony's report "Episodes & more freezes": on the Chromecast (player 1.5 and 1.6) it worked every time (5 tries). The TCL's log (11:22–11:23) shows the player opening again by itself within 1 s after Episodes & more, twice; cause not found yet (TCL runs Fast start; its log kept too little). To do with Tony on the TCL.

## Done 14 Dec, day (3.27–3.28, on GitHub)
- 3.27: Dev mode → About → "Test copy from the Mac": trial builds reach the Chromecast without being published (24 h at most, never saved). Dev mode is on on the Chromecast while testing (Tony had it off: back off when done).
- **Start-up big picture trailer** (Chromecast, About, seconds after the hero gets the focus): today's build 15.9–17.1 (12 runs, middle ~16.4). Cause found: with Clean trailers (Digital Digest) on, the trailer page holds YouTube back 4 s on purpose, and the big picture's Russian trailer is a YouTube one. **3.28: a YouTube trailer that is wanted makes the page load YouTube at once**: 14.6 / 15.1 / 15.5 / 16.6, later 15.4 / 14.6 / 14.7 (middle ~15.1, ~1.3 s sooner). Test t77.
- Tried, not kept: starting the trailer page as Lampa N's screen comes up (14.5 / 14.6 / 15.5 / 18.4: YouTube just takes longer while the TV is still starting, and once home itself came late, 12.0 s); preloading the hero's sharp picture and logo at start (home 9.45 vs 9.65 s middle, inside the spread). Found: that start-up preload has done nothing since the picture store was switched off (PIC.keep needs the store) — left as it is, no gain measured.
- Where home waits (probe): the hero's title and picture info are ready at once (~6.1 s), the sharp full-size picture takes 2.1–3.2 s to arrive (even from the TV's cache) + 0.4 s to unpack, then home shows (~9.7 s).
- Tried, not kept: the hero's smaller picture first at start-up, sharp one right after. Picture ready 1.7/1.8/1.8/1.9 s after the hero starts vs 3.4/2.2/2.6/2.4, but home only ~0.25 s sooner (9.2/9.2/9.3/9.8 vs 10.3/9.4/9.5, one slow start 12.4): after the splash is told to go, the page stays busy another 1.0–1.6 s (home's rows being built while Lampa and its other extensions start). That busy second is the next thing to look at for start-up.

## Done 13 Dec (3.17–3.18, on GitHub)
- Rows drifted left when moving right (Big Mouth tile out of line) — fixed, checked on the Chromecast (frame stays at 64 px after 12 steps).
- New & popular: focused "Coming soon" pill cut flat on the left; first card's white frame cut at the top — fixed, checked.
- Fast Up to the top menu left the page stuck halfway — fixed, checked.
- Posters showed a broken-picture icon after a long time away from a row — fixed, checked.
- Codex's 3.09–3.16 fixes published (Top 10 rank 10, last big picture kept, no zoom on Coming soon/Search, no YouTube app on a failed trailer, tile trailers wait for a real picture and end on the poster, poster when a wide picture fails).
- Trailers: new trailer page live; the tile video is shown ~0.5 s after it starts (was 1.7 s).

## New from Tony (13 Dec, late) — fixed in 3.21
- ~~Posters blurry for less than a second.~~ TMDB's pictures are progressive JPEGs: the TV drew a coarse copy while one was arriving. A card picture now stays hidden until it has fully arrived (the dark card shows meanwhile). The selected wide picture was a small copy first: the sharp text-free one of the titles around the focus is now fetched ahead and shown at once (t74).
- ~~Two titles: the written title, then the logo a second later.~~ Logos of the titles around the focus are fetched ahead and shown in the first frame; the written title only shows for a title with no logo (or if its logo is slow, after 1.5 s). Seen on the Chromecast (Dexter, Percy Jackson: logo and sharp picture 0.25 s after the key).
- Wrong saved trailer for "Amazing Night" removed from the service (Lampa N's own store; EMBER's untouched); a new search found none, so the tile keeps its picture.
- Down press, measured on the Chromecast with an in-page probe (long frames, 13 Dec): within 600 ms of a Down the main thread spends ~470 ms in slow frames: scripts ~190, style+layout ~110, other rendering ~140. Our focus update is ~100 ms of it (row switch 62: the page laid out twice; catalogue bookkeeping 30).
  - Tried, not kept: one measurement per row switch + far-row bookkeeping right after the frame. Focus update 100 → 70 ms, but key → picture unchanged (Down 259/239/224 vs 236/222/244 ms, Right 73/61/64 vs 73/60/60, frames 822/846/810 vs 832/824/853). The wait is in drawing, after our code.
  - Perfetto traces now come back without the page's threads (twice, 13 Dec evening; worked in the morning; WebView 158 not updated since 10 Dec). The in-page probe works instead.
  - Tried, not kept: fewer drawn tiles (rows emptied 3 away instead of 6, focused row 20 tiles instead of 50). Down 239/267/209 vs 243/196/229 ms, and posters showed late more often (up to 22% in one run vs 2-5%).
  - Perfetto works again with only Lampa's Chrome categories (pf5.cfg style). 12 s of fast Down/Up: main thread 10.5 s busy; style 2.0 s, paint 2.4 s, layout 0.6 s, rAF callbacks 2.8 s.
  - Next for Down: what the TV draws per Down (size of the page's layers, the row's pictures re-rastered) — e.g. fewer/lighter layers during the move, smaller pictures for rows far below.

## New from Tony (13 Dec, evening) — fixed in 3.20
- ~~Top 10 rank "10" showed only "0", part of it inside the playing trailer.~~ The two digits sit closer and tuck behind the card, so "10" starts where the other numbers start; while a trailer plays, the part behind the card is cut off. Seen on the Chromecast; t58 passes.
- ~~Some tile trailers never start.~~ Measured on the Chromecast, 12 s on each of 19 tiles: 18 played 1.3–3.4 s after the tile timer. "Amazing Night" never did: the service's YouTube search had found a wrong video (a game fan teaser) that stalls. A video that fails twice (or that YouTube refuses) is now skipped for 7 days (t73). Service: a title that runs on into a longer name ("The Amazing Night of Funkin") is no longer taken (service test passes); published 13 Dec (ping OK, trailers answer). Only new searches use it; the wrong saved answer for Amazing Night stays until removed (Tony decides).
- ~~Details → Trailer very slow.~~ It built a new YouTube player for every press; now the warm preview player goes full screen with sound: 0.11–0.15 s on the Chromecast (was several seconds), Back returns to the details page; the old player is the backup (t72, t63).
- Lighter cards (A5) are in 3.20 (Tony: "a bit better"; very fast presses still slow down).

## Open from today
1. ~~Black tile while a trailer plays~~ — Tony sees the video on the TV (13 Dec): the black is only in screenshots.
2. **Trailer start is 2.7–4.3 s on tiles, 4.6 s on the big picture** (measured). The slow part is YouTube loading the video. Tried 14 Dec (Chromecast, 12 tiles a run, A B B A):
   - ~~Start at 0 s instead of 3 s~~ — not kept: the first trailer took 7.5–10.6 s (3 s start: 3.1–3.2 s); the rest ~2.1 s vs ~2.3 s. It also shows the studio logos.
   - Smaller tile player: YouTube no longer takes a requested quality; it picks from the player's size, and the full size is what hides its title bar and buttons (2.16). Not tried.
   - Next tile's trailer ready: needs two videos at once; the Chromecast (2 GB) is kept to one, like the TCL.
3. ~~Fast Up to the top is still heavy~~ — 13 Dec: the big picture now has its own layer; median frame 69–89 ms → 30–36 ms, slow frames 50–80% → 33–36%.
4. ~~Hero trailer with subtitle text~~ — 13 Dec: dubbed trailers now come before ones with subtitles printed on (Lampa N and the service).
5. ~~Memory long-run test~~ — 13 Dec, 12 min of browsing: 445–514 MB, no growth, no crash. **Hour-long run (13 Dec evening, Chromecast, 3.22):** no crash; Lampa's own process level (400–520 MB) but the page's renderer climbed 205 → 500+ MB. Not our page (elements, pictures, caches all level): with trailers off the renderer stayed ~250 MB. YouTube's player keeps memory with every video → **3.23 swaps the trailer page for a fresh one after 30 videos at a quiet moment** (test t76). Measured: rounds 30–39 renderer 195–315 MB (was 353–410 and climbing). Cost: the first trailer after a swap waits for YouTube's player to start again (once per ~30 trailers).
6. The Chromecast loads Lampa N from this Mac (Codex's local server stopped by itself on 13 Dec around midday; I started my own on the same port 18765; until then the TV ran a saved older copy). **Tony decided (13 Dec): keep it while we work today; at the end of the day I switch it back to the normal GitHub address in Lampa → Extensions, after checking GitHub has the final version.**
7. ~~My real-Lampa tests (r1–r9) need their setup rebuilt~~ — 13 Dec: `python3 dev/test/mkvid.py` makes the two test videos (dev/test/vid/, not in git, ~7 min); then `LN_VID=dev/test/vid python3 dev/test/r1.py`. r1–r9 all pass on 3.22 (r2 too), plus new r10.
8. From Codex: ~~poster fallback test~~ (t70 passes), ~~t43 quirk~~ (fixed); the "Bad Day" Continue watching entry is still there — Tony decides.
9. ~~Russian trailers with English sound~~ — 13 Dec: trailer memory was not per language; fixed (t69). Tony to listen once on the TV.

## FIRST — learn from Lampa's own screens — **started 13 Dec**: read Lampa's code, measured our picture store (kept), posters now 3 rows ahead (0 pictures seen loading, was 3–5%). Details in PLAN-performance.md.
How Lampa's own pages always have posters ready: picture sizes, when a card gets its picture, memory, how many cards at once; whether our picture store slows pictures down; page weight. Then change Lampa N where Lampa does better, measured and tried by hand.

## A. Smooth as butter — never see loading
1. ~~Films / Series big picture ready in advance~~ — 13 Dec: prepared 9 s after Home is up, the unpacked picture goes straight in; each tab keeps its title for the session (Netflix). Seen on the Chromecast: Series and Films open with their own picture in the first screenshot (before: the previous tab's picture for ~1 s). Test t71.
2. Surface cache: pictures near the focus unpacked ahead; memory limit only on 2 GB TVs.
3. ~~Fewer rows at first~~ (removed).
4. ~~Check every screen against the rule~~ — 13 Dec, on the Chromecast with an on-screen counter (pictures on screen before they were drawn):
   - details, episodes (fast Down), New & popular (fast Down, the four buttons), My list: none late.
   - **Category pages** showed the last screen's picture (another film, e.g. Bad Day under "Thrillers") for a moment → fixed in 3.22: the focus resting on a category button gets that page's picture ready (test t75; seen on the TV: Thrillers opens with its own film at once).
   - **More like this**: 14 of the first ~20 posters came late → 3.22 gets the first 12 posters ready while the details page is open (after the trailer's start): 5 of 14 late on the first opening, 0 on the second.
   - **Search**: only 12 results → all 20 of TMDB's first page. TMDB's search doesn't find Batman for "bat" (it matches words, not the start of words); re-ordering by popularity was tried and didn't help, so not kept.
   - Search results come from the network after each letter, so they arrive as you type (as on Netflix).
5. Lighter tiles — **in 3.20.** Built 13 Dec: ~9 → ~6 elements a card (2,620 → 1,946 on Home), same look pixel for pixel.** TV: 15–20% more frames drawn during fast Down (6 of 6 runs), wait per press unchanged, Right maybe a touch slower. Tony: "a bit better". Not pushed yet.
6. Canvas rows — one test row first.
7. Picture priority levels P0–P3.
8. Direction and speed of the remote decide what is prepared first.
9. Settings from what the TV measures, not its name.
10. More measurements, incl. a long-run memory test.
11. ~~Never black~~ — 14 Dec: the big picture already keeps the old picture until the new one is unpacked (two picture slots). Checked tab changes on the Chromecast with the counter: on the first opening of Series / Films after a start, 7 / 4 of 14 pictures on screen came late; most had arrived already but stayed hidden (a card picture waits for its "loaded" signal so no blurry half-picture shows, and the busy page sent that signal late). **3.25:** a picture that has arrived once is shown at once, and the first rows of Films and Series are got ready with their big picture. 4 runs each: Series 5 late in all vs 28, Films 11 vs 16; "arrived but hidden" 0 in every run. Tabs are still rebuilt each time (not kept built).
12. ~~Big picture changes only after the focus rests~~ — checked 14 Dec: not needed in the Lampa N app. Its big pictures change only when a screen opens; the category buttons only prepare one out of sight, 250 ms after the focus rests. (The old layer over classic Lampa already waits 120 ms.)
13. Unpacking queue: 2 pictures at a time, big pictures in their own queue.
14. YouTube warm-up on a newly made player. Measured 14 Dec (Chromecast): finding a tile's trailer and sending it takes ~0.26 s; YouTube then needs 1.7–2.8 s. The first video on a fresh player needs ~1 s more (2.9–3.4 s). At start the big picture's trailer waits for YouTube's player until ~4 s and shows at ~7.6 s. **3.26: a swapped (fresh) player is warmed once** — the last trailer loaded silently up to its first picture, then stopped (no video left holding the decoder; not counted as one of the 30). First trailer after a swap, YouTube's part: 1959/2082/3243/2002/2056/3029 ms with it, 2711/2923/3087/2921/2668/2601/3046 without (middle ~2.1 s vs ~2.9 s). Test t76. Still open: the start-up big picture's trailer (~7.6 s), which waits for YouTube's player, started late on purpose to keep start-up light.
15. ~~Measure tile widths once per row~~ — tried 13 Dec, not kept. Timed on the Chromecast (32 Right presses): a row move takes 16 ms, reading the widths 1.8 ms of it. Saving under 2 ms isn't worth bringing back the row drift Tony saw.
16. ~~`decoding="async"` on tile pictures~~ — tried 13 Dec, not kept. Three runs each, alternating: fast Down 47/19/17 frames with it vs 6/14/44 without; fast Right 47/40/42 vs 79/43/24. No clear gain, and it can show a tile empty for a frame.
Rule: pictures and rows never wait for the remote to rest.

## B. Player (look and controls stay exactly as built)
0. ~~**Same dub for the whole series**~~ — built 14 Dec (3.31 + player 1.7): a series remembers the dub it plays in (also when chosen by itself; a hand choice always wins), other sources and files find it under other spellings ("MVO [NewStudio] 5.1" = "NewStudio"), Ukrainian sites (UaFlix, Eneida, …) go to the very end of the source order even after "worked last time", Ukrainian dubs/lines get −3000, the player never starts on a Ukrainian track while another exists. Seen on the Chromecast: NewStudio chosen in E6 kept in E7; UaFlix/Eneida last. Not seen yet: a real mid-episode break to a Ukrainian source (can't be caused on purpose). Tony's words: **Same dub for the whole series (Tony, 14 Dec).** Once a series is playing in a dub/voice-over, every next episode keeps that same dub, also when the source breaks mid-episode and another source takes over, and also when the episode is opened again. Ukrainian sound is never chosen while any other choice exists (only when there is no alternative at all). Seen on the TCL: a series broke mid-episode, started loading, came back from another source with a Ukrainian track, and reopening the episode never offered the old dub again.
1. Refresh rate matched to the film (not possible on the TCL). **Checked 14 Dec: the Chromecast has 4K at 23.976/24/25/29.97/30/50/59.94/60 Hz and plays films at 59.94 Hz now** (24 fps films judder a little). Can be done inside the player for the film only; the screen goes black ~1–2 s when it switches. Tony decides.
2. ~~Sound output check / passthrough~~ — checked 14 Dec (Chromecast, read only): its HDMI output takes AC3, E-AC3 and E-AC3 JOC (Atmos) as they are; Media3 sends those on by itself (Dev card: "AC3 5.1 sent to the TV as it is"). DTS and TrueHD are decoded by FFmpeg in the player. Nothing to change; a sound-delay setting only if lips look out of sync. (TCL accepts more: AC3, E-AC3, JOC, DTS, DTS-HD, AC4.)
3. ~~Honest Dev-mode info~~ — player 1.8 (14 Dec): the Dev card (and logcat "honest:") says what the TV really gets, the decoder, the screen's refresh rate, whether the sound is decoded here or sent to the TV as it is, pictures shown and lost. Chromecast: "Dolby Vision file 8 → on screen HDR10 (this TV has no Dolby Vision) · amlogic.hevc.decoder · screen 59.94 Hz · AC3 5.1 sent to the TV as it is".
4. ~~Dolby Vision check~~ — 14 Dec: the Chromecast's screen setup reports HDR10/HLG/HDR10+ only (no Dolby Vision), so DV files play their HDR10 layer through the HEVC decoder (profile 8 fine; a profile 5 file would show wrong colours — the Dev card warns). The TCL plays real Dolby Vision (dvhe decoder, HDRType=4, seen 10 Dec).
5. Reliability tests (long film, many opens/closes, internet drop). **14 Dec, Chromecast, 10 opens/closes of one episode (player 1.8):** no crash, 0 pictures lost in every run, Lampa 266–290 MB (level). Run 2: MODS's answered with an error → the engine went on by itself to a 4K H.264 source; runs 3–10 started in 3.8–4.4 s there. That fallback played **English** (the TV's language) instead of the series' Russian dub → **player 1.9** keeps the dub's language too and picks it when the exact dub is missing (seen: "Russian" chosen on that source). **Long film + internet drop — done 14 Dec (Chromecast, player 1.12).** A 63-min film served from the Mac (no TV settings touched), its server cut on purpose: player memory flat 94–116 MB over 21 min, 2 pictures lost; server refusing 60 s → came back by itself; silent 120 s → went on by itself. Found and fixed in 1.12: (1) a damaged bit of a file ended the whole film (Blender's own test film has one at 10:24; MODS's "parsing" endings may be the same) → the player steps over it (3, 6, 12, 24 s; small steps again at each new place; damage in the last 20 s = the end, a series goes on); (2) after ~40 s of no answer the film ended → now it asks Google's check page: no internet at all (router restarting) = it waits up to 10 minutes with the ring and goes on; internet fine = the source is the trouble and the next source goes on as before. Seen: 150 s "no internet" (check page pointed at the Mac in a throwaway build) → went on 6 s after it came back.
6. ~~Picture filter~~ — **player 1.10 (14 Dec): Picture Enhance** (`Enhance.kt`), chip "Picture Enhance: Off/Low/High" in the player's bottom row (OK cycles, kept for every film, default Off). One GPU pass through Media3 `setVideoEffects`: debanding + 1-step dither, adaptive sharpening (no halos, not on flat areas), High also gentle contrast/colour. Only SDR up to Full HD on the TV's decoder: 4K, HDR, Dolby Vision, DRM, FFmpeg-decoded pictures never touch it (no chip). Switched on before the video starts (custom `selectVideoTrack`); turning it on mid-film restarts the video at the same second (~2 s). Safety: any non-network error with it on → it switches itself off and the film goes on (tested by a real shader error); a speed guard steps High → Low → off for that film when >5% of pictures are lost, and remembers it per kind of picture ("1080p60") until the chip is pressed again.
   **Measured on the Chromecast (SurfaceFlinger, frames that reached the screen):** 1080p30 High/Low 30.0 fps, 0 lost in 95 s; a real Lampa episode (720p 24 fps) Low and High 24.0 fps, no gaps; 1080p60 too much for its GPU even at Low (about half lost) → the guard turns it off. Look (paused frames vs the original decoded on the Mac): sharpness +17% Low / +33% High, clipping unchanged (~0.01%), equal-neighbour runs in smooth areas 30% → 22% (bands broken up), no halos or shifts seen. Not yet tried: TCL, Fire TV, a dark banded scene.
7. ~~Format labels exactly like Netflix~~ — **done 14 Dec (player 1.11 + Lampa N 3.33).** Over a stopped film, after "year • genre • length": outlined boxes TS / 4K or HD / HDR, the two-line "Dolby / VISION·ATMOS" mark, 5.1 / 7.1 (`Labels.kt`). Only what really reaches the TV: Dolby Vision only when the TV's Dolby Vision decoder plays it (the Chromecast shows HDR), Atmos only for E-AC3 JOC sent on as it is (decoded here = 5.1). TS when the pressed line or the dub's name says TS/HDTS/TC/CAM/CAMRip/HDCam/telesync/экранка (`CAM` in seg_src, also used for marking such lines down; HDTS/HDCam/экранка were not marked down before). Age moved to its own line with its reasons, as Netflix does. Measured on the Chromecast against Netflix's frame: 4K box 45×31 px (Netflix 44×32), mark 113 px wide (113), gap 17 px (16). The Dolby double-D symbol is not drawn (Dolby's own logo): the word "Dolby" in Manrope sits in its place. Not seen yet with a real Dolby Vision / Atmos film (shown with a throwaway build) or a real TS line.
Not doing: learnt skips, skip forward/back changes, advert skipping.

## C. Your key service (your Cloudflare, your keys — you put them in)
1. Russian trailers (YouTube search through the service, kept for good). **Built 13 Dec (3.19)**: service `lampa-n` is live on your Cloudflare (`service/`), already answers from EMBER's saved trailers, Lampa N asks it when TMDB has no trailer in your language (seen on the Chromecast). Tony put in YT_KEY and KPU_KEY (13 Dec); searches work (40 a day). Checked: PoiskKino gives no trailers; kinopoiskapiunofficial has the official Russian dubbed trailers but only as Kinopoisk's own player (adverts), so not used.
2. **Kinopoisk** in Lampa N's own screens: Kinopoisk rating, Russian descriptions/titles where TMDB has none (your kinopoiskapiunofficial / PoiskKino keys).
3. IMDb / Rotten Tomatoes ratings, only where Netflix's look has room.
Kinopoisk extensions on GitHub checked (13 Dec): they draw only on classic Lampa's screens, which Lampa N covers, so installing one changes nothing in Lampa N. Best of them: nb557 "rating.js" (Kinopoisk + IMDb on Lampa's own card page, shared built-in key).

## D. Later (your order)
Native Lampa N browsing app; Lampa + MODS's find the film out of sight; our player plays it.

## Older open items
- **Skipped for now (Tony, 14 Dec): MODS's screens in the approved MODS / MODSVoice design; Filmix / BWA episode links (and season-pack torrents picking the episode file); the `dev/NETFLIX_TV.md` rows still marked todo (row icons, service icon on posters, rating icons, profile screen).** Don't start them until Tony brings them back.
- Fire TV check; Chromecast check of Bigger catalogue (now in use).
- ~~r2 test: "the episode starts from the list" fails~~ — passes on 3.22 (13 Dec).
- English sound not yet seen on the TV.
- ~~Lampa's "No network connection" notice over the N avatar~~ — was already restyled in 2.30 (dark pop-up at the bottom centre); checked in real Lampa 13 Dec (test r10).
- Switch off unused Lampa extensions to lighten start-up and browsing (Tony's idea; on the TCL Logos and CUB Collections were switched off, no proven gain; Chromecast not done). The lampa.run `tmdbproxy.js` extension: Tony may switch it off.
- Start-up: the TV is busy ~3.5 s after Lampa N opens.
- ~~Player: the "Next episode" card~~ — built in the Lampa N player (Watch credits / Next episode · 10 countdown); Tony confirmed it works (14 Dec).
- Loader: confirm the start-up loader reaches every TV; maybe a GitHub Pages loader address.
- For Tony by hand: listen once to a Russian trailer's sound; judge YouTube's small pause mark on tiles.
- ~~Hour-long memory run~~ — done 13 Dec (Lampa) and 14 Dec (player, B5).
- ~~Chromecast back to the GitHub loader~~ — done 14 Dec morning (GitHub Pages loader).

## Trailer speed (13 Dec, 3.19, Chromecast, Settings → About, same 7 tiles of Top 10 series)
- Before: shown 2.4–3.2 s after resting on a tile (average 2.8). After: 2.0–3.2 s (average 2.4).
- Changed: the tile waits 0.25 s instead of 0.35 s before asking; shows the trailer 0.1 s after its picture moves instead of 0.5 s.
- Fast bursts of Right (7 keys) checked with both versions: every burst lands on the right tile, nothing lost.
- What is left is YouTube loading the video itself (1.6–2.8 s). About now shows found / asked / video / shown.
- To check by eye: YouTube's small pause mark in the middle of a tile for the first moments (it was there before too, now visible ~0.4 s longer).

### Speed study, 13 Dec (Chromecast, steady method)
Method: restart, 60 s to settle, then the same bursts (9 Right + 9 Left ×3 in Top 10 series; 12 Down + 12 Up ×2), builds alternated, two runs each. A temporary probe times each key to the frame drawn after it; Android's system trace shows where the page's time goes.
- Right ~60–75 ms per key; **Down ~210–250 ms per key** (45–47 of 49 presses over 100 ms). Down is the slow one.
- Not kept (no difference): A15 widths once, A16 async decoding, a row move with no second layout (Down 257/239 vs 261/244), tile trailers held to 1.5 s (Down 210/221 vs 203/229).
- **Kept: the start-up splash leaves the page after it fades.** Its pulsing N and spinning ring ran for ever, hidden. Down 230/237 vs 254/252 ms.
- Per Down press our own code is ~85 ms (closing the old row 27, opening the new one 55); the rest is the TV redrawing (paint, layer sorting).
- In 12–14 s the page's main thread was busy 9–10 s: drawing frames 4.3–5.4 s, scripts ~4 s, YouTube's messages 0.5–0.75 s.
- ~~Next: the picture store.~~ It hands over few pictures (4–7 in 14 s), but one hand-over blocked the page 349 ms and another 57 ms (BlobURLStore::Register). **Tested on/off, 6 runs each, alternated (13 Dec): kept.** Down per key, store on 238/234/351/240/241/249 ms (middle ~240), off 222/235/230/234/214/242 (middle ~232). Posters seen loading, on 0.7/0/14.6/3.4/1.3/0 %, off 3.7/1.4/1.4/0.7/9.8/0.3 %. Off is ~3% faster on Down: too small to count, and a bad run came up with each (14.6% on, 9.8% off). **Then switched off (Tony, 13 Dec):** no gain, while it downloaded every picture twice and could freeze the page. `PIC.ON = false` in seg_head; the old copies are removed once; About says "off".
- ~~Fewer separate layers~~ — tried 13 Dec, none kept (Down / Right per key, typical run):
  - T1, titles in the focused row not their own layers: Down 260/257 vs saved 282/261. No gain.
  - T2, T1 + only the focused row's strip a layer: Down 211/204/208/239 vs saved 282/261/208/199 (not reliable); Right worse in all 4 runs (72–91 vs 66–80 ms).
  - T3, title layers kept, only the focused row's strip a layer: Down 193/229/221 vs 245/230/215; Right worse in all 3 (71–87 vs 66–68).
  - Since the store went off, the saved build's Down runs read 199–245 ms (before: 234–282). A hint only.
- **Kept (14 Dec, 3.24): Lampa's own background is hidden while Lampa N covers the screen.** Lampa keeps three full-screen picture layers (darkened) under our page; nobody can see them, but the TV still drew them. Down per key, 6 pairs alternated: hidden 174/178/163/163/219/176 ms, shown 229/176/191/176/237/177 (hidden faster or equal in every pair; middle 175 vs 184, average 179 vs 198); slowest tenth 292–424 vs 376–420. Right the same (58–74 vs 59–62). The background comes back whenever Lampa's own screens are shown.
- **Lampa's background switched off for good (Tony, 14 Dec, 3.25):** Lampa's own setting (Settings → Interface → Background) is turned off once by Lampa N, so Lampa no longer draws or blurs pictures for it on its own screens either. Seen on the Chromecast: Lampa's home and a film card on plain black, everything readable. It can be switched on again in Lampa's settings.
- Start-up probe (14 Dec, Chromecast): in the first 40 s the page is busy ~10 s; Lampa's app.min.js 2.4 s, Lampa N 0.9 s, jQuery 0.5–0.65 s, BWA 0.25 s, a 3D library (three.js) and gauge.js loaded by an extension. Installed: Lampa N, MODS's.
- Left for Down (~200–240 ms per key): lighter tiles (a card is ~7 elements; aim ~3), measured the same way. Cookie reads from YouTube's messages ~50–90 ms per trace.
