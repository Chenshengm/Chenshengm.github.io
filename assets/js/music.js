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
  const mode = document.getElementById("music-mode");
  const mute = document.getElementById("music-mute");
  const now = document.getElementById("music-now");
  const navMusic = document.getElementById("nav-music");
  const transport = navMusic.querySelector(".nav-transport");
  // 两处控件调用同一播放器，连播放失败后的重试行为也保持一致。
  for (const id of ["music-prev", "music-toggle", "music-next"]) {
    const original = document.getElementById(id);
    const button = original.cloneNode(true);
    button.id = "nav-" + id;
    button.addEventListener("click", () => original.click());
    transport.append(button);
  }
  const navToggle = document.getElementById("nav-music-toggle");
  let current = -1;
  const touchPlayer = window.matchMedia("(pointer: coarse)").matches;
  let awaitingGesture = touchPlayer;
  let buffering = false;
  let soundChosen = false;
  let playRequest = 0;
  let previousVolume = 1;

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
    const failed = !message.hidden || !!audio.error;
    const playing = !failed && !audio.paused && !audio.ended;
    for (const button of [toggle, navToggle]) {
      button.classList.toggle("is-playing", playing);
      button.title = failed ? "重新播放" : playing ? "暂停" : "播放";
      button.setAttribute("aria-label", button.title);
    }
    if (current >= 0) {
      const pending = playing && buffering;
      const state = failed ? "无法播放" : pending ? "缓冲中" : playing ? "正在播放" : awaitingGesture ? "待播放" : audio.ended ? "已结束" : "已暂停";
      const title = tracks[current].title;
      now.classList.toggle("is-pending", pending);
      now.textContent = playing || pending ? title : title + " · " + state;
      now.title = state + " · " + title;
      now.setAttribute("aria-label", now.title + "，前往音乐卡片");
    }
  }
  function syncSound() {
    const silent = audio.muted || audio.volume === 0;
    volume.value = audio.volume;
    if (audio.volume > 0) previousVolume = audio.volume;
    mute.classList.toggle("is-muted", silent);
    mute.title = awaitingGesture ? "播放音乐并开启声音" : silent ? "开启声音" : "静音";
    mute.setAttribute("aria-label", mute.title);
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
    syncPlayButton();
  }
  function startPlayback() {
    const request = ++playRequest;
    audio.play().catch(error => {
      if (request !== playRequest || error.name === "AbortError") return;
      if (error.name === "NotAllowedError") {
        awaitingGesture = true;
        buffering = false;
        syncPlayButton();
        syncSound();
      } else showError();
    });
  }
  function loadTrack(track, originalOnly) {
    audio.replaceChildren();
    function source(url, type) {
      const item = document.createElement("source");
      item.src = url;
      item.type = type;
      audio.append(item);
      return item;
    }
    if (touchPlayer && track.mobileSrc && !originalOnly) source(track.mobileSrc, "audio/mp4");
    const last = source(track.src, "audio/mpeg");
    last.addEventListener("error", () => {
      if (last.parentNode === audio) showError();
    });
    audio.load();
  }
  function select(index, play) {
    const track = tracks[index];
    const changed = current !== index;
    const retry = !!audio.error || !message.hidden;
    message.hidden = true;
    if (changed) {
      if (current >= 0) buttons[current].removeAttribute("aria-current");
      current = index;
      buttons[index].setAttribute("aria-current", "true");
      document.getElementById("music-title").textContent = track.title;
      document.getElementById("music-artist").textContent = track.artist || "";
      cover.hidden = !track.cover;
      if (track.cover) cover.src = track.cover;
      else cover.removeAttribute("src");
    }
    if ((play || !touchPlayer) && (changed || retry || !audio.childElementCount)) {
      buffering = false;
      loadTrack(track, retry && !changed);
    }
    if (play) startPlayback();
    syncPlayButton();
  }
  function playFromControl(index) {
    if (!soundChosen || awaitingGesture) {
      audio.muted = false;
      soundChosen = true;
      awaitingGesture = false;
      syncSound();
    }
    select(index, true);
  }
  const buttons = tracks.map((track, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = [track.title, track.artist].filter(Boolean).join(" · ");
    button.addEventListener("click", () => {
      playFromControl(index);
      setQueue(false, true);
    });
    item.append(button);
    list.append(item);
    return button;
  });
  toggle.addEventListener("click", () => {
    if (audio.paused || audio.ended || audio.error || !message.hidden) playFromControl(current);
    else audio.pause();
  });
  document.getElementById("music-prev").addEventListener("click", () => playFromControl((current - 1 + tracks.length) % tracks.length));
  document.getElementById("music-next").addEventListener("click", () => playFromControl((current + 1) % tracks.length));
  seek.addEventListener("input", () => {
    if (!seek.disabled) {
      audio.currentTime = seek.valueAsNumber;
      syncProgress();
    }
  });
  mute.addEventListener("click", () => {
    if (awaitingGesture) { playFromControl(current); return; }
    soundChosen = true;
    const silent = audio.muted || audio.volume === 0;
    if (silent && audio.volume === 0) audio.volume = previousVolume;
    audio.muted = !silent;
    syncSound();
  });
  volume.addEventListener("input", () => {
    soundChosen = true;
    audio.volume = volume.valueAsNumber;
    audio.muted = audio.volume === 0;
  });
  audio.addEventListener("volumechange", syncSound);
  const modes = [
    { id: "all", label: "列表循环" },
    { id: "one", label: "单曲循环" },
    { id: "order", label: "顺序播放" },
  ];
  let modeIndex = 0;
  function syncMode() {
    const currentMode = modes[modeIndex];
    const nextMode = modes[(modeIndex + 1) % modes.length];
    mode.dataset.mode = currentMode.id;
    mode.title = currentMode.label + "，切换至" + nextMode.label;
    mode.setAttribute("aria-label", mode.title);
    audio.loop = currentMode.id === "one";
  }
  mode.addEventListener("click", () => {
    modeIndex = (modeIndex + 1) % modes.length;
    syncMode();
  });
  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "emptied"]) {
    audio.addEventListener(event, syncProgress);
  }
  for (const event of ["play", "pause", "ended", "emptied", "waiting", "canplay", "seeking", "seeked"]) audio.addEventListener(event, syncPlayButton);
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
  audio.addEventListener("waiting", () => {
    buffering = true;
    syncPlayButton();
  });
  audio.addEventListener("playing", () => {
    awaitingGesture = false;
    buffering = false;
    message.hidden = true;
    syncPlayButton();
    syncSound();
  });
  audio.addEventListener("ended", () => {
    if (current + 1 < tracks.length) select(current + 1, true);
    else if (mode.dataset.mode === "all") select(0, true);
  });
  document.getElementById("music-count").textContent = tracks.length + " 首";
  syncMode();
  audio.muted = true;
  select(0, false);
  player.hidden = false;
  navMusic.hidden = false;
  syncSound();
  if (!touchPlayer) startPlayback();
})();
