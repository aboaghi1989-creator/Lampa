# Lampa N — Chromecast visual, navigation, performance and playback audit

**Date:** 12 December 2026
**Device under test:** Chromecast with Google TV 4K (`sabrina`)
**App under test:** Lampa Android 1.14.0 (604), Chromecast screen output 1920×1080
**Snapshot covered by this report's opening sections:** Lampa N 3.09. The latest candidate is 3.16; see [Claude Code handoff](CLAUDE-CODE-HANDOFF-CHROMECAST-3.16.md) and the appended 3.16 continuation.
**UI constraint:** preserve the existing Netflix-inspired design, dimensions, typography, colours and features.

> **Historical 3.09 status (12 Dec 2026):** At that point the checkout built **Lampa N 3.09** (624,234 bytes) and the Chromecast used the local test URL; the host was 1.14.0 (604). The full audit remained open. This is a chronological report, so its early sections preserve the state as observed then. **For current state, use the 3.16 handoff linked above:** the current local candidate is 3.16, the Chromecast fetched the 625,954-byte bundle from the local server, and no GitHub publication has been made. Trailer-language audio, physical preview verification, image-failure cases, broader page coverage, performance traces and stability checks remain open.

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

## 3.08 continuation and historical release status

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

### 3.08 historical release recommendation (superseded by the 3.09 continuation)

3.08 was a tested candidate containing concrete focus geometry, decoded-image swapping, stale-image protection, explicit trailer-language filtering and settings-default recovery. The browser regression suite is green, and the device confirms 3.08 plus Auto language preference. The entire requested hardware audit is **not yet complete**: the physical screens, real trailer audio, player lifecycle, slow-network behavior and release deployment still need direct verification. Do not describe the candidate as fully production-certified or claim quantified device speed-up. After GitHub deployment, Claude Code can port the source changes, tests and report while repeating the device-specific checks on each target device.


## 3.09 continuation — active build and next release gate

### Candidate, device, and observed behavior

- Local source and generated bundle now identify as **3.09**; `python3 dev/build.py` produced 624,234 bytes. `node --check lampa-n.js` and `git diff --check` passed.
- Chromecast `sabrina` remained connected over ADB and was navigated on the local test bundle. Local server URL is `http://192.168.1.12:18765/lampa-n.js` (port 18765). No app-data clear or extension-list change was performed. The user had already removed the three temporary 404 entries.
- A normal force-stop/relaunch with local app data preserved showed the Lampa N splash at about 8 seconds; by about 13 seconds, Home and full hero artwork were visible. At about 23 seconds, a different video frame was visible in the hero. This is a warm-cache relaunch sample, not a cold boot benchmark or proof of a fixed startup time.
- A physical tab walk on 3.09 showed Series, Films, New & popular, and My list rendering with their hero art/cards visible in settled screenshots. During this check the My list screen showed one “Continue watching” entry for Bad Day. This entry was generated by our own full-video playback test during this audit; it was not present in the earlier post-reset My list capture. No app data was cleared. The entry remains in viewing history because I did not identify a safe, confirmed UI removal action.
- Dune Part Three details and More Like This posters rendered. Selecting its Trailer launched `app.lampan.player/.PlayerActivity`; logcat recorded AVC/AAC decoder setup and `first picture after 1662 ms: 2378x1080 video/avc SDR`. That trailer then ran about 81 seconds until Back, with `0 pictures lost`. Treat this as one observed run, not a median or a quantified performance gain. ADB screenshots of the native player were black, so they do not prove what the TV displayed during startup.
- **The 3.09 clean-trailer poster fallback is physically confirmed:** on the Chromecast, title artwork was visible beneath the red loading spinner before the video started. The physical fade from poster to video has not yet been captured.
- The first capture named `3.09-trailer-loading.png` showed the settled More Like This page, not a loading frame. It has been renamed `3.09-more-like-this-screen.png`. Current accurate 3.09 evidence includes `3.09-clean-trailer-still-under-spinner.png`, `3.09-current-details.png`, `3.09-detail-bad-day.png`, `3.09-detail-trailer-action.png`, `3.09-native-player-adb-capture-black.png`, `3.09-startup-8s-splash.png`, `3.09-startup-13s.png`, and `3.09-startup-23s.png`.

