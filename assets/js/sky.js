/*
 * Chenshengm · 雾窗天空
 * ------------------------------------------------------------
 * 两张 canvas 叠在一起：
 *   底层：天空、太阳（夜里是月亮）、云、电线、太阳雨
 *   上层：窗玻璃上的雾和水珠。雾可以被鼠标 / 手指擦掉，会慢慢重新起雾
 */
(function () {
  "use strict";

  var PALETTES = {
    light: {
      top: [146, 180, 203], mid: [192, 212, 225], bottom: [236, 237, 231],
      glow: [248, 224, 170], core: [255, 249, 236], coreEdge: [249, 228, 182],
      cloud: [255, 255, 255], shade: [186, 203, 217], cloudAlpha: 0.92,
      rain: [255, 255, 255], rainSun: [255, 236, 190], rainAlpha: 0.5,
      wire: [55, 67, 79], wireAlpha: 0.55,
      fog: [233, 239, 242], fogAlpha: 0.66,
      dropDark: [58, 78, 98], dropLight: [255, 255, 255],
      rays: 0.042, stars: false, moon: false,
    },
    dark: {
      top: [11, 20, 31], mid: [24, 37, 52], bottom: [48, 64, 82],
      glow: [146, 172, 204], core: [229, 235, 242], coreEdge: [186, 200, 218],
      cloud: [104, 122, 146], shade: [44, 58, 76], cloudAlpha: 0.6,
      rain: [168, 194, 222], rainSun: [206, 220, 238], rainAlpha: 0.42,
      wire: [5, 9, 15], wireAlpha: 0.8,
      fog: [27, 39, 53], fogAlpha: 0.58,
      dropDark: [0, 0, 0], dropLight: [196, 214, 234],
      rays: 0.028, stars: true, moon: true,
    },
  };

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 一朵云：很多柔边圆叠出来，底部带一点阴影 */
  function makeCloud(pal, seed) {
    var r = rng(seed), W = 480, H = 210;
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var x = c.getContext("2d");
    var puffs = [];
    for (var i = 0; i < 16; i++) {
      var px = W * (0.14 + r() * 0.72);
      var bell = Math.sin(Math.PI * (px / W));
      puffs.push({
        x: px,
        y: H * 0.62 - r() * H * 0.28 * bell,
        r: H * (0.13 + r() * 0.13) * (0.55 + 0.7 * bell),
      });
    }
    function draw(col, dy, a) {
      puffs.forEach(function (p) {
        var g = x.createRadialGradient(p.x, p.y + dy, 0, p.x, p.y + dy, p.r);
        g.addColorStop(0, rgba(col, a));
        g.addColorStop(0.55, rgba(col, a * 0.65));
        g.addColorStop(1, rgba(col, 0));
        x.fillStyle = g;
        x.beginPath(); x.arc(p.x, p.y + dy, p.r, 0, Math.PI * 2); x.fill();
      });
    }
    draw(pal.shade, H * 0.06, 0.8);
    draw(pal.cloud, 0, 0.95);
    return c;
  }

  function Sky(el, opts) {
    this.el = el;
    this.opts = opts || {};
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.hasGlass = this.opts.glass !== false;

    this.c = document.createElement("canvas");
    this.c.className = "sky-canvas";
    this.ctx = this.c.getContext("2d");
    el.appendChild(this.c);

    if (this.hasGlass) {
      this.g = document.createElement("canvas");
      this.g.className = "sky-canvas";
      this.gctx = this.g.getContext("2d");
      el.appendChild(this.g);
      this.fog = document.createElement("canvas");
      this.fctx = this.fog.getContext("2d", { willReadFrequently: true });
      this.fs = 0.5; // 雾层用半分辨率，天然柔和也更省
    }

    this.t = 0;
    this.rainLevel = 0;
    this.occl = 0;
    this.par = { x: 0, y: 0, tx: 0, ty: 0 };
    this.streaks = [];
    this.drops = [];
    this.wiped = 0;
    this.fogElapsed = 0;
    this.last = null;
    this.running = false;
    this.visible = true;

    var r = rng(7);
    this.clouds = [];
    for (var i = 0; i < 6; i++) {
      this.clouds.push({
        fx: -0.25 + r() * 1.4,
        fy: 0.06 + r() * 0.42,
        s: 0.55 + r() * 0.75,
        v: 0.004 + r() * 0.007,
        sprite: i % 4,
      });
    }
    // 让一朵云一开始就慢慢靠近太阳
    this.clouds[0].fx = 0.38; this.clouds[0].fy = 0.2; this.clouds[0].s = 1.05; this.clouds[0].v = 0.006;

    this.stars = [];
    for (var s = 0; s < 110; s++) {
      this.stars.push({ x: r(), y: r() * 0.62, r: 0.4 + r() * 0.9, ph: r() * 6.28, sp: 0.4 + r() * 1.6 });
    }

    this.setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light", true);
    this.resize();
    this.bind();

    if (this.hasGlass) {
      this.fillFog(1);
      if (this.opts.intro && !this.reduce) {
        var self = this;
        setTimeout(function () { self.auto = { t: 0, dur: 1.9 }; }, 900);
      }
      // 一开始窗上就有些水珠
      for (var d = 0; d < 26; d++) this.spawnDrop(Math.random() * this.w, Math.random() * this.h, true);
    }

    this.frame(performance.now());
    el.classList.add("is-ready");
    this.start();
  }

  Sky.prototype.setTheme = function (name, silent) {
    this.pal = PALETTES[name] || PALETTES.light;
    var pal = this.pal;
    this.sprites = [11, 23, 37, 51].map(function (seed) { return makeCloud(pal, seed); });
    if (!silent) this.render();
  };

  Sky.prototype.resize = function () {
    var rect = this.el.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    if (w === this.w && h === this.h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.w = w; this.h = h; this.dpr = dpr;
    [this.c, this.g].forEach(function (cv) {
      if (!cv) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    });
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.gctx) this.gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.fog) {
      // 保留已经擦掉的部分
      var old = null;
      if (this.fog.width) {
        old = document.createElement("canvas");
        old.width = this.fog.width; old.height = this.fog.height;
        old.getContext("2d").drawImage(this.fog, 0, 0);
      }
      this.fog.width = Math.ceil(w * this.fs);
      this.fog.height = Math.ceil(h * this.fs);
      if (old) this.fctx.drawImage(old, 0, 0, this.fog.width, this.fog.height);
      else this.fillFog(1);
    }

    var narrow = w < 700;
    this.sun = { x: w * (narrow ? 0.7 : 0.73), y: h * (narrow ? 0.2 : 0.26), r: clamp(Math.min(w, h) * 0.048, 20, 46) };
    this.pole = { x: w * (narrow ? 0.9 : 0.885), y: h * 0.38 };
    this.scale = clamp(w / 1400, 0.55, 1.25);
    this.brush = clamp(w * 0.034, 30, 54);
  };

  Sky.prototype.bind = function () {
    var self = this;
    var ro = window.ResizeObserver ? new ResizeObserver(function () { self.resize(); self.render(); }) : null;
    if (ro) ro.observe(this.el); else window.addEventListener("resize", function () { self.resize(); self.render(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        self.visible = en[0].isIntersecting;
        self.visible ? self.start() : self.stop();
      }).observe(this.el);
    }
    document.addEventListener("visibilitychange", function () { document.hidden ? self.stop() : self.start(); });
    window.addEventListener("themechange", function (e) { self.setTheme(e.detail); });

    var host = this.opts.pointerTarget || this.el;
    host.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = self.el.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      self.par.tx = x / self.w - 0.5; self.par.ty = y / self.h - 0.5;
      if (self.hasGlass) self.wipeTo(x, y, self.brush);
    });
    host.addEventListener("pointerleave", function () { self.last = null; self.par.tx = 0; self.par.ty = 0; });
    if (this.hasGlass) {
      var touch = function (e) {
        if (e.touches.length !== 1 || e.target.closest("a, button")) {
          self.last = null;
          return;
        }
        if (e.type === "touchmove" && e.cancelable) e.preventDefault();
        var t = e.touches[0];
        var r = self.el.getBoundingClientRect();
        self.wipeTo(t.clientX - r.left, t.clientY - r.top, self.brush * 0.9, e.type === "touchstart");
      };
      host.addEventListener("touchstart", touch, { passive: true });
      host.addEventListener("touchmove", touch, { passive: false });
      host.addEventListener("touchend", function () { self.last = null; }, { passive: true });
      host.addEventListener("touchcancel", function () { self.last = null; }, { passive: true });
    }
  };

  Sky.prototype.start = function () {
    if (this.running || !this.visible || document.hidden) return;
    if (this.reduce) { this.render(); return; } // 减少动效：只画静止的一帧，擦雾时再重绘
    this.running = true;
    var self = this, prev = performance.now();
    function loop(now) {
      if (!self.running) return;
      var dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      self.update(dt);
      self.render();
      self.raf = requestAnimationFrame(loop);
    }
    this.raf = requestAnimationFrame(loop);
  };
  Sky.prototype.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };
  Sky.prototype.frame = function () { this.update(0); this.render(); };

  /* ---------- 雾 ---------- */
  Sky.prototype.fillFog = function (a) {
    var f = this.fctx;
    f.globalCompositeOperation = "source-over";
    f.globalAlpha = a;
    f.fillStyle = "#fff";
    f.fillRect(0, 0, this.fog.width, this.fog.height);
    f.globalAlpha = 1;
  };
  Sky.prototype.erase = function (x, y, r, k) {
    var f = this.fctx, s = this.fs;
    x *= s; y *= s; r *= s;
    var g = f.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0," + k + ")");
    g.addColorStop(0.5, "rgba(0,0,0," + k * 0.7 + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    f.globalCompositeOperation = "destination-out";
    f.fillStyle = g;
    f.beginPath(); f.arc(x, y, r, 0, Math.PI * 2); f.fill();
    f.globalCompositeOperation = "source-over";
  };
  Sky.prototype.wipeTo = function (x, y, r, fresh) {
    var from = !fresh && this.last ? this.last : { x: x, y: y };
    var dx = x - from.x, dy = y - from.y, dist = Math.hypot(dx, dy);
    // 长笔划分段，只读取画笔附近的像素。
    var steps = Math.max(1, Math.ceil(dist / (r * 4)));
    for (var i = 0; i < steps; i++) {
      this.wipeSegment(from.x + dx * i / steps, from.y + dy * i / steps,
        from.x + dx * (i + 1) / steps, from.y + dy * (i + 1) / steps, r);
    }
    this.last = { x: x, y: y };
    this.wiped += dist;
    // 擦过的地方，水珠会被抹掉
    for (var j = this.drops.length - 1; j >= 0; j--) {
      var d = this.drops[j];
      if (Math.hypot(d.x - x, d.y - y) < r * 0.8) this.drops.splice(j, 1);
    }
    if (this.opts.onWipe) this.opts.onWipe(this.wiped);
    if (!this.running) this.render();
  };

  Sky.prototype.wipeSegment = function (ax, ay, bx, by, radius) {
    ax *= this.fs; ay *= this.fs; bx *= this.fs; by *= this.fs; radius *= this.fs;
    var left = Math.max(0, Math.floor(Math.min(ax, bx) - radius));
    var top = Math.max(0, Math.floor(Math.min(ay, by) - radius));
    var width = Math.min(this.fog.width, Math.ceil(Math.max(ax, bx) + radius)) - left;
    var height = Math.min(this.fog.height, Math.ceil(Math.max(ay, by) + radius)) - top;
    if (width <= 0 || height <= 0) return;
    var patch = this.fctx.getImageData(left, top, width, height);
    var dx = bx - ax, dy = by - ay, lengthSq = dx * dx + dy * dy;
    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var px = left + x + 0.5 - ax, py = top + y + 0.5 - ay;
        var t = lengthSq ? clamp((px * dx + py * dy) / lengthSq, 0, 1) : 0;
        var distance = Math.hypot(px - t * dx, py - t * dy) / radius;
        // 固定中心透光度，边缘柔和过渡；来回擦拭不会叠深。
        var limit = 80 + 175 * smooth(0.4, 1, distance);
        var alpha = (y * width + x) * 4 + 3;
        patch.data[alpha] = Math.min(patch.data[alpha], limit);
      }
    }
    this.fctx.putImageData(patch, left, top);
  };

  /* ---------- 水珠 ---------- */
  Sky.prototype.spawnDrop = function (x, y, quiet) {
    if (this.drops.length > 90) return;
    var r = 1 + Math.pow(Math.random(), 2.2) * 3.9;
    this.drops.push({
      x: x, y: y, r: r, vy: 0, slide: false, life: quiet ? 3 : 0,
      max: 18 + Math.random() * 34, seed: Math.random() * 10, a: quiet ? 1 : 0,
    });
    if (this.fctx) this.erase(x, y, r * 1.8, 0.35);
  };

  /* ---------- 每帧更新 ---------- */
  Sky.prototype.update = function (dt) {
    var w = this.w, h = this.h, pal = this.pal;
    var motion = this.reduce ? 0 : 1;
    this.t += dt;

    // 云慢慢飘
    for (var i = 0; i < this.clouds.length; i++) {
      var cl = this.clouds[i];
      cl.fx += cl.v * dt * motion;
      if (cl.fx > 1.35) { cl.fx = -0.45; cl.fy = 0.06 + Math.random() * 0.42; }
    }

    // 太阳雨：大约半分钟一阵，总有一点点
    var cycle = 0.5 - 0.5 * Math.cos((Math.PI * 2 * (this.t + 6)) / 34);
    var target = this.reduce ? 0 : 0.1 + 0.9 * smooth(0.4, 0.92, cycle);
    this.rainLevel = lerp(this.rainLevel, target, Math.min(1, dt * 1.5));

    // 视差
    this.par.x = lerp(this.par.x, this.par.tx, Math.min(1, dt * 2.5));
    this.par.y = lerp(this.par.y, this.par.ty, Math.min(1, dt * 2.5));

    // 云遮住太阳的程度
    var sx = this.sun.x - this.par.x * 24, sy = this.sun.y - this.par.y * 16, cover = 0;
    for (var k = 0; k < this.clouds.length; k++) {
      var c = this.clouds[k], cw = 480 * c.s * this.scale, ch = 210 * c.s * this.scale;
      var cx = c.fx * w + cw / 2, cy = c.fy * h + ch * 0.55;
      var d = Math.pow((sx - cx) / (cw * 0.36), 2) + Math.pow((sy - cy) / (ch * 0.3), 2);
      cover = Math.max(cover, clamp(1.15 - d, 0, 1));
    }
    this.occl = lerp(this.occl, cover * pal.cloudAlpha, Math.min(1, dt * 2));

    // 雨丝
    if (!this.reduce) {
      var n = this.rainLevel * 150 * this.scale * dt, acc = n;
      while (acc > 0) {
        if (Math.random() < acc && this.streaks.length < 260) {
          var len = 12 + Math.random() * 16;
          this.streaks.push({
            x: Math.random() * (w + h * 0.2), y: -len - Math.random() * 40,
            len: len, v: 620 + Math.random() * 360, a: 0.35 + Math.random() * 0.65,
          });
        }
        acc -= 1;
      }
    }
    for (var s = this.streaks.length - 1; s >= 0; s--) {
      var st = this.streaks[s];
      st.y += st.v * dt; st.x -= st.v * dt * 0.16;
      if (st.y > h + 30) this.streaks.splice(s, 1);
    }

    if (!this.hasGlass) return;

    // 每隔一小段时间补雾，避免高刷新率下单帧的透明度被画布舍入为零。
    this.fogElapsed += dt;
    if (this.fogElapsed >= 0.25) {
      this.fillFog(1 - Math.exp(-0.11 * this.fogElapsed));
      this.fogElapsed = 0;
    }

    // 开场：像有人用手掌擦了一下窗
    if (this.auto) {
      this.auto.t += dt;
      var p = clamp(this.auto.t / this.auto.dur, 0, 1), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x0 = w * 0.06, y0 = h * 0.74, x1 = w * 0.42, y1 = h * 0.5, x2 = this.sun.x, y2 = this.sun.y + h * 0.06;
      var ax = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * x1 + e * e * x2;
      var ay = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * y1 + e * e * y2;
      var save = this.last;
      this.last = this.auto.lp || null;
      this.wipeTo(ax, ay, this.brush * 1.7);
      this.auto.lp = this.last;
      this.last = save;
      this.wiped = 0;
      if (p >= 1) this.auto = null;
    }

    // 水珠
    if (!this.reduce && Math.random() < dt * (0.45 + this.rainLevel * 5)) {
      this.spawnDrop(Math.random() * w, Math.random() * h * 0.95);
    }
    for (var j = this.drops.length - 1; j >= 0; j--) {
      var dr = this.drops[j];
      dr.life += dt;
      if (!dr.slide) {
        dr.a = Math.min(1, dr.a + dt * 2);
        if (dr.life > dr.max) dr.a -= dt * 0.25;
        if (dr.a <= 0 && dr.life > dr.max) { this.drops.splice(j, 1); continue; }
        if (!this.reduce && dr.r > 2.7 && Math.random() < dt * 0.06) dr.slide = true;
      } else {
        dr.vy = Math.min(dr.vy + 70 * dt, 30 + dr.r * 16);
        var oy = dr.y;
        dr.y += dr.vy * dt;
        dr.x += Math.sin(dr.life * 2.3 + dr.seed) * 0.25;
        this.erase(dr.x, (dr.y + oy) / 2, dr.r * 1.6, 0.9);
        // 滑过的路上留下小水珠
        if (Math.random() < dt * 2.2 && this.drops.length < 90) {
          this.drops.push({ x: dr.x + (Math.random() - 0.5) * 2, y: dr.y - dr.r * 2, r: dr.r * (0.3 + Math.random() * 0.2),
            vy: 0, slide: false, life: 0, max: 6 + Math.random() * 10, seed: 0, a: 0.6 });
        }
        // 吞掉路过的小水珠
        for (var q = this.drops.length - 1; q >= 0; q--) {
          var o = this.drops[q];
          if (o !== dr && !o.slide && Math.abs(o.x - dr.x) < dr.r + o.r && Math.abs(o.y - dr.y) < dr.r + o.r) {
            dr.r = Math.min(5.5, Math.sqrt(dr.r * dr.r + o.r * o.r * 0.6));
            this.drops.splice(q, 1);
            if (q < j) j--;
          }
        }
        if (dr.y > h + 20) this.drops.splice(j, 1);
      }
    }
  };

  /* ---------- 绘制 ---------- */
  Sky.prototype.render = function () {
    var x = this.ctx, w = this.w, h = this.h, pal = this.pal, t = this.t;
    var sx = this.sun.x - this.par.x * 24, sy = this.sun.y - this.par.y * 16, sr = this.sun.r;
    var lit = 1 - this.occl * 0.6;

    // 天空
    var g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(pal.top, 1));
    g.addColorStop(0.55, rgba(pal.mid, 1));
    g.addColorStop(1, rgba(pal.bottom, 1));
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);

    // 星星（夜里）
    if (pal.stars) {
      for (var i = 0; i < this.stars.length; i++) {
        var s = this.stars[i];
        x.fillStyle = "rgba(220,230,245," + (0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) + ")";
        x.beginPath(); x.arc(s.x * w, s.y * h, s.r, 0, 6.283); x.fill();
      }
    }

    // 光晕
    var G = Math.max(w, h) * 0.62;
    var gl = x.createRadialGradient(sx, sy, 0, sx, sy, G);
    gl.addColorStop(0, rgba(pal.glow, 0.6 * lit));
    gl.addColorStop(0.22, rgba(pal.glow, 0.24 * lit));
    gl.addColorStop(1, rgba(pal.glow, 0));
    x.fillStyle = gl;
    x.fillRect(0, 0, w, h);

    // 光线
    x.save();
    x.globalCompositeOperation = "lighter";
    var L = Math.max(w, h) * 0.85;
    for (var r = 0; r < 8; r++) {
      var ang = r * 0.81 + 1.9 + Math.sin(t * 0.07 + r * 1.7) * 0.05 + t * 0.006;
      var spread = 0.022 + ((r * 37) % 7) * 0.005;
      var a = pal.rays * lit * (0.55 + 0.45 * Math.sin(t * 0.21 + r * 2.1));
      var lg = x.createLinearGradient(sx, sy, sx + Math.cos(ang) * L, sy + Math.sin(ang) * L);
      lg.addColorStop(0, rgba(pal.core, a));
      lg.addColorStop(0.15, rgba(pal.core, a * 0.6));
      lg.addColorStop(0.55, rgba(pal.core, 0));
      x.fillStyle = lg;
      x.beginPath();
      x.moveTo(sx, sy);
      x.lineTo(sx + Math.cos(ang - spread) * L, sy + Math.sin(ang - spread) * L);
      x.lineTo(sx + Math.cos(ang + spread) * L, sy + Math.sin(ang + spread) * L);
      x.closePath();
      x.fill();
    }
    x.restore();

    // 太阳 / 月亮
    var halo = x.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 3.4);
    halo.addColorStop(0, rgba(pal.coreEdge, 0.55 * lit));
    halo.addColorStop(1, rgba(pal.coreEdge, 0));
    x.fillStyle = halo;
    x.beginPath(); x.arc(sx, sy, sr * 3.4, 0, 6.283); x.fill();
    var disk = x.createRadialGradient(sx - sr * 0.2, sy - sr * 0.2, 0, sx, sy, sr);
    disk.addColorStop(0, rgba(pal.core, 1));
    disk.addColorStop(0.85, rgba(pal.core, 0.95));
    disk.addColorStop(1, rgba(pal.coreEdge, 0.0));
    x.fillStyle = disk;
    x.beginPath(); x.arc(sx, sy, sr, 0, 6.283); x.fill();
    if (pal.moon) {
      x.fillStyle = "rgba(120,140,165,0.09)";
      [[-0.28, -0.18, 0.3], [0.28, 0.2, 0.22], [-0.1, 0.42, 0.16]].forEach(function (m) {
        x.beginPath(); x.arc(sx + m[0] * sr, sy + m[1] * sr, m[2] * sr, 0, 6.283); x.fill();
      });
    }

    // 云
    for (var c = 0; c < this.clouds.length; c++) {
      var cl = this.clouds[c], spr = this.sprites[cl.sprite];
      var cw = spr.width * cl.s * this.scale, ch = spr.height * cl.s * this.scale;
      x.globalAlpha = pal.cloudAlpha * (0.75 + 0.25 * cl.s / 1.3);
      x.drawImage(spr, cl.fx * w - this.par.x * 10 * cl.s, cl.fy * h - this.par.y * 6 * cl.s, cw, ch);
    }
    x.globalAlpha = 1;

    // 电线杆和电线
    this.drawWires(x);

    // 太阳雨
    if (this.streaks.length) {
      var near = G * 0.42;
      x.lineCap = "round";
      x.lineWidth = w < 700 ? 0.8 : 1;
      var pass = [[pal.rain, pal.rainAlpha, false], [pal.rainSun, pal.rainAlpha * 1.4, true]];
      for (var p = 0; p < 2; p++) {
        x.strokeStyle = rgba(pass[p][0], pass[p][1]);
        x.beginPath();
        for (var k = 0; k < this.streaks.length; k++) {
          var st = this.streaks[k];
          var isNear = Math.hypot(st.x - sx, st.y - sy) < near;
          if (isNear !== pass[p][2]) continue;
          x.moveTo(st.x, st.y);
          x.lineTo(st.x + st.len * 0.16, st.y - st.len);
        }
        x.stroke();
      }
    }

    if (this.hasGlass) this.renderGlass();
  };

  Sky.prototype.drawWires = function (x) {
    var w = this.w, h = this.h, pal = this.pal, px = this.pole.x - this.par.x * 4, py = this.pole.y;
    x.save();
    x.strokeStyle = rgba(pal.wire, pal.wireAlpha);
    x.fillStyle = rgba(pal.wire, pal.wireAlpha);
    // 杆
    x.fillRect(px - 2.5, py - 6, 5, h - py + 10);
    // 横担
    x.fillRect(px - 52, py + h * 0.035, 96, 3);
    x.fillRect(px - 40, py + h * 0.075, 72, 2.5);
    // 电线：向左边垂下去
    x.lineWidth = 1.1;
    var ends = [
      [px - 48, py + h * 0.035, -40, h * 0.27, 0.12],
      [px - 6, py + h * 0.035, -40, h * 0.33, 0.13],
      [px + 38, py + h * 0.035, -40, h * 0.39, 0.15],
      [px - 36, py + h * 0.075, -40, h * 0.47, 0.1],
    ];
    this.wireCurves = [];
    for (var i = 0; i < ends.length; i++) {
      var e = ends[i], mx = (e[0] + e[2]) / 2, my = Math.max(e[1], e[3]) + h * e[4];
      x.beginPath();
      x.moveTo(e[0], e[1]);
      x.quadraticCurveTo(mx, my, e[2], e[3]);
      x.stroke();
      // 右侧短短一截
      x.beginPath();
      x.moveTo(e[0], e[1]);
      x.quadraticCurveTo(e[0] + (w - e[0]) * 0.6, e[1] + h * 0.04, w + 40, e[1] + h * 0.02);
      x.stroke();
      this.wireCurves.push([e[0], e[1], mx, my, e[2], e[3]]);
    }
    // 一只停在电线上的小鸟
    var c = this.wireCurves[1], tt = 0.36;
    var bx = (1 - tt) * (1 - tt) * c[0] + 2 * (1 - tt) * tt * c[2] + tt * tt * c[4];
    var by = (1 - tt) * (1 - tt) * c[1] + 2 * (1 - tt) * tt * c[3] + tt * tt * c[5];
    var bob = this.reduce ? 0 : Math.sin(this.t * 0.6) * 0.4;
    x.beginPath();
    x.ellipse(bx, by - 4.2 + bob, 5, 3.6, -0.25, 0, 6.283);
    x.fill();
    x.beginPath();
    x.arc(bx - 4.2, by - 7.6 + bob, 2.3, 0, 6.283);
    x.fill();
    x.beginPath();
    x.moveTo(bx + 3.5, by - 4 + bob); x.lineTo(bx + 9, by - 1.5 + bob); x.lineTo(bx + 4, by - 2 + bob);
    x.fill();
    x.restore();
  };

  Sky.prototype.renderGlass = function () {
    var x = this.gctx, w = this.w, h = this.h, pal = this.pal;
    x.clearRect(0, 0, w, h);
    x.globalAlpha = pal.fogAlpha;
    x.drawImage(this.fog, 0, 0, w, h);
    x.globalAlpha = 1;
    // 只用遮罩的透明度，整层雾每帧统一着色，回雾时不会积累色偏。
    x.globalCompositeOperation = "source-in";
    x.fillStyle = rgba(pal.fog, 1);
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "source-over";

    for (var i = 0; i < this.drops.length; i++) {
      var d = this.drops[i], r = d.r, ry = d.slide ? r * 1.25 : r;
      if (d.a <= 0) continue;
      x.globalAlpha = Math.max(0, Math.min(1, d.a));
      // 边缘的暗影
      x.fillStyle = rgba(pal.dropDark, 0.2);
      x.beginPath(); x.ellipse(d.x, d.y + 0.6, r + 0.5, ry + 0.6, 0, 0, 6.283); x.fill();
      // 折射：上暗下亮
      var g = x.createLinearGradient(0, d.y - ry, 0, d.y + ry);
      g.addColorStop(0, rgba(pal.dropDark, 0.16));
      g.addColorStop(1, rgba(pal.dropLight, 0.5));
      x.fillStyle = g;
      x.beginPath(); x.ellipse(d.x, d.y, r, ry, 0, 0, 6.283); x.fill();
      // 高光
      x.fillStyle = "rgba(255,255,255,0.85)";
      x.beginPath(); x.arc(d.x - r * 0.35, d.y - ry * 0.4, Math.max(0.5, r * 0.27), 0, 6.283); x.fill();
    }
    x.globalAlpha = 1;
  };

  window.Sky = Sky;
})();
