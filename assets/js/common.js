/* 小晴天 · 公共脚本：主题、导航、图标、日期、出现动画 */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 小工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeUrl(u) {
    u = String(u || "").trim();
    return /^(https?:|mailto:|\/|\.\/|\.\.\/|#|[\w-]+\.html)/i.test(u) ? u : "#";
  }

  /* ---------- 日记式日期：十二月二日 星期三 ---------- */
  var NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  function cnNumber(n) {
    if (n <= 10) return NUM[n];
    if (n < 20) return "十" + NUM[n - 10];
    var t = Math.floor(n / 10), o = n % 10;
    return NUM[t] + "十" + (o ? NUM[o] : "");
  }
  function parseDate(s) {
    var p = String(s).split("-").map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }
  function diaryDate(s) {
    var d = parseDate(s);
    return {
      year: d.getFullYear(),
      day: cnNumber(d.getMonth() + 1) + "月" + cnNumber(d.getDate()) + "日",
      week: "星期" + ["日", "一", "二", "三", "四", "五", "六"][d.getDay()],
    };
  }
  function readingTime(text) {
    var cjk = (text.match(/[一-鿿]/g) || []).length;
    var words = (text.replace(/[一-鿿]/g, " ").match(/[A-Za-z0-9_]+/g) || []).length;
    return Math.max(1, Math.round(cjk / 400 + words / 220));
  }

  /* ---------- 天气图标（日记里的天气） ---------- */
  var SUN_FULL =
    '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>';
  var SUN_PEEK = '<path d="M8.5 2.8v1.4M3.3 8h1.4M4.8 4.3l1 1M12.2 4.3l-1 1"/><path d="M5.4 11.2a3.6 3.6 0 1 1 6.3-4.4"/>';
  var CLOUD_LOW = '<path d="M9 20h8.4a3.6 3.6 0 0 0 .3-7.2 5.1 5.1 0 0 0-9.8 1.3A2.95 2.95 0 0 0 9 20Z"/>';
  var CLOUD_MID = '<path d="M6.5 18.5h11a4 4 0 0 0 .4-7.98 6 6 0 0 0-11.5 1.4 3.3 3.3 0 0 0 .1 6.58Z"/>';
  var CLOUD_HIGH = '<path d="M6.5 15h11a4 4 0 0 0 .4-7.98 6 6 0 0 0-11.5 1.4A3.3 3.3 0 0 0 6.5 15Z"/>';
  var CLOUD_HIGH_R = '<path d="M9 15.5h8.4a3.6 3.6 0 0 0 .3-7.2 5.1 5.1 0 0 0-9.8 1.3A2.95 2.95 0 0 0 9 15.5Z"/>';
  var ICONS = {
    "晴": SUN_FULL,
    "多云": SUN_PEEK + CLOUD_LOW,
    "阴": CLOUD_MID,
    "小雨": CLOUD_HIGH + '<path d="M8.5 18l-.9 2.4M12.5 18l-.9 2.4M16.5 18l-.9 2.4"/>',
    "太阳雨": SUN_PEEK + CLOUD_HIGH_R + '<path d="M11.5 18.3l-.8 2.2M15.5 18.3l-.8 2.2"/>',
    "雪": CLOUD_HIGH + '<circle cx="8.5" cy="19" r=".7"/><circle cx="12.5" cy="20.5" r=".7"/><circle cx="16.5" cy="19" r=".7"/>',
  };
  function weatherIcon(name) {
    var body = ICONS[name] || ICONS["晴"];
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body +
      "</svg>"
    );
  }

  /* ---------- 主题 ---------- */
  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("xqt-theme", t); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#17212b" : "#eff3f4");
    var btn = document.querySelector(".theme-toggle");
    if (btn) btn.setAttribute("aria-label", t === "dark" ? "切换到晴天" : "切换到夜晚");
    window.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  }
  function toggleTheme(e) {
    var next = currentTheme() === "dark" ? "light" : "dark";
    if (!document.startViewTransition || reduceMotion) return applyTheme(next);

    // 以按钮为圆心，像天色慢慢换过去
    var r = e.currentTarget.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-vt");
    var vt = document.startViewTransition(function () { applyTheme(next); });
    vt.ready.then(function () {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + end + "px at " + x + "px " + y + "px)"] },
        { duration: 900, easing: "cubic-bezier(.45,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
    vt.finished.finally(function () { root.classList.remove("theme-vt"); });
  }

  /* ---------- 导航：滚动后变成磨砂，向下滚动时收起 ---------- */
  function initNav(opts) {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var solidAt = opts && opts.solidAfter ? opts.solidAfter : function () { return 40; };
    var lastY = window.scrollY, ticking = false;
    function update() {
      var y = window.scrollY;
      var limit = solidAt();
      nav.classList.toggle("is-solid", y > limit);
      nav.classList.toggle("is-hidden", y > limit + 200 && y > lastY + 2);
      if (y < lastY - 2 || y <= limit) nav.classList.remove("is-hidden");
      lastY = y;
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();

    var btn = nav.querySelector(".theme-toggle");
    if (btn) btn.addEventListener("click", toggleTheme);
    applyTheme(currentTheme());
  }

  /* ---------- 进入视口时出现 ---------- */
  function initReveal(scope) {
    var els = (scope || document).querySelectorAll("[data-reveal]:not(.is-in)");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  function renderFooter() {
    var S = window.SITE || {};
    var el = document.getElementById("footer");
    if (!el) return;
    var links = (S.links || []).map(function (l) {
      var ext = /^https?:/.test(l.url) ? ' target="_blank" rel="noopener"' : "";
      return '<li><a href="' + esc(safeUrl(l.url)) + '"' + ext + ">" + esc(l.label) + "</a></li>";
    }).join("");
    el.innerHTML =
      '<div class="wrap">' +
      '<p class="footer-line" data-reveal>' + esc(S.footer || "") + "</p>" +
      '<div class="footer-row"><ul class="footer-links">' + links + "</ul>" +
      "<small>© " + new Date().getFullYear() + " " + esc(S.name || "") + "</small></div></div>";
  }

  var motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("click", function (event) {
    if (event.button !== 0 || !event.detail || motionPreference.matches) return;
    var burst = document.createElement("span");
    burst.className = "sun-burst";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = event.clientX + "px";
    burst.style.top = event.clientY + "px";
    var rotation = Math.random() * Math.PI * 2;
    for (var i = 0; i < 6; i++) {
      var angle = rotation + (i + Math.random() * 0.45) * Math.PI / 3;
      var distance = 17 + Math.random() * 21;
      var glint = document.createElement("span");
      glint.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      glint.style.setProperty("--dy", Math.sin(angle) * distance - 6 + "px");
      glint.style.setProperty("--size", 2.5 + Math.random() * 2.5 + "px");
      burst.appendChild(glint);
    }
    document.body.appendChild(burst);
    setTimeout(function () { burst.remove(); }, 650);
  });

  window.XQT = {
    esc: esc,
    safeUrl: safeUrl,
    diaryDate: diaryDate,
    readingTime: readingTime,
    weatherIcon: weatherIcon,
    initNav: initNav,
    initReveal: initReveal,
    renderFooter: renderFooter,
    reduceMotion: reduceMotion,
    theme: currentTheme,
  };
})();
