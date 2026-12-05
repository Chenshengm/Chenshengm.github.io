(function () {
  "use strict";
  const select = document.getElementById("contribution-period");
  const grid = document.getElementById("contribution-grid");
  const summary = document.getElementById("contribution-summary");
  const detail = document.getElementById("contribution-detail");
  const dayMs = 86400000;
  const currentYear = new Date().getFullYear();
  for (let year = currentYear; year >= 2023; year--) select.add(new Option(String(year), String(year)));

  function render(data, asOf) {
    const start = new Date(data.start + "T00:00:00Z");
    const end = new Date(data.end + "T00:00:00Z");
    const offset = start.getUTCDay();
    const columns = Math.ceil(((end - start) / dayMs + offset + 1) / 7);
    const fragment = document.createDocumentFragment();
    ["一", "三", "五"].forEach((weekday, i) => {
      const label = document.createElement("span");
      label.className = "contribution-weekday";
      label.textContent = "周" + weekday;
      label.style.gridArea = (3 + i * 2) + " / 1";
      fragment.append(label);
    });
    let labelColumn = -4;
    for (let time = +start, i = offset; time <= +end; time += dayMs, i++) {
      const date = new Date(time);
      const iso = date.toISOString().slice(0, 10);
      const column = 1 + Math.floor(i / 7);
      if ((date.getUTCDate() === 1 || (time === +start && date.getUTCDate() <= 7)) && column - labelColumn >= 3 && column < columns) {
        const label = document.createElement("span");
        label.className = "contribution-month";
        label.textContent = (date.getUTCMonth() + 1) + "月";
        label.style.gridArea = "1 / " + (column + 1);
        fragment.append(label);
        labelColumn = column;
      }
      const [count, level] = data.active[iso] || [0, 0];
      const cell = document.createElement("span");
      cell.className = "contribution-day";
      cell.dataset.level = level;
      cell.title = iso + " · " + count + " 次贡献";
      cell.ariaLabel = cell.title;
      cell.tabIndex = time === +end ? 0 : -1;
      cell.style.gridArea = (2 + i % 7) + " / " + (column + 1);
      fragment.append(cell);
    }
    grid.style.gridTemplateColumns = "2em repeat(" + columns + ", minmax(0, 1fr))";
    grid.replaceChildren(fragment);
    const period = select.value === "last" ? "近一年" : select.value + " 年";
    summary.textContent = period + "共 " + data.total + " 次贡献";
    detail.textContent = asOf ? "数据截至 " + asOf : data.start + " 至 " + data.end;
    grid.parentElement.scrollLeft = grid.parentElement.scrollWidth;
  }

  function inspect(event) {
    if (event.target.classList.contains("contribution-day")) detail.textContent = event.target.title;
  }
  grid.addEventListener("pointerover", inspect);
  grid.addEventListener("click", inspect);
  grid.addEventListener("focusin", inspect);
  grid.addEventListener("keydown", event => {
    const step = {ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1}[event.key];
    if (!step || !event.target.classList.contains("contribution-day")) return;
    event.preventDefault();
    const days = Array.from(grid.querySelectorAll(".contribution-day"));
    const next = days[days.indexOf(event.target) + step];
    if (next) {
      grid.querySelector('[tabindex="0"]').tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    }
  });

  let snapshot;
  let generation = 0;
  async function load() {
    const request = ++generation;
    const key = select.value;
    grid.replaceChildren();
    detail.textContent = "";
    summary.textContent = "正在读取贡献记录…";
    const cacheKey = "github-calendar:Chenshengm:" + key;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const url = "https://github-contributions-api.jogruber.de/v4/Chenshengm?y=" + key;
      const response = await fetch(url, { referrerPolicy: "no-referrer", cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Calendar unavailable");
      const payload = await response.json();
      if (request !== generation) return;
      const today = new Date().toISOString().slice(0, 10);
      const days = payload.contributions.filter(d => d.date <= today).sort((a,b) => a.date.localeCompare(b.date));
      const total = payload.total[key === "last" ? "lastYear" : key];
      if (!days.length || !Number.isInteger(total)) throw new Error("Incomplete calendar");
      const active = Object.fromEntries(days.filter(d => d.count > 0).map(d => [d.date, [d.count, d.level]]));
      const data = {start: days[0].date, end: days[days.length - 1].date, total, active};
      render(data);
      try { localStorage.setItem(cacheKey, JSON.stringify({asOf: today, data})); } catch {}
    } catch (error) {
      if (!snapshot) snapshot = fetch("assets/contributions.json", { cache: "no-cache" }).then(r => r.json()).catch(() => null);
      const backup = await snapshot;
      if (request !== generation) return;
      let cached;
      try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch {}
      if (cached?.data && (!backup?.periods[key] || cached.asOf >= backup.asOf)) render(cached.data, cached.asOf);
      else if (backup?.periods[key]) render(backup.periods[key], backup.asOf);
      else summary.textContent = "暂时无法读取贡献记录，可在 GitHub 主页查看。";
    } finally {
      clearTimeout(timeout);
    }
  }
  select.addEventListener("change", load);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!generation) load();
    }, { rootMargin: "180px" });
    observer.observe(grid.closest(".contribution-card"));
  } else load();
})();
