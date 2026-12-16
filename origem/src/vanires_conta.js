(function (V) {
  'use strict';
  // Conta Vaníres (a mesma do TCG) e a ligação de src/rede.js ao servidor central (Supabase).
  //
  //  - A aventura continua inteira offline: nada aqui é exigido para jogar. Sem conta ou sem internet, o jogo segue.
  //  - Site (tcg…/origem/): mesma origem do Vaníres Lobby, então a sessão do Lobby vale aqui (login único) e
  //    as renovações do token são gravadas no mesmo lugar, para o Lobby continuar logado.
  //  - .exe e .apk: login dentro do jogo; a sessão fica no armazenamento do jogo (V.storage).
  //  - Só a chave PÚBLICA (anon) do projeto vai no jogo. A segurança está nas regras do banco: o servidor
  //    confere a conta em cada chamada e o saldo de Diamantes nunca vem do jogo.
  //  - "Voltar para o Lobby": no site volta à página do Lobby; no .exe abre o Lobby numa janela à parte já logada
  //    (o jogo fica aberto); no .apk abre o Lobby já logado.
  const C = (V.conta = {});
  const URL = 'https://wntwyslxbosokhrhblgt.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndudHd5c2x4Ym9zb2tocmhibGd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjYzMjUsImV4cCI6MjExMTc0MjMyNX0.AZk-1YLKExZTGTJSoZ47lTTbv_UKyeYBoo38WJy-a9Q';
  C.SITE = 'https://tcg.orenegadodevanires.workers.dev/';
  const CHAVE_SITE = 'sb-wntwyslxbosokhrhblgt-auth-token';   // onde o Lobby (supabase-js) guarda a sessão

  C.plataforma = () => (window.native ? 'windows' : /Android/i.test(navigator.userAgent) ? 'android' : 'web');
  // no site, mesma origem do Lobby: divide a sessão com ele
  const noSite = () => /^https?:$/.test(location.protocol) && /\/origem\//.test(location.pathname) && !window.native;

  // ---------- sessão ----------
  function le() {
    try {
      if (noSite()) { const t = localStorage.getItem(CHAVE_SITE); return t ? JSON.parse(t) : null; }
      return (V.storage && V.storage.get('conta_vanires')) || null;
    } catch (e) { return null; }
  }
  function grava(s) {
    try {
      if (noSite()) { if (s) localStorage.setItem(CHAVE_SITE, JSON.stringify(s)); else localStorage.removeItem(CHAVE_SITE); return; }
      if (!V.storage) return;
      if (s) V.storage.set('conta_vanires', s); else V.storage.remove('conta_vanires');
    } catch (e) { /* sem armazenamento: fica só nesta sessão */ }
  }
  let sessao = le();
  C.logado = () => !!(sessao && sessao.access_token);
  C.email = () => (sessao && sessao.user && sessao.user.email) || '';
  C.nome = null;

  function pedido(rota, corpo, token) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), 10000);
    return fetch(URL + rota, {
      method: 'POST', signal: ctl ? ctl.signal : undefined,
      headers: { apikey: ANON, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || ANON) },
      body: JSON.stringify(corpo || {}),
    }).then((r) => r.text().then((txt) => {
      clearTimeout(t);
      let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* corpo não-JSON */ }
      if (!r.ok) { const e = new Error((j && (j.message || j.msg || j.error_description || j.error)) || ('http ' + r.status)); e.status = r.status; throw e; }
      return j;
    }));
  }
  function guardaSessao(j) {
    if (!j || !j.access_token) throw new Error('Resposta de login inválida.');
    const ant = sessao || {};
    sessao = Object.assign({}, ant, j, { expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600) });
    grava(sessao); return sessao;
  }
  function renova() {
    if (!sessao || !sessao.refresh_token) return Promise.reject(new Error('Entre na sua Conta Vaníres.'));
    return pedido('/auth/v1/token?grant_type=refresh_token', { refresh_token: sessao.refresh_token }).then(guardaSessao)
      .catch((e) => { if (e.status === 400 || e.status === 401) { sessao = null; grava(null); } throw e; });
  }
  function token() {
    if (noSite()) sessao = le() || sessao;          // o Lobby pode ter renovado ou saído
    if (!sessao || !sessao.access_token) return Promise.reject(new Error('Entre na sua Conta Vaníres.'));
    if ((sessao.expires_at || 0) - 60 < Date.now() / 1000) return renova().then((s) => s.access_token);
    return Promise.resolve(sessao.access_token);
  }
  C.entrar = function (email, senha) {
    return pedido('/auth/v1/token?grant_type=password', { email: String(email || '').trim(), password: String(senha || '') })
      .then(guardaSessao).then(() => { setTimeout(() => C.puxaSaves(), 300); return true; })
      .catch((e) => { throw new Error(/invalid|credentials/i.test(e.message) ? 'E-mail ou senha incorretos.' : /confirm/i.test(e.message) ? 'Confirme o seu e-mail antes de entrar.' : 'Não foi possível entrar: ' + e.message); });
  };
  C.sair = function () {
    const t = sessao && sessao.access_token; sessao = null; C.nome = null; grava(null);
    if (t) pedido('/auth/v1/logout', {}, t).catch(() => {});
    if (V.rede && V.rede.online()) V.rede.desconectar();
  };
  C.rpc = function (nome, args) {
    return token().then((tk) => pedido('/rest/v1/rpc/' + nome, args || {}, tk))
      .catch((e) => { if (e.status === 401) return renova().then((s) => pedido('/rest/v1/rpc/' + nome, args || {}, s.access_token)); throw e; });
  };

  // ---------- adaptador do servidor para src/rede.js ----------
  if (V.rede) {
    V.rede.servidor = {
      conectar() {
        if (!C.logado()) return Promise.resolve({ ok: false, motivo: 'entre na Conta Vaníres' });
        return C.rpc('origem_conectar', { p_plataforma: C.plataforma() }).then((r) => { if (r && r.conta) C.nome = r.conta.nome; return r; });
      },
      enviar: (op) => C.rpc('origem_operacao', { p_op: op }),
      sincronizar: (x) => C.rpc('origem_sincronizar', { p_resumo: x.resumo, p_offline_desde: x.offlineDesde || null }),
    };
  }

  // ---------- Voltar para o Lobby ----------
  // .exe/.apk: pede ao servidor um passe de uso único (função sso) e o Lobby o troca por uma sessão PRÓPRIA.
  // A sessão do jogo nunca sai do jogo (cada lado renova a sua; ninguém derruba o login do outro).
  C.passeLobby = function () {
    if (!C.logado()) return Promise.resolve(null);
    return token().then((tk) => fetch(URL + '/functions/v1/sso', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: '{}' }))
      .then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.token_hash) || null).catch(() => null);
  };
  C.urlLobby = function (passe) {
    return C.SITE + '#/lobby?app=' + C.plataforma() + (passe ? '&th=' + encodeURIComponent(passe) : '');
  };
  C.irLobby = function () {
    if (noSite()) { location.href = '../#/lobby'; return; }
    C.passeLobby().then((passe) => {
      const u = C.urlLobby(passe);
      if (window.native && window.native.abrirLobby) window.native.abrirLobby(u);   // .exe: janela à parte, o jogo continua aberto
      else { const w = window.open(u, '_blank'); if (!w) location.href = u; }
    });
  };
  // confirmação dentro do jogo (sem janelas do sistema: funcionam igual no PC, no Android e no navegador)
  C.pedeLobby = function (de) {
    const G = V.game, emJogo = de === 'pausa';
    G.menu = { type: 'vanires_lobby', idx: 0, prev: de, emJogo };
    if (V.audio) V.audio.play('ui');
  };
  const U = V.ui;
  if (U && U.MENUS) U.MENUS.vanires_lobby = {
    update(G, m, dt, k) {
      const I = V.input; k.nav(m, 2);
      const volta = () => { I.consume('pause'); if (m.prev === 'pausa') U.openPause(); else if (m.prev === 'rede') V.rede.abreMenu(m.prevRede || 'titulo'); else U.openTitle(); };
      if (k.back()) { volta(); return; }
      if (k.confirm()) { I.consume('interact'); I.consume('jump'); if (m.idx === 0) { volta(); C.irLobby(); } else volta(); }
    },
    draw(ctx, G, m, kit) {
      const W = V.W, H = V.H, w = 520, h = 230, x = W / 2 - w / 2, y = H / 2 - h / 2;
      if (kit && kit.panel) kit.panel(ctx, x, y, w, h); else { ctx.fillStyle = 'rgba(20,16,12,0.96)'; ctx.fillRect(x, y, w, h); }
      ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 22px Georgia, serif'; ctx.fillText('Voltar para o Lobby', W / 2, y + 40);
      ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#9a8a6a';
      const txt = noSite()
        ? (m.emJogo ? ['O jogo salva nas fogueiras: o que aconteceu desde a última', 'fogueira não fica guardado ao sair.'] : ['Você volta ao Vaníres Lobby, com a mesma conta.'])
        : ['O Lobby abre com a sua Conta Vaníres; o jogo continua aberto aqui.', C.logado() ? '' : 'Sem conta conectada: o Lobby vai pedir o login.'];
      txt.forEach((t, i) => ctx.fillText(t, W / 2, y + 76 + i * 20));
      ['Ir para o Lobby', 'Ficar no jogo'].forEach((t, i) => {
        ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = (m.idx === i ? 'bold ' : '') + '19px Georgia, serif';
        ctx.fillText((m.idx === i ? '▸ ' : '') + t, W / 2, y + 160 + i * 30);
        if (kit && kit.linha) kit.linha(m, 'idx', i, W / 2 - 180, y + 160 + i * 30 - 22, 360, 30);
      });
    },
  };

  // ---------- tela de login (formulário sobre o jogo; o jogo está parado num menu) ----------
  C.abreLogin = function (aoEntrar) {
    if (document.getElementById('vaniresLogin')) return;
    const el = document.createElement('div'); el.id = 'vaniresLogin';
    el.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72);font-family:Georgia,serif';
    el.innerHTML = '<form style="width:min(92vw,380px);background:#1b140d;border:1px solid #8a6a2c;border-radius:10px;padding:22px 24px;color:#eadfc8;box-shadow:0 10px 30px #000">'
      + '<h2 style="margin:0 0 4px;color:#f3dc9c;font-size:20px;text-align:center">Conta Vaníres</h2>'
      + '<p style="margin:0 0 14px;font-size:13px;color:#9a8a6a;text-align:center">A mesma conta do TCG. A aventura funciona sem conta; ela só libera os recursos online.</p>'
      + '<label style="display:block;font-size:13px;margin-bottom:8px">E-mail<input name="email" type="email" autocomplete="username" required style="display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:8px;background:#0d0a07;border:1px solid #4a3a22;color:#eadfc8;border-radius:6px;font:15px Georgia,serif"></label>'
      + '<label style="display:block;font-size:13px;margin-bottom:12px">Senha<input name="senha" type="password" autocomplete="current-password" required style="display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:8px;background:#0d0a07;border:1px solid #4a3a22;color:#eadfc8;border-radius:6px;font:15px Georgia,serif"></label>'
      + '<p data-msg style="min-height:18px;margin:0 0 8px;font-size:13px;color:#e06a4f"></p>'
      + '<div style="display:flex;gap:10px"><button type="submit" style="flex:1;padding:10px;border-radius:6px;border:1px solid #f7e3a8;background:linear-gradient(#f3dc9c,#a7832f);color:#1b140d;font:bold 15px Georgia,serif;cursor:pointer">Entrar</button>'
      + '<button type="button" data-cancela style="padding:10px 14px;border-radius:6px;border:1px solid #4a3a22;background:#0d0a07;color:#c8b892;font:15px Georgia,serif;cursor:pointer">Cancelar</button></div>'
      + '<p style="margin:14px 0 0;font-size:13px;text-align:center"><a data-site="conta" href="#" style="color:#d9b45a">Criar conta</a> · <a data-site="conta" href="#" style="color:#d9b45a">Esqueci a senha</a></p></form>';
    document.body.append(el);
    const f = el.querySelector('form'), msg = el.querySelector('[data-msg]');
    // o teclado vai para o formulário, não para o jogo
    ['keydown', 'keyup', 'keypress'].forEach((ev) => el.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') fecha(); }));
    const fecha = () => { el.remove(); try { V.game.canvas && V.game.canvas.focus(); } catch (e) { /* */ } };
    el.querySelector('[data-cancela]').addEventListener('click', fecha);
    el.querySelectorAll('[data-site]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); const u = C.SITE + '#/conta';
      if (window.native && window.native.abrirLobby) window.native.abrirLobby(u); else window.open(u, '_blank');
    }));
    f.addEventListener('submit', (e) => {
      e.preventDefault(); msg.style.color = '#c8b892'; msg.textContent = 'Entrando…';
      C.entrar(f.email.value, f.senha.value).then(() => { fecha(); if (aoEntrar) aoEntrar(); })
        .catch((er) => { msg.style.color = '#e06a4f'; msg.textContent = er.message; });
    });
    setTimeout(() => f.email.focus(), 30);
  };

  // ---------- entregas da Loja do Origin Survival ----------
  // O servidor guarda o que foi comprado (já pago em Diamantes). O jogo:
  //  1) busca as entregas pendentes; 2) põe no save (arma → Arsenal, resto → Depósito) e anota o id em S.entregas,
  //     para nunca receber duas vezes; 3) salva no último espaço usado; 4) só depois de salvo confirma ao servidor.
  // Se o jogo fechar antes de salvar, o save antigo não tem o item nem o id: na próxima vez ele chega de novo.
  let buscando = false, pend = [];          // ids já no save em memória, ainda não confirmados
  function confirma(ids) {
    ids = ids.slice(0, 200);
    if (!ids.length || !C.logado()) return;
    C.rpc('origem_confirmar_entregas', { p_ids: ids }).then(() => { pend = pend.filter((x) => !ids.includes(x)); }).catch(() => { /* tenta no próximo save */ });
  }
  function ligaSave() {                     // qualquer save (fogueira, cama, compra) confirma o que já está guardado nele
    const G = V.game; if (!G || !G.saveSlot || G.saveSlot.__entregas) return;
    const orig = G.saveSlot;
    G.saveSlot = function () {
      const ok = orig.apply(this, arguments);
      if (ok && G.S && !G.S.teste && Array.isArray(G.S.entregas)) confirma(pend.filter((id) => G.S.entregas.includes(id)));
      return ok;
    };
    G.saveSlot.__entregas = true;
  }
  C.recebeEntregas = function () {
    const G = V.game;
    ligaSave();
    if (buscando || !C.logado() || !G || G.scene !== 'play' || !G.S || G.S.teste || G.menu) return;
    buscando = true;
    C.rpc('origem_entregas').then((lista) => {
      if (!Array.isArray(lista) || !lista.length || G.scene !== 'play' || !G.S || G.S.teste) return;
      const S = G.S; S.entregas = Array.isArray(S.entregas) ? S.entregas : [];
      const EC = V.economia, nomes = [], jaSalvos = [];
      if (EC && EC.registraCatalogo) EC.registraCatalogo();             // armas do catálogo (idempotente)
      let cheios = 0;
      for (const e of lista) {
        if (!e || !e.id || !e.item) continue;
        if (S.entregas.includes(e.id)) { if (!pend.includes(e.id)) jaSalvos.push(e.id); continue; }   // veio no save carregado
        const w = V.WEAPONS && V.WEAPONS[e.item], d = V.itemDef ? V.itemDef(e.item) : null;
        if (w && V.isWeapon && V.isWeapon(e.item)) {
          S.arsenal = S.arsenal || { armas: [] }; S.arsenal.armas = S.arsenal.armas || [];
          S.arsenal.armas.push({ id: e.item, dur: w.dur, apr: 0 }); S.flags.arsenal = true;
        } else if (d && EC && EC.guardaNoArmazem) {
          if (!EC.guardaNoArmazem(G, e.item, 1)) { cheios++; continue; }   // Depósito cheio: continua pendente no servidor
        } else continue;                                                    // item que esta versão não conhece: espera atualizar o jogo
        S.entregas.push(e.id); pend.push(e.id);
        nomes.push((w && w.name) || (d && d.name) || e.item);
      }
      if (S.entregas.length > 600) S.entregas = S.entregas.slice(-600);
      if (jaSalvos.length) confirma(jaSalvos);
      if (nomes.length) {
        if (G.lastSlot && G.salvaSilencioso) G.salvaSilencioso(G.lastSlot);   // itens salvos; o lugar continua o do último save
        G.toast('Loja: ' + (nomes.length > 2 ? nomes.length + ' itens chegaram' : nomes.join(' e ') + (nomes.length > 1 ? ' chegaram' : ' chegou')) + ' (Depósito / Arsenal).');
        if (V.audio) V.audio.play('save');
      }
      if (cheios) setTimeout(() => G.toast('Depósito cheio: libere espaço para receber ' + cheios + (cheios > 1 ? ' itens' : ' item') + ' da Loja.'), 2800);
    }).catch(() => { /* sem rede: tenta depois */ }).then(() => { buscando = false; });
  };

  // leitura de tabelas públicas/da própria conta (catálogo e preços da Loja: o servidor decide, RLS filtra)
  C.ler = function (rota) {
    const get = (tk) => fetch(URL + '/rest/v1/' + rota, { headers: { apikey: ANON, Authorization: 'Bearer ' + (tk || ANON) } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))));
    return C.logado() ? token().then(get) : get(null);
  };

  // entrega na hora de uma compra feita pela Loja dentro do jogo, no destino escolhido:
  //  'usar'    → veste/equipa agora (bolsa substitui a atual; a que sai vai para o Armazém); sem espaço ou sem nível → Armazém
  //  'armazem' → arma no Arsenal, o resto no Armazém
  // Mesmo caminho seguro das entregas: anota o id no save, salva e só então confirma ao servidor.
  C.entregaAgora = function (compraId, modo) {
    const G = V.game;
    if (!G || G.scene !== 'play' || !G.S || G.S.teste) return Promise.resolve({ msg: 'O item chega ao Depósito quando você estiver jogando.' });
    return C.rpc('origem_entregas').then((lista) => {
      const e = (lista || []).find((x) => x && x.id === compraId);
      if (!e) return { msg: 'O item chega ao Depósito em instantes.' };
      const S = G.S; S.entregas = Array.isArray(S.entregas) ? S.entregas : [];
      if (S.entregas.includes(e.id)) return { msg: 'Já entregue.' };
      const EC = V.economia, EQ = V.equipamento, BL = V.bolsas;
      if (EC && EC.registraCatalogo) EC.registraCatalogo();
      const w = V.WEAPONS && V.WEAPONS[e.item], d = V.itemDef ? V.itemDef(e.item) : null;
      if (!d && !w) return { msg: 'Atualize o jogo para receber este item.' };
      const nome = (w && w.name) || (d && d.name) || e.item;
      const armazem = () => {
        if (w && V.isWeapon(e.item)) { S.arsenal = S.arsenal || { armas: [] }; S.arsenal.armas = S.arsenal.armas || []; S.arsenal.armas.push({ id: e.item, dur: w.dur, apr: 0 }); S.flags.arsenal = true; return 'Arsenal'; }
        return EC && EC.guardaNoArmazem(G, e.item, 1) ? 'Armazém' : null;
      };
      let onde = null, nota = '';
      if (modo === 'usar') {
        const nv = EQ ? EQ.nivel(e.item) : 1;
        if (V.BOLSAS && V.BOLSAS[e.item]) {                     // bolsa: troca pela atual, a antiga vai para o Armazém
          const nova = BL ? BL.capDe(e.item, 0) : 0, ocup = BL ? BL.ocupados(G) : 0, antes = S.hasBag && BL ? BL.equipada(S) : null;
          if (nova >= ocup && (!antes || EC.guardaNoArmazem(G, antes.id, 1))) {
            if (antes && antes.apr) { const ult = S.armazem.filter((x) => x.id === antes.id).pop(); if (ult) ult.apr = antes.apr; }
            S.bolsa = { id: e.item, apr: 0 }; S.hasBag = true; onde = 'equipada';
            nota = antes ? ' A ' + (V.itemDef(antes.id) || {}).name + ' foi para o Armazém.' : '';
          } else nota = nova < ocup ? ' A bolsa nova é menor que o que você carrega.' : ' Armazém cheio.';
        } else if (EQ && EQ.ehEquipavel(e.item) && S.level < nv) {
          nota = ' Exige nível ' + nv + ' para usar.';
        } else if (EQ && EQ.ehEquipavel(e.item) && !EQ.bolsaCheia(S) && G.giveItem(e.item, true, false)) {
          const it = S.inv[S.inv.length - 1];
          const r = it && it.id === e.item ? EQ.equipa(G, it.uid) : 'erro';
          if (r && r.escolha) { const r2 = EQ.equipa(G, it.uid, r.escolha[0]); onde = r2 ? 'mochila' : 'equipada'; }
          else onde = r ? 'mochila' : 'equipada';
          // o que saiu do corpo foi para a mochila; se passou do limite, vai para o Armazém
          while (EQ.naBolsa(S).length > EQ.cap(S)) { const sobra = S.inv[S.inv.length - 1]; if (!sobra || !EC.guardaNoArmazem(G, sobra.id, sobra.n || 1)) break; S.inv.pop(); }
        } else if (!EQ || !EQ.ehEquipavel(e.item)) {
          if (G.slots && S.inv.length < G.slots() && G.giveItem(e.item, true, false)) onde = 'mochila';
        } else nota = ' Mochila cheia.';
      }
      if (!onde) { onde = armazem(); if (!onde) return { msg: 'Armazém cheio: libere espaço. O item fica guardado no servidor até lá.' }; }
      S.entregas.push(e.id); pend.push(e.id);
      if (G.lastSlot && G.salvaSilencioso && G.salvaSilencioso(G.lastSlot)) confirma([e.id]);   // sem save ainda: confirma no próximo save
      if (V.audio) V.audio.play('save');
      const txt = { equipada: 'Equipou: ' + nome + '.', mochila: nome + ' está na mochila.', Arsenal: nome + ' foi para o Arsenal.', 'Armazém': nome + ' foi para o Armazém.' }[onde];
      G.toast('Loja: ' + txt);
      return { ok: true, onde, msg: txt + nota };
    });
  };

  // ---------- save online (supabase/origem_saves.sql) ----------
  // Todo save de verdade (fogueira, cama, casa, save automático) vai também para a Conta Vaníres; ao abrir o jogo ou entrar
  // na conta, cada espaço mais novo no servidor substitui o do aparelho (o antigo fica em slotN_antes_nuvem). Vale o mais
  // novo pelo "at" do save: navegador, Windows e Android ficam com o mesmo progresso.
  // Um save feito com outra conta neste aparelho (campo dono) nunca sobe para a sua.
  const NUVEM = { fila: {}, timer: null, puxando: null, estado: '' };
  C.meuId = () => (sessao && sessao.user && sessao.user.id) || null;
  C.nuvemEstado = () => NUVEM.estado;
  function sobe() {
    NUVEM.timer = null;
    if (!C.logado()) return;
    const G = V.game, eu = C.meuId();
    Object.keys(NUVEM.fila).forEach((k) => {
      delete NUVEM.fila[k];
      const d = G && G.readSlot ? G.readSlot(+k, false) : null;
      if (!d || !d.S || (d.dono && d.dono !== eu)) return;
      if (!d.dono && eu) { d.dono = eu; try { V.storage.set('slot' + k, d); } catch (e) { /* */ } }
      NUVEM.estado = 'enviando';
      C.rpc('origem_save_gravar', { p_slot: +k, p_dados: d, p_plataforma: C.plataforma() }).then((r) => {
        NUVEM.estado = r && r.ok ? 'ok' : 'conflito';
        if (r && r.conflito) C.puxaSaves(true);              // outro aparelho salvou depois: fica o mais novo
      }).catch(() => { NUVEM.estado = 'pendente'; NUVEM.fila[k] = 1; setTimeout(agenda, 20000); });
    });
  }
  function agenda() { if (!NUVEM.timer) NUVEM.timer = setTimeout(sobe, 1500); }
  C.mandaSave = function (i) { if (!i) return; NUVEM.fila[i] = 1; agenda(); };
  function ligaNuvem() {
    const G = V.game; if (!G || !G.saveSlot || G.saveSlot.__nuvem) return;
    const orig = G.saveSlot;
    G.saveSlot = function (i) {
      const ok = orig.apply(this, arguments);
      if (ok && G.S && !G.S.teste) {
        const d = G.readSlot(i, false), eu = C.meuId();
        if (d && eu && !d.dono) { d.dono = eu; V.storage.set('slot' + i, d); }
        if (C.logado()) C.mandaSave(i);
      }
      return ok;
    };
    G.saveSlot.__nuvem = true; G.saveSlot.__entregas = orig.__entregas;
    if (G.salvaSilencioso && !G.salvaSilencioso.__nuvem) {          // o save automático reescreve o lugar depois: sobe a versão final
      const so = G.salvaSilencioso;
      G.salvaSilencioso = function (i) { const ok = so.apply(this, arguments); if (ok && G.S && !G.S.teste && C.logado()) C.mandaSave(i); return ok; };
      G.salvaSilencioso.__nuvem = true;
    }
  }
  // puxa do servidor tudo o que for mais novo que o do aparelho; sobe o que o aparelho tiver de mais novo
  C.puxaSaves = function (silencioso) {
    if (!C.logado()) return Promise.resolve(0);
    if (NUVEM.puxando) return NUVEM.puxando;
    const G = V.game, eu = C.meuId();
    NUVEM.puxando = C.rpc('origem_saves_lista').then((lista) => {
      const noServidor = {}; (lista || []).forEach((x) => { noServidor[x.slot] = x; });
      const baixar = [];
      for (let k = 1; k <= 9; k++) {
        const loc = G && G.readSlot ? G.readSlot(k, false) : null, sv = noServidor[k];
        const locAt = loc ? Number(loc.at || 0) : 0;
        if (sv && Number(sv.at) > locAt) baixar.push(k);
        else if (loc && loc.S && (!loc.dono || loc.dono === eu) && (!sv || locAt > Number(sv.at))) C.mandaSave(k);
      }
      return Promise.all(baixar.map((k) => C.rpc('origem_save_ler', { p_slot: k }).then((r) => {
        if (!r || !r.dados || !r.dados.S) return 0;
        // o jogo aberto neste espaço não é trocado no meio da partida: o save novo entra ao carregar
        const loc = G.readSlot(k, false);
        if (loc) V.storage.set('slot' + k + '_antes_nuvem', loc);
        V.storage.set('slot' + k, r.dados);
        return 1;
      }))).then((ns) => {
        const n = ns.reduce((a, b) => a + b, 0);
        if (n) {                                                  // "Continuar" abre o save mais novo da conta
          let melhor = 0, at = -1;
          for (let k = 1; k <= 9; k++) { const d = G.readSlot(k, false); if (d && (!d.dono || d.dono === eu) && Number(d.at || 0) > at) { at = Number(d.at || 0); melhor = k; } }
          if (melhor) V.storage.set('meta', Object.assign({}, V.storage.get('meta') || {}, { lastSlot: melhor }));
          if (!silencioso && G && G.toast) G.toast('☁ Save online: ' + n + (n > 1 ? ' espaços atualizados' : ' espaço atualizado') + ' da sua conta.');
        }
        NUVEM.estado = 'ok'; return n;
      });
    }).catch(() => 0).then((n) => { NUVEM.puxando = null; return n; });
    return NUVEM.puxando;
  };

  // ---------- Passe da Temporada (Coroa do Rei Okoda) ----------
  // abre uma página do site já logado (mesmo passe de uso único do Lobby)
  C.abreSite = function (rota) {
    if (noSite()) { const w = window.open('../#' + rota, '_blank'); if (!w) location.href = '../#' + rota; return; }
    C.passeLobby().then((passe) => {
      const u = C.SITE + '#' + rota + '?app=' + C.plataforma() + (passe ? '&th=' + encodeURIComponent(passe) : '');
      if (window.native && window.native.abrirLobby) window.native.abrirLobby(u);
      else { const w = window.open(u, '_blank'); if (!w) location.href = u; }
    });
  };
  C.passe = function () {
    const G = V.game;
    if (!window.PassePainel) return;
    if (!C.logado()) { C.abreLogin(() => C.passe()); return; }
    if (G && G.scene === 'play' && !G.menu && V.ui && V.ui.openPause) V.ui.openPause();   // o mundo para enquanto o painel está aberto
    window.PassePainel.abrir({
      jogo: 'origem', rpc: C.rpc, base: C.SITE,
      // Menu da Coroa (16/12/2026): Loja e Quests saíram da lateral e viraram abas aqui
      abas: C.ABAS_COROA, aoAba: (id) => C.abreAbaCoroa(id),
      aoComprar: () => C.abreSite('/passe/origem'),
      aoFechar: () => { try { G && G.canvas && G.canvas.focus(); } catch (e) { /* */ } setTimeout(C.recebeEntregas, 600); },
    });
  };
  // abas do Menu da Coroa: para incluir uma opção nova, é só somar aqui e tratar em abreAbaCoroa
  C.ABAS_COROA = [{ id: 'loja', rotulo: '💎 Loja' }, { id: 'quests', rotulo: '📜 Quests' }];
  C.abreAbaCoroa = function (id) {
    const LJ = V.lojaJogo;
    if (id === 'passe') return C.passe();
    if (!LJ) return;
    if (id === 'loja') return LJ.abrirLoja();
    if (id === 'quests') return LJ.abrirQuests();
  };
  function coroa() {
    if (!window.PassePainel) return;
    // sem conta conectada o menu abre nas Quests (que não pedem login); a aba Passe pede o login
    const b = window.PassePainel.coroa({ titulo: 'Menu: Passe, Loja e Quests — Origin Survival', aoClicar: () => (C.logado() || !V.lojaJogo ? C.passe() : V.lojaJogo.abrirQuests()) });
    b.id = 'coroaPasse'; b.style.top = '10px'; b.style.right = '12px'; b.style.width = b.style.height = '50px';
    document.body.append(b);
    setInterval(() => {                      // só no título e no jogo; some em cenas e quando um painel está aberto
      const G = V.game, cena = G && G.scene;
      b.hidden = !(cena === 'title' || cena === 'play') || window.PassePainel.aberto() || !!document.querySelector('#vaniresLogin');
    }, 400);
  }

  // ---------- início: tenta conectar em segundo plano (nunca bloqueia a entrada) ----------
  C.instala = function () {
    if (!V.rede) return;
    const pref = (V.storage && V.storage.get('rede')) || {};
    if (C.logado() && pref.modo !== 'offline') V.rede.conectar();
    if (V.rede.instala) V.rede.instala();
    ligaSave(); ligaNuvem(); coroa();
    if (C.logado()) C.puxaSaves();
    setTimeout(C.recebeEntregas, 6000);
    setInterval(C.recebeEntregas, 45000);   // pega compras feitas no site com o jogo aberto
  };
  if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(C.instala, 1500));
})((window.V = window.V || {}));
