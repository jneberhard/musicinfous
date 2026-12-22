import { getSong, escapeHtml } from "./music.mjs";

export async function loadSongData(title, artist, id) {
  if (!title || !artist) return null;
  return getSong(title, artist, id);
}

function formatLength(seconds) {
  return seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "Unknown";
}

export async function renderSongPage() {
  const params = new URLSearchParams(window.location.search);
  const title = params.get("title");
  const artist = params.get("artist");
  const container = document.getElementById("song-info");
  if (!container) return;
  if (!title || !artist) {
    container.textContent = "No song selected.";
    return;
  }
  container.textContent = "Loading song info...";
  try {
    const song = await loadSongData(title, artist, params.get("id"));
    if (!song) {
      container.textContent = "Song information not found. Try searching by song.";
      return;
    }
    const query = encodeURIComponent(`${song.artist} ${song.title}`);
    container.innerHTML = `<div class="song-details-container"><div class="song-text">
      <h2>${escapeHtml(song.title)}</h2>
      <p><strong>Artist:</strong> ${escapeHtml(song.artist)}</p>
      <p><strong>Album:</strong> ${escapeHtml(song.album)}</p>
      <p><strong>Length:</strong> ${formatLength(song.lengthSec)}</p>
      <p><strong>Catalog Release Date:</strong> ${escapeHtml(song.releaseDate)}</p>
      <p><strong>Genre:</strong> ${escapeHtml(song.genres.join(", ") || "Unknown")}</p>
      <p>Release dates describe this catalog edition and may differ from the original release.</p>
      <p>${song.url ? `<a href="${escapeHtml(song.url)}" target="_blank" rel="noopener" class="listen-link">View on Apple Music / iTunes</a>` : ""}
      <a href="https://www.youtube.com/results?search_query=${query}" target="_blank" rel="noopener" class="listen-link">Listen on YouTube</a>
      <a href="https://genius.com/search?q=${query}" target="_blank" rel="noopener" class="listen-link">View Lyrics on Genius</a>
      <a href="https://en.wikipedia.org/wiki/Special:Search?search=${query}" target="_blank" rel="noopener" class="listen-link">Get info on Wikipedia</a></p>
      </div>${song.image ? `<div class="song-cover"><img src="${escapeHtml(song.image)}" alt="Album cover for ${escapeHtml(song.title)}" class="album-art" /></div>` : ""}</div>`;
  } catch {
    container.textContent = "Unable to load song information. Please try again shortly.";
  }
}
