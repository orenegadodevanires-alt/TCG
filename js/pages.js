/* Páginas do Databook. Todos os relacionamentos viram links para a ficha correspondente. */
(function () {
  'use strict';
  const { esc, norm, $, $$, L, CAT_NOME, RAR_ORDEM, RAR_NOME, STATUS_NOME, tituloCarta, fonteTag, Store, baixar, rota, setQuery, abrirModal } = window.U;
  const DB = window.DB, D = DB.D;
  const CLA_NOME = Object.fromEntries(D.clas.map((c) => [c.id, c.nome]));
  const ordemCod = (a, b) => a.ordem - b.ordem;
  const cartas = (ids) => ids.map((i) => DB.carta[i]).filter(Boolean).sort(ordemCod);

  // ---------- componentes ----------
  function tile(c) {
    const q = Store.qtd(c.id), fav = Store.temFav(c.id);
    return `<button class="tile${q ? ' obtida' : ''}${c.pendente ? ' pendente' : ''}" data-carta="${c.id}" aria-label="${esc(tituloCarta(c))} (${esc(c.codigo || 'sem código')})">
      <div class="marcas">${q ? `<span class="ob">✓${q > 1 ? ' ×' + q : ''}</span>` : ''}${fav ? '<span>★</span>' : ''}${c.pendente ? '<span>pendente</span>' : ''}</div>
      <div class="tcard"><img src="${esc(c.arte.thumb)}" alt="" loading="lazy" width="300" height="450"></div>
      <div class="legenda"><b>${esc(tituloCarta(c))}</b><span>${esc(c.codigo || '—')}</span></div></button>`;
  }
  function grade(lista, vazio = 'Nenhuma carta encontrada.') {
    return lista.length ? `<div class="galeria">${lista.map(tile).join('')}</div>` : `<p class="vazio">${vazio}</p>`;
  }
  // inclinação leve das miniaturas + abrir visualização ampliada
  document.addEventListener('pointermove', (e) => {
    const t = e.target.closest && e.target.closest('.tile .tcard'); if (!t) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    t.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg'); t.style.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg');
    t.style.setProperty('--gx', (x * 100).toFixed(0) + '%'); t.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-carta]');
    if (!t || t.closest('#modal')) return;
    const scope = t.closest('[data-lista]') || t.closest('main');
    const ids = scope ? $$('[data-carta]', scope).map((x) => x.dataset.carta) : [t.dataset.carta];
    abrirCarta(t.dataset.carta, ids);
  });

  function abrirCarta(id, lista) {
    const c = DB.carta[id]; if (!c) return;
    lista = lista && lista.length ? lista : [id];
    const i = lista.indexOf(id);
    abrirModal(`<button class="modal-fechar" aria-label="Fechar">×</button>
      ${lista.length > 1 ? '<button class="modal-nav ant" aria-label="Carta anterior">‹</button><button class="modal-nav prox" aria-label="Próxima carta">›</button>' : ''}
      <div class="modal-corpo"><div class="slot"></div><div class="painel">${resumoCarta(c)}
      <p style="margin-top:12px"><a class="btn" href="#/carta/${c.id}">Abrir ficha completa</a></p></div></div>`);
    const m = $('#modal');
    const el = window.Card3D.criar(c);
    $('.slot', m).append(el, window.Card3D.controles(el));
    const ir = (d) => abrirCarta(lista[(i + d + lista.length) % lista.length], lista);
    $('.modal-nav.ant', m) && $('.modal-nav.ant', m).addEventListener('click', () => ir(-1));
    $('.modal-nav.prox', m) && $('.modal-nav.prox', m).addEventListener('click', () => ir(1));
    m.onkeydown = (e) => { if (e.target.closest('.card3d')) return; if (e.key === 'ArrowLeft') ir(-1); if (e.key === 'ArrowRight') ir(1); };
    $('a', m) && $$('a', m).forEach((a) => a.addEventListener('click', () => window.U.fecharModal()));
  }
  window.abrirCarta = abrirCarta;

  function chipsStatus(c) {
    return (c.status || []).map((s) => { const [n, k] = STATUS_NOME[s] || [s, 'aviso']; return `<span class="chip ${k}">${esc(n)}</span>`; }).join('');
  }
  function valor(v, motivo) {
    if (v === null || v === undefined || v === '') return `<span class="muted">${motivo || 'Não informado'}</span>`;
    return esc(v);
  }
  function resumoCarta(c) {
    const naoAplic = c.categoria !== 'personagem';
    return `<p class="mini">${esc(c.codigo || 'Sem código')} · ${L.categoria(c.categoria)} · ${L.deck(c.deck)}</p>
      <h2>${esc(tituloCarta(c))}</h2>
      <dl class="atributos">
        <dt>Clã</dt><dd>${c.cla ? L.cla(c.cla) : valor(null)}</dd>
        <dt>Raridade</dt><dd>${c.raridade ? L.raridade(c.raridade) + ' <span class="mini">' + esc(RAR_NOME[c.raridade] || '') + '</span>' : valor(null, 'Não informada (pendente)')}</dd>
        <dt>Poder (P)</dt><dd>${naoAplic ? '<span class="muted">Não aplicável</span>' : valor(c.P, 'Não informado (pendente)')}</dd>
        <dt>Resistência (R)</dt><dd>${naoAplic ? '<span class="muted">Não aplicável</span>' : valor(c.R, 'Não informado (pendente)')}</dd>
        <dt>Auras</dt><dd>${c.auras.length ? c.auras.map((a) => L.aura(a)).join(', ') : '<span class="muted">Não informada</span>'}</dd>
        <dt>Personagens</dt><dd>${c.personagens.length ? c.personagens.map((p) => L.personagem(p)).join(', ') : '<span class="muted">—</span>'}</dd>
      </dl>
      <p>${c.efeito ? esc(c.efeito) : '<span class="muted">Efeito não documentado — pendente.</span>'}</p>
      ${c.frase ? `<p class="citacao"><i>“${esc(c.frase.replace(/^["“]|["”]$/g, ''))}”</i></p>` : ''}
      <div class="chips">${chipsStatus(c)}</div>`;
  }

  // ======================= INÍCIO =======================
  rota(/^\/$/, (main) => {
    const t = D.meta.totais;
    const destaque = ['zr-ul01-zero-minaga-personagem-supremo', 'rk-002-rokan-koani-forma-pura-executor-silencioso-execucao-fria', 'zb-002-blade-fozag-clones-em-batalha'];
    const dest = D.cartas.filter((c) => c.raridade === 'UL' && c.categoria === 'personagem' && c.arte.anim).slice(0, 3);
    const lista = dest.length ? dest : D.cartas.slice(0, 3);
    main.innerHTML = `
      <section class="heroi" style="background-image:url('${esc(D.ui.fundo)}')">
        <div>
          <img class="logo" src="${esc(D.ui.logo)}" alt="O Renegado de Vanires">
          <h1>${esc(D.jogo.nome)}</h1>
          <p class="mini">${esc(D.jogo.subtitulo)} · ${esc(D.jogo.estilo)} ${fonteTag(D.jogo.estilo_fonte)}</p>
          ${D.jogo.intro.map(([t, f]) => `<p>${esc(t)} ${fonteTag(f)}</p>`).join('')}
          <div class="numeros">
            <div class="numero"><b>${t.cartas}</b><span>cartas catalogadas</span></div>
            <div class="numero"><b>${D.decks.filter((d) => !d.avulsa).length}</b><span>decks oficiais</span></div>
            <div class="numero"><b>${D.personagens.length}</b><span>personagens</span></div>
            <div class="numero"><b>${D.clas.length}</b><span>clãs</span></div>
          </div>
          <p><a class="btn" href="#/galeria">Abrir a Galeria</a> <a class="btn sec" href="#/manual">Como jogar</a> ${window.TCG_APP ? window.TCG_APP.botao() : ''}</p>
          ${window.TCG_APP ? window.TCG_APP.dica() : ''}
        </div>
        <div class="cartas-heroi" id="heroiCartas"></div>
      </section>
      <div class="titulo-sec"><h2>Cartas em evidência — Ultra Lendárias</h2><a href="#/galeria?raridade=UL">ver todas</a></div>
      <div data-lista>${grade(D.cartas.filter((c) => c.raridade === 'UL').sort(ordemCod))}</div>
      <div class="titulo-sec"><h2>Decks oficiais</h2><a href="#/decks">ver decks</a></div>
      <div class="grade g4">${D.decks.filter((d) => !d.avulsa).map((d) => `<a class="cartao" href="#/deck/${d.id}"><img src="${esc(d.caixa.img)}" alt="" loading="lazy"><div><h3>${esc(d.nome)}</h3><p>${esc(d.estilo)} · ${d.total_cartas} cartas</p></div></a>`).join('')}</div>
      <div class="titulo-sec"><h2>Coleções e expansões</h2><a href="#/colecoes">ver coleções</a></div>
      <div class="grade g3">${D.colecoes.slice(0, 6).map((c) => `<div class="painel"><h3>${esc(c.nome)}</h3><p class="mini">${esc(c.status)}</p>${fonteTag(c.fonte)}</div>`).join('')}</div>`;
    const h = $('#heroiCartas');
    lista.forEach((c, i) => {
      const el = window.Card3D.criar(c, { largura: 'min(220px, 28vw)', autoGiro: true });
      el.style.margin = '0 -26px'; el.style.transform = `translateY(${i === 1 ? -12 : 10}px) rotate(${(i - 1) * 7}deg)`; el.style.zIndex = i === 1 ? 2 : 1;
      el.addEventListener('click', () => abrirCarta(c.id, lista.map((x) => x.id)));
      h.append(el);
    });
  });

  // ======================= GALERIA =======================
  const FILTROS = [
    ['categoria', 'Categoria', () => Object.entries(CAT_NOME).filter(([k]) => D.cartas.some((c) => c.categoria === k))],
    ['cla', 'Clã', () => D.clas.filter((cl) => cl.cartas.length).map((cl) => [cl.id, cl.nome])],
    ['raridade', 'Raridade', () => [['C', 'C'], ['R', 'R'], ['SR', 'SR'], ['UR', 'UR'], ['UL', 'UL'], ['U', 'Única'], ['_none', 'Não informada']]],
    ['aura', 'Aura', () => D.auras.filter((a) => a.cartas.length).map((a) => [a.id, a.nome])],
    ['deck', 'Deck', () => D.decks.filter((d) => !d.avulsa).map((d) => [d.id, d.nome])],
    ['colecao', 'Coleção', () => [['fase1', 'Fase 1 — Protagonistas'], ['exp-onsep', 'Expansão Onsep'], ['exp-linhagem', 'Linhagem Real (EX)'], ['ul', 'Ultra Lendárias / Exclusivas']].concat(D.decks.filter((d) => d.avulsa).map((d) => [d.colecao, d.nome + ' (avulsas)']))],
    ['personagem', 'Personagem', () => D.personagens.filter((p) => p.cartas.length).map((p) => [p.id, p.nome])],
    ['status', 'Status', () => [['arte', 'Com arte'], ['pendente', 'Pendente (sem arte)'], ['divergencia', 'Com divergência'], ['obtida', 'Obtidas'], ['faltante', 'Faltantes'], ['favorita', 'Favoritas']]],
  ];
  function filtrar(q) {
    const termo = norm(q.q || '');
    return DB.cartasOrdenadas.filter((c) => {
      if (q.categoria && c.categoria !== q.categoria) return false;
      if (q.cla && c.cla !== q.cla) return false;
      if (q.raridade && (q.raridade === '_none' ? c.raridade : c.raridade !== q.raridade)) return false;
      if (q.aura && !c.auras.includes(q.aura)) return false;
      if (q.deck && c.deck !== q.deck) return false;
      if (q.colecao && c._colecao !== q.colecao) return false;
      if (q.personagem && !c.personagens.includes(q.personagem)) return false;
      if (q.status === 'arte' && c.pendente) return false;
      if (q.status === 'pendente' && !c.pendente) return false;
      if (q.status === 'divergencia' && !c.status.some((s) => /diverge|duplicado|corrigido/.test(s))) return false;
      if (q.status === 'obtida' && !Store.qtd(c.id)) return false;
      if (q.status === 'faltante' && Store.qtd(c.id)) return false;
      if (q.status === 'favorita' && !Store.temFav(c.id)) return false;
      if (termo) {
        const alvo = norm([c.codigo, c.nome, c.subtitulo, c.efeito, c.frase, (c.codigo_impresso || []).join(' '), c.checklist && c.checklist.nome].join(' '));
        if (!termo.split(/\s+/).every((t) => alvo.includes(t))) return false;
      }
      return true;
    }).sort((a, b) => q.ordem === 'nome' ? tituloCarta(a).localeCompare(tituloCarta(b), 'pt') : q.ordem === 'raridade' ? (RAR_ORDEM[b.raridade] || 0) - (RAR_ORDEM[a.raridade] || 0) || ordemCod(a, b) : ordemCod(a, b));
  }
  rota(/^\/galeria$/, (main, _, query) => {
    main.innerHTML = `<h1>Galeria de Cartas</h1>
      <p class="muted">Todas as cartas oficiais recompostas no layout oficial com assets do RPG. Clique em uma carta para vê-la viva: ela gira com o mouse e mostra o verso.</p>
      <div class="painel"><form class="filtros" id="filtros">
        <label>Pesquisa (nome, código, efeito)<input name="q" type="search" value="${esc(query.q || '')}"></label>
        ${FILTROS.map(([k, n, opts]) => `<label>${n}<select name="${k}"><option value="">Todos</option>${opts().map(([v, t]) => `<option value="${esc(v)}"${query[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}
        <label>Ordenar<select name="ordem"><option value="">Código</option><option value="nome"${query.ordem === 'nome' ? ' selected' : ''}>Nome</option><option value="raridade"${query.ordem === 'raridade' ? ' selected' : ''}>Raridade</option></select></label>
      </form><p class="mini" id="contagem"></p><button class="btn sec" id="limpar" type="button">Limpar filtros</button></div>
      <div id="res" data-lista></div>`;
    const form = $('#filtros');
    const aplicar = () => {
      const q = Object.fromEntries(new FormData(form).entries());
      setQuery(q);
      const lista = filtrar(q);
      $('#res').innerHTML = grade(lista);
      $('#contagem').textContent = `${lista.length} de ${D.cartas.length} cartas`;
    };
    form.addEventListener('input', aplicar); form.addEventListener('change', aplicar); form.addEventListener('submit', (e) => e.preventDefault());
    $('#limpar').addEventListener('click', () => { form.reset(); $$('select', form).forEach((s) => { s.value = ''; }); $('input', form).value = ''; aplicar(); });
    aplicar();
  });

  // ======================= FICHA DA CARTA =======================
  rota(/^\/carta\/(.+)$/, (main, [id]) => {
    const c = DB.carta[id];
    if (!c) { main.innerHTML = '<p class="vazio">Carta não encontrada.</p>'; return; }
    const deck = DB.deck[c.deck];
    const lista = DB.cartasOrdenadas.filter((x) => x.deck === c.deck);
    const pos = lista.indexOf(c);
    const formas = c.personagem ? D.cartas.filter((x) => x.personagem === c.personagem && x.categoria === 'personagem' && x.id !== c.id) : [];
    const rel = D.cartas.filter((x) => x.id !== c.id && x.deck === c.deck && (x.personagens.some((p) => c.personagens.includes(p)) || x.auras.some((a) => c.auras.includes(a)))).slice(0, 12);
    const ar = c.arte;
    main.innerHTML = `<div class="trilha"><a href="#/galeria">Galeria</a> › ${L.deck(c.deck)} › ${esc(c.codigo || '—')}</div>
      <div class="ficha"><div><div id="slot"></div>
        <p class="c3-ctrl">${pos > 0 ? `<a class="btn sec" href="#/carta/${lista[pos - 1].id}">‹ ${esc(lista[pos - 1].codigo)}</a>` : ''}
        <button class="btn" id="fav">${Store.temFav(c.id) ? '★ Favorita' : '☆ Favoritar'}</button>
        <label class="btn sec">Tenho <input class="check" id="qtd" type="number" min="0" max="99" value="${Store.qtd(c.id)}" style="width:52px;background:transparent;border:0"></label>
        ${pos < lista.length - 1 ? `<a class="btn sec" href="#/carta/${lista[pos + 1].id}">${esc(lista[pos + 1].codigo)} ›</a>` : ''}</p>
        ${ar.full ? `<p class="c3-ctrl"><a class="btn sec" href="${esc(ar.full)}" target="_blank" rel="noopener">Imagem estática (tamanho completo)</a></p>` : ''}
        <div id="lojaCarta"></div>
      </div><div>
        <div class="painel">${resumoCarta(c)}</div>
        <div class="painel"><h3>Dados de catálogo</h3><dl class="atributos">
          <dt>Código</dt><dd>${valor(c.codigo)}${(c.codigo_impresso || []).some((k) => k !== c.codigo) ? ` <span class="mini">(impresso: ${esc(c.codigo_impresso.join(', '))})</span>` : ''}</dd>
          <dt>Nome impresso</dt><dd>${valor(c.nome_impresso, 'Sem arte')}${c.subtitulo_impresso ? ' — ' + esc(c.subtitulo_impresso) : ''}</dd>
          <dt>Checklist (Bíblia)</dt><dd>${c.checklist ? esc(c.checklist.nome) + (c.checklist.categoria ? ` <span class="mini">· ${esc(c.checklist.categoria)}</span>` : '') : '<span class="muted">Não consta no checklist</span>'}</dd>
          <dt>Categoria</dt><dd>${L.categoria(c.categoria)} <span class="mini">(${esc(c.categoria_origem)})</span></dd>
          <dt>Tags impressas</dt><dd>${c.tags.length ? c.tags.map(esc).join(' · ') : '<span class="muted">Não informadas</span>'}</dd>
          <dt>Deck de origem</dt><dd>${deck && deck.avulsa ? 'Nenhum — carta avulsa (não faz parte de nenhum deck)' : L.deck(c.deck)}</dd>
          <dt>Coleção</dt><dd>${L.categoria ? `<a href="#/galeria?colecao=${c._colecao}">${esc({ fase1: 'Fase 1 — Protagonistas', 'exp-onsep': 'Expansão Onsep', 'exp-linhagem': 'Linhagem Real (EX)', ul: 'Ultra Lendárias / Exclusivas' }[c._colecao] || (DB.colecao[c._colecao] || {}).nome || '')}</a>` : ''}</dd>
          <dt>Status</dt><dd>${c.pendente ? '<span class="chip erro">Pendente</span>' : c.status.length ? '<span class="chip aviso">Confirmado com ressalvas</span>' : '<span class="chip ok">Confirmado</span>'}</dd>
          ${c.efeito_fonte ? `<dt>Fonte do efeito</dt><dd>${esc(c.efeito_fonte)}</dd>` : ''}
        </dl>
        ${(c.conflito_codigo || []).length ? `<div class="div-box"><h4>Código compartilhado com outra carta</h4>${c.conflito_codigo.map((x) => L.carta(x)).join('<br>')}</div>` : ''}
        ${(c.obs || []).length ? `<h4>Observações da transcrição</h4><ul>${c.obs.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</div>
        <div class="painel"><h3>Arte da carta oficial</h3><p>${(ar.tipo || []).map(esc).join(' · ') || '<span class="muted">—</span>'}</p>
          <p class="mini">Moldura oficial: ${esc(ar.moldura)} · Ícone: ${esc(ar.icone)}${ar.anim ? ` · Animação: ${ar.anim.n} quadros a ${ar.anim.fps} fps` : ''}</p></div>
        ${formas.length ? `<div class="painel"><h3>Outras formas e evoluções</h3><div data-lista>${grade(formas)}</div></div>` : ''}
        ${c.versoes.length ? `<div class="painel"><h3>Versões-protótipo (${c.versoes.length})</h3><p class="mini">Artes originais usadas como referência. A versão principal forneceu o texto.</p>
          <div class="versoes">${c.versoes.map((v) => `<figure>${v.img ? `<a href="${esc(v.img)}" target="_blank" rel="noopener"><img src="${esc(v.img)}" alt="Protótipo ${esc(v.codigo_impresso)}" loading="lazy"></a>` : '<span class="mini">Imagem do protótipo disponível na versão completa do Databook.</span>'}<figcaption>${v.principal ? '★ principal · ' : ''}${esc(v.codigo_impresso || 'sem código')}${v.raridade ? ' · ' + esc(v.raridade) : ''}${v.rascunho ? ' · rascunho' : ''}${v.duplicata_exata ? ' · arquivo duplicado' : ''}</figcaption></figure>`).join('')}</div></div>` : ''}
        ${rel.length ? `<div class="painel"><h3>Cartas relacionadas</h3><div data-lista>${grade(rel)}</div></div>` : ''}
      </div></div>`;
    const el = window.Card3D.criar(c, { largura: 'min(400px, 88vw)' });
    $('#slot').append(el, window.Card3D.controles(el));
    $('#fav').addEventListener('click', (e) => { Store.toggleFav(c.id); e.target.textContent = Store.temFav(c.id) ? '★ Favorita' : '☆ Favoritar'; });
    $('#qtd').addEventListener('change', (e) => Store.setQtd(c.id, +e.target.value));
    if (window.Online && window.Online.precoNaFicha) window.Online.precoNaFicha($('#lojaCarta'), c.id);
  });

  // ======================= PERSONAGENS =======================
  rota(/^\/personagens$/, (main) => {
    main.innerHTML = `<h1>Personagens</h1><p class="muted">Personagens presentes nas cartas do TCG. Retratos e sprites vêm do RPG O Renegado de Vanires quando existem.</p>
      ${D.clas.filter((cl) => cl.personagens.length).map((cl) => `<div class="titulo-sec"><h2>${L.cla(cl.id, 'Clã ' + cl.nome)}</h2></div>
      <div class="grade g3">${cl.personagens.map((pid) => DB.personagem[pid]).map((p) => `<a class="cartao" href="#/personagem/${p.id}"><img src="${esc(p.imagem || '')}" alt="" loading="lazy"><div><h3>${esc(p.nome)}</h3><p>${p.cartas.length} cartas · ${p.formas.length} formas</p></div></a>`).join('')}</div>`).join('')}
      ${D.personagens.filter((p) => !p.cla).map((p) => `<div class="titulo-sec"><h2>Sem clã</h2></div><div class="grade g3"><a class="cartao" href="#/personagem/${p.id}"><img src="${esc(p.imagem || '')}" alt="" loading="lazy"><div><h3>${esc(p.nome)}</h3><p>${p.cartas.length} cartas</p></div></a></div>`).join('')}`;
  });
  rota(/^\/personagem\/(.+)$/, (main, [id]) => {
    const p = DB.personagem[id]; if (!p) { main.innerHTML = '<p class="vazio">Personagem não encontrado.</p>'; return; }
    const formas = cartas(p.formas);
    const forma = formas.find((f) => f.arte.anim) || formas[0];
    main.innerHTML = `<div class="trilha"><a href="#/personagens">Personagens</a> › ${esc(p.nome)}</div>
      <div class="ficha"><div>${forma ? '<div id="slot"></div>' : `<img class="retrato-grande" src="${esc(p.imagem || '')}" alt="">`}
        ${p.imagem && forma ? `<p class="mini" style="text-align:center"><img src="${esc(p.imagem)}" alt="Retrato" style="width:96px;border-radius:8px;vertical-align:middle"> ${esc(p.imagem_tipo)}</p>` : ''}</div>
      <div><h1>${esc(p.nome)}</h1>
        <dl class="atributos"><dt>Clã</dt><dd>${p.cla ? L.cla(p.cla) : '<span class="muted">Não documentado</span>'}</dd>
        <dt>Decks</dt><dd>${p.decks.filter((d) => !(DB.deck[d] || {}).avulsa).map((d) => L.deck(d)).join(', ') || (p.decks.length ? 'Nenhum — aparece em cartas avulsas' : '—')}</dd>
        <dt>Sprite no RPG</dt><dd>${esc(p.sprite_jogo || (p.retrato_jogo ? 'retrato + sprites (' + p.retrato_jogo + ')' : 'não existe — arte do protótipo reaproveitada'))}</dd>
        <dt>Auras</dt><dd>${[...new Set(cartas(p.cartas).flatMap((c) => c.auras))].map((a) => L.aura(a)).join(', ') || '<span class="muted">—</span>'}</dd></dl>
        <div class="painel"><h3>História e descrição</h3>${p.lore.map(([t, f]) => `<p>${esc(t)} ${fonteTag(f)}</p>`).join('')}
        <p class="mini">História completa não documentada nos arquivos do TCG — pendente.</p></div>
      </div></div>
      ${formas.length ? `<div class="titulo-sec"><h2>Formas e evoluções (${formas.length})</h2></div><div data-lista>${grade(formas)}</div>` : ''}
      <div class="titulo-sec"><h2>Todas as cartas relacionadas (${p.cartas.length})</h2></div><div data-lista>${grade(cartas(p.cartas))}</div>`;
    if (forma) { const el = window.Card3D.criar(forma, { largura: 'min(360px, 86vw)' }); $('#slot').append(el, window.Card3D.controles(el)); }
  });

  // ======================= CLÃS =======================
  rota(/^\/clas$/, (main) => {
    main.innerHTML = `<h1>Clãs</h1><div class="grade g3">${D.clas.map((cl) => `<a class="cartao emb" href="#/cla/${cl.id}"><img src="${esc(cl.emblema)}" alt=""><div><h3>${esc(cl.nome)}</h3><p>${cl.cartas.length} cartas · ${cl.personagens.length} personagens</p></div></a>`).join('')}</div>`;
  });
  rota(/^\/cla\/(.+)$/, (main, [id]) => {
    const cl = DB.cla[id]; if (!cl) { main.innerHTML = '<p class="vazio">Clã não encontrado.</p>'; return; }
    const cs = cartas(cl.cartas);
    const clCards = cs.filter((c) => c.categoria === 'cla');
    main.innerHTML = `<div class="trilha"><a href="#/clas">Clãs</a> › ${esc(cl.nome)}</div>
      <div class="ficha"><div><img class="retrato-grande" src="${esc(cl.emblema)}" alt="Emblema do clã ${esc(cl.nome)}" style="padding:30px;background:radial-gradient(circle,#2b2010,#0b0806)"><p class="mini" style="text-align:center">Emblema oficial (RPG O Renegado de Vanires)</p></div>
      <div><h1>Clã ${esc(cl.nome)}</h1>
        <div class="painel"><h3>Identidade e características</h3>${cl.identidade.map(([t, f]) => `<p>${esc(t)} ${fonteTag(f)}</p>`).join('')}</div>
        <div class="painel"><h3>História</h3><p class="muted">${cl.historia ? esc(cl.historia) : 'Não documentada nos arquivos do TCG — pendente.'}</p></div>
        <dl class="atributos"><dt>Especialidades</dt><dd>${cl.especialidades.map(esc).join(' · ') || '—'}</dd>
        <dt>Auras associadas</dt><dd>${cl.auras.map((a) => L.aura(a)).join(', ') || '<span class="muted">Não documentadas</span>'}</dd>
        <dt>Personagens</dt><dd>${cl.personagens.map((p) => L.personagem(p)).join(', ') || '—'}</dd>
        <dt>Decks</dt><dd>${cl.decks.map((d) => L.deck(d)).join(', ') || '<span class="muted">Deck de clã planejado (Fase 2)</span>'}</dd>
        <dt>Sinergias documentadas</dt><dd>${clCards.length ? clCards.map((c) => L.carta(c.id)).join(', ') : '<span class="muted">Sem cartas de Clã com arte</span>'}</dd></dl>
      </div></div>
      <div class="titulo-sec"><h2>Cartas do clã (${cs.length})</h2></div><div data-lista>${grade(cs, 'Nenhuma carta deste clã no acervo atual (decks de clã previstos para a Fase 2).')}</div>`;
  });

  // ======================= AURAS E HABILIDADES =======================
  rota(/^\/auras$/, (main) => {
    const hab = DB.cartasOrdenadas.filter((c) => ['habilidade', 'acao'].includes(c.categoria));
    main.innerHTML = `<h1>Auras e Habilidades</h1>
      <div class="grade g3">${D.auras.map((a) => `<a class="cartao" href="#/aura/${a.id}"><div><h3>${esc(a.nome)}</h3><p>${esc(a.desc)}</p><p>${a.cartas.length} cartas</p></div></a>`).join('')}</div>
      <div class="titulo-sec"><h2>Habilidades, técnicas e ações (${hab.length})</h2></div>
      <div class="painel rolagem-x"><table class="tabela"><thead><tr><th>Código</th><th>Nome</th><th>Categoria</th><th>Requisitos / efeito</th><th>Personagens</th><th>Deck</th></tr></thead><tbody>
      ${hab.map((c) => `<tr><td>${esc(c.codigo)}</td><td>${L.carta(c.id)}</td><td>${L.categoria(c.categoria)}</td><td>${esc((c.efeito || '—').slice(0, 170))}${(c.efeito || '').length > 170 ? '…' : ''}</td><td>${c.personagens.map((p) => L.personagem(p)).join(', ')}</td><td>${L.deck(c.deck)}</td></tr>`).join('')}</tbody></table></div>`;
  });
  rota(/^\/aura\/(.+)$/, (main, [id]) => {
    const a = DB.aura[id]; if (!a) { main.innerHTML = '<p class="vazio">Aura não encontrada.</p>'; return; }
    const cs = cartas(a.cartas);
    const pers = [...new Set(cs.flatMap((c) => c.personagens))];
    main.innerHTML = `<div class="trilha"><a href="#/auras">Auras e Habilidades</a> › ${esc(a.nome)}</div><h1>Aura: ${esc(a.nome)}</h1>
      <div class="painel"><p>${esc(a.desc)} ${fonteTag(a.fonte)}</p><dl class="atributos"><dt>Personagens</dt><dd>${pers.map((p) => L.personagem(p)).join(', ') || '—'}</dd>
      <dt>Clãs</dt><dd>${D.clas.filter((cl) => cl.auras.includes(a.id)).map((cl) => L.cla(cl.id)).join(', ') || '—'}</dd></dl>
      <p class="mini">Associação de cartas feita pelas tags impressas e pela menção à aura no texto do efeito.</p></div>
      <div class="titulo-sec"><h2>Cartas relacionadas (${cs.length})</h2></div><div data-lista>${grade(cs)}</div>`;
  });

  // ======================= ITENS =======================
  rota(/^\/itens$/, (main) => {
    const it = DB.cartasOrdenadas.filter((c) => c.categoria === 'item');
    main.innerHTML = `<h1>Itens e Relíquias</h1><p class="muted">${esc(DB.categoria.item.desc)} ${fonteTag(DB.categoria.item.fonte)}</p>
      <div data-lista>${grade(it)}</div>
      <div class="painel rolagem-x" style="margin-top:20px"><table class="tabela"><thead><tr><th>Código</th><th>Item</th><th>Efeito</th><th>Requisito de uso / compatíveis</th><th>Deck</th></tr></thead><tbody>
      ${it.map((c) => { const req = (/(equip\w*[^.]*?(apenas|somente)[^.]*\.|só pode ser equipad[^.]*\.)/i.exec(c.efeito || '') || [''])[0]; return `<tr><td>${esc(c.codigo)}</td><td>${L.carta(c.id)}</td><td>${esc(c.efeito || '—')}</td><td>${req ? esc(req) : '<span class="muted">Não especificado</span>'} ${c.personagens.map((p) => L.personagem(p)).join(', ')}</td><td>${L.deck(c.deck)}</td></tr>`; }).join('')}</tbody></table></div>`;
  });

  // ======================= CAMPOS, RUNAS E MALDIÇÕES =======================
  rota(/^\/campos$/, (main, _, q) => {
    const grupos = [['campo', 'Campos'], ['runa', 'Runas'], ['maldicao', 'Maldições'], ['armadilha', 'Armadilhas'], ['interrupcao', 'Interrupções'], ['ritual', 'Rituais']];
    const ativo = q.tipo || 'campo';
    main.innerHTML = `<h1>Campos, Runas e Maldições</h1><p class="muted">Cartas que modificam o ambiente ou interferem nas ações dos jogadores. As categorias são mantidas separadas conforme a classificação de cada carta.</p>
      <div class="chips" role="tablist">${grupos.map(([k, n]) => `<a class="chip${k === ativo ? ' ouro' : ''}" role="tab" aria-selected="${k === ativo}" href="#/campos?tipo=${k}">${n} (${D.cartas.filter((c) => c.categoria === k).length})</a>`).join('')}</div>
      <div class="painel" style="margin-top:12px"><h2>${esc(grupos.find((g) => g[0] === ativo)[1])}</h2><p>${esc((DB.categoria[ativo] || {}).desc || '')} ${fonteTag((DB.categoria[ativo] || {}).fonte)}</p>
      <p class="mini">Borda na Bíblia: ${esc((DB.categoria[ativo] || {}).borda_biblia || '—')} · moldura oficial usada: ${esc((DB.categoria[ativo] || {}).moldura || '—')}</p></div>
      <div data-lista>${grade(DB.cartasOrdenadas.filter((c) => c.categoria === ativo))}</div>`;
  });

  // ======================= DECKS =======================
  rota(/^\/decks$/, (main) => {
    main.innerHTML = `<h1>Decks Oficiais</h1><p class="muted">Decks de protagonistas (Fase 1). Decks de clãs, vilões e expansões temáticas estão em <a href="#/colecoes">Coleções</a>.</p>
      <div class="grade g2">${D.decks.filter((d) => !d.avulsa).map((d) => `<a class="cartao" href="#/deck/${d.id}"><img src="${esc(d.caixa.img)}" alt="" style="width:110px;height:160px" loading="lazy"><div><h3>${esc(d.nome)}</h3><p>${esc(d.estilo)}</p><p>${L.cla ? 'Clã ' + esc(CLA_NOME[d.cla]) : ''} · ${d.total_cartas} cartas (${d.com_arte} com arte) · declarado: ${esc(d.total_declarado)}</p><p class="mini">Dossiê de testes: ${esc(d.ranking)}</p></div></a>`).join('')}</div>
      ${D.decks.some((d) => d.avulsa) ? '<div class="titulo-sec"><h2>Cartas avulsas</h2></div><p class="muted">Coleções de cartas que não pertencem a nenhum deck.</p>' : ''}
      ${D.decks.filter((d) => d.avulsa).map((d) => {
        const lista = DB.cartasOrdenadas.filter((c) => c.deck === d.id);
        const obt = lista.filter((c) => Store.qtd(c.id)).length;
        return `<div class="titulo-sec"><h3>${esc(d.nome)}</h3><a href="#/galeria?colecao=${d.colecao}">ver na galeria</a></div>
      <div class="painel avulsas-cab"><img src="${esc(d.caixa.img)}" alt="" loading="lazy"><div>
        <h3>${esc(d.nome)}</h3>
        <p>Cartas que não pertencem a nenhum deck: cada uma é vendida sozinha na loja, sai nos boosters conforme a raridade e pode entrar em qualquer deck que você montar.</p>
        <p class="mini">${lista.length} cartas · ${['C', 'R', 'SR', 'UR', 'UL', 'U'].filter((r) => d.curva[r]).map((r) => `${d.curva[r]} ${r}`).join(' · ')} · você tem ${obt} de ${lista.length}</p>
        <p><a class="btn" href="#/galeria?colecao=${d.colecao}">Ver todas as cartas desta coleção</a> <a class="btn sec" href="#/loja?aba=cartas">Comprar na loja</a></p>
      </div></div>
      <div data-lista>${grade(lista)}</div>`;
      }).join('')}`;
  });
  rota(/^\/deck\/(.+)$/, (main, [id]) => {
    const d = DB.deck[id]; if (!d) { main.innerHTML = '<p class="vazio">Deck não encontrado.</p>'; return; }
    if (d.avulsa) { location.replace('#/galeria?colecao=' + d.colecao); return; } // cartas avulsas não formam deck
    const todas = DB.cartasOrdenadas.filter((c) => c.deck === id);
    const obt = todas.filter((c) => Store.qtd(c.id)).length;
    const exclusivas = todas.filter((c) => c.raridade === 'UL' || /UL|LEG|EX/.test(c.codigo || ''));
    const maxc = Math.max(1, ...Object.values(d.curva));
    const ordemR = ['C', 'R', 'SR', 'UR', 'UL', 'U', 'pendente'];
    main.innerHTML = `<div class="trilha"><a href="#/decks">Decks</a> › ${esc(d.nome)}</div>
      <div class="ficha"><div><img class="retrato-grande" src="${esc(d.caixa.img)}" alt="Caixa do deck ${esc(d.nome)}"><p class="mini" style="text-align:center">${d.caixa.oficial === false ? 'Carta-símbolo do deck (ainda sem caixa "Deck Estrutural" oficial)' : 'Caixa "Deck Estrutural" (arte oficial da pasta Caixas dos Decks)'}</p></div>
      <div><h1>${esc(d.nome)}</h1>
        <dl class="atributos"><dt>Personagem principal</dt><dd>${L.personagem(d.personagem)}</dd><dt>Clã</dt><dd>${L.cla(d.cla)}</dd>
        <dt>Estilo</dt><dd>${esc(d.estilo)}</dd><dt>Estratégia</dt><dd>${esc(d.estrategia)} ${fonteTag(d.fonte)}</dd>
        <dt>Total declarado</dt><dd>${esc(d.total_declarado)} <span class="mini">(${esc(d.titulo_checklist)})</span></dd>
        <dt>No Databook</dt><dd>${d.total_cartas} cartas · ${d.com_arte} com arte · ${d.total_cartas - d.com_arte} pendentes</dd>
        <dt>Desempenho (testes)</dt><dd>${esc(d.ranking)} ${fonteTag('DOS')}</dd></dl>
        <div class="painel"><h3>Status de coleção</h3><div class="barra"><i style="width:${(obt / todas.length * 100).toFixed(1)}%"></i></div><p class="mini">${obt} de ${todas.length} cartas obtidas (${(obt / todas.length * 100).toFixed(0)}%)</p></div>
        <div class="painel"><h3>Curva de raridade</h3><div class="curva">${ordemR.filter((r) => d.curva[r]).map((r) => `<div><span>${d.curva[r]}</span><i style="height:${d.curva[r] / maxc * 90}%"></i><span>${r === 'pendente' ? 'n/inf.' : r}</span></div>`).join('')}</div>
        <p class="mini">Categorias: ${Object.entries(d.categorias).map(([k, v]) => `${L.categoria(k)} ${v}`).join(' · ')}</p></div>
      </div></div>
      <div class="titulo-sec"><h2>Checklist oficial (Bíblia) — ${d.lista.length} códigos</h2><button class="btn sec" id="expDeck">Exportar checklist (CSV)</button></div>
      <div class="painel rolagem-x"><table class="tabela lista-deck"><thead><tr><th>Código</th><th>Nome no checklist</th><th>Categoria (checklist)</th><th>Carta no Databook</th><th>Situação</th><th>Tenho</th></tr></thead><tbody>
      ${d.lista.map((e) => `<tr><td>${esc(e.codigo)}</td><td>${esc(e.nome_checklist)}</td><td>${esc(e.categoria_checklist || '—')}</td><td>${e.cartas.map((i) => L.carta(i)).join('<br>')}</td>
        <td><span class="chip ${e.status === 'confere' ? 'ok' : e.status === 'sem arte' ? 'erro' : 'aviso'}">${esc(e.status)}</span></td>
        <td>${e.cartas.map((i) => `<input type="checkbox" class="check" data-obt="${i}" ${Store.qtd(i) ? 'checked' : ''} aria-label="Marcar ${esc(e.codigo)} como obtida">`).join(' ')}</td></tr>`).join('')}</tbody></table></div>
      ${d.extras.length ? `<div class="titulo-sec"><h2>Cartas com arte fora do checklist ou com código conflitante (${d.extras.length})</h2></div><div data-lista>${grade(cartas(d.extras))}</div>` : ''}
      ${exclusivas.length ? `<div class="titulo-sec"><h2>Cartas exclusivas / Ultra Lendárias / EX</h2></div><div data-lista>${grade(exclusivas)}</div>` : ''}
      <div class="titulo-sec"><h2>Lista completa (${todas.length})</h2></div><div data-lista>${grade(todas)}</div>`;
    main.addEventListener('change', (e) => { const i = e.target.dataset.obt; if (i) Store.setQtd(i, e.target.checked ? Math.max(1, Store.qtd(i)) : 0); });
    $('#expDeck').addEventListener('click', () => baixar(`checklist-${d.id}.csv`, csvLinhas(todas), 'text/csv;charset=utf-8'));
  });

  // ======================= MANUAL =======================
  rota(/^\/manual$/, (main) => {
    main.innerHTML = `<h1>Manual Oficial</h1>
      <p class="muted">Regras organizadas a partir da Bíblia do TCG e do Manual Oficial de Combate. Quando os documentos divergem, as duas versões são apresentadas e a regra fica <b>pendente de validação</b>.</p>
      <div class="chips" style="margin-bottom:14px">${D.regras.map((s) => `<a class="chip" href="#/manual?_keep=1" data-ir="${s.id}">${esc(s.titulo)}</a>`).join('')}<a class="chip" href="#/manual?_keep=1" data-ir="categorias">Tipos de carta</a><a class="chip" href="#/manual?_keep=1" data-ir="raridades">Raridades</a></div>
      ${D.regras.map((s) => `<section class="painel" id="r-${s.id}"><h2>${esc(s.titulo)}</h2>
        ${s.blocos.map((b) => `<div class="citacao"><p>${esc(b.texto)}</p>${fonteTag(b.fonte)}</div>`).join('')}
        ${s.pendente ? `<div class="div-box"><h4>Pendente</h4><p>${esc(s.pendente)}</p></div>` : ''}
        ${s.divergencia ? divBox(D.divergencias_regras[s.divergencia]) : ''}</section>`).join('')}
      <section class="painel" id="r-categorias"><h2>Tipos de carta</h2><div class="rolagem-x"><table class="tabela"><thead><tr><th>Categoria</th><th>Função</th><th>Borda (Bíblia)</th><th>Moldura oficial usada</th></tr></thead><tbody>
        ${D.categorias.map((c) => `<tr><td>${L.categoria(c.id)}</td><td>${esc(c.desc)} ${fonteTag(c.fonte)}</td><td>${esc(c.borda_biblia)}</td><td><img src="assets/molduras/${esc(c.moldura)}.webp" alt="" style="width:34px;vertical-align:middle"> ${esc(c.moldura)}${c.obs_moldura ? `<br><span class="mini">${esc(c.obs_moldura)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="painel" id="r-raridades"><h2>Raridades</h2><div class="rolagem-x"><table class="tabela"><thead><tr><th>Sigla</th><th>Nome (Bíblia)</th><th>Estrelas</th><th>Status</th><th>Cartas</th></tr></thead><tbody>
        ${D.raridades.map((r) => `<tr><td>${esc(r.sigla)}</td><td>${esc(r.nome_biblia)}</td><td>${r.estrelas ? `<img src="assets/ui/estrelas/${r.estrelas}.webp" alt="${r.estrelas} estrelas" style="height:18px">` : '—'}</td><td>${esc(r.status)} ${fonteTag(r.fonte)}</td><td>${r.sigla !== '—' ? `<a href="#/galeria?raridade=${r.id}">${D.cartas.filter((c) => c.raridade === r.id).length}</a>` : '—'}</td></tr>`).join('')}</tbody></table></div>
        <h3>Taxas de distribuição documentadas</h3><ul>${D.taxas.map((t) => `<li>${esc(t.texto)} ${fonteTag(t.fonte)}</li>`).join('')}</ul>
        <p class="mini">Nenhuma outra probabilidade de obtenção está documentada.</p></section>`;
    main.addEventListener('click', (e) => { const a = e.target.closest('[data-ir]'); if (a) { e.preventDefault(); const s = document.getElementById('r-' + a.dataset.ir); s && s.scrollIntoView({ behavior: 'smooth' }); } });
  });
  function divBox(d) {
    if (!d) return '';
    return `<div class="div-box"><h4>Divergência documental: ${esc(d.titulo)}</h4>
      <p><b>A:</b> ${esc(d.a[0])} ${fonteTag(d.a[1])}</p><p><b>B:</b> ${esc(d.b[0])} ${fonteTag(d.b[1])}</p>
      ${d.c ? `<p><b>C:</b> ${esc(d.c[0])} ${fonteTag(d.c[1])}</p>` : ''}${d.versao ? `<p class="mini">${esc(d.versao)}</p>` : ''}<p><span class="chip aviso">${esc(d.status)}</span></p></div>`;
  }

  // ======================= COLEÇÕES =======================
  rota(/^\/colecoes$/, (main) => {
    main.innerHTML = `<h1>Coleções e Expansões</h1><p class="muted">Nenhuma expansão futura é apresentada como lançada: o status segue o que os documentos comprovam.</p>
      <div class="grade g2">${D.colecoes.map((c) => `<div class="painel"><h2>${esc(c.nome)}</h2><p><span class="chip ${/planejado|futuro/i.test(c.status) ? 'aviso' : 'ok'}">${esc(c.status)}</span></p>
        <ul>${c.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>${c.media ? `<p class="mini">Média: ${esc(c.media)}</p>` : ''}${c.obs ? `<p class="mini">${esc(c.obs)}</p>` : ''}${fonteTag(c.fonte)}
        ${(['exp-onsep', 'exp-linhagem', 'ul', 'fase1'].includes(c.id) || D.decks.some((d) => d.avulsa && d.colecao === c.id)) ? `<p><a href="#/galeria?colecao=${c.id}">ver cartas desta coleção</a></p>` : ''}</div>`).join('')}</div>
      <div class="titulo-sec"><h2>Arenas de batalha (tapetes oficiais)</h2></div>
      <p class="muted">Mesmo layout da mesa do jogo online: 3 Personagens na frente, 3 Suportes e o Campo atrás, Deck, Cemitério e as trilhas de PE e Energia. Tamanho de playmat padrão (61 × 35 cm).</p>
      <div class="grade g2">${[['asmerya', 'Asmerya'], ['nokarion', 'Nokarion']].map(([id, nome]) => `<div class="painel"><a href="assets/arenas/tapete-${id}.jpg" target="_blank" rel="noopener"><img src="assets/arenas/tapete-${id}.webp" alt="Tapete oficial ${nome}" loading="lazy" style="width:100%;border-radius:8px;border:1px solid var(--linha)"></a>
        <p><b>Tapete ${nome}</b> · <a href="assets/arenas/tapete-${id}.jpg" download="tapete-${id}-renegado-de-vanires.jpg">⬇ Baixar em alta (3050 × 1750)</a></p></div>`).join('')}</div>`;
  });

  // ======================= COLECIONADOR =======================
  function csvLinhas(lista) {
    const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
    return '﻿' + ['codigo;nome;deck;categoria;raridade;quantidade;favorita'].concat(lista.map((c) => [c.codigo, tituloCarta(c), DB.deck[c.deck].nome, CAT_NOME[c.categoria], c.raridade || '', Store.qtd(c.id), Store.temFav(c.id) ? 'sim' : ''].map(q).join(';'))).join('\n');
  }
  rota(/^\/colecionador$/, (main, _, query) => {
    const render = () => {
      const tot = D.cartas.length, obt = D.cartas.filter((c) => Store.qtd(c.id)).length, fav = D.cartas.filter((c) => Store.temFav(c.id)).length;
      const copias = D.cartas.reduce((s, c) => s + Store.qtd(c.id), 0);
      const porDeck = D.decks.filter((d) => !d.avulsa).map((d) => { const l = D.cartas.filter((c) => c.deck === d.id); const o = l.filter((c) => Store.qtd(c.id)).length; return [d, o, l.length]; });
      const porRar = ['C', 'R', 'SR', 'UR', 'UL', 'U'].map((r) => { const l = D.cartas.filter((c) => c.raridade === r); return [r, l.filter((c) => Store.qtd(c.id)).length, l.length]; }).filter((x) => x[2]);
      main.innerHTML = `<h1>Colecionador</h1><p class="muted">Seu progresso fica salvo neste navegador (sem login e sem servidor). Exporte um backup para não perder a coleção.</p>
        <div class="numeros"><div class="numero"><b>${obt}/${tot}</b><span>cartas obtidas</span></div><div class="numero"><b>${(obt / tot * 100).toFixed(1)}%</b><span>da coleção</span></div><div class="numero"><b>${copias}</b><span>cópias</span></div><div class="numero"><b>${fav}</b><span>favoritas</span></div><div class="numero"><b>${tot - obt}</b><span>faltantes</span></div></div>
        <div class="painel"><div class="c3-ctrl" style="justify-content:flex-start"><button class="btn" id="expJson">Exportar backup (JSON)</button><label class="btn sec">Importar backup<input type="file" id="impJson" accept="application/json,.json" hidden></label><button class="btn sec" id="expCsv">Exportar checklist (CSV)</button><button class="btn sec" id="zerar">Limpar coleção</button></div><p class="mini" id="msg" role="status"></p></div>
        <div class="grade g2"><div class="painel"><h3>Por deck</h3>${porDeck.map(([d, o, n]) => `<p>${L.deck(d.id)} <span class="mini">${o}/${n}</span></p><div class="barra"><i style="width:${(o / n * 100).toFixed(1)}%"></i></div>`).join('')}</div>
        <div class="painel"><h3>Por raridade</h3>${porRar.map(([r, o, n]) => `<p>${L.raridade(r)} <span class="mini">${o}/${n}</span></p><div class="barra"><i style="width:${(o / n * 100).toFixed(1)}%"></i></div>`).join('')}</div></div>
        <div class="painel"><form class="filtros" id="fcol"><label>Coleção<select name="colecao"><option value="">Todas</option><option value="fase1">Fase 1</option><option value="exp-onsep">Expansão Onsep</option><option value="exp-linhagem">Linhagem Real</option><option value="ul">Ultra Lendárias</option>${D.decks.filter((d) => d.avulsa).map((d) => `<option value="${d.colecao}">${esc(d.nome)}</option>`).join('')}</select></label>
          <label>Raridade<select name="raridade"><option value="">Todas</option>${['C', 'R', 'SR', 'UR', 'UL', 'U'].map((r) => `<option>${r}</option>`).join('')}</select></label>
          <label>Deck<select name="deck"><option value="">Todos</option>${D.decks.filter((d) => !d.avulsa).map((d) => `<option value="${d.id}">${esc(d.nome)}</option>`).join('')}</select></label>
          <label>Mostrar<select name="status"><option value="">Todas</option><option value="obtida">Obtidas</option><option value="faltante">Faltantes</option><option value="favorita">Favoritas</option></select></label></form>
          <div class="rolagem-x"><table class="tabela"><thead><tr><th>Código</th><th>Carta</th><th>Raridade</th><th>Quantidade</th><th>Favorita</th></tr></thead><tbody id="tcol"></tbody></table></div></div>`;
      const f = $('#fcol');
      Object.entries(query).forEach(([k, v]) => { const el = f.elements[k]; if (el) el.value = v; });
      const tabela = () => {
        const q = Object.fromEntries(new FormData(f).entries());
        $('#tcol').innerHTML = filtrar(q).map((c) => `<tr><td>${esc(c.codigo)}</td><td>${L.carta(c.id)}</td><td>${esc(c.raridade || '—')}</td>
          <td><input type="number" class="check" style="width:64px" min="0" max="99" value="${Store.qtd(c.id)}" data-q="${c.id}" aria-label="Quantidade de ${esc(c.codigo)}"></td>
          <td><input type="checkbox" class="check" data-f="${c.id}" ${Store.temFav(c.id) ? 'checked' : ''} aria-label="Favoritar ${esc(c.codigo)}"></td></tr>`).join('');
      };
      f.addEventListener('change', tabela); tabela();
      $('#tcol').addEventListener('change', (e) => { if (e.target.dataset.q) Store.setQtd(e.target.dataset.q, +e.target.value); if (e.target.dataset.f) Store.toggleFav(e.target.dataset.f); });
      $('#expJson').addEventListener('click', () => baixar('colecao-confronto-dos-clas.json', Store.exportar(), 'application/json'));
      $('#expCsv').addEventListener('click', () => baixar('checklist-confronto-dos-clas.csv', csvLinhas(DB.cartasOrdenadas), 'text/csv;charset=utf-8'));
      $('#impJson').addEventListener('change', (e) => {
        const file = e.target.files[0]; if (!file) return;
        file.text().then((t) => { const n = Store.importar(t); render(); $('#msg').textContent = `Backup importado: ${n} cartas obtidas.`; }).catch((err) => { $('#msg').textContent = 'Não foi possível importar: ' + err.message; });
      });
      $('#zerar').addEventListener('click', () => { if (confirm('Apagar todo o progresso salvo neste navegador?')) { Store.importar('{"obtidas":{},"favoritas":{}}'); render(); } });
    };
    render();
  });

  // ======================= BUSCA GLOBAL =======================
  function buscar(termo) {
    const t = norm(termo).trim(); if (!t) return [];
    const partes = t.split(/\s+/);
    const ok = (s) => { const n = norm(s); return partes.every((p) => n.includes(p)); };
    const r = [];
    D.cartas.forEach((c) => { if (ok([c.codigo, c.nome, c.subtitulo, c.efeito, c.frase, c.checklist && c.checklist.nome].join(' '))) r.push({ tipo: 'Carta', titulo: `${c.codigo} — ${tituloCarta(c)}`, sub: CAT_NOME[c.categoria] + ' · ' + DB.deck[c.deck].nome, href: '#/carta/' + c.id, img: c.arte.thumb }); });
    D.personagens.forEach((p) => { if (ok(p.nome + ' ' + p.lore.map((l) => l[0]).join(' '))) r.push({ tipo: 'Personagem', titulo: p.nome, sub: p.cartas.length + ' cartas', href: '#/personagem/' + p.id, img: p.imagem }); });
    D.clas.forEach((c) => { if (ok('cla ' + c.nome + ' ' + c.identidade.map((l) => l[0]).join(' '))) r.push({ tipo: 'Clã', titulo: 'Clã ' + c.nome, sub: c.cartas.length + ' cartas', href: '#/cla/' + c.id, img: c.emblema }); });
    D.auras.forEach((a) => { if (ok('aura ' + a.nome + ' ' + a.desc)) r.push({ tipo: 'Aura', titulo: a.nome, sub: a.desc, href: '#/aura/' + a.id }); });
    D.decks.filter((d) => !d.avulsa).forEach((d) => { if (ok('deck ' + d.nome + ' ' + d.estrategia)) r.push({ tipo: 'Deck', titulo: d.nome, sub: d.estilo, href: '#/deck/' + d.id, img: d.caixa.img }); });
    D.regras.forEach((s) => { if (ok(s.titulo + ' ' + s.blocos.map((b) => b.texto).join(' '))) r.push({ tipo: 'Regra', titulo: s.titulo, sub: 'Manual Oficial', href: '#/manual' }); });
    D.colecoes.forEach((c) => { if (ok(c.nome + ' ' + c.itens.join(' '))) r.push({ tipo: 'Coleção', titulo: c.nome, sub: c.status, href: '#/colecoes' }); });
    D.categorias.forEach((c) => { if (ok(c.nome + ' ' + c.desc)) r.push({ tipo: 'Categoria', titulo: c.nome, sub: c.desc, href: '#/galeria?categoria=' + c.id }); });
    return r;
  }
  rota(/^\/busca$/, (main, _, q) => {
    const res = buscar(q.q || '');
    const tipos = [...new Set(res.map((r) => r.tipo))];
    main.innerHTML = `<h1>Pesquisa</h1><p class="muted">${res.length} resultado(s) para “${esc(q.q || '')}”.</p>
      ${tipos.map((t) => `<div class="titulo-sec"><h2>${esc(t)}</h2></div><div class="painel">${res.filter((r) => r.tipo === t).map((r) => `<a class="resultado" href="${r.href}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : ''}<span>${esc(r.titulo)}<small>${esc(r.sub || '')}</small></span></a>`).join('')}</div>`).join('') || '<p class="vazio">Nada encontrado.</p>'}`;
  });
  window.buscarGlobal = buscar;

  // A antiga aba Fontes foi retirada do site público (informações internas). O endereço leva ao início.
  rota(/^\/sobre$/, () => { location.replace('#/'); });
})();
