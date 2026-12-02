/* Chenshengm · 文章页：读取 posts/<slug>.md 并渲染 */
(function () {
  "use strict";
  var S = window.SITE || {};
  var X = window.XQT;
  var esc = X.esc;
  var $ = function (id) { return document.getElementById(id); };

  X.renderFooter();
  X.initNav();
  X.initReveal();
  new window.Sky($("sky"), { glass: false });

  var slug = new URLSearchParams(location.search).get("p") || "";
  var posts = (S.posts || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var idx = -1;
  posts.forEach(function (p, i) { if (p.slug === slug) idx = i; });
  var post = posts[idx];

  function missing(msg) {
    $("post-head").innerHTML = '<h1 class="post-title">这一页被雨淋湿了</h1>';
    $("prose").innerHTML = '<p>' + esc(msg) + '</p><p><a href="./#diary">回到日记列表</a></p>';
    document.title = "找不到这篇日记｜Chenshengm";
  }

  if (!post || !/^[\w-]+$/.test(slug)) {
    missing("没有找到这篇日记。可能是链接写错了，或者它还没有在 data.js 里登记。");
    return;
  }

  var d = X.diaryDate(post.date);
  var weather = post.weather || "晴";
  document.title = post.title + "｜Chenshengm";
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && post.summary) metaDesc.setAttribute("content", post.summary);

  function renderHead(minutes) {
    $("post-head").innerHTML =
      '<p class="post-diaryline">' +
      '<time datetime="' + esc(post.date) + '">' + d.year + "年" + d.day + "</time>" +
      "<span>" + d.week + "</span>" +
      "<span>" + X.weatherIcon(weather) + esc(weather) + "</span>" +
      (minutes ? "<span>约 " + minutes + " 分钟读完</span>" : "") +
      "</p>" +
      '<h1 class="post-title">' + esc(post.title) + "</h1>" +
      (post.tags && post.tags.length
        ? '<ul class="post-tags">' + post.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"
        : "");
  }
  renderHead();

  fetch("posts/" + slug + ".md", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    })
    .then(function (md) {
      md = md.replace(/^﻿/, "").replace(/^---[\s\S]*?\n---\s*\n/, ""); // 去掉可能存在的 front matter
      md = md.replace(/^\s*#\s+.+\n/, ""); // 标题已经在页头显示了
      renderHead(X.readingTime(md));

      var prose = $("prose");
      prose.innerHTML = window.marked.parse(md, { gfm: true, breaks: false });

      // 图片相对路径以 posts/ 为准
      prose.querySelectorAll("img").forEach(function (img) {
        var src = img.getAttribute("src") || "";
        if (!/^(https?:|data:|\/)/.test(src)) img.setAttribute("src", "posts/" + src.replace(/^\.\//, ""));
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
      });
      // 外链在新窗口打开
      prose.querySelectorAll("a[href^='http']").forEach(function (a) {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener");
      });
      // 标题锚点
      prose.querySelectorAll("h2, h3").forEach(function (h, i) { if (!h.id) h.id = "s-" + (i + 1); });
      // 代码高亮 + 复制按钮
      prose.querySelectorAll("pre code").forEach(function (code) {
        if (window.hljs) window.hljs.highlightElement(code);
        var btn = document.createElement("button");
        btn.className = "copy-btn";
        btn.type = "button";
        btn.textContent = "复制";
        btn.addEventListener("click", function () {
          var done = function () {
            btn.textContent = "已复制";
            btn.classList.add("is-done");
            setTimeout(function () { btn.textContent = "复制"; btn.classList.remove("is-done"); }, 1600);
          };
          if (navigator.clipboard) navigator.clipboard.writeText(code.innerText).then(done, function () {});
        });
        code.parentNode.appendChild(btn);
      });

      renderEnd();
      if (location.hash) {
        var target = document.getElementById(location.hash.slice(1));
        if (target) target.scrollIntoView();
      }
    })
    .catch(function () {
      missing("没能读取 posts/" + slug + ".md。检查一下文件名和 data.js 里的 slug 是否一致。");
    });

  function renderEnd() {
    var older = posts[idx + 1], newer = posts[idx - 1];
    var link = function (p, label, cls) {
      return '<a href="post.html?p=' + encodeURIComponent(p.slug) + '"' + (cls ? ' class="' + cls + '"' : "") +
        "><small>" + label + "</small><span>" + esc(p.title) + "</span></a>";
    };
    var end = $("post-end");
    end.innerHTML =
      '<p class="post-sign">写于一个' + esc(weather) + "的" + d.week + "</p>" +
      (older || newer
        ? '<nav class="post-nav" aria-label="更多日记">' +
          (older ? link(older, "更早的一篇") : "") +
          (newer ? link(newer, "更新的一篇", older ? "" : "next-only") : "") +
          "</nav>"
        : "");
    end.hidden = false;
  }

  /* 阅读进度：顶上一条细细的阳光 */
  var bar = $("progress"), ticking = false;
  function progress() {
    var art = $("prose");
    var start = art.offsetTop - innerHeight * 0.3;
    var total = art.offsetHeight - innerHeight * 0.4;
    var p = Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, total)));
    bar.style.transform = "scaleX(" + p + ")";
    ticking = false;
  }
  addEventListener("scroll", function () { if (!ticking) { requestAnimationFrame(progress); ticking = true; } }, { passive: true });
  addEventListener("resize", progress);
})();
