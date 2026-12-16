/* Social do TCG: amigos (por nome ou ID), chat privado, trocas de cartas e Diamantes entre amigos,
   chat Global com Megafones (1 Megafone = 1 Diamante), selo [GM] verificado e coroa do Passe Premium.
   Tudo é decidido no servidor (supabase/social.sql): esta página só mostra e pede.
   O selo GM e a coroa vêm do servidor (campos gm/premium), nunca do texto do nome. */
(function () {
  'use strict';
  const U = window.U, DB = window.DB, O = window.Online;
  if (!U || !O) return;
  const { esc, $ } = U;

  // ------------------------------------------------------------------ utilidades
  async function sbc() { return O.cliente(); }
  async function rpc(nome, args) {
    const sb = await sbc();
    const { data, error } = await sb.rpc(nome, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  const carta = (id) => (DB && DB.carta && DB.carta[id]) || {};
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const nomeCarta = (id) => (carta(id).nome ? U.tituloCarta(carta(id)) : id);
  const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  function aviso(msg, tipo) {
    const t = $('#onToast') || Object.assign(document.createElement('div'), { id: 'onToast' });
    if (!t.isConnected) document.body.append(t);
    t.className = 'dl-toast on-toast ' + (tipo || ''); t.textContent = msg;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { t.className = 'dl-toast on-toast oculto'; }, 4500);
  }
  const AVISO_TROCA = 'A Alien Gang Comics não se responsabiliza por trocas, vendas ou acordos feitos entre jogadores. Confira tudo antes de aceitar: troca concluída não é desfeita.';

  // nome com selos: 👑 (Passe Premium ativo) · [GM] em cor própria + ✔ verificado (só a conta GM oficial)
  function nomeHTML(s) {
    if (!s) return '';
    const coroa = s.premium ? '<span class="so-coroa" title="Passe Premium ativo">👑</span>' : '';
    if (s.gm) return `${coroa}<span class="so-gm" title="Game Master oficial">[GM] ${esc(s.nome)}</span><span class="so-verif" title="Conta oficial verificada">✔</span>`;
    return `${coroa}<span class="so-nome">${esc(s.nome)}</span>`;
  }

  // timers da página atual (param ao sair)
  let timers = [];
  const limpar = () => { timers.forEach(clearInterval); timers = []; };
  window.addEventListener('hashchange', limpar);

  function pagina(fn) {
    return async (main, params, query) => {
      limpar();
      if (!O.CONFIGURADO) { main.innerHTML = '<section class="painel on-aviso"><h1>Modo online</h1><p>Em breve.</p></section>'; return; }
      main.innerHTML = '<p class="on-carregando">Carregando…</p>';
      try {
        await sbc();
        if (!O.sessao()) {
          main.innerHTML = `<section class="painel on-aviso"><h1>Entre na sua conta</h1><p>Entre para ver seus amigos e conversar.</p><p><a class="btn dl-grande" href="#/conta?volta=${encodeURIComponent(location.hash.slice(1))}">Entrar ou criar conta</a></p></section>`;
          return;
        }
        await fn(main, params, query);
      } catch (e) {
        console.error(e);
        main.innerHTML = `<section class="painel"><h2>Não foi possível carregar</h2><p>${esc(e.message || String(e))}</p><p><button class="btn" type="button" onclick="location.reload()">Tentar de novo</button></p></section>`;
      }
    };
  }
  const topoPag = (titulo, sub) => `<p class="mini"><a href="#/online">← Online</a> · <a href="#/amigos">👥 Amigos</a> · <a href="#/global">📣 Chat Global</a> · <a href="#/rei-do-x1">👑 Rei do X1</a></p><h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}`;

  // ------------------------------------------------------------------ AMIGOS
  U.rota(/^\/amigos$/, pagina(async (main) => {
    const r = await rpc('meus_amigos');
    const eu = r.eu || {};
    const amigos = (r.amigos || []).filter((a) => a.status === 'amigo');
    const recebidos = (r.amigos || []).filter((a) => a.status === 'recebido');
    const enviados = (r.amigos || []).filter((a) => a.status === 'enviado');
    const linha = (a) => `<a class="so-amigo" href="#/amigos/${a.id}">
        <span class="so-av">${a.gm ? '🛡' : '👤'}</span>
        <span class="so-amigo-nome"><span>${nomeHTML(a)}</span><small>ID ${esc(a.idc)}</small></span>
        ${a.nao_lidas ? `<span class="so-badge" title="mensagens novas">${a.nao_lidas}</span>` : ''}
        ${a.trocas ? `<span class="so-badge troca" title="propostas de troca">🔁 ${a.trocas}</span>` : ''}
      </a>`;
    main.innerHTML = `<section class="painel">${topoPag('👥 Amigos', 'Converse e troque cartas e Diamantes com seus amigos.')}
      <div class="so-eu">Você: ${nomeHTML(eu)} · <b>seu ID: <code id="soMeuId">${esc(eu.idc || '')}</code></b>
        <button class="btn mini-btn" type="button" id="soCopiar">Copiar ID</button> · 📣 Megafones: <b>${r.megafones || 0}</b></div>
      <div id="soX1"></div>
      <form class="so-add" id="soAdd"><label><span>Adicionar amigo por <b>nome</b> ou <b>ID</b></span>
        <input id="soAlvo" maxlength="40" placeholder="Ex.: Dorothy ou 8E3F7690" required></label>
        <button class="btn" type="submit">➕ Adicionar amigo</button></form>
      ${recebidos.length ? `<h2>Pedidos recebidos</h2><div class="so-lista">${recebidos.map((a) => `<div class="so-amigo"><span class="so-av">👤</span><span class="so-amigo-nome"><span>${nomeHTML(a)}</span><small>ID ${esc(a.idc)}</small></span>
          <button class="btn" type="button" data-aceitar="${a.id}">Aceitar</button><button class="btn" type="button" data-recusar="${a.id}">Recusar</button></div>`).join('')}</div>` : ''}
      <h2>Ver amigos (${amigos.length})</h2>
      <div class="so-lista">${amigos.map(linha).join('') || '<p class="mini">Nenhum amigo ainda.</p>'}</div>
      ${enviados.length ? `<h2>Pedidos enviados</h2><div class="so-lista">${enviados.map((a) => `<div class="so-amigo"><span class="so-av">⏳</span><span class="so-amigo-nome"><span>${nomeHTML(a)}</span><small>aguardando resposta</small></span></div>`).join('')}</div>` : ''}
      <p class="mini so-aviso-troca">⚠ ${esc(AVISO_TROCA)}</p>
      </section>${eu.gm ? painelGM() : ''}`;
    $('#soCopiar').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(eu.idc || ''); aviso('ID copiado: ' + eu.idc, 'ok'); };
    $('#soAdd').onsubmit = async (e) => {
      e.preventDefault();
      try { const x = await rpc('amigo_pedir', { p_alvo: $('#soAlvo').value }); aviso(x.msg, 'ok'); U.navegar(); } catch (er) { aviso(er.message, 'erro'); }
    };
    main.querySelectorAll('[data-aceitar],[data-recusar]').forEach((b) => b.onclick = async () => {
      try { await rpc('amigo_responder', { p_de: b.dataset.aceitar || b.dataset.recusar, p_aceitar: !!b.dataset.aceitar }); U.navegar(); } catch (er) { aviso(er.message, 'erro'); }
    });
    if (eu.gm) ligarGM(main);
    const bx = $('#soX1'); caixaDesafio(bx); timers.push(setInterval(() => caixaDesafio(bx), 5000));
  }));

  // ------------------------------------------------------------------ CHAT PRIVADO + TROCAS
  U.rota(/^\/amigos\/([0-9a-f-]{36})$/, pagina(async (main, [amigoId]) => {
    let ultimo = 0;
    const conv = await rpc('chat_conversa', { p_amigo: amigoId, p_antes: null });
    const amigo = conv.amigo;
    const meuId = O.sessao().user.id;
    main.innerHTML = `<section class="painel so-chat-pag">${topoPag('💬 ' + nomeHTML(amigo))}
      <div class="so-acoes"><button class="btn" type="button" id="soDesafiar">⚔ Desafiar X1</button><button class="btn" type="button" id="soTrocar">🔁 Propor troca</button>
        <button class="btn" type="button" id="soRemover">Desfazer amizade</button></div>
      <div id="soX1"></div>
      <div id="soTrocas"></div>
      <div class="so-chat" id="soChat"></div>
      <form class="so-envio" id="soEnvio"><input id="soMsg" maxlength="500" placeholder="Escreva uma mensagem…" autocomplete="off"><button class="btn" type="submit">Enviar</button></form>
      </section><div id="soTrocaBox"></div>`;
    const chat = $('#soChat');
    function pintar(lista) {
      const perto = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
      for (const m of lista) {
        if (m.id <= ultimo) continue; ultimo = m.id;
        const div = document.createElement('div');
        div.className = 'so-msg ' + (m.de === meuId ? 'eu' : 'ele') + (m.troca_id ? ' sis' : '');
        div.innerHTML = `<p>${esc(m.texto)}</p><small>${hora(m.criado_em)}</small>`;
        chat.append(div);
      }
      if (perto || lista.length > 20) chat.scrollTop = chat.scrollHeight;
    }
    pintar(conv.mensagens || []);
    chat.scrollTop = chat.scrollHeight;
    async function atualizar() {
      try {
        const c = await rpc('chat_conversa', { p_amigo: amigoId, p_antes: null });
        const novas = (c.mensagens || []).filter((m) => m.id > ultimo);
        if (novas.length) { pintar(novas); if (novas.some((m) => m.troca_id)) trocas(); }
      } catch (e) { /* tenta de novo no próximo ciclo */ }
    }
    timers.push(setInterval(atualizar, 4000));
    $('#soEnvio').onsubmit = async (e) => {
      e.preventDefault();
      const t = $('#soMsg').value.trim(); if (!t) return;
      try { await rpc('chat_enviar', { p_para: amigoId, p_texto: t }); $('#soMsg').value = ''; atualizar(); } catch (er) { aviso(er.message, 'erro'); }
    };
    $('#soRemover').onclick = async () => {
      if (!confirm('Desfazer a amizade? As propostas de troca abertas entre vocês serão canceladas.')) return;
      try { await rpc('amigo_remover', { p_amigo: amigoId }); location.hash = '#/amigos'; } catch (er) { aviso(er.message, 'erro'); }
    };
    $('#soTrocar').onclick = () => montarTroca(amigo, () => { trocas(); atualizar(); });
    $('#soDesafiar').onclick = () => escolherArena(amigo.nome, async (arena) => {
      try {
        const d = await rpc('desafio_criar', { p_amigo: amigoId });
        if (arena && d && d.id) { try { await rpc('desafio_arena', { p_id: d.id, p_arena: arena }); } catch (e) { /* sem a coluna ainda: fica sorteada */ } }
        aviso('Desafio enviado!', 'ok'); x1(); atualizar();
      } catch (er) { aviso(er.message, 'erro'); }
    });
    async function x1() { await caixaDesafio($('#soX1'), amigoId); }
    x1(); timers.push(setInterval(x1, 5000));

    const lado = (l) => {
      const cs = Object.entries((l && l.cartas) || {});
      const itens = cs.map(([id, n]) => `<span class="so-ti"><img src="${esc(thumb(id))}" alt="" loading="lazy">${n}× ${esc(nomeCarta(id))}</span>`).join('');
      const d = (l && l.diamantes) ? `<span class="so-ti">💎 ${l.diamantes}</span>` : '';
      return itens + d || '<span class="mini">nada</span>';
    };
    async function trocas() {
      const lista = (await rpc('minhas_trocas', { p_amigo: amigoId })).filter((t) => t.status === 'proposta' || Date.now() - new Date(t.atualizado_em) < 86400000);
      const box = $('#soTrocas'); if (!box) return;
      box.innerHTML = lista.map((t) => {
        const minha = t.de === meuId;
        const st = { proposta: minha ? 'aguardando resposta' : 'esperando você', concluida: '✅ concluída', recusada: 'recusada', cancelada: 'cancelada', falhou: '⚠ não concluída' }[t.status];
        return `<div class="so-troca ${t.status}"><b>🔁 Troca #${t.id} · ${st}</b>
          <div class="so-troca-lados"><div><small>${minha ? 'Você dá' : esc(amigo.nome) + ' dá'}</small>${lado(t.oferta)}</div><div><small>${minha ? 'Você recebe' : 'Você dá'}</small>${lado(t.pedido)}</div></div>
          ${t.motivo ? `<p class="mini">${esc(t.motivo)}</p>` : ''}
          ${t.status === 'proposta' ? (minha ? `<button class="btn" type="button" data-t="${t.id}" data-a="cancelar">Cancelar proposta</button>`
            : `<label class="so-ciente"><input type="checkbox" data-ciente="${t.id}"> Li e entendi: ${esc(AVISO_TROCA)}</label>
               <button class="btn" type="button" data-t="${t.id}" data-a="aceitar">✅ Aceitar troca</button> <button class="btn" type="button" data-t="${t.id}" data-a="recusar">Recusar</button>`) : ''}
        </div>`;
      }).join('');
      box.querySelectorAll('[data-t]').forEach((b) => b.onclick = async () => {
        if (b.dataset.a === 'aceitar' && !box.querySelector(`[data-ciente="${b.dataset.t}"]`).checked) { aviso('Marque que leu o aviso antes de aceitar.', 'erro'); return; }
        b.disabled = true;
        try {
          const r = await rpc('troca_responder', { p_id: Number(b.dataset.t), p_acao: b.dataset.a });
          aviso(r.status === 'concluida' ? 'Troca concluída!' : r.status === 'falhou' ? 'Troca não concluída: ' + r.motivo : 'Feito.', r.ok ? 'ok' : 'erro');
        } catch (er) { aviso(er.message, 'erro'); }
        trocas(); atualizar();
      });
    }
    trocas();
  }));

  // ------------------------------------------------------------------ DESAFIO X1 (caixa reutilizada no chat e na lista de amigos)
  // Desafio X1: o desafiante escolhe a arena (ou deixa sortear). Só aparência; vale para os dois jogadores.
  function escolherArena(nomeAmigo, aoConfirmar) {
    const L = (window.Efeitos && window.Efeitos.ARENAS) || [];
    let sel = '';
    U.abrirModal(`<div class="modal-caixa x1-arena" role="dialog" aria-modal="true" aria-label="Desafio X1">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>Desafiar ${esc(nomeAmigo)}</h2>
      <p class="mini">Vale pelo Ranking Rei do X1 (fora do Rankeado). Ele tem 10 minutos para aceitar. Escolha onde vai ser o duelo:</p>
      <div class="x1-arenas" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;max-height:46vh;overflow:auto;margin:10px 0">
        <button type="button" class="x1-ar on" data-a="" style="aspect-ratio:16/9;border-radius:8px;border:2px solid #e8cf95;background:#1a130c;color:#e8cf95;font-weight:700">🎲 Sorteada</button>
        ${L.map((a) => `<button type="button" class="x1-ar" data-a="${esc(a.id)}" title="${esc(a.nome)}" style="aspect-ratio:16/9;border-radius:8px;border:2px solid transparent;background:url('${esc(a.img)}') center/cover;position:relative;padding:0;overflow:hidden"><span style="position:absolute;left:0;right:0;bottom:0;background:#000a;color:#f0e0be;font-size:.72rem;padding:2px 4px">${esc(a.nome)}</span></button>`).join('')}
      </div>
      <p><button type="button" class="btn" id="x1Enviar">⚔ Enviar desafio</button> <button type="button" class="btn sec" id="x1Cancelar">Cancelar</button></p></div>`);
    const caixa = document.querySelector('.x1-arena'); if (!caixa) return;
    caixa.querySelectorAll('.x1-ar').forEach((b) => b.addEventListener('click', () => {
      sel = b.dataset.a; caixa.querySelectorAll('.x1-ar').forEach((x) => { x.classList.toggle('on', x === b); x.style.borderColor = x === b ? '#e8cf95' : 'transparent'; });
    }));
    caixa.querySelector('#x1Cancelar').onclick = () => U.fecharModal();
    caixa.querySelector('#x1Enviar').onclick = () => { U.fecharModal(); aoConfirmar(sel || null); };
  }

  async function caixaDesafio(box, soDeste) {
    if (!box || !box.isConnected) return null;
    let d = null;
    try { d = await rpc('meu_desafio'); } catch (e) { return null; }
    if (!d || (soDeste && d.oponente && d.oponente.id !== soDeste && d.de !== soDeste && d.para !== soDeste)) { box.innerHTML = ''; return d; }
    const op = nomeHTML(d.oponente);
    const seg = Math.max(0, Math.round((new Date(d.expira_em) - Date.now()) / 1000));
    const prazo = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
    let corpo = '';
    if (d.status === 'pendente' && d.sou_desafiado) corpo = `<b>⚔ ${op} desafiou você para um X1!</b> <small>(expira em ${prazo})</small><br><button class="btn" data-x1="aceitar">✅ Aceitar</button> <button class="btn" data-x1="cancelar">Recusar</button>`;
    else if (d.status === 'pendente') corpo = `<b>⚔ Desafio enviado a ${op}</b> · aguardando resposta <small>(expira em ${prazo})</small> <button class="btn" data-x1="cancelar">Cancelar</button>`;
    else if (d.status === 'aceito') corpo = `<b>⚔ X1 contra ${op} confirmado!</b> Entre no PvP e clique em Procurar partida: vocês serão pareados um contra o outro <small>(prazo ${prazo})</small>.<br><a class="btn dl-grande" href="#/pvp">⚔ Ir para o PvP</a> <button class="btn" data-x1="cancelar">Cancelar</button>`;
    else if (d.status === 'pareado' || d.status === 'jogando') corpo = `<b>⚔ X1 contra ${op} em andamento.</b> <a class="btn" href="#/pvp">Voltar à partida</a>`;
    box.innerHTML = `<div class="so-x1">${corpo}</div>`;
    box.querySelectorAll('[data-x1]').forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try {
        await rpc('desafio_responder', { p_id: d.id, p_acao: b.dataset.x1 });
        if (b.dataset.x1 === 'aceitar') { aviso('Desafio aceito! Indo para o PvP…', 'ok'); setTimeout(() => { location.hash = '#/pvp'; }, 900); }
      } catch (er) { aviso(er.message, 'erro'); }
      caixaDesafio(box, soDeste);
    });
    return d;
  }
  window.SocialX1 = { caixaDesafio, nomeHTML };

  // ------------------------------------------------------------------ RANKING REI DO X1
  U.rota(/^\/rei-do-x1$/, pagina(async (main) => {
    const lista = await rpc('ranking_x1');
    const meuId = O.sessao().user.id;
    const rei = lista[0];
    main.innerHTML = `<section class="painel">${topoPag('👑 Rei do X1', 'Ranking dos desafios entre amigos. Separado do PvP Rankeado: não mexe no ELO nem no Hall da Fama da temporada.')}
      ${rei ? `<div class="so-rei"><span>👑</span><div><small>Rei do X1 atual</small><b>${nomeHTML(rei)}</b><small>${rei.pontos} pontos · ${rei.vitorias} vitórias · melhor sequência ${rei.melhor_sequencia}</small></div></div>` : ''}
      <table class="so-rank"><thead><tr><th>#</th><th>Jogador</th><th>Pontos</th><th>V</th><th>D</th><th>E</th><th>Melhor seq.</th></tr></thead><tbody>
      ${lista.map((r) => `<tr class="${r.id === meuId ? 'eu' : ''}"><td>${r.posicao}</td><td>${nomeHTML(r)}</td><td><b>${r.pontos}</b></td><td>${r.vitorias}</td><td>${r.derrotas}</td><td>${r.empates}</td><td>${r.melhor_sequencia}</td></tr>`).join('') || '<tr><td colspan="7">Ninguém jogou um X1 ainda. Desafie um amigo!</td></tr>'}
      </tbody></table>
      <h2>Como funciona</h2><ul>
        <li>Abra a conversa com um amigo em <a href="#/amigos">Amigos</a> e clique em <b>⚔ Desafiar X1</b>. Ele tem 10 minutos para aceitar.</li>
        <li>Depois do aceite, os dois entram no <a href="#/pvp">PvP</a> e clicam em Procurar partida: o jogo pareia vocês dois, com qualquer deck.</li>
        <li>Todos começam com 1000 pontos. Vencer quem tem mais pontos rende mais. Empate divide.</li>
        <li>Contra o mesmo amigo, valem no máximo 3 X1 por dia no ranking; os outros contam como amistoso.</li>
      </ul></section>`;
  }));

  // montador de proposta:suas cartas negociáveis + Diamantes  ⇄  cartas negociáveis do amigo + Diamantes
  async function montarTroca(amigo, aoEnviar) {
    const box = $('#soTrocaBox');
    box.innerHTML = '<div class="so-modal"><div class="so-modal-c"><p>Carregando coleções…</p></div></div>';
    let minhas, dele, saldo;
    try {
      [minhas, dele, saldo] = await Promise.all([rpc('colecao_negociavel', { p_user: null }), rpc('colecao_negociavel', { p_user: amigo.id }), rpc('minha_carteira')]);
    } catch (e) { box.innerHTML = ''; aviso(e.message, 'erro'); return; }
    const sel = { o: {}, p: {} };
    const grade = (col, k) => {
      const ids = Object.keys(col).sort((a, b) => nomeCarta(a).localeCompare(nomeCarta(b)));
      if (!ids.length) return '<p class="mini">Nenhuma carta negociável. (Cartas de presente não podem ser trocadas.)</p>';
      return ids.map((id) => `<label class="so-pick" data-nome="${esc(nomeCarta(id).toLowerCase())}"><img src="${esc(thumb(id))}" alt="" loading="lazy">
        <span>${esc(nomeCarta(id))}<small>${esc(id)} · tem ${col[id]}</small></span>
        <input type="number" min="0" max="${col[id]}" value="0" data-k="${k}" data-id="${esc(id)}"></label>`).join('');
    };
    box.innerHTML = `<div class="so-modal"><div class="so-modal-c">
      <h2>🔁 Propor troca a ${nomeHTML(amigo)}</h2>
      <p class="mini so-aviso-troca">⚠ ${esc(AVISO_TROCA)}</p>
      <input class="so-busca" id="soBusca" placeholder="Filtrar cartas pelo nome…">
      <div class="so-troca-cols">
        <div><h3>Você oferece</h3><label>💎 Diamantes (você tem ${saldo.saldo || 0}) <input type="number" id="soDo" min="0" max="${saldo.saldo || 0}" value="0"></label><div class="so-picks">${grade(minhas, 'o')}</div></div>
        <div><h3>Você pede</h3><label>💎 Diamantes <input type="number" id="soDp" min="0" value="0"></label><div class="so-picks">${grade(dele, 'p')}</div></div>
      </div>
      <label class="so-ciente"><input type="checkbox" id="soCiente"> Li e entendi o aviso acima.</label>
      <p><button class="btn dl-grande" type="button" id="soEnviarTroca">Enviar proposta</button> <button class="btn" type="button" id="soFechar">Fechar</button></p>
    </div></div>`;
    $('#soFechar').onclick = () => { box.innerHTML = ''; };
    $('#soBusca').oninput = (e) => { const q = e.target.value.toLowerCase(); box.querySelectorAll('.so-pick').forEach((l) => { l.hidden = q && !l.dataset.nome.includes(q); }); };
    box.querySelectorAll('input[data-k]').forEach((i) => i.oninput = () => {
      const n = Math.max(0, Math.min(Number(i.max), Math.floor(Number(i.value) || 0)));
      if (n) sel[i.dataset.k][i.dataset.id] = n; else delete sel[i.dataset.k][i.dataset.id];
    });
    $('#soEnviarTroca').onclick = async () => {
      if (!$('#soCiente').checked) { aviso('Marque que leu o aviso.', 'erro'); return; }
      const oferta = { cartas: sel.o, diamantes: Math.max(0, Math.floor(Number($('#soDo').value) || 0)) };
      const pedido = { cartas: sel.p, diamantes: Math.max(0, Math.floor(Number($('#soDp').value) || 0)) };
      try { await rpc('troca_propor', { p_para: amigo.id, p_oferta: oferta, p_pedido: pedido }); box.innerHTML = ''; aviso('Proposta enviada!', 'ok'); aoEnviar(); } catch (er) { aviso(er.message, 'erro'); }
    };
  }

  // ------------------------------------------------------------------ CHAT GLOBAL
  U.rota(/^\/global$/, pagina(async (main) => {
    const meuId = O.sessao().user.id;
    const r = await rpc('meus_amigos');
    const eu = r.eu || {};
    let megafones = r.megafones || 0, ultimo = 0;
    main.innerHTML = `<section class="painel so-chat-pag">${topoPag('📣 Chat Global', 'Fale com todos os jogadores. Cada mensagem gasta 1 Megafone (1 Megafone = 1 💎).')}
      <div class="so-eu">📣 Seus Megafones: <b id="soMega">${eu.gm ? '∞ (GM)' : megafones}</b>
        ${eu.gm ? '' : `<span class="so-comprar"><input type="number" id="soQtdMega" min="1" max="100" value="10"> <button class="btn" type="button" id="soComprarMega">Comprar Megafones</button></span>`}</div>
      <div class="so-chat global" id="soChat"></div>
      <form class="so-envio" id="soEnvio"><input id="soMsg" maxlength="200" placeholder="${eu.gm ? 'Mensagem oficial do GM…' : 'Mensagem (gasta 1 Megafone)…'}" autocomplete="off"><button class="btn" type="submit">📣 Enviar</button></form>
      <p class="mini">Seja respeitoso. Ofensas, golpes e propaganda podem levar a silenciamento pelo GM. Nunca passe senha ou dados pessoais. ${esc(AVISO_TROCA)}</p></section>`;
    const chat = $('#soChat');
    function pintar(lista) {
      const perto = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
      for (const m of lista) {
        if (m.id <= ultimo) continue; ultimo = m.id;
        const div = document.createElement('div');
        div.className = 'so-gmsg' + (m.gm ? ' oficial' : '') + (m.user_id === meuId ? ' eu' : '');
        div.innerHTML = `<small>${hora(m.criado_em)}</small> ${nomeHTML({ nome: m.nome, gm: m.gm, premium: m.premium })}: <span>${esc(m.texto)}</span>${eu.gm && !m.gm ? ` <button class="so-x" type="button" data-apagar="${m.id}" title="Apagar (GM)">🗑</button>` : ''}`;
        chat.append(div);
      }
      if (perto || ultimo && lista.length > 20) chat.scrollTop = chat.scrollHeight;
    }
    async function atualizar() { try { pintar(await rpc('chat_global_ler', { p_antes: null })); } catch (e) { /* próximo ciclo */ } }
    await atualizar(); chat.scrollTop = chat.scrollHeight;
    timers.push(setInterval(atualizar, 4000));
    chat.onclick = async (e) => {
      const b = e.target.closest('[data-apagar]'); if (!b) return;
      if (!confirm('Apagar esta mensagem do chat Global?')) return;
      try { await rpc('gm_apagar_global', { p_id: Number(b.dataset.apagar) }); b.closest('.so-gmsg').remove(); } catch (er) { aviso(er.message, 'erro'); }
    };
    $('#soEnvio').onsubmit = async (e) => {
      e.preventDefault();
      const t = $('#soMsg').value.trim(); if (!t) return;
      try {
        const x = await rpc('chat_global_enviar', { p_texto: t });
        $('#soMsg').value = ''; if (!eu.gm) $('#soMega').textContent = x.megafones; atualizar();
      } catch (er) { aviso(er.message, 'erro'); }
    };
    const bc = $('#soComprarMega');
    if (bc) bc.onclick = async () => {
      const n = Math.max(1, Math.min(100, Math.floor(Number($('#soQtdMega').value) || 0)));
      if (!confirm(`Comprar ${n} Megafone${n > 1 ? 's' : ''} por ${n} 💎?`)) return;
      bc.disabled = true;
      try {
        const x = await rpc('megafone_comprar', { p_qtd: n, p_chave: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()) });
        $('#soMega').textContent = x.megafones; aviso(`Megafones: ${x.megafones} · Diamantes: ${x.saldo}`, 'ok');
      } catch (er) { aviso(er.message, 'erro'); }
      bc.disabled = false;
    };
  }));

  // ------------------------------------------------------------------ PAINEL DO GM (só aparece para perfis.admin; o servidor confere de novo)
  function painelGM() {
    return `<section class="painel so-gm-painel"><h2><span class="so-gm">[GM]</span><span class="so-verif">✔</span> Ferramentas do GM</h2>
      <p class="mini">Jogador por nome ou ID. Tudo fica registrado no log da administração.</p>
      <form data-gm="gm_diamantes"><b>💎 Dar Diamantes (promocionais)</b><input name="p_alvo" placeholder="jogador" required><input name="p_qtd" type="number" min="1" max="1000000" placeholder="qtd" required><input name="p_motivo" placeholder="motivo / evento"><button class="btn">Dar</button></form>
      <form data-gm="gm_dar_megafones"><b>📣 Dar Megafones</b><input name="p_alvo" placeholder="jogador" required><input name="p_qtd" type="number" min="1" max="10000" placeholder="qtd" required><input name="p_motivo" placeholder="motivo / evento"><button class="btn">Dar</button></form>
      <form data-gm="gm_passe"><b>👑 Dar Passe Premium</b><input name="p_alvo" placeholder="jogador" required><select name="p_tipo"><option value="tcg">TCG</option><option value="origem">A Origem</option><option value="conjunto">Conjunto</option></select><input name="p_dias" type="number" min="1" max="3660" placeholder="dias" required><input name="p_motivo" placeholder="motivo / evento"><button class="btn">Dar</button></form>
      <form data-gm="gm_dar_cartas"><b>🂠 Dar cartas</b><input name="p_alvo" placeholder="jogador" required><input name="p_cartas" placeholder="ids separados por vírgula (ex.: zr-001, mn-019)" required><input name="p_motivo" placeholder="motivo / evento"><button class="btn">Dar</button></form>
      <form data-gm="gm_silenciar"><b>🔇 Silenciar no chat Global</b><input name="p_alvo" placeholder="jogador" required><input name="p_minutos" type="number" min="0" max="525600" placeholder="minutos (0 = liberar)" required><input name="p_motivo" placeholder="motivo"><button class="btn">Aplicar</button></form>
      <p class="mini">Painel completo da administração (campanha, preços, serviços): <a href="#/admin">#/admin</a>.</p></section>`;
  }
  function ligarGM(main) {
    main.querySelectorAll('form[data-gm]').forEach((f) => f.onsubmit = async (e) => {
      e.preventDefault();
      const a = {};
      for (const el of f.elements) {
        if (!el.name) continue;
        if (el.type === 'number') a[el.name] = Math.floor(Number(el.value));
        else if (el.name === 'p_cartas') a[el.name] = el.value.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
        else a[el.name] = el.value.trim();
      }
      if (a.p_cartas && a.p_cartas.some((id) => !DB.carta[id])) { aviso('Carta desconhecida: ' + a.p_cartas.filter((id) => !DB.carta[id]).join(', '), 'erro'); return; }
      if (!confirm(`Confirmar "${f.querySelector('b').textContent}" para ${a.p_alvo}?`)) return;
      try { const r = await rpc(f.dataset.gm, a); aviso('Feito: ' + ((r.jogador && r.jogador.nome) || a.p_alvo), 'ok'); f.reset(); } catch (er) { aviso(er.message, 'erro'); }
    });
  }

  // ------------------------------------------------------------------ atalho no topo com contador de novidades
  async function atalho() {
    const conta = $('#navConta'); if (!conta) return;
    let a = $('#navAmigos');
    if (!a) { a = Object.assign(document.createElement('a'), { id: 'navAmigos', href: '#/amigos', title: 'Amigos, chat e trocas' }); conta.before(a); }
    const s = O.sessao && O.sessao();
    a.hidden = !s; if (!s) return;
    try {
      const r = await rpc('meus_amigos');
      const n = (r.amigos || []).reduce((t, x) => t + (x.nao_lidas || 0) + (x.trocas || 0) + (x.status === 'recebido' ? 1 : 0), 0);
      let x = null; try { x = await rpc('meu_desafio'); } catch (e) { /* sem desafio */ }
      const alerta = x && ((x.status === 'pendente' && x.sou_desafiado) || x.status === 'aceito') ? 1 : 0;
      a.innerHTML = '👥 Amigos' + (n + alerta ? ` <span class="so-badge">${alerta ? '⚔ ' : ''}${n + alerta}</span>` : '');
    } catch (e) { a.textContent = '👥 Amigos'; }
  }
  if (O.CONFIGURADO) {
    setTimeout(atalho, 2500);
    setInterval(atalho, 30000);
    window.addEventListener('hashchange', () => setTimeout(atalho, 600));
  }

  // ------------------------------------------------------------------ estilos
  const css = document.createElement('style');
  css.textContent = `
  .so-gm{color:#4fd8ff;font-weight:700;text-shadow:0 0 6px rgba(79,216,255,.45)}
  .so-verif{display:inline-grid;place-items:center;width:1.05em;height:1.05em;margin-left:.3em;border-radius:50%;background:#1d9bf0;color:#fff;font-size:.72em;font-weight:900;vertical-align:.1em}
  .so-coroa{margin-right:.25em}
  .so-eu{margin:.5em 0 1em;padding:.6em .8em;border:1px solid rgba(217,180,90,.25);border-radius:8px;background:rgba(0,0,0,.25)}
  .so-eu code{font-size:1.05em;color:var(--ouro-claro)}
  .mini-btn{padding:3px 8px;font-size:.75rem}
  .so-add{display:flex;gap:.6em;align-items:flex-end;flex-wrap:wrap;margin-bottom:1em}
  .so-add label{display:flex;flex-direction:column;gap:.3em;flex:1;min-width:220px}
  .so-add input,.so-envio input,.so-gm-painel input,.so-gm-painel select,.so-modal input[type=number],.so-busca,.so-comprar input{background:#140f09;border:1px solid var(--ouro-esc);color:#f4ead3;border-radius:6px;padding:7px 9px}
  .so-lista{display:grid;gap:.5em;margin-bottom:1em}
  .so-amigo{display:flex;align-items:center;gap:.7em;padding:.6em .8em;border:1px solid rgba(217,180,90,.2);border-radius:8px;background:rgba(0,0,0,.25);text-decoration:none;color:inherit}
  a.so-amigo:hover{border-color:var(--ouro)}
  .so-av{font-size:1.4em}
  .so-amigo-nome{flex:1;display:flex;flex-direction:column}
  .so-amigo-nome small{opacity:.6;font-size:.75em}
  .so-badge{background:#c0392b;color:#fff;border-radius:999px;padding:1px 8px;font-size:.75em;font-weight:700}
  .so-badge.troca{background:#7a5a12}
  .so-aviso-troca{border-left:3px solid #c0392b;padding-left:.6em;opacity:.85}
  .so-acoes{display:flex;gap:.5em;flex-wrap:wrap;margin-bottom:.8em}
  .so-chat{height:min(55vh,520px);overflow-y:auto;padding:.6em;border:1px solid rgba(217,180,90,.25);border-radius:8px;background:rgba(0,0,0,.35);display:flex;flex-direction:column;gap:.4em}
  .so-msg{max-width:78%;padding:.45em .7em;border-radius:10px;background:#2a2016}
  .so-msg.eu{align-self:flex-end;background:#3b2c14}
  .so-msg.sis{align-self:center;background:#17222b;border:1px dashed #4fd8ff55;max-width:92%}
  .so-msg p{margin:0;white-space:pre-wrap;word-break:break-word}
  .so-msg small,.so-gmsg small{opacity:.5;font-size:.7em}
  .so-gmsg{padding:.25em .4em;border-radius:6px;word-break:break-word}
  .so-gmsg.oficial{background:rgba(79,216,255,.08);border-left:3px solid #4fd8ff}
  .so-gmsg.eu{background:rgba(217,180,90,.07)}
  .so-x{background:none;border:0;cursor:pointer;opacity:.6}
  .so-envio{display:flex;gap:.5em;margin-top:.6em}
  .so-envio input{flex:1}
  .so-troca{border:1px solid rgba(217,180,90,.35);border-radius:8px;padding:.6em .8em;margin-bottom:.6em;background:rgba(40,28,10,.5)}
  .so-troca.concluida{border-color:#2e8b57}.so-troca.falhou,.so-troca.recusada,.so-troca.cancelada{opacity:.7}
  .so-troca-lados{display:grid;grid-template-columns:1fr 1fr;gap:.8em;margin:.4em 0}
  .so-troca-lados small{display:block;opacity:.65;margin-bottom:.2em}
  .so-ti{display:inline-flex;align-items:center;gap:.3em;margin:0 .5em .3em 0;font-size:.85em}
  .so-ti img{width:26px;height:36px;object-fit:cover;border-radius:3px}
  .so-ciente{display:block;margin:.5em 0;font-size:.85em}
  .so-modal{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:60;display:grid;place-items:center;padding:12px}
  .so-modal-c{background:#1a120a;border:1px solid var(--ouro-esc);border-radius:12px;padding:1em 1.2em;width:min(980px,100%);max-height:92vh;overflow-y:auto}
  .so-busca{width:100%;margin:.4em 0 .8em}
  .so-troca-cols{display:grid;grid-template-columns:1fr 1fr;gap:1em}
  .so-troca-cols>div>label{display:flex;gap:.5em;align-items:center;margin-bottom:.5em}
  .so-picks{display:grid;gap:.3em;max-height:46vh;overflow-y:auto;padding-right:4px}
  .so-pick{display:flex;align-items:center;gap:.5em;padding:.25em .4em;border-radius:6px;background:rgba(0,0,0,.3)}
  .so-pick img{width:34px;height:48px;object-fit:cover;border-radius:3px}
  .so-pick span{flex:1;display:flex;flex-direction:column;font-size:.85em}
  .so-pick small{opacity:.55}
  .so-pick input{width:58px}
  .so-gm-painel form{display:flex;flex-wrap:wrap;gap:.4em;align-items:center;margin:.5em 0;padding:.5em;border:1px solid rgba(79,216,255,.25);border-radius:8px}
  .so-gm-painel form b{width:100%}
  #navAmigos .so-badge{font-size:.65em;padding:0 6px}
  .so-x1{margin:.6em 0;padding:.7em .9em;border:1px solid #c0392b;border-radius:8px;background:linear-gradient(90deg,rgba(120,20,10,.45),rgba(30,15,5,.4))}
  .so-x1 small{opacity:.7}
  .so-rei{display:flex;gap:.8em;align-items:center;margin:.6em 0 1em;padding:.8em 1em;border:1px solid var(--ouro);border-radius:10px;background:radial-gradient(circle at 10% 50%,rgba(217,180,90,.25),rgba(0,0,0,.3))}
  .so-rei>span{font-size:2.4em}.so-rei div{display:flex;flex-direction:column}.so-rei b{font-size:1.3em}.so-rei small{opacity:.7}
  .so-rank{width:100%;border-collapse:collapse}.so-rank th,.so-rank td{padding:.4em .5em;border-bottom:1px solid rgba(217,180,90,.15);text-align:left}.so-rank tr.eu{background:rgba(217,180,90,.1)}
  @media (max-width:700px){.so-troca-cols,.so-troca-lados{grid-template-columns:1fr}}`;
  document.head.append(css);
})();
