/* Modo online: conta, minhas cartas, loja Pix, PvP (Free e Rankeado) e Hall da Fama.
   Usa o Supabase (login, banco e funções do servidor). Configuração em js/config-online.js. */
(function () {
  'use strict';
  const U = window.U, DB = window.DB, M = window.DueloMotor;
  if (!U) return;
  const { esc, $, $$ } = U;
  const CFG = window.ONLINE || {};
  const CONFIGURADO = !!(CFG.url && CFG.chave);
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
  const KEY_DECK = 'databook-tcg-duelo-deck-v1', KEY_PVP = 'databook-tcg-pvp-v1';
  const ler = (k, d) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  const carta = (id) => DB.carta[id] || {};
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const nome = (id) => U.tituloCarta(carta(id));
  const absUrl = (p) => new URL(p, location.href).href;   // url() dentro de variável CSS resolve a partir do .css: usa endereço completo
  const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const MODOS = {
    free: { nome: 'PvP Free', icone: '🎲', desc: 'Cartas recomendadas da sua coleção ou o seu deck montado. Deck pronto só se você tiver o deck. Não conta para o ranking nem para o Hall da Fama.' },
    rankeado: { nome: 'PvP Rankeado', icone: '🏆', desc: 'Vale ELO, ranking da temporada e recompensas. Só cartas da sua coleção (recomendadas, seu deck ou um deck pronto que você tem).' },
    ia: { nome: 'Contra a IA (online)', icone: '🤖', desc: 'Duelo contra a IA jogado no servidor: conta para as missões da campanha. Qualquer deck pronto liberado, para conhecer o poder das cartas. Sem ELO.' },
  };
  const NIVEIS_IA = { facil: 'Fácil', normal: 'Normal', expert: 'Expert' };

  let sb = null, sessao = null, perfil = null, iniciando = null;

  // ------------------------------------------------------------------ cliente Supabase (carregado só quando preciso)
  function carregarLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = LIB; s.async = true; s.onload = ok;
      s.onerror = () => erro(new Error('Não foi possível carregar o módulo online. Verifique sua internet.'));
      document.head.append(s);
    });
  }
  function cliente() {
    if (!CONFIGURADO) return Promise.reject(new Error('O modo online ainda não foi configurado.'));
    if (iniciando) return iniciando;
    iniciando = (async () => {
      await carregarLib();
      sb = window.supabase.createClient(CFG.url, CFG.chave, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      // aberto pelo jogo instalado (.exe/.apk): ?app=… marca a origem; ?th=… é um passe de uso único (função sso)
      // trocado por uma sessão própria deste navegador. O passe sai da barra de endereço na hora.
      const mApp = /[?&]app=(windows|android)/.exec(location.hash), mTh = /[?&]th=([^&]+)/.exec(location.hash);
      if (mApp) { try { sessionStorage.setItem('lb_app', mApp[1]); } catch (e) { /* */ } }
      if (mTh) {
        history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/[?&]th=[^&]+/, '').replace(/[?&]app=[a-z]+/, '').replace(/\?$/, ''));
        try { await sb.auth.verifyOtp({ token_hash: decodeURIComponent(mTh[1]), type: 'magiclink' }); } catch (e) { console.warn('passe do jogo recusado', e); }
      }
      const { data } = await sb.auth.getSession();
      sessao = data.session;
      if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
      sb.auth.onAuthStateChange((ev, s) => {
        const mudou = (s && s.user.id) !== (sessao && sessao.user.id);
        sessao = s; if (mudou) perfil = null;
        topo();
        if (ev === 'PASSWORD_RECOVERY') location.hash = '#/conta/nova-senha';
      });
      topo(); lobbyNaEntrada();
      return sb;
    })();
    iniciando.catch(() => { iniciando = null; });
    return iniciando;
  }
  async function meuPerfil(forcar) {
    await cliente();
    if (!sessao) return null;
    if (perfil && !forcar) return perfil;
    const { data } = await sb.from('perfis').select('*').eq('id', sessao.user.id).maybeSingle();
    perfil = data; topo();
    return perfil;
  }
  async function chamar(fn, corpo) {
    await cliente();
    const { data, error } = await sb.functions.invoke(fn, { body: corpo });
    if (error) {
      let msg = error.message;
      try { const j = await error.context.json(); msg = j.erro || msg; } catch (e) { /* sem corpo */ }
      throw new Error(msg);
    }
    if (data && data.erro) throw new Error(data.erro);
    return data;
  }

  // ------------------------------------------------------------------ topo (link da conta)
  function topo() {
    const a = $('#navConta'); if (!a) return;
    a.hidden = !CONFIGURADO;
    a.textContent = sessao ? (perfil ? '👤 ' + perfil.apelido : '👤 Minha conta') : 'Entrar';
    if (sessao && !perfil && sb) meuPerfil().catch(() => {});
    // "Voltar para o Lobby": ao lado da conta, só para quem está logado
    let l = $('#navLobby');
    if (!l) {
      l = Object.assign(document.createElement('a'), { id: 'navLobby', href: '#/lobby', textContent: '🏰 Lobby', title: 'Voltar para o Vaníres Lobby' });
      a.before(l);
      // no meio de uma partida, a trava de partida (js/trava-partida.js) pergunta "Abandonar a partida?"
    }
    l.hidden = !sessao;
  }
  // quem já tem sessão e abre o site pela porta da frente vai direto ao Lobby (uma vez por visita)
  function lobbyNaEntrada() {
    try {
      if (!sessao || sessionStorage.getItem('lb_entrada')) return;
      sessionStorage.setItem('lb_entrada', '1');
      if (location.hash === '' || location.hash === '#' || location.hash === '#/') location.hash = '#/lobby';
    } catch (e) { /* sem armazenamento */ }
  }
  document.addEventListener('DOMContentLoaded', topo);
  // sessão salva ou volta do e-mail de confirmação: liga o cliente já na abertura
  try {
    if (CONFIGURADO && (/[?&]code=/.test(location.search) || Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)))) cliente().catch(() => {});
  } catch (e) { /* sem armazenamento */ }

  // ------------------------------------------------------------------ utilidades de página
  const emBreve = (main) => { main.innerHTML = `<section class="painel on-aviso"><h1>Modo online</h1><p>O modo online (conta, coleção, loja, PvP e Hall da Fama) está chegando. Enquanto isso, faça o <a href="#/duelo/tutorial">Tutorial</a> e jogue a <a href="#/guerra">Guerra do Renegado</a>.</p></section>`; };
  const carregando = (main, txt) => { main.innerHTML = `<p class="on-carregando">${esc(txt || 'Carregando…')}</p>`; };
  const erroPagina = (main, e) => { main.innerHTML = `<section class="painel"><h2>Não foi possível carregar</h2><p>${esc(e.message || String(e))}</p><p><button class="btn" type="button" onclick="location.reload()">Tentar de novo</button></p></section>`; };
  function pagina(fn, opts) {
    return async (main, params, query) => {
      if (!CONFIGURADO) return emBreve(main);
      carregando(main);
      try {
        await cliente();
        if (opts && opts.login && !sessao) { pedirLogin(main, opts.login); return; }
        await fn(main, params, query);
      } catch (e) { console.error(e); erroPagina(main, e); }
    };
  }
  function pedirLogin(main, motivo) {
    main.innerHTML = `<section class="painel on-aviso"><h1>Entre na sua conta</h1><p>${esc(motivo)}</p><p><a class="btn dl-grande" href="#/conta?volta=${encodeURIComponent(location.hash.slice(1))}">Entrar ou criar conta</a></p></section>`;
  }
  function aviso(msg, tipo) {
    const t = $('#onToast') || Object.assign(document.createElement('div'), { id: 'onToast' });
    if (!t.isConnected) document.body.append(t);
    t.className = 'dl-toast on-toast ' + (tipo || ''); t.textContent = msg;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { t.className = 'dl-toast on-toast oculto'; }, 4500);
  }
  const cabecalho = (titulo, sub) => `<p class="mini"><a href="#/online">← Online</a></p><h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}`;

  // ------------------------------------------------------------------ HUB
  U.rota(/^\/online$/, async (main) => {
    const cards = [
      ['#/duelo/tutorial', '🎓', 'Tutorial', 'Primeira vez? Aprenda a jogar passo a passo antes de enfrentar outros jogadores.'],
      ['#/campanha', '📜', 'Campanha e missões', 'A Guerra entre Fozag e Minaga: missões, Mochila do Novato e decks gratuitos.'],
      ['#/pvp', '⚔', 'Jogar online', 'Enfrente outros jogadores (Free ou Rankeado) ou a IA no servidor.'],
      ['#/minhas-cartas', '🂠', 'Minhas cartas', 'Sua coleção oficial, usada no PvP Rankeado.'],
      ['#/loja', '🛒', 'Loja', 'Loja do TCG, loja do Origin Survival e Diamantes.'],
      ['#/hall-da-fama', '👑', 'Hall da Fama', 'Ranking da temporada e campeões.'],
      ['#/amigos', '👥', 'Amigos e trocas', 'Adicione amigos por nome ou ID, converse e troque cartas e Diamantes.'],
      ['#/rei-do-x1', '⚔', 'Rei do X1', 'Desafie amigos para um X1 e dispute o ranking Rei do X1 (fora do Rankeado).'],
      ['#/global', '📣', 'Chat Global', 'Fale com todos os jogadores usando Megafones (1 Megafone = 1 💎).'],
      ['#/conta', '👤', 'Minha conta', 'Entrar, criar conta, apelido e estatísticas.'],
      ['#/perfil', '🧍', 'Meu perfil', 'Foto de perfil, data de nascimento e o seu personagem personalizado.'],
    ];
    main.innerHTML = `
      <section class="dl-heroi" style="background-image:linear-gradient(90deg,rgba(10,7,4,.92),rgba(10,7,4,.55)),url(assets/arenas/arena-1.webp)">
        <div><p class="mini">Confronto dos Clãs online</p><h1>Arena Online</h1>
        <p>Crie sua conta, monte sua coleção oficial, enfrente jogadores de verdade e dispute o topo do Hall da Fama a cada temporada.</p>
        ${CONFIGURADO ? '' : '<p class="chip ouro">Em breve</p>'}</div>
      </section>
      <div class="on-hub">${cards.map(([h, i, t, d]) => `<a class="on-hub-c" href="${h}"><span>${i}</span><b>${t}</b><small>${d}</small></a>`).join('')}</div>
      <p class="mini">Ao usar o modo online você concorda com os <a href="#/termos">Termos de Uso</a> e a <a href="#/privacidade">Política de Privacidade</a>.</p>`;
  });

  // ------------------------------------------------------------------ CONTA
  U.rota(/^\/conta$/, pagina(async (main, _p, query) => {
    const volta = query.volta && query.volta.startsWith('/') ? '#' + query.volta : '';
    if (!sessao) return telaEntrar(main, volta);
    const P = await meuPerfil(true);
    const { data: rk } = await sb.from('ranking').select('posicao').eq('id', sessao.user.id).maybeSingle();
    let PE = null; try { const { data } = await sb.rpc('meu_presente_email'); PE = data; } catch (e) { /* sem o presente no servidor */ }
    main.innerHTML = `${cabecalho('Minha conta')}
      ${PE && PE.logado && !PE.resgatado ? `<section class="painel on-presente-email"><span class="on-pe-ico">🎁</span><div>
        <h2>${PE.confirmado ? 'E-mail confirmado: seu Booster Gold chegou!' : 'Confirme seu e-mail e ganhe 1 Booster Gold'}</h2>
        <p>${PE.confirmado ? 'Obrigado por confirmar o e-mail da sua conta. Abra agora o seu Booster Gold de presente.' : 'Abra o e-mail que enviamos e clique no link de confirmação. Depois volte aqui para abrir o seu Booster Gold.'}</p>
        <p class="mini">Presente vinculado à conta: o booster e as cartas não podem ser trocados.</p>
        ${PE.confirmado ? '<button class="btn dl-grande" type="button" id="peAbrir">🎁 Abrir meu Booster Gold</button>' : ''}</div></section>` : ''}
      <div class="grade dl-grade2">
        <section class="painel"><h2>Perfil</h2>
          ${window.Avatar ? `<a class="av-mini-perfil" href="#/perfil"><canvas id="contaAvatar" width="120" height="180"></canvas><span><b>🧍 Meu personagem e foto</b><small>Escolha a foto de perfil, a data de nascimento e personalize o seu personagem.</small></span></a>` : ''}
          <form id="fApelido" class="on-form"><label>Apelido (aparece no ranking)<input id="apelido" maxlength="24" required value="${esc(P ? P.apelido : '')}"></label><button class="btn" type="submit">Salvar apelido</button></form>
          <p class="mini">Conta: ${esc(sessao.user.email || '')}</p>
          <p><button class="btn sec" id="sair" type="button">Sair da conta</button></p>
        </section>
        <section class="painel"><h2>Estatísticas</h2>
          <div class="dl-placar-mini on-stats">
            <div class="numero"><b>${P ? P.elo : 1000}</b><span>ELO</span></div>
            <div class="numero"><b>${rk ? rk.posicao + 'º' : '—'}</b><span>no ranking</span></div>
            <div class="numero"><b>${P ? P.rank_vitorias : 0}<small>/${P ? P.rank_vitorias + P.rank_derrotas : 0}</small></b><span>vitórias rankeadas</span></div>
            <div class="numero"><b>${P ? P.vitorias : 0}<small>/${P ? P.vitorias + P.derrotas : 0}</small></b><span>vitórias no total</span></div>
          </div>
          <p><a class="btn" href="#/pvp">⚔ Jogar online</a> <a class="btn sec" href="#/campanha">📜 Campanha</a> <a class="btn sec" href="#/minhas-cartas">Minhas cartas</a>${P && P.admin ? ' <a class="btn sec" href="#/admin">⚙ Painel admin</a>' : ''}</p>
        </section>
      </div>
      <section class="painel"><h2>Seus dados</h2><p class="mini">Guardamos só o necessário para o jogo: e-mail de login, apelido, coleção, partidas e pedidos. Para corrigir ou excluir sua conta, veja a <a href="#/privacidade">Política de Privacidade</a>.</p></section>`;
    $('#fApelido', main).addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = $('#apelido', main).value.trim();
      if (v.length < 3) return aviso('O apelido precisa de pelo menos 3 letras.', 'erro');
      const { error } = await sb.from('perfis').update({ apelido: v }).eq('id', sessao.user.id);
      if (error) aviso('Não foi possível salvar: ' + error.message, 'erro'); else { await meuPerfil(true); aviso('Apelido salvo.'); }
    });
    $('#sair', main).addEventListener('click', async () => { await sb.auth.signOut(); perfil = null; U.navegar(); });
    const cvA = $('#contaAvatar', main);
    if (cvA) window.Avatar.desenhar(cvA, P && P.personagem);
    const pe = $('#peAbrir', main);
    if (pe) pe.addEventListener('click', async () => {
      pe.disabled = true;
      try { const { data, error } = await sb.rpc('resgatar_presente_email'); if (error) throw error; abrirPresente((data && data.boosters) || []); }
      catch (e) { aviso(e.message || String(e), 'erro'); pe.disabled = false; }
    });
  }));

  // campo de senha com o "olhinho" para mostrar/esconder o que foi digitado
  const campoSenha = (id, rotulo, auto) => `<label>${rotulo}<span class="on-senha"><input id="${id}" type="password" minlength="8" required autocomplete="${auto}">`
    + `<button type="button" class="on-olho" data-olho="${id}" aria-label="Mostrar senha" title="Mostrar senha" aria-pressed="false">👁</button></span></label>`;
  function ligarOlhos(raiz) {
    $$('[data-olho]', raiz).forEach((b) => b.addEventListener('click', () => {
      const i = $('#' + b.dataset.olho, raiz); const ver = i.type === 'password';
      i.type = ver ? 'text' : 'password';
      b.textContent = ver ? '🙈' : '👁'; b.setAttribute('aria-pressed', String(ver));
      b.title = ver ? 'Esconder senha' : 'Mostrar senha'; b.setAttribute('aria-label', b.title);
      i.focus();
    }));
  }
  function telaEntrar(main, volta) {
    let aba = 'entrar';
    const desenhar = () => {
      main.innerHTML = `${cabecalho('Entrar no Confronto dos Clãs')}
      <section class="painel on-login">
        <div class="chips" role="tablist">
          <button type="button" class="btn ${aba === 'entrar' ? '' : 'sec'}" data-aba="entrar">Entrar</button>
          <button type="button" class="btn ${aba === 'criar' ? '' : 'sec'}" data-aba="criar">Criar conta</button>
          <button type="button" class="btn ${aba === 'esqueci' ? '' : 'sec'}" data-aba="esqueci">Esqueci a senha</button>
        </div>
        <form id="fConta" class="on-form">
          ${aba === 'criar' ? '<label>Apelido (aparece no ranking)<input id="cApelido" maxlength="24" minlength="3" required autocomplete="nickname"></label>' : ''}
          <label>E-mail<input id="cEmail" type="email" required autocomplete="email"></label>
          ${aba !== 'esqueci' ? campoSenha('cSenha', 'Senha', aba === 'criar' ? 'new-password' : 'current-password') : ''}
          ${aba === 'criar' ? campoSenha('cSenha2', 'Confirmar senha', 'new-password') + '<p class="mini">Use pelo menos 8 caracteres, com letras e números.</p><p class="on-pe-aviso">🎁 Confirme o seu e-mail e ganhe <b>1 Booster Gold</b> de presente!</p>' : ''}
          ${aba === 'criar' ? '<label class="on-check"><input id="cTermos" type="checkbox" required> Li e aceito os <a href="#/termos" target="_blank">Termos de Uso</a> e a <a href="#/privacidade" target="_blank">Política de Privacidade</a>. Menores de 18 anos precisam da autorização do responsável.</label>' : ''}
          <button class="btn dl-grande" type="submit">${{ entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Enviar link para trocar a senha' }[aba]}</button>
          <p class="mini" id="cMsg" role="status"></p>
        </form>
      </section>`;
      $$('[data-aba]', main).forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba; desenhar(); }));
      ligarOlhos(main);
      $('#fConta', main).addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = $('#cMsg', main), bt = $('button[type=submit]', main);
        if (aba === 'criar' && $('#cSenha', main).value !== $('#cSenha2', main).value) {
          msg.textContent = '⚠ As senhas não são iguais. Digite a mesma senha nos dois campos.'; $('#cSenha2', main).focus(); return;
        }
        const email = $('#cEmail', main).value.trim();
        const destino = location.origin + location.pathname + '#/conta';
        bt.disabled = true; msg.textContent = 'Aguarde…';
        try {
          if (aba === 'entrar') {
            const { error } = await sb.auth.signInWithPassword({ email, password: $('#cSenha', main).value });
            if (error) throw new Error(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : /confirm/i.test(error.message) ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.' : error.message);
            await meuPerfil(true);
            location.hash = volta || '#/conta'; if (!volta) U.navegar();
          } else if (aba === 'criar') {
            const apelido = $('#cApelido', main).value.trim();
            const { data, error } = await sb.auth.signUp({ email, password: $('#cSenha', main).value, options: { data: { apelido }, emailRedirectTo: destino } });
            if (error) throw new Error(/registered|exists/i.test(error.message) ? 'Este e-mail já tem conta. Use "Entrar".' : /password/i.test(error.message) ? 'Senha fraca: use pelo menos 8 caracteres, com letras e números.' : error.message);
            if (data.session) { await meuPerfil(true); location.hash = volta || '#/conta'; U.navegar(); return; }
            msg.textContent = '✔ Conta criada! Abra o e-mail que enviamos e clique no link para confirmar. 🎁 Confirmando o e-mail você ganha 1 Booster Gold de presente: depois de entrar, abra em Minha conta.';
          } else {
            const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: destino });
            if (error) throw error;
            msg.textContent = '✔ Se este e-mail tiver conta, enviamos um link para criar uma nova senha.';
          }
        } catch (err) { msg.textContent = '⚠ ' + (err.message || err); }
        bt.disabled = false;
      });
    };
    desenhar();
  }

  U.rota(/^\/conta\/nova-senha$/, pagina(async (main) => {
    main.innerHTML = `${cabecalho('Nova senha')}<section class="painel on-login"><form id="fSenha" class="on-form">
      ${campoSenha('nSenha', 'Nova senha', 'new-password')}${campoSenha('nSenha2', 'Confirmar nova senha', 'new-password')}
      <button class="btn" type="submit">Salvar nova senha</button><p class="mini" id="nMsg" role="status"></p></form></section>`;
    ligarOlhos(main);
    $('#fSenha', main).addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#nSenha', main).value !== $('#nSenha2', main).value) { $('#nMsg', main).textContent = '⚠ As senhas não são iguais.'; return; }
      const { error } = await sb.auth.updateUser({ password: $('#nSenha', main).value });
      $('#nMsg', main).textContent = error ? '⚠ ' + error.message : '✔ Senha alterada.';
      if (!error) setTimeout(() => { location.hash = '#/conta'; }, 1200);
    });
  }, { login: 'Abra o link do e-mail de troca de senha neste navegador.' }));

  // ------------------------------------------------------------------ MINHAS CARTAS
  async function minhaColecao() {
    const { data, error } = await sb.from('colecao').select('carta_id, qtd').eq('user_id', sessao.user.id);
    if (error) throw error;
    return Object.fromEntries((data || []).map((r) => [r.carta_id, r.qtd]));
  }
  U.rota(/^\/minhas-cartas$/, pagina(async (main) => {
    const col = await minhaColecao();
    const ids = Object.keys(col).sort((a, b) => (carta(a).ordem || 0) - (carta(b).ordem || 0));
    const total = ids.reduce((a, id) => a + col[id], 0);
    main.innerHTML = `${cabecalho('Minhas cartas', `${ids.length} cartas diferentes · ${total} no total. Essas são as cartas oficiais da sua conta: elas liberam o deck próprio no PvP Rankeado.`)}
      ${ids.length ? `<div class="on-colecao">${ids.map((id) => `<a class="on-carta" href="#/carta/${esc(id)}" title="${esc(nome(id))}"><img src="${esc(thumb(id))}" alt="${esc(nome(id))}" loading="lazy">${col[id] > 1 ? `<span class="dl-qtd">${col[id]}</span>` : ''}<small>${esc(nome(id))}</small></a>`).join('')}</div>`
        : '<section class="painel"><p>Você ainda não tem cartas na conta. Ganhe recompensas no ranking ou visite a <a href="#/loja">Loja</a>. Enquanto isso, o PvP Free e os decks prontos estão liberados para todos.</p></section>'}
      <p><a class="btn" href="#/duelo/montar">✎ Montar deck</a> <a class="btn sec" href="#/pvp">⚔ Jogar PvP</a> <a class="btn sec" href="#/loja">🛒 Loja</a></p>`;
  }, { login: 'Entre para ver as cartas da sua conta.' }));

  // ------------------------------------------------------------------ LOJA
  // #/loja → escolha da loja (TCG ou Origin Survival) e pacotes de Diamantes; #/loja/tcg e #/loja/origem.
  // Preço, saldo e entrega são sempre decididos no servidor (funções loja_tcg_comprar / loja_origem_comprar).
  const meuSaldo = async () => { if (!sessao) return null; try { return (await rpc('minha_carteira')).saldo; } catch (e) { return null; } };
  const diam = (n) => `💎 ${Number(n).toLocaleString('pt-BR')}`;
  const novaChave = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 14)).toLowerCase();
  const pacoteCard = (p) => `<article class="painel lj-pacote lj-p-${esc(p.id)}">
      <span class="lj-gema" aria-hidden="true">💎</span><h3>${esc(p.nome)}</h3>
      <p class="lj-qtd">${Number(p.diamantes).toLocaleString('pt-BR')} <small>Diamantes</small></p><p class="mini">${esc(p.descricao || '')}</p>
      <p class="on-preco">${reais(p.preco_centavos)}</p>
      <button class="btn dl-grande" type="button" data-comprar="${esc(p.id)}">Comprar com Pix</button></article>`;
  const saldoChip = (s) => (s == null ? '' : `<span class="chip ouro lj-saldo" title="Saldo da Conta Vaníres">Seu saldo: <b>${diam(s)}</b></span>`);

  // aviso de saldo curto, com atalho para os pacotes de Diamantes (seção #diamantes da página de lojas)
  const semDiamantes = (falta) => `<div class="lj-sem"><p class="on-erro"><b>Seus Diamantes são insuficientes.</b>${falta ? ` Faltam ${diam(falta)}.` : ''}</p>
    <p>Compre um pacote de Diamantes com Pix e volte para concluir a compra.</p>
    <p><a class="btn dl-grande" href="#/loja?ver=diamantes" data-ir-diamantes>💎 Ir para a loja de Diamantes</a></p></div>`;

  // confirmação de compra com Diamantes: uma chave por confirmação → clique duplo ou rede instável nunca cobra duas vezes
  function confirmarDiamantes({ titulo, preco, saldo, nota, fazer }) {
    const chave = novaChave();
    const falta = saldo != null && saldo < preco;
    U.abrirModal(`<div class="modal-caixa lj-conf" role="dialog" aria-modal="true" aria-label="Confirmar compra">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>Comprar com Diamantes</h2><p><b>${esc(titulo)}</b></p>
      <p class="on-preco">${diam(preco)}</p>
      <p class="mini">Seu saldo: ${saldo == null ? '—' : diam(saldo)}${saldo != null && !falta ? ` · depois da compra: ${diam(saldo - preco)}` : ''}</p>
      ${nota ? `<p class="mini">${nota}</p>` : ''}
      <div id="ljCorpo">${falta ? semDiamantes(preco - saldo)
        : `<p><button class="btn dl-grande" type="button" id="ljOk">Confirmar compra</button> <button class="btn sec" type="button" id="ljNao">Cancelar</button></p>`}</div></div>`);
    const nao = $('#ljNao'); nao && nao.addEventListener('click', () => U.fecharModal());
    const fecharAoIr = () => $$('[data-ir-diamantes]').forEach((a) => a.addEventListener('click', () => U.fecharModal()));
    fecharAoIr();
    const ok = $('#ljOk');
    ok && ok.addEventListener('click', async () => {
      ok.disabled = true; ok.textContent = 'Comprando…';
      try { await fazer(chave, $('#ljCorpo')); }
      catch (e) {
        const c = $('#ljCorpo'); if (c) c.innerHTML = /insuficiente/i.test(e.message) ? semDiamantes() : `<p class="on-erro">${esc(e.message)}</p>`;
        fecharAoIr();
      }
    });
  }

  U.rota(/^\/loja$/, pagina(async (main, _p, query) => {
    if (query.aba) return lojaTCG(main, query);          // links antigos (#/loja?aba=…) continuam indo para a loja do TCG
    const [{ data: pacotes, error }, saldo] = await Promise.all([sb.from('produtos').select('*').eq('ativo', true).eq('tipo', 'diamantes').order('ordem'), meuSaldo()]);
    if (error) throw error;
    main.innerHTML = `${cabecalho('Loja', 'Escolha a loja. Os Diamantes da sua Conta Vaníres valem nas duas.')}
      ${saldoChip(saldo)}
      <div class="lj-escolha">
        <a class="lj-loja" href="#/loja/tcg" style="--fundo:url('${absUrl('assets/arenas/arena-2.webp')}')"><img src="assets/ui/logo.webp" alt="" loading="lazy">
          <b>Loja do TCG</b><small>Boosters, decks e cartas avulsas. Pague com Pix ou com Diamantes.</small><span class="btn">Entrar na loja do TCG</span></a>
        <a class="lj-loja" href="#/loja/origem" style="--fundo:url('${absUrl('assets/lobby/origem_fundo.jpg')}')"><img src="assets/lobby/origem_logo.png" alt="" loading="lazy">
          <b>Loja do Origin Survival</b><small>Equipamentos, armas e bolsas da temporada, e o Item Raro, que só sai nesta temporada.</small><span class="btn">Entrar na loja do Origin Survival</span></a>
      </div>
      <section class="lj-diamantes" id="diamantes"><h2>💎 Diamantes</h2>
        <p>Compre Diamantes com Pix e use nas duas lojas. Eles entram na sua conta assim que o pagamento é confirmado. Quanto maior o pacote, maior o bônus.</p>
        <div class="lj-pacotes">${(pacotes || []).map(pacoteCard).join('')}</div>
        <p class="mini">O mesmo saldo vale no TCG e em A Origem. Compras por menores de 18 anos precisam da autorização do responsável. Direito de arrependimento: veja os <a href="#/termos">Termos de Uso</a>.</p>
      </section>`;
    $$('[data-comprar]', main).forEach((b) => b.addEventListener('click', () => {
      if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja'); return; }
      comprar(pacotes.find((p) => p.id === b.dataset.comprar), b);
    }));
    if (query.ver === 'diamantes') setTimeout(() => { const d = $('#diamantes', main); d && d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
  }));
  U.rota(/^\/loja\/tcg$/, pagina((main, _p, query) => lojaTCG(main, query)));

  async function lojaTCG(main, query) {
    const [{ data: prods, error }, saldo0] = await Promise.all([sb.from('produtos').select('*').eq('ativo', true).order('ordem'), meuSaldo()]);
    if (error) throw error;
    let saldo = saldo0;
    let pedidos = [];
    if (sessao) { const r = await sb.from('pedidos').select('id, produto_id, valor_centavos, status, criado_em, cartas_recebidas, metodo, diamantes').order('criado_em', { ascending: false }).limit(10); pedidos = r.data || []; }
    const STATUS = { pendente: 'Aguardando pagamento', pago: 'Pago', cancelado: 'Cancelado', expirado: 'Expirado' };
    const pacotes = prods.filter((p) => p.tipo === 'diamantes');
    const boosters = prods.filter((p) => p.tipo === 'booster');
    const decks = prods.filter((p) => p.tipo !== 'carta' && p.tipo !== 'booster' && p.tipo !== 'diamantes' && p.tipo !== 'passe');
    const botaoDiam = (p, cls) => (p.preco_diamantes ? `<button class="btn sec ${cls || ''}" type="button" data-diam="${esc(p.id)}" title="Pagar com Diamantes">${diam(p.preco_diamantes)}</button>` : '');
    const avulsas = prods.filter((p) => p.tipo === 'carta' && (p.cartas || []).length === 1).map((p) => ({ p, id: p.cartas[0], c: carta(p.cartas[0]) }));
    const RAR = { UL: 'Ultra Lendária', U: 'Única', UR: 'Ultra Rara', SR: 'Super Rara', R: 'Rara', C: 'Comum' };
    // ---- skins do personagem (19/12/2026): peças com preço em Diamantes, compradas pelo servidor (avatar_comprar)
    const AV = window.Avatar;
    let skins = [], meusAv = new Set(), persAv = null;
    if (AV) {
      const { data: pr } = await sb.from('avatar_itens').select('id, preco_diamantes').not('preco_diamantes', 'is', null);
      skins = (pr || []).filter((r) => AV.itens[r.id]).map((r) => Object.assign({ id: r.id, preco: r.preco_diamantes }, AV.itens[r.id]));
      if (sessao) { try { const a = await rpc('meu_avatar'); meusAv = new Set(a.meus || []); persAv = a.personagem ? AV.normalizar(a.personagem) : null; } catch (e) { /* sem perfil */ } }
    }
    const RAR_AV = { incomum: ['Incomum', '#4caf50'], rara: ['Rara', '#3d8bfd'], especial: ['Especial', '#b05cff'], lendaria: ['Lendária', '#f0a020'] };
    const SLOT_AV = { cabelo: '💇 Cabelos', roupa: '👕 Roupas', cabeca: '⛑ Elmos e máscaras' };
    const ABAS = ['boosters', 'decks', 'cartas', 'skins', 'diamantes'].filter((a) => a === 'cartas' || (a === 'boosters' ? boosters : a === 'decks' ? decks : a === 'skins' ? skins : pacotes).length);
    const f = { aba: ABAS.includes(query.aba) ? query.aba : ABAS[0], q: query.q || '', rar: query.rar || '', cla: query.cla || '', ord: query.ord || 'preco-desc', n: 60,
      sx: query.sx || (persAv && persAv.sexo) || 'm', slot: query.slot || '', srar: query.srar || '' };
    const htmlSkins = () => {
      const l = skins.filter((s) => s.sexo === f.sx && (!f.slot || s.slot === f.slot) && (!f.srar || s.raridade === f.srar))
        .sort((a, b) => (Object.keys(SLOT_AV).indexOf(a.slot) - Object.keys(SLOT_AV).indexOf(b.slot)) || (b.preco - a.preco));
      const chip = (k, v, rot) => `<button type="button" class="btn ${f[k] === v ? '' : 'sec'}" data-fsk="${k}" data-v="${v}">${rot}</button>`;
      return `<p>Visual do seu personagem: aparece no seu Perfil e como general no palco das partidas. Só aparência, nenhuma vantagem no jogo.
        ${sessao ? '<a href="#/perfil">Abrir meu Perfil</a> para vestir o que você já tem.' : ''}</p>
        <div class="chips">${chip('sx', 'm', '♂ Masculino')}${chip('sx', 'f', '♀ Feminino')}</div>
        <div class="chips">${chip('slot', '', 'Tudo')}${Object.entries(SLOT_AV).filter(([k]) => skins.some((s) => s.slot === k)).map(([k, v]) => chip('slot', k, v)).join('')}</div>
        <div class="chips">${chip('srar', '', 'Todas as raridades')}${Object.entries(RAR_AV).map(([k, [n]]) => chip('srar', k, n)).join('')}</div>
        <p class="mini">${l.length} peças. A prévia mostra a peça no ${persAv && persAv.sexo === f.sx ? 'seu personagem' : 'personagem padrão'}.</p>
        <div class="lj-skins">${l.map((s) => { const [rn, rc] = RAR_AV[s.raridade] || ['', '#999'], dono = meusAv.has(s.id);
          return `<article class="lj-skin" style="--r:${rc}"><canvas width="160" height="${s.slot === 'roupa' ? 240 : 190}" data-skin="${esc(s.id)}"></canvas>
            <b>${esc(s.nome)}</b><small style="color:${rc}">${rn}${s.tingivel ? ' · muda de cor' : ''}</small>
            <p class="lj-botoes">${dono ? '<span class="chip ok">✔ Sua</span>' : `<button class="btn" type="button" data-skin-comprar="${esc(s.id)}">${diam(s.preco)}</button>`}</p></article>`; }).join('') || '<p class="muted">Nenhuma peça com esses filtros.</p>'}</div>`;
    };
    const pintarSkins = () => {
      $$('canvas[data-skin]', main).forEach((cv) => {
        const s = AV.itens[cv.dataset.skin]; if (!s) return;
        const base = persAv && persAv.sexo === s.sexo ? Object.assign({}, persAv) : AV.normalizar(AV.PADRAO[s.sexo]);
        delete base['cor_' + s.slot]; base[s.slot] = cv.dataset.skin;
        AV.desenhar(cv, base, s.slot === 'roupa' ? null : AV.CABECA);
      });
    };
    const col = sessao ? await minhaColecao().catch(() => ({})) : {};
    const filtrar = () => {
      const lista = avulsas.filter(({ c, p }) => {
        if (f.rar && (c.raridade || '-') !== f.rar) return false;
        if (f.cla && c.cla !== f.cla) return false;
        if (f.q && !U.norm(p.nome + ' ' + (c.codigo || '')).includes(U.norm(f.q))) return false;
        return true;
      });
      const ord = { 'preco-desc': (a, b) => b.p.preco_centavos - a.p.preco_centavos, 'preco-asc': (a, b) => a.p.preco_centavos - b.p.preco_centavos, nome: (a, b) => a.p.nome.localeCompare(b.p.nome, 'pt-BR') }[f.ord];
      return ord ? lista.sort(ord) : lista;
    };
    const desenhar = () => {
      U.setQuery({ aba: f.aba, q: f.q, rar: f.rar, cla: f.cla, ord: f.ord === 'preco-desc' ? '' : f.ord, sx: f.aba === 'skins' ? f.sx : '', slot: f.aba === 'skins' ? f.slot : '', srar: f.aba === 'skins' ? f.srar : '' });
      const lista = f.aba === 'cartas' ? filtrar() : [];
      main.innerHTML = `<p class="mini"><a href="#/loja">← Lojas</a></p><h1>Loja do TCG</h1>
      <p>Boosters e decks: pague com Pix ou com Diamantes. Cartas avulsas: só com os Diamantes da sua Conta Vaníres. As cartas entram na sua conta assim que a compra é confirmada. Decks e cartas avulsas têm conteúdo fixo; os Boosters são sorteados, com as chances informadas antes da compra.</p>
      ${saldoChip(saldo)}
      <div class="chips on-abas" role="tablist">
        ${boosters.length ? `<button type="button" class="btn ${f.aba === 'boosters' ? '' : 'sec'}" data-aba="boosters">✨ Boosters (${boosters.length})</button>` : ''}
        ${decks.length ? `<button type="button" class="btn ${f.aba === 'decks' ? '' : 'sec'}" data-aba="decks">📦 Decks (${decks.length})</button>` : ''}
        <button type="button" class="btn ${f.aba === 'cartas' ? '' : 'sec'}" data-aba="cartas">🂠 Cartas avulsas (${avulsas.length})</button>
        ${skins.length ? `<button type="button" class="btn ${f.aba === 'skins' ? '' : 'sec'}" data-aba="skins">🧍 Skins (${skins.length})</button>` : ''}
        ${pacotes.length ? `<button type="button" class="btn ${f.aba === 'diamantes' ? '' : 'sec'}" data-aba="diamantes">💎 Diamantes</button>` : ''}
      </div>
      ${f.aba === 'skins' ? htmlSkins() : f.aba === 'diamantes' ?`<p>Diamantes comprados com Pix valem nesta loja e na loja do Origin Survival. Quanto maior o pacote, maior o bônus.</p>
        <div class="lj-pacotes">${pacotes.map(pacoteCard).join('')}</div>`
      : f.aba === 'boosters' ? `<div class="on-boosters">${boosters.map((p) => `<article class="painel on-booster ${p.id.includes('gold') ? 'gold' : ''}">
        <img src="${esc(p.imagem)}" alt="Pacote ${esc(p.nome)}" loading="lazy">
        <div class="on-booster-txt"><h3>${esc(p.nome)}</h3><p>${esc(p.descricao || '')}</p>
        <p class="on-preco">${reais(p.preco_centavos)}${p.preco_diamantes ? ` <small>ou</small> ${diam(p.preco_diamantes)}` : ''} <small>· 6 cartas</small></p>
        <p class="lj-botoes"><button class="btn dl-grande" type="button" data-comprar="${esc(p.id)}">Comprar com Pix</button> ${botaoDiam(p, 'dl-grande')}</p>
        ${tabelaChances(p, RAR)}</div></article>`).join('')}</div>
        <p class="mini">Cada pacote é sorteado no servidor no momento em que a compra é confirmada (Pix ou Diamantes), com as mesmas chances. Cartas que você já tem somam cópias na sua coleção.</p>`
      : f.aba === 'decks' ? `<div class="on-loja">${decks.map((p) => `<article class="painel on-prod">
        ${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy">` : ''}
        <h3>${esc(p.nome)}</h3><p>${esc(p.descricao || '')}</p>
        <details><summary>Ver as ${(p.cartas || []).length} cartas</summary><ul class="dl-lista">${Object.entries((p.cartas || []).reduce((a, id) => { a[id] = (a[id] || 0) + 1; return a; }, {})).map(([id, n]) => `<li><span>${n}×</span> ${U.L.carta(id)}</li>`).join('')}</ul></details>
        <p class="on-preco">${reais(p.preco_centavos)}${p.preco_diamantes ? ` <small>ou</small> ${diam(p.preco_diamantes)}` : ''}</p>
        <p class="lj-botoes"><button class="btn dl-grande" type="button" data-comprar="${esc(p.id)}">Comprar com Pix</button> ${botaoDiam(p, 'dl-grande')}</p></article>`).join('')}</div>` : `
      <div class="filtros dl-filtros on-filtros">
        <input type="search" id="lq" placeholder="Buscar carta…" value="${esc(f.q)}">
        <select id="lrar"><option value="">Todas as raridades</option>${Object.entries(RAR).map(([k, v]) => `<option value="${k}" ${f.rar === k ? 'selected' : ''}>${v}</option>`).join('')}<option value="-" ${f.rar === '-' ? 'selected' : ''}>Sem raridade</option></select>
        <select id="lcla"><option value="">Todos os clãs</option>${DB.D.clas.map((c) => `<option value="${c.id}" ${f.cla === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
        <select id="lord"><option value="preco-desc" ${f.ord === 'preco-desc' ? 'selected' : ''}>Maior preço</option><option value="preco-asc" ${f.ord === 'preco-asc' ? 'selected' : ''}>Menor preço</option><option value="nome" ${f.ord === 'nome' ? 'selected' : ''}>Nome</option></select>
      </div>
      <p class="mini">${lista.length} cartas. O preço segue a raridade e a força da carta no jogo.</p>
      <div class="on-avulsas">${lista.slice(0, f.n).map(({ p, id, c }) => `<article class="on-av">
        <a href="#/carta/${esc(id)}" class="on-av-img"><img src="${esc(p.imagem || thumb(id))}" alt="" loading="lazy">${col[id] ? `<span class="dl-qtd" title="Você tem">${col[id]}</span>` : ''}</a>
        <div class="on-av-txt"><b>${esc(p.nome)}</b><span class="chip">${esc(RAR[c.raridade] || 'Sem raridade')}</span></div>
        <p class="lj-botoes">${p.preco_diamantes ? `<button class="btn" type="button" data-diam="${esc(p.id)}" title="Comprar com Diamantes">${diam(p.preco_diamantes)}</button>` : '<span class="chip">Indisponível</span>'}</p></article>`).join('') || '<p class="muted">Nenhuma carta com esses filtros.</p>'}</div>
      ${lista.length > f.n ? `<p style="text-align:center"><button class="btn sec" type="button" id="lmais">Mostrar mais (${lista.length - f.n})</button></p>` : ''}`}
      ${pedidos.length ? `<section class="painel"><h2>Meus pedidos</h2><table class="tabela"><thead><tr><th>Data</th><th>Produto</th><th>Valor</th><th>Situação</th></tr></thead><tbody>
        ${pedidos.map((x) => `<tr><td>${new Date(x.criado_em).toLocaleString('pt-BR')}</td><td>${esc((prods.find((p) => p.id === x.produto_id) || {}).nome || x.produto_id)}</td><td>${x.metodo === 'diamantes' ? diam(x.diamantes) : reais(x.valor_centavos)}</td><td>${x.status === 'pago' ? '<span class="chip ok">Pago</span>' : esc(STATUS[x.status] || x.status)}${x.status === 'pago' && (x.cartas_recebidas || []).length ? ` <button class="btn mini-btn" type="button" data-abrir="${esc(x.id)}">${abertos().includes(x.id) ? 'Ver cartas' : '✨ Abrir pacote'}</button>` : ''}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <p class="mini">Compras por menores de 18 anos precisam da autorização do responsável. Direito de arrependimento: veja os <a href="#/termos">Termos de Uso</a>.</p>`;
      $$('[data-aba]', main).forEach((b) => b.addEventListener('click', () => { f.aba = b.dataset.aba; f.n = 60; desenhar(); }));
      if (f.aba === 'skins') {
        pintarSkins();
        $$('[data-fsk]', main).forEach((b) => b.addEventListener('click', () => { f[b.dataset.fsk] = b.dataset.v; desenhar(); }));
        $$('[data-skin-comprar]', main).forEach((b) => b.addEventListener('click', () => {
          if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja/tcg?aba=skins'); return; }
          const s = skins.find((x) => x.id === b.dataset.skinComprar);
          confirmarDiamantes({ titulo: s.nome + ' · ' + (RAR_AV[s.raridade] || [''])[0], preco: s.preco, saldo,
            nota: 'A peça vai para o seu Perfil (só aparência). Vista-a em Meu perfil.',
            fazer: async (_chave, corpo) => {
              const r = await rpc('avatar_comprar', { p_item: s.id });
              if (r.saldo != null) saldo = Number(r.saldo);
              meusAv.add(s.id); window.dispatchEvent(new Event('vanires:avatar'));
              corpo.innerHTML = `<p class="on-ok">✔ Compra confirmada!</p><p><b>${esc(s.nome)}</b> já é sua. Saldo agora: ${diam(saldo)}.</p><p><a class="btn" href="#/perfil">Vestir no meu Perfil</a></p>`;
              desenhar();
            } });
        }));
      }
      const mudar =(sel, k, foco) => { const el = $(sel, main); el && el.addEventListener('input', () => { f[k] = el.value; f.n = 60; desenhar(); if (foco) { const n = $(sel, main); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); };
      mudar('#lq', 'q', true); mudar('#lrar', 'rar'); mudar('#lcla', 'cla'); mudar('#lord', 'ord');
      const mais = $('#lmais', main); mais && mais.addEventListener('click', () => { f.n += 60; desenhar(); });
      $$('[data-comprar]', main).forEach((b) => b.addEventListener('click', () => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja/tcg?aba=' + f.aba); return; }
        comprar(prods.find((p) => p.id === b.dataset.comprar), b);
      }));
      $$('[data-diam]', main).forEach((b) => b.addEventListener('click', () => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja/tcg?aba=' + f.aba); return; }
        const p = prods.find((x) => x.id === b.dataset.diam);
        confirmarDiamantes({ titulo: p.nome, preco: p.preco_diamantes, saldo,
          nota: p.tipo === 'booster' ? 'O pacote é sorteado no servidor, com as mesmas chances do Pix.' : '',
          fazer: async (chave, corpo) => {
            const r = await rpc('loja_tcg_comprar', { p_produto: p.id, p_chave: chave });
            if (r.saldo != null) saldo = Number(r.saldo);
            if (p.tipo === 'booster' && (r.cartas || []).length) {
              corpo.innerHTML = `<p class="on-ok">✔ Compra confirmada!</p><p>Seu <b>${esc(p.nome)}</b> chegou. Saldo agora: ${diam(saldo)}.</p><p><button class="btn dl-grande" type="button" id="ljAbrir">✨ Abrir pacote</button></p>`;
              $('#ljAbrir').addEventListener('click', () => abrirBooster(p, r.cartas, r.pedido));
            } else {
              corpo.innerHTML = `<p class="on-ok">✔ Compra confirmada!</p><p>As cartas de <b>${esc(p.nome)}</b> já estão na sua conta. Saldo agora: ${diam(saldo)}.</p><p><a class="btn" href="#/minhas-cartas">Ver minhas cartas</a></p>`;
            }
          } });
      }));
      $$('[data-abrir]', main).forEach((b) => b.addEventListener('click', () => {
        const x = pedidos.find((p) => p.id === b.dataset.abrir);
        abrirBooster(prods.find((p) => p.id === x.produto_id) || { id: x.produto_id, nome: 'Booster' }, x.cartas_recebidas, x.id);
      }));
    };
    desenhar();
  }

  // ------------------------------------------------------------------ PASSE DA TEMPORADA (Coroa do Rei Okoda)
  async function abrirPasse(jogo, aoFechar) {
    if (!window.PassePainel) { aviso('Não foi possível carregar o Passe.', 'erro'); return; }
    await cliente();
    window.PassePainel.abrir({
      jogo, rpc, base: '', aoFechar,
      aoBooster: async (cartas, prodId) => {
        const { data: p } = prodId === 'passe-carta' ? { data: { id: 'passe-carta', nome: 'Carta do Passe' } } : await sb.from('produtos').select('*').eq('id', prodId || 'booster').maybeSingle();
        window.PassePainel.fechar();
        abrirBooster(p || { id: prodId, nome: 'Booster' }, cartas, 'passe-' + Date.now().toString(36));
      },
      aoComprar: async (plano, meio) => {
        if (!sessao) { window.PassePainel.fechar(); location.hash = '#/conta?volta=' + encodeURIComponent('/passe/' + jogo); return; }
        window.PassePainel.fechar();
        if (meio === 'pix') { comprar({ id: plano.id, nome: plano.nome, tipo: 'passe', jogo }, document.createElement('button')); return; }
        confirmarDiamantes({ titulo: plano.nome, preco: plano.preco_diamantes, saldo: await meuSaldo(), nota: 'Vale por 30 dias, sem renovação automática.',
          fazer: async (chave, corpo) => {
            const r = await rpc('passe_comprar', { p_tipo: plano.tipo, p_chave: chave });
            corpo.innerHTML = `<p class="on-ok">✔ Passe Premium ativo!</p><p>A trilha 👑 Premium está liberada.${r.saldo != null ? ` Saldo agora: ${diam(r.saldo)}.` : ''}</p><p><button class="btn dl-grande" type="button" id="ljPasse">👑 Abrir o Passe</button></p>`;
            $('#ljPasse').addEventListener('click', () => { U.fecharModal(); abrirPasse(jogo); });
          } });
      },
    });
  }
  window.abrirPasseVanires = abrirPasse;
  U.rota(/^\/passe\/(tcg|origem)$/, pagina(async (main, [jogo]) => {
    main.innerHTML = `${cabecalho('Passe da Temporada')}<p>O painel do Passe ${jogo === 'tcg' ? 'do TCG' : 'do Origin Survival'} está aberto.</p><p><button class="btn" type="button" id="reabrirPasse">👑 Abrir o Passe</button></p>`;
    $('#reabrirPasse', main).addEventListener('click', () => abrirPasse(jogo));
    abrirPasse(jogo, () => { if (location.hash.startsWith('#/passe/')) location.hash = jogo === 'tcg' ? '#/online' : '#/lobby'; });
  }));
  // Coroa flutuante nas telas do TCG online
  const ROTAS_TCG = /^#\/(online|pvp|campanha|minhas-cartas|loja\/tcg|hall-da-fama|duelo)(\/|\?|$)/;
  function coroaTCG() {
    let b = $('#coroaPasse');
    const ver = CONFIGURADO && window.PassePainel && ROTAS_TCG.test(location.hash) && !/^#\/(pvp\/partida|duelo\/jogo)/.test(location.hash);
    if (!ver) { if (b) b.hidden = true; return; }
    if (!b) {
      b = window.PassePainel.coroa({ titulo: 'Passe da Temporada — TCG', aoClicar: () => abrirPasse('tcg') });
      b.id = 'coroaPasse'; b.style.right = '18px'; b.style.bottom = '22px';
      document.body.append(b);
    }
    b.hidden = false;
  }
  window.addEventListener('hashchange', coroaTCG);
  document.addEventListener('DOMContentLoaded', () => setTimeout(coroaTCG, 300));

  // ------------------------------------------------------------------ LOJA DO ORIGIN SURVIVAL
  const ORIGEM_CATS = [['raro', '👑', 'Item Raro'], ['cabeca', '🪖', 'Cabeça'], ['armadura', '🛡', 'Armadura'], ['calcas', '👖', 'Calças'], ['luvas', '🧤', 'Luvas'],
    ['botas', '👢', 'Botas'], ['anel', '💍', 'Anéis'], ['amuleto', '📿', 'Amuletos'], ['cinto', '🎗', 'Cintos'], ['arma', '⚔', 'Armas'], ['bolsa', '🎒', 'Bolsas']];
  const GRAU = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', especial: 'Especial', lendaria: 'Lendária' };
  let catOrigem = null;
  const AT_NOME = { dano: 'Dano', def: 'Defesa', vida: 'Vida', vel: 'Velocidade', certeiro: 'Golpe certeiro' };
  const ARMA_CAT = { espada: 'Espada', espada2m: 'Espada de duas mãos', espada_curta: 'Espada curta', adaga: 'Adaga', dagger: 'Adaga', katana: 'Katana', katana_curta: 'Wakizashi', machado: 'Machado', lanca: 'Lança', arco: 'Arco', katar: 'Katar' };

  // Tela cheia do item: arte original grande, giro com mouse/toque, atributos, descrição e história.
  function verItemOrigem(i, { ja, aoComprar }) {
    const cat = (ORIGEM_CATS.find((c) => c[0] === i.categoria) || [, '', ''])[2];
    const x = i.extra || {};
    const stats = [];
    if (i.tipo === 'arma') { if (x.cat) stats.push(['Tipo', ARMA_CAT[x.cat] || x.cat]); if (x.dano) stats.push(['Dano', x.dano]); if (x.dur) stats.push(['Durabilidade', x.dur]); }
    if (i.tipo === 'bolsa' && x.espacos) stats.push(['Espaços', x.espacos]);
    Object.entries(x.at || {}).forEach(([k, v]) => stats.push([AT_NOME[k] || k, '+' + v]));
    const src = `assets/loja-origem/g/${esc(i.item)}.webp`;
    const camadas = [3, 2, 1].map((z) => `<img class="lj-v-esp" src="${src}" alt="" style="transform:translateZ(-${z}px)">`).join('');
    const el = document.createElement('div');
    el.className = `lj-ver grau-${esc(i.grau)}${i.raro ? ' raro' : ''}`;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', i.nome);
    el.innerHTML = `<button class="lj-ver-fechar" type="button" aria-label="Fechar">×</button>
      <div class="lj-ver-palco" title="Arraste para girar · roda do mouse ou pinça para aproximar · toque duplo para voltar">
        <div class="lj-ver-giro">${camadas}<img class="lj-v-frente" src="${src}" alt="${esc(i.nome)}" draggable="false"><img class="lj-v-verso" src="${src}" alt="" draggable="false"></div>
        <div class="lj-ver-ctrl"><button type="button" data-g="esq" aria-label="Girar para a esquerda">⟲</button><button type="button" data-g="auto" aria-label="Girar sozinho">▶</button><button type="button" data-g="dir" aria-label="Girar para a direita">⟳</button><button type="button" data-g="zero" aria-label="Voltar à posição inicial">↺</button></div>
        <p class="lj-ver-dica">Arraste para girar · pinça ou roda do mouse para aproximar</p>
      </div>
      <div class="lj-ver-txt">
        <p class="lj-ver-tags"><span class="chip lj-grau">${esc(GRAU[i.grau] || i.grau)}</span> <span class="chip">${esc(cat)}</span> <span class="chip">Nível ${i.nivel}</span></p>
        <h2>${esc(i.nome)}</h2>
        ${stats.length ? `<dl class="lj-ver-stats">${stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl>` : ''}
        ${i.desc ? `<p class="lj-ver-desc">${esc(i.desc)}</p>` : ''}
        ${i.historia ? `<h3>História</h3><p class="lj-ver-hist">${esc(i.historia)}</p>` : ''}
        <p class="mini">Exige nível ${i.nivel} para usar. Vai para o Depósito do Origin Survival na próxima vez que você abrir o jogo conectado à Conta Vaníres.</p>
        <div class="lj-ver-compra"><span class="on-preco">${diam(i.preco)}</span>${ja ? '<span class="chip ok">✔ Comprado</span>' : '<button class="btn dl-grande" type="button" data-ver-comprar>Comprar</button>'}</div>
      </div>`;
    document.body.append(el);
    document.documentElement.classList.add('lj-ver-aberto');
    const giro = $('.lj-ver-giro', el), palco = $('.lj-ver-palco', el);
    const g = { rx: -8, ry: -18, rz: 0, s: 1, vx: 0, vy: 0, auto: false };
    const pintar = () => { giro.style.transform = `scale(${g.s}) rotateX(${g.rx}deg) rotateY(${g.ry}deg) rotateZ(${g.rz}deg)`; };
    pintar();
    const ptrs = new Map(); let dist0 = 0, s0 = 1, ultimo = 0, raf = 0;
    const loop = () => {
      if (!ptrs.size) {
        if (g.auto) g.ry += 0.6;
        else if (Math.abs(g.vx) > 0.02 || Math.abs(g.vy) > 0.02) { g.ry += g.vx; g.rx = Math.max(-70, Math.min(70, g.rx - g.vy)); g.vx *= 0.94; g.vy *= 0.94; }
        pintar();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    palco.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.lj-ver-ctrl')) return;
      palco.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); g.vx = g.vy = 0; g.auto = false;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); s0 = g.s; }
      const agora = Date.now(); if (agora - ultimo < 300 && ptrs.size === 1) { Object.assign(g, { rx: -8, ry: -18, rz: 0, s: 1 }); pintar(); } ultimo = agora;
    });
    palco.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; g.s = Math.max(0.6, Math.min(2.6, s0 * Math.hypot(a.x - b.x, a.y - b.y) / (dist0 || 1))); }
      else { g.vx = dx * 0.45; g.vy = dy * 0.45; g.ry += g.vx; g.rx = Math.max(-70, Math.min(70, g.rx - g.vy)); }
      pintar();
    });
    const solta = (e) => { ptrs.delete(e.pointerId); };
    palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
    palco.addEventListener('wheel', (e) => { e.preventDefault(); g.s = Math.max(0.6, Math.min(2.6, g.s * (e.deltaY < 0 ? 1.1 : 0.9))); pintar(); }, { passive: false });
    $$('[data-g]', el).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.g;
      if (k === 'esq') g.rz -= 45; else if (k === 'dir') g.rz += 45;
      else if (k === 'zero') Object.assign(g, { rx: -8, ry: -18, rz: 0, s: 1, vx: 0, vy: 0, auto: false });
      else if (k === 'auto') g.auto = !g.auto;
      $('[data-g="auto"]', el).textContent = g.auto ? '⏸' : '▶';
      giro.style.transition = 'transform .35s ease'; pintar(); setTimeout(() => { giro.style.transition = ''; }, 360);
    }));
    const fechar = () => { cancelAnimationFrame(raf); el.remove(); document.documentElement.classList.remove('lj-ver-aberto'); document.removeEventListener('keydown', tecla); };
    const tecla = (e) => { if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowLeft') { g.ry -= 20; pintar(); } else if (e.key === 'ArrowRight') { g.ry += 20; pintar(); } };
    document.addEventListener('keydown', tecla);
    $('.lj-ver-fechar', el).addEventListener('click', fechar);
    const bc = $('[data-ver-comprar]', el); bc && bc.addEventListener('click', () => { fechar(); aoComprar(); });
    $('.lj-ver-fechar', el).focus();
  }

  U.rota(/^\/loja\/origem$/, pagina(async (main, _p, query) => {
    if (!catOrigem) catOrigem = await (await fetch('data/loja-origem.json?v=202612111800')).json();
    const [{ data: precos, error }, { data: temps }, saldo0, compras0] = await Promise.all([
      sb.from('origem_loja').select('id, preco_diamantes, raro, limite, temporada_id'),
      sb.from('vanires_temporadas').select('*').eq('jogo', 'origem').eq('ativa', true).order('inicio', { ascending: false }).limit(1),
      meuSaldo(),
      sessao ? sb.from('origem_compras').select('id, produto_id, criado_em, entregue_em').eq('user_id', sessao.user.id).order('criado_em', { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
    ]);
    if (error) throw error;
    let saldo = saldo0, compras = compras0.data || [];
    const temp = (temps || [])[0];
    const P = Object.fromEntries((precos || []).filter((x) => temp && x.temporada_id === temp.id).map((x) => [x.id, x]));   // vale o que o servidor diz
    const itens = catOrigem.itens.filter((i) => P[i.id]).map((i) => ({ ...i, preco: P[i.id].preco_diamantes, limite: P[i.id].limite }));
    const f = { cat: ORIGEM_CATS.some((c) => c[0] === query.cat) ? query.cat : 'raro', grau: query.grau || '', q: query.q || '', ord: query.ord || 'preco-desc' };
    const comprados = (id) => compras.filter((c) => c.produto_id === id).length;
    const desenhar = () => {
      U.setQuery({ cat: f.cat, grau: f.grau, q: f.q, ord: f.ord === 'preco-desc' ? '' : f.ord });
      let lista = itens.filter((i) => i.categoria === f.cat && (!f.grau || i.grau === f.grau) && (!f.q || U.norm(i.nome).includes(U.norm(f.q))));
      lista = lista.sort({ 'preco-desc': (a, b) => b.preco - a.preco || b.nivel - a.nivel, 'preco-asc': (a, b) => a.preco - b.preco, nivel: (a, b) => a.nivel - b.nivel, nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR') }[f.ord] || (() => 0));
      const pend = compras.filter((c) => !c.entregue_em).length;
      main.innerHTML = `<p class="mini"><a href="#/loja">← Lojas</a></p>
        <section class="lj-origem-topo" style="--fundo:url('${absUrl('assets/lobby/origem_fundo.jpg')}')"><img src="assets/lobby/origem_logo.png" alt="" loading="lazy">
          <div><h1>Loja do Origin Survival</h1><p>${temp ? `<b>${esc(temp.nome)}</b> · ` : ''}Pague com os Diamantes da sua Conta Vaníres. O item vai para o <b>Depósito</b> do seu jogo na próxima vez que você entrar conectado à conta.</p>${saldoChip(saldo)} <a class="btn sec" href="#/loja">💎 Comprar Diamantes</a></div></section>
        ${!temp ? '<section class="painel"><p>A loja abre na próxima temporada.</p></section>' : `
        <div class="chips on-abas lj-cats" role="tablist">${ORIGEM_CATS.map(([id, ic, nm]) => { const n = itens.filter((i) => i.categoria === id).length; return n ? `<button type="button" class="btn ${f.cat === id ? '' : 'sec'} ${id === 'raro' ? 'lj-cat-raro' : ''}" data-cat="${id}">${ic} ${nm} (${n})</button>` : ''; }).join('')}</div>
        ${f.cat === 'raro' ? `<section class="painel lj-raro-aviso"><h2>👑 Item Raro da ${esc(temp.nome)}</h2><p>Só está à venda nesta temporada. Quando ela acabar, sai da loja. Limite de 1 por conta.</p></section>` : `
        <div class="filtros dl-filtros on-filtros">
          <input type="search" id="oq" placeholder="Buscar item…" value="${esc(f.q)}">
          <select id="ograu"><option value="">Todas as raridades</option>${['rara', 'especial', 'lendaria'].map((g) => `<option value="${g}" ${f.grau === g ? 'selected' : ''}>${GRAU[g]}</option>`).join('')}</select>
          <select id="oord"><option value="preco-desc" ${f.ord === 'preco-desc' ? 'selected' : ''}>Maior preço</option><option value="preco-asc" ${f.ord === 'preco-asc' ? 'selected' : ''}>Menor preço</option><option value="nivel" ${f.ord === 'nivel' ? 'selected' : ''}>Nível exigido</option><option value="nome" ${f.ord === 'nome' ? 'selected' : ''}>Nome</option></select>
        </div>`}
        <div class="lj-itens">${lista.map((i) => { const ja = comprados(i.id) >= i.limite; return `<article class="lj-item grau-${esc(i.grau)}${i.raro ? ' raro' : ''}">
          <button class="lj-icone" type="button" data-ver="${esc(i.id)}" title="Ver em tela cheia"><img src="assets/loja-origem/${esc(i.item)}.webp" alt="" loading="lazy" width="96" height="96"><span class="lj-lupa" aria-hidden="true">⤢</span></button>
          <b class="lj-nome" data-ver="${esc(i.id)}">${esc(i.nome)}</b><span class="chip lj-grau">${esc(GRAU[i.grau] || i.grau)}</span>
          <small class="lj-info">Nível ${i.nivel}${i.tipo === 'arma' && i.extra.dano ? ` · dano ${i.extra.dano}` : ''}${i.tipo === 'bolsa' && i.extra.espacos ? ` · ${i.extra.espacos} espaços` : ''}</small>
          ${i.desc ? `<small class="lj-desc">${esc(i.desc)}</small>` : ''}
          <p class="on-preco">${diam(i.preco)}</p>
          ${ja ? '<span class="chip ok">✔ Comprado</span>' : `<button class="btn" type="button" data-item="${esc(i.id)}">Comprar</button>`}</article>`; }).join('') || '<p class="muted">Nenhum item com esses filtros.</p>'}</div>`}
        ${sessao && compras.length ? `<section class="painel"><h2>Minhas compras no Origin Survival</h2>
          ${pend ? `<p>${pend} ${pend > 1 ? 'itens esperam' : 'item espera'} entrega. Abra A Origem conectado à sua Conta Vaníres (menu Conexão) e ${pend > 1 ? 'eles vão' : 'ele vai'} para o Depósito.</p>` : ''}
          <ul class="lj-compras">${compras.slice(0, 20).map((c) => { const i = catOrigem.itens.find((x) => x.id === c.produto_id) || { nome: c.produto_id }; return `<li>${esc(i.nome)} · ${new Date(c.criado_em).toLocaleString('pt-BR')} · ${c.entregue_em ? '<span class="chip ok">No jogo</span>' : '<span class="chip">Aguardando o jogo</span>'}</li>`; }).join('')}</ul></section>` : ''}
        <p class="mini">Os itens têm o mesmo nível exigido do jogo: um equipamento de nível 20 só pode ser usado no nível 20. Itens comprados não podem ser trocados entre contas.</p>`;
      $$('[data-cat]', main).forEach((b) => b.addEventListener('click', () => { f.cat = b.dataset.cat; f.grau = ''; f.q = ''; desenhar(); }));
      const mudar = (sel, k, foco) => { const el = $(sel, main); el && el.addEventListener('input', () => { f[k] = el.value; desenhar(); if (foco) { const n = $(sel, main); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); };
      mudar('#oq', 'q', true); mudar('#ograu', 'grau'); mudar('#oord', 'ord');
      $$('[data-item]', main).forEach((b) => b.addEventListener('click', () => comprarItem(itens.find((x) => x.id === b.dataset.item))));
      $$('[data-ver]', main).forEach((b) => b.addEventListener('click', () => {
        const i = itens.find((x) => x.id === b.dataset.ver);
        verItemOrigem(i, { ja: comprados(i.id) >= i.limite, aoComprar: () => comprarItem(i) });
      }));
    };
    const comprarItem = (i) => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja/origem?cat=' + f.cat); return; }
        confirmarDiamantes({ titulo: i.nome, preco: i.preco, saldo,
          nota: `Vai para o Depósito do Origin Survival. Exige nível ${i.nivel} para usar.`,
          fazer: async (chave, corpo) => {
            const r = await rpc('loja_origem_comprar', { p_produto: i.id, p_chave: chave });
            if (r.saldo != null) saldo = Number(r.saldo);
            if (!r.repetida) compras = [{ id: r.compra, produto_id: i.id, criado_em: new Date().toISOString(), entregue_em: null }, ...compras];
            corpo.innerHTML = `<p class="on-ok">✔ Compra confirmada!</p><p><b>${esc(i.nome)}</b> chega ao Depósito na próxima vez que você abrir A Origem conectado à conta. Saldo agora: ${diam(saldo)}.</p><p><button class="btn" type="button" id="ljFechar">Continuar comprando</button></p>`;
            $('#ljFechar').addEventListener('click', () => U.fecharModal());
            desenhar();
          } });
    };
    desenhar();
  }));

  // ------------------------------------------------------------------ BOOSTERS
  const KEY_ABERTOS = 'databook-tcg-boosters-abertos-v1';
  const abertos = () => ler(KEY_ABERTOS, []);
  const pct = (pb) => { const v = pb / 100; return (v >= 1 ? v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })) + '%'; };

  // tabela de chances publicada para o jogador (vem das mesmas regras que o servidor usa no sorteio)
  function tabelaChances(p, RAR) {
    const slots = (p.regras && p.regras.slots) || [];
    if (!slots.length) return '';
    const rars = ['C', 'R', 'SR', 'UR', 'UL'].filter((r) => slots.some((s) => s[r]));
    const grupos = [];
    slots.forEach((s, i) => { const k = JSON.stringify(s); const g = grupos.find((x) => x.k === k); if (g) g.ate = i + 1; else grupos.push({ k, s, de: i + 1, ate: i + 1 }); });
    let semUL = 1; slots.forEach((s) => { semUL *= 1 - (s.UL || 0) / 10000; });
    const ul = 1 - semUL;
    return `<details class="on-chances"><summary>Ver chances do pacote</summary>
      <table class="tabela"><thead><tr><th>Carta</th>${rars.map((r) => `<th><span class="rar rar-${r}">${r}</span></th>`).join('')}</tr></thead><tbody>
      ${grupos.map((g) => `<tr><td>${g.de === g.ate ? g.de + 'ª' : g.de + 'ª a ' + g.ate + 'ª'}</td>${rars.map((r) => `<td>${g.s[r] ? pct(g.s[r]) : '—'}</td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <p class="mini">${rars.map((r) => `<b>${r}</b> ${esc(RAR[r] === 'Comum' ? 'Comum ou sem raridade' : RAR[r])}`).join(' · ')}.<br>
      Chance de pelo menos 1 Ultra Lendária por pacote: <b>${pct(ul * 10000)}</b> (cerca de 1 a cada ${Math.round(1 / ul)} pacotes).</p></details>`;
  }

  // abertura animada (js/booster-abrir.js). "Nova" = a cópia deste pacote é a primeira dessa carta na coleção.
  // Presente de Boas-vindas: abre os boosters um depois do outro (as cartas já estão na coleção, vinculadas à conta)
  async function abrirPresente(lista) {
    if (!lista.length || !window.BoosterFX) { aviso('Presente aberto! As cartas já estão em Minhas cartas.', 'ok'); U.navegar(); return; }
    let prods = [];
    try { const { data } = await sb.from('produtos').select('*').in('id', [...new Set(lista.map((b) => b.produto))]); prods = data || []; } catch (e) { /* usa o nome que veio do servidor */ }
    let col = {};
    try { col = await minhaColecao(); } catch (e) { /* sem coleção: só não marca as novas */ }
    const vistas = {};
    const proximo = (i) => {
      if (i >= lista.length) { aviso('Presente aberto! As cartas estão em Minhas cartas e são só suas: não podem ser trocadas.', 'ok'); location.hash = '#/minhas-cartas'; return; }
      const b = lista[i], p = prods.find((x) => x.id === b.produto) || { id: b.produto, nome: b.nome || 'Booster' };
      const novas = b.cartas.filter((id) => { vistas[id] = (vistas[id] || 0) + 1; return (col[id] || 0) <= vistas[id]; });
      window.BoosterFX.abrir({ produto: { ...p, nome: `${p.nome || 'Booster'} de presente (${i + 1}/${lista.length})` }, cartas: b.cartas, novas, jaAberto: false, proximo: i + 1 < lista.length ? `Abrir o próximo (${i + 2}/${lista.length})` : 'Ver minhas cartas', onFechar: () => setTimeout(() => proximo(i + 1), 250) });
    };
    proximo(0);
  }

  async function abrirBooster(prod, cartas, pedidoId) {
    const jaAberto = abertos().includes(pedidoId);
    let novas = [];
    if (!jaAberto && sessao) {
      try {
        const col = await minhaColecao();
        const vezes = cartas.reduce((a, id) => { a[id] = (a[id] || 0) + 1; return a; }, {});
        novas = Object.keys(vezes).filter((id) => (col[id] || 0) <= vezes[id]);
      } catch (e) { /* sem coleção: só não marca as novas */ }
    }
    const a = abertos(); if (!a.includes(pedidoId)) gravar(KEY_ABERTOS, [pedidoId, ...a].slice(0, 200));
    const sair = () => { if (!$('#modal').hidden) U.fecharModal(); else U.navegar(); };
    if (!window.BoosterFX) { aviso('Não foi possível carregar a abertura do pacote. As cartas já estão em Minhas cartas.', 'erro'); return; }
    window.BoosterFX.abrir({ produto: prod, cartas, novas, jaAberto, onFechar: sair });
  }
  // preço e botão de compra na ficha de cada carta (#/carta/<id>)
  async function precoNaFicha(slot, id) {
    if (!CONFIGURADO || !slot) return;
    try {
      await cliente();
      const { data: p } = await sb.from('produtos').select('*').eq('id', 'carta-' + id).eq('ativo', true).maybeSingle();
      if (!p || !p.preco_diamantes || !slot.isConnected) return;   // carta avulsa: só com Diamantes
      slot.innerHTML = `<div class="painel on-ficha-loja"><span>Na loja oficial</span><b class="on-preco">${diam(p.preco_diamantes)}</b><button class="btn" type="button" id="fichaComprar">Comprar com Diamantes</button></div>`;
      $('#fichaComprar', slot).addEventListener('click', async () => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/carta/' + id); return; }
        confirmarDiamantes({ titulo: p.nome, preco: p.preco_diamantes, saldo: await meuSaldo(),
          fazer: async (chave, corpo) => {
            const r = await rpc('loja_tcg_comprar', { p_produto: p.id, p_chave: chave });
            corpo.innerHTML = `<p class="on-ok">✔ Compra confirmada!</p><p><b>${esc(p.nome)}</b> já está na sua conta.${r.saldo != null ? ` Saldo agora: ${diam(r.saldo)}.` : ''}</p><p><a class="btn" href="#/minhas-cartas">Ver minhas cartas</a></p>`;
          } });
      });
    } catch (e) { /* loja indisponível: a ficha continua normal */ }
  }

  async function comprar(prod, botao) {
    botao.disabled = true; const txt = botao.textContent; botao.textContent = 'Gerando Pix…';
    let r;
    try { r = await chamar('pix', { acao: 'criar', produto: prod.id }); } catch (e) { aviso(e.message, 'erro'); botao.disabled = false; botao.textContent = txt; return; }
    botao.disabled = false; botao.textContent = txt;
    let vivo = true;
    const fim = new Date(r.expira).getTime();
    U.abrirModal(`<div class="modal-caixa on-pix" role="dialog" aria-modal="true" aria-label="Pagamento Pix">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>Pague com Pix</h2><p><b>${esc(prod.nome)}</b> · ${reais(r.valor_centavos)}</p>
      <div id="pixCorpo">
        ${r.qr_base64 ? `<img class="on-qr" src="data:image/png;base64,${r.qr_base64}" alt="QR Code Pix">` : ''}
        <p>Abra o app do seu banco, escolha <b>Pix &gt; Ler QR Code</b> ou use o <b>Pix Copia e Cola</b>:</p>
        <textarea id="pixCodigo" readonly rows="3">${esc(r.copia_cola || '')}</textarea>
        <p><button class="btn" type="button" id="pixCopiar">Copiar código</button></p>
        <p class="mini" id="pixStatus" role="status">Aguardando pagamento… <span id="pixTempo"></span></p>
      </div></div>`, () => { vivo = false; U.navegar(); });
    $('#pixCopiar').addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.copia_cola); aviso('Código Pix copiado.'); } catch (e) { $('#pixCodigo').select(); } });
    const relogio = setInterval(() => {
      const s = Math.max(0, Math.round((fim - Date.now()) / 1000)); const el = $('#pixTempo');
      if (!vivo || !el) { clearInterval(relogio); return; }
      el.textContent = `(expira em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')})`;
    }, 1000);
    for (let i = 0; vivo && i < 400; i++) {
      await new Promise((ok) => setTimeout(ok, i < 60 ? 4000 : 8000));
      if (!vivo) break;
      let st;
      try { st = (await chamar('pix', { acao: 'verificar', pedido: r.pedido })).status; } catch (e) { continue; }
      if (st === 'pago') {
        const c = $('#pixCorpo');
        if (prod.tipo === 'passe') {
          if (c) c.innerHTML = `<p class="on-ok">✔ Pagamento confirmado!</p><p>O <b>${esc(prod.nome)}</b> está ativo: a trilha 👑 Premium do Passe foi liberada.</p><p><button class="btn dl-grande" type="button" id="pixPasse">👑 Abrir o Passe</button></p>`;
          const bp = $('#pixPasse'); if (bp) bp.addEventListener('click', () => { vivo = false; U.fecharModal(); abrirPasse(prod.jogo || 'tcg'); });
          break;
        }
        if (prod.tipo === 'diamantes') {
          if (c) c.innerHTML = `<p class="on-ok">✔ Pagamento confirmado!</p><p><b>${Number(prod.diamantes).toLocaleString('pt-BR')} Diamantes</b> entraram na sua Conta Vaníres. Use na loja do TCG ou do Origin Survival.</p><p><a class="btn" href="#/loja/tcg">Loja do TCG</a> <a class="btn" href="#/loja/origem">Loja do Origin Survival</a></p>`;
          break;
        }
        if (prod.tipo === 'booster') {
          const { data: ped } = await sb.from('pedidos').select('cartas_recebidas').eq('id', r.pedido).maybeSingle();
          if (c) c.innerHTML = `<p class="on-ok">✔ Pagamento confirmado!</p><p>Seu <b>${esc(prod.nome)}</b> chegou. As cartas já estão na sua conta.</p><p><button class="btn dl-grande" type="button" id="pixAbrir">✨ Abrir pacote</button></p>`;
          const b = $('#pixAbrir');
          if (b && ped && (ped.cartas_recebidas || []).length) b.addEventListener('click', () => { vivo = false; abrirBooster(prod, ped.cartas_recebidas, r.pedido); });
          else if (b) b.outerHTML = '<a class="btn" href="#/loja?aba=boosters">Abrir em Meus pedidos</a>';
          break;
        }
        if (c) c.innerHTML = `<p class="on-ok">✔ Pagamento confirmado!</p><p>As cartas de <b>${esc(prod.nome)}</b> já estão na sua conta.</p><p><a class="btn" href="#/minhas-cartas">Ver minhas cartas</a></p>`;
        break;
      }
      if (st === 'expirado' || st === 'cancelado' || Date.now() > fim + 60e3) {
        const c = $('#pixStatus'); if (c) c.textContent = 'Este Pix expirou. Feche e gere um novo se quiser comprar.';
        break;
      }
    }
  }

  // ------------------------------------------------------------------ PvP: SALA
  // Trava de partida (17/12/2026): partida online não é retomada depois que o jogador sai. Só se joga a partida que
  // começou nesta visita (o jogo abriu e foi pareado agora). Quem fechou o jogo, recarregou ou saiu no meio volta e
  // encontra a antiga encerrada como abandono (desistência registrada no servidor, igual ao botão Desistir).
  // Exceção: minimizar. O Android costuma fechar o app em segundo plano para liberar memória e ele reabre do zero;
  // por isso, voltando em até 2 minutos (o mesmo prazo para o oponente reivindicar a vitória) a partida continua.
  const partidasDestaVisita = new Set();
  const KEY_VIVA = 'tcg-pvp-partida-viva', PRAZO_VOLTA = 120000;
  const marcarViva = (id) => gravar(KEY_VIVA, { id, t: Date.now() });
  const vivaRecente = (id) => { const v = ler(KEY_VIVA, null); return !!(v && (!id || v.id === id) && Date.now() - v.t < PRAZO_VOLTA) && v.id; };
  const irParaPartida = (id) => { partidasDestaVisita.add(id); marcarViva(id); location.hash = '#/pvp/partida/' + id; };
  const abandonarOnline = (id) => {
    try { localStorage.removeItem(KEY_VIVA); } catch (e) { /* */ }
    return chamar('pvp', { acao: 'jogar', partida: id, jogada: { t: 'desistir' } }).catch(() => null);
  };
  // abriu o jogo de novo logo depois de minimizar (o Android fechou o app): volta direto para a partida
  if (vivaRecente() && (!location.hash || location.hash === '#' || location.hash === '#/' || location.hash === '#/lobby')) {
    try { sessionStorage.setItem('lb_entrada', '1'); } catch (e) { /* */ }   // não desvia para o Lobby
    location.hash = '#/pvp';
  }
  const AVISO_ABANDONO = 'Sua partida anterior foi encerrada: você saiu sem terminar e ela contou como derrota (abandono).';
  let filaTimer = null;
  const pararFila = () => { clearTimeout(filaTimer); filaTimer = null; };
  U.rota(/^\/pvp$/, pagina(async (main) => {
    pararFila();
    const P = await meuPerfil();
    let st = await chamar('pvp', { acao: 'status' });
    if (st.status === 'partida' && vivaRecente(st.partida)) { irParaPartida(st.partida); return; }   // minimizou e voltou
    if (st.status === 'partida') {   // ficou uma partida aberta (fechou o jogo no meio): conta como abandono
      await abandonarOnline(st.partida);
      aviso(AVISO_ABANDONO, 'erro');
      st = await chamar('pvp', { acao: 'status' });
      if (st.status === 'partida') { irParaPartida(st.partida); return; }   // o servidor não aceitou: mostra a mesa
    }
    const cfg = Object.assign({ modo: 'free', origem: 'pronto', deckId: 'zero', nivel: 'normal' }, ler(KEY_PVP, {}));
    if (!MODOS[cfg.modo]) cfg.modo = 'free';
    const meuDeck = ler(KEY_DECK, []);
    let colecao = null, procurando = st.status === 'fila';
    // desafio X1 aceito com um amigo: a busca vai no modo Free e o servidor pareia só os dois
    let x1 = null; try { x1 = await rpc('meu_desafio'); } catch (e) { /* sem desafio */ }
    const x1ok = !!(x1 && ['aceito', 'pareado', 'jogando'].includes(x1.status));
    if (x1ok) cfg.modo = 'free';
    const faixaX1 = () => x1ok ? `<section class="painel so-x1">⚔ <b>Desafio X1 contra ${window.SocialX1 ? window.SocialX1.nomeHTML(x1.oponente) : esc(x1.oponente.nome)}</b>: escolha seu deck e clique em <b>Procurar partida</b>. Vocês serão pareados um contra o outro (com as cartas recomendadas, o seu deck ou um deck pronto que você tem). Vale pelo <a href="#/rei-do-x1">Ranking Rei do X1</a>, fora do Rankeado.</section>` : '';
    // 18/12/2026: no PvP Free e Rankeado, deck pronto só se o jogador TEM o deck (todas as cartas na coleção).
    // Contra a IA continuam todos liberados. "Cartas recomendadas" monta um deck com o que o jogador tem.
    const temDeck = (id) => { const n = {}; M.deckPronto(id, 'classico').forEach((c) => { n[c] = (n[c] || 0) + 1; }); return Object.entries(n).every(([c, k]) => (colecao[c] || 0) >= k); };
    const desenhar = async () => {
      const pvp = cfg.modo !== 'ia';
      if ((pvp || cfg.origem === 'recomendado') && !colecao) colecao = await minhaColecao();
      const todosProntos = DB.D.decks.filter((d) => !d.avulsa);
      const prontos = pvp ? todosProntos.filter((d) => temDeck(d.id)) : todosProntos;
      if (cfg.origem === 'pronto' && !prontos.some((d) => d.id === cfg.deckId)) {
        if (prontos.length) cfg.deckId = prontos[0].id; else cfg.origem = 'recomendado';
      }
      const rec = cfg.origem === 'recomendado' ? M.deckRecomendado(colecao, 'classico') : null;
      const deck = cfg.origem === 'meu' ? meuDeck : rec ? rec.lista : M.deckPronto(cfg.deckId, 'classico');
      const erros = rec && rec.faltam
        ? [`Sua coleção ainda não tem cartas suficientes para um deck: faltam ${rec.faltam}. Abra boosters na Loja ou use o Presente de Boas-vindas.`]
        : M.validarDeck(deck, 'classico');
      const contagem = (lista) => { const n = {}; lista.forEach((id) => { n[id] = (n[id] || 0) + 1; }); return Object.entries(n); };
      const listaRec = rec && !rec.faltam ? `<details class="dl-rec"><summary>Ver as ${deck.length} cartas recomendadas${rec.cla ? ` (foco no Clã ${esc(((DB.D.clas || []).find((c) => c.id === rec.cla) || { nome: rec.cla }).nome)})` : ''}</summary>
            <p class="mini">${contagem(deck).map(([id, k]) => `${esc(nome(id))}${k > 1 ? ` ×${k}` : ''}`).join(' · ')}</p>
            <p><button type="button" class="btn sec" id="copiarRec">Copiar para "Meu deck" e editar</button></p></details>` : '';
      const botoesDeck = (pvp
        ? [['recomendado', 'Usar cartas recomendadas'], ['meu', `Meu deck (${meuDeck.length} cartas)`]].concat(prontos.length ? [['pronto', `Meus decks prontos (${prontos.length})`]] : [])
        : [['pronto', 'Deck pronto'], ['recomendado', 'Cartas recomendadas'], ['meu', `Meu deck (${meuDeck.length} cartas)`]])
        .map(([k, t]) => `<button type="button" class="btn ${cfg.origem === k ? '' : 'sec'}" data-origem="${k}">${t}</button>`).join('');
      if (cfg.modo === 'rankeado' && cfg.origem === 'meu') {
        const n = {}; deck.forEach((id) => { n[id] = (n[id] || 0) + 1; });
        Object.entries(n).forEach(([id, k]) => { const tem = colecao[id] || 0; if (k > tem) erros.push(`${nome(id)}: o deck usa ${k}, você tem ${tem} na coleção.`); });
      }
      main.innerHTML = `${cabecalho('Jogar PvP', `Duelo no modo Clássico (20 PE, deck de 30 a 40 cartas) contra outro jogador. ${P ? `Seu ELO: <b>${P.elo}</b>.` : ''}`)}
        ${faixaX1()}
        ${procurando ? `<section class="painel on-fila"><h2>🔎 Procurando oponente…</h2><p>${esc(MODOS[cfg.modo].nome)} · deixe esta página aberta. A partida começa sozinha quando alguém for encontrado.</p><p class="mini" id="filaTempo"></p><p><button class="btn sec" type="button" id="cancelar">Cancelar busca</button></p></section>` : `
        <section class="painel"><h2>1. Modo</h2><div class="dl-opcoes">${Object.entries(MODOS).map(([k, m]) => `<button type="button" class="dl-opcao" data-modo="${k}" aria-pressed="${cfg.modo === k}"><b>${m.icone} ${m.nome}</b><span>${esc(m.desc)}</span></button>`).join('')}</div></section>
        ${cfg.modo === 'ia' ? `<section class="painel"><h2>Nível da IA</h2><div class="chips">${Object.entries(NIVEIS_IA).map(([k, n]) => `<button type="button" class="btn ${cfg.nivel === k ? '' : 'sec'}" data-nivel="${k}">${n}</button>`).join('')}</div><p class="mini">O oponente usa um deck pronto sorteado. Contam até 10 partidas por dia nas missões; partidas com menos de 6 turnos não contam.</p></section>` : ''}
        <section class="painel"><h2>2. Deck</h2>
          <div class="chips">${botoesDeck}<a class="btn sec" href="#/duelo/montar">✎ Montar meu deck</a></div>
          ${pvp ? '<p class="mini">No PvP você joga com as cartas que tem. Os decks prontos aparecem aqui quando você tiver o deck na coleção; para testar qualquer deck pronto, jogue <b>Contra a IA</b>.</p>' : ''}
          ${cfg.origem === 'recomendado' ? '<p class="mini">O jogo lê a sua coleção e monta o deck mais forte possível com o clã em que você tem mais cartas. Ótimo para começar.</p>' : ''}
          ${listaRec}
          ${cfg.origem === 'pronto' ? `<div class="dl-decks">${prontos.map((d) => `<button type="button" class="dl-deck" data-deck="${d.id}" aria-pressed="${cfg.deckId === d.id}"><img src="${esc((d.caixa && d.caixa.img) || 'assets/caixas/' + d.id + '.webp')}" alt="" loading="lazy"><b>${esc(d.nome)}</b></button>`).join('')}</div>` : ''}
          <p>${deck.length} cartas ${erros.length ? '' : '<span class="chip ok">deck válido</span>'}</p>
          ${erros.length ? `<ul class="dl-erros">${erros.slice(0, 12).map((e) => `<li>${esc(e)}</li>`).join('')}${erros.length > 12 ? `<li>… e mais ${erros.length - 12}.</li>` : ''}</ul>` : ''}
          ${cfg.modo === 'rankeado' && cfg.origem === 'meu' ? '<p class="mini">No Rankeado, o deck próprio só pode usar cartas da sua coleção (<a href="#/minhas-cartas">Minhas cartas</a>). Os decks prontos só aparecem quando você tem o deck.</p>' : ''}
        </section>
        <p><button type="button" class="btn dl-grande" id="procurar" ${erros.length ? 'disabled' : ''}>${cfg.modo === 'ia' ? '🤖 Começar duelo' : '⚔ Procurar partida'}</button></p>`}
        <section class="painel"><h2>Regras do PvP</h2><ul>
          <li>As regras são as mesmas do Duelo contra a IA. O servidor confere cada jogada: ninguém vê a sua mão nem as suas cartas viradas.</li>
          <li>Quando o oponente ataca, usa uma técnica ou invoca, você decide na hora se ativa uma armadilha.</li>
          <li>Se o oponente ficar ${2} minutos sem jogar, você pode reivindicar a vitória. Sair da página não encerra a partida.</li>
          <li>Rankeado: vitória e derrota mudam o ELO. No fim da temporada, o ranking vai para o <a href="#/hall-da-fama">Hall da Fama</a> e os melhores recebem recompensas.</li>
        </ul></section>`;
      $$('[data-modo]', main).forEach((b) => b.addEventListener('click', () => {
        if (x1ok && b.dataset.modo !== 'free') { aviso('Você tem um desafio X1 aceito: ele é jogado no modo Free. Cancele o desafio para jogar outro modo.', 'erro'); return; }
        cfg.modo = b.dataset.modo; gravar(KEY_PVP, cfg); desenhar();
      }));
      $$('[data-origem]', main).forEach((b) => b.addEventListener('click', () => { cfg.origem = b.dataset.origem; gravar(KEY_PVP, cfg); desenhar(); }));
      const cr = $('#copiarRec', main);
      cr && cr.addEventListener('click', () => { gravar(KEY_DECK, deck.slice()); aviso('Deck recomendado copiado para "Meu deck". Edite no montador.'); location.hash = '#/duelo/montar'; });
      $$('[data-deck]', main).forEach((b) => b.addEventListener('click', () => { cfg.deckId = b.dataset.deck; gravar(KEY_PVP, cfg); desenhar(); }));
      $$('[data-nivel]', main).forEach((b) => b.addEventListener('click', () => { cfg.nivel = b.dataset.nivel; gravar(KEY_PVP, cfg); desenhar(); }));
      const bp = $('#procurar', main);
      bp && bp.addEventListener('click', async () => {
        bp.disabled = true;
        const spec = cfg.origem === 'meu' ? { tipo: 'meu', cartas: meuDeck } : cfg.origem === 'recomendado' ? { tipo: 'meu', cartas: deck } : { tipo: 'pronto', id: cfg.deckId };
        try {
          const r = cfg.modo === 'ia'
            ? await chamar('pvp', { acao: 'ia', nivel: cfg.nivel, deck: spec })
            : await chamar('pvp', { acao: 'entrar', modo: cfg.modo, deck: spec });
          if (r.status === 'partida') { irParaPartida(r.partida); return; }
          if (r.status === 'deck_invalido') { aviso(r.erros[0], 'erro'); bp.disabled = false; return; }
          procurando = true; desenhar();
        } catch (e) { aviso(e.message, 'erro'); bp.disabled = false; }
      });
      const bc = $('#cancelar', main);
      bc && bc.addEventListener('click', async () => { pararFila(); await chamar('pvp', { acao: 'sair' }).catch(() => {}); procurando = false; desenhar(); });
      if (procurando) vigiarFila(main);
    };
    await desenhar();
  }, { login: 'Entre na sua conta para jogar contra outros jogadores.' }));

  function vigiarFila(main) {
    pararFila();
    const inicio = Date.now();
    const passo = async () => {
      if (!location.hash.startsWith('#/pvp') || location.hash.startsWith('#/pvp/partida')) return pararFila();
      const el = $('#filaTempo', main); if (el) el.textContent = `Procurando há ${Math.round((Date.now() - inicio) / 1000)} s.`;
      try {
        const st = await chamar('pvp', { acao: 'status' });
        if (st.status === 'partida') { pararFila(); irParaPartida(st.partida); return; }
        if (st.status === 'livre') { pararFila(); aviso('A busca foi interrompida. Tente de novo.'); U.navegar(); return; }
      } catch (e) { /* rede instável: tenta no próximo ciclo */ }
      filaTimer = setTimeout(passo, 3000);
    };
    filaTimer = setTimeout(passo, 1500);
  }
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/pvp') && filaTimer) { pararFila(); if (sb) chamar('pvp', { acao: 'sair' }).catch(() => {}); } });   // saiu da sala buscando: sai da fila
  // sair da aba durante a busca: tira da fila
  window.addEventListener('pagehide', () => { if (filaTimer && sb) { pararFila(); chamar('pvp', { acao: 'sair' }).catch(() => {}); } });

  // ------------------------------------------------------------------ PvP: PARTIDA
  U.rota(/^\/pvp\/partida\/([\w-]+)$/, pagina(async (main, [id]) => {
    if (!window.DueloUI) throw new Error('Mesa de jogo indisponível.');
    const r0 = await chamar('pvp', { acao: 'visao', partida: id });
    // partida que não começou nesta visita (recarregou, fechou e voltou, link salvo): não retoma, conta como abandono
    if (r0.partida && r0.partida.status === 'ativa' && !partidasDestaVisita.has(id) && vivaRecente(id)) partidasDestaVisita.add(id);   // minimizou e voltou
    if (r0.partida && r0.partida.status === 'ativa' && !partidasDestaVisita.has(id)) {
      await abandonarOnline(id);
      aviso(AVISO_ABANDONO, 'erro');
      location.hash = '#/pvp';
      return;
    }
    let versao = r0.versao, partida = r0.partida, V = r0.visao, vivo = true, canal = null, poll = null, relogio = null, mostrouFim = false;
    const meuId = sessao.user.id;
    const aplicar = (nova, ver) => {
      if (!vivo || ver <= versao) return;
      versao = ver; V = nova;
      window.DueloUI.atualizar(V);
      if (V.fim) fimDeJogo();
    };
    const atualizarPartida = async () => {
      const { data } = await sb.from('partidas').select('*').eq('id', id).single();
      if (data) partida = data;
    };
    const sincronizar = async () => {
      try {
        const { data } = await sb.from('partidas_visao').select('visao, versao').eq('partida_id', id).eq('user_id', meuId).single();
        if (data) aplicar(data.visao, data.versao);
        await atualizarPartida();
      } catch (e) { /* tenta de novo */ }
    };
    const fimDeJogo = async () => {
      if (mostrouFim) return; mostrouFim = true;
      try { localStorage.removeItem(KEY_VIVA); } catch (e) { /* */ }
      for (let i = 0; i < 5 && partida.status !== 'fim'; i++) { await new Promise((ok) => setTimeout(ok, 800)); await atualizarPartida(); }
      setTimeout(resultado, 700);
    };
    const resultado = () => {
      const venceu = V.fim && V.fim.vencedor === V.eu, empate = V.fim && V.fim.vencedor === -1;
      const d = partida.delta_elo == null ? null : (V.eu === 0 ? partida.delta_elo : -partida.delta_elo);
      U.abrirModal(`<div class="modal-caixa dl-final" role="dialog" aria-modal="true" aria-label="Resultado">
        <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
        <h2>${empate ? 'Empate' : venceu ? '🏆 Vitória!' : 'Derrota'}</h2><p>${esc(V.fim ? V.fim.motivo : '')}</p>
        <p>${esc(MODOS[partida.modo].nome)}${d != null ? ` · ELO <b>${d >= 0 ? '+' : ''}${d}</b>` : ''}</p>
        <p class="dl-acoes"><a class="btn" href="#/pvp">Jogar de novo</a><a class="btn sec" href="#/campanha">Missões</a><a class="btn sec" href="#/hall-da-fama">Hall da Fama</a></p></div>`);
    };
    const quemAge = () => V.quemAge;
    let arenaX1 = null;   // desafio entre amigos: a arena escolhida no convite (os dois leem o mesmo desafio)
    try { const { data } = await sb.from('desafios').select('arena').eq('partida_id', id).maybeSingle(); arenaX1 = (data && data.arena) || null; } catch (e) { /* sem desafio: sorteio */ }
    const remoto = {
      idPartida: id, arena: arenaX1,     // arena: sorteio pelo id (igual nos dois) ou a escolhida no convite X1
      jogadores: [partida.j0, partida.j1],   // contas dos dois lados (o personagem de cada um aparece no palco)
      contraIA: partida.modo === 'ia',       // contra a IA o outro lado não é uma conta: o palco sorteia o general da IA
      enviar: async (a) => { const r = await chamar('pvp', { acao: 'jogar', partida: id, jogada: a }); aplicar(r.visao, r.versao); atualizarPartida(); },
      resultado,
      aviso: (m) => { aviso(m, 'erro'); sincronizar(); },
      extraHTML: () => `<p class="mini on-relogio" id="pvpRelogio">${esc(MODOS[partida.modo].nome)}</p>`,
      ligar: (mesa) => {
        const el = $('#pvpRelogio', mesa); if (!el) return;
        el.addEventListener('click', async (e) => {
          if (!e.target.matches('#reivindicar')) return;
          try { const r = await chamar('pvp', { acao: 'reivindicar', partida: id }); aplicar(r.visao, r.versao); } catch (err) { aviso(err.message, 'erro'); }
        });
      },
      sair: () => { vivo = false; clearInterval(poll); clearInterval(relogio); if (canal) sb.removeChannel(canal); },
      // trava de partida: sair no meio = desistir (derrota registrada no servidor)
      textoAbandono: `Se sair agora, você perde esta partida${partida.modo === 'rankeado' ? ' e o ELO cai como numa derrota' : ''}. Quando voltar, começa uma partida nova.`,
      abandonar: async () => {
        vivo = false; partidasDestaVisita.delete(id);
        await abandonarOnline(id);
        aviso('Você abandonou a partida: ela contou como derrota.', 'erro');
      },
      // fechou a aba / o Android fechou o app: só marca a hora; ao voltar, até 2 min continua, depois conta abandono
      abandonarAoFechar: () => { if (vivo) marcarViva(id); },
    };
    // enquanto a mesa está aberta, a marca "partida viva" fica em dia (o Android pode fechar o app sem aviso)
    const manterViva = () => { if (vivo && !V.fim) marcarViva(id); };
    manterViva();
    const vivaTimer = setInterval(() => { if (!vivo) clearInterval(vivaTimer); else manterViva(); }, 5000);
    document.addEventListener('visibilitychange', manterViva);
    window.DueloUI.remoto(main, V, remoto);
    if (V.fim) fimDeJogo();
    canal = sb.channel('pvp-' + id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'partidas_visao', filter: `partida_id=eq.${id}` }, (pl) => {
        const n = pl.new; if (n && n.user_id === meuId) { aplicar(n.visao, n.versao); atualizarPartida(); }
      })
      .subscribe();
    poll = setInterval(sincronizar, 5000); // reserva, caso o tempo real caia
    relogio = setInterval(() => {
      const el = $('#pvpRelogio'); if (!el || !vivo || V.fim) return;
      const q = quemAge(); if (q == null) return;
      const s = Math.round((Date.now() - new Date(partida.atualizado_em).getTime()) / 1000);
      const base = esc(MODOS[partida.modo].nome);
      if (q === V.eu) el.innerHTML = `${base} · sua vez (${s} s)`;
      else if (s >= 120) el.innerHTML = `${base} · oponente sem jogar há ${s} s <button type="button" class="btn" id="reivindicar">Reivindicar vitória</button>`;
      else el.innerHTML = `${base} · vez do oponente (${s} s)`;
    }, 1000);
  }, { login: 'Entre na sua conta para voltar à partida.' }));

  // ------------------------------------------------------------------ CAMPANHA, PRÉ-LANÇAMENTO E ADMIN
  // Tudo que vale (pontos, resgates, datas) é decidido no servidor; a página só mostra e pede.
  async function rpc(nome, args) {
    await cliente();
    const { data, error } = await sb.rpc(nome, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  const dataBR = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'short' });
  let contagemTimer = null;
  function contagem(el, alvoISO, agoraServidorISO, aoChegar) {
    clearInterval(contagemTimer);
    const desvio = new Date(agoraServidorISO).getTime() - Date.now(); // usa a hora do servidor, não a do aparelho
    const alvo = new Date(alvoISO).getTime();
    const passo = () => {
      if (!el.isConnected) return clearInterval(contagemTimer);
      let s = Math.max(0, Math.floor((alvo - (Date.now() + desvio)) / 1000));
      if (!s) { clearInterval(contagemTimer); if (aoChegar) aoChegar(); }
      const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      el.innerHTML = [[d, 'dias'], [h, 'horas'], [m, 'min'], [s, 's']].map(([v, r]) => `<div class="numero"><b>${String(v).padStart(2, '0')}</b><span>${r}</span></div>`).join('');
    };
    passo(); contagemTimer = setInterval(passo, 1000);
  }
  const miniCartas = (ids) => `<div class="cp-cartas">${ids.map((id) => `<a href="#/carta/${esc(id)}" title="${esc(nome(id))}"><img src="${esc(thumb(id))}" alt="${esc(nome(id))}" loading="lazy"></a>`).join('')}</div>`;
  const barra = (v, max) => `<div class="cp-barra"><i style="width:${Math.min(100, Math.round((100 * v) / Math.max(1, max)))}%"></i></div>`;

  // vitrine do pré-lançamento (também é a página #/lancamento)
  function teaser(main, R) {
    const L = R.lancamento, atos = R.atos || [];
    const marcado = L.estado === 'pre_lancamento' && L.abertura_em;
    main.innerHTML = `
      <section class="dl-heroi" style="background-image:linear-gradient(90deg,rgba(10,7,4,.94),rgba(10,7,4,.5)),url(assets/arenas/arena-1.webp)">
        <div><p class="mini">Campanha 1 · 90 dias · 3 atos</p><h1>A Guerra entre Fozag e Minaga</h1>
        <p>Antes do Renegado, houve uma guerra. Reviva a noite em que o Clã Minaga caiu, ganhe cartas jogando e complete os três decks gratuitos da campanha.</p>
        ${marcado ? `<p class="chip ouro">Abertura: ${esc(dataBR(L.abertura_em))} (horário de Brasília)</p>` : '<p class="chip ouro">Data de abertura em breve</p>'}</div>
      </section>
      ${marcado ? '<section class="painel cp-contagem" id="cpContagem"></section>' : ''}
      <section class="painel"><h2>Avise-me na abertura</h2>
        <p>Deixe seu e-mail para receber o aviso da abertura oficial. Sem spam; você pode pedir a remoção quando quiser (<a href="#/privacidade">Privacidade</a>).</p>
        <form id="cpInteresse" class="cp-form"><input type="email" required maxlength="254" placeholder="seu@email.com" autocomplete="email" aria-label="E-mail"><button class="btn" type="submit">Quero ser avisado</button></form></section>
      <section class="painel"><h2>🎁 Presente de Boas-vindas</h2><p>Toda conta nova ganha <b>5 boosters de presente: 4 Booster e 1 Booster Gold</b>. As cartas saem por sorteio, com as mesmas chances da loja, então cada jogador começa com um deck diferente.</p>
        <p class="mini">Presente vinculado à conta: os boosters e as cartas que saem deles não podem ser trocados entre contas.</p></section>
      ${atos.map((a) => `<section class="painel"><h2>${esc(a.nome)}</h2><p>${esc(a.resumo || '')}</p><p class="mini">Deck gratuito: <b>${esc(a.deck_nome)}</b> · ${a.etapas.reduce((n, e) => n + e.cartas.length, 0)} cartas liberadas por missões.</p></section>`).join('')}
      <p class="mini">Enquanto isso, o <a href="#/duelo/tutorial">Tutorial</a> e o <a href="#/">Databook</a> continuam abertos para todos.</p>`;
    if (marcado) contagem($('#cpContagem', main), L.abertura_em, L.agora, () => setTimeout(() => U.navegar(), 1500));
    $('#cpInteresse', main).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const inp = $('input', ev.target), b = $('button', ev.target);
      b.disabled = true;
      try { await rpc('registrar_interesse', { p_email: inp.value, p_origem: 'site' }); aviso('Pronto! Avisaremos você na abertura.', 'ok'); inp.value = ''; } catch (e) { aviso(e.message, 'erro'); }
      b.disabled = false;
    });
  }

  U.rota(/^\/lancamento$/, pagina(async (main) => { teaser(main, await rpc('minha_campanha')); }));

  U.rota(/^\/campanha$/, pagina(async (main) => {
    const R = await rpc('minha_campanha');
    if (!R.lancamento.liberado) return teaser(main, R);
    const C = R.campanha || {}, ato = C.ato || 1;
    const fimISO = C.inicio ? new Date(new Date(C.inicio).getTime() + C.dias * 864e5).toISOString() : null;
    const M = R.missoes || [];
    const grupo = (titulo, lista, nota) => !lista.length ? '' : `<section class="painel"><h2>${titulo}</h2>${nota ? `<p class="mini">${nota}</p>` : ''}<ul class="cp-missoes">${lista.map((m) => `
      <li class="${m.concluida ? 'feita' : ''}"><div><b>${m.concluida ? '✔ ' : ''}${esc(m.titulo)}</b><small>${esc(m.descricao)}</small>${barra(m.contagem, m.alvo)}</div>
      <span class="chip">${m.contagem}/${m.alvo}</span><span class="chip ouro">+${m.pontos}</span>${m.titulo_premio ? `<span class="chip">título: ${esc(m.titulo_premio)}</span>` : ''}</li>`).join('')}</ul></section>`;
    const jornadaAberta = R.jornada_ate && new Date(R.jornada_ate) > new Date(R.lancamento.agora);
    const eventos = M.filter((m) => m.tipo === 'especial');
    const ativos = eventos.filter((m) => C.dia >= m.dia_inicio && C.dia <= m.dia_fim), proximos = eventos.filter((m) => C.dia < m.dia_inicio);
    const diaEm = (d) => dataBR(new Date(new Date(C.inicio).getTime() + (d - 1) * 864e5).toISOString()).replace(/ às.*/, '');
    main.innerHTML = `${cabecalho(esc(C.nome || 'Campanha'), C.em_andamento ? `Dia <b>${C.dia}</b> de ${C.dias} · <b>Ato ${ato}</b>${fimISO ? ` · termina em ${esc(dataBR(fimISO))}` : ''}` : C.dia > C.dias ? 'Campanha encerrada. As etapas já conquistadas podem ser resgatadas até ' + esc(dataBR(C.resgate_ate)) + '.' : 'A campanha começa em breve.')}
      ${!sessao ? `<section class="painel on-aviso"><p>Entre na sua conta para fazer missões, ganhar pontos e resgatar cartas.</p><p><a class="btn" href="#/conta?volta=${encodeURIComponent('/campanha')}">Entrar ou criar conta</a></p></section>` : ''}
      ${R.mochila ? `<section class="painel"><h2>🎁 Presente de Boas-vindas</h2><p>5 boosters de presente para começar: <b>4 Booster e 1 Booster Gold</b>. As cartas são sorteadas com as mesmas chances da loja, então o seu deck inicial é só seu. Um presente por conta.</p>
        <p class="mini">Vinculado à conta: os boosters e as cartas que saem deles não podem ser trocados entre contas.</p>${R.mochila.resgatada && (R.mochila.cartas || []).length ? `<details><summary>Cartas que saíram no seu presente (${R.mochila.cartas.length})</summary>${miniCartas(R.mochila.cartas)}</details>` : ''}
        <p>${R.mochila.resgatada ? '<span class="chip ok">Aberto</span>' : sessao ? '<button class="btn" type="button" id="cpMochila">Abrir os 5 boosters</button>' : ''}</p></section>` : ''}
      <section class="painel"><h2>Decks gratuitos da campanha</h2><p class="mini">Cada missão concluída dá Pontos de Ato ao ato em andamento. Com pontos, você libera as etapas do deck (5 cartas cada).</p>
        <div class="cp-atos">${(R.atos || []).map((a) => {
          const prox = a.etapas[a.etapas_resgatadas], total = a.etapas.length, aberto = a.ato <= ato && C.dia >= 1;
          return `<div class="cp-ato ${a.ato === ato ? 'atual' : ''}"><b>${esc(a.nome)}</b><small>${esc(a.deck_nome)}</small>
            <p>${a.pontos} pontos · etapas ${a.etapas_resgatadas}/${total}</p>${prox ? barra(a.pontos, prox.pontos) : barra(1, 1)}
            ${!aberto ? '<span class="chip">Ainda não começou</span>' : !prox ? '<span class="chip ok">Deck completo</span>'
              : sessao && a.pontos >= prox.pontos ? `<button class="btn" type="button" data-etapa="${a.ato}">Resgatar etapa ${a.etapas_resgatadas + 1}</button>`
              : `<span class="chip">Próxima etapa: ${prox.pontos} pontos</span>`}
            ${prox && aberto ? `<details><summary>Cartas da próxima etapa</summary>${miniCartas(prox.cartas)}</details>` : ''}</div>`;
        }).join('')}</div></section>
      ${jornadaAberta ? grupo('🧭 Jornada do Novato', M.filter((m) => m.tipo === 'jornada'), `Para contas novas, até ${esc(dataBR(R.jornada_ate))}. Cada passo vale pontos no ato em andamento.`) : ''}
      ${C.em_andamento ? grupo('☀ Missões diárias', M.filter((m) => m.tipo === 'diaria'), 'Renovam à meia-noite (horário de Brasília). Contam partidas online e contra a IA online (até 10 por dia), com 6 turnos ou mais.') : ''}
      ${C.em_andamento ? grupo('📅 Missões semanais', M.filter((m) => m.tipo === 'semanal'), 'Renovam toda segunda-feira. Ajudam a recuperar dias em que você não jogou.') : ''}
      ${C.em_andamento ? grupo(`📖 Missões narrativas — Ato ${ato}`, M.filter((m) => m.tipo === 'narrativa' && m.ato === ato), 'Ficam abertas durante todo o ato.') : ''}
      ${C.em_andamento ? grupo('⭐ Evento em andamento', ativos) : ''}
      ${proximos.length ? `<section class="painel"><h2>Próximos eventos</h2><ul>${proximos.map((m) => `<li><b>${esc(m.titulo)}</b> — ${C.inicio ? esc(diaEm(m.dia_inicio)) + ' a ' + esc(diaEm(m.dia_fim)) : `dias ${m.dia_inicio} a ${m.dia_fim}`}</li>`).join('')}</ul></section>` : ''}
      ${sessao ? `<section class="painel"><h2>🏅 Títulos e conquistas</h2>
        ${(R.titulos || []).length ? `<p><label>Título exibido: <select id="cpTitulo"><option value="">(nenhum)</option>${R.titulos.map((t) => `<option ${t === R.titulo ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></p>` : '<p>Conclua missões e eventos para ganhar títulos.</p>'}
        <p class="mini">Conquistas: ${(R.conquistas || []).length}. Títulos e insígnias são só cosméticos.</p></section>
      <section class="painel"><h2>🤝 Convide um amigo</h2><p>Quando o amigo concluir a Jornada do Novato, vocês dois ganham 1 Booster (até 10 convites recompensados).</p>
        <p><button class="btn sec" type="button" id="cpMeuCodigo">Ver meu código</button> <span id="cpCodigo" class="chip ouro" hidden></span></p>
        <form id="cpUsar" class="cp-form"><input maxlength="12" placeholder="Código de quem te convidou" aria-label="Código de convite"><button class="btn sec" type="submit">Usar convite</button></form>
        <p class="mini">O código só vale para contas criadas nos últimos 7 dias.</p></section>` : ''}
      <p><a class="btn dl-grande" href="#/pvp">⚔ Jogar e cumprir missões</a></p>`;
    const acao = (sel, fn) => { const el = $(sel, main); el && el.addEventListener('click', async () => { el.disabled = true; try { await fn(el); } catch (e) { aviso(e.message, 'erro'); el.disabled = false; } }); };
    acao('#cpMochila', async () => { const r = await rpc('resgatar_mochila'); abrirPresente((r && r.boosters) || []); });
    $$('[data-etapa]', main).forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try { const c = await rpc('resgatar_etapa', { p_ato: +b.dataset.etapa }); aviso(`Etapa resgatada: ${c.length} cartas foram para a sua coleção.`, 'ok'); U.navegar(); } catch (e) { aviso(e.message, 'erro'); b.disabled = false; }
    }));
    acao('#cpMeuCodigo', async (b) => { const c = await rpc('meu_convite'); const el = $('#cpCodigo', main); el.textContent = c; el.hidden = false; b.hidden = true; });
    const fu = $('#cpUsar', main);
    fu && fu.addEventListener('submit', async (ev) => { ev.preventDefault(); try { aviso(await rpc('usar_convite', { p_codigo: $('input', fu).value }), 'ok'); fu.hidden = true; } catch (e) { aviso(e.message, 'erro'); } });
    const st = $('#cpTitulo', main);
    st && st.addEventListener('change', async () => { try { await rpc('escolher_titulo', { p_titulo: st.value || null }); aviso('Título atualizado.', 'ok'); } catch (e) { aviso(e.message, 'erro'); } });
  }));

  U.rota(/^\/admin$/, pagina(async (main) => {
    const P = await meuPerfil();
    if (!P || !P.admin) { main.innerHTML = '<section class="painel"><h1>Área restrita</h1><p>Somente administradores.</p></section>'; return; }
    const I = await rpc('painel_indicadores');
    const L = I.lancamento, C = I.campanha || {};
    const n = (v) => `<b>${esc(String(v))}</b>`;
    const num = (v, r) => `<div class="numero">${n(v)}<span>${esc(r)}</span></div>`;
    const { data: missoes } = await sb.from('missoes').select('id,tipo,titulo,ativa,ato').order('ordem');
    const ESTADOS = { preparacao: 'Preparação (fechado)', pre_lancamento: 'Pré-lançamento (contagem regressiva)', lancamento: 'Lançamento (aberto)' };
    main.innerHTML = `${cabecalho('Painel administrativo', 'Indicadores e controles do lançamento. Toda alteração fica registrada.')}
      <section class="painel"><h2>Abertura</h2>
        <p>Estado: ${n(ESTADOS[L.estado] || L.estado)}${L.abertura_em ? ` · abertura marcada: ${n(dataBR(L.abertura_em))}` : ' · nenhuma data marcada'}</p>
        <p>Loja e PvP: ${L.travar_loja_pvp ? n('fechados até a abertura') : n('abertos como hoje')} <button class="btn sec" type="button" id="adTrava">${L.travar_loja_pvp ? 'Liberar loja e PvP' : 'Fechar loja e PvP até a abertura'}</button></p>
        <form id="adData" class="cp-form"><label>Data e hora da abertura (Brasília) <input type="datetime-local" required></label><button class="btn" type="submit">Marcar abertura</button></form>
        <p class="chips"><button class="btn sec" type="button" data-estado="preparacao">Voltar para preparação</button><button class="btn sec" type="button" data-estado="lancamento">Abrir agora</button></p>
        <form id="adTestador" class="cp-form"><input type="email" required placeholder="e-mail do testador" aria-label="E-mail do testador"><button class="btn sec" type="submit">Liberar testador</button></form>
      </section>
      <section class="painel"><h2>Indicadores</h2><div class="cp-numeros">
        ${num(I.contas, 'contas')}${num(I.contas_7d, 'contas novas (7 dias)')}${num(I.interessados, 'interessados')}${num(I.testadores, 'testadores')}
        ${num(I.ativos_dia, 'ativos hoje')}${num(I.ativos_semana, 'ativos 7 dias')}${num(I.ativos_mes, 'ativos 30 dias')}
        ${num(I.partidas_validas, 'partidas válidas')}${num(I.partidas_invalidas, 'partidas não contadas')}
        ${num(I.mochilas, 'mochilas')}${num(I.etapas, 'etapas resgatadas')}${num(I.cartas_distribuidas, 'cartas de recompensa')}
        ${num(I.indicacoes, 'convites usados')}${num(I.indicacoes_recompensadas, 'convites recompensados')}
        ${num(I.pedidos_pagos, 'pedidos pagos')}${num(reais(I.receita_centavos), 'receita total')}${num(reais(I.receita_7d_centavos), 'receita 7 dias')}
      </div>
      <p class="mini">Campanha: ${esc(C.nome || '—')} · dia ${C.dia || 0} · ato ${C.ato || '—'} · partidas por modo: ${esc(JSON.stringify(I.partidas_por_modo))} · missões concluídas: ${esc(JSON.stringify(I.missoes_concluidas))} · decks completos: ${esc(JSON.stringify(I.decks_completos))}</p></section>
      <section class="painel"><h2>Missões</h2><ul class="cp-missoes">${(missoes || []).map((m) => `<li><div><b>${esc(m.titulo)}</b><small>${esc(m.tipo)}${m.ato ? ' · ato ' + m.ato : ''} · ${esc(m.id)}</small></div><button class="btn ${m.ativa ? 'sec' : ''}" type="button" data-missao="${esc(m.id)}" data-ativa="${!m.ativa}">${m.ativa ? 'Desativar' : 'Ativar'}</button></li>`).join('')}</ul></section>
      <section class="painel"><h2>Registro administrativo</h2><ul>${(I.log || []).map((l) => `<li>${esc(dataBR(l.em))} — ${esc(l.acao)} ${esc(JSON.stringify(l.dados))}</li>`).join('') || '<li>Nada ainda.</li>'}</ul></section>`;
    const feito = (m) => { aviso(m || 'Feito.', 'ok'); U.navegar(); };
    $('#adTrava', main).addEventListener('click', async () => {
      if (!confirm(L.travar_loja_pvp ? 'Liberar a loja e o PvP para todos agora?' : 'Fechar a loja e o PvP para quem não é admin/testador até a abertura?')) return;
      try { await rpc('definir_trava_loja_pvp', { p_travar: !L.travar_loja_pvp }); feito(); } catch (e) { aviso(e.message, 'erro'); }
    });
    $('#adData', main).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const v = $('input', ev.target).value; if (!v) return;
      if (!confirm(`Marcar a abertura oficial para ${v.replace('T', ' às ')} (horário de Brasília)? A contagem regressiva fica pública e tudo abre sozinho nessa hora.`)) return;
      try { await rpc('definir_abertura', { p_quando: v.replace('T', ' ') + ':00', p_fuso: 'America/Sao_Paulo' }); feito('Abertura marcada.'); } catch (e) { aviso(e.message, 'erro'); }
    });
    $$('[data-estado]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!confirm(`Mudar o estado para "${ESTADOS[b.dataset.estado]}" agora?`)) return;
      try { await rpc('definir_estado_lancamento', { p_estado: b.dataset.estado }); feito(); } catch (e) { aviso(e.message, 'erro'); }
    }));
    $('#adTestador', main).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try { aviso(await rpc('adicionar_testador', { p_email: $('input', ev.target).value }), 'ok'); ev.target.reset(); } catch (e) { aviso(e.message, 'erro'); }
    });
    $$('[data-missao]', main).forEach((b) => b.addEventListener('click', async () => {
      try { await rpc('admin_missao', { p_id: b.dataset.missao, p_ativa: b.dataset.ativa === 'true' }); feito(); } catch (e) { aviso(e.message, 'erro'); }
    }));
    // ---- Universo Vaníres: os dois jogos, carteira de Diamantes e saúde do plano grátis
    let VV = null; try { VV = await rpc('painel_vanires'); } catch (e) { /* vanires.sql ainda não aplicado */ }
    if (VV) {
      const S = VV.saude || {}, pct = (a, b) => Math.round((100 * a) / b);
      const alerta = (a, b, nome) => (pct(a, b) >= 70 ? `<p class="cp-erro">⚠ ${esc(nome)} em ${pct(a, b)}% do limite do plano grátis: hora de avaliar um plano maior.</p>` : '');
      const EST = { operacional: 'Operacional', instabilidade: 'Instabilidade', manutencao: 'Em manutenção', indisponivel: 'Indisponível' };
      main.insertAdjacentHTML('beforeend', `
      <section class="painel"><h2>Universo Vaníres</h2><div class="cp-numeros">
        ${num(VV.contas, 'Contas Vaníres')}${num(VV.so_tcg, 'só TCG')}${num(VV.so_origem, 'só A Origem')}${num(VV.os_dois, 'jogam os dois')}
        ${num(VV.ativos_dia, 'ativos hoje (DAU)')}${num(VV.ativos_semana, 'ativos 7 dias (WAU)')}${num(VV.ativos_mes, 'ativos 30 dias (MAU)')}
        ${num(VV.diamantes_circulacao, '💎 em circulação')}${num(VV.diamantes_comprados, '💎 comprados')}${num(VV.diamantes_conquistados, '💎 conquistados')}${num(VV.diamantes_promocionais, '💎 promocionais')}${num(VV.diamantes_gastos_30d, '💎 gastos (30 dias)')}
      </div>
      <h3>Saúde do servidor (plano grátis)</h3>
      <p>Banco: ${n(S.banco_mb + ' MB')} de ${S.banco_limite_mb} MB (${pct(S.banco_mb, S.banco_limite_mb)}%) · contas ativas no mês: ${n(S.contas_mes)} de ${S.contas_limite}</p>
      ${alerta(S.banco_mb, S.banco_limite_mb, 'O banco de dados')}${alerta(S.contas_mes, S.contas_limite, 'O número de contas ativas')}
      <p class="mini">Tráfego e chamadas de funções: conferir em Supabase › Organization › Usage (limites: 5 GB/mês e 500 mil chamadas/mês).</p>
      <h3>Status dos serviços</h3>
      <ul class="cp-missoes">${(VV.servicos || []).map((s) => `<li><div><b>${esc(s.nome)}</b><small>${esc(EST[s.estado] || s.estado)}${s.mensagem ? ' · ' + esc(s.mensagem) : ''}</small></div>
        <form class="cp-form" data-servico="${esc(s.id)}"><select aria-label="Estado de ${esc(s.nome)}">${Object.entries(EST).map(([k, v]) => `<option value="${k}"${k === s.estado ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <input placeholder="mensagem (opcional)" value="${esc(s.mensagem || '')}" aria-label="Mensagem"><button class="btn sec" type="submit">Salvar</button></form></li>`).join('')}</ul>
      <h3>Diamantes (crédito manual)</h3>
      <form id="adDiam" class="cp-form"><input type="email" required placeholder="e-mail da conta" aria-label="E-mail">
        <select aria-label="Tipo"><option value="conquistado">Conquistado (prêmio)</option><option value="promocional">Promocional (campanha)</option><option value="ajuste">Ajuste (retira)</option></select>
        <input type="number" min="1" max="100000" required placeholder="quantidade" aria-label="Quantidade"><input required placeholder="motivo" aria-label="Motivo"><button class="btn" type="submit">Lançar</button></form>
      <ul>${(VV.movimentos || []).map((m) => `<li>${esc(dataBR(m.quando))} — ${esc(m.email)} · ${esc(m.tipo)} ${m.qtd > 0 ? '+' : ''}${m.qtd} 💎 · ${esc(m.jogo)} · ${esc(m.origem || '')}</li>`).join('') || '<li>Nenhuma movimentação de Diamantes ainda.</li>'}</ul></section>`);
      $$('[data-servico]', main).forEach((f) => f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try { await rpc('definir_servico', { p_id: f.dataset.servico, p_estado: $('select', f).value, p_mensagem: $('input', f).value }); feito('Status atualizado.'); } catch (e) { aviso(e.message, 'erro'); }
      }));
      $('#adDiam', main).addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const [em, , qt, mo] = $$('input', ev.target).map((i) => i.value), tp = $('select', ev.target).value;
        if (!confirm(`${tp === 'ajuste' ? 'Retirar' : 'Creditar'} ${qt} Diamantes (${tp}) na conta ${em}? Motivo: ${mo}. Fica registrado.`)) return;
        try { const r = await rpc('admin_diamantes', { p_email: em, p_tipo: tp, p_qtd: Number(qt), p_motivo: mo }); feito(`Feito. Saldo agora: ${r.saldo} 💎.`); } catch (e) { aviso(e.message, 'erro'); }
      });
    }
  }, { login: 'Entre com a conta de administrador.' }));

  // ------------------------------------------------------------------ VANÍRES LOBBY
  // Porta de entrada do universo: Conta Vaníres → escolha do jogo. A sessão é a mesma do site inteiro
  // (TCG em #/online, A Origem em origem/), então ninguém faz login duas vezes.
  const plataforma = () => (/Android/i.test(navigator.userAgent) ? 'android' : /Windows/i.test(navigator.userAgent) ? 'windows' : 'web');
  const ESTADO_SERV = { operacional: ['Operacional', 'ok'], instabilidade: ['Instabilidade', 'aviso'], manutencao: ['Em manutenção', 'aviso'], indisponivel: ['Indisponível', 'erro'] };
  async function vivo(url, metodo) {          // verificação real: a função ou a página respondem?
    try { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000); const r = await fetch(url, { method: metodo || 'GET', signal: ctl.signal, cache: 'no-store' }); clearTimeout(t); return r.ok || r.status === 204; } catch (e) { return false; }
  }
  U.rota(/^\/lobby$/, pagina(async (main) => {
    const [P, ST] = await Promise.all([rpc('meu_perfil_vanires'), rpc('status_servicos')]);
    rpc('registrar_acesso', { p_jogo: 'lobby', p_plataforma: plataforma() }).catch(() => {});
    const DL = (CFG && CFG.downloads) || {};
    let doApp = null; try { doApp = sessionStorage.getItem('lb_app'); } catch (e) { /* */ }
    const serv = Object.fromEntries((ST.servicos || []).map((s) => [s.id, s]));
    const nome = (P && P.nome) || 'Jogador';
    const ini = esc(nome.trim().charAt(0).toUpperCase() || 'V');
    const cartao = (id, cls, fundo, logo, titulo, desc, botao, extra) => {
      const s = serv[id] || { estado: 'operacional' }, [rot, tom] = ESTADO_SERV[s.estado] || ESTADO_SERV.operacional;
      const fechado = s.estado === 'manutencao' || s.estado === 'indisponivel';
      return `<article class="lb-jogo ${cls}${fechado ? ' fechado' : ''}" style="--fundo:url('${absUrl(fundo)}')">
        <div class="lb-arte"><img src="${logo}" alt="" loading="lazy"></div>
        <div class="lb-corpo"><h2>${titulo}</h2>
          <p class="lb-status" data-servico="${id}"><span class="lb-ponto ${tom}"></span>${rot}${s.mensagem ? ' · ' + esc(s.mensagem) : ''}</p>
          <button class="lb-entrar" type="button" data-jogo="${id}"${id === 'tcg' ? ' data-tela-cheia' : ''}${fechado ? ' disabled' : ''}>${botao}</button>
          <button class="lb-passe" type="button" data-passe="${id}" title="Passe da Temporada">👑 Passe da Temporada</button>
          <p class="lb-desc">${desc}</p>${extra || ''}</div></article>`;
    };
    const baixar = (rot, url, icone) => (url ? `<a class="btn sec" href="${esc(url)}" rel="noopener">${icone} ${rot}</a>` : `<span class="btn sec lb-embreve" title="Link de download em preparação">${icone} ${rot} · em breve</span>`);
    main.innerHTML = `<section class="lb">
      <header class="lb-topo">
        <div class="lb-marca"><img src="assets/ui/emblema.webp" alt="" width="34" height="30"><span><b>Vaníres Lobby</b><small>Universo O Renegado de Vaníres</small></span></div>
        <div class="lb-conta">
          ${window.Avatar ? `<a class="lb-avatar lb-avatar-foto" href="#/perfil" title="Meu perfil e personagem"><img src="${esc(window.Avatar.fotoSrc(P.avatar) || window.Avatar.fotoSrc('f_zero'))}" alt="Meu perfil"></a>` : `<span class="lb-avatar" aria-hidden="true">${ini}</span>`}
          <span class="lb-quem"><b>${esc(nome)}</b><small title="Identificador da Conta Vaníres">ID ${esc(String(P.id).slice(0, 8).toUpperCase())}</small></span>
          <button type="button" class="lb-diam" id="lbDiam" title="Ver extrato de Diamantes">💎 <b>${P.carteira.saldo}</b></button>
          <span class="lb-premium" title="Passes Premium em preparação">${P.assinaturas && P.assinaturas.length ? '⭐ Premium' : 'Sem passe Premium'}</span>
        </div>
        <nav class="lb-links" aria-label="Conta Vaníres"><a href="#/conta">Perfil, compras e configurações</a><a href="#/minhas-cartas">Minhas cartas</a><a href="#/loja">🛒 Loja</a><button type="button" id="lbSair">Sair da conta</button></nav>
      </header>
      <p class="lb-ola">Bem-vindo, ${esc(nome)}. A mesma conta vale nos dois jogos: escolha seu destino.</p>
      <div class="lb-jogos">
        ${cartao('tcg', 'lb-tcg', 'assets/lobby/tcg_fundo.jpg', 'assets/lobby/tcg_capa.webp', 'O Renegado de Vaníres — TCG',
          'Construa seu deck, descubra cartas dos clãs de Vaníres, enfrente adversários, desenvolva suas estratégias e dispute seu lugar nos rankings.',
          'ENTRAR NO TCG ONLINE', `${window.TCG_APP && !window.TCG_APP.noApp ? `<div class="lb-baixar"><p><b>No celular:</b> baixe o app Android do TCG. Mesmo servidor e mesma conta.</p><p class="chips">${window.TCG_APP.botao('btn sec')}</p></div>` : ''}<p class="lb-versao">${esc(window.DB ? window.DB.D.meta.totais.cartas + ' cartas · base de ' + window.DB.D.meta.gerado_em.slice(0, 10) : '')}</p>`)}
        ${cartao('origem', 'lb-origem', 'assets/lobby/origem_fundo.jpg', 'assets/lobby/origem_logo.png', 'O Renegado de Vaníres: A Origem',
          'Entre no mundo de Vaníres, acompanhe a jornada de Zero Fozag, explore regiões perigosas, enfrente criaturas, descubra mistérios e sobreviva em uma aventura de RPG.',
          doApp ? 'VOLTAR AO ORIGIN SURVIVAL' : 'ENTRAR NO ORIGIN SURVIVAL', `<div class="lb-baixar"><p><b>Melhor desempenho:</b> baixe o jogo. No navegador ele também funciona.</p>
            <p class="chips">${baixar('Windows (PC)', DL.windows, '🖥')}${baixar('Android (APK)', DL.android, '📱')}</p></div><p class="lb-versao" id="lbVerOrigem"></p>`)}
      </div>
      <section class="lb-servicos" aria-label="Status dos serviços"><h3>Status dos serviços</h3><ul id="lbServ">${(ST.servicos || []).map((s) => `<li data-id="${s.id}"><span class="lb-ponto"></span>${esc(s.nome)} <small>verificando…</small></li>`).join('')}</ul></section>
    </section>`;

    // status: estado declarado pela administração + verificação real de cada serviço
    const fn = (nomeFn) => vivo(CFG.url + '/functions/v1/' + nomeFn, 'OPTIONS');
    const checks = {
      conta: Promise.resolve(!!P), carteira: Promise.resolve(P && P.carteira != null), temporadas: Promise.resolve(true),
      tcg: fn('pvp'), pagamentos: fn('pix'), origem: vivo('origem/index.html', 'HEAD'),
    };
    for (const s of ST.servicos || []) {
      const li = $(`#lbServ [data-id="${s.id}"]`, main); if (!li) continue;
      checks[s.id].then((ok) => {
        let est = s.estado; if (!ok && est === 'operacional') est = s.id === 'origem' ? 'indisponivel' : 'instabilidade';
        const [rot, tom] = ESTADO_SERV[est];
        li.innerHTML = `<span class="lb-ponto ${tom}"></span>${esc(s.nome)} <small>${rot}${s.mensagem ? ' · ' + esc(s.mensagem) : ''}</small>`;
        if (s.id === 'origem' && !ok && !doApp) {       // versão web ainda não publicada: o botão avisa em vez de levar a uma página vazia
          const b = $('[data-jogo="origem"]', main); if (b) { b.disabled = true; b.textContent = 'EM BREVE NO NAVEGADOR'; }
        }
      });
    }
    vivo('origem/data/config.js').then(async (ok) => {
      if (!ok) return;
      try { const t = await (await fetch('origem/data/config.js', { cache: 'no-store' })).text(); const v = /versao:\s*'([^']+)'/.exec(t); if (v) $('#lbVerOrigem', main).textContent = 'Versão ' + v[1]; } catch (e) { /* */ }
    });
    $$('[data-jogo]', main).forEach((b) => b.addEventListener('click', async () => {
      const jogo = b.dataset.jogo;
      try { await rpc('registrar_acesso', { p_jogo: jogo, p_plataforma: plataforma() }); } catch (e) { /* não impede de jogar */ }
      if (jogo === 'tcg') location.hash = '#/online';
      else if (doApp) { window.close(); aviso('O Origin Survival continua aberto no seu ' + (doApp === 'android' ? 'celular' : 'PC') + '. Pode voltar para ele.', 'ok'); }
      else location.href = 'origem/index.html';
    }));
    $$('[data-passe]', main).forEach((b) => b.addEventListener('click', () => abrirPasse(b.dataset.passe)));
    $('#lbSair', main).addEventListener('click', async () => {
      if (!confirm('Sair da Conta Vaníres neste aparelho?')) return;
      await sb.auth.signOut(); location.hash = '#/';
    });
    $('#lbDiam', main).addEventListener('click', async () => {
      try {
        const C = await rpc('minha_carteira');
        U.abrirModal(`<h2>💎 Diamantes</h2><p>Saldo: <b>${C.saldo}</b> (comprados ${C.comprados} · conquistados ${C.conquistados} · promocionais ${C.promocionais})</p>
          <p class="mini">O mesmo saldo vale no TCG e em A Origem.</p>
          <ul>${(C.extrato || []).map((m) => `<li>${esc(dataBR(m.quando))} — ${m.qtd > 0 ? '+' : ''}${m.qtd} 💎 (${esc(m.tipo)}${m.jogo !== 'central' ? ' · ' + esc(m.jogo === 'tcg' ? 'TCG' : 'A Origem') : ''}) · saldo ${m.saldo}</li>`).join('') || '<li>Nenhuma movimentação ainda.</li>'}</ul>`);
      } catch (e) { aviso(e.message, 'erro'); }
    });
  }, { login: 'Entre com sua Conta Vaníres para escolher o jogo. É a mesma conta do TCG: quem já tem cadastro não precisa criar outro.' }));

  // ------------------------------------------------------------------ HALL DA FAMA
  U.rota(/^\/hall-da-fama$/, pagina(async (main) => {
    const [{ data: temps }, { data: rank }, { data: hall }] = await Promise.all([
      sb.from('temporadas').select('*').order('id', { ascending: false }),
      sb.from('ranking').select('*').order('posicao').limit(100),
      sb.from('hall_da_fama').select('*').lte('posicao', 10).order('temporada_id', { ascending: false }).order('posicao'),
    ]);
    const atual = (temps || []).find((t) => t.ativa);
    const passadas = (temps || []).filter((t) => !t.ativa);
    const meu = sessao && sessao.user.id;
    const medalha = (p) => (p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p + 'º');
    main.innerHTML = `${cabecalho('Hall da Fama', 'Ranking oficial do PvP Rankeado. O PvP Free não conta pontos aqui.')}
      <section class="painel"><h2>${esc(atual ? atual.nome : 'Temporada atual')} <small>desde ${atual ? new Date(atual.inicio).toLocaleDateString('pt-BR') : '—'}</small></h2>
        ${atual && Array.isArray(atual.recompensas) && atual.recompensas.length ? `<p><b>Recompensas:</b> ${atual.recompensas.map((f) => `${f.de === f.ate ? f.de + 'º' : f.de + 'º a ' + f.ate + 'º'}: ${(f.cartas || []).map((c) => U.L.carta(c)).join(', ')}`).join(' · ')}</p>` : ''}
        ${(rank || []).length ? `<table class="tabela on-rank"><thead><tr><th>#</th><th>Jogador</th><th>ELO</th><th>V</th><th>D</th></tr></thead><tbody>
          ${rank.map((r) => `<tr class="${r.id === meu ? 'on-eu' : ''}"><td>${medalha(r.posicao)}</td><td>${esc(r.apelido)}</td><td><b>${r.elo}</b></td><td>${r.rank_vitorias}</td><td>${r.rank_derrotas}</td></tr>`).join('')}</tbody></table>`
          : '<p class="muted">Ninguém jogou o Rankeado nesta temporada ainda. Seja o primeiro: <a href="#/pvp">jogar agora</a>.</p>'}
      </section>
      ${passadas.map((t) => { const top = (hall || []).filter((h) => h.temporada_id === t.id); return `<section class="painel"><h2>👑 ${esc(t.nome)}</h2>${top.length ? `<ol class="on-hall">${top.map((h) => `<li><span>${medalha(h.posicao)}</span> <b>${esc(h.apelido)}</b> <small>ELO ${h.elo} · ${h.vitorias} vitórias</small></li>`).join('')}</ol>` : '<p class="muted">Sem registros.</p>'}</section>`; }).join('')}`;
  }));

  // ------------------------------------------------------------------ TERMOS E PRIVACIDADE
  const contato = () => (CFG.contato ? `pelo contato oficial: <b>${esc(CFG.contato)}</b>` : 'pelos canais oficiais da Alien Gang Comics');
  U.rota(/^\/termos$/, (main) => {
    main.innerHTML = `<section class="painel on-legal"><h1>Termos de Uso — Confronto dos Clãs Online</h1><p class="mini">Versão 3 · 12 de dezembro de 2026 (inclui amigos, trocas e chat)</p>
      <h2>1. O serviço</h2><p>O modo online do Confronto dos Clãs (TCG O Renegado de Vanires), da Alien Gang Comics, oferece conta de jogador, coleção digital de cartas, loja, partidas entre jogadores (PvP) e ranking. O Databook e o Duelo contra a IA continuam gratuitos e não exigem conta.</p>
      <h2>2. Conta</h2><p>Você precisa de um e-mail válido e é responsável pela sua senha. Menores de 18 anos só podem usar a loja com autorização e acompanhamento do responsável legal. Uma pessoa pode ter uma conta; contas usadas para trapaça podem ser suspensas.</p>
      <h2>3. Cartas digitais</h2><p>As cartas da coleção online são uma licença de uso dentro do jogo, sem valor monetário e não conversível em dinheiro pelo jogo; só podem passar para outra conta pelas trocas entre amigos dentro do jogo (item 6). Cartas recebidas de presente (Presente de Boas-vindas) ficam vinculadas à conta e não podem ser trocadas. Elas não são as cartas físicas. Decks e cartas avulsas têm conteúdo fixo, informado antes da compra. Os <b>Boosters</b> trazem 6 cartas sorteadas pelo servidor no momento da confirmação do pagamento; as chances de cada raridade, por posição da carta no pacote, ficam publicadas na loja antes da compra e são as mesmas usadas no sorteio. Cartas repetidas somam cópias na coleção.</p>
      <h2>4. Pagamentos</h2><p>Os pagamentos são feitos por Pix, processados pelo Mercado Pago. As cartas são liberadas após a confirmação do pagamento. Você pode desistir da compra em até 7 dias (art. 49 do Código de Defesa do Consumidor); nesse caso o valor é devolvido e as cartas compradas são retiradas da coleção. Pedidos de reembolso ou problemas com pagamento: ${contato()}.</p>
      <h2>5. PvP, ranking e recompensas</h2><p>O servidor confere todas as jogadas. É proibido usar programas, bugs ou combinação de resultados para ganhar vantagem; o resultado de partidas assim pode ser anulado e a conta, suspensa. O PvP Free não conta para o ranking. Os desafios X1 entre amigos valem só para o Ranking Rei do X1, separado do Rankeado (no máximo 3 partidas por dia contra o mesmo amigo contam; combinar resultados também é proibido aqui). No fim de cada temporada, o ranking é registrado no Hall da Fama e as recompensas anunciadas são entregues na coleção dos jogadores premiados.</p>
      <h2>6. Amigos, chat e trocas entre jogadores</h2><p>Jogadores amigos podem conversar e trocar cartas e Diamantes entre si. A troca só acontece quando as duas partes aceitam, e o servidor confere e move tudo de uma vez. <b>A Alien Gang Comics não se responsabiliza por trocas, vendas, acordos ou pagamentos combinados entre jogadores, dentro ou fora do jogo</b>, e troca concluída não é desfeita. Nunca passe sua senha ou dados pessoais a outro jogador. O chat Global usa Megafones (1 Megafone = 1 Diamante, gasto por mensagem). Mensagens ofensivas, golpes e propaganda podem ser apagados e o autor silenciado pelo GM.</p>
      <h2>6.1 Conduta e GM oficial</h2><p>Apelidos ofensivos, discriminatórios ou que imitem outras pessoas podem ser trocados ou removidos. O GM oficial do jogo aparece sempre com o selo <b>[GM]</b> e o símbolo de verificado, colocados pelo servidor; nenhum jogador pode usar "[GM]" no nome. Desconfie de quem se apresentar como GM sem esse selo.</p>
      <h2>7. Mudanças e disponibilidade</h2><p>O jogo pode receber ajustes de regras, cartas e equilíbrio. O serviço pode passar por manutenção. Mudanças relevantes nestes termos serão avisadas no site.</p>
      <h2>8. Propriedade intelectual</h2><p>Personagens, artes, textos e marcas do Renegado de Vanires pertencem à Alien Gang Comics.</p>
      <p><a href="#/privacidade">Política de Privacidade</a></p></section>`;
  });
  U.rota(/^\/privacidade$/, (main) => {
    main.innerHTML = `<section class="painel on-legal"><h1>Política de Privacidade</h1><p class="mini">Versão 1 · dezembro de 2026 · conforme a Lei Geral de Proteção de Dados (LGPD)</p>
      <h2>Quais dados coletamos</h2><ul><li><b>Conta:</b> e-mail e senha (a senha é guardada de forma criptografada pelo provedor de login).</li><li><b>Jogo:</b> apelido, coleção de cartas, partidas, ELO e posição no ranking.</li><li><b>Social:</b> lista de amigos, mensagens do chat privado e do chat Global, e o histórico de trocas (guardados para o serviço funcionar e para apurar denúncias de golpe ou abuso).</li><li><b>Compras:</b> pedidos, valores e identificador do pagamento. Os dados bancários e o CPF do pagador ficam com o Mercado Pago, não com o jogo.</li></ul>
      <h2>Para que usamos</h2><p>Para manter sua conta, entregar as cartas compradas, organizar as partidas e o ranking, e prevenir fraudes. Não vendemos dados e não enviamos publicidade sem o seu consentimento.</p>
      <h2>O que fica público</h2><p>Apenas o apelido, o ELO e as vitórias/derrotas no ranking e no Hall da Fama, e as mensagens que você enviar ao chat Global. Seus amigos veem seu ID de jogador e as cartas que você pode trocar. Seu e-mail nunca é exibido.</p>
      <h2>Com quem compartilhamos</h2><p>Supabase (hospedagem do banco de dados e do login) e Mercado Pago (pagamentos), somente o necessário para o serviço funcionar.</p>
      <h2>Por quanto tempo</h2><p>Enquanto a conta existir. Registros de pagamento podem ser mantidos pelo prazo exigido por lei.</p>
      <h2>Seus direitos</h2><p>Você pode pedir acesso, correção ou exclusão dos seus dados e da sua conta ${contato()}. O apelido pode ser alterado a qualquer momento em <a href="#/conta">Minha conta</a>.</p>
      <h2>Armazenamento no navegador</h2><p>O site guarda no seu navegador a sessão de login e suas preferências de jogo. Não usamos cookies de publicidade.</p>
      <p><a href="#/termos">Termos de Uso</a></p></section>`;
  });

  window.Online = { CONFIGURADO, cliente, chamar, sessao: () => sessao, precoNaFicha, abrirBooster };
})();
