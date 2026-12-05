/* 首次绘制前，按访客当地时间决定天色（晴 / 夜）。手动选择（包括「虹」）延续到本时段结束。 */
(function () {
  "use strict";
  function nextBoundary(now) {
    var end = new Date(now);
    var hour = now.getHours();
    var nextHour = hour < 6 ? 6 : 18;
    if (hour >= 18) {
      end.setDate(end.getDate() + 1);
      nextHour = 6;
    }
    end.setHours(nextHour, 0, 0, 0);
    return end.getTime();
  }
  var now = new Date();
  var hour = now.getHours();
  var theme = hour >= 6 && hour < 18 ? "light" : "dark";
  var key = "xqt-theme-session";
  try {
    var saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && saved.until === nextBoundary(now) && /^(light|dark|rainbow)$/.test(saved.theme)) {
      theme = saved.theme;
    }
  } catch (e) {}
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.add("js");
  var desktopFonts = window.matchMedia("(min-width: 641px) and (hover: hover)");
  function loadDesktopFonts() {
    if (!desktopFonts.matches || document.getElementById("display-fonts")) return;
    var link = document.createElement("link");
    link.id = "display-fonts";
    link.rel = "stylesheet";
    link.href = "assets/fonts/lxgw-wenkai-screen/result.css";
    link.media = desktopFonts.media;
    document.head.appendChild(link);
  }
  loadDesktopFonts();
  if (desktopFonts.addEventListener) desktopFonts.addEventListener("change", loadDesktopFonts);
  else desktopFonts.addListener(loadDesktopFonts);
  window.rememberSiteTheme = function (choice) {
    try { sessionStorage.setItem(key, JSON.stringify({ theme: choice, until: nextBoundary(new Date()) })); } catch (e) {}
  };
})();
