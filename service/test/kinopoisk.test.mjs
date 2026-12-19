// Run with: node --test service/test/*.mjs   (no network: TMDB and Kinopoisk are played by the test)
import test from "node:test";
import assert from "node:assert/strict";
import { kinopoisk, sameTitle, tidy, liveRatings } from "../src/kinopoisk.js";
import worker from "../src/index.js";

const store = (data = {}) => ({ data, kept: {}, get: async (n, as) => { const v = data[n]; return v == null ? null : as === "json" && typeof v === "string" ? JSON.parse(v) : v; },
  put: async function (n, v, o) { data[n] = v; this.kept[n] = o?.expirationTtl; } });
const film = (o) => ({ kinopoiskId: 7, imdbId: "tt1", nameRu: "Дюна", nameEn: null, nameOriginal: "Dune", ratingKinopoisk: 7.94, ratingImdb: 8, year: 2021, type: "FILM", ...o });

async function run(path, env, tmdb, kp) {
  const asked = [], was = globalThis.fetch;
  globalThis.fetch = async (r, o) => {
    const url = typeof r === "string" ? r : r.url;
    if (url.startsWith("https://tmdb.invalid/")) return new Response(JSON.stringify(tmdb), { status: tmdb ? 200 : 500 });
    asked.push({ url, key: o?.headers?.["X-API-KEY"] });
    const a = kp(url); return a instanceof Response ? a : new Response(JSON.stringify(a));
  };
  try { const r = await kinopoisk(path.split("/"), env, (p, q) => new Request("https://tmdb.invalid/" + p + q)); return { r, j: r.status === 200 ? await r.json() : null, asked }; }
  finally { globalThis.fetch = was; }
}

test("asks for exactly this title by its IMDb number, once, and keeps the answer", async () => {
  const env = { KPU_KEY: "k", TRAILERS: store() };
  const tmdb = { title: "Дюна", overview: "есть", release_date: "2021-09-15", external_ids: { imdb_id: "tt1" } };
  const a = await run("movie/5", env, tmdb, () => ({ items: [film({ imdbId: "tt9", ratingKinopoisk: 1 }), film()] }));
  assert.deepEqual(a.j, { id: 7, kp: 7.9, imdb: 8, name: "Дюна" });
  assert.deepEqual(a.asked, [{ url: "https://kinopoiskapiunofficial.tech/api/v2.2/films?imdbId=tt1", key: "k" }]);
  assert.equal(a.r.headers.get("Access-Control-Allow-Origin"), "*");
  const b = await run("movie/5", env, null, () => { throw new Error("no request expected"); });
  assert.deepEqual([b.j, b.asked.length], [a.j, 0]);
  assert.equal(env.TRAILERS.kept["kp2/movie/5"], 90 * 86400);
});

test("no Russian text at TMDB: Kinopoisk's, for one more request", async () => {
  const env = { KPU_KEY: "k", TRAILERS: store() };
  const tmdb = { name: "가족계획", overview: "", first_air_date: "2025-01-01", external_ids: { imdb_id: "tt1" } };
  const a = await run("tv/6", env, tmdb, (u) => (u.endsWith("/7") ? { description: "Первая строка.\n\nВторая\u00a0строка." } : { items: [film({ nameRu: "Семейный план", type: "TV_SERIES" })] }));
  assert.equal(a.j.name, "Семейный план");
  assert.equal(a.j.text, "Первая строка. Вторая строка.");
  assert.equal(a.asked.length, 2);
  assert.equal(Object.entries(env.TRAILERS.data).find(([k]) => k.startsWith("used-kp/"))[1], "2");
});

test("unknown IMDb number: the same name, year and kind, never a namesake", () => {
  const it = [film({ year: 1984 }), film({ year: 2021, kinopoiskId: 8 }), film({ year: 2021, type: "TV_SERIES" })];
  assert.equal(sameTitle(it, ["Дюна", "Dune"], "2021", "movie").kinopoiskId, 8);
  assert.equal(sameTitle([film({ nameRu: "Дюна: Часть вторая", nameOriginal: "Dune: Part Two" })], ["Дюна", "Dune"], "2021", "movie"), null);
  assert.equal(sameTitle([film(), film({ kinopoiskId: 9 })], ["Дюна"], "2021", "movie"), null);
  assert.equal(sameTitle([film({ nameRu: "Ёлки" })], ["Елки"], "2021", "movie").kinopoiskId, 7);
});

