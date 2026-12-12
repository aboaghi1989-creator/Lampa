# Lampa N — Chromecast visual, navigation, performance and playback audit

**Date:** 12 December 2026
**Device under test:** Chromecast with Google TV 4K (`sabrina`)
**App under test:** Lampa Android 1.14.0 (604), Chromecast screen output 1920×1080
**Local fix/build:** Lampa N 3.06, built from this checkout
**UI constraint:** preserve the existing Netflix-inspired design, dimensions, typography, colours and features.

> **Current continuation status (supersedes earlier 3.06-only/current-state statements below):** The checkout now builds **Lampa N 3.08**. The Chromecast is actively running 3.08 from the local test URL; Settings → Trailers shows the intended Auto value, and the 3.08 version label is visible. The Android package remains 1.14.0 (604). User already cleaned the three temporary 404 entries; this task did not touch those entries or clear app data. The browser regression suite rerun on 3.08 passed, including rank alignment, tab-image retention, explicit RU/EN trailer selection, settings-default recovery, and navigation/player race cases. This is still a local test build and has **not yet been pushed to GitHub**. Read the “3.08 continuation and release status” at the end for the authoritative current state and remaining hardware checks. Historical notes below are retained for audit trail and are not statements about the current active build where they conflict with this banner or the final addendum.

## Executive summary

This continuation used the actual Chromecast, revisited the main screens, inspected Top 10 movement at the far end of the row, installed the local 3.06 bundle for a hardware check, and added a regression test for the exact visual failure Tony described.

**A real poster alignment bug was reproduced.** In the physical app, moving to rank 10 made the selected media frame drift to the right instead of keeping the frame at the row’s left anchor. On the TV screenshot the frame was approximately x=475 at rank 10 versus x=201 at rank 1. The underlying assumption was that every card had the same width and media inset; the Top 10 rank “10” is wider than ranks 1–9. I changed row positioning to sum actual preceding card widths and compensate for the selected card’s internal poster offset. The corrected local build holds the media frame within **0.43 px** across ranks 1–10 in the Netflix profile and **0.38 px** in Original at 1920×1080. The test also passes a one-frame nine-key left/right burst.

No colour, sizing token, CSS animation, typeface, navigation model or screen layout was redesigned. The correction fixes alignment and makes fast movement land at a consistent position; **it does not establish a general frame-rate or loading-speed improvement**. The 3.06 bundle passed its browser regression and was later loaded on the Chromecast. Settings → About showed **Lampa N 3.06**. Films Top 10 rank 1 through rank 10 was repeated on the TV; the selected media frame remained at approximately x=195–196 rather than drifting right. Home, Series, Films, New & popular, My list, and Settings were visually sampled on the physical display. The original CDN loader URL was restored afterward and returned HTTP 200 / Worker. No GitHub publication was performed. During recovery from an accidental blank-screen state, I mistakenly cleared the Lampa Android app's local data. The app returned to first-run defaults; English was selected again, and the original CDN extension was re-added and verified. This reset local preferences and the extension list; unsynchronized local favorites/watch state may also have been affected. See the incident note below.

## Device and test setup

| Item | Observed value |
|---|---|
| Device | Google Chromecast with Google TV 4K, codename `sabrina` |
| Android | Android 14, SDK 34 |
| Physical memory | 1,974,804 kB (~1.9 GiB) |
| Display modes | Includes 3840×2160 from 23.976/24 through 59.94/60 Hz |
| Active display override | 1920×1080 |
| Lampa Android host | `top.rootu.lampa` 1.14.0, version code 604 |
| WebView | `com.google.android.webview` 158.0.8127.94 |
| Native video player | `app.lampan.player` 0.4.24 |
| Lampa N before fix | 3.05 |
| Lampa N local build after fix, confirmed in Settings → About | 3.06 |
| Lampa N extension URL at end of work | Prior CDN loader restored; card reported HTTP 200 / Worker |

Only the Chromecast endpoint was used for this audit. The separately attached TCL device was not tested. ADB was connected to the Chromecast over wireless debugging. The Lampa WebView is not debuggable, so its live DOM, JavaScript profiler, browser network panel and cache hit rate could not be inspected on-device.

### Capture method and limits

- The audit evidence directory contains continuous Chromecast screen recordings for navigation/tab runs, plus selected still screenshots. The stills shown in discussion are representative inspection points; they are not the complete visual record.
- Every frame actually encoded in each MP4 was decoded for review. The Chromecast `screenrecord` output in these runs was approximately **4.6–6 fps**, however, so motion between encoded frames was never captured. It cannot establish 60 Hz frame pacing or rule out sub-frame flashes/tearing. Android `gfxinfo` supplies separate aggregate frame timing, with the attribution limits described below.
- Additional one-off screenshots were captured during state checks. Those are diagnostic snapshots, not a second high-speed capture stream. Do not infer motion quality from a contact sheet alone.
- For a future smoothness sign-off, use a validated high-frame-rate external capture or Perfetto FrameTimeline on the same device, alongside the decoded screenrecord. Do not interpolate frames and present them as observed output.

