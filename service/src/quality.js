// In which quality a title can be had now (TS, HD, 4K, HDR, Dolby Vision, Atmos, 5.1): the labels on Lampa N's details
// page before anything was played. Read from the names of the versions a public torrent index lists (the one Lampa's
// own torrent search uses); only the labels are kept, never a link. Done here and not on the TV: one answer of the
// index is up to 750 KB, far too much for a 2 GB TV on every page.
import { answer } from "./trailers.js";

const DAY = 86400;
const INDEX = "https://jr.maxvol.pro/api/v2.0/indexers/all/results";
const CINEMA = /(^|[^a-zа-яё])(ts|hd-?ts|ts-?rip|tc|hd-?tc|tc-?rip|cam|cam-?rip|hd-?cam|telesync\w*|telecine|экранка)([^a-zа-яё]|$)/i;
const COPY = /web|blu-?ray|bd-?rip|bd-?remux|remux|uhd|hdtv|hd-?rip|dvd/i;
const BLOWN_UP = /upscal|апскейл|ai[ -]?4k/i;

const plain = (s) => String(s ?? "").toLowerCase().replace(/&amp;/g, "&").replace(/ё/g, "е").replace(/[[(].*$/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** One version: does it belong to this title, filmed in a cinema or a true copy, and what its name promises. */
function read(r, want, year, tv) {
  const i = r.info ?? {}, t = r.Title ?? "";
  if (!want.has(plain(i.name)) && !want.has(plain(i.originalname))) return null;
  const y = Number(i.relased) || 0;
  if (tv ? y && y < year - 1 : Math.abs(y - year) > 1) return null;
  const cam = CINEMA.test(t), sound = (r.ffprobe ?? []).filter((s) => s.codec_type === "audio").map((s) => Number(s.channels) || 0);
  if (!cam && !COPY.test(t)) return null;
  const size = BLOWN_UP.test(t) ? 0 : Number(i.quality) || 0;
  return { cam, four: size >= 2160, hd: size >= 720 && size < 2160, dv: /dolby ?vision|(^|[^a-z])dv([^a-z]|$)/i.test(t),
    hdr: i.videotype === "hdr" || /(^|[^a-z])hdr(10)?\+?([^a-z0-9]|$)/i.test(t), atmos: /atmos/i.test(t),
    ch: /(^|\D)7\.1(\D|$)/.test(t) ? 8 : /(^|\D)5\.1(\D|$)/.test(t) ? 6 : Math.max(0, ...sound) };
}

/** The labels, in the player's order. Only what several versions (or a fair part of a few) agree on. */
export function labels(rows, names, year, kind) {
  const want = new Set(names.map(plain).filter(Boolean)), tv = kind === "tv";
  const all = (rows ?? []).map((r) => read(r, want, Number(year), tv)).filter(Boolean);
  const cams = all.filter((v) => v.cam), good = all.filter((v) => !v.cam);
  // in cinemas: one "WEB-DL" among many cinema copies is a false name
  if (cams.length && (!good.length || (good.length < 2 && cams.length > 2))) return ["TS"];
  const sure = (l, of) => l.length >= 2 || (l.length === 1 && of.length <= 10);
  const four = good.filter((v) => v.four), hd = good.filter((v) => v.hd);
  const best = sure(four, good) ? four : hd.length ? hd : null;
  if (!best) return [];
  const some = (f) => sure(best.filter(f), best), out = [best === four ? "4K" : "HD"];
  if (some((v) => v.dv)) out.push("DV"); else if (some((v) => v.hdr)) out.push("HDR");
  if (some((v) => v.atmos)) out.push("ATMOS"); else if (some((v) => v.ch === 8)) out.push("7.1"); else if (some((v) => v.ch === 6)) out.push("5.1");
  return out;
}

/** GET …/q/{movie|tv}/{tmdb number} → {"l": ["4K", "DV", "ATMOS"]}; a new title is looked at again after half a day. */
export async function quality(rest, env, tmdbRequest) {
  const [kind, id] = rest;
  if (rest.length !== 2 || !/^(movie|tv)$/.test(kind) || !/^\d{1,9}$/.test(id)) return new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  if (!env.TRAILERS) return answer({ reason: "off" }, 0);
  const place = `q1/${kind}/${id}`;
  const have = await env.TRAILERS.get(place, "json");
  if (have) return answer(have, DAY / 4);

  const now = Date.now(), count = `used-q/${new Date(now).toISOString().slice(0, 10)}`;
  const used = Number(await env.TRAILERS.get(count)) || 0;
  if (used >= (Number(env.QUALITY_A_DAY) || 200)) return answer({ reason: "later" }, 0);
  const about = await fetch(tmdbRequest(`3/${kind}/${id}`, "?language=ru-RU", env));
  if (!about.ok) return answer({ reason: "later" }, 0);
  const t = await about.json();
  const name = t.title ?? t.name ?? "", own = t.original_title ?? t.original_name ?? "", date = t.release_date ?? t.first_air_date ?? "", year = date.slice(0, 4);
  if (!year || !(name || own)) return answer({ l: [] }, DAY / 4);

  const ask = new URL(INDEX);
  ask.search = new URLSearchParams({ Query: `${own || name} ${year}`, title: name, title_original: own, year, is_serial: kind === "tv" ? "2" : "1" }).toString();
  let l;
  try {
    const r = await fetch(ask, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("index " + r.status);
    l = labels((await r.json()).Results, [name, own], year, kind);
  } catch (e) { return answer({ reason: "later" }, 0); }
  const fresh = now - Date.parse(date) < 150 * DAY * 1000 || (kind === "tv" && t.status !== "Ended");
  await env.TRAILERS.put(count, String(used + 1), { expirationTtl: 3 * DAY }).catch(() => {});
  await env.TRAILERS.put(place, JSON.stringify({ l }), { expirationTtl: fresh ? DAY / 2 : (l.length ? 30 : 7) * DAY }).catch(() => {});
  return answer({ l }, DAY / 4);
}
