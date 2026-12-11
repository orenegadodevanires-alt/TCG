(function (V) {
  'use strict';
  // Interface: HUD, diálogos, inventário, documentos, salvamento, pausa, título e morte.
  // Tudo navegável por teclado/controle: setas = mover, interact (E/Enter) = confirmar,
  // jump (Espaço/Z) = confirmar, pause (Esc/P) = voltar, punch (J) = largar (inventário).
  const W = V.W, H = V.H;
  const U = (V.ui = {});
  // menus registrados por outros módulos (loja, armazém, arsenal, atributos, diário, rankings, fogueira)
  U.MENUS = {};
  const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const font = (px, w) => (w || '') + ' ' + px + 'px ' + FONT;

  function wrap(ctx, text, maxW) {
    const words = String(text).split(' '), lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function panel(ctx, x, y, w, h, a) {
    ctx.fillStyle = 'rgba(8,6,5,' + (a == null ? 0.88 : a) + ')'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(176,138,58,0.65)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  function nav(m, n) {
    const I = V.input;
    if (I.pressed('up')) { m.idx = (m.idx + n - 1) % n; V.audio.play('ui'); }
    if (I.pressed('down')) { m.idx = (m.idx + 1) % n; V.audio.play('ui'); }
  }
  const confirm = () => V.input.pressed('interact') || V.input.pressed('jump');
  const back = () => V.input.pressed('pause');
  U.kit = { panel: (...a) => panel(...a), font: (...a) => font(...a), wrap: (...a) => wrap(...a), nav: (...a) => nav(...a), confirm: () => confirm(), back: () => back(), W, H };

  // ---------- toque nos menus (2.7.0, src/toque_menus.js) ----------
  // Cada menu registra as áreas tocáveis enquanto se desenha. A linha usa o MESMO índice da alavanca e confirma
  // pelo mesmo "E"; só que pede o toque nela antes, mesmo quando já vem escolhida (a primeira linha de cada menu
  // vem marcada: sem isso, o 1º toque nela já comprava, salvava ou começava um jogo novo).
  const tm = () => V.toqueMenus;
  U.kit.toque = () => !!(V.toque && V.toque.ativo);
  U.kit.DICA_TOQUE = 'Toque na linha para escolher, de novo para confirmar · ☰ volta';
  U.kit.linha = function (m, campo, i, x, y, w, h, confirma) {
    const TM = tm(); if (!TM) return;
    TM.zona(x, y, w, h, () => {
      if (m[campo] === i && m._toque === campo + ':' + i) { if (confirma) confirma(); else TM.pulso('interact'); }
      else { m[campo] = i; m._toque = campo + ':' + i; }
    }, 'linha:' + campo + ':' + i);
  };
  U.kit.aba = (...a) => { const TM = tm(); if (TM) TM.aba(...a); };
  U.kit.zona = (...a) => { const TM = tm(); if (TM) TM.zona(...a); };
  U.kit.botao = (...a) => { const TM = tm(); if (TM) TM.botao(...a); };
  U.kit.pulso = (a) => { const TM = tm(); if (TM) TM.pulso(a); };
  // telas desenhadas fora de U.draw (cutscene, aviso, créditos finais) não passam pela limpeza da lista:
  // limpam aqui, para um toque não cair numa área do último menu desenhado
  U.kit.limpaToque = () => { const TM = tm(); if (TM) TM.lista = []; };

  // ---------- abrir ----------
  U.openTitle = function () {
    const G = V.game; G.scene = 'title'; G.menu = { type: 'title', idx: 0 };
    // voltar ao título (pausa, morte, créditos): a música do lugar, a chuva e o vento não seguem tocando no menu
    const A = V.audio; if (!A) return;
    if (A.regiao && A.regiaoAtual !== 'menu') A.regiao('menu');
    if (A.camada) A.camada('chuva', null);
    if (A.calaMundo) A.calaMundo();
  };
  U.openPause = function () { V.game.menu = { type: 'pause', idx: 0 }; V.audio.play('ui'); };
  U.openInv = function () { V.game.menu = { type: 'inv', idx: 0 }; V.audio.play('ui'); };
  U.openDocs = function () { V.game.menu = { type: 'docs', idx: 0 }; V.audio.play('ui'); };
  U.openDoc = function (id) { V.game.menu = { type: 'doc', id, idx: 0, prev: null }; };
  U.openSave = function (mode) { V.game.menu = { type: 'save', mode, idx: 0 }; V.audio.play('ui'); };
  U.openDeath = function () { V.game.menu = { type: 'death', idx: 0 }; };
  U.openControls = function (prev) { V.game.menu = { type: 'controls', idx: 0, prev }; };

  // ---------- atualizar ----------
  U.update = function (G, dt) {
    const I = V.input;
    if (G.dialog) { updateDialog(G, dt); return true; }
    const m = G.menu; if (!m) return false;
    const S = G.S;
    if (U.MENUS[m.type]) { U.MENUS[m.type].update(G, m, dt, { nav, confirm, back }); return true; }
    switch (m.type) {
      case 'title': {
        const L = U.itensTitulo(); nav(m, L.length); m.idx = Math.min(m.idx, L.length - 1);
        if (confirm()) {
          I.consume('interact'); I.consume('jump'); V.audio.play('ui');
          const it = L[m.idx];
          if (it === 'Novo jogo') {   // abertura "O Nascimento de Zero" e depois o jogo
            G.menu = null; const comeca = () => { G.newGame(); G.fade = { a: 1, dir: -1, cb: null }; };
            if (V.cutscene) V.cutscene.toca('nascimento', comeca); else comeca();
          }
          else if (it === 'Continuar') { G.menu = { type: 'save', mode: 'load', idx: 0, prev: 'title' }; }
          else if (it === 'Controles') U.openControls('title');
          else if (it === 'Imagem' && V.imagem) V.imagem.abreAjuste('titulo');
          else if (it === 'Gráficos' && V.graficos) V.graficos.abre('titulo');
          else if (it === 'Som' && V.trilha) V.trilha.abre('titulo');
          else if (it === 'Conexão' && V.rede) V.rede.abreMenu('titulo');
          else if (it === 'Cutscenes' && V.arquivoCS) V.arquivoCS.abre('title');
          else if (it === 'Créditos') G.menu = { type: 'creditos', idx: 0, t: 0 };
          else if (it === 'Fogueiras de teste') G.menu = { type: 'teste', idx: 0 };
          else if (it === 'Voltar para o Lobby' && V.conta) V.conta.pedeLobby('titulo');
        }
        break;
      }
      case 'creditos': m.t = (m.t || 0) + dt; if (confirm() || back()) { I.consume('interact'); I.consume('jump'); I.consume('pause'); U.openTitle(); } break;
      case 'teste': {
        const L = U.fogueirasTeste(); nav(m, L.length);
        if (back()) { I.consume('pause'); U.openTitle(); break; }
        if (confirm() && L[m.idx]) { I.consume('interact'); I.consume('jump'); U.iniciaTeste(L[m.idx]); }
        break;
      }
      case 'pause': {
        nav(m, 9);
        if (back()) { G.menu = null; I.consume('pause'); break; }
        if (confirm()) {
          I.consume('interact'); I.consume('jump');
          if (m.idx === 0) G.menu = null;
          else if (m.idx === 1) U.openControls('pause');
          else if (m.idx === 2) { if (V.trilha && V.trilha.abre) V.trilha.abre('pausa'); else { V.audio.muted = !V.audio.muted; if (V.audio.master) V.audio.master.gain.value = V.audio.muted ? 0 : 0.5; } }   // Som e música (src/trilha.js)
          else if (m.idx === 3 && V.sangue) V.sangue.troca();
          else if (m.idx === 4 && V.imagem) V.imagem.abreAjuste('pausa');
          else if (m.idx === 5 && V.graficos) V.graficos.abre('pausa');   // modo gráfico (src/graficos.js)
          else if (m.idx === 6 && V.rede) V.rede.abreMenu('pausa');
          else if (m.idx === 7 && V.conta) V.conta.pedeLobby('pausa');   // Voltar para o Lobby (ao lado de Sair)
          else { G.menu = null; G.scene = 'title'; U.openTitle(); }
        }
        break;
      }
      case 'controls': if (confirm() || back()) { I.consume('pause'); I.consume('interact'); I.consume('jump'); if (m.prev === 'title') U.openTitle(); else if (m.prev === 'pause') U.openPause(); else G.menu = null; } break;
      case 'inv': {
        const n = Math.max(1, S.inv.length);
        if (back() || I.pressed('inv')) { G.menu = null; I.consume('pause'); I.consume('inv'); break; }
        nav(m, n); m.idx = Math.min(m.idx, n - 1);
        const it = S.inv[m.idx];
        if (it && confirm()) { I.consume('interact'); I.consume('jump'); G.useItem(it.uid); }
        if (it && I.pressed('punch')) { I.consume('punch'); G.dropItem(it.uid); if (!G.find(it.uid)) m.idx = Math.max(0, m.idx - 1); }
        if (I.pressed('kick') && V.economia) { I.consume('kick'); V.economia.abreAtributos(G, 'inv'); }
        break;
      }
      case 'docs': {
        if (back() || I.pressed('docs')) { G.menu = null; I.consume('pause'); I.consume('docs'); break; }
        if (I.pressed('left') || I.pressed('right')) { m.aba = ((m.aba || 0) + (I.pressed('right') ? 1 : 2)) % 3; m.idx = 0; V.audio.play('ui'); }
        if (m.aba) { const L = m.aba === 1 ? (V.missoes ? V.missoes.lista(S) : []) : ((S.mundo && S.mundo.pistas) || []); nav(m, Math.max(1, L.length)); break; }
        const n = Math.max(1, S.docs.length);
        nav(m, n);
        if (S.docs.length && confirm()) { I.consume('interact'); I.consume('jump'); G.menu = { type: 'doc', id: S.docs[m.idx], idx: 0, prev: 'docs' }; }
        break;
      }
      case 'doc': {
        // texto longo rola com ↑ ↓ (o desenho guarda quantas linhas sobram em m.maxRol)
        if (I.pressed('up')) m.rol = Math.max(0, (m.rol || 0) - 3);
        if (I.pressed('down')) m.rol = Math.min(m.maxRol || 0, (m.rol || 0) + 3);
        if (confirm() || back()) { I.consume('interact'); I.consume('jump'); I.consume('pause'); G.menu = null; if (m.prev === 'docs') U.openDocs(); }
        break;
      }
      case 'save': {
        nav(m, 3);
        if (back()) { I.consume('pause'); if (m.prev === 'title') U.openTitle(); else G.menu = null; break; }
        if (confirm()) {
          I.consume('interact'); I.consume('jump');
          const slot = m.idx + 1;
          if (m.mode === 'rest') { G.saveSlot(slot); G.menu = null; }
          else if (G.readSlot(slot)) { G.loadSlot(slot); }
          else { G.toast('Slot vazio.'); V.audio.play('ui'); }
        }
        break;
      }
      case 'death': {
        nav(m, 3);
        if (confirm()) {
          I.consume('interact'); I.consume('jump');
          const tst = !!(G.S && G.S.teste);
          const slot = tst ? G.lastSlotTeste : (G.lastSlot || (V.storage.get('meta') || {}).lastSlot);
          if (m.idx === 0) { if (slot && G.readSlot(slot, tst)) G.loadSlot(slot, tst); else G.toast('Nenhum salvamento. Use a fogueira para salvar.'); }
          else if (m.idx === 1) { G.newGame(); G.fade = { a: 1, dir: -1, cb: null }; }
          else { G.menu = null; G.scene = 'title'; U.openTitle(); }
        }
        break;
      }
    }
    return true;
  };

  function updateDialog(G) {
    const I = V.input, d = G.dialog, line = d.lines[d.i];
    if (!line || typeof line.text !== 'string') { const cb = d.cb; G.dialog = null; if (cb) cb(); return; }
    d.c += 1.1;
    if (I.pressed('interact') || I.pressed('jump')) {
      I.consume('interact'); I.consume('jump');
      if (d.c < line.text.length) d.c = line.text.length;
      else { d.i++; d.c = 0; V.audio.play('ui'); if (d.i >= d.lines.length) { const cb = d.cb; G.dialog = null; if (cb) cb(); } }
    }
  }

  // ---------- créditos da campanha principal ----------
  U.drawCredits = function (ctx, G) {
    ctx.fillStyle = '#050407'; ctx.fillRect(0, 0, W, H);
    const L = ['O RENEGADO DE VANÍRES', '', 'FIM DA INFÂNCIA', '', 'Zero Fozag, dez anos.', 'Quatro anos de deserto.', 'Uma arena.', '', 'Campanha principal concluída.', '', 'Baseado na HQ original.', '', 'Obrigado por jogar.'];
    const y0 = H - G.credT * 34;
    ctx.textAlign = 'center';
    L.forEach((t, i) => { ctx.fillStyle = i < 3 ? '#e8d6a8' : '#bba98a'; ctx.font = font(i === 0 ? 30 : i === 2 ? 26 : 18, i < 3 ? 'bold' : ''); ctx.fillText(t, W / 2, y0 + i * 42); });
    U.kit.limpaToque();      // desenhado fora de U.draw
    if (G.credT > 4) { ctx.fillStyle = '#8a7a5a'; ctx.font = font(13); ctx.fillText(toque() ? 'toque para voltar ao título' : '[E] voltar ao título', W / 2, H - 16); U.kit.zona(0, 0, W, H, () => U.kit.pulso('interact'), 'fim'); }
    ctx.textAlign = 'left';
  };

  // ---------- desenhar ----------
  // Duas camadas: U.draw é o fundo da interface (título ou HUD; outros módulos acrescentam peças de HUD
  // embrulhando-o, como os atalhos de técnica) e U.drawTopo vem por cima de tudo isso: diálogo, menus e
  // o escurecimento da troca de sala. Antes era uma função só, e o que se pendurava no HUD saía por cima
  // da caixa de diálogo e da tela preta da transição.
  U.draw = function (ctx, G) {
    if (G.scene === 'title') drawTitle(ctx, G);
    else drawHud(ctx, G);
  };
  U.drawTopo = function (ctx, G) {
    if (G.dialog) drawDialog(ctx, G);
    // uma vez só (no título o menu era desenhado duas vezes: véu dobrado); créditos e fogueiras de teste
    // são desenhados pelo próprio título e não levam o véu por cima
    const m = G.menu;
    if (m && m.type !== 'title' && !(G.scene === 'title' && (m.type === 'creditos' || m.type === 'teste'))) drawMenu(ctx, G);
    if (G.fade.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + G.fade.a + ')'; ctx.fillRect(0, 0, W, H); }
  };

  // ---------- menu principal ----------
  U.itensTitulo = () => ['Novo jogo', 'Continuar', 'Controles', 'Imagem'].concat(V.trilha ? ['Som'] : []).concat(V.graficos ? ['Gráficos'] : []).concat(['Conexão', 'Cutscenes', 'Créditos']).concat(V.CONFIG && V.CONFIG.teste ? ['Fogueiras de teste'] : []).concat(V.conta ? ['Voltar para o Lobby'] : []);
  U.CREDITOS = [
    ['', 'O RENEGADO DE VANÍRES'],
    ['', 'Alien Gang. Games ®'],
    ['Direção de Arte e Roteiro', 'T. Looks'],
    ['', 'Todos os Direitos Reservados ©'],
    ['', ''],
    ['Baseado na HQ', 'O Renegado de Vaníres'],
  ];
  // créditos de terceiros (áudio e outros recursos): data/creditos.js, quando houver atribuição exigida
  // Fogueiras de teste: uma entrada por cenário, começando do estado real da campanha naquele ponto
  // (capturado da cadeia de testes C01-C16) ou, sem captura, do primeiro passo do cenário.
  U.fogueirasTeste = function () {
    const out = [], R = V.ROTEIRO;
    for (const sc of (V.CENARIOS || R.scenarios)) {
      const sala = (V.TESTE_SALAS && V.TESTE_SALAS[sc.n]) || Object.keys(V.ROOMS).find((id) => V.ROOMS[id].scenario === sc.n);
      if (sala) out.push({ n: sc.n, titulo: sc.title, sala, passo: sc.passo || 1 });
    }
    out.sort((a, b) => a.passo - b.passo || a.n - b.n);     // na ordem da história (os 64 cenários)
    // primeiro da lista: o jogo pronto para a última missão (data/save_final.js), com tudo no Arsenal e no Armazém
    // saves de avaliação das cutscenes do Cap. I (data/teste_cutscenes.js): logo depois da última missão
    for (const c of (V.TESTE_CENAS || []).slice().reverse()) out.unshift({ n: '▶', titulo: c.titulo, sala: c.S.room, passo: c.S.step, cena: c });
    if (V.SAVE_FINAL) out.unshift({ n: '★', titulo: 'Última missão: Zero vs Kael (tudo liberado)', sala: V.SAVE_FINAL.room, passo: V.SAVE_FINAL.step, final: true });
    return out;
  };
  U.iniciaTeste = function (f) {
    const G = V.game; G.menu = null;
    G.newGame();
    if (f.final && V.SAVE_FINAL) {
      // jogo de verdade (não de teste): salva nos slots normais, para o autor guardar e voltar a ele
      G.S = V.deepCopy(V.SAVE_FINAL); if (V.estado) V.estado.migra(G.S); G.S.teste = false;
      if (V.tecnicas && V.tecnicas.init) V.tecnicas.init(G.S);
      G.player = new V.Player(); G.loadRoom(G.S.room, null, G.S.at);
      G.cardT = 0; G.card_ = null; G.card('COLISEU DE VALFENDRA', 'A final: Zero contra Kael Koani');
      G.fade = { a: 1, dir: -1, cb: null }; G.toast('Arsenal e Armazém completos. Salve na fogueira para guardar este jogo.');
      return;
    }
    if (f.cena) {     // save de avaliação de cutscene: o estado exato de pouco antes dela
      G.S = V.deepCopy(f.cena.S); if (V.estado) V.estado.migra(G.S); G.S.teste = true;
      if (V.tecnicas && V.tecnicas.init) V.tecnicas.init(G.S);
      G.player = new V.Player(); G.loadRoom(G.S.room, null, G.S.at);
      if (f.cena.id === 'centelha' && G.startFrenzy) G.startFrenzy(30);      // a luta da Centelha é no Frenesi
      G.cardT = 0; G.card_ = null; G.fade = { a: 1, dir: -1, cb: null }; G.toast(f.cena.titulo);
      return;
    }
    // captura do próprio cenário; sem ela, a captura mais avançada que ainda vem antes dele na história
    let pre = V.TESTE_SAVES && V.TESTE_SAVES[f.n], perto = false;
    if (!pre && V.TESTE_SAVES && f.passo) { const L = Object.values(V.TESTE_SAVES).filter((x) => x.step <= f.passo).sort((a, b) => b.step - a.step); pre = L[0]; perto = !!pre; }
    if (pre) { G.S = V.deepCopy(pre); if (V.estado) V.estado.migra(G.S); if (perto) { G.S.step = Math.max(G.S.step, f.passo); G.S.room = f.sala; G.S.at = null; pre = null; } }
    else {
      // sem captura: a etapa do cenário (ou o passo da fogueira) e o nível de quem chega ali jogando
      const st = V.ROTEIRO.steps.find((s) => s.scenario === f.n); G.S.step = Math.max(st ? st.n : 1, f.passo || 1); G.S.hasBag = G.S.step >= 2;
      const ref = Object.values(V.TESTE_SAVES || {}).filter((x) => x.step <= G.S.step).sort((a, b) => b.step - a.step)[0];
      G.S.level = ref ? ref.level : (G.S.step >= 6 ? 2 : 1);
      G.S.maxHp = V.BALANCE.player.baseHp + (G.S.level - 1) * V.BALANCE.perLevel.maxHp; G.S.hp = G.S.maxHp;
    }
    // captura feita na última sala do cenário anterior: entra pela porta do próprio cenário
    if (pre && V.ROOMS[pre.room] && V.ROOMS[f.sala] && V.ROOMS[pre.room].scenario !== V.ROOMS[f.sala].scenario && V.ROOMS[f.sala].scenario === f.n) { G.S.room = f.sala; G.S.at = null; pre = null; }
    // a classe que a etapa dá pede um nível mínimo (Gatuno 10, Mercenário 20): a ficha de teste chega nele
    if (V.tecnicas && V.tecnicas.init) {
      V.tecnicas.init(G.S); const c = V.CLASSES && V.CLASSES[G.S.classe];
      if (c && c.nivel && G.S.level < c.nivel) { G.S.level = c.nivel; G.S.maxHp = V.BALANCE.player.baseHp + (G.S.level - 1) * V.BALANCE.perLevel.maxHp; G.S.hp = G.S.maxHp; }
    }
    G.S.teste = true;                    // salvamentos desta partida vão para os slots de teste
    G.player = new V.Player(); G.loadRoom(pre ? pre.room : f.sala, pre ? null : Object.keys(V.ROOMS[f.sala].spawns)[0], pre ? pre.at : null);   // (pre virou null quando a captura é de antes: entra pela porta do cenário)
    // o letreiro do jogo novo ("Capítulo I — Zero, 6 anos") não vale aqui: mostra o capítulo do ponto de teste
    { const R = V.ROTEIRO, st = R.steps.find((x) => x.n === G.S.step) || {}, ch = R.chapters.find((c) => c.id === st.chapter), sc = R.scenarios.find((x) => x.n === st.scenario);
      G.cardT = 0; G.card_ = null; if (ch) G.card((ch.id === 'FINAL' ? '' : 'CAPÍTULO ' + ch.id + ' — ') + ch.title, sc ? sc.title : ''); }
    G.fade = { a: 1, dir: -1, cb: null }; G.toast('Fogueira de teste: Cenário ' + f.n + '.');
  };

  function drawTitle(ctx, G) {
    const M = V.art.menu || {}, m = G.menu;
    if (M.fundo && M.fundo.naturalWidth) {
      // fundo novo: cobre a tela inteira, com um respiro lento (zoom de 2%) e o lado do menu escurecido
      const iw = M.fundo.naturalWidth, ih = M.fundo.naturalHeight, k = Math.max(W / iw, H / ih) * (1.02 + Math.sin(G.time * 0.12) * 0.01);
      ctx.drawImage(M.fundo, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
      let g = ctx.createLinearGradient(W * 0.38, 0, W, 0); g.addColorStop(0, 'rgba(6,4,4,0)'); g.addColorStop(0.45, 'rgba(6,4,4,0.55)'); g.addColorStop(1, 'rgba(6,4,4,0.82)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      g = ctx.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // poeira passando devagar
      ctx.fillStyle = 'rgba(220,190,150,0.35)';
      for (let i = 0; i < 40; i++) { const x = (i * 97 + G.time * (12 + (i % 5) * 4)) % (W + 40) - 20, y = (i * 53 % H) + Math.sin(G.time * 0.7 + i) * 6; ctx.fillRect(Math.round(x), Math.round(y), 1.5, 1.5); }
    } else { ctx.fillStyle = '#0a0605'; ctx.fillRect(0, 0, W, H); }
    const cx = W * 0.74;
    if (M.logo && M.logo.naturalWidth) {
      const lw = 290, lh = lw * M.logo.naturalHeight / M.logo.naturalWidth, a = Math.min(1, G.time / 1.2);
      ctx.save(); ctx.globalAlpha = a; ctx.drawImage(M.logo, Math.round(cx - lw / 2), 22, lw, lh); ctx.restore();
    } else { ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = font(44, 'bold'); ctx.fillText('O RENEGADO DE VANÍRES', cx, 120); }
    ctx.textAlign = 'center';
    if (!m || m.type === 'title') {
      const items = U.itensTitulo(), y0 = 300, pa = Math.min(38, Math.floor((H - 36 - y0) / Math.max(1, items.length - 1)));
      items.forEach((t, i) => {
        const sel = m && m.idx === i;
        ctx.fillStyle = sel ? '#f0d9a0' : t === 'Fogueiras de teste' ? '#7a9a8a' : '#a89470'; ctx.font = font(sel ? 25 : 22, sel ? 'bold' : '');
        ctx.fillText(t, cx, y0 + i * pa);
        if (sel) { ctx.fillStyle = 'rgba(240,217,160,0.8)'; ctx.fillRect(cx - 70, y0 + i * pa + 8, 140, 1); }
        if (m) U.kit.linha(m, 'idx', i, cx - 130, y0 + i * pa - pa + 10, 260, pa);
      });
    } else if (m.type === 'creditos') drawCreditos(ctx, G, m);
    else if (m.type === 'teste') drawTeste(ctx, G, m);
    // assinatura sempre visível
    ctx.fillStyle = 'rgba(210,190,150,0.75)'; ctx.font = font(12);
    ctx.fillText('Alien Gang. Games ®  ·  Direção de Arte e Roteiro: T. Looks  ·  Todos os Direitos Reservados ©', W / 2, H - 14);
    if (M.ag && M.ag.naturalWidth) { ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(M.ag, 18, H - 70, 62, 62 * M.ag.naturalHeight / M.ag.naturalWidth); ctx.restore(); }
    ctx.fillStyle = 'rgba(150,130,100,0.7)'; ctx.font = font(11); ctx.textAlign = 'right'; ctx.fillText('v' + ((V.CONFIG && V.CONFIG.versao) || ''), W - 12, H - 14);
    // classificação indicativa: 16 anos (violência e temas sensíveis)
    const ry = H - 72;
    ctx.fillStyle = '#000'; ctx.fillRect(W - 50, ry, 36, 36); ctx.fillStyle = '#c0281c'; ctx.fillRect(W - 48, ry + 2, 32, 32);
    ctx.fillStyle = '#fff'; ctx.font = font(18, 'bold'); ctx.textAlign = 'center'; ctx.fillText('16', W - 32, ry + 25);
    // a legenda do selo cede o lugar ao painel de créditos / fogueiras de teste (ficava por cima da borda dele)
    if (!m || m.type === 'title') { ctx.fillStyle = 'rgba(210,190,150,0.8)'; ctx.font = font(11); ctx.textAlign = 'right'; ctx.fillText('Violência', W - 56, ry + 15); ctx.fillText('temas sensíveis', W - 56, ry + 29); }
    ctx.textAlign = 'left';
  }
  function drawCreditos(ctx, G, m) {
    const cx = W * 0.74; panel(ctx, cx - 206, 200, 404, 300, 0.78);      // termina antes do selo de 16 anos
    const L = U.CREDITOS.concat(V.CREDITOS_EXTRA || []);
    let y = 236;
    for (const [papel, nome] of L) {
      if (papel) { ctx.fillStyle = '#9a8660'; ctx.font = font(12); ctx.fillText(papel, cx, y); y += 18; }
      if (nome) { ctx.fillStyle = '#ecdcb4'; ctx.font = font(papel ? 17 : 18, 'bold'); ctx.fillText(nome, cx, y); }
      y += 26; if (y > 480) break;
    }
    ctx.fillStyle = '#7a6a50'; ctx.font = font(12); ctx.fillText(toque() ? 'toque para voltar' : '[E] ou [Esc] voltar', cx, 492);
    U.kit.zona(0, 0, W, H, () => U.kit.pulso('pause'), 'creditos');     // qualquer toque volta ao título
  }
  function drawTeste(ctx, G, m) {
    const cx = W * 0.74, L = U.fogueirasTeste(); panel(ctx, cx - 220, 196, 440, 316, 0.82);
    ctx.fillStyle = '#9ac0a8'; ctx.font = font(13, 'bold'); ctx.fillText('FOGUEIRAS DE TESTE (desenvolvimento)', cx, 218);
    const vis = 9, ini = Math.max(0, Math.min(m.idx - 4, L.length - vis));
    for (let i = ini; i < Math.min(L.length, ini + vis); i++) {
      const f = L[i], sel = i === m.idx, y = 246 + (i - ini) * 28;
      U.kit.linha(m, 'idx', i, cx - 214, y - 19, 428, 28);
      ctx.fillStyle = sel ? '#f0d9a0' : '#b0a07c'; ctx.font = font(sel ? 15 : 14, sel ? 'bold' : '');
      if (f.final) { ctx.fillStyle = sel ? '#ffe39a' : '#d8b860'; ctx.fillText('★  ' + f.titulo, cx, y); continue; }
      if (f.cena) { ctx.fillStyle = sel ? '#ffb0a0' : '#c87a66'; ctx.font = font(sel ? 14 : 13, sel ? 'bold' : ''); ctx.fillText('▶  ' + f.titulo, cx, y); continue; }
      ctx.fillText(String(f.n).padStart(2, '0') + '  ' + f.titulo + (V.TESTE_SAVES && V.TESTE_SAVES[f.n] ? '' : V.TESTE_SAVES && Object.keys(V.TESTE_SAVES).length ? '  (captura anterior)' : '  (sem captura)'), cx, y);
    }
    ctx.fillStyle = '#7a6a50'; ctx.font = font(11); ctx.fillText('salvamentos de teste ficam separados dos normais · ' + (toque() ? 'toque duas vezes para entrar · ☰ volta' : '[Esc] voltar'), cx, 500);
  }

  function bar(ctx, x, y, w, h, frac, col, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a1d16'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, w * V.clamp(frac, 0, 1)), h);
    if (label) { ctx.fillStyle = '#f2e8d0'; ctx.font = font(11, 'bold'); ctx.textAlign = 'left'; ctx.fillText(label, x + 6, y + h - 3); }
  }

  function drawHud(ctx, G) {
    const S = G.S; if (!S) return;
    ctx.textAlign = 'left';
    bar(ctx, 20, 18, 220, 16, S.hp / S.maxHp, S.hp / S.maxHp < 0.25 ? '#c0281c' : '#a8261c', 'VIDA ' + Math.ceil(S.hp) + '/' + S.maxHp);
    bar(ctx, 20, 42, 150, 10, S.hunger / 100, S.hunger < 25 ? '#d08a1e' : '#a87a2a', null);
    bar(ctx, 20, 60, 150, 10, S.thirst / 100, S.thirst < 20 ? '#3c8fc0' : '#2e6f96', null);
    ctx.fillStyle = '#c9b88a'; ctx.font = font(11); ctx.fillText('fome', 178, 51); ctx.fillText('sede', 178, 69);
    const need = V.xpToNext(S.level);
    bar(ctx, 20, 80, 150, 6, S.level >= V.BALANCE.xp.maxLevel ? 1 : S.xp / need, '#7a5fc0', null);
    ctx.fillStyle = G.levelFlash > 0 ? '#ffe9a0' : '#c9b88a'; ctx.font = font(11, 'bold'); ctx.fillText('NÍVEL ' + S.level + ' · ' + S.xp + '/' + need + ' XP', 178, 88);
    ctx.fillStyle = '#e0b84a'; ctx.fillText('OURO ' + (S.gold || 0), 20, 104);
    if (V.mundo && S.min != null) { const w = ctx.measureText('OURO ' + (S.gold || 0)).width; ctx.fillStyle = V.mundo.noite(S) ? '#8a9ac0' : '#c8b48a'; const tp = V.tempo && G.climaAgora && G.climaAgora !== 'limpo' ? '  ·  ' + V.tempo.NOMES[G.climaAgora] : ''; ctx.fillText((V.mundo.noite(S) ? '☾ ' : '☀ ') + V.mundo.texto(S) + '  ·  dia ' + (S.dia || 1) + tp, 20 + w + 22, 104); }
    let yEsq = 108;           // fim da coluna da esquerda (os avisos começam abaixo dela)
    if (V.combate && S.hasBag) { const yc = (S.tocha || 0) > 0 ? 142 : 128; V.combate.desenhaHud(ctx, G, 20, yc, font); yEsq = yc + (S.mimetismo ? 25 : 11); }   // barra especial (Frenesi Absoluto e Mimetismo)
    if ((S.tocha || 0) > 0) yEsq = Math.max(yEsq, 137);
    if ((S.tocha || 0) > 0) { const k = Math.min(1, S.tocha / V.BALANCE.tocha.max); bar(ctx, 20, 126, 150, 6, k, '#d9822b', null); ctx.fillStyle = '#c9b88a'; ctx.font = font(11); ctx.fillText('tocha', 178, 133); }
    // a energia move o Origami e a guarda: aparece assim que uma das duas estiver disponível
    const temG = (() => { const w = G.weapon && G.weapon(); return !!(w && V.WEAPONS[w.id] && V.WEAPONS[w.id].guard); })();
    if (S.flags.origami_sombra || temG || (V.origami && V.origami.temAtiva(S))) {
      const P = G.player, quebrou = P && P.guardBreak > 0; yEsq = Math.max(yEsq, 123);
      bar(ctx, 20, 112, 150, 6, (S.energia == null ? 100 : S.energia) / 100, quebrou ? '#b3261e' : G.exaust > 0 ? '#6a4a3a' : (G.frenzy > 0 ? '#d9822b' : '#4a6ac8'), null);
      ctx.fillStyle = quebrou ? '#e08070' : '#c9b88a'; ctx.font = font(11); ctx.fillText(quebrou ? 'guarda cedeu' : G.exaust > 0 ? 'exausto' : 'SP ' + Math.floor(S.energia == null ? 100 : S.energia) + '/100', 178, 119);
    }
    const chefe = !G.arenaFoe && G.ents.find((e) => e.type === 'enemy' && V.ehChefe(e.def) && !e.dead && e.state !== 'dormant' && Math.abs(e.cx() - (G.player.x + G.player.w / 2)) < 900);
    G.chefeNaTela = !!chefe;
    if (chefe) {      // chefe gigante: nome e barra longa, como nos jogos do gênero
      const bw = 520, bx = (W - bw) / 2, by = H - 96;      // logo acima da bolsa
      ctx.textAlign = 'center'; ctx.fillStyle = '#f2e8d0'; ctx.font = font(14, 'bold'); ctx.fillText((chefe.def.titulo || chefe.def.name).toUpperCase(), W / 2, by - 8);
      bar(ctx, bx, by, bw, 9, chefe.hp / chefe.maxHp, '#9e1c16', null);
      ctx.textAlign = 'left';
    }
    if (G.arenaFoe && !G.arenaFoe.dead) {    // barra do adversário na arena
      const e = G.arenaFoe, bw = 360, bx = (W - bw) / 2;
      ctx.textAlign = 'center'; ctx.fillStyle = '#f2e8d0'; ctx.font = font(13, 'bold'); ctx.fillText(e.def.name.toUpperCase(), W / 2, 22);
      bar(ctx, bx, 28, bw, 10, e.hp / e.maxHp, '#b3261e', null);
      const ph = e.def.armaFases && e.def.armaFases.find((p) => e.hp / e.maxHp > p.above); if (ph) { ctx.fillStyle = '#d8c48a'; ctx.font = font(12); ctx.fillText('Fase: use ' + ph.nome, W / 2, 54); }
      ctx.textAlign = 'left';
    }
    // objetivo
    const st = V.ROTEIRO.steps[Math.min(S.step, V.ROTEIRO.steps.length) - 1];
    if (st) {
      // missão obrigatória ativa (as que travam o roteiro): o próximo objetivo dela, logo abaixo
      const ob = V.missoes && V.missoes.lista(S).find((x) => x.st === 'ativa' && x.d.obrig);
      const o = ob && ob.d.objetivos.find((q) => (ob.m.prog[q.id] || 0) < (q.n || 1));
      const B = U.lugarObjetivo(346, ob ? 76 : 52), bx = B.x, by = B.y, dir = bx + 346 - 8;
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(8,6,5,0.6)'; ctx.fillRect(bx, by, 346, 52);
      ctx.fillStyle = '#b08a3a'; ctx.font = font(11, 'bold'); ctx.fillText('OBJETIVO ' + st.n + '/160', dir, by + 16);
      ctx.fillStyle = '#e8dcc0'; ctx.font = font(15, 'bold'); ctx.fillText(st.title, dir, by + 36);
      if (ob) {
        ctx.fillStyle = 'rgba(8,6,5,0.6)'; ctx.fillRect(bx, by + 52, 346, 24);
        ctx.fillStyle = '#d8b060'; ctx.font = font(12); ctx.fillText('Missão: ' + ob.d.titulo.replace(/ \(Missão [^)]*\)/, '').replace(/ \(Rank [A-Z]\)$/, '') + (o ? ' · ' + o.texto : ''), dir, by + 68, 334);
      }
      ctx.textAlign = 'left';
    }
    // barra de itens (2.7.0: src/bolsas.js desenha a bolsa em destaque e os 12 espaços; isto fica de reserva)
    if (V.bolsas && V.bolsas.hud && V.bolsas.hud(ctx, G, S)) { /* desenhado pela bolsa */ } else {
    const n = Math.max(G.slots(), S.inv.length);
    // no toque a barra encolhe para caber entre a alavanca e os botões (com 12 espaços o Soco a cobria)
    let sw = 46, cx = W / 2;
    if (toque() && V.toque.zonas) {
      const Z = V.toque.zonas().filter((b) => b.y < H - 14 && b.y + b.h > H - 64);
      const esq = Z.filter((b) => b.x + b.w / 2 < W / 2).reduce((a, b) => Math.max(a, b.x + b.w), 0) + 6;
      const dir = Z.filter((b) => b.x + b.w / 2 >= W / 2).reduce((a, b) => Math.min(a, b.x), W) - 6;
      if (n * (sw + 4) > dir - esq) { sw = Math.max(28, Math.floor((dir - esq) / n) - 4); cx = (esq + dir) / 2; }
    }
    const x0 = cx - (n * (sw + 4)) / 2;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (sw + 4), y = H - 16 - sw, it = S.inv[i];
      ctx.fillStyle = 'rgba(8,6,5,0.7)'; ctx.fillRect(x, y, sw, sw);
      const eq = it && S.equip === it.uid;
      ctx.strokeStyle = eq ? '#f0d9a0' : 'rgba(176,138,58,0.5)'; ctx.lineWidth = eq ? 3 : 1.5; ctx.strokeRect(x + 0.5, y + 0.5, sw - 1, sw - 1);
      if (it) {
        V.drawItem(ctx, it.id, x + sw / 2, y + sw / 2, Math.round(sw * 0.6));
        if (it.dur != null) { const mx = V.itemDef(it.id).dur; ctx.fillStyle = '#000'; ctx.fillRect(x + 4, y + sw - 7, sw - 8, 3); ctx.fillStyle = it.dur / mx < 0.25 ? '#c0281c' : '#c9a85a'; ctx.fillRect(x + 4, y + sw - 7, (sw - 8) * it.dur / mx, 3); }
        if (V.isWeapon(it.id) && !G.canEquip(it.id)) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, sw, sw); ctx.fillStyle = '#e0584a'; ctx.font = font(10, 'bold'); ctx.textAlign = 'center'; ctx.fillText('Nv' + V.WEAPONS[it.id].minLevel, x + sw / 2, y + 14); ctx.textAlign = 'left'; }
      }
    }
    }
    ctx.fillStyle = '#7a6a4c'; ctx.font = font(11); ctx.textAlign = 'center';
    // a dica do rodapé mostra o que já faz sentido para o jogador naquele momento
    let dica = 'I inventário · C ficha · N mapa · Esc pausa · M documentos · J ataque · K chute · Shift correr';
    if (temG) dica += ' · L defender';
    if (S.flags.origami_sombra) dica += ' · U origami';
    if (!toque() && !G.menu) {
      // a dica ficava no centro, por trás da bolsa e dos espaços (texto cortado e ilegível): agora fica no canto
      // inferior esquerdo, só até onde a barra de espaços começa (o que não cabe sai do fim da lista)
      const nEsp = V.bolsas && V.bolsas.cap ? Math.min(12, Math.max(V.bolsas.cap(S), 1)) : Math.max(G.slots(), S.inv.length);
      const limite = W / 2 - (46 + 12 + 8 + nEsp * 50) / 2;   // mesma conta da barra da bolsa (bolsas.js)
      let partes = dica.split(' · ');
      while (partes.length > 1 && ctx.measureText(partes.join(' · ')).width + 28 > limite) partes.pop();
      const txt = partes.join(' · '), tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(8,6,5,0.55)'; ctx.fillRect(10, H - 24, tw + 16, 18);
      ctx.fillStyle = '#9a8a6c'; ctx.textAlign = 'left'; ctx.fillText(txt, 18, H - 11);
      ctx.textAlign = 'center';
    }
    // aviso de interação
    if (G.prompt && !G.menu && !G.dialog) {
      const tecla = /^(Seguir|Atravessar|Entrar|Descer)/.test(G.prompt) ? '[↑ / E]  ' : '[E]  ';
      ctx.font = font(16, 'bold'); const w = ctx.measureText(tecla + G.prompt).width + 40, sobe = G.chefeNaTela ? 46 : 0;   // acima da barra do chefe
      ctx.fillStyle = 'rgba(8,6,5,0.8)'; ctx.fillRect(W / 2 - w / 2, H - 112 - sobe, w, 32);
      ctx.fillStyle = '#f0d9a0'; ctx.fillText(tecla + G.prompt, W / 2, H - 91 - sobe);
    }
    // toasts
    ctx.textAlign = 'left';
    // abaixo da coluna de barras (antes começavam em y=108 e cobriam energia, tocha, especial e Mimetismo)
    const yT = yEsq + 4;
    G.toasts.forEach((t, i) => {
      ctx.font = font(15, 'bold'); const w = ctx.measureText(t.text).width + 24;
      ctx.globalAlpha = Math.min(1, t.t); ctx.fillStyle = 'rgba(8,6,5,0.78)'; ctx.fillRect(20, yT + i * 32, w, 26);
      ctx.fillStyle = '#e8dcc0'; ctx.fillText(t.text, 32, yT + 18 + i * 32); ctx.globalAlpha = 1;
    });
    // cartão de capítulo
    if (G.cardT > 0 && G.card_) {
      const a = Math.min(1, G.cardT, (4 - G.cardT) * 1.5);
      ctx.textAlign = 'center'; ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, H * 0.34, W, 110);
      ctx.fillStyle = '#d9c9a3'; ctx.font = font(34, 'bold'); ctx.fillText(G.card_.title, W / 2, H * 0.34 + 50);
      ctx.fillStyle = '#9a7a3a'; ctx.font = font(20); ctx.fillText(G.card_.sub, W / 2, H * 0.34 + 86);
      ctx.globalAlpha = 1;
    }
    // morte: véu vermelho
    if (G.player && G.player.dead) { ctx.fillStyle = 'rgba(60,0,0,' + Math.min(0.55, G.player.deadT * 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  // retratos da arte do autor para quem fala (nome no diálogo -> personagem)
  const POR = { Rayden: 'rayden', Kael: 'kael', 'Kael Koani': 'kael', Blade: 'blade', 'Blade Fozag': 'blade', Elysia: 'elysia', 'Elysia Onsep': 'elysia',
    Liam: 'liam', 'Liam Vanires': 'liam', Gareth: 'gareth', 'Gareth Aron': 'gareth', Isis: 'isis', 'Isis Boamek': 'isis', Draven: 'draven', 'Draven Boamek': 'draven' };
  function drawDialog(ctx, G) {
    const d = G.dialog, line = d.lines[d.i]; if (!line || typeof line.text !== 'string') return;
    const by = H - 190, bh = 128;
    const pk = line.who && (POR[line.who] || (line.who === 'Zero' && (V.skinZero ? V.skinZero(G) === 'dez' : G.S.flags.idade10) ? 'zero10' : null)), por = pk && V.art.portrait(pk);
    const bx = por ? 70 + 124 : 70, bw = W - 140 - (por ? 124 : 0);
    if (por) {   // moldura do retrato à esquerda da caixa
      const px = 70, py = by, ps = bh; panel(ctx, px, py, ps + 8, ps, 0.92);
      ctx.save(); ctx.beginPath(); ctx.rect(px + 4, py + 4, ps, ps - 8); ctx.clip();
      const k = ps / Math.min(por.naturalWidth, por.naturalHeight); ctx.drawImage(por, px + 4 + (ps - por.naturalWidth * k) / 2, py + 4, por.naturalWidth * k, por.naturalHeight * k);
      const vg = ctx.createRadialGradient(px + 4 + ps / 2, py + ps / 2, ps * 0.3, px + 4 + ps / 2, py + ps / 2, ps * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vg; ctx.fillRect(px + 4, py + 4, ps, ps - 8); ctx.restore();
      ctx.strokeStyle = 'rgba(176,138,58,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(px + 4.5, py + 4.5, ps - 1, ps - 9);
    }
    panel(ctx, bx, by, bw, bh, 0.92); ctx.textAlign = 'left';
    let y = by + 32;
    if (line.who) { ctx.fillStyle = '#b08a3a'; ctx.font = font(16, 'bold'); ctx.fillText(line.who, bx + 22, y); y += 26; }
    ctx.fillStyle = line.who ? '#efe4c8' : '#c9bda0'; ctx.font = font(18, line.who ? '' : 'italic');
    const txt = line.text.slice(0, Math.floor(d.c));
    for (const l of wrap(ctx, txt, bw - 44)) { ctx.fillText(l, bx + 22, y); y += 24; }
    if (d.c >= line.text.length) { ctx.fillStyle = '#b08a3a'; ctx.font = font(14); ctx.textAlign = 'right'; ctx.fillText('E ▸', bx + bw - 18, by + bh - 12); }
  }

  const CONTROLS = [
    ['Mover', '← → ou A D'], ['Pular', 'Espaço ou Z'], ['Correr', 'Shift'], ['Soco / arma', 'J'], ['Chute', 'K'],
    ['Defender / aparar', 'L (toque no instante do golpe = aparo perfeito)'], ['Origami Sombra', 'U'],
    ['Frenesi Absoluto', 'O (com a barra especial cheia)'], ['Mimetismo', 'Y: copia o especial do adversário na hora; usar pede meia barra'], ['Técnicas', '1 2 3 (atalhos) · H usa a escolhida · Q troca'], ['Ficha (atributos e técnicas)', 'C'], ['Mapa de Rayden e missões', 'N'],
    ['Interagir / confirmar', 'E ou Enter'], ['Inventário', 'I ou Tab'], ['Documentos', 'M'], ['Pausa / voltar', 'Esc ou P'], ['Descer de plataforma', '↓ + Pular'],
    ['Controle', 'A pular · B usar · X soco · Y chute · RB correr'], ['', 'LB origami · RT defesa · L3 Frenesi · R3 Mimetismo · Start pausa'],
  ];

  const CONTROLS_TOQUE = [
    ['Mover', 'alavanca à esquerda (nasce onde o dedo encosta)'], ['Correr', 'empurrar a alavanca até o fim'], ['Pular', 'Pular'],
    ['Soco / arma', 'Soco'], ['Chute', 'Chute'], ['Defender / aparar', 'Defesa (no instante do golpe = aparo perfeito)'], ['Origami Sombra', 'Origami'], ['Frenesi Absoluto', 'Frenesi (aparece com a barra cheia)'], ['Mimetismo', 'Mimet. (copiar e usar)'], ['Técnicas', 'Técnica (usa o atalho escolhido)'], ['Ficha (atributos e técnicas)', 'Ficha'], ['Mapa de Rayden e missões', 'Mapa'],
    ['Interagir / confirmar', 'E (pulsa quando há algo para usar)'], ['Passagens e portas', 'alavanca para cima, ou E'], ['Inventário', 'Bolsa (Soco larga o item)'],
    ['Documentos', 'Docs'], ['Pausa / voltar', '☰ ou o voltar do Android'], ['Descer de plataforma', 'alavanca para baixo + Pular'], ['Diálogos', 'tocar em qualquer lugar avança'],
  ];
  const toque = () => !!(V.toque && V.toque.ativo);
  // Caixa do objetivo (canto de cima à direita). Com os controles de toque, desvia dos botões: primeiro
  // para a esquerda (até a coluna de barras da esquerda) e, se não couber, para baixo deles.
  U.lugarObjetivo = function (w, h) {
    const Z = toque() && V.toque.zonas ? V.toque.zonas() : [];
    let y = 14;
    for (let volta = 0; volta < 8; volta++) {
      let dir = W - 14, bate = null;
      for (let k = 0; k < Z.length + 1; k++) {
        bate = Z.find((b) => b.y < y + h && b.y + b.h > y && b.x < dir && b.x + b.w > dir - w); if (!bate) break;
        dir = bate.x - 6;
      }
      if (!bate && dir - w >= 310) return { x: dir - w, y };
      const em = Z.filter((b) => b.y < y + h && b.y + b.h > y);     // não coube nesta altura: desce abaixo do que bloqueia
      if (!em.length) return { x: W - 14 - w, y };
      y = Math.min(...em.map((b) => b.y + b.h)) + 6;
      if (y > H / 2) return { x: W - 14 - w, y: 14 };
    }
    return { x: W - 14 - w, y: 14 };
  };

  function drawMenu(ctx, G) {
    const m = G.menu, S = G.S; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
    if (U.MENUS[m.type]) { U.MENUS[m.type].draw(ctx, G, m, U.kit); ctx.textAlign = 'left'; return; }
    switch (m.type) {
      case 'pause': {
        panel(ctx, W / 2 - 190, H / 2 - 200, 380, 400);
        ctx.fillStyle = '#d9c9a3'; ctx.font = font(26, 'bold'); ctx.textAlign = 'center'; ctx.fillText('PAUSA', W / 2, H / 2 - 156);
        ['Continuar', 'Controles', (V.trilha ? 'Som e música' + (V.audio.muted ? ' (mudo)' : '') : 'Som: ' + (V.audio.muted ? 'desligado' : 'ligado')), 'Sangue: ' + (V.sangue ? V.sangue.nome() : 'alto'), 'Imagem', 'Gráficos: ' + (V.graficos ? V.graficos.nome() : 'Alto'), 'Conexão: ' + (V.rede ? V.rede.nomeEstado() : 'Offline'), 'Voltar para o Lobby', 'Sair para o menu'].forEach((t, i) => {
          ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = font(21, m.idx === i ? 'bold' : ''); ctx.fillText((m.idx === i ? '▸ ' : '') + t, W / 2, H / 2 - 112 + i * 31);
          U.kit.linha(m, 'idx', i, W / 2 - 170, H / 2 - 112 + i * 31 - 23, 340, 30);
        });
        if (toque()) { ctx.fillStyle = '#7a6a4c'; ctx.font = font(12); ctx.fillText('toque na linha e de novo para confirmar · ☰ volta ao jogo', W / 2, H / 2 + 188); }
        break;
      }
      case 'controls': {
        const LC = toque() ? CONTROLS_TOQUE : CONTROLS, passo = Math.min(30, Math.floor((H - 150) / LC.length));   // a lista cabe inteira no painel
        panel(ctx, 100, 24, W - 200, H - 48);
        ctx.fillStyle = '#d9c9a3'; ctx.font = font(24, 'bold'); ctx.fillText('Controles', 130, 62);
        LC.forEach(([a, b], i) => { const y = 96 + i * passo; ctx.fillStyle = '#b08a3a'; ctx.font = font(passo < 26 ? 14 : 16, 'bold'); ctx.fillText(a, 130, y); ctx.fillStyle = '#e8dcc0'; ctx.font = font(passo < 26 ? 13 : 15); ctx.fillText(b, 360, y); });
        ctx.fillStyle = '#7a6a4c'; ctx.font = font(13); ctx.fillText(toque() ? 'Voltar ou ☰ para voltar' : 'E ou Esc para voltar', 130, H - 36);
        if (toque()) U.kit.botao(ctx, W - 250, H - 62, 120, 32, 'Voltar', () => U.kit.pulso('pause'));
        break;
      }
      case 'inv': drawInv(ctx, G, m); break;
      case 'docs': {
        panel(ctx, 150, 70, W - 300, H - 140);
        ['Documentos', 'Missões', 'Diário'].forEach((t, i) => {
          const sel = (m.aba || 0) === i; ctx.fillStyle = sel ? '#f0d9a0' : '#6a5a40'; ctx.font = font(sel ? 22 : 18, sel ? 'bold' : ''); ctx.fillText(t, 180 + i * 170, 112);
          U.kit.aba(m, 'aba', i, 172 + i * 170, 88, 160, 32, () => { m.idx = 0; });       // o mesmo que ← →: troca e volta ao topo
        });
        ctx.fillStyle = '#6a5a40'; ctx.font = font(12); ctx.fillText(toque() ? 'toque na aba' : '← → trocar', W - 260, 112);
        if (toque()) { ctx.fillText(m.aba ? 'toque na linha para ler · ☰ fecha' : 'toque no documento e de novo para abrir · ☰ fecha', 180, H - 80); }
        if (m.aba === 1) { drawMissoes(ctx, G, m); break; }
        if (m.aba === 2) { drawPistas(ctx, G, m); break; }
        if (!S.docs.length) { ctx.fillStyle = '#7a6a4c'; ctx.font = font(17); ctx.fillText('Nenhum documento encontrado ainda.', 180, 160); }
        {
          // a lista rola junto com a seleção (antes os documentos além do 10º saíam do painel)
          const vis = Math.max(1, Math.floor((H - 140 - 110) / 34));
          const topo = Math.max(0, Math.min(S.docs.length - vis, m.idx - Math.floor(vis / 2)));
          for (let i = topo; i < Math.min(S.docs.length, topo + vis); i++) {
            const id = S.docs[i]; if (!V.DOCS[id]) continue;
            ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = font(18, m.idx === i ? 'bold' : '');
            ctx.fillText((m.idx === i ? '▸ ' : '   ') + V.DOCS[id].title, 180, 160 + (i - topo) * 34);
            U.kit.linha(m, 'idx', i, 170, 160 + (i - topo) * 34 - 24, W - 340, 32);
          }
          ctx.fillStyle = '#6a5a40'; ctx.font = font(13);
          if (topo > 0) ctx.fillText('▲', W - 180, 160);
          if (topo + vis < S.docs.length) ctx.fillText('▼ ' + (S.docs.length - topo - vis) + ' mais', W - 230, H - 84);
        }
        break;
      }
      case 'doc': {
        const doc = V.DOCS[m.id];
        panel(ctx, 220, 50, W - 440, H - 100, 0.95);
        ctx.fillStyle = '#d8c9a3'; ctx.fillRect(235, 66, W - 470, H - 132);
        ctx.fillStyle = '#2a1d10'; ctx.font = font(22, 'bold'); ctx.fillText(doc.title, 258, 106);
        ctx.font = font(16);
        {
          // linhas quebradas na largura do papel; o que não cabe rola
          const L = []; for (const l of doc.lines) { if (!l) L.push(''); else for (const q of wrap(ctx, l, W - 516)) L.push(q); }
          const vis = Math.floor((H - 84 - 146 - 20) / 26); m.maxRol = Math.max(0, L.length - vis);
          const r = Math.min(m.rol || 0, m.maxRol);
          for (let i = r; i < Math.min(L.length, r + vis); i++) ctx.fillText(L[i], 258, 146 + (i - r) * 26);
          ctx.fillStyle = '#6a4a20'; ctx.font = font(13);
          ctx.fillText(toque() ? 'toque no texto para fechar' + (m.maxRol ? ' · ▲ ▼ rolam' : '') : 'E para fechar' + (m.maxRol ? '   ↑ ↓ rolar' : ''), 258, H - 84);
          if (r > 0) ctx.fillText('▲', W - 262, 146);
          if (r < m.maxRol) ctx.fillText('▼', W - 262, H - 104);
        }
        // toque: duas áreas grandes ao lado do papel rolam (o mesmo ↑ ↓) e Fechar; tocar em qualquer outro lugar
        // continua fechando (src/toque.js trata o documento como leitura)
        if (toque()) {
          const bx = W - 208, r = m.rol || 0;
          if (m.maxRol) {
            U.kit.botao(ctx, bx, 56, 100, 190, '▲', () => U.kit.pulso('up'), { fonte: 30, desligado: r <= 0 });
            U.kit.botao(ctx, bx, 254, 100, 190, '▼', () => U.kit.pulso('down'), { fonte: 30, desligado: r >= m.maxRol });
          }
          U.kit.botao(ctx, bx, 452, 100, 36, 'Fechar', () => U.kit.pulso('pause'));
        }
        break;
      }
      case 'save': {
        panel(ctx, W / 2 - 260, 110, 520, 300);
        ctx.fillStyle = '#d9c9a3'; ctx.font = font(24, 'bold'); ctx.textAlign = 'center';
        ctx.fillText(m.mode === 'load' ? 'Continuar — escolha o slot' : 'Fogueira — salvar em qual slot?', W / 2, 152);
        for (let i = 1; i <= 3; i++) {
          const d = G.readSlot(i, m.mode === 'rest' && G.S && G.S.teste), sel = m.idx === i - 1;
          ctx.fillStyle = sel ? 'rgba(176,138,58,0.22)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(W / 2 - 235, 176 + (i - 1) * 70, 470, 58);
          U.kit.linha(m, 'idx', i - 1, W / 2 - 235, 176 + (i - 1) * 70, 470, 58);
          ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#f0d9a0' : '#9a8a6c'; ctx.font = font(18, 'bold'); ctx.fillText('Slot ' + i, W / 2 - 220, 200 + (i - 1) * 70);
          ctx.font = font(14); ctx.fillStyle = '#cbbd9c';
          if (d) ctx.fillText('Nível ' + d.summary.level + ' · ' + d.summary.room + ' · ' + fmtTime(d.summary.playtime) + ' · objetivo ' + d.summary.step + '/160', W / 2 - 220, 222 + (i - 1) * 70);
          else ctx.fillText('— vazio —', W / 2 - 220, 222 + (i - 1) * 70);
        }
        ctx.textAlign = 'center'; ctx.fillStyle = '#7a6a4c'; ctx.font = font(13); ctx.fillText(toque() ? 'toque no slot e de novo para confirmar · ☰ volta' : 'E confirmar · Esc voltar', W / 2, 396);
        break;
      }
      case 'death': {
        ctx.fillStyle = 'rgba(40,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.fillStyle = '#c0281c'; ctx.font = font(54, 'bold'); ctx.fillText('VOCÊ MORREU', W / 2, H / 2 - 70);
        ['Carregar último salvamento', 'Recomeçar do início', 'Menu principal'].forEach((t, i) => {
          ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = font(22, m.idx === i ? 'bold' : ''); ctx.fillText((m.idx === i ? '▸ ' : '') + t, W / 2, H / 2 - 10 + i * 42);
          U.kit.linha(m, 'idx', i, W / 2 - 200, H / 2 - 10 + i * 42 - 28, 400, 40);
        });
        if (toque()) { ctx.fillStyle = '#9a7a6a'; ctx.font = font(13); ctx.fillText('toque na opção e de novo para confirmar', W / 2, H / 2 + 128); }
        break;
      }
    }
    ctx.textAlign = 'left';
  }

  function fmtTime(s) { const m = Math.floor(s / 60); return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); }

  function drawMissoes(ctx, G, m) {
    const S = G.S, L = V.missoes ? V.missoes.lista(S) : [];
    if (!L.length) { ctx.fillStyle = '#7a6a4c'; ctx.font = font(17); ctx.fillText('Nenhuma missão ainda. O objetivo principal fica no canto da tela.', 180, 160); return; }
    const vis = 5, ini = Math.max(0, Math.min(m.idx - 2, L.length - vis));
    for (let i = ini; i < Math.min(L.length, ini + vis); i++) {
      const { d, st } = L[i], y = 150 + (i - ini) * 30, sel = i === m.idx;
      ctx.fillStyle = st === 'feita' ? '#6f8a5c' : sel ? '#f0d9a0' : '#b0a07c'; ctx.font = font(16, sel ? 'bold' : '');
      ctx.fillText((st === 'feita' ? '✓ ' : d.obrig ? '◆ ' : '◇ ') + d.titulo, 180, y);
      U.kit.zona(170, y - 21, W - 340, 28, () => { m.idx = i; }, 'missao:' + i);     // tocar mostra os objetivos dela
    }
    const it = L[m.idx]; if (!it) return;
    let y = 310; ctx.fillStyle = '#d9c9a3'; ctx.font = font(14);
    for (const l of wrap(ctx, it.d.desc || '', W - 380)) { ctx.fillText(l, 180, y); y += 19; }
    y += 6;
    for (const o of it.d.objetivos) {
      const feito = (it.m.prog[o.id] || 0) >= (o.n || 1);
      ctx.fillStyle = feito ? '#7fa06a' : '#c9b88a'; ctx.font = font(13);
      ctx.fillText((feito ? '☑ ' : '☐ ') + (o.texto || o.id) + ((o.n || 1) > 1 ? '  ' + (it.m.prog[o.id] || 0) + '/' + o.n : ''), 196, y); y += 18; if (y > H - 80) break;
    }
  }
  function drawPistas(ctx, G, m) {
    const P = (G.S.mundo && G.S.mundo.pistas) || [];
    if (!P.length) { ctx.fillStyle = '#7a6a4c'; ctx.font = font(17); ctx.fillText('Nada anotado. Prestar atenção nas conversas ajuda.', 180, 160); return; }
    let y = 150; const ini = Math.max(0, m.idx - 3);
    for (let i = ini; i < P.length && y < H - 90; i++) {
      ctx.fillStyle = i === m.idx ? '#f0d9a0' : '#b0a07c'; ctx.font = font(15, i === m.idx ? 'bold' : '');
      const y0 = y;
      for (const l of wrap(ctx, '• ' + P[i].texto, W - 380)) { ctx.fillText(l, 180, y); y += 20; }
      U.kit.zona(170, y0 - 16, W - 340, y - y0 + 4, () => { m.idx = i; }, 'pista:' + i);   // a lista anda junto com a escolhida
      y += 6;
    }
  }

  function drawInv(ctx, G, m) {
    const S = G.S;
    panel(ctx, 60, 40, W - 120, H - 80);
    ctx.fillStyle = '#d9c9a3'; ctx.font = font(26, 'bold'); ctx.fillText('Inventário', 90, 84);
    ctx.font = font(14); ctx.fillStyle = '#9a8a6c'; ctx.fillText(S.inv.length + '/' + G.slots() + ' espaços' + (S.hasBag ? '' : ' (sem bolsa)'), 260, 82);
    const n = Math.max(G.slots(), S.inv.length), rh = n > 6 ? 30 : 56;          // até 12 espaços: linhas mais baixas
    for (let i = 0; i < n; i++) {
      const it = S.inv[i], y = 108 + i * rh, sel = i === m.idx && it;
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.3)'; ctx.fillRect(90, y, 330, rh - 4);
      if (!it) { ctx.fillStyle = '#4a3f30'; ctx.font = font(rh > 40 ? 15 : 12); ctx.fillText('— vazio —', 140, y + (rh > 40 ? 29 : 18)); continue; }
      V.drawItem(ctx, it.id, 116, y + (rh - 4) / 2, rh > 40 ? 30 : 20);
      const def = V.itemDef(it.id), locked = V.isWeapon(it.id) && !G.canEquip(it.id);
      ctx.fillStyle = locked ? '#8a4a40' : sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = font(rh > 40 ? 16 : 14, sel ? 'bold' : '');
      ctx.fillText(def.name + ((it.n || 1) > 1 ? ' ×' + it.n : '') + (S.equip === it.uid ? '  [equipada]' : ''), 148, y + (rh > 40 ? 21 : 18));
      if (rh > 40) { ctx.fillStyle = locked ? '#c0584a' : '#7a6a4c'; ctx.font = font(12);
        ctx.fillText(V.isWeapon(it.id) ? (locked ? V.TEXT.nivel(V.WEAPONS[it.id].minLevel) : (V.WEAPONS[it.id].cat || V.WEAPONS[it.id].kind)) : def.type, 148, y + 39); }
    }
    ctx.fillStyle = '#8a7a5a'; ctx.font = font(12);
    ctx.fillText('E usar/equipar · Soco largar · Chute: Atributos' + ((S.pontos || 0) > 0 ? ' (' + S.pontos + ' pontos livres)' : ''), 90, H - 52);
    // detalhes
    const it = S.inv[m.idx], x = 450;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, 108, W - x - 90, 268);
    if (it) {
      const def = V.itemDef(it.id);
      ctx.fillStyle = '#efe4c8'; ctx.font = font(21, 'bold'); ctx.fillText(def.name, x + 20, 140);
      ctx.fillStyle = '#b8a98a'; ctx.font = font(14); let y = 164;
      for (const l of wrap(ctx, def.desc || '', W - x - 130)) { ctx.fillText(l, x + 20, y); y += 20; }
      y += 8;
      if (V.isWeapon(it.id)) {
        const w = V.WEAPONS[it.id], cur = G.weapon() && G.weapon().id !== it.id ? V.WEAPONS[G.weapon().id] : null;
        const rows = [['Dano', Math.round(w.dmg * G.dmgMul()), cur ? Math.round(cur.dmg * G.dmgMul()) : Math.round(V.Player.ATTACKS.punch.dmg * G.dmgMul())], ['Alcance', w.reach, cur ? cur.reach : V.Player.ATTACKS.punch.reach], ['Velocidade', w.fps, cur ? cur.fps : V.Player.ATTACKS.punch.fps]];
        ctx.font = font(15);
        for (const [k, v, c] of rows) { ctx.fillStyle = '#b08a3a'; ctx.fillText(k, x + 20, y); ctx.fillStyle = v > c ? '#7fcf7a' : v < c ? '#e0584a' : '#e8dcc0'; ctx.fillText(String(v), x + 140, y); ctx.fillStyle = '#6a5a40'; ctx.fillText('(' + (cur ? 'equipada' : 'desarmado') + ': ' + c + ')', x + 190, y); y += 24; }
        ctx.fillStyle = '#b08a3a'; ctx.fillText('Durabilidade', x + 20, y); ctx.fillStyle = '#e8dcc0'; ctx.fillText(it.dur + '/' + w.dur, x + 140, y); y += 24;
        ctx.fillStyle = '#b08a3a'; ctx.fillText('Raridade', x + 20, y); ctx.fillStyle = '#e8dcc0'; ctx.fillText(w.rarity, x + 140, y); y += 24;
        const ok = G.canEquip(it.id);
        ctx.fillStyle = ok ? '#7fcf7a' : '#e0584a'; ctx.font = font(15, 'bold'); ctx.fillText(ok ? 'Requisito: nível ' + w.minLevel + ' ✓' : 'Requer nível ' + w.minLevel + ' (você: ' + S.level + ')', x + 20, y);
      } else if (def.type === 'food' || def.type === 'water') {
        ctx.fillStyle = '#e8dcc0'; ctx.font = font(15); ctx.fillText('E para usar', x + 20, y);
      }
    } else { ctx.fillStyle = '#6a5a40'; ctx.font = font(16); ctx.fillText('Sem itens.', x + 20, 140); }
    // atributos
    const B = V.BALANCE.perLevel, guard = Math.min(B.guardCap, B.guard * (S.level - 1));
    ctx.fillStyle = '#9a8a6c'; ctx.font = font(13);
    ctx.fillText('Nível ' + S.level + ' · Vida máx. ' + S.maxHp + ' · Dano ×' + G.dmgMul().toFixed(2) + ' · Resistência ' + Math.round(guard * 100) + '%', 90, H - 80);
    ctx.fillStyle = '#7a6a4c'; ctx.fillText('↑↓ escolher · E usar/equipar · J largar · I ou Esc fechar', 90, H - 58);
  }
})((window.V = window.V || {}));
