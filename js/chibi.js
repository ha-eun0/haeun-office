/*!
 * Veggie Office — mini 3D clay chibi avatars (SVG)
 * Draws a soft, round, clay-render style office worker from the `look`
 * object in data/daily-office.json: hair style + colour, skin tone, outfit
 * colour, shirt, tie and glasses. No external assets: every avatar is a
 * single inline SVG so it stays crisp at any size on the 3D office plate.
 */
(function (global) {
  'use strict';

  var SKIN = {
    light: { base: '#f8dcc6', shade: '#e9bd9f', light: '#ffefe1' },
    mid: { base: '#efc7a4', shade: '#d8a884', light: '#fbe0c8' },
    tan: { base: '#ddb08a', shade: '#c1926c', light: '#f0c8a5' }
  };

  var DEFAULT_LOOK = {
    hair: 'bob', hairColor: '#3b2b24', skin: 'light',
    outfit: 'shirt', outfitColor: '#7e93ad', shirt: '#f7f3e8', tie: null, glasses: false
  };

  function shade(hex, amt) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
    if (!m) return hex;
    var c = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)].map(function (v) {
      var n = amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
      return Math.max(0, Math.min(255, Math.round(n)));
    });
    return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  var uidSeq = 0;

  /* --- hair layers ------------------------------------------------------ */
  function hairBack(style, color) {
    var dark = shade(color, -0.16);
    switch (style) {
      case 'long':
        return '<path d="M16 22c0-9 7-15.5 16-15.5S48 13 48 22v27c0 3.4-3.4 4.6-5.6 2.4V23h-20.8v28.4C19.4 53.6 16 52.4 16 49Z" fill="' + dark + '"/>';
      case 'perm':
        return '<g fill="' + dark + '">' +
          '<circle cx="20" cy="20" r="7.4"/><circle cx="27" cy="13.4" r="7.4"/>' +
          '<circle cx="37" cy="13.4" r="7.4"/><circle cx="44" cy="20" r="7.4"/>' +
          '<circle cx="45" cy="29" r="6.2"/><circle cx="19" cy="29" r="6.2"/></g>';
      case 'buzz':
        return '<path d="M18.5 24c0-8.4 6-13.6 13.5-13.6S45.5 15.6 45.5 24Z" fill="' + dark + '"/>';
      case 'short':
        return '<path d="M17.6 25c0-9 6.4-15 14.4-15s14.4 6 14.4 15v3.4h-4V23H21.6v5.4h-4Z" fill="' + dark + '"/>';
      default: /* bob */
        return '<path d="M16.4 25c0-9.4 7-16 15.6-16s15.6 6.6 15.6 16v8.6c0 3.2-3 4.4-5.2 2.3l-.6-11H22.2l-.6 11c-2.2 2.1-5.2.9-5.2-2.3Z" fill="' + dark + '"/>';
    }
  }

  function hairFringe(style, color) {
    if (style === 'perm') {
      return '<g fill="' + color + '">' +
        '<circle cx="23" cy="16.4" r="6.6"/><circle cx="32" cy="12.6" r="7"/>' +
        '<circle cx="41" cy="16.4" r="6.6"/></g>' +
        '<path d="M18 24c1.6-6.6 6.6-11 14-11s12.4 4.4 14 11c-3-4.2-8-6.4-14-6.4S21 19.8 18 24Z" fill="' + shade(color, 0.08) + '"/>';
    }
    if (style === 'buzz') {
      return '<path d="M18.6 23.4c1.2-7.4 6.4-12 13.4-12s12.2 4.6 13.4 12c-3.4-5-8-7.4-13.4-7.4s-10 2.4-13.4 7.4Z" fill="' + color + '"/>';
    }
    if (style === 'short') {
      return '<path d="M18.4 24c1-7.6 6.2-12.6 13.6-12.6 7.4 0 12.6 5 13.6 12.6-3.2-5.6-8-8.2-13.6-8.2S21.6 18.4 18.4 24Z" fill="' + color + '"/>';
    }
    /* bob + long share a soft side-swept fringe */
    return '<path d="M18 24.4c1.4-8 6.8-13 14-13 7.2 0 12.6 5 14 13-3.2-5.4-7.6-8.4-13-8.4-2.2 0-4.2.4-6 1.2 3.4.6 5.6 2 6.6 4.2-4.4-1.4-8.6-1-12.4 1.6Z" fill="' + color + '"/>' +
      '<path d="M17.4 25.6c0-9.4 6.6-15.8 14.6-15.8s14.6 6.4 14.6 15.8c-1.2-6-5.8-9.6-11.4-9.6-3 0-5.4.8-7.4 2.2 2.6.2 4.8 1.2 6.2 3-5-1.4-9.6-.6-13.4 2.4-.6.4-1.6 1.2-3.2 2Z" fill="' + color + '"/>';
  }

  /* --- avatar ----------------------------------------------------------- */
  function svg(look, opts) {
    look = Object.assign({}, DEFAULT_LOOK, look || {});
    opts = opts || {};
    var uid = 'c' + (++uidSeq);
    var skin = SKIN[look.skin] || SKIN.light;
    var hair = look.hairColor || '#3b2b24';
    var outfit = look.outfitColor || '#7e93ad';
    var shirt = look.shirt || '#f7f3e8';
    var tie = look.tie;
    var dark = shade(outfit, -0.22);
    var light = shade(outfit, 0.16);

    var face =
      '<circle cx="32" cy="25.4" r="14" fill="url(#skin' + uid + ')"/>' +
      '<circle cx="32" cy="25.4" r="14" fill="none" stroke="rgba(120,78,48,.16)" stroke-width=".7"/>' +
      /* ears */
      '<circle cx="18.4" cy="27.4" r="2.5" fill="' + skin.base + '"/>' +
      '<circle cx="45.6" cy="27.4" r="2.5" fill="' + skin.base + '"/>' +
      /* eyes */
      '<ellipse cx="27.2" cy="26.6" rx="1.55" ry="2" fill="#3a2820"/>' +
      '<ellipse cx="36.8" cy="26.6" rx="1.55" ry="2" fill="#3a2820"/>' +
      '<circle cx="26.8" cy="25.8" r=".62" fill="#fff" opacity=".9"/>' +
      '<circle cx="36.4" cy="25.8" r=".62" fill="#fff" opacity=".9"/>' +
      /* blush + mouth */
      '<ellipse cx="23.6" cy="30.4" rx="2.5" ry="1.4" fill="#ef9a80" opacity=".38"/>' +
      '<ellipse cx="40.4" cy="30.4" rx="2.5" ry="1.4" fill="#ef9a80" opacity=".38"/>' +
      '<path d="M30.4 31.2q1.6 1.4 3.2 0" stroke="#b2624e" stroke-width="1.05" fill="none" stroke-linecap="round"/>' +
      /* cheek light */
      '<ellipse cx="26.6" cy="17.6" rx="6.4" ry="4.2" fill="#fff" opacity=".16"/>';

    var glasses = look.glasses
      ? '<g fill="none" stroke="#6c5642" stroke-width="1.05" opacity=".92">' +
        '<rect x="21.8" y="23.4" width="9.4" height="7" rx="2.6"/>' +
        '<rect x="32.8" y="23.4" width="9.4" height="7" rx="2.6"/>' +
        '<path d="M31.2 26.4h1.6"/><path d="M21.8 26.2h-2.6"/><path d="M42.2 26.2h2.4"/></g>'
      : '';

    var torso =
      '<path d="M20.6 47.4c1.4-5.4 6.2-8.2 11.4-8.2s10 2.8 11.4 8.2c.9 3.6 1.5 9.2 1.5 14.6-7.6 3.2-18.2 3.2-25.8 0 0-5.4.6-11 1.5-14.6Z" fill="url(#fit' + uid + ')"/>' +
      '<path d="M20.6 47.4c1.4-5.4 6.2-8.2 11.4-8.2s10 2.8 11.4 8.2c.9 3.6 1.5 9.2 1.5 14.6-7.6 3.2-18.2 3.2-25.8 0 0-5.4.6-11 1.5-14.6Z" fill="none" stroke="rgba(90,60,35,.14)" stroke-width=".7"/>' +
      '<path d="M28.4 40.6 32 48.4l3.6-7.8c-2.4-1-4.8-1-7.2 0Z" fill="' + shirt + '"/>' +
      (tie
        ? '<path d="M32 43.4l-2.1 2.9 2.1 8.6 2.1-8.6Z" fill="' + tie + '"/>' +
          '<path d="M30.1 42.2h3.8l-1.9 2.4Z" fill="' + shade(tie, -0.16) + '"/>'
        : '<path d="M28.8 41.2 32 45.8l3.2-4.6" fill="none" stroke="' + shade(shirt, -0.14) + '" stroke-width=".9" stroke-linecap="round"/>') +
      /* arms */
      '<rect x="14.4" y="45.6" width="6.6" height="19" rx="3.3" fill="' + dark + '" transform="rotate(7 17.7 55)"/>' +
      '<rect x="43" y="45.6" width="6.6" height="19" rx="3.3" fill="' + dark + '" transform="rotate(-7 46.3 55)"/>' +
      '<circle cx="16.6" cy="65.6" r="3.2" fill="' + skin.base + '"/>' +
      '<circle cx="47.4" cy="65.6" r="3.2" fill="' + skin.base + '"/>' +
      /* legs + shoes */
      '<rect x="24.6" y="63.6" width="6.6" height="17" rx="3.3" fill="#4b4038"/>' +
      '<rect x="32.8" y="63.6" width="6.6" height="17" rx="3.3" fill="#4b4038"/>' +
      '<rect x="23.2" y="77.4" width="9.4" height="6" rx="3" fill="#3b322c"/>' +
      '<rect x="31.4" y="77.4" width="9.4" height="6" rx="3" fill="#3b322c"/>';

    var svgStr =
      '<svg viewBox="0 0 64 92" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">' +
      '<defs>' +
      '<radialGradient id="skin' + uid + '" cx="38%" cy="28%" r="78%">' +
      '<stop offset="0" stop-color="' + skin.light + '"/><stop offset="62%" stop-color="' + skin.base + '"/>' +
      '<stop offset="1" stop-color="' + skin.shade + '"/></radialGradient>' +
      '<linearGradient id="fit' + uid + '" x1="0" y1="0" x2=".35" y2="1">' +
      '<stop offset="0" stop-color="' + light + '"/><stop offset="55%" stop-color="' + outfit + '"/>' +
      '<stop offset="1" stop-color="' + shade(outfit, -0.18) + '"/></linearGradient>' +
      '<filter id="bl' + uid + '" x="-40%" y="-40%" width="180%" height="180%">' +
      '<feGaussianBlur stdDeviation="1.8"/></filter>' +
      '</defs>' +
      /* soft floor shadow */
      '<ellipse cx="32" cy="86.6" rx="16.4" ry="4" fill="#6b4526" opacity=".22" filter="url(#bl' + uid + ')"/>' +
      hairBack(look.hair, hair) +
      torso +
      '<rect x="28.6" y="35.4" width="6.8" height="7" rx="3.4" fill="' + skin.shade + '"/>' +
      face +
      hairFringe(look.hair, hair) +
      glasses +
      '</svg>';
    return svgStr;
  }

  global.VegChibi = { svg: svg, shade: shade };
})(window);
