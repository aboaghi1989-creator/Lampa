# Lampa N Player

The video player Lampa N opens films in on an Android TV. The web view Lampa runs in loses pictures and paints 1080p at
most; this app's decoder draws straight on the panel (SurfaceView), in the film's own resolution and HDR.

- Opened only by Lampa N (`dev/seg_native.js`) through an intent link with the film as JSON (`Film.kt`).
- See-through until the first picture, so a source that fails is never seen; how it ended is read from `127.0.0.1:47811/r/<token>` (`Report.kt`).
- Media3 ExoPlayer; the TV's decoders first, FFmpeg (nextlib) for sound the TV doesn't know: DTS, DTS-HD, TrueHD, E-AC3.
- Other dubs and the next episodes come along with their links, so both change inside the player. Big files: the beginning and the index are fetched together, the next episode's beginning ahead (`Ahead.kt`), and a hanging request is made again (`Again.kt`).
- Always the best picture on offer: no viewport limit, no automatic lowering.

Build and install (Android SDK path in `local.properties`):

    cd player && ./gradlew :app:testDebugUnitTest :app:assembleRelease
    adb install -r app/build/outputs/apk/release/app-release.apk

Because it links nextlib (GPL-3.0), this folder is under GPL-3.0. Manrope: SIL Open Font License (`licenses/`).
