/*!
 * Veggie Office — pixel office floor engine
 * 8 department rooms on one floor plan. Each room is furnished like a real
 * office: window wall, cabinets, plants, a desk row with monitors and chairs,
 * and a rug the staff walk across. Everyone stays inside their own room and
 * keeps a cream name tag right under their feet; tapping a room only gathers
 * that one team for a short hello.
 */
(function (global) {
  'use strict';

  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  var HELLO_LINES = ['보고 준비!', '확인 중!', '네!', '다 왔습니다!', '자리 지킴!'];
  var IDLE_LINES = ['확인 중', '작성 중', '정리 중', '한 줄 요약 중', '보고서 정리'];
  var RETURN_LINES = ['복귀!', '자리로 갑니다', '이어서 작업'];

  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

  /* one palette per department so the rooms read apart at a glance */
  var DEPT_STYLE = {
    main: { accent: '#c1803a', floor: '#f6ead4', plank: '#efdfc4', wall: '#f2e8d7', wallDark: '#dbcbb0', ink: '#6b4a24', bar: '#e8cfa8' },
    side: { accent: '#c9905e', floor: '#f7ece0', plank: '#f0dfca', wall: '#f4eadd', wallDark: '#ddccb4', ink: '#7a5433', bar: '#ecd6bb' },
    finance: { accent: '#c0645a', floor: '#f8e9e4', plank: '#f0dcd5', wall: '#f5e6e1', wallDark: '#ddc6bf', ink: '#7d3f38', bar: '#eed0c8' },
    health: { accent: '#6f8f5e', floor: '#eff3e3', plank: '#e6ebd4', wall: '#eef3e6', wallDark: '#d0d9be', ink: '#4a6136', bar: '#dbe4c5' },
    career: { accent: '#5f7f96', floor: '#eaf1f4', plank: '#dde8ec', wall: '#eaf2f5', wallDark: '#c9d8de', ink: '#3f5b66', bar: '#d3e1e6' },
    culture: { accent: '#8a6a8f', floor: '#f3eaf2', plank: '#e9dce8', wall: '#f1e8f0', wallDark: '#d9c8d7', ink: '#5c4260', bar: '#e2d2de' },
    beauty: { accent: '#c98f9a', floor: '#f9ecec', plank: '#f2dee1', wall: '#f8ecec', wallDark: '#e1cacd', ink: '#7b4a54', bar: '#eed6d9' },
    relations: { accent: '#9a7a5f', floor: '#f5ebdb', plank: '#ede1cb', wall: '#f3ebda', wallDark: '#dcceb4', ink: '#644a33', bar: '#e7d8bd' }
  };
  var DEFAULT_STYLE = { accent: '#8a7a68', floor: '#f5eee0', plank: '#eee3cf', wall: '#f4ece0', wallDark: '#ded0ba', ink: '#5b4a35', bar: '#e6dbc5' };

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

  /* ==================================================================== art */

  function Art(ctx, s) {
    this.c = ctx;
    this.s = s;
  }
  var AP = Art.prototype;

  /* crisp axis-aligned block */
  AP.r = function (x, y, w, h, col) {
    if (!(w > 0) || !(h > 0)) return;
    var x0 = Math.round(x), y0 = Math.round(y);
    var x1 = Math.round(x + w), y1 = Math.round(y + h);
    this.c.fillStyle = col;
    this.c.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  };

  /* blocky disc (pixel circle) */
  AP.disc = function (cx, cy, rx, ry, col) {
    var step = Math.max(1, Math.round(this.s * 0.55));
    for (var dy = -ry; dy < ry; dy += step) {
      var k = Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      var w = rx * k;
      if (w < 0.5) continue;
      this.r(cx - w, cy + dy, w * 2, Math.min(step, ry - dy), col);
    }
  };

  /* ---- wall pieces ---- */

  AP.window = function (x, y, w, h) {
    var s = this.s;
    var fr = Math.max(2, Math.round(s * 0.8));
    this.r(x - fr, y - fr, w + fr * 2, h + fr * 2, '#b7a992');
    this.r(x, y, w, h, '#cbe3f0');
    this.r(x, y + Math.round(h * 0.6), w, h - Math.round(h * 0.6), '#dfece8');
    this.r(x + Math.round(w * 0.12), y + Math.round(h * 0.24), Math.max(3, Math.round(w * 0.24)), Math.max(2, Math.round(h * 0.16)), '#f8fcfe');
    this.r(x + Math.round(w * 0.6), y + Math.round(h * 0.5), Math.max(2, Math.round(w * 0.18)), Math.max(2, Math.round(h * 0.1)), '#f8fcfe');
    this.r(x + w / 2 - fr / 2, y, fr, h, '#b7a992');
    this.r(x, y + h / 2 - fr / 2, w, fr, '#b7a992');
    this.r(x - fr * 2, y + h + fr, w + fr * 4, Math.max(2, Math.round(s * 0.7)), '#d9cbb3');
  };

  AP.clock = function (cx, cy, r) {
    this.disc(cx, cy, r, r, '#4d5566');
    this.disc(cx, cy, r - Math.max(2, Math.round(this.s * 0.6)), r - Math.max(2, Math.round(this.s * 0.6)), '#fbf7ee');
    this.r(cx - 1, cy - r * 0.55, 2, r * 0.5, '#3a4252');
    this.r(cx - 1, cy - 1, r * 0.48, 2, '#3a4252');
    this.r(cx - 1, cy - 1, 2, 2, '#c0645a');
  };

  AP.board = function (x, y, w, h, notes, penCol) {
    var s = this.s;
    var fr = Math.max(1, Math.round(s * 0.5));
    this.r(x - fr, y - fr, w + fr * 2, h + fr * 2, '#8d99a7');
    this.r(x, y, w, h, '#fbfcfe');
    this.r(x, y + h - 1, w, 1, '#dfe6ea');
    this.r(x + 2, y + Math.round(h * 0.22), Math.round(w * 0.5), 1, '#b6c6d4');
    this.r(x + 2, y + Math.round(h * 0.4), Math.round(w * 0.36), 1, '#b6c6d4');
    this.r(x + 2, y + Math.round(h * 0.58), Math.round(w * 0.44), 1, '#b6c6d4');
    this.r(x + Math.round(w * 0.72), y + h - Math.round(h * 0.3), Math.max(2, Math.round(w * 0.12)), Math.max(1, Math.round(h * 0.14)), penCol || '#c0645a');
    if (notes && notes.length) {
      var nw = Math.max(3, Math.round(w * 0.13));
      var nh = Math.max(3, Math.round(h * 0.2));
      for (var i = 0; i < notes.length; i++) {
        var nx = x + Math.round(w * 0.58) + (i % 2) * (nw + 2);
        var ny = y + 2 + Math.floor(i / 2) * (nh + 2);
        if (ny + nh > y + h - 2) break;
        this.r(nx, ny, nw, nh, notes[i]);
      }
    }
  };

  AP.chart = function (x, y, w, h, bars, col) {
    var s = this.s;
    var fr = Math.max(1, Math.round(s * 0.5));
    this.r(x - fr, y - fr, w + fr * 2, h + fr * 2, '#8d99a7');
    this.r(x, y, w, h, '#fdfbf6');
    var base = y + h - 2;
    var bw = Math.max(2, Math.floor((w - 6) / (bars.length * 2)));
    for (var i = 0; i < bars.length; i++) {
      var bh = Math.max(2, Math.round((h - 5) * bars[i]));
      this.r(x + 3 + i * (bw * 2), base - bh, bw, bh, i % 2 ? col : '#9ab0c4');
    }
    this.r(x, base, w, 1, '#cfd8e2');
  };

  AP.poster = function (x, y, w, h, col, mark) {
    var s = this.s;
    this.r(x - 1, y - 1, w + 2, h + 2, '#8d99a7');
    this.r(x, y, w, h, col);
    this.r(x + 2, y + 2, w - 4, Math.max(2, Math.round(h * 0.34)), 'rgba(255,255,255,0.8)');
    this.r(x + 2, y + Math.round(h * 0.6), Math.max(3, Math.round(w * 0.5)), 1, 'rgba(255,255,255,0.85)');
    this.r(x + 2, y + Math.round(h * 0.76), Math.max(3, Math.round(w * 0.34)), 1, 'rgba(255,255,255,0.7)');
    if (mark) this.disc(x + w - Math.round(w * 0.26), y + Math.round(h * 0.34), Math.round(w * 0.16), Math.round(h * 0.16), 'rgba(255,255,255,0.9)');
  };

  AP.corkBoard = function (x, y, w, h) {
    var s = this.s;
    this.r(x - 1, y - 1, w + 2, h + 2, '#8a6a4a');
    this.r(x, y, w, h, '#d9bd93');
    var cols = ['#fbf8f0', '#f5c26b', '#9fd0a0', '#f1dfb0'];
    var cw = Math.max(4, Math.round(w * 0.24));
    var ch = Math.max(4, Math.round(h * 0.34));
    for (var i = 0; i < 4; i++) {
      var cx = x + 2 + (i % 2) * (cw + 2);
      var cy = y + 2 + Math.floor(i / 2) * (ch + 2);
      if (cx + cw > x + w - 1 || cy + ch > y + h - 1) break;
      this.r(cx, cy, cw, ch, cols[i]);
      this.r(cx + 1, cy + 2, cw - 2, 1, 'rgba(90,80,70,0.35)');
    }
  };

  AP.calendar = function (x, y, w, h) {
    var s = this.s;
    this.r(x - 1, y - 2, w + 2, 2, '#b5b0a4');
    this.r(x, y, w, h, '#fdfbf6');
    this.r(x, y, w, Math.max(3, Math.round(h * 0.28)), '#c0645a');
    var cols = 4, rows = 3;
    var cw = (w - 4) / cols, ch = (h - Math.round(h * 0.3) - 3) / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        this.r(x + 2 + c * cw, y + Math.round(h * 0.32) + r * ch, Math.max(1, cw - 1), Math.max(1, ch - 1), (r + c) % 3 === 0 ? '#dbe4ea' : '#f1f4f6');
      }
    }
  };

  AP.lightStrip = function (x, y, w) {
    var s = this.s;
    this.r(x, y, w, Math.max(2, Math.round(s * 0.8)), '#e5d9c4');
    this.r(x + 1, y + Math.max(1, Math.round(s * 0.3)), w - 2, Math.max(1, Math.round(s * 0.4)), '#fff6d8');
  };

  AP.cert = function (x, y, w, h) {
    this.r(x - 1, y - 1, w + 2, h + 2, '#a58a5c');
    this.r(x, y, w, h, '#fdfaf1');
    this.r(x + 2, y + 2, w - 4, 1, '#d9c9a4');
    this.r(x + 2, y + 4, Math.max(2, w - 8), 1, '#e6dcc4');
    this.r(x + Math.max(2, Math.round(w * 0.3)), y + h - 3, Math.max(2, Math.round(w * 0.24)), 2, '#c8a24a');
  };

  /* ---- floor furniture (stands on the wall line, behind the desks) ---- */

  AP.cabinet = function (x, bottom, w, h, col) {
    var body = col || '#93a0b2';
    this.r(x, bottom - h, w, h, body);
    this.r(x, bottom - h, w, Math.max(2, Math.round(this.s * 0.6)), '#b3bdca');
    var drawers = 3;
    var dh = (h - 3) / drawers;
    for (var i = 0; i < drawers; i++) {
      var dy = bottom - h + 2 + i * dh;
      this.r(x + 1, dy, w - 2, Math.max(1, dh - 1.5), '#9fabbb');
      this.r(x + w / 2 - Math.max(1, w * 0.12), dy + dh * 0.42, Math.max(2, w * 0.24), Math.max(1, this.s * 0.5), '#5e6a7c');
    }
    this.r(x, bottom - 1, w, 1, '#5e6a7c');
  };

  AP.ledger = function (x, bottom, w, h) {
    var cols = ['#c0645a', '#5f7f96', '#c9905e', '#6f8f5e'];
    var y = bottom;
    for (var i = 0; i < 4; i++) {
      var hh = Math.max(2, Math.round(h * (0.26 - i * 0.02)));
      var ww = w - i;
      this.r(x + i * 0.6, y - hh, ww, hh, cols[i % cols.length]);
      this.r(x + i * 0.6, y - hh, ww, 1, 'rgba(255,255,255,0.5)');
      y -= hh;
    }
  };

  AP.bookshelf = function (x, bottom, w, h) {
    var s = this.s;
    this.r(x, bottom - h, w, h, '#8a6a4a');
    this.r(x + 1, bottom - h + 1, w - 2, h - 2, '#b08a5f');
    var rows = 3;
    var rh = (h - 4) / rows;
    var bookCols = ['#c0645a', '#5f7f96', '#6f8f5e', '#c9905e', '#8a6a8f', '#4d5566'];
    for (var r = 0; r < rows; r++) {
      var ry = bottom - h + 2 + r * rh;
      var bx = x + 2;
      var k = 0;
      while (bx < x + w - 3) {
        var bw = Math.max(2, Math.round(w * 0.11));
        var bh = Math.round(rh * 0.68);
        this.r(bx, ry + rh - 1 - bh, bw, bh, bookCols[(k + r) % bookCols.length]);
        bx += bw + 1;
        k++;
        if (k > 8) break;
      }
      this.r(x + 1, ry + rh - 1, w - 2, 1, '#7a5836');
    }
  };

  AP.plant = function (x, bottom, size) {
    var pw = Math.max(5, Math.round(size * 0.36));
    var potH = Math.round(size * 0.24);
    this.r(x - pw / 2, bottom - potH, pw, potH, '#b5714a');
    this.r(x - pw / 2, bottom - potH, pw, 1, '#d18f63');
    this.r(x - pw / 2, bottom - 1, pw, 1, '#8f5533');
    var base = bottom - potH;
    this.disc(x, base - size * 0.16, size * 0.34, size * 0.19, '#41703c');
    this.disc(x - size * 0.14, base - size * 0.3, size * 0.24, size * 0.15, '#4f8347');
    this.disc(x + size * 0.15, base - size * 0.34, size * 0.22, size * 0.14, '#5b9352');
    this.disc(x, base - size * 0.46, size * 0.25, size * 0.14, '#68a45c');
  };

  AP.waterCooler = function (x, bottom, w, h) {
    var bodyH = Math.round(h * 0.6);
    this.r(x, bottom - bodyH, w, bodyH, '#e9eff3');
    this.r(x, bottom - bodyH, w, 1, '#cbd6de');
    this.r(x, bottom - 2, w, 2, '#c2ccd4');
    var bw = Math.round(w * 0.62);
    this.r(x + (w - bw) / 2, bottom - h, bw, Math.round(h * 0.42), '#a9d8e8');
    this.r(x + (w - bw) / 2, bottom - h, bw, 1, '#dcf1f8');
    this.r(x + Math.round(w * 0.3), bottom - bodyH * 0.68, 2, 3, '#5f7f96');
    this.r(x + Math.round(w * 0.6), bottom - bodyH * 0.68, 2, 3, '#c0645a');
  };

  AP.sofa = function (x, bottom, w, h) {
    var s = this.s;
    var legH = Math.max(1, Math.round(s * 0.7));
    var armW = Math.max(2, Math.round(w * 0.1));
    var bodyH = h - legH;
    var backH = Math.round(bodyH * 0.62);
    var seatC = '#b3c4aa', backC = '#9cae93', armC = '#8b9d83', dark = '#77876f';
    /* legs */
    var lw = Math.max(1, Math.round(armW * 0.6));
    this.r(x + 2, bottom - legH, lw, legH, '#6d5a44');
    this.r(x + w - 2 - lw, bottom - legH, lw, legH, '#6d5a44');
    /* backrest */
    this.r(x + armW, bottom - legH - backH, w - armW * 2, backH, backC);
    this.r(x + armW, bottom - legH - backH, w - armW * 2, 1, seatC);
    /* seat + cushion split */
    this.r(x + armW, bottom - legH - backH + Math.round(backH * 0.55), w - armW * 2, bodyH - Math.round(backH * 0.55), seatC);
    this.r(x + Math.round(w / 2), bottom - legH - backH + Math.round(backH * 0.6), 1, bodyH - Math.round(backH * 0.6), dark);
    /* arms */
    var armH = Math.round(bodyH * 0.74);
    this.r(x, bottom - legH - armH, armW, armH, armC);
    this.r(x + w - armW, bottom - legH - armH, armW, armH, armC);
    this.r(x, bottom - legH - armH, armW, 1, seatC);
    this.r(x + w - armW, bottom - legH - armH, armW, 1, seatC);
    this.r(x + armW, bottom - legH - armH, w - armW * 2, 1, dark);
  };

  AP.table = function (x, bottom, w, h) {
    var s = this.s;
    var topH = Math.max(2, Math.round(s * 0.8));
    var legW = Math.max(1, Math.round(s * 0.6));
    this.r(x + 1, bottom - h + topH, legW, h - topH, '#8a6238');
    this.r(x + w - 1 - legW, bottom - h + topH, legW, h - topH, '#8a6238');
    this.r(x, bottom - h, w, topH, '#b98a5a');
    this.r(x, bottom - h, w, 1, '#d2a878');
    this.r(x, bottom - h + topH - 1, w, 1, '#8a6238');
  };

  AP.mirror = function (x, bottom, w, h) {
    var s = this.s;
    this.r(x, bottom - h, w, h, '#d6b7bb');
    this.r(x + 2, bottom - h + 2, w - 4, h - 4, '#e9f5f7');
    this.r(x + 3, bottom - h + 4, Math.max(2, Math.round(w * 0.24)), Math.round(h * 0.52), '#f9ffff');
    var n = 5;
    for (var i = 0; i < n; i++) {
      var cy = bottom - h + Math.round(h * 0.12) + (h - Math.round(h * 0.24)) * i / (n - 1);
      this.r(x - Math.max(2, Math.round(s * 0.7)), cy - 1, Math.max(2, Math.round(s * 0.7)), 2, '#fff2be');
      this.r(x + w + 1, cy - 1, Math.max(2, Math.round(s * 0.7)), 2, '#fff2be');
    }
  };

  AP.rack = function (x, bottom, w, h) {
    this.r(x, bottom - h, 1, h, '#9aa3b0');
    this.r(x + w - 1, bottom - h, 1, h, '#9aa3b0');
    this.r(x, bottom - h, w, 1, '#9aa3b0');
    var cols = ['#e8b7bd', '#b9cfe0', '#e6d6a8'];
    var slot = (w - 4) / 3;
    for (var i = 0; i < 3; i++) {
      var cx = x + 2 + slot * (i + 0.5);
      this.r(cx, bottom - h + 1, 1, 2, '#6c7686');
      this.r(cx - Math.max(2, slot * 0.34), bottom - h + 3, Math.max(3, slot * 0.68), Math.round(h * 0.52), cols[i]);
    }
  };

  AP.coffeeCorner = function (x, bottom, w, h) {
    var s = this.s;
    var counterH = Math.round(h * 0.52);
    this.r(x, bottom - counterH, w, counterH, '#c8a983');
    this.r(x, bottom - counterH, w, Math.max(2, Math.round(s * 0.6)), '#dfc39c');
    this.r(x, bottom - 2, w, 2, '#9d7f5d');
    /* machine */
    var mw = Math.round(w * 0.44);
    var mh = Math.round(h * 0.42);
    var mx = x + Math.round(w * 0.1);
    this.r(mx, bottom - counterH - mh, mw, mh, '#4b5568');
    this.r(mx + 1, bottom - counterH - mh + 2, mw - 2, Math.max(2, Math.round(mh * 0.3)), '#6d7a90');
    this.r(mx + Math.round(mw * 0.3), bottom - counterH - Math.round(mh * 0.4), Math.max(2, Math.round(mw * 0.36)), Math.max(2, Math.round(s * 0.7)), '#c0645a');
    /* cups */
    var cw = Math.max(2, Math.round(w * 0.1));
    for (var i = 0; i < 3; i++) {
      this.r(x + w - Math.round(w * 0.3) + i * (cw + 1), bottom - counterH - cw, cw, cw, '#fbf7ee');
    }
  };

  AP.studioLight = function (x, bottom, h) {
    var s = this.s;
    var headH = Math.round(h * 0.28);
    var headW = Math.max(5, Math.round(s * 2.6));
    this.r(x - 1, bottom - h, 2, Math.round(h * 0.72), '#6d7788');
    this.r(x - Math.round(headW * 0.5), bottom - 2, headW, 2, '#6d7788');
    this.r(x - Math.round(headW * 0.5), bottom - Math.round(h * 0.32), headW, headH, '#4b5568');
    this.r(x - Math.round(headW * 0.35), bottom - Math.round(h * 0.3), Math.max(2, Math.round(headW * 0.7)), Math.max(2, Math.round(headH * 0.62)), '#fff6d0');
  };

  AP.turntable = function (x, bottom, w, h) {
    var s = this.s;
    var boxH = Math.round(h * 0.44);
    this.r(x, bottom - boxH, w, boxH, '#8a6a4a');
    this.r(x + 1, bottom - boxH + 1, w - 2, Math.max(2, Math.round(boxH * 0.3)), '#a8815a');
    this.disc(x + w / 2, bottom - boxH + Math.round(boxH * 0.5), Math.round(w * 0.22), Math.round(boxH * 0.32), '#3c3a44');
    this.disc(x + w / 2, bottom - boxH + Math.round(boxH * 0.5), Math.round(w * 0.08), Math.round(boxH * 0.12), '#c0645a');
    /* speaker */
    this.r(x + w + 1, bottom - Math.round(h * 0.62), Math.max(3, Math.round(w * 0.2)), Math.round(h * 0.62), '#4b5568');
    this.disc(x + w + 1 + w * 0.1, bottom - Math.round(h * 0.34), Math.max(1, w * 0.06), Math.max(1, h * 0.06), '#8d99a7');
  };

  AP.roundTable = function (cx, cy, r, chairs) {
    var s = this.s;
    var step = Math.max(1, Math.round(s * 0.6));
    /* chairs first so the top covers them */
    if (chairs) {
      var pts = [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]];
      for (var i = 0; i < pts.length; i++) {
        this.r(cx + pts[i][0] * (r + step) - Math.max(2, s), cy + pts[i][1] * r - 1, Math.max(3, s * 1.6), Math.max(3, s * 1.4), '#7d8d9e');
      }
    }
    this.r(cx - 2, cy + r * 0.5, 4, Math.max(3, Math.round(s * 1.6)), '#8a6a4a');
    this.disc(cx, cy, r, r * 0.62, '#a8815a');
    this.disc(cx, cy - Math.round(r * 0.1), r * 0.82, r * 0.42, '#c79d6e');
    this.disc(cx - Math.round(r * 0.2), cy - Math.round(r * 0.24), r * 0.3, r * 0.12, '#e2c39a');
  };

  AP.standingMat = function (x, y, w, h) {
    this.r(x, y, w, h, '#6f8f5e');
    this.r(x + 1, y + 1, w - 2, h - 2, '#7fa069');
    this.r(x + 2, y + 2, w - 4, 1, 'rgba(255,255,255,0.25)');
  };

  /* ---- desk row (drawn in the front layer, over the staff) ---- */

  AP.desk = function (x, topY, w, h, opts) {
    opts = opts || {};
    var s = this.s;
    var plate = Math.max(4, Math.round(s * 1.9));
    var legW = Math.max(2, Math.round(s * 0.9));
    var wood = opts.top || '#cd9f6f';
    var woodHi = opts.hi || '#e6c096';
    var woodDark = opts.edge || '#8a6238';

    /* floor shadow */
    this.r(x - 1, topY + h - 1, w + 2, Math.max(1, Math.round(s * 0.5)), 'rgba(70,48,26,0.16)');

    /* rolling chair tucked behind the desk, seen through the leg gap */
    var chW = Math.round(w * 0.3);
    this.r(x + (w - chW) / 2, topY + plate + Math.round(s * 1.1), chW, Math.round(s * 2.1), opts.chair || '#54607a');
    this.r(x + Math.round(w / 2) - 1, topY + plate + Math.round(s * 3.2), 2, Math.max(2, Math.round(s * 2)), '#3f4a5e');

    /* legs */
    this.r(x + 1, topY + plate, legW, h - plate, woodDark);
    this.r(x + w - 1 - legW, topY + plate, legW, h - plate, woodDark);

    /* desktop plate */
    this.r(x - 1, topY, w + 2, plate, wood);
    this.r(x - 1, topY, w + 2, Math.max(1, Math.round(plate * 0.34)), woodHi);
    this.r(x - 1, topY + plate - 1, w + 2, 1, woodDark);

    /* drawer unit under the right side */
    var dw = Math.round(w * 0.26);
    var dh = Math.round(h * 0.52);
    this.r(x + w - dw - 2, topY + plate + 1, dw, dh, '#b08a5f');
    this.r(x + w - dw - 2, topY + plate + 1, dw, 1, '#c9a678');
    this.r(x + w - Math.round(dw / 2) - 2, topY + plate + Math.round(dh * 0.5), Math.max(2, Math.round(dw * 0.3)), 1, '#8a6238');

    /* keyboard and a sheet of paper on the plate */
    this.r(x + Math.round(w * 0.26), topY + Math.max(1, Math.round(plate * 0.35)), Math.round(w * 0.3), Math.max(1, Math.round(plate * 0.34)), 'rgba(250,248,240,0.92)');
    this.r(x + Math.round(w * 0.62), topY + Math.max(1, Math.round(plate * 0.4)), Math.round(w * 0.15), Math.max(1, Math.round(plate * 0.3)), 'rgba(247,242,228,0.95)');
  };

  AP.monitor = function (x, baseY, w, h) {
    this.r(x + Math.round(w * 0.44), baseY - 2, Math.max(1, Math.round(w * 0.12)), 2, '#39435a');
    this.r(x - 1, baseY - h - 2, w + 2, h + 2, '#3d475c');
    this.r(x, baseY - h - 1, w, h, '#7fb9cf');
    this.r(x + 1, baseY - h, w - 2, Math.max(1, Math.round(h * 0.22)), 'rgba(255,255,255,0.55)');
    this.r(x + 1, baseY - Math.round(h * 0.45), Math.max(2, Math.round(w * 0.4)), 1, 'rgba(255,255,255,0.45)');
    this.r(x, baseY - 1, w, 1, '#2c3547');
  };

  AP.laptop = function (x, baseY, w) {
    var h = Math.max(3, Math.round(w * 0.62));
    this.r(x, baseY - h, w, h, '#5a6577');
    this.r(x + 1, baseY - h + 1, w - 2, h - 2, '#8fc0d4');
    this.r(x - 1, baseY - 1, w + 2, Math.max(1, Math.round(this.s * 0.7)), '#c9d2de');
  };

  /* ================================================================== plaza */

  function Plaza(canvas, bubbleLayer, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layer = bubbleLayer;
    this.sprites = [];
    this.zones = [];
    this.bubbles = [];
    this.hellos = {};
    this.reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onTeamHello = opts.onTeamHello || function () {};
    this.onTeamReturn = opts.onTeamReturn || function () {};
    this.speedFactor = this.reduced ? 0.45 : 1;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.env = document.createElement('canvas');
    this.front = document.createElement('canvas');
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
      canvas.style.cursor = hit.type === 'floor' ? 'default' : 'pointer';
    });
    canvas.addEventListener('mouseleave', function () {
      self.hover = null;
      canvas.style.cursor = '';
    });

    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- geometry */

  Plaza.prototype.geometry = function (w) {
    var cols, scale;
    if (w >= 880) { cols = 4; scale = 3; }
    else if (w >= 620) { cols = 2; scale = 3; }
    else { cols = 2; scale = 2; }
    var rows = 8 / cols;
    var padX = cols === 4 ? 14 : 8;
    var padTop = w >= 620 ? 44 : 36;
    var padBottom = w >= 620 ? 38 : 32;
    var gap = cols === 4 ? 10 : 8;
    var zoneW = (w - padX * 2 - gap * (cols - 1)) / cols;
    var headerH = w >= 620 ? 25 : 21;
    var labelFont = w >= 620 ? 11 : 9;
    return {
      cols: cols, rows: rows, pad: padX, padTop: padTop, padBottom: padBottom, gap: gap,
      zoneW: zoneW, scale: scale, headerH: headerH,
      labelFont: labelFont, labelH: Math.round(labelFont + 6),
      rowHeights: [], totalH: 0
    };
  };

  /* sizes shared by every room, independent of where the room sits */
  Plaza.prototype.baseMetrics = function () {
    var g = this.layout, s = g.scale, headerH = g.headerH;
    var wallH = Math.round(s * 13.5);
    var wallGap = Math.round(s * 2.7);
    var deskH = Math.max(10, Math.round(s * 7.4));
    return {
      s: s, headerH: headerH, wallH: wallH, wallGap: wallGap, deskH: deskH,
      deskBotLocal: headerH + wallH + wallGap + deskH,
      rowTopOff: Math.round(s * 11.3),
      spriteH: 18 * s,
      labelH: g.labelH,
      kitH: Math.round(s * 11)
    };
  };

  Plaza.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || this.canvas.parentNode.clientWidth || 360));
    if (w === this.w && this.zones.length && this.cssH) return;
    var g = this.geometry(w);
    this.w = w;
    this.layout = g;
    this.scale = g.scale;
    this.labelFont = g.labelFont;
    this.labelH = g.labelH;
    this.measureLabels();
    this.buildZones();
    this.applyCanvasSize();
    this.assignSlots(true);
    this.buildEnv();
  };

  Plaza.prototype.applyCanvasSize = function () {
    var layout = this.layout;
    if (!layout) return;
    if (this.cssH !== layout.totalH) {
      this.cssH = layout.totalH;
      this.canvas.style.height = layout.totalH + 'px';
    }
    this.h = Math.round(this.canvas.getBoundingClientRect().height || layout.totalH);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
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
        bounds: null,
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

    this.measureLabels();
    this.buildZones();
    this.applyCanvasSize();
    this.assignSlots(true);
    this.buildEnv();
  };

  Plaza.prototype.buildZones = function () {
    if (!this.layout) { this.zones = []; return; }
    var g = this.layout, b = this.baseMetrics();
    var self = this;
    var order = this.deptOrder || [];
    var shells = [];
    var rowHeights = [];

    order.forEach(function (id, i) {
      var col = i % g.cols;
      var row = Math.floor(i / g.cols);
      var list = self.deptMembers[id] || [];
      var n = Math.max(1, list.length);
      var sidePad = Math.max(6, Math.round(b.s * (n >= 4 ? 3 : 5)));
      var zoneW = Math.round(g.zoneW);
      var innerW = zoneW - sidePad * 2;
      var members = self.sprites.filter(function (s) { return s.dept === id; });
      var rowsNeeded = members.length ? self.packRows(members, innerW).length : 1;
      var rowStep = b.spriteH + b.labelH + 7;
      var walkTopLocal = b.headerH + b.wallH + b.spriteH + Math.max(2, Math.round(b.s));
      var footH = rowsNeeded === 1 ? Math.round(b.s * 18) + 8 : 8;
      var needH = Math.round(walkTopLocal + (rowsNeeded - 1) * rowStep + b.labelH + 4 + footH);
      rowHeights[row] = Math.max(rowHeights[row] || 0, needH);
      shells.push({ id: id, col: col, row: row, w: zoneW, sidePad: sidePad, n: list.length, list: list });
    });

    var y = g.padTop;
    for (var r = 0; r < g.rows; r++) {
      if (!rowHeights[r]) {
        rowHeights[r] = Math.round(b.headerH + b.wallH + b.spriteH + Math.max(2, Math.round(b.s)) + b.labelH + 4 + Math.round(b.s * 18) + 8);
      }
    }
    g.rowHeights = rowHeights;
    g.totalH = Math.round(g.padTop + g.padBottom + rowHeights.reduce(function (a, v) { return a + v; }, 0) + g.gap * (g.rows - 1));

    var zones = [];
    shells.forEach(function (sh) {
      var zone = {
        id: sh.id,
        no: (sh.list[0] && sh.list[0].deptNo) || String(zones.length + 1).padStart(2, '0'),
        name: (sh.list[0] && sh.list[0].deptName) || sh.id,
        count: sh.list.length,
        x: Math.round(g.pad + sh.col * (g.zoneW + g.gap)),
        y: Math.round(g.padTop + rowHeights.slice(0, sh.row).reduce(function (a, v) { return a + v + g.gap; }, 0)),
        w: sh.w,
        h: rowHeights[sh.row],
        headerH: g.headerH,
        style: DEPT_STYLE[sh.id] || DEFAULT_STYLE,
        sprites: self.sprites.filter(function (s) { return s.dept === sh.id; })
      };
      zone._m = self.zoneMetrics(zone, b);
      zones.push(zone);
    });

    this.zones = zones;
    this.zoneById = {};
    zones.forEach(function (z) { self.zoneById[z.id] = z; });
  };

  /* every measurement a room needs, in one place */
  Plaza.prototype.zoneMetrics = function (z, b) {
    b = b || this.baseMetrics();
    var s = b.s;
    var zy = z.y + z.headerH;
    var wallTop = zy;
    var wallBot = zy + b.wallH;
    var deskTopY = wallBot + b.wallGap;
    var deskBotY = deskTopY + b.deskH;
    var n = Math.max(1, z.count || 1);
    var sidePad = Math.max(6, Math.round(s * (n >= 4 ? 3 : 5)));
    var innerL = z.x + sidePad;
    var innerR = z.x + z.w - sidePad;
    var innerW = innerR - innerL;
    var slotW = innerW / n;
    var deskW = Math.floor(Math.min(s * 14, slotW - Math.max(3, s * 1.5)));
    if (n === 1) deskW = Math.floor(Math.min(innerW * 0.42, s * 18));
    if (deskW < s * 7) deskW = Math.round(s * 7);
    var desks = [];
    for (var i = 0; i < n; i++) {
      var cx = n === 1 ? z.x + z.w / 2 : innerL + slotW * (i + 0.5);
      desks.push({ cx: cx, x: cx - deskW / 2, w: deskW });
    }
    var walkTop = wallBot + b.spriteH + Math.max(2, Math.round(s));
    var walkBottom = z.y + z.h - b.labelH - Math.max(4, Math.round(s * 1.4));
    return {
      s: s, zy: zy, wallTop: wallTop, wallBot: wallBot, wallH: b.wallH,
      deskTopY: deskTopY, deskBotY: deskBotY, deskH: b.deskH,
      innerL: innerL, innerR: innerR, innerW: innerW, slotW: slotW, deskW: deskW,
      desks: desks, walkTop: walkTop, walkBottom: walkBottom, rowTopOff: b.rowTopOff,
      kitH: 0, kitTop: walkBottom
    };
  };

  /* name-tag width of one staff member, padding included */
  function tagWidth(sp) { return (sp.labelW || 30) + 10; }

  /* a row keeps every name tag apart: neighbouring tags still clear each other */
  function rowFits(row, innerW) {
    var n = row.length;
    if (!n) return true;
    var cellW = innerW / n;
    for (var i = 1; i < n; i++) {
      if ((tagWidth(row[i]) + tagWidth(row[i - 1])) / 2 + 4 > cellW) return false;
    }
    return true;
  }

  /* pack members into rows so their name tags never touch */
  Plaza.prototype.packRows = function (list, innerW) {
    var pool = list.slice().sort(function (a, b) { return tagWidth(b) - tagWidth(a); });
    var rows = [], cur = [];
    pool.forEach(function (sp) {
      if (cur.length && !rowFits(cur.concat([sp]), innerW)) {
        rows.push(cur);
        cur = [];
      }
      cur.push(sp);
    });
    if (cur.length) rows.push(cur);
    /* a lonely tail row is spread back over the row above it */
    if (rows.length > 1) {
      var last = rows[rows.length - 1];
      var prev = rows[rows.length - 2];
      while (last.length < prev.length - 1) last.unshift(prev.pop());
    }
    return rows;
  };

  /* a reserved spot per member keeps the room tidy and the name tags apart */
  Plaza.prototype.assignSlots = function (place) {
    if (!this.zones || !this.zones.length) return;
    var self = this;
    this.hellos = {};
    this.zones.forEach(function (z) {
      var m = z._m;
      if (!m) return;
      var list = z.sprites;
      if (!list.length) return;
      var rows = self.packRows(list, m.innerW);
      /* one row of staff leaves the foot of the room free for a lounge corner */
      m.kitH = rows.length === 1 ? Math.round(m.s * 18) : 0;
      m.kitTop = m.walkBottom - m.kitH;

      var rowY = [];
      if (rows.length === 1) {
        rowY.push(m.walkTop);
      } else {
        for (var i = 0; i < rows.length; i++) {
          rowY.push(m.walkTop + (m.walkBottom - m.walkTop) * (i / (rows.length - 1)));
        }
      }

      rows.forEach(function (row, ri) {
        var cellW = m.innerW / row.length;
        row.forEach(function (sp, ci) {
          var labW = tagWidth(sp);
          var fy = rowY[ri];
          /* the room rect is the hard limit: nobody steps over a wall and the tag stays inside it */
          sp.room = {
            x0: z.x + labW / 2 + 3,
            x1: z.x + z.w - labW / 2 - 3,
            y0: m.walkTop,
            y1: m.walkBottom
          };
          var fx = clamp(m.innerL + cellW * (ci + 0.5), sp.room.x0, sp.room.x1);
          var swingX = Math.max(0, Math.min(cellW / 2 - labW / 2 - 4, m.s * 2.2));
          var swingY = Math.min(m.s * 2, 2);
          sp.home = { x: fx, y: fy };
          sp.labelY = fy + 2;
          sp.bounds = {
            x0: clamp(fx - swingX, sp.room.x0, sp.room.x1),
            x1: clamp(fx + swingX, sp.room.x0, sp.room.x1),
            y0: Math.max(sp.room.y0, fy - swingY),
            y1: Math.min(sp.room.y1, fy + swingY)
          };
          sp.zone = z;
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
        });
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

  /* ------------------------------------------------------------- environment */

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

    var f = this.front;
    f.width = Math.round(w * dpr);
    f.height = Math.round(h * dpr);
    var fx = f.getContext('2d');
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.imageSmoothingEnabled = false;

    /* partition backdrop */
    x.fillStyle = '#232b3b';
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.045)';
    for (var gy = 6; gy < h; gy += 14) {
      for (var gx = 6; gx < w; gx += 14) x.fillRect(gx, gy, 1, 1);
    }

    var A = new Art(x, this.scale);
    var F = new Art(fx, this.scale);
    this.zones.forEach(function (z) {
      this.drawZoneBack(A, z);
      this.drawZoneDesks(F, z);
    }, this);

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

  /* ---- room shell ---- */

  Plaza.prototype.drawZoneBack = function (A, z) {
    var x = A.c, m = z._m, st = z.style;
    if (!m) return;

    x.fillStyle = 'rgba(6, 10, 18, 0.42)';
    rrect(x, z.x + 2, z.y + 4, z.w, z.h, 12);
    x.fill();

    x.fillStyle = st.floor;
    rrect(x, z.x, z.y, z.w, z.h, 12);
    x.fill();

    x.save();
    rrect(x, z.x, z.y, z.w, z.h, 12);
    x.clip();

    this.drawFloor(A, z, m);
    this.drawWall(A, z, m);
    this.drawWallItems(A, z, m);
    this.drawBackFurniture(A, z, m);
    this.drawRug(A, z, m);
    this.drawFloorKit(A, z, m);

    x.restore();

    x.strokeStyle = 'rgba(43, 51, 70, 0.14)';
    x.lineWidth = 1;
    rrect(x, z.x + 0.5, z.y + 0.5, z.w - 1, z.h - 1, 12);
    x.stroke();

    this.drawZoneHeader(A, z, m);
  };

  Plaza.prototype.drawFloor = function (A, z, m) {
    var st = z.style;
    var top = m.zy;
    var bottom = z.y + z.h;
    var rowH = Math.max(3, Math.round(m.s * 2));
    var pw = Math.max(18, Math.round(m.s * 13));
    A.r(z.x, top, z.w, bottom - top, st.floor);
    for (var ry = top, i = 0; ry < bottom; ry += rowH, i++) {
      var hh = Math.min(rowH, bottom - ry);
      if (i % 2) A.r(z.x, ry, z.w, hh, st.plank);
      var off = (i % 2) * Math.round(pw / 2);
      for (var px = z.x - off; px < z.x + z.w; px += pw) {
        A.r(px, ry, 1, hh, 'rgba(122, 98, 66, 0.10)');
      }
      A.r(z.x, ry, z.w, 1, 'rgba(122, 98, 66, 0.06)');
    }
  };

  Plaza.prototype.drawWall = function (A, z, m) {
    var st = z.style;
    A.r(z.x, m.wallTop, z.w, m.wallH, st.wall);
    A.r(z.x, m.wallTop, z.w, 2, 'rgba(70, 58, 40, 0.10)');
    var seam = Math.max(6, Math.round(m.s * 7));
    for (var xp = z.x + 6; xp < z.x + z.w; xp += seam) {
      A.r(xp, m.wallTop + 2, 1, m.wallH - 2, 'rgba(120, 100, 72, 0.10)');
    }
    var bb = Math.max(2, Math.round(m.s * 0.9));
    A.r(z.x, m.wallBot - bb, z.w, bb, st.wallDark);
    A.r(z.x, m.wallBot, z.w, 2, 'rgba(70, 56, 38, 0.20)');
  };

  /* each department gets its own wall: windows plus a piece of company kit */
  Plaza.prototype.drawWallItems = function (A, z, m) {
    var s = m.s, L = m.innerL, W = m.innerW;
    var winY = m.wallTop + Math.round(m.wallH * 0.08);
    var winH = Math.round(m.wallH * 0.48);
    var wy = m.wallTop + Math.round(m.wallH * 0.12);
    var wh = Math.round(m.wallH * 0.44);
    function win(a, b) { A.window(L + W * a, winY, W * (b - a), winH); }

    switch (z.id) {
      case 'main':
        win(0.02, 0.36);
        A.clock(L + W * 0.50, m.wallTop + m.wallH * 0.48, Math.round(s * 2.8));
        A.board(L + W * 0.60, wy, W * 0.36, wh, ['#f5c26b', '#9dc0e8'], '#c1803a');
        break;
      case 'side':
        A.board(L + W * 0.02, wy, W * 0.40, wh, ['#f5c26b', '#f2a3a3', '#9fd0a0', '#9dc0e8'], '#c9905e');
        win(0.50, 0.98);
        break;
      case 'finance':
        win(0.02, 0.34);
        A.chart(L + W * 0.40, wy, W * 0.24, wh, [0.5, 0.8, 0.35, 0.9], '#c0645a');
        A.chart(L + W * 0.70, wy, W * 0.26, wh, [0.3, 0.55, 0.75, 0.45], '#5f7f96');
        break;
      case 'health':
        win(0.50, 0.98);
        A.poster(L + W * 0.04, wy, W * 0.24, wh, '#bfe0b0', true);
        A.clock(L + W * 0.36, m.wallTop + m.wallH * 0.46, Math.round(s * 2.4));
        break;
      case 'career':
        A.cert(L + W * 0.03, wy, W * 0.17, wh * 0.86);
        A.board(L + W * 0.26, wy, W * 0.36, wh, ['#9dc0e8', '#f5c26b'], '#5f7f96');
        win(0.68, 0.98);
        break;
      case 'culture':
        A.corkBoard(L + W * 0.03, wy, W * 0.38, wh);
        win(0.50, 0.98);
        break;
      case 'beauty':
        A.lightStrip(L + W * 0.04, m.wallTop + Math.round(m.wallH * 0.2), W * 0.36);
        A.poster(L + W * 0.06, wy + Math.round(wh * 0.4), W * 0.2, Math.round(wh * 0.55), '#f3cdd6');
        win(0.52, 0.98);
        break;
      case 'relations':
        A.calendar(L + W * 0.03, wy, W * 0.16, wh);
        win(0.24, 0.62);
        A.corkBoard(L + W * 0.70, wy, W * 0.27, wh);
        break;
      default:
        win(0.05, 0.95);
    }
  };

  /* floor-standing kit along the wall, behind the desks */
  Plaza.prototype.drawBackFurniture = function (A, z, m) {
    var s = m.s, L = m.innerL, R = m.innerR, W = m.innerW, base = m.wallBot;
    var tall = Math.round(m.wallH * 0.95);

    switch (z.id) {
      case 'main':
        A.coffeeCorner(L - Math.round(s * 2), base, Math.round(Math.min(W * 0.3, s * 11)), Math.round(m.wallH * 0.9));
        A.plant(R + Math.round(s * 2), base, Math.round(m.wallH * 0.95));
        break;
      case 'side':
        A.studioLight(L - Math.round(s * 1.5), base, Math.round(m.wallH * 1.15));
        A.studioLight(R + Math.round(s * 1.5), base, Math.round(m.wallH * 1.15));
        break;
      case 'finance':
        A.cabinet(L - Math.round(s * 2), base, Math.max(8, Math.round(s * 3.6)), Math.round(m.wallH * 0.82));
        A.cabinet(R + Math.round(s * 1) - Math.max(8, Math.round(s * 3.6)), base, Math.max(8, Math.round(s * 3.6)), Math.round(m.wallH * 0.7));
        A.ledger(L + Math.round(W * 0.5) - Math.round(s * 2), base, Math.round(s * 4), Math.round(m.wallH * 0.8));
        break;
      case 'health':
        A.plant(L - Math.round(s * 1), base, Math.round(m.wallH * 1.05));
        A.waterCooler(R - Math.round(s * 4), base, Math.round(s * 4.4), Math.round(m.wallH * 0.95));
        break;
      case 'career':
        A.bookshelf(L - Math.round(s * 2), base, Math.max(10, Math.round(s * 5)), tall);
        break;
      case 'culture':
        A.sofa(L - Math.round(s * 2), base, Math.max(12, Math.round(s * 6.5)), Math.round(m.wallH * 0.72));
        A.turntable(R - Math.round(s * 6.5), base, Math.round(s * 4.6), Math.round(m.wallH * 0.8));
        break;
      case 'beauty':
        A.mirror(L - Math.round(s * 2), base, Math.max(10, Math.round(s * 4.4)), tall);
        A.rack(R - Math.round(s * 7), base, Math.round(s * 6.4), Math.round(m.wallH * 1.02));
        break;
      case 'relations':
        break;
      default:
        A.plant(R + Math.round(s * 2), base, Math.round(m.wallH * 0.9));
    }

    /* a plant for the wider rooms */
    if (z.count <= 2 && z.id !== 'health' && z.id !== 'relations') {
      A.plant(z.x + z.w / 2, base, Math.round(m.wallH * 0.7));
    }
  };

  /* lounge corner at the foot of a one-row room: keeps the floor from looking bare */
  Plaza.prototype.drawFloorKit = function (A, z, m) {
    if (!m.kitH) return;
    var s = m.s;
    var bottom = z.y + z.h - Math.round(s * 2);
    var L = m.innerL, W = m.innerW, h = m.kitH;

    /* a few floor details so the walkway does not look swept bare */
    A.r(L + W * 0.6, bottom - Math.round(h * 0.1), Math.round(s * 2.2), 1, 'rgba(150,124,92,0.22)');
    A.r(L + W * 0.22, bottom - Math.round(h * 0.16), Math.round(s * 1.8), 1, 'rgba(150,124,92,0.18)');

    switch (z.id) {
      case 'main':
        A.sofa(L + W * 0.04, bottom, Math.round(W * 0.3), Math.round(h * 0.86));
        A.table(L + W * 0.42, bottom, Math.round(W * 0.19), Math.round(h * 0.4));
        A.plant(L + W * 0.9, bottom, Math.round(h * 1.05));
        break;
      case 'health':
        A.standingMat(L + W * 0.03, bottom - Math.round(h * 0.3), Math.round(W * 0.26), Math.round(h * 0.3));
        A.waterCooler(L + W * 0.36, bottom, Math.round(s * 4.8), Math.round(h * 0.92));
        A.plant(L + W * 0.9, bottom, Math.round(h * 1.1));
        break;
      case 'finance':
        A.cabinet(L + W * 0.04, bottom, Math.max(9, Math.round(s * 3.8)), Math.round(h * 1.05));
        A.cabinet(L + W * 0.2, bottom, Math.max(9, Math.round(s * 3.8)), Math.round(h * 0.9));
        A.ledger(L + W * 0.44, bottom, Math.round(s * 4), Math.round(h * 0.85));
        A.plant(L + W * 0.9, bottom, Math.round(h * 1.0));
        break;
      case 'career':
        A.bookshelf(L + W * 0.02, bottom, Math.max(12, Math.round(s * 5.8)), Math.round(h * 1.12));
        A.sofa(L + W * 0.32, bottom, Math.round(W * 0.26), Math.round(h * 0.8));
        A.plant(L + W * 0.9, bottom, Math.round(h * 1.0));
        break;
      case 'culture':
        A.sofa(L + W * 0.02, bottom, Math.round(W * 0.32), Math.round(h * 0.92));
        A.turntable(L + W * 0.42, bottom, Math.round(s * 4.8), Math.round(h * 0.9));
        A.plant(L + W * 0.9, bottom, Math.round(h * 1.0));
        break;
      case 'beauty':
        A.mirror(L + W * 0.04, bottom, Math.max(10, Math.round(s * 4.4)), Math.round(h * 1.2));
        A.rack(L + W * 0.26, bottom, Math.round(s * 6.6), Math.round(h * 1.02));
        A.plant(L + W * 0.9, bottom, Math.round(h * 0.95));
        break;
      case 'relations':
        A.roundTable(L + W * 0.5, bottom - h * 0.34, Math.round(s * 4), true);
        A.sofa(L + W * 0.02, bottom, Math.round(W * 0.24), Math.round(h * 0.78));
        A.plant(L + W * 0.9, bottom, Math.round(h * 0.95));
        break;
      default:
        A.plant(L + W * 0.06, bottom, Math.round(h * 1.0));
        A.sofa(L + W * 0.3, bottom, Math.round(W * 0.28), Math.round(h * 0.8));
    }
  };

  Plaza.prototype.drawRug = function (A, z, m) {
    var inset = Math.round(m.innerW * 0.06);
    var top = m.deskBotY + Math.round(m.s * 3);
    var bottom = z.y + z.h - Math.round(m.s * 2.2);
    if (bottom - top < m.s * 8) return;
    var x0 = m.innerL + inset;
    var w = m.innerW - inset * 2;
    var h = bottom - top;
    var accent = z.style.accent;
    /* area rug in front of the desks: soft body, accent border, hairline inside */
    A.r(x0, top, w, h, accent + '10');
    A.r(x0, top, w, Math.max(2, Math.round(m.s * 0.6)), accent + '30');
    A.r(x0, bottom - Math.max(2, Math.round(m.s * 0.6)), w, Math.max(2, Math.round(m.s * 0.6)), accent + '30');
    A.r(x0, top, Math.max(2, Math.round(m.s * 0.6)), h, accent + '30');
    A.r(x0 + w - Math.max(2, Math.round(m.s * 0.6)), top, Math.max(2, Math.round(m.s * 0.6)), h, accent + '30');
    A.r(x0 + Math.round(m.s * 1.8), top + Math.round(m.s * 1.8), w - Math.round(m.s * 3.6), 1, accent + '1c');
    A.r(x0 + Math.round(m.s * 1.8), bottom - Math.round(m.s * 1.8), w - Math.round(m.s * 3.6), 1, accent + '1c');
  };

  Plaza.prototype.drawZoneHeader = function (A, z, m) {
    var x = A.c, st = z.style, s = m.s, cy;
    x.fillStyle = st.bar;
    x.fillRect(z.x, z.y, z.w, z.headerH);
    x.fillStyle = st.accent;
    x.fillRect(z.x, z.y, z.w, Math.max(3, Math.round(s * 0.5)));
    x.fillStyle = 'rgba(43, 51, 70, 0.10)';
    x.fillRect(z.x, z.y + z.headerH - 1, z.w, 1);

    var topBar = Math.max(3, Math.round(s * 0.5));
    cy = z.y + topBar + (z.headerH - topBar) / 2;
    var chipW = Math.round(z.headerH * 0.62);
    var chipH = z.headerH - topBar - 7;
    x.fillStyle = st.accent;
    rrect(x, z.x + 6, z.y + topBar + 3, chipW, chipH, 4);
    x.fill();
    x.fillStyle = '#fffaf0';
    x.font = '800 ' + Math.round(chipH * 0.68) + 'px ' + FONT;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(z.no, z.x + 6 + chipW / 2, cy + 0.5);

    var nameFont = z.w >= 240 ? 13 : (z.w >= 170 ? 12 : 11);
    x.fillStyle = st.ink;
    x.font = '800 ' + nameFont + 'px ' + FONT;
    x.textAlign = 'left';
    x.fillText(z.name, z.x + 6 + chipW + 5, cy + 0.5);

    x.fillStyle = 'rgba(43, 51, 70, 0.52)';
    x.font = '700 ' + Math.round(nameFont * 0.82) + 'px ' + FONT;
    x.textAlign = 'right';
    x.fillText(z.count + '명', z.x + z.w - 8, cy + 1);

    x.fillStyle = 'rgba(255, 255, 255, 0.35)';
    x.fillRect(z.x + 12, z.y + z.headerH, z.w - 24, 1);
  };

  /* ---- desk row: drawn over the staff so people stand behind their desks ---- */

  Plaza.prototype.drawZoneDesks = function (A, z) {
    var m = z._m;
    if (!m) return;
    var s = m.s, x = A.c;
    var self = this;

    m.desks.forEach(function (d) {
      var dual = z.id === 'side' || z.id === 'finance';
      A.desk(d.x, m.deskTopY, d.w, m.deskH, {
        chair: z.id === 'beauty' ? '#b58d95' : (z.id === 'culture' ? '#7a6d8a' : '#54607a')
      });
      self.drawDeskKit(A, z, m, d, dual);
    });
  };

  Plaza.prototype.drawDeskKit = function (A, z, m, d, dual) {
    var s = m.s;
    var baseY = m.deskTopY + Math.max(1, Math.round(s * 0.6));
    var dw = d.w;
    var monW = Math.max(8, Math.round(Math.min(dw * 0.42, s * 5.2)));
    var monH = Math.max(5, Math.round(Math.min(monW * 0.74, s * 3.6)));
    var cx = d.x + dw / 2;

    switch (z.id) {
      case 'side': {
        /* dual monitors, a mic and a mug on every desk */
        A.monitor(cx - monW - 1, baseY, monW, monH);
        A.monitor(cx + 1, baseY, monW, monH);
        break;
      }
      case 'finance': {
        A.monitor(cx - Math.round(dw * 0.3) - monW / 2, baseY, monW, monH);
        /* calculator + ledger stack */
        A.r(d.x + dw - Math.round(dw * 0.26), baseY - Math.round(s * 1.1), Math.max(3, Math.round(dw * 0.16)), Math.max(2, Math.round(s * 1.1)), '#e8e2d2');
        A.r(d.x + 2, baseY - Math.round(s * 0.8), Math.round(dw * 0.18), Math.max(1, Math.round(s * 0.6)), '#f2e6cf');
        A.r(d.x + 2, baseY - Math.round(s * 1.5), Math.round(dw * 0.18), Math.max(1, Math.round(s * 0.6)), '#e0cfa8');
        break;
      }
      case 'career': {
        A.laptop(cx - Math.round(dw * 0.26), baseY, Math.round(dw * 0.42));
        A.r(d.x + dw - Math.round(dw * 0.2), baseY - Math.round(s * 0.7), Math.max(3, Math.round(dw * 0.14)), Math.max(1, Math.round(s * 0.7)), '#f2e6cf');
        break;
      }
      case 'culture': {
        A.monitor(cx - Math.round(dw * 0.28), baseY, monW, monH);
        /* headphones */
        A.r(d.x + dw - Math.round(dw * 0.24), baseY - Math.round(s * 1.4), Math.max(3, Math.round(dw * 0.12)), Math.max(2, Math.round(s * 0.5)), '#4d5566');
        A.r(d.x + dw - Math.round(dw * 0.26), baseY - Math.round(s * 1.0), Math.max(1, Math.round(s * 0.4)), Math.max(1, Math.round(s * 0.9)), '#4d5566');
        break;
      }
      case 'beauty': {
        /* vanity mirror ring + care bottles */
        var r = Math.max(3, Math.round(s * 1.6));
        A.disc(cx + Math.round(dw * 0.18), baseY - r, r, r, '#f6dfe4');
        A.disc(cx + Math.round(dw * 0.18), baseY - r, r - 1, r - 1, '#fdf4f6');
        A.r(d.x + 2, baseY - Math.round(s * 1.6), Math.max(2, Math.round(s * 0.8)), Math.max(2, Math.round(s * 1.6)), '#d9a6b2');
        A.r(d.x + 3 + Math.round(s * 0.9), baseY - Math.round(s * 1.1), Math.max(2, Math.round(s * 0.7)), Math.max(2, Math.round(s * 1.1)), '#a8c4d8');
        break;
      }
      case 'relations': {
        A.monitor(cx - Math.round(dw * 0.3), baseY, monW, monH);
        /* small gift box */
        A.r(d.x + dw - Math.round(dw * 0.24), baseY - Math.round(s * 1.2), Math.max(3, Math.round(dw * 0.14)), Math.max(2, Math.round(s * 1.2)), '#e6b0b6');
        A.r(d.x + dw - Math.round(dw * 0.24) + 1, baseY - Math.round(s * 1.2) - 1, Math.max(1, Math.round(s * 0.4)), Math.max(1, Math.round(s * 0.8)), '#fbf3e2');
        break;
      }
      case 'main': {
        A.monitor(cx - Math.round(dw * 0.26) - monW / 2, baseY, monW + 2, monH + 1);
        /* nameplate + phone + tray */
        A.r(cx + Math.round(dw * 0.12), baseY - Math.round(s * 0.7), Math.round(dw * 0.2), Math.max(1, Math.round(s * 0.7)), '#e8c08a');
        A.r(d.x + 2, baseY - Math.round(s * 0.9), Math.max(3, Math.round(dw * 0.14)), Math.max(2, Math.round(s * 0.9)), '#3d475c');
        A.r(d.x + 2, baseY - Math.round(s * 0.9) - 1, Math.max(1, Math.round(dw * 0.06)), Math.max(1, Math.round(s * 0.5)), '#3d475c');
        break;
      }
      default: {
        A.monitor(cx - monW / 2, baseY, monW, monH);
      }
    }

    /* mug on every desk */
    A.r(d.x + dw - Math.max(3, Math.round(s * 1.1)), baseY - Math.max(2, Math.round(s * 0.9)), Math.max(2, Math.round(s * 0.8)), Math.max(2, Math.round(s * 0.9)), '#fbf7ee');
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

  Plaza.prototype.zoneAt = function (x, y) {
    for (var i = 0; i < this.zones.length; i++) {
      var z = this.zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  };

  /* one room's team says hello inside its own four walls, then goes back */
  Plaza.prototype.helloZone = function (z, x) {
    if (!z || !z.sprites || !z.sprites.length) return false;
    var m = z._m;
    if (!m) return false;
    var now = performance.now();
    var rows = this.packRows(z.sprites, m.innerW);
    var rowCount = rows.length;
    var top = m.walkTop, bottom = m.walkBottom;
    var rowY = [];
    var i;
    if (rowCount === 1) {
      rowY.push(top);
    } else {
      for (i = 0; i < rowCount; i++) rowY.push(top + (bottom - top) * (i / (rowCount - 1)));
    }
    /* the formation slides toward the tapped spot but never past a wall */
    var anchor = clamp(typeof x === 'number' ? x : z.x + z.w / 2, m.innerL + 4, m.innerR - 4);
    var focusY = rowY[Math.floor((rowY.length - 1) / 2)];
    var self = this;
    var total = 0;
    var gapX = 9;

    rows.forEach(function (row, ri) {
      /* keep each member on their own side of the room so paths never cross */
      var ordered = row.slice().sort(function (a, b) { return a.home.x - b.home.x; });
      var widths = ordered.map(tagWidth);
      var span = widths.reduce(function (a, v) { return a + v; }, 0) + gapX * (ordered.length - 1);
      var fit = span <= m.innerW;
      var start = fit ? clamp(anchor - span / 2, m.innerL, m.innerR - span) : m.innerL;
      var cursor = start;

      ordered.forEach(function (sp, ci) {
        var tx = fit ? cursor + widths[ci] / 2 : sp.home.x;
        cursor += widths[ci] + gapX;
        tx = clamp(tx, sp.room.x0, sp.room.x1);
        sp.tx = tx;
        sp.ty = rowY[ri];
        sp.focus = { x: anchor, y: focusY };
        sp.mode = 'hello';
        sp.pauseUntil = 0;
        sp.arrived = false;
        sp.frame = null;
        sp.dir = tx >= sp.x ? 1 : -1;
        var dist = Math.hypot(tx - sp.x, rowY[ri] - sp.y);
        sp.speed = clamp(dist / 0.7, 80, 340) * (self.reduced ? 0.55 : 1);
        total++;
      });
    });

    this.hellos[z.id] = {
      zone: z, total: total, arrived: 0,
      point: { x: anchor, y: focusY },
      until: now + 4200
    };
    this.onTeamHello({ zone: z, total: total });
    return true;
  };

  Plaza.prototype.say = function (s, text, ms) {
    var maxBubbles = this.w < 620 ? 2 : 4;
    if (!s || this.bubbles.length >= maxBubbles) return;
    var el = document.createElement('div');
    el.className = 'bubble';
    el.textContent = text;
    this.layer.appendChild(el);
    var bw = el.offsetWidth || 60;
    var bh = el.offsetHeight || 22;
    /* keep speech bubbles from covering each other's speaker */
    for (var i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (!b.s) continue;
      if (Math.abs(b.s.x - s.x) < (bw + b.w) / 2 + 8 && Math.abs(b.s.y - s.y) < 34) {
        el.remove();
        return;
      }
    }
    this.bubbles.push({
      el: el, s: s, until: performance.now() + (ms || 1700),
      w: bw, h: bh
    });
  };

  Plaza.prototype.clearBubbles = function () {
    this.bubbles.forEach(function (b) { b.el.remove(); });
    this.bubbles = [];
  };

  Plaza.prototype.roam = function (s) {
    var b = s.bounds;
    if (!b) return;
    s.tx = rand(b.x0, b.x1);
    s.ty = b.y1 > b.y0 ? rand(b.y0, b.y1) : b.y0;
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
    var self = this;
    var i, s;

    /* a team hello starts and ends inside its own room */
    Object.keys(this.hellos).forEach(function (id) {
      var h = self.hellos[id];
      if (!h) return;
      if (now <= h.until) return;
      delete self.hellos[id];
      h.zone.sprites.forEach(function (p) {
        p.frame = null;
        p.focus = null;
        if (self.reduced) {
          p.x = p.tx = p.home.x;
          p.y = p.ty = p.home.y;
          p.mode = 'pause';
          p.pauseUntil = now + rand(2600, 6200);
        } else {
          self.goHome(p);
        }
      });
      if (h.zone.sprites.length) {
        self.say(h.zone.sprites[0], RETURN_LINES[Math.floor(Math.random() * RETURN_LINES.length)], 1400);
      }
      self.onTeamReturn({ zone: h.zone, total: h.total });
    });

    for (i = 0; i < sp.length; i++) {
      s = sp[i];
      var dx = s.tx - s.x;
      var dy = s.ty - s.y;
      var dist = Math.hypot(dx, dy);

      if (s.mode === 'hello' || s.mode === 'roam' || s.mode === 'return') {
        if (dist > 1.5) {
          var step = Math.min(dist, s.speed * dt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
          s.dir = dx >= 0 ? 1 : -1;
          s.animTime += dt * (s.mode === 'return' ? 1.7 : (s.mode === 'hello' ? 2.6 : 1));
          s.moving = true;
        } else {
          s.moving = false;
          if (s.mode === 'hello') {
            s.mode = 'helloTalk';
            s.animTime = 0;
            s.frame = 'wave';
            if (s.focus) s.dir = s.focus.x >= s.x ? 1 : -1;
            if (Math.random() < 0.4) s.hop = 1;
            var hh = this.hellos[s.zone.id];
            if (hh) {
              hh.arrived++;
              if (hh.arrived >= hh.total) hh.until = Math.min(hh.until, now + 3000);
              this.say(s, HELLO_LINES[Math.floor(Math.random() * HELLO_LINES.length)], 1600);
            }
          } else if (s.mode === 'return') {
            s.mode = 'pause';
            s.pauseUntil = now + rand(1800, 4600);
            s.frame = null;
          } else {
            s.mode = 'pause';
            s.pauseUntil = now + rand(1400, 4400);
            if (Math.random() < 0.24) {
              s.frame = 'wave';
              this.say(s, IDLE_LINES[Math.floor(Math.random() * IDLE_LINES.length)], 1500);
            }
          }
        }
        /* the room is the hard limit: nobody steps over a wall */
        if (s.room) {
          s.x = clamp(s.x, s.room.x0, s.room.x1);
          s.y = clamp(s.y, s.room.y0, s.room.y1);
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
      } else if (s.mode === 'helloTalk') {
        s.moving = false;
        if (s.focus) s.dir = s.focus.x >= s.x ? 1 : -1;
        s.frame = 'wave';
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
      var by = b.s.y - this.scale * 18 - 12;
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
      var zs = this.zoneAt(b.s.x, b.s.y);
      if (zs) {
        var zTop = zs.y + zs.headerH + b.h + 2;
        if (by < zTop) by = Math.min(zTop, b.s.y - 4);
        /* a bubble never leaves its own room */
        if (b.w + 8 > zs.w) bx = zs.x + zs.w / 2;
        else bx = clamp(bx, zs.x + b.w / 2 + 3, zs.x + zs.w - b.w / 2 - 3);
      }
      b.el.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) translate(-50%,-100%)';
    }
  };

  /* -------------------------------------------------------------------- draw */

  /* the name tag is pinned right under the feet, always */
  Plaza.prototype.placeLabels = function (list) {
    var h = this.labelH;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var w = (s.labelW || 30) + 10;
      s._label = { x: s.x - w / 2, y: s.y + 2, w: w, h: h };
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

  Plaza.prototype.drawSprite = function (ctx, s, sc) {
    var spriteW = 12 * sc;
    var spriteH = 18 * sc;
    ctx.fillStyle = 'rgba(58,44,28,0.15)';
    ctx.fillRect(Math.round(s.x - spriteW * 0.26), Math.round(s.y - 2), Math.round(spriteW * 0.52), Math.max(3, Math.round(sc / 2)));

    var frame = 'idle';
    if (s.mode === 'hello' && s.moving) frame = (Math.floor(s.animTime * 6) % 2) ? 'walk2' : 'walk';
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
  };

  Plaza.prototype.draw = function (now) {
    var ctx = this.ctx;
    var self = this;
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

    var self = this;
    Object.keys(this.hellos).forEach(function (id) {
      var h = self.hellos[id];
      if (!h) return;
      var pulse = (Math.sin(now / 240) + 1) / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 170,' + (0.32 + pulse * 0.28) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.point.x, h.point.y + 3, 18 + pulse * 7, 8 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    /* staff standing at their desk go behind the desk row, the rest in front */
    var behind = [], front = [];
    for (var i = 0; i < sp.length; i++) {
      var z = this.zoneAt(sp[i].x, sp[i].y);
      var lim = z && z._m ? z._m.deskBotY + 0.5 : -1e9;
      if (sp[i].y <= lim) behind.push(sp[i]); else front.push(sp[i]);
    }
    behind.forEach(function (p) { self.drawSprite(ctx, p, sc); });

    ctx.drawImage(this.front, 0, 0, this.w, this.h);

    front.forEach(function (p) { self.drawSprite(ctx, p, sc); });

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
