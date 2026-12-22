import { genres } from "./music.mjs";
import { renderTopSongs } from "./top-songs.mjs";
import { renderTopArtists } from "./top-artists.mjs";

export async function renderGenre() {
  const genre = new URLSearchParams(window.location.search).get("category")?.trim();
  if (!genre) return;
  const title = document.getElementById("top-title");
  if (title) title.textContent = `${genre === "Broadway" ? "Soundtrack" : genre} Songs & Chart Artists`;
  await Promise.all([renderTopSongs(genre), renderTopArtists(genre)]);
}

export function loadGenres() {
  const dropdown = document.getElementById("genreSelect");
  if (!dropdown) return;
  Object.keys(genres).sort((a, b) => a.localeCompare(b)).forEach((genre) => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    dropdown.appendChild(option);
  });
  dropdown.addEventListener("change", (event) => {
    if (event.target.value) window.location.href = `/genre/genre.html?category=${encodeURIComponent(event.target.value)}`;
  });
}
