(function () {
  "use strict";
  const tracks = (window.SITE.playlist || []).filter(track => track && track.src && track.title);
  if (!tracks.length) return;

  const player = document.getElementById("music-player");
  const audio = document.getElementById("music-audio");
  const cover = document.getElementById("music-cover");
  const message = document.getElementById("music-error");
  const list = document.getElementById("music-list");
  const toggle = document.getElementById("music-toggle");
  const queue = document.getElementById("music-queue");
  const popover = document.getElementById("music-popover");
  const seek = document.getElementById("music-seek");
  const volume = document.getElementById("music-volume");
  const position = document.getElementById("music-position");
  const duration = document.getElementById("music-duration");
  let current = -1;

  function clock(seconds) {
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }
  function syncProgress() {
    const length = Number.isFinite(audio.duration) ? audio.duration : 0;
    const time = length ? Math.min(audio.currentTime, length) : 0;
    seek.disabled = length <= 0;
    seek.max = length;
    seek.value = time;
    seek.style.setProperty("--played", (length ? time / length * 100 : 0) + "%");
    position.textContent = clock(time);
    duration.textContent = length ? clock(length) : "–:––";
    seek.setAttribute("aria-valuetext", position.textContent + " / " + duration.textContent);
  }
  function syncPlayButton() {
    const playing = !audio.paused && !audio.ended;
    toggle.classList.toggle("is-playing", playing);
    toggle.title = playing ? "暂停" : "播放";
    toggle.setAttribute("aria-label", toggle.title);
  }
  function placeQueue() {
    const rect = player.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    popover.classList.toggle("above", below < popover.offsetHeight + 10 && rect.top > below);
  }
  function setQueue(open, returnFocus) {
    popover.hidden = !open;
    queue.setAttribute("aria-expanded", String(open));
    player.classList.toggle("is-open", open);
    if (open) {
      placeQueue();
      buttons[current].focus({ preventScroll: true });
    } else if (returnFocus) queue.focus({ preventScroll: true });
  }
  function showError() {
    message.textContent = "这首歌暂时无法播放，请重试或选择其他曲目。";
    message.hidden = false;
  }
  function select(index, play) {
    const track = tracks[index];
    message.hidden = true;
    if (current !== index || audio.error) {
      if (current >= 0) buttons[current].removeAttribute("aria-current");
      current = index;
      buttons[index].setAttribute("aria-current", "true");
      document.getElementById("music-title").textContent = track.title;
      document.getElementById("music-artist").textContent = track.artist || "";
      cover.hidden = !track.cover;
      if (track.cover) cover.src = track.cover;
      else cover.removeAttribute("src");
      audio.src = track.src;
    }
    if (play) audio.play().catch(error => {
      if (current === index && error.name !== "AbortError") showError();
    });
  }
  const buttons = tracks.map((track, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = [track.title, track.artist].filter(Boolean).join(" · ");
    button.addEventListener("click", () => {
      select(index, true);
      setQueue(false, true);
    });
    item.append(button);
    list.append(item);
    return button;
  });
  toggle.addEventListener("click", () => {
    if (audio.paused || audio.ended || audio.error) select(current, true);
    else audio.pause();
  });
  seek.addEventListener("input", () => {
    if (!seek.disabled) {
      audio.currentTime = seek.valueAsNumber;
      syncProgress();
    }
  });
  volume.addEventListener("input", () => { audio.volume = volume.valueAsNumber; });
  audio.addEventListener("volumechange", () => { volume.value = audio.volume; });
  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "emptied"]) {
    audio.addEventListener(event, syncProgress);
  }
  for (const event of ["play", "pause", "ended", "emptied"]) audio.addEventListener(event, syncPlayButton);
  queue.addEventListener("click", () => setQueue(popover.hidden, false));
  document.addEventListener("pointerdown", event => {
    if (!popover.hidden && !popover.contains(event.target) && !queue.contains(event.target)) setQueue(false, false);
  });
  document.addEventListener("focusin", event => {
    if (!popover.hidden && !popover.contains(event.target) && event.target !== queue) setQueue(false, false);
  });
  document.addEventListener("keydown", event => {
    if (!popover.hidden && event.key === "Escape") {
      event.preventDefault();
      setQueue(false, true);
    }
  });
  window.addEventListener("resize", () => { if (!popover.hidden) placeQueue(); });
  audio.addEventListener("error", showError);
  audio.addEventListener("playing", () => { message.hidden = true; });
  audio.addEventListener("ended", () => {
    if (current + 1 < tracks.length) select(current + 1, true);
  });
  document.getElementById("music-count").textContent = tracks.length + " 首";
  select(0, false);
  player.hidden = false;
})();
