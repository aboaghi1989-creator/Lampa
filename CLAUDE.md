# Lampa N — project handoff

Read this first. It carries everything from the earlier chat so work continues without starting over.

## Who and how

- Owner: Tony (GitHub `aboaghi1989-creator`). IT engineer, Dublin. Watches Russian films on a **TCL Android TV** in the **Lampa** app with the paid **MODS's** VIP plugin.
- He delegates design and implementation decisions, wants complete features in one go, and judges results on the real TV from photos and videos.
- He often writes from his phone: keep replies short, plain, no jargon. Lampa's UI language is usually English, the content is Russian; trailers should prefer the Lampa language, then English.
- Goal: **Lampa N**, a one-to-one Netflix TV experience inside Lampa ("everything like in the preview, nothing left out"). Everywhere should look like Netflix, including MODS's screens.

## The TV

- TCL Android TV at **192.168.1.2** on the home Wi-Fi. Developer options + network debugging on.
- Connect: install platform-tools (`winget install Google.PlatformTools` or `brew install android-platform-tools`), then `adb connect 192.168.1.2:5555` and accept "Allow USB debugging" on the TV.
- Driving it: check where the focus is (screenshot) before sending a key sequence — OK on a Settings row toggles it. Screenshots take 1–2 s on this TV; macOS has no `timeout` command. Lampa's package is `top.rootu.lampa`; its WebView is **not** debuggable.
- Useful: `adb exec-out screencap -p > shot.png` to see the screen; `adb shell input keyevent KEYCODE_DPAD_DOWN` (UP/LEFT/RIGHT/ENTER=23/BACK=4) to drive the remote; `adb logcat | grep -i chromium` for JS errors.
- Lampa runs in a WebView. If it is debuggable, `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` (find with `adb shell cat /proc/net/unix | grep devtools`) then open `chrome://inspect` to see the live DOM. This is what is needed to redesign MODS's screens and deep-link episodes.
- Lampa's own source code is public (github.com/yumata/lampa-source): reference for its plugin API, templates and CSS classes.

## How Lampa N loads (do not break this chain)

