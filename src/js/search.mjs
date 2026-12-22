import { updateLastSongSearch, updateLastArtistSearch } from "./user.mjs";


export function initSearchModal() {
  const searchSongsBtn = document.getElementById("search-songs-btn");
  const searchArtistsBtn = document.getElementById("search-artists-btn");
  const modal = document.getElementById("search-modal");
  const modalTitle = modal?.querySelector("h2");
  const closeBtn = modal?.querySelector(".close-btn");
  const searchInput = document.getElementById("search-input");
  const searchSubmit = document.getElementById("search-submit");
  const searchResults = document.getElementById("search-results");

  let currentSearchType = ""; // "songs" or "artists"

  if (!modal || !searchInput || !searchSubmit || !searchResults) return;

  // --- Modal open/close ---
  const openModal = (title, type) => {
    modal.style.display = "flex";
    modalTitle.textContent = title;
    currentSearchType = type;
    searchInput.value = "";
    searchResults.innerHTML = "";
  };

  if (searchSongsBtn) {
    searchSongsBtn.addEventListener("click", () => openModal("Search Songs", "songs"));
  }
  if (searchArtistsBtn) {
    searchArtistsBtn.addEventListener("click", () => openModal("Search Artists", "artists"));
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => (modal.style.display = "none"));
  }

  window.addEventListener("click", (event) => {
    if (event.target === modal) modal.style.display = "none";
  });

  searchSubmit.addEventListener("click", async () => {
    const query = searchInput.value.trim();
    if (!query) return;

    const encodedQuery = encodeURIComponent(query);

    if (currentSearchType === "artists") {
      updateLastArtistSearch(query);
      window.location.href = `/artist/artists.html?query=${encodedQuery}`;
    }
    else if (currentSearchType === "songs") {
      updateLastSongSearch(query);
      window.location.href = `/song/songs.html?query=${encodedQuery}`;
    }
    else {
      searchResults.innerHTML = "<p>Please select Songs or Artists first.</p>";
    }
  });
  //return key to search also
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      searchSubmit.click();
    }
  });
}
