---
name: lampa-optimizer
description: Hypothesis-driven speed and defect work on Lampa N (the Netflix-style Lampa plugin) on a real TV. Use when Tony reports lag, slow trailers, blurry or late pictures, layout defects, or asks to make browsing smoother; also before keeping any speed change.
---

# Lampa N optimizer

Root cause first, measured on the TV, Tony's hands decide. Never keep a change because it "should" be faster.

## 1. Understand

- Restate what Tony saw in one line (screen, key, what looked wrong, how long). If he sent a photo, read it closely.
- Read the code path end to end before guessing (`dev/seg_*.js`, `dev/app.css`; built file `lampa-n.js` is never edited).
- Check `dev/TODO.md` and `dev/PLAN-performance.md`: was this tried before, and what did it measure?

## 2. Hypotheses

Write 2–5 numbered, testable causes (include the non-obvious: progressive JPEGs, YouTube's own load, a second layout per key, a timer racing the focus, a saved copy of the old build). For each, say what measurement would confirm or rule it out.

## 3. Measure before changing

- Mac first (fast): Playwright harness `dev/test/h4.html`; CDP tracing for forced style/layout with stack, CPU profile at CPU x6, frame-by-frame sampling with `requestAnimationFrame(()=>setTimeout(sample,0))` (after the frame is drawn).
- Then the TV. Temporary probes only, built into a scratch copy:
  - mark every probe line so it can be found and removed (`PROBE`, `__TP`); restore the sources and rebuild, then `cmp` the clean build before any commit;
  - show results in a small on-screen box and read it with a screenshot, or count with gfxinfo / Perfetto;
  - same steps for both builds (A/B), several runs each; report the numbers, the spread and the outliers.
- Never claim a result that was not measured; never call a test passed that did not run.

## 4. Fix

- The smallest change at the root cause; keep existing behaviour and architecture.
- Add a Playwright test that fails on the old build and passes on the new one (`dev/test/tNN.py`), and prove both.
- Three failed fixes in a row: stop and report to Tony instead of patching further.

## 5. Verify

- Mac: the regular set (t30 t31 t40 t42 t49 t51 t55 t58 t61–t74) and `measure.py --check design-research/lampan-original.json` must say SAME.
- TV: rebuilt `lampa-n.js` reaches the Chromecast from the Mac server on a Lampa restart (restart twice: the loader may run the saved copy first). Screenshot to confirm focus before OK. A playing video can be black in Chromecast screenshots.
- Speed changes stay only after Tony tries them by hand (fast Down/Right).
- Release: bump `dev/VERSION`, build, `git add` explicit paths only (never `-A`), commit ending with the Co-Authored-By line, push, check raw.githubusercontent serves the new version, update `dev/TODO.md`.

## TV rules (never break)

- Check `dumpsys window | grep mCurrentFocus` before restarting Lampa; never restart while a player is in front.
- Never `pm clear`, never `am force-stop app.ember`, never send key 223, never `adb screenrecord` on the TCL, one video decoder at a time on the TCL.
- Do not change TV settings, account settings or other apps. Stop only processes you started.
- Never log or store stream links, keys or personal data. Keys are put in by Tony himself.
- Do not disable animations to hide lag; do not add competing picture caches or new dependencies.
