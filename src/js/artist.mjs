import { searchArtists, getArtist, getArtistSongs, songLink, escapeHtml } from "./music.mjs";

export async function initArtistPage() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get("name");
  const container = document.getElementById("artist-page-container");
  if (!name || !container) return;
  container.textContent = "Loading artist info...";
  try {
    const artist = params.get("id") ? await getArtist(params.get("id"))
      : (await searchArtists(name)).find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (!artist) {
      container.textContent = "Artist not found.";
      return;
    }
    const songs = await getArtistSongs(artist.id);
    container.innerHTML = `<div class="artist-center"><h2>${escapeHtml(artist.name)}</h2>
      <p>${escapeHtml(artist.genre)}</p>
      ${artist.url ? `<p><a href="${escapeHtml(artist.url)}" target="_blank" rel="noopener">View on Apple Music / iTunes</a></p>` : ""}
      <h3>Popular Songs on iTunes</h3>
      <ul id="artist-songs-list">${songs.length ? songs.map((song, index) => `
        <li class="list-item"><span class="track-number">${index + 1}.</span>
        <a href="${escapeHtml(songLink(song))}">${escapeHtml(song.title)}</a></li>`).join("") : "<li>No songs available.</li>"}</ul></div>`;
  } catch {
    container.textContent = "Unable to load artist information. Please try again shortly.";
  }
}
