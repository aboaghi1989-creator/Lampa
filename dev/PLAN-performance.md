# Lampa N — smooth performance (Tony's "MASTER SMOOTH PERFORMANCE ENGINE", 11 Dec 2026)

## Audit addendum — Chromecast, Lampa N 3.06 (12 Dec 2026)

- Historical 3.06 findings and the earlier recovery incident are in the full report. Current 3.09 device, test, and publication status is updated below in [AUDIT-REPORT-CHROMECAST-3.09.md](../AUDIT-REPORT-CHROMECAST-3.09.md).
- Reproduced a Top 10 focus-frame drift at rank 10. `placeTrack()` assumed uniform rank-card widths and equal media insets; the two-digit rank shifts its poster box. 3.06 now positions the row using actual preceding widths and the selected rank's media inset.
- Regression test `dev/test/t58.py`: before the fix, Netflix-profile rank 1–10 movement drifted 146.13 px; after, frame-left spread is 0.43 px (Netflix) / 0.38 px (Original), including a nine-key same-frame burst in both directions.
- Do not use the older `gfxinfo` window or TCL A/B table below as a Chromecast 3.06 before/after result. The old numbers cover a different device and mixed navigation/loading/trailer activity.
- The plan's recorder reference to `dev/seg_perf.js` is stale: that file is absent in this checkout. Add or restore it only after confirming its readings on the Chromecast WebView.
- Full device, screen, playback, research, limits and release follow-up are in [AUDIT-REPORT-CHROMECAST-3.09.md](../AUDIT-REPORT-CHROMECAST-3.09.md).

## Historical continuation — Chromecast, Lampa N 3.08 (12 Dec 2026)

- **Historical 3.08 snapshot (superseded by the 3.09 continuation below):** Chromecast `sabrina` was running Lampa N 3.08 from the local test URL; the server returned HTTP 200 bundle GETs. Host package remains 1.14.0 (604). User already cleaned the three temporary 404 entries. App data was preserved in this continuation, and trailer language is restored to Auto. Do not treat the current device as using public `main` until the local URL is replaced after publication.
- 3.07 adds decode-before-swap for hero/clean artwork and retains the prior decoded hero across tab requests. 3.08 defaults an invalid/missing trailer language preference to Auto. Explicit RU/EN trailer selection only accepts matching catalogue language metadata; YouTube search metadata cannot prove spoken language.
- Playwright regression checks on the rebuilt 3.08 bundle passed: `t30`, `t31`, `t40`, `t49`, `t55`, `t57`, `t58`, `t61`, `t62`. Build (3.08, 622,842 bytes), `node --check`, and `git diff --check` passed.
- Active 3.08 physical checks now include Home, Series, Films, New & popular, My list, Search recommendations, Trailer settings, and Films Top 10 rank 1→10→1; the selected Top 10 frame stayed near x≈195. Current-build screenshots are in `dev/test/evidence/chromecast-full-audit/`.
- This does **not** close the physical audit or establish a quantified Chromecast speed-up. Still needed: category/page breadth, details/episodes/list editing/profile menu, real RU/EN trailer audio checks, player lifecycle, slow/failing-network image tests, and an isolated FrameTimeline/Perfetto or validated high-rate capture. Earlier `gfxinfo` is mixed workload and not an A/B measurement.
- Current full report and screenshots: [AUDIT-REPORT-CHROMECAST-3.09.md](../AUDIT-REPORT-CHROMECAST-3.09.md), including the current 3.09 status and open work.

Tony: "everything is loading slow, and movements, when you move fast, it's breaking, it's slowing down. You have to
wait for a while for them to load, and then it's quicker."

