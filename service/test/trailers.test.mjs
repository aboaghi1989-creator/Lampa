// Run with: node --test service/test
import test from "node:test";
import assert from "node:assert/strict";
import { pickTrailers, longerName, searchText, trailer, trailersKnown, playable, seconds } from "../src/trailers.js";

const v = (id, title) => ({ id: { videoId: id }, snippet: { title } });

test("asks in the viewer's language", () => {
  assert.equal(searchText("Чебурашка", "2022", "ru"), "Чебурашка 2022 трейлер");
});

test("keeps the trailers, leaves out reviews, reactions, other films, phone clips", () => {
  const items = [v("a", "Чебурашка — Трейлер (2022)"), v("b", "Чебурашка: обзор трейлера"), v("c", "Реакция на трейлер Чебурашка"),
    v("d", "Холоп 2 | Трейлер"), v("e", "ЧЕБУРАШКА | Тизер-трейлер"), v("f", "Чебурашка трейлер #shorts")];
  assert.deepEqual(pickTrailers(items, "Чебурашка", "ru"), ["a", "e"]);
});

test("a film does not get a series' trailer", () => {
  const items = [v("a", "Никогда не сдавайся (1 Сезон) | Трейлер"), v("b", "Никогда не сдавайся — Русский трейлер")];
  assert.deepEqual(pickTrailers(items, "Никогда не сдавайся", "ru", "movie"), ["b"]);
});

test("a dubbed trailer first, a subtitled one last", () => {
  const items = [v("s", "Дюна 2 — трейлер (русские субтитры)"), v("p", "Дюна 2 — трейлер"), v("d", "Дюна 2 — русский трейлер (дубляж)")];
  assert.deepEqual(pickTrailers(items, "Дюна 2", "ru"), ["d", "p", "s"]);
});

test("durations", () => {
  assert.equal(seconds("PT2M31S"), 151);
  assert.equal(seconds("PT1H"), 3600);
  assert.equal(seconds("P0D"), 0);
});

test("only videos that play here: embeddable, not blocked in Ireland, not longer than 6 minutes", () => {
  const it = (id, o) => ({ id, status: { embeddable: true, privacyStatus: "public" }, contentDetails: { duration: "PT2M" }, ...o });
  const items = [it("a"), it("b", { status: { embeddable: false } }), it("c", { contentDetails: { duration: "PT2M", regionRestriction: { blocked: ["IE"] } } }),
    it("d", { contentDetails: { duration: "PT2M", regionRestriction: { allowed: ["RU"] } } }), it("e", { contentDetails: { duration: "PT45M" } }), it("f")];
  assert.deepEqual(playable(["f", "a", "b", "c", "d", "e", "x"], items), ["f", "a"]);
});

const call = (path, env) => trailer(path.split("/"), new URL("https://x/?lang=ru"), env, () => new Request("https://tmdb.invalid/"));

test("without the store it answers none and says why; answers carry CORS", async () => {
  const r = await call("movie/123", {});
  assert.deepEqual(await r.json(), { ids: [], reason: "off" });
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
});

test("only a TMDB number is accepted", async () => {
  assert.equal((await call("movie/abc", { TRAILERS: {} })).status, 404);
  assert.equal((await call("person/5", { TRAILERS: {} })).status, 404);
});

const store = (data, writes) => ({ get: async (n) => data[n] ?? null, put: async (n, val) => { if (!writes) throw new Error("no write expected"); writes[n] = val; } });

test("a title found before (here or by EMBER) is answered with no search and no key", async () => {
  assert.deepEqual(await (await call("movie/1", { TRAILERS: store({ "v2/movie/1/ru": { ids: ["mine"] } }) })).json(), { ids: ["mine"] });
  assert.deepEqual(await (await call("movie/2", { TRAILERS: store({}), EMBER_TRAILERS: store({ "v2/movie/2/ru": { ids: ["ember"] } }) })).json(), { ids: ["ember"] });
});

test("EMBER's empty answer does not stop a search here", async () => {
  const r = await call("movie/3", { TRAILERS: store({}), EMBER_TRAILERS: store({ "v2/movie/3/ru": { ids: [] } }) });
  assert.deepEqual(await r.json(), { ids: [], reason: "off" }); // no YT_KEY here: off, not "none found"
});

test("a row asks once, gets only what is known", async () => {
  const env = { TRAILERS: store({ "v2/movie/1/ru": { ids: ["a"] } }), EMBER_TRAILERS: store({ "v2/tv/2/ru": { ids: ["b"] } }) };
  const r = await trailersKnown(new URL("https://x/v1/trailers?lang=ru&t=movie:1,tv:2,movie:9,bad:1"), env);
  assert.deepEqual(await r.json(), { "movie:1": ["a"], "tv:2": ["b"] });
});

test("search, check and keep: only playable trailers are kept, the day's count goes up", async () => {
  const writes = {};
  const env = { TRAILERS: store({}, writes), YT_KEY: "k" };
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => {
    const s = String(u.url ?? u);
    if (s.includes("tmdb.invalid")) return new Response(JSON.stringify({ title: "Брат 2", release_date: "2000-05-11" }));
    if (s.includes("/search")) return new Response(JSON.stringify({ items: [v("a", "Брат 2 трейлер"), v("b", "Брат 2 — трейлер HD"), v("c", "Брат 2 обзор")] }));
    if (s.includes("/videos")) return new Response(JSON.stringify({ items: [{ id: "b", status: { embeddable: true }, contentDetails: { duration: "PT1M50S" } }] }));
    throw new Error("unexpected " + s);
  };
  try {
    const r = await call("movie/7", env);
    assert.deepEqual(await r.json(), { ids: ["b"] });
    assert.deepEqual(JSON.parse(writes["v2/movie/7/ru"]).ids, ["b"]);
    assert.ok(Object.keys(writes).some((k) => k.startsWith("used/")));
  } finally { globalThis.fetch = real; }
});

test("a title that runs on into a longer name is another video (13 Dec: \"Amazing Night\" got a game's fan teaser)", () => {
  const items = [v("x", "The Amazing Night of Funkin Teaser"), v("a", "Amazing Night | Official Trailer"), v("b", "AMAZING NIGHT Trailer (2024)"),
    v("c", "Amazing Night - Teaser"), v("d", "Amazing Night 2024 Official Teaser")];
  assert.deepEqual(pickTrailers(items, "Amazing Night", "en", "tv"), ["a", "b", "c", "d"]);
  assert.equal(longerName("Dune: Part Two | Official Trailer 3", "Dune: Part Two"), false);
  assert.equal(longerName("Дюна 2 — русский трейлер (дубляж)", "Дюна 2"), false);
  assert.equal(longerName("Мастер и Маргарита фильм трейлер", "Мастер и Маргарита"), false);
  assert.equal(longerName("Чебурашка официальный трейлер", "Чебурашка"), false);
  assert.equal(longerName("Холоп 2 трейлер", "Холоп"), false);
  assert.equal(longerName("Ёлки последние трейлер", "Ёлки"), true);
});
