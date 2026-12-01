/*!
 * Veggie Office — pixel plaza engine
 * Dot staff walk around, work, chat, and rush over when the plaza is tapped.
 */
(function (global) {
  'use strict';

  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  var GATHER_LINES = ['집합!', '보고 준비!', '네!', '다 왔습니다', '출동!', '준비 완료'];
  var IDLE_LINES = ['확인 중', '작성 중', '정리 중', '한 줄 요약 중', '보고서 정리'];

  function Plaza(canvas, bubbleLayer, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layer = bubbleLayer;
    this.sprites = [];
    this.bubbles = [];
    this.gathering = false;
    this.gatherUntil = 0;
    this.arrived = 0;
    this.reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onGather = opts.onGather || function () {};
    this.onArrive = opts.onArrive || function () {};
    this.speedFactor = this.reduced ? 0.45 : 1;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.env = document.createElement('canvas');
    this.w = 0;
    this.h = 0;
    this.wallH = 0;
    this.floorTop = 0;
    this.floorBottom = 0;
    this.timers = [];
    this.last = 0;
    this.visible = true;
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = null;

    var self = this;
    document.addEventListener('visibilitychange', function () {
      self.visible = !document.hidden;
      if (self.visible) {
        self.last = performance.now();
        if (!self.raf) self.raf = requestAnimationFrame(self.loop);
      }
    });
    if (global.ResizeObserver) {
      new ResizeObserver(function () { self.resize(); }).observe(canvas);
    } else {
      global.addEventListener('resize', function () { self.resize(); });
    }
    this.raf = requestAnimationFrame(this.loop);
  }

  Plaza.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || this.canvas.parentNode.clientWidth || 360));
    var h = Math.max(200, Math.round(rect.height || 320));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.wallH = Math.round(h * 0.38);
    this.floorTop = this.wallH + 42;
    this.floorBottom = h - 10;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.buildEnv();
    this.scale = w < 520 ? 2 : (w < 940 ? 3 : 4);
    this.placeSprites(true);
  };

  Plaza.prototype.buildEnv = function () {
    var w = this.w, h = this.h, dpr = this.dpr;
    var wallH = this.wallH;
    var c = this.env;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    var x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.imageSmoothingEnabled = false;

    function P(a, b, ww, hh, col) {
      x.fillStyle = col;
      x.fillRect(Math.round(a), Math.round(b), Math.round(ww), Math.round(hh));
    }

    /* wall */
    P(0, 0, w, wallH, '#2b3346');
    for (var i = 0; i < w; i += 56) P(i, 0, 28, wallH - 6, '#303a4f');

    /* windows */
    var winW = Math.max(58, Math.min(180, w * 0.17));
    var winH = Math.round(wallH * 0.52);
    var winY = Math.round(wallH * 0.2);
    var gap = (w - winW * 3) / 4;
    var winEdges = [];
    for (var k = 0; k < 3; k++) {
      var wx = Math.round(gap + k * (winW + gap));
      winEdges.push(wx);
      P(wx - 5, winY - 5, winW + 10, winH + 10, '#1a2130');
      var gd = x.createLinearGradient(0, winY, 0, winY + winH);
      gd.addColorStop(0, '#fff2d4');
      gd.addColorStop(0.5, '#ffd18e');
      gd.addColorStop(1, '#ef9f62');
      x.fillStyle = gd;
      x.fillRect(wx, winY, winW, winH);
      /* distant skyline */
      var baseY = winY + winH - 12;
      P(wx + winW * 0.08, baseY + 2, winW * 0.18, 10, 'rgba(146,96,60,0.16)');
      P(wx + winW * 0.3, baseY, winW * 0.12, 12, 'rgba(146,96,60,0.2)');
      P(wx + winW * 0.64, baseY + 4, winW * 0.22, 8, 'rgba(146,96,60,0.14)');
      /* soft clouds */
      P(wx + winW * 0.16, winY + winH * 0.22, winW * 0.22, 3, 'rgba(255,255,255,0.5)');
      P(wx + winW * 0.58, winY + winH * 0.4, winW * 0.16, 3, 'rgba(255,255,255,0.32)');
      /* mullions */
      P(wx + winW / 2 - 1, winY, 2, winH, '#1a2130');
      P(wx, winY + winH / 2 - 1, winW, 2, '#1a2130');
      /* curtains */
      P(wx - 10, winY - 6, 5, winH + 12, '#ead9bb');
      P(wx + winW + 5, winY - 6, 5, winH + 12, '#ead9bb');
      /* sill */
      P(wx - 11, winY + winH + 7, winW + 22, 4, '#212a3b');
    }

    /* pendant lamps between the windows */
    if (wallH > 80) {
      var lampXs = [
        (winEdges[0] + winW + winEdges[1]) / 2,
        (winEdges[1] + winW + winEdges[2]) / 2
      ];
      lampXs.forEach(function (lx) {
        P(lx - 1, 0, 2, 14, '#151b28');
        P(lx - 11, 14, 22, 5, '#d9a35a');
        P(lx - 7, 19, 14, 4, '#f2c987');
        P(lx - 3, 23, 6, 2, 'rgba(255,222,160,0.35)');
      });
    }

    /* baseboard + floor */
    P(0, wallH - 6, w, 6, '#1e2635');
    P(0, wallH, w, h - wallH, '#e9d5b6');
    var tileW = 36, tileH = 26;
    for (var ty = wallH; ty < h; ty += tileH) {
      for (var tx = 0; tx < w; tx += tileW) {
        var ix = Math.floor(tx / tileW), iy = Math.floor((ty - wallH) / tileH);
        if ((ix + iy) % 2 === 0) P(tx, ty, tileW, tileH, '#e3cbab');
      }
    }

    /* rug */
    var rugW = Math.min(w * 0.66, 660);
    var rugH = Math.min((h - wallH) * 0.5, 160);
    var rx = (w - rugW) / 2;
    var ry = wallH + (h - wallH) * 0.34;
    P(rx - 7, ry - 7, rugW + 14, rugH + 14, '#a9b795');
    P(rx, ry, rugW, rugH, '#cdd8ba');
    P(rx + 8, ry + 8, rugW - 16, 3, '#bccba8');
    P(rx + 8, ry + rugH - 11, rugW - 16, 3, '#bccba8');

    /* desks along the wall */
    var deskW = Math.min(130, w * 0.155);
    var deskY = wallH;
    [0.14, 0.5, 0.86].forEach(function (ratio) {
      var dx = Math.round(w * ratio - deskW / 2);
      P(dx, deskY, deskW, 8, '#9a7550');
      P(dx, deskY + 8, deskW, 20, '#71543a');
      P(dx, deskY + 8, deskW, 2, '#5e4530');
      P(dx + 6, deskY + 14, deskW - 12, 2, 'rgba(255,255,255,0.06)');
      /* monitor */
      var mx = dx + deskW / 2 - 17;
      P(mx - 2, deskY - 26, 38, 28, '#4a5772');
      P(mx, deskY - 24, 34, 21, '#1d2637');
      P(mx + 2, deskY - 21, 30, 16, '#84bad2');
      P(mx + 5, deskY - 18, 13, 2, 'rgba(255,255,255,0.65)');
      P(mx + 5, deskY - 13, 20, 2, 'rgba(255,255,255,0.35)');
      /* stand + keyboard on the desk top */
      P(mx + 15, deskY + 1, 4, 3, '#9aa6bb');
      P(mx + 7, deskY + 3, 20, 2, '#9aa6bb');
      P(mx + 2, deskY + 4, 26, 3, '#d9d3c4');
      /* mug + tray */
      P(dx + deskW - 22, deskY - 6, 7, 6, '#f3ead9');
      P(dx + deskW - 15, deskY - 5, 2, 3, '#f3ead9');
      P(dx + 10, deskY - 3, 16, 3, '#4c3826');
    });

    /* plants */
    function plant(px, py, sc) {
      P(px - 7 * sc, py - 10 * sc, 14 * sc, 10 * sc, '#b5714a');
      P(px - 7 * sc, py - 10 * sc, 14 * sc, 3 * sc, '#9d5c39');
      var leaves = ['#5f8a54', '#4e7745', '#6f9a5f'];
      for (var li = 0; li < 7; li++) {
        var ang = (li / 7) * Math.PI * 2;
        P(px + Math.cos(ang) * 7 * sc - 2, py - 14 * sc + Math.sin(ang) * 6 * sc, 4 * sc, 4 * sc, leaves[li % 3]);
      }
      P(px - 8 * sc, py - 22 * sc, 16 * sc, 8 * sc, '#4e7745');
    }
    plant(26, this.floorTop + 4, 1.15);
    plant(w - 26, this.floorTop + 4, 1.15);

    /* a couple of crates for depth */
    P(w * 0.42, wallH - 2, 26, 18, '#a67c52');
    P(w * 0.42, wallH + 6, 26, 2, '#8a6440');
  };

  Plaza.prototype.setMembers = function (list) {
    var self = this;
    this.sprites = list.map(function (m, i) {
      var s = {
        id: 's' + i,
        name: m.name,
        dept: m.dept,
        look: m.look,
        x: 0,
        y: 0,
        tx: 0,
        ty: 0,
        dir: 1,
        mode: 'roam',
        speed: rand(16, 30) * self.speedFactor,
        lean: 0,
        animTime: rand(0, 3),
        pauseUntil: 0,
        hop: 0,
        focus: null,
        arrived: false,
        seed: Math.random()
      };
      return s;
    });
    this.placeSprites(true);
  };

  Plaza.prototype.placeSprites = function (scatter) {
    var s, i;
    var minX = 16, maxX = this.w - 16;
    var top = this.floorTop + 6, bottom = this.floorBottom;
    for (i = 0; i < this.sprites.length; i++) {
      s = this.sprites[i];
      if (scatter || !s.x) {
        s.x = rand(minX, maxX);
        s.y = rand(top, bottom);
        s.tx = rand(minX, maxX);
        s.ty = rand(top, bottom);
      } else {
        s.x = clamp(s.x, minX, maxX);
        s.y = clamp(s.y, top, bottom);
        s.tx = clamp(s.tx, minX, maxX);
        s.ty = clamp(s.ty, top, bottom);
      }
    }
  };

  Plaza.prototype.clampPoint = function (x, y) {
    return {
      x: clamp(x, 18, this.w - 18),
      y: clamp(y, this.floorTop + 6, this.floorBottom)
    };
  };

  Plaza.prototype.gatherAt = function (x, y) {
    var p = this.clampPoint(x, y);
    var now = performance.now();
    var sp = this.sprites;
    this.gathering = true;
    this.gatherPoint = p;
    this.arrived = 0;
    this.gatherUntil = now + 4400;
    this.onGather({ total: sp.length });
    this.onArrive({ arrived: 0, total: sp.length });

    for (var i = 0; i < sp.length; i++) {
      var s = sp[i];
      /* formation: short rows facing the spot that was tapped */
      var perRow = 8;
      var row = Math.floor(i / perRow);
      var col = i % perRow;
      var inRow = Math.min(perRow, sp.length - row * perRow);
      var gapX = this.scale * 12 * 0.95;
      var gapY = this.scale * 18 * 0.68;
      var rows = Math.ceil(sp.length / perRow);
      var target = this.clampPoint(
        p.x + (col - (inRow - 1) / 2) * gapX + (row % 2 ? gapX * 0.45 : 0) + (s.seed - 0.5) * 4,
        p.y + (row - (rows - 1) / 2) * gapY + (s.seed - 0.5) * 3
      );
      s.tx = target.x;
      s.ty = target.y;
      s.focus = p;
      s.mode = 'gather';
      s.pauseUntil = 0;
      s.arrived = false;
      var dist = Math.hypot(s.tx - s.x, s.ty - s.y);
      s.speed = clamp(dist / 1.5, 55, 480) * (this.reduced ? 0.6 : 1);
      s.dir = target.x >= s.x ? 1 : -1;
    }

    var self = this;
    this.timers.push(setTimeout(function () {
      if (!self.gathering) return;
      var picks = [2, 8, 13, 19, 5, 16];
      picks.forEach(function (idx, n) {
        var sprite = sp[idx % sp.length];
        setTimeout(function () {
          if (!self.gathering) return;
          sprite.frame = 'wave';
          self.say(sprite, GATHER_LINES[Math.floor(Math.random() * GATHER_LINES.length)], 1900);
          setTimeout(function () { sprite.frame = null; }, 1400);
        }, n * 420);
      });
    }, 1000));
  };

  Plaza.prototype.say = function (s, text, ms) {
    if (!s || this.bubbles.length > 6) return;
    /* keep bubbles from stacking on top of each other */
    for (var i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (b.s && Math.abs(b.s.x - s.x) < 58 && Math.abs(b.s.y - s.y) < 26) return;
    }
    var el = document.createElement('div');
    el.className = 'bubble';
    el.textContent = text;
    this.layer.appendChild(el);
    this.bubbles.push({ el: el, s: s, until: performance.now() + (ms || 1700) });
  };

  Plaza.prototype.clearBubbles = function () {
    this.bubbles.forEach(function (b) { b.el.remove(); });
    this.bubbles = [];
  };

  Plaza.prototype.pickRoamTarget = function (s) {
    var t = this.clampPoint(rand(18, this.w - 18), rand(this.floorTop + 6, this.floorBottom));
    s.tx = t.x;
    s.ty = t.y;
    s.mode = 'roam';
    s.speed = rand(15, 30) * this.speedFactor;
    s.dir = s.tx >= s.x ? 1 : -1;
  };

  Plaza.prototype.update = function (now, dt) {
    var sp = this.sprites;
    var i, s;

    if (this.gathering && now > this.gatherUntil) {
      this.gathering = false;
      for (i = 0; i < sp.length; i++) {
        s = sp[i];
        s.mode = 'roam';
        s.arrived = false;
        s.frame = null;
        if (this.reduced) {
          s.tx = s.x;
          s.ty = s.y;
        } else {
          this.pickRoamTarget(s);
        }
      }
    }

    for (i = 0; i < sp.length; i++) {
      s = sp[i];
      var dx = s.tx - s.x;
      var dy = s.ty - s.y;
      var dist = Math.hypot(dx, dy);

      if (s.mode === 'gather' || s.mode === 'roam') {
        if (dist > 3) {
          var step = Math.min(dist, s.speed * dt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
          s.dir = dx >= 0 ? 1 : -1;
          s.animTime += dt * (s.mode === 'gather' ? 2.4 : 1);
          s.moving = true;
        } else {
          s.moving = false;
          if (s.mode === 'gather') {
            if (!s.arrived) {
              s.arrived = true;
              this.arrived++;
              this.onArrive({ arrived: this.arrived, total: sp.length });
              if (Math.random() < 0.45) s.hop = 1;
            }
            s.mode = 'gathered';
            if (s.focus) s.dir = s.focus.x >= s.x ? 1 : -1;
            s.animTime = 0;
            if (Math.random() < 0.35) s.frame = 'wave';
          } else {
            s.mode = 'pause';
            s.pauseUntil = now + rand(900, 3200);
            if (Math.random() < 0.22) {
              s.frame = 'wave';
              this.say(s, IDLE_LINES[Math.floor(Math.random() * IDLE_LINES.length)], 1500);
            }
          }
        }
      } else if (s.mode === 'pause') {
        if (now > s.pauseUntil) {
          s.frame = null;
          if (this.reduced) {
            s.pauseUntil = now + rand(4000, 9000);
          } else {
            this.pickRoamTarget(s);
          }
        }
      }
      if (s.hop > 0) s.hop = Math.max(0, s.hop - dt * 2.4);
    }

    /* bubbles follow their sprite */
    for (i = this.bubbles.length - 1; i >= 0; i--) {
      var b = this.bubbles[i];
      if (now > b.until || !b.s) {
        b.el.remove();
        this.bubbles.splice(i, 1);
        continue;
      }
      var bx = clamp(b.s.x, 44, this.w - 44);
      var by = b.s.y - this.scale * 18 - 12;
      b.el.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) translate(-50%,-100%)';
    }
  };

  Plaza.prototype.draw = function (now) {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.drawImage(this.env, 0, 0, this.w, this.h);

    var sp = this.sprites.slice().sort(function (a, b) { return a.y - b.y; });
    var sc = this.scale || 3;
    var spriteW = 12 * sc;
    var spriteH = 18 * sc;

    /* gathering spot marker */
    if (this.gathering && this.gatherPoint) {
      var pulse = (Math.sin(now / 260) + 1) / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 170,' + (0.45 + pulse * 0.35) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.gatherPoint.x, this.gatherPoint.y + 4, 26 + pulse * 8, 12 + pulse * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (var i = 0; i < sp.length; i++) {
      var s = sp[i];
      /* shadow */
      ctx.fillStyle = 'rgba(58,44,28,0.16)';
      ctx.fillRect(Math.round(s.x - spriteW * 0.28), Math.round(s.y - 2), Math.round(spriteW * 0.56), 4);

      var frame = 'idle';
      if (s.mode === 'gather' && s.moving) frame = (Math.floor(s.animTime * 6) % 2) ? 'walk2' : 'walk';
      else if (s.mode === 'roam' && s.moving) frame = (Math.floor(s.animTime * 4) % 2) ? 'walk2' : 'idle';
      if (s.frame) frame = s.frame;

      var img = global.VegSprites.canvas(s.look, frame, sc);
      var bob = 0;
      if (s.moving) bob = (Math.floor(s.animTime * 6) % 2) ? -Math.max(1, Math.round(sc / 2)) : 0;
      if (s.hop > 0) bob -= Math.round(Math.sin(s.hop * Math.PI) * sc * 1.4);

      var x = Math.round(s.x - spriteW / 2);
      var y = Math.round(s.y - spriteH) + bob;

      ctx.save();
      if (s.dir < 0) {
        ctx.translate(x + spriteW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, y);
      } else {
        ctx.drawImage(img, x, y);
      }
      ctx.restore();
    }
  };

  Plaza.prototype.loop = function (now) {
    this.raf = null;
    if (!this.visible) return;
    if (!this.last) this.last = now;
    var dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.update(now, dt);
    this.draw(now);
    this.raf = requestAnimationFrame(this.loop);
  };

  Plaza.prototype.destroy = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.timers.forEach(clearTimeout);
    this.clearBubbles();
  };

  global.VegPlaza = Plaza;
})(window);
