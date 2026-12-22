import { getChart, artistLink, escapeHtml } from "./music.mjs";

// This list follows artists' first appearances in the iTunes song chart.
export async function loadTopArtists(genre = null) {
  const songs = await getChart(genre);
  const seen = new Set();
  return songs.filter((song) => {
    const key = song.artistId || song.artist.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 30).map((song) => ({ id: song.artistId, name: song.artist }));
}

export async function renderTopArtists(genre = null) {
  const container = document.querySelector(".top-artists ul");
  if (!container) return;
  container.innerHTML = "<li>Loading artists...</li>";
  try {
    const artists = await loadTopArtists(genre);
    container.innerHTML = artists.length ? artists.map((artist, index) => `
      <li class="list-item"><span class="artist-rank">${index + 1}.</span>
        <a href="${escapeHtml(artistLink(artist))}">${escapeHtml(artist.name)}</a></li>`).join("") : "<li>No chart artists available.</li>";
  } catch {
    container.innerHTML = "<li>Unable to load artists. Please try again shortly.</li>";
  }
}
