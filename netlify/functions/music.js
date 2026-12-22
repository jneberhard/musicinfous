import { requestJson } from "../../src/js/api.mjs";

// A fixed upstream and an allowlist of operations keep this from becoming an
// open proxy. The same handler is used by Vite and Netlify.
export async function handler(event) {
  const headers = { "Content-Type": "application/json; charset=utf-8" };
  const reply = (statusCode, data) => ({ statusCode, headers, body: JSON.stringify(data) });
  if (event.httpMethod !== "GET") return reply(405, { error: "Use GET for music requests." });

  const params = event.queryStringParameters || {};
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 30));
  const query = params.q?.trim().slice(0, 200);
  const id = params.id;
  let url;
  if (params.action === "chart") {
    if (params.genre && !/^\d{1,5}$/.test(params.genre)) return reply(400, { error: "Invalid genre." });
    url = `https://itunes.apple.com/us/rss/topsongs/limit=${limit}${params.genre ? `/genre=${params.genre}` : ""}/json`;
  } else if (["songs", "artists"].includes(params.action)) {
    if (!query) return reply(400, { error: "Enter a search term." });
    const search = new URLSearchParams({ term: query, country: "us", media: "music", entity: params.action === "songs" ? "song" : "musicArtist", limit: String(limit) });
    url = `https://itunes.apple.com/search?${search}`;
  } else if (["track", "artist", "artistSongs"].includes(params.action)) {
    if (!/^\d{1,20}$/.test(id || "")) return reply(400, { error: "Invalid music ID." });
    const lookup = new URLSearchParams({ id, country: "us" });
    if (params.action === "artistSongs") {
      lookup.set("entity", "song");
      lookup.set("sort", "popular");
      lookup.set("limit", String(limit));
    }
    url = `https://itunes.apple.com/lookup?${lookup}`;
  } else {
    return reply(400, { error: "Unknown music request." });
  }

  try {
    const data = await requestJson(url, { retries: 1, timeoutMs: 8000 });
    headers["Cache-Control"] = "public, max-age=60, s-maxage=300";
    return reply(200, data);
  } catch {
    return reply(502, { error: "Music data is temporarily unavailable. Please try again shortly." });
  }
}
