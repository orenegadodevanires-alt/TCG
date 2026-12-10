(function (V) {
  'use strict';
  // Controles de toque (celular / APK). Uma camada HTML por cima do canvas que liga as mesmas ações
  // do teclado (V.input.touch[acao]). Aparece no primeiro toque e some quando um teclado ou controle
  // é usado.
  //
  //  - lado esquerdo: alavanca flutuante (nasce onde o dedo encosta). Empurrar até o fim = correr.
  //    Cima = passagens/portas e navegar nos menus.
  //  - lado direito: Pular, Soco, Chute, Defesa, Origami e E (usar/confirmar; pulsa quando há algo
  //    para usar). Em cima: Bolsa, Docs e ☰ (pausa/voltar).
  //  - tocar em qualquer lugar livre durante um diálogo avança o texto.
  //  - o botão "voltar" do Android chama V.toque.voltar() (pausa / fecha menu).
  const I = V.input;
  I.touch = {};
  const T = (V.toque = { ativo: false, stick: null });
  const APK = /VaniresAPK/.test(navigator.userAgent);

  const BOTOES = [
    // acao, rótulo, classe de tamanho, right(vh), bottom(vh)
    ['jump', 'Pular', 'g', 3, 5],
    ['punch', 'Soco', 'm', 23, 4],
    ['kick', 'Chute', 'm', 7, 25],
    ['guard', 'Defesa', 'm', 26, 21],
    ['origami', 'Origami', 'p', 4, 44],
    ['especial', 'Frenesi', 'p', 4, 60],
    ['mimetismo', 'Mimet.', 'p', 15, 55],
    ['tecnica', 'Técnica', 'p', 17, 71],
    ['interact', 'E', 'e', 20, 39],
  ];
  const TOPO = [['inv', 'Bolsa'], ['ficha', 'Ficha'], ['mapa', 'Mapa'], ['docs', 'Docs'], ['pause', '☰']];   // no alto, no meio (os cantos são da vida e do objetivo)

  const css = `
  #toque { position: fixed; inset: 0; z-index: 10; pointer-events: none; display: none;
    -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: none;
    font-family: "Segoe UI", Roboto, Arial, sans-serif; }
  #toque.on { display: block; pointer-events: auto; }
  #toque .b { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: rgba(12,9,7,0.38); border: 2px solid rgba(176,138,58,0.55); color: rgba(240,217,160,0.85);
    box-sizing: border-box; font-weight: 600; text-shadow: 0 1px 2px #000; }
  #toque .b.on { background: rgba(176,138,58,0.45); border-color: rgba(240,217,160,0.9); color: #fff; }
  #toque .g { width: 19vh; height: 19vh; font-size: 3.6vh; }
  #toque .m { width: 15vh; height: 15vh; font-size: 3vh; }
  #toque .p { width: 12.5vh; height: 12.5vh; font-size: 2.5vh; }
  #toque .e { width: 14vh; height: 14vh; font-size: 6vh; }
  #toque .e.ha { animation: toquePulso 0.9s ease-in-out infinite; border-color: rgba(240,217,160,0.95); }
  @keyframes toquePulso { 50% { box-shadow: 0 0 2.4vh rgba(240,200,110,0.8); } }
  #toque .t { width: 11vh; height: 8.5vh; font-size: 2.6vh; top: 1.6vh; border-radius: 1.6vh; background: rgba(12,9,7,0.5); }
  #toque .b.fora { display: none; }
  #toque .lv { border-radius: 1vh; font-size: 2.4vh; font-weight: 800; color: #ffe9a0; background: linear-gradient(#6a4a1a, #2a1a08);
    border-color: rgba(255,220,120,0.9); animation: toqueLv 1.2s ease-in-out infinite; }
  @keyframes toqueLv { 50% { box-shadow: 0 0 2.6vh rgba(240,200,90,0.85); } }
  #toque.conversa .b:not([data-a="interact"]):not([data-a="pause"]), #toque.conversa .base, #toque.conversa .nub { display: none; }
  #toque.menu .b.g, #toque.menu .b.m, #toque.menu .b.p, #toque.menu .b.e { display: none; }
  #toque .t { min-height: 44px; min-width: 52px; }
  #toque .base { position: absolute; width: 30vh; height: 30vh; margin: -15vh 0 0 -15vh; border-radius: 50%;
    border: 2px solid rgba(176,138,58,0.4); background: rgba(12,9,7,0.22); pointer-events: none; }
  #toque .nub { position: absolute; width: 12vh; height: 12vh; margin: -6vh 0 0 -6vh; border-radius: 50%;
    background: rgba(176,138,58,0.5); border: 2px solid rgba(240,217,160,0.7); pointer-events: none; }
  #toque .base.repouso { opacity: 0.55; }
  #girar { position: fixed; inset: 0; z-index: 20; display: none; align-items: center; justify-content: center;
    background: #000; color: #c9b27c; font: 20px "Segoe UI", Roboto, sans-serif; text-align: center; padding: 24px; }
  body.retrato #girar { display: flex; }
  canvas { touch-action: none; }`;

  let raiz, base, nub, els = {}, eBtn;
  const doMenu = new Set();                  // dedos que encostaram numa área de menu (src/toque_menus.js)
  const R_VH = 15;                           // raio da alavanca em vh
  const posRepouso = () => ({ x: innerHeight * 0.24, y: innerHeight * 0.72 });

  function monta() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    raiz = document.createElement('div'); raiz.id = 'toque';
    base = document.createElement('div'); base.className = 'base repouso';
    nub = document.createElement('div'); nub.className = 'nub';
    raiz.appendChild(base); raiz.appendChild(nub);
    for (const [a, txt, cls, r, b] of BOTOES) {
      const d = document.createElement('div'); d.className = 'b ' + cls; d.textContent = txt; d.dataset.a = a;
      d.style.right = r + 'vh'; d.style.bottom = b + 'vh'; raiz.appendChild(d); els[a] = d;
    }
    TOPO.forEach(([a, txt], i) => {
      const d = document.createElement('div'); d.className = 'b t'; d.textContent = txt; d.dataset.a = a;
      d.style.left = 'calc(50% + ' + ((i - 1) * 13 - 5.5) + 'vh)'; raiz.appendChild(d); els[a] = d;
    });
    eBtn = els.interact;
    document.body.appendChild(raiz);
    const g = document.createElement('div'); g.id = 'girar'; g.textContent = 'Gire o celular para jogar deitado.'; document.body.appendChild(g);
    poeStick(null);
    for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) raiz.addEventListener(ev, onTouch, { passive: false });
    // a camada nasce escondida (display:none) e por isso nunca recebia o 1º toque: no navegador do celular o jogo
    // ficava sem controle. Qualquer toque na página liga a camada (2.7.0).
    addEventListener('touchstart', () => { if (!T.ativo) liga(); }, { passive: true, capture: true });
    raiz.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('resize', orienta); orienta();
  }

  function orienta() {
    document.body.classList.toggle('retrato', T.ativo && innerHeight > innerWidth * 1.05);
  }

  function poeStick(s) {
    const p = s ? s.o : posRepouso();
    base.style.left = p.x + 'px'; base.style.top = p.y + 'px';
    base.classList.toggle('repouso', !s);
    const q = s ? s.p : p;
    nub.style.left = q.x + 'px'; nub.style.top = q.y + 'px';
  }

  function liga() {
    if (T.ativo) return;
    T.ativo = true; raiz.classList.add('on'); orienta();
    if (!APK && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    }
  }
  function desliga() {
    if (!T.ativo) return;
    T.ativo = false; raiz.classList.remove('on'); I.touch = {}; T.stick = null; poeStick(null); orienta();
  }
  T.liga = liga; T.desliga = desliga;
  T.botao = (a) => els[a] || null;
  T.adicionaBotao = function (a, txt, cls) {           // botão extra (ex.: LEVEL UP!, src/origami.js); posição dada por quem cria
    if (els[a]) return els[a];
    if (!raiz) return null;
    const d = document.createElement('div'); d.className = 'b ' + (cls || 'p') + ' fora'; d.textContent = txt; d.dataset.a = a;
    raiz.appendChild(d); els[a] = d; return d;
  };

  // estado inteiro recalculado a cada evento: cada dedo vale pelo que está debaixo dele agora
  // (deslizar de um botão para outro troca a ação, como num controle)
  function onTouch(e) {
    e.preventDefault();
    if (V.audio && V.audio.unlock) V.audio.unlock();
    liga();
    const R = innerHeight * R_VH / 100;
    const toques = e.touches, vivos = new Set();
    for (const t of toques) vivos.add(t.identifier);
    if (T.stick && !vivos.has(T.stick.id)) T.stick = null;
    for (const id of doMenu) if (!vivos.has(id)) doMenu.delete(id);
    const novo = { };
    for (const t of toques) {
      const x = t.clientX, y = t.clientY;
      if (T.stick && t.identifier === T.stick.id) { T.stick.p = { x, y }; continue; }
      const alvo = document.elementFromPoint(x, y);
      const a = alvo && alvo.dataset ? alvo.dataset.a : null;
      if (a) { novo[a] = true; continue; }
      const G = V.game, lendo = G && (G.dialog || (G.menu && G.menu.type === 'doc'));
      // áreas tocáveis dos menus e do HUD (src/toque_menus.js): linha, aba, botão, ícone da bolsa
      if (e.type === 'touchstart' && V.toqueMenus && [...e.changedTouches].some((c) => c.identifier === t.identifier)) {
        const p = V.toqueMenus.doCliente(x, y);
        if (p && V.toqueMenus.toca(p.x, p.y)) { doMenu.add(t.identifier); continue; }
      }
      // painéis com toque direto (Origami, Habilidades, aba da Bolsa): o toque escolhe o espaço tocado
      if (G && G.menu && e.type === 'touchstart' && V.origami && /^(origami|habilidades|inv)$/.test(G.menu.type) && [...e.changedTouches].some((c) => c.identifier === t.identifier)) {
        const cv = document.getElementById('game'), r = cv && cv.getBoundingClientRect();
        if (r && r.width && V.origami.toqueMenu(G, (x - r.left) * V.W / r.width, (y - r.top) * V.H / r.height)) { doMenu.add(t.identifier); continue; }
      }
      // dedo que já foi gasto numa área de menu (▲ ▼ do documento, uma linha): enquanto ele fica na tela não vira
      // "avançar" (o documento fechava no 1º tremor do dedo sobre o ▲) nem alavanca
      if (doMenu.has(t.identifier)) continue;
      // lendo (diálogo ou documento): o toque na metade esquerda também avança; antes ele virava a
      // alavanca e o texto não andava (a caixa de diálogo ocupa a largura toda)
      if (lendo) { novo.interact = true; continue; }
      if (e.type === 'touchstart' && !T.stick && x < innerWidth * 0.45 && [...e.changedTouches].some((c) => c.identifier === t.identifier)) {
        T.stick = { id: t.identifier, o: { x, y }, p: { x, y } }; continue;
      }
    }
    if (T.stick) {
      let dx = (T.stick.p.x - T.stick.o.x) / R, dy = (T.stick.p.y - T.stick.o.y) / R;
      const m = Math.hypot(dx, dy);
      if (m > 1) {               // a base segue o dedo quando ele passa do raio
        T.stick.o.x = T.stick.p.x - dx / m * R; T.stick.o.y = T.stick.p.y - dy / m * R; dx /= m; dy /= m;
      }
      if (dx < -0.35) novo.left = true;
      if (dx > 0.35) novo.right = true;
      if (dy < -0.55) novo.up = true;
      if (dy > 0.6) novo.down = true;
      if (Math.abs(dx) > 0.85) novo.run = true;
    }
    I.touch = novo;
    poeStick(T.stick);
    for (const a in els) els[a].classList.toggle('on', !!novo[a]);
  }

  // botão "voltar" do Android: um toque curto em ☰
  T.voltar = function () {
    I.touch = Object.assign({}, I.touch, { pause: true });
    setTimeout(() => { I.touch = Object.assign({}, I.touch); delete I.touch.pause; }, 90);
    return true;
  };

  // E pulsa quando há algo para usar
  // Defesa e Origami só aparecem quando já servem para algo (arma que apara / origami aprendido)
  T.update = function (G) {
    if (!T.ativo || !eBtn || !G) return;
    const jogo = G.scene === 'play';
    raiz.classList.toggle('conversa', !!(jogo && G.dialog));
    raiz.classList.toggle('menu', !!(G.menu || G.scene !== 'play'));     // menu aberto: os botões de luta saem da frente dos painéis
    eBtn.classList.toggle('ha', !!(jogo && G.prompt && !G.menu && !G.dialog));
    const w = jogo && G.weapon && G.weapon();
    els.guard.classList.toggle('fora', !(w && V.WEAPONS[w.id] && V.WEAPONS[w.id].guard));
    els.origami.classList.toggle('fora', !(jogo && G.S && G.S.flags && G.S.flags.origami_sombra));
    // Frenesi Absoluto com a barra cheia; Mimetismo com uma habilidade guardada
    if (els.especial) els.especial.classList.toggle('fora', !(jogo && G.S && (G.S.especial || 0) >= 100));
    if (els.mimetismo) els.mimetismo.classList.toggle('fora', !(jogo && G.S && G.S.mimetismo));
  };
  setInterval(() => { if (!document.hidden && (T.ativo || !V.manual)) T.update(V.game); }, 150);   // parado em segundo plano e sem toque nos testes
  // retângulos dos botões visíveis em coordenadas do jogo (960x540), para o HUD não ficar embaixo deles
  // (o objetivo, no canto de cima à direita, sumia sob Docs/☰ no celular 16:9 e sob Técnica no tablet)
  let zonasCache = null, zonasT = 0;
  T.zonas = function () {
    if (!T.ativo || !raiz) return [];
    const agora = performance.now(); if (zonasCache && agora - zonasT < 250) return zonasCache;
    const cv = document.getElementById('game'), c = cv && cv.getBoundingClientRect(); if (!c || !c.width) return [];
    const kx = V.W / c.width, ky = V.H / c.height, out = [];
    for (const a in els) {
      const r = els[a].getBoundingClientRect(); if (!r.width || !r.height) continue;     // escondido
      out.push({ a, x: (r.left - c.left) * kx, y: (r.top - c.top) * ky, w: r.width * kx, h: r.height * ky });
    }
    zonasT = agora; return (zonasCache = out);
  };
  addEventListener('resize', () => { zonasCache = null; });

  // teclado ou controle de verdade: some a camada de toque
  addEventListener('keydown', (e) => { if (!e.isTrusted) return; if (!APK) desliga(); });
  // app para o fundo (atender o telefone, trocar de app): pausa. Só no celular: no PC, janela
  // minimizada já para o jogo sozinha, e o Windows dá a janela por "oculta" quando ela demora a
  // responder; a pausa abria sozinha no meio do jogo.
  document.addEventListener('visibilitychange', () => {
    const G = V.game;
    if (document.hidden && (APK || T.ativo) && G && G.scene === 'play' && !G.menu && !G.dialog && V.ui) V.ui.openPause();
    if (document.hidden) I.touch = {};
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
  if (APK || /[?&]toque\b/.test(location.search)) { const l = () => (raiz ? liga() : setTimeout(l, 30)); l(); }
})((window.V = window.V || {}));
