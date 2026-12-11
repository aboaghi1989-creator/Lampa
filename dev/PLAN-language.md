# Language system (English / Русский) — audit and plan, 11 Dec 2026

## Audit: what was there

- **Interface text.** Lampa N chose its language from Lampa's own setting `language` (`L(ru, en)` in base.js). Nearly every text was already written in both languages, in several forms: `L(ru, en)` (322 calls), `R(ru, en, …)` rows in seg_cat, `{ ru, en }` categories, `[key, ru, en]` lists (top menu, Settings groups, search genres), Lampa's own `Lampa.Lang.add` table for the Lampa-side settings. No text was found in only one language (scan of every quoted Cyrillic string outside those forms).
- **Lampa itself** keeps the language in `language`; its own Settings → Interface → Language sets `language` and `tmdb_lang` and reloads the page. `Lampa.Lang.translate` reads `language` at every call. Lampa has its own subtitle settings: `subtitles_start` (on/off) and `subtitles_lang` (`auto` = the interface language).
- **Metadata (TMDB).** `tmdb()` asked `tmdb_lang || language`, so a TV with an English interface and a Russian TMDB setting mixed the two. Four other places in base.js did the same; search used `language`. The answers were cached by full URL (language included). Kept between starts: home hero list `ln_hero_cache` (titles and descriptions, **no language in it**), title logos `ln_art` (language in the key), trailers `ln_tr_store` (language in the key). In memory: trailers `NAPP.tr` (no language).
- **Missing translations.** TMDB returns an empty description when there is none in the asked language; the hero list then skipped the title.
- **Saved lists** (Continue watching, My list) keep the title in the language it was saved in.
- **Trailers.** `wantedLang()`: Settings → Trailers language, else Lampa's language. YouTube trailer in that language first, Digital Digest English otherwise.
- **Sound.** The native player gets a language list (`lang`) and asks Media3 for it (`setPreferredAudioLanguages`); it was always Russian then English, English first only when the chosen dub was named "Original". The source engine marks down "Original/ENG" voice-overs (−80) always. A manual track choice is remembered per film (`key:a`).
- **Subtitles.** The player starts with subtitles off and offers them in its menu (best one: Russian with a Russian interface); a manual choice is remembered per film (`key:s`). Lampa's own subtitle settings were not read.
- **Player interface.** Kotlin `tr(ru, en)` from `ru` sent by Lampa N.

## Plan (built in this order)

1. `LANG` in base.js: one place that knows the language (`LANG.code()`), the list of languages (`LANG.list`), the TMDB code, and `L()` picks through it. A third language: add it to `LANG.list` and give `LANG.dict[code]` a table keyed by the English text; anything missing falls back to English.
2. Settings → Look & colour → first row **Language / Язык** (English / Русский). Changing it sets Lampa's `language` and `tmdb_lang` (as Lampa's own setting does), clears language-bound memory, and rebuilds Lampa N on the spot (no restart). Lampa's own hidden screens follow on the next start.
3. Every TMDB request of Lampa N uses `LANG.code()`; the hero cache keeps the language; a missing description is fetched in English (one extra request, cached); saved-list titles are refreshed in the current language.
4. Trailers already follow the language through `wantedLang()`; `NAPP.tr` gets the language in its key.
5. Sound: the player gets `[chosen language, the film's original language, the other]`; English chooses "Original/ENG" voice-overs where a source has one, Russian keeps them down as before. Settings → Watching → **Sound language**: Same as Language / Russian / English / Original. Manual choice in the player is still remembered per film.
6. Subtitles: the player reads Lampa's `subtitles_start` and `subtitles_lang` (auto = Language): off stays off; on picks the subtitle in that language, else the existing best one. Manual choice remembered per film.
7. Tests in both languages: every screen's visible text scanned for the other alphabet, switching both ways, restart, long Russian titles.

## Built (11 Dec, not released yet)

- `LANG` (base.js): `code()`, `list`, `dict` (other languages keyed by the English text), `audio()`, `set(code)`, `redo[]`. `L()` picks through it. `window.lampaN = { lang, tmdb }` for other extensions and the tests.
- Settings → **Language & look** (was Look & colour) → first row **Language / Язык**: OK switches English ↔ Русский. It sets Lampa's `language` + `tmdb_lang`, re-makes the Settings choices' names, empties the TMDB and trailer memory and the hero list, rebuilds the top bar and the screen in front; the focus stays on the row. Lampa's own screens behind Lampa N follow at the next start (Lampa reloads itself when changed in its own settings).
- Film data: every Lampa N TMDB request in `LANG.code()`; the hero list remembers its language; a page with empty descriptions or titles left in another alphabet is filled from English (`enGaps`/`enFill`, one more request, cached); saved lists' tiles (Continue watching, My list) re-read their title in the language now chosen (`relang`, a copy, Lampa's saved card untouched); details page shows "Original title" when it differs.
- Trailers: already by `wantedLang()` (Trailer language setting, else Language); their memory is keyed by language and emptied on a switch.
- Sound: Settings → Watching → **Sound language** (`ln_audio`: Same as Language / Русский / English / Original). The player gets `lang` = [that, the film's own language, the other]; English/Original choose a source's "Original/ENG" version first (+400), Russian keeps them down (−80) as before. A version chosen for a title before still wins (+1000).
- Subtitles: Lampa's own `subtitles_start` / `subtitles_lang` go to the player (`subsOn`, `subLang`); off stays off; on picks that language when the film has it; a choice made for a film is remembered (as before). Player 1.6 (`subIs`).
- Test `dev/test/r9.py`: every screen in English has no Russian interface words and the other way round (names such as Netflix, MODS's, Dolby Vision, Manrope, the TOP 10 badge allowed), switching both ways, Lampa's own settings follow, restart keeps Russian, Korean series without Russian text filled from English, nothing cut off, sound/subtitles/player language sent for Russian, English, and English with Russian sound + subtitles off. PASS.
- The older real-Lampa tests (r1–r8) run in English with Sound language Russian (`real.py`), as they were written for the Russian dub.

Open: which sound the TVs already in use get (they are on an English interface and watch Russian dubs).

## Released: 2.88–2.90 (11 Dec)
- 2.88 on main with player 1.6. Tony: TVs that already had Lampa N keep Russian sound (done once at start, `ln_audio_m`).
- 2.89: Lampa's Android app restarts itself when the language change is announced; now written quietly, switch in place. 2.90: Settings choice names remade before the screen.
- Seen on the TCL: Continue watching titles follow the language, Settings and Home in Russian and back in English without a restart, Sound language Русский kept.
- Not seen yet: Google TV Chromecast, Fire TV; a film actually playing with English sound on the TV (the Mac test checks what is sent to the player).