During the original 3.05 audit, the host showed its 1.14.0 update prompt. Tony later installed that host update; this continuation measured the installed host as 1.14.0. After the accidental local-data reset, Lampa asked for its base URL and first-run language again. `http://lampa.mx` was retained and English selected. That reset was not part of the planned audit and is documented below.

## Scope and results by screen

| Screen / flow | Physical Chromecast | Browser harness / source review | Result and limits |
|---|---|---|---|
| Home | Viewed with hero, selected row, provider row, Continue Watching, Top 10 and ordinary poster tiles. D-pad navigation exercised. | Home data, focus and hero tests. | Main geometry and artwork settled correctly in the sampled view. Fast movement into Top 10 exposed CTV-01 below. No repeated cold/warm startup benchmark. |
| Films | Tab, hero and Popular films / Top 10 rows viewed; horizontal and vertical movement exercised on 3.06. | Row, poster, metadata and focus checks. | Rank 1 → 10 physical run held the selected media frame at x≈195–196. Static settled frames looked aligned. Reverse and held-repeat physical runs remain open. |
| Series | Tab and series hero viewed on 3.06; previous session also viewed Top 10 / Continue Watching and a details/episode path on 3.05. | Series, details, episodes, More Like This and back-navigation paths. | Sampled hero art/title fit within the screen. Full 3.06 Series Top 10 edge-to-edge run remains open. |
| New & popular | Tab, category pills and “Coming soon” cards viewed on 3.06. Trailer buttons, dates and artwork placement sampled. | New/popular, reminder and trailer mocks exercised. | Sampled cards/text columns fit; no repeatable clipping or overlap was visible in the capture. Failed network states remain untested. |
| My list | Page and Continue Watching row viewed on 3.06 before the data reset; one saved poster was present. | My List flow and list state covered by screen-walk harness. | The single saved item fit its box. The app-data reset may have removed unsynchronized local state; the current post-reset list is not a valid comparison. |
| Search | Not manually exercised on the physical TV in this pass. | Remote keyboard, search result opening/return and search screen paths passed in `t31.py`; no JS page errors. | Empty/error/network failure states were not tested on-device. |
| Movie / series details | Series details viewed, including title artwork, synopsis, metadata, actions and Back. | Movie/series details, episode list, More Like This and return paths tested with mocks. | Captured layout fit the page. Provider availability and every action were not exhaustively validated. |
| Episodes | Opened a real series episode path and returned through details. | Season/episode selection and playback handoff regression paths passed. | Full season switching and every episode control were not manually tested on the TV. |
| Settings / avatar menu | Not exhaustively walked on the physical TV in this pass. | Settings and profile switch covered by `t44.py`/`t57.py`. | Profile switching preserved geometry in the harness; this is not physical validation of every setting. |
| Native player | Real playback launched, showed a picture on the TV (Tony confirmed), advanced position, and Back returned to details. | Player actions and handoffs mocked in Playwright. | No complete pause/resume, both seek directions, audio/subtitle switch, network recovery or long playback test. ADB screenshots of the player’s video surface were black; controls and user confirmation established that video was visible. |

## Defect register

### CTV-01 — Top 10 selected frame drift at rank 10 — fixed locally

- **Severity:** P1 visual/navigation defect for Top 10 rows.
- **Reproduction:** Open Films or Series, enter a Top 10 row, move right from rank 1 through rank 10, and compare the selected backdrop frame’s left edge.
- **Observed on device:** the selected media frame moved right at the final two-digit rank (approximately x=475 versus approximately x=201 at rank 1). The selected content and white frame remained associated, but the rail no longer kept the selected media aligned to the same anchor. This matches the reported “posters move out of the box” symptom.
- **Root cause:** `placeTrack()` used `idx * (oneCardWidth + gap)`. The calculation treated all cards as identical and ignored the media’s inset inside a ranked card. Rank 10 has a two-digit number, so its `.n-rank__box` begins farther inside the parent than a one-digit rank.
- **Fix:** `placeTrack()` now sums actual widths of the preceding items and offsets the track by the difference between the selected media inset and the row’s first media inset. During a focus change it measures after the previous/current card width transitions are disabled, then uses the actual track displacement for the neighboring-card slide. Removed the obsolete cached uniform width.
- **Before:** new regression test `dev/test/t58.py` failed with **146.13 px** maximum selected-frame drift across ranks 1–10 in Netflix profile.
- **After:** test passes at **0.43 px** spread in Netflix profile and **0.38 px** in Original profile at 1920×1080. The test covers rank 1 through 10 and same-frame bursts of nine Left and nine Right focus moves. No page errors.
- **Visual design:** no CSS, size, colour, type or timing changes. Only the rail’s translation now follows actual card geometry.
- **Hardware verification:** the local 3.06 bundle was loaded and identified in Settings → About. A Films Top 10 rank 1 → 10 pass was observed on the TV; after the fix the selected media frame stayed at the left anchor (about x=195–196). The captured after-fix frame is below. Reverse, held-repeat, and Series Top 10 passes are still needed.

