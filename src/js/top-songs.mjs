import { getChart, songLink, escapeHtml } from "./music.mjs";

export async function loadTopSongs(genre = null) {
  return (await getChart(genre)).slice(0, 30);
}

export async function renderTopSongs(genre = null) {
  const container = document.querySelector(".top-songs ul");
  if (!container) return;
  container.innerHTML = "<li>Loading songs...</li>";
  try {
    const songs = await loadTopSongs(genre);
    container.innerHTML = songs.length ? songs.map((song, index) => `
      <li class="list-item"><span class="song-rank">${index + 1}.</span>
        <a href="${escapeHtml(songLink(song))}" class="song-link"><span class="song-title">${escapeHtml(song.title)}</span></a>
        <span class="song-artist"> — ${escapeHtml(song.artist)}</span></li>`).join("") : "<li>No chart songs available.</li>";
  } catch {
    container.innerHTML = "<li>Unable to load songs. Please try again shortly.</li>";
  }
}
