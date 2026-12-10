# Netflix TV interface audit (10 Dec 2026) 

## Access and limits
- TV: TCL Smart TV Pro, Android 11, 1920x1080, reached by adb. Netflix `com.netflix.ninja` 13.2.4 opens.
- **Live capture is blocked.** Both Netflix picture layers are marked secure: `screencap` returns an empty file at start, on the next open and inside the profile. The element tree is one opaque view. Not bypassed.
- **Source of everything below:** the owner's recording of the Netflix TV interface, 9 Dec 2026, 118 s (France, English menus). It was not made on this TCL, and its app version is unknown. Checked on 10 Dec against two phone videos of the TCL (part 2 below).
- Pictures are in `netflix-reference/` on the Mac only (git-ignored: public repo).

## How to read the numbers
Units are LampaN's 1280x720 layout (x1.5 = pixels on a 1920 screen).
**M** = measured on an edge in the recording (about ±1). **E** = estimated (font sizes come from letter height and line spacing; radii by eye).

## Screens inspected
| Screen | Picture | State |
|---|---|---|
| Choose a profile | Other-Screens/01 | inspected |
| Home, hero focused | Home/01 | inspected |
| Home, menu focused (compact hero) | Navigation/01, 02 | inspected |
| Rows, recommended, title icons | Home/02, 03 | inspected |
| Top 10 | Home/04, 05 | inspected |
| Series details | Series-Details/01-03 | inspected |
| Episodes & More | Series-Details/04 | inspected |
| Search before typing | Search/01 | inspected |
| Movie details | Movie-Details/01 | inspected (TCL video) |
| More Like This | — | not seen |
| Search results, My Netflix / My List | — | not seen |
| Click to playing, controls, skipping, pause, subtitles, audio, subtitle style, loading ring | Playback/01-07 | inspected (TCL video) |
| Options menu in the player, episode list in the player, next-episode card | — | not seen |
| Page loading (black page, grey boxes) | video only | seen |
| Settings, error states | — | not seen |

## Frame and menu
| Item | Value | |
|---|---|---|
| Side margins | 45.5 left, 42 right | M |
| Background | #090909 on rows and episodes, #000 on Search; tinted by the hero picture around the hero | M |
| Menu centre line | y 45 | M |
| Current tab (menu not focused) | grey pill about 88x42, #282828 | M |
| Focused tab | white pill about 117x50, black text | M |
| **Whole menu grows when focused** | tab words 18-19% wider (Shows 49 → 58.6, Movies 52 → 62) | M |
| Avatar / red mark | 32 square / 19x34.5 | M |

Why it works: the menu is quiet until used, then grows, so its focus is obvious from the sofa.

## Hero
| Item | Value | |
|---|---|---|
| Card | 1192x512 at y 94.5, radius about 14 | M, radius E |
| Share of screen | 71% of the height; only 53 units of the first row show | M |
| Text left edge | 21 inside the card | M |
| Description | line step 26, font about 18-19, 3 lines, about 455 wide | M, font E |
| Play / More Info | 133x56 / 148x56 pills, 11 apart | M ±2 |
| Menu focused | description and buttons disappear, logo moves down | observed |

Why it works: one picture, one decision. The sliver of the next row says "there is more".

## Rows
| Item | Value | |
|---|---|---|
| Row title | capitals at y 101, font about 22, white; other rows dim grey | M, font E |
| Focused tile | 600x337.5 (16:9) at y 133.5; white frame about 2 | M |
| Poster | 207.5x337 (ratio 0.615) | M |
| Gap / step | 11.5 / 219 | M |
| Visible in a row | focused tile + 2.8 posters | M |
| Closed row | **same posters, same height**; only the first widens on focus | M (mid-scroll frames) |
| Row to row | 532 | M |
| Meta line / description | y 488 / lines at 517, 543, 569.5 (step 26, font about 18-19) | M, font E |
| Focus effect | fixed place, white frame, no zoom | observed |
| Top 10 | number behind, left of the tile; focused tile at x 129, posters 207.5 wide, step about 307 | M |
| Moving down | about 0.25-0.3 s; the new row is already wide while it moves, its text fades in last | M (frame times) |

Why it works: row heights never change, so nothing jumps; density is low and text is readable from far away.

