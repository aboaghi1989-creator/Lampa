# Tony's requests — 9 Dec 2026 (every message re-read)

Status: **done** (with how it was checked) · **todo** · **open** (needs Tony) · **decided**.
The checker bot verifies this file against the code and the TV at the end of the session.

| # | Tony asked (his words, short) | Status | Notes / how checked |
|---|---|---|---|
| 1 | Clone repo, unzip handoff, push, install adb, connect TV | done | repo at untitled folder 3/Lampa; adb 192.168.1.2:5555 |
| 2 | "Check 2.9" | done | released 2.10+ |
| 3 | Plugin disabled → turn it on | done | Lampa → Extensions |
| 4 | "Check for the bugs… check everything" | ongoing | every release tested in the harness and on the TV |
| 5 | Series / episodes "smooth as butter" | done 2.15–2.21 | marks, season switching, Play → MODS's exact episode → Back (TV, S2:E3) |
| 6 | Remove Lampa's own loading screen before Lampa N's | done | loader time shows in About (4.3 s); Lampa N is the first screen since 2.33 |
| 7 | Avatar menu: Settings / Screensaver / Classic Lampa | done | all three checked on the TV; Lampa N entry first in Lampa's menu (2.20) |
| 8 | YouTube channel name/logo visible in tile trailers | done 2.16 | crop 79%; small pause mark ~3 s remains (YouTube) — goes away with Digital Digest (#22) |
| 9 | Tile trailers too zoomed, "polished" | done 2.16 | 1.27 zoom; with Digital Digest no crop at all (#22) |
| 10 | Higher quality posters | done (small) / todo (big) | posters w500; big pictures → #19 |
| 11 | Tile opening to the right not smooth; quicker, like Apple TV (video) | done 2.22 | Netflix fixed frame + fade + slide, measured from his video (t49) |
| 12 | TCL trailers slower than Chromecast; high quality; what can be done | done/ongoing | 1080p; options given; Digital Digest = faster (#22) |
| 13 | Coming soon: cinema icon or streaming service logo | done 2.17–2.19 | tiles, hero, New & popular, details (TV) |
| 14 | Re-check every message, do everything 100% | this file | |
| 15 | Screensaver transition smooth, modern motion | done 2.18 | crossfade + drift + logo (TV) |
| 16 | "Add option 2" (preload next trailer) | done, never on 2 GB TVs | two video decoders close or freeze the TCL; it was On there, switched Off 10 Dec, and since 2.45 it is blocked and hidden on 2 GB TVs (needs deviceMemory > 2, which http pages may not report: then hidden everywhere) |
| 17 | Option 3 (home box) + booklet for other TVs | open | no Raspberry Pi for now; booklet when Tony asks |
| 18 | MODS's still shows its own look → the preview's MODS / MODSVoice design | done 2.35–2.49 | voice page, "where to watch" list (Avengers: Doomsday) and series page (Stranger Things) all checked on the TV |
| 19 | Big posters in 4K quality (hero, details) | done | TMDB original for hero/details |
| 20 | Keep pictures stored so they don't load every time; preload | done | picture store ln_pics (300 MB cap; 964 pictures / 75 MB on 9 Dec) |
| 21 | Torrents don't work (parser errors in photos) | done | auto-switch to jr.maxvol.pro when Lampa's parser fails (TV: results shown) |
| 22 | Digital Digest trailers (English, clean, no YouTube) | done | Digital Digest first, YouTube fallback |
| 23 | Screensaver pictures in 4K | done | prefers originals 1920–2560 wide (sharp on the 1920 page, lighter than 3840) |
| 24 | Most Netflix-like trailers, less weight on the TV; my decision | decided | Digital Digest → YouTube fallback; VK on the TV itself if it works |
| 25 | VK Russian trailers without a box | open | needs Tony's VK login |
| 26 | Netflix video: every movement, logos, every detail | done except 2.5, 2.7 icon, 3.2, 6.1 | see NETFLIX_TV.md |
| 27 | "No network connection" notice over the avatar | done (check) | notice restyled as a bottom toast; check it on the TV when one appears |
| 28 | Native-in-Lampa version? (opinion) | decided | keep the app; restyle Lampa's own screens in place |
| 29 | Upload limit question | answered | app limit; AirDrop to the Mac works |
| 30 | Stop Lampa building its hidden classic home while Lampa N is open | done 2.33 | start_deep_link |
| 31 | Yellow frame on one Continue-watching poster | n/a | the frame is in the Cliff Booth poster artwork itself |
| 32 | A checker bot reviews everything at the end | done 9 and 10 Dec | 10 Dec: 2.44–2.46 reviewed, 5 bugs and most risks fixed in 2.47 (t55); 2.47–2.50 not reviewed by a bot |
| 33 | Back from MODS's showed Lampa's card page in between (photo) | done 2.42 | checked on the TV (Spider-Man) |
| 34 | "MODS's · MODS's" heading | done 2.43 | |
| 35 | Card pages spinning for ever | done 2.40 | lampa.run tmdbproxy.js extension broke Lampa's TMDB requests; Lampa N works around it; Tony may switch it off |
| 36 | Lampa closes or freezes after a tile is left alone ~40 s (found 10 Dec) | done 2.45–2.47 | two videos at once; trailers cannot start behind a film or the screensaver (t55) |
| 37 | Black screen for seconds after Back from MODS's (found 10 Dec) | done 2.45 | checked on the TV |
| 38 | YouTube's pause mark on the details page (found 10 Dec) | done 2.48 | checked on the TV (t56) |
| 39 | Two proportion profiles: LampaN Original / Netflix Reference | done 2.51 | Settings; Original measured as unchanged |
| 40 | Film or episode starts straight away, Netflix-style player | done 2.52–2.65 | TV: The Man with the Bag, Stranger Things |
| 41 | Automatic source: best quality first, next one quietly | done 2.60–2.65 | r3, r4; TV: a slow source was left unseen |
| 42 | Glitching picture; native resolution, never downscaled | done 2.64 (native player) | TV: 3840x1920 HDR, 0 pictures lost; the web view lost half |
| 43 | Every sound and video codec | done 2.64 | TV: DTS, TrueHD, E-AC3, Dolby Vision, AV1, HEVC, H.264; not .m2ts |
| 44 | Next episode starts in a few seconds | done 2.74 | TV: 2.5 s from MODS's, 0.8–1.3 s from ManGo (was ~20 s) |
| 45 | Dev mode: which source and why | done 2.66 | TV: The Man with the Bag, Stranger Things, The Odyssey |
| 46 | MODS's own source first | done 2.74 | TV: The Odyssey 6 of 6 starts, 4K Dolby Vision; its server is sometimes silent or too slow, then ManGo |
| 47 | Dubs of films and series in the player | done 2.74 | TV: 12 dubs of a film, 8 of a series, changed from the same second |
| 48 | Fast start without MODS's; second and third source in Settings, FXpro after MODS's | done 2.75 | r6, r3, r4 |
| 49 | MODS's file size limit 30/50/80 GB | done 2.75 | r6, PlayerTest; TV: The Odyssey at 30 GB played the 25.8 GB line |
| 50 | HDR from FXpro/ManGo too dark | done 2.76 | TV: FXpro Spider-Man, decoder now reports 1000 nits (was 0); brightness itself judged by Tony |
| 51 | FXpro and ManGo never weighed against each other: Settings order only | done 2.79 | r3, r6; TV: Spider-Man, MODS's failed → FXpro 4K HDR |
| 52 | Player installs/updates itself from GitHub (Settings button) | done 2.82 | TCL: checked, downloaded 1.4, opened the allow list; full install on the Chromecast by Tony |
| 53 | First install without typing: the button opens Downloader with the link | done 2.83 | TCL, player removed: Downloader downloaded it and opened the installer |