The before image is from physical Chromecast 3.05 and shows the original rightward drift. The after image is from the physical Chromecast after loading local 3.06 and moving to rank 10. The selected frame is back at the row's left anchor. Browser regression values above provide the more precise numeric comparison.

![Chromecast 3.05 Top 10 rank 10 focus frame before the local fix](dev/test/evidence/top10-rank10-before-chromecast-3.05.png)

![Chromecast 3.06 Top 10 rank 10 after the alignment fix](dev/test/evidence/top10-rank10-after-chromecast-3.06.png)

### CTV-02 — Trailer alignment during row movement — no separate persistent defect confirmed

- The sampled on-device trailer preview was clipped to the selected media box. The player’s shared overlay positions itself from the media element’s live bounds (`PV.place()`); the Top 10 focus frame itself was incorrectly offset at rank 10, which also made its preview appear away from the row’s expected anchor.
- Captured YouTube preview frames sometimes showed a centered pause glyph/dark transition frame. Later frames showed video. No persistent app-drawn pause icon or independent trailer displacement was reproduced after the frame settled.
- **Status:** CTV-01 corrects the ranked media anchor used by a preview in that tile. A separate trailer crop/vertical-offset adjustment was not made because there was not enough evidence to distinguish expected YouTube crop from an actual playback layout defect. User-confirmed TV picture was visible; screenshot capture does not faithfully capture the native player’s protected video surface.

### CTV-03 — Historical host-app update prompt (resolved)

- **Historical observation:** an earlier 1.13.7 screenshot offered host version 1.14.0. That screenshot is no longer representative of the device and must not be used as current evidence.
- **Current verified state:** Chromecast package `top.rootu.lampa` is version **1.14.0 (604)**. Tony already installed it; the user explicitly asked to skip any further Lampa update.
- **Status:** closed as historical context. Startup timing remains a separate measurement and must not be attributed to an update prompt.

### CTV-04 — Torrent mock Back path error — inconclusive harness issue

- Previous test `t43.py` reported `Lampa is not defined` on a mocked torrent Back path. The app’s physical navigation smoke test and other torrent/episode mocks did not reproduce it. The harness injects a parser stub on a timer, so the result remains inconclusive; do not treat it as a confirmed product defect or a passing test.
- **Status:** fix the stub’s setup order and rerun before relying on this test.

## Performance, loading and memory findings

### What was measured

- The earlier 3.05 device capture recorded 662 window frames over a window spanning roughly 70 seconds: P50 19 ms, P90 32 ms, P95 44 ms, P99 85 ms, 69.94% classed as janky. The interval included page loading, artwork and trailer work; it does not isolate a remote burst and cannot be used as a before/after result.
- Additional controlled baseline on the installed 3.05 app: after resetting `gfxinfo`, nine Right events were injected at ~60 ms spacing; the ADB sequence took **2.08 s** end-to-end. `gfxinfo` reported **104 frames**, **22.12%** current jank classification (100% under the legacy threshold), P50 **31 ms**, P90 **48 ms**, P95 **61 ms**, P99 **109 ms**, 12 slow-UI-thread frames, 23 slow issue-draw frames, and 23 missed deadlines. GPU time was P50 **5 ms** / P95 **10 ms**. Display output was 1920×1080 at 59.94 Hz. One memory snapshot after the interaction reported **270,736 kB PSS** for Lampa N. This run began with a tile preview active and includes focus/row animation and preview stop behavior; it is a reproducible 3.05 baseline, not an isolated attribution to one function.
- A separate **15-minute** 3.05 stability sample stayed on the Films Top 10 row, injecting three Left and three Right moves each minute and sampling `dumpsys meminfo`/recent logcat. PSS ranged **265,495–298,464 kB** (about 259–291 MiB); start was 282,752 kB and final was 266,249 kB. No fatal exception, ANR or renderer-crash entry appeared in the sampled log tails. This supports “no monotonic PSS growth in this one-row browsing scenario”; it does not cover screen changes, playback, background/foreground or 3.06.
- Earlier spot checks showed Lampa process PSS around 279–346 MB during Home/navigation, graphics PSS around 136–203 MB, and native player PSS around 149 MB in one playback capture. These are spot checks, not a leak or long-run study.
- One real stream reported first picture after **8,688 ms**, at 3840×2160 Dolby Vision using `c2.amlogic.hevc.decoder`. Position advanced from 0:31 to 1:12 during observation. The next episode was prefetched with a reported 40-second buffer. This is one source/stream on one test run, not a player startup target.
- No paired 3.04/3.05/3.06 physical frame benchmark was available. No honest device FPS improvement can be claimed for the local fix.

