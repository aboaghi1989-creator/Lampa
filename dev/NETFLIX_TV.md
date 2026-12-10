# Netflix TV — how it looks and moves (measured), and what Lampa N must change

Source: Tony's screen recording of the real Netflix TV app, `~/Downloads/ScreenRecording_12-09-2026 15-12-58_1.MOV`
(118 s, 1290x2796 portrait = the TV picture turned 90°, ~31 fps, HEVC). Studied frame by frame on 9 Dec 2026.
To look again: decode with PyAV in the scratch venv, `frame.to_image().rotate(90, expand=True)`.

Status column: **done** = already like Netflix in Lampa N 2.24, **todo** = to build, **n/a** = Netflix-only data we cannot have.

## 1. Movement (timings measured from the video)

| # | What happens | Netflix (measured) | Lampa N | Status |
|---|---|---|---|---|
| 1.1 | Left/right in a row | White frame stays in the first place, never grows. New picture fades in inside it (~0.2 s), posters slide one step (~0.12–0.16 s), description fades in with the picture. | Same since 2.22 | done |
| 1.2 | Holding right (fast) | Same move every press; posters may leave a short gap while sliding; picture stays dim until it lands. | Same | done |
| 1.3 | Trailer in the big tile | Starts ~2.5 s after the title lands; the logo, the "N SERIES" label and badges stay on top of the video; it plays with subtitles. | ~4.2 s on the TCL (YouTube); logo + badges stay since 2.23 | tile keeps its picture until the trailer frames are drawn (branch `next`); YouTube on big screens waits out its pause mark; check on TV |
| 1.4 | Down to the next row | Whole page scrolls up ~0.25 s (ease-out). The new row is already in its open shape (big tile + posters) while it moves; the old row goes up under the nav bar and dims; the description under the new tile fades in last (~0.1 s). | Page scrolls .35 s; check the old row dims/fades and the new row arrives already open | todo: .25 s, old row fades under nav |
| 1.5 | Hero → first row | Hero card slides up under the nav bar and fades (~0.3 s); the first row arrives right under the nav. | Similar | todo: check timing + fade |
| 1.6 | Nav bar tab change (Home → Shows) | The white pill slides from one tab to the next (~0.12 s). The page below goes black with grey skeleton boxes for ~1 s, then the new page's hero fades in. | Pill jumps; page swaps | todo: sliding pill + skeleton while loading |
| 1.7 | Hero when the nav bar is focused | Compact hero: logo, meta line and badge only. When focus goes down into the hero: description and Play / More Info appear and the logo moves up. | Hero always shows everything | todo |
| 1.8 | OK on a title → details | Cut to black at once, the trailer (video, not a still) fades in full screen over ~0.5 s, then the text fades in (~0.1 s) at ~0.6 s. The trailer is already playing. | Details slide in with a still picture, trailer starts later, cinema mode after 7 s | todo: black cut → video fade-in → text; trailer from the start |
| 1.9 | Details → Episodes & More | Text fades out (~0.1 s), short black, then the episodes page builds: logo first (~0.3 s), then the season list, then the episodes (~0.7 s total). | Episodes panel slides over the details | todo |
| 1.10 | Back from details to home | Details fade out and home fades in (~0.6 s); the row comes back dim and brightens; the nav bar appears last. | Back returns at once | built on branch `next` (fade ~0.5 s, row brightens, nav last); check on TV |
| 1.11 | Search opened from the nav | Hero fades to black (~0.2 s), keyboard appears, then the recommendations pop in ~0.5 s later. Leaving: pill slides to Home, home crossfades back (~0.1 s). | Search page swaps in | todo: same fades |
| 1.12 | Start (profile → home) | Crossfade ~0.2 s from the profile screen to home; the hero trailer starts ~1 s later. | Splash → home | todo: crossfade timing |

## 2. Home screen details

