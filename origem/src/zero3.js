(function (V) {
  'use strict';
  // Sprites novos do Zero (assets/zero3, V.ATLAS3; análise quadro a quadro em docs/CATALOGO_ZERO.md).
  //
  // Mesmo formato do zero2 (tira horizontal, células fixas, âncora no chão igual em todos os quadros),
  // mais duas camadas por animação:
  //   _fx  rastro de luz (desenhado em 'lighter')
  //   _w   só os pixels da arma do desenho do autor, alinhados à tira do corpo
  //
  // Arma visual = arma equipada: na carga, cada quadro com camada _w ganha a linha da arma (mão -> ponta,
  // por componentes principais dos pixels da arma) e uma cópia do corpo SEM a arma do autor. No desenho,
  // quando Zero tem uma arma do catálogo equipada (assets/armas, com cabo e ponta medidos), o corpo sai
  // sem a arma de referência e a arma real é desenhada presa à mão, apontando para onde a lâmina do
  // autor apontava, no comprimento da própria arma. Quadros sem camada _w confiável (lâmina escura,
  // coberta pelo rastro) mantêm a arma do autor: limitação registrada em DECISOES.md.
  const A = V.art; if (!A) return;
  A.z3 = {};
  const PASTA = 'assets/zero3/';

  // linha da arma em cada quadro (coordenadas relativas à âncora do quadro, em px da tira)
  function linhasDaArma(Z) {
    const e = Z.e, img = Z.w; if (!img || !img.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    let d; try { d = g.getImageData(0, 0, c.width, c.height).data; } catch (er) { return null; }
    return e.frames.map((f) => {
      let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) {
        if (d[(y * c.width + x) * 4 + 3] < 90) continue;
        const px = x - f.x - f.ax, py = y - f.y - f.ay; n++; sx += px; sy += py; sxx += px * px; syy += py * py; sxy += px * py;
      }
      if (n < 18) return null;
      const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
      const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy), ux = Math.cos(ang), uy = Math.sin(ang);
      // extremos ao longo do eixo principal
      let lo = Infinity, hi = -Infinity;
      for (let y = f.y; y < f.y + f.h; y += 1) for (let x = f.x; x < f.x + f.w; x += 1) {
        if (d[(y * c.width + x) * 4 + 3] < 90) continue;
        const t = (x - f.x - f.ax - mx) * ux + (y - f.y - f.ay - my) * uy; if (t < lo) lo = t; if (t > hi) hi = t;
      }
      const a = { x: mx + ux * lo, y: my + uy * lo }, b = { x: mx + ux * hi, y: my + uy * hi };
      // a mão é a ponta mais perto do peito (âncora no chão, peito ~70 px acima)
      const peito = { x: 0, y: -70 }, da = Math.hypot(a.x - peito.x, a.y - peito.y), db = Math.hypot(b.x - peito.x, b.y - peito.y);
      const mao = da <= db ? a : b, ponta = da <= db ? b : a, len = Math.hypot(ponta.x - mao.x, ponta.y - mao.y);
      if (len < 12) return null;
      return { mx: mao.x, my: mao.y, px: ponta.x, py: ponta.y, len, n };
    });
  }
  // corpo sem a arma do autor (para trocar pela arma equipada)
  function semArma(Z) {
    const img = Z.img, w = Z.w; if (!w || !w.naturalWidth || !img.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(w, 0, 0);
    if (V.estatico) V.estatico(c);
    return c;
  }
  A.loadZero3 = function () {
    const jobs = [], ld = (src) => { const i = new Image(); jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = PASTA + src; return i; };
    for (const k in (V.ATLAS3 || {})) {
      if (k === '_meta') continue;
      const e = V.ATLAS3[k];
      A.z3[k] = { e, img: ld(e.file), fx: e.fx ? ld(e.fx) : null, w: e.w ? ld(e.w) : null };
    }
    return Promise.all(jobs).then(() => {
      for (const k in A.z3) { const Z = A.z3[k]; if (Z.w) { Z.linhas = linhasDaArma(Z); Z.sem = semArma(Z); } }
    });
  };
  const loadOrig = A.load;
  A.load = function () { return Promise.all([loadOrig.apply(A, arguments), A.loadZero3()]).then(() => { A.ready = true; }); };

  A.z3Frames = (anim) => (A.z3[anim] && A.z3[anim].img.naturalWidth ? A.z3[anim].e.frames.length : 0);
  A.z3Frame = (anim, i) => { const Z = A.z3[anim]; if (!Z) return null; const fl = Z.e.frames; return fl[Math.max(0, Math.min(fl.length - 1, i | 0))]; };
  A.z3Meta = (anim) => (A.z3[anim] ? A.z3[anim].e : null);
  A.z3TemArma = (anim, i) => { const Z = A.z3[anim]; return !!(Z && Z.linhas && Z.sem && Z.linhas[Math.max(0, Math.min(Z.linhas.length - 1, i | 0))]); };

  // imagens das armas do catálogo (carregadas quando a arma é equipada pela primeira vez)
  const armas = {};
  A.armaImg = function (asset) {
    const d = V.ARMAS_ATLAS && V.ARMAS_ATLAS[asset]; if (!d) return null;
    let i = armas[asset]; if (!i) { i = armas[asset] = new Image(); i.src = d.file; }
    return i.naturalWidth ? { img: i, d } : null;
  };
  // arma desenhada com o cabo em (hx, hy) apontando para o ângulo 'ang', com comprimento 'len' (px da tela)
  A.desenhaArmaNaMao = function (ctx, asset, hx, hy, ang, len) {
    const a = A.armaImg(asset); if (!a) return false;
    const d = a.d, L = Math.hypot(d.ponta[0] - d.cabo[0], d.ponta[1] - d.cabo[1]) || d.w, k = len / L;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang - Math.atan2(d.ponta[1] - d.cabo[1], d.ponta[0] - d.cabo[0])); ctx.scale(k, k);
    ctx.drawImage(a.img, -d.cabo[0], -d.cabo[1]); ctx.restore(); return true;
  };

  const tint = new Map();
  function tingido(img, i, f, nome) {
    const key = nome + ':' + i; let c = tint.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d');
      g.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff2a1a'; g.fillRect(0, 0, f.w, f.h);
      tint.set(key, c);
    }
    return c;
  }
  // opts: { arma: asset do catálogo (troca a arma do desenho), escala da arma: k (comprimento relativo),
  //         glow: intensidade do rastro, mascara: Zero aos 10 anos (pano escuro sobre a boca e o nariz) }
  A.drawZero3 = function (ctx, anim, frame, x, y, facing, scale, flash, opts) {
    const Z = A.z3[anim]; if (!Z || !Z.img.naturalWidth) return false;
    opts = opts || {};
    const fl = Z.e.frames, i = Math.max(0, Math.min(fl.length - 1, frame | 0)), f = fl[i];
    const ln = Z.linhas && Z.linhas[i], troca = !!(opts.arma && ln && Z.sem && A.armaImg(opts.arma));
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(facing * scale, scale);
    // Gatuno: máscara e faixa pintadas na tira (tools/mascara_zero.py); com a arma do catálogo, a tira sem a lâmina
    // é refeita a partir da tira mascarada
    let base = troca ? Z.sem : Z.img;
    const M = opts.mascara && V.MASCARA_Z3 && V.MASCARA_Z3[anim];
    if (M && M.no && M.no[i] && A.tiraMasc) { const im = A.tiraMasc(PASTA, V.MASCARA_Z3, anim); if (im) base = troca ? (Z.semM || (Z.semM = semArma(Object.assign({}, Z, { img: im })))) : im; }
    ctx.drawImage(base, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    if (troca) {
      const ang = Math.atan2(ln.py - ln.my, ln.px - ln.mx), len = ln.len * (opts.k || 1);
      A.desenhaArmaNaMao(ctx, opts.arma, ln.mx, ln.my, ang, len);
    }
    if (Z.fx && Z.fx.naturalWidth) { const k = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * (opts.glow || 1); ctx.drawImage(Z.fx, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h); ctx.globalAlpha = k; ctx.globalCompositeOperation = 'source-over'; }
    if (flash > 0) { const k = ctx.globalAlpha; ctx.globalAlpha = k * Math.min(0.42, flash * 0.75); ctx.drawImage(tingido(troca ? Z.sem : Z.img, i, f, anim + (troca ? ':sem' : '')), -f.ax, -f.ay); ctx.globalAlpha = k; }
    ctx.restore(); return true;
  };
})((window.V = window.V || {}));
