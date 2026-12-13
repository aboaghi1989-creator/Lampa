// Trailers in the viewer's language that TMDB does not list (about two Russian titles in three): found once with
// YouTube's own search service and kept for good, so each title is searched a single time whatever TV asks.
// Same rules as EMBER's service (Firestick UI/cloud/src/trailers.js); EMBER's answers are read too (shared store,
// read only), so a title EMBER already found costs nothing here.
//
// A search is the dear part (100 units of the key's 10,000 a day); checking that a video plays outside Russia, may be
// embedded and is not too long costs 1. A TV names a title only by its TMDB number: the title and year are read from
// TMDB here, so the address cannot be used as a search box.
const DAY = 86400;
const WORD = { ru: "трейлер", uk: "трейлер" };
const MARKS = { ru: ["трейлер", "тизер"], uk: ["трейлер", "тизер"] };
const NOT_A_TRAILER = ["обзор", "реакция", "разбор", "пародия", "мнение", "review", "reaction", "parody", "fan made", "fan-made", "фанатский",
  "#shorts", "#short", "shorts"];
const SERIES_ONLY = ["сезон", "серия", "серии", "season", "episode"];
// where Lampa N is watched: a video blocked here is no use
const HERE = "IE";
const LONGEST = 6 * 60;

const words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);

export function searchText(title, year, lang) {
  return [title, year, WORD[lang] ?? "trailer"].filter(Boolean).join(" ");
}

/** The trailers among YouTube's answers, best first, at most five (EMBER's rules). */
export function pickTrailers(items, title, lang, kind = "movie") {
  const want = words(title);
  const marks = MARKS[lang] ?? ["trailer", "teaser"];
  const need = Math.ceil(want.length * 0.6);
  return (items ?? [])
    .filter((i) => {
      const name = (i?.snippet?.title ?? "").toLowerCase();
      if (!i?.id?.videoId || !marks.some((m) => name.includes(m))) return false;
      if (NOT_A_TRAILER.some((m) => name.includes(m))) return false;
      if (kind === "movie" && SERIES_ONLY.some((m) => name.includes(m))) return false;
      const have = new Set(words(name));
      return want.filter((w) => have.has(w)).length >= need && !longerName(name, title);
    })
    // a dubbed trailer first, one with subtitles printed over it last (the order YouTube gave is kept otherwise)
    .map((i, n) => ({ id: i.id.videoId, s: rank(i.snippet.title.toLowerCase(), lang) * 100 + n }))
    .sort((a, b) => a.s - b.s)
    .slice(0, 5)
    .map((x) => x.id);
}

// Words that may follow a title in a trailer's name without a mark between them ("Dune Official Trailer").
const AFTER_TITLE = new Set(["official", "trailer", "teaser", "final", "new", "russian", "english", "hd", "4k", "uhd", "full", "international",
  "film", "movie", "series", "season", "part", "dubbed", "dub", "the", "трейлер", "тизер", "официальный", "русский", "финальный", "новый",
  "международный", "фильм", "сериал", "мультфильм", "сезон", "часть", "дублированный", "дубляж", "на", "в", "озвучка"]);

/** The title runs on into a longer name ("Amazing Night" in "The Amazing Night of Funkin Teaser"): another video.
 *  Only judged when the title stands in the name as it is; a title split by other words is left to the word count. */
