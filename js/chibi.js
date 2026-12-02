/*!
 * Veggie Office — dot (pixel-art) office workers
 * Draws a 2-head-tall pixel character on a 16 × 24 grid from the `look`
 * object in data/daily-office.json: hair style + colour, skin tone, outfit
 * type + colour, shirt, tie and glasses. Pixels are emitted as a few merged
 * <path> runs with crisp edges, so the sprite stays sharp at any size and
 * needs no image files.
 */
(function (global) {
  'use strict';

  var W = 16, H = 24;
  var LINE = '#2a1e18';

  var SKIN = {
    light: { base: '#f7d3b6', shade: '#e2b192', light: '#ffe6cf' },
    mid: { base: '#eec3a0', shade: '#d29d78', light: '#fadcc1' },
    tan: { base: '#d9a97f', shade: '#ba875f', light: '#eec49c' }
  };

  var EYE = '#2b1e18';
  var WHITE = '#fffdf6';
  var SHOE = '#3a302a';
  
  function shade(hex, amt) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
    if (!m) return hex;
    var c = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)].map(function (v) {
      var n = amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
      return Math.max(0, Math.min(255, Math.round(n)));
    });
    return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  function mix(a, b, t) {
    var pa = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(a || '');
    var pb = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(b || '');
    if (!pa || !pb) return a;
    var out = [1, 2, 3].map(function (i) {
      var va = parseInt(pa[i], 16), vb = parseInt(pb[i], 16);
      return ('0' + Math.round(va + (vb - va) * t).toString(16)).slice(-2);
    });
    return '#' + out.join('');
  }

  /* ---------------------------------------------------------------- canvas */
  function Sprite(w, h) {
    this.w = w;
    this.h = h;
    this.c = [];
    for (var i = 0; i < w * h; i++) this.c.push(null);
  }

  Sprite.prototype.set = function (x, y, col) {
    x = Math.round(x); y = Math.round(y);
    if (!col || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.c[y * this.w + x] = col;
  };
  Sprite.prototype.rect = function (x, y, w, h, col) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, col);
  };
  Sprite.prototype.row = function (y, x0, x1, col) {
    for (var x = x0; x <= x1; x++) this.set(x, y, col);
  };
  Sprite.prototype.rows = function (y0, y1, x0, x1, col) {
    for (var y = y0; y <= y1; y++) this.row(y, x0, x1, col);
  };

  /* 1px dark outline around the whole silhouette */
  Sprite.prototype.outline = function (col) {
    var add = [];
    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        if (this.c[y * this.w + x]) continue;
        var hit =
          (x > 0 && this.c[y * this.w + x - 1]) ||
          (x < this.w - 1 && this.c[y * this.w + x + 1]) ||
          (y > 0 && this.c[(y - 1) * this.w + x]) ||
          (y < this.h - 1 && this.c[(y + 1) * this.w + x]);
        if (hit) add.push(x, y);
      }
    }
    for (var i = 0; i < add.length; i += 2) this.c[add[i + 1] * this.w + add[i]] = col;
  };

  /* merged horizontal runs, grouped per colour */
  Sprite.prototype.svg = function () {
    var groups = {}, order = [];
    for (var y = 0; y < this.h; y++) {
      var x = 0;
      while (x < this.w) {
        var col = this.c[y * this.w + x];
        if (!col) { x++; continue; }
        var x0 = x;
        while (x < this.w && this.c[y * this.w + x] === col) x++;
        if (!groups[col]) { groups[col] = []; order.push(col); }
        groups[col].push('M' + x0 + ' ' + y + 'h' + (x - x0) + 'v1h-' + (x - x0) + 'z');
      }
    }
    var body = order.map(function (col) {
      return '<path fill="' + col + '" d="' + groups[col].join('') + '"/>';
    }).join('');
    return '<svg viewBox="0 0 ' + this.w + ' ' + this.h + '" xmlns="http://www.w3.org/2000/svg" ' +
      'shape-rendering="crispEdges" focusable="false" aria-hidden="true">' + body + '</svg>';
  };

  /* ------------------------------------------------------------------ head */
  /* head silhouette rows: [y, x0, x1] — 16 wide canvas, centre 7.5 */
  var HEAD = [
    [2, 6, 9],
    [3, 5, 10],
    [4, 4, 11],
    [5, 3, 12],
    [6, 3, 12],
    [7, 3, 12],
    [8, 3, 12],
    [9, 3, 12],
    [10, 4, 11]
  ];

  function head(s, c) {
    HEAD.forEach(function (r) { s.row(r[0], r[1], r[2], c.skin); });
    s.rect(5, 3, 2, 1, c.skinLight);   /* forehead light */
    s.row(10, 5, 10, c.skinShade);     /* chin shading */
  }

  function hairFront(s, style, c) {
    var h = c.hair, d = c.hairD, l = c.hairL;
    function dome(top) {
      s.row(top, 6, 9, h);
      s.row(top + 1, 5, 10, h);
      s.row(top + 2, 4, 11, h);
      s.row(top + 3, 3, 12, h);
    }
    switch (style) {
      case 'buzz':                       /* very short, high hairline */
        s.row(2, 6, 9, h);
        s.row(3, 5, 10, h);
        s.row(4, 4, 11, h);
        s.row(5, 3, 4, h); s.row(5, 11, 12, h);
        s.row(2, 6, 7, l);
        break;

      case 'short':                      /* side-parted crop + sideburns */
        dome(1);
        s.set(4, 5, h); s.set(11, 5, h);
        s.rows(5, 7, 2, 2, h);
        s.rows(5, 7, 13, 13, h);
        s.set(9, 2, d); s.set(10, 3, d); s.set(10, 4, d);
        s.row(2, 6, 7, l);
        break;

      case 'perm':                       /* rounded, voluminous */
        s.row(1, 5, 10, h);
        s.row(2, 4, 11, h);
        s.row(3, 3, 12, h);
        s.row(4, 2, 13, h);
        s.rows(5, 8, 2, 2, h);
        s.rows(5, 8, 13, 13, h);
        s.set(1, 7, h); s.set(14, 7, h);
        s.set(4, 5, h); s.set(11, 5, h);
        s.set(2, 8, d); s.set(13, 8, d);
        s.row(1, 5, 6, l);
        break;

      case 'long':                       /* falls past the shoulders */
        dome(1);
        s.rows(5, 13, 2, 2, h);
        s.rows(5, 13, 13, 13, h);
        s.set(2, 14, d); s.set(13, 14, d);
        s.set(4, 5, h); s.set(11, 5, h);
        s.row(2, 5, 6, l);
        break;

      case 'bob':
      default:                           /* chin-length bob */
        dome(1);
        s.set(4, 5, h); s.set(11, 5, h);
        s.rows(5, 8, 2, 2, h);
        s.rows(5, 8, 13, 13, h);
        s.set(2, 9, h); s.set(13, 9, h);
        s.set(9, 2, d); s.set(10, 3, d);
        s.row(2, 5, 6, l);
        break;
    }
  }

  /* ------------------------------------------------------------------ face */
  function face(s, c, glasses) {
    /* square dot eyes: white glint at the top-left of a dark 2 × 3 block */
    s.set(5, 6, WHITE); s.set(6, 6, EYE);
    s.set(9, 6, WHITE); s.set(10, 6, EYE);
    s.set(5, 7, EYE); s.set(6, 7, EYE);
    s.set(9, 7, EYE); s.set(10, 7, EYE);
    s.set(5, 8, EYE); s.set(6, 8, EYE);
    s.set(9, 8, EYE); s.set(10, 8, EYE);
    s.set(4, 8, c.blush); s.set(11, 8, c.blush);
    s.set(7, 9, c.mouth); s.set(8, 9, c.mouth);            /* mouth */
    /* `glasses` in the data is intentionally not drawn: at this dot size a
       frame turns into a dark band across the face, so glasses wearers are
       told apart by hair and outfit instead. */
  }

  /* ------------------------------------------------------------------ body */
  function body(s, c, look) {
    var type = look.outfit || 'shirt';
    var o = c.outfit, oD = c.outfitD, oL = c.outfitL;
    var shirt = c.shirt, shD = c.shirtD;
    var trousers = c.trousers;
    var tie = look.tie;

    s.rows(11, 11, 6, 9, c.skinShade);   /* neck */

    if (type === 'blouse') {             /* dress */
      s.row(12, 3, 12, o);
      s.rows(13, 15, 3, 12, o);
      s.rect(3, 12, 2, 4, oL);
      s.rect(11, 12, 2, 4, oD);
      s.row(12, 6, 9, c.skin);           /* neckline */
      s.row(13, 6, 9, c.shirt);
      s.row(16, 4, 11, o);
      s.row(17, 4, 11, oD);              /* waist */
      s.rows(18, 19, 3, 12, o);
      s.rows(20, 21, 2, 13, o);
      s.row(21, 2, 13, oD);
      s.set(2, 19, c.skin); s.set(13, 19, c.skin);
      s.rows(22, 23, 4, 11, SHOE);
      s.rect(7, 22, 2, 2, mix(SHOE, '#000000', 0.4));
      s.row(23, 4, 11, mix(SHOE, '#000000', 0.35));
      return;
    }

    /* top block: jacket / shirt / vest / cardigan */
    s.row(12, 3, 12, o);
    s.rows(13, 16, 3, 12, o);
    s.rect(3, 13, 1, 4, oD);             /* arms */
    s.rect(12, 13, 1, 4, oD);
    s.row(12, 4, 5, oL);

    if (type === 'shirt') {
      s.rows(12, 16, 3, 12, shirt);
      s.rect(3, 13, 1, 4, shD);
      s.rect(12, 13, 1, 4, shD);
      s.row(12, 6, 9, mix(shirt, oD, 0.45));
      s.set(6, 13, shD); s.set(9, 13, shD);
      if (tie) { s.rect(7, 13, 2, 1, shade(tie, -0.2)); s.rect(7, 14, 2, 3, tie); }
      else { s.rect(7, 13, 2, 4, shD); }
    } else if (type === 'cardigan') {
      s.rect(3, 12, 3, 5, o);
      s.rect(10, 12, 3, 5, o);
      s.rect(3, 12, 3, 1, oL);
      s.rect(6, 12, 4, 5, shirt);
      s.rect(6, 12, 1, 5, shD);
      s.rect(9, 12, 1, 5, shD);
    } else if (type === 'vest') {
      s.rows(12, 16, 3, 12, shirt);
      s.rect(3, 13, 1, 4, shD); s.rect(12, 13, 1, 4, shD);
      s.rect(4, 12, 8, 5, o);
      s.row(12, 6, 9, shirt);
      s.rect(7, 13, 2, 4, shirt);
      if (tie) { s.rect(7, 13, 2, 1, shade(tie, -0.2)); s.rect(7, 14, 2, 3, tie); }
    } else { /* suit */
      s.rect(6, 12, 4, 2, shirt);
      s.rect(5, 12, 1, 2, oD); s.rect(10, 12, 1, 2, oD);
      s.rect(7, 15, 2, 2, shirt);
      if (tie) {
        s.rect(7, 14, 2, 1, shade(tie, -0.25));
        s.rect(7, 15, 2, 2, tie);
      }
    }

    /* hem + hands */
    s.row(17, 3, 12, mix(o, '#000000', 0.12));
    s.set(3, 17, c.skin); s.set(12, 17, c.skin);

    /* trousers + shoes */
    s.rect(4, 18, 8, 4, trousers);
    s.rect(7, 18, 2, 4, mix(trousers, '#000000', 0.24));
    s.rect(4, 18, 3, 1, mix(trousers, '#ffffff', 0.14));
    s.rect(9, 18, 3, 1, mix(trousers, '#ffffff', 0.14));
    s.rows(22, 23, 4, 11, SHOE);
    s.rect(7, 22, 2, 2, mix(SHOE, '#000000', 0.4));
    s.row(23, 4, 11, mix(SHOE, '#000000', 0.35));
  }

  /* --------------------------------------------------------------- palette */
  function palette(look) {
    var skin = SKIN[look.skin] || SKIN.light;
    var hair = look.hairColor || '#3b2b24';
    var outfit = look.outfitColor || '#7e93ad';
    var shirt = look.shirt || '#f7f3e8';
    return {
      skin: skin.base,
      skinShade: skin.shade,
      skinLight: skin.light,
      hair: hair,
      hairD: shade(hair, -0.3),
      hairL: shade(hair, 0.16),
      outfit: outfit,
      outfitD: shade(outfit, -0.24),
      outfitL: shade(outfit, 0.14),
      shirt: shirt,
      shirtD: shade(shirt, -0.16),
      trousers: mix(outfit, '#2f2b2b', 0.55),
      blush: mix(skin.base, '#e8846c', 0.4),
      mouth: mix(skin.shade, '#8d4a42', 0.5)
    };
  }

  /* ------------------------------------------------------------------- api */
  function build(look) {
    look = look || {};
    var c = palette(look);
    var style = look.hair || 'bob';
    var s = new Sprite(W, H);
    body(s, c, look);
    head(s, c);
    hairFront(s, style, c);
    face(s, c, !!look.glasses);
    s.outline(LINE);
    return s;
  }

  function svg(look) {
    return build(look).svg();
  }

  global.VegChibi = { svg: svg, build: build, shade: shade, mix: mix, W: W, H: H };
})(window);