### Image path reviewed in source

- TMDB artwork paths resolve to `w300`/`w500`/`w780`/`w1280`/`original` variants, depending on poster, tile, details and hero use.
- `PIC` stores eligible TMDB images in IndexedDB (nominal 300 MiB disk cache), returns direct image URLs on a cache miss while saving in the background, and keeps object URLs in a bounded in-memory map (trim after roughly 350 entries). `warm()` reads cached Blobs back as object URLs. Hero art and nearby row art have separate prefetch paths.
- This review did **not** inspect actual TV request/response sizes, decode time, cache hit rate, cancellation effectiveness, GPU texture upload or stale callback frequency. Those require WebView instrumentation/network logging or a repeatable physical proxy trace; the WebView debugging socket was not present.
- A visible image can still be temporarily unavailable while the request/decoder/player work is in flight. No persistent broken or wrongly matched poster was confirmed in the sampled screens; “never see loading” is not established.

### Performance assessment

The confirmed fix is geometric correctness. It adds a short sum over preceding row cards when placing focus; it does not add image prefetch or change the animation engine. Android/Chrome guidance recommends inspecting reproducible slow frames with FrameTimeline/Perfetto and avoiding repeated forced layouts; `gfxinfo` alone is not sufficient to attribute the previous mixed frame window to a particular gesture. The local app’s old performance plan refers to `dev/seg_perf.js`, which is absent from the current source tree, so its recorder instructions are stale.

## Playback and crash observations

- On the Chromecast, a real Blade Runner 2099 S1E1 action launched the native player. First picture and position advancement were logged; Back returned to details with Resume. Tony confirmed the TV displayed the picture.
- The decoder capability probe logged one unsupported Dolby Vision profile candidate (`dvhe.08.06`); the player then initialized the Amlogic HEVC decoder and reported a first frame. This was not a fatal playback failure.
- One Chromium log warned that the guessed coded size was 854×480 while a 4096×2304 buffer arrived; playback continued and the player later reported its first frame.
- No `FATAL EXCEPTION` or `ANR in` was found in the captured logcat windows. This only describes those windows; it is not a guarantee of crash-free extended use.
- Audio output was not independently verified. Pause/resume, seek, audio/subtitle switching, extended playback, network interruption, app background/foreground recovery and repeated player launches remain untested on the physical TV.

## Regression test results after the fix

Playwright was available in `/private/tmp/lampa-audit-pydeps`; no workspace Python dependency was added.

| Test | Result |
|---|---|
| `dev/test/t58.py` — Top 10 rank anchor, both profiles, sequential plus same-frame burst | **PASS**; Netflix spread 0.43 px, Original 0.38 px, no page errors. It failed before the fix with 146.13 px drift in Netflix profile. |
| `dev/test/t30.py` — focus and page path | **PASS**, no JS errors. |
| `dev/test/t31.py` — series/episodes/details/search/New & popular/My list navigation | **PASS**, no JS errors. |
| `dev/test/t40.py` — hero/tile trailer state and rapid focus | **PASS**, trailer player state reached, no JS errors. |
| `dev/test/t42.py` — tile motion sample | **PASS**; motion returned to the resting anchor. |
| `dev/test/t49.py` — ordinary row transition samples | **PASS**, no JS errors; frame returned to x=48 in the 1280×720 harness. |
| `dev/test/t57.py` — profile switch/layout regression | **PASS**; Original home geometry was identical before/after switching. |
| `dev/test/t43.py` — torrent mock | **INCONCLUSIVE** due to the timed `Lampa` mock initialization noted above. |

`python3 dev/build.py` produced `lampa-n.js` **3.06**, 617,747 bytes. `node --check lampa-n.js` and `git diff --check` passed. The generated JavaScript is ASCII-only. No application CSS or player code changed.

## Internet research

Research focused on authoritative Android, Chrome and Google guidance relevant to this app’s Android WebView and D-pad navigation:

