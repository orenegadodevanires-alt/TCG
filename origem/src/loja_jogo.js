(function (V) {
  'use strict';
  // Loja de Diamantes e Social dentro do Origin Survival (pedido de 14/12/2026).
  //  - 💎 abaixo da Coroa do Passe: a mesma Loja do site (mesmo catálogo, mesmos preços: quem decide é o servidor,
  //    função loja_origem_comprar). Na compra o jogador escolhe "Usar agora" ou "Mandar pro Armazém"
  //    (V.conta.entregaAgora). Sem Diamantes suficientes, abre a loja de Diamantes do site numa nova guia.
  //  - 💬 abaixo do 💎: amigos, conversa privada e chat Global com Megafones, os mesmos do TCG (mesma Conta Vaníres).
  //  - Nada aqui decide preço, saldo ou entrega: o jogo só pede; o servidor confere tudo.
  const C = V.conta; if (!C) return;
  const LJ = (V.lojaJogo = {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('pt-BR');
  const chave = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 14)).toLowerCase();
  const CATS = [['raro', '👑', 'Item Raro'], ['arma', '⚔', 'Armas'], ['bolsa', '🎒', 'Bolsas'], ['cabeca', '🪖', 'Cabeça'], ['armadura', '🛡', 'Armadura'], ['calcas', '👖', 'Calças'], ['luvas', '🧤', 'Luvas'],
    ['botas', '👢', 'Botas'], ['anel', '💍', 'Anéis'], ['amuleto', '📿', 'Amuletos'], ['cinto', '🎗', 'Cintos']];
  const GRAU = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', especial: 'Especial', lendaria: 'Lendária' };
  const COR = { comum: '#b9b0a0', incomum: '#7fc26b', rara: '#5aa8e8', especial: '#c27be8', lendaria: '#f0b443' };

  const CSS = `
.lj-icone-btn{position:fixed;z-index:2147482000;right:12px;width:50px;height:50px;border-radius:50%;border:2px solid #6fc7ff;background:radial-gradient(circle at 50% 35%,#16324a,#060d16);box-shadow:0 4px 14px rgba(0,0,0,.7),0 0 14px rgba(110,200,255,.35);cursor:pointer;display:grid;place-items:center;padding:0;font-size:26px;line-height:1}
.lj-icone-btn.chat{border-color:#c99a3e;background:radial-gradient(circle at 50% 35%,#3a2a10,#120c06);box-shadow:0 4px 14px rgba(0,0,0,.7),0 0 14px rgba(255,200,80,.3)}
.lj-icone-btn span{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);font:700 .6rem Georgia,serif;letter-spacing:.04em;color:#06121c;background:#8fd4ff;border-radius:6px;padding:1px 5px;white-space:nowrap}
.lj-icone-btn.chat span{background:#f0c75a;color:#2a1a04}
.lj-icone-btn b{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#d9412b;color:#fff;font:700 11px/18px Arial,sans-serif;text-align:center;padding:0 4px}
.lj-fundo{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;color:#eadfc8}
.lj-caixa{width:min(96vw,980px);height:min(92vh,720px);background:linear-gradient(#1d150d,#110c07);border:1px solid #8a6a2c;border-radius:12px;box-shadow:0 12px 40px #000;display:flex;flex-direction:column;overflow:hidden}
.lj-topo{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #3a2c18;flex-wrap:wrap}
.lj-topo h2{margin:0;font-size:20px;color:#f3dc9c;flex:1;min-width:180px}
.lj-saldo{background:#0b1a26;border:1px solid #3d7aa6;border-radius:20px;padding:4px 12px;color:#bfe6ff;font-weight:bold;white-space:nowrap}
.lj-b{padding:7px 12px;border-radius:6px;border:1px solid #f7e3a8;background:linear-gradient(#f3dc9c,#a7832f);color:#1b140d;font:bold 14px Georgia,serif;cursor:pointer}
.lj-b.sec{border-color:#4a3a22;background:#0d0a07;color:#c8b892}
.lj-b:disabled{opacity:.5;cursor:default}
.lj-abas,.lj-cats{display:flex;gap:6px;padding:8px 16px;flex-wrap:wrap;border-bottom:1px solid #2a2014}
.lj-abas .lj-b{font-size:15px}
.lj-cats .lj-b{padding:4px 9px;font-size:13px}
.lj-busca{padding:8px 16px;display:flex;gap:8px}
.lj-busca input,.lj-entrada input{flex:1;padding:7px 9px;background:#0d0a07;border:1px solid #4a3a22;color:#eadfc8;border-radius:6px;font:14px Georgia,serif}
.lj-corpo{flex:1;overflow:auto;padding:12px 16px}
.lj-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.lj-card{background:#160f08;border:1px solid #3a2c18;border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}
.lj-card img{width:84px;height:84px;object-fit:contain;image-rendering:auto}
.lj-card .n{font-weight:bold;font-size:13px}
.lj-card small{color:#9a8a6a;font-size:11px}
.lj-card .p{color:#9fdcff;font-weight:bold}
.lj-aviso{background:#1a140b;border:1px solid #5a4422;border-radius:8px;padding:12px 14px;line-height:1.45}
.lj-modal{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
.lj-modal>div{width:min(92vw,440px);background:#1b140d;border:1px solid #8a6a2c;border-radius:10px;padding:18px 20px;text-align:center;box-shadow:0 10px 30px #000}
.lj-modal h3{margin:0 0 6px;color:#f3dc9c}
.lj-modal .acoes{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.lj-soc{display:flex;flex:1;min-height:0}
.lj-lista{width:250px;border-right:1px solid #2a2014;overflow:auto;padding:8px}
.lj-lista>button{display:flex;width:100%;align-items:center;gap:6px;text-align:left;background:none;border:1px solid transparent;color:#eadfc8;padding:6px 8px;border-radius:6px;font:14px Georgia,serif;cursor:pointer}
.lj-lista>button.ativo,.lj-lista>button:hover{background:#2a1f12;border-color:#5a4422}
.lj-pedido{display:flex;align-items:center;gap:4px;padding:4px}
.lj-pedido span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lj-conversa{flex:1;display:flex;flex-direction:column;min-width:0}
.lj-msgs{flex:1;overflow:auto;padding:10px 14px;display:flex;flex-direction:column;gap:6px}
.lj-msg{max-width:80%;background:#231a0f;border-radius:8px;padding:6px 10px;align-self:flex-start;word-wrap:break-word}
.lj-msg.eu{align-self:flex-end;background:#2e3b22}
.lj-msg small{display:block;color:#9a8a6a;font-size:11px}
.lj-gm{color:#ff6a5a;font-weight:bold}
.lj-entrada{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #2a2014}
.lj-chip{font-size:11px;background:#3a2c18;border-radius:8px;padding:1px 6px;color:#f0d9a0}
@media (max-width:640px){.lj-lista{width:150px}.lj-grade{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}}
`;
  function estilo() { if (document.getElementById('ljCss')) return; const s = document.createElement('style'); s.id = 'ljCss'; s.textContent = CSS; document.head.append(s); }

  // o mundo para enquanto um painel está aberto; o teclado vai para o painel
  function pausa() { const G = V.game; if (G && G.scene === 'play' && !G.menu && V.ui && V.ui.openPause) V.ui.openPause(); }
  let aberto = null;
  function painel(id) {
    estilo(); fecha();
    const el = document.createElement('div'); el.className = 'lj-fundo'; el.id = id; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    ['keydown', 'keyup', 'keypress'].forEach((ev) => el.addEventListener(ev, (e) => {
      e.stopPropagation();
      if (ev === 'keydown' && e.key === 'Escape') { const m = el.querySelector('.lj-modal'); if (m) m.remove(); else fecha(); }
    }));
    el.addEventListener('click', (e) => { if (e.target === el) fecha(); });
    el.tabIndex = -1; document.body.append(el); aberto = { el, timers: [] };
    setTimeout(() => { if (!el.contains(document.activeElement)) el.focus(); }, 30);
    return el;
  }
  function fecha() {
    if (!aberto) return;
    aberto.timers.forEach(clearInterval); aberto.el.remove(); aberto = null;
    try { V.game && V.game.canvas && V.game.canvas.focus(); } catch (e) { /* */ }
    setTimeout(() => C.recebeEntregas && C.recebeEntregas(), 600);
  }
  LJ.aberto = () => !!aberto;
  // Menu da Coroa: as mesmas abas do painel do Passe no alto da Loja e das Quests
  function navCoroa(el, atual) {
    const PP = window.PassePainel; if (!PP || !PP.abasHTML || !C.ABAS_COROA) return;
    PP.estilo && PP.estilo();
    const caixa = el.querySelector('.lj-caixa'); if (!caixa) return;
    caixa.insertAdjacentHTML('afterbegin', PP.abasHTML({ abas: C.ABAS_COROA }, atual));
    caixa.querySelectorAll('[data-pp-aba]').forEach((b) => (b.onclick = () => {
      if (b.dataset.ppAba === atual) return;
      const id = b.dataset.ppAba; fecha(); C.abreAbaCoroa(id);
    }));
  }
  const erro = (e) => String((e && e.message) || e || 'Erro').replace(/^.*?exception:\s*/i, '');
  function modal(html) {
    const m = document.createElement('div'); m.className = 'lj-modal'; m.innerHTML = '<div>' + html + '</div>';
    m.addEventListener('click', (e) => { if (e.target === m) m.remove(); });
    aberto.el.append(m); return m;
  }
  const comprarDiamantes = () => C.abreSite('/loja');

  // ================================================================ LOJA
  let catalogo = null;
  function carregaCatalogo() {
    if (catalogo) return Promise.resolve(catalogo);
    const j = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))));
    return j(C.SITE + 'data/loja-origem.json').catch(() => j('data/loja-origem.json')).then((c) => (catalogo = c));
  }
  const saldo = () => C.rpc('minha_carteira').then((r) => Number((r && r.saldo) || 0)).catch(() => null);

  LJ.abrirLoja = function () {
    if (!C.logado()) { C.abreLogin(LJ.abrirLoja); return; }
    pausa();
    const el = painel('ljLoja');
    const f = { aba: 'oficial', cat: 'raro', q: '' };
    let itens = [], sal = null, temp = null, compras = [];
    el.innerHTML = '<div class="lj-caixa"><div class="lj-topo"><h2>💎 Loja de Diamantes</h2><span class="lj-saldo" data-saldo>💎 …</span>'
      + '<button class="lj-b sec" data-comprar-diam>+ Comprar Diamantes</button><button class="lj-b sec" data-fechar>✕</button></div>'
      + '<div class="lj-abas"><button class="lj-b" data-aba="oficial">Itens oficiais da Loja</button><button class="lj-b sec" data-aba="jogadores">Itens dos jogadores</button></div>'
      + '<div data-filtros></div><div class="lj-corpo" data-corpo><p>Carregando a loja…</p></div></div>';
    el.querySelector('[data-fechar]').onclick = fecha;
    navCoroa(el, 'loja');
    el.querySelector('[data-comprar-diam]').onclick = comprarDiamantes;
    el.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { f.aba = b.dataset.aba; el.querySelectorAll('[data-aba]').forEach((x) => x.classList.toggle('sec', x !== b)); desenha(); }));
    const corpo = el.querySelector('[data-corpo]'), filtros = el.querySelector('[data-filtros]');
    const pintaSaldo = () => { el.querySelector('[data-saldo]').textContent = sal == null ? '💎 —' : '💎 ' + num(sal); };

    Promise.all([
      carregaCatalogo(),
      C.ler('vanires_temporadas?select=id,nome,inicio,fim&jogo=eq.origem&ativa=eq.true&order=inicio.desc&limit=1'),
      C.ler('origem_loja?select=id,preco_diamantes,raro,limite,temporada_id,ativo&ativo=eq.true'),
      saldo(),
      C.ler('origem_compras?select=produto_id&order=criado_em.desc&limit=300').catch(() => []),
    ]).then(([cat, temps, precos, s, comp]) => {
      temp = (temps || [])[0] || null; sal = s; compras = comp || [];
      const P = {}; (precos || []).forEach((x) => { if (temp && x.temporada_id === temp.id) P[x.id] = x; });
      itens = (cat.itens || []).filter((i) => P[i.id]).map((i) => Object.assign({}, i, { preco: P[i.id].preco_diamantes, limite: P[i.id].limite }));
      pintaSaldo(); desenha();
    }).catch((e) => { corpo.innerHTML = '<p class="lj-aviso">Não foi possível abrir a loja agora (' + esc(erro(e)) + '). Verifique a internet e tente de novo.</p>'; });

    function desenha() {
      if (f.aba === 'jogadores') {
        filtros.innerHTML = '';
        corpo.innerHTML = '<div class="lj-aviso"><h3 style="margin-top:0;color:#f3dc9c">Mercado entre jogadores</h3>'
          + '<p>Aqui vão aparecer os equipamentos, armas e itens que os jogadores do servidor colocarem à venda, por Ouro ou por Diamantes.</p>'
          + '<p>Ele abre junto com o <b>save online</b>: para vender um item com segurança, o servidor precisa guardar o seu progresso, senão alguém poderia copiar itens e vender o que não tem.</p></div>';
        return;
      }
      if (!temp) { filtros.innerHTML = ''; corpo.innerHTML = '<p class="lj-aviso">A loja abre na próxima temporada.</p>'; return; }
      const cont = (c) => itens.filter((i) => i.categoria === c).length;
      filtros.innerHTML = '<div class="lj-cats">' + CATS.filter((c) => cont(c[0])).map((c) => '<button class="lj-b ' + (f.cat === c[0] ? '' : 'sec') + '" data-cat="' + c[0] + '">' + c[1] + ' ' + c[2] + ' (' + cont(c[0]) + ')</button>').join('') + '</div>'
        + '<div class="lj-busca"><input data-q placeholder="Buscar item…" value="' + esc(f.q) + '"></div>';
      filtros.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { f.cat = b.dataset.cat; desenha(); }));
      const q = filtros.querySelector('[data-q]');
      q.oninput = () => { f.q = q.value; grade(); };
      grade();
    }
    function grade() {
      const nrm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const lista = itens.filter((i) => (f.q ? nrm(i.nome).includes(nrm(f.q)) : i.categoria === f.cat)).sort((a, b) => b.preco - a.preco || b.nivel - a.nivel);
      const ja = (i) => compras.filter((c) => c.produto_id === i.id).length >= i.limite;
      const nv = (V.game && V.game.S && V.game.S.level) || 1;
      corpo.innerHTML = (f.cat === 'raro' && !f.q ? '<p class="lj-aviso" style="margin-top:0">👑 <b>Item Raro de ' + esc(temp.nome) + '</b>: só está à venda nesta temporada. Limite de 1 por conta.</p>' : '')
        + '<div class="lj-grade">' + (lista.map((i) => '<div class="lj-card" style="border-color:' + (COR[i.grau] || '#3a2c18') + '55">'
          + '<img alt="" loading="lazy" src="' + esc(C.SITE + 'assets/loja-origem/' + i.item + '.webp') + '">'
          + '<span class="n" style="color:' + (COR[i.grau] || '#eadfc8') + '">' + esc(i.nome) + '</span>'
          + '<small>' + esc(GRAU[i.grau] || i.grau) + ' · Nível ' + i.nivel + (i.nivel > nv ? ' ⚠' : '') + (i.extra && i.extra.dano ? ' · dano ' + i.extra.dano : '') + (i.extra && i.extra.espacos ? ' · ' + i.extra.espacos + ' espaços' : '') + '</small>'
          + '<span class="p">💎 ' + num(i.preco) + '</span>'
          + (ja(i) ? '<span class="lj-chip">✔ Comprado</span>' : '<button class="lj-b" data-item="' + esc(i.id) + '">Comprar</button>') + '</div>').join('') || '<p>Nenhum item.</p>') + '</div>';
      corpo.querySelectorAll('[data-item]').forEach((b) => (b.onclick = () => comprar(itens.find((x) => x.id === b.dataset.item))));
    }
    function comprar(i) {
      const falta = sal != null && sal < i.preco;
      const nv = (V.game && V.game.S && V.game.S.level) || 1;
      const m = modal('<img alt="" style="width:96px;height:96px;object-fit:contain" src="' + esc(C.SITE + 'assets/loja-origem/' + i.item + '.webp') + '">'
        + '<h3>' + esc(i.nome) + '</h3><p style="margin:4px 0;color:#9fdcff;font-weight:bold">💎 ' + num(i.preco) + '</p>'
        + '<p style="font-size:13px;color:#9a8a6a;margin:4px 0">Seu saldo: 💎 ' + (sal == null ? '—' : num(sal)) + ' · Exige nível ' + i.nivel + (i.nivel > nv ? ' (você está no ' + nv + ': vai para o Armazém)' : '') + '</p>'
        + (i.desc ? '<p style="font-size:13px;margin:6px 0">' + esc(i.desc) + '</p>' : '')
        + '<p data-msg style="min-height:18px;font-size:13px;margin:6px 0;color:#e06a4f"></p>'
        + (falta
          ? '<p>Faltam 💎 ' + num(i.preco - sal) + '.</p><div class="acoes"><button class="lj-b" data-diam>💎 Comprar Diamantes (abre em nova guia)</button><button class="lj-b sec" data-volta>Voltar</button></div>'
          : '<div class="acoes"><button class="lj-b" data-modo="usar">Comprar e usar agora</button><button class="lj-b sec" data-modo="armazem">Comprar e mandar pro Armazém</button><button class="lj-b sec" data-volta>Cancelar</button></div>'
            + '<p style="font-size:12px;color:#9a8a6a;margin:8px 0 0">Mochila cheia: vai direto para o Armazém. Bolsa nova substitui a que você usa (a antiga vai para o Armazém).</p>'));
      const msg = m.querySelector('[data-msg]');
      m.querySelector('[data-volta]').onclick = () => m.remove();
      const d = m.querySelector('[data-diam]'); if (d) d.onclick = comprarDiamantes;
      const k = chave();       // a mesma chave em qualquer nova tentativa: nunca cobra duas vezes
      m.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => {
        m.querySelectorAll('button').forEach((x) => (x.disabled = true)); msg.style.color = '#c8b892'; msg.textContent = 'Comprando…';
        C.rpc('loja_origem_comprar', { p_produto: i.id, p_chave: k }).then((r) => {
          if (r && r.saldo != null) sal = Number(r.saldo); pintaSaldo();
          if (r && !r.repetida) compras.unshift({ produto_id: i.id });
          return C.entregaAgora(r.compra, b.dataset.modo);
        }).then((res) => {
          m.querySelector('div').innerHTML = '<h3>✔ Compra confirmada!</h3><p>' + esc(res.msg) + '</p><p style="font-size:13px;color:#9a8a6a">Saldo agora: 💎 ' + num(sal) + '</p><div class="acoes"><button class="lj-b" data-ok>Continuar comprando</button></div>';
          m.querySelector('[data-ok]').onclick = () => { m.remove(); grade(); };
        }).catch((e) => {
          const t = erro(e); m.querySelectorAll('button').forEach((x) => (x.disabled = false)); msg.style.color = '#e06a4f'; msg.textContent = t;
          if (/insuficiente/i.test(t)) { msg.innerHTML = esc(t) + ' <button class="lj-b" data-diam2 style="margin-top:6px">💎 Comprar Diamantes</button>'; msg.querySelector('[data-diam2]').onclick = comprarDiamantes; }
        });
      }));
    }
  };

  // ================================================================ SOCIAL
  LJ.abrirSocial = function () {
    if (!C.logado()) { C.abreLogin(LJ.abrirSocial); return; }
    pausa();
    const el = painel('ljSocial');
    const st = { aba: 'global', amigo: null, dados: null, ultimo: 0 };
    el.innerHTML = '<div class="lj-caixa"><div class="lj-topo"><h2>💬 Amigos e Chat</h2><span class="lj-saldo" data-mega>📣 …</span>'
      + '<button class="lj-b sec" data-mega-comprar>+ Megafone (1 💎)</button><button class="lj-b sec" data-fechar>✕</button></div>'
      + '<div class="lj-soc"><div class="lj-lista" data-lista></div><div class="lj-conversa"><div class="lj-msgs" data-msgs></div>'
      + '<form class="lj-entrada" data-form><input data-txt maxlength="200" autocomplete="off" placeholder="Escreva…"><button class="lj-b">Enviar</button></form></div></div></div>';
    el.querySelector('[data-fechar]').onclick = fecha;
    const lista = el.querySelector('[data-lista]'), msgs = el.querySelector('[data-msgs]'), txt = el.querySelector('[data-txt]');
    const nomeSelo = (s) => (s.gm ? '<span class="lj-gm">[GM] ✔</span> ' : '') + (s.premium ? '👑 ' : '') + esc(s.nome || s.idc || 'Jogador');
    const pintaMega = () => { el.querySelector('[data-mega]').textContent = '📣 ' + num(st.dados ? st.dados.megafones : 0) + ' Megafones'; };

    el.querySelector('[data-mega-comprar]').onclick = () => {
      const m = modal('<h3>📣 Comprar Megafones</h3><p>Cada mensagem no chat Global usa 1 Megafone. 1 Megafone = 1 💎.</p><p data-msg style="min-height:18px;color:#e06a4f"></p>'
        + '<div class="acoes">' + [1, 5, 10, 30].map((n) => '<button class="lj-b' + (n > 1 ? ' sec' : '') + '" data-n="' + n + '">' + n + ' Megafone' + (n > 1 ? 's' : '') + ' · 💎 ' + n + '</button>').join('') + '<button class="lj-b sec" data-volta>Cancelar</button></div>');
      m.querySelector('[data-volta]').onclick = () => m.remove();
      m.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
        const msg = m.querySelector('[data-msg]'); msg.style.color = '#c8b892'; msg.textContent = 'Comprando…';
        C.rpc('megafone_comprar', { p_qtd: Number(b.dataset.n), p_chave: chave() }).then((r) => {
          if (st.dados) st.dados.megafones = r.megafones; pintaMega(); m.remove();
        }).catch((e) => {
          const t = erro(e); msg.style.color = '#e06a4f'; msg.textContent = t;
          if (/insuficiente/i.test(t)) { msg.innerHTML = esc(t) + ' <button class="lj-b" data-diam>💎 Comprar Diamantes</button>'; msg.querySelector('[data-diam]').onclick = comprarDiamantes; }
        });
      }));
    };

    function carregaAmigos() {
      return C.rpc('meus_amigos').then((d) => { st.dados = d || { amigos: [], megafones: 0 }; pintaMega(); pintaLista(); }).catch(() => {});
    }
    function pintaLista() {
      const A = (st.dados && st.dados.amigos) || [];
      const amigos = A.filter((a) => a.status === 'amigo'), recebidos = A.filter((a) => a.status === 'recebido'), enviados = A.filter((a) => a.status === 'enviado');
      lista.innerHTML = '<button data-global class="' + (st.aba === 'global' ? 'ativo' : '') + '">🌍 <b>Chat Global</b></button>'
        + '<form data-add style="display:flex;gap:4px;margin:8px 0"><input data-alvo placeholder="Nome ou ID" style="flex:1;min-width:0;padding:5px;background:#0d0a07;border:1px solid #4a3a22;color:#eadfc8;border-radius:6px"><button class="lj-b" style="padding:4px 8px">+</button></form>'
        + (st.dados && st.dados.eu ? '<p style="font-size:11px;color:#9a8a6a;margin:0 0 6px">Seu ID: <b>' + esc(st.dados.eu.idc) + '</b></p>' : '')
        + (recebidos.length ? '<p style="font-size:12px;color:#f0c75a;margin:8px 0 4px">Pedidos de amizade</p>' + recebidos.map((a) => '<div class="lj-pedido"><span>' + nomeSelo(a) + '</span><button class="lj-b" style="padding:2px 6px" data-aceita="' + a.id + '">✔</button><button class="lj-b sec" style="padding:2px 6px" data-recusa="' + a.id + '">✕</button></div>').join('') : '')
        + '<p style="font-size:12px;color:#9a8a6a;margin:8px 0 4px">Amigos (' + amigos.length + ')</p>'
        + amigos.map((a) => '<button data-amigo="' + a.id + '" class="' + (st.aba === 'amigo' && st.amigo === a.id ? 'ativo' : '') + '">' + nomeSelo(a) + (a.nao_lidas ? ' <span class="lj-chip">' + a.nao_lidas + '</span>' : '') + '</button>').join('')
        + (enviados.length ? '<p style="font-size:12px;color:#9a8a6a;margin:8px 0 4px">Aguardando resposta</p>' + enviados.map((a) => '<div style="padding:4px 8px;color:#9a8a6a">' + nomeSelo(a) + '</div>').join('') : '');
      lista.querySelector('[data-global]').onclick = () => { st.aba = 'global'; st.amigo = null; st.ultimo = 0; pintaLista(); conversa(); };
      lista.querySelectorAll('[data-amigo]').forEach((b) => (b.onclick = () => { st.aba = 'amigo'; st.amigo = b.dataset.amigo; st.ultimo = 0; pintaLista(); conversa(); }));
      lista.querySelectorAll('[data-aceita],[data-recusa]').forEach((b) => (b.onclick = () => C.rpc('amigo_responder', { p_de: b.dataset.aceita || b.dataset.recusa, p_aceitar: !!b.dataset.aceita }).then(carregaAmigos).catch((e) => aviso(erro(e)))));
      const fa = lista.querySelector('[data-add]');
      fa.onsubmit = (e) => { e.preventDefault(); const v = fa.querySelector('[data-alvo]').value.trim(); if (!v) return; C.rpc('amigo_pedir', { p_alvo: v }).then((r) => { aviso(r.msg || 'Pedido enviado.'); carregaAmigos(); }).catch((er) => aviso(erro(er))); };
    }
    function aviso(t) { msgs.insertAdjacentHTML('beforeend', '<p style="text-align:center;color:#f0c75a;font-size:13px">' + esc(t) + '</p>'); msgs.scrollTop = msgs.scrollHeight; }
    function conversa() {
      const eu = st.dados && st.dados.eu ? st.dados.eu.id : null;
      txt.placeholder = st.aba === 'global' ? 'Mensagem no Global (usa 1 Megafone; GM não gasta)…' : 'Mensagem para o seu amigo…';
      const p = st.aba === 'global' ? C.rpc('chat_global_ler', {}).then((l) => ({ lista: l || [] })) : C.rpc('chat_conversa', { p_amigo: st.amigo }).then((r) => ({ lista: (r && r.mensagens) || [] }));
      const qual = st.aba + (st.amigo || '');
      return p.then(({ lista: L }) => {
        if (st.aba + (st.amigo || '') !== qual) return;
        const ult = L.length ? L[L.length - 1].id : 0; if (ult === st.ultimo && msgs.childElementCount) return; st.ultimo = ult;
        const embaixo = msgs.scrollTop + msgs.clientHeight >= msgs.scrollHeight - 30;
        msgs.innerHTML = (L.length ? '' : '<p style="text-align:center;color:#9a8a6a">Nenhuma mensagem ainda.</p>') + L.map((m) => {
          const meu = (m.user_id || m.de) === eu, h = new Date(m.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          const quem = st.aba === 'global' ? (m.gm ? '<span class="lj-gm">[GM] ✔</span> ' : '') + (m.premium ? '👑 ' : '') + esc(m.nome || 'Jogador') : (meu ? 'Você' : 'Amigo');
          return '<div class="lj-msg' + (meu ? ' eu' : '') + '"><small>' + quem + ' · ' + h + '</small>' + esc(m.texto) + '</div>';
        }).join('');
        if (embaixo || !st.lido) msgs.scrollTop = msgs.scrollHeight; st.lido = true;
      }).catch((e) => { msgs.innerHTML = '<p class="lj-aviso">' + esc(erro(e)) + '</p>'; });
    }
    el.querySelector('[data-form]').onsubmit = (e) => {
      e.preventDefault(); const t = txt.value.trim(); if (!t) return;
      txt.disabled = true;
      const p = st.aba === 'global' ? C.rpc('chat_global_enviar', { p_texto: t }).then((r) => { if (st.dados && r && r.megafones != null) st.dados.megafones = r.megafones; pintaMega(); })
        : C.rpc('chat_enviar', { p_para: st.amigo, p_texto: t });
      p.then(() => { txt.value = ''; st.ultimo = -1; return conversa(); }).catch((er) => aviso(erro(er))).then(() => { txt.disabled = false; txt.focus(); });
    };
    carregaAmigos().then(conversa);
    aberto.timers.push(setInterval(conversa, 5000), setInterval(carregaAmigos, 30000));
  };

  // ================================================================ QUESTS (databook do jogo dentro de um console)
  // Pedido do autor (14/12/2026): quem quer fazer as missões ou procurar informações abre o databook (aba Quests)
  // sem sair do jogo. O mundo fica pausado; fechar volta exatamente para onde parou.
  LJ.DATABOOK = 'https://long-night-f344.orenegadodevanires.workers.dev/';
  LJ.abrirQuests = function (aba) {
    pausa();
    const el = painel('ljQuests');
    el.innerHTML = '<div class="lj-caixa" style="width:min(98vw,1180px);height:min(94vh,820px)"><div class="lj-topo"><h2>📜 Quests e Databook</h2>'
      + '<button class="lj-b sec" data-aba="quests">Quests</button><button class="lj-b sec" data-aba="">Início</button>'
      + '<button class="lj-b" data-fechar>Voltar ao jogo ✕</button></div>'
      + '<iframe title="Databook do Origin Survival" style="flex:1;border:0;width:100%;background:#0d0a07" src="' + esc(LJ.DATABOOK + '#' + (aba == null ? 'quests' : aba)) + '"></iframe></div>';
    el.querySelector('[data-fechar]').onclick = fecha;
    navCoroa(el, 'quests');
    const fr = el.querySelector('iframe');
    el.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { fr.src = LJ.DATABOOK + '#' + b.dataset.aba; }));
  };

  // ================================================================ ícones (abaixo da Coroa do Passe)
  function icone(cls, emoji, rotulo, titulo, top, aoClicar) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lj-icone-btn ' + cls; b.title = titulo; b.style.top = top + 'px';
    b.innerHTML = emoji + '<span>' + rotulo + '</span>'; b.addEventListener('click', aoClicar); document.body.append(b); return b;
  }
  let naoLidas = 0;
  LJ.instala = function () {
    if (LJ._ok) return; LJ._ok = true; estilo();
    // 16/12/2026: Loja e Quests viraram abas do Menu da Coroa (a lateral direita amontoava os botões de combate).
    // Só o Chat fica de fora, ao lado da Coroa, na mesma linha do alto (longe de Técnica/Frenesi/Origami).
    const chat = icone('chat', '💬', 'CHAT', 'Amigos e chat Global', 10, LJ.abrirSocial);
    chat.style.right = '72px';
    setInterval(() => {                        // mesmas regras da Coroa: só no título e no jogo, some com painéis abertos
      const G = V.game, cena = G && G.scene;
      chat.hidden = !(cena === 'title' || cena === 'play') || !!aberto || (window.PassePainel && window.PassePainel.aberto()) || !!document.querySelector('#vaniresLogin');
    }, 400);
    const conta = () => {                      // aviso de mensagens/pedidos novos no ícone do chat
      if (!C.logado() || aberto) return;
      C.rpc('meus_amigos').then((d) => {
        naoLidas = ((d && d.amigos) || []).reduce((s, a) => s + Number(a.nao_lidas || 0) + (a.status === 'recebido' ? 1 : 0), 0);
        let b = chat.querySelector('b'); if (naoLidas && !b) { b = document.createElement('b'); chat.append(b); }
        if (b) { if (naoLidas) b.textContent = naoLidas > 99 ? '99+' : naoLidas; else b.remove(); }
      }).catch(() => {});
    };
    setTimeout(conta, 8000); setInterval(conta, 90000);
  };
  if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(LJ.instala, 1700));
})((window.V = window.V || {}));
