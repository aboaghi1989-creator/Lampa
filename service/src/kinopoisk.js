// Kinopoisk for Lampa N's details page: its rating, IMDb's (it comes in the same answer), and the Russian name and
// description of titles that have none at TMDB. Source: kinopoiskapiunofficial.tech with Tony's KPU_KEY.
//
// A TV names a title only by its TMDB number. TMDB gives the IMDb number, and Kinopoisk is asked for exactly that
// title, so a film is never mixed up with another of the same name. Only when Kinopoisk does not know the IMDb number
// is it searched by name and year, and then only a title with the very same name counts.
// The API's ratings of new titles come late or never: then Kinopoisk's own small rating file is read by the title's number
// (no key, not counted). Each title is asked once and kept (a new one is asked again after a week, its rating still moves;
// after two days while it has none).
import { answer } from "./trailers.js";

const DAY = 86400;
const KP = "https://kinopoiskapiunofficial.tech/api/v2.2/films";
const SERIES = new Set(["TV_SERIES", "MINI_SERIES", "TV_SHOW"]);

const plain = (s) => String(s ?? "").toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const mark = (n) => (Number(n) > 0 ? Math.round(Number(n) * 10) / 10 : undefined);

/** The same title among the answers of a search by name, or null. [names]: the title as TMDB has it, in any language. */
export function sameTitle(items, names, year, kind) {
  const want = new Set(names.map(plain).filter(Boolean));
  const ok = (items ?? []).filter((i) => SERIES.has(i?.type) === (kind === "tv") && Math.abs(Number(i.year) - Number(year)) <= 1 &&
    [i.nameRu, i.nameEn, i.nameOriginal].some((n) => n && want.has(plain(n))));
  // two different films with one name in the same years: better none than the wrong one
  const exact = ok.filter((i) => Number(i.year) === Number(year));
  return exact.length === 1 ? exact[0] : ok.length === 1 ? ok[0] : null;
}

/** A description fit for four lines on a TV: one paragraph, cut at the end of a sentence. */
export function tidy(text, most = 600) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= most) return t;
  const cut = t.slice(0, most), end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > most / 3 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
}

/** Kinopoisk's own rating file: <kp_rating num_vote="9">7.94</kp_rating><imdb_rating …>8</imdb_rating>, 0 = none yet. */
export function liveRatings(xml) {
  const one = (tag) => mark(new RegExp(`<${tag}[^>]*>([\\d.]+)<`).exec(xml)?.[1]);
  return { kp: one("kp_rating"), imdb: one("imdb_rating") };
}

async function live(number) {
  try {
    const r = await fetch(`https://rating.kinopoisk.ru/${number}.xml`, { signal: AbortSignal.timeout(4000) });
    return r.ok ? liveRatings(await r.text()) : {};
  } catch (e) { return {}; }
}

/** GET …/kp/{movie|tv}/{tmdb number} → {"id": 409424, "kp": 8.1, "imdb": 7.9, "name": "…", "text": "…"}, each only when known. */
export async function kinopoisk(rest, env, tmdbRequest) {
  const [kind, id] = rest;
  if (rest.length !== 2 || !/^(movie|tv)$/.test(kind) || !/^\d{1,9}$/.test(id)) return new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  if (!env.TRAILERS) return answer({ reason: "off" }, 0);
  const place = `kp2/${kind}/${id}`;
  const have = await env.TRAILERS.get(place, "json");
  if (have) return answer(have, DAY);
  if (!env.KPU_KEY) return answer({ reason: "off" }, 0);

  // the key's requests of one day, shared with EMBER: Lampa N takes only its part
  const today = new Date().toISOString().slice(0, 10), count = `used-kp/${today}`;
  const most = Number(env.KINOPOISK_A_DAY) || 200;
  let used = Number(await env.TRAILERS.get(count)) || 0;
  if (used >= most) return answer({ reason: "later" }, 0);
  const about = await fetch(tmdbRequest(`3/${kind}/${id}`, "?language=ru-RU&append_to_response=external_ids", env));
  if (!about.ok) return answer({ reason: "later" }, 0);
  const t = await about.json();
  const year = (t.release_date ?? t.first_air_date ?? "").slice(0, 4);
  const imdb = t.imdb_id || t.external_ids?.imdb_id || "";

  const ask = async (path) => {
    used++;
    const r = await fetch(KP + path, { headers: { "X-API-KEY": env.KPU_KEY, Accept: "application/json" } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("kinopoisk " + r.status);
    return r.json();
  };
  let found = null, text = "";
  try {
    if (/^tt\d+$/.test(imdb)) found = (await ask(`?imdbId=${imdb}`))?.items?.find((i) => i.imdbId === imdb) ?? null;
    const name = t.title ?? t.name ?? "", own = t.original_title ?? t.original_name ?? "";
    if (!found && year && (name || own)) {
      const q = new URLSearchParams({ keyword: name || own, yearFrom: String(+year - 1), yearTo: String(+year + 1) });
      found = sameTitle((await ask(`?${q}`))?.items, [name, own], year, kind);
    }
    // the description costs one more request: only when TMDB has no Russian one
    if (found && !t.overview) text = tidy((await ask(`/${found.kinopoiskId}`))?.description);
  } catch (e) {
    await env.TRAILERS.put(count, String(used), { expirationTtl: 3 * DAY }).catch(() => {});
    return answer({ reason: "later" }, 0);
  }
  await env.TRAILERS.put(count, String(used), { expirationTtl: 3 * DAY }).catch(() => {});
  let kp = mark(found?.ratingKinopoisk), im = mark(found?.ratingImdb);
  if (found && (!kp || !im)) { const l = await live(found.kinopoiskId); kp ??= l.kp; im ??= l.imdb; }
  const out = { id: found?.kinopoiskId, kp, imdb: im, name: found?.nameRu || undefined, text: text || undefined };
  const fresh = !year || +year >= +today.slice(0, 4) - 1;
  await env.TRAILERS.put(place, JSON.stringify(out), { expirationTtl: (!fresh ? 90 : kp ? 7 : 2) * DAY }).catch(() => {});
  return answer(out, DAY);
}
