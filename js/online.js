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
  const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const MODOS = {
    free: { nome: 'PvP Free', icone: '🎲', desc: 'Jogue com qualquer carta do jogo (deck pronto ou o seu deck montado). Não conta para o ranking nem para o Hall da Fama.' },
    rankeado: { nome: 'PvP Rankeado', icone: '🏆', desc: 'Vale ELO, ranking da temporada e recompensas. Só deck pronto ou deck montado com cartas da sua coleção.' },
  };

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
      const { data } = await sb.auth.getSession();
      sessao = data.session;
      if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
      sb.auth.onAuthStateChange((ev, s) => {
        const mudou = (s && s.user.id) !== (sessao && sessao.user.id);
        sessao = s; if (mudou) perfil = null;
        topo();
        if (ev === 'PASSWORD_RECOVERY') location.hash = '#/conta/nova-senha';
      });
      topo();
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
  }
  document.addEventListener('DOMContentLoaded', topo);
  // sessão salva ou volta do e-mail de confirmação: liga o cliente já na abertura
  try {
    if (CONFIGURADO && (/[?&]code=/.test(location.search) || Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)))) cliente().catch(() => {});
  } catch (e) { /* sem armazenamento */ }

  // ------------------------------------------------------------------ utilidades de página
  const emBreve = (main) => { main.innerHTML = `<section class="painel on-aviso"><h1>Modo online</h1><p>O modo online (conta, coleção, loja, PvP e Hall da Fama) está chegando. Enquanto isso, jogue o <a href="#/duelo">Duelo contra a IA</a> e a <a href="#/guerra">Guerra do Renegado</a>.</p></section>`; };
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
      ['#/pvp', '⚔', 'Jogar PvP', 'Enfrente outros jogadores no Free ou no Rankeado.'],
      ['#/minhas-cartas', '🂠', 'Minhas cartas', 'Sua coleção oficial, usada no PvP Rankeado.'],
      ['#/loja', '🛒', 'Loja', 'Boosters, decks e cartas com pagamento por Pix.'],
      ['#/hall-da-fama', '👑', 'Hall da Fama', 'Ranking da temporada e campeões.'],
      ['#/conta', '👤', 'Minha conta', 'Entrar, criar conta, apelido e estatísticas.'],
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
    main.innerHTML = `${cabecalho('Minha conta')}
      <div class="grade dl-grade2">
        <section class="painel"><h2>Perfil</h2>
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
          <p><a class="btn" href="#/pvp">⚔ Jogar PvP</a> <a class="btn sec" href="#/minhas-cartas">Minhas cartas</a></p>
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
  }));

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
          ${aba !== 'esqueci' ? `<label>Senha<input id="cSenha" type="password" minlength="8" required autocomplete="${aba === 'criar' ? 'new-password' : 'current-password'}"></label>` : ''}
          ${aba === 'criar' ? '<label class="on-check"><input id="cTermos" type="checkbox" required> Li e aceito os <a href="#/termos" target="_blank">Termos de Uso</a> e a <a href="#/privacidade" target="_blank">Política de Privacidade</a>. Menores de 18 anos precisam da autorização do responsável.</label>' : ''}
          <button class="btn dl-grande" type="submit">${{ entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Enviar link para trocar a senha' }[aba]}</button>
          <p class="mini" id="cMsg" role="status"></p>
        </form>
      </section>`;
      $$('[data-aba]', main).forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba; desenhar(); }));
      $('#fConta', main).addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = $('#cMsg', main), bt = $('button[type=submit]', main);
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
            msg.textContent = '✔ Conta criada! Abra o e-mail que enviamos e clique no link para confirmar. Depois é só entrar.';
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
      <label>Nova senha<input id="nSenha" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn" type="submit">Salvar nova senha</button><p class="mini" id="nMsg" role="status"></p></form></section>`;
    $('#fSenha', main).addEventListener('submit', async (e) => {
      e.preventDefault();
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
  U.rota(/^\/loja$/, pagina(async (main, _p, query) => {
    const { data: prods, error } = await sb.from('produtos').select('*').eq('ativo', true).order('ordem');
    if (error) throw error;
    let pedidos = [];
    if (sessao) { const r = await sb.from('pedidos').select('id, produto_id, valor_centavos, status, criado_em, cartas_recebidas').order('criado_em', { ascending: false }).limit(10); pedidos = r.data || []; }
    const STATUS = { pendente: 'Aguardando pagamento', pago: 'Pago', cancelado: 'Cancelado', expirado: 'Expirado' };
    const boosters = prods.filter((p) => p.tipo === 'booster');
    const decks = prods.filter((p) => p.tipo !== 'carta' && p.tipo !== 'booster');
    const avulsas = prods.filter((p) => p.tipo === 'carta' && (p.cartas || []).length === 1).map((p) => ({ p, id: p.cartas[0], c: carta(p.cartas[0]) }));
    const RAR = { UL: 'Ultra Lendária', U: 'Única', UR: 'Ultra Rara', SR: 'Super Rara', R: 'Rara', C: 'Comum' };
    const ABAS = ['boosters', 'decks', 'cartas'].filter((a) => a === 'cartas' || (a === 'boosters' ? boosters : decks).length);
    const f = { aba: ABAS.includes(query.aba) ? query.aba : ABAS[0], q: query.q || '', rar: query.rar || '', cla: query.cla || '', ord: query.ord || 'preco-desc', n: 60 };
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
      U.setQuery({ aba: f.aba, q: f.q, rar: f.rar, cla: f.cla, ord: f.ord === 'preco-desc' ? '' : f.ord });
      const lista = f.aba === 'cartas' ? filtrar() : [];
      main.innerHTML = `${cabecalho('Loja', 'Pagamento por Pix. As cartas entram na sua conta assim que o pagamento é confirmado. Decks e cartas avulsas têm conteúdo fixo; os Boosters são sorteados, com as chances informadas antes da compra.')}
      <div class="chips on-abas" role="tablist">
        ${boosters.length ? `<button type="button" class="btn ${f.aba === 'boosters' ? '' : 'sec'}" data-aba="boosters">✨ Boosters (${boosters.length})</button>` : ''}
        ${decks.length ? `<button type="button" class="btn ${f.aba === 'decks' ? '' : 'sec'}" data-aba="decks">📦 Decks (${decks.length})</button>` : ''}
        <button type="button" class="btn ${f.aba === 'cartas' ? '' : 'sec'}" data-aba="cartas">🂠 Cartas avulsas (${avulsas.length})</button>
      </div>
      ${f.aba === 'boosters' ? `<div class="on-boosters">${boosters.map((p) => `<article class="painel on-booster ${p.id.includes('gold') ? 'gold' : ''}">
        <img src="${esc(p.imagem)}" alt="Pacote ${esc(p.nome)}" loading="lazy">
        <div class="on-booster-txt"><h3>${esc(p.nome)}</h3><p>${esc(p.descricao || '')}</p>
        <p class="on-preco">${reais(p.preco_centavos)} <small>· 6 cartas</small></p>
        <button class="btn dl-grande" type="button" data-comprar="${esc(p.id)}">Comprar com Pix</button>
        ${tabelaChances(p, RAR)}</div></article>`).join('')}</div>
        <p class="mini">Cada pacote é sorteado no servidor no momento em que o Pix é confirmado. Cartas que você já tem somam cópias na sua coleção.</p>`
      : f.aba === 'decks' ? `<div class="on-loja">${decks.map((p) => `<article class="painel on-prod">
        ${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy">` : ''}
        <h3>${esc(p.nome)}</h3><p>${esc(p.descricao || '')}</p>
        <details><summary>Ver as ${(p.cartas || []).length} cartas</summary><ul class="dl-lista">${Object.entries((p.cartas || []).reduce((a, id) => { a[id] = (a[id] || 0) + 1; return a; }, {})).map(([id, n]) => `<li><span>${n}×</span> ${U.L.carta(id)}</li>`).join('')}</ul></details>
        <p class="on-preco">${reais(p.preco_centavos)}</p>
        <button class="btn dl-grande" type="button" data-comprar="${esc(p.id)}">Comprar com Pix</button></article>`).join('')}</div>` : `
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
        <p class="on-preco">${reais(p.preco_centavos)}</p>
        <button class="btn" type="button" data-comprar="${esc(p.id)}">Comprar</button></article>`).join('') || '<p class="muted">Nenhuma carta com esses filtros.</p>'}</div>
      ${lista.length > f.n ? `<p style="text-align:center"><button class="btn sec" type="button" id="lmais">Mostrar mais (${lista.length - f.n})</button></p>` : ''}`}
      ${pedidos.length ? `<section class="painel"><h2>Meus pedidos</h2><table class="tabela"><thead><tr><th>Data</th><th>Produto</th><th>Valor</th><th>Situação</th></tr></thead><tbody>
        ${pedidos.map((x) => `<tr><td>${new Date(x.criado_em).toLocaleString('pt-BR')}</td><td>${esc((prods.find((p) => p.id === x.produto_id) || {}).nome || x.produto_id)}</td><td>${reais(x.valor_centavos)}</td><td>${x.status === 'pago' ? '<span class="chip ok">Pago</span>' : esc(STATUS[x.status] || x.status)}${x.status === 'pago' && (x.cartas_recebidas || []).length ? ` <button class="btn mini-btn" type="button" data-abrir="${esc(x.id)}">${abertos().includes(x.id) ? 'Ver cartas' : '✨ Abrir pacote'}</button>` : ''}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <p class="mini">Compras por menores de 18 anos precisam da autorização do responsável. Direito de arrependimento: veja os <a href="#/termos">Termos de Uso</a>.</p>`;
      $$('[data-aba]', main).forEach((b) => b.addEventListener('click', () => { f.aba = b.dataset.aba; f.n = 60; desenhar(); }));
      const mudar = (sel, k, foco) => { const el = $(sel, main); el && el.addEventListener('input', () => { f[k] = el.value; f.n = 60; desenhar(); if (foco) { const n = $(sel, main); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); };
      mudar('#lq', 'q', true); mudar('#lrar', 'rar'); mudar('#lcla', 'cla'); mudar('#lord', 'ord');
      const mais = $('#lmais', main); mais && mais.addEventListener('click', () => { f.n += 60; desenhar(); });
      $$('[data-comprar]', main).forEach((b) => b.addEventListener('click', () => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/loja?aba=' + f.aba); return; }
        comprar(prods.find((p) => p.id === b.dataset.comprar), b);
      }));
      $$('[data-abrir]', main).forEach((b) => b.addEventListener('click', () => {
        const x = pedidos.find((p) => p.id === b.dataset.abrir);
        abrirBooster(prods.find((p) => p.id === x.produto_id) || { id: x.produto_id, nome: 'Booster' }, x.cartas_recebidas, x.id);
      }));
    };
    desenhar();
  }));

  // ------------------------------------------------------------------ BOOSTERS
  const ORDEM_RAR = { C: 0, R: 1, SR: 2, UR: 3, UL: 4, U: 5 };
  const rarDe = (id) => (carta(id).raridade || 'C');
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

  // animação de abertura: pacote fechado → rasgando → aberto → cartas viradas, reveladas uma a uma
  function abrirBooster(prod, cartas, pedidoId) {
    const gold = /gold/.test(prod.id);
    const pre = gold ? 'gold' : 'booster';
    const quadros = gold ? ['fechado', 'rasgando', 'aberto'] : ['fechado', 'rasgando', 'aberto', 'cartas'];
    quadros.forEach((q) => { const i = new Image(); i.src = `assets/boosters/${pre}-${q}.webp`; });
    const lista = [...cartas].sort((a, b) => ORDEM_RAR[rarDe(a)] - ORDEM_RAR[rarDe(b)]); // a melhor por último
    const jaAberto = abertos().includes(pedidoId);
    U.abrirModal(`<div class="modal-caixa on-abrir ${gold ? 'gold' : ''}" role="dialog" aria-modal="true" aria-label="Abrir ${esc(prod.nome)}">
      <button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>${esc(prod.nome)}</h2>
      <div class="on-pacote" id="obPacote"><img id="obImg" src="assets/boosters/${pre}-fechado.webp" alt="Pacote fechado"><p class="on-dica">Toque no pacote para abrir</p></div>
      <div class="on-revelar" id="obCartas" hidden>${lista.map((id, i) => `<button type="button" class="on-rv rar-${esc(rarDe(id))}" data-i="${i}" aria-label="Revelar carta ${i + 1}">
        <span class="on-rv-in"><img class="on-rv-verso" src="assets/ui/verso.webp" alt=""><img class="on-rv-frente" src="${esc(thumb(id))}" alt="${esc(nome(id))}"></span>
        <small><span class="rar rar-${esc(rarDe(id))}">${esc(rarDe(id))}</span> ${esc(nome(id))}</small></button>`).join('')}</div>
      <p class="on-abrir-acoes" id="obAcoes" hidden><button class="btn sec" type="button" id="obTodas">Revelar todas</button> <a class="btn" href="#/minhas-cartas" id="obColecao" hidden>Ver minhas cartas</a></p>
    </div>`, () => { U.navegar(); });
    const pac = $('#obPacote'), img = $('#obImg'), box = $('#obCartas'), acoes = $('#obAcoes');
    const marcar = () => { const a = abertos(); if (!a.includes(pedidoId)) gravar(KEY_ABERTOS, [pedidoId, ...a].slice(0, 200)); };
    const revelar = (b) => {
      if (b.classList.contains('virada')) return;
      b.classList.add('virada');
      const r = [...b.classList].find((c) => c.startsWith('rar-'));
      if (r === 'rar-UL' || r === 'rar-UR') box.classList.add('brilho-' + r.slice(4));
      if (!$$('.on-rv:not(.virada)', box).length) { $('#obTodas').hidden = true; $('#obColecao').hidden = false; marcar(); }
    };
    const mostrarCartas = () => {
      pac.hidden = true; box.hidden = false; acoes.hidden = false;
      $$('.on-rv', box).forEach((b, i) => { b.style.animationDelay = (i * 0.12) + 's'; b.addEventListener('click', () => revelar(b)); });
      $('#obTodas').addEventListener('click', () => $$('.on-rv', box).forEach((b, i) => setTimeout(() => revelar(b), i * 260)));
      if (jaAberto) $$('.on-rv', box).forEach(revelar);
    };
    if (jaAberto) { mostrarCartas(); return; }
    const reduzir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let aberto = false;
    pac.addEventListener('click', async () => {
      if (aberto) return; aberto = true;
      $('.on-dica', pac).textContent = '';
      const passo = (ms) => new Promise((ok) => setTimeout(ok, reduzir ? 0 : ms));
      pac.classList.add('tremer'); await passo(550); pac.classList.remove('tremer');
      for (const q of quadros.slice(1)) { img.src = `assets/boosters/${pre}-${q}.webp`; pac.classList.add('flash'); await passo(q === 'rasgando' ? 520 : 750); pac.classList.remove('flash'); }
      mostrarCartas();
    });
  }

  // preço e botão de compra na ficha de cada carta (#/carta/<id>)
  async function precoNaFicha(slot, id) {
    if (!CONFIGURADO || !slot) return;
    try {
      await cliente();
      const { data: p } = await sb.from('produtos').select('*').eq('id', 'carta-' + id).eq('ativo', true).maybeSingle();
      if (!p || !slot.isConnected) return;
      slot.innerHTML = `<div class="painel on-ficha-loja"><span>Na loja oficial</span><b class="on-preco">${reais(p.preco_centavos)}</b><button class="btn" type="button" id="fichaComprar">Comprar com Pix</button></div>`;
      $('#fichaComprar', slot).addEventListener('click', (e) => {
        if (!sessao) { location.hash = '#/conta?volta=' + encodeURIComponent('/carta/' + id); return; }
        comprar(p, e.currentTarget);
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
  let filaTimer = null;
  const pararFila = () => { clearTimeout(filaTimer); filaTimer = null; };
  U.rota(/^\/pvp$/, pagina(async (main) => {
    pararFila();
    const P = await meuPerfil();
    const st = await chamar('pvp', { acao: 'status' });
    if (st.status === 'partida') { location.hash = '#/pvp/partida/' + st.partida; return; }
    const cfg = Object.assign({ modo: 'free', origem: 'pronto', deckId: 'zero' }, ler(KEY_PVP, {}));
    const meuDeck = ler(KEY_DECK, []);
    let colecao = null, procurando = st.status === 'fila';
    const desenhar = async () => {
      if (cfg.modo === 'rankeado' && cfg.origem === 'meu' && !colecao) colecao = await minhaColecao();
      const deck = cfg.origem === 'meu' ? meuDeck : M.deckPronto(cfg.deckId, 'classico');
      const erros = M.validarDeck(deck, 'classico');
      if (cfg.modo === 'rankeado' && cfg.origem === 'meu') {
        const n = {}; deck.forEach((id) => { n[id] = (n[id] || 0) + 1; });
        Object.entries(n).forEach(([id, k]) => { const tem = colecao[id] || 0; if (k > tem) erros.push(`${nome(id)}: o deck usa ${k}, você tem ${tem} na coleção.`); });
      }
      main.innerHTML = `${cabecalho('Jogar PvP', `Duelo no modo Clássico (20 PE, deck de 30 a 40 cartas) contra outro jogador. ${P ? `Seu ELO: <b>${P.elo}</b>.` : ''}`)}
        ${procurando ? `<section class="painel on-fila"><h2>🔎 Procurando oponente…</h2><p>${esc(MODOS[cfg.modo].nome)} · deixe esta página aberta. A partida começa sozinha quando alguém for encontrado.</p><p class="mini" id="filaTempo"></p><p><button class="btn sec" type="button" id="cancelar">Cancelar busca</button></p></section>` : `
        <section class="painel"><h2>1. Modo</h2><div class="dl-opcoes">${Object.entries(MODOS).map(([k, m]) => `<button type="button" class="dl-opcao" data-modo="${k}" aria-pressed="${cfg.modo === k}"><b>${m.icone} ${m.nome}</b><span>${esc(m.desc)}</span></button>`).join('')}</div></section>
        <section class="painel"><h2>2. Deck</h2>
          <div class="chips"><button type="button" class="btn ${cfg.origem === 'pronto' ? '' : 'sec'}" data-origem="pronto">Deck pronto</button><button type="button" class="btn ${cfg.origem === 'meu' ? '' : 'sec'}" data-origem="meu">Meu deck (${meuDeck.length} cartas)</button><a class="btn sec" href="#/duelo/montar">✎ Montar meu deck</a></div>
          ${cfg.origem === 'pronto' ? `<div class="dl-decks">${DB.D.decks.map((d) => `<button type="button" class="dl-deck" data-deck="${d.id}" aria-pressed="${cfg.deckId === d.id}"><img src="${esc((d.caixa && d.caixa.img) || 'assets/caixas/' + d.id + '.webp')}" alt="" loading="lazy"><b>${esc(d.nome)}</b></button>`).join('')}</div>` : ''}
          <p>${deck.length} cartas ${erros.length ? '' : '<span class="chip ok">deck válido</span>'}</p>
          ${erros.length ? `<ul class="dl-erros">${erros.slice(0, 12).map((e) => `<li>${esc(e)}</li>`).join('')}${erros.length > 12 ? `<li>… e mais ${erros.length - 12}.</li>` : ''}</ul>` : ''}
          ${cfg.modo === 'rankeado' && cfg.origem === 'meu' ? '<p class="mini">No Rankeado, o deck próprio só pode usar cartas da sua coleção (<a href="#/minhas-cartas">Minhas cartas</a>). Os decks prontos estão sempre liberados.</p>' : ''}
        </section>
        <p><button type="button" class="btn dl-grande" id="procurar" ${erros.length ? 'disabled' : ''}>⚔ Procurar partida</button></p>`}
        <section class="painel"><h2>Regras do PvP</h2><ul>
          <li>As regras são as mesmas do Duelo contra a IA. O servidor confere cada jogada: ninguém vê a sua mão nem as suas cartas viradas.</li>
          <li>Quando o oponente ataca, usa uma técnica ou invoca, você decide na hora se ativa uma armadilha.</li>
          <li>Se o oponente ficar ${2} minutos sem jogar, você pode reivindicar a vitória. Sair da página não encerra a partida.</li>
          <li>Rankeado: vitória e derrota mudam o ELO. No fim da temporada, o ranking vai para o <a href="#/hall-da-fama">Hall da Fama</a> e os melhores recebem recompensas.</li>
        </ul></section>`;
      $$('[data-modo]', main).forEach((b) => b.addEventListener('click', () => { cfg.modo = b.dataset.modo; gravar(KEY_PVP, cfg); desenhar(); }));
      $$('[data-origem]', main).forEach((b) => b.addEventListener('click', () => { cfg.origem = b.dataset.origem; gravar(KEY_PVP, cfg); desenhar(); }));
      $$('[data-deck]', main).forEach((b) => b.addEventListener('click', () => { cfg.deckId = b.dataset.deck; gravar(KEY_PVP, cfg); desenhar(); }));
      const bp = $('#procurar', main);
      bp && bp.addEventListener('click', async () => {
        bp.disabled = true;
        const spec = cfg.origem === 'meu' ? { tipo: 'meu', cartas: meuDeck } : { tipo: 'pronto', id: cfg.deckId };
        try {
          const r = await chamar('pvp', { acao: 'entrar', modo: cfg.modo, deck: spec });
          if (r.status === 'partida') { location.hash = '#/pvp/partida/' + r.partida; return; }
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
        if (st.status === 'partida') { pararFila(); location.hash = '#/pvp/partida/' + st.partida; return; }
        if (st.status === 'livre') { pararFila(); aviso('A busca foi interrompida. Tente de novo.'); U.navegar(); return; }
      } catch (e) { /* rede instável: tenta no próximo ciclo */ }
      filaTimer = setTimeout(passo, 3000);
    };
    filaTimer = setTimeout(passo, 1500);
  }
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/pvp')) pararFila(); });
  // sair da aba durante a busca: tira da fila
  window.addEventListener('pagehide', () => { if (filaTimer && sb) { pararFila(); chamar('pvp', { acao: 'sair' }).catch(() => {}); } });

  // ------------------------------------------------------------------ PvP: PARTIDA
  U.rota(/^\/pvp\/partida\/([\w-]+)$/, pagina(async (main, [id]) => {
    if (!window.DueloUI) throw new Error('Mesa de jogo indisponível.');
    const r0 = await chamar('pvp', { acao: 'visao', partida: id });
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
        <p class="dl-acoes"><a class="btn" href="#/pvp">Jogar de novo</a><a class="btn sec" href="#/hall-da-fama">Hall da Fama</a></p></div>`);
    };
    const quemAge = () => V.quemAge;
    const remoto = {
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
    };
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
    main.innerHTML = `<section class="painel on-legal"><h1>Termos de Uso — Confronto dos Clãs Online</h1><p class="mini">Versão 2 · dezembro de 2026 (inclui os Boosters)</p>
      <h2>1. O serviço</h2><p>O modo online do Confronto dos Clãs (TCG O Renegado de Vanires), da Alien Gang Comics, oferece conta de jogador, coleção digital de cartas, loja, partidas entre jogadores (PvP) e ranking. O Databook e o Duelo contra a IA continuam gratuitos e não exigem conta.</p>
      <h2>2. Conta</h2><p>Você precisa de um e-mail válido e é responsável pela sua senha. Menores de 18 anos só podem usar a loja com autorização e acompanhamento do responsável legal. Uma pessoa pode ter uma conta; contas usadas para trapaça podem ser suspensas.</p>
      <h2>3. Cartas digitais</h2><p>As cartas da coleção online são uma licença de uso dentro do jogo, sem valor monetário, não transferível e não conversível em dinheiro. Elas não são as cartas físicas. Decks e cartas avulsas têm conteúdo fixo, informado antes da compra. Os <b>Boosters</b> trazem 6 cartas sorteadas pelo servidor no momento da confirmação do pagamento; as chances de cada raridade, por posição da carta no pacote, ficam publicadas na loja antes da compra e são as mesmas usadas no sorteio. Cartas repetidas somam cópias na coleção.</p>
      <h2>4. Pagamentos</h2><p>Os pagamentos são feitos por Pix, processados pelo Mercado Pago. As cartas são liberadas após a confirmação do pagamento. Você pode desistir da compra em até 7 dias (art. 49 do Código de Defesa do Consumidor); nesse caso o valor é devolvido e as cartas compradas são retiradas da coleção. Pedidos de reembolso ou problemas com pagamento: ${contato()}.</p>
      <h2>5. PvP, ranking e recompensas</h2><p>O servidor confere todas as jogadas. É proibido usar programas, bugs ou combinação de resultados para ganhar vantagem; o resultado de partidas assim pode ser anulado e a conta, suspensa. O PvP Free não conta para o ranking. No fim de cada temporada, o ranking é registrado no Hall da Fama e as recompensas anunciadas são entregues na coleção dos jogadores premiados.</p>
      <h2>6. Conduta</h2><p>Apelidos ofensivos, discriminatórios ou que imitem outras pessoas podem ser trocados ou removidos.</p>
      <h2>7. Mudanças e disponibilidade</h2><p>O jogo pode receber ajustes de regras, cartas e equilíbrio. O serviço pode passar por manutenção. Mudanças relevantes nestes termos serão avisadas no site.</p>
      <h2>8. Propriedade intelectual</h2><p>Personagens, artes, textos e marcas do Renegado de Vanires pertencem à Alien Gang Comics.</p>
      <p><a href="#/privacidade">Política de Privacidade</a></p></section>`;
  });
  U.rota(/^\/privacidade$/, (main) => {
    main.innerHTML = `<section class="painel on-legal"><h1>Política de Privacidade</h1><p class="mini">Versão 1 · dezembro de 2026 · conforme a Lei Geral de Proteção de Dados (LGPD)</p>
      <h2>Quais dados coletamos</h2><ul><li><b>Conta:</b> e-mail e senha (a senha é guardada de forma criptografada pelo provedor de login).</li><li><b>Jogo:</b> apelido, coleção de cartas, partidas, ELO e posição no ranking.</li><li><b>Compras:</b> pedidos, valores e identificador do pagamento. Os dados bancários e o CPF do pagador ficam com o Mercado Pago, não com o jogo.</li></ul>
      <h2>Para que usamos</h2><p>Para manter sua conta, entregar as cartas compradas, organizar as partidas e o ranking, e prevenir fraudes. Não vendemos dados e não enviamos publicidade sem o seu consentimento.</p>
      <h2>O que fica público</h2><p>Apenas o apelido, o ELO e as vitórias/derrotas no ranking e no Hall da Fama. Seu e-mail nunca é exibido.</p>
      <h2>Com quem compartilhamos</h2><p>Supabase (hospedagem do banco de dados e do login) e Mercado Pago (pagamentos), somente o necessário para o serviço funcionar.</p>
      <h2>Por quanto tempo</h2><p>Enquanto a conta existir. Registros de pagamento podem ser mantidos pelo prazo exigido por lei.</p>
      <h2>Seus direitos</h2><p>Você pode pedir acesso, correção ou exclusão dos seus dados e da sua conta ${contato()}. O apelido pode ser alterado a qualquer momento em <a href="#/conta">Minha conta</a>.</p>
      <h2>Armazenamento no navegador</h2><p>O site guarda no seu navegador a sessão de login e suas preferências de jogo. Não usamos cookies de publicidade.</p>
      <p><a href="#/termos">Termos de Uso</a></p></section>`;
  });

  window.Online = { CONFIGURADO, cliente, chamar, sessao: () => sessao, precoNaFicha, abrirBooster };
})();
