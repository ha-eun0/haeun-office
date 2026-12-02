/*!
 * Veggie Office — 3D isometric office stage
 * The plate is a generated 3D clay diorama of the office. Eight department
 * partitions are mapped onto it; every staff member stands inside their own
 * partition with a name tag at their feet, and tapping a partition opens that
 * department. Two plates are used: a wide one for landscape screens and a tall
 * one for phones, so the office always fills the frame without cropping rooms.
 */
(function (global) {
  'use strict';

  var PAD = 0;

  /* ---------------------------------------------------------------- scenes */
  /* rect  : clickable partition area   [x, y, w, h]  (image px)
     band  : where staff stand          [x0, x1, baseY, slope, topY]
     label : department name plate      [x, y] (centre, image px)            */
  var SCENES = {
    wide: {
      w: 1672, h: 941, src: 'assets/office-wide',
      zones: [
        { id: 'finance',   rect: [190, 156, 442, 168],  band: [230, 580, 270, 0.036, 200], label: [400, 321] },
        { id: 'main',      rect: [650, 164, 342, 160],  band: [676, 960, 272, 0.041, 190], label: [818, 318] },
        { id: 'health',    rect: [1014, 168, 322, 190], band: [1040, 1310, 300, 0.045, 210], label: [1176, 344] },
        { id: 'side',      rect: [148, 324, 438, 206],  band: [180, 546, 468, 0.049, 350], label: [366, 521] },
        { id: 'career',    rect: [1098, 358, 344, 186], band: [1126, 1414, 480, 0.047, 380], label: [1272, 528] },
        { id: 'culture',   rect: [138, 530, 424, 300],  band: [164, 512, 748, 0.062, 620], label: [336, 806] },
        { id: 'relations', rect: [616, 530, 352, 292],  band: [644, 936, 736, 0.058, 590], label: [790, 796] },
        { id: 'beauty',    rect: [1128, 544, 364, 292], band: [1154, 1444, 752, 0.058, 610], label: [1300, 810] }
      ]
    },
    tall: {
      w: 941, h: 1672, src: 'assets/office-tall',
      zones: [
        { id: 'finance',   rect: [100, 232, 330, 276], band: [130, 406, 440, 0.05, 330], label: [270, 512] },
        { id: 'health',    rect: [502, 232, 340, 292], band: [530, 816, 448, 0.05, 340], label: [674, 528] },
        { id: 'side',      rect: [94, 508, 336, 286],  band: [122, 406, 726, 0.05, 600], label: [268, 796] },
        { id: 'career',    rect: [500, 524, 348, 270], band: [530, 824, 730, 0.05, 600], label: [674, 798] },
        { id: 'relations', rect: [88, 794, 342, 322],  band: [116, 404, 1046, 0.05, 880], label: [264, 1120] },
        { id: 'main',      rect: [498, 794, 350, 330], band: [526, 830, 1056, 0.05, 880], label: [674, 1130] },
        { id: 'culture',   rect: [84, 1116, 344, 340], band: [112, 404, 1376, 0.05, 1200], label: [264, 1460] },
        { id: 'beauty',    rect: [500, 1124, 356, 336], band: [528, 834, 1378, 0.05, 1200], label: [674, 1464] }
      ]
    }
  };

  var LINES = ['확인 중', '보고 준비!', '작성 중', '한 줄 요약 중', '자리 지킴!', '정리 중', '공유 완료!'];
  var GREET = ['네!', '보고 준비!', '확인 중!', '다 왔습니다!'];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* text width helper (for name tags) */
  var measurer = document.createElement('canvas').getContext('2d');
  function textWidth(text, font) {
    measurer.font = font;
    return measurer.measureText(text).width;
  }

  function Office(root, opts) {
    this.root = root;
    this.opts = opts || {};
    this.members = [];
    this.zones = [];
    this.sprites = [];
    this.sceneKey = null;
    this.timers = [];
    this.build();
  }

  var OP = Office.prototype;

  OP.build = function () {
    var root = this.root;
    root.classList.add('office');
    root.innerHTML =
      '<div class="office-fit">' +
        '<picture class="office-plate">' +
          '<source data-src-webp type="image/webp">' +
          '<img decoding="async" alt="8개 부서가 파티션으로 나뉜 3D 아이소메트릭 채소 오피스">' +
        '</picture>' +
        '<div class="office-zones"></div>' +
        '<div class="office-staff"></div>' +
        '<div class="office-labels"></div>' +
        '<div class="office-bubbles"></div>' +
      '</div>';
    this.fit = root.querySelector('.office-fit');
    this.img = root.querySelector('img');
    this.src = root.querySelector('source');
    this.zoneLayer = root.querySelector('.office-zones');
    this.staffLayer = root.querySelector('.office-staff');
    this.labelLayer = root.querySelector('.office-labels');
    this.bubbleLayer = root.querySelector('.office-bubbles');

    var self = this;
    if ('ResizeObserver' in global) {
      this.ro = new ResizeObserver(function () { self.relayout(); });
      this.ro.observe(root);
    }
    global.addEventListener('resize', function () { self.relayout(); });

    this.clock = setInterval(function () { self.ambient(); }, 9000);
    this.timers.push(this.clock);
    setTimeout(function () { self.ambient(2200); }, 2600);
  };

  OP.setData = function (data) {
    this.data = data;
    this.members = [];
    var self = this;
    data.departments.forEach(function (d) {
      d.members.forEach(function (m, i) {
        self.members.push({ name: m.name, look: m.look, dept: d.id, deptName: d.name, no: d.no, lead: m.name === d.lead, idx: i });
      });
    });
    this.mountScene();
  };

  OP.pickScene = function () {
    var box = this.root.getBoundingClientRect();
    return box.height > box.width * 1.02 ? 'tall' : 'wide';
  };

  OP.mountScene = function (force) {
    var key = this.pickScene();
    if (key === this.sceneKey && !force) { this.relayout(); return; }
    this.sceneKey = key;
    var scene = SCENES[key];
    this.scene = scene;
    this.src.setAttribute('srcset', scene.src + '.webp');
    this.img.src = scene.src + '.jpg';
    this.img.width = scene.w;
    this.img.height = scene.h;
    this.renderZones();
    this.renderStaff();
    this.relayout();
  };

  OP.renderZones = function () {
    var scene = this.scene, self = this;
    this.zoneLayer.innerHTML = '';
    this.labelLayer.innerHTML = '';
    this.zones = [];

    scene.zones.forEach(function (z) {
      var d = self.dept(z.id);
      var btn = el('button', 'office-zone');
      btn.type = 'button';
      btn.dataset.id = z.id;
      btn.setAttribute('aria-label', d.name + ' 상세 보기, ' + d.members.length + '명');
      btn.style.left = pct(z.rect[0], scene.w);
      btn.style.top = pct(z.rect[1], scene.h);
      btn.style.width = pct(z.rect[2], scene.w);
      btn.style.height = pct(z.rect[3], scene.h);
      btn.appendChild(el('span', 'zone-floor'));
      self.zoneLayer.appendChild(btn);

      var lab = el('button', 'zone-label');
      lab.type = 'button';
      lab.dataset.id = z.id;
      lab.setAttribute('aria-label', d.name + ' 상세 보기');
      lab.innerHTML = '<b>' + d.no + '</b><i>' + d.name + '</i>';
      lab.style.left = pct(z.label[0], scene.w);
      lab.style.top = pct(z.label[1], scene.h);
      lab.addEventListener('click', function (ev) { ev.stopPropagation(); self.pick(z.id); });
      lab.addEventListener('mouseenter', function () { self.hello(z.id, true); self.hot(z.id, true); });
      lab.addEventListener('mouseleave', function () { self.hot(z.id, false); });
      lab.addEventListener('focus', function () { self.hello(z.id, true); self.hot(z.id, true); });
      lab.addEventListener('blur', function () { self.hot(z.id, false); });
      self.labelLayer.appendChild(lab);

      z.btn = btn; z.label = lab;
      self.zones.push(z);

      btn.addEventListener('click', function () { self.pick(z.id); });
      btn.addEventListener('mouseenter', function () { self.hello(z.id, true); self.hot(z.id, true); });
      btn.addEventListener('mouseleave', function () { self.hot(z.id, false); });
      btn.addEventListener('focus', function () { self.hello(z.id, true); self.hot(z.id, true); });
      btn.addEventListener('blur', function () { self.hot(z.id, false); });
    });
  };

  OP.renderStaff = function () {
    var self = this;
    this.staffLayer.innerHTML = '';
    this.sprites = [];
    this.members.forEach(function (m, i) {
      var node = el('div', 'staff');
      node.dataset.dept = m.dept;
      node.dataset.name = m.name;
      node.innerHTML =
        '<span class="staff-figure">' + global.VegChibi.svg(m.look) + '</span>' +
        '<span class="staff-tag">' + m.name + '</span>';
      node.style.animationDelay = (i * 60) + 'ms';
      var sp = { node: node, m: m, label: node.querySelector('.staff-tag') };
      node.querySelector('.staff-figure').style.setProperty('--bob', (2.2 + (i % 5) * 0.35).toFixed(2) + 's');
      node.querySelector('.staff-figure').style.setProperty('--delay', ((i % 7) * -0.6).toFixed(2) + 's');
      self.staffLayer.appendChild(node);
      self.sprites.push(sp);
    });
  };

  OP.relayout = function () {
    if (!this.scene) return;
    var scene = this.scene;
    var box = this.root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    /* a rotated phone or a resized window may need the other plate */
    var key = this.pickScene();
    if (key !== this.sceneKey) { this.mountScene(); return; }
    var scale = Math.min(box.width / scene.w, box.height / scene.h);
    var w = Math.round(scene.w * scale);
    var h = Math.round(scene.h * scale);
    this.fit.style.width = w + 'px';
    this.fit.style.height = h + 'px';
    this.fit.style.left = Math.round((box.width - w) / 2) + 'px';
    this.fit.style.top = Math.round((box.height - h) / 2) + 'px';
    this.scale = scale;
    this.stageW = w;
    this.stageH = h;
    this.layoutStaff();
    this.layoutLabels();
  };

  OP.layoutStaff = function () {
    var W = this.stageW, H = this.stageH;
    var k = this.scale;                          /* image px -> css px */
    /* a phone held sideways leaves very little room: keep the map readable,
       drop the per-person tags and let a tap open the details instead */
    var tiny = H < 340;
    this.root.classList.toggle('office--tiny', tiny);
    /* dot sprites: 16 × 24 grid, kept small so every room keeps its people
       and tags inside the partition */
    var sh = tiny ? clamp(k * 42, 14, 22) : clamp(k * 46, 22, 32);
    var sw = sh * (16 / 24);
    var fs = clamp(sh * 0.21, 8, 10);            /* tag font size */
    var tagH = Math.round(fs * 1.6);
    this.spriteH = sh; this.tagH = tagH; this.fs = fs;

    var self = this;
    /* size first so the real tag widths can be measured */
    this.sprites.forEach(function (s) {
      s.node.style.width = sw + 'px';
      s.node.style.height = sh + 'px';
      s.node.style.fontSize = fs + 'px';
    });
    this.sprites.forEach(function (s) {
      s.tw = (s.label.offsetWidth || Math.round(fs * 3.6)) + 3;
    });

    var gapX = Math.max(5, Math.round(sh * 0.18));
    var pitch = Math.round(sh + tagH + Math.max(2, sh * 0.06));

    this.zones.forEach(function (z) {
      var list = self.sprites.filter(function (s) { return s.m.dept === z.id; });
      if (!list.length) return;
      var x0 = z.band[0] * k, x1 = z.band[1] * k, base = z.band[2] * k, slope = z.band[3];
      var usable = x1 - x0;

      var rows = null;
      for (var R = 1; R <= 4; R++) {
        var cand = distribute(list, R);
        var widest = 0;
        cand.forEach(function (r) { widest = Math.max(widest, rowWidth(r, sw, gapX)); });
        if (widest <= usable) { rows = cand; break; }
      }
      if (!rows) rows = distribute(list, 4);

      rows.forEach(function (row, ri) {
        var widths = row.map(function (s) { return Math.max(sw * 0.55, s.tw); });
        var rw = widths.reduce(function (a, b) { return a + b; }, 0) + gapX * (row.length - 1);
        var cursor = x0 + (usable - rw) / 2;
        row.forEach(function (s, i) {
          var wd = widths[i];
          var cx = cursor + wd / 2;
          cursor += wd + gapX;
          var feetY = base - ri * pitch + (cx - x0) * slope;
          s.x = cx; s.y = feetY;
          s.node.style.left = (cx / W * 100) + '%';
          s.node.style.top = (feetY / H * 100) + '%';
          s.node.style.zIndex = String(1000 + Math.round(feetY));
        });
      });
    });

    this.root.style.setProperty('--sprite-h', sh + 'px');
  };

  OP.layoutLabels = function () {
    var W = this.stageW;
    var fs = clamp(W * 0.0079, 8.2, 10.5);
    var self = this;
    this.zones.forEach(function (z) {
      var d = self.dept(z.id);
      z.label.style.fontSize = fs + 'px';
      /* flip the plate for the lower row so it never sits over the room */
      z.label.classList.toggle('is-below', !!z.below);
    });
    this.labelFont = fs;
  };

  OP.hot = function (id, on) {
    this.zones.forEach(function (z) {
      if (z.id === id) z.label.classList.toggle('is-hot', !!on);
    });
  };

  OP.dept = function (id) {
    return this.data.departments.filter(function (d) { return d.id === id; })[0];
  };

  OP.pick = function (id) {
    this.hello(id, false);
    if (this.opts.onPick) this.opts.onPick(id);
  };

  OP.hello = function (id, hover) {
    var self = this;
    var list = this.sprites.filter(function (s) { return s.m.dept === id; });
    if (!list.length) return;
    list.forEach(function (s, i) {
      s.node.classList.remove('is-greet');
      void s.node.offsetWidth;
      s.node.style.setProperty('--greet-delay', (i * 90) + 'ms');
      s.node.classList.add('is-greet');
    });
    if (!hover || !this.hovered) {
      this.say(list[Math.floor(Math.random() * list.length)], GREET[Math.floor(Math.random() * GREET.length)], 2200);
    }
    this.hovered = id;
    setTimeout(function () { self.hovered = null; }, 400);
  };

  OP.ambient = function (delay) {
    if (document.hidden) return;
    var self = this;
    if (this.ambientTimer) clearTimeout(this.ambientTimer);
    this.ambientTimer = setTimeout(function () {
      if (document.hidden) return;
      var pool = self.sprites.filter(function (s) {
        return !self.bubbles || !self.bubbles.some(function (b) { return b.sprite === s; });
      });
      if (!pool.length) return;
      var s = pool[Math.floor(Math.random() * pool.length)];
      self.say(s, LINES[Math.floor(Math.random() * LINES.length)], 2600);
    }, delay || 0);
  };

  OP.say = function (sprite, text, ms) {
    if (!sprite) return;
    var self = this;
    this.bubbles = this.bubbles || [];
    if (this.bubbles.length > 2) {
      var old = this.bubbles.shift();
      if (old.node.parentNode) old.node.parentNode.removeChild(old.node);
    }
    var node = el('div', 'bubble');
    node.textContent = text;
    node.style.left = (sprite.x / this.scene.w * 100) + '%';
    node.style.top = ((sprite.y - this.spriteH * 0.98 - 3) / this.scene.h * 100) + '%';
    node.style.fontSize = Math.max(9, this.tagFont ? parseFloat(this.tagFont.split(' ')[1]) * 1.02 : 10) + 'px';
    node.style.zIndex = String(3000 + Math.round(sprite.y));
    this.bubbleLayer.appendChild(node);
    var rec = { sprite: sprite, node: node };
    this.bubbles.push(rec);
    requestAnimationFrame(function () { node.classList.add('is-in'); });
    setTimeout(function () {
      node.classList.remove('is-in');
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
        self.bubbles = self.bubbles.filter(function (b) { return b !== rec; });
      }, 260);
    }, ms || 2400);
  };

  /* debug helper used by the visual checks */
  OP.geometry = function () {
    return {
      sceneKey: this.sceneKey,
      stage: { w: this.stageW, h: this.fit ? this.fit.offsetHeight : 0 },
      spriteH: this.spriteH,
      tags: this.sprites.map(function (s) {
        var r = s.label.getBoundingClientRect();
        return { name: s.m.name, dept: s.m.dept, x: r.left, y: r.top, w: r.width, h: r.height, feetX: s.x, feetY: s.y };
      })
    };
  };

  function distribute(list, rows) {
    var n = list.length;
    var counts = [];
    for (var i = 0; i < rows; i++) counts.push(Math.floor(n / rows));
    var rem = n % rows;
    for (var j = 0; j < rem; j++) counts[rows - 1 - j] += 1;   /* extra heads go to the back rows */
    var out = [], idx = 0;
    counts.forEach(function (c) { out.push(list.slice(idx, idx + c)); idx += c; });
    return out.filter(function (r) { return r.length; });
  }

  function rowWidth(row, sw, gap) {
    var total = 0;
    row.forEach(function (s) { total += Math.max(sw * 0.55, s.tw || 0); });
    return total + gap * Math.max(0, row.length - 1);
  }

  function pct(v, total) { return (v / total * 100).toFixed(3) + '%'; }

  var TAG_FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

  global.VegOffice = {
    mount: function (root, opts) { return new Office(root, opts); },
    scenes: SCENES
  };
})(window);
