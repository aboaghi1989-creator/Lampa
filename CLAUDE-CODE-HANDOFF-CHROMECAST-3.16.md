# Lampa N Chromecast audit — Claude Code handoff

**Prepared:** 13 December 2026  
**Checkout:** `/Users/tony/untitled folder 3/Lampa`  
**Current candidate:** Lampa N **3.16**, generated bundle **625,954 bytes**  
**Target:** Chromecast with Google TV 4K (`sabrina`), not the TCL  
**Audit status:** In progress. No commit, GitHub push, or release publication has been made.

This handoff is the current-state summary for Claude Code. The older [full chronological audit report](AUDIT-REPORT-CHROMECAST-3.09.md) contains detailed observations, historical version notes, measurements, research links, and screenshots. Where the old report’s opening summary still says 3.09, use this handoff and its 3.16 section as the current status.

## Current device and working state

- Chromecast ADB target: `adb-11121HFDD1T4LB-WDCBMp._adb-tls-connect._tcp` (last observed connected).
- Android host app: `top.rootu.lampa`, Lampa **1.14.0**, version code 604. The user already installed this update and asked to skip further host updates.
- Display capture/output used during this audit: 1920×1080.
- Test bundle is served by the local server on port 18765 at `http://192.168.1.12:18765/lampa-n.js`. The latest server log showed successful 200 responses from the Chromecast for the exact 625,954-byte 3.16 bundle.
- App data was preserved during 3.09–3.16 reloads. No extension entries were changed; the user had already removed the three temporary 404 entries. Do not clear app data.
- The device's interface language was restored to English and Trailer language to Auto (Lampa language, then English) after the earlier language investigation. Do not resume trailer discovery/language changes; the user explicitly deferred that work to Claude Code.
- The repo has uncommitted changes, one deleted historical report and a replacement report, new regression scripts, and a large untracked evidence directory. Preserve all of this while continuing.

## What changed

| Version / area | Source location | Change and reason | Verification / limits |
|---|---|---|---|
| 3.06 — Top 10 focus geometry | `dev/seg_nav.js` (already present in current source; not a new working-tree diff) | Calculate row movement from actual preceding card widths and selected-rank poster inset. Rank 10 is wider than ranks 1–9, so the former uniform-width assumption drifted. | `dev/test/t58.py`: pre-fix drift was 146.13 px; post-fix focus-frame spread was 0.43 px in Netflix profile and 0.38 px in Original at 1920×1080. The forward Films path was physically checked on the Chromecast; later screen passes also viewed ranks. Do not infer frame-rate gains from this geometry test. |
| 3.06–3.07 — row loading and image swaps | `dev/base.js` and supporting row/image source | Keep row work bounded and paint ready rows in order; retain the last decoded hero while new data/art loads; wait for decode before swapping hero/focused clean art; ignore stale image completions. | `t62.py` delayed-response test verifies the old decoded hero remains visible during a delayed response. Physical screen views show settled art, not a throttled CDN trace. No measured latency reduction claim. |
| 3.07–3.08 — language experiments, then rollback | `dev/seg_trail.js` / historical `t61.py` work | RU/EN metadata filtering and invalid-preference recovery were explored. The user then asked to restore previous trailer behavior and leave discovery/language to Claude Code. Language-specific changes and the corresponding test additions were reverted to the repository's 3.08 baseline. | Important physical failure remains: while Russian was selected, the user heard English on Avengers: Doomsday's explicit Trailer action. Later attempts missed many trailers. Treat Russian/English audio correctness as an open issue owned by the next trailer-language task. Do not reapply the experimental changes during this visual/performance continuation. |
| 3.07 — startup/trailer still | `dev/base.js` | Snapshot the current Lampa artwork and display it underneath the clean-trailer spinner while the embedded player starts. | `t63.py` verifies delayed start in a browser harness. Artwork beneath the spinner was seen on the Chromecast. The physical poster-to-video fade was not captured. |
| 3.11 — keep failed clean playback inside Lampa | `dev/base.js`; `dev/test/h4.html`; `dev/test/t63.py` | Remove the failure fallback that launched Android YouTube TV. Close the failed overlay and show a localized in-Lampa failure notice instead. | Browser regression checks the failure message, overlay closing, and no native YouTube launch. This handles the failure path; it does not fix a trailer that fails to start. |
| 3.12 — poster frame alignment | `dev/app.css` | Remove focus scaling from Coming Soon cards and Search recommendation tiles. Keep the existing white focus outline while the poster dimensions remain fixed; this prevents art from growing past its box. | `t64.py` checks unchanged card geometry; `t58.py` checks Top 10 alignment. Physical Chromecast review confirmed Coming Soon and Search focus no longer enlarge/offset the art. No general redesign. |
| 3.13 — visible first-screen images | `dev/seg_new.js` | First four New & popular images use eager loading; later images remain lazy. This addresses lazy-load delay for artwork visible or immediately below the fold on TV. | `t65.py` checks loading priorities. Device showed Coming Soon art after reload. No controlled before/after load-time measurement. |
| 3.14–3.15 — tile trailer preview state | `dev/seg_rows.js`, `dev/seg_trail.js`, `dev/base.js`, `ln-yt.html` | Keep tile artwork while YouTube time has not advanced; fail back to the still after a 2.2 s stall; send `loop:false` so the trailer ends back on the Lampa card instead of leaving YouTube end cards. Older bridge compatibility uses a longer reveal delay; frame-gate capable bridge can reveal sooner. | `t66.py` uses a fake YouTube API with the real local bridge and app bundle to check poster-before-progress, reveal after progress, poster restoration on end, and stalled fallback. It passed on the 3.15 candidate. **The changed `ln-yt.html` is a separate page and its real YouTube frame-gate behavior has not been physically verified on the Chromecast.** The app bundle is 3.16; do not say that the new bridge was published or loaded. |
| 3.16 — card artwork fallback | `dev/seg_rows.js` | If a standard carousel or Top 10 card's backdrop `<img>` errors and a poster exists, use that title's poster in the same card instead of leaving a black panel. Sizes, crop rules, badge, focus styling and UI dimensions are unchanged. | Before evidence: `dev/test/evidence/chromecast-full-audit/3.15-top10-rank1-after2s.png` showed Tantara's selected wide card black. After evidence: `3.16-focused-top10-rank1.png` shows the artwork, title, badge and focus outline. This is a normal image-path retest; no forced network failure was run, so activation of the new error fallback is not yet demonstrated. No automated test was run for 3.16. |

