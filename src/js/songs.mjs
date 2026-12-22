import { searchTracks, songLink, escapeHtml } from "./music.mjs";

export async function renderSongResults(query, container) {
  container.textContent = "Searching for songs...";
  try {
    const songs = await searchTracks(query);
    const seen = new Set();
    const unique = songs.filter((song) => {
      const key = `${song.title}|${song.artist}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    container.innerHTML = unique.length ? unique.map((song) => `
      <a href="${escapeHtml(songLink(song))}" class="song-card">
        ${song.image ? `<img src="${escapeHtml(song.image)}" alt="${escapeHtml(song.title)} album art" />` : ""}
        <div class="song-info"><div class="song-title">${escapeHtml(song.title)}</div>
        <div class="song-artist">${escapeHtml(song.artist)}</div></div></a>`).join("") : "<p>No songs found.</p>";
  } catch {
    container.textContent = "Unable to search songs. Please try again shortly.";
  }
}