| # | Detail | Netflix | Lampa N | Status |
|---|---|---|---|---|
| 2.1 | Nav bar | Small profile picture with a ▾ at far left; search icon; Home, Shows, Movies, Games, My Netflix; red N at far right. Current tab: grey pill; focused tab: white pill, black text. The bar stays at the top while rows scroll under it. | N avatar, search, Home/Series/Films/New & popular/My list, red N | done (check ▾ next to avatar) |
| 2.2 | Hero card | Rounded card with a margin, not full width. "N SERIES" label, title logo, meta line, 3-line description, white Play pill + grey More Info pill, a badge bottom-right ("We think you'll love this!", "#6 in Movies", critic quote). | Same shape; badge "In cinemas…" | done |
| 2.3 | Colour around the hero | The page background around the hero card is tinted with the hero's colours (purple for S.W.A.T., teal for The Last Kingdom); it turns black when you scroll to the rows. | Black | todo: soft tint taken from the hero picture |
| 2.4 | Rows that are not focused | Dimmed (darker, about half brightness), titles grey. Only the focused row is full brightness with a white title. | Full brightness | done (rows outside focus at .55, grey titles) |
| 2.5 | Row title extras | Some titles have an icon ("👍 We Think You'll Love These") or a tag ("Games BETA"). | — | todo (icon on "Because you watched" / "For you") |
| 2.6 | Big tile | "N SERIES" / "N FILM" label above the logo, logo bottom-left, badges bottom-right as small dark pills with a coloured icon: "Recently Added", "#2 in TV Shows", "New Season", "Golden Globe Winner", "Spent 19 weeks in the Top 10", critic quote. | Logo + one badge | todo: label above logo (service icon + SERIES/FILM), up to 2 badges |
| 2.7 | Posters beside the big tile | Red "N" top-left for Netflix titles; a small badge at the bottom ("#7 in TV Shows", "New Season", "Leaving Soon", "Recently Added"). | Plain posters | todo: service icon top-left (Netflix, Apple TV+, Prime…) + one small badge |
| 2.8 | Line under the big tile | Genre · year · seasons or running time · age box (16+) · subtitles icon, then 3 lines of description. | rating · year · type · genres + description | built on branch `next`: seasons or running time + age box (t52); check on TV |
| 2.9 | Top 10 rows | Big outlined numbers left of each poster; focused one opens to the wide tile with its number to the left. Badges under posters ("New Season"). | Same | done |
| 2.11 | Odd frame | Netflix has none. | One poster in Continue watching (Cliff Booth) has a yellow/orange frame on the TV | n/a: the orange frame is in the Cliff Booth poster artwork itself |
| 2.10 | Badge kinds we can make from TMDB/Lampa | Recently added (≤14 days), New season / New episode (TV next/last air date), #N in Top 10 today (our Top 10 lists), Coming {date} with service (have), Leaving soon / awards / critic quotes | — | todo for the first four; n/a for leaving soon, awards, quotes |

## 3. Details page

| # | Detail | Netflix | Lampa N | Status |
|---|---|---|---|---|
| 3.1 | Layout | Full screen, no card: trailer video behind, dark gradient on the left. Top-left: "N SERIES" label, big logo, meta (2025 · Comedy · 6 Episodes · HD · subtitles icon), age box + reason ("16+ Sex"), description, "Cast: …". | Similar (logo, meta, description, cast, creators) | done mostly; todo: HD/age box + reason line |
| 3.2 | Rating icons | Three round icons (not for me / like / love) above the buttons. | — | todo: use as My list / Like (stored locally) — or leave out |
| 3.3 | Buttons | Vertical list: "Play Episode 1" (white pill when focused), "Episodes & More", "More Like This", each with an icon. | Play, Torrents, Episodes & more, Trailer, Add to My list | Play names the episode (Resume S2:E3 / Play S1:E1) on branch `next` (t53); "More Like This" page still todo |
| 3.4 | Trailer | Plays at once, full screen, keeps playing; at the end Netflix shows its N. | Starts later; cinema after 7 s | todo (see 1.8) |

## 4. Episodes & More

| # | Detail | Netflix | Lampa N | Status |
|---|---|---|---|---|
| 4.1 | Left column | Small logo, meta (2025 · 6 Episodes · 16+), vertical list: each season as a row with its episode count ("Shafted — 6 episodes"), then "Trailers & More — 1 video". | Season chips across the top | todo: vertical season list on the left + "Trailers & More" |
| 4.2 | Episode rows | 16:9 picture with "Episode 1" written inside bottom-left and a white frame when focused; to the right: title, 3-line description, length "(40m)". | Number left, picture, title, minutes | todo: Netflix layout |
| 4.3 | Background | Show picture top-right fading to black. | Darkened picture behind | todo |

## 5. Search

| # | Detail | Netflix | Lampa N | Status |
|---|---|---|---|---|
| 5.1 | Keyboard | Small and compact: 6 columns, a–z then 1–0; space and delete keys on top. | Big keys, 7 columns, Space/Delete/Clear/RU-EN at the bottom | todo: compact 6-column Netflix keyboard, space/delete on top; keep RU/EN (needed for Russian) |
| 5.2 | Under the keyboard | Genre shortcuts: Comedies, Action, Kids & Family, Horror, Documentaries, Anime. | — | todo |
| 5.3 | Before typing | "Your Search Recommendations": tall poster grid 4 × 2 with Top 10 corner, red labels ("New Season", "Recently Added", "Watch Now"), service icon top-left. | "Popular searches": wide pictures 3 × 3 with names | todo: tall posters 4 per row, red labels, service icon |

## 6. Start

| # | Detail | Netflix | Lampa N | Status |
|---|---|---|---|---|
| 6.1 | Profile screen | "Choose a Profile" with avatars in a column on the left, a featured show's trailer full screen behind with its logo and "Watch Season 3 Now". | Splash only | todo (optional): profile screen if Lampa/CUB profiles are used; otherwise featured trailer behind the splash |

## Not possible / not needed
- Netflix-only data: "Leaving Soon", awards, critic quotes, "Spent N weeks in the Top 10", Games row.
- Subtitles inside tile trailers (YouTube burns none; Digital Digest has none).