### 3.09 change and test

The full-screen clean trailer layer now snapshots available title artwork from Lampa N detail, hero, tile, news, or episode elements, then shows it underneath the loading spinner. When the video reports playback, the still fades away. This addresses the confirmed blank-with-spinner behavior in that WebView layer while retaining the existing UI. It does not change native `PlayerActivity` startup, guarantee an artwork source exists, or make remote video start instantly.

`t63.py` passes with a delayed YouTube-frame mock: before the first frame, the title backdrop remains at opacity 0.72 under the spinner; after playback begins, the still fades to opacity 0 and the spinner is hidden. This verifies the transition logic in the browser harness. The poster-under-spinner state is also physically confirmed; the physical fade after the first video frame is still open.

The complete 3.09 regression batch passed: `t30.py`, `t31.py`, `t40.py`, `t49.py`, `t55.py`, `t57.py`, `t58.py`, `t61.py`, `t62.py`, and `t63.py`. Notable outputs: Top 10 alignment spread 0.43 px in the Netflix profile; RU and EN language metadata selection passed; invalid preference recovered to Auto; delayed hero response retained existing art; no JavaScript errors were reported by these runs. These are browser harnesses, not physical-provider, audio, or performance benchmarks.

### 3.09 physical stills

![Chromecast 3.09 clean-trailer title artwork visible under the loading spinner](dev/test/evidence/chromecast-full-audit/3.09-clean-trailer-still-under-spinner.png)

![Chromecast 3.09 details screen with full hero artwork](dev/test/evidence/chromecast-full-audit/3.09-current-details.png)

![Chromecast 3.09 Home screen with full hero artwork after relaunch](dev/test/evidence/chromecast-full-audit/3.09-startup-13s.png)

![Chromecast 3.09 Series tab](dev/test/evidence/chromecast-full-audit/3.09-series-tab.png)

![Chromecast 3.09 Films tab](dev/test/evidence/chromecast-full-audit/3.09-films-tab.png)

![Chromecast 3.09 New and popular page](dev/test/evidence/chromecast-full-audit/3.09-new-popular-tab.png)

![Chromecast 3.09 My list page after the test-created playback history entry](dev/test/evidence/chromecast-full-audit/3.09-my-list-tab.png)

### Release status and work still needed

3.09 is superseded by the 3.10 working candidate described below. The existing public loader is not yet updated; do not treat the Chromecast local test URL as a multi-device deployment. The user previously authorized publishing to GitHub once the work is finished, but the full device audit has not reached that gate. Continue the screen/category and pagination walk, verify Russian and English trailer audio after the 3.10 change, capture the clean-player still-to-video fade, test slow/failing image requests and retry, capture a valid frame-pacing trace, and perform a longer stability pass. Then finalize this report and publish the reviewed candidate plus report to the authorized GitHub repository. After publication, restore the Chromecast’s existing public loader and confirm it fetches the published version before stopping the local server.

Do not claim the entire audit is complete, every image is fixed, trailer audio is verified, or the Chromecast is measurably faster from these results. The concrete tested improvements are alignment, image replacement timing/stale-result protection, language metadata filtering and the new clean-trailer artwork fallback logic. The high-impact physical performance and coverage questions remain open.

## 3.10 continuation — physical trailer-language failure confirmed

The user listened to the Chromecast while the Trailer language setting was **Russian** and I opened the explicit **Trailer** action on Avengers: Doomsday details. The user confirmed the audio was **English**. This is a physical failure of the 3.09 trailer-selection path; the earlier `t61.py` metadata mock did not exercise the Digital Digest source or the live language-change cache. An earlier English-as-Russian claim is withdrawn. The previous accidental **Play** action launched the full movie and is not trailer evidence; its measured startup value is invalid. The playback run also created the documented Bad Day Continue Watching item.

### 3.10 candidate change

