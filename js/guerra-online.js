/* Guerra do Renegado online: convidar amigos (Cooperativo ou PvP Heróis × Mestre), a partida sincronizada, chat da sala,
   Rank PvP da Guerra e XP no Passe da Temporada do TCG (o mesmo passe).
   Os dois aparelhos rodam o mesmo motor com a mesma semente (sorteada no servidor) e aplicam as mesmas ações,
   na ordem numerada pelo servidor (supabase/guerra_online.sql). Esta tela só mostra e pede: quem decide é o servidor. */
(function () {
  'use strict';
  const U = window.U, O = window.Online, GM = window.GuerraMotor, GR = window.GUERRA, DB = window.DB;
  if (!U || !GM || !GR) return;
  const { esc, $, $$ } = U;
  const nomeHTML = (s) => (window.SocialX1 ? window.SocialX1.nomeHTML(s) : esc((s && s.nome) || ''));
  const carta = (id) => (DB && DB.carta && DB.carta[id]) || {};
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';

  async function rpc(nome, args) {
    const sb = await O.cliente();
    const { data, error } = await sb.rpc(nome, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  function aviso(msg, tipo) {
    const t = $('#onToast') || Object.assign(document.createElement('div'), { id: 'onToast' });
    if (!t.isConnected) document.body.append(t);
    t.className = 'dl-toast on-toast ' + (tipo || ''); t.textContent = msg;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { t.className = 'dl-toast on-toast oculto'; }, 4500);
  }
  const logado = () => !!(O && O.CONFIGURADO && O.sessao && O.sessao());

  // ====================================================================== LOBBY: seção "Jogar com amigos"
  let timerLobby = 0;
  window.addEventListener('hashchange', () => { clearInterval(timerLobby); timerLobby = 0; });
  async function lobby(box) {
    if (!box) return;
    clearInterval(timerLobby); timerLobby = 0;
    const base = `<div class="gr-on-topo"><h2>⚔ Jogar com amigos</h2>
      <p>Convide um amigo para a <b>Guerra</b>: no <b>Cooperativo</b> vocês dividem os heróis contra o Mestre; no <b>PvP</b> um comanda os heróis e o outro comanda o Mestre (monstros, chefes e invocações). Só o PvP conta no ranking.</p></div>`;
    if (!O || !O.CONFIGURADO) { box.innerHTML = base + '<p class="mini">Modo online em breve.</p>'; return; }
    try { await O.cliente(); } catch (e) { box.innerHTML = base + '<p class="mini">Sem conexão com o servidor.</p>'; return; }
    if (!logado()) {
      box.innerHTML = base + `<p><a class="btn" href="#/conta?volta=%2Fguerra">Entrar para jogar online</a> <a class="btn sec" href="#/guerra/rank">🏆 Rank PvP da Guerra</a></p>`;
      return;
    }
    box.innerHTML = base + `<div class="gr-on-acoes"><a class="btn gr-jogar" href="#/guerra/convidar">🛡 Convidar amigo</a>
        <a class="btn sec" href="#/guerra/rank">🏆 Rank PvP da Guerra</a>
        <button type="button" class="btn sec" id="grPasse">👑 Passe da Temporada</button></div>
      <p class="mini">Partidas da Guerra (solo e online) dão XP no <b>mesmo Passe da Temporada do TCG</b>.</p>
      <div id="grOnSalas"><p class="mini">Procurando convites…</p></div>`;
    $('#grPasse', box).addEventListener('click', () => { if (window.abrirPasseVanires) window.abrirPasseVanires('tcg'); else location.hash = '#/online'; });
    const atualizar = async () => {
      const alvo = $('#grOnSalas'); if (!alvo) { clearInterval(timerLobby); return; }
      try { desenharSalas(alvo, await rpc('guerra_minhas')); } catch (e) { alvo.innerHTML = `<p class="mini">${esc(e.message)}</p>`; }
    };
    await atualizar();
    timerLobby = setInterval(atualizar, 5000);
  }
  const nomeMissao = (id) => { const m = GR.missoes.find((x) => x.id === id); return m ? `Missão ${m.n} · ${m.titulo}` : id; };
  const modoTxt = (s) => (s.modo === 'pvp' ? '⚔ PvP' : '🛡 Cooperativo');
  function papelTxt(s) {
    if (s.modo !== 'pvp') return 'vocês dividem os heróis';
    const souH = s.quem === (s.cfg.herois_de | 0);
    return souH ? 'você comanda os heróis' : 'você comanda o Mestre';
  }
  function desenharSalas(alvo, r) {
    const salas = (r && r.salas) || [];
    const vivas = salas.filter((s) => s.status === 'convite' || s.status === 'jogando');
    const antigas = salas.filter((s) => s.status === 'fim').slice(0, 4);
    if (!vivas.length && !antigas.length) { alvo.innerHTML = '<p class="mini">Nenhum convite no momento.</p>'; return; }
    alvo.innerHTML = vivas.map((s) => {
      const cab = `<span class="gr-on-info"><b>${modoTxt(s)}</b> com ${nomeHTML(s.outro)} · ${esc(nomeMissao(s.cfg.missao))}<br><small>${esc(papelTxt(s))}</small></span>`;
      if (s.status === 'jogando') return `<div class="gr-on-sala viva">${cab}<a class="btn" href="#/guerra/online/${s.id}">▶ Voltar à partida</a></div>`;
      if (s.quem === 1) return `<div class="gr-on-sala convite">${cab.replace('<span class="gr-on-info">', '<span class="gr-on-info">📨 ')}<span><button type="button" class="btn" data-aceitar="${s.id}">Aceitar</button> <button type="button" class="btn sec" data-recusar="${s.id}">Recusar</button></span></div>`;
      return `<div class="gr-on-sala">${cab.replace('<span class="gr-on-info">', '<span class="gr-on-info">⏳ ')}<span class="mini">Esperando ${nomeHTML(s.outro)} aceitar… <button type="button" class="link" data-recusar="${s.id}">Cancelar</button></span></div>`;
    }).join('') + (antigas.length ? `<details class="gr-on-hist"><summary>Últimas partidas</summary>${antigas.map((s) => {
      const r2 = s.resultado || {}; const venci = r2.vencedor && r2.vencedor === (s.quem === 0 ? s.anfitriao : s.convidado);
      const txt = s.modo === 'pvp' ? (r2.contestada ? 'resultado contestado' : venci ? `vitória${r2.conta_ranking ? ` (+${r2.delta})` : ''}` : `derrota${r2.conta_ranking ? ` (−${r2.delta})` : ''}`)
        : (r2.lado === 'herois' ? 'missão vencida' : 'missão perdida');
      return `<p class="mini">${modoTxt(s)} com ${nomeHTML(s.outro)} · ${esc(nomeMissao(s.cfg.missao))} · ${esc(txt)}</p>`; }).join('')}</details>` : '');
    $$('[data-aceitar]', alvo).forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try { const s = await rpc('guerra_responder', { p_sala: +b.dataset.aceitar, p_acao: 'aceitar' }); location.hash = '#/guerra/online/' + s.id; }
      catch (e) { aviso(e.message, 'erro'); b.disabled = false; }
    }));
    $$('[data-recusar]', alvo).forEach((b) => b.addEventListener('click', async () => {
      try { await rpc('guerra_responder', { p_sala: +b.dataset.recusar, p_acao: 'recusar' }); lobby($('#grOnline')); } catch (e) { aviso(e.message, 'erro'); }
    }));
  }

  // ====================================================================== CONVIDAR
  const conv = { modo: 'coop', amigo: null, missao: 'c01', lado: 'reino', herois: [], donos: [0, 1, 0], deckId: 'liam', estilo: 'neutro', herois_de: 0 };
  U.rota(/^\/guerra\/convidar$/, async (main) => {
    main.innerHTML = '<p class="on-carregando">Carregando…</p>';
    if (!O || !O.CONFIGURADO) { main.innerHTML = '<p class="vazio">Modo online em breve.</p>'; return; }
    try { await O.cliente(); } catch (e) { main.innerHTML = '<p class="vazio">Sem conexão com o servidor.</p>'; return; }
    if (!logado()) { location.hash = '#/conta?volta=%2Fguerra%2Fconvidar'; return; }
    let amigos = [];
    try { amigos = ((await rpc('meus_amigos')).amigos || []).filter((a) => a.status === 'amigo'); } catch (e) { main.innerHTML = `<p class="vazio">${esc(e.message)}</p>`; return; }
    const desenhar = () => {
      const M = GR.missoes.find((m) => m.id === conv.missao) || GR.missoes[0];
      const lado = M.escolheLado ? conv.lado : (M.lado || 'reino');
      const permitido = (h) => h.lado === 'ambos' || h.lado === lado;
      conv.herois = conv.herois.filter((x) => permitido(GR.herois.find((h) => h.id === x)));
      const exigeZero = M.id === 'c03' && lado === 'fantasma';
      const ok = conv.amigo && conv.herois.length === 3 && (!exigeZero || conv.herois.includes('zero'));
      const tabs = GR.tabuleiros || {};
      main.innerHTML = `<p class="mini"><a href="#/guerra">← Guerra do Renegado</a></p><h1>Convidar amigo</h1>
      <section class="painel"><h2>Modo</h2><div class="dl-opcoes">
        <button type="button" class="dl-opcao" data-modo="coop" aria-pressed="${conv.modo === 'coop'}"><b>🛡 Cooperativo</b><span>Vocês dois dividem os 3 heróis contra o Mestre do jogo. O turno passa quando os dois tocam em Pronto.</span></button>
        <button type="button" class="dl-opcao" data-modo="pvp" aria-pressed="${conv.modo === 'pvp'}"><b>⚔ PvP · Heróis × Mestre</b><span>Um comanda os 3 heróis; o outro comanda o Mestre: move os monstros e chefes e escolhe quem atacar. Vale ranking.</span></button></div>
        ${conv.modo === 'pvp' ? `<div class="dl-opcoes gr-on-papel">
          <button type="button" class="dl-opcao" data-hd="0" aria-pressed="${conv.herois_de === 0}"><b>Eu comando os heróis</b><span>Seu amigo comanda o Mestre.</span></button>
          <button type="button" class="dl-opcao" data-hd="1" aria-pressed="${conv.herois_de === 1}"><b>Eu comando o Mestre</b><span>Seu amigo comanda os heróis que você escolher abaixo.</span></button></div>` : ''}</section>
      <section class="painel"><h2>Amigo</h2>${amigos.length ? `<div class="gr-on-amigos">${amigos.map((a) => `<button type="button" class="gr-on-amigo" data-amigo="${a.id}" aria-pressed="${conv.amigo === a.id}">${nomeHTML(a)}<small>ID ${esc(a.idc || '')}</small></button>`).join('')}</div>`
        : '<p>Você ainda não tem amigos adicionados. <a href="#/amigos">Adicionar amigos</a></p>'}</section>
      <section class="painel"><h2>Missão</h2><div class="gr-on-missoes">${GR.missoes.map((m) => `<button type="button" class="gr-on-missao" data-missao="${m.id}" aria-pressed="${conv.missao === m.id}"><small>${esc((tabs[m.tabuleiro || 'vanires'] || {}).nome || '')}</small><b>${m.n}. ${esc(m.titulo)}</b></button>`).join('')}</div>
        <p class="mini">${esc(M.objetivo)} · Limite de ${M.limite} rodadas.</p>
        ${M.escolheLado ? `<div class="dl-opcoes"><button type="button" class="dl-opcao" data-lado="reino" aria-pressed="${lado === 'reino'}"><b>Reino de Vanires</b></button><button type="button" class="dl-opcao" data-lado="fantasma" aria-pressed="${lado === 'fantasma'}"><b>Clã Fantasma de Zero</b></button></div>` : ''}</section>
      <section class="painel"><h2>Heróis (escolha 3) <small>${conv.herois.length}/3</small></h2>
        ${conv.modo === 'coop' ? '<p class="mini">Toque no selo de um herói escolhido para trocar quem o comanda (você ou seu amigo).</p>' : ''}
        <div class="gr-herois">${GR.herois.filter(permitido).map((h) => { const i = conv.herois.indexOf(h.id); const on = i >= 0; return `
          <button type="button" class="gr-heroi-op ${on ? 'on' : ''}" data-heroi="${h.id}" aria-pressed="${on}">
            <span class="gr-retrato" style="background-image:url(${esc(thumb(h.carta))})"></span><b>${esc(h.nome)}</b><span>${esc(GR.classes[h.classe].nome)}</span>
            ${on && conv.modo === 'coop' ? `<em class="gr-dono-sel" data-dono="${i}">${conv.donos[i] === 0 ? 'Você' : 'Amigo'} ⇄</em>` : ''}</button>`; }).join('')}</div>
        ${exigeZero && !conv.herois.includes('zero') ? '<p class="dl-erros">Para permitir o Ritual, Zero precisa estar no grupo.</p>' : ''}</section>
      <section class="painel"><h2>Deck do grupo</h2><div class="dl-decks">${DB.D.decks.filter((d) => !d.avulsa).map((d) => `<button type="button" class="dl-deck" data-deck="${d.id}" aria-pressed="${conv.deckId === d.id}"><img src="${esc(d.caixa.img)}" alt="" loading="lazy"><b>${esc(d.nome)}</b></button>`).join('')}</div></section>
      ${conv.modo === 'coop' ? `<section class="painel"><h2>Estilo do Mestre</h2><div class="dl-opcoes">${Object.entries(GR.estilos).map(([k, e]) => `<button type="button" class="dl-opcao" data-estilo="${k}" aria-pressed="${conv.estilo === k}"><b>${esc(e.nome)}</b><span>${esc(e.desc)}</span></button>`).join('')}</div></section>` : ''}
      <p><button type="button" class="btn dl-grande" id="grEnviar" ${ok ? '' : 'disabled'}>📨 Enviar convite</button></p>
      <p class="mini">O convite chega no chat privado do seu amigo e vale por 10 minutos.</p>`;
      $$('[data-modo]', main).forEach((b) => b.addEventListener('click', () => { conv.modo = b.dataset.modo; desenhar(); }));
      $$('[data-hd]', main).forEach((b) => b.addEventListener('click', () => { conv.herois_de = +b.dataset.hd; desenhar(); }));
      $$('[data-amigo]', main).forEach((b) => b.addEventListener('click', () => { conv.amigo = b.dataset.amigo; desenhar(); }));
      $$('[data-missao]', main).forEach((b) => b.addEventListener('click', () => { conv.missao = b.dataset.missao; desenhar(); }));
      $$('[data-lado]', main).forEach((b) => b.addEventListener('click', () => { conv.lado = b.dataset.lado; desenhar(); }));
      $$('[data-dono]', main).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const i = +b.dataset.dono; conv.donos[i] = 1 - conv.donos[i]; desenhar(); }));
      $$('[data-heroi]', main).forEach((b) => b.addEventListener('click', () => { const h = b.dataset.heroi; if (conv.herois.includes(h)) conv.herois = conv.herois.filter((x) => x !== h); else if (conv.herois.length < 3) conv.herois.push(h); desenhar(); }));
      $$('[data-deck]', main).forEach((b) => b.addEventListener('click', () => { conv.deckId = b.dataset.deck; desenhar(); }));
      $$('[data-estilo]', main).forEach((b) => b.addEventListener('click', () => { conv.estilo = b.dataset.estilo; desenhar(); }));
      const env = $('#grEnviar', main);
      env.addEventListener('click', async () => {
        env.disabled = true;
        const donos = conv.donos.includes(0) && conv.donos.includes(1) ? conv.donos : [0, 1, 0];
        try {
          await rpc('guerra_convidar', { p_amigo: conv.amigo, p_modo: conv.modo, p_cfg: {
            missao: M.id, lado, herois: conv.herois, donos, deckId: conv.deckId, estilo: conv.modo === 'pvp' ? 'neutro' : conv.estilo, herois_de: String(conv.herois_de) } });
          aviso('Convite enviado! Assim que seu amigo aceitar, a partida começa.');
          location.hash = '#/guerra';
        } catch (e) { aviso(e.message, 'erro'); env.disabled = false; }
      });
    };
    desenhar();
  });

  // ====================================================================== RANK PvP
  U.rota(/^\/guerra\/rank$/, async (main) => {
    main.innerHTML = '<p class="on-carregando">Carregando…</p>';
    let lista = [];
    try { await O.cliente(); lista = await rpc('ranking_guerra'); } catch (e) { main.innerHTML = `<p class="vazio">${esc(e.message || 'Sem conexão.')}</p>`; return; }
    main.innerHTML = `<p class="mini"><a href="#/guerra">← Guerra do Renegado</a></p><h1>🏆 Rank PvP da Guerra</h1>
      <p>Só as partidas PvP (Heróis × Mestre) contam. Cada vitória vale pontos conforme a força do adversário; no máximo 3 partidas por dia contra o mesmo jogador valem ranking.</p>
      ${lista.length ? `<table class="tabela gr-rank"><thead><tr><th>#</th><th>Jogador</th><th>Pontos</th><th>V</th><th>D</th><th title="vitórias comandando os heróis / o Mestre">Heróis/Mestre</th><th>Melhor sequência</th></tr></thead><tbody>
        ${lista.map((r) => `<tr><td>${r.posicao <= 3 ? ['🥇', '🥈', '🥉'][r.posicao - 1] : r.posicao}</td><td>${nomeHTML(r)}</td><td><b>${r.pontos}</b></td><td>${r.vitorias}</td><td>${r.derrotas}</td><td>${r.vit_herois}/${r.vit_mestre}</td><td>${r.melhor_sequencia}</td></tr>`).join('')}</tbody></table>`
        : '<p class="vazio">Ninguém jogou PvP da Guerra ainda. Seja o primeiro!</p>'}`;
  });

  // ====================================================================== A PARTIDA
  let P = null; // {sala, quem, eu, outro, visto (último seq aplicado), fila, chat, timer, enviando, fim, relatado}
  const fecharPartida = () => { if (P) { clearInterval(P.timer); P = null; } };
  window.addEventListener('hashchange', () => { if (P && !/^#\/guerra\/online\//.test(location.hash)) { const p = P; fecharPartida(); if (p.sala.status === 'jogando' && !(p.S && p.S.fim)) aviso('Você saiu da tela da partida. Volte pela Guerra do Renegado em até 2 minutos, ou ela conta como desistência.', 'erro'); } });

  U.rota(/^\/guerra\/online\/(\d+)$/, async (main, [id]) => {
    fecharPartida();
    main.innerHTML = '<p class="on-carregando">Entrando na partida…</p>';
    if (!O || !O.CONFIGURADO) { main.innerHTML = '<p class="vazio">Modo online em breve.</p>'; return; }
    try { await O.cliente(); } catch (e) { main.innerHTML = '<p class="vazio">Sem conexão.</p>'; return; }
    if (!logado()) { location.hash = '#/conta?volta=' + encodeURIComponent('/guerra/online/' + id); return; }
    let r;
    try { r = await rpc('guerra_sync', { p_sala: +id, p_desde: 0 }); } catch (e) { main.innerHTML = `<p class="vazio">${esc(e.message)}</p>`; return; }
    if (r.sala.status === 'convite') { main.innerHTML = '<p class="vazio">O convite ainda não foi aceito. <a href="#/guerra">Voltar</a></p>'; return; }
    const cfg = Object.assign({}, r.sala.cfg, { herois_de: +r.sala.cfg.herois_de || 0 });
    const S = GM.criarOnline(cfg);
    P = { sala: r.sala, quem: r.quem, eu: r.eu, outro: r.outro, visto: 0, chat: [], timer: 0, S, semSinal: 0, relatado: false, recebidoFim: null, naoLidas: 0 };
    // recupera a partida aplicando tudo que já aconteceu, sem animar
    aplicarLista(r.acoes, true);
    S.fx = [];
    window.GuerraUI.abrirOnline(main, S);
    window.GuerraUI.faixa(cfg.modo === 'pvp' ? 'PvP · Heróis × Mestre' : 'Cooperativo', `${(P.outro || {}).nome || ''} · ${nomeMissao(cfg.missao)}`, 'abre');
    if (r.sala.status === 'fim') { P.recebidoFim = r.sala.resultado; if (!S.fim) S.fim = { venceu: (r.sala.resultado || {}).lado === 'herois', motivo: 'Partida encerrada.', rodada: S.rodada }; window.GuerraUI.render(); mostrarResultado(); return; }
    P.timer = setInterval(sync, 1200);
  });

  function aplicarLista(acoes, silencioso) {
    const S = P.S; let mudou = false;
    (acoes || []).forEach((a) => {
      if (a.seq <= P.visto) return;
      P.visto = a.seq;
      if (a.tipo === 'chat') { P.chat.push(a); if (!silencioso && a.quem !== P.quem) { P.naoLidas++; } mudou = true; return; }
      if (GM.aplicarOnline(S, a.acao, a.quem)) mudou = true;
    });
    return mudou;
  }
  async function sync() {
    if (!P || P.ocupado) return;
    P.ocupado = true;
    try {
      const r = await rpc('guerra_sync', { p_sala: P.sala.id, p_desde: P.visto });
      if (!P) return;
      P.sala = r.sala; P.semSinal = r.outro_sem_sinal || 0;
      await processar(r.acoes);
      if (r.sala.status === 'fim' && P) { P.recebidoFim = r.sala.resultado; clearInterval(P.timer); if (!P.S.fim) { P.S.fim = { venceu: (r.sala.resultado || {}).lado === 'herois', motivo: (r.sala.resultado || {}).motivo || 'Partida encerrada.', rodada: P.S.rodada }; } window.GuerraUI.render(); mostrarResultado(); }
      else atualizarChips();
    } catch (e) { /* oscilação de rede: tenta de novo no próximo ciclo */ }
    finally { if (P) P.ocupado = false; }
  }
  // aplica as ações novas uma de cada vez, com as animações do tabuleiro
  async function processar(acoes) {
    for (const a of acoes || []) {
      if (!P || a.seq <= P.visto) continue;
      const S = P.S;
      const antes = { fase: S.fase, rodada: S.rodada };
      P.visto = a.seq;
      if (a.tipo === 'chat') { P.chat.push(a); if (a.quem !== P.quem && !chatAberto()) P.naoLidas++; desenharChat(); continue; }
      if (GM.aplicarOnline(S, a.acao, a.quem)) {
        if (a.acao.t === 'carta' || a.acao.t === 'pendente') window.GuerraUI.limparSel();
        await window.GuerraUI.aposOnline(antes);
      }
    }
  }
  async function enviar(acao) {
    if (!P || P.S.fim) return;
    if (P.enviando) { aviso('Espere a jogada anterior chegar.'); return; }
    P.enviando = true;
    try { await rpc('guerra_enviar', { p_sala: P.sala.id, p_acao: acao, p_tipo: 'jogo' }); }
    catch (e) { aviso(e.message, 'erro'); }
    finally { if (P) P.enviando = false; }
    await sync();
  }
  // fim da partida no aparelho: conta para o servidor (vale quando os dois aparelhos contam igual)
  async function fimLocal() {
    if (!P || P.relatado || P.recebidoFim) return;
    const S = P.S; if (!S.fim || S.fim.desistencia != null) return;
    P.relatado = true;
    try {
      const r = await rpc('guerra_resultado', { p_sala: P.sala.id, p_lado: S.fim.venceu ? 'herois' : 'mestre', p_assinatura: GM.assinatura(S), p_motivo: S.fim.motivo || '' });
      if (r && r.fim && P) { P.recebidoFim = r.resultado; mostrarResultado(); }
    } catch (e) { if (P) P.relatado = false; }
  }
  function desistir() {
    if (!P) return;
    const pvp = P.S.online.modo === 'pvp';
    U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Desistir"><h2>Desistir da partida?</h2>
      <p>${pvp ? `Se desistir, ${esc((P.outro || {}).nome || 'seu adversário')} vence e você perde pontos no ranking.` : 'Se desistir, a missão acaba para vocês dois.'} Quem desiste não ganha XP.</p>
      <p class="dl-acoes"><button type="button" class="btn" id="grDesSim">Desistir</button><button type="button" class="btn sec" id="grDesNao">Continuar jogando</button></p></div>`);
    $('#grDesNao').addEventListener('click', () => U.fecharModal());
    $('#grDesSim').addEventListener('click', async () => {
      U.fecharModal();
      try { const r = await rpc('guerra_abandonar', { p_sala: P.sala.id }); if (P) P.recebidoFim = r.resultado; } catch (e) { aviso(e.message, 'erro'); }
      await sync();
    });
  }
  async function reivindicar() {
    try { const r = await rpc('guerra_reivindicar', { p_sala: P.sala.id }); if (P) P.recebidoFim = r.resultado; await sync(); } catch (e) { aviso(e.message, 'erro'); }
  }
  function mostrarResultado() {
    if (!P) return;
    const S = P.S, R = P.recebidoFim || {}, pvp = S.online.modo === 'pvp';
    const souH = GM.papel(S, P.quem).herois;
    const venci = pvp ? (R.lado ? (R.lado === 'herois') === souH : (S.fim && S.fim.venceu) === souH) : (S.fim && S.fim.venceu);
    const desistiu = R.abandonou && R.abandonou === (P.eu || {}).id;
    let pontos = '';
    if (P.recebidoFim) {
      if (R.contestada) pontos = '<p class="mini">Os dois aparelhos não chegaram ao mesmo final: a partida não vale ranking (vale um pouco de XP).</p>';
      else if (pvp && R.conta_ranking) pontos = `<p class="gr-pontos ${venci ? 'mais' : 'menos'}">${venci ? '+' : '−'}${R.delta} pontos no Rank PvP da Guerra</p>`;
      else if (pvp) pontos = '<p class="mini">Esta partida não valeu ranking (muito curta ou limite de 3 partidas por dia contra o mesmo jogador).</p>';
    } else pontos = '<p class="mini">Conferindo o resultado com o outro aparelho…</p>';
    const xp = !P.recebidoFim ? '' : desistiu ? '<p class="mini">Quem desiste não ganha XP.</p>'
      : (R.segundos || 0) < 120 ? '<p class="mini">Partida curta demais para valer XP.</p>'
      : `<p class="gr-xp">👑 +${R.contestada ? 30 : pvp ? (venci ? 120 : 60) : (R.lado === 'herois' ? 100 : 50)} XP no Passe da Temporada <small>(até 8 partidas online por dia)</small></p>`;
    U.abrirModal(`<div class="modal-caixa gr-resultado ${venci ? 'vit' : 'der'}" role="dialog" aria-modal="true" aria-label="Fim da partida"><button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>${venci ? '🏆 Vitória' : '☠ Derrota'}</h2><p>${esc((S.fim && S.fim.motivo) || R.motivo || '')}</p>
      <p>${pvp ? (souH ? 'Você comandou os heróis' : 'Você comandou o Mestre') : 'Cooperativo'} · com ${nomeHTML(P.outro)} · Rodadas: ${S.fim ? S.fim.rodada : S.rodada}</p>
      ${pontos}${xp}
      <p class="dl-acoes"><a class="btn" href="#/guerra/convidar">Convidar de novo</a><a class="btn sec" href="#/guerra">Guerra do Renegado</a>${pvp ? '<a class="btn sec" href="#/guerra/rank">Rank PvP</a>' : ''}</p></div>`);
    if (!P.recebidoFim) setTimeout(() => { if (P && P.recebidoFim && !$('#modal').hidden) mostrarResultado(); }, 2500);
  }

  // ---- chips do topo (quem é quem, conexão) e chat
  function chipsTopo() {
    if (!P) return '';
    const S = P.S, pvp = S.online.modo === 'pvp';
    const papel = pvp ? (GM.papel(S, P.quem).herois ? '🛡 Você: Heróis' : '💀 Você: Mestre') : '🛡 Cooperativo';
    const sinal = P.semSinal > 25 ? `<span class="chip aviso">${esc((P.outro || {}).nome || '')} sem sinal há ${P.semSinal}s</span>` : '';
    const reiv = P.semSinal > 120 ? '<button type="button" class="btn mini-btn" id="grReiv">Encerrar (o outro caiu)</button>' : '';
    return `<span class="chip">${papel}</span><span class="chip gr-chip-outro">vs ${nomeHTML(P.outro)}</span>${sinal}${reiv}
      <button type="button" class="btn mini-btn gr-chat-bt" id="grChatBt">💬 Chat${P.naoLidas ? ` <b class="so-badge">${P.naoLidas}</b>` : ''}</button>`;
  }
  function atualizarChips() {
    const r = $('.gr-rodada'); if (!r || !P) return;
    $$('.gr-chip-outro, #grReiv, #grChatBt', r).forEach((x) => x.remove());
    $$('.chip', r).forEach((x) => { if (/Você:|Cooperativo|sem sinal/.test(x.textContent)) x.remove(); });
    r.insertAdjacentHTML('beforeend', chipsTopo());
    ligarChips();
  }
  function ligarChips() {
    const b = $('#grChatBt'); if (b) b.onclick = () => abrirChat();
    const rv = $('#grReiv'); if (rv) rv.onclick = reivindicar;
  }
  const chatAberto = () => !!$('#grChat');
  function abrirChat() {
    if (!P) return;
    if (chatAberto()) { $('#grChat').remove(); return; }
    const d = document.createElement('div'); d.id = 'grChat'; d.className = 'gr-chat';
    d.innerHTML = `<div class="gr-chat-topo"><b>💬 Chat da partida</b><button type="button" class="link" id="grChatX" aria-label="Fechar">×</button></div>
      <ol class="gr-chat-l" id="grChatL"></ol>
      <form class="gr-chat-f" id="grChatF"><input id="grChatI" maxlength="200" autocomplete="off" placeholder="Mensagem para ${esc((P.outro || {}).nome || '')}"><button class="btn mini-btn" type="submit">Enviar</button></form>
      <div class="gr-chat-rap">${['Boa jogada!', 'Vou atacar o chefe', 'Me cura?', 'Vem pra cá', 'Pronto!', 'GG'].map((t) => `<button type="button" class="link" data-rap="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    ($('#grPalco') || document.body).appendChild(d);
    P.naoLidas = 0; atualizarChips(); desenharChat();
    $('#grChatX').onclick = () => d.remove();
    const mandar = async (txt) => {
      txt = String(txt || '').trim(); if (!txt || !P) return;
      try { await rpc('guerra_enviar', { p_sala: P.sala.id, p_acao: { texto: txt }, p_tipo: 'chat' }); await sync(); } catch (e) { aviso(e.message, 'erro'); }
    };
    $('#grChatF').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#grChatI'); const t = i.value; i.value = ''; mandar(t); });
    $$('[data-rap]', d).forEach((b) => b.addEventListener('click', () => mandar(b.dataset.rap)));
    $('#grChatI').focus();
  }
  function desenharChat() {
    const l = $('#grChatL');
    if (!l) { atualizarChips(); return; }
    P.naoLidas = 0;
    l.innerHTML = P.chat.slice(-60).map((m) => `<li class="${m.quem === P.quem ? 'eu' : ''}"><b>${m.quem === P.quem ? 'Você' : nomeHTML(P.outro)}</b> ${esc(m.acao.texto || '')}</li>`).join('') || '<li class="mini">Nenhuma mensagem ainda.</li>';
    l.scrollTop = l.scrollHeight;
  }

  window.GuerraOnline = {
    lobby,
    ativo: () => !!P,
    quem: () => (P ? P.quem : 0),
    nomeOutro: () => ((P && P.outro && P.outro.nome) || 'Amigo'),
    ocupado: () => !!(P && P.enviando),
    enviar, desistir, fimLocal, mostrarResultado,
    chipsTopo: () => { setTimeout(ligarChips, 0); return chipsTopo(); },
  };
})();