test("not at Kinopoisk: an empty answer, kept too, so it is not asked on every visit", async () => {
  const env = { KPU_KEY: "k", TRAILERS: store() };
  const tmdb = { title: "X", overview: "", release_date: "1999-01-01", imdb_id: "tt5" };
  const a = await run("movie/8", env, tmdb, () => ({ items: [] }));
  assert.deepEqual(a.j, {});
  assert.equal(env.TRAILERS.data["kp2/movie/8"], "{}");
});

test("Kinopoisk refuses or the day's part is used up: later, nothing kept", async () => {
  const env = { KPU_KEY: "k", TRAILERS: store() };
  const tmdb = { title: "X", overview: "", release_date: "1999-01-01", imdb_id: "tt5" };
  assert.deepEqual((await run("movie/8", env, tmdb, () => new Response("", { status: 402 }))).j, { reason: "later" });
  assert.equal(env.TRAILERS.data["kp2/movie/8"], undefined);
  env.TRAILERS.data["used-kp/" + new Date().toISOString().slice(0, 10)] = "200";
  const b = await run("movie/8", env, tmdb, () => { throw new Error("no request expected"); });
  assert.deepEqual([b.j, b.asked.length], [{ reason: "later" }, 0]);
});

test("without the key or the store: off; only TMDB numbers", async () => {
  assert.deepEqual((await run("movie/8", { TRAILERS: store() }, {}, () => ({}))).j, { reason: "off" });
  assert.deepEqual((await run("movie/8", {}, {}, () => ({}))).j, { reason: "off" });
  assert.equal((await run("movie/x", { TRAILERS: store() }, {}, () => ({}))).r.status, 404);
});

test("long descriptions end with a sentence", () => {
  assert.equal(tidy("Раз. Два три четыре.", 100), "Раз. Два три четыре.");
  assert.equal(tidy("Первое предложение здесь. Второе предложение очень длинное", 40), "Первое предложение здесь.");
});

test("the address book: kp is answered, the ping says whether the key is there, never the key", async () => {
  const r = await worker.fetch(new Request("https://x/v1/ping"), { KPU_KEY: "secret" });
  const t = await r.text();
  assert.equal(JSON.parse(t).kinopoisk, true); assert.ok(!t.includes("secret"));
  assert.equal((await worker.fetch(new Request("https://x/v1/kp/person/1"), {})).status, 404);
  const one = await worker.fetch(new Request("https://x/v1/kp/movie/5"), { TRAILERS: store({ "kp2/movie/5": '{"kp":8}' }) });
  assert.deepEqual(await one.json(), { kp: 8 });
});

test("a new title without a rating at the API: Kinopoisk's own rating file, without the key, not counted", async () => {
  const env = { KPU_KEY: "k", TRAILERS: store() }, year = String(new Date().getFullYear());
  const tmdb = { title: "Рэй Ганн", overview: "есть", release_date: year + "-01-02", external_ids: { imdb_id: "tt1" } };
  const none = { items: [film({ ratingKinopoisk: null, ratingImdb: null, nameRu: "Рэй Ганн" })] };
  const xml = (k, i) => new Response(`<rating><kp_rating num_vote="9">${k}</kp_rating><imdb_rating num_vote="8">${i}</imdb_rating></rating>`);
  const a = await run("movie/5", env, tmdb, (u) => (u.startsWith("https://rating.") ? xml("7.449", "7.9") : none));
  assert.deepEqual(a.j, { id: 7, kp: 7.4, imdb: 7.9, name: "Рэй Ганн" });
  assert.deepEqual(a.asked[1], { url: "https://rating.kinopoisk.ru/7.xml", key: undefined });
  assert.equal(Object.entries(env.TRAILERS.data).find(([k]) => k.startsWith("used-kp/"))[1], "1");
  assert.equal(env.TRAILERS.kept["kp2/movie/5"], 7 * 86400);
  // none there either, or it does not answer: the name stays, asked again after two days
  for (const bad of [() => xml("0", "0"), () => new Response("", { status: 500 }), () => { throw new Error("down"); }]) {
    const e = { KPU_KEY: "k", TRAILERS: store() };
    assert.deepEqual((await run("movie/5", e, tmdb, (u) => (u.startsWith("https://rating.") ? bad() : none))).j, { id: 7, name: "Рэй Ганн" });
    assert.equal(e.TRAILERS.kept["kp2/movie/5"], 2 * 86400);
  }
  assert.deepEqual(liveRatings("<html>"), { kp: undefined, imdb: undefined });
});
