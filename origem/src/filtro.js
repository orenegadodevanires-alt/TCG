(function (V) {
  'use strict';
  // Cache de filtros do canvas.
  //
  // `ctx.filter` (blur, brightness, sepia...) é aplicado de novo a CADA desenho. Com GPU custa pouco;
  // sem GPU (Chromium/Electron caindo no SwiftShader, PC fraco, alguns celulares) cada desenho filtrado
  // custa milissegundos, e uma sala com dezenas deles derruba o jogo para poucos quadros por segundo
  // (a "travada" do Mirante da Patrulha, objetivo 16: a ponte e a patrulha eram desenhadas com blur
  // e sepia peça por peça, todo quadro).
  //
  // Aqui o canvas principal ganha um drawImage que, quando há filtro ligado, desenha uma cópia JÁ
  // filtrada da imagem (feita uma vez e guardada). O resultado na tela é o mesmo; o custo é o de um
  // drawImage comum. Vale para imagens (Image) e para canvases marcados como estáticos (_estatico).
  // Canvases que mudam de conteúdo continuam pelo caminho normal.
  //
  // A memória é limitada: as cópias mais antigas saem quando o total passa do teto.
  const APK = /VaniresAPK/.test(navigator.userAgent) || /Android/.test(navigator.userAgent);
  const TETO = (APK ? 72 : 192) * 1024 * 1024;     // bytes de cópias filtradas
  const nativo = CanvasRenderingContext2D.prototype.drawImage;
  const porImg = new WeakMap();                    // src -> Map(filtro -> entrada)
  const lru = new Set();                           // entradas em ordem de uso (a mais antiga primeiro)
  let total = 0;
  const F = (V.filtroCache = { hits: 0, criadas: 0, lentos: 0, bytes: () => total, entradas: () => lru.size });

  const largura = (s) => s.naturalWidth || s.videoWidth || s.width || 0;
  const altura = (s) => s.naturalHeight || s.videoHeight || s.height || 0;
  function cacheavel(s) {
    if (!s) return false;
    if (typeof HTMLImageElement !== 'undefined' && s instanceof HTMLImageElement) return s.complete && s.naturalWidth > 0;
    if (typeof HTMLCanvasElement !== 'undefined' && s instanceof HTMLCanvasElement) return !!s._estatico && s.width > 0;
    if (typeof ImageBitmap !== 'undefined' && s instanceof ImageBitmap) return s.width > 0;
    return false;
  }
  // margem para o borrão não ser cortado na borda
  function margem(fl) {
    const m = /blur\(\s*([\d.]+)px\)/.exec(fl); return m ? Math.ceil(parseFloat(m[1]) * 2.5) + 1 : 0;
  }
  function tira(e) { lru.delete(e); total -= e.bytes; const m = porImg.get(e.src); if (m) m.delete(e.fl); }
  function obtem(src, fl) {
    let m = porImg.get(src); if (!m) porImg.set(src, (m = new Map()));
    let e = m.get(fl);
    if (e) { F.hits++; lru.delete(e); lru.add(e); return e; }
    const w = largura(src), h = altura(src), p = margem(fl);
    if (!w || !h || (w + 2 * p) * (h + 2 * p) > 4096 * 4096) return null;
    const cv = document.createElement('canvas'); cv.width = w + 2 * p; cv.height = h + 2 * p;
    const g = cv.getContext('2d'); g.filter = fl; nativo.call(g, src, p, p); g.filter = 'none';
    e = { src, fl, cv, pad: p, bytes: cv.width * cv.height * 4 };
    m.set(fl, e); lru.add(e); total += e.bytes; F.criadas++;
    for (const v of lru) { if (total <= TETO) break; if (v !== e) tira(v); }
    return e;
  }

  // instala no contexto de desenho da tela (não nos canvases de cozimento)
  F.instala = function (ctx) {
    if (ctx._filtroCache) return;
    ctx._filtroCache = true;
    ctx.drawImage = function (src, a, b, c, d, e, f, g, h) {
      const fl = this.filter;
      if (!fl || fl === 'none') return nativo.apply(this, arguments);
      if (!cacheavel(src)) { F.lentos++; return nativo.apply(this, arguments); }
      const r = obtem(src, fl); if (!r) { F.lentos++; return nativo.apply(this, arguments); }
      const n = arguments.length, p = r.pad;
      this.filter = 'none';
      try {
        if (n === 3) nativo.call(this, r.cv, a - p, b - p);
        else if (n === 5) {
          const kx = c / largura(src), ky = d / altura(src);
          nativo.call(this, r.cv, a - p * kx, b - p * ky, c + 2 * p * kx, d + 2 * p * ky);
        } else {
          const kx = g / c, ky = h / d;
          nativo.call(this, r.cv, a, b, c + 2 * p, d + 2 * p, e - p * kx, f - p * ky, g + 2 * p * kx, h + 2 * p * ky);
        }
      } finally { this.filter = fl; }
    };
    // o que ainda é filtrado ao vivo (formas, retângulos) é contado para o teste de desempenho
    for (const nome of ['fill', 'fillRect', 'stroke', 'strokeRect', 'fillText']) {
      const orig = CanvasRenderingContext2D.prototype[nome];
      ctx[nome] = function () { if (this.filter && this.filter !== 'none') F.lentos++; return orig.apply(this, arguments); };
    }
  };
  // marca um canvas como de conteúdo fixo (pode ter cópias filtradas em cache)
  V.estatico = (cv) => { if (cv) cv._estatico = true; return cv; };
})((window.V = window.V || {}));