- Digital Digest entries are known English-only and now run only for English trailer selection. Russian selection skips this lookup entirely, removing both the English substitution and its possible 9-second wait.
- Persistent trailer-cache namespace changed from `v3` to `v4`, invalidating values written by the old substitution behavior while retaining unrelated app data. In-memory trailer cache keys now include language and source setting, so changing preference in the same app session cannot return a title-only cached result from the prior language.
- The explicit language filter remains fail-closed: a Russian request with only English-tagged catalogue entries returns no trailer instead of playing an unverified language.
- Build 3.10 is currently local and is not yet installed/rechecked on the Chromecast. `t61.py` now includes a Russian request with Digital Digest enabled and only English catalogue metadata; it asserts that no English-only Digital Digest query is made. `t51.py` continues to cover English Digital Digest playback, while `t63.py` covers the poster-under-spinner transition.

**Release gate remains open:** the user’s English-audio observation disproves physical Russian-trailer compliance. Do not mark language testing as passed until the 3.10 candidate is installed and the user confirms an appropriate Russian-tagged trailer plays Russian, while English preference still plays English. If a title has no Russian-tagged trailer, the correct explicit-Russian behavior is “No trailer found,” not English fallback.

## 3.11 continuation — keep trailer failures inside Lampa

The user clarified that a YouTube-hosted video picture is acceptable, but the YouTube app/menu/shell must not appear over or around it. The user then reported that the Avengers: Endgame explicit Trailer action produced no playback/audio and opened YouTube. Device activity records confirmed that the resumed app was YouTube TV. The local player code explained this: when the clean embedded player returned an error or did not start within 20 seconds, `TP.fallback()` closed Lampa’s clean player and called Android’s `openYoutube(video.key)`. This was a fallback behavior, not an intentional navigation choice.

### Change and verification

- Version 3.11 removes the native YouTube-app launch from the clean embedded-player failure path. The error now closes the failed overlay, returns to Lampa, and shows a localized “Trailer could not start in the built-in player” notice. It preserves the existing poster-under-spinner loading behavior. App data and extension settings were not cleared.
- Added a browser regression to `t63.py`: simulate an embedded-player error, confirm the clean overlay closes, confirm no Android YouTube launch is requested, and confirm the failure notice is shown. `python3 dev/test/t63.py` passes after observing the overlay’s 350 ms close animation.
- The bundle was rebuilt as 3.11 (625,016 bytes), and `node --check lampa-n.js` passed. This is a local working change; it has not yet been reloaded and re-tested on the Chromecast.

### What this does and does not establish

This prevents the observed jump into YouTube TV when the **clean** embedded player fails. It does not repair the reason the Avengers trailer failed to start, and it does not prove that the selected Russian-tagged video has Russian voice-over. That playback failure remains open and language testing still comes first. The device must be re-tested on 3.11: a successful case should show only the full-screen video area inside Lampa; a failed case should return to Lampa without opening YouTube TV. No physical 3.11 result is claimed yet.