Adapted to what Lampa N is (a page inside Lampa's WebView; the browser decodes pictures and lays out the page):
measure first, keys before everything, build what can wait while the remote rests, pictures by priority, a memory
limit, before/after numbers from the same TV. No ML, no data collection outside the TV, animations kept.

## How it is measured

- **Recorder** (`dev/seg_perf.js`, `PERF`, on only in Dev mode): for each burst of keys and for 8 s after a page
  opens it records key→frame (from the remote's key event to the first frame drawn after it), how long the key
  waited in the queue, main-thread frame times (P50/P95/P99, over 20 ms = stutter), long tasks (>50 ms) and whose
  they were (our page, or the trailer frame), page size (elements, rows, pictures), heap, and the time spent in
  Lampa N's own functions (inclusive). Shown in a small box bottom right; nothing leaves the TV.
- **Android side**: `dumpsys gfxinfo top.rootu.lampa` (frames drawn by the app window, janky %, percentiles,
  high input latency), renderer memory `dumpsys meminfo <sandboxed_process0 pid>`.
- Bursts are sent with one `adb shell input keyevent 22 22 …` (about as fast as holding a key on the remote).

## Baseline: 2.92 on the TCL (11 Dec, Dev mode on, Bigger catalogue on)

| Scenario | key→frame P50/P95 | key waited P50/P95 | main frames P50/P95 | long tasks | our JS |
|---|---|---|---|---|---|
| Home right after start, 10 s | – | – | 19 frames in 10 s (P50 367 ms) | 37, 7.8 s, max 1.03 s | rows 1.2 s, answers 1.2 s, tiles 1.0 s |
| Films opened (warm), 8 s | – | – | 143 frames, P50 17 / P95 317 ms | 26, 3.9 s, max 386 ms | rows 0.87 s, tiles 0.79 s |
| 30 × Right in Top 10, soon after start | 165 / 307 ms | 467 / 562 ms | 19 frames in 3.3 s | 11, 1.9 s | 18 ms per key |
| 20 × Right in a row, settled | 179 / 269 ms | 426 / 705 ms | 17 frames in 3.4 s | 11, 2.0 s (0.7 s trailer frame) | 37 ms per key: focus 33, scroll 28, slide 19 |
| 10 × Down, settled | 600 / 955 ms | 1479 / 2658 ms | **4 frames in 7 s** | 8, 5.8 s, max 3.0 s | **280 ms per key**: row open 136, far rows 93, windows 37 |
| 1 × Down after a trailer played | 23 ms | 25 ms | – | 7, 2.0 s, trailer frame 1.6 s | 168 ms |

gfxinfo (Android window): 30 × Right soon after start 93% janky, P99 250 ms; settled 20 × Right 60% janky,
P95 69 ms; 10 × Down 49% janky, P99 89 ms. Renderer 226 MB PSS, app 117 MB.

## Causes (measured, in order of harm)

1. **Every key redraws the page at once.** Each press did the whole focus change (row opens, far rows
   drawn/emptied, row slides, page scrolls) inside the key, with layout forced several times. Fast presses queued
   up behind each other (waited 0.4–2.7 s) and the screen drew 4–19 frames in several seconds: the "breaking".
2. **Down was the worst (280 ms a press)**: opening the row (136 ms), redrawing the rows around it (93 ms) and
   tile windows (37 ms) on every row passed.
3. **Page opening builds every row the moment its answer arrives** (15–20 rows × 20 tiles), in long tasks up to
   1 s, for 8–10 s after a page opens: keys wait behind them ("wait for a while, then it's quicker").
4. **The trailer frame** (YouTube inside the GitHub page) takes 0.5–1.6 s of the same thread when a trailer
   stops or loads.
5. Page size: 2,000–4,200 elements and 100–400 pictures on a tab; each forced layout is paid on all of it.

## Fixes

- 2.93: **focus drawn once per frame** (`setFocus` → `focusPaint` on the next frame during arrow keys; Enter and
  Back draw at once first). Fast presses only move the white frame; the row opens/slides/scrolls for where the
  focus is when the frame comes. Animations unchanged (t49 timings equal).
  **Work that can wait runs while the remote rests** (`whenFree`: 250 ms after the last key, one piece per frame):
  rows arriving (`lazyRow`), far rows drawn or emptied (`catBand`, one row per frame).

- 2.94: **moving off a trailer only pauses it**; YouTube unloads it 2.5 s later once the remote rests (`OwnPlayer.stop(quiet, soft)`, `PV.stop(true)` from `stopTile`/`stopHero`; a film, details or the screensaver still stop at once).
- 2.96–2.97 tried **content-visibility on rows off screen** (a page layout 16 → 4 ms on the Mac). A/B on the
  TCL, same steps, each way 3 times (Original and Netflix Reference): better 3 times, worse 3 times, no measurable
  gain. **Removed in 2.98.**
- Recorder (`dev/seg_perf.js`) also shows layout time apart ("layout before key / paint"), when each long task
  happened and whose, and the trailer state. Script for the same steps every time: scratchpad `tvb.sh`
  (restart, 60 s, Down×3, 12 s, Right×20, Down×10, Up×12).

## Results (TCL, Home, same steps; key→frame and waited as P50/P95)

| | 2.92 (before) | 2.97/2.98 Original | 2.97 Netflix Reference |
|---|---|---|---|
| 20 × Right | 179/269 ms, waited 426/705, 17 frames in 3.4 s, blocked 2.0 s | 22–53/191–231 ms, waited 227–279/303–350, 27–34 frames in 3.1–3.4 s, blocked 1.6 s | 134–372/302–571, waited 289–515 |
| 10 × Down | 600/955 ms, waited **1479/2658**, **4 frames in 7 s**, blocked 5.8 s | 189–299/253–580 ms, waited 278–285/293–314, 9–23 frames in 3.1–3.2 s, blocked 1.6–2.5 s | 126–357/329–449, waited 278–504 |
| 12 × Up | – | 353–416/470–520, waited 434–572 | 202–295/308–540, waited 181–345 |
| our code per Right key | 37 ms | 9–12 ms (page drawn twice for 20 keys) | similar |
| renderer memory | 226 MB | 192–201 MB | 189–201 MB |

Still left (measured): YouTube's trailer frame takes 0.6–1.2 s of the same thread per burst (loading or pausing a
trailer); one frame of style/layout after a focus change costs 100–300 ms on this TV; page opening still has
6 s of long tasks in the first 8 s (Lampa itself and its other extensions start in the same thread).

## Extensions (Tony's idea, 11 Dec) — Lampa updated to 1.14.0 first (Tony installed it; Play checked: MODS's → ViDEX, 1080p, first picture 1.75 s)

Dev-mode About lists Lampa's extensions (`PERF.plugins()`: on/off, download time, size) and the long tasks of
the first ~15 s. On the TCL (13 in memory + 4 from CUB):
- On and kept: MODS's (modss.tv; FXpro, ManGo, ViDEX… are its own sources), Lampa N loader, fx.js (Filmix source,
  fallback), BWA jin.js (source), Tracks.js (torrent track info), TMDB Proxy (picture mirrors), lampa.run
  cubproxy.js (routes CUB requests). Code read: none of them runs timers or background work; each only adds a
  menu entry, a button or a hook on Lampa's own card page.
