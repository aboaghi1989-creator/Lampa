# Lampa N — smooth performance (Tony's "MASTER SMOOTH PERFORMANCE ENGINE", 11 Dec 2026)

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

## Results

(after each fix, the same scenarios on the TCL)
