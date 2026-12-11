# Lampa N – bigger catalogue and endless browsing (plan, 10 Dec 2026)

Tony's request: many more rows on Home, Films and Series; rows that never end to the right; more rows that keep
coming further down; Netflix, Apple TV+, Prime Video and other services as rows; same design exactly.
Reference video IMG_5677.MOV (Netflix app, Ireland): genre chips, then ~35 themed rows per page.

## What is there now (audit)

| Part | Where | Today |
|---|---|---|
| Catalogue | `tmdb()` in seg_head.js | everything comes from TMDB (through Lampa's relay, direct as fallback), cached 20 min in memory, no size limit |
| Home | `SCREENS.home`, seg_rows.js | hero, Continue watching, Coming soon, Top 10 films, New, Top 10 series, Trending, Best of month, Popular series, 5 moods, My list, Acclaimed series (~15 rows) |
| Films / Series | `genreScreen()` | Popular, Top 10, New, Highest rated, 8–10 genres (~14 rows) |
| A row | `lazyRow()` → `makeRow()` | one TMDB page, cut to 20 titles (Top 10: 10); empty rows are dropped |
| Paging | – | none: a row ends after 20 |
| Services | `whereFor()`, `provKey()` | only the service badge on a tile; no service rows |
| Left / right | `rowStep()`, `placeTrack()` (seg_nav.js) | by position in the row; the row slides by position × tile width, so tiles added at the end don't move anything |
| Up / down | `sections()`, `bringIntoView()` | rows in page order; the page slides to the row's offsetTop, so rows added below don't move anything |
| Pictures | `tileHtml()`, `PIC` | the small backdrop loads with the tile; the poster only when the row is active (`data-src`); `PIC` keeps pictures on the TV (IndexedDB, 300 MB), 2 downloads at a time, waits while the remote moves fast |
| "Playing" sources | MODS's, FXpro, ManGo… | not a catalogue: they play what TMDB lists. "Netflix / Apple TV+ / Prime" in Lampa N means TMDB's where-to-watch data |

What TMDB offers in Ireland (checked tonight): Netflix 5,762 films / 3,725 series, Prime Video 18,825 films,
Apple TV+ 129 films + 244 Apple series, Disney+, Paramount+, Sky Go / Now TV; any list has up to 500 pages × 20.
Provider ids for IE: Netflix 8, Prime Video 119, Apple TV+ 350, Disney+ 337, Paramount+ 531, Now TV 39.
Series by their own network work everywhere: Netflix 213, Apple TV+ 2552, Prime Video 1024.

## Plan

1. **Row catalogue** (new `dev/seg_cat.js`): every row is a small description – title, films / series / both,
   the TMDB list and how to ask it for page N. Home, Films and Series each get an ordered list of ~60–80 rows; only
   rows TMDB really fills appear (an empty answer removes the row). No invented titles.
   - Home (after today's rows, which stay as they are): Trending films, Trending series, Popular on Netflix /
     Apple TV+ / Prime Video / Disney+ / Paramount+ (films + series together), Popular across all services,
     New on streaming, Top rated films / series, "Because you watched …" (TMDB recommendations of Continue
     watching titles), every genre, Documentaries, Family, Animation, Anime, Korean dramas, decades, true stories…
   - Films: today's rows, then Trending, New releases, Coming to streaming, every genre, each service's films,
     collections (Marvel, Pixar, DC, Bond…), award-winning (TMDB keyword), decades, international.
   - Series: today's rows, then Trending, New series, Netflix / Apple TV+ / Prime Video / Disney+ / HBO series
     (by network), every TV genre, mini-series, Korean, British, anime, reality, crime.
   - Region for services: Ireland (where Tony is), Britain as a fallback.
2. **Endless rows (right)**: each row remembers its page. When the focus is 12 titles from the end, the next page
   is asked for (one request at a time per row; a title already in the row is skipped; a failed page is asked
   again after 2, 5, 15 s; the row stops only when TMDB has no more). New tiles are added at the end; the focused
   tile never moves. Top 10 rows stay 10.
3. **Window (memory)**: a row keeps about 40 tiles before and 60 after the focus in the page; the rest become
   empty space of the same width and come back (from memory, not the network) when the focus gets near. Rows more
   than ~10 rows away from the focus drop their tiles and keep their height. So a TV never holds thousands of
   pictures, however far you scroll.
4. **Endless page (down)**: the page starts with today's rows; when the focus is 4 rows from the bottom, the next
   4 rows of the list are added. After the list ends, more pages of the big lists continue as new rows
   ("More popular films", genre × decade), so the page has no end in practice.
5. **Speed**: the TMDB memory cache gets a limit (the oldest answers go); a page is asked ahead, never twice;
   pictures of new tiles load only near the focus; nothing extra while the remote is held down (`NAPP.busyUntil`);
   answers for a screen you already left are dropped.
6. **Tests** (Mac, real Lampa + real TMDB): 300 presses right in a row (pages load, no duplicate, focus kept,
   tile count stays within the window), 80 presses down (rows keep coming, no empty / duplicate rows), switching
   Home / Films / Series fast, back from a details page to the same tile, memory before / after, TMDB failing
   for a page (row keeps working, tries again). Then on the TCL and the Google TV Chromecast; Fire TV later.
7. Design untouched: same tile, row, title, spacing, focus frame and animations; only more of them.

## Built on branch `catalogue` (night of 10 Dec) – not on the TVs

- `dev/seg_cat.js`: the row lists (`catList`: Home ~45 rows, Films ~40, Series ~30, then genre × decade, about
  60 more each), `catPager` (films + series together for the service rows), `catMore` (next page, rest of page 1
  first, retry 2 / 5 / 15 s), `catWindow` / `catFocus` (tiles drawn only near the focus, rows far away emptied),
  `catAddRows` / `catAfter` (4 more rows when fewer than 6 are left below), `catSame` (a new row whose first 10
  titles are 7 of another row's first 10 is not shown).
- `lazyRow` (seg_rows): every row of a TMDB list now pages (not Top 10, not Coming soon, not Continue watching /
  My list); answers for a page already left are dropped; no title twice in a row.
- `setFocus` calls `catFocus`; `makeTile` keeps its options (`n_opt`) to draw a tile again; `loadPosters` marks the
  row; TMDB answers in memory: at most 300.
- Test `dev/test/r7.py` (real Lampa + real TMDB): 150 × right (178 titles, page 10, focus at 150, no duplicates,
  48 tiles drawn), 30 × left, details and back to the same title, 45 × down (13 → 58 rows, none empty, none twice,
  rows far above empty, ~600 pictures in the page, heap ~40 MB), TMDB failing for pages (row waits, then goes on),
  fast switching Home / Films / Series, Films page going on downwards. PASS.
- Earlier tests on the branch: r1, r3, r4, r5, r6 PASS, measure SAME, t30 / t49 / t57 clean. r2 fails at
  "the episode starts from the list" on main's build too (today's TMDB series), so not this change; to look at.
- Not yet: the TCL and the Google TV (tests A–J of the request on the devices), Fire TV.

## Questions for Tony (with the default I use until told otherwise)

- The genre chips at the top of Netflix's Home (Thrillers, Action, Dramas…) are a new element on screen; not built
  unless wanted.
- Region Ireland for "on Netflix / Prime" rows (clients in other countries would see Irish availability).

## 2.87 (11 Dec): where the category buttons go
- Tony's video, checked every half second: the button row is on Home only (from 7 s, "Главная" lit), under "Топ-10 фильмов сегодня", above "Только на Netflix". Series tab (1:28–2:12) and Films tab (2:13–2:27): no button row.
- Tony decided: Home has film and series categories together; Films only film categories (pages of films only); Series only series categories (pages of series only). Films/Series: under their Top 10, the same place as on Home.
- Home with the catalogue on now follows the video's order: hero, Top 10 series, Continue watching, Coming soon, Top 10 films, buttons, Only on Netflix, My list, then the other rows. Not copied: UltraHD 4K (no such data in TMDB/Lampa), Games.
- Each button its own lettering (CAT_LOOK, free Google fonts with Cyrillic); Bigger catalogue on by default for every TV.