`lampa-n.js` is the generated bundle and `dev/VERSION` currently contains `3.16`. `dev/PLAN-performance.md` records continuation notes. Regression files currently present include `dev/test/t58.py` and new `dev/test/t63.py`–`t66.py`; historical tests mentioned in the chronological report may also be in the checkout.

## Findings and measured behavior

### Fixed locally, with evidence

1. **Top 10 rank 10 focus-frame drift:** corrected. Focus remains anchored across the wider two-digit card. Browser geometry test and physical forward-path observation are documented in the audit report.
2. **Poster overflow under focus on Coming Soon/Search:** focus scaling removed; the frame follows fixed-size poster geometry. Physical sample verified.
3. **First-row New & popular image prioritization:** first four items load eagerly. This is a prioritization adjustment, not a guarantee of instant delivery.
4. **Clean-trailer loading blank:** available title artwork is shown beneath the spinner. Physical poster-under-spinner state verified; fade-to-video on hardware remains unverified.
5. **Failed clean trailer opening YouTube TV:** native app fallback removed. Embedded failures return to Lampa with a notice. A successful embedded video can still carry YouTube's own mark/branding; the app shell is a separate issue.
6. **Tile preview ending on YouTube end cards / poster hidden before playback:** code and fake-player regression implement poster-first, stalled fallback and stop-at-end. Physical playback verification remains outstanding.
7. **Black card when a backdrop request errors:** poster fallback added in 3.16. The normal image path displays on the device; induce an image request failure to verify the error handler.

### Observed but not signed off

- **Russian trailer audio:** user physically confirmed English audio on Avengers: Doomsday while Russian was selected. Language discovery was rolled back at the user's request. Claude Code should take this as a separate task, starting from the 3.08 behavior and checking real audio by ear.
- **Startup:** one warm relaunch sample on an earlier candidate showed splash around 8 s, Home hero around 13 s, and a different hero video frame around 23 s. These are isolated samples, not cold/warm distributions or a 3.16 benchmark.
- **Native playback:** one Dune trailer run logged first picture after 1,662 ms and about 81 s playback with zero reported lost pictures. This is a single sample. ADB screenshot of the protected native player was black; the user confirmed the TV had picture. It is not a latency or smoothness benchmark.
- **Smoothness baseline (3.05, mixed workload):** nine Right events took about 2.08 s end-to-end; gfxinfo reported 104 frames, 22.12% current jank classification, P50 31 ms, P90 48 ms, P95 61 ms, P99 109 ms, 12 slow UI-thread frames and 23 missed deadlines. The capture included a tile preview and focus/row animation; it does not isolate a cause and is not comparable to 3.16 yet.
- **Stability sample (3.05):** 15 minutes on one Films Top 10 row, PSS about 265–298 MB; no fatal exception/ANR in sampled logs. It did not cover screen changes or playback and does not sign off current stability.
- **Historic data-reset incident:** during recovery in the original 3.06 session I mistakenly used `pm clear top.rootu.lampa`, resetting local app preferences/extensions and potentially unsynced state. This was an error, not a planned test. Later 3.08–3.16 work explicitly preserved app data. A later audit playback created a Bad Day Continue Watching entry; its removal was not verified. See the chronological report for the full incident details.

## Screens and coverage so far

