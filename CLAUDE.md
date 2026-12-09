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

## State (v2.41, 9 Dec 2026 evening) — read this first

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
  - On the TV: the voice page is checked; the "where to watch" list and the series page (title block instead of MODS's poster, 2.41) are only checked in the Playwright replica (scratchpad `modsrep.py`).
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

**Night of 9 Dec: work waiting on branch `next` (pushed, NOT on main, so not on the TV yet).** Tony approved tomorrow's list and asked for background work. On `next`:
- tile keeps its picture until the trailer's frames are on screen (ln-yt.html v=11);
- YouTube on the hero/details keeps the picture ~2.8 s while YouTube's pause mark shows; sound starts with the picture;
- line under the big tile adds seasons/running time + age box (t52);
- Play on a series says "Resume S2:E3" / "Play S1:E1", opens MODS's on that episode, and refreshes after watching (t53);
- Back from details fades like Netflix;
- the checker bot's 4 findings are fixed;
- CHECKLIST.md is up to date.

The tests pass. **Tomorrow, first:**
1. `git merge next` into main.
2. Bump VERSION to 2.44, build, push.
3. Wait ~60 s; ln-yt.html changes also need GitHub Pages: check with `curl …/ln-yt.html | grep playTok`.
4. Restart the TV 2–3 times.
5. Check each item above on the TV.

Then:
- **Not yet fixed from the checker's report:** label refresh is only on showApp; ageOf takes RU or US, whichever comes first; a 400 ms bounce timer race (cosmetic).
- **Checker's leftovers to add to the lists:** start-up busy ~3.5 s; Filmix/BWA episode deep link; season-pack torrent file pick; player "Next episode" card; GitHub Pages loader URL; avatar ▾ caret (NETFLIX 2.1 marked done but missing).

Next session, in this order (Tony approved this list on 9 Dec):
1. Restart the TV on 2.41. Check the MODS's series page (The Simpsons / Stranger Things) and the "where to watch" list (Avengers: Doomsday) on screen, one key at a time.
2. Fix the focused tile going black ~1.5 s before its trailer (preload the sharp w780 picture before swapping).
3. Remaining `dev/NETFLIX_TV.md` items:
   - details opening sequence and fade on Back;
   - tab skeleton;
   - badges and the meta line;
   - Play naming the episode;
   - More Like This;
   - Episodes layout;
   - compact search keyboard with a 4×2 grid;
   - start-up crossfade.
4. Update `dev/CHECKLIST.md`, then run a checker subagent over CHECKLIST.md and NETFLIX_TV.md (Tony asked for this "bot").
5. Ask Tony:
   - Should trailers be Russian or English? The TV is on English from testing.
   - Russian trailers from VK need his VK login.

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

Asked by Tony on 9 Dec 2026 for the next session (do these first):
- **Make every screen and movement match Netflix TV: see `dev/NETFLIX_TV.md`** (studied frame by frame from Tony's recording of the real Netflix app; every row marked todo). Tony: "check every detail, logos, every detail, don't leave anything out".
- **Sharper big pictures**: hero, details page and screensaver use TMDB w1280, stretched 1.5x on the TV (draws at 1920 wide). Use `original` (1920 or 3840 wide); on the 2 GB TCL keep only the picture on screen + the next one decoded.
- **Keep pictures on the TV**: first check whether the image server's cache headers let the WebView keep them. Then save picture files on the TV's storage (IndexedDB blobs → object URLs; page is http://lampa.mx, so no Cache API / service worker), a few hundred MB, oldest removed first, survives restarts. Preload ahead: next tiles and rows below, hero list, the focused tile's details picture, the screensaver's next pictures.
- **MODS's screens in the preview's MODS / MODSVoice design** (item 3 below). Tony is clear: everything must look one-to-one with the preview.
- **Re-read all of Tony's messages of 9 Dec** and write one complete checklist (done / not done) before starting; he feels things are missing from the list.
- **Torrents don't work**: the parser servers set in Lampa (Settings → Parser, type Jackett, "Use link: Main") all fail from Tony's network (checked 9 Dec from the Mac): spawn.pp.ua:59117 refuses, jac-red.ru search API times out (site itself 200), jac.red gives 403 (likely geo-block). Find public parsers that work from Ireland; have Lampa N try several in turn and use the first that answers.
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