## Series details
| Item | Value | |
|---|---|---|
| Left edge | 46 | M |
| Logo | this title 376x74, at y 61 | M |
| Meta / age and reason / description | y 151 / 182 / lines at 211, 237, 263 (step 26) | M |
| Rating icons | three at y 345-370 | M |
| Buttons | 379.5x41.5, step 46, radius about 3 (**nearly square**), icon then text | M, radius E |
| Opening | cut to black, video fades in about 0.5 s, text about 0.6 s | M (see dev/NETFLIX_TV.md) |

## Episodes & More
| Item | Value | |
|---|---|---|
| Season row | 364x42.5, step 47, #3D3D3D, name left and **count right on the same line** | M |
| Episode picture | 301x169 (16:9) at x 519, step 188, "Episode 1" inside | M |
| Text | x 846; title, then description (step 21.3, font about 15-16), then (40m) | M, font E |

## Search
| Item | Value | |
|---|---|---|
| Keys | 41.5 square, step 44, six columns, x 45-306 | M |
| Top keys | two wide keys: space and delete | observed |
| Genres | step 47, font about 19 | M, font E |
| Posters | 197x275 (ratio 0.716), step 204.5 across and 283 down, four per row | M ±1.5 |

## Profiles
Selected picture about 128 square with a white frame and a large name; the others about 84 square, step about 104 (M ±2). Featured title plays behind.

# Part 2: the TCL itself (two phone videos by the owner, 10 Dec 2026)

Phone video at 60 frames a second, straightened by the edges of the TV picture. Positions are **about ±8**, sizes **about ±4** (V). Times are ±0.05 s.

**Check of part 1:** focused tile, posters, steps and text blocks on the TCL have the same sizes as in the recording. Differences on the TCL version:
- detail buttons are **round pills** (about 387x44, step 47), not nearly square. Use the TCL version.
- the meta line starts with Series / Film, then genre, year, length, age.
- details open on black for about 0.75 s, then picture and text arrive together. The still picture fills the top right and fades to the left and at the bottom.

## Details page, and why Play feels instant
1. Details open with the still picture.
2. After about 2.5-3.5 s the still goes and **the film itself starts behind the text** (not a trailer).
3. Play only fades the text away (about 0.2 s). The video was already running, so there is no loading screen.
- Menu: three lines visible, the fourth dim; the list scrolls and the rating icons scroll away. Order: Play, (Trailers) Episodes & more, More like this, Audio & subtitles, My List, Credits & more.

## Player
| Item | What it does | Value (V) |
|---|---|---|
| Age notice | top left about 1 s after the start: red line grows, then "AGE RATING PG" and reasons; stays several seconds, goes when controls come | x 64, y 80 |
| Controls | slide in from the top and bottom edges | about 0.25-0.3 s |
| Top left | Back, Options (round arrow, word under it), Next episode; thin outline icons | x 131, 204, 280 |
| Top right | title (bold), below it "S1: E1 episode name", right aligned | right edge 1199 |
| Play / pause | round, white when focused (dark icon); plain white icon when not | 64 across, centre x 141, y 597 |
| Time | elapsed on the left, **remaining** on the right | x 240 and 1065 |
| Progress line | thin, red for watched, grey-white for the rest | x 287-1020 |
| Chips under it | one press changes language: "Russian", "English [original] with subtitles", "Russian with subtitles", "Other…", and a gear; current one ticked, focused one white | about 37 high |
| Skipping | Left / Right: picture freezes and dims, a strip of pictures slides up (grey boxes first), one picture = 10 s, middle one framed; holding repeats | middle 309x174, step 316, y 353-527; slide about 0.3 s |
| After OK | strip goes at once, thin red ring in the middle until the video runs | ring about 50, after about 0.45 s |
| Other… | video freezes and stays on the left, a black panel covers the right; list arrives about 0.35 s later: Subtitles (Off, languages, "Show more"), then Audio; focused line is a white pill, tick = current | panel from x 717; text x 804; line step 42; pill 371x44 |
| Gear | size (3) and style (4) chips with a sample subtitle above | chips at the bottom |
| Leaving / long pause | picture dims from the left over about 0.8 s, then the details text fades in over the frozen frame: episode name and description, Resume, Watch from the start, Episodes & more… | text about 0.2 s |
| Resume | text fades (about 0.15 s), the same frame runs on | |

Not certain from the video: whether the details over the frozen frame came from Back or from waiting.

Why it works: one video from details to the end, nothing ever reloads or cuts; every overlay sits on the same picture; one row of chips covers most language changes.