Physical Chromecast screenshots sampled Home, Series, Films, New & popular/Coming Soon, Top 10 films and series, My list, Search in later passes, Settings, details, More Like This, and some trailer/player flows. The audit has **not** completed every category filter, every genre, pagination, empty/error state, every button/badge, every season/episode, or all back paths. Screenshots are point-in-time captures; the built-in `screenrecord` runs encoded only about 4.6–6 fps, so they cannot show every frame or prove 60 Hz smoothness.

The white focus outline is a visible CSS `box-shadow`, not an invisible border taking layout width. It was intentionally retained. The expanded wide card when selected in Top 10 is expected design behavior. Do not remove the outline or redesign sizing unless a specific captured defect demonstrates it is wrong.

## Relevant workspace paths

- Current handoff: `CLAUDE-CODE-HANDOFF-CHROMECAST-3.16.md`
- Chronological/full audit: `AUDIT-REPORT-CHROMECAST-3.09.md`
- Current work plan: `dev/PLAN-performance.md`
- Source segments and CSS: `dev/seg_nav.js`, `dev/seg_rows.js`, `dev/seg_trail.js`, `dev/seg_new.js`, `dev/base.js`, `dev/app.css`
- Generated bundle/version: `lampa-n.js`, `dev/VERSION`
- Separate player bridge: `ln-yt.html`
- Regression harnesses: `dev/test/t58.py`, `dev/test/t63.py`, `dev/test/t64.py`, `dev/test/t65.py`, `dev/test/t66.py`, plus fixtures such as `dev/test/h4.html`
- Device evidence: `dev/test/evidence/chromecast-full-audit/`
- 3.16 before/after pair: `3.15-top10-rank1-after2s.png`, `3.16-focused-top10-rank1.png`
- Original black preview/end-card pair: `current-screen.png`, `current-screen-2s.png`
- Large `.mp4` recordings are in the evidence directory; some are around 56 MB total. They are local evidence, not release assets.

Git working tree notes: `AUDIT-REPORT-CHROMECAST-3.08.md` is marked deleted and `AUDIT-REPORT-CHROMECAST-3.09.md` is untracked as the replacement; preserve/compare before cleaning. The current feature edits are uncommitted and unpublished. Do not assume a clean tree or publish until the audit/release gate is done.

## Next steps for Claude Code

1. Preserve and inspect the current 3.16 worktree before editing. Confirm the local extension URL and the actual `ln_yt_page` setting on Chromecast; the app bundle and standalone bridge have separate delivery paths.
2. On the Chromecast, repeat the Big Mouth tile-preview case at short intervals and through the end of playback. Verify poster remains until visible video, stalled video returns to poster, and no Subscribe/related cards remain. Record whether the custom bridge was actually loaded. If it was not, do not attribute behavior to the modified local `ln-yt.html`.
3. Verify the 3.16 image fallback with an intentionally failed backdrop request while keeping the poster request available. Also test a failed poster, a slow image, cancellation after moving focus, and retry. Record actual visible outcomes and avoid claiming the 3.16 fallback was proven before this.
4. Continue the visual pass across every tab, category, filter, pagination page, detail, season/episode and visible focus state. Inspect crop, poster alignment, focus frame, badge, button, loading and black/partial-image states. Save screenshots with precise labels and compare before/after at matching states.
5. Keep the existing UI design. Fix only reproduced defects. Leave trailer discovery/language untouched until the user asks for that separate work. When that work begins, use physical Russian and English titles and confirm spoken audio; metadata tags alone are insufficient.
6. For speed claims, capture comparable cold/warm startup and image-visible timings. Capture a reproducible D-pad gesture using Perfetto FrameTimeline or validated high-frame-rate external video. Do not use low-fps `screenrecord` or mixed gfxinfo windows to claim 60 FPS, <1 ms starts, or quantified speed improvements.
7. Exercise details, episodes, player start/stop/back, pause/resume, seek, audio/subtitles, network loss/recovery, repeated playback and 15–30 minute browsing. Track PSS, logcat, renderer loss, crashes and ANRs on the Chromecast.
8. Finish documentation, build and appropriate regression/device checks. Only then publish the authorized changes to GitHub and move Chromecast off the temporary local server to the public loader; verify the deployed version. GitHub has not been updated yet.

## Explicit constraints and cautions

- Target this Chromecast. The TCL was explicitly excluded from the current device work.
- Preserve app data and plugin settings. The temporary 404 entries were already removed by the user; do not redo that cleanup.
- No UI redesign. Keep current design, dimensions, typography, colours and navigation.
- Trailer language/discovery was explicitly returned to the old behavior for Claude Code to handle later. Do not mix it into poster/performance fixes.
- User asked for the video picture only, without YouTube app/menu/shell. Avoid native YouTube-app fallback. YouTube itself controls branding inside its embedded video; removing the app shell cannot guarantee removal of marks rendered by YouTube or present in the source video.
- Do not claim the full audit is complete, the fallback handles every image failure, every trailer is correct, all pages are tested, or the Chromecast is measurably faster. Those claims require the open checks above.
