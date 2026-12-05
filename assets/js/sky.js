/*
 * Chenshengm · 雾窗天空
 * ------------------------------------------------------------
 * 两张 canvas 叠在一起：
 *   底层：天空、太阳（夜里是月亮）、云、电线、太阳雨
 *   上层：窗玻璃上的雾和水珠。雾可以被鼠标 / 手指擦掉，会慢慢重新起雾
 *
 * 三种天色：晴（light）、夜（dark）、虹（rainbow）。
 * 切到「虹」时，雨渐渐停下，窗上的雾慢慢散去，主虹和副虹从左脚慢慢画到右脚，空气里浮起细小的光点；
 * 这时鼠标 / 手指不再擦雾，而是在玻璃上留下一道很淡的、像水彩晕开的彩虹光，慢慢淡去；
 * 云遮住太阳时彩虹会暗下去。彩虹的强度同步到 CSS 变量 --bow。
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
    // 雨刚停、天被洗过一遍：高处是很深的湛蓝，近地平线才淡成水色。
    // 玻璃上的雾也薄了，和「晴」那种灰蒙蒙的天拉开距离。
    rainbow: {
      top: [28, 98, 190], mid: [86, 154, 226], bottom: [196, 226, 248],
      glow: [255, 246, 222], core: [255, 255, 252], coreEdge: [255, 244, 214],
      cloud: [255, 255, 255], shade: [150, 186, 230], cloudAlpha: 0.97,
      rain: [236, 246, 255], rainSun: [255, 248, 226], rainAlpha: 0.4,
      wire: [22, 50, 92], wireAlpha: 0.42,
      fog: [222, 236, 252], fogAlpha: 0,   // 雨停了，雾散了
      dropDark: [24, 62, 124], dropLight: [255, 255, 255],
      rays: 0.08, stars: false, moon: false, rainbow: true,
    },
  };
  var BOW = { alpha: 0.94, inner: 0.2 };

  // 彩虹的颜色，从内圈（紫）到外圈（红）
  var SPECTRUM = [
    [0.0, [150, 110, 220], 0],
    [0.12, [150, 110, 220], 0.75],
    [0.27, [92, 140, 232], 0.85],
    [0.43, [96, 196, 150], 0.85],
    [0.58, [250, 222, 110], 0.95],
    [0.74, [250, 164, 92], 0.9],
    [0.89, [232, 96, 112], 0.8],
    [1.0, [232, 96, 112], 0],
  ];

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function mixWhite(c, k) {
    return [Math.round(lerp(c[0], 236, k)), Math.round(lerp(c[1], 242, k)), Math.round(lerp(c[2], 250, k))];
  }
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
    // 画质：核心少或开了省流量就直接用省电档；运行中掉帧也会自动降档，之后不再升回去。
    var conn = navigator.connection || {};
    this.lowPower = !!conn.saveData || (navigator.hardwareConcurrency || 8) <= 4;
    this.ema = 0;
    this.frames = 0;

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
      this.fogTint = document.createElement("canvas");
      this.tintCtx = this.fogTint.getContext("2d");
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
    this.bow = 0;
    this.bowReveal = 1;
    this.bowCss = -1;
    this.heroName = this.hasGlass ? document.getElementById("hero-name") : null;
    this.cloudSprites = new Map();
    this.motes = [];
    this.moteLevel = 0;
    this.trail = [];
    this.sparks = [];
    this.trailDist = 0;
    this.trailLen = Math.random() * 900;
    this.stroke = 0;
    window.Sky.current = this;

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

    this.setTheme(document.documentElement.getAttribute("data-theme") || "light", true);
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
    var was = this.pal;
    var pal = PALETTES[name] || PALETTES.light;
    if (pal === was) return;
    this.pal = pal;
    this.fogDirty = true;
    if (this.fogLevel == null || this.reduce) this.fogLevel = pal.fogAlpha;
    // 从「虹」回到晴或夜：窗上重新起一层均匀的雾，再慢慢浮现
    if (was && was.rainbow && !pal.rainbow && this.fctx) this.fillFog(1);
    if (!pal.rainbow) this.trail = [];
    // 换到「虹」：彩虹从头再画一遍
    if (pal.rainbow && (!was || !was.rainbow) && this.bow < 0.08) this.bowReveal = this.reduce ? 1 : 0;
    if (this.reduce) {
      this.bow = this.moteLevel = pal.rainbow ? 1 : 0;
      if (this.w && pal.rainbow) this.updateMotes(0);
      this.syncCss();
    }
    if (!silent && this.visible && !document.hidden && !this.running) this.render();
  };

  Sky.prototype.resize = function () {
    var rect = this.el.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    if (w === this.w && h === this.h) return;
    // 天空本身都是柔和的渐变和云，分辨率可以低一点；玻璃上的水珠需要更清楚。
    var dev = window.devicePixelRatio || 1;
    var dpr = Math.min(dev, this.lowPower ? 1 : 1.25), gdpr = Math.min(dev, this.lowPower ? 1 : 1.5);
    this.w = w; this.h = h; this.dpr = dpr;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.g) {
      this.g.width = Math.round(w * gdpr); this.g.height = Math.round(h * gdpr);
      this.gctx.setTransform(gdpr, 0, 0, gdpr, 0, 0);
    }
    this.baseDirty = true;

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
      this.fogTint.width = this.fog.width;
      this.fogTint.height = this.fog.height;
      this.fogDirty = true;
      if (old) this.fctx.drawImage(old, 0, 0, this.fog.width, this.fog.height);
      else this.fillFog(1);
    }

    var narrow = w < 700;
    this.sun = { x: w * (narrow ? 0.7 : 0.73), y: h * (narrow ? 0.2 : 0.26), r: clamp(Math.min(w, h) * 0.048, 20, 46) };
    this.pole = { x: w * (narrow ? 0.9 : 0.885), y: h * 0.38 };
    this.scale = clamp(w / 1400, 0.55, 1.25);
    this.brush = clamp(w * 0.034, 30, 54);
    this.bowGeo = narrow
      ? { cx: w * 0.38, cy: h * 0.56, R: Math.min(w * 0.82, h * 0.5) }
      : { cx: w * 0.3, cy: h * 1.1, R: h * 0.88 };
    this.buildBow();
  };

  /* ---------- 彩虹：几何固定，预先画好，每帧只调透明度 ---------- */
  Sky.prototype.buildBow = function () {
    var w = this.w, h = this.h, g = this.bowGeo, bp = { white: 0, inner: BOW.inner };
    var c = this.bowCanvas || (this.bowCanvas = document.createElement("canvas"));
    // 彩虹底图只有柔和的色带；弧线前端和笔尖仍在主画布上按屏幕分辨率绘制。
    c.width = Math.max(1, Math.ceil(w / 2)); c.height = Math.max(1, Math.ceil(h / 2));
    var x = c.getContext("2d");
    x.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
    x.clearRect(0, 0, w, h);
    var cx = g.cx, cy = g.cy, R = g.R, bw = R * 0.075;

    function band(r0, r1, reverse, k) {
      var gr = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
      SPECTRUM.forEach(function (s) {
        gr.addColorStop(reverse ? 1 - s[0] : s[0], rgba(mixWhite(s[1], bp.white), s[2] * k));
      });
      x.fillStyle = gr;
      x.fillRect(0, 0, w, h);
    }
    // 主虹内侧的天空会亮一些
    var inner = x.createRadialGradient(cx, cy, R * 0.45, cx, cy, R - bw * 0.6);
    inner.addColorStop(0, "rgba(255,255,255,0)");
    inner.addColorStop(0.85, "rgba(255,255,255," + bp.inner * 0.6 + ")");
    inner.addColorStop(1, "rgba(255,255,255," + bp.inner + ")");
    x.save();
    x.beginPath(); x.arc(cx, cy, R - bw * 0.6, 0, Math.PI * 2); x.clip();
    x.fillStyle = inner; x.fillRect(0, 0, w, h);
    x.restore();
    // 主虹与副虹之间那条稍暗的天（亚历山大暗带）
    var dark = x.createRadialGradient(cx, cy, R, cx, cy, R * 1.2);
    dark.addColorStop(0, "rgba(40,60,85,0)");
    dark.addColorStop(0.5, "rgba(40,60,85," + (bp.white ? 0.05 : 0.045) + ")");
    dark.addColorStop(1, "rgba(40,60,85,0)");
    x.fillStyle = dark; x.fillRect(0, 0, w, h);
    // 主虹内侧淡淡的附属虹
    var sup = x.createRadialGradient(cx, cy, R - bw * 2.1, cx, cy, R - bw * 0.85);
    sup.addColorStop(0, "rgba(160,220,180,0)");
    sup.addColorStop(0.35, rgba(mixWhite([150, 210, 170], bp.white), 0.22));
    sup.addColorStop(0.7, rgba(mixWhite([200, 150, 215], bp.white), 0.2));
    sup.addColorStop(1, "rgba(200,150,215,0)");
    x.fillStyle = sup; x.fillRect(0, 0, w, h);
    // 主虹、副虹（颜色反过来，更淡更宽）
    band(R - bw, R, false, 1);
    band(R * 1.23, R * 1.23 + bw * 1.55, true, 0.34);

    // 越往下越融进雾里
    x.globalCompositeOperation = "destination-in";
    var fade = x.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "rgba(0,0,0,0.85)");
    fade.addColorStop(0.45, "rgba(0,0,0,1)");
    fade.addColorStop(0.78, "rgba(0,0,0,0.55)");
    fade.addColorStop(1, "rgba(0,0,0,0.08)");
    x.fillStyle = fade;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "source-over";
  };

  Sky.prototype.drawBow = function (x, vis) {
    var w = this.w, h = this.h, g = this.bowGeo, src = this.bowCanvas;
    var rv = this.bowReveal, e = rv < 1 ? 1 - Math.pow(1 - rv, 3) : 1;
    x.save();
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = vis * BOW.alpha;
    if (e < 1) {
      // 扇形裁剪直接揭开彩虹底图，笔尖沿着弧线前进。
      var start = Math.PI * 0.94;
      var head = clamp(e * 0.56, 0, 0.56);
      var end = start + head * Math.PI * 2;
      x.save();
      x.beginPath(); x.moveTo(g.cx, g.cy);
      x.arc(g.cx, g.cy, g.R * 1.4, start, end);
      x.closePath(); x.clip();
      x.drawImage(src, 0, 0, w, h);
      x.restore();
      // 画笔的笔尖：一小团光沿着弧线走
      var ang = end - 0.02;
      var R = g.R * 0.965, px = g.cx + Math.cos(ang) * R, py = g.cy + Math.sin(ang) * R;
      x.globalCompositeOperation = "lighter";
      x.globalAlpha = (1 - e) * 0.9 * vis;
      var glow = x.createRadialGradient(px, py, 0, px, py, 46);
      glow.addColorStop(0, "rgba(255,250,235,0.9)");
      glow.addColorStop(0.25, "rgba(255,240,210,0.35)");
      glow.addColorStop(1, "rgba(255,240,210,0)");
      x.fillStyle = glow;
      x.beginPath(); x.arc(px, py, 46, 0, 6.283); x.fill();
    } else {
      x.drawImage(src, 0, 0, w, h);
    }
    x.restore();
  };

  Sky.prototype.syncCss = function () {
    var v = Math.round(this.bow * 100) / 100;
    if (!this.heroName || v === this.bowCss) return;
    this.bowCss = v;
    this.heroName.style.setProperty("--bow", v);
  };

  /* ---------- 光点：雨后空气里浮着的细小水汽，偶尔折出一点颜色 ---------- */
  var MOTE_HUES = [[255, 250, 236], [255, 214, 222], [255, 236, 196], [214, 244, 226], [214, 230, 255], [232, 220, 255]];
  Sky.prototype.updateMotes = function (dt) {
    var w = this.w, h = this.h, want = Math.round((46 * this.scale + 14) * (this.lowPower ? 0.5 : 1));
    while (this.motes.length < want) {
      this.motes.push({
        x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.5,
        vx: -3 + Math.random() * 6, vy: -(3 + Math.random() * 9), ph: Math.random() * 6.28,
        sp: 0.6 + Math.random() * 1.8, hue: (Math.random() * MOTE_HUES.length) | 0,
        star: Math.random() < 0.18,
      });
    }
    for (var i = 0; i < this.motes.length; i++) {
      var m = this.motes[i];
      m.x += (m.vx + Math.sin(this.t * 0.4 + m.ph) * 4) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
      if (m.x < -10) m.x = w + 10; else if (m.x > w + 10) m.x = -10;
    }
  };
  Sky.prototype.drawMotes = function (x) {
    var L = this.moteLevel, t = this.t;
    if (!this.moteSprites) {
      this.moteSprites = MOTE_HUES.map(function (color) {
        var c = document.createElement("canvas");
        c.width = c.height = 32;
        var ctx = c.getContext("2d"), g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, rgba(color, 1));
        g.addColorStop(0.35, rgba(color, 0.35));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 32, 32);
        return c;
      });
    }
    x.save();
    x.globalCompositeOperation = "lighter";
    for (var i = 0; i < this.motes.length; i++) {
      var m = this.motes[i], tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * m.sp + m.ph), 2);
      var a = L * tw * 0.75, R = m.r * 3.2;
      x.globalAlpha = a;
      x.drawImage(this.moteSprites[m.hue], m.x - R, m.y - R, 2 * R, 2 * R);
      if (m.star && tw > 0.75) {
        var s = m.r * 4.5 * (tw - 0.75) * 4;
        x.strokeStyle = rgba(MOTE_HUES[m.hue], 0.8);
        x.lineWidth = 0.6;
        x.beginPath(); x.moveTo(m.x - s, m.y); x.lineTo(m.x + s, m.y); x.moveTo(m.x, m.y - s); x.lineTo(m.x, m.y + s); x.stroke();
      }
    }
    x.restore();
  };

  /* 点击窗户：落下一颗水珠，溅开一小圈 */
  Sky.prototype.splash = function (clientX, clientY) {
    if (!this.hasGlass) return false;
    var r = this.el.getBoundingClientRect();
    var x = clientX - r.left, y = clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return false;
    var big = 3.4 + Math.random() * 1.6;
    this.erase(x, y, big * 6, 0.55);
    this.drops.push({ x: x, y: y, r: big, vy: 0, slide: false, life: 0, max: 30, seed: Math.random() * 10, a: 0.2,
      kick: 0.5 + Math.random() * 0.7 });
    for (var i = 0; i < 6; i++) {
      var a = Math.random() * 6.283, d = big * (2.4 + Math.random() * 3.2);
      this.drops.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 0.6 + Math.random() * 1.1, vy: 0,
        slide: false, life: 0, max: 8 + Math.random() * 10, seed: 0, a: 0.2 });
    }
    if (!this.running) this.render();
    return true;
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
      self.raf = requestAnimationFrame(loop);
      // 高刷屏上最多 60 帧，省电档 30 帧。
      if (now - prev < (self.lowPower ? 31 : 15.5)) return;
      var dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      self.ema = self.ema ? self.ema * 0.94 + dt * 60 : dt * 1000;
      if (!self.lowPower && ++self.frames > 90 && self.ema > 24) self.degrade();
      self.update(dt);
      self.render();
    }
    this.raf = requestAnimationFrame(loop);
  };
  Sky.prototype.degrade = function () {
    this.lowPower = true;
    this.w = -1;            // 强制按省电档的分辨率重建画布（擦过的雾会保留）
    this.resize();
    if (this.motes.length > 30) this.motes.length = 30;
  };
  Sky.prototype.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };
  Sky.prototype.frame = function () { this.update(0); this.render(); };

  /* ---------- 雾 ---------- */
  Sky.prototype.fillFog = function (a) {
    this.fogDirty = true;
    var f = this.fctx;
    f.globalCompositeOperation = "source-over";
    f.globalAlpha = a;
    f.fillStyle = "#fff";
    f.fillRect(0, 0, this.fog.width, this.fog.height);
    f.globalAlpha = 1;
  };
  Sky.prototype.erase = function (x, y, r, k) {
    this.fogDirty = true;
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
    if (this.pal.rainbow) return this.trailTo(x, y, fresh);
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
    this.fogDirty = true;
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

    // 太阳雨：大约半分钟一阵，总有一点点。彩虹天只剩零星的细雨
    var cycle = 0.5 - 0.5 * Math.cos((Math.PI * 2 * (this.t + 6)) / 34);
    var target = this.reduce ? 0 : pal.rainbow ? 0.03 + 0.12 * smooth(0.6, 1, cycle) : 0.1 + 0.9 * smooth(0.4, 0.92, cycle);
    this.rainLevel = lerp(this.rainLevel, target, Math.min(1, dt * (target < this.rainLevel ? 0.8 : 1.5)));

    // 彩虹和空气里的光点
    if (!this.reduce) {
      var bt = pal.rainbow ? 1 : 0;
      this.bow = lerp(this.bow, bt, Math.min(1, dt * (bt > this.bow ? 0.6 : 1.2)));
      if (this.bow < 0.002 && !bt) this.bow = 0;
      if (bt) this.bowReveal = Math.min(1, this.bowReveal + dt / 3.4);
      this.moteLevel = lerp(this.moteLevel, bt, Math.min(1, dt * 0.8));
    }
    this.syncCss();
    if (this.moteLevel > 0.01) this.updateMotes(dt);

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
      var n = this.rainLevel * (this.lowPower ? 80 : 150) * this.scale * dt, acc = n;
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
    this.fogLevel = lerp(this.fogLevel, pal.fogAlpha, Math.min(1, dt * (pal.fogAlpha < this.fogLevel ? 0.9 : 0.6)));
    if (Math.abs(this.fogLevel - pal.fogAlpha) < 0.008) this.fogLevel = pal.fogAlpha;
    if (pal.fogAlpha > 0) this.fogElapsed += dt;
    if (this.fogElapsed >= 0.25) {
      this.fillFog(1 - Math.exp(-0.11 * this.fogElapsed));
      this.fogElapsed = 0;
    }

    // 彩虹拖尾：旧的点慢慢消失
    var tl = this.trail, now = this.t;
    while (tl.length && now - tl[0].t > TRAIL_LIFE) tl.shift();
    for (var sp = this.sparks.length - 1; sp >= 0; sp--) {
      var k2 = this.sparks[sp];
      k2.x += k2.vx * dt; k2.y += k2.vy * dt; k2.vy += 30 * dt;
      if (now - k2.t > 0.9) this.sparks.splice(sp, 1);
    }

    // 开场：像有人用手掌擦了一下窗
    if (this.auto) {
      this.auto.t += dt;
      var p = clamp(this.auto.t / this.auto.dur, 0, 1), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x0 = w * 0.06, y0 = h * 0.74, x1 = w * 0.42, y1 = h * 0.5, x2 = this.sun.x, y2 = this.sun.y + h * 0.06;
      var ax = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * x1 + e * e * x2;
      var ay = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * y1 + e * e * y2;
      if (pal.rainbow) {
        // 彩虹天：开场这一笔用自己的笔，不会和鼠标的笔画连在一起
        this.trailTo(ax, ay, false, this.auto.pen || (this.auto.pen = { u: Math.random() * TRAIL_CYCLE }));
      } else {
        // 擦雾也借用一个独立的「上一个点」，并且不算进访客自己擦了多少
        var save = this.last, savedWiped = this.wiped;
        this.last = this.auto.lp || null;
        this.wipeTo(ax, ay, this.brush * 1.7);
        this.auto.lp = this.last;
        this.last = save;
        this.wiped = savedWiped;
      }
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
        if (!this.reduce && dr.kick && dr.life > dr.kick) dr.slide = true;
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

  /* ---------- 底图：天空渐变、星星、光晕、光线 ---------- */
  Sky.prototype.drawBase = function (lit) {
    var w = this.w, h = this.h, pal = this.pal, t = this.t;
    var b = this.base || (this.base = document.createElement("canvas"));
    var bw = Math.max(1, Math.ceil(w / 2)), bh = Math.max(1, Math.ceil(h / 2));
    if (b.width !== bw || b.height !== bh) { b.width = bw; b.height = bh; }
    var x = this.bctx || (this.bctx = b.getContext("2d"));
    x.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = 1;

    var g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(pal.top, 1));
    g.addColorStop(0.55, rgba(pal.mid, 1));
    g.addColorStop(1, rgba(pal.bottom, 1));
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);

    if (pal.stars) {
      x.fillStyle = "rgba(220,230,245,0.42)";
      for (var i = 0; i < this.stars.length; i++) {
        var s = this.stars[i];
        x.beginPath(); x.arc(s.x * w, s.y * h, s.r, 0, 6.283); x.fill();
      }
    }

    var sx = this.sun.x, sy = this.sun.y, G = Math.max(w, h) * 0.62;
    var gl = x.createRadialGradient(sx, sy, 0, sx, sy, G);
    gl.addColorStop(0, rgba(pal.glow, 0.6 * lit));
    gl.addColorStop(0.22, rgba(pal.glow, 0.24 * lit));
    gl.addColorStop(1, rgba(pal.glow, 0));
    x.fillStyle = gl;
    x.fillRect(0, 0, w, h);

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
    x.globalCompositeOperation = "source-over";
    this.baseDirty = false;
    this.basePal = pal;
    this.baseLit = lit;
    this.baseT = t;
  };

  /* ---------- 水珠贴图：每种天色画一次，之后逐帧只缩放贴上去 ---------- */
  var DROP_R = 20, DROP_S = 52;
  Sky.prototype.dropSprites = function () {
    var pal = this.pal;
    if (this.dropPal === pal) return this.dropSpr;
    var c = DROP_S / 2, R = DROP_R;
    var body = document.createElement("canvas");
    body.width = body.height = DROP_S;
    var x = body.getContext("2d");
    x.fillStyle = rgba(pal.dropDark, 0.2);
    x.beginPath(); x.arc(c, c + R * 0.12, R * 1.1, 0, 6.283); x.fill();
    var g = x.createLinearGradient(0, c - R, 0, c + R);
    g.addColorStop(0, rgba(pal.dropDark, 0.16));
    g.addColorStop(1, rgba(pal.dropLight, 0.5));
    x.fillStyle = g;
    x.beginPath(); x.arc(c, c, R, 0, 6.283); x.fill();
    x.fillStyle = "rgba(255,255,255,0.85)";
    x.beginPath(); x.arc(c - R * 0.35, c - R * 0.4, R * 0.27, 0, 6.283); x.fill();

    // 彩虹天：每颗水珠底下映着一小段光谱
    var glint = document.createElement("canvas");
    glint.width = glint.height = DROP_S;
    var y = glint.getContext("2d");
    var sg = y.createLinearGradient(c - R, 0, c + R, 0);
    sg.addColorStop(0, "rgb(150,110,220)");
    sg.addColorStop(0.35, "rgb(96,196,150)");
    sg.addColorStop(0.65, "rgb(250,222,110)");
    sg.addColorStop(1, "rgb(232,96,112)");
    y.strokeStyle = sg;
    y.lineWidth = R * 0.3;
    y.beginPath(); y.arc(c, c, R * 0.62, 0.2 * Math.PI, 0.8 * Math.PI); y.stroke();

    this.dropPal = pal;
    this.dropSpr = { body: body, glint: glint };
    return this.dropSpr;
  };

  /* ---------- 绘制 ---------- */
  Sky.prototype.render = function () {
    var x = this.ctx, w = this.w, h = this.h, pal = this.pal, t = this.t;
    var sx = this.sun.x - this.par.x * 24, sy = this.sun.y - this.par.y * 16, sr = this.sun.r;
    var lit = 1 - this.occl * 0.6;

    // 天空、星星、光晕和光线变化都很慢：画在半分辨率的底图上，每秒只重画几次
    if (this.baseDirty || this.basePal !== pal || Math.abs(lit - this.baseLit) > 0.02 || t - this.baseT > 0.12 || !this.running) {
      this.drawBase(lit);
    }
    x.drawImage(this.base, 0, 0, w, h);
    var G = Math.max(w, h) * 0.62;

    // 只有一小部分星星逐帧闪烁
    if (pal.stars) {
      for (var i = 0; i < 28; i++) {
        var s = this.stars[i], tw = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
        x.fillStyle = "rgba(226,234,248," + (0.45 * tw).toFixed(3) + ")";
        x.beginPath(); x.arc(s.x * w, s.y * h, s.r + 0.2, 0, 6.283); x.fill();
      }
    }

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
    var sprites = this.cloudSprites.get(pal);
    if (!sprites) {
      sprites = [11, 23, 37, 51].map(function (seed) { return makeCloud(pal, seed); });
      this.cloudSprites.set(pal, sprites);
    }
    for (var c = 0; c < this.clouds.length; c++) {
      var cl = this.clouds[c], spr = sprites[cl.sprite];
      var cw = spr.width * cl.s * this.scale, ch = spr.height * cl.s * this.scale;
      x.globalAlpha = pal.cloudAlpha * (0.75 + 0.25 * cl.s / 1.3);
      x.drawImage(spr, cl.fx * w - this.par.x * 10 * cl.s, cl.fy * h - this.par.y * 6 * cl.s, cw, ch);
    }
    x.globalAlpha = 1;

    // 彩虹：云遮住太阳时会暗下去
    var vis = this.bow * (1 - this.occl * 0.7);
    this.bowVis = vis;
    if (vis > 0.003 && this.bowCanvas) this.drawBow(x, vis);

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

    if (this.moteLevel > 0.01 && this.motes.length) this.drawMotes(x);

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
    var bv = (this.bowVis || 0) * 0.75;
    x.clearRect(0, 0, w, h);
    // 遮罩或天色变化时才给半分辨率雾层着色，水珠仍独立逐帧绘制。
    if (this.fogDirty) {
      var tint = this.tintCtx;
      tint.globalCompositeOperation = "copy";
      tint.drawImage(this.fog, 0, 0);
      tint.globalCompositeOperation = "source-in";
      tint.fillStyle = rgba(pal.fog, 1);
      tint.fillRect(0, 0, this.fog.width, this.fog.height);
      this.fogDirty = false;
    }
    if (this.fogLevel > 0.004) {
      x.globalAlpha = this.fogLevel;
      x.drawImage(this.fogTint, 0, 0, w, h);
      x.globalAlpha = 1;
    }

    var spr = this.dropSprites(), half = DROP_S / 2;
    for (var i = 0; i < this.drops.length; i++) {
      var d = this.drops[i];
      if (d.a <= 0) continue;
      var k = d.r / DROP_R, sy = d.slide ? 1.25 : 1;
      var a = Math.max(0, Math.min(1, d.a));
      var dx = d.x - half * k, dy = d.y - half * k * sy, dw = DROP_S * k, dh = DROP_S * k * sy;
      x.globalAlpha = a;
      x.drawImage(spr.body, dx, dy, dw, dh);
      if (bv > 0.05 && d.r > 1.7) {
        x.globalAlpha = a * bv;
        x.drawImage(spr.glint, dx, dy, dw, dh);
      }
    }
    x.globalAlpha = 1;
    if (this.trail.length > 1 || this.sparks.length) this.drawTrail(x);
  };

  /* ---------- 彩虹拖尾：一道水彩晕开的光 ---------- */
  // 颜色取网页里那组柔和的光谱（玫瑰、杏、麦、薄荷、雾蓝、藤紫），沿笔画缓缓过渡，约 560px 一轮。
  // 笔画先画在半分辨率的画布上再放大，边缘天然是软的，不会有锯齿；
  // 色带用一条条首尾相接的四边形拼成，不会出现叠色的接缝。
  var TRAIL_LIFE = 1.1, TRAIL_CYCLE = 560, TRAIL_RES = 0.5, BLOOM = 8;
  var TRAIL_STOPS = [[239, 158, 170], [243, 186, 138], [236, 212, 134], [146, 208, 172], [146, 186, 232], [186, 164, 232]];
  function trailColor(u, lift) {
    var f = ((u / TRAIL_CYCLE) % 1 + 1) % 1 * TRAIL_STOPS.length, i = Math.floor(f), t = f - i;
    t = t * t * (3 - 2 * t);
    var a = TRAIL_STOPS[i], b = TRAIL_STOPS[(i + 1) % TRAIL_STOPS.length], L = lift || 0;
    var c = [0, 1, 2].map(function (k) { var v = a[k] + (b[k] - a[k]) * t; return Math.round(v + (255 - v) * L); });
    return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  }

  // 每支「笔」各自记着上一个点、当前笔画和颜色走到哪儿：
  // 鼠标 / 手指是一支，开场自动划过的是另一支，两边同时动也不会连到一起。
  Sky.prototype.trailTo = function (x, y, fresh, pen) {
    if (this.reduce) return;
    var auto = !!pen;
    if (!auto) pen = this.ptrPen || (this.ptrPen = { u: this.trailLen });
    var last = auto ? pen.last : this.last;
    if (fresh || !last || !pen.s) { pen.s = ++this.stroke; last = null; }
    if (last) {
      var d = Math.hypot(x - last.x, y - last.y);
      if (d < 3) return;
      pen.u += d;
      this.trailDist += d;
      if (!auto) {
        this.wiped += d;
        if (this.opts.onWipe) this.opts.onWipe(this.wiped);
      }
      // 偶尔落下一粒很淡的光
      if (this.trailDist > 70 && this.sparks.length < 16) {
        this.trailDist = 0;
        this.sparks.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 10, vy: -6 - Math.random() * 8, t: this.t, s: 1.2 + Math.random() * 1.2 });
      }
    }
    if (auto) pen.last = { x: x, y: y }; else this.last = { x: x, y: y };
    var tl = this.trail;
    tl.push({ x: x, y: y, t: this.t, s: pen.s, u: pen.u });
    if (tl.length > 200) tl.shift();
  };

  // Catmull-Rom 把稀疏的鼠标采样连成圆滑的中线，同时插值颜色位置和新旧程度
  function smoothStroke(pts) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i > 0 ? i - 1 : i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
      var steps = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 4));
      for (var k = 0; k < steps; k++) {
        var t = k / steps, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
          u: p1.u + (p2.u - p1.u) * t,
          e: p1.e + (p2.e - p1.e) * t,
        });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  Sky.prototype.drawTrail = function (x) {
    var tl = this.trail, n = tl.length, now = this.t, w = this.w, h = this.h;
    var W = this.w < 700 ? 18 : 22;
    x.save();
    if (n > 1) {
      // 按笔画分组，算出每个点的新旧程度
      // 两支笔的点在时间上是交错的，所以按笔画编号归组，而不是按前后相邻
      var strokes = [], byId = {}, cur, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      for (var i = 0; i < n; i++) {
        var q = tl[i], k = Math.max(0, 1 - (now - q.t) / TRAIL_LIFE);
        cur = byId[q.s];
        if (!cur) { cur = byId[q.s] = { s: q.s, pts: [] }; strokes.push(cur); }
        cur.pts.push({ x: q.x, y: q.y, u: q.u, e: k * k * (3 - 2 * k) });
        if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
        if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
      }
      var pad = W + BLOOM * 3;
      var bx = Math.max(0, Math.floor(minX - pad)), by = Math.max(0, Math.floor(minY - pad));
      var bx2 = Math.min(w, Math.ceil(maxX + pad)), by2 = Math.min(h, Math.ceil(maxY + pad));
      if (bx2 > bx && by2 > by) {
        // 半分辨率的色带画布
        var R = TRAIL_RES, tw = Math.max(1, Math.ceil(w * R)), th = Math.max(1, Math.ceil(h * R));
        var tc = this.trailCanvas || (this.trailCanvas = document.createElement("canvas"));
        if (tc.width !== tw || tc.height !== th) { tc.width = tw; tc.height = th; }
        var y = this.trailCtx || (this.trailCtx = tc.getContext("2d"));
        y.setTransform(R, 0, 0, R, 0, 0);
        y.clearRect(bx, by, bx2 - bx, by2 - by);

        for (var si = 0; si < strokes.length; si++) {
          var raw = strokes[si].pts;
          if (raw.length < 2) continue;
          var pts = smoothStroke(raw), m = pts.length;
          // 两遍：整条柔和的彩色，再在中间叠一道更浅的芯，看起来像光而不是颜料
          for (var pass = 0; pass < 2; pass++) {
          var wf = pass ? 0.38 : 1, lift = pass ? 0.5 : 0;
          var lx = new Array(m), ly = new Array(m), rx = new Array(m), ry = new Array(m);
          for (var j = 0; j < m; j++) {
            var a = pts[j > 0 ? j - 1 : j], b = pts[j < m - 1 ? j + 1 : j];
            var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
            // 头部最宽，往尾巴慢慢收细；刚落笔的一小段也略收一点，像笔尖
            var hw = W * 0.5 * wf * Math.pow(pts[j].e, 0.7);
            var nx = -dy / l * hw, ny = dx / l * hw;
            lx[j] = pts[j].x + nx; ly[j] = pts[j].y + ny;
            rx[j] = pts[j].x - nx; ry[j] = pts[j].y - ny;
          }
          for (var j2 = 1; j2 < m; j2++) {
            if (pts[j2].e <= 0.01 && pts[j2 - 1].e <= 0.01) continue;
            y.fillStyle = trailColor(pts[j2].u, lift);
            y.beginPath();
            y.moveTo(lx[j2 - 1], ly[j2 - 1]); y.lineTo(lx[j2], ly[j2]);
            y.lineTo(rx[j2], ry[j2]); y.lineTo(rx[j2 - 1], ry[j2 - 1]);
            y.closePath();
            y.fill();
            y.strokeStyle = y.fillStyle;      // 描一圈细边，盖住四边形之间的抗锯齿细缝
            y.lineWidth = 0.8;
            y.stroke();
          }
          // 笔头是圆的
          var hd = pts[m - 1];
          if (hd.e > 0.05) {
            y.fillStyle = trailColor(hd.u, lift);
            y.beginPath(); y.arc(hd.x, hd.y, W * 0.5 * wf * Math.pow(hd.e, 0.7), 0, 6.283); y.fill();
          }
          }
        }

        // 外面一圈很淡的晕：缩成很小的一张再放大
        var gw = Math.max(1, Math.ceil(w / BLOOM)), gh = Math.max(1, Math.ceil(h / BLOOM));
        var gc = this.glowCanvas || (this.glowCanvas = document.createElement("canvas"));
        if (gc.width !== gw || gc.height !== gh) { gc.width = gw; gc.height = gh; }
        var gx = this.glowCtx || (this.glowCtx = gc.getContext("2d"));
        var gbx = Math.floor(bx / BLOOM), gby = Math.floor(by / BLOOM);
        var gbw = Math.ceil(bx2 / BLOOM) - gbx, gbh = Math.ceil(by2 / BLOOM) - gby;
        gx.clearRect(gbx, gby, gbw, gbh);
        gx.drawImage(tc, gbx * BLOOM * R, gby * BLOOM * R, gbw * BLOOM * R, gbh * BLOOM * R, gbx, gby, gbw, gbh);

        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = "high";
        x.globalCompositeOperation = "screen";
        x.globalAlpha = 0.45;
        x.drawImage(gc, gbx, gby, gbw, gbh, gbx * BLOOM, gby * BLOOM, gbw * BLOOM, gbh * BLOOM);
        x.globalCompositeOperation = "source-over";
        x.globalAlpha = 0.58;
        x.drawImage(tc, bx * R, by * R, (bx2 - bx) * R, (by2 - by) * R, bx, by, bx2 - bx, by2 - by);
        x.globalAlpha = 1;
      }
    }

    // 落下的光：很小、很淡的圆点
    var spr = this.moteSprites && this.moteSprites[0];
    for (var mI = 0; mI < this.sparks.length; mI++) {
      var sp = this.sparks[mI], age = (now - sp.t) / 0.9, al = age < 0.25 ? age / 0.25 : 1 - (age - 0.25) / 0.75;
      if (al <= 0) continue;
      x.globalAlpha = al * 0.6;
      if (spr) {
        var rr = sp.s * 3;
        x.globalCompositeOperation = "lighter";
        x.drawImage(spr, sp.x - rr, sp.y - rr, rr * 2, rr * 2);
      } else {
        x.fillStyle = "#fff";
        x.beginPath(); x.arc(sp.x, sp.y, sp.s * 0.6, 0, 6.283); x.fill();
      }
    }
    x.restore();
  };

  window.Sky = Sky;
  const hero = document.getElementById("sky");
  const article = document.getElementById("post-sky");
  const skies = new Map();
  function activate(el) {
    if (!skies.has(el)) {
      const options = el === hero ? {
        glass: true, intro: true, pointerTarget: document.getElementById("top"),
        onWipe: function (distance) {
          if (distance > 700) document.getElementById("hero-hint").classList.add("is-done");
        }
      } : { glass: false };
      skies.set(el, new Sky(el, options));
    }
    Sky.current = skies.get(el);
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) activate(entry.target); });
    });
    observer.observe(hero);
    observer.observe(article);
  } else {
    const activatePage = () => activate(document.body.classList.contains("page-post") ? article : hero);
    activatePage();
    new MutationObserver(activatePage).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
})();
