// Lampa N's small online service (Tony's Cloudflare account): trailers in the viewer's language, Kinopoisk's ratings
// and Russian texts, and the quality a title can be had in, with the keys kept here as Cloudflare secrets, never in this public repo or on a TV. See ../README.md.
import { trailer, trailersKnown, answer } from "./trailers.js";
import { kinopoisk } from "./kinopoisk.js";
import { quality } from "./quality.js";

// Lampa's own public TMDB key (it is in Lampa's code): used only when Tony has not put his own TMDB_KEY.
const LAMPA_TMDB = "4ef0d7355d9ffb5151e987764708ce96";

function tmdbRequest(path, search, env) {
  const url = new URL(`https://api.themoviedb.org/${path}${search}`);
  const key = env.TMDB_KEY || LAMPA_TMDB;
  if (key.startsWith("eyJ")) return new Request(url, { headers: { Authorization: `Bearer ${key}` } });
  url.searchParams.set("api_key", key);
  return new Request(url);
}

const notFound = () => new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET" } });
    if (request.method !== "GET" || !url.pathname.startsWith("/v1/")) return notFound();
    const [name, ...rest] = url.pathname.slice(4).split("/");
    if (name === "ping") return answer({ ok: true, trailers: !!env.TRAILERS, search: !!env.YT_KEY, tmdb: !!env.TMDB_KEY, kinopoisk: !!env.KPU_KEY }, 0);
    if (!["trailer", "trailers", "kp", "q"].includes(name)) return notFound();
    // Lampa N's code is public, so its address is too: a per-address limit keeps a copied address from using up the keys
    if (env.LIMIT) {
      const { success } = await env.LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
      if (!success) return new Response("Too many requests", { status: 429, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    if (name === "trailers") return trailersKnown(url, env);
    if (name === "kp") return kinopoisk(rest, env, tmdbRequest);
    if (name === "q") return quality(rest, env, tmdbRequest);
    return trailer(rest, url, env, tmdbRequest);
  },
};
