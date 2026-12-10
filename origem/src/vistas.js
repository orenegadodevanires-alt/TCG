(function (V) {
  'use strict';
  // Vistas distantes: grandes peças de cenário pintadas UMA vez numa camada de fundo com parallax
  // próprio, entre o céu e as camadas pintadas do lugar. A primeira é a ponte do vale (Garganta do
  // Sino / Mirante da Patrulha), no espírito da ponte do MK2: alta, longe, presa a dois picos de pedra,
  // arcos e pilares finos afundando na bruma do vale, contra o céu do entardecer. A patrulha (com o
  // Blade, objetivo 16) marcha sobre ela em silhueta.
  //
  // Nada aqui usa ctx.filter no laço de desenho: a ponte é cozida e as silhuetas da patrulha são
  // recortes prontos (feitos uma vez a partir das ilustrações dos soldados e do Blade).
  const VS = (V.vistas = {});
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); c._estatico = true; return [c, c.getContext('2d')]; };

  // pico de pedra recortado: silhueta irregular com luz de borda do lado do sol
  function pico(g, rng, cx, topo, base, larg, cor, luz, ladoSol) {
    const pts = [], n = 14;
    for (let i = 0; i <= n; i++) {       // lado esquerdo subindo
      const t = i / n, y = base - (base - topo) * t;
      const w = larg * (1 - t * 0.78) * (0.85 + rng() * 0.3);
      pts.push([cx - w / 2 - rng() * 6, y]);
    }
    const tops = [cx - larg * 0.08, topo - 10 - rng() * 22, cx + larg * 0.05, topo - 4];
    pts.push([tops[0], tops[1]], [tops[2], tops[3]]);
    for (let i = n; i >= 0; i--) {
      const t = i / n, y = base - (base - topo) * t;
      const w = larg * (1 - t * 0.74) * (0.85 + rng() * 0.3);
      pts.push([cx + w / 2 + rng() * 6, y]);
    }
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath();
    g.fillStyle = cor; g.fill();
    // luz de borda: só a beirada voltada para o sol
    g.save(); g.clip();
    const lx = ladoSol > 0 ? cx + larg * 0.5 : cx - larg * 0.5;
    const gr = g.createLinearGradient(lx, 0, cx, 0); gr.addColorStop(0, 'rgba(' + luz + ',0.55)'); gr.addColorStop(0.18, 'rgba(' + luz + ',0.12)'); gr.addColorStop(1, 'rgba(' + luz + ',0)');
    g.fillStyle = gr; g.fillRect(cx - larg, topo - 40, larg * 2, base - topo + 40);
    // estrias verticais de rocha
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const x = cx - larg * 0.4 + rng() * larg * 0.8; g.beginPath(); g.moveTo(x, topo + 20 + rng() * 60); g.lineTo(x + (rng() - 0.5) * 12, base); g.stroke(); }
    g.restore();
  }
  // torre de vigia no topo de um pico: corpo, ameias e uma janela acesa
  function torre(g, cx, base, w, h, cor, janela) {
    g.fillStyle = cor; g.fillRect(Math.round(cx - w / 2), Math.round(base - h), Math.round(w), Math.round(h));
    for (let i = 0; i < 4; i++) g.fillRect(Math.round(cx - w / 2 + i * w / 3.4), Math.round(base - h - 6), Math.round(w / 6), 6);
    g.beginPath(); g.moveTo(cx - w * 0.62, base - h); g.lineTo(cx, base - h - h * 0.55); g.lineTo(cx + w * 0.62, base - h); g.closePath(); g.fill();
    if (janela) { g.fillStyle = 'rgba(255,170,80,0.9)'; g.fillRect(Math.round(cx - 2), Math.round(base - h * 0.62), 4, 6); }
  }

  // Ponte do vale. Devolve { canvas, f, deck: {x0, x1, y} } em coordenadas da camada.
  VS.ponte = function (room, opts) {
    opts = opts || {};
    const W = V.W, H = V.H, T = V.TILE, f = opts.f != null ? opts.f : 0.14;
    const cw = Math.ceil(room.w * T * f) + W + 80, [c, g] = mk(cw, H);
    const CL = (V.CLIMA && V.CLIMA[room.scenario]) || {};
    const bruma = (CL.ceu && CL.ceu[3]) || '150,80,40', luz = CL.sol || '255,140,60';
    const rng = V.rng(opts.seed || 77);
    const yDeck = Math.round(H * (opts.y != null ? opts.y : 0.33));
    const x0 = Math.round(cw * (opts.x0 != null ? opts.x0 : 0.3)), x1 = Math.round(cw * (opts.x1 != null ? opts.x1 : 0.8));
    // longe = mais perto da cor do ar (perspectiva atmosférica): a ponte não pode pesar como se estivesse perto
    const corLonge = 'rgb(74,36,22)', corPerto = 'rgb(48,22,14)', corPico = 'rgb(34,16,10)';
    // picos ao fundo, mais claros (mais longe), para a ponte não flutuar no vazio
    for (let i = 0; i < 5; i++) { const cx = cw * (0.2 + i * 0.16) + (rng() - 0.5) * 60; pico(g, rng, cx, yDeck + 30 + rng() * 50, H * 0.9, 70 + rng() * 60, 'rgba(70,34,22,0.55)', luz, 1); }
    // bruma baixa do vale (atrás dos pilares)
    let gr = g.createLinearGradient(0, yDeck, 0, H); gr.addColorStop(0, 'rgba(' + bruma + ',0)'); gr.addColorStop(0.55, 'rgba(' + bruma + ',0.22)'); gr.addColorStop(1, 'rgba(' + bruma + ',0.38)');
    g.fillStyle = gr; g.fillRect(0, yDeck, cw, H - yDeck);
    // pilares e arcos: o vão entre os picos é coberto por arcos iguais sobre pilares finos e altos
    const vao = x1 - x0, n = Math.max(8, Math.round(vao / 58)), passo = vao / n;
    const alturaPilar = H - yDeck, esp = 7, arco = 15;      // espessura do tabuleiro e altura da faixa dos arcos
    g.fillStyle = corLonge;
    for (let i = 0; i <= n; i++) {
      const px = x0 + i * passo, pw = 5 + (i === 0 || i === n ? 4 : 0);
      g.beginPath(); g.moveTo(px - pw / 2, yDeck + esp); g.lineTo(px - pw / 2 - 4, yDeck + alturaPilar); g.lineTo(px + pw / 2 + 4, yDeck + alturaPilar); g.lineTo(px + pw / 2, yDeck + esp); g.closePath(); g.fill();
    }
    // arcos: o tabuleiro com o recorte dos arcos por baixo
    g.beginPath(); g.moveTo(x0 - 4, yDeck); g.lineTo(x1 + 4, yDeck); g.lineTo(x1 + 4, yDeck + esp + arco);
    for (let i = n; i > 0; i--) {
      const a = x0 + i * passo, b = x0 + (i - 1) * passo, m = (a + b) / 2, r = passo / 2 - 3;
      g.lineTo(a - 3, yDeck + esp + arco);
      g.ellipse(m, yDeck + esp + arco, r, arco - 2, 0, 0, Math.PI, true);
      g.lineTo(b + 3, yDeck + esp + arco);
    }
    g.lineTo(x0 - 4, yDeck + esp + arco); g.closePath(); g.fillStyle = corPerto; g.fill();
    // parapeito: corrimão e balaústres
    g.fillStyle = corPerto; g.fillRect(x0 - 4, yDeck - 6, vao + 8, 2);
    for (let x = x0; x <= x1; x += 7) g.fillRect(Math.round(x), yDeck - 5, 1, 5);
    // luz do entardecer na face de cima e um fio de luz na borda dos arcos
    g.fillStyle = 'rgba(' + luz + ',0.32)'; g.fillRect(x0 - 4, yDeck, vao + 8, 1);
    g.fillStyle = 'rgba(' + luz + ',0.2)'; g.fillRect(x0 - 4, yDeck - 7, vao + 8, 1);
    // os pilares somem na bruma: degradê por cima deles, do meio para baixo
    gr = g.createLinearGradient(0, yDeck + 40, 0, H); gr.addColorStop(0, 'rgba(' + bruma + ',0)'); gr.addColorStop(0.5, 'rgba(' + bruma + ',0.4)'); gr.addColorStop(1, 'rgba(' + bruma + ',0.75)');
    g.fillStyle = gr; g.fillRect(x0 - 60, yDeck + 40, vao + 120, H);
    // os dois picos onde a ponte se apoia, mais escuros (mais perto), com torres de vigia
    const rpico = V.rng((opts.seed || 77) + 3);
    pico(g, rpico, x0 - 52, yDeck - 64, H + 10, 170, corPico, luz, 1);
    pico(g, rpico, x1 + 50, yDeck - 52, H + 10, 160, corPico, luz, -1);
    torre(g, x0 - 34, yDeck - 58, 26, 46, corPico, true);
    torre(g, x1 + 36, yDeck - 46, 22, 40, corPico, true);
    // bruma por cima de tudo, bem leve, para a peça inteira recuar
    g.fillStyle = 'rgba(' + bruma + ',0.10)'; g.fillRect(0, 0, cw, H);
    const tochas = [];
    for (let i = 1; i < n; i += 2) tochas.push({ x: x0 + i * passo, y: yDeck - 12 });
    return { canvas: c, f, fixed: false, deck: { x0, x1, y: yDeck }, tochas, vista: 'ponte' };
  };

  // silhuetas prontas (uma vez por ilustração): soldado e Blade, pequenos, cor de sombra contra o céu
  const silCache = {};
  VS.silhueta = function (chave, h) {
    const k = chave + ':' + h; if (silCache[k]) return silCache[k];
    const A = V.art; let src = null, sw = 0, sh = 0, sx = 0, sy = 0;
    if (A.stat && A.stat[chave] && A.stat[chave].img.naturalWidth) { const s = A.stat[chave]; src = s.img; sw = s.img.naturalWidth; sh = s.img.naturalHeight; }
    else if (A.act && A.act[chave] && A.act[chave].img.naturalWidth) {
      const a = A.act[chave], d = a.d, fr = d.frames[(d.poses && d.poses.idle && d.poses.idle[0]) || 0];
      src = a.img; sx = fr.x; sy = fr.y; sw = fr.w; sh = fr.h;
    }
    if (!src) return null;
    const w = Math.max(2, Math.round(sw * h / sh)), [c, g] = mk(w + 2, h + 2);
    g.drawImage(src, sx, sy, sw, sh, 1, 1, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(16,8,6)'; g.fillRect(0, 0, w + 2, h + 2);
    silCache[k] = { c, w: w + 2, h: h + 2 };
    return silCache[k];
  };

  // desenho por quadro do que vive na vista (tochas piscando); a patrulha usa VS.noDeck
  VS.depois = function (L, ctx, cam, G) {
    if (!L.tochas) return;
    const ox = Math.round(-cam.x * L.f), t = G.time || 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < L.tochas.length; i++) {
      const q = L.tochas[i], a = 0.55 + Math.sin(t * 7 + i * 2.1) * 0.15 + Math.sin(t * 13 + i) * 0.08;
      ctx.fillStyle = 'rgba(255,150,60,' + (a * 0.25) + ')'; ctx.beginPath(); ctx.arc(q.x + ox, q.y, 6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,120,' + a + ')'; ctx.fillRect(Math.round(q.x + ox) - 1, Math.round(q.y) - 2, 2, 3);
    }
    ctx.restore();
  };
  // a camada de vista ativa da sala (para a patrulha marchar no tabuleiro)
  VS.camada = (G) => (G && G.bg ? G.bg.find((L) => L.vista) : null);
})((window.V = window.V || {}));
