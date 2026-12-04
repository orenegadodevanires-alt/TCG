/* Núcleo do Databook: índices dos dados, utilitários, colecionador (localStorage) e roteador. */
(function () {
  'use strict';
  const D = window.DATABOOK;
  if (!D) { document.getElementById('conteudo').innerHTML = '<p class="vazio">Dados não encontrados (data/databook-data.js).</p>'; return; }

  const idx = (arr, k = 'id') => Object.fromEntries(arr.map((x) => [x[k], x]));
  const DB = {
    D,
    carta: idx(D.cartas), personagem: idx(D.personagens), cla: idx(D.clas), aura: idx(D.auras), deck: idx(D.decks),
    categoria: idx(D.categorias), raridade: idx(D.raridades), colecao: idx(D.colecoes),
  };
  DB.cartasOrdenadas = D.cartas.slice().sort((a, b) => a.ordem - b.ordem);

  const CAT_NOME = { personagem: 'Personagem', habilidade: 'Habilidade', item: 'Item', cla: 'Clã', campo: 'Campo', maldicao: 'Maldição', armadilha: 'Armadilha', runa: 'Runa', interrupcao: 'Interrupção', ritual: 'Ritual', acao: 'Ação / Reação', extra: 'Extra' };
  const RAR_ORDEM = { C: 1, R: 2, SR: 3, UR: 4, UL: 5, U: 6 };
  const RAR_NOME = { C: 'C — Comum', R: 'R — Rara', SR: 'SR — sigla impressa (pendente)', UR: 'UR — sigla impressa (pendente)', UL: 'UL — Ultra Lendária', U: 'Única / Exclusiva' };
  const STATUS_NOME = {
    'sem-arte': ['Sem arte (pendente)', 'erro'], 'fora-do-checklist': ['Fora do checklist', 'aviso'], 'nome-diverge': ['Nome diverge do checklist', 'aviso'],
    'codigo-corrigido': ['Código impresso corrigido', 'aviso'], 'sem-codigo': ['Sem código', 'erro'], 'sem-raridade': ['Raridade não informada', 'aviso'],
    'sem-efeito': ['Efeito não informado', 'aviso'], 'raridade-diverge': ['Raridade diverge entre versões', 'aviso'], 'categoria-inferida': ['Categoria inferida', 'aviso'],
    'categoria-diverge': ['Categoria diverge do checklist', 'aviso'], 'codigo-duplicado': ['Código duplicado', 'erro'],
  };
  const colecaoDe = (c) => {
    const k = c.codigo || '';
    if (/^(EXO|LO|KO)-/.test(k)) return 'exp-onsep';
    if (/^ZL-EX/.test(k)) return 'exp-linhagem';
    const dk = D.decks.find((d) => d.id === c.deck);
    if (dk && dk.avulsa) return dk.colecao; // cartas avulsas (Atualizações): não pertencem a nenhum deck
    if (/^(MN|AR)-/.test(k)) return c.raridade === 'UL' ? 'ul' : 'fase2';
    if (/UL\d|LEG/.test(k) || c.raridade === 'UL') return 'ul';
    return 'fase1';
  };
  D.cartas.forEach((c) => { c._colecao = colecaoDe(c); });

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const fonteNome = (s) => { const m = /^([A-Z]+)/.exec(s || ''); return m && D.meta.fontes[m[1]] ? D.meta.fontes[m[1]] : ''; };
  const fonteTag = (s) => s ? `<span class="fonte">Fonte: ${esc(s)}</span>` : '';

  // ---------- links (nenhum relacionamento apenas decorativo) ----------
  const L = {
    carta: (id, txt) => DB.carta[id] ? `<a href="#/carta/${id}">${esc(txt ?? tituloCarta(DB.carta[id]))}</a>` : esc(txt ?? id),
    personagem: (id, txt) => DB.personagem[id] ? `<a href="#/personagem/${id}">${esc(txt ?? DB.personagem[id].nome)}</a>` : esc(txt ?? '—'),
    cla: (id, txt) => DB.cla[id] ? `<a href="#/cla/${id}">${esc(txt ?? DB.cla[id].nome)}</a>` : esc(txt ?? '—'),
    aura: (id, txt) => DB.aura[id] ? `<a href="#/aura/${id}">${esc(txt ?? DB.aura[id].nome)}</a>` : esc(txt ?? '—'),
    deck: (id, txt) => DB.deck[id] ? (DB.deck[id].avulsa ? `<a href="#/galeria?colecao=${DB.deck[id].colecao}">${esc(txt ?? 'Carta avulsa')}</a>` : `<a href="#/deck/${id}">${esc(txt ?? DB.deck[id].nome)}</a>`) : esc(txt ?? '—'),
    categoria: (id) => `<a href="#/galeria?categoria=${id}">${esc(CAT_NOME[id] || id)}</a>`,
    raridade: (r) => r ? `<a href="#/galeria?raridade=${r}">${esc(r)}</a>` : '<span class="muted">Não informada</span>',
  };
  function tituloCarta(c) {
    return c.categoria === 'personagem' && c.subtitulo ? `${c.nome} — ${c.subtitulo}` : c.nome;
  }

  // ---------- colecionador ----------
  const KEY = 'databook-tcg-colecao-v1';
  let estado = { obtidas: {}, favoritas: {} };
  try { const s = localStorage.getItem(KEY); if (s) estado = Object.assign(estado, JSON.parse(s)); } catch (e) { /* armazenamento indisponível */ }
  const Store = {
    get: () => estado,
    salvar() { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) { /* ignore */ } document.dispatchEvent(new CustomEvent('colecao')); },
    qtd: (id) => estado.obtidas[id] || 0,
    temFav: (id) => !!estado.favoritas[id],
    setQtd(id, n) { n = Math.max(0, Math.min(99, n | 0)); if (n) estado.obtidas[id] = n; else delete estado.obtidas[id]; this.salvar(); },
    toggleFav(id) { if (estado.favoritas[id]) delete estado.favoritas[id]; else estado.favoritas[id] = true; this.salvar(); },
    exportar() { return JSON.stringify({ formato: 'databook-tcg-colecao', versao: 1, data: new Date().toISOString(), ...estado }, null, 1); },
    importar(txt) {
      const o = JSON.parse(txt);
      if (!o || typeof o !== 'object' || !o.obtidas) throw new Error('Arquivo de coleção inválido');
      const ob = {}, fv = {};
      Object.entries(o.obtidas).forEach(([k, v]) => { if (DB.carta[k] && Number(v) > 0) ob[k] = Math.min(99, Number(v) | 0); });
      Object.keys(o.favoritas || {}).forEach((k) => { if (DB.carta[k]) fv[k] = true; });
      estado = { obtidas: ob, favoritas: fv }; this.salvar();
      return Object.keys(ob).length;
    },
  };

  function baixar(nome, conteudo, tipo) {
    const blob = new Blob([conteudo], { type: tipo });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- roteador ----------
  const rotas = [];
  function rota(padrao, fn) { rotas.push([padrao, fn]); }
  function parseHash() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [p, q] = h.split('?');
    return { path: p, query: Object.fromEntries(new URLSearchParams(q || '')) };
  }
  function navegar() {
    const { path, query } = parseHash();
    const main = $('#conteudo');
    for (const [padrao, fn] of rotas) {
      const m = padrao.exec(path);
      if (m) {
        window.Card3D && window.Card3D.limpar();
        fecharModal();
        main.innerHTML = '';
        try { fn(main, m.slice(1).map(decodeURIComponent), query); }
        catch (e) { console.error(e); main.innerHTML = `<p class="vazio">Erro ao abrir a página: ${esc(e.message)}</p>`; }
        $$('.nav a').forEach((a) => a.classList.toggle('ativo', a.getAttribute('href') !== '#/' && path.startsWith(a.getAttribute('href').slice(1))));
        if (!query._keep) window.scrollTo(0, 0);
        return;
      }
    }
    main.innerHTML = `<div class="vazio"><h2>Página não encontrada</h2><p><a href="#/">Voltar ao início</a></p></div>`;
  }
  function setQuery(q) {
    const { path } = parseHash();
    const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== '' && v != null)).toString();
    history.replaceState(null, '', '#' + path + (s ? '?' + s : ''));
  }

  // ---------- modal ----------
  let modalFechar = null;
  function abrirModal(html, onClose) {
    const m = $('#modal');
    m.innerHTML = html; m.hidden = false; document.body.style.overflow = 'hidden';
    modalFechar = onClose || null;
    const b = $('.modal-fechar', m); b && b.focus();
  }
  function fecharModal() {
    const m = $('#modal');
    if (m.hidden) return;
    window.Card3D && window.Card3D.limpar(m);
    m.hidden = true; m.innerHTML = ''; document.body.style.overflow = '';
    if (modalFechar) { const f = modalFechar; modalFechar = null; f(); }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });
  document.addEventListener('click', (e) => { const m = $('#modal'); if (!m.hidden && (e.target === m || e.target.closest('.modal-fechar'))) fecharModal(); });

  window.DB = DB;
  window.U = { esc, norm, $, $$, L, CAT_NOME, RAR_ORDEM, RAR_NOME, STATUS_NOME, tituloCarta, fonteTag, fonteNome, Store, baixar, rota, navegar, setQuery, parseHash, abrirModal, fecharModal };
})();
