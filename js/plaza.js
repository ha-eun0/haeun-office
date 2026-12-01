/*!
 * Veggie Office — pixel office floor engine
 * 8 department rooms on one floor plan. Everyone works inside their own room,
 * wears a cream name tag, and rushes over when someone taps the floor.
 */
(function (global) {
  'use strict';

  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  var GATHER_LINES = ['집합!', '보고 준비!', '네!', '다 왔습니다', '출동!', '준비 완료'];
  var IDLE_LINES = ['확인 중', '작성 중', '정리 중', '한 줄 요약 중', '보고서 정리'];
  var RETURN_LINES = ['복귀!', '자리로 갑니다', '이어서 작업'];

  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

  /* one palette per department so the rooms read apart at a glance */
  var DEPT_STYLE = {
    main: { accent: '#c1803a', floor: '#f7e9d2', tile: '#efdcc0', ink: '#6b4a24', bar: '#e8cfa8' },
    side: { accent: '#c9905e', floor: '#f8ead9', tile: '#f0dcc6', ink: '#7a5433', bar: '#ecd6bb' },
    finance: { accent: '#c0645a', floor: '#f9e7e2', tile: '#f2dbd3', ink: '#7d3f38', bar: '#eed0c8' },
    health: { accent: '#6f8f5e', floor: '#eff2e2', tile: '#e4e9d1', ink: '#4a6136', bar: '#dbe4c5' },
    career: { accent: '#5f7f96', floor: '#eaf0f2', tile: '#dde7ea', ink: '#3f5b66', bar: '#d3e1e6' },
    culture: { accent: '#8a6a8f', floor: '#f3eaf1', tile: '#e9dbe7', ink: '#5c4260', bar: '#e2d2de' },
    beauty: { accent: '#c98f9a', floor: '#f9eaea', tile: '#f3dcdf', ink: '#7b4a54', bar: '#eed6d9' },
    relations: { accent: '#9a7a5f', floor: '#f5ebda', tile: '#ecdfc8', ink: '#644a33', bar: '#e7d8bd' }
  };
  var DEFAULT_STYLE = { accent: '#8a7a68', floor: '#f5eee0', tile: '#eee3cf', ink: '#5b4a35', bar: '#e6dbc5' };

  function rrect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function Plaza(canvas, bubbleLayer, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layer = bubbleLayer;
    this.sprites = [];
    this.zones = [];
    this.bubbles = [];
    this.gathering = false;
    this.gatherUntil = 0;
    this.arrived = 0;
    this.reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onGather = opts.onGather || function () {};
    this.onArrive = opts.onArrive || function () {};
    this.onReturn = opts.onReturn || function () {};
    this.speedFactor = this.reduced ? 0.45 : 1;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.env = document.createElement('canvas');
    this.w = 0;
    this.h = 0;
    this.cssH = 0;
    this.layout = null;
    this.timers = [];
    this.last = 0;
    this.visible = true;
    this.hover = null;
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

    canvas.addEventListener('mousemove', function (ev) {
      var pt = self.pointFromEvent(ev);
      var hit = self.pick(pt.x, pt.y);
      self.hover = hit;
      canvas.style.cursor = hit.type === 'dept' ? 'pointer' : 'crosshair';
    });
    canvas.addEventListener('mouseleave', function () {
      self.hover = null;
      canvas.style.cursor = '';
    });

    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- geometry */

  Plaza.prototype.geometry = function (w) {
    var cols, scale, zoneH;
    if (w >= 880) { cols = 4; scale = 6; zoneH = 336; }
    else if (w >= 620) { cols = 2; scale = 5; zoneH = 276; }
    else { cols = 2; scale = 3; zoneH = 190; }
    var rows = 8 / cols;
    var padX = cols === 4 ? 14 : 8;
    var padTop = w >= 620 ? 44 : 36;
    var padBottom = w >= 620 ? 38 : 32;
    var gap = cols === 4 ? 10 : 8;
    var zoneW = (w - padX * 2 - gap * (cols - 1)) / cols;
    var totalH = Math.round(padTop + padBottom + rows * zoneH + gap * (rows - 1));
    var headerH = scale >= 6 ? 27 : (scale === 5 ? 25 : 21);
    var labelFont = scale >= 6 ? 11 : (scale === 5 ? 10 : 9);
    return {
      cols: cols, rows: rows, pad: padX, padTop: padTop, padBottom: padBottom, gap: gap,
      zoneW: zoneW, zoneH: zoneH, totalH: totalH, scale: scale,
      headerH: headerH, labelFont: labelFont, labelH: Math.round(labelFont + 6)
    };
  };

  Plaza.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || this.canvas.parentNode.clientWidth || 360));
    var g = this.geometry(w);
    if (this.cssH !== g.totalH) {
      this.cssH = g.totalH;
      this.canvas.style.height = g.totalH + 'px';
      rect = this.canvas.getBoundingClientRect();
    }
    var h = Math.round(rect.height || g.totalH);
    if (w === this.w && h === this.h && this.zones.length) return;
    this.w = w;
    this.h = h;
    this.layout = g;
    this.scale = g.scale;
    this.labelFont = g.labelFont;
    this.labelH = g.labelH;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.buildZones();
    this.assignSlots(true);
    this.buildEnv();
  };

  /* ---------------------------------------------------------------- members */

  Plaza.prototype.setMembers = function (list) {
    var order = [], byDept = {};
    (list || []).forEach(function (m) {
      var key = m.dept || 'etc';
      if (!byDept[key]) { byDept[key] = []; order.push(key); }
      byDept[key].push(m);
    });
    this.deptOrder = order;
    this.deptMembers = byDept;

    var self = this;
    this.sprites = (list || []).map(function (m, i) {
      return {
        id: 's' + i,
        name: m.name,
        dept: m.dept,
        look: m.look,
        x: 0,
        y: 0,
        tx: 0,
        ty: 0,
        home: { x: 0, y: 0 },
        dir: 1,
        mode: 'pause',
        moving: false,
        speed: rand(14, 26) * self.speedFactor,
        animTime: rand(0, 3),
        pauseUntil: 0,
        hop: 0,
        focus: null,
        arrived: false,
        frame: null,
        seed: Math.random(),
        labelW: 0,
        _label: null
      };
    });

    this.buildZones();
    this.assignSlots(true);
    this.buildEnv();
    this.measureLabels();
  };

  Plaza.prototype.buildZones = function () {
    if (!this.layout || !this.deptMembers) { this.zones = []; return; }
    var g = this.layout;
    var self = this;
    var zones = [];
    this.deptOrder.forEach(function (id, i) {
      var col = i % g.cols;
      var row = Math.floor(i / g.cols);
      var list = self.deptMembers[id] || [];
      zones.push({
        id: id,
        no: (list[0] && list[0].deptNo) || String(i + 1).padStart(2, '0'),
        name: (list[0] && list[0].deptName) || id,
        count: list.length,
        x: Math.round(g.pad + col * (g.zoneW + g.gap)),
        y: Math.round(g.padTop + row * (g.zoneH + g.gap)),
        w: Math.round(g.zoneW),
        h: Math.round(g.zoneH),
        headerH: g.headerH,
        style: DEPT_STYLE[id] || DEFAULT_STYLE,
        sprites: self.sprites.filter(function (s) { return s.dept === id; })
      });
    });
    this.zones = zones;
    this.zoneById = {};
    zones.forEach(function (z) { self.zoneById[z.id] = z; });
  };

  /* a reserved spot per member keeps the room tidy and the name tags apart */
  Plaza.prototype.assignSlots = function (place) {
    if (!this.zones || !this.zones.length) return;
    var s = this.scale;
    var spriteH = 18 * s;
    var labelH = this.labelH || 17;

    this.zones.forEach(function (z) {
      var n = z.sprites.length;
      if (!n) return;
      var innerPadX = Math.max(12, s * 2);
      var innerL = z.x + innerPadX;
      var innerR = z.x + z.w - innerPadX;
      var innerW = Math.max(60, innerR - innerL);
      var maxPerRow = Math.max(2, Math.floor(innerW / (12 * s * 1.06)));
      var perRow = Math.max(1, Math.min(n, maxPerRow, 3));
      var rows = Math.ceil(n / perRow);

      var furn = Math.round(s * 4.6);
      var feetTop = z.y + z.headerH + furn + spriteH;
      var feetBottom = z.y + z.h - labelH - 8;
      if (feetBottom - feetTop < spriteH * 0.4) {
        feetTop = z.y + z.headerH + 8 + spriteH * 0.55;
        feetBottom = z.y + z.h - labelH - 6;
      }

      z.sprites.forEach(function (sp, i) {
        var row = Math.floor(i / perRow);
        var col = i % perRow;
        var inRow = Math.min(perRow, n - row * perRow);
        var fx = innerL + innerW * ((col + 0.5) / inRow);
        var fy = rows === 1
          ? (feetTop + feetBottom) / 2
          : feetTop + (feetBottom - feetTop) * (row / (rows - 1));
        sp.home = { x: fx, y: fy };
        if (place || !sp.tx) {
          sp.x = fx;
          sp.y = fy;
          sp.tx = fx;
          sp.ty = fy;
          sp.mode = 'pause';
          sp.pauseUntil = performance.now() + rand(200, 2600);
        } else {
          sp.tx = fx;
          sp.ty = fy;
          sp.mode = 'return';
        }
        sp.roamX = Math.max(6, Math.min(innerW / (perRow * 2) - 6, s * 3));
        sp.roamY = Math.max(4, s * 1.4);
        sp.zone = z;
      });
    });
  };

  Plaza.prototype.measureLabels = function () {
    var ctx = this.ctx;
    ctx.save();
    ctx.font = '700 ' + this.labelFont + 'px ' + FONT;
    this.sprites.forEach(function (s) {
      s.labelW = Math.ceil(ctx.measureText(s.name).width);
    });
    ctx.restore();
  };

  /* --------------------------------------------------------------- environment */

  Plaza.prototype.buildEnv = function () {
    if (!this.w || !this.h) return;
    var w = this.w, h = this.h, dpr = this.dpr;
    var c = this.env;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    var x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.imageSmoothingEnabled = false;
    x.textBaseline = 'middle';

    /* partition backdrop */
    x.fillStyle = '#232b3b';
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.045)';
    for (var gy = 6; gy < h; gy += 14) {
      for (var gx = 6; gx < w; gx += 14) x.fillRect(gx, gy, 1, 1);
    }

    var self = this;
    this.zones.forEach(function (z) { self.drawZone(x, z); });

    /* floor-plan captions in the frame bands (the HUD chips and hint sit here too) */
    var g = this.layout;
    if (!g) return;
    x.textBaseline = 'middle';
    if (w >= 620) {
      x.fillStyle = 'rgba(247, 239, 223, 0.36)';
      x.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      x.textAlign = 'left';
      x.fillText('8 ROOMS · ' + this.sprites.length + ' STAFF · NAME TAG ON', g.pad, h - g.padBottom / 2 + 1);
      x.textAlign = 'right';
      x.fillStyle = 'rgba(247, 239, 223, 0.4)';
      x.fillText('OFFICE FLOOR PLAN · 8 DEPARTMENTS', w - g.pad, g.padTop / 2 + 1);
    }
  };

  Plaza.prototype.drawZone = function (x, z) {
    var s = this.scale;
    var st = z.style;

    /* shadow + floor */
    x.fillStyle = 'rgba(6, 10, 18, 0.42)';
    rrect(x, z.x + 2, z.y + 4, z.w, z.h, 12);
    x.fill();

    x.fillStyle = st.floor;
    rrect(x, z.x, z.y, z.w, z.h, 12);
    x.fill();

    x.save();
    rrect(x, z.x, z.y, z.w, z.h, 12);
    x.clip();

    /* checker tiles */
    var tw = Math.max(22, Math.round(s * 4.4));
    var th = Math.max(18, Math.round(s * 3.2));
    x.fillStyle = st.tile;
    for (var ty = z.y + z.headerH; ty < z.y + z.h; ty += th) {
      for (var tx = z.x; tx < z.x + z.w; tx += tw) {
        var ix = Math.round((tx - z.x) / tw);
        var iy = Math.round((ty - z.y - z.headerH) / th);
        if ((ix + iy) % 2 === 0) x.fillRect(tx, ty, tw, th);
      }
    }

    /* header band */
    x.fillStyle = st.bar;
    x.fillRect(z.x, z.y, z.w, z.headerH);
    x.fillStyle = st.accent;
    x.fillRect(z.x, z.y, z.w, Math.max(3, Math.round(s * 0.5)));
    x.fillStyle = 'rgba(43, 51, 70, 0.10)';
    x.fillRect(z.x, z.y + z.headerH - 1, z.w, 1);

    /* furniture band: desk, monitor, plant */
    this.drawFurniture(x, z);
    x.restore();

    /* frame */
    x.strokeStyle = 'rgba(43, 51, 70, 0.14)';
    x.lineWidth = 1;
    rrect(x, z.x + 0.5, z.y + 0.5, z.w - 1, z.h - 1, 12);
    x.stroke();

    /* header text: number chip + name + headcount */
    var topBar = Math.max(3, Math.round(s * 0.5));
    var cy = z.y + topBar + (z.headerH - topBar) / 2;
    var chipW = Math.round(z.headerH * 0.62);
    var chipH = z.headerH - topBar - 8;
    x.fillStyle = st.accent;
    rrect(x, z.x + 7, z.y + topBar + 4, chipW, chipH, 4);
    x.fill();
    x.fillStyle = '#fffaf0';
    x.font = '800 ' + Math.round(chipH * 0.66) + 'px ' + FONT;
    x.textAlign = 'center';
    x.fillText(z.no, z.x + 7 + chipW / 2, cy + 0.5);

    var nameFont = s >= 6 ? 13 : (s === 5 ? 12 : 11);
    x.fillStyle = st.ink;
    x.font = '800 ' + nameFont + 'px ' + FONT;
    x.textAlign = 'left';
    x.fillText(z.name, z.x + 7 + chipW + 6, cy + 0.5);

    x.fillStyle = 'rgba(43, 51, 70, 0.52)';
    x.font = '700 ' + Math.round(nameFont * 0.82) + 'px ' + FONT;
    x.textAlign = 'right';
    x.fillText(z.count + '명', z.x + z.w - 9, cy + 1);

    /* floor edge highlight */
    x.fillStyle = 'rgba(255, 255, 255, 0.35)';
    x.fillRect(z.x + 12, z.y + z.headerH, z.w - 24, 1);
  };

  Plaza.prototype.drawFurniture = function (x, z) {
    var s = this.scale;
    var innerL = z.x + 10;
    var innerR = z.x + z.w - 10;
    var innerW = innerR - innerL;
    var deskY = z.y + z.headerH + Math.round(s * 2.6);
    var deskCount = z.w > 230 ? 2 : 1;
    var deskW = Math.min(innerW * 0.42, s * 10);
    var deskH = Math.max(5, Math.round(s * 1.5));

    for (var i = 0; i < deskCount; i++) {
      var dx = deskCount === 1
        ? innerL + (innerW - deskW) / 2
        : innerL + innerW * (i === 0 ? 0.06 : 0.54);
      /* desk top + body */
      x.fillStyle = '#9a7550';
      x.fillRect(dx, deskY, deskW, Math.max(2, Math.round(s * 0.5)));
      x.fillStyle = '#7a5a3d';
      x.fillRect(dx, deskY + Math.max(2, Math.round(s * 0.5)), deskW, deskH);
      x.fillStyle = '#5e4530';
      x.fillRect(dx, deskY + Math.max(2, Math.round(s * 0.5)), deskW, 1);

      /* monitor */
      var mw = Math.max(10, Math.round(s * 3.4));
      var mh = Math.max(7, Math.round(s * 2.4));
      var mx = dx + deskW / 2 - mw / 2;
      var my = deskY - mh + 1;
      x.fillStyle = '#4a5772';
      x.fillRect(mx - 1, my - 1, mw + 2, mh + 2);
      x.fillStyle = '#1d2637';
      x.fillRect(mx, my, mw, mh);
      x.fillStyle = '#84bad2';
      x.fillRect(mx + 1, my + 1, mw - 2, mh - 3);
      x.fillStyle = 'rgba(255,255,255,0.55)';
      x.fillRect(mx + 2, my + 2, Math.max(3, mw * 0.4), 1);
      x.fillStyle = '#9aa6bb';
      x.fillRect(mx + mw / 2 - 1, my + mh + 1, 2, 1);

      /* mug */
      x.fillStyle = '#f3ead9';
      x.fillRect(dx + deskW - Math.max(6, s * 1.4), deskY - Math.max(4, s), Math.max(4, s * 0.9), Math.max(4, s * 0.9));
    }

    /* plant in the far corner */
    var px = innerR - Math.max(9, s * 2);
    var py = deskY + deskH;
    var pw = Math.max(8, s * 1.9);
    x.fillStyle = '#b5714a';
    x.fillRect(px - pw / 2, py - pw * 0.55, pw, pw * 0.55);
    x.fillStyle = '#4e7745';
    x.fillRect(px - pw * 0.55, py - pw * 1.05, pw * 1.1, pw * 0.5);
    x.fillStyle = '#5f8a54';
    x.fillRect(px - pw * 0.3, py - pw * 1.35, pw * 0.6, pw * 0.4);
  };

  /* ------------------------------------------------------------------ motion */

  Plaza.prototype.pointFromEvent = function (ev) {
    var rect = this.canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (this.w / Math.max(1, rect.width)),
      y: (ev.clientY - rect.top) * (this.h / Math.max(1, rect.height))
    };
  };

  Plaza.prototype.pick = function (x, y) {
    for (var i = 0; i < this.zones.length; i++) {
      var z = this.zones[i];
      if (x < z.x || x > z.x + z.w) continue;
      /* the name plate opens the department; the floor calls everyone over */
      if (y >= z.y && y <= z.y + z.headerH + 2) return { type: 'dept', zone: z };
      if (y > z.y + z.headerH && y <= z.y + z.h) return { type: 'room', zone: z };
    }
    return { type: 'floor', zone: null };
  };

  Plaza.prototype.clampPoint = function (x, y) {
    return {
      x: clamp(x, 30, this.w - 30),
      y: clamp(y, 30, this.h - 30)
    };
  };

  Plaza.prototype.gatherAt = function (x, y) {
    if (!this.sprites.length) return;
    var p = this.clampPoint(x, y);
    var now = performance.now();
    var sp = this.sprites;
    var s = this.scale;
    this.gathering = true;
    this.gatherPoint = p;
    this.arrived = 0;
    this.gatherUntil = now + 4400;
    this.onGather({ total: sp.length });
    this.onArrive({ arrived: 0, total: sp.length });

    /* formation wide enough that the name tags still do not stack */
    var perRow = clamp(Math.floor((this.w - 70) / (12 * s * 1.15)), 3, 8);
    var rows = Math.ceil(sp.length / perRow);
    var gapX = Math.min(12 * s * 1.02, (this.w - 80) / Math.max(1, perRow - 1));
    var gapY = Math.max(this.labelH + 8, 18 * s * 0.78);

    /* keep the whole crowd (heads and name tags) inside the floor */
    var band = this.layout || { padTop: 40, padBottom: 36 };
    var span = (rows - 1) * gapY;
    for (var guard = 0; guard < 60 && p.y - span / 2 - 18 * s < band.padTop + (band.headerH || 27) + 6; guard++) p.y += 4;
    for (var guard2 = 0; guard2 < 60 && p.y + span / 2 + this.labelH + 6 > this.h - band.padBottom; guard2++) p.y -= 4;

    for (var i = 0; i < sp.length; i++) {
      var sprite = sp[i];
      var row = Math.floor(i / perRow);
      var col = i % perRow;
      var inRow = Math.min(perRow, sp.length - row * perRow);
      var target = this.clampPoint(
        p.x + (col - (inRow - 1) / 2) * gapX,
        p.y + (row - (rows - 1) / 2) * gapY
      );
      sprite.tx = target.x;
      sprite.ty = target.y;
      sprite.focus = p;
      sprite.mode = 'gather';
      sprite.pauseUntil = 0;
      sprite.arrived = false;
      var dist = Math.hypot(sprite.tx - sprite.x, sprite.ty - sprite.y);
      sprite.speed = clamp(dist / 1.35, 60, 520) * (this.reduced ? 0.6 : 1);
      sprite.dir = target.x >= sprite.x ? 1 : -1;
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
    var maxBubbles = this.w < 620 ? 3 : 5;
    if (!s || this.bubbles.length >= maxBubbles) return;
    var minGap = 12 * (this.scale || 3) * 1.05;
    for (var i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (b.s && Math.abs(b.s.x - s.x) < minGap && Math.abs(b.s.y - s.y) < 30) return;
    }
    var el = document.createElement('div');
    el.className = 'bubble';
    el.textContent = text;
    this.layer.appendChild(el);
    this.bubbles.push({
      el: el, s: s, until: performance.now() + (ms || 1700),
      w: el.offsetWidth || 60, h: el.offsetHeight || 22
    });
  };

  Plaza.prototype.clearBubbles = function () {
    this.bubbles.forEach(function (b) { b.el.remove(); });
    this.bubbles = [];
  };

  Plaza.prototype.roam = function (s) {
    var hx = s.home.x, hy = s.home.y;
    s.tx = clamp(hx + rand(-1, 1) * (s.roamX || 8), 24, this.w - 24);
    s.ty = clamp(hy + rand(-1, 1) * (s.roamY || 5), 24, this.h - 24);
    s.mode = 'roam';
    s.speed = rand(11, 22) * this.speedFactor;
    s.dir = s.tx >= s.x ? 1 : -1;
  };

  Plaza.prototype.goHome = function (s) {
    s.tx = s.home.x;
    s.ty = s.home.y;
    s.mode = 'return';
    var dist = Math.hypot(s.tx - s.x, s.ty - s.y);
    s.speed = clamp(dist / 1.5, 34, 260) * (this.reduced ? 0.7 : 1);
    s.dir = s.tx >= s.x ? 1 : -1;
    s.arrived = false;
  };

  Plaza.prototype.update = function (now, dt) {
    var sp = this.sprites;
    var i, s;

    if (this.gathering && now > this.gatherUntil) {
      this.gathering = false;
      this.onReturn({ total: sp.length });
      for (i = 0; i < sp.length; i++) {
        s = sp[i];
        s.frame = null;
        s.focus = null;
        if (this.reduced) {
          s.x = s.tx = s.home.x;
          s.y = s.ty = s.home.y;
          s.mode = 'pause';
          s.pauseUntil = now + rand(3000, 7000);
        } else {
          this.goHome(s);
        }
      }
      var self = this;
      this.timers.push(setTimeout(function () {
        for (var k = 0; k < 3; k++) {
          var pick = sp[Math.floor(Math.random() * sp.length)];
          if (pick) self.say(pick, RETURN_LINES[Math.floor(Math.random() * RETURN_LINES.length)], 1500);
        }
      }, 2600));
    }

    for (i = 0; i < sp.length; i++) {
      s = sp[i];
      var dx = s.tx - s.x;
      var dy = s.ty - s.y;
      var dist = Math.hypot(dx, dy);

      if (s.mode === 'gather' || s.mode === 'roam' || s.mode === 'return') {
        if (dist > 3) {
          var step = Math.min(dist, s.speed * dt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
          s.dir = dx >= 0 ? 1 : -1;
          s.animTime += dt * (s.mode === 'return' ? 1.6 : (s.mode === 'gather' ? 2.4 : 1));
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
          } else if (s.mode === 'return') {
            s.mode = 'pause';
            s.pauseUntil = now + rand(1800, 4600);
            s.frame = null;
          } else {
            s.mode = 'pause';
            s.pauseUntil = now + rand(1400, 4400);
            if (Math.random() < 0.26) {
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
          } else if (Math.random() < 0.14) {
            /* glance around the room before heading back to the desk */
            s.dir = -s.dir;
            s.pauseUntil = now + 900;
          } else {
            this.roam(s);
          }
        }
      }
      if (s.hop > 0) s.hop = Math.max(0, s.hop - dt * 2.4);
    }

    for (i = this.bubbles.length - 1; i >= 0; i--) {
      var b = this.bubbles[i];
      if (now > b.until || !b.s) {
        b.el.remove();
        this.bubbles.splice(i, 1);
        continue;
      }
      var bx = clamp(b.s.x, b.w / 2 + 4, this.w - b.w / 2 - 4);
      var by = b.s.y - this.scale * 18 - 16;
      /* lift the bubble above any name tag it would cover */
      for (var lift = 0; lift < 3; lift++) {
        var hit = false;
        for (var k = 0; k < sp.length; k++) {
          var other = sp[k];
          if (other === b.s || !other._label) continue;
          var lb = other._label;
          var x0 = bx - b.w / 2, y0 = by - b.h, x1 = bx + b.w / 2, y1 = by;
          if (x0 < lb.x + lb.w && x1 > lb.x && y0 < lb.y + lb.h && y1 > lb.y) { hit = true; break; }
        }
        if (!hit) break;
        by -= 18;
      }
      if (by < 12) by = 12;
      b.el.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) translate(-50%,-100%)';
    }
  };

  /* -------------------------------------------------------------------- draw */

  Plaza.prototype.placeLabels = function (list) {
    var placed = [];
    var h = this.labelH;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var w = s.labelW + 10;
      var cx = clamp(s.x, w / 2 + 3, this.w - w / 2 - 3);
      var cy = s.y + 2;
      var tries = 0;
      var hit = true;
      while (hit && tries < 3) {
        hit = false;
        for (var k = 0; k < placed.length; k++) {
          var p = placed[k];
          if (cx - w / 2 < p.x + p.w && cx + w / 2 > p.x && cy < p.y + p.h && cy + h > p.y) { hit = true; break; }
        }
        if (hit) { cy += h + 1; tries++; }
      }
      var box = { x: cx - w / 2, y: cy, w: w, h: h };
      s._label = box;
      placed.push(box);
    }
  };

  Plaza.prototype.drawLabels = function (list) {
    var ctx = this.ctx;
    ctx.save();
    ctx.font = '700 ' + this.labelFont + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < list.length; i++) {
      var b = list[i]._label;
      if (!b) continue;
      ctx.fillStyle = 'rgba(24, 30, 44, 0.22)';
      rrect(ctx, b.x + 1, b.y + 2, b.w, b.h, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 252, 244, 0.95)';
      rrect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(43, 51, 70, 0.18)';
      ctx.lineWidth = 1;
      rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4);
      ctx.stroke();
      ctx.fillStyle = '#25303f';
      ctx.fillText(list[i].name, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    }
    ctx.restore();
  };

  Plaza.prototype.draw = function (now) {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.drawImage(this.env, 0, 0, this.w, this.h);

    /* hover: whole room softly lights up, the name plate calls for a click */
    if (this.hover && this.hover.zone) {
      var hz = this.hover.zone;
      ctx.fillStyle = this.hover.type === 'dept' ? 'rgba(255, 240, 210, 0.20)' : 'rgba(255, 250, 236, 0.07)';
      rrect(ctx, hz.x, hz.y, hz.w, hz.h, 12);
      ctx.fill();
      if (this.hover.type === 'dept') {
        ctx.strokeStyle = 'rgba(255, 226, 170, 0.85)';
        ctx.lineWidth = 2;
        rrect(ctx, hz.x + 1, hz.y + 1, hz.w - 2, hz.h - 2, 11);
        ctx.stroke();
      }
    }

    var sp = this.sprites.slice().sort(function (a, b) { return a.y - b.y; });
    var sc = this.scale || 3;
    var spriteW = 12 * sc;
    var spriteH = 18 * sc;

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
      ctx.fillStyle = 'rgba(58,44,28,0.15)';
      ctx.fillRect(Math.round(s.x - spriteW * 0.26), Math.round(s.y - 2), Math.round(spriteW * 0.52), Math.max(3, Math.round(sc / 2)));

      var frame = 'idle';
      if (s.mode === 'gather' && s.moving) frame = (Math.floor(s.animTime * 6) % 2) ? 'walk2' : 'walk';
      else if ((s.mode === 'roam' || s.mode === 'return') && s.moving) frame = (Math.floor(s.animTime * 4) % 2) ? 'walk2' : 'idle';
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

    this.placeLabels(sp);
    this.drawLabels(sp);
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
