/* Perfil e personagem da Conta Vaníres: foto de perfil, nome, data de nascimento e o personagem
   personalizável (pele, cabelo, roupa e cores). Camadas em assets/avatar (catálogo em js/avatar-catalogo.js).
   O servidor (supabase/avatar.sql) confere se cada peça é grátis ou está no inventário. */
(function () {
  'use strict';
  const U = window.U, CAT = window.AVATAR_CATALOGO;
  if (!U || !CAT) return;
  const { esc, $, $$ } = U;
  const [TW, TH] = CAT.tela;
  const IT = CAT.itens;
  const RAR = {
    comum: { nome: 'Comum', cor: '#c9c2b2' }, incomum: { nome: 'Incomum', cor: '#6fc46a' }, rara: { nome: 'Rara', cor: '#5b9be6' },
    especial: { nome: 'Especial', cor: '#b277e8' }, lendaria: { nome: 'Lendária', cor: '#f0973a' },
  };
  const CORES = ['#2b2b2b', '#6b4a2b', '#a8743e', '#d9b46a', '#f1e3b8', '#e9e9e9', '#b8312f', '#e07a2e', '#3f7a3a', '#2f5fa8', '#6a3fa0', '#d64f8f'];
  const PADRAO = {
    m: { sexo: 'm', pele: 'm_pele1', cabelo: 'm_c_raspado', roupa: 'm_r_trapos', cabeca: 'm_e_nenhum' },
    f: { sexo: 'f', pele: 'f_pele1', cabelo: 'f_c_solto', roupa: 'f_r_trapos', cabeca: 'f_e_nenhum' },
  };
  const temSexo = (s) => CAT.ordem.some((id) => IT[id].sexo === s && IT[id].slot === 'pele');
  const lista = (slot, sexo) => CAT.ordem.filter((id) => IT[id].slot === slot && (!sexo || IT[id].sexo === sexo || IT[id].sexo === 'u'));
  const src = (id) => (IT[id] && IT[id].slot === 'foto' ? 'assets/avatar/fotos/' : 'assets/avatar/') + id + '.webp';
  const fotoSrc = (id) => (id && IT[id] ? src(id) : null);

  // ------------------------------------------------------------------ desenho em camadas
  const cache = {};
  const carregar = (id) => cache[id] || (cache[id] = new Promise((ok) => {
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src(id);
  }));
  // força: cabelo pega quase toda a cor; roupa mistura com o original para manter couro, metal e costuras
  const FORCA = { cabelo: 0.9, roupa: 0.68 };
  const tintas = {};
  function tingir(im, cor, slot) {
    const k = im.src + cor;
    if (tintas[k]) return tintas[k];
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'color'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height);   // troca o matiz, mantém o sombreado
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);                            // recorta pelo desenho original
    const f = document.createElement('canvas'); f.width = im.width; f.height = im.height;
    const h = f.getContext('2d');
    h.drawImage(im, 0, 0); h.globalAlpha = FORCA[slot] || 0.8; h.drawImage(c, 0, 0);
    return (tintas[k] = f);
  }
  function normalizar(p) {
    p = Object.assign({}, p || {});
    if (!temSexo(p.sexo)) p.sexo = 'm';
    const d = PADRAO[p.sexo];
    for (const k of ['pele', 'cabelo', 'roupa', 'cabeca']) if (!p[k] || !IT[p[k]] || IT[p[k]].sexo !== p.sexo) { if (IT[d[k]]) p[k] = d[k]; else delete p[k]; delete p['cor_' + k]; }
    return p;
  }
  // desenha o personagem no canvas (qualquer tamanho; mantém a proporção 2:3).
  // corte: {x,y,w,h} em coordenadas da tela 416x624 (ex.: só a cabeça)
  async function desenhar(cv, pers, corte) {
    const p = normalizar(pers);
    const ids = [p.pele, p.roupa, p.cabelo, p.cabeca].filter((id) => IT[id] && IT[id].w);   // elmo/máscara por cima do cabelo
    const ims = await Promise.all(ids.map(carregar));
    const g = cv.getContext('2d');
    const r = corte || { x: 0, y: 0, w: TW, h: TH };
    const s = Math.min(cv.width / r.w, cv.height / r.h);
    g.save(); g.clearRect(0, 0, cv.width, cv.height);
    g.translate((cv.width - r.w * s) / 2, (cv.height - r.h * s) / 2); g.scale(s, s); g.translate(-r.x, -r.y);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    // elmo/chapéu/capuz que cobre o topo da cabeça: o cabelo só aparece abaixo da aba (linha oc)
    const oc = IT[p.cabeca] && IT[p.cabeca].oc;
    ids.forEach((id, i) => {
      const im = ims[i]; if (!im) return;
      const slot = IT[id].slot, cor = p['cor_' + slot];
      const corta = oc && slot === 'cabelo';
      if (corta) { g.save(); g.beginPath(); g.rect(0, oc, TW, TH - oc); g.clip(); }
      g.drawImage(cor && IT[id].tingivel ? tingir(im, cor, slot) : im, IT[id].x, IT[id].y, IT[id].w, IT[id].h);
      if (corta) g.restore();
    });
    g.restore();
  }
  const CABECA = { x: 128, y: 20, w: 160, h: 190 };

  // ------------------------------------------------------------------ servidor
  const O = () => window.Online;
  async function rpc(fn, args) {
    const sb = await O().cliente();
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  function aviso(msg, tipo) {
    const t = $('#onToast') || Object.assign(document.createElement('div'), { id: 'onToast' });
    if (!t.isConnected) document.body.append(t);
    t.className = 'dl-toast on-toast ' + (tipo || ''); t.textContent = msg;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { t.className = 'dl-toast on-toast oculto'; }, 4500);
  }

  // ------------------------------------------------------------------ página #/perfil
  U.rota(/^\/perfil$/, async (main) => {
    if (!O() || !O().CONFIGURADO) { main.innerHTML = '<section class="painel"><p>O modo online ainda não está disponível.</p></section>'; return; }
    main.innerHTML = '<p class="on-carregando">Carregando…</p>';
    let A, saldo = null;
    try {
      await O().cliente();
      if (!O().sessao()) { location.hash = '#/conta?volta=' + encodeURIComponent('/perfil'); return; }
      A = await rpc('meu_avatar');
      // preços sempre do servidor (peça sem preço = não está à venda)
      const sb = await O().cliente();
      const { data: precos } = await sb.from('avatar_itens').select('id, preco_diamantes').not('preco_diamantes', 'is', null);
      (precos || []).forEach((r) => { if (IT[r.id]) IT[r.id].preco = r.preco_diamantes; });
      try { saldo = (await rpc('minha_carteira')).saldo; } catch (e) { saldo = null; }
    } catch (e) {
      main.innerHTML = `<section class="painel"><h2>Não foi possível carregar o perfil</h2><p>${esc(e.message)}</p></section>`; return;
    }
    const meus = new Set(A.meus || []);
    const tem = (id) => IT[id] && (IT[id].gratis || meus.has(id));
    let foto = A.foto && IT[A.foto] ? A.foto : 'f_zero';
    let pers = normalizar(A.personagem || PADRAO.m);
    let aba = 'personagem';

    const swatch = (cor, atual, slot) => `<button type="button" class="av-cor${atual === cor ? ' on' : ''}" data-cor="${slot}" data-v="${cor}" style="--c:${cor}" title="${cor}"></button>`;
    const peca = (id, slot) => {
      const i = IT[id], r = RAR[i.raridade], dono = tem(id);
      const etq = i.gratis ? 'Grátis' : dono ? 'Sua' : i.preco ? i.preco + ' 💎' : 'Em breve';
      return `<button type="button" class="av-peca${pers[slot] === id ? ' on' : ''}${dono ? '' : ' bloq'}" data-peca="${slot}" data-id="${id}" style="--r:${r.cor}" title="${esc(i.nome)} · ${r.nome}">
        <canvas width="96" height="${slot === 'roupa' ? 144 : 104}" data-mini="${slot}" data-id="${id}"></canvas>
        <b>${esc(i.nome)}</b><small>${dono ? '' : '🔒 '}${etq}</small></button>`;
    };
    const coresDe = (slot) => {
      const id = pers[slot];
      if (!IT[id] || !IT[id].tingivel) return '';
      return `<div class="av-cores"><span>Cor:</span><button type="button" class="av-cor orig${pers['cor_' + slot] ? '' : ' on'}" data-cor="${slot}" data-v="" title="Original">✕</button>${CORES.map((c) => swatch(c, pers['cor_' + slot], slot)).join('')}<label class="av-cor livre" title="Outra cor"><input type="color" data-cor-livre="${slot}" value="${pers['cor_' + slot] || '#888888'}"></label></div>`;
    };

    function desenharPagina() {
      const sexoF = temSexo('f');
      const experimentando = ['pele', 'cabelo', 'roupa', 'cabeca'].filter((k) => pers[k] && !tem(pers[k]));
      main.innerHTML = `<p class="mini"><a href="#/conta">← Minha conta</a></p>
      <h1>Meu perfil</h1>
      <div class="av-pagina">
        <section class="painel av-palco">
          <div class="av-cartao"><img class="av-foto" src="${esc(fotoSrc(foto))}" alt=""><div><b>${esc(A.apelido || '')}</b><small>${A.idade != null ? A.idade + ' anos' : 'Idade não informada'}</small></div></div>
          <canvas id="avGrande" width="416" height="624"></canvas>
          ${experimentando.length ? `<p class="av-aviso">👀 Você está experimentando ${experimentando.length === 1 ? 'uma peça que ainda não tem' : 'peças que ainda não tem'}. Para salvar, use só peças suas.</p>
            <div class="av-comprar">${experimentando.map((k) => { const i = IT[pers[k]], r = RAR[i.raridade];
              return i.preco ? `<button type="button" class="btn" data-comprar="${pers[k]}">💎 Comprar ${esc(i.nome)} <small style="color:${r.cor}">${r.nome}</small> · ${i.preco} 💎</button>`
                : `<p class="mini">${esc(i.nome)}: ${i.origem ? esc(i.origem) : 'ainda não está à venda (vem de eventos, passe ou missões)'}.</p>`; }).join('')}
              ${saldo != null ? `<p class="mini">Seu saldo: <b>${saldo} 💎</b> · <a href="#/loja/tcg?aba=diamantes">comprar Diamantes</a></p>` : ''}</div>` : ''}
          <p><button class="btn dl-grande" type="button" id="avSalvar"${experimentando.length ? ' disabled' : ''}>💾 Salvar perfil</button></p>
        </section>
        <section class="painel av-editor">
          <div class="chips" role="tablist">
            <button type="button" class="btn ${aba === 'personagem' ? '' : 'sec'}" data-aba="personagem">🧍 Personagem</button>
            <button type="button" class="btn ${aba === 'perfil' ? '' : 'sec'}" data-aba="perfil">🖼 Foto, nome e idade</button>
          </div>
          ${aba === 'perfil' ? `
            <h2>Foto de perfil</h2>
            <p class="mini">Não é possível enviar foto do aparelho: novas fotos são ganhas em eventos, passes e missões. Escolha uma das grátis:</p>
            <div class="av-fotos">${lista('foto').map((id) => `<button type="button" class="av-ft${foto === id ? ' on' : ''}${tem(id) ? '' : ' bloq'}" data-foto="${id}" title="${esc(IT[id].nome)}"><img src="${src(id)}" alt=""><small>${esc(IT[id].nome)}</small></button>`).join('')}</div>
            <h2>Nome</h2>
            <form id="avNome" class="on-form av-linha"><input id="avApelido" maxlength="24" minlength="3" required value="${esc(A.apelido || '')}"><button class="btn sec" type="submit">Salvar nome</button></form>
            <h2>Data de nascimento</h2>
            ${A.nascimento ? `<p>📅 ${esc(new Date(A.nascimento + 'T12:00:00').toLocaleDateString('pt-BR'))} · <b>${A.idade} anos</b> ${A.mais_de_16 ? '<span class="chip">16+</span>' : '<span class="chip">menor de 16</span>'}</p><p class="mini">Para corrigir a data, fale com o suporte.</p>`
              : `<form id="avNasc" class="on-form av-linha"><input id="avData" type="date" required max="${new Date().toISOString().slice(0, 10)}"><button class="btn sec" type="submit">Confirmar data</button></form><p class="mini">Importante para sabermos se você tem mais de 16 anos. A data só pode ser informada uma vez.</p>`}
          ` : `
            <h2>Personagem</h2>
            <div class="chips av-sexo">
              <button type="button" class="btn ${pers.sexo === 'm' ? '' : 'sec'}" data-sexo="m">♂ Masculino</button>
              <button type="button" class="btn ${pers.sexo === 'f' ? '' : 'sec'}" data-sexo="f"${sexoF ? '' : ' disabled title="Em breve"'}>♀ Feminino${sexoF ? '' : ' (em breve)'}</button>
            </div>
            <h3>Tom de pele</h3>
            <div class="av-peles">${lista('pele', pers.sexo).map((id) => `<button type="button" class="av-pele${pers.pele === id ? ' on' : ''}" data-peca="pele" data-id="${id}" title="${esc(IT[id].nome)}"><canvas width="56" height="56" data-mini="pele" data-id="${id}"></canvas><small>${esc(IT[id].nome)}</small></button>`).join('')}</div>
            <h3>Cabelo</h3>${coresDe('cabelo')}
            <div class="av-pecas">${lista('cabelo', pers.sexo).map((id) => peca(id, 'cabelo')).join('')}</div>
            <h3>Roupa</h3>${coresDe('roupa')}
            <div class="av-pecas roupa">${lista('roupa', pers.sexo).map((id) => peca(id, 'roupa')).join('')}</div>
            ${lista('cabeca', pers.sexo).length > 1 ? `<h3>Cabeça (elmos e máscaras)</h3>
            <div class="av-pecas">${lista('cabeca', pers.sexo).map((id) => peca(id, 'cabeca')).join('')}</div>` : ''}
            <p class="mini">Peças com 🔒 podem ser experimentadas aqui. Elas chegam pela loja de Diamantes, pelo passe, por missões e eventos.</p>
          `}
        </section>
      </div>`;
      ligar();
      desenhar($('#avGrande', main), pers);
      $$('canvas[data-mini]', main).forEach((cv) => {
        const slot = cv.dataset.mini, id = cv.dataset.id;
        const p = Object.assign({}, pers, { [slot]: id });
        if (id !== pers[slot]) delete p['cor_' + slot];
        desenhar(cv, p, slot === 'roupa' ? null : CABECA);
      });
    }

    function ligar() {
      $$('[data-aba]', main).forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba; desenharPagina(); }));
      $$('[data-sexo]', main).forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.sexo === pers.sexo) return;
        pers = normalizar(PADRAO[b.dataset.sexo]); desenharPagina();
      }));
      $$('[data-peca]', main).forEach((b) => b.addEventListener('click', () => {
        const slot = b.dataset.peca;
        if (pers[slot] !== b.dataset.id) delete pers['cor_' + slot];
        pers[slot] = b.dataset.id; desenharPagina();
      }));
      $$('[data-cor]', main).forEach((b) => b.addEventListener('click', () => {
        const k = 'cor_' + b.dataset.cor; if (b.dataset.v) pers[k] = b.dataset.v; else delete pers[k]; desenharPagina();
      }));
      $$('[data-cor-livre]', main).forEach((i) => i.addEventListener('change', () => { pers['cor_' + i.dataset.corLivre] = i.value; desenharPagina(); }));
      $$('[data-foto]', main).forEach((b) => b.addEventListener('click', () => {
        if (!tem(b.dataset.foto)) return aviso('Essa foto ainda não é sua: ela vem de eventos, passes e missões.', 'erro');
        foto = b.dataset.foto; desenharPagina();
      }));
      const fn = $('#avNome', main);
      if (fn) fn.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = $('#avApelido', main).value.trim();
        if (v.length < 3) return aviso('O nome precisa de pelo menos 3 letras.', 'erro');
        try {
          const sb = await O().cliente();
          const { error } = await sb.from('perfis').update({ apelido: v }).eq('id', O().sessao().user.id);
          if (error) throw error;
          A.apelido = v; aviso('Nome salvo.'); desenharPagina();
        } catch (er) { aviso('Não foi possível salvar: ' + er.message, 'erro'); }
      });
      const fd = $('#avNasc', main);
      if (fd) fd.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = $('#avData', main).value; if (!v) return;
        const dt = new Date(v + 'T12:00:00').toLocaleDateString('pt-BR');
        if (!confirm('Confirmar a data de nascimento ' + dt + '? Depois ela só pode ser corrigida pelo suporte.')) return;
        try { A = Object.assign(A, await rpc('definir_nascimento', { p_data: v })); aviso('Data de nascimento salva.'); desenharPagina(); }
        catch (er) { aviso(er.message, 'erro'); }
      });
      $$('[data-comprar]', main).forEach((b) => b.addEventListener('click', async () => {
        const id = b.dataset.comprar, i = IT[id];
        if (saldo != null && saldo < i.preco) return aviso('Saldo insuficiente: você tem ' + saldo + ' 💎 e a peça custa ' + i.preco + ' 💎.', 'erro');
        if (!confirm('Comprar "' + i.nome + '" por ' + i.preco + ' Diamantes? A peça fica sua para sempre.')) return;
        b.disabled = true;
        try {
          const r = await rpc('avatar_comprar', { p_item: id });
          meus.add(id); if (r && r.saldo != null) saldo = r.saldo;
          aviso('Peça comprada: ' + i.nome + '! Agora é só salvar o perfil.'); desenharPagina();
        } catch (er) { aviso(er.message, 'erro'); b.disabled = false; }
      }));
      const bs = $('#avSalvar', main);
      if (bs) bs.addEventListener('click', async () => {
        bs.disabled = true;
        try {
          const r = await rpc('salvar_avatar', { p_foto: foto, p_personagem: pers });
          A = Object.assign(A, r); aviso('Perfil salvo!');
          window.dispatchEvent(new CustomEvent('vanires:avatar', { detail: { foto: A.foto, personagem: A.personagem } }));
        } catch (er) { aviso(er.message, 'erro'); }
        bs.disabled = false;
      });
    }
    desenharPagina();
  });

  // ------------------------------------------------------------------ para a cena de batalha
  // o personagem de quem está logado (guardado; refeito quando o perfil é salvo) e o de outros jogadores
  let meuCache = null;
  window.addEventListener('vanires:avatar', () => { meuCache = null; });
  async function meuPersonagem() {
    try {
      if (!O() || !O().CONFIGURADO) return null;
      await O().cliente();
      if (!O().sessao()) return null;
      if (!meuCache) meuCache = rpc('meu_avatar').then((a) => (a && a.logado ? normalizar(a.personagem) : null)).catch(() => { meuCache = null; return null; });
      return await meuCache;
    } catch (e) { return null; }
  }
  async function personagensDe(ids) {
    try {
      ids = (ids || []).filter(Boolean); if (!ids.length || !O() || !O().CONFIGURADO) return {};
      const r = await rpc('avatares', { p_ids: ids }) || {}, out = {};
      for (const id of ids) out[id] = normalizar(r[id] && r[id].personagem);
      return out;
    } catch (e) { return {}; }
  }
  const CORPO = { x: 64, y: 48, w: 288, h: 566 };   // recorte do corpo inteiro (sem a margem vazia da tela)

  window.Avatar = { desenhar, normalizar, fotoSrc, CABECA, CORPO, PADRAO, itens: IT, meuPersonagem, personagensDe };
})();
