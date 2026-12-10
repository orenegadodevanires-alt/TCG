(function (V) {
  'use strict';
  V.TILE = 48;
  V.W = 960;
  V.H = 540;
  V.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  V.lerp = (a, b, t) => a + (b - a) * t;
  V.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  V.sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

  // PRNG determinístico (arte procedural e testes reproduzíveis)
  V.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  V.deepCopy = (o) => JSON.parse(JSON.stringify(o));

  V.log = [];
  V.note = (m) => { V.log.push(m); if (V.log.length > 200) V.log.shift(); };
})((window.V = window.V || {}));
