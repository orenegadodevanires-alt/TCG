(function (V) {
  'use strict';
  // Sistema híbrido online/offline (SUPERPROMPT 1).
  //
  // Princípio: o jogo é completo offline. História, missões, combate, níveis, atributos, inventário,
  // equipamento, drops, lojas locais, NPCs e saves NUNCA passam por aqui. A rede só serve aos recursos
  // que dependem de servidor: rankings, trocas e mercado entre jogadores, sincronização com a conta,
  // compras, anúncios recompensados e eventos online.
  //
  // Camadas de dados (separadas):
  //   - local:       G.S inteiro (save do dispositivo), dono da aventura.
  //   - sincronizado: um resumo do progresso (nível, capítulo, horas) enviado ao servidor; o servidor guarda
  //                  o maior e devolve o dele. Conflito NUNCA apaga o local: a cópia do servidor fica guardada
  //                  à parte e o jogador é avisado.
  //   - validado:     S.rede.carteira / S.rede.online (moeda e itens online). O cliente só ESPELHA o que o
  //                  servidor confirmou; nada vira crédito local sem resposta "ok" do servidor.
  // Operações (compra, troca, ranking, recompensa de anúncio ou evento) têm id único gerado no cliente e
  // ficam numa fila persistente até a resposta. O servidor é idempotente por id, e o cliente aplica cada id
  // uma única vez (S.rede.aplicadas), então queda de conexão e reenvio não duplicam itens, moedas nem
  // recompensas. Offline, essas operações são recusadas com aviso claro; nada é "adiantado" localmente.
  //
  // Servidor: não existe servidor do jogo ainda. R.servidor é um adaptador plugável
  // ({ conectar, enviar, sincronizar }); sem adaptador configurado, "Conectar" termina em "Falha de conexão:
  // servidor não configurado" e o jogo segue offline. R.adaptadorHttp(url) é o adaptador real (fetch com
  // tempo limite) para quando houver servidor; R.servidorSimulado() existe para os testes e valida tudo
  // do lado "servidor" (recibo de compra, posse na troca, plausibilidade do ranking).
  const R = (V.rede = {});
  const ESTADOS = { offline: 'Offline', conectando: 'Conectando…', online: 'Online', sincronizando: 'Sincronizando…', falha: 'Falha de conexão' };
  R.RECURSOS = [
    ['ranking', 'Rankings'], ['troca', 'Trocas entre jogadores'], ['mercado', 'Mercado entre jogadores'],
    ['sync', 'Sincronização com a conta'], ['compra', 'Compras'], ['anuncio', 'Anúncios recompensados'], ['evento', 'Eventos online'],
  ];
  R.estado = 'offline'; R.motivo = ''; R.servidor = null; R.conta = null;
  let aviso = null;   // { txt, t }
  const pref = () => (V.storage && V.storage.get('rede')) || {};
  const guardaPref = (p) => { if (V.storage) V.storage.set('rede', Object.assign(pref(), p)); };
  R.nomeEstado = () => ESTADOS[R.estado] || R.estado;
  R.online = () => R.estado === 'online' || R.estado === 'sincronizando';
  const avisa = (txt) => { aviso = { txt, t: 0 }; };
  R.aviso = () => (aviso ? aviso.txt : null);

  // dados de rede dentro do save (campos novos com padrão: saves antigos continuam valendo)
  R.dados = function (S) {
    S = S || (V.game && V.game.S); if (!S) return null;
    if (!S.rede) S.rede = {};
    const d = S.rede;
    if (!Array.isArray(d.aplicadas)) d.aplicadas = [];
    if (!Array.isArray(d.pendentes)) d.pendentes = [];
    if (!d.carteira) d.carteira = { gemas: 0 };
    if (!Array.isArray(d.online)) d.online = [];
    if (d.offlineDesde == null) d.offlineDesde = null;
    return d;
  };
  const novoId = () => 'op_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  R.resumo = function (S) {
    S = S || V.game.S;
    return { nivel: S.level || 1, capitulo: S.step || 0, horas: Math.floor((S.playtime || 0) / 3600), salvoEm: Date.now() };
  };

  // ---------- conexão ----------
  R.conectar = function (conta) {
    if (R.estado === 'conectando') return Promise.resolve(false);
    guardaPref({ modo: 'online' });
    if (!R.servidor) { R.estado = 'falha'; R.motivo = 'servidor não configurado'; avisa('Falha de conexão: servidor não configurado. O jogo continua offline.'); return Promise.resolve(false); }
    R.estado = 'conectando'; R.motivo = '';
    return Promise.resolve().then(() => R.servidor.conectar(conta || pref().conta || null)).then((r) => {
      if (!r || !r.ok) throw new Error((r && r.motivo) || 'recusado');
      R.conta = r.conta || conta || null; R.estado = 'online'; guardaPref({ conta: R.conta });
      avisa('Online'); R.recuperaFila(); return R.reenvia().then(() => R.sincroniza()).then(() => true);
    }).catch((e) => { R.estado = 'falha'; R.motivo = e && e.message ? e.message : 'erro'; avisa('Falha de conexão. O jogo continua offline.'); return false; });
  };
  R.desconectar = function () {
    R.estado = 'offline'; R.motivo = ''; guardaPref({ modo: 'offline' });
    const d = R.dados(); if (d && d.offlineDesde == null) d.offlineDesde = Date.now();
    avisa('Offline');
  };
  // queda inesperada (rede caiu): vira falha, combate e progresso seguem intactos
  R.perdeuConexao = function (motivo) {
    if (!R.online()) return;
    R.estado = 'falha'; R.motivo = motivo || 'conexão perdida';
    const d = R.dados(); if (d && d.offlineDesde == null) d.offlineDesde = Date.now();
    avisa('Conexão perdida. Seu progresso continua salvo no dispositivo.');
  };

  // ---------- operações que exigem servidor ----------
  // R.operacao('compra', { produto, recibo }) → Promise<{ ok, motivo?, efeito? }>
  R.operacao = function (tipo, dados) {
    const d = R.dados();
    if (!R.online()) return Promise.resolve({ ok: false, motivo: 'offline', txt: 'Disponível só online.' });
    const op = { id: novoId(), tipo, dados: dados || {}, criadoEm: Date.now() };
    d.pendentes.push(op); salvaLocal();
    return envia(op);
  };
  function envia(op) {
    const d = R.dados();
    return Promise.resolve().then(() => R.servidor.enviar(op)).then((r) => {
      tiraPendente(op.id);
      if (r && r.ok) aplica(op.id, r.efeito);
      salvaLocal();
      return r || { ok: false, motivo: 'sem resposta' };
    }).catch((e) => {
      // fica na fila; reenviada com o MESMO id ao reconectar (o servidor responde igual, sem duplicar)
      R.perdeuConexao(e && e.message);
      return { ok: false, motivo: 'pendente', txt: 'Sem conexão: a operação será confirmada quando voltar.' };
    });
  }
  function tiraPendente(id) { const d = R.dados(); d.pendentes = d.pendentes.filter((p) => p.id !== id); }
  // aplica o efeito confirmado pelo servidor uma única vez por id
  function aplica(id, efeito) {
    const d = R.dados(); if (!efeito || d.aplicadas.indexOf(id) >= 0) return false;
    d.aplicadas.push(id); if (d.aplicadas.length > 500) d.aplicadas.splice(0, d.aplicadas.length - 500);
    if (efeito.carteira) d.carteira = Object.assign({}, efeito.carteira);   // espelho do saldo do servidor (não soma)
    if (Array.isArray(efeito.online)) d.online = efeito.online.slice();
    return true;
  }
  R.reenvia = function () {
    const d = R.dados(); if (!d) return Promise.resolve();
    const fila = d.pendentes.slice();
    return fila.reduce((p, op) => p.then(() => (R.online() ? envia(op) : null)), Promise.resolve());
  };

  // ---------- sincronização do progresso ----------
  R.sincroniza = function () {
    if (!R.online() || !R.servidor || !R.servidor.sincronizar || !V.game || !V.game.S) return Promise.resolve(null);
    const d = R.dados(), local = R.resumo();
    R.estado = 'sincronizando';
    return Promise.resolve().then(() => R.servidor.sincronizar({ resumo: local, offlineDesde: d.offlineDesde })).then((r) => {
      R.estado = 'online';
      if (!r || !r.ok) { avisa('Sincronização recusada. O progresso local foi mantido.'); return r; }
      d.ultimaSync = Date.now(); d.offlineDesde = null;
      if (r.carteira) d.carteira = Object.assign({}, r.carteira);
      if (Array.isArray(r.online)) d.online = r.online.slice();
      // conflito: o servidor tem um progresso maior vindo de outro aparelho → guarda à parte, não sobrescreve
      const s = r.resumo;
      if (s && (s.nivel > local.nivel || s.capitulo > local.capitulo)) {
        if (V.storage) V.storage.set('rede_copia_servidor', s);
        d.conflito = s; avisa('Há um progresso maior na sua conta. O deste aparelho foi mantido.');
      } else d.conflito = null;
      salvaLocal(); return r;
    }).catch((e) => { R.perdeuConexao(e && e.message); return null; });
  };
  // a fila de operações e o espelho do saldo online também ficam fora do slot de save (sobrevivem a fechar o jogo
  // sem salvar na fogueira); o save normal da aventura não muda
  function salvaLocal() { const d = R.dados(); if (d && V.storage) V.storage.set('rede_fila', { pendentes: d.pendentes, aplicadas: d.aplicadas.slice(-200), carteira: d.carteira, online: d.online }); }
  R.recuperaFila = function (S) {
    const d = R.dados(S), f = V.storage && V.storage.get('rede_fila'); if (!d || !f) return;
    for (const op of f.pendentes || []) if (!d.pendentes.some((p) => p.id === op.id) && d.aplicadas.indexOf(op.id) < 0) d.pendentes.push(op);
    for (const id of f.aplicadas || []) if (d.aplicadas.indexOf(id) < 0) d.aplicadas.push(id);
  };

  // ---------- adaptadores ----------
  R.adaptadorHttp = function (url, tempo) {
    const ms = tempo || 8000;
    const post = (rota, corpo) => {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = setTimeout(() => ctl && ctl.abort(), ms);
      return fetch(url.replace(/\/$/, '') + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ctl ? ctl.signal : undefined })
        .then((res) => { clearTimeout(t); if (!res.ok) throw new Error('http ' + res.status); return res.json(); });
    };
    return { conectar: (conta) => post('/conectar', { conta }), enviar: (op) => post('/operacao', op), sincronizar: (x) => post('/sincronizar', x) };
  };
  // servidor simulado (testes e demonstração): autoridade sobre saldo online, idempotente por id
  R.servidorSimulado = function () {
    const sv = { caiu: false, respostas: {}, carteira: { gemas: 0 }, itens: [], ranking: [], resumo: null, recibosUsados: {}, recibosValidos: { 'RECIBO-TESTE-1': { gemas: 100 } } };
    const resp = (x) => (sv.caiu ? Promise.reject(new Error('sem rede')) : Promise.resolve(x));
    sv.conectar = (conta) => resp({ ok: true, conta: conta || 'jogador' });
    sv.enviar = function (op) {
      if (sv.caiu) return Promise.reject(new Error('sem rede'));
      if (sv.respostas[op.id]) return Promise.resolve(sv.respostas[op.id]);   // idempotência
      let r;
      if (op.tipo === 'compra') {
        const rec = sv.recibosValidos[op.dados.recibo];
        if (!rec || sv.recibosUsados[op.dados.recibo]) r = { ok: false, motivo: 'recibo inválido' };
        else { sv.recibosUsados[op.dados.recibo] = op.id; sv.carteira.gemas += rec.gemas; r = { ok: true, efeito: { carteira: Object.assign({}, sv.carteira) } }; }
      } else if (op.tipo === 'gasto') {
        const n = op.dados.gemas | 0;
        if (n <= 0 || sv.carteira.gemas < n) r = { ok: false, motivo: 'saldo insuficiente' };
        else { sv.carteira.gemas -= n; sv.itens.push(op.dados.item); r = { ok: true, efeito: { carteira: Object.assign({}, sv.carteira), online: sv.itens.slice() } }; }
      } else if (op.tipo === 'troca') {
        const i = sv.itens.indexOf(op.dados.daMeu);
        if (i < 0) r = { ok: false, motivo: 'item não pertence à conta' };
        else { sv.itens[i] = op.dados.recebe; r = { ok: true, efeito: { online: sv.itens.slice() } }; }
      } else if (op.tipo === 'ranking') {
        const pts = op.dados.pontos | 0, teto = sv.resumo ? (sv.resumo.nivel * 1000 + sv.resumo.capitulo * 5000) : 0;
        if (pts < 0 || pts > teto) r = { ok: false, motivo: 'pontuação implausível' };
        else { sv.ranking.push({ conta: 'jogador', pts }); r = { ok: true, efeito: { ranking: pts } }; }
      } else r = { ok: false, motivo: 'operação desconhecida' };
      sv.respostas[op.id] = r; return Promise.resolve(r);
    };
    sv.sincronizar = function (x) {
      if (sv.caiu) return Promise.reject(new Error('sem rede'));
      const a = x.resumo, b = sv.resumo;
      if (!b || a.nivel > b.nivel || (a.nivel === b.nivel && a.capitulo >= b.capitulo)) sv.resumo = a;
      return Promise.resolve({ ok: true, resumo: sv.resumo, carteira: Object.assign({}, sv.carteira), online: sv.itens.slice() });
    };
    return sv;
  };
  if (V.CONFIG && V.CONFIG.servidor) R.servidor = R.adaptadorHttp(V.CONFIG.servidor);

  R.disponivel = function (id) {
    if (R.online()) return { ok: true, txt: 'Disponível' };
    return { ok: false, txt: R.servidor ? 'Indisponível offline' : 'Indisponível: servidor ainda não configurado' };
  };

  // ---------- menu "Conexão" (título e pausa) ----------
  const U = V.ui;
  R.abreMenu = function (de) { V.game.menu = { type: 'rede', idx: 0, prev: de }; if (V.audio) V.audio.play('ui'); };
  if (U && U.MENUS) U.MENUS.rede = {
    update(G, m, dt, k) {
      const I = V.input;
      k.nav(m, 4);
      const volta = () => { I.consume('pause'); if (m.prev === 'pausa') U.openPause(); else U.openTitle(); };
      if (k.back()) { volta(); return; }
      if (k.confirm()) {
        I.consume('interact'); I.consume('jump');
        const Cv = V.conta;
        if (m.idx === 0) {
          if (R.online() || R.estado === 'conectando') R.desconectar();
          else if (Cv && !Cv.logado()) Cv.abreLogin(() => R.conectar());   // Conta Vaníres primeiro
          else R.conectar();
        } else if (m.idx === 1 && Cv) { if (Cv.logado()) Cv.sair(); else Cv.abreLogin(() => R.conectar()); }
        else if (m.idx === 2 && Cv) { V.game.menu = { type: 'vanires_lobby', idx: 0, prev: 'rede', prevRede: m.prev, emJogo: m.prev === 'pausa' }; }
        else volta();
      }
    },
    draw(ctx, G, m, kit) {
      const W = V.W, H = V.H, x = W / 2 - 250, y = H / 2 - 236;
      if (kit && kit.panel) kit.panel(ctx, x, y, 500, 466); else { ctx.fillStyle = 'rgba(20,16,12,0.95)'; ctx.fillRect(x, y, 500, 466); }
      ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 24px Georgia, serif'; ctx.fillText('Conexão', W / 2, y + 40);
      ctx.font = '16px Georgia, serif'; ctx.fillStyle = corEstado(); ctx.fillText('● ' + R.nomeEstado() + (R.motivo ? ' — ' + R.motivo : ''), W / 2, y + 70);
      ctx.fillStyle = '#9a8a6a'; ctx.font = '13px Georgia, serif'; ctx.fillText('A aventura inteira funciona offline. A conexão só libera os recursos abaixo.', W / 2, y + 94);
      ctx.textAlign = 'left';
      R.RECURSOS.forEach(([id, nome], i) => {
        const dsp = R.disponivel(id), yy = y + 126 + i * 24;
        ctx.fillStyle = '#c8b892'; ctx.font = '14px Georgia, serif'; ctx.fillText(nome, x + 40, yy);
        ctx.fillStyle = dsp.ok ? '#8fc07a' : '#8a7a5c'; ctx.textAlign = 'right'; ctx.fillText(dsp.txt, x + 460, yy); ctx.textAlign = 'left';
      });
      ctx.textAlign = 'center';
      const Cv = V.conta, logado = Cv && Cv.logado();
      ctx.fillStyle = '#9a8a6a'; ctx.font = '13px Georgia, serif';
      ctx.fillText(logado ? 'Conta Vaníres: ' + (Cv.nome || Cv.email()) : 'Conta Vaníres: não conectada (a mesma conta do TCG)', W / 2, y + 304);
      [R.online() || R.estado === 'conectando' ? 'Desconectar (jogar offline)' : 'Conectar online', logado ? 'Sair da Conta Vaníres' : 'Entrar na Conta Vaníres', 'Voltar para o Lobby', 'Voltar'].forEach((t, i) => {
        ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = (m.idx === i ? 'bold ' : '') + '18px Georgia, serif';
        ctx.fillText((m.idx === i ? '▸ ' : '') + t, W / 2, y + 334 + i * 27);
        if (kit && kit.linha) kit.linha(m, 'idx', i, W / 2 - 200, y + 334 + i * 27 - 20, 400, 27);
      });
      if (kit && kit.toque && kit.toque()) { ctx.fillStyle = '#7a6a4c'; ctx.font = '12px Georgia, serif'; ctx.fillText('Toque na opção e de novo para confirmar · ☰ volta', W / 2, y + 450); }
    },
  };
  function corEstado() { return { online: '#8fc07a', sincronizando: '#a7c7e0', conectando: '#e0c070', falha: '#d07060', offline: '#9a8a6a' }[R.estado] || '#9a8a6a'; }

  // indicador discreto: um ponto no canto (só quando não está offline por escolha) e aviso curto que some
  R.update = function (dt) { if (aviso) { aviso.t += dt; if (aviso.t > 3.5) aviso = null; } };
  R.draw = function (ctx) {
    const G = V.game; if (!G) return;
    if (G.scene === 'abertura' || G.scene === 'aviso' || G.scene === 'cutscene') return;
    if (R.estado !== 'offline') { ctx.fillStyle = corEstado(); ctx.beginPath(); ctx.arc(V.W - 10, 10, 4, 0, Math.PI * 2); ctx.fill(); }
    if (aviso) {
      const a = Math.min(1, aviso.t * 4, (3.5 - aviso.t) * 2);
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.font = '13px Georgia, serif'; ctx.textAlign = 'right';
      const w = ctx.measureText(aviso.txt).width + 20; ctx.fillStyle = 'rgba(10,8,6,0.8)'; ctx.fillRect(V.W - w - 20, 22, w, 24);
      ctx.fillStyle = '#e8dcc0'; ctx.fillText(aviso.txt, V.W - 30, 39); ctx.restore();
    }
  };
  R.instala = function () {
    // modo de jogo: sempre começa offline (nunca bloqueia a entrada); se o jogador escolheu online antes, tenta em segundo plano
    if (pref().modo === 'online' && R.servidor) R.conectar();
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('offline', () => R.perdeuConexao('rede do aparelho desligada'));
      window.addEventListener('online', () => { if (pref().modo === 'online' && R.estado === 'falha' && R.servidor) R.conectar(); });
    }
  };
})((window.V = window.V || {}));
