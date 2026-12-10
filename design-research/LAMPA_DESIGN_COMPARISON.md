# LampaN Original and Netflix Reference (10 Dec 2026)

Units: 1280x720 layout. **LampaN Original** = version 2.50, measured in the running page; every value is in `lampan-original.json`.
`dev/test/measure.py --check design-research/lampan-original.json` must print SAME whenever LampaN Original is active.
**Netflix Reference** values come from NETFLIX_UI_AUDIT.md (sizes confirmed on the TCL by phone video). Nothing is built yet.

| Component | LampaN Original | Netflix Reference | Difference | Recommended for Netflix Reference | Priority |
|---|---|---|---|---|---|
| Side margin (screenPadding) | 48 | 45.5 | -2.5 | own token | medium |
| Background | #000 | #090909 | slightly lighter | own token; Search stays #000 | low |
| Menu height / tab font | 60 / 14 | about 90 / about 16.5 (E) | larger | own tokens | high |
| Current tab pill | 86x30 | 88x42 | taller | own token | high |
| Focused menu | same size | grows 18-19% | new behaviour | scale token (1.0 / 1.18) | high |
| Hero | 1184x420 at y 64 | 1192x512 at y 94.5 | +22% height | own tokens | high |
| Hero text | 14 / 20.3 | about 18-19 / 26 | +30% | own tokens | high |
| Hero buttons | 40 high | 56 high | +40% | own tokens | high |
| Focused tile | 373x210 | 600x337.5 | +61% | own tokens | high |
| Poster in the open row | 140x210 (0.667) | 207.5x337 (0.615) | +48% wide, +60% high | own tokens; crop, never stretch | high |
| Closed row | 150x84 landscape | same posters as the open row | different shape | layout token: closed row = poster | high |
| cardGap | 8 | 11.5 | +3.5 | own token | high |
| Row title | 17 (open), 16 (closed) | about 22 | +30% | own token | high |
| Row description | 14 / 20.3 | about 18-19 / 26 | +30% | own tokens | high |
| Rows visible below the hero | about 2 | a sliver of 1 | less dense | follows from the sizes | — |
| focusedScale | 1 (frame 3) | 1 (frame about 2) | thinner frame | frame token | low |
| Details left edge / text | 64 / 15 | 46 / about 18-19 | | own tokens | high |
| Details buttons | 330x38, step 42, round | 387x44, step 47, round (TCL version) | larger | own tokens | high |
| Rating icons | none | three | missing | build (saved locally) | low |
| Season row | 346x52, step 56, count below | 364x42.5, step 47, count on the right | | layout token | high |
| Episode picture | 236x133, step 153 | 301x169, step 188 | +28% | own tokens | high |
| Search keys | 38.7x34, four function keys | 41.5 square, space and delete | | size tokens; **keep Clear and RU/EN** (needed for Russian) | medium |
| Search posters | 182x273, step 202 | 197x275, step 204.5 | wider, tighter | own tokens | medium |
| Play | opens MODS's page or a loading cover, then the player app | film already running behind details; text fades | several screens fewer | direct play, no source page | high |
| Player | EMBER Player (separate app) or Lampa's own | see audit, Player | different app and look | web player inside LampaN; EMBER Player stays as the fallback for files the web view cannot play | high |
| Skipping | time only | strip of pictures, 10 s each | no such pictures in our sources | film frames where the source gives them; otherwise time only | medium |
| Audio / subtitles | in the player app | chips, full list, style | | chips from the file's tracks and the source's voice-overs | high |
| Search results, My List, settings | LampaN's own | not seen | — | same tokens as the nearest seen screen; mark as estimated | medium |

## Code
- All sizes are in `dev/app.css`; the scripts read positions from the page, so no layout numbers have to change in JavaScript.
- Components: menu `seg_nav`; hero, rows, tiles, Top 10 `seg_rows`; details, episodes, more like this `seg_det`; search `seg_search`; settings and MODS's `seg_shell`; trailers `seg_trail`; start of playback `seg_head` (`openFull`, `autoWatch`).

## Plan for the two profiles (not built)
- CSS variables hold every token. `.n-app` carries the profile name; each profile lists **all** tokens itself, so neither borrows from the other.
- Values stay in the build's screen-relative units, so other resolutions keep working.
- Switching changes one class, then re-places the focused row and the running trailer. No restart; saved as its own setting.
- Larger tiles need sharper pictures: w780 for 600-wide tiles, w500 posters. Check memory on the 2 GB TCL.
- The typeface stays Manrope; Netflix's own font, logo and artwork are not copied.
