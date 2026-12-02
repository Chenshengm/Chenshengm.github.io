/* 首次绘制前，按访客当地时间决定天色。手动选择延续到本时段结束。 */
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
    if (saved && saved.until === nextBoundary(now) && (saved.theme === "light" || saved.theme === "dark")) {
      theme = saved.theme;
    }
  } catch (e) {}
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.add("js");
  window.rememberSiteTheme = function (choice) {
    try { sessionStorage.setItem(key, JSON.stringify({ theme: choice, until: nextBoundary(new Date()) })); } catch (e) {}
  };
})();
