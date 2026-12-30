import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { handler } from "../netlify/functions/music.js";
import { requestJson } from "../src/js/api.mjs";
import { getChart, getSong, searchTracks, searchArtists, getArtist, getArtistSongs, escapeHtml, safeHttpsUrl } from "../src/js/music.mjs";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const event = (params) => ({ httpMethod: "GET", queryStringParameters: params });
const track = { kind: "song", trackId: 42, trackName: "Yellow", artistName: "Coldplay", artistId: 12, trackTimeMillis: 269208, releaseDate: "2000-06-26T07:00:00Z", primaryGenreName: "Alternative" };

test("temporary upstream failures retry, permanent failures do not", async () => {
  let calls = 0;
  globalThis.fetch = async () => ++calls === 1 ? json({}, 503) : json({ results: [] });
  assert.deepEqual(await requestJson("test", { retryDelayMs: 0 }), { results: [] });
  assert.equal(calls, 2);
  calls = 0;
  globalThis.fetch = async () => { calls++; return json({}, 403); };
  await assert.rejects(requestJson("test"), /403/);
  assert.equal(calls, 1);
});

test("API reports provider errors even when HTTP status is 200", async () => {
  globalThis.fetch = async () => json({ error: "Provider unavailable" });
  await assert.rejects(requestJson("test"), /Provider unavailable/);
});

test("proxy rejects unsupported operations, arbitrary hosts, invalid IDs and POST", async () => {
  globalThis.fetch = async () => { throw new Error("Must not reach network"); };
  for (const params of [{ action: "https://example.com" }, { action: "chart", genre: "../search" }, { action: "track", id: "abc" }, { action: "songs", q: " " }]) {
    assert.equal((await handler(event(params))).statusCode, 400);
  }
  assert.equal((await handler({ ...event({ action: "chart" }), httpMethod: "POST" })).statusCode, 405);
});

test("proxy encodes queries and bounds limits without accepting extra upstream parameters", async () => {
  globalThis.fetch = async (url) => {
    const request = new URL(url);
    assert.equal(request.origin, "https://itunes.apple.com");
    assert.equal(request.searchParams.get("term"), "R&B & rock");
    assert.equal(request.searchParams.get("limit"), "100");
    assert.equal(request.searchParams.has("callback"), false);
    return json({ results: [] });
  };
  const response = await handler(event({ action: "songs", q: "R&B & rock", limit: "10000", callback: "evil" }));
  assert.equal(response.statusCode, 200);
  assert.match(response.headers["Cache-Control"], /s-maxage/);
});

test("failed proxy responses are useful JSON and are not cached", async () => {
  globalThis.fetch = async () => json({}, 403);
  const response = await handler(event({ action: "chart" }));
  assert.equal(response.statusCode, 502);
  assert.match(JSON.parse(response.body).error, /temporarily unavailable/);
  assert.equal(response.headers["Cache-Control"], undefined);
});

test("chart parses RSS entries, shares concurrent requests, and handles an empty chart", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return json({ feed: { entry: [{ "im:name": { label: "Yellow" }, "im:artist": { label: "Coldplay", attributes: { href: "https://music.apple.com/us/artist/id12" } }, id: { attributes: { "im:id": "42" } } }] } });
  };
  const [songs] = await Promise.all([getChart(), getChart()]);
  assert.equal(calls, 1);
  assert.equal(songs[0].artistId, "12");
  assert.equal(songs[0].id, "42");
  globalThis.fetch = async () => json({ feed: { entry: { "im:artist": { attributes: { href: "https://music.apple.com/us/artist/coldplay/12?uo=2" } } } } });
  assert.equal((await getChart())[0].artistId, "12");
  globalThis.fetch = async () => json({ feed: {} });
  assert.deepEqual(await getChart("Country"), []);
  await assert.rejects(getChart("Unsupported"), /does not have/);
});

test("search, artist songs and ID lookup normalize the free catalog", async () => {
  globalThis.fetch = async () => json({ results: [{ wrapperType: "artist" }, track, track] });
  assert.equal((await searchTracks("Yellow"))[0].lengthSec, 269);
  assert.equal((await getArtistSongs(12)).length, 1);
  assert.equal((await getSong("Yellow", "Coldplay", 42)).releaseDate, "2000-06-26");
  globalThis.fetch = async () => json({ results: [{ artistId: 12, artistName: "Coldplay", primaryGenreName: "Alternative" }] });
  assert.equal((await searchArtists("Coldplay"))[0].name, "Coldplay");
  globalThis.fetch = async () => json({ results: [{ wrapperType: "artist", artistId: 12, artistName: "Coldplay" }] });
  assert.equal((await getArtist(12)).name, "Coldplay");
});

test("blocked personalization prompts cannot prevent the home charts from loading", async () => {
  const source = (await readFile(new URL("../src/js/main.js", import.meta.url), "utf8")).replace(/^import .*;\r?\n/gm, "");
  let init;
  let songs = 0;
  let artists = 0;
  runInNewContext(source, {
    document: { addEventListener: (name, callback) => { init = callback; } },
    window: { location: { pathname: "/" } },
    loadHeaderFooter: async () => {}, initSearchModal: () => {}, trackVisits: () => {},
    promptForname: () => { throw new Error("prompt() is not supported"); },
    renderTopSongs: () => { songs++; }, renderTopArtists: () => { artists++; },
  });
  await init();
  assert.equal(songs, 1);
  assert.equal(artists, 1);
});

test("old song links match the intended artist and do not show an unrelated result", async () => {
  globalThis.fetch = async () => json({ results: [track] });
  assert.equal((await getSong("Yellow", "Coldplay")).title, "Yellow");
  assert.equal(await getSong("Yellow", "Unrelated Artist"), null);
  assert.equal(escapeHtml("<img onerror=\"bad\">"), "&lt;img onerror=&quot;bad&quot;&gt;");
});

test("Netlify extensionless detail links initialize their matching page", async () => {
  const source = (await readFile(new URL("../src/js/main.js", import.meta.url), "utf8")).replace(/^import .*;\r?\n/gm, "");
  for (const [pathname, expected] of [["/genre/genre", "genre"], ["/song/song", "song"], ["/artist/artist", "artist"]]) {
    let init;
    let rendered;
    runInNewContext(source, {
      document: { addEventListener: (name, callback) => { init = callback; } },
      window: { location: { pathname } },
      loadHeaderFooter: async () => {}, initSearchModal: () => {}, trackVisits: () => {},
      promptForname: () => { throw new Error("prompt() is not supported"); },
      renderGenre: () => { rendered = "genre"; }, renderSongPage: () => { rendered = "song"; },
      initArtistPage: () => { rendered = "artist"; },
    });
    await init();
    assert.equal(rendered, expected);
  }
});

test("external provider links must use an HTTPS URL", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,evil", "http://example.com", "//example.com", "https://user:password@example.com"]) {
    assert.equal(safeHttpsUrl(value), "");
  }
  assert.equal(safeHttpsUrl("https://music.apple.com/us/song/example"), "https://music.apple.com/us/song/example");
});
