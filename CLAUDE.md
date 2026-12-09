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
- Useful: `adb exec-out screencap -p > shot.png` to see the screen; `adb shell input keyevent KEYCODE_DPAD_DOWN` (UP/LEFT/RIGHT/ENTER=23/BACK=4) to drive the remote; `adb logcat | grep -i chromium` for JS errors.
- Lampa runs in a WebView. If it is debuggable, `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` (find with `adb shell cat /proc/net/unix | grep devtools`) then open `chrome://inspect` to see the live DOM. This is what is needed to redesign MODS's screens and deep-link episodes.
- Lampa's own source code is public (github.com/yumata/lampa-source): reference for its plugin API, templates and CSS classes.

## How Lampa N loads (do not break this chain)

1. In Lampa → Settings → Extensions the TV has the plugin URL `https://cdn.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/loader-n.js`.
2. `loader-n.js` (never changes) downloads `lampa-n.js` from raw.githubusercontent (`?t=` cache-buster), falls back to jsDelivr `@main`, stores the code in localStorage `lampa_n_code`, and runs it. So **releasing = pushing a new `lampa-n.js` to `main`, then restarting Lampa.**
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
- `dev/test/` — Playwright harness: `h4.html` fakes Lampa (Storage, Activity, Controller, TMDB, Favorite…), `ownstub.html` fakes the trailer page, `t20.py` shared helpers. Run e.g. `python dev/test/t31.py` (needs `pip install playwright && playwright install chromium`). Screenshots go to /tmp. Tests: t30/t31 screens, t40 shared trailer player, t41 Play→MODS's→Back, t42 tile motion, t43 torrents, t44 settings + player, t45 episode→torrents.

## Design preview

Canvas "Lampa N — preview": https://claude.ai/artifact/8mYdaMqgnSjik7Lhv69PCz — artboards Main, Browse, Details, Rail, Search, NewPopular, MyList, Movies, Player, Settings, Profiles, Screensaver, TileMotion, Badges, **MODS** and **MODSVoice** (approved by Tony, he adjusted MODS slightly), **Torrents**. Look: black, Manrope, Netflix red #e50914, white focus, pill buttons.

## State at handoff (v2.9)

Done and on the TV up to 2.7 (2.8 and 2.9 built, need pushing): Netflix home with hero card and top nav, rows with wide focused tile + posters, Top 10, details page, episodes, search, New & popular, My list, settings screen, restyled player, splash, screensaver, fast trailers via GitHub Pages player with sound setting, logos and clean backdrops, Play → MODS's auto-press with black cover, dark theme over classic Lampa (CUB colour theme disabled while Netflix look is on), torrents page, default-source setting `ln_play_src` (mods / torrents / filmix / bwa / online / ask).

## Open work (in this order)

1. Push `lampa-n.js` 2.9 and confirm on the TV (screenshots via adb).
2. Measure real trailer start time and smoothness on the TV; tune `startTile` delay (350 ms), reveal delay (1100 ms), crop (1.42) and any lag while moving through posters.
3. Inspect MODS's DOM live and build the approved **MODS** and **MODSVoice** designs (restyle or replace its pages; keep its playback).
4. Episode deep link: picking an episode should start that exact episode in MODS's / Filmix (today it opens the show in the source). For season-pack torrents, auto-pick the episode's file in TorrServer's file list.
5. Check source names in Lampa's play menu on the TV (Filmix, BWA, Online…) so `pickFromMenu` matches them; add any others he has.
6. Player: "Next episode" card from the preview; verify the restyle against the real player DOM.
7. Anything else from his photos: compare every screen with the preview one-to-one.