YouTube’s current embedded-player documentation says `modestbranding` has no effect; the player decides its branding treatment, and YouTube’s API requirements govern its controls/branding. Therefore Lampa can keep the YouTube app shell and navigation out of this failure path, but it cannot promise to erase YouTube’s own mark from a YouTube embed by placing UI over it. A genuinely unbranded picture requires a direct video source that permits that presentation. See [YouTube embedded-player parameters](https://developers.google.com/youtube/player_parameters) and [YouTube API required minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality).

## User-requested trailer rollback

The user reported that Russian trailer selection now misses too many videos and asked to restore the previous trailer/language behavior, stop changing trailer discovery, and leave the future language fixes to Claude Code. In response, the 3.10-specific source/cache changes in `dev/seg_trail.js` and their added `t61.py` cases were reverted to the repository’s 3.08 baseline. Other work, including the poster-under-spinner fix, remains. The user’s on-device interface language was restored to **English** and Trailer language to **Auto (Lampa language, then English)**. Digital Digest and Russian-search toggles were left as they were.

The 3.11 clean-player failure safeguard remains because the user separately requested that the YouTube app shell/menu not appear; it only changes what happens after an embedded player fails, and does not change language selection or trailer discovery. The rebuilt local 3.11 bundle is 624,712 bytes. After a normal app restart, the local server logged HTTP 200 GETs of 624,712 bytes from the Chromecast at 192.168.1.8, and Settings → About displayed **Lampa N 3.11**. On-device settings now show interface language **English** and Trailer language **Auto (Lampa language, then English)**. Digital Digest and Russian-search remain enabled as before. No trailer playback/language test was run after rollback; no further trailer-language experiments are authorized until Claude Code takes over that work.

A broader 11-script regression run was interrupted at `t57.py` when the user requested the trailer rollback. It is not a completed full-suite result for the final 3.11 bundle. The focused `t63.py` failure-path test passed before the language-selection rollback; build, `node --check`, and `git diff --check` passed after it.

## 3.12 continuation — poster focus alignment on Chromecast

The user pointed out that focused posters, including Avengers artwork, shifted outside their card bounds while navigating. Inspection found two matching CSS causes: the Coming Soon artwork used `transform: scale(1.03)` and the focused Search grid tile also used `transform: scale(1.04)`. The white focus border followed the transformed box, making the visible image/poster look offset and oversized relative to the grid. In 3.12 those transforms were removed; the white focus outline remains. The styles now transition the outline only.

The fix is scoped to the Coming Soon news cards and Search result/recommendation grid. It does not alter trailer lookup, selected language, player behavior, content ordering, or app data. Version is 3.12 and the bundle was rebuilt and loaded from the local test URL on the Chromecast without clearing app data.

### Evidence and verification

- Physical Chromecast captures show a Coming Soon card focused before/after and two adjacent Search recommendation cards focused in turn. The image bounds remain inside the card and the focus outline tracks the card edges. Evidence: `dev/test/evidence/chromecast-full-audit/3.12-coming-soon-card-focus.png`, `3.12-search-focus2.png`, and `3.12-search-neighbor-focus.png`.
- The Home screen and Top 10 first/second ranks were also inspected. Those rank cards intentionally expand into a wide detail card on focus; the selected image and outline remain aligned. Evidence: `3.12-home-rank-focus2.png` and `3.12-home-rank2-focus.png`. No additional poster geometry defect was confirmed in those screens.
- Continued the live pass across Series, Films, Coming soon, New this week, Top 10 films, My list, and Avengers: Doomsday → More like this. Selected card art and focus frames remained aligned while moving from the first to the second Avengers-related poster. Relevant captures: `3.12-series-card-focus.png`, `3.12-films-settled.png`, `3.12-new-popular-top10-films-first-focus.png`, `3.12-new-this-week-card-focus.png`, `3.12-my-list.png`, `3.12-avengers-more-like-this-live.png`, and `3.12-avengers-more-like-this-next-focus.png`. No additional visual defect was confirmed in this pass.
- My list currently displays Avengers: Doomsday (Coming) and Bad Day (New) under Continue watching. The Bad Day entry was created by our earlier playback test as documented in the historical audit; no list item was added or removed in this pass, and app data was not cleared.
- `dev/test/t64.py` checks that the Coming Soon card and Search grid card have unchanged position and dimensions when focused, and no computed transform. It passes. The previous Top 10 alignment regression `t58.py` also passes.
- At this continuation, build, JavaScript syntax, whitespace, `t64.py`, and `t58.py` checks passed. This is a focused visual fix, not a complete all-tabs audit or measured performance improvement.

The Dune: Part Three artwork in the Search screenshot has a white graphic that resembles a loading spinner at a glance. It remains unchanged in a later capture and is part of the poster artwork; it was not treated as an app loading defect.

### Remaining audit state

The full physical audit is still in progress. This pass verified the Home/Top 10 focus state, Coming Soon focus, and Search recommendations. Category filters, pagination, details/episode paths, network failure/retry, long-run stability, and device frame pacing are still open as listed above. Trailer language/discovery remains deferred per the user’s request; the 3.12 visual changes do not touch it. Do not claim all visual defects are fixed, all pages are covered, or speed has improved by a measured amount.

![Chromecast 3.12 Coming Soon selected card](dev/test/evidence/chromecast-full-audit/3.12-coming-soon-card-focus.png)

![Chromecast 3.12 Search grid with the Avengers card focused](dev/test/evidence/chromecast-full-audit/3.12-search-neighbor-focus.png)

![Chromecast 3.12 Home Top 10 with rank 2 focused](dev/test/evidence/chromecast-full-audit/3.12-home-rank2-focus.png)

## 3.13 continuation — prioritize images visible on first screen

### Research and change

The official LAMPA Android project describes the Android/Android TV client as a browser-based client, so the embedded browser’s image-loading policy is relevant to this TV build ([LAMPA README](https://github.com/lampa-app/LAMPA)). Chromium’s guidance says images in the first viewport should not be lazy-loaded: it delays the request until layout/intersection work, while offscreen images should remain deferred to control network and memory use ([Chrome image lazy-loading guidance](https://web.dev/articles/browser-level-image-lazy-loading)).

Source review found that the New & popular list (Coming soon, New this week, Top 10 films, Top 10 series) was creating every card image with `loading="lazy"`, including the first items already visible on a TV screen. Other carousel rows are warmed through Lampa N’s picture cache before they are painted. In 3.13, the first four New & popular images are now eager-loaded; all later entries remain lazy. This is a narrow load-priority adjustment with no visible UI changes and no trailer or language changes.

### Verification

- New browser regression `dev/test/t65.py` navigates the actual Lampa N page and confirms cards 1–4 have eager loading while cards 5 onward remain lazy. It passes with no browser errors.
- After a normal force-stop/relaunch with app data preserved, the Chromecast requested the 624,895-byte bundle from the local test server. The device showed the Home hero by about 12 seconds and the Coming soon page displayed the first visible artwork. That single warm-state observation is not a controlled before/after timing measurement.
- The live 3.13 pass also viewed Top 10 series, the Films Popular row, Top 10 films focus, and one Films genre filter (Holidays). Poster crops and selected frames looked aligned in these screens; no new visual defect was confirmed. Evidence: `3.13-new-popular-top10-series.png`, `3.13-films-first-row-focus.png`, `3.13-films-top10-focus.png`, `3.13-films-genres-focus.png`, and `3.13-films-holidays-filter.png`. This is a sample of genre filters, not every genre or every page.
- `t64.py` still passes (poster coordinates and sizes do not change under focus), `t58.py` still passes (Top 10 focus frame spread 0.43 px), `node --check lampa-n.js`, and `git diff --check` pass.

### Limits and open items

This raises priority for four cards in New & popular; it cannot guarantee instant delivery when the image host/network is slow or unavailable. It does not repair broken provider URLs, add a placeholder for every source, or prove reduced device load time. Test slow/failing image URLs and record comparable device timing before claiming a quantified speed-up. The remaining full screen/category, pagination, playback, stability, and frame-pacing coverage remains open. Trailer language and discovery remain deferred at the user’s request.

![Chromecast 3.13 New & popular / Coming soon after reload](dev/test/evidence/chromecast-full-audit/3.13-coming-soon.png)

## 3.14 continuation — focused tile preview went black and showed YouTube end cards

### Corrected finding

The earlier 3.12 conclusion that Avengers-related cards had no remaining visual defect was too broad. The screenshots I re-opened first were mislabeled intermediate screens and did not correspond to the defect the user was demonstrating. A fresh live Chromecast capture on Home → Only on Netflix showed the selected **Big Mouth** wide tile black except for its title. Two seconds later, the same tile showed YouTube's Subscribe panel and related-video cards inside the tile. The poster/title card was being replaced on the player's `PLAYING` state, which arrived before visible playback, and the preview was left at its YouTube end screen when playback ended.

Evidence from the live Chromecast: `dev/test/evidence/chromecast-full-audit/current-screen.png` (black tile) and `current-screen-2s.png` (YouTube end screen). Those captures were taken before the 3.14 reload; afterward the Chromecast fetched the 3.14 bundle. The bridge update itself has not yet been physically loaded.

### Change

- Tile previews now send `loop: false` to the embedded player. When the trailer ends, the player stops and returns the tile to its existing poster/backdrop, preventing YouTube's Subscribe and related-video end screen from remaining in Lampa's card.
- The separate `ln-yt.html` bridge now waits for YouTube playback time to advance before reporting `PLAYING` to Lampa. If time does not advance within 2.2 seconds, it reports failure and Lampa keeps the still artwork visible. The direct-video path already waits for presented/bright frames; this change adds a startup gate for YouTube embeds.
- The fallback iframe path used when the shared player is unavailable also keeps the artwork during startup, gives up after 2.2 seconds without playback-time progress, and removes an ended tile player.
- Focus shadows, poster dimensions, card artwork, trailer selection, trailer language, and app data were not changed.

### Verification and limits

- New `dev/test/t66.py` uses a local fake YouTube API with the real `ln-yt.html` bridge and Lampa N bundle. It verifies the tile still is not hidden before time advances, the trailer appears after progress, an ended preview restores the poster without looping, and a stalled preview falls back to the poster. Passes.
- `t63.py`, `t64.py`, `t65.py`, `t58.py`, `node --check lampa-n.js`, and `git diff --check` also pass against the 3.14 candidate.
- The Chromecast fetched the 625,117-byte `lampa-n.js` 3.14 bundle from the local test server after a normal force-stop/relaunch; no app data was cleared. The post-relaunch screenshot is `dev/test/evidence/chromecast-full-audit/3.14-relaunch.png`.
- The bridge is a separate `ln-yt.html` page. The 3.14 bundle fetch does not prove that the Chromecast loaded the changed bridge; `t66.py` simulates the bridge in a browser and is not a real YouTube playback run. Physically re-test the same focused tile after the bridge update is available on the device. Do not claim that black previews or YouTube end cards are physically fixed yet.
- The startup gate uses YouTube playback-time progress as the available readiness signal. The cross-origin YouTube iframe does not expose a decoded-frame callback to Lampa, so a stream that advances time while rendering black still needs live device verification.

The full device audit remains open: broader categories/filters/pagination, image failures and retry, player and detail/episode paths, stability, valid frame pacing, physical tile-preview verification, final report and release publication remain to do. Trailer discovery and language selection remain deferred to Claude Code as the user requested.

![Fresh Chromecast capture: focused Big Mouth tile black before the fix](dev/test/evidence/chromecast-full-audit/current-screen.png)

![Two seconds later: YouTube end cards visible inside the Big Mouth tile](dev/test/evidence/chromecast-full-audit/current-screen-2s.png)

## 3.16 continuation — add artwork fallback for failed card backdrops

### Finding and change

The live 3.15 screenshot of Home → Top 10 series rank 1 showed Tantara's selected wide card black, with its title and New episode badge still visible. The adjacent rank posters loaded. Added a narrow fallback in `dev/seg_rows.js`: if a card's backdrop image fails, the same card switches to its existing poster artwork. This applies to standard carousel cards and Top 10 rank cards; it does not change card sizes, cropping rules, badges, focus styling, trailer selection, or app data.

### Device check and limits

The bundle is now 3.16. After a normal app force-stop/relaunch, the local server served its 625,954-byte bundle to the Chromecast. A fresh capture of the same selected Tantara rank card shows the wide artwork, title, badge, and focus outline in place: `dev/test/evidence/chromecast-full-audit/3.16-focused-top10-rank1.png`. The earlier black capture is `3.15-top10-rank1-after2s.png`. The new fallback is intended for actual image request failures; this visual retest did not force a network failure, so it confirms the normal image path only, not the fallback firing under an induced outage. No automated test was run for this change.

The white focus outline is a visible selection indicator implemented with a CSS shadow; it does not take layout space or shift posters. It was retained. The rest of the full audit, physical tile-preview verification, image-host failure testing, broader category/filter/page coverage, detail/episode paths, stability/frame pacing, final report, and publication remain open. Trailer discovery and language changes remain deferred as requested.

![3.16 Chromecast capture: Tantara rank 1 artwork loads within its selected wide card](dev/test/evidence/chromecast-full-audit/3.16-focused-top10-rank1.png)