- Android recommends keeping frames within 16 ms for 60 Hz and using FrameTimeline/Perfetto to find slow or frozen frames. It also cautions that `gfxinfo` may not cover all user-visible rendering, so the earlier 662-frame aggregate cannot prove the exact gesture was slow or quantify this fix. [Android slow rendering](https://developer.android.com/topic/performance/issues/render), [Android performance inspection](https://developer.android.com/topic/performance/inspecting-overview?hl=en), [WebView tracing with Perfetto](https://developer.android.com/develop/ui/views/layout/webapps/trace-webview?hl=en).
- Chrome explains that reading geometry after style changes can force synchronous layout and repeated read/write interleaving causes layout thrashing. The row code deliberately does one layout flush after focus-size transitions are disabled, then reads widths in a read-only loop before writing the new track position. This is bounded by the current row length. [Chrome forced reflow](https://developer.chrome.com/docs/performance/insights/forced-reflow), [Web.dev high-performance CSS animations](https://web.dev/articles/animations-guide).
- Web performance guidance favors composited `transform`/`opacity` animations when suitable and warns that `will-change` can increase memory/layer cost. This supports keeping the existing transform-based movement while correcting its geometry; it does not justify adding more promoted layers without measurement. [Web.dev animations and performance](https://web.dev/articles/animations-and-performance).
- Google’s YouTube IFrame API documentation covers playback readiness, event states and browser autoplay restrictions; embedded player timing can therefore depend on an external iframe/player state as well as local UI. No claim is made that the transient pause glyph came from Lampa’s own UI. [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference).

## Files changed

- `dev/VERSION` — bumped from 3.05 to 3.06.
- `dev/seg_nav.js` — calculate the horizontal focus translation from actual card widths and rank-media inset; remove uniform-width cache.
- `lampa-n.js` — regenerated bundle.
- `dev/test/t58.py` — regression test for rank 1–10 anchor stability in both profiles and burst navigation.
- This report — supersedes the earlier shallow 3.05 report.

## Production readiness and remaining work

**Status: CTV-01 is fixed in local source and passes the browser regression. An earlier physical pass of the forward rank 1 → 10 path on local 3.06 was recorded, but a later attempt to reinstall the local bundle did not activate: after restart, the Extensions screen showed no installed Lampa N entry and the local server logged no bundle GET. The current physical state therefore cannot be treated as a verified 3.06 run. The public CDN still serves 3.05, so the fix is not deployed to the user's normal extension path. This is not a complete release sign-off: reverse/held navigation, Series Top 10, measured 3.06 frame pacing, and the remaining physical flows are open.**

Before calling this release-ready, Claude Code / the next reviewer should:

1. Repeat Films and Series Top 10 rank 1 → 10 → 1 at normal and held/repeated D-pad speeds. Films rank 1 → 10 has passed once on the physical 3.06 build; the other directions/pages remain open. Check the focus frame, poster edge and trailer crop by eye.
2. Capture an isolated same-device gesture trace with Perfetto FrameTimeline or a reliable recorder. The previous `gfxinfo` window is too broad. Add back a current recorder only if it can be validated on the Chromecast WebView.
3. Measure launcher-to-interactive startup across repeated cold and warm runs, separating host initialization from provider/network delays. The old 1.13.7 → 1.14.0 prompt is resolved and is not part of current-device testing.
4. Run 15–30 minutes of browsing and repeated playback/back cycles; sample PSS and logcat at fixed intervals for growth, renderer loss, crashes and ANRs.
5. Test physical search empty/error states, every settings control, provider failures/retries, and player pause/resume/seek/audio/subtitles/network recovery.
6. Make repeated slow-network and warm-cache runs and record request → image-visible latency for hero, visible row, next row and off-screen row. This is needed before changing the image cache/prefetch strategy.
7. Fix and rerun the `t43.py` mock ordering issue before counting that torrent Back path as regression-covered.

**Do not claim 60 FPS, instant posters, exhaustive provider coverage, or production-ready long-run stability from the current evidence.** CTV-01's forward path has been physically checked once on 3.06; the reverse path, repeatability, other rows, and smoothness measurements still need hardware verification.

## Device recovery incident and current state

While navigating away from a blank screen, I accidentally invoked `pm clear top.rootu.lampa`. This Android command erased Lampa's local app data. This was my mistake and was not needed for the audit. It reset the base URL prompt, language, app preferences and registered extensions; it may have removed local favorites or playback state that had not synced to an account. I did not have a pre-clear device backup to restore those values from. I selected English, kept the base URL at `http://lampa.mx`, and re-added the exact prior loader URL:

`https://cdn.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/loader-n.js`

The Extensions screen returned HTTP 200 / Worker, and after an ordinary app restart the Chromecast log showed a GET to that exact URL and Lampa N Home rendered again. I also checked the public bundle that the loader fetches: GitHub `main/lampa-n.js` still identifies itself as **3.05** (618,280 bytes), so the CDN-backed build does not contain local 3.06. I did not publish the fix. The host app remains at 1.14.0; no further host update is needed or planned. The device's local preferences remain at defaults following the earlier reset. Please review/sync the user's favorites, watch history, and preferred UI options on the device.

**Latest continuation update (15:16 UTC):** while attempting another local-bundle comparison, the Extensions screen no longer showed an installed Lampa N card after the restart. The local test server received only two `HEAD` checks and **no `GET`** for `lampa-n.js`, so the test bundle was not fetched or activated in this attempt. The temporary server has now been stopped. This later state supersedes the earlier “original CDN loader currently restored” statement: at the latest check, the Extensions screen displayed only **Add Plugin**. The app should be restored to the original loader before further hardware testing. This is an unresolved setup issue; no physical before/after claim is made for the row-loading queue change in this continuation. **This was resolved in the later 3.08 continuation documented below:** the local server served the 3.08 bundle to the Chromecast, and the Settings screen displayed Lampa N 3.08. The device is currently on the local test URL pending publication and CDN restoration.

## 3.08 continuation and release status

This section is the current record. It supersedes earlier statements that the extension was missing, that only 3.06 was active, and that further local activation was unconfirmed.

### Current device and preserved state

- Chromecast with Google TV 4K (`sabrina`) is connected over ADB. Installed host package is `top.rootu.lampa` 1.14.0, version code 604. Display override is 1920×1080.
- The active extension fetched `lampa-n.js` from the local test server at `http://192.168.1.12:18765/lampa-n.js`; server logs show successful HTTP 200 GETs from the Chromecast at 17:45 local time. Settings → Trailers shows **Lampa N 3.08** at the bottom.
- App data was preserved in this continuation. The app was force-stopped and restarted normally to activate the bundle; no `pm clear` was used. The earlier accidental reset remains a historical incident and may have lost unsynced data. My list is still empty following that earlier reset, not because of this 3.08 work.
- The user confirmed they already removed the three temporary 404 plugin entries. This audit did not edit the extension list or re-add those entries.
- Before publication, the active device URL still points to the local test server. After GitHub publication, change it back to the existing public loader URL and verify the fetched build/version. Do not leave the Chromecast dependent on the local server.
- The trailer-language setting has been restored to **Auto (Lampa language, then English)**. Settings screenshots captured the setting in Russian, English, and Auto for visual confirmation; the device was returned to Auto.
- A fresh visual walk on active 3.08 captured Home, Series, Films, New & popular, My list, and Search. Home/Series/Films hero art and the New & popular cards appeared fully rendered in settled screenshots. My list is empty following the earlier app-data reset. Search recommendations rendered; a visible Dune artwork mark that resembles a spinner stayed the same after five seconds and is part of the poster artwork, not a loading spinner.
- On active 3.08, the Films Top 10 path was moved rank 1 → rank 10 → rank 1. The selected frame remained at the same left anchor at approximately x=195; rank 10's poster stayed within its frame. Screenshots are saved below. This is a settled-frame visual check, not a frame-rate measurement or high-speed capture.
- Latest sampled Android logcat window had no `FATAL EXCEPTION` or `ANR in` entry. It did contain a Chromium shared-image mailbox error and an SSL handshake error (`net_error -202`); their source and user-visible impact were not established. One post-browse memory snapshot reported app PSS 305,416 kB; it is a single mixed-workload snapshot, not leak evidence or a before/after result.

### Changes from 3.06 through 3.08

| Area | Change | Why | Evidence / limit |
|---|---|---|---|
| Top 10 row geometry (3.06) | Position the focused rank using measured widths of preceding cards and the selected rank poster inset rather than assuming a uniform width. | Two-digit rank 10 made the focused poster/frame drift horizontally. | `t58.py`: 146.13 px pre-fix drift; post-fix spread 0.43 px Netflix profile / 0.38 px Original profile, including quick bursts. Physical rank movement was viewed on the Chromecast on 3.06 and repeated on 3.07. |
| Row loading (3.06) | Limit concurrent row-data work and paint ready rows in order, at most one row per animation frame; drop work for detached screens. | Avoid many rows constructing large tile DOM batches at once during tab/category changes. | Source and browser flow tests cover navigation; the measured device smoothness change is **not isolated** and no numeric performance gain is claimed. |
| Hero art during tab change (3.07) | Keep the last successfully decoded hero image visible behind a replacement while the next tab’s request is pending. | Avoid an empty/black content area while new tab data/artwork loads. | `t62.py` delayed-response test confirms existing decoded artwork stays visible during a 2.2-second request delay and the new tab data arrives without JS errors. It does not measure real CDN latency or prove every production image decodes successfully. |
| Image swap timing (3.07) | Wait for image decode before swapping hero, focused-tile clean art, and clean-art overlays; discard stale image completions. | `load` alone can fire before decode/paint is ready, and stale responses can replace newer focus artwork. | `t62.py` exercises the retained hero path; source guards stale focus swaps. Physical 3.08 confirmation is limited to displayed screens, not a network-throttled image trace. |
| Trailer language (3.07) | Explicit RU and EN preferences accept only catalog entries tagged with the selected language. Auto retains its existing Lampa-language/English behavior. Public YouTube search is not accepted as proof of the spoken language when RU/EN is explicitly selected. | Prevent language fallthrough and avoid claiming unverified YouTube search results are in the requested spoken language. | `t61.py`: RU→`RU-VID`; EN→`EN-VID`; RU with only English metadata→no trailer. Metadata cannot verify the actual audio track. |
| Invalid/missing preference (3.08) | Validate the saved trailer-language preference and default invalid/missing values to Auto; generic select controls now recover from invalid values using their declared default. | After the prior app-data reset the UI showed “undefined” for trailer language. | Physical Settings showed Auto instead of “undefined”; RU and EN options were also visually checked, then Auto restored. |

No visual redesign was made. Existing layout, dimensions, typography, colour, row animation and features were kept. The change to image visibility is a timing/state correction, not a redesign. It does not make an unavailable image appear instantly; it leaves the previous decoded hero visible until new content is ready.

### 3.08 regression run

The local Python environment initially lacked Playwright. Installed Playwright 1.60 for the user account and its Chromium runtime; no project dependency file was changed. Then ran the suite against the regenerated 3.08 bundle:

| Test | Result |
|---|---|
| `t30.py` | **PASS**; focus and route smoke paths, no page errors. |
| `t31.py` | **PASS**; details, episodes, More Like This, category/search/My List paths, no page errors. |
| `t40.py` | **PASS**; hero/tile trailer state under rapid focus, no page errors. |
| `t49.py` | **PASS**; row transition timing samples returned to the expected resting anchor, no page errors. |
| `t55.py` | **PASS**; late details/tile trailer cancellation, torrent and episode Back paths, search focus while results change, screensaver stops trailer, no page errors. |
| `t57.py` | **PASS**; profile switching preserved Original geometry exactly in the harness, no page errors. |
| `t58.py` | **PASS**; rank 1–10 focused media frame spread 0.43 px; reverse/burst path included; no page errors. |
| `t61.py` | **PASS**; RU/EN selection, no cross-language fallback when RU has only English-tagged metadata, and invalid saved preference behaves as Auto using the Lampa RU interface; no page errors. |
| `t62.py` | **PASS**; previous decoded hero remains visible during a delayed tab response; new content arrives; no page errors. |
| Build and static checks | **PASS**; `python3 dev/build.py` produced 3.08 / 622,842 bytes; `node --check lampa-n.js`; `git diff --check`. |

These are browser-mock/regression checks, not a substitute for live provider availability, real trailer audio, or an end-to-end TV network trace. Test completion does not close the open hardware checks below.

### 3.08 screenshots

![3.08 Chromecast trailer settings restored to Auto](dev/test/evidence/chromecast-full-audit/3.08-trailer-auto.png)

![3.08 Chromecast trailer language set to Russian for the settings check](dev/test/evidence/chromecast-full-audit/3.08-trailer-ru.png)

![3.08 Chromecast trailer language set to English for the settings check](dev/test/evidence/chromecast-full-audit/3.08-trailer-en.png)

![3.08 Chromecast Home hero and row layout](dev/test/evidence/chromecast-full-audit/3.08-home.png)

![3.08 Chromecast Series tab hero and posters](dev/test/evidence/chromecast-full-audit/3.08-series.png)

![3.08 Chromecast Films tab hero and posters](dev/test/evidence/chromecast-full-audit/3.08-films.png)

![3.08 Chromecast New and popular categories and cards](dev/test/evidence/chromecast-full-audit/3.08-new-popular.png)

![3.08 Chromecast Search keyboard and recommendations](dev/test/evidence/chromecast-full-audit/3.08-search-after-5s.png)

![3.08 Chromecast empty My list following the earlier app-data reset](dev/test/evidence/chromecast-full-audit/3.08-my-list.png)

![3.08 Films Top 10 rank 10 selected frame](dev/test/evidence/chromecast-full-audit/3.08-films-top10-rank10.png)

![3.08 Films Top 10 returned to rank 1](dev/test/evidence/chromecast-full-audit/3.08-films-top10-rank1-return.png)

Raw Chromecast recordings remain in the local evidence directory and are not included in this GitHub change because the three recordings total roughly 56 MB. The report links the representative stills; recordings can be shared separately if Claude Code needs them.

### Research and what it supports

- `HTMLImageElement.decode()` is specifically intended to resolve once an image is loaded and decoded and is safe to use, including when swapping an existing image. That supports the decode-before-swap implementation; it does not guarantee network speed or prevent failed requests. [MDN: HTMLImageElement.decode()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)
- Chromium guidance warns about forced synchronous layout and repeated read/write interleaving. The Top 10 fix measures the actual settled card geometry after focus-size transitions are disabled, then writes the transform, rather than multiplying a uniform width assumption. [Chrome: forced reflow insight](https://developer.chrome.com/docs/performance/insights/forced-reflow), [Web.dev: high-performance CSS animations](https://web.dev/articles/animations-guide)
- Android’s current rendering guidance recommends investigating slow frames with FrameTimeline/Perfetto and cautions against interpreting broad aggregate graphics data as a direct fix measurement. Existing `gfxinfo` values in this report cover mixed workloads and must not be used as proof that 3.08 is faster than 3.05. [Android: slow rendering](https://developer.android.com/topic/performance/issues/render), [Android: performance inspection](https://developer.android.com/topic/performance/inspecting-overview?hl=en), [Android: trace WebView with Perfetto](https://developer.android.com/develop/ui/views/layout/webapps/trace-webview?hl=en)
- Trailer selection depends on language metadata exposed by the catalogue/provider; a RU/EN tag is not an independent audio recognition result. Therefore the fix enforces metadata-tag matching but the audio of each chosen YouTube/catalogue trailer still requires physical listening verification. YouTube’s API documentation also describes asynchronous player readiness/events, which helps explain why trailer start is not a sub-millisecond local operation. [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- The Lampa Android host source performs its own startup synchronization of language, storage and bookmarks; this is separate from Lampa N’s page/image code and is a source-backed reason not to attribute all launcher delay to this extension. [Lampa Android MainActivity source](https://github.com/lampa-app/LAMPA/blob/main/app/src/main/java/top/rootu/lampa/MainActivity.kt)

### Remaining work before calling the entire audit complete

1. **Deeper physical screen walk on active 3.08:** main tab landing screens, Search recommendations, settings, and Films Top 10 rank 1→10→1 have now been viewed on the active build. Still walk all category filters and pagination, open representative details/episodes, test list add/remove, and exercise empty/error/retry states plus the profile menu.
2. **Physical language playback:** open actual Russian and English titles, hear the trailer audio, and check several choices against the selected language. Browser tests validate metadata matching only; they cannot validate spoken audio or the actual YouTube stream.
3. **Trailer lifecycle/player:** verify tile/background/detail trailer start, stop, Back, audio, pause/resume, seek, subtitles, repeated open/close, and switching to native playback on the Chromecast.
4. **Slow/failed network:** test cold/warm cache, slow image response, broken URL, interrupted request and retry. Record request-to-decoded-art timings. Current delayed browser test validates retained image, not provider/CDN behavior.
5. **Performance sign-off:** capture validated high-rate external video or Android FrameTimeline/Perfetto for a reproducible same-device gesture and tab load. Existing screenrecord is ~6–12 encoded fps and misses intervening frames; `gfxinfo` samples are mixed workloads. No 60 FPS, <1 ms, instant image, or quantified speed-up claim is justified.
6. **Stability/memory:** perform 15–30 minutes of browsing and playback/back cycles on 3.08 while sampling PSS, logcat, renderer loss, fatal exceptions and ANRs. The earlier 15-minute observation was on 3.05 and one-row browsing only.
7. **Provider breadth:** check categories/providers and representative RU/EN titles, pagination, missing artwork and season/episode availability. The mock harness cannot establish every live provider’s response shape.
8. **Release:** commit/push 3.08 and this report to the authorized GitHub repo, then replace the local test URL on the Chromecast with the public loader, confirm CDN cache gives 3.08, and stop the local server. The 3.08 source is not published yet.

### Release recommendation

3.08 is a tested candidate containing concrete focus geometry, decoded-image swapping, stale-image protection, explicit trailer-language filtering and settings-default recovery. The browser regression suite is green, and the device confirms 3.08 plus Auto language preference. The entire requested hardware audit is **not yet complete**: the physical screens, real trailer audio, player lifecycle, slow-network behavior and release deployment still need direct verification. Do not describe the candidate as fully production-certified or claim quantified device speed-up. After GitHub deployment, Claude Code can port the source changes, tests and report while repeating the device-specific checks on each target device.
