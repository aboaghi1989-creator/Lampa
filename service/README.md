# Lampa N service

A small Cloudflare Worker on Tony's account: `https://lampa-n.embertv-updates-7k3q.workers.dev/v1/`.
Separate from EMBER's `ember-tv` worker; it only **reads** EMBER's saved trailers (never writes them).

- `GET /v1/trailer/{movie|tv}/{tmdb id}?lang=ru` → `{"ids": [YouTube ids]}`: saved answer (Lampa N's or EMBER's) at once;
  otherwise one YouTube Data API search, checked (embeddable, plays in Ireland, ≤ 6 min) and kept for good.
- `GET /v1/trailers?lang=ru&t=movie:1,tv:2` → only already-known titles, for a whole row in one request.
- `GET /v1/ping` → which keys are set (true/false only).

Keys are Cloudflare secrets, put by Tony himself, never in this public repo:

    cd service
    npx wrangler secret put YT_KEY      # YouTube Data API key (searches)
    npx wrangler secret put TMDB_KEY    # optional: Lampa's public TMDB key is used without it

Publish: `npx wrangler deploy` (needs `wrangler.toml`, kept on the Mac only; `wrangler.example.toml` shows its shape).
Tests: `node --test service/test/*.mjs`.
