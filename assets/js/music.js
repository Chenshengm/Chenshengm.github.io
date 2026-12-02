(function () {
  "use strict";
  const tracks = (window.SITE.playlist || []).filter(track => track && track.src && track.title);
  if (!tracks.length) return;

  const player = document.getElementById("music-player");
  const audio = document.getElementById("music-audio");
  const cover = document.getElementById("music-cover");
  const message = document.getElementById("music-error");
  const list = document.getElementById("music-list");
  let current = -1;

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
    button.addEventListener("click", () => select(index, true));
    item.append(button);
    list.append(item);
    return button;
  });
  audio.addEventListener("error", showError);
  audio.addEventListener("playing", () => { message.hidden = true; });
  audio.addEventListener("ended", () => {
    if (current + 1 < tracks.length) select(current + 1, true);
  });
  document.getElementById("music-count").textContent = tracks.length + " 首";
  select(0, false);
  player.hidden = false;
})();
