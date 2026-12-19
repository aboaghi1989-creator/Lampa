# Lampa N service

A small Cloudflare Worker on Tony's account: `https://lampa-n.embertv-updates-7k3q.workers.dev/v1/`.
Separate from EMBER's `ember-tv` worker; it only **reads** EMBER's saved trailers (never writes them).

- `GET /v1/trailer/{movie|tv}/{tmdb id}?lang=ru` → `{"ids": [YouTube ids]}`: saved answer (Lampa N's or EMBER's) at once;
  otherwise one YouTube Data API search, checked (embeddable, plays in Ireland, ≤ 6 min) and kept for good.
- `GET /v1/trailers?lang=ru&t=movie:1,tv:2` → only already-known titles, for a whole row in one request.
- `GET /v1/kp/{movie|tv}/{tmdb id}` → `{"id": 409424, "kp": 8.1, "imdb": 7.9, "name": "…", "text": "…"}`: Kinopoisk's and IMDb's ratings, the Russian
  name, and a Russian description only when TMDB has none. Found by the IMDb number (by name + year + kind only when
  Kinopoisk does not know it). A rating the API does not have yet is read from
  Kinopoisk's own `rating.kinopoisk.ru/<id>.xml`. Kept 90 days, new titles 7 (2 without a rating). At most `KINOPOISK_A_DAY` (200) requests a day: the key is EMBER's too.
- `GET /v1/q/{movie|tv}/{tmdb id}` → `{"l": ["4K", "DV", "ATMOS"]}`: in which quality a title can be had now, read from the names of
  the versions in the torrent index Lampa's own search uses (only labels are kept, never links). Kept 30 days, new titles 12 hours.
- `GET /v1/ping` → which keys are set (true/false only).

Keys are Cloudflare secrets, put by Tony himself, never in this public repo:

    cd service
    npx wrangler secret put YT_KEY      # YouTube Data API key (searches)
    npx wrangler secret put KPU_KEY     # kinopoiskapiunofficial.tech key (ratings, Russian texts)
    npx wrangler secret put TMDB_KEY    # optional: Lampa's public TMDB key is used without it

Publish: `npx wrangler deploy` (needs `wrangler.toml`, kept on the Mac only; `wrangler.example.toml` shows its shape).
Tests: `node --test service/test/*.mjs`.
