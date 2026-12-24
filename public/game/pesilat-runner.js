/*
 * Pesilat Runner — permainan lari tanpa akhir bertema Pagar Nusa.
 * Ditampilkan saat koneksi terputus atau terjadi kesalahan sistem.
 *
 * Ditulis tanpa framework agar bisa dipakai di halaman React (error boundary)
 * maupun di /offline.html yang disajikan service worker ketika jaringan putus.
 *
 * Pemakaian: const game = window.PesilatRunner.mount(elemen, { sprite: "/karakter/pesilat.webp" });
 *            game.destroy();
 */
(function () {
  "use strict";

  var HI_KEY = "pn-runner-hi";
  var COLORS = {
    sky: "#f7f5ee",
    hillFar: "#dcebdc",
    hillNear: "#bcdcc3",
    ground: "#0d6b38",
    groundDash: "#7fb892",
    bamboo: "#3f8f4f",
    bambooDark: "#2c6b3a",
    bambooNode: "#a7cf8a",
    rock: "#8d8a80",
    rockDark: "#6e6b62",
    cloud: "#ffffff",
    text: "#1f2a24",
    gold: "#d7a812",
  };

  // Fisika (satuan: piksel CSS & detik)
  var GRAVITY = 2500;
  var JUMP_V = 860;
  var SHORT_HOP_V = 380;
  var START_SPEED = 380;
  var MAX_SPEED = 820;
  var ACCEL = 9;

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function readHi() {
    try {
      return Number(localStorage.getItem(HI_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  function writeHi(v) {
    try {
      localStorage.setItem(HI_KEY, String(v));
    } catch {
      /* abaikan */
    }
  }

  function mount(container, opts) {
    opts = opts || {};
    var spriteSrc = opts.sprite || "/karakter/pesilat.webp";
    var H = opts.height || 230;

    var root = document.createElement("div");
    root.setAttribute("role", "application");
    root.setAttribute("aria-label", "Permainan Pesilat Runner. Tekan spasi atau ketuk untuk melompat.");
    root.tabIndex = 0;
    root.style.cssText =
      "position:relative;width:100%;height:" + H + "px;overflow:hidden;border-radius:16px;" +
      "background:" + COLORS.sky + ";touch-action:manipulation;user-select:none;-webkit-user-select:none;" +
      "-webkit-tap-highlight-color:transparent;cursor:pointer;outline:none;";

    var canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
    root.appendChild(canvas);

    // Sprite hanya dipakai untuk badan bagian atas; kaki digambar & dianimasikan di canvas.
    var sprite = new Image();
    sprite.src = spriteSrc;
    var torso = null; // canvas berisi sprite yang dipotong di garis bawah baju

    var overlay = document.createElement("div");
    overlay.style.cssText =
      "position:absolute;left:0;right:0;top:34px;display:flex;flex-direction:column;align-items:center;" +
      "gap:2px;text-align:center;pointer-events:none;font-family:inherit;color:" + COLORS.text + ";padding:0 16px;";
    root.appendChild(overlay);

    container.appendChild(root);

    var ctx = canvas.getContext("2d");
    var W = 0;
    var dpr = 1;
    var groundY = H - 34;

    // Ukuran pesilat: tinggi tetap, lebar mengikuti rasio gambar sprite
    var PH = Math.round(Math.min(104, H * 0.44));
    var PW = Math.round(PH * 0.57);
    var PX = 0;
    var runT = 0; // fase siklus lari (1 = satu siklus dua langkah)
    var air = 0; // 0 = menapak, 1 = pose melayang penuh

    var state = "ready"; // ready | running | over
    var speed = START_SPEED;
    var score = 0;
    var hi = readHi();
    var playerY = 0; // tinggi di atas tanah (positif = naik)
    var vy = 0;
    var jumpHeld = false;
    var obstacles = [];
    var clouds = [];
    var nextGap = 0;
    var groundOffset = 0;
    var hillOffset = 0;
    var flash = 0;
    var raf = 0;
    var last = 0;
    var destroyed = false;

    function resize() {
      W = Math.max(280, root.clientWidth);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      PX = Math.round(Math.min(90, W * 0.12));
      if (state !== "running") draw();
    }

    function reset() {
      speed = START_SPEED;
      score = 0;
      playerY = 0;
      vy = 0;
      obstacles = [];
      nextGap = W * 0.6;
      flash = 0;
    }

    function initClouds() {
      clouds = [];
      for (var i = 0; i < 4; i++) {
        clouds.push({ x: rand(0, Math.max(W, 600)), y: rand(18, H * 0.38), s: rand(0.7, 1.3) });
      }
    }

    function spawn() {
      var kind = Math.random() < 0.72 ? "bambu" : "batu";
      if (kind === "bambu") {
        var n = score < 150 ? 1 : score < 500 ? (Math.random() < 0.6 ? 1 : 2) : Math.ceil(rand(0, 3));
        var h = rand(30, score < 300 ? 46 : 58);
        var stalks = [];
        for (var i = 0; i < n; i++) stalks.push(h * rand(0.85, 1.1));
        obstacles.push({ kind: kind, x: W + 20, w: n * 13 + (n - 1) * 4, stalks: stalks, h: Math.max.apply(null, stalks) });
      } else {
        var w = rand(30, 44);
        obstacles.push({ kind: kind, x: W + 20, w: w, h: w * 0.58 });
      }
      // Jarak minimum aman = jarak horizontal selama satu lompatan penuh
      var airTime = (2 * JUMP_V) / GRAVITY;
      var minGap = speed * airTime * 0.8 + 50;
      nextGap = rand(minGap, minGap + speed * rand(0.35, 1.1));
    }

    function jump() {
      if (state === "ready") {
        state = "running";
        reset();
        last = 0;
        loop();
      } else if (state === "over") {
        if (flash > 0) return; // cegah langsung mulai ulang tanpa sengaja
        state = "running";
        reset();
        last = 0;
        loop();
      }
      if (state === "running" && playerY <= 0.5) {
        vy = JUMP_V;
        jumpHeld = true;
      }
    }

    function release() {
      jumpHeld = false;
      if (vy > SHORT_HOP_V) vy = SHORT_HOP_V; // lepas cepat = lompatan pendek
    }

    function hit() {
      var m = 0.26; // perkecil kotak tabrak agar terasa adil
      var px1 = PX + PW * m;
      var px2 = PX + PW * (1 - m);
      var pyBottom = groundY - playerY - 4;
      var pyTop = groundY - playerY - PH * 0.86;
      for (var i = 0; i < obstacles.length; i++) {
        var o = obstacles[i];
        var ox1 = o.x + 3;
        var ox2 = o.x + o.w - 3;
        var oyTop = groundY - o.h + 4;
        if (px2 > ox1 && px1 < ox2 && pyBottom > oyTop && pyTop < groundY) return true;
      }
      return false;
    }

    function update(dt) {
      speed = Math.min(MAX_SPEED, speed + ACCEL * dt);
      score += dt * speed * 0.04;

      // lompatan
      if (playerY > 0 || vy > 0) {
        var g = jumpHeld && vy > 0 ? GRAVITY * 0.78 : GRAVITY;
        vy -= g * dt;
        playerY += vy * dt;
        if (playerY <= 0) {
          playerY = 0;
          vy = 0;
        }
      }

      var dx = speed * dt;
      runT += dt * (1.9 + speed / 500);
      var airTarget = playerY > 0.5 ? 1 : 0;
      air += (airTarget - air) * Math.min(1, dt * (airTarget ? 14 : 22));
      groundOffset = (groundOffset + dx) % 40;
      hillOffset = (hillOffset + dx * 0.15) % 2000;
      for (var c = 0; c < clouds.length; c++) {
        clouds[c].x -= dx * 0.08 * clouds[c].s;
        if (clouds[c].x < -80) {
          clouds[c].x = W + rand(20, 200);
          clouds[c].y = rand(18, H * 0.38);
        }
      }

      for (var i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= dx;
        if (obstacles[i].x + obstacles[i].w < -10) obstacles.splice(i, 1);
      }
      nextGap -= dx;
      if (nextGap <= 0) spawn();

      if (hit()) {
        state = "over";
        flash = 0.5;
        var s = Math.floor(score);
        if (s > hi) {
          hi = s;
          writeHi(hi);
        }
      }
    }

    function drawHills(offset, color, amp, base, freq) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      for (var x = 0; x <= W; x += 8) {
        var t = (x + offset) * freq;
        var y = base - amp * (0.6 * Math.sin(t) + 0.4 * Math.sin(t * 2.3 + 1));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, groundY);
      ctx.closePath();
      ctx.fill();
    }

    function drawCloud(x, y, s) {
      ctx.fillStyle = COLORS.cloud;
      ctx.beginPath();
      ctx.arc(x, y, 11 * s, 0, Math.PI * 2);
      ctx.arc(x + 14 * s, y - 6 * s, 14 * s, 0, Math.PI * 2);
      ctx.arc(x + 30 * s, y, 11 * s, 0, Math.PI * 2);
      ctx.rect(x, y, 30 * s, 11 * s);
      ctx.fill();
    }

    function drawBamboo(o) {
      var x = o.x;
      for (var i = 0; i < o.stalks.length; i++) {
        var h = o.stalks[i];
        var top = groundY - h;
        ctx.fillStyle = COLORS.bamboo;
        ctx.fillRect(x, top, 13, h);
        ctx.fillStyle = COLORS.bambooDark;
        ctx.fillRect(x + 9, top, 4, h);
        // ruas bambu
        ctx.fillStyle = COLORS.bambooNode;
        for (var y = top + 12; y < groundY - 4; y += 14) ctx.fillRect(x - 1, y, 15, 2);
        // ujung runcing
        ctx.fillStyle = COLORS.bambooDark;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x + 13, top);
        ctx.lineTo(x + 13, top - 7);
        ctx.closePath();
        ctx.fill();
        x += 17;
      }
    }

    function drawRock(o) {
      var x = o.x;
      var w = o.w;
      var h = o.h;
      ctx.fillStyle = COLORS.rock;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.quadraticCurveTo(x + w * 0.05, groundY - h * 0.9, x + w * 0.45, groundY - h);
      ctx.quadraticCurveTo(x + w * 0.95, groundY - h * 0.95, x + w, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.rockDark;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.55, groundY);
      ctx.quadraticCurveTo(x + w * 0.8, groundY - h * 0.75, x + w, groundY);
      ctx.closePath();
      ctx.fill();
    }

    function pad(n) {
      var s = String(Math.floor(n));
      while (s.length < 5) s = "0" + s;
      return s;
    }

    function draw() {
      if (!W) return;
      ctx.fillStyle = COLORS.sky;
      ctx.fillRect(0, 0, W, H);

      for (var c = 0; c < clouds.length; c++) drawCloud(clouds[c].x, clouds[c].y, clouds[c].s);
      drawHills(hillOffset * 0.6, COLORS.hillFar, 22, groundY - 48, 0.008);
      drawHills(hillOffset, COLORS.hillNear, 14, groundY - 18, 0.013);

      // tanah
      ctx.fillStyle = COLORS.ground;
      ctx.fillRect(0, groundY, W, 3);
      ctx.fillStyle = COLORS.groundDash;
      for (var x = -groundOffset; x < W; x += 40) {
        ctx.fillRect(x, groundY + 10, 14, 2);
        ctx.fillRect(x + 22, groundY + 20, 8, 2);
      }

      for (var i = 0; i < obstacles.length; i++) {
        if (obstacles[i].kind === "bambu") drawBamboo(obstacles[i]);
        else drawRock(obstacles[i]);
      }

      // bayangan pesilat
      var shadowW = PW * 0.7 * Math.max(0.4, 1 - playerY / 180);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.beginPath();
      ctx.ellipse(PX + PW / 2, groundY + 2, shadowW / 2, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // skor
      ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(31,42,36,0.45)";
      ctx.fillText("TERBAIK " + pad(hi), W - 14 - 72, 12);
      ctx.fillStyle = COLORS.text;
      ctx.fillText(pad(score), W - 14, 12);

      drawPlayer();
      renderOverlay();
    }

    // ---------- rig pesilat ----------
    // Semua ukuran di bawah dalam satuan sprite (tinggi sprite = 260), titik (0,0) = tanah di bawah PX.
    var S_H = 260;
    var HIP_X = 74; // posisi pinggul pada sprite
    var HIP_Y_SPRITE = 138;
    var HIP_H = 113; // tinggi pinggul dari tanah saat berlari
    var THIGH = 60;
    var SHIN = 60;
    var ANKLE_H = 9;
    var STRIDE = 36; // jangkauan telapak di depan/belakang pinggul saat menapak
    var STANCE = 0.38; // porsi siklus kaki menapak tanah
    var PANTS_NEAR = "#2b2b2b";
    var PANTS_FAR = "#141414";
    var OUTLINE = "#0b0b0b";
    var SKIN = "#e0a684";
    var SKIN_FAR = "#c48a6a";
    var SKIN_LINE = "#6b3a26";

    function smooth(t) {
      return t * t * (3 - 2 * t);
    }
    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function buildTorso() {
      var nw = sprite.naturalWidth;
      var nh = sprite.naturalHeight;
      if (!nw || !nh) return;
      var c = document.createElement("canvas");
      c.width = nw;
      c.height = nh;
      var g = c.getContext("2d");
      var u = nh / S_H;
      // potong miring mengikuti garis bawah baju (belakang lebih tinggi dari depan)
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(nw, 0);
      g.lineTo(nw, 152 * u);
      g.lineTo(0, 127 * u);
      g.closePath();
      g.clip();
      g.drawImage(sprite, 0, 0);
      torso = c;
    }

    // Posisi pergelangan kaki (relatif pinggul, sumbu x ke depan) & sudut telapak untuk fase q (0..1)
    function footAt(q) {
      var x, lift, ang;
      if (q < STANCE) {
        // menapak: telapak bergerak lurus ke belakang mengikuti tanah
        var s = q / STANCE;
        x = STRIDE - 2 * STRIDE * s;
        lift = 0;
        ang = s < 0.15 ? -0.18 * (1 - s / 0.15) : s > 0.7 ? ((s - 0.7) / 0.3) * 0.55 : 0;
      } else {
        // mengayun: tumit menendang ke belakang-atas, lutut maju, lalu menjejak lagi
        var t = (q - STANCE) / (1 - STANCE);
        x = -STRIDE + 2 * STRIDE * smooth(t) - 8 * Math.sin(Math.PI * t) * (1 - t);
        lift = 46 * Math.sin(Math.PI * Math.pow(t, 0.8));
        ang = t < 0.45 ? 0.55 + 0.5 * Math.sin((Math.PI * t) / 0.45) : lerp(0.55, -0.18, (t - 0.45) / 0.55);
      }
      return { x: x, y: lift, a: ang };
    }

    function drawLeg(g, hipX, hipY, foot, near) {
      var ax = hipX + foot.x;
      var ay = -ANKLE_H - foot.y;
      var dx = ax - hipX;
      var dy = ay - hipY;
      var d = Math.sqrt(dx * dx + dy * dy);
      var maxD = THIGH + SHIN - 0.5;
      if (d > maxD) {
        ax = hipX + (dx / d) * maxD;
        ay = hipY + (dy / d) * maxD;
        dx = ax - hipX;
        dy = ay - hipY;
        d = maxD;
      }
      var base = Math.atan2(dy, dx);
      var cosA = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d);
      var alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
      var ka = base - alpha; // lutut selalu menekuk ke depan
      var kx = hipX + Math.cos(ka) * THIGH;
      var ky = hipY + Math.sin(ka) * THIGH;

      // telapak kaki (digambar dulu supaya ujung celana menutupi pergelangan)
      g.save();
      g.translate(ax, ay);
      g.rotate(foot.a);
      g.beginPath();
      g.moveTo(-9, -4);
      g.quadraticCurveTo(-12, 6, -6, ANKLE_H);
      g.lineTo(24, ANKLE_H);
      g.quadraticCurveTo(30, ANKLE_H - 1, 27, 3);
      g.quadraticCurveTo(14, 0, 6, -6);
      g.closePath();
      g.fillStyle = near ? SKIN : SKIN_FAR;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = SKIN_LINE;
      g.stroke();
      g.restore();

      // celana: garis tepi gelap lalu isi
      g.lineCap = "round";
      g.lineJoin = "round";
      var cx = ax - Math.cos(Math.atan2(ay - ky, ax - kx)) * 5;
      var cy = ay - Math.sin(Math.atan2(ay - ky, ax - kx)) * 5;
      g.beginPath();
      g.moveTo(hipX, hipY);
      g.lineTo(kx, ky);
      g.lineTo(cx, cy);
      g.strokeStyle = OUTLINE;
      g.lineWidth = 28;
      g.stroke();
      g.strokeStyle = near ? PANTS_NEAR : PANTS_FAR;
      g.lineWidth = 23;
      g.stroke();
      if (near) {
        // lipatan kain tipis agar celana tidak terlihat datar
        g.beginPath();
        g.moveTo(lerp(hipX, kx, 0.35), lerp(hipY, ky, 0.35) - 4);
        g.lineTo(lerp(hipX, kx, 0.85), lerp(hipY, ky, 0.85) - 6);
        g.strokeStyle = "rgba(255,255,255,0.09)";
        g.lineWidth = 3;
        g.stroke();
      }
    }

    function drawPlayer() {
      if (!torso) return;
      var k = PH / S_H;
      var SW = (S_H * sprite.naturalWidth) / sprite.naturalHeight;
      var p = runT - Math.floor(runT);
      var running = state !== "over";

      // pinggul paling rendah saat telapak tepat di bawah badan, paling tinggi saat melayang
      var drop = 4 * Math.cos(2 * Math.PI * (2 * p - STANCE));
      var hipH = HIP_H - drop * (1 - air);
      var hipY = -hipH;

      var fa = footAt(p);
      var fb = footAt((p + 0.5) % 1);
      if (air > 0) {
        // pose melompat: lutut depan terangkat, kaki belakang menjulur
        var up = vy > 0 ? 1 : 0.6;
        fa = { x: lerp(fa.x, 30, air), y: lerp(fa.y, 58 * up + 20, air), a: lerp(fa.a, -0.1, air) };
        fb = { x: lerp(fb.x, -30, air), y: lerp(fb.y, 34, air), a: lerp(fb.a, 0.9, air) };
      }
      var tilt = 0;
      if (running) {
        tilt = Math.sin(2 * Math.PI * 2 * p) * 1.2 * (1 - air) - air * (vy / JUMP_V) * 6;
      } else {
        tilt = 12;
      }

      ctx.save();
      if (!running && "filter" in ctx) ctx.filter = "grayscale(1) brightness(1.15)";
      ctx.translate(PX, groundY + 3 - playerY);
      ctx.scale(k, k);
      ctx.translate(HIP_X, 0);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(-HIP_X, 0);

      drawLeg(ctx, HIP_X - 4, hipY + 2, fb, false);
      drawLeg(ctx, HIP_X, hipY, fa, true);

      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(torso, 0, hipY - HIP_Y_SPRITE, SW, S_H);
      ctx.restore();
    }

    var lastOverlay = "";
    function renderOverlay() {
      var key = state + (state === "over" ? Math.floor(score) : "");
      if (key === lastOverlay) return;
      lastOverlay = key;
      var touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      var aksi = touch ? "Ketuk layar" : "Tekan Spasi / ↑";
      if (state === "ready") {
        overlay.innerHTML =
          '<div style="font-weight:800;font-size:15px;">Pesilat siap berlari!</div>' +
          '<div style="font-size:13px;opacity:.7;">' + aksi + " untuk mulai &amp; melompati rintangan</div>";
      } else if (state === "over") {
        overlay.innerHTML =
          '<div style="font-weight:800;font-size:16px;letter-spacing:.04em;color:' + COLORS.ground + ';">TERJATUH!</div>' +
          '<div style="font-size:13px;opacity:.75;">Skor ' + Math.floor(score) + " · " + aksi + " untuk bangkit lagi</div>";
      } else {
        overlay.innerHTML = "";
      }
    }

    function loop() {
      if (destroyed) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function (now) {
        if (destroyed) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        if (state === "running") {
          update(dt);
          draw();
          loop();
        } else if (state === "over") {
          flash = Math.max(0, flash - dt);
          draw();
          if (flash > 0) loop();
        }
      });
    }

    // ---------- input ----------
    function isTyping(e) {
      var el = e.target;
      return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    }
    function onKeyDown(e) {
      if (isTyping(e)) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        // jangan ganggu tombol yang sedang difokus
        if (e.code === "Space" && document.activeElement && document.activeElement.tagName === "BUTTON") return;
        e.preventDefault();
        if (!e.repeat) jump();
      }
    }
    function onKeyUp(e) {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") release();
    }
    function onPointerDown(e) {
      e.preventDefault();
      root.focus({ preventScroll: true });
      jump();
    }
    function onPointerUp() {
      release();
    }
    function onVisibility() {
      if (document.hidden) {
        last = 0;
        jumpHeld = false;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    root.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    document.addEventListener("visibilitychange", onVisibility);

    var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(root);
    else window.addEventListener("resize", resize);

    resize();
    initClouds();
    reset();
    draw();
    function onSpriteLoad() {
      if (sprite.naturalWidth && sprite.naturalHeight) PW = Math.round((PH * sprite.naturalWidth) / sprite.naturalHeight);
      buildTorso();
      draw();
    }
    if (sprite.complete && sprite.naturalWidth) onSpriteLoad();
    else sprite.addEventListener("load", onSpriteLoad);

    // Animasi "pemanasan" di layar awal agar pesilat terlihat hidup
    var idleRaf = 0;
    function idle(now) {
      if (destroyed) return;
      if (state === "ready") {
        runT = now / 1000 * 1.5;
        draw();
      }
      idleRaf = requestAnimationFrame(idle);
    }
    idleRaf = requestAnimationFrame(idle);

    return {
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(raf);
        cancelAnimationFrame(idleRaf);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        document.removeEventListener("visibilitychange", onVisibility);
        if (ro) ro.disconnect();
        else window.removeEventListener("resize", resize);
        if (root.parentNode) root.parentNode.removeChild(root);
      },
    };
  }

  window.PesilatRunner = { mount: mount };
})();
