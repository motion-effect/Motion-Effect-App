
(() => {
  "use strict";

  const engine = window.MEMediaEngine;
  const $ = id => document.getElementById(id);

  if (!engine) {
    alert("ME Media Engine gagal dimuat.");
    return;
  }

  let toastTimer;

  function toast(message) {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function time(value) {
    if (!Number.isFinite(value)) return "0:00";
    return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
  }

  function safe(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  function render() {
    const list = $("list");
    if (!list) return;

    const queue = engine.getQueue();

    if ($("count")) $("count").textContent = `${queue.length} MEDIA`;

    list.innerHTML = queue.length ? queue.map((item, i) => `
      <div class="media-item">
        <div class="cover">♫</div>
        <div class="meta">
          <b>${safe(item.name)}</b>
          <small>${i === engine.index ? "NOW PLAYING" : "ME MEDIA"}</small>
        </div>
        <button class="item-play" data-play="${i}">▶</button>
      </div>
    `).join("") : `<div class="empty">Your media library is empty.</div>`;

    list.querySelectorAll("[data-play]").forEach(button => {
      button.onclick = () => engine.playIndex(Number(button.dataset.play));
    });
  }

  function update() {
    const state = engine.getState();
    const item = state.current;

    if ($("trackTitle")) $("trackTitle").textContent = item?.name || "Nothing playing";
    if ($("trackInfo")) $("trackInfo").textContent = item ? "ME MEDIA · NOW PLAYING" : "Choose something to play";
    if ($("miniTitle")) $("miniTitle").textContent = item?.name || "ME MEDIA";
    if ($("play")) $("play").textContent = state.playing ? "Ⅱ" : "▶";
    if ($("miniPlay")) $("miniPlay").textContent = state.playing ? "Ⅱ" : "▶";
    if ($("currentTime")) $("currentTime").textContent = time(state.currentTime);
    if ($("duration")) $("duration").textContent = time(state.duration);

    if ($("seek")) {
      $("seek").max = state.duration || 100;
      $("seek").value = state.currentTime || 0;
    }

    if ($("volume")) $("volume").value = state.volume;

    $("island")?.classList.toggle("is-playing", state.playing);
  }

  function importMedia(files) {
    const valid = [...files].filter(f =>
      f.type.startsWith("audio/") || f.type.startsWith("video/")
    );

    if (!valid.length) return toast("File media tidak valid.");

    engine.addMany(valid);
    render();
    toast(`${valid.length} media berhasil diimpor.`);
  }

  $("pickAudio").onclick = () => $("audioFiles").click();
  $("pickVideo").onclick = () => $("videoFiles").click();

  $("audioFiles").onchange = e => {
    importMedia(e.target.files);
    e.target.value = "";
  };

  $("videoFiles").onchange = e => {
    importMedia(e.target.files);
    e.target.value = "";
  };

  $("urlForm").onsubmit = e => {
    e.preventDefault();

    const input = $("mediaUrl");
    const url = input.value.trim();

    if (!url) return;

    try {
      engine.addUrl(url);
      engine.playIndex(engine.getQueue().length - 1);
      input.value = "";
      render();
    } catch (error) {
      toast(error.message);
    }
  };

  $("play").onclick = () => engine.toggle().catch(() => toast("Gagal memutar media."));
  $("miniPlay").onclick = e => {
    e.stopPropagation();
    engine.toggle().catch(() => toast("Gagal memutar media."));
  };

  $("prev").onclick = () => engine.previous();
  $("next").onclick = () => engine.next();

  $("seek").oninput = e => engine.seek(Number(e.target.value));
  $("volume").oninput = e => engine.setVolume(Number(e.target.value));

  $("openMediaPlayer").onclick = () => {
    $("island").classList.add("expanded");
    $("island").classList.remove("minimized");
  };

  $("islandToggle").onclick = () => {
    $("island").classList.toggle("expanded");
    $("island").classList.remove("minimized");
  };

  $("minimize").onclick = () => {
    $("island").classList.remove("expanded");
    $("island").classList.add("minimized");
  };

  $("closePlayer").onclick = () => {
    engine.pause();
    $("island").classList.remove("expanded", "minimized");
  };

  [
    "play", "pause", "timeupdate",
    "loadedmetadata", "durationchange",
    "trackchange", "statechange"
  ].forEach(event => engine.addEventListener(event, () => {
    update();
    if (event === "trackchange") render();
  }));

  engine.addEventListener("queuechange", render);

  render();
  update();

  window.MEMedia = {
    engine,
    play: () => engine.play(),
    pause: () => engine.pause(),
    next: () => engine.next(),
    previous: () => engine.previous(),
    open: () => $("island").classList.add("expanded")
  };
})();
