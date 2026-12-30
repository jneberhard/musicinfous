import { requestJson } from "./api.mjs";

export const genres = {
  Alternative: 20, Blues: 2, Broadway: 16, Classical: 5, Country: 6,
  Dance: 17, Electronic: 7, "Hip Hop": 18, Jazz: 11, Latin: 12,
  "New Age": 13, Pop: 14, "R&B": 15, Reggae: 24, Rock: 21,
  Soundtrack: 16, World: 19,
};

const pending = new Map();
function musicRequest(action, params = {}) {
  const url = `/api/music?${new URLSearchParams({ action, ...params })}`;
  if (!pending.has(url)) {
    const request = requestJson(url, { retries: 1, timeoutMs: 22000 });
    pending.set(url, request);
    // Share in-flight requests (e.g. both home charts), but allow later retries.
    request.finally(() => pending.delete(url)).catch(() => {});
  }
  return pending.get(url);
}

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]);
}

export function songLink(song) {
  return `/song/song.html?${new URLSearchParams({ title: song.title, artist: song.artist, ...(song.id ? { id: song.id } : {}) })}`;
}

export function artistLink(artist) {
  return `/artist/artist.html?${new URLSearchParams({ name: artist.name, ...(artist.id ? { id: artist.id } : {}) })}`;
}

function normalizeTrack(track) {
  return {
    id: track.trackId, title: track.trackName, artist: track.artistName,
    artistId: track.artistId, album: track.collectionName || "Unknown",
    image: safeHttpsUrl(track.artworkUrl100), url: safeHttpsUrl(track.trackViewUrl),
    lengthSec: track.trackTimeMillis ? Math.floor(track.trackTimeMillis / 1000) : null,
    releaseDate: track.releaseDate?.slice(0, 10) || "Unknown",
    genres: track.primaryGenreName ? [track.primaryGenreName] : [],
  };
}

export async function getChart(genre = null, limit = 100) {
  const genreId = genre ? genres[genre] : null;
  if (genre && !genreId) throw new Error("This genre does not have an iTunes chart.");
  const data = await musicRequest("chart", { limit, ...(genreId ? { genre: genreId } : {}) });
  const entries = data.feed?.entry || [];
  return (Array.isArray(entries) ? entries : [entries]).map((entry) => ({
    id: entry.id?.attributes?.["im:id"], title: entry["im:name"]?.label || "Unknown",
    artist: entry["im:artist"]?.label || "Unknown",
    artistId: entry["im:artist"]?.attributes?.href?.match(/\/(?:id)?(\d+)(?:[/?]|$)/)?.[1],
    image: safeHttpsUrl(entry["im:image"]?.at(-1)?.label),
    url: safeHttpsUrl(entry.id?.label),
  }));
}

export async function searchTracks(query) {
  const data = await musicRequest("songs", { q: query, limit: 50 });
  return (data.results || []).filter((track) => track.kind === "song").map(normalizeTrack);
}

export async function searchArtists(query) {
  const data = await musicRequest("artists", { q: query, limit: 40 });
  return (data.results || []).map((artist) => ({
    id: artist.artistId, name: artist.artistName,
    genre: artist.primaryGenreName || "", url: safeHttpsUrl(artist.artistLinkUrl),
  }));
}

export async function getArtistSongs(id) {
  const data = await musicRequest("artistSongs", { id, limit: 30 });
  const seen = new Set();
  return (data.results || []).filter((track) => {
    if (track.kind !== "song") return false;
    const key = `${track.trackName}|${track.artistId}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(normalizeTrack);
}

export async function getArtist(id) {
  const data = await musicRequest("artist", { id });
  const artist = data.results?.find((item) => item.wrapperType === "artist");
  return artist ? { id: artist.artistId, name: artist.artistName, genre: artist.primaryGenreName || "", url: safeHttpsUrl(artist.artistLinkUrl) } : null;
}

export async function getSong(title, artist, id) {
  if (id) {
    const data = await musicRequest("track", { id });
    const track = data.results?.find((item) => item.kind === "song");
    if (track) return normalizeTrack(track);
  }
  const results = await searchTracks(`${title} ${artist}`);
  const normalize = (value) => value.toLocaleLowerCase().trim();
  return results.find((song) => normalize(song.title) === normalize(title) && normalize(song.artist) === normalize(artist))
    || results.find((song) => normalize(song.artist) === normalize(artist) && normalize(song.title).includes(normalize(title)))
    || null;
}


// HTML escaping alone does not prevent javascript: links.
export function safeHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}
