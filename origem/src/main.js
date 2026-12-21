(function (V) {
  'use strict';
  // Inicialização: canvas, carregamento, laço com passo fixo e ajuste de escala da janela.
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = V.W; canvas.height = V.H;
  if (V.filtroCache) V.filtroCache.instala(ctx);   // filtros (blur, sépia...) desenhados de cópias prontas: sem GPU eles travavam o jogo

  function fit() {
    const s = Math.min(window.innerWidth / V.W, window.innerHeight / V.H);
    canvas.style.width = Math.floor(V.W * s) + 'px';
    canvas.style.height = Math.floor(V.H * s) + 'px';
  }
  window.addEventListener('resize', fit); fit();

  let last = 0, acc = 0;
  const STEP = 1 / 60;
  // A lógica anda em passos fixos de 1/60 s; a tela pode ser de 60, 90, 120 ou 144 Hz.
  // Sem interpolação, um quadro mostra dois passos e o seguinte nenhum: o movimento treme.
  // Desenha-se entre o passo anterior e o atual (alfa = sobra do acumulador). Teleporte (porta,
  // troca de sala, salto de câmera) não se interpola.
  const guarda = () => {
    const G = V.game; if (!G.player || !G.ents) return;
    G.player._px = G.player.x; G.player._py = G.player.y;
    for (const e of G.ents) if (typeof e.x === 'number') { e._px = e.x; e._py = e.y; }
    if (G.cam) { G.cam._px = G.cam.x; G.cam._py = G.cam.y; }
  };
  V.interpola = function (a) {
    const G = V.game, volta = [];
    if (!G.player || !G.ents || G.scene !== 'play') return volta;
    const mv = (o, lim) => {
      if (!o || o._px == null || typeof o.x !== 'number') return;
      const dx = o.x - o._px, dy = o.y - o._py;
      if (Math.abs(dx) > lim || Math.abs(dy) > lim || (!dx && !dy)) return;
      volta.push([o, o.x, o.y]); o.x = o._px + dx * a; o.y = o._py + dy * a;
    };
    mv(G.player, 40); for (const e of G.ents) mv(e, 40); mv(G.cam, 60);
    return volta;
  };
  V.desinterpola = (volta) => { for (const [o, x, y] of volta) { o.x = x; o.y = y; } };

  // Fundo de volta para a placa de vídeo (lag do navegador, 21/12): quando a aba fica escondida
  // (trocar de aba, minimizar, celular bloqueado) o Chrome tira da GPU os canvases pré-desenhados do
  // fundo e eles NÃO voltam: cada faixa do cenário vivo passava a reenviar a pintura inteira, e um
  // quadro de 14 ms virava 200-300 ms. Copiar a camada para um canvas novo a põe na GPU de novo.
  function copiaCanvas(c) {
    if (!c || !c.getContext || !c.width || !c.height) return c;
    const n = document.createElement('canvas'); n.width = c.width; n.height = c.height;
    n.getContext('2d').drawImage(c, 0, 0);
    if (c._estatico) n._estatico = true;
    return n;
  }
  V.reaceleraFundo = function () {
    const G = V.game; if (!G || !G.bg) return;
    for (const L of G.bg) if (L.canvas) L.canvas = copiaCanvas(L.canvas);
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(V.reaceleraFundo, 60); });
  // vigia: se o desenho ficar lento de repente na mesma sala, refaz as camadas (no máximo a cada 15 s)
  let lentos = 0, ultimoRefaz = 0;
  function vigia(ms, ts) {
    lentos = ms > 12 ? lentos + 1 : Math.max(0, lentos - 2);
    if (lentos > 45 && ts - ultimoRefaz > 15000) { lentos = 0; ultimoRefaz = ts; V.reaceleraFundo(); }
  }
  // ---------- medidor de desempenho (F3 liga/desliga; ou ?diag=1 no endereço) ----------
  // Mostra no canto: quadros por segundo de verdade, quanto tempo leva o desenho e a lógica,
  // quantas travadas (quadro > 50 ms) houve e as partes do desenho que mais pesam.
  const DG = V.diag = { on: /[?&]diag=1/.test(location.search), gaps: [], draws: [], upds: [], trav: 0, secs: {}, top: [], t0: 0 };
  const PARTES = [['graficos', 'camada'], ['graficos', 'fundo'], ['graficos', 'frente'], ['fx', 'drawLighting'], ['fx', 'grade'], ['fx', 'frente'], ['fx', 'drawFog'], ['fx', 'drawParts'],
    ['ciclo', 'ceu'], ['ciclo', 'grade'], ['ciclo', 'ceuNoite'], ['ui', 'draw'], ['ui', 'drawTopo'], ['World', 'drawTiles'], ['sombras', 'desenha'], ['brilho', 'desenha'],
    ['cenario', 'atmosfera'], ['cenario', 'fundo'], ['climaVisual', 'draw'], ['medo', 'draw'], ['sangue', 'drawChao'], ['vistas', 'depois'], ['scare', 'draw']];
  let embrulhado = false;
  function embrulha() {
    if (embrulhado) return; embrulhado = true;
    for (const [m, f] of PARTES) {
      const o = V[m]; if (!o || typeof o[f] !== 'function') continue;
      const fn = o[f], k = m + '.' + f;
      o[f] = function () { if (!DG.on) return fn.apply(this, arguments); const a = performance.now(); try { return fn.apply(this, arguments); } finally { DG.secs[k] = (DG.secs[k] || 0) + performance.now() - a; } };
    }
  }
  window.addEventListener('keydown', (e) => { if (e.code === 'F3') { DG.on = !DG.on; e.preventDefault(); } });
  function diagRegistra(gap, drawMs, updMs, ts) {
    if (!DG.on) return;
    embrulha();
    DG.gaps.push(gap); DG.draws.push(drawMs); DG.upds.push(updMs); if (gap > 50) DG.trav++;
    if (!DG.t0) DG.t0 = ts;
    if (ts - DG.t0 > 2000) {         // a cada 2 s fecha um resumo
      const n = DG.draws.length || 1, med = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
      const ord = DG.gaps.slice().sort((a, b) => a - b);
      DG.res = { fps: Math.round(1000 / med(DG.gaps)), pior: Math.round(ord[ord.length - 1] || 0), p95: Math.round(ord[Math.floor(ord.length * 0.95)] || 0),
        draw: med(DG.draws), dmax: Math.max(...DG.draws), upd: med(DG.upds), trav: DG.trav,
        top: Object.entries(DG.secs).map(([k, v]) => [k, v / n]).sort((a, b) => b[1] - a[1]).slice(0, 4),
        nivel: V.graficos ? V.graficos.nivel : '?', ents: (V.game.ents || []).length };
      DG.gaps = []; DG.draws = []; DG.upds = []; DG.secs = {}; DG.trav = 0; DG.t0 = ts;
    }
  }
  function diagDesenha() {
    if (!DG.on) return;
    const r = DG.res; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const lin = r ? [
      'FPS ' + r.fps + '   pior quadro ' + r.pior + ' ms   (95%: ' + r.p95 + ' ms)',
      'desenho ' + r.draw.toFixed(1) + ' ms (máx ' + r.dmax.toFixed(0) + ')   lógica ' + r.upd.toFixed(1) + ' ms',
      'travadas (>50 ms) em 2 s: ' + r.trav + '   gráfico: ' + r.nivel + '   objetos: ' + r.ents,
      ...r.top.map(([k, v]) => '  ' + k + '  ' + v.toFixed(1) + ' ms'),
    ] : ['medindo...'];
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(V.W - 372, V.H - 18 - lin.length * 15, 368, lin.length * 15 + 12);
    ctx.font = '12px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#9fe39f';
    lin.forEach((s, i) => ctx.fillText(s, V.W - 364, V.H - 12 - lin.length * 15 + i * 15));
  }

  function loop(ts) {
    const gap = last ? ts - last : 16.7, tu = performance.now();
    if (!last) last = ts;
    acc = Math.min(0.25, acc + (ts - last) / 1000); last = ts;
    if (!V.manual) {
      while (acc >= STEP) { guarda(); V.game.frame(STEP); if (V.audio.passo) V.audio.passo(STEP); acc -= STEP; }
    } else acc = 0;
    const volta = V.manual ? [] : V.interpola(acc / STEP);
    const t0 = performance.now();
    try { V.game.draw(ctx); } finally { V.desinterpola(volta); }
    const t1 = performance.now();
    if (V.game.scene === 'play') vigia(t1 - t0, ts);
    diagRegistra(gap, t1 - t0, t0 - tu, ts); diagDesenha();
    if (V.rede) { ctx.setTransform(1, 0, 0, 1, 0, 0); V.rede.update(Math.min(0.1, (ts - (V._redeTs || ts)) / 1000)); V._redeTs = ts; V.rede.draw(ctx); }   // indicador de conexão
    if (V.carregando) { ctx.setTransform(1, 0, 0, 1, 0, 0); V.carregando.draw(ctx); V.carregando.fimDoQuadro(); }   // tela de carregamento por cima de tudo
    requestAnimationFrame(loop);
  }

  const fimAbertura = V.carregando ? V.carregando.abertura(ctx) : null;   // tela preta → wallpaper se demorar
  V.art.load().then(() => {
    if (fimAbertura) fimAbertura();
    for (const m of [V.missoes, V.vida, V.economia, V.construcoes, V.combate, V.equipamento, V.tecnicas, V.classes, V.provas, V.chefes, V.rivais, V.ciclo, V.tempo, V.mapa, V.sangue, V.sombras, V.carregando, V.rede, V.predador, V.rotinas, V.mecanismos, V.aliados, V.torre, V.gigantes, V.arquivoCS, V.lojaHabUI, V.vidaUrbana, V.respeito, V.rotasCaca, V.lideres, V.casaFozag, V.dossie, V.mapasGrandes, V.cartografia, V.iluminacao, V.fendas, V.iconesItens, V.assenta, V.origami, V.campoDeserto, V.arteObjetos, V.capim, V.bolsas, V.maquinas, V.drops, V.portasAdultas, V.casas, V.biblioteca, V.toqueMenus, V.cenasRayden]) if (m && m.instala) m.instala();   // sistemas do mundo vivo, economia, missões e construções
    if (V.instalaValfendra) V.instalaValfendra();      // técnicas e bênçãos da expansão de Valfendra
    const meta = V.storage.get('meta'); if (meta && meta.lastSlot) V.game.lastSlot = meta.lastSlot;
    const segue = () => {                                // depois da abertura: música do título, aviso de saúde (e, na 1ª vez, o ajuste de imagem)
      if (V.audio.regiao) V.audio.regiao('menu');
      if (V.imagem) V.imagem.inicio(); else V.ui.openTitle();
    };
    if (V.abertura) V.abertura.inicio(segue); else segue();   // abertura Alien Gang Games
    V.ready = true;
    document.getElementById('loading').style.display = 'none';
    requestAnimationFrame(loop);
  });

  window.addEventListener('error', (e) => V.note('erro: ' + e.message + ' @' + (e.filename || '') + ':' + e.lineno));
})((window.V = window.V || {}));
