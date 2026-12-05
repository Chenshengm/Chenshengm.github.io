/* Chenshengm · 首页 */
(function () {
  "use strict";
  var S = window.SITE || {};
  var X = window.XQT;
  var esc = X.esc;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 主视觉文字 ---------- */
  document.title = "Chenshengm";
  $("hero-hello").textContent = S.greeting || "你好，我是";
  var nameEl = $("hero-name");
  nameEl.setAttribute("aria-label", S.name || "");
  nameEl.innerHTML = Array.from(S.name || "").map(function (ch, i) {
    return '<span class="ch" aria-hidden="true" style="--i:' + i + '">' + (ch === " " ? "&nbsp;" : esc(ch)) + "</span>";
  }).join("");
  $("hero-tagline").textContent = S.tagline || "";

  var hint = $("hero-hint");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  // 「虹」的时候雾已经散了，提示换成拖彩虹
  function setHint() {
    var bow = document.documentElement.getAttribute("data-theme") === "rainbow";
    hint.textContent = bow
      ? (finePointer ? "移动鼠标，拖出一道彩虹" : "用手指划一划，留下一道彩虹")
      : (finePointer ? "移动鼠标，擦一擦窗上的雾" : "用手指划一划，擦擦窗户");
  }
  setHint();
  window.addEventListener("themechange", setHint);

  var hero = document.querySelector(".hero");
  new window.Sky($("sky"), {
    glass: true,
    intro: true,
    pointerTarget: hero,
    onWipe: function (d) { if (d > 700) hint.classList.add("is-done"); },
  });
  initNameSheen();

  /* ---------- 「虹」的天色下，名字会透出一层光谱 ---------- */
  function initNameSheen() {
    var spans = nameEl.querySelectorAll(".ch");
    function measure() {
      spans.forEach(function (s) { s.style.setProperty("--ox", -s.offsetLeft + "px"); });
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
  }

  /* ---------- 关于 ---------- */
  var about = S.about || {};
  $("about-body").innerHTML =
    (about.lead ? '<p class="about-lead">' + esc(about.lead) + "</p>" : "") +
    (about.paragraphs || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");

  /* ---------- 项目 ---------- */
  var ARROW = '<svg class="project-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var projects = S.projects || [];
  $("project-list").innerHTML = projects.length
    ? projects.map(function (p, i) {
        var url = X.safeUrl(p.url);
        var ext = /^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "";
        return (
          '<li class="project" data-reveal style="--d:' + i + '">' +
          '<a class="project-link" href="' + esc(url) + '"' + ext + ">" +
          '<span class="project-year">' + esc(p.year || "") + "</span>" +
          '<div class="project-main"><h3 class="project-title">' + esc(p.title) + "</h3>" +
          '<p class="project-desc">' + esc(p.description || "") + "</p></div>" +
          '<ul class="project-tags" aria-label="技术栈">' +
          (p.tags || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
          "</ul>" + ARROW + "</a></li>"
        );
      }).join("")
    : '<li class="empty">还没有放上项目。在 assets/js/data.js 的 projects 里加一条就会出现在这里。</li>';

  /* ---------- 博客 ---------- */
  var posts = (S.posts || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var groups = [];
  posts.forEach(function (p) {
    var y = String(p.date).slice(0, 4);
    var g = groups[groups.length - 1];
    if (!g || g.year !== y) groups.push((g = { year: y, items: [] }));
    g.items.push(p);
  });
  $("diary-list").innerHTML = groups.length
    ? groups.map(function (g) {
        return (
          '<div class="diary-group"><h3 class="diary-year" data-reveal>' + esc(g.year) + "</h3>" +
          '<ol class="entries" reversed>' +
          g.items.map(function (p, i) {
            return (
              '<li class="entry" data-reveal style="--d:' + i + '">' +
              '<a class="entry-link" href="post.html?p=' + encodeURIComponent(p.slug) + '">' +
              '<div class="entry-date"><time class="entry-day" datetime="' + esc(p.date) + '">' + esc(X.blogDate(p.date)) + "</time></div>" +
              '<div class="entry-body"><h4 class="entry-title">' + esc(p.title) + "</h4>" +
              (p.summary ? '<p class="entry-summary">' + esc(p.summary) + "</p>" : "") +
              '<ul class="entry-meta">' + (p.tags || []).map(function (t) { return "<li>#" + esc(t) + "</li>"; }).join("") +
              '<li data-post-views="' + esc(p.viewCountKey || p.slug) + '" hidden></li></ul>' +
              "</div></a></li>"
            );
          }).join("") + "</ol></div>"
        );
      }).join("")
    : '<p class="empty">还没有写博客。在 posts/ 里放一篇 Markdown，再到 data.js 里登记一下。</p>';

  /* ---------- 公共部分 ---------- */
  X.renderFooter();

  X.initNav({ solidAfter: function () { return document.body.classList.contains("page-post") ? 40 : hero.offsetHeight - 80; } });
  X.initReveal();

  // 当前所在区块，导航里亮一个小太阳
  var links = document.querySelectorAll('.nav-links a[href*="#"]');
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || document.body.classList.contains("page-post")) return;
        links.forEach(function (a) {
          a.setAttribute("aria-current", a.hash === "#" + en.target.id ? "true" : "false");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["about", "projects", "diary"].forEach(function (id) { io.observe($(id)); });
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && document.body.classList.contains("page-home")) links.forEach(function (a) { a.setAttribute("aria-current", "false"); });
    }, { threshold: 0.6 }).observe(hero);
  }
})();
