/*!
 * Veggie Office — pixel sprite factory
 * 12x18 dot characters (2-head-tall office workers) drawn from code.
 */
(function (global) {
  'use strict';

  var W = 12;
  var H = 18;

  var SKIN = {
    light: { base: '#f8d6b6', shade: '#e7b890' },
    mid: { base: '#efc39d', shade: '#daa77c' },
    tan: { base: '#dba97c', shade: '#c48f61' }
  };

  var HAIRS = ['short', 'bob', 'long', 'perm', 'buzz'];

  function shade(hex, f) {
    var h = (hex || '#333333').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    var r = Math.round(((n >> 16) & 255) * f);
    var g = Math.round(((n >> 8) & 255) * f);
    var b = Math.round((n & 255) * f);
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function normalize(look) {
    look = look || {};
    var out = {
      hair: HAIRS.indexOf(look.hair) >= 0 ? look.hair : 'short',
      hairColor: look.hairColor || '#2f2622',
      skin: SKIN[look.skin] ? look.skin : 'light',
      outfit: look.outfit || 'suit',
      outfitColor: look.outfitColor || '#33405a',
      shirt: look.shirt || '#f5f1e6',
      tie: look.tie || null,
      glasses: !!look.glasses
    };
    out.pants = look.pants || (out.outfit === 'blouse' ? shade(out.outfitColor, 0.62) : '#333a4c');
    return out;
  }

  function buildGrid(look, frame) {
    var L = normalize(look);
    var g = [];
    var x, y;
    for (y = 0; y < H; y++) g.push(new Array(W).fill('.'));

    function set(px, py, c) {
      if (px >= 0 && px < W && py >= 0 && py < H) g[py][px] = c;
    }
    function rect(x0, y0, x1, y1, c) {
      for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) set(xx, yy, c);
    }

    /* ---------- hair silhouette ---------- */
    var hair = L.hair;
    if (hair === 'short' || hair === 'buzz') {
      rect(4, 0, 7, 0, 'h');
      rect(3, 1, 8, 1, 'h');
      rect(2, 2, 9, 2, 'h');
    } else if (hair === 'perm') {
      rect(3, 0, 8, 0, 'h');
      rect(2, 1, 9, 1, 'h');
      rect(1, 2, 10, 2, 'h');
      rect(1, 3, 10, 3, 'h');
    } else { /* bob, long */
      rect(3, 0, 8, 0, 'h');
      rect(2, 1, 9, 1, 'h');
      rect(1, 2, 10, 2, 'h');
      rect(1, 3, 2, 3, 'h');
      rect(9, 3, 10, 3, 'h');
      rect(3, 3, 8, 3, 'h'); /* bangs */
    }

    /* ---------- face ---------- */
    var faceTop = hair === 'perm' ? 4 : 3;
    var faceBottom = 6;
    rect(3, faceTop, 8, faceBottom, 's');

    /* hair at the temples */
    if (hair === 'bob' || hair === 'long' || hair === 'perm') {
      rect(1, 4, 1, 6, 'h');
      rect(10, 4, 10, 6, 'h');
    } else if (hair === 'short') {
      rect(2, 3, 2, 5, 'h');
      rect(9, 3, 9, 5, 'h');
    } else { /* buzz */
      rect(2, 3, 2, 4, 'h');
      rect(9, 3, 9, 4, 'h');
    }

    if (hair === 'long') {
      rect(1, 7, 1, 11, 'h');
      rect(10, 7, 10, 11, 'h');
    }

    /* eyes + cheeks */
    var eyeRow = faceTop + 1;
    set(4, eyeRow, 'e');
    set(7, eyeRow, 'e');
    set(3, eyeRow + 1, 'b');
    set(8, eyeRow + 1, 'b');

    if (L.glasses) {
      set(3, eyeRow, 'k');
      set(8, eyeRow, 'k');
    }

    /* ---------- torso ---------- */
    var outfit = L.outfit;
    rect(2, 7, 9, 11, 'j');
    rect(3, 7, 8, 7, 'j');

    if (outfit === 'shirt' || outfit === 'blouse') {
      rect(2, 7, 9, 11, 'c');
      rect(2, 8, 2, 11, 'C');
      rect(9, 8, 9, 11, 'C');
      if (L.tie) rect(5, 8, 6, 11, 't');
      else rect(5, 8, 6, 10, 'C');
    } else {
      /* jacket with a narrow shirt placket and an optional tie */
      rect(5, 8, 6, 8, 'c');
      if (L.tie) rect(5, 9, 6, 11, 't');
      else rect(5, 9, 6, 10, 'c');
    }

    /* jacket shading at the sides */
    if (outfit === 'suit' || outfit === 'cardigan' || outfit === 'vest') {
      rect(2, 8, 2, 11, 'J');
      rect(9, 8, 9, 11, 'J');
    }

    /* hands at the sleeve ends */
    set(2, 11, 's');
    set(9, 11, 's');

    /* waist */
    rect(3, 12, 8, 12, outfit === 'blouse' || outfit === 'shirt' ? 'C' : 'J');

    /* ---------- lower body ---------- */
    var skirt = outfit === 'blouse';
    if (skirt) {
      rect(2, 12, 9, 13, 'p');
      rect(2, 13, 2, 13, 'P');
      rect(9, 13, 9, 13, 'P');
      drawLegs(false);
    } else if (outfit === 'shirt') {
      rect(3, 13, 8, 13, 'p');
      drawLegs(true);
    } else {
      rect(3, 13, 8, 13, 'p');
      drawLegs(true);
    }

    function drawLegs(wide) {
      var left, right;
      if (frame === 'walk') {
        left = [2, 3];
        right = [8, 9];
      } else if (frame === 'walk2') {
        left = [3, 4];
        right = [6, 7];
      } else {
        left = [3, 4];
        right = [7, 8];
      }
      for (var ly = 14; ly <= 16; ly++) {
        rect(left[0], ly, left[1], ly, 'p');
        rect(right[0], ly, right[1], ly, 'p');
      }
      /* shoes */
      if (frame === 'walk') {
        rect(1, 17, 3, 17, 'o');
        rect(8, 17, 10, 17, 'o');
      } else if (frame === 'walk2') {
        rect(2, 17, 4, 17, 'o');
        rect(6, 17, 8, 17, 'o');
      } else {
        rect(2, 17, 4, 17, 'o');
        rect(7, 17, 9, 17, 'o');
      }
      if (skirt) {
        /* legs stay slim under the skirt */
        rect(3, 14, 4, 16, 'p');
        rect(7, 14, 8, 16, 'p');
        rect(2, 17, 4, 17, 'o');
        rect(7, 17, 9, 17, 'o');
      }
    }

    /* ---------- waving arm ---------- */
    if (frame === 'wave') {
      set(10, 7, 'j');
      set(10, 6, 's');
      set(10, 5, 's');
      set(11, 5, 's');
    }

    /* ---------- outline ---------- */
    var copy = g.map(function (row) { return row.slice(); });
    for (y = 0; y < H; y++) {
      for (x = 0; x < W; x++) {
        if (copy[y][x] !== '.') continue;
        var near = false;
        if (x > 0 && copy[y][x - 1] !== '.' && copy[y][x - 1] !== 'k') near = true;
        if (x < W - 1 && copy[y][x + 1] !== '.' && copy[y][x + 1] !== 'k') near = true;
        if (y > 0 && copy[y - 1][x] !== '.' && copy[y - 1][x] !== 'k') near = true;
        if (y < H - 1 && copy[y + 1][x] !== '.' && copy[y + 1][x] !== 'k') near = true;
        if (near) g[y][x] = 'k';
      }
    }

    return { grid: g, look: L };
  }

  var cache = {};

  function keyOf(look, frame, scale) {
    var L = normalize(look);
    return [L.hair, L.hairColor, L.skin, L.outfit, L.outfitColor, L.shirt, L.tie, L.glasses, frame, scale].join('|');
  }

  function spriteCanvas(look, frame, scale) {
    var key = keyOf(look, frame, scale);
    if (cache[key]) return cache[key];

    var built = buildGrid(look, frame);
    var L = built.look;
    var palette = {
      k: '#211c28',
      h: L.hairColor,
      H: shade(L.hairColor, 0.72),
      s: SKIN[L.skin].base,
      S: SKIN[L.skin].shade,
      e: '#2a2330',
      b: '#f0a3a3',
      j: L.outfitColor,
      J: shade(L.outfitColor, 0.74),
      c: L.shirt,
      C: shade(L.shirt, 0.84),
      t: L.tie || shade(L.outfitColor, 1.15),
      p: L.pants,
      P: shade(L.pants, 0.75),
      o: '#39323d'
    };

    var c = document.createElement('canvas');
    c.width = W * scale;
    c.height = H * scale;
    var ctx = c.getContext('2d');
    var g = built.grid;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var ch = g[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = palette[ch] || '#000';
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    cache[key] = c;
    return c;
  }

  global.VegSprites = {
    WIDTH: W,
    HEIGHT: H,
    canvas: spriteCanvas,
    normalize: normalize,
    paint: function (target, look, frame, scale) {
      var src = spriteCanvas(look, frame, scale);
      var ctx = target.getContext('2d');
      target.width = src.width;
      target.height = src.height;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(src, 0, 0);
    }
  };
})(window);
