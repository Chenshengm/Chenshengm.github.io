/* Chenshengm · 文章页：读取 posts/<slug>.md 并渲染 */
(function () {
  "use strict";
  var S = window.SITE || {};
  var X = window.XQT;
  var esc = X.esc;
  var $ = function (id) { return document.getElementById(id); };

  var posts = (S.posts || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var libraries = new Map();
  function loadLibrary(filename) {
    if (!libraries.has(filename)) {
      libraries.set(filename, new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        script.src = "assets/vendor/" + filename;
        script.onload = resolve;
        script.onerror = function () {
          libraries.delete(filename);
          script.remove();
          reject(new Error("Could not load " + filename));
        };
        document.head.appendChild(script);
      }));
    }
    return libraries.get(filename);
  }

  X.renderPost = function (slug, signal) {
    $("post-head").replaceChildren();
    $("prose").replaceChildren();
    $("post-end").hidden = true;
    var idx = -1;
    posts.forEach(function (p, i) { if (p.slug === slug) idx = i; });
    var post = posts[idx];

    function missing(msg) {
      $("post-head").innerHTML = '<h1 class="post-title">这一页被雨淋湿了</h1>';
      $("prose").innerHTML = '<p>' + esc(msg) + '</p><p><a href="./#diary">回到博客列表</a></p>';
      document.title = "找不到这篇博客｜Chenshengm";
    }

    if (!post || !/^[\w-]+$/.test(slug)) {
      missing("没有找到这篇博客。可能是链接写错了，或者它还没有在 data.js 里登记。");
      return;
    }

    document.title = post.title + "｜Chenshengm";
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && post.summary) metaDesc.setAttribute("content", post.summary);

    function renderHead(minutes) {
      $("post-head").innerHTML =
        '<p class="post-diaryline">' +
        '<time datetime="' + esc(post.date) + '">' + esc(post.date.replace(/-/g, "/")) + "</time>" +
        (minutes ? "<span>约 " + minutes + " 分钟读完</span>" : "") +
        (minutes ? '<span id="post-views" hidden></span>' : "") +
        "</p>" +
        '<h1 class="post-title">' + esc(post.title) + "</h1>" +
        (post.tags && post.tags.length
          ? '<ul class="post-tags">' + post.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"
          : "");
    }
    renderHead();

    var markdown = fetch("posts/" + slug + ".md", { cache: "no-cache", signal: signal })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      });
    return Promise.all([markdown, loadLibrary("marked.umd.js")])
      .then(function (result) {
        var md = result[0];
        md = md.replace(/^﻿/, "").replace(/^---[\s\S]*?\n---\s*\n/, ""); // 去掉可能存在的 front matter
        md = md.replace(/^\s*#\s+[^\r\n]+\r?\n/, ""); // 标题已经在页头显示了
        if (signal.aborted) return;
        renderHead(X.readingTime(md));

        var prose = $("prose");
        var template = document.createElement("template");
        template.innerHTML = window.marked.parse(md, { gfm: true, breaks: false });

        // 图片相对路径以 posts/ 为准
        template.content.querySelectorAll("img").forEach(function (img) {
          var src = img.getAttribute("src") || "";
          img.setAttribute("loading", "lazy");
          img.setAttribute("decoding", "async");
          if (!/^(https?:|data:|\/)/.test(src)) img.setAttribute("src", "posts/" + src.replace(/^\.\//, ""));
        });
        prose.replaceChildren(template.content);
        // 外链在新窗口打开
        prose.querySelectorAll("a[href^='http']").forEach(function (a) {
          a.setAttribute("target", "_blank");
          a.setAttribute("rel", "noopener");
        });
        // 标题锚点
        prose.querySelectorAll("h2, h3").forEach(function (h, i) { if (!h.id) h.id = "s-" + (i + 1); });
        // 代码高亮 + 复制按钮
        var languageLabels = { text: "纯文本", plaintext: "纯文本", powershell: "PowerShell", bash: "Bash", javascript: "JavaScript", js: "JavaScript", python: "Python" };
        var blocks = prose.querySelectorAll("pre > code");
        blocks.forEach(function (code) {
          var source = code.textContent;
          var language = code.className.match(/(?:^|\s)language-([^\s]+)/);
          var pre = code.parentElement;
          var frame = document.createElement("div");
          frame.className = "code-window";
          var bar = document.createElement("div");
          bar.className = "code-titlebar";
          var label = document.createElement("span");
          label.className = "code-language";
          label.textContent = language ? (languageLabels[language[1]] || language[1]) : "代码片段";
          var btn = document.createElement("button");
          btn.className = "copy-btn";
          btn.type = "button";
          btn.textContent = "复制";
          btn.setAttribute("aria-live", "polite");
          var reset;
          btn.addEventListener("click", async function () {
            clearTimeout(reset);
            try {
              await navigator.clipboard.writeText(source);
              btn.textContent = "已复制";
            } catch (err) {
              var range = document.createRange();
              range.selectNodeContents(code);
              var selection = window.getSelection();
              selection.removeAllRanges();
              selection.addRange(range);
              if (document.execCommand && document.execCommand("copy")) {
                selection.removeAllRanges();
                btn.textContent = "已复制";
              } else {
                btn.textContent = "已选中，请手动复制";
              }
            }
            reset = setTimeout(function () { btn.textContent = "复制"; }, 2200);
          });
          bar.append(label, btn);
          pre.before(frame);
          frame.append(bar, pre);
        });

        if (blocks.length) loadLibrary("highlight.min.js").then(function () {
          if (!signal.aborted) blocks.forEach(function (code) { window.hljs.highlightElement(code); });
        }).catch(function () { /* 高亮不可用时仍可阅读、复制代码。 */ });
        renderEnd();
        X.loadViewCounts(post.viewCountKey || slug);
      })
      .catch(function () {
        if (signal.aborted) return;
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
        (older || newer
          ? '<nav class="post-nav" aria-label="更多博客">' +
            (older ? link(older, "更早的一篇") : "") +
            (newer ? link(newer, "更新的一篇", older ? "" : "next-only") : "") +
            "</nav>"
          : "");
      end.hidden = !older && !newer;
    }
  };

  /* 阅读进度：顶上一条细细的阳光 */
  var bar = $("progress"), ticking = false;
  function progress() {
    ticking = false;
    if (document.body.classList.contains("page-home")) return;
    var art = $("prose");
    var start = art.offsetTop - innerHeight * 0.3;
    var total = art.offsetHeight - innerHeight * 0.4;
    var p = Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, total)));
    bar.style.transform = "scaleX(" + p + ")";
  }
  addEventListener("scroll", function () { if (!ticking) { requestAnimationFrame(progress); ticking = true; } }, { passive: true });
  addEventListener("resize", progress);
})();
