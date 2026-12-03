/* Chenshengm · 公共脚本：主题、导航、图标、日期、出现动画 */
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

  function blogDate(iso) {
    var parts = String(iso).split("-");
    return parts.slice(1).map(function (part) { return part.padStart(2, "0"); }).join("/");
  }
  function readingTime(text) {
    var cjk = (text.match(/[一-鿿]/g) || []).length;
    var words = (text.replace(/[一-鿿]/g, " ").match(/[A-Za-z0-9_]+/g) || []).length;
    return Math.max(1, Math.round(cjk / 400 + words / 220));
  }

  /* ---------- 天气图标 ---------- */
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
    "彩虹": '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0"/><path d="M10 18a2 2 0 0 1 4 0"/>',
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
  // 三种天色依次切换：晴 → 夜 → 虹
  var THEMES = ["light", "dark", "rainbow"];
  var THEME_NAME = { light: "晴天", dark: "夜晚", rainbow: "彩虹" };
  var THEME_COLOR = { light: "#eff3f4", dark: "#17212b", rainbow: "#f3f5fb" };
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    return THEMES.indexOf(t) >= 0 ? t : "light";
  }
  function nextTheme(t) { return THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]; }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[t]);
    var btn = document.querySelector(".theme-toggle");
    if (btn) {
      var label = "现在是" + THEME_NAME[t] + "，切换到" + THEME_NAME[nextTheme(t)];
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", "切换到" + THEME_NAME[nextTheme(t)]);
    }
    window.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  }
  function toggleTheme(e) {
    var next = nextTheme(currentTheme());
    window.rememberSiteTheme(next);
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
      '<small id="site-views" hidden></small>' +
      "<small>© " + new Date().getFullYear() + " " + esc(S.name || "") + "</small></div></div>";
  }

  function loadViewCounts(postSlug) {
    if (location.hostname !== "chenshengm.github.io") return;

    // 不蒜子按路径区分文章。使用原稿路径，让同一篇的分享参数和锚点共用计数。
    function counts(slug, method) {
      var path = slug ? "/posts/" + encodeURIComponent(slug) + ".md" : "/";
      return fetch("https://bsz.iirose.cn/api", {
        method: method,
        headers: { "x-bsz-referer": location.origin + path },
        referrerPolicy: "origin",
        credentials: "omit",
        cache: "no-store",
        signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined,
      }).then(function (r) {
        if (!r.ok) throw new Error("Counter unavailable");
        return r.json();
      }).then(function (result) {
        if (!result.success || !result.data) throw new Error("Invalid counter response");
        return result.data;
      });
    }

    function show(el, label, value) {
      el.textContent = Number.isSafeInteger(value) && value >= 0
        ? label + " " + value.toLocaleString("zh-CN") + " 次"
        : label + "暂不可用";
      el.hidden = false;
    }

    var site = document.getElementById("site-views");
    var post = document.getElementById("post-views");
    counts(postSlug, "POST").then(function (data) {
      show(site, "全站访问量", data.site_pv);
      if (post) show(post, "浏览量", data.page_pv);
    }).catch(function () {
      show(site, "全站访问量");
      if (post) show(post, "浏览量");
    });

    function readEntry(el) {
      var target = el.querySelector("[data-post-views]");
      counts(target.dataset.postViews, "GET").then(function (data) {
        show(target, "浏览量", data.page_pv);
      }).catch(function () { show(target, "浏览量"); });
    }

    var entries = document.querySelectorAll("#diary-list .entry");
    if (!entries.length) return;
    if (!window.IntersectionObserver) return entries.forEach(readEntry);
    var observer = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        if (!item.isIntersecting) return;
        observer.unobserve(item.target);
        readEntry(item.target);
      });
    }, { rootMargin: "250px" });
    entries.forEach(function (el) { observer.observe(el); });
  }

  window.XQT = {
    esc: esc,
    safeUrl: safeUrl,
    blogDate: blogDate,
    readingTime: readingTime,
    weatherIcon: weatherIcon,
    initNav: initNav,
    initReveal: initReveal,
    renderFooter: renderFooter,
    loadViewCounts: loadViewCounts,
    reduceMotion: reduceMotion,
    theme: currentTheme,
  };
})();
