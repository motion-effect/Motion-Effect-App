
/* =====================================================
   MOTION EFFECT — ME MUSIC ENGINE
   Compatible with existing app.html
===================================================== */

(() => {
  "use strict";

  if (window.__ME_MUSIC_ENGINE__) return;
  window.__ME_MUSIC_ENGINE__ = true;

  const root = document.getElementById("spotify");
  if (!root) {
    console.error("[ME Music] Spotify section not found.");
    return;
  }

  const $ = id => document.getElementById(id);

  const API = "https://api.freetouse.com/v3";

  const state = {
    tracks: [],
    trending: [],
    popular: [],
    favorites: JSON.parse(localStorage.getItem("me_music_favorites") || "[]"),
    playlists: JSON.parse(localStorage.getItem("me_music_playlists") || "[]"),
    local: [],
    currentTab: "discover",
    searchResults: [],
    busy: false
  };

  const save = () => {
    localStorage.setItem("me_music_favorites", JSON.stringify(state.favorites));
    localStorage.setItem("me_music_playlists", JSON.stringify(state.playlists));
  };

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

  const toast = message => {
    const el = $("musicToast");
    if (!el) return;

    el.textContent = message;
    el.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2300);
  };

  const getList = data => {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return [];

    return (
      data.tracks ||
      data.results ||
      data.data ||
      data.items ||
      data.songs ||
      []
    );
  };

  function normalize(track, index) {
    const title =
      track.title ||
      track.name ||
      track.track_name ||
      track.song ||
      "Unknown track";

    const artist =
      track.artist ||
      track.artist_name ||
      track.author ||
      track.uploader ||
      "Unknown artist";

    const cover =
      track.thumbnail ||
      track.cover ||
      track.image ||
      track.artwork ||
      track.album_art ||
      "";

    const audio =
      track.audio_url ||
      track.download_url ||
      track.stream_url ||
      track.url ||
      track.audio ||
      track.preview_url ||
      "";

    return {
      id: String(track.id || track.track_id || `${title}-${index}`),
      title,
      artist,
      cover,
      audio,
      duration: track.duration || 0,
      original: track
    };
  }

  async function request(path) {
    const response = await fetch(API + path);

    if (!response.ok) {
      throw new Error("Music API error: " + response.status);
    }

    return response.json();
  }

  function loading(id, message = "Memuat musik...") {
    const el = $(id);
    if (el) el.innerHTML = `<div class="mm-loading">${esc(message)}</div>`;
  }

  function empty(id, message) {
    const el = $(id);
    if (el) el.innerHTML = `<div class="mm-empty">${esc(message)}</div>`;
  }

  function cover(track) {
    if (track.cover) {
      return `<img src="${esc(track.cover)}" alt="" loading="lazy"
        onerror="this.parentElement.innerHTML='<div class=&quot;mm-cover-placeholder&quot;>♪</div>'">`;
    }

    return `<div class="mm-cover-placeholder">♪</div>`;
  }

  function card(track) {
    return `
      <article class="mm-card" data-play="${esc(track.id)}">
        <div class="mm-cover">${cover(track)}</div>
        <strong>${esc(track.title)}</strong>
        <small>${esc(track.artist)}</small>
      </article>
    `;
  }

  function trackRow(track) {
    const favorite = state.favorites.some(item => item.id === track.id);

    return `
      <article class="mm-track">
        <div class="mm-track-cover">
          ${track.cover
            ? `<img src="${esc(track.cover)}" alt="" loading="lazy">`
            : `<div class="mm-cover-placeholder">♪</div>`
          }
        </div>

        <div class="mm-track-info">
          <strong>${esc(track.title)}</strong>
          <small>${esc(track.artist)}</small>
        </div>

        <div class="mm-track-actions">
          <button class="mm-fav ${favorite ? "active" : ""}"
            data-fav="${esc(track.id)}" aria-label="Favorite">
            ${favorite ? "♥" : "♡"}
          </button>

          <button class="mm-play"
            data-play="${esc(track.id)}" aria-label="Play">
            ▶
          </button>
        </div>
      </article>
    `;
  }

  function renderCards(id, tracks) {
    const el = $(id);
    if (!el) return;

    if (!tracks.length) {
      empty(id, "Belum ada musik yang tersedia.");
      return;
    }

    el.innerHTML = tracks.map(card).join("");
  }

  function renderTracks(id, tracks) {
    const el = $(id);
    if (!el) return;

    if (!tracks.length) {
      empty(id, "Belum ada lagu untuk ditampilkan.");
      return;
    }

    el.innerHTML = tracks.map(trackRow).join("");
  }

  function findTrack(id) {
    return [
      ...state.tracks,
      ...state.trending,
      ...state.popular,
      ...state.searchResults,
      ...state.local
    ].find(track => track.id === id);
  }

  function playTrack(track) {
    if (!track) return;

    if (track.localBlob && window.MEMusicV2?.playBlob) {
      window.MEMusicV2.playBlob(track.localBlob, track.title);
      toast("Memutar " + track.title);
      return;
    }

    if (!track.audio) {
      toast("Audio URL tidak tersedia untuk lagu ini.");
      return;
    }

    // Gunakan player lama jika mendukung URL.
    if (window.MEMusicV2?.playUrl) {
      window.MEMusicV2.playUrl(track.audio, track.title);
      return;
    }

    // Fallback: audio player browser.
    let audio = document.getElementById("meMusicFallbackAudio");

    if (!audio) {
      audio = document.createElement("audio");
      audio.id = "meMusicFallbackAudio";
      audio.controls = true;
      audio.style.cssText =
        "position:fixed;bottom:12px;left:12px;width:min(330px,90vw);z-index:99999";
      document.body.appendChild(audio);
    }

    audio.src = track.audio;
    audio.play().then(() => {
      toast("Memutar " + track.title);
    }).catch(() => {
      toast("Audio tidak bisa diputar. Coba lagu lain.");
    });
  }

  function toggleFavorite(id) {
    const track = findTrack(id);
    if (!track) return;

    const exists = state.favorites.some(item => item.id === id);

    if (exists) {
      state.favorites = state.favorites.filter(item => item.id !== id);
      toast("Dihapus dari favorit.");
    } else {
      state.favorites.push({
        id: track.id,
        title: track.title,
        artist: track.artist,
        cover: track.cover,
        audio: track.audio
      });
      toast("Ditambahkan ke favorit.");
    }

    save();
    renderTracks("musicPopularList", state.popular.slice(0, 6));
    renderTracks("musicFavoriteList", state.favorites);
  }

  async function loadDiscover() {
    loading("musicNewGrid");
    loading("musicPopularList");

    try {
      const result = await request("/music/tracks/all?limit=30&offset=0&order=created_at&sort=desc");
      state.tracks = getList(result).map(normalize);

      renderCards("musicNewGrid", state.tracks.slice(0, 8));
      state.popular = state.tracks.slice(0, 15);
      renderTracks("musicPopularList", state.popular.slice(0, 6));
    } catch (error) {
      console.error("[ME Music]", error);
      empty("musicNewGrid", "Musik gagal dimuat. Periksa koneksi atau API.");
      empty("musicPopularList", "Tidak dapat memuat daftar lagu.");
    }
  }

  async function loadTrending() {
    if (state.trending.length) {
      renderTracks("musicTrendingList", state.trending);
      return;
    }

    loading("musicTrendingList");

    try {
      const result = await request("/music/tracks/all?limit=30&offset=0&order=plays&sort=desc");
      state.trending = getList(result).map(normalize);
      renderTracks("musicTrendingList", state.trending);
    } catch (error) {
      console.error(error);
      empty("musicTrendingList", "Trending tidak tersedia saat ini.");
    }
  }

  async function loadPopular() {
    if (state.popular.length) {
      renderTracks("musicPopularFullList", state.popular);
      return;
    }

    loading("musicPopularFullList");

    try {
      const result = await request("/music/tracks/all?limit=30&offset=0&order=plays&sort=desc");
      state.popular = getList(result).map(normalize);
      renderTracks("musicPopularFullList", state.popular);
    } catch (error) {
      console.error(error);
      empty("musicPopularFullList", "Popular music tidak tersedia.");
    }
  }

  async function searchMusic(query) {
    query = query.trim();
    if (!query) return toast("Masukkan nama lagu atau artis.");

    $("musicSearchTitle").textContent = `Hasil: ${query}`;
    $("musicSearchSubtitle").textContent = "Mencari musik...";
    switchTab("search");
    loading("musicSearchResults");

    try {
      const result = await request(
        "/music/tracks/search?query=" +
        encodeURIComponent(query) +
        "&limit=40&offset=0"
      );

      state.searchResults = getList(result).map(normalize);

      $("musicSearchSubtitle").textContent =
        `${state.searchResults.length} hasil ditemukan`;

      renderTracks("musicSearchResults", state.searchResults);
    } catch (error) {
      console.error(error);
      $("musicSearchSubtitle").textContent = "Pencarian gagal.";
      empty("musicSearchResults", "Gagal mencari musik. Coba lagi nanti.");
    }
  }

  function switchTab(tab) {
    state.currentTab = tab;

    root.querySelectorAll("[data-music-tab]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.musicTab === tab
      );
    });

    root.querySelectorAll(".mm-view").forEach(view => {
      view.classList.remove("active");
    });

    const target = {
      discover: "musicDiscoverView",
      trending: "musicTrendingView",
      popular: "musicPopularView",
      playlists: "musicPlaylistsView",
      local: "musicLocalView",
      search: "musicSearchView"
    }[tab];

    $(target)?.classList.add("active");

    if (tab === "trending") loadTrending();
    if (tab === "popular") loadPopular();
    if (tab === "playlists") renderLibrary();
    if (tab === "local") renderTracks("musicLocalList", state.local);
  }

  function renderLibrary() {
    renderTracks("musicFavoriteList", state.favorites);

    const grid = $("musicPlaylistGrid");
    if (!grid) return;

    if (!state.playlists.length) {
      grid.innerHTML = `<div class="mm-empty">Belum ada playlist. Buat playlist pertamamu!</div>`;
      return;
    }

    grid.innerHTML = state.playlists.map((playlist, index) => `
      <article class="mm-card" data-playlist="${index}">
        <div class="mm-cover">
          <div class="mm-cover-placeholder">♫</div>
        </div>
        <strong>${esc(playlist.name)}</strong>
        <small>${playlist.tracks.length} lagu</small>
      </article>
    `).join("");
  }

  function createPlaylist() {
    const name = prompt("Nama playlist baru:");
    if (!name || !name.trim()) return;

    state.playlists.push({
      id: Date.now().toString(),
      name: name.trim(),
      tracks: []
    });

    save();
    renderLibrary();
    toast("Playlist berhasil dibuat.");
  }

  function addToPlaylist(track) {
    if (!state.playlists.length) {
      toast("Buat playlist terlebih dahulu.");
      return;
    }

    const names = state.playlists.map((p, i) => `${i + 1}. ${p.name}`).join("\n");
    const choice = Number(prompt("Pilih playlist:\n" + names));

    if (!Number.isInteger(choice) || !state.playlists[choice - 1]) return;

    state.playlists[choice - 1].tracks.push({
      id: track.id,
      title: track.title,
      artist: track.artist,
      cover: track.cover,
      audio: track.audio
    });

    save();
    toast("Lagu ditambahkan ke playlist.");
  }

  function renderPlaylist(index) {
    const playlist = state.playlists[index];
    if (!playlist) return;

    $("musicSearchTitle").textContent = playlist.name;
    $("musicSearchSubtitle").textContent = "Playlist kamu";
    switchTab("search");
    renderTracks("musicSearchResults", playlist.tracks);
  }

  function importLocal(files) {
    [...files].forEach(file => {
      if (!file.type.startsWith("audio/")) return;

      const track = {
        id: "local-" + Date.now() + "-" + Math.random().toString(16).slice(2),
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: "Local audio",
        cover: "",
        audio: "",
        localBlob: file
      };

      state.local.push(track);
    });

    renderTracks("musicLocalList", state.local);
    toast(`${files.length} file diproses.`);
  }

  // EVENTS

  root.addEventListener("click", event => {
    const tab = event.target.closest("[data-music-tab]");
    if (tab) {
      switchTab(tab.dataset.musicTab);
      return;
    }

    const jump = event.target.closest("[data-jump]");
    if (jump) {
      switchTab(jump.dataset.jump);
      return;
    }

    const mood = event.target.closest("[data-mood]");
    if (mood) {
      searchMusic(mood.dataset.mood);
      return;
    }

    const favorite = event.target.closest("[data-fav]");
    if (favorite) {
      toggleFavorite(favorite.dataset.fav);
      return;
    }

    const play = event.target.closest("[data-play]");
    if (play) {
      playTrack(findTrack(play.dataset.play));
      return;
    }

    const playlist = event.target.closest("[data-playlist]");
    if (playlist) {
      renderPlaylist(Number(playlist.dataset.playlist));
    }
  });

  $("musicSearchBtn")?.addEventListener("click", () => {
    searchMusic($("musicSearchInput").value);
  });

  $("musicSearchInput")?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      searchMusic(event.target.value);
    }
  });

  $("musicExploreBtn")?.addEventListener("click", () => switchTab("trending"));

  $("musicCreatePlaylist")?.addEventListener("click", createPlaylist);

  $("musicShowFavorites")?.addEventListener("click", () => {
    switchTab("playlists");
    $("musicFavoriteList")?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });

  $("musicLocalInput")?.addEventListener("change", event => {
    importLocal(event.target.files);
    event.target.value = "";
  });

  // INITIALIZE

  renderLibrary();
  loadDiscover();

  window.MEMusicEngine = {
    search: searchMusic,
    switchTab,
    play: id => playTrack(findTrack(id)),
    reload: loadDiscover
  };

  console.log("[ME Music] Engine initialized.");
})();
