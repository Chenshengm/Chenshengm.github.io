/*
 * Chenshengm · 点击特效
 * ------------------------------------------------------------
 * 点一下，像一滴雨落进水面：
 *   一圈带棱镜色边的涟漪、一点十字星光、几颗被溅起又落下的小水珠。
 * 「虹」的天色下，还会从落点升起一道小小的彩虹。
 * 点在首页的窗上时，玻璃上也会真的落下一颗水珠。
 */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.documentElement;
  var canvas, ctx, w = 0, h = 0, dpr = 1, raf = 0, last = 0;
  var items = [];

  // 光谱（柔和）：玫瑰、杏、麦、薄荷、雾蓝、藤紫
  var HUES = [[236, 120, 132], [244, 166, 98], [240, 210, 110], [112, 196, 150], [104, 160, 226], [160, 128, 220]];

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function dark() { return root.getAttribute("data-theme") === "dark"; }
  function bow() { return root.getAttribute("data-theme") === "rainbow" ? 1 : 0; }

  function ensure() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.className = "fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y) {
    ensure();
    var b = bow(), night = dark(), rot = Math.random() * Math.PI * 2;
    var ink = night ? [214, 226, 238] : [74, 104, 132];

    // 涟漪：一圈主波，一圈余波
    items.push({ k: "ring", x: x, y: y, t: 0, d: 0.85, r0: 3, r1: 38, lw: 1.9, a: 0.95, rot: rot, ink: ink, b: b });
    items.push({ k: "ring", x: x, y: y, t: -0.1, d: 0.95, r0: 2, r1: 58, lw: 1, a: 0.45, rot: rot + 1, ink: ink, b: b });

    // 十字星光
    items.push({ k: "star", x: x, y: y, t: 0, d: 0.5, rot: rot * 0.1 - 0.05, s: 15 + Math.random() * 6, night: night });

    // 溅起的小水珠
    var n = b > 0.3 ? 10 : 7;
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.3 + (Math.random() - 0.5) * 0.3;
      var sp = 110 + Math.random() * 120;
      items.push({
        k: "drop", x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        t: 0, d: 0.55 + Math.random() * 0.35, s: 1.4 + Math.random() * 1.8,
        c: HUES[i % HUES.length], tint: 0.25 + b * 0.65, night: night,
      });
    }

    // 彩虹出来的时候：落点升起一道小彩虹
    if (b > 0.3) items.push({ k: "bow", x: x, y: y, t: 0.05, d: 1.1, b: b, night: night });

    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.t += dt;
      if (it.t >= it.d) { items.splice(i, 1); continue; }
      if (it.t < 0) continue;
      draw(it, it.t / it.d, dt);
    }
    raf = items.length ? requestAnimationFrame(loop) : 0;
    if (!raf) ctx.clearRect(0, 0, w, h);
  }

  function draw(it, p, dt) {
    var e = easeOut(p);
    ctx.save();
    if (it.k === "ring") {
      var r = it.r0 + (it.r1 - it.r0) * e, a = it.a * Math.pow(1 - p, 1.5);
      ctx.lineWidth = Math.max(0.3, it.lw * (1 - p * 0.7));
      // 棱镜色边：外圈偏暖、内圈偏冷，中间是水的颜色
      var sat = 0.35 + it.b * 0.6;
      ctx.strokeStyle = rgba([236, 130, 120], a * sat * 0.8);
      ctx.beginPath(); ctx.arc(it.x, it.y, r + 1.4, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = rgba([110, 160, 230], a * sat * 0.8);
      ctx.beginPath(); ctx.arc(it.x, it.y, Math.max(0, r - 1.4), 0, 6.283); ctx.stroke();
      if (ctx.createConicGradient) {
        var cg = ctx.createConicGradient(it.rot, it.x, it.y);
        HUES.concat([HUES[0]]).forEach(function (c, i, arr) {
          cg.addColorStop(i / (arr.length - 1), rgba(mixC(it.ink, c, sat), a));
        });
        ctx.strokeStyle = cg;
      } else {
        ctx.strokeStyle = rgba(it.ink, a);
      }
      ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.stroke();
    } else if (it.k === "star") {
      var k = p < 0.3 ? easeOut(p / 0.3) : 1 - easeOut((p - 0.3) / 0.7);
      var L = it.s * (0.5 + 0.7 * k), W = 1.6 * k + 0.4;
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot + p * 0.5);
      ctx.globalAlpha = k;
      ctx.shadowColor = it.night ? "rgba(220,232,250,0.9)" : "rgba(222,160,60,0.9)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = it.night ? "#f4f8ff" : "#ffeebe";
      diamond(L, W); diamond(L * 0.55, W * 0.8, Math.PI / 4);
      ctx.rotate(Math.PI / 2); diamond(L, W);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(0, 0, 1.6 * k + 0.4, 0, 6.283); ctx.fill();
    } else if (it.k === "drop") {
      it.vy += 620 * dt;
      it.x += it.vx * dt; it.y += it.vy * dt;
      var al = p < 0.15 ? p / 0.15 : Math.pow(1 - (p - 0.15) / 0.85, 1.3);
      var sp = Math.hypot(it.vx, it.vy), st = Math.min(2.4, 1 + sp / 260);
      ctx.translate(it.x, it.y);
      ctx.rotate(Math.atan2(it.vy, it.vx) + Math.PI / 2);
      ctx.globalAlpha = al;
      var base = it.night ? [200, 218, 238] : [120, 150, 178];
      var col = mixC(base, it.c, it.tint);
      var gr = ctx.createLinearGradient(0, -it.s * st, 0, it.s * st);
      gr.addColorStop(0, rgba(col, 0.35));
      gr.addColorStop(1, rgba(col, 0.95));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(0, 0, it.s, it.s * st, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath(); ctx.arc(-it.s * 0.3, it.s * 0.2, it.s * 0.35, 0, 6.283); ctx.fill();
    } else if (it.k === "bow") {
      // 一道小彩虹从落点升起，再慢慢淡掉
      var rise = easeOut(Math.min(1, p / 0.45));
      var fadeA = p < 0.45 ? 1 : 1 - easeOut((p - 0.45) / 0.55);
      var R = 15 + 13 * rise, band = 1.6;
      ctx.translate(it.x, it.y - 4 - 10 * rise);
      ctx.lineCap = "round";
      for (var i = 0; i < HUES.length; i++) {
        var c = it.night ? mixC(HUES[i], [236, 242, 250], 0.45) : HUES[HUES.length - 1 - i];
        ctx.strokeStyle = rgba(c, 0.62 * fadeA * Math.min(1, it.b + 0.2));
        ctx.lineWidth = band;
        var rr = R - i * band;
        var span = Math.PI * rise;
        ctx.beginPath(); ctx.arc(0, 0, rr, Math.PI * 1.5 - span / 2, Math.PI * 1.5 + span / 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function diamond(L, W, rot) {
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -L); ctx.quadraticCurveTo(W * 0.3, -W * 0.3, W, 0);
    ctx.quadraticCurveTo(W * 0.3, W * 0.3, 0, L); ctx.quadraticCurveTo(-W * 0.3, W * 0.3, -W, 0);
    ctx.quadraticCurveTo(-W * 0.3, -W * 0.3, 0, -L);
    ctx.fill();
    if (rot) ctx.rotate(-rot);
  }
  function mixC(a, b, k) {
    return [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)];
  }

  document.addEventListener("click", function (event) {
    if (event.button !== 0 || !event.detail || reduce.matches || event.target.closest(".theme-toggle")) return;
    burst(event.clientX, event.clientY);
    // 点在首页的窗上，玻璃上也落一颗水珠
    var sky = window.Sky && window.Sky.current;
    if (sky && event.target.closest && event.target.closest(".hero") && !event.target.closest("a, button")) {
      sky.splash(event.clientX, event.clientY);
    }
  });
})();