1. In Lampa → Settings → Extensions the TV has the plugin URL `https://cdn.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/loader-n.js`.
2. `loader-n.js` (rarely changes) puts up a black "N" cover at once (`#ln-boot`, hides Lampa's own loading screen), downloads `lampa-n.js` from raw.githubusercontent (`?t=` cache-buster), falls back to jsDelivr `@main`, stores the code in localStorage `lampa_n_code`, and runs it. If Lampa becomes ready before GitHub answers, it runs the saved copy at once and keeps the fresh one for next start. So **releasing = pushing a new `lampa-n.js` to `main`, then restarting Lampa** (rarely a second restart). `lampa-n.js` removes the cover when its own splash is up (`bootDrop`).
   - Changing `loader-n.js` reaches the TV only through jsDelivr: purge with `curl https://purge.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/loader-n.js` (throttled after a few purges for ~40 min; the branch copy otherwise refreshes within 12 h).
3. `ln-yt.html` is the trailer player page, served by **GitHub Pages** at `https://aboaghi1989-creator.github.io/Lampa/ln-yt.html` (Pages is enabled on `main`, root). One persistent iframe that swaps videos with `loadVideoById`; protocol is `postMessage({lnb:id,type,data})`: commands `load/stop/pause/play/mute/unmute/seek`, events `hello/ready/state/error/nosound/fail`.
4. Old plugin **Lampa Plus** (`lampa-plus.js`, `loader.js`) must stay switched off; Lampa N refuses to run alongside it.

## Repository layout

- `lampa-n.js` — the built plugin (ES5, ASCII only: every non-ASCII char is `\uXXXX`). Do not edit by hand.
- `dev/base.js` — the plugin shell: settings (`param(...)`, `LN_PARAMS`), language strings, the older "N layer" over classic Lampa (Netflix theme CSS `N_CSS`, badges, BG trailers, `TP` clean full-screen trailer player, `YT` module, card page extras), init.
- `dev/seg_*.js` — the Lampa N app (its own full-screen UI over Lampa, component `lampa_n_app`):
  - `seg_head` NAPP state, helpers, `tmdb()` with cache + relay fallback, `openFull` (opens the Lampa card and auto-presses the chosen source: MODS's / Lampa menu item by name / torrents / ask), `autoWatch`, `pickFromMenu`, My list helpers.
  - `seg_nav` focus engine: sections `.n-sec`, focusables `.n-f`, `setFocus` → `n:focus/n:blur/n:enter` jQuery events, rows (`activateRow`, `placeTrack`: tiles always open to the right), top nav bar + avatar menu, icons.
  - `seg_trail` trailer lookup (`trailerFor` with memory, English YouTube search fallback, `prefetchAround`), `OwnPlayer` (the ln-yt.html player), `PV` shared preview player positioned under the app and shown through the playing tile/hero, `artFor` (logo + text-free backdrop), old bridge fallback `playIn`.
  - `seg_rows` tiles, Top-10 rank rows, hero card, screens Home / Series / Films / My list, Lampa N **Settings** screen (`SET_GROUPS`).
  - `seg_new` New & popular, `seg_search` search with on-screen keyboard, `seg_det` full-screen details page (menu: Play, Torrents, Episodes, Trailer, My list, Remind me; cinema mode after 7 s), episodes panel, **Netflix-style torrents page** (Lampa.Parser + Lampa.Torrent, episode/season filters), `seg_saver` screensaver, `seg_shell` app shell, splash, show/hide, Back-from-MODS's returns to the app.
- `dev/app.css` — the app stylesheet, written in px for a 1280-wide design; the build converts px→vw (/12.8). Lines starting `body.ln-n .player` stay as written (Lampa's player, in em).
- `dev/build.py` — `python dev/build.py` builds `lampa-n.js` from the above with the version in `dev/VERSION`. Bump VERSION for every release (it shows in Lampa's settings and the app).
- `dev/test/` — Playwright harness: `h4.html` fakes Lampa (Storage, Activity, Controller, TMDB, Favorite…), `ownstub.html` fakes the trailer page, `t20.py` shared helpers. Run e.g. `python dev/test/t31.py` (needs `pip install playwright && playwright install chromium`). Screenshots go to /tmp. Tests: t30/t31 screens, t40 shared trailer player, t41 Play→MODS's→Back, t42 tile motion, t43 torrents, t44 settings + player, t45 episode→torrents, t46 avatar menu, start-up cover, episode marks, episode→Play→Back.

## Design preview

Canvas "Lampa N — preview": https://claude.ai/artifact/8mYdaMqgnSjik7Lhv69PCz — artboards Main, Browse, Details, Rail, Search, NewPopular, MyList, Movies, Player, Settings, Profiles, Screensaver, TileMotion, Badges, **MODS** and **MODSVoice** (approved by Tony, he adjusted MODS slightly), **Torrents**. Look: black, Manrope, Netflix red #e50914, white focus, pill buttons.

## State (3.41 + player 1.14 wait for Tony's OK, 3.39 and player 1.13 published; 19 Dec 2026, evening) — read this first

- **3.41 + player 1.14 (committed, NOT pushed, no release yet; both TVs run them): "a series glitches, opens a different player and forgets where it was"** (Tony, 19 Dec). Two faults, both reproduced on both TVs:
  - **The player crashed** (1.11-1.13; Android's own crash list: 5 times on the TCL, twice on the Chromecast, 15-19 Dec): pause page opened in one episode, the player goes on to the next episode, pause page again -> `tags` (the format labels, one row kept for the whole activity) still hung in the old episode's screen -> "The specified child already has a parent". Anything kept for the whole activity must be taken out of the old `Ui` in `details()`. Test on a TV: `dev/test/tv_next_pause.py SERIAL` (public test film; 1.12 crashes, 1.14 passes).
  - **Lampa N then took the player for "not installed":** opened the other player app, saved nothing, and after that used the other player for 24 hours (`ln_nv_no`). Now `NV.lost`: a player that answered before (`ln_nv_ver`) is opened once without a film (`NV.wake`, invisible), reads its last report back from the TV's disk (at most 5 s old) and the place and watched episodes are saved; a slow start gets 10 s instead of 4; `ln_nv_no` is cleared at every start of Lampa on a TV that has the player; `NV.recover` does the same when the page died too. Works with the old player versions as well. Test r12.
  - Crash on purpose: `adb shell am crash app.lampan.player`. Crash list: `dumpsys activity exit-info app.lampan.player`, texts: `dumpsys dropbox --print data_app_crash`, readable with `retrace` and the mapping of the same build (`pg_map_id`).
- **3.41 also: one screensaver.** Lampa's own one came on over Lampa N's, so the first key closed only that one. Test t86. (On the TCL the TV's own "Switching to sleep mode" message also takes a key.)
- r2, r4, r5 use the series on the banner at that moment; they now look for one that fits (episodes out, two seasons).

- **3.40 (committed, NOT pushed: Tony tries it by hand first, then says yes or no): motion.** The posters in a row and the tabs pill go on from where they are at an even speed while a key is held (`glide`, `glideLeft` in seg_nav; a single press moves as before). Numbers for both TVs: dev/TODO.md, "Smooth motion". Both are clearly better on both TVs. Up/Down is exactly 3.39's: the same change brought nothing there (drawing a row change is the slow part: next, with the TCL's page that is sometimes empty for a moment on fast Up/Down, 3.39 too).
- **A slide that is perfect on the Mac can be worse on the TCL:** the browser starts an animation only once the TV has drawn the page. So held slides get their `startTime` set, and t85 also runs with a "slow TV" (the page's thread busy 90 ms per frame). `getComputedTiming().progress` can be stale: use the animation's `currentTime`.
- **3.40 also: YouTube's pause mark was still seen for a moment when a trailer appeared** (it stays up to 3.0 s on the Chromecast, 3.5 s on the TCL; we waited 2.8 s). Now 3.4 s, slow TVs 4.0 s (`markMs`).
- **Right now both TVs run 3.40 as the test copy from this Mac** (Dev mode + Test copy On, server `gzsrv2.py` on port 18765, scratchpad `tvm/srv`). After Tony's answer: switch both off on both TVs, stop the server, restart Lampa.
- Quick pictures of a TV: let it take them itself (`screencap > /data/local/tmp/x.raw`, ~0.4 s each, also only some rows of the picture), pull them after. `adb exec-out screencap -p` takes up to 2 s each and misses short defects.

- **3.39 (published 19 Dec, ~13:15; seen on both TVs): trailers everywhere, never YouTube's boxes.** On the Chromecast many trailers never came. Cause: `TRBAD` hid a video for 7 days after two slow starts; that TV had 99 good ones on its list (older than 3.38, not caused by it). Now only YouTube's own refusal (errors 2, 100, 101, 150) counts for 7 days (`ln_tr_no`; the old `ln_tr_bad` is deleted at start); a slow one goes behind its alternatives for 10 minutes and is still tried. "No trailer found" is asked again after 2 minutes. Trailer also goes on with a running *alternative*.
- **End boxes:** `ln-yt.html` (v=14) ends a YouTube trailer 20 s before its end (videos of 25 s or more); it goes round again only if 30 s or more are left to see, else the film's picture comes back. YouTube has no switch for the boxes, and its API only finds videos.
- Checked 19 Dec with a probe build (3.39p, test copy): Mac 33/33 + measure SAME; t84 new (fails 10 on 3.38). Chromecast: home picture and 8/8 tiles with a trailer, film page, full screen to its end. TCL: home picture to its end (no boxes), 5/5 tiles, film page, Trailer on a running one (only `unmute` sent). Last 10 in About: 4.7-6.0 s Chromecast, 5.7-6.4 s TCL. Both TVs back on 3.38 with Dev mode and Test copy Off; `ln_tr_bad` is empty there since, so their trailers work until it fills again.
- Trailer language on the Chromecast is set to Russian: titles with English trailers only show none there (the rule since 3.08). "Lampa language, then English" is the other choice.
- Driving a film page by adb: the first key only wakes the faded menu. A Back that only woke it once made my next OK land on Play (19 Dec, nothing played). Confirm the screen before every OK.

## State (3.38 + player 1.13, 19 Dec 2026)

- **3.38: YouTube's ring and round pause mark stay hidden after a trailer's start too.** 3.36 hid them only until a trailer first appeared; on the Chromecast the ring was seen in the middle of a running trailer. Measured with the real trailer page (Mac): the ring stays while it loads, then the pause mark for 3.9–4.0 s after it plays on, and the same after every jump. `OwnPlayer.cover` puts the picture back over it (sound off); it returns 4.2 s after it plays on (`MARK_AGAIN_MS`). The viewer's own pause / 10 s jumps in full screen are left alone (`free`). **Details → Trailer with that trailer already running: it goes on full screen at once, with sound, no jump** (Tony: "continue at once"); only `unmute` is sent, never `seek`/`play`/`load` (checked on the real page: no mark). `OwnPlayer.time()` knows where it is, for the 10 s jumps. Tests t83 (new), t72, t81.
- **A trailer that jumps far ahead never plays on in the Mac's test browser**: use short jumps (0 s, 25 s) to measure there.
- **Published 19 Dec (Tony: "Publish it all"):** service (wrangler version d3a0c92c; before today 39e5ac91), 3.37 (dec593d), release `player-13` (same signing key as 1.12). 3.37 seen on both TVs (ratings and labels on the details page). Player 1.13 is installed by Tony: Settings → Watching → Lampa N player.
- **Kinopoisk's API sends no ratings for new titles** (name only): the service then reads Kinopoisk's own `rating.kinopoisk.ru/<id>.xml` (no key, not counted). Trending list of the day: 6 → 13 of 24 titles with a rating; the rest have none at Kinopoisk or are not there. All other services answered on 19 Dec.
- **3.37:** on the details page, on the small line above the title: Kinopoisk and IMDb ratings (`kpFor`, setting `ln_kp`) and quality labels (`qualFor`; `qPlayed` keeps what the player really showed for 14 days in `ln_q`). Kinopoisk's Russian description / title where TMDB has none (`kpWords`; `n_en` / `n_ent` mark English fill-ins). It stands there because a line lower down moved the menu 20 px (measure.py must say SAME). Service: `kinopoisk.js`, `quality.js`, 28 tests. Test t82.
- **Player 1.13:** Dolby Vision is named only when the TV itself shows it (the Chromecast decodes DV 5 but its television gets HDR10).
- **HDR checked on both TVs (19 Dec):** the TCL switches and shows its own "HDR 10" / "Dolby Vision" sign. The Chromecast is set to always send HDR10 (`hdr_conversion_mode` 2), so its television never sees a change: a setting only Tony can change. HDR10+ not checked.
- **3.36 seen on both TVs (19 Dec), timings from About, 10 trailers each:** shown after 4.4–7.0 s on the Chromecast, 5.3–6.7 s on the TCL (one 12.7 s while pictures were being taken); no pause mark in any picture taken on the TCL (trailers are black in the Chromecast's screenshots). Tony has not judged them yet.
- Both TVs: Dev mode and Test copy Off. The TCL's Lampa N was off because Tony had switched the extension off; on again, trailers on again.
- adb: if the usual server says "No route to host" for the TCL, use an own one: `export ANDROID_ADB_SERVER_PORT=5038`.
- r4 depends on TMDB's series of the day ("the next episode follows" can fail when that series has one episode): run it again, or beside the last release.
- **Next:** the big smoothness investigation (when Tony says go).

## State (v3.36 + player 1.12, 18 Dec 2026, night)

- **3.36: trailers.** Never a reel (YouTube Shorts / vertical video): TMDB lists dozens of official reels per big film as Teaser, some as Trailer; `pickTrailer` drops vertical/shorts names and `unreel` (base.js) checks each picked trailer and back-up once by YouTube's tall cover picture (`i.ytimg.com/vi/<id>/oar2.jpg` 1080x1920 = reel; remembered in `ln_reel`). Real trailers rank above sign-language versions, adverts and clips. Remembered trailer answers are `v5:` now. Every YouTube trailer (tiles and full screen too) stays behind its picture for `MARK_MS` 2.8 s after it starts, again after buffering, so YouTube's round pause mark is never seen (tiles appear ~2.7 s later than in 3.35; Tony to judge). Tests t80, t81. Details and measurements: dev/TODO.md, "Now (Tony, 18 Dec evening): trailers".
- YouTube ignores the asked quality; it starts at 480p/720p and reaches 1080p after ~6 s (Mac). YouTube Movies' trailers are the same official uploads; they feel better because the YouTube app plays natively (option: full-screen Trailer → YouTube app, Tony's choice).
- After publishing 3.35: Chromecast Test copy + Dev mode Off (done, it was asleep afterwards); **TCL Test copy Off, Dev mode still On** (Tony was watching; switch it off: Settings → Просмотр → last row) and restart Lampa on both TVs.

## State (v3.35 + player 1.12, 18 Dec 2026)

- **3.35: smoother remote on both TVs** (Tony's "beautiful smooth motions"; numbers and method in dev/TODO.md, "Next (Tony, 18 Dec)"). Measured with Perfetto traces of Lampa's web view (scratchpad `tclab/motionrun3.sh`, `tools/motion2.py`: key → first frame after the commit that follows our focusPaint).
  - Catalogue (seg_cat `catFocus`/`catLater`/`catWetOnly`): what can be seen is drawn at once (the focused row's titles 2 before … 10 after; rows ±4 if the later pass hasn't reached them); the rest (wider row window, rows coming near, far rows giving pictures back) runs at most once every 0.25 s and never waits for the remote to rest (3.04 lesson).
  - Row slide and title fade started with the browser's own animations (`el.animate` in `placeTrack`), no second full layout per press; the `n-in` marks are kept so a row opened again still fades in.
  - Posters: an opening row asks for its posters near the focus first, the rest 0.25 s later (`loadPostersNear`); at rest (0.45 s) the rows just above and below get theirs loaded and unpacked (`postersAhead`).
  - Trailers (seg_trail): a trailer still loading when the remote moves on gets no stop if the next tile's trailer replaces it, else a stop 0.45 s later (YouTube's stop cost the page's thread ~150 ms per press on the TCL, 60–450 ms on the Chromecast). A playing trailer still stops at once (holding it made the next move redraw ~19 pictures on the Chromecast). Test t79.
- Measured on the TVs, final round against 3.34 (2 runs each, pooled; see TODO.md): Down answer TCL 325 → 211 ms (slowest 555 → 389), Chromecast 279 → 216 ms; Right TCL 171 → 144, Chromecast 109 → 105; top menu unchanged. Mac 27/27 + t79, design SAME.
- **Tony after trying it (18 Dec): "fast, it works better", but not smooth yet: the pictures / UI look like they are breaking, "no motions at all of smoothness". A much bigger investigation of smoothness is planned for 19 Dec** (what the eye sees: pictures popping in, rows jumping, motion between positions; not only answer times). The tabs pill is part of it: it animates left/width on the page's thread (TCL frames uneven, median 23 ms with many 33 ms gaps; Chromecast mostly 17 ms).
- A few TCL presses stall 1–2 s with nothing traced on the page's thread (inside Lampa's and YouTube's code too, 3.34 as well): the 2 GB TV itself.

## State (v3.34 + player 1.12, 18 Dec 2026)

- **3.34: slow TVs prepare less ahead.** The TCL felt slower since 3.21: a night A/B of 3.05–3.33 and an A/B of single suspects (TCL, gfxinfo, `dev/test/evidence/tcl-*`) found 3.21's fetch-ahead of sharp wide pictures + logos around the focus (`sharpAround`). Each TV now times its own picture unpacking (first 12, middle kept 7 days in localStorage `ln_unpack`; Dev mode shows it in About): TCL 122–190 ms, Chromecast 29–36 ms. Over 80 ms (`SLOW_MS`) only the tile on the right is prepared, 0.7 s after the remote stops (`sharpNext`); fast TVs run exactly 3.33's code. TCL 15×Right P95 71 → 55 ms. A CPU-loop timing was tried and is useless (2.7–70 ms, Chromecast "slower").
- Tony's rule: **the Chromecast must keep how it feels now**; TCL fixes go by what the TV measures, both TVs measured after every change. Night kit: scratchpad `tclab/night.sh SERIAL ROUNDS versions…` + `summary.py` (copies in `dev/test/evidence/tcl-night-1215/`), served as the Mac test copy (needs Dev mode + About → Test copy on; switch both off after: Tony keeps them Off).
- Lampa (the app) shows "Update available 1.14.1" on every start: closed with Back in tests, never installed (Tony's call).
- Next: Tony's "beautiful smooth motions" on both TVs (tabs, posters); then quality labels on the details page; then HDR/HDR10+/DV not recognised by the TV from Lampa N Player (dev/TODO.md).

## State (v3.33 + player 1.11, 14 Dec 2026, afternoon)

- **Player 1.11: format labels** over a stopped film (`Labels.kt`, `tags` row in `details()`): TS / 4K·HD / HDR / Dolby VISION·ATMOS / 5.1·7.1, only what really plays (see dev/TODO.md B7). Age on its own line with `ageWhy`. Lampa N 3.33 sends `cam` (pressed line or dub name matches `CAM` in seg_src; `GO.line` = words of the pressed line).
- **Player 1.12:** steps over a damaged bit of a file instead of ending the film (`broken`/`step`/`skipTo` in onPlayerError); in the middle of a film with no internet at all (`online()` asks `PROBE`, Google's generate_204) it waits up to 10 min instead of giving up after ~40 s. Test kit in the session scratchpad: `tools/dropsrv.py` (a film from the Mac whose server can be switched to hang/refuse via a MODE file), `tools/drop.sh`, `tools/longrun.sh`, `tools/join` (joins a film N times with AVFoundation; no ffmpeg on this Mac).
- B2 (sound out) checked: the Chromecast's HDMI takes AC3, E-AC3 and Atmos as they are; DTS/TrueHD are decoded in the player.

## State (v3.32 + player 1.10, 14 Dec 2026, afternoon)

- **Player 1.10: Picture Enhance** (`player/.../Enhance.kt`, wiring in PlayerActivity under "Picture Enhance"): chip Off/Low/High in the player's bottom row, saved in the player's prefs (`enhance`), default Off. Media3 effects can only be set before the video renderer is enabled: the decision is made in the track selector's `selectVideoTrack` (player thread) and `setVideoEffects` is called on the renderer captured in `buildVideoRenderers` (nextlib does not go through `createRenderers`). Bypassed for 4K/HDR/DV/DRM/FFmpeg. Safety net: non-network error with it on → off + new player at the same second. Speed guard per kind of picture (`enhcap 1080p60`). Release builds need `-keep class androidx.media3.effect.**` (Media3 loads it by name). REDRAW of a paused picture is not allowed by ExoPlayer (replayable cache off) — don't use it. Small GPUs: reads per pixel must be few and their positions computed in the vertex shader; `flat` is a reserved word in GLSL.
- Measuring smoothness on the Chromecast: `dumpsys SurfaceFlinger --latency '<SurfaceView…(BLAST)#id>'` (frames that reached the screen); scratchpad `enh3.sh`. Public test films: Blender's bbb_sunflower_1080p_30fps/60fps_normal.mp4. Started with `am start -n app.lampan.player/.PlayerActivity --es film '{"url":…,"title":…,"pos":30}'`. With the GL path on, screencap shows the film (without it, black).
- Player 1.9: a series keeps its dub's language on a source without that exact dub. 1.8: honest Dev card.

## State (v3.32 + player 1.8, 14 Dec 2026, afternoon)

- Player 1.8: Dev card + logcat `honest:` line (`Honest.kt`): what the TV really gets, decoder, screen Hz, sound decoded here or sent on, pictures shown/lost. Read it with `adb logcat | grep "LampaNPlayer: honest"` (works with Dev mode off).
- The Chromecast has no Dolby Vision on its screen setup (HDR10/HLG/HDR10+): DV files play their HDR10 layer. It offers 4K 23.976–60 Hz but plays at 59.94 Hz (B1: Tony decides).
- 3.32: Settings → Watching → Lampa N player shows "1.N · Update" on the Chromecast too (version also from the player's last report).

## State (v3.31 + player 1.7, 14 Dec 2026, midday)

- 3.29 start-up rows, 3.30 Episodes & more lands on the playing episode, 3.31 + player 1.7 **same dub for a whole series** (Tony's rule): `sameDub`/`dubKey`/`isUkr` in seg_play, `GO.keepVoice(name, auto)`, Ukrainian sources last in `SRC.read` (`o.far` first in the sort), player `Dub.kt` + `sound()` in PlayerActivity (kept track per title, matched loosely; never a Ukrainian track while another exists; a series keeps what it plays).
- Player releases: bump `player/VERSION`, `./gradlew :app:testDebugUnitTest :app:assembleRelease`, release `player-N` with asset `lampan-player.apk` (`gh release create`). It is signed with this Mac's debug key (same as 1.6; check with apksigner). TVs update through Lampa N Settings → Watching → Lampa N player (Tony does that).
- Open: on the TCL, Episodes & more twice reopened the player by itself (11:22–11:23, 14 Dec); not seen on the Chromecast. Find it with Tony on the TCL.

## State (v3.28, 14 Dec 2026, day)

**The Chromecast loads Lampa N from GitHub now** (done 14 Dec morning): Lampa → Extensions has `https://aboaghi1989-creator.github.io/Lampa/loader-n.js` (the GitHub Pages copy of loader-n.js, updates within a minute of a push); the old Mac entry is deleted; checked with the Mac server off. Releasing = push to `main`, then restart Lampa (twice to be sure).
- **Trying a build on the Chromecast without publishing it (3.27):** Lampa N Settings → About shows a "Test copy from the Mac" button when Dev mode is on (Settings → Watching → Dev mode; Tony had it Off: switch it back off when done). On = the loader first tries `http://192.168.1.12:18765/lampa-n.js` for 24 h at most (10 s, then GitHub as usual; a refused connection falls through at once). Serve it gzip-compressed (scratchpad gzsrv.py): uncompressed it did not arrive in 4 s while the TV starts; a test copy is never saved as the TV's stored copy. Serve trial builds from a scratch folder (`python3 -m http.server 18765` there), never the repo. Turn the button off when done.
- About: reach it by Up, Left ×2 (avatar), OK, OK (Settings), Down ×7; to reach its buttons press OK on About, then Right.
- **3.28:** with Clean trailers (Digital Digest) on, the trailer page holds YouTube back 4 s; a wanted YouTube trailer now makes it load YouTube at once (`post('yt')` in `OwnPlayer.load` / on `dready`). Start-up big picture trailer ~16.4 → ~15.1 s after the hero gets the focus (Chromecast, About). Test t77.
- Tried 14 Dec, not kept (numbers in dev/TODO.md): trailer page started with Lampa N's screen; hero picture preload at start (does nothing since the picture store is off — left, no gain); smaller hero picture first at start-up. Start-up now waits mostly on a busy page for 1.0–1.6 s after the splash is told to go (home rows + Lampa + other extensions).
- A/B on the TV: `pvab.sh tag A B B A` in the session scratchpad restarts Lampa per run with `srv/<X>.js` served by `gzsrv.py`, then screenshots About. Put the released lampa-n.js back in `srv/` after a run.

## State (v3.26, 14 Dec 2026, night)

**FIRST tomorrow (Tony agreed): switch the Chromecast back to a GitHub loader.** It still loads Lampa N from this Mac (`http://192.168.1.12:18765/lampa-n.js`, my python http.server on port 18765 in the repo folder; if the Mac sleeps, the Chromecast opens Lampa without Lampa N). Steps, all through Lampa's own screens:
1. Lampa N → avatar → Classic Lampa → Up to the top bar → Right ×2 to the gear → Settings → Down to **Extensions** → OK.
2. **Add Plugin** → type `https://aboaghi1989-creator.github.io/Lampa/loader-n.js` (GitHub Pages copy of loader-n.js, checked identical; no "@" needed; the capital L is the only shift). Then remove the `http://192.168.1.12:18765/lampa-n.js` entry. Restart Lampa twice, check Settings → Lampa N shows 3.26.
3. Lampa's on-screen keyboard ignores `adb shell input text`; drive it with arrows. Reliable route: Left to the left-edge key, Up/Down along the left edge (those keys line up), then Right to the key. Going straight up/down lands on unexpected keys. Layout (main layer): `#+ 1 2 3 4 5 6 7 8 9 0 - + = ⌫` / `🌐 q w e r t y u i o p` / `a s d f g h j k l / ↵` / `⇧ z x c v b n m , . : http://` / space. Script: `dev/tvkeyboard.py` (state file = current key). Check every batch with a screenshot.
4. Then stop the Mac server (only the one I started).

**Released 14 Dec (all on GitHub, Mac tests 24/24 + measure SAME each time):**
- 3.23: the trailer page (YouTube) is swapped for a fresh one after 30 videos at a quiet moment — the hour run showed the page's memory 205 → 500+ MB with trailers, ~250 flat without; now level (t76).
- 3.24: Lampa's background hidden while Lampa N covers the screen: Down per key 179 vs 198 ms (6 pairs). Tony: "looks a bit quicker".
- 3.25: Lampa's background setting switched off once for good (Tony: not wanted; seen on Lampa's home and card page, plain black). Card pictures that arrived once are shown without waiting for their load event + Films/Series first rows prepared with their big picture: late pictures on first opening Series 5 vs 28, Films 11 vs 16 (4 runs each). t75 false failures fixed.
- 3.26: a freshly swapped trailer page is warmed once (last trailer loaded silently to its first picture, then stopped): first trailer after a swap ~2.1 s vs ~2.9 s of YouTube time (t76).
- Tried, not kept: trailers from 0 s (first trailer 7.5–10.6 s), two Down ideas, fewer drawn tiles, search re-ranking. Numbers in dev/TODO.md.
- Measuring on the TV: temporary probe builds (scratchpad only, never committed) that show numbers in a box, read by screenshot; A/B always alternated (A B B A or 6 pairs). Shell is zsh: run loops that use `set -- $pair` inside a bash script, and quote `*`.

Next on the list (dev/TODO.md): start-up big picture trailer (~7.6 s, waits for YouTube's player), A2/A7/A8/A9/A13, player items B1–B7 (B1: the Chromecast offers 24/25/30/50/60 Hz), Kinopoisk/IMDb (Tony's keys), MODS's screens. Tony to decide: Bad Day / Avengers: Doomsday in Continue watching; listen to one Russian trailer.

## State (v3.18, 13 Dec 2026)

**Device now: Google TV Chromecast** (`adb-11121HFDD1T4LB-WDCBMp._adb-tls-connect._tcp`, sabrina, Android 14, ~2 GB, 1920x1080). It loads Lampa N from this Mac (`http://192.168.1.12:18765/lampa-n.js`, a server Codex left running in the repo folder), so a rebuilt `lampa-n.js` reaches it on a Lampa restart without a push. Moving it back to the public loader needs Tony's OK.
- Codex did 3.06–3.16 on the Chromecast (reports: `AUDIT-REPORT-CHROMECAST-3.09.md`, `CLAUDE-CODE-HANDOFF-CHROMECAST-3.16.md`; evidence in `dev/test/evidence/`, mp4s not in git). 3.17–3.18 published them plus Tony's defects (row drift, New & popular pill/frame cut, fast Up stuck halfway, broken-picture icon after freed picture copies, trailer page v=13).
- **On the Chromecast a playing video is black in `screencap`** (Amlogic hardware video layer): never judge a black trailer from screenshots; ask Tony.
- Measured (Dev mode About): tile trailers shown 2.7–4.3 s after focus, hero 4.6 s; YouTube's video load is the slow part.
- Full to-do list for Tony: `dev/TODO.md`. Playwright now runs with plain `python3` (scratchpad venv and rel.sh were cleared); release by hand: build, tests, `git add` explicit paths (never `-A`: 371 MB evidence), commit, push.

## Earlier state (v3.03 + the native player 1.6, 11 Dec 2026)

**2.91–2.98 (11 Dec): smoother remote** (Tony's "MASTER SMOOTH PERFORMANCE ENGINE"). Audit, numbers and what is left: `dev/PLAN-performance.md`.
- Dev mode has a **performance recorder** (`dev/seg_perf.js`, `PERF`): box bottom right with key→frame, waiting, frames, long tasks (ours / trailer frame), page size, time per function, layout time. Nothing leaves the TV. Dev mode was switched on on the TCL for this (Tony had it off).
- `setFocus` draws through `focusPaint` once per frame during arrows (fast presses no longer queue); Enter/Back draw first. `whenFree` runs rows arriving and far-row tiles one per frame once the remote rests 250 ms. Moving off a trailer only pauses it; YouTube unloads it 2.5 s later.
- Measured on the TCL (Original): 10 × Down waited 1.5–2.7 s → ~0.3 s, frames 4 in 7 s → 9–23 in 3 s; renderer 226 → 192–201 MB. Netflix Reference behaves the same. content-visibility was tried and removed (no gain in 6 paired runs).
- Left: YouTube's frame (0.6–1.2 s of the shared thread per burst), 100–300 ms per frame of layout on this TV, start-up (Lampa + other extensions). Next: Tony's idea, switch off unused Lampa extensions/background work (measure each; keep MODS's, FXpro, ManGo).
- 3.03: pictures by priority (rows far from the focus get pictures when it comes near; 1.7x more frames while Home opens). Lazy YouTube loading was tried (3.00) and reverted (no gain). Lampa updated to 1.14.0 by Tony (Play checked). Extensions: Logos instead of names and CUB Collections switched off on the TCL (no proven gain; details in PLAN-performance.md).


**2.89–2.90:** on the TCL a language change announced through Lampa.Storage made Lampa's Android app restart itself (~20 s, back on Home). `LANG.set` now writes `language`/`tmdb_lang` quietly (`Storage.set(…, true)`, as Lampa's own menu does): the switch happens in place on the TV (seen both ways). Should Lampa restart anyway, `ln_lang_back` reopens Settings on the Language row. The Settings choices' names are remade before the screen (`LANG.redo.unshift`). Seen on the TCL: English ↔ Русский in place, all values translated, Sound language kept at Русский there.


**2.88–2.90 (11 Dec): language system** (Tony's "GLOBAL LANGUAGE & MULTILINGUAL CONTENT SYSTEM" request). Audit, design and status: `dev/PLAN-language.md`; test `dev/test/r9.py`.
- `LANG` in base.js is the one place for the language: it is Lampa's own `language` setting (so Lampa, MODS's and Lampa N agree, kept across restarts). `L(ru, en)` picks through it; another language = `LANG.list` + `LANG.dict[code]` keyed by the English text. `window.lampaN = { lang, tmdb }`.
- Settings → **Language & look** → **Language / Язык** (first row): switches at once (sets `language` + `tmdb_lang`, empties TMDB/trailer memory and the hero list, rebuilds top bar and screen, no restart).
- Film data in that language; missing descriptions / foreign-alphabet titles filled from English (`enGaps`/`enFill` in seg_head); saved-list tiles re-read (`relang`); details shows "Original title".
- Settings → Watching → **Sound language** (`ln_audio`: same / ru / en / orig). Player `lang` = [it, film's own language, other]; English/Original prefer "Original/ENG" versions. **TVs that had Lampa N before 2.88 were set to Russian sound once (Tony's decision, `ln_audio_m`)**; new TVs follow the Language.
- Subtitles follow Lampa's `subtitles_start` / `subtitles_lang` (player 1.6: `subsOn`, `subLang`, `subIs`).
- Real-Lampa tests (real.py) set the language once per run and Sound language Russian for r1–r8.


**2.87 (11 Dec): category buttons placed as Tony decided**, from his video (IMG_5677.MOV, checked every 0.5 s; frames sheets in the session scratchpad): Netflix shows the button row on Home only, 7 s in, under "Top 10 films today" and above "Only on Netflix"; its Series (1:28–2:12) and Films (2:13–2:27) tabs show none. Tony's decision: **Home = films and series together, Films = film categories only, Series = series categories only** (`catChips(scroll, 'all'|'m'|'t')`, `catPage(c, kind)`; a page from Films has only film rows). Home with the catalogue on follows the video: hero, Top 10 series, Continue watching, Coming soon, Top 10 films, buttons, Only on Netflix, My list, then the rest (UltraHD 4K and Games have no data in Lampa). Films/Series: buttons under their Top 10. Back from a category page goes to the tab it came from, focus on the same button (waits for the rows above to load). Each button has its own lettering (`CAT_LOOK`, free Google fonts with Cyrillic loaded once as a `text=` subset, `catFonts`); buttons bigger and lighter like the video. **Bigger catalogue is ON by default for every TV** (Tony, 11 Dec). measure.py measures with it off (the classic rows). r8 covers all of this.


**2.84–2.86 (11 Dec): Bigger catalogue** — Settings → Home rows → "Bigger catalogue" (`ln_cat`, on by default since 2.87). Plan, audit and status: `dev/PLAN-catalogue.md`. Code: `dev/seg_cat.js`.
- Home / Films / Series get many more TMDB rows (services in Ireland: Netflix 8, Prime Video 119, Apple TV+ 350, Disney+ 337, Paramount+ 531; Only on Netflix, HBO, Russian, Korean, anime, studios, keywords, decades, then genre × decade). A row TMDB leaves empty, or whose first 10 are 7 of another row's first 10 (`catSame`), is not shown.
- Rows go on to the right (`catMore`, 12 titles before the end; retry 2/5/15 s), pages go on downwards (`catAddRows`: first 6 rows 5 s after a page opens, then 6 more when fewer than 12 are below the focus). Only tiles near the focus are drawn (`catWindow`), rows more than 6 away are emptied. `PIC.mem` keeps at most ~300 pictures read from storage (2.85; before that memory grew with every row).
- Category buttons under the home hero (2.86, `CATS`, `catChips`): 29 categories, the focus stays in the first place and the row goes round for ever (two copies, `catSlide`/`catWrap`); each opens `SCREENS.cat` (name, hero, films / series / new / top rated / per service / decades); Back from its top returns to the button.
- Seen on the TCL: 130 titles right in Trending, details and Back to the same title, 90 rows down (memory steady ~205–212 MB renderer, was 276 MB and climbing in 2.84), fast tab switching, category page and Back, going round. Tests `dev/test/r7.py`, `r8.py`. Not seen yet: Google TV Chromecast (switch it on there in Settings), Fire TV; network loss on the TV (Mac test only: TV settings are the owner's).
- r2 fails at "the episode starts from the list" on 2.83 too (TMDB's series of the day); to look at.


**2.80–2.82: the player installs itself from GitHub.** `player/VERSION` (versionCode, name 1.N) goes one up whenever the player changes; `rel.sh` then publishes it as GitHub release `player-N` with the asset `lampan-player.apk` (repo is public). Settings → Watching → "Lampa N player" opens `UpdateActivity` (intent with a unique `S.t`, the same link twice isn't opened again): it reads releases/latest, downloads, opens Android's "install unknown apps" list once (the owner turns on Lampa N Player; never me), then the install screen. Not installed (2.83): the button opens Downloader (com.esaba.downloader, takes VIEW https links) with https://github.com/aboaghi1989-creator/Lampa/releases/latest/download/lampan-player.apk, which downloads it and opens Android's installer by itself; no Downloader: Google Play on Downloader's page. Each step is tried when the one before opened nothing within 2 s (`NV.update`). Seen on the TCL with the player removed: Downloader downloaded and opened the installer (stopped at the owner's one-time allow question). Pressing it also clears `ln_nv_no`. The player reports `v`, the row shows "1.N · Update" after a film. Seen on the TCL up to the allow list.

**2.75–2.78 (10 Dec, late): Settings → Watching has five new rows.** Tests: `dev/test/r6.py`, PlayerTest `smallerVersion`, `hdrNote`.
- First source `ln_first`: MODS's (default) or Fast start (MODS's goes last, `o.last` in `SRC.read`).
- Second / third source `ln_second` (FXpro) / `ln_third` (ManGo): `srcOrder()`, `o.line`. 2.79: Tony's rule — FXpro is better than ManGo, **never compare them**: the second and third keep their place whatever quality anyone promises, are never left as "lower" (`due()`/`lower()` skip them), and "worked last time" (`ln_src_best.m` = keys of sources ranked before it) doesn't jump past them. Only a failure moves on. Seen on the TV: MODS's 2160 → FXpro → ManGo → the rest.
- MODS's file size `ln_size` 30/50/80 GB/any: sent as `max` (MB; an episode gets its share of 2 hours). The player reads the size from Content-Range; too big → asks the other versions' sizes at once (`Fit.kt`), plays the biggest that fits (same kind of dub first), reports `fit`; none fits → `fail`/`too big`, MODS's skipped for that title for 7 days. A line that shows "NN GB" is avoided already on the page. Changing any of these clears `ln_src_best`/`ln_src_no`.
- MODS's lines show their size ("NN GB"): the page already skips one that is too big (−2500); seen on the TV with The Odyssey at 30 GB (DV 38.7 GB and Remux skipped, 25.8 GB line played). The player's own check (`Fit.kt`) is the fallback when a line says nothing.
- 2.77: a film line "+UKR" (Russian dub with a Ukrainian track besides) is no longer marked down as Ukrainian; The Odyssey picks the Dolby Vision dub by itself. 2.78: Dev mode shows the remembered dub and every line's score.
- HDR brightness `ln_hdr`: FXpro/ManGo HDR10 files come with all-zero brightness data (`get-hdr-info … MaxDispL: 0` in logcat; MODS's own HDR10 had 1000), so the TV guessed and looked dim. `Hdr.kt` gives such films the usual note (1000 nits; Brighter = 500, the TCL panel's own peak) through `getCodecAdapterFactory`. The TCL's decoder ignores a note in its settings and believes only the video, so (2.76) `Hdr.Into` also puts it into the HEVC stream as an SEI message (137 + 144) before every starting picture; seen on the TV: `get-hdr-info … MaxDispL: 1000` after the first picture, as with MODS's own HDR. Dolby Vision and films with their own note untouched. HDR itself always worked: TCL switches to HDR10 (`HDRType=1`) or Dolby Vision (`HDRType=4`, decoder dvhe) — seen in logcat.

**2.66–2.74 (evening of 10 Dec), all seen on the TV unless it says otherwise.**
- Dev mode: Settings → Watching → Dev mode (`ln_dev`, ON on the TCL). `DEV` in `dev/seg_src.js` keeps the engine's steps (names, never links); they show over the starting picture, top right in the player, and in logcat as `LampaNPlayer: dev …`, with `net` (each request's time) and `ahead`. Read this first when a source question comes up.
- MODS's own source goes first whenever nobody promises more (`top` in `SRC.read`). Its files are 15–40 GB, 4K, often Dolby Vision, many sound tracks inside. It gets 45 s, 22 s if it never answers; after a failure that title skips it for 2 hours (`ln_src_no`). `srcFresh` + a new `ln_src_v` clears all marks.
- MODS's server is moody: it answers after 1–17 s, sometimes never, and can run dry on a 45 Mbit/s episode (then ManGo goes on from the same second). `Again.kt` asks a hanging request again after 7 s; `Ahead.kt` fetches the beginning and the index together, and 100 MB of the next episode while this one plays. The Odyssey: 42 → 13–20 s cold, 3–8 s warm.
- Once or twice in about 20 starts MODS's ended with `parsing_container_unsupported`; cause unproven (probably junk from the server). The error line now prints the file's first bytes.
- Dubs. A film's dubs are the source's own list (`Lampa.Player.playlist`), each with links: `dubs`, changed inside the player, back to the old one if the new one fails. A series' dubs are the `.modss-chip` buttons on MODS's page (`GO.readDubs`, `bestDub`): a change goes through the page, ~5 s. The player's list used to be cut off at the screen's edge, so audio was never drawn.
- Next episode: up to 12 go along as `queue` and the player goes on by itself: 1–2.5 s. It reports `moved`, `s`, `e`, `done[]`; `NV.end` saves each episode. An old link: the page asks for a fresh one (`GO.goTo`, tested only in r5).
- "Stream 1 / Stream 2?" from a source is answered by itself (`GO.answer`, tested only in r5).
- Idea not built: the sources send `thumbnails_vtt` (small pictures for the skipping strip); MODS's big files show none now, because a second player would starve the film. MODS's page also has "Change server [RU/NL]".
- `dev/test/r5.py`: what the independent check found, dubs, the queue, questions.

**Play = the film starts.** No source page is ever shown.
- `dev/seg_src.js` (`SRC`): the source engine. Default provider first, best quality first (4K → 1080 → 720), MODS's order MODS's → ManGo → FXpro → rest, then the other providers. A source that is missing, refuses, doesn't start, stops or is jerky is left quietly; the next goes on from the same second. A message only when nothing works.
- `dev/seg_play.js`: `GO` opens the source's page behind the film's picture and presses the right line; `NP` is the web player, now only for browsers and as a fallback.
- `dev/seg_native.js` (`NV`): hands the film to the **native player** and reads how it ended.
- `player/`: the Android app "Lampa N Player" (`app.lampan.player`, see player/README.md). It has to be installed on each TV with adb; without it Lampa N uses the player app chosen in Lampa (EMBER Player on the TCL) and asks again after a day (`ln_nv_no`).

**Why a native player:** measured on the TCL, Lampa's web view loses about half of all pictures even at 720p with nothing else on the page, and paints 1080p at most. The app's decoder draws straight on the panel: 3840x1920 HEVC HDR, 0 pictures lost.

Rules learnt there:
- Never read the film's own picture back (PixelCopy): it holds the whole remote ~5 s in 4K HDR. The strip's small pictures come from `Scout`: a second player on the source's smallest version, decoded by FFmpeg on the processor, never by the TV's decoder.
- `adb screencap` shows the film as black and takes 5–20 s over 4K HDR. Judge playback by `adb logcat | grep LampaNPlayer` (first picture, size, codec, pictures lost), not by screenshots.
- Lampa's timers stand still while the player is in front; the result is read on return from 127.0.0.1:47811.
- Played on the TCL: H.264, HEVC 8/10 bit, HDR10, Dolby Vision 5 and 8.1, AV1; AAC, AC3, E-AC3, DTS, TrueHD. Not playable: Blu-ray .m2ts files. 4K H.264 at 60 fps is too much for the TV's decoder.

Interface proportions (2.51): "LampaN Original" must stay exactly as it is (`dev/test/measure.py --check design-research/lampan-original.json` must say SAME); "Netflix Reference" follows design-research/. The TCL is set to Netflix Reference.

Tests for all this: `dev/test/r1.py` film, `r2.py` series, `r3.py` source engine, `r4.py` hand-over to the native player; `cd player && ./gradlew :app:testDebugUnitTest`. The r tests run real Lampa (lampa.mx) and need two test videos: make them once with `python3 dev/test/mkvid.py` (dev/test/vid/, not in git), then `LN_VID=dev/test/vid python3 dev/test/r1.py`.

Open: torrents page in both proportions; Filmix refuses videos on this TV (HTTP 429, its side); BWA not verified (subscription may have ended).

## Earlier state (v2.50, 10 Dec 2026)

Released 2.24–2.41 this session (all pushed to main). Checked on the TV unless marked.
- Sharper pictures, 4K screensaver, picture store on the TV (IndexedDB `ln_pics`, 300 MB cap, ~75 MB / 964 pictures on 9 Dec), Digital Digest trailers first with YouTube as fallback.
- Torrents: when Lampa's parser fails, it switches to `jr.maxvol.pro` (`parserFix` in seg_det).
- Lampa N is Lampa's first screen (`start_deep_link`), so the classic home is no longer built underneath.
- Keys can no longer get stuck in a trailer frame: they are passed back from it, and since 2.38 YouTube's own player can't keep focus (ln-yt.html v=10).
- OK also counts when Lampa reads it as a long press (busy TV).
- **MODS's restyle** (`MODS` object at the end of seg_shell + MODS block in app.css): it waits until MODS's page is built, then:
  - adds the film picture on the right;
  - adds the title block;
  - turns the buttons into one pill row (inline `!important` styles, because MODS's own rules beat any stylesheet);
  - gives result rows a quality badge;
  - shows voice-over pills.
  - On the TV: the voice page is checked; the "where to watch" list and the series page too (10 Dec).
- **Card pages spinning for ever (found 9 Dec)**: the third-party extension `http://lampa.run/tmdbproxy.js`, installed on the TV, rewrites Lampa's TMDB requests to `<page host>/__showy/tmdb/...`.
  - That path exists only on lampa.run, so on lampa.mx every request fails with 404.
  - Lampa's card loader then never finishes: on that error it counts one part short (Status need/work).
  - 2.40 `tmdbGuard` (seg_shell) sends those requests straight to api.themoviedb.org. Tony may also switch that extension off.
  - Other extensions on the TV: lampa.run/cubproxy.js, fx.js, modss.tv, cub.red tmdb-proxy/collections/tracks/quality/trailers/cardify, tsynik e.js, hotkeys, logo.js.
- Debugging without devtools: temporary code POSTs to the Mac's receiver (`dumpsrv.py` on 192.168.1.12:8765). Always remove it before a release.
- After a push, the TV often runs the old saved copy: wait ~60 s, then restart Lampa 2–3 times before judging.

Later on 9 Dec:
- 2.42: Back from MODS's no longer flashes Lampa's card page. The `ln-bounce` body class hides `.wrap`/`.head` while Lampa N steps back; checked on the TV.
- 2.43: the MODS's heading no longer repeats "MODS's · MODS's".
- adb lost the TV once ("No route to host"); `adb kill-server`, then connect, fixed it.

**10 Dec 2026: 2.44–2.50 on main (branch `next` is merged).** Tests t20–t56 run without new errors (t43 "Lampa is not defined" and t44 "stored False" are old quirks of those tests).
- **Crash cause:** a second hardware video decoder makes the TCL close or freeze Lampa. "Get the next trailer ready" was On there; switched Off, and blocked on 2 GB TVs (`bigTv()`/`nextOk()`). `canPlay()` in seg_trail guards every late trailer answer; `PV` is the only player for hero, tile and details (`PV.take` moves a running trailer into details).
- New pages: Episodes (`openEps`), More like this (`openMore`), search (6-column keyboard, genres, tall posters), `NAPP.detStack` for Back between titles.
- Details: the menu fades away over the trailer; the first key only wakes it.
- MODS's series page saves the position, but right after Back from the player its tile shows the previous time until the page is opened again (MODS's own drawing).
- Checked on the TV: see "TV" in dev/NETFLIX_TV.md. Not checked on the TV: torrents from an episode and Back, typing a search, the screensaver stopping a details trailer, skeleton on a tab change (harness only).

Still open:
1. Ask Tony: Russian or English trailers (the TV is on Russian = mostly YouTube; English = cleaner Digital Digest)? VK login for Russian ones? Switch off the lampa.run tmdbproxy.js extension?
2. NETFLIX_TV.md 2.5 row icons, 2.7 service icon on posters, 3.2 rating icons, 6.1 profile screen (optional).
3. Start-up busy ~3.5 s; Filmix/BWA episode deep link; season-pack torrent file pick; GitHub Pages loader URL.

## Earlier state (v2.23, 9 Dec 2026)

2.22–2.23 (checked on the TV):
- **Row move like Netflix TV**, measured frame by frame from Tony's screen recording of the real Netflix app (~31 fps): the white frame stays in the first place and never grows; on a key press the new title's picture fades in inside it (.25→1 in ~.2 s, `nIn`), its description fades in, the posters beside it slide one step (~.16 s, FLIP in `placeTrack`); the trailer starts ~2.5 s later with logo and badges kept over it. Test t49 measures it.
- Title logos on tiles were invisible (pushed below the tile by `.n-tile__media img{position:absolute…}`); fixed, and logo + badges now stay visible over the playing preview (only the backdrop/poster `>img` hide).
- "Get the next trailer ready" had stayed On on the TCL from a test (saved value beats the new default) and crashed Lampa again; switched Off on the TV.

2.17–2.21 (all checked on the TV):
- **Coming soon** shows where a title comes: a cinema icon ("In cinemas 15 December") or the streaming service's app icon/wordmark ("Netflix · coming 10 December"), on tiles, the hero, New & popular and details (`whereFor`/`applyWhere` in seg_rows, TMDB release_dates + watch/providers + networks, cached in `ln_where2`, providers in `ln_prov`). The home "Coming soon" row (`comingList`) also has streaming films and new series.
- **Screensaver** rewritten (seg_saver): two images crossfade 1.8 s after the next one is decoded, slow drift/zoom (nKb1–4), film logo, progress line, info fades.
- **Preload next trailer** setting (`ln_tr_next`): a 2nd paused player for the next tile. **Off by default on 2 GB TVs**: on the TCL two video decoders at once crash Lampa natively ("FORTIFY: pthread_mutex_lock called on a destroyed mutex", OMX_VDEC). Same rule everywhere now: **one video at a time** — no tile previews inside a details page, a full-screen trailer stops every other player.
- **Episode deep link (MODS's)**: an episode picked in Lampa N is passed as `NAPP.wantEp`; when MODS's page (`modss_online`) starts, `modsEpisode` (seg_shell) presses the season chip (`.modss-seasons__item`, span "Сезон N") and then the tile whose `.online_modss__episode-number-season` is "S{s}:E{e}" (hover:enter plays it). TV: S2:E3 played straight away; Back → MODS's on that episode → Back → Lampa N on that episode. Filmix/BWA are not deep-linked yet.
- The "Lampa N" entry in classic Lampa's side menu is kept first (Lampa re-sorts its menu by its saved order `menu_sort`).
- Details page: after 7 s it steps aside for the trailer (cinema); the first key only brings it back — remember that when driving it with adb.
- Torrents: "jac.red not responding" is the torrent parser server set in Lampa, not Lampa N.

### v2.16

2.16: the preview player (`PV`) is always laid out at full-screen size (`PV.lay`, 960x540 CSS on the TCL = 1080p from YouTube) and shrunk onto the tile with a transform; only the middle 79% of the picture height shows, so YouTube's title bar / channel logo (top ~10%) and buttons (bottom ~11%) are cut off. Measured: YouTube draws them ~52-60 CSS px tall whatever the player size, for ~3 s after each start; a small pause mark in the centre is the only thing left. `ln-yt.html` turns subtitles off and reports quality (`q`), shown in About. Tile previews on the TCL: shown ~4.2 s after focus at 1080p (were ~3 s at 480p with big overlays). Posters w500. Focused row: each title is its own GPU layer, opening .24 s. **Do not use `adb screenrecord` on the TCL: it killed Lampa (2 GB RAM).** TCL: 1920x1080, density 320 (CSS 960x540, dpr 2), WebView 99, 2 GB.

Since 2.9: avatar menu Up/Down works (Settings / Screensaver / Classic Lampa); screensaver's first key only wakes; start-up cover from the loader; home hero from a remembered list (`ln_hero_cache`) and fetched while Lampa starts; trailer player (YouTube) starts 1.5 s after home shows; rows load w300 backdrops, the focused tile gets a sharp w780 one; trailer lookups remembered for 7 days (`ln_tr_store`); tile previews 480p, reveal 0.5 s (measured on the TV: shown 2.8–3.4 s after focus); episodes show watched tick + progress (Lampa.Timeline), seasons switch on focus, no mixed seasons; Play keeps the details page underneath so Back returns to the episode; if MODS's failed to load, no 6 s wait (notice + Lampa's source menu), and closing that menu returns to Lampa N. **Settings → About shows start-up and trailer timings** measured on the device.

TV source menu (for `pickFromMenu`): Torrents, BWA, Online (Filmix v1.0.7). MODS's sometimes fails to load at start (Lampa's own notice "some plugins could not be loaded (http://modss.tv/)").

### Earlier state (v2.9)

Done and on the TV up to 2.7 (2.8 and 2.9 built, need pushing): Netflix home with hero card and top nav, rows with wide focused tile + posters, Top 10, details page, episodes, search, New & popular, My list, settings screen, restyled player, splash, screensaver, fast trailers via GitHub Pages player with sound setting, logos and clean backdrops, Play → MODS's auto-press with black cover, dark theme over classic Lampa (CUB colour theme disabled while Netflix look is on), torrents page, default-source setting `ln_play_src` (mods / torrents / filmix / bwa / online / ask).

## Open work (in this order)

**3.04 = 2.90 code (11 Dec):** 2.91–3.03's speed changes were rolled back — on the TV posters stayed empty when moving down fast (3.03 gave far rows pictures only when the remote rested), rows were late (`whenFree`), trailers showed in the wrong place (2.93 focus drawn a frame later + 2.94 soft stop). Lesson: Tony must try changes by hand (fast Down/Right) before they stay; measured frames alone missed this. Never make pictures or rows wait for the remote to rest.
**FIRST on the list (Tony, 11 Dec):** learn how Lampa's own screens always have posters ready (`dev/PLAN-performance.md`, top of the to-do part), incl. whether our IndexedDB picture store slows pictures down.
**Next, when Tony says go (11 Dec): "smooth as butter, never see loading"** — list in `dev/PLAN-performance.md` (end): tab big pictures ready in advance (Films/Series now black for a moment), surface cache (nearby pictures unpacked ahead; memory limit only on 2 GB TVs like the TCL, stronger TVs bigger or none), check every screen, lighter tiles (~3 elements), canvas rows (one test row first), picture priority levels P0–P3, direction/speed prediction, settings from what the TV measures, long-run memory test.
**Player to-do (11 Dec, wait for Tony's go)** — end of `dev/PLAN-performance.md`: refresh rate matched to the film (check TCL modes first; Tony decides), sound output check/passthrough, honest Dev-mode info, Dolby Vision check, reliability tests; picture filter (debanding) inside the current player via Media3 video effects, trial on a strong TV only — no second player.
**Key service to-do (11 Dec, wait for Tony's go)** — end of `dev/PLAN-performance.md`: Russian trailers (YouTube search cached for good), Kinopoisk data, IMDb/RT ratings through a separate Lampa N service on Tony's Cloudflare account (same keys, Tony puts them himself; EMBER's service untouched).
**Big idea (Tony loves it, 11 Dec; LATER — after the current lists are finished, Tony's order)** — end of `dev/PLAN-performance.md`: a native Lampa N browsing app (like EMBER); on Play, Lampa finds the film through MODS's out of sight and our player plays it. First research whether another app can drive Lampa.
**EMBER study (11 Dec):** `dev/EMBER-lessons.md` — why EMBER's pictures/trailers/player feel instant (native app; never-black big picture, tabs kept built, unpacked-picture cache by device power), what was added (items 11–14; EMBER Vision as the start for the picture filter). Player UI/controls stay exactly as built: no learnt skips, scrubbing changes or advert skipping (Tony). Format labels (4K, Dolby Vision·Atmos…, plus a TS box for cinema recordings) wanted, exactly as Netflix places and draws them (player item 7).

Asked by Tony on 9 Dec 2026 for the next session (do these first):
- **Make every screen and movement match Netflix TV: see `dev/NETFLIX_TV.md`** (studied frame by frame from Tony's recording of the real Netflix app; every row marked todo). Tony: "check every detail, logos, every detail, don't leave anything out".
- **Sharper big pictures**: hero, details page and screensaver use TMDB w1280, stretched 1.5x on the TV (draws at 1920 wide). Use `original` (1920 or 3840 wide); on the 2 GB TCL keep only the picture on screen + the next one decoded.
- **Keep pictures on the TV**: first check whether the image server's cache headers let the WebView keep them. Then save picture files on the TV's storage (IndexedDB blobs → object URLs; page is http://lampa.mx, so no Cache API / service worker), a few hundred MB, oldest removed first, survives restarts. Preload ahead: next tiles and rows below, hero list, the focused tile's details picture, the screensaver's next pictures.
- **MODS's screens in the preview's MODS / MODSVoice design** (item 3 below). Tony is clear: everything must look one-to-one with the preview.
- **Re-read all of Tony's messages of 9 Dec** and write one complete checklist (done / not done) before starting; he feels things are missing from the list.
- (Removed from the list by Tony, 14 Dec: finding parser servers that work from Ireland.) **Torrents don't work**: the parser servers set in Lampa (Settings → Parser, type Jackett, "Use link: Main") all fail from Tony's network (checked 9 Dec from the Mac): spawn.pp.ua:59117 refuses, jac-red.ru search API times out (site itself 200), jac.red gives 403 (likely geo-block). Find public parsers that work from Ireland; have Lampa N try several in turn and use the first that answers.
- Lampa's "No network connection - …" notice shows top-left over the N avatar inside Lampa N: move/restyle it to fit Lampa N.
- About still showed "loader –" on 9 Dec evening: the new loader-n.js has still not reached the TV (jsDelivr). Check again; consider a GitHub Pages loader URL.
- **Screensaver in 4K-quality pictures**: use TMDB `original` (often 3840 wide) for the screensaver too, pick the widest backdrop from the images list; it holds only two pictures at a time, so it fits the 2 GB TCL. Same for hero and details (item above).
- **Digital Digest trailers first, YouTube as fallback**: PeerTube instance `https://trailers.ddigest.com` (checked 9 Dec: 1,139 videos, new ones daily, English Hollywood trailers in 1080p/1440p/2160p, no Russian, few series). API: `/api/v1/search/videos?search=<title>&count=10`, then `/api/v1/videos/<uuid>` → `streamingPlaylists[0].files[]` with `resolution.label` and `fileUrl` (fragmented .mp4, plays in a plain `<video>`; 1080p ≈ 3 Mbit/s, downloaded ~13x faster than real time from Tony's network, first byte 0.3 s). Names look like "DUNE: PART THREE (2026) - Trailer [4K Ultra HD]": match title + year, prefer "Trailer" over "Teaser", skip "Music Only". Use the 1080p file (TV draws at 1080p; 2160p is 4x the size). Play it in our own `<video>` for tile/hero/details/full-screen: no YouTube overlays, no crop. Still one video at a time on the TCL. Remember matches in `ln_tr_store`.
- **Trailer plan decided (9 Dec, Tony delegated; personal use only)**. Goal: the most Netflix-like trailers (clean, instant, no logos) and less load on the TV. Order: (1) next session, Digital Digest English trailers in our own `<video>` (no hardware needed; a plain video is much lighter for the TV than YouTube's iframe player). (2) Then the home helper box (option 3): a small always-on box at home (e.g. Raspberry Pi) running a service with yt-dlp that turns VK Video Russian dubbed trailers ("<Russian title> официальный трейлер") and the remaining YouTube trailers into plain video links, resolved fresh on each request (VK links are short-lived and tied to the asking IP; the box shares the TVs' home IP), and keeps the home-screen trailers downloaded ahead so they start at once from the local network. Then YouTube's iframe player is no longer needed at all. One box per home (the other place needs its own). Booklet for the box when Tony asks.
- **No Raspberry Pi for now (Tony, 9 Dec): skip the box.** Best without it: Digital Digest (English) → YouTube as fallback (cropped as now). Also test on the TV whether Lampa's Android app can make native requests without CORS (as online plugins like MODS's/Filmix do, e.g. `Lampa.Reguest` native / `AndroidJS` http) — if so, the TV itself can read VK Video's embed page (`vk.com/video_ext.php?...`, JSON with mp4/HLS links) and play Russian dubbed trailers as plain video with no box; the link is then made for the TV's own IP. Only promise this after it works on the TV.
- Not doing: paid trailer feeds (Gracenote/IVA/TiVo, need contracts) or re-hosting trailers on our own storage (cost, copyright). Option 3 (home helper box) stays for when Tony asks; he wants a booklet for it then.
- Decided: keep Lampa N as its own app (that is what can be one-to-one); restyle Lampa's own screens (MODS's, player, torrents) in place; stop Lampa building its hidden classic home while Lampa N is open. No second "native" version.

1. Confirm the new loader reached the TV (jsDelivr was throttled on 9 Dec): on restart the black N should show from ~7 s and Lampa's classic home must not flash; About shows a "loader" time.
2. Start-up: after Lampa N opens, the TV is busy ~3.5 s (Lampa builds its classic home underneath, other plugins start). Ideas: build home rows after the hero, fewer rows at first.
3. MODS's DOM is known now (see 2.21 above; outline captured by a temporary XHR to the Mac — the WebView is not debuggable). Build the approved **MODS** and **MODSVoice** designs (restyle or replace its pages; keep its playback).
4. Episode deep link: done for MODS's (2.21). Still to do: Filmix/BWA, and for season-pack torrents auto-pick the episode's file in TorrServer's file list.
5. Player: "Next episode" card from the preview; verify the restyle against the real player DOM.
6. Anything else from his photos: compare every screen with the preview one-to-one.
