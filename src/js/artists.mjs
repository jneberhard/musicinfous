import { searchArtists, artistLink, escapeHtml } from "./music.mjs";

export async function renderArtistsPage(query, container) {
  container.textContent = "Searching for artists...";
  try {
    const artists = await searchArtists(query);
    container.innerHTML = artists.length ? artists.map((artist) => `
      <a href="${escapeHtml(artistLink(artist))}" class="artist-card"><div class="artist-info">
        <h3>${escapeHtml(artist.name)}</h3><p>${escapeHtml(artist.genre)}</p></div></a>`).join("") : "<p>No artists found.</p>";
  } catch {
    container.textContent = "Unable to search artists. Please try again shortly.";
  }
}
