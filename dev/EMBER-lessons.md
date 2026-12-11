# What Lampa N can learn from EMBER (11 Dec 2026)

Read-only look at EMBER ("/Users/tony/Firestick UI", unchanged): its pictures, trailers and player, against Lampa N.

## The main difference

EMBER is a native Android app (Kotlin, Compose). Its menus are drawn by Android on their own drawing thread; each
trailer plays in a separate web view. **Lampa N is a web page inside Lampa**: menus, Lampa itself, its extensions and
the YouTube frame all share one thread (measured: the TV is busy ~15 s of the first 25). That is the biggest reason
EMBER feels instant, and it can't be copied while Lampa N lives inside Lampa (MODS's works only there). The rest can.

## Pictures — why EMBER never shows loading

1. **No black big picture:** a page that opens keeps showing the last big picture until its own is ready, then fades
   (`BackdropCache.latest`, ui/Ambient.kt). The last 4 big pictures are kept ready-made.
2. **Tabs stay alive:** a tab visited once stays built, hidden and not drawn (EmberRoot.kt); coming back is instant.
3. **Next and previous hero slides' pictures loaded ahead** (CinemaScreen.kt).
4. **A cache of unpacked pictures, sized from the device's power** (RAM, cores, 64-bit; not model names): 64 / 96 /
   160 MB, plus 250 MB on disk (EmberApp.kt, device/Device.kt). = our "surface cache" item.
5. **Unpacking off the main thread, at most 2 at once; big pictures have their own queue** so a burst of posters never
   delays them (ui/image/ImageDecoding.kt).
6. **Each picture downloaded at the size of its box** (smallest TMDB size that fills it; ui/image/Pictures.kt).
7. **The big picture waits after a focus move** (400 / 650 / 900 ms by device power) so a full-screen fade never meets
   moving keys.
8. All lists of a page are asked for at once.
Not for a web page: 16-bit pictures on weak devices (half the memory), Android's own drawing thread.

## Trailers

Lampa N already has what makes EMBER's trailers good, and more: one player kept loaded that only swaps videos, the
trailer prepared unseen and shown when ready, plus a second player holding the next tile's trailer and plain video
files (Digital Digest) that need no YouTube at all. EMBER extras:
1. **Warm-up:** a newly made YouTube player plays the start of the last trailer silently and stops (~4 s, YouTube
   fetches the rest of itself), so the first real trailer starts as quickly as later ones.
2. **Kept ready while the remote is in use** (from 0.4 s after a key to 3 min), let go after 20 s without trailers or
   when a film starts.
3. **YouTube steered to H.264 up to 1080p** (no VP9/AV1/4K) by a script put into YouTube's frame by the app — light
   hardware decoding. A web page can't reach into YouTube's frame, so Lampa N can't do this.

## Player — EMBER Player has, Lampa N player hasn't

1. **EMBER Vision** — exactly the "filter inside the current player" idea, already built and measured: Media3 video
   effects, colour (brightness/contrast/saturation) and contrast-adaptive sharpening (`vision/SharpenEffect.kt`), per
   device tier, HDR/Dolby Vision always untouched, switches itself off after 24 dropped frames. Measured only on a Fire
   TV Stick 4K (colour only); never measured on the TCL.
2. **Frame-rate matching** (`FrameRateMatcher.kt`) — not possible on the TCL (60 Hz only); for other TVs.
3. **Dolby passthrough** and real format badges (4K, HDR10, HEVC, 5.1, CC) + an Info panel.
4. **Skip intro / credits learnt from the viewer** per series when the source gives none (`PlayerMemory.kt`); Lampa N
   uses only the source's own times.
5. **Adverts stitched into a stream jumped over** (short blocks from another server).
6. **Scrubbing:** ←/→ move a target, one seek 0.6 s after the last press; holding speeds up to 30 s / 60 s steps.

Tony (11 Dec): badges wanted but exactly as Netflix shows them (PLAN-performance player item 7); items 4, 5 and 6 are not wanted — Lampa N's skip intro/credits and skipping already work
perfectly, and the player's look stays as built.

Lampa N player has that EMBER's hasn't: pictures while skipping, MODS's file fetched ahead (and the next episode's),
the next source when this TV can't keep up, the file size chosen in Settings, the HDR brightness fix.
