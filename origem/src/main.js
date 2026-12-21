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
  function loop(ts) {
    if (!last) last = ts;
    acc = Math.min(0.25, acc + (ts - last) / 1000); last = ts;
    if (!V.manual) {
      while (acc >= STEP) { guarda(); V.game.frame(STEP); if (V.audio.passo) V.audio.passo(STEP); acc -= STEP; }
    } else acc = 0;
    const volta = V.manual ? [] : V.interpola(acc / STEP);
    const t0 = performance.now();
    try { V.game.draw(ctx); } finally { V.desinterpola(volta); }
    if (V.game.scene === 'play') vigia(performance.now() - t0, ts);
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
