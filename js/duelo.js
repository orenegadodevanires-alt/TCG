/* Interface do Duelo: menu (Iniciar Partida / Tutorial), montador de deck, mesa de jogo, pontuação. */
(function () {
  'use strict';
  const M = window.DueloMotor, U = window.U, DB = window.DB;
  if (!M || !U) return;
  const { esc, $, $$ } = U;
  const G = M.G;
  const KEY_PLACAR = 'databook-tcg-duelo-v1', KEY_DECK = 'databook-tcg-duelo-deck-v1', KEY_CFG = 'databook-tcg-duelo-cfg-v1', KEY_TUT = 'databook-tcg-duelo-tutorial-v1';
  const ler = (k, d) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const DIF = {
    facil: { nome: 'Fácil', desc: 'A IA monta o deck com as cartas mais fracas de cada tipo, sem UR nem UL, e às vezes erra jogadas.', pontos: 100 },
    normal: { nome: 'Normal', desc: 'A IA escolhe cartas de força média (sem UL), lê o seu deck e joga com atenção.', pontos: 250 },
    expert: { nome: 'Expert', desc: 'A IA usa qualquer carta, monta um deck para enfrentar o seu, simula o turno inteiro antes de jogar e prepara armadilhas.', pontos: 500 },
  };
  const MULT_MODO = { classico: 1, rapido: 0.8, epico: 1.4, arena: 1.2 };
  const TIPO_NOME = { unidade: 'Personagem', tecnica: 'Técnica', equipamento: 'Item', campo: 'Campo', suporte: 'Suporte contínuo', armadilha: 'Armadilha / Reação' };
  const FASE_NOME = { compra: 'Compra', preparacao: 'Preparação', batalha: 'Batalha', encerramento: 'Encerramento', fim: 'Fim de jogo' };
  const FASE_DICA = {
    preparacao: 'Invoque 1 personagem, use técnicas, equipe itens, ative um Campo e posicione armadilhas. Depois avance para a Batalha.',
    batalha: 'Toque num personagem seu que esteja pronto e escolha o alvo. P ≥ R destrói. Sem personagens inimigos, o ataque é direto nos PE.',
  };

  let cfg = Object.assign({ modo: 'classico', dif: 'normal', origem: 'pronto', deckId: 'zero', velocidade: 650 }, ler(KEY_CFG, {}));
  const salvarCfg = () => gravar(KEY_CFG, cfg);
  let meuDeck = ler(KEY_DECK, []);
  const salvarDeck = () => gravar(KEY_DECK, meuDeck);
  let placar = Object.assign({ pontos: 0, partidas: [], recorde: 0, porDif: {} }, ler(KEY_PLACAR, {}));
  const salvarPlacar = () => gravar(KEY_PLACAR, placar);

  const carta = (id) => DB.carta[id] || {};
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const nome = (id) => U.tituloCarta(carta(id));
  const deckDaConfig = () => (cfg.origem === 'meu' ? meuDeck.slice() : M.deckPronto(cfg.deckId, cfg.modo));

  // ======================================================================= MENU
  U.rota(/^\/duelo$/, (main) => {
    const ult = placar.partidas.slice(-8).reverse();
    const pd = (d) => placar.porDif[d] || { v: 0, d: 0 };
    main.innerHTML = `
    <section class="dl-heroi" style="background-image:linear-gradient(90deg,rgba(10,7,4,.92),rgba(10,7,4,.55)),url(assets/arenas/arena-1.webp)">
      <div>
        <p class="mini">Jogo digital do Databook</p>
        <h1>Duelo — Confronto dos Clãs</h1>
        <p>Enfrente uma IA que monta o próprio deck para jogar contra o seu. Escolha um deck pronto ou monte o seu, seguindo as regras de cada modo.</p>
        <div class="dl-botoes-grandes">
          <a class="btn dl-grande" href="#/duelo/novo">⚔ Iniciar Partida</a>
          <a class="btn sec dl-grande" href="#/duelo/tutorial">📜 Tutorial</a>
        </div>
      </div>
      <div class="dl-placar-mini">
        <div class="numero"><b>${placar.pontos}</b><span>pontos</span></div>
        <div class="numero"><b>${placar.recorde}</b><span>recorde</span></div>
        ${['facil', 'normal', 'expert'].map((d) => `<div class="numero"><b>${pd(d).v}<small>/${pd(d).v + pd(d).d}</small></b><span>vitórias ${DIF[d].nome}</span></div>`).join('')}
      </div>
    </section>
    <div class="grade dl-grade2">
      <section class="painel"><h2>Últimas partidas</h2>
        ${ult.length ? `<table class="tabela"><thead><tr><th>Data</th><th>Modo</th><th>IA</th><th>Deck</th><th>Resultado</th><th>Pontos</th></tr></thead><tbody>
        ${ult.map((p) => `<tr><td>${esc(p.data)}</td><td>${esc(G.modos[p.modo]?.nome || p.modo)}</td><td>${esc(DIF[p.dif]?.nome || p.dif)}</td><td>${esc(p.deck)}</td><td>${p.venceu ? '<span class="chip ok">Vitória</span>' : '<span class="chip erro">Derrota</span>'}</td><td>${p.pontos}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nenhuma partida ainda. Comece pelo Tutorial se for a primeira vez.</p>'}
        ${placar.partidas.length ? '<p><button class="btn sec" id="zerarPlacar" type="button">Zerar pontuação</button></p>' : ''}
      </section>
      <section class="painel"><h2>Como a pontuação funciona</h2>
        <ul>
          <li>Vitória: ${DIF.facil.pontos} (Fácil), ${DIF.normal.pontos} (Normal) ou ${DIF.expert.pontos} (Expert), multiplicado pelo modo (Rápido ×0,8, Arena ×1,2, Épico ×1,4).</li>
          <li>Bônus: +10 por PE que sobrou, +5 por personagem inimigo destruído e bônus de rapidez se vencer em poucos turnos.</li>
          <li>Derrota: 15 pontos de participação, +2 por dano causado e +3 por personagem destruído.</li>
        </ul>
        <p class="mini">A pontuação fica salva só neste navegador.</p>
        <p class="mini">Os efeitos das cartas no jogo digital são uma interpretação automática do texto impresso.</p>
      </section>
    </div>`;
    const z = $('#zerarPlacar', main);
    z && z.addEventListener('click', () => { if (confirm('Apagar toda a pontuação e o histórico deste navegador?')) { placar = { pontos: 0, partidas: [], recorde: 0, porDif: {} }; salvarPlacar(); U.navegar(); } });
  });

  // ======================================================================= CONFIGURAÇÃO DA PARTIDA
  U.rota(/^\/duelo\/novo$/, () => { location.replace('#/pvp'); });
  U.rota(/^\/duelo-antigo\/novo$/, (main) => {
    const desenhar = () => {
      const deck = deckDaConfig();
      const erros = M.validarDeck(deck, cfg.modo);
      const nUn = deck.filter((id) => G.cartas[id] && G.cartas[id].tipo === 'unidade').length;
      main.innerHTML = `
      <p class="mini"><a href="#/duelo">← Arena de Duelos</a></p>
      <h1>Iniciar Partida</h1>
      <section class="painel"><h2>1. Modo de jogo</h2><div class="dl-opcoes">
        ${Object.entries(G.modos).map(([k, m]) => `<button type="button" class="dl-opcao" data-modo="${k}" aria-pressed="${cfg.modo === k}"><b>${esc(m.nome)}</b><span>${esc(m.descricao)}</span></button>`).join('')}
      </div></section>
      <section class="painel"><h2>2. Dificuldade da IA</h2><div class="dl-opcoes">
        ${Object.entries(DIF).map(([k, d]) => `<button type="button" class="dl-opcao" data-dif="${k}" aria-pressed="${cfg.dif === k}"><b>${d.nome}</b><span>${esc(d.desc)}</span></button>`).join('')}
      </div></section>
      <section class="painel"><h2>3. Seu deck</h2>
        <div class="chips" role="tablist">
          <button type="button" class="btn ${cfg.origem === 'pronto' ? '' : 'sec'}" data-origem="pronto">Deck pronto</button>
          <button type="button" class="btn ${cfg.origem === 'meu' ? '' : 'sec'}" data-origem="meu">Meu deck (${meuDeck.length} cartas)</button>
          <a class="btn sec" href="#/duelo/montar">✎ Montar / editar meu deck</a>
        </div>
        ${cfg.origem === 'pronto' ? `<div class="dl-decks">${DB.D.decks.filter((d) => !d.avulsa).map((d) => `<button type="button" class="dl-deck" data-deck="${d.id}" aria-pressed="${cfg.deckId === d.id}">
            <img src="${esc((d.caixa && d.caixa.img) || 'assets/caixas/' + d.id + '.webp')}" alt="" loading="lazy"><b>${esc(d.nome)}</b></button>`).join('')}</div>
          <p class="mini">Deck pronto em versão de duelo: as cartas jogáveis do deck oficial, com cópias extras dos personagens do próprio deck (até 12 personagens, máximo de 3 cópias) no lugar das cartas mais fracas, ajustado ao tamanho do modo.</p>` : ''}
        <p>${deck.length} cartas · ${nUn} personagens ${erros.length ? '' : '<span class="chip ok">deck válido</span>'}</p>
        ${erros.length ? `<ul class="dl-erros">${erros.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      </section>
      <p><button type="button" class="btn dl-grande" id="comecar" ${erros.length ? 'disabled' : ''}>⚔ Começar duelo</button></p>`;
      $$('[data-modo]', main).forEach((b) => b.addEventListener('click', () => { cfg.modo = b.dataset.modo; salvarCfg(); desenhar(); }));
      $$('[data-dif]', main).forEach((b) => b.addEventListener('click', () => { cfg.dif = b.dataset.dif; salvarCfg(); desenhar(); }));
      $$('[data-origem]', main).forEach((b) => b.addEventListener('click', () => { cfg.origem = b.dataset.origem; salvarCfg(); desenhar(); }));
      $$('[data-deck]', main).forEach((b) => b.addEventListener('click', () => { cfg.deckId = b.dataset.deck; salvarCfg(); desenhar(); }));
      $('#comecar', main).addEventListener('click', () => { novaPartida(); location.hash = '#/duelo/jogo'; });
    };
    desenhar();
  });

  // ======================================================================= MONTADOR
  U.rota(/^\/duelo\/montar$/, (main) => {
    meuDeck = ler(KEY_DECK, []);   // relê: o PvP pode ter copiado o deck recomendado para cá
    const f = { q: '', tipo: '', cla: '', rar: '' };
    const ids = M.jogaveis().sort((a, b) => (carta(a).ordem || 0) - (carta(b).ordem || 0));
    const desenhar = () => {
      const lista = ids.filter((id) => {
        const c = carta(id), gc = G.cartas[id];
        if (f.tipo && gc.tipo !== f.tipo) return false;
        if (f.cla && c.cla !== f.cla) return false;
        if (f.rar && c.raridade !== f.rar) return false;
        if (f.q && !U.norm(nome(id) + ' ' + (c.codigo || '') + ' ' + (c.efeito || '')).includes(U.norm(f.q))) return false;
        return true;
      });
      const erros = M.validarDeck(meuDeck, cfg.modo);
      const cont = {}; meuDeck.forEach((id) => { cont[id] = (cont[id] || 0) + 1; });
      const porTipo = {}; Object.keys(cont).forEach((id) => { const t = G.cartas[id] ? G.cartas[id].tipo : 'x'; (porTipo[t] = porTipo[t] || []).push(id); });
      const Mo = G.modos[cfg.modo];
      main.innerHTML = `
      <p class="mini"><a href="#/pvp">← Voltar para Jogar online</a></p>
      <h1>Montar deck</h1>
      <p>Modo <b>${esc(Mo.nome)}</b>: ${Mo.deck_min === Mo.deck_max ? 'exatamente ' + Mo.deck_min : Mo.deck_min + ' a ' + Mo.deck_max} cartas · até 3 cópias por carta · cartas UL/Únicas só 1 cópia.</p>
      <div class="dl-montador">
        <div>
          <div class="filtros dl-filtros">
            <input type="search" id="mq" placeholder="Buscar carta…" value="${esc(f.q)}">
            <select id="mt"><option value="">Todos os tipos</option>${Object.entries(TIPO_NOME).map(([k, v]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
            <select id="mc"><option value="">Todos os clãs</option>${DB.D.clas.map((c) => `<option value="${c.id}" ${f.cla === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
            <select id="mr"><option value="">Todas as raridades</option>${['C', 'R', 'SR', 'UR', 'UL'].map((r) => `<option ${f.rar === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
          </div>
          <p class="mini">${lista.length} cartas jogáveis. Toque na imagem para ver o efeito no jogo.</p>
          <div class="dl-pool">${lista.map((id) => { const gc = G.cartas[id]; const n = cont[id] || 0; const max = M.maxCopias(id); return `
            <div class="dl-pool-item ${n ? 'tem' : ''}">
              <button type="button" class="dl-pool-img" data-info="${id}" aria-label="Ver ${esc(nome(id))}"><img src="${esc(thumb(id))}" alt="" loading="lazy">${n ? `<span class="dl-qtd">${n}</span>` : ''}</button>
              <div class="dl-pool-txt"><b>${esc(nome(id))}</b><span>${TIPO_NOME[gc.tipo]} · custo ${gc.custo}${gc.tipo === 'unidade' ? ` · P${gc.P}/R${gc.R}` : ''}</span></div>
              <div class="dl-pool-bt"><button type="button" class="btn sec" data-menos="${id}" ${n ? '' : 'disabled'} aria-label="Remover">−</button><button type="button" class="btn" data-mais="${id}" ${n >= max ? 'disabled' : ''} aria-label="Adicionar">+</button></div>
            </div>`; }).join('')}</div>
        </div>
        <aside class="painel dl-meudeck">
          <h2>Meu deck <small>${meuDeck.length}/${Mo.deck_max}</small></h2>
          ${erros.length ? `<ul class="dl-erros">${erros.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '<p><span class="chip ok">Deck válido para o modo ' + esc(Mo.nome) + '</span></p>'}
          ${Object.entries(porTipo).map(([t, l]) => `<h3>${TIPO_NOME[t] || t} (${l.reduce((a, id) => a + cont[id], 0)})</h3><ul class="dl-lista">${l.map((id) => `<li><span>${cont[id]}×</span> ${esc(nome(id))} <button type="button" class="link" data-menos="${id}" aria-label="Remover uma cópia">−</button></li>`).join('')}</ul>`).join('') || '<p class="muted">Vazio. Adicione cartas pelo botão +.</p>'}
          <p class="dl-acoes">
            <select id="basePronto"><option value="">Começar de um deck pronto…</option>${DB.D.decks.filter((d) => !d.avulsa).map((d) => `<option value="${d.id}">${esc(d.nome)}</option>`).join('')}</select>
            <button type="button" class="btn sec" id="limpar">Limpar</button>
            <a class="btn" href="#/pvp" id="usar">Usar este deck</a>
          </p>
        </aside>
      </div>`;
      const ref = (id, fn) => { const el = $(id, main); el && el.addEventListener('input', fn); };
      ref('#mq', (e) => { f.q = e.target.value; desenharMantendoFoco('#mq'); });
      ['#mt', '#mc', '#mr'].forEach((s, i) => ref(s, (e) => { f[['tipo', 'cla', 'rar'][i]] = e.target.value; desenhar(); }));
      $$('[data-mais]', main).forEach((b) => b.addEventListener('click', () => { meuDeck.push(b.dataset.mais); salvarDeck(); desenhar(); }));
      $$('[data-menos]', main).forEach((b) => b.addEventListener('click', () => { const i = meuDeck.lastIndexOf(b.dataset.menos); if (i >= 0) meuDeck.splice(i, 1); salvarDeck(); desenhar(); }));
      $$('[data-info]', main).forEach((b) => b.addEventListener('click', () => mostrarCarta(b.dataset.info)));
      $('#limpar', main).addEventListener('click', () => { if (!meuDeck.length || confirm('Esvaziar o deck?')) { meuDeck = []; salvarDeck(); desenhar(); } });
      $('#basePronto', main).addEventListener('change', (e) => { if (e.target.value) { meuDeck = M.deckPronto(e.target.value, cfg.modo); salvarDeck(); desenhar(); } });
      $('#usar', main).addEventListener('click', () => { cfg.origem = 'meu'; salvarCfg(); });
    };
    const desenharMantendoFoco = (sel) => { const pos = $(sel, main).selectionStart; desenhar(); const el = $(sel, main); el.focus(); el.setSelectionRange(pos, pos); };
    desenhar();
  });

  // Durante a partida, a carta abre numa ficha compacta (embaixo no celular, à direita no computador) que NÃO cobre
  // o campo: dá para ler os atributos e olhar a mesa ao mesmo tempo. Tocar em outra carta troca a ficha na hora.
  function fecharFicha() { const f = document.getElementById('dlFicha'); if (f) f.remove(); }
  window.addEventListener('hashchange', fecharFicha);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('dlFicha')) { e.preventDefault(); fecharFicha(); } });
  function mostrarFicha(id, extra) {
    const gc = G.cartas[id], c = carta(id);
    let f = document.getElementById('dlFicha');
    if (!f) {
      f = Object.assign(document.createElement('aside'), { id: 'dlFicha', className: 'dl-ficha' });
      f.setAttribute('aria-live', 'polite');
      f.addEventListener('click', (e) => { if (e.target.closest('.dl-ficha-fechar')) fecharFicha(); });
      document.body.append(f);
    }
    f.setAttribute('aria-label', nome(id));
    f.innerHTML = `<button type="button" class="dl-ficha-fechar" aria-label="Fechar">×</button>
      <div class="dl-ficha-topo"><img src="${esc(thumb(id))}" alt=""><div>
        <h3>${esc(nome(id))}</h3>
        <p class="chips"><span class="chip ouro">${TIPO_NOME[gc.tipo]}</span>${c.raridade ? `<span class="chip">${esc(c.raridade)}</span>` : ''}<span class="chip">Custo ${gc.custo}${gc.sacrificio ? ' + sacrifício' : ''}</span>${gc.tipo === 'unidade' ? `<span class="chip">P${gc.P}/R${gc.R}</span>` : ''}</p>
      </div></div>
      ${extra || ''}
      <p class="dl-ficha-regra"><b>No jogo:</b> ${esc(gc.regra)}</p>
      ${c.efeito && c.efeito !== gc.regra ? `<p class="mini"><b>Texto impresso:</b> ${esc(c.efeito)}</p>` : ''}`;
    f.scrollTop = 0;
  }

  function mostrarCarta(id, extra) {
    if (J && document.getElementById('mesa')) { mostrarFicha(id, extra); return; }
    const gc = G.cartas[id], c = carta(id);
    U.abrirModal(`<div class="modal-caixa dl-modal" role="dialog" aria-modal="true" aria-label="${esc(nome(id))}">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <div class="dl-modal-grade"><div id="dlViva"></div><div>
        <h2>${esc(nome(id))}</h2>
        <p class="chips"><span class="chip">${esc(U.CAT_NOME[c.categoria] || c.categoria)}</span><span class="chip ouro">${TIPO_NOME[gc.tipo]}</span>${c.raridade ? `<span class="chip">${esc(c.raridade)}</span>` : ''}<span class="chip">Custo ${gc.custo}${gc.sacrificio ? ' + sacrifício' : ''}</span>${gc.tipo === 'unidade' ? `<span class="chip">P${gc.P}/R${gc.R}</span>` : ''}</p>
        <h3>Texto impresso</h3><p>${esc(c.efeito || '—')}</p>
        <h3>No jogo</h3><p>${esc(gc.regra)}</p>
        ${gc.origem !== 'texto' || (gc.notas || []).length ? `<p class="mini">Interpretação automática, pendente de validação. ${esc((gc.notas || []).join(' '))}</p>` : '<p class="mini">Interpretação automática do texto, pendente de validação.</p>'}
        ${extra || ''}
        <p><a href="#/carta/${id}">Abrir a ficha completa no Databook</a></p>
      </div></div></div>`);
    const slot = $('#dlViva');
    if (slot && window.Card3D) slot.append(window.Card3D.criar(c, { largura: 'min(240px, 62vw)' }));
  }

  // ======================================================================= PARTIDA
  let J = null; // { S, humano:0, dif, modo, deckIA, nomeDeck, alvo, tutorial, ocupado }

  function novaPartida(opts) {
    opts = opts || {};
    const deck = opts.deck || deckDaConfig();
    const ia = opts.deckIA ? { deck: opts.deckIA, cla: M.claPrincipal(opts.deckIA) } : M.montarDeckIA(cfg.modo, cfg.dif, deck);
    const S = M.criarPartida({
      modo: opts.modo || cfg.modo, seed: opts.seed,
      primeiro: opts.primeiro,
      jogadores: [
        { nome: 'Você', deck, ia: null, cla: M.claPrincipal(deck) },
        { nome: 'IA ' + DIF[cfg.dif].nome, deck: ia.deck, ia: cfg.dif, cla: ia.cla },
      ],
    });
    J = { S, humano: 0, dif: cfg.dif, modo: S.modo, deckIA: ia.deck, nomeDeck: cfg.origem === 'meu' ? 'Meu deck' : (DB.deck[cfg.deckId] || {}).nome, alvo: null, tutorial: opts.tutorial || null, ocupado: false, registrado: false };
    return J;
  }

  U.rota(/^\/duelo\/jogo$/, (main) => {
    if (!J) { location.hash = '#/online'; return; }
    main.innerHTML = '<div class="dl-mesa" id="mesa"></div>';
    document.body.classList.add('dl-jogando');
    render();
    if (J.S.vez !== J.humano && !J.S.fim) turnoIA();
  });
  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#/duelo/jogo') && !location.hash.startsWith('#/pvp/partida')) document.body.classList.remove('dl-jogando');
    if (J && J.remoto && !location.hash.startsWith('#/pvp/partida')) { const r = J.remoto; J = null; r.sair && r.sair(); }
  });

  function lado(p) { return J.S.j[p]; }

  function unidadeHTML(u, p) {
    const S = J.S;
    const id = u.id, gc = u.token ? null : G.cartas[id];
    const pp = M.P(S, u), rr = M.R(S, u), bp = u.token ? u.token.P : gc.P, br = u.token ? u.token.R : gc.R;
    const pronto = p === J.humano && S.vez === J.humano && S.fase === 'batalha' && M.podeAtacar(S, u);
    const marcas = [];
    if (S.turno <= (u.entrou || 0)) marcas.push('<span title="Acabou de entrar: ataca no próximo turno">💤</span>');
    if (u.atordoadoAte != null && u.atordoadoAte >= S.turno) marcas.push('<span title="Atordoado: não pode atacar">⛓</span>');
    if (M.imuneA(S, u)) marcas.push('<span title="Não pode ser alvo de efeitos inimigos">🛡</span>');
    if (M.sagrado(u)) marcas.push('<span title="Personagem Sagrado (Selo do Destino)">✦</span>');
    if ((u.equip || []).length) marcas.push(`<span title="${esc(u.equip.map((e) => nome(e.id)).join(', '))}">⚔${u.equip.length}</span>`);
    const alvo = J.alvo && J.alvo.validos.has(u.uid);
    return `<button type="button" class="dl-carta dl-un ${pronto ? 'pronto' : ''} ${alvo ? 'alvo' : ''}" data-un="${u.uid}" aria-label="${esc(u.token ? u.token.nome : nome(id))}, P ${pp}, R ${rr}">
      ${u.token ? `<div class="dl-ficha"><img src="assets/ui/emblema.webp" alt=""><b>${esc(u.token.nome)}</b></div>` : `<img src="${esc(thumb(id))}" alt="">`}
      <span class="dl-pr"><i class="${pp > bp ? 'mais' : pp < bp ? 'menos' : ''}">P${pp}</i><i class="${rr > br ? 'mais' : rr < br ? 'menos' : ''}">R${rr}</i></span>
      ${marcas.length ? `<span class="dl-marcas">${marcas.join('')}</span>` : ''}
    </button>`;
  }

  function ladoHTML(p) {
    const S = J.S, L = lado(p), eu = p === J.humano;
    const vazio = (t) => `<div class="dl-slot vazio"><span>${t}</span></div>`;
    const sup = L.suporte.map((s, i) => {
      if (!s) return vazio('Suporte');
      if (s.virada && !eu) return `<div class="dl-carta dl-virada" title="Carta virada para baixo"><img src="assets/ui/verso.webp" alt="Carta virada"></div>`;
      return `<button type="button" class="dl-carta ${s.virada ? 'virada-minha' : ''}" data-info="${s.inst.id}"><img src="${esc(thumb(s.inst.id))}" alt="${esc(nome(s.inst.id))}">${s.virada ? '<span class="dl-tag">virada</span>' : ''}</button>`;
    }).join('');
    const zona = L.zona ? `<button type="button" class="dl-carta dl-zona" data-info="${L.zona.id}"><img src="${esc(thumb(L.zona.id))}" alt="${esc(nome(L.zona.id))}"><span class="dl-tag">Campo</span></button>` : vazio('Campo');
    const campo = L.campo.map((u) => (u ? unidadeHTML(u, p) : vazio('Personagem'))).join('');
    const info = `<div class="dl-info ${S.vez === p && !S.fim ? 'davez' : ''}">
      <b>${esc(L.nome)}</b>${L.cla && S.modo === 'arena' ? ` <span class="chip">${esc((DB.cla[L.cla] || {}).nome || L.cla)}</span>` : ''}
      <span class="dl-pe" title="Pontos de Espírito"><i style="width:${Math.max(0, 100 * L.pe / L.peMax)}%"></i><em>${Math.max(0, L.pe)} / ${L.peMax} PE</em></span>
      <span class="dl-en" title="Energia">⚡ ${L.energia}</span>
      <span title="Cartas no deck">🂠 ${L.deck.length}</span>
      <button type="button" class="link" data-cem="${p}" title="Cemitério">☠ ${L.cemiterio.length}</button>
      ${eu ? '' : `<span title="Cartas na mão">✋ ${L.mao.length}</span>`}
      ${L.selo ? `<span class="chip ouro" title="Selo do Destino: vence ao chegar a 3">Selo ${L.selo}/3</span>` : ''}
    </div>`;
    const linhaSup = `<div class="dl-linha dl-suporte">${sup}${zona}</div>`;
    const linhaCampo = `<div class="dl-linha dl-campo">${campo}</div>`;
    return eu ? `<section class="dl-lado eu">${linhaCampo}${linhaSup}${info}</section>` : `<section class="dl-lado op">${info}${linhaSup}${linhaCampo}</section>`;
  }

  function motivoNaoJoga(inst) {
    const S = J.S, L = lado(J.humano), gc = G.cartas[inst.id];
    if (S.fim) return 'A partida terminou.';
    if (S.vez !== J.humano) return 'Espere o seu turno.';
    if (S.pendente) return 'Aguardando a reação do oponente.';
    const k = M.custo(S, L, inst.id);
    if (L.energia < k) return `Energia insuficiente (custa ${k}, você tem ${L.energia}).`;
    const lim = { unidade: 'invocacao', tecnica: 'tecnica', equipamento: 'item', campo: 'campo' }[gc.tipo];
    const limNome = { invocacao: 'uma invocação', tecnica: 'uma técnica', item: 'um item', campo: 'um Campo' };
    if (lim && L.usados[lim]) return `Você já usou ${limNome[lim]} neste turno.`;
    if (gc.tipo === 'tecnica' && !['preparacao', 'batalha'].includes(S.fase)) return 'Técnicas são usadas na Preparação ou na Batalha.';
    if (gc.tipo !== 'tecnica' && S.fase !== 'preparacao') return 'Esta carta só pode ser jogada na fase de Preparação.';
    if (gc.tipo === 'unidade' && !L.campo.includes(null)) return 'Seus 3 espaços de personagem estão ocupados.';
    if (gc.tipo === 'unidade' && gc.sacrificio && L.mao.length < 2) return 'Precisa de outra carta na mão para sacrificar.';
    if (gc.tipo === 'equipamento' && !L.campo.some(Boolean)) return 'Você precisa de um personagem em campo para equipar.';
    if ((gc.tipo === 'armadilha' || gc.tipo === 'suporte') && !L.suporte.includes(null)) return 'Seus 3 espaços de suporte estão ocupados.';
    if (S.M.limite_ritual_runa && /ritual|runa/.test(carta(inst.id).categoria) && L.partida.ritualRuna >= S.M.limite_ritual_runa) return 'No modo Rápido só 1 Ritual ou Runa por partida.';
    if (gc.tipo === 'campo' && S.M.limite_campos && L.partida.campos >= S.M.limite_campos) return 'No Duelo Épico só 2 Campos por partida.';
    if (gc.tipo === 'tecnica') {
      const v = M.alvosValidos(S, J.humano, inst.id);
      if (v.pa.inimigo && !v.inimigos.length) return 'Não há alvo inimigo válido.';
      if (v.pa.aliado && !v.aliados.length) return 'Você precisa de um personagem aliado em campo.';
    }
    return '';
  }

  function render() {
    const mesa = $('#mesa'); if (!mesa || !J) return;
    const S = J.S, eu = lado(J.humano), meuTurno = S.vez === J.humano && !S.fim && !S.pendente;
    const tut = J.tutorial;
    const espera = J.remoto ? (S.pendente ? (S.pendente.minha ? 'Escolha se vai reagir…' : 'Aguardando a reação do oponente…') : 'Turno do oponente…') : 'Turno da IA…';
    const passo = tut ? tut.passos[tut.i] : null;
    if (window.CombateHolo && window.CombateHolo.solta) window.CombateHolo.solta();   // a cena de batalha sobrevive ao redesenho
    mesa.innerHTML = `
      ${tut ? `<div class="dl-tutorial"><b>Tutorial · ${esc(tut.titulo)}</b> <span class="mini">passo ${Math.min(tut.i + 1, tut.passos.length)} de ${tut.passos.length}</span><p>${tut.i < tut.passos.length ? passo.texto : '✔ Lição concluída!'}</p>${tut.i >= tut.passos.length ? `<p>${tut.proxima ? `<a class="btn" href="#/duelo/tutorial/${tut.proxima}">Próxima lição →</a> ` : ''}<a class="btn sec" href="#/duelo/tutorial">Lições</a></p>` : ''}</div>` : ''}
      ${ladoHTML(1 - J.humano)}
      <div class="dl-centro">
        <div class="dl-palco-slot"></div>
        <div class="dl-fases">${['compra', 'preparacao', 'batalha', 'encerramento'].map((f) => `<span class="${S.fase === f ? 'ativa' : ''}">${FASE_NOME[f]}</span>`).join('')}<span class="mini">Turno ${S.turno} · ${esc(S.M.nome)}</span></div>
        <p class="dl-dica">${J.alvo ? esc(J.alvo.msg) : S.fim ? esc(S.fim.motivo) : meuTurno ? esc(FASE_DICA[S.fase] || '') : espera}</p>
        ${J.remoto && J.remoto.extraHTML ? J.remoto.extraHTML() : ''}
        <div class="dl-comandos">
          ${J.alvo ? `${J.alvo.direto ? '<button type="button" class="btn" id="btDireto">⚔ Ataque direto</button>' : ''}<button type="button" class="btn sec" id="btCancelar">Cancelar</button>` : ''}
          ${!J.alvo && meuTurno && S.fase === 'preparacao' ? '<button type="button" class="btn" id="btFase">Ir para a Batalha →</button>' : ''}
          ${!J.alvo && meuTurno ? '<button type="button" class="btn sec" id="btFim">Encerrar turno</button>' : ''}
          ${S.fim ? '<button type="button" class="btn" id="btResultado">Ver resultado</button>' : ''}
          <button type="button" class="link" id="btLog">Histórico</button>
          ${!S.fim && !tut ? '<button type="button" class="link" id="btDesistir">Desistir</button>' : ''}
        </div>
      </div>
      ${ladoHTML(J.humano)}
      <div class="dl-mao" aria-label="Sua mão">${eu.mao.map((inst) => {
        const motivo = motivoNaoJoga(inst); const gc = G.cartas[inst.id];
        const alvoMao = J.alvo && J.alvo.validosMao && J.alvo.validosMao.has(inst.uid);
        return `<button type="button" class="dl-carta dl-mao-c ${motivo ? '' : 'jogavel'} ${alvoMao ? 'alvo' : ''}" data-mao="${inst.uid}" aria-label="${esc(nome(inst.id))}${motivo ? ' (' + esc(motivo) + ')' : ''}">
          <img src="${esc(thumb(inst.id))}" alt=""><span class="dl-custo" title="Custo">${M.custo(S, eu, inst.id)}</span>${gc.tipo === 'unidade' ? `<span class="dl-pr"><i>P${gc.P}</i><i>R${gc.R}</i></span>` : `<span class="dl-tag">${TIPO_NOME[gc.tipo]}</span>`}</button>`;
      }).join('') || '<p class="muted">Sem cartas na mão.</p>'}</div>
      <aside class="dl-log" id="dlLog" hidden><h3>Histórico</h3><ol>${S.log.slice(-60).reverse().map((l) => `<li class="${l.tipo}"><small>T${l.t}</small> ${esc(l.txt)}</li>`).join('')}</ol></aside>`;
    ligarEventos(mesa);
    travaPartida();
    if (window.CombateHolo) window.CombateHolo.depoisDoRender(mesa, J);   // arena + holograma (só aparência, lê o histórico)
    const ult = S.log[S.log.length - 1];
    const toast = $('#dlToast') || Object.assign(document.createElement('div'), { id: 'dlToast', className: 'dl-toast' });
    if (!toast.isConnected) document.body.append(toast);
    if (ult) { toast.textContent = ult.txt; toast.className = 'dl-toast ' + ult.tipo; }
  }

  function ligarEventos(mesa) {
    const S = J.S;
    const on = (sel, fn) => { const el = $(sel, mesa); el && el.addEventListener('click', fn); };
    on('#btFase', () => agir({ t: 'fase' }));
    on('#btFim', () => agir({ t: 'fim' }));
    on('#btCancelar', () => { J.alvo = null; render(); });
    on('#btDireto', () => { const a = J.alvo; J.alvo = null; a.escolher('direto'); });
    on('#btResultado', () => (J.remoto ? J.remoto.resultado() : mostrarResultado()));
    if (J.remoto && J.remoto.ligar) J.remoto.ligar(mesa);
    on('#btLog', () => { const l = $('#dlLog', mesa); l.hidden = !l.hidden; });
    on('#btDesistir', async () => {
      const T = window.TRAVA_PARTIDA;
      const ok = T ? await T.perguntar('Desistir da partida?', 'Conta como derrota.', 'Desistir', 'Continuar jogando') : confirm('Desistir desta partida? Conta como derrota.');
      if (ok) agir({ t: 'desistir' });
    });
    $$('[data-cem]', mesa).forEach((b) => b.addEventListener('click', () => {
      const L = lado(+b.dataset.cem);
      U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Cemitério"><button class="modal-fechar" type="button" aria-label="Fechar">×</button><h2>Cemitério de ${esc(L.nome)}</h2>
        ${L.cemiterio.length ? `<div class="dl-cem">${L.cemiterio.map((c) => `<a href="#/carta/${c.id}" title="${esc(nome(c.id))}"><img src="${esc(thumb(c.id))}" alt="${esc(nome(c.id))}"></a>`).join('')}</div>` : '<p class="muted">Vazio.</p>'}</div>`);
    }));
    $$('[data-info]', mesa).forEach((b) => b.addEventListener('click', () => mostrarCarta(b.dataset.info)));
    $$('[data-un]', mesa).forEach((b) => b.addEventListener('click', () => clicarUnidade(+b.dataset.un)));
    $$('[data-mao]', mesa).forEach((b) => b.addEventListener('click', () => clicarMao(+b.dataset.mao)));
  }

  function clicarUnidade(uid) {
    const S = J.S;
    if (J.alvo) { if (J.alvo.validos.has(uid)) { const a = J.alvo; J.alvo = null; a.escolher(uid); } return; }
    const r = M.acharUnidade(S, uid); if (!r) return;
    const u = r.u;
    const minha = r.p === J.humano;
    const podeAt = minha && S.vez === J.humano && S.fase === 'batalha' && !S.fim && M.podeAtacar(S, u);
    if (podeAt) { iniciarAtaque(u); return; }
    if (u.token) return;
    let motivo = '';
    if (minha && S.vez === J.humano && !S.fim) {
      if (S.fase !== 'batalha') motivo = 'Para atacar, avance para a fase de Batalha.';
      else if (S.turno <= (u.entrou || 0)) motivo = 'Este personagem acabou de entrar e só ataca no próximo turno.';
      else if (u.atordoadoAte != null && u.atordoadoAte >= S.turno) motivo = 'Este personagem está atordoado.';
      else motivo = 'Este personagem já atacou neste turno.';
    }
    mostrarCarta(u.id, `<p class="dl-estado">Agora: P ${M.P(S, u)} / R ${M.R(S, u)}${(u.equip || []).length ? ' · equipado com ' + esc(u.equip.map((e) => nome(e.id)).join(', ')) : ''}</p>${motivo ? `<p class="mini">${esc(motivo)}</p>` : ''}`);
  }

  function iniciarAtaque(u) {
    const S = J.S;
    const inimigos = M.unidades(S, 1 - J.humano);
    const direto = !inimigos.length || M.podeDireto(S, u);
    J.alvo = {
      msg: inimigos.length ? `Escolha o personagem inimigo que ${u.token ? u.token.nome : nome(u.id)} (P ${M.P(S, u)}) vai atacar${direto ? ', ou ataque direto' : ''}.` : 'Sem personagens inimigos: ataque direto nos PE!',
      validos: new Set(inimigos.map((x) => x.uid)), direto,
      escolher: (alvo) => agir({ t: 'atacar', uid: u.uid, alvo }),
    };
    render();
  }

  function clicarMao(uid) {
    const S = J.S, L = lado(J.humano);
    if (J.alvo) { if (J.alvo.validosMao && J.alvo.validosMao.has(uid)) { const a = J.alvo; J.alvo = null; a.escolher(uid); } return; }
    const inst = L.mao.find((x) => x.uid === uid); if (!inst) return;
    const gc = G.cartas[inst.id];
    const motivo = motivoNaoJoga(inst);
    const rotulo = { unidade: 'Invocar', tecnica: 'Usar', equipamento: 'Equipar', campo: 'Ativar Campo', suporte: 'Colocar em jogo', armadilha: 'Posicionar virada' }[gc.tipo];
    mostrarCarta(inst.id, motivo ? `<p class="dl-estado erro">${esc(motivo)}</p>` : `<p><button type="button" class="btn dl-grande" id="btJogar">${rotulo}</button></p>`);
    const b = $('#btJogar'); if (!b) return;
    b.addEventListener('click', () => { fecharFicha(); U.fecharModal(); jogarDaMao(inst); });
  }

  function jogarDaMao(inst) {
    const S = J.S, L = lado(J.humano), gc = G.cartas[inst.id], p = J.humano;
    const n = nome(inst.id);
    if (gc.tipo === 'unidade') {
      const slot = L.campo.indexOf(null);
      if (gc.sacrificio) {
        J.alvo = { msg: `${n} é uma carta UL: escolha 1 carta da sua mão para sacrificar.`, validos: new Set(), validosMao: new Set(L.mao.filter((x) => x.uid !== inst.uid).map((x) => x.uid)), escolher: (s) => agir({ t: 'invocar', uid: inst.uid, slot, sacrificio: s }) };
        return render();
      }
      return agir({ t: 'invocar', uid: inst.uid, slot });
    }
    if (gc.tipo === 'equipamento') {
      J.alvo = { msg: `Escolha o personagem seu que vai receber ${n}.`, validos: new Set(M.unidades(S, p).map((u) => u.uid)), escolher: (alvo) => agir({ t: 'equipar', uid: inst.uid, alvo }) };
      return render();
    }
    if (gc.tipo === 'campo') return agir({ t: 'campo', uid: inst.uid });
    if (gc.tipo === 'armadilha' || gc.tipo === 'suporte') return agir({ t: 'posicionar', uid: inst.uid, slot: L.suporte.indexOf(null) });
    // técnica
    const v = M.alvosValidos(S, p, inst.id);
    const pedirInimigo = (alvoA) => {
      if (!v.pa.inimigo) return agir({ t: 'tecnica', uid: inst.uid, alvoA, alvoI: null });
      J.alvo = { msg: `Escolha o personagem inimigo alvo de ${n}.`, validos: new Set(v.inimigos.map((u) => u.uid)), escolher: (alvoI) => agir({ t: 'tecnica', uid: inst.uid, alvoA, alvoI }) };
      render();
    };
    if (v.pa.aliado) {
      J.alvo = { msg: `Escolha o personagem seu que recebe ${n}.`, validos: new Set(v.aliados.map((u) => u.uid)), escolher: (alvoA) => pedirInimigo(alvoA) };
      return render();
    }
    pedirInimigo(null);
  }

  // escolha de reação (armadilha) — humano por modal, IA pela heurística
  function escolherReacao(S, dono, evento, candidatos, a) {
    if (dono !== J.humano) return Promise.resolve(J.tutorial ? null : M.decidirReacao(S, dono, evento, candidatos, a, J.dif));
    const L = lado(dono), atk = lado(S.vez);
    let desc = '';
    if (evento === 'reacao_ataque') {
      const r = M.acharUnidade(S, a.uid);
      const alvo = a.alvo === 'direto' ? 'você diretamente' : (() => { const d = M.acharUnidade(S, a.alvo); return d ? nome(d.u.id) + ` (R ${M.R(S, d.u)})` : 'um personagem'; })();
      desc = `${r ? (r.u.token ? r.u.token.nome : nome(r.u.id)) + ` (P ${M.P(S, r.u)})` : 'Um personagem'} vai atacar ${alvo}.`;
    } else if (evento === 'reacao_tecnica') {
      const inst = atk.mao.find((x) => x.uid === a.uid); desc = `A IA vai usar ${inst ? nome(inst.id) : 'uma técnica'}${inst ? ': ' + G.cartas[inst.id].regra : ''}.`;
    } else {
      const inst = atk.mao.find((x) => x.uid === a.uid); desc = `A IA vai invocar ${inst ? nome(inst.id) : 'um personagem'}.`;
    }
    return new Promise((resolve) => {
      U.abrirModal(`<div class="modal-caixa dl-reacao" role="dialog" aria-modal="true" aria-label="Reação">
        <h2>Reação!</h2><p>${esc(desc)}</p><p>Você pode ativar uma carta virada:</p>
        <div class="dl-reacao-op">${candidatos.map((i) => { const id = L.suporte[i].inst.id; return `<button type="button" class="dl-reacao-c" data-slot="${i}"><img src="${esc(thumb(id))}" alt=""><b>${esc(nome(id))}</b><span>${esc(G.cartas[id].regra)}</span></button>`; }).join('')}</div>
        <p><button type="button" class="btn sec" id="semReacao">Não ativar</button></p></div>`, () => resolve(null));
      $$('.dl-reacao-c').forEach((b) => b.addEventListener('click', () => { const s = +b.dataset.slot; resolve(s); U.fecharModal(); }));
      $('#semReacao').addEventListener('click', () => U.fecharModal());
    });
  }

  async function agir(a) {
    if (!J || J.ocupado) return;
    if (J.remoto) { // PvP: o servidor é o juiz; a resposta chega por DueloUI.atualizar
      J.ocupado = true; J.alvo = null;
      const r = J.remoto;
      try { await r.enviar(a); } catch (e) { r.aviso && r.aviso(e.message || String(e)); }
      if (J && J.remoto === r) { J.ocupado = false; render(); }
      return;
    }
    J.ocupado = true; J.alvo = null;
    try { await M.executar(J.S, a, escolherReacao); } catch (e) { console.error(e); }
    J.ocupado = false;
    avancarTutorial();
    render();
    if (J.S.fim) { setTimeout(mostrarResultado, 700); return; }
    if (J.S.vez !== J.humano) turnoIA();
  }

  // ======================================================================= PvP ONLINE (mesa remota)
  // V = visão enviada pelo servidor (mão e deck do oponente escondidos); remoto = { enviar(a), resultado(), extraHTML(), ligar(mesa), aviso(msg), sair() }
  function reacaoRemota() {
    const S = J.S, pend = S.pendente;
    if (!J.remoto || !pend || !pend.minha || J.reagindo || S.fim) return;
    J.reagindo = true;
    const L = lado(J.humano), r = J.remoto;
    let escolhido = null;
    const enviar = (slot) => { J.reagindo = false; agir({ t: 'reagir', slot }); };
    U.abrirModal(`<div class="modal-caixa dl-reacao" role="dialog" aria-modal="true" aria-label="Reação">
      <h2>Reação!</h2><p>${esc(pend.desc || '')}</p>${pend.carta && G.cartas[pend.carta] ? `<p class="mini">${esc(nome(pend.carta))}: ${esc(G.cartas[pend.carta].regra)}</p>` : ''}
      <p>Você pode ativar uma carta virada:</p>
      <div class="dl-reacao-op">${pend.candidatos.map((i) => { const s = L.suporte[i]; if (!s) return ''; const id = s.inst.id; return `<button type="button" class="dl-reacao-c" data-slot="${i}"><img src="${esc(thumb(id))}" alt=""><b>${esc(nome(id))}</b><span>${esc(G.cartas[id].regra)}</span></button>`; }).join('')}</div>
      <p><button type="button" class="btn sec" id="semReacao">Não ativar</button></p></div>`, () => { if (J && J.remoto === r) enviar(escolhido); });
    $$('.dl-reacao-c').forEach((b) => b.addEventListener('click', () => { escolhido = +b.dataset.slot; U.fecharModal(); }));
    $('#semReacao').addEventListener('click', () => U.fecharModal());
  }
  window.DueloUI = {
    remoto(main, V, remoto) {
      J = { S: V, humano: V.eu, remoto, alvo: null, ocupado: false, registrado: true, dif: 'normal', modo: V.modo };
      main.innerHTML = '<div class="dl-mesa" id="mesa"></div>';
      document.body.classList.add('dl-jogando');
      render(); reacaoRemota();
    },
    atualizar(V) {
      if (!J || !J.remoto) return;
      J.S = V;
      if (!V.pendente) J.reagindo = false;
      if (!J.ocupado) J.alvo = null;
      render(); reacaoRemota();
    },
    ativo: () => !!(J && J.remoto),
    mostrarCarta,
  };

  function politicaTutorial(S, p) {
    const legais = M.acoesLegais(S, p);
    if (S.fase === 'preparacao') return { t: 'fase' };
    const at = legais.find((x) => x.t === 'atacar' && x.alvo !== 'direto') || (J.tutorial && J.tutorial.iaDireto ? legais.find((x) => x.t === 'atacar') : null);
    return at || { t: 'fim' };
  }

  async function turnoIA() {
    if (!J || J.iaRodando) return;
    J.iaRodando = true;
    const meu = J;
    let guarda = 0;
    try {
      while (meu === J && !J.S.fim && J.S.vez !== J.humano && guarda++ < 80) {
        await sleep(cfg.velocidade);
        if (meu !== J || !$('#mesa')) break;
        const S = J.S, p = S.vez;
        let a = J.tutorial ? politicaTutorial(S, p) : M.decidir(S, p, J.dif);
        if (guarda > 60) a = S.fase === 'preparacao' ? { t: 'fase' } : { t: 'fim' };
        await M.executar(S, a, escolherReacao);
        avancarTutorial();
        render();
      }
    } catch (e) { console.error(e); }
    meu.iaRodando = false;
    if (meu === J && J.S.fim) setTimeout(mostrarResultado, 700);
  }

  // ======================================================================= RESULTADO E PONTOS
  function calcularPontos() {
    const S = J.S, eu = lado(J.humano), op = lado(1 - J.humano);
    const venceu = S.fim.vencedor === J.humano;
    const turnosMeus = Math.ceil(S.turno / 2);
    const linhas = [];
    if (venceu) {
      const base = Math.round(DIF[J.dif].pontos * MULT_MODO[J.modo]);
      linhas.push([`Vitória (${DIF[J.dif].nome}, ${S.M.nome})`, base]);
      linhas.push([`PE restantes (${Math.max(0, eu.pe)} × 10)`, Math.max(0, eu.pe) * 10]);
      linhas.push([`Personagens destruídos (${eu.stats.destruidos} × 5)`, eu.stats.destruidos * 5]);
      const rap = Math.max(0, 14 - turnosMeus) * 8;
      if (rap) linhas.push([`Rapidez (${turnosMeus} turnos seus)`, rap]);
    } else {
      linhas.push(['Participação', 15]);
      linhas.push([`Dano causado (${eu.stats.dano} × 2)`, eu.stats.dano * 2]);
      linhas.push([`Personagens destruídos (${eu.stats.destruidos} × 3)`, eu.stats.destruidos * 3]);
    }
    return { venceu, linhas, total: linhas.reduce((a, l) => a + l[1], 0), op };
  }

  function registrarPlacar() {
    const r = calcularPontos();
    if (!J.registrado) {
      J.registrado = true;
      placar.pontos += r.total; placar.recorde = Math.max(placar.recorde, r.total);
      const pd = placar.porDif[J.dif] = placar.porDif[J.dif] || { v: 0, d: 0 };
      if (r.venceu) pd.v++; else pd.d++;
      placar.partidas.push({ data: new Date().toLocaleDateString('pt-BR'), modo: J.modo, dif: J.dif, deck: J.nomeDeck || 'Deck', venceu: r.venceu, pontos: r.total, turnos: J.S.turno });
      placar.partidas = placar.partidas.slice(-50);
      salvarPlacar();
    }
    return r;
  }

  // ======================================================================= TRAVA DE PARTIDA (sair = abandonar)
  // Duelo contra a IA (neste aparelho): abandonar conta como derrota no placar e a partida some (ao voltar, começa outra).
  // Minimizar não é abandonar: o Android costuma fechar o app em segundo plano e ele reabre do zero. Ao sair de vista,
  // a partida fica guardada no aparelho; voltando em até 2 minutos ela continua, depois disso conta como abandono.
  const KEY_ANDAMENTO = 'databook-tcg-duelo-andamento-v1', PRAZO_VOLTA = 120000;
  function guardarAndamento() {
    if (!J || J.remoto || J.tutorial || J.S.fim) return;
    const { trava, ocupado, iaRodando, alvo, ...resto } = J;   // eslint-disable-line no-unused-vars
    gravar(KEY_ANDAMENTO, { t: Date.now(), J: resto });
  }
  const apagarAndamento = () => { try { localStorage.removeItem(KEY_ANDAMENTO); } catch (e) { /* */ } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarAndamento(); });
  function retomarAndamento() {
    const a = ler(KEY_ANDAMENTO, null);
    if (!a || !a.J || !a.J.S) return;
    apagarAndamento();
    const meu = Object.assign(a.J, { ocupado: false, iaRodando: false, alvo: null });
    if (Date.now() - a.t < PRAZO_VOLTA) {
      J = meu;
      const h = location.hash;
      if (!h || h === '#' || h === '#/' || h === '#/lobby') {
        try { sessionStorage.setItem('lb_entrada', '1'); } catch (e) { /* */ }   // não desvia para o Lobby
        location.hash = '#/duelo/jogo';
      }
    } else {
      abandonarLocal(meu);   // ficou fora mais de 2 minutos: derrota por abandono
    }
  }

  function abandonarLocal(meu) {
    if (!meu || meu.remoto || meu.tutorial) return;
    apagarAndamento();
    if (!meu.S.fim) {
      meu.S.fim = { vencedor: 1 - meu.humano, motivo: 'Você abandonou a partida.', turno: meu.S.turno };
      const ant = J; J = meu;
      try { registrarPlacar(); } finally { J = ant; }
    }
    if (J === meu) J = null;
  }
  function travaPartida() {
    const T = window.TRAVA_PARTIDA; if (!T) return;
    if (!J || J.S.fim || J.tutorial) {
      if (J && J.S.fim && !J.remoto) apagarAndamento();
      if (T.ativa && T.ativa.dono === 'duelo') T.limpar();
      return;
    }
    if (!J.trava) {
      const meu = J, r = J.remoto;
      J.trava = r ? {
        dono: 'duelo', rota: /^#\/pvp\/partida\//, titulo: 'Abandonar a partida?',
        texto: r.textoAbandono || 'Se sair agora, você perde esta partida. Quando voltar, começa uma partida nova.',
        abandonar: () => (r.abandonar ? r.abandonar() : null), aoFechar: () => { if (r.abandonarAoFechar) r.abandonarAoFechar(); },
      } : {
        dono: 'duelo', rota: /^#\/duelo\/jogo/, titulo: 'Abandonar a partida?',
        texto: 'Se sair agora, você perde esta partida (conta como derrota). Quando voltar, começa uma partida nova.',
        abandonar: () => abandonarLocal(meu), aoFechar: () => { if (J === meu) guardarAndamento(); },
      };
    }
    if (T.ativa !== J.trava) T.registrar(J.trava);
  }

  function mostrarResultado() {
    if (!J || !J.S.fim) return;
    if (J.tutorial) {
      U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Fim do treino"><button class="modal-fechar" type="button" aria-label="Fechar">×</button>
        <h2>${J.S.fim.vencedor === J.humano ? 'Você venceu o treino!' : 'Fim do treino'}</h2><p>${esc(J.S.fim.motivo)}</p>
        <p>${J.tutorial.proxima ? `<a class="btn" href="#/duelo/tutorial/${J.tutorial.proxima}">Próxima lição →</a> ` : ''}<a class="btn sec" href="#/duelo/tutorial">Lições</a></p></div>`);
      return;
    }
    const r = registrarPlacar();
    const cont = {}; J.deckIA.forEach((id) => { cont[id] = (cont[id] || 0) + 1; });
    U.abrirModal(`<div class="modal-caixa dl-final" role="dialog" aria-modal="true" aria-label="Resultado">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>${r.venceu ? '🏆 Vitória!' : 'Derrota'}</h2>
      <p>${esc(J.S.fim.motivo)}</p>
      <table class="tabela"><tbody>${r.linhas.map((l) => `<tr><td>${esc(l[0])}</td><td>${l[1]}</td></tr>`).join('')}<tr><th>Total</th><th>${r.total}</th></tr></tbody></table>
      <p class="mini">Pontuação acumulada: ${placar.pontos} · recorde: ${placar.recorde}</p>
      <details><summary>Deck que a IA montou contra você (${J.deckIA.length} cartas)</summary><ul class="dl-lista">${Object.entries(cont).map(([id, n]) => `<li><span>${n}×</span> ${U.L.carta(id)}</li>`).join('')}</ul></details>
      <p class="dl-acoes"><button type="button" class="btn" id="denovo">Jogar de novo</button><a class="btn sec" href="#/pvp">Jogar online</a><a class="btn sec" href="#/online">Arena Online</a></p></div>`);
    $('#denovo').addEventListener('click', () => { U.fecharModal(); novaPartida(); U.navegar(); });
  }

  // ======================================================================= TUTORIAL
  const LICOES = [
    { id: 'objetivo', titulo: 'Objetivo do duelo', icone: '🎯', texto: `<p>Cada jogador começa com <b>Pontos de Espírito (PE)</b>: 20 no modo Clássico. Quem chegar a 0 PE perde (a <i>Quebra da Alma</i> da Bíblia). Também perde quem precisar comprar e não tiver mais cartas no deck.</p><p>Os PE só caem com <b>ataque direto</b>, quando o oponente não tem nenhum personagem em campo.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('zr-001', 0); T.op.pe = 5; }, passos: [
        { texto: 'Toque em <b>Ir para a Batalha</b>.', ok: (S) => S.fase === 'batalha' || !!S.fim },
        { texto: 'Toque no <b>Zero Fozag</b> (borda dourada = pronto para atacar) e depois em <b>Ataque direto</b>. O oponente tem 5 PE e Zero tem P 5.', ok: (S) => !!S.fim },
      ] },
    { id: 'personagens', titulo: 'Personagens', icone: '🛡', texto: `<p>Personagens têm <b>Poder (P)</b> e <b>Resistência (R)</b>. Você pode ter até <b>3</b> em campo e invocar <b>1 por turno</b>.</p><p>O número no canto da carta é o <b>custo em energia</b>: personagens fracos são grátis e os fortes custam mais. Cartas <b>UL</b> também exigem sacrificar 1 carta da mão. Você ganha 1 de energia por turno, e a que sobra acumula.</p><p>Um personagem que acabou de entrar (💤) só ataca no turno seguinte.</p>`,
      montar: (T) => { T.mao('zr-001', 'kk-002'); T.meu.energia = 1; }, passos: [
        { texto: 'Toque no <b>Zero Fozag</b> na sua mão e em <b>Invocar</b> (custa 1 de energia).', ok: (S, T) => T.temNoCampo('zr-001') },
        { texto: 'Tente invocar também o <b>Kael Koani</b>: veja que só é permitida 1 invocação por turno. Depois toque em <b>Encerrar turno</b>.', ok: (S) => S.turno >= 3 },
        { texto: 'Novo turno, mais energia. Agora invoque o <b>Kael Koani</b>.', ok: (S, T) => T.temNoCampo('kk-002') },
      ] },
    { id: 'combate', titulo: 'Combate', icone: '⚔', texto: `<p>Na fase de <b>Batalha</b>, cada personagem pronto ataca 1 vez. Compare o <b>P do atacante</b> com a <b>R do defensor</b>:</p><ul><li><b>P ≥ R</b>: o defensor é destruído.</li><li><b>P &lt; R</b>: o ataque é bloqueado e nada acontece.</li></ul><p>Enquanto o oponente tiver personagens, você precisa atacá-los antes de atingir os PE.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('zr-001', 0); T.meu.campo[1] = T.un('kk-002', 0); T.op.campo[0] = T.un('ao-003', 0); T.op.campo[1] = T.un('kk-002', 0); }, passos: [
        { texto: 'Vá para a <b>Batalha</b>.', ok: (S) => S.fase === 'batalha' || S.turno > 1 },
        { texto: 'Ataque o <b>Aryk (R 1)</b> com o <b>Zero (P 5)</b>: 5 ≥ 1, ele é destruído.', ok: (S, T) => !T.temNoCampo('ao-003', 1) },
        { texto: 'Agora ataque o <b>Kael inimigo (R 6)</b> com o seu <b>Kael (P 3)</b>: 3 &lt; 6, o ataque é bloqueado.', ok: (S, T) => T.ataquesDe('kk-002') >= 1 },
      ] },
    { id: 'tecnicas', titulo: 'Habilidades, Ações e Extras', icone: '✨', texto: `<p>Habilidades, Ações e Extras são <b>técnicas</b>: você usa, o efeito acontece e a carta vai para o cemitério. Só cabe <b>1 técnica por turno</b>, na Preparação ou na Batalha.</p><p>Muitas pedem um alvo: escolha o personagem que recebe o efeito. A tela mostra o texto impresso e o que a carta faz <b>no jogo</b>.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('kk-001', 0); T.op.campo[0] = T.un('kk-002', 0); T.mao('zr-004-origami-sombrio'); T.meu.energia = 1; }, passos: [
        { texto: 'Seu Kael tem P 4 e o Kael inimigo tem R 6. Use <b>Origami Sombrio</b> (+2 P até o fim do turno) no seu Kael.', ok: (S, T) => T.usou('zr-004-origami-sombrio') },
        { texto: 'Vá para a <b>Batalha</b> e ataque: agora são 6 ≥ 6!', ok: (S, T) => !T.temNoCampo('kk-002', 1) },
      ] },
    { id: 'itens', titulo: 'Itens e Relíquias', icone: '🗡', texto: `<p>Itens são <b>equipados</b> num personagem seu e ficam com ele enquanto estiver em campo (1 item por turno). Se o personagem for destruído, o item vai junto para o cemitério.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('zr-002', 0); T.op.campo[0] = T.un('zb-003', 0); T.mao('zr-011'); T.meu.energia = 1; }, passos: [
        { texto: 'Equipe a <b>Katana Negra</b> (+2 P) no <b>Zero Fozag</b>.', ok: (S, T) => T.usou('zr-011') },
        { texto: 'Com P 6, vá para a Batalha e destrua o <b>Blade Fozag (R 5)</b>.', ok: (S, T) => !T.temNoCampo('zb-003', 1) },
      ] },
    { id: 'campos', titulo: 'Campos e cartas de Clã', icone: '🏰', texto: `<p>O <b>Campo</b> fica na sua zona de Campo (1 por vez). Cartas de <b>Clã</b>, Runas e Rituais contínuos ficam nos espaços de suporte. Os dois dão <b>bônus contínuos</b>, quase sempre para os personagens do mesmo clã.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('zr-001', 0); T.mao('zr-018', 'zr-016'); T.meu.energia = 3; }, passos: [
        { texto: 'Ative o Campo <b>Laboratório do Clã Fozag</b> (+1 R para os Fozag).', ok: (S) => !!S.j[0].zona },
        { texto: 'Coloque em jogo o <b>Legado Fozag</b> (+1 P para os Fozag). Veja o Zero passar a P 6 / R 5.', ok: (S) => S.j[0].suporte.some(Boolean) },
      ] },
    { id: 'armadilhas', titulo: 'Armadilhas, Maldições, Interrupções e Runas', icone: '🪤', texto: `<p>Essas cartas são <b>posicionadas viradas para baixo</b> (você paga o custo ao posicionar). No turno do oponente, quando ele ataca, usa uma técnica ou invoca, o jogo pergunta se você quer <b>reagir</b>.</p><p>Algumas maldições são usadas direto da mão, como técnicas (ex.: impedir um inimigo de atacar).</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('kk-002', 0); T.op.campo[0] = T.un('zb-003', 0); T.mao('zb-008'); T.meu.energia = 1; }, passos: [
        { texto: 'Posicione a <b>Emboscada Silenciosa</b> virada para baixo.', ok: (S) => S.j[0].suporte.some(Boolean) },
        { texto: 'Toque em <b>Encerrar turno</b>. O Blade inimigo vai atacar: quando aparecer <b>Reação!</b>, ative a armadilha.', ok: (S, T) => T.noCemiterio('zb-008') },
      ] },
    { id: 'rituais', titulo: 'Rituais', icone: '🔥', texto: `<p>Rituais costumam ter efeitos fortes para todo o seu lado. Os que dizem "enquanto esta carta estiver ativa" ficam em jogo; os outros funcionam como técnicas. No modo <b>Rápido</b>, só 1 Ritual ou Runa por partida.</p>`,
      montar: (T) => { T.meu.campo[0] = T.un('zl-001', 0); T.meu.campo[1] = T.un('zr-002', 0); T.op.campo[0] = T.un('zl-007-okoda-vanires', 0); T.op.campo[1] = T.un('zr-001', 0); T.mao('zl-019'); T.meu.energia = 3; }, passos: [
        { texto: 'Use o ritual <b>Chamado dos Ancestrais Vanires</b> (+1 P e +1 R para todos os seus personagens neste turno).', ok: (S, T) => T.usou('zl-019') },
        { texto: 'Na Batalha, derrube o <b>Okoda (R 5)</b> com o Liam (P 6 agora) e o Zero inimigo (R 4) com o seu Zero (P 5).', ok: (S, T) => !T.temNoCampo('zl-007-okoda-vanires', 1) && !T.temNoCampo('zr-001', 1) },
      ] },
    { id: 'deck', titulo: 'Montar deck e modos de jogo', icone: '📚', texto: `<p>O deck (Grimório) tem de 30 a 40 cartas no Clássico, com até 3 cópias de cada carta e só 1 cópia das UL/Únicas. Cada modo muda os números:</p><ul>${Object.values(G.modos).map((m) => `<li><b>${esc(m.nome)}</b>: ${esc(m.descricao)}</li>`).join('')}</ul><p>Dica: tenha pelo menos 12 personagens. Sem personagens você não ataca e fica exposto a ataques diretos.</p><p><a class="btn" href="#/duelo/montar">Abrir o montador de deck</a> <a class="btn sec" href="#/pvp">Jogar online</a></p>` },
  ];
  LICOES.forEach((l, i) => { l.proxima = LICOES[i + 1] ? LICOES[i + 1].id : null; });

  U.rota(/^\/duelo\/tutorial$/, (main) => {
    const feitas = ler(KEY_TUT, {});
    main.innerHTML = `<p class="mini"><a href="#/online">← Arena Online</a></p><h1>Tutorial</h1>
      <p>Aprenda a jogar uma categoria de carta por vez. Cada lição tem uma explicação curta e um treino guiado na mesa de jogo.</p>
      <div class="dl-licoes">${LICOES.map((l, i) => `<a class="dl-licao ${feitas[l.id] ? 'feita' : ''}" href="#/duelo/tutorial/${l.id}"><span class="dl-licao-ic">${l.icone}</span><b>${i + 1}. ${esc(l.titulo)}</b>${feitas[l.id] ? '<span class="chip ok">✔ concluída</span>' : ''}</a>`).join('')}</div>
      <section class="painel"><h2>Regras adotadas no jogo digital</h2><p>${esc(G.regras.base)}</p><table class="tabela"><tbody>${G.regras.itens.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}<br><span class="mini">${esc(r[2])}</span></td></tr>`).join('')}</tbody></table></section>`;
  });

  U.rota(/^\/duelo\/tutorial\/([\w-]+)$/, (main, [id]) => {
    const l = LICOES.find((x) => x.id === id);
    if (!l) { main.innerHTML = '<p class="vazio">Lição não encontrada. <a href="#/duelo/tutorial">Ver lições</a></p>'; return; }
    const exemplos = { personagens: ['zr-001', 'zr-ul01'], combate: ['ao-003', 'kk-002'], tecnicas: ['zr-004-origami-sombrio', 'zr-009'], itens: ['zr-011', 'zl-012'], campos: ['zr-018', 'zr-016'], armadilhas: ['zb-008', 'zr-022'], rituais: ['zl-019', 'jv-010'], objetivo: ['zr-001'], deck: [] }[id] || [];
    main.innerHTML = `<p class="mini"><a href="#/duelo/tutorial">← Lições</a></p>
      <section class="painel dl-licao-txt"><h1>${l.icone} ${esc(l.titulo)}</h1>${l.texto}
      ${exemplos.length ? `<h3>Exemplos</h3><div class="dl-exemplos">${exemplos.filter((x) => G.cartas[x]).map((x) => `<button type="button" class="dl-exemplo" data-info="${x}"><img src="${esc(thumb(x))}" alt=""><span><b>${esc(nome(x))}</b><small>${esc(G.cartas[x].regra)}</small></span></button>`).join('')}</div>` : ''}
      ${l.passos ? '<p><button type="button" class="btn dl-grande" id="treinar">▶ Treinar esta lição</button></p>' : ''}
      ${l.proxima ? `<p><a href="#/duelo/tutorial/${l.proxima}">Pular para a próxima lição →</a></p>` : ''}</section>`;
    $$('[data-info]', main).forEach((b) => b.addEventListener('click', () => mostrarCarta(b.dataset.info)));
    const t = $('#treinar', main);
    t && t.addEventListener('click', () => { iniciarTreino(l); location.hash = '#/duelo/jogo'; });
    if (!l.passos) { const f = ler(KEY_TUT, {}); f[l.id] = true; gravar(KEY_TUT, f); }
  });

  function iniciarTreino(l) {
    const enchimento = Array(30).fill('kk-002');
    const S = M.criarPartida({ modo: 'classico', seed: 7, primeiro: 0, jogadores: [{ nome: 'Você', deck: enchimento.slice() }, { nome: 'Oponente de treino', deck: enchimento.slice(), ia: 'tutorial' }] });
    // mesa limpa para a lição
    S.j.forEach((L) => { L.cemiterio = []; L.mao = []; L.campo = [null, null, null]; L.suporte = [null, null, null]; L.zona = null; L.energia = 0; });
    S.log = [{ t: 1, txt: 'Treino: ' + l.titulo, tipo: 'sistema' }];
    const T = {
      meu: S.j[0], op: S.j[1],
      un: (id, entrou) => ({ uid: S.uid++, id, entrou: entrou ?? 0, buffs: [], dano: 0, equip: [], ataques: 0, extra: 0 }),
      mao: (...ids) => ids.forEach((id) => S.j[0].mao.push({ uid: S.uid++, id })),
      temNoCampo: (id, p = 0) => S.j[p].campo.some((u) => u && u.id === id),
      ataquesDe: (id) => (S.j[0].campo.find((u) => u && u.id === id) || {}).ataques || 0,
      usou: (id) => S.j[0].cemiterio.some((c) => c.id === id) || S.j[0].campo.some((u) => u && (u.equip || []).some((e) => e.id === id)),
      noCemiterio: (id) => S.j[0].cemiterio.some((c) => c.id === id),
    };
    l.montar(T);
    S.j[0].deck.forEach(() => {}); // deck de treino só para não faltar compra
    J = { S, humano: 0, dif: 'facil', modo: 'classico', deckIA: [], nomeDeck: 'Treino', alvo: null, ocupado: false, registrado: true,
      tutorial: { id: l.id, titulo: l.titulo, passos: l.passos, i: 0, T, proxima: l.proxima, iaDireto: false } };
  }

  function avancarTutorial() {
    const t = J && J.tutorial; if (!t) return;
    while (t.i < t.passos.length && t.passos[t.i].ok(J.S, t.T)) t.i++;
    if (t.i >= t.passos.length) { const f = ler(KEY_TUT, {}); f[t.id] = true; gravar(KEY_TUT, f); }
  }

  // acrescenta ao DueloUI (sem apagar remoto/atualizar/ativo, usados pela mesa online)
  Object.defineProperties(window.DueloUI = window.DueloUI || {}, Object.getOwnPropertyDescriptors({ novaPartida, get partida() { return J; }, LICOES, iniciarTreino, calcularPontos, cfg: () => cfg, setCfg: (o) => { Object.assign(cfg, o); salvarCfg(); } }));
  retomarAndamento();   // voltou logo depois de minimizar: continua a partida (ver TRAVA DE PARTIDA)
})();
