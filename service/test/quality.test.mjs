// Run with: node --test service/test/*.mjs   (no network; the names are real ones, 19 Dec 2026)
import test from "node:test";
import assert from "node:assert/strict";
import { labels, quality } from "../src/quality.js";

const v = (Title, q, o = {}) => ({ Title, info: { quality: q, videotype: "sdr", name: "Дюна", originalname: "Dune", relased: 2021, ...o.info }, ffprobe: o.ch ? [{ codec_type: "audio", channels: o.ch }] : undefined });
const of = (rows, kind = "movie", year = "2021") => labels(rows, ["Дюна", "Dune"], year, kind);

test("only in cinemas: TS, also when one false WEB-DL is among the cinema copies", () => {
  const cams = ["Дюна (2021) TSRip [H.264] [AD]", "Дюна (2021) TeleSynch", "Дюна (2021) TeleCine", "Дюна (2021) (ПМ) [Telecine] [1080p]"].map((t) => v(t, 1080));
  assert.deepEqual(of(cams), ["TS"]);
  assert.deepEqual(of([...cams, v("Дюна (2021) WEB-DL 2160p", 2160)]), ["TS"]);
  assert.deepEqual(of([...cams, v("Дюна (2021) WEB-DL 1080p", 1080), v("Dune 2021 1080p WEB H264", 1080)]), ["HD"]);
});

test("the best size several versions have, with that size's own picture and sound", () => {
  assert.deepEqual(of([v("Дюна UHD BDRemux 2160p, HDR10+, Dolby Vision, Atmos", 2160), v("Dune 2160p WEB-DL DV Atmos", 2160), v("Дюна BDRip 1080p", 1080, { ch: 8 })]), ["4K", "DV", "ATMOS"]);
  assert.deepEqual(of([v("Дюна WEB-DL 2160p HDR", 2160, { ch: 6 }), v("Dune 2160p WEB-DL", 2160, { ch: 6, info: { videotype: "hdr" } })]), ["4K", "HDR", "5.1"]);
  assert.deepEqual(of([v("Дюна WEB-DL 1080p | Dolby Vision TV", 1080), v("Дюна WEB-DL 1080p | HDR | Dolby Vision P8", 1080), v("Дюна WEB-DL 1080p", 1080)]), ["HD", "DV"]);
});

test("HDRip is not HDR, a blown-up picture is not 4K, one odd name among many does not count", () => {
  assert.deepEqual(of([v("Дюна HDRip 1080p", 1080), v("Dune HDRip 720p", 720)]), ["HD"]);
  assert.deepEqual(of([v("Дюна BDRip 2160p AI Upscale", 2160), v("Дюна BDRip 2160p [апскейл]", 2160), v("Дюна BDRip 1080p", 1080)]), ["HD"]);
  assert.deepEqual(of([v("Дюна BDRip 2160p", 2160), ...Array(20).fill(v("Дюна BDRip 1080p", 1080))]), ["HD"]);
});

test("another film of that name, another year, small pictures only: no label", () => {
  assert.deepEqual(of([v("Дюна BDRip 2160p", 2160, { info: { relased: 1984 } }), v("Дюна: Часть вторая 2160p WEB-DL", 2160, { info: { name: "Дюна: Часть вторая", originalname: "Dune: Part Two" } })]), []);
  assert.deepEqual(of([v("Дюна WEB-DLRip", 480)]), []);
  assert.deepEqual(of(null), []);
});

test("a series: later seasons count, the brackets after its name do not matter", () => {
  const s = (t, y) => v(t, 2160, { info: { name: "Король Талсы", originalname: "Tulsa King [03x01-06 из 09]", relased: y } });
  assert.deepEqual(labels([s("Tulsa King WEB-DL 2160p", 2025), s("Tulsa King WEB-DL 2160p", 2024)], ["Король Талсы", "Tulsa King"], "2022", "tv"), ["4K"]);
});

const store = (data = {}) => ({ data, ttl: {}, get: async (n, as) => (data[n] == null ? null : as === "json" ? JSON.parse(data[n]) : data[n]), put: async function (n, val, o) { data[n] = val; this.ttl[n] = o?.expirationTtl; } });
async function run(env, tmdb, index) {
  const was = globalThis.fetch; let asked = 0;
  globalThis.fetch = async (r) => { const u = String(r.url ?? r); if (u.startsWith("https://tmdb.invalid/")) return new Response(JSON.stringify(tmdb)); asked++; return index(u); };
  try { const r = await quality(["movie", "5"], env, (p, q) => new Request("https://tmdb.invalid/" + p + q)); return { j: await r.json(), asked }; } finally { globalThis.fetch = was; }
}
test("asked once and kept: half a day for a new film, a month for an old one; a failure is not kept", async () => {
  const rows = () => new Response(JSON.stringify({ Results: [v("Дюна WEB-DL 1080p", 1080), v("Dune BDRip 1080p", 1080)] }));
  const old = { title: "Дюна", original_title: "Dune", release_date: "2021-09-15" }, env = { TRAILERS: store() };
  assert.deepEqual(await run(env, old, rows), { j: { l: ["HD"] }, asked: 1 });
  assert.deepEqual(await run(env, old, rows), { j: { l: ["HD"] }, asked: 0 });
  assert.equal(env.TRAILERS.ttl["q1/movie/5"], 30 * 86400);
  const e2 = { TRAILERS: store() };
  await run(e2, { ...old, release_date: new Date(Date.now() - 864e5).toISOString().slice(0, 10) }, rows);
  assert.equal(e2.TRAILERS.ttl["q1/movie/5"], 43200);
  const e3 = { TRAILERS: store() };
  assert.deepEqual((await run(e3, old, () => new Response("", { status: 503 }))).j, { reason: "later" });
  assert.equal(e3.TRAILERS.data["q1/movie/5"], undefined);
});