export function longerName(name, title) {
  const norm = (x) => x.toLowerCase().replace(/ё/g, "е");
  const toks = (x) => norm(x).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const t = toks(title);
  if (!t.length) return false;
  const n = norm(name), re = /[\p{L}\p{N}]+/gu, at = [];
  let m;
  while ((m = re.exec(n))) at.push({ w: m[0], i: m.index, end: m.index + m[0].length });
  for (let i = 0; i + t.length <= at.length; i++) {
    if (!t.every((w, j) => at[i + j].w === w)) continue;
    const last = at[i + t.length - 1], next = at[i + t.length];
    if (!next) return false;
    const between = n.slice(last.end, next.i);
    // a mark between them (| - — : ( [ « " ,) ends the title; so does a year, a number or a known word
    if (/[|\-–—:(\[«»"“”,.!?/]/.test(between)) return false;
    if (/^\d+$/.test(next.w) || AFTER_TITLE.has(next.w)) return false;
    return true;
  }
  return false;
}

function rank(name, lang) {
  if (/субтитр|subtit/.test(name)) return 2;
  if (lang !== "en" && /дубл|dub/.test(name)) return 0;
  return 1;
}

/** "PT2M31S" → 151 */
export function seconds(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? "");
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}

/** The videos that play here: embeddable, not blocked in this country, not longer than a trailer. Keeps the order. */
export function playable(ids, items) {
  const ok = new Set((items ?? []).filter((v) => {
    if (!v?.status?.embeddable || v.status.privacyStatus === "private") return false;
    const r = v.contentDetails?.regionRestriction;
    if (r?.blocked?.includes(HERE) || (r?.allowed && !r.allowed.includes(HERE))) return false;
    const s = seconds(v.contentDetails?.duration);
    return s > 0 && s <= LONGEST;
  }).map((v) => v.id));
  return ids.filter((id) => ok.has(id));
}

export const answer = (body, keep) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": keep ? `public, max-age=${keep}` : "no-store" },
  });

const storeName = (kind, id, lang) => `v2/${kind}/${id}/${lang}`;

async function saved(env, kind, id, lang) {
  const name = storeName(kind, id, lang);
  const mine = env.TRAILERS && (await env.TRAILERS.get(name, "json"));
  if (mine) return mine;
  const ember = env.EMBER_TRAILERS && (await env.EMBER_TRAILERS.get(name, "json"));
  return ember && ember.ids && ember.ids.length ? ember : null;
}

const okId = (kind, id, lang) => /^(movie|tv)$/.test(kind) && /^\d{1,9}$/.test(id) && /^[a-z]{2}$/.test(lang);

/** GET …/trailers?lang=ru&t=movie:1,tv:2 → {"movie:1": ["…"], …}: only titles already found (no search), for a row. */
export async function trailersKnown(url, env) {
  const lang = url.searchParams.get("lang") ?? "";
  const list = (url.searchParams.get("t") ?? "").split(",").filter(Boolean).slice(0, 40);
  if (!/^[a-z]{2}$/.test(lang) || !list.length) return new Response("Not found", { status: 404 });
  const out = {};
  await Promise.all(list.map(async (t) => {
    const [kind, id] = t.split(":");
    if (!okId(kind, id, lang)) return;
    const s = await saved(env, kind, id, lang);
    if (s) out[t] = s.ids ?? [];
  }));
  return answer(out, 3600);
}

/** GET …/trailer/{movie|tv}/{tmdb number}?lang=ru → {"ids": ["…"]}, with "reason" when nothing could be asked. */
export async function trailer(rest, url, env, tmdbRequest) {
  const [kind, id] = rest;
  const lang = url.searchParams.get("lang") ?? "";
  if (rest.length !== 2 || !okId(kind, id, lang)) return new Response("Not found", { status: 404 });
  if (!env.TRAILERS) return answer({ ids: [], reason: "off" }, 0);

  const have = await saved(env, kind, id, lang);
  if (have) return answer({ ids: have.ids ?? [] }, DAY);
  if (!env.YT_KEY) return answer({ ids: [], reason: "off" }, 0);

  const about = await fetch(tmdbRequest(`3/${kind}/${id}`, `?language=${lang}`, env));
  if (!about.ok) return answer({ ids: [], reason: "later" }, 0);
  const info = await about.json();
  const title = (kind === "movie" ? info.title : info.name) ?? "";
  const year = (info.release_date ?? info.first_air_date ?? "").slice(0, 4);
  if (!title) return answer({ ids: [], reason: "later" }, 0);

  const today = new Date().toISOString().slice(0, 10);
  const most = Number(env.SEARCHES_A_DAY) || 80;
  const used = Number(await env.TRAILERS.get(`used/${today}`)) || 0;
  if (used >= most) return answer({ ids: [], reason: "later" }, 0);
  await env.TRAILERS.put(`used/${today}`, String(used + 1), { expirationTtl: 3 * DAY });

  const ask = new URL("https://www.googleapis.com/youtube/v3/search");
  ask.search = new URLSearchParams({
    part: "snippet", type: "video", maxResults: "10", videoEmbeddable: "true", relevanceLanguage: lang, regionCode: HERE,
    q: searchText(title, year, lang), key: env.YT_KEY,
  }).toString();
  const found = await fetch(ask);
  if (!found.ok) return answer({ ids: [], reason: "later" }, 0);
  let ids = pickTrailers((await found.json()).items, title, lang, kind);
  if (ids.length) {
    const check = new URL("https://www.googleapis.com/youtube/v3/videos");
    check.search = new URLSearchParams({ part: "status,contentDetails", id: ids.join(","), key: env.YT_KEY }).toString();
    const c = await fetch(check);
    if (c.ok) ids = playable(ids, (await c.json()).items).slice(0, 3);
  }
  // Found: kept for good. Nothing found: asked again in a month, a trailer may have come out by then.
  await env.TRAILERS.put(storeName(kind, id, lang), JSON.stringify({ ids, on: today }), ids.length ? {} : { expirationTtl: 30 * DAY });
  return answer({ ids }, DAY);
}