- Switched off (reversible in Lampa → Settings → Extensions): **Logos instead of names** (logo.js: one extra TMDB
  request on every Play, because Play opens Lampa's card page behind Lampa N), **CUB Collections** (classic menu only).
- Already off: Cardify, Trailers, In the best quality, Hotkeys, Go to menu (e.js), two llpp.xyz (404), a Dropbox one.

Start-up, same steps (restart, 60 s, About): before 3 runs — home 14.9 / 13.4 / 11.6 s, long tasks 12.8 / 12.4 /
13.9 s; after 2 runs — home 11.7 / 12.1 s, long tasks 12.1 / 12.4 s. About 1 s better on average, within this
TV's noise: **not a proven gain**. The extensions are not what makes start-up slow.

Then (3.00–3.03):
- **YouTube's player loaded only when needed** (3.00, `ln-yt.html` `yl=1` + `'yt'` message): A/B on 4 starts —
  long tasks in the first 25 s 18.2 / 18.8 s (at start) vs 18.4 / 17.8 s (lazy), trailer frame ~0 either way.
  **No gain: reverted in 3.01** (the page still understands `yl=1`, unused).
- Recorder: the first page after start is recorded for 25 s. Home on the TCL: blocked 20 s of 25, 76 frames,
  394 pictures, Lampa N's own code ~2 s; the rest is drawing the page (and Lampa / its extensions).
- **Pictures by priority** (3.02 A/B, 3.03 for all): rows more than 3 below / 2 above the focus are built without
  pictures (`picAttr` → `data-lsrc`, `picsFar`) and get them one row per frame when the focus comes near
  (`picsNear` in `focusPaint`). 4 paired starts: frames in the first 25 s 124/163/209/176 → 160/416/233/311
  (avg 168 → 280), typical frame 113/54/36/55 → 46/16/19/27 ms, renderer 173–179 → 156–170 MB; total blocked time
  the same (16.0 vs 15.4 s). Pictures at start 372–394 → 53.

Still left: ~15 s of the first 25 s is still blocked on this TV (page drawing, Lampa itself); YouTube's frame
during browsing.

## FIRST — learn from Lampa's own screens (Tony, 11 Dec; wait for his go)

Tony: in Lampa's own interface posters are always just there — never loading, never late, on every page. Learn how
before anything else on these lists. Lampa's code is public (github.com/yumata/lampa-source).
1. Read how Lampa loads pictures: sizes it asks TMDB for, when a card gets its picture (visible only?), its image
   proxy, what it keeps in memory, how many rows/cards it builds at once.
2. **Our picture store (`PIC`, IndexedDB → object URLs, since 9 Dec) against the web view's own cache:** is it making
   pictures slower (an extra read step on the shared thread) instead of faster? Measure both on the TCL: time from
   asking for a picture to it on screen, going down fast.
3. Compare page weight: elements per tile/card, layers, what runs while moving.
   **Read 13 Dec (lampa-source main):** a card gets its picture the moment it is within **2 screens** of the view in
   any direction (`core/layer.js` frameVisible: grid of screen-sized cells, `intersectedGrid(..., 2)`), set straight
   as `img.src` = TMDB address (`interaction/card/module/card.js`: poster default size, wide cards w780, collection
   w500); no copy step, no own store: TMDB answers `cache-control: public, max-age=31919000` (a year), so the web
   view's own cache keeps them. Cards further than 2 screens get `visibility:hidden` (a blank of the same size
   stands in). A failed picture is retried (2 s) and after 3 failures shows a "broken" mark. A card is ~7 elements
   (Lampa N tile ~9-11): page weight is not the big difference — Lampa asks for pictures earlier and more simply.
   **Measured 13 Dec on the Chromecast (3.19, temporary probe counting pictures on screen not yet drawn; restart, 60 s,
   then twice: 14 x Down at 0.3 s, back up, 6 rows of Down + 3 x Right):**
   - Our picture store on / off: on 3.8% and 3.4% of pictures seen loading; off 2.8% and 18.9%. The store is not
     slower; without it the result swings with the network. **Kept.**
   - All the late ones were posters of rows below: only the row below the focus got its posters. Now the 3 rows below
     and 1 above get them (Lampa's own "2 screens"): **0 of 361 and 0 of 357 seen loading** (old way 4.9% and 3.4%).
     Fast 10 x Down: frames 65/67 (old 72/83), P50 20/24 ms (old 19/27), P90 69/89 ms (old 48/61) — slightly heavier.
   - Memory after the same browsing: 441 MB with today's changes, 459 MB without (no increase). 12-minute browsing
     run: 240 MB at start, then 445–514 MB, no growth, no crash.
4. Then change Lampa N the way Lampa does it where that is better — measured on the TCL and tried by Tony by hand
   (moving down and right fast) before anything stays. Lesson from 2.91–3.03: numbers alone are not enough.

## To do — "smooth as butter, never see loading" (Tony, 11 Dec; not started, wait for his go)

Tony's rule: no loading may ever be seen: no black big picture, no picture appearing, no row appearing. Everything is
already there when he arrives.
1. **Big picture of Films / Series (and other tabs) ready in advance.** Now: switching tab asks TMDB, picks a title,
   then downloads its picture, so the top stays black for a moment. Plan: while Home is idle, choose each tab's hero
   and download + decode its picture; the tab then opens with it at once (as Home already does at start-up).
2. **Surface cache (Netflix idea, replaces "row pictures ahead").** Pictures are kept on the TV (IndexedDB `PIC`,
   ~300 MB) but only downloaded, not unpacked. Unpack (`Image.decode()`) the pictures of the rows near the focus and
   the other tabs' big pictures before they can come on screen; keep a fixed-size set of unpacked pictures, **sized per device**: the small
   limit only for 2 GB TVs like the TCL (`bigTv()` decides); stronger TVs Tony adds later get a bigger limit or
   none (Tony, 11 Dec). Scrolling then only slides ready pictures in. (3.03 loads far rows' pictures only
   3 rows away: fast Down could catch a tile without its picture.)
3. ~~Fewer rows at first~~ — **removed (Tony, 11 Dec):** fast Down right after start would either slow every press
   (rows built on the move, ~45 ms each on the TCL) or run past the built rows (an empty space). 3.03 already took
   the far rows' pictures out of start-up.
4. Check every screen against the rule (details, episodes, search, New & popular, My list, category pages).
5. **Lighter tiles (from Netflix's Gibbon: few properties per element).** A tile is now ~10 page elements (picture,
   poster, video box, shade, name, badges, strip, TOP mark, tick, progress); make it ~3 with fixed sizes, so each key
   press gives the TV less to recalculate (measured 100–300 ms per press of layout on the TCL). Look must stay the same
   (`measure.py` SAME, t49 motion).
6. **Canvas rows (Gibbon's "game-like drawing"), trial first.** Draw one row on a canvas at fixed coordinates (menus,
   trailers and text stay in the page). Build one test row, measure on the TCL against the normal row, then decide.
   Big change; not a whole new engine: Lampa N must stay inside Lampa (MODS's works only there).

From Tony's "Netflix-inspired predictive surface cache" prompt (11 Dec), the parts that fit a page inside Lampa
(Android bitmap / GPU / React parts do not apply):
7. **Priority levels for pictures** (part of the surface cache): P0 focused tile (sharp), P1 tiles on screen, P2 the
   row the focus will most likely reach next, P3 far rows. Higher always first; P3 never delays P0–P2.
8. **Direction and speed.** From the last key presses: fast Down → prepare rows below first, pause work above; fast
   Right → the next tiles in the row. Fast movement pauses P3 work (whenFree already waits for the remote to rest).
9. **Settings from what the TV measures, not its name.** At start measure memory (`deviceMemory`, heap), frame time
   and how long a picture takes to unpack; choose a profile (how far ahead, how many unpacked pictures, how many
   unpacked at once). 2 GB TVs like the TCL get the tight limit; stronger TVs more or none. Per-device notes stay on top.
10. **More measurements:** picture appear time (request → on screen), unpack time, renderer memory after a long run
    (an hour of browsing, to catch slow growth), long fast up/down/left/right. Before and after, A/B per start.

From EMBER (read-only study, `dev/EMBER-lessons.md`), for this list:
11. **Never black (EMBER's way):** a page that opens keeps showing the last big picture until its own is ready, then
    fades; Films / Series stay built (hidden, not drawn) after the first visit, so going back is instant. Measure memory
    on the TCL. (Sharpens item 1.)
12. **The big picture waits after a focus move** before it changes (EMBER: 400 / 650 / 900 ms by device power), so a
    full-screen fade never meets moving keys.
13. **Unpacking queue:** at most 2 pictures unpacked at once (`img.decode()`), big pictures in their own queue so
    posters never delay them. Pictures downloaded at the size of their box (check our sizes).
14. **Trailers:** Lampa N already matches EMBER (one kept player, prepared unseen) and goes further (second player,
    plain video files). Only extra: when YouTube is used, warm up a newly made player on the last trailer silently.

## To do — Player (Tony, 11 Dec; not started, wait for his go)

From Tony's "advanced video & audio playback" prompt. The player already has: Media3 (HLS, DASH, MP4, MKV,
hardware decoding, decoder fallback), nextlib FFmpeg audio (DTS, TrueHD, AC3…), external subtitles (SRT/VTT/ASS),
track choice, HDR brightness fix (Hdr.kt), size fit, MODS's retry, end report. Player UI must not change.
1. **Refresh rate matched to the film** (24p judder on pans). First, read only: which display modes the TCL offers
   (24 Hz?). Then request the film's rate while it plays (`Surface.setFrameRate` / `preferredDisplayModeId`) and
   restore after. A temporary app request, not a TV setting — Tony decides before it goes in.
2. **Sound:** read what the TCL reports it can output (AudioCapabilities: passthrough AC3/E-AC3/DTS, channels).
   Passthrough to a soundbar if present; sound-delay setting only if Tony sees lips out of sync.
3. **Honest info in Dev mode:** decoder in use (hardware/software, name), HDR in / out, dropped frames, sound format
   and whether passed through.
4. **Dolby Vision check:** play a DV film on the TCL; record what really happens (profile, decoder, output).
   **TCL checked (read only, 11 Dec):** screen offers one mode only, 1920×1080 60 Hz → refresh-rate matching is not
   possible on the TCL (keep item 1 for other TVs). HDR types 1–4 = Dolby Vision, HDR10, HLG, HDR10+; peak 500 nits.
   Sound formats the TV accepts: AC3, E-AC3, E-AC3 JOC (Atmos), DTS, DTS-HD, AC4, PCM 16/32; outputs speaker, HDMI,
   HDMI ARC, Bluetooth, USB (which one is used depends on what is plugged in). Chip Realtek: hardware AV1, HEVC,
   Dolby Vision decoders (dvhe.dtr / dvhe.st / dvhe.stn, dvav.se), hardware AC3 / E-AC3 sound decoders.
5. **Reliability tests:** a whole long film, opening/closing many times, internet dropping mid-film (recovery).
6. **Picture filter inside the current player** (instead of a second player, Tony 11 Dec): Media3 video effects
   (`setVideoEffects`, a GL shader effect) — trial one filter, band smoothing (debanding), on a strong TV only.
   Keep it if it looks better and drops no frames; HDR films must keep their HDR picture. Off on weak TVs like the TCL
   (weak GPU, extra frame pass). Further filters one at a time, each tested. No second player (mpv).
   **Start from EMBER Vision** (`vision/Vision.kt`, `SharpenEffect.kt`): already Media3 effects with colour +
   contrast-adaptive sharpening, device tiers, HDR untouched, off after 24 dropped frames. Never measured on the TCL.
7. **Format labels exactly as Netflix shows them** (Tony, 11 Dec: wanted, but one-to-one with Netflix — place, size,
   look). Netflix (design-research/netflix-reference/Playback/06-paused-details.jpg and Movie-Details/01): in the meta
   line after "year · genre · length / Mini-series": an outlined **4K** box, then the **Dolby Vision · Atmos** mark,
   same height as the text; nothing else on the line. In our player that is the details over the stopped film. Only
   what really plays (from the decoder and sound track: 4K / HD, HDR10 / Dolby Vision, Atmos / 5.1). Before building:
   measure the labels in Netflix's frames (position, height, gap, stroke), and check which labels Netflix shows for
   HDR10 / 5.1 / HD titles (only 4K + Dolby Vision·Atmos seen so far). Lettering: Lampa N's own font at Netflix's size
   (Netflix Sans and Dolby's logo artwork are theirs: draw the mark in the same shape and size, not copied).
   **Plus a TS label** (Tony, 11 Dec): when the version playing is a cinema recording (TS / telesync, TC, CAM,
   CAMRip, HDTS in the source line's name), an outlined **TS** box in the same style and place as the 4K box, so it is
   clear the picture is a cinema copy. Netflix has no such label: same look as its 4K box. The source engine already
   marks such lines down (seg_play.js, −600) so a proper version plays first when there is one.
Not doing (Tony, 11 Dec): learnt skip intro / credits (the current ones work perfectly on series), changes to
skipping forward/back, advert skipping. **The player's look and controls stay exactly as built (Netflix); only
Dev-mode info and the labels above (Netflix's own) may be added.**

## To do — Russian trailers, Kinopoisk data and ratings through Tony's key service (11 Dec; wait for his go)

Tony's own Cloudflare service (built for EMBER, "/Users/tony/Firestick UI/cloud", README there) keeps the keys as
Cloudflare secrets: TMDB, OMDb, PoiskKino, kinopoiskapiunofficial, YouTube (`YT_KEY`). Tony: the keys are his, Lampa N
may use them.
1. **Russian trailers:** TMDB has a Russian trailer for ~1 Russian title in 3. The service's `trailer/{movie|tv}/{id}?lang=ru`
   searches YouTube once, keeps the answer for good (KV `TRAILERS`) and gives every TV the same. Needs `YT_KEY` and the
   KV store set by Tony (EMBER's notes: was "off" until then) — check first. 100 searches a day free (stops at 90).
2. **Kinopoisk data:** Russian descriptions / titles where TMDB has none; Kinopoisk rating.
3. **IMDb / Rotten Tomatoes ratings** (OMDb), for details — only where Netflix's look has room (check against Netflix).
How (my advice): a **separate small service for Lampa N** on the same Cloudflare account, same keys, its own limits
and web-page (CORS) answers, so EMBER and the clients' TVs are never touched. Catches: Lampa N's code is public, so
its address is readable — per-address limits and a daily cap protect the quota. Tony signs in to Cloudflare on the Mac
(`npx wrangler login`) and puts the keys himself (`wrangler secret put`); I never see or handle a key.

## Big idea — native Lampa N app, Lampa finds the films out of sight (Tony loves it, 11 Dec; LATER, after the lists above are finished — Tony's order)

Browsing as a real Android app (like EMBER: native drawing, never loading, smooth on 2 GB); on Play it asks Lampa,
out of sight, to find the film through MODS's and plays it in our player. MODS's stays inside Lampa (its code and VIP
login are Lampa's; we never copy how it talks to its servers). Fixes the "one shared thread" limit for good.
Research before anything is built:
1. **Can another app drive Lampa?** Lampa for Android (`top.rootu.lampa`) — does it accept an intent / deep link
   (`start_deep_link` exists) with a title and "play"? Lampa N inside Lampa could act as the agent: read the request,
   open the card, press MODS's (as `openFull` / `GO` / `SRC` already do) and hand the link to the player (as now).
2. **Lampa only works in front:** its timers stand still while another app is in front (seen with our player). So on
   Play Lampa comes forward under a cover (the film's picture, as Lampa N does now) for the 3–20 s MODS's needs, then
   our player takes over. Measure how long and whether it is ever seen.
3. **Which app:** grow the Lampa N Player (`app.lampan.player`, already installed, updates itself from GitHub) into
   the browsing app, or a new one. Same look as Lampa N (LampaN Original / Netflix Reference proportions).
4. **Memory on the 2 GB TCL:** a native app + Lampa's web view in the background + the player. Measure.
5. **Data shared with Lampa:** My list, Continue watching, watched marks, positions (Lampa keeps them; CUB sync) —
   how both sides stay the same.
6. **Settings and sources:** Lampa N's Settings (sources order MODS's → FXpro → ManGo, file size, language, sound) must
   reach Lampa's side.
7. Reuse EMBER's ways (never-black big picture, tabs kept built, unpacked-picture cache by device power, kept-ready
   trailer player) and the key service (Russian trailers, Kinopoisk, ratings).


## Audit continuation — Chromecast, Lampa N 3.10 (12 Dec 2026)

- Local working candidate is 3.10, 624,538 bytes. Chromecast remains on local extension URL port 18765; app data and extension list were left intact. The three temporary 404 entries were already removed by the user.
- All ten browser regression scripts passed, including new `t63.py`, which tests clean trailer artwork remaining behind its spinner before playback and fading after playback starts. Build, `node --check`, and `git diff --check` passed.
- Physical clean-trailer title art was visible underneath the loading spinner. A normal force-stop/relaunch showed the startup splash at about 8s and Home hero art by about 13s; one native trailer ran about 81s with zero lost frames and a 1.662s first decoded frame. ADB screenshots of native playback were black, and the still-to-video fade and actual trailer language/audio remain unverified.
- Physical language regression: with Russian selected, the user listened to the explicit Avengers: Doomsday Trailer action and confirmed English audio. 3.10 restricts the English-only Digital Digest source to English preference and keys memory/persistent caches by language; it has not yet been physically rechecked. This is an open release gate.
- 3.10 is not committed or published. The full device audit remains open; see the report section “3.10 continuation — physical trailer-language failure confirmed.”

## Audit continuation — Chromecast, Lampa N 3.11 (12 Dec 2026)

- The user’s requested trailer presentation is video picture only within Lampa; no YouTube app/menu/shell. A failed embedded trailer was confirmed to open YouTube TV because `TP.fallback()` explicitly called Android `openYoutube`. 3.11 removes that fallback launch; it closes the failed overlay, returns to Lampa, and gives a localized failure notice.
- Browser regression `t63.py` verifies embedded-player failure no longer requests YouTube app launch and that the clean overlay closes. Passes. The bundle builds as 3.11 (625,016 bytes); syntax check passes.
- Not yet reloaded or physically checked on Chromecast. The failed Avengers Endgame startup and actual Russian-dub audio are unresolved; continue language verification before the deferred visual/poster/Coming Soon audit. YouTube’s current embed player can still show its own branding; `modestbranding` is deprecated and ignored. Only a separate direct-video source can meet a strict “no YouTube mark inside the video area” requirement.

## Audit continuation — Chromecast, Lampa N 3.12 (12 Dec 2026)

- Removed focus scaling from Coming Soon cards and Search grid cards after the user identified posters shifting beyond their card bounds. Kept the focus outline and made it follow the unchanged poster box. `t64.py` geometry test and `t58.py` Top 10 alignment test pass.
- Physical Chromecast review confirms Coming Soon focus and Search recommendation focus no longer enlarge/offset the artwork. Home Top 10 rank 1 and rank 2 expand to wide detail cards by design; their artwork remains aligned with the focus frame. See 3.12 evidence and detail in `AUDIT-REPORT-CHROMECAST-3.09.md`.
- Further physical review of Series, Films, Coming soon, New this week, Top 10 films, My list, and Avengers: Doomsday → More like this found no additional poster/frame mismatch. The current My list contains Avengers: Doomsday (Coming) and the audit-generated Bad Day (New); no entries were changed during this pass.
- Current 3.12 candidate is on the Chromecast through the local test URL. App data remains intact. No trailer discovery/language changes were made.
- Remaining: full category/page/filter walk, network/image error retry, details and episode paths, real player lifecycle, stability, valid frame pacing, and the final full-suite/release check. The user asked that Claude Code handle trailer language/discovery later; this task remains paused on that track.

## Audit continuation — Chromecast, Lampa N 3.13 (12 Dec 2026)

- Research: the official Android LAMPA app describes itself as a browser client for Android/Android TV, and Chrome guidance recommends eager/default loading for images already in the first viewport while reserving lazy loading for offscreen images. Links and exact scope are in `AUDIT-REPORT-CHROMECAST-3.09.md`.
- Change: in `dev/seg_new.js`, the first four New & popular card images are eager; subsequent items remain lazy. No UI, trailer, or language behavior changes.
- Verification: `t65.py`, `t64.py`, `t58.py`, `node --check lampa-n.js`, and `git diff --check` pass. The 624,895-byte 3.13 bundle was fetched by the Chromecast from the local test server; the first Coming soon artwork was visible in a post-relaunch screenshot. No measured before/after latency claim.
- Continued physical review: Top 10 series, Films Popular, Top 10 films focus, and the Holidays genre filter displayed aligned images and focus frames. This is a sample; remaining film/series genres and paginated rows still need coverage.
- Continue slow/failing-image retry testing, pagination and category walk, detail/episode paths, stability, frame pacing, and release review. Trailer language/discovery remains deferred to Claude Code as requested.

## Audit continuation — Chromecast, Lampa N 3.14 (12 Dec 2026)

- Corrected a missed physical finding: on the focused Big Mouth card, the trailer preview hid the still artwork before visible playback and eventually showed YouTube's Subscribe/related-video end screen. The earlier saved Avengers captures were the wrong screens for the defect the user demonstrated; the precise live evidence is `current-screen.png` and `current-screen-2s.png` in the audit evidence folder.
- Tile previews now keep the poster until the YouTube bridge reports playback-time progress, give up to the poster after 2.2 s without progress, and stop at end (`loop:false`) to prevent YouTube end cards. The fallback iframe path has the same poster-first and stalled-preview behavior. No trailer discovery/language query changes.
- `t66.py` covers poster-before-progress, visible playback after progress, poster restoration on end, and stalled-preview fallback using a local fake YouTube API. `t66`, `t63`, `t64`, `t65`, `t58`, JS syntax, and whitespace checks pass.
- Device reload: after a normal force-stop/relaunch with app data preserved, the local server served the 625,117-byte `lampa-n.js` 3.14 bundle to the Chromecast. `3.14-relaunch.png` records the Home hero after reload. The changed `ln-yt.html` bridge is a separate page and has not yet been loaded/verified on-device; the browser fake-API test does not prove a real YouTube frame renders correctly.
- Still open: physically verify the updated bridge and tile preview, continue category/filter/page coverage, simulate image host failures/retry, details/episode paths, long-run stability and frame pacing, finish the report, and only then publish to GitHub. Do not mark the overall audit complete. Trailer language/discovery remains deferred to Claude Code.

## Audit continuation — Chromecast, Lampa N 3.16 (12 Dec 2026)

- The live 3.15 screen showed a black selected Tantara Top 10 wide card while its title and badge were visible. Added a card-level fallback: if a backdrop image errors, use that item's existing poster image for standard carousel and Top 10 rank cards.
- After a normal force-stop/relaunch with app data preserved, the server served the 625,954-byte 3.16 bundle to the Chromecast. On the same Tantara rank-1 selection the wide artwork, title, badge, and visible focus outline appeared; see `3.16-focused-top10-rank1.png`. This confirms the current image path renders; no induced image-host outage was run, so fallback activation still needs a controlled network-failure check.
- The selection outline is CSS `box-shadow` and takes no layout space; it was retained. No visual restyling or trailer/language behavior change was made in this patch.
- The complete audit is still in progress: tile-preview physical check, failure/retry cases, broader categories and pagination, detail/episode paths, stability and frame pacing, final Claude Code report, and GitHub release remain outstanding.

## User-requested trailer rollback

- The user asked to stop changing trailer discovery/language and restore the previous behavior for later Claude Code work. Rolled `dev/seg_trail.js` and `t61.py` back to the checked-in 3.08 baseline; kept unrelated visual fixes.
- Restored device language to English and Trailer language to Auto (Lampa language, then English). Clean-trailer and Russian-search toggles were left untouched.
- Kept only the clean-player failure safeguard so an embedded failure does not launch the YouTube app UI, consistent with the user’s earlier playback-display requirement. Rebuilt 3.11 bundle: 624,712 bytes. The local server served that exact bundle to the Chromecast after restart, and Settings → About showed 3.11. No more language/trailer tests until Claude Code takes over.
- A broad 11-script browser test run was interrupted at `t57.py` by the rollback request. Do not mark the final bundle’s full suite as passed; build, JS syntax, and whitespace checks did pass.

- Physical screenshots cover 3.09 Home, Series, Films, New & popular, My list, and the clean-trailer spinner. Full-video test playback created a Bad Day Continue watching entry; app data was not cleared. This audit-generated history row is documented in the report.
