/* 首页和文章共用一个页面，让切换阅读内容时的音频继续播放。 */
(function () {
  "use strict";
  const home = new URL("./", location.href);
  const postPath = new URL("post.html", home).pathname;
  const indexPath = new URL("index.html", home).pathname;
  const description = document.querySelector('meta[name="description"]');
  const homeDescription = description.content;
  const homeSky = window.Sky.current;
  const navLinks = document.querySelectorAll(".nav-links a");
  const positions = new Map();
  let articleSky;
  let active;
  let currentURL = "";
  let homeCounted = false;

  // post.html 的直接访问入口携带原查询串进入，再恢复可分享的地址。
  const initial = new URL(location.href);
  if (initial.searchParams.has("p") && initial.pathname !== postPath) {
    initial.pathname = postPath;
    history.replaceState(history.state, "", initial);
  }
  history.scrollRestoration = "manual";

  function scrollToRoute(url, savedY) {
    const target = document.getElementById(url.hash.slice(1));
    if (savedY != null) window.scrollTo({ top: savedY, behavior: "instant" });
    else if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function render(url, savedY) {
    if (active) active.abort();
    const request = new AbortController();
    active = request;
    currentURL = url.href;
    const isPost = url.pathname === postPath;
    document.body.classList.toggle("page-post", isPost);
    document.body.classList.toggle("page-home", !isPost);
    document.querySelector(".nav").classList.remove("is-hidden");
    navLinks.forEach(link => link.setAttribute("aria-current", String(isPost && link.hash === "#diary")));
    if (isPost) {
      if (!articleSky) articleSky = new window.Sky(document.getElementById("post-sky"), { glass: false });
      window.Sky.current = articleSky;
      await window.XQT.renderPost(url.searchParams.get("p") || "", request.signal);
      if (request.signal.aborted) return;
    } else {
      window.Sky.current = homeSky;
      document.title = window.SITE.name;
      description.content = homeDescription;
      if (!homeCounted) {
        window.XQT.loadViewCounts();
        homeCounted = true;
      }
    }
    scrollToRoute(url, savedY);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.hasAttribute("download") ||
        (link.target && link.target !== "_self")) return;
    const url = new URL(link.href);
    if (url.origin !== home.origin || ![home.pathname, indexPath, postPath].includes(url.pathname)) return;
    positions.set(location.href, window.scrollY);
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
    event.preventDefault();
    if (url.href === location.href) {
      scrollToRoute(url);
      return;
    }
    history.pushState(null, "", url);
    document.getElementById("main").focus({ preventScroll: true });
    render(url);
  });
  window.addEventListener("popstate", () => {
    const url = new URL(location.href);
    const previous = new URL(currentURL);
    if (url.pathname === previous.pathname && url.search === previous.search) {
      currentURL = url.href;
      scrollToRoute(url, positions.get(url.href));
      return;
    }
    positions.set(currentURL, window.scrollY);
    render(url, positions.get(url.href));
  });
  window.addEventListener("hashchange", () => { currentURL = location.href; });
  render(initial);
})();
