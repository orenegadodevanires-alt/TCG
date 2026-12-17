/* Guerra do Renegado — interface: campanha, preparação do grupo e tabuleiro hexagonal com o Mestre IA. */
(function () {
  'use strict';
  const GM = window.GuerraMotor, GR = window.GUERRA, U = window.U, DB = window.DB;
  if (!GM || !U) return;
  const { esc, $, $$ } = U;
  const KEY = 'databook-tcg-guerra-v1';
  const ler = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { missoes: {} }; } catch (e) { return { missoes: {} }; } };
  const gravar = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const carta = (id) => DB.carta[id] || {};
  const cena = (id) => (carta(id).arte || {}).cena || (carta(id).arte || {}).thumb || '';
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const heroiDef = (id) => GR.herois.find((h) => h.id === id);
  const regiaoNome = (id) => (GR.regioes.find((r) => r.id === id) || {}).nome || id;

  let setup = { missao: 'c01', lado: 'reino', herois: [], deckId: 'liam', estilo: 'neutro' };
  let S = null, sel = null, modo = null; // modo: {tipo:'carta', inst, alvos:Set}
  const travaGuerra = {
    rota: /^#\/guerra\/jogo/, titulo: 'Abandonar a missão?', sim: 'Abandonar e sair',
    texto: 'Se sair agora, você perde esta missão. Quando voltar, ela começa do zero.',
    abandonar: () => { S = null; }, aoFechar: () => { S = null; },
  };

  // ======================================================================= MENU / CAMPANHA
  U.rota(/^\/guerra$/, (main) => {
    const prog = ler();
    main.innerHTML = `
    <section class="dl-heroi gr-heroi" style="background-image:linear-gradient(90deg,rgba(10,7,4,.93),rgba(10,7,4,.55)),url(assets/guerra/caixa.webp)">
      <div>
        <p class="mini">Expansão oficial da TCG · jogo de tabuleiro</p>
        <h1>Guerra do Renegado</h1>
        <p>RPG tático em mapa hexagonal, ambientado na Segunda Temporada da HQ: a guerra entre a Ordem de Vanires e o Clã Fantasma de Zero. Você comanda um grupo de 3 heróis com um deck oficial da TCG. A IA é o <b>Mestre</b>: narra, sorteia os eventos de cada região, move monstros e bosses e segue o roteiro de cada missão.</p>
        <div class="dl-botoes-grandes"><a class="btn dl-grande" href="#/guerra/campanha">🗺 Campanha</a><a class="btn sec dl-grande" href="#/guerra/regras">📜 Como jogar</a></div>
      </div>
      <img class="gr-mapa-mini" src="assets/guerra/mapa.webp" alt="Mapa Estratégico original da Guerra do Renegado">
    </section>
    <section class="painel"><h2>Missões concluídas</h2><p>${GR.missoes.filter((m) => (prog.missoes[m.id] || {}).vitorias).length} de ${GR.missoes.length}</p></section>`;
  });

  U.rota(/^\/guerra\/campanha$/, (main) => {
    const prog = ler();
    main.innerHTML = `<p class="mini"><a href="#/guerra">← Guerra do Renegado</a></p><h1>Campanha — Arco da Guerra</h1>
      <p>As missões canônicas do Livro de Campanha (Segunda Temporada).</p>
      <div class="gr-missoes">${GR.missoes.map((m) => { const p = prog.missoes[m.id] || {}; return `
        <a class="gr-missao ${p.vitorias ? 'feita' : ''}" href="#/guerra/missao/${m.id}">
          <span class="gr-n">${m.n}</span><div><b>${esc(m.titulo)}</b><p>${esc(m.resumo)}</p>
          <p class="mini">${p.vitorias ? `✔ ${p.vitorias} vitória(s) · melhor: ${p.melhor.rodadas} rodadas (${esc(GR.estilos[p.melhor.estilo].nome)})` : 'Ainda não concluída'}${p.fragmento ? ' · 🜂 Fragmento de Selamento' : ''}</p></div></a>`; }).join('')}</div>`;
  });

  // ======================================================================= PREPARAÇÃO
  U.rota(/^\/guerra\/missao\/(c0\d)$/, (main, [id]) => {
    const M = GR.missoes.find((m) => m.id === id); if (!M) { main.innerHTML = '<p class="vazio">Missão não encontrada.</p>'; return; }
    if (setup.missao !== id) setup = Object.assign(setup, { missao: id, lado: M.lado || 'reino', herois: [] });
    const desenhar = () => {
      const lado = M.escolheLado ? setup.lado : (M.lado || 'reino');
      const permitido = (h) => h.lado === 'ambos' || h.lado === lado;
      setup.herois = setup.herois.filter((x) => permitido(heroiDef(x)));
      const exigeZero = id === 'c03' && lado === 'fantasma';
      const ok = setup.herois.length === 3 && (!exigeZero || setup.herois.includes('zero'));
      main.innerHTML = `
      <p class="mini"><a href="#/guerra/campanha">← Campanha</a></p>
      <h1>Missão ${M.n} — ${esc(M.titulo)}</h1>
      <section class="painel"><p>${esc(M.resumo)}</p>
        <p><b>Objetivo:</b> ${esc(M.objetivo)}</p><p><b>Secundário:</b> ${esc(M.secundaria)}</p><p class="mini">${esc(M.mapa)} · Limite de ${M.limite} rodadas.</p></section>
      ${M.escolheLado ? `<section class="painel"><h2>Lado</h2><div class="dl-opcoes">
        <button type="button" class="dl-opcao" data-lado="reino" aria-pressed="${lado === 'reino'}"><b>Reino de Vanires</b><span>Ordem dos Sicários, Vanberk, Koani, Aron, Liam.${id === 'c03' ? ' Impedir o Ritual.' : ''}</span></button>
        <button type="button" class="dl-opcao" data-lado="fantasma" aria-pressed="${lado === 'fantasma'}"><b>Clã Fantasma de Zero</b><span>Zero, Kael, Sariel, Aryk e renegados.${id === 'c03' ? ' Permitir o Ritual (Zero obrigatório).' : ''}</span></button></div></section>` : ''}
      <section class="painel"><h2>Seu grupo (escolha 3) <small>${setup.herois.length}/3</small></h2>
        <div class="gr-herois">${GR.herois.filter(permitido).map((h) => { const c = DU().cartas[h.carta]; const on = setup.herois.includes(h.id); return `
          <button type="button" class="gr-heroi-op ${on ? 'on' : ''}" data-heroi="${h.id}" aria-pressed="${on}">
            <span class="gr-retrato" style="background-image:url(${esc(thumb(h.carta))})"></span>
            <b>${esc(h.nome)}</b><span>${esc(GR.classes[h.classe].nome)} · P${c.P}/R${c.R} · ${Math.max(10, Math.min(20, 10 + 2 * c.R))} PE</span>
            <small>${esc(GR.classes[h.classe].desc)}</small></button>`; }).join('')}</div>
        ${exigeZero && !setup.herois.includes('zero') ? '<p class="dl-erros">Para permitir o Ritual, Zero precisa estar no grupo.</p>' : ''}</section>
      <section class="painel"><h2>Deck do grupo</h2><p class="mini">O grupo joga com 1 deck oficial da TCG (versão de duelo).</p>
        <div class="dl-decks">${DB.D.decks.filter((d) => !d.avulsa).map((d) => `<button type="button" class="dl-deck" data-deck="${d.id}" aria-pressed="${setup.deckId === d.id}"><img src="${esc(d.caixa.img)}" alt="" loading="lazy"><b>${esc(d.nome)}</b></button>`).join('')}</div></section>
      <section class="painel"><h2>Estilo do Mestre</h2><div class="dl-opcoes">${Object.entries(GR.estilos).map(([k, e]) => `<button type="button" class="dl-opcao" data-estilo="${k}" aria-pressed="${setup.estilo === k}"><b>${esc(e.nome)}</b><span>${esc(e.desc)}</span></button>`).join('')}</div></section>
      <p><button type="button" class="btn dl-grande" id="grComecar" ${ok ? '' : 'disabled'}>⚔ Começar missão</button></p>`;
      $$('[data-lado]', main).forEach((b) => b.addEventListener('click', () => { setup.lado = b.dataset.lado; desenhar(); }));
      $$('[data-heroi]', main).forEach((b) => b.addEventListener('click', () => { const h = b.dataset.heroi; if (setup.herois.includes(h)) setup.herois = setup.herois.filter((x) => x !== h); else if (setup.herois.length < 3) setup.herois.push(h); desenhar(); }));
      $$('[data-deck]', main).forEach((b) => b.addEventListener('click', () => { setup.deckId = b.dataset.deck; desenhar(); }));
      $$('[data-estilo]', main).forEach((b) => b.addEventListener('click', () => { setup.estilo = b.dataset.estilo; desenhar(); }));
      $('#grComecar', main).addEventListener('click', () => {
        S = GM.criar({ missao: id, lado, herois: setup.herois, deckId: setup.deckId, estilo: setup.estilo });
        sel = null; modo = null; location.hash = '#/guerra/jogo';
      });
    };
    desenhar();
  });
  const DU = () => window.DUELO;

  // ======================================================================= REGRAS
  U.rota(/^\/guerra\/regras$/, (main) => {
    main.innerHTML = `<p class="mini"><a href="#/guerra">← Guerra do Renegado</a></p><h1>Como jogar</h1>
    <section class="painel"><h2>Seu turno</h2><ol>
      <li><b>Preparação</b>: o grupo compra 1 carta e cada herói recupera 1 PE.</li>
      <li><b>Movimento</b>: toque num herói; os hexágonos azuis mostram até onde ele anda (3, ou 4 para o Gatuno). Entrar numa região numerada faz o Mestre sortear um evento.</li>
      <li><b>Ação</b>: cada herói faz 1 ação. Pode atacar um inimigo marcado em vermelho, ou usar 1 carta da mão (técnica, item, campo, armadilha ou personagem aliado), pagando o custo com os próprios PE.</li>
      <li><b>Reação</b>: as armadilhas posicionadas disparam sozinhas quando o Mestre ataca.</li>
      <li><b>Final</b>: toque em <b>Encerrar turno</b>. O Mestre narra, invoca reforços, move as tropas e ataca.</li></ol>
      <p>Dano de ataque = P do atacante + D6 − R do alvo (mínimo 1). Os PE são vida e também pagam as cartas.</p></section>
    <section class="painel"><h2>Regras adotadas no jogo digital</h2><table class="tabela"><tbody>${GR.regrasDigitais.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}<br><span class="mini">${esc(r[2])}</span></td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Classes</h2><table class="tabela"><tbody>${Object.values(GR.classes).map((c) => `<tr><th>${esc(c.nome)}</th><td>${esc(c.desc)}</td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Monstros e bosses (Guia do Mestre)</h2><table class="tabela"><thead><tr><th>Criatura</th><th>P</th><th>R</th><th>Efeito</th></tr></thead><tbody>${[...Object.values(GR.monstros), ...Object.values(GR.bosses)].map((m) => `<tr><td>${esc(m.nome)}</td><td>${m.P}</td><td>${m.R}</td><td>${esc(m.efeito)}</td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Eventos por região</h2>${Object.entries(GR.eventos).map(([r, l]) => `<h3>${esc(regiaoNome(r))}</h3><ol>${l.map((e) => `<li>${esc(e.txt)}</li>`).join('')}</ol>`).join('')}</section>`;
  });

  // ======================================================================= TABULEIRO
  const TAM = 30, SQ3 = Math.sqrt(3);
  const px = (h) => [TAM * SQ3 * (h.col + 0.5 * (h.row & 1)) + TAM * SQ3 / 2 + 6, TAM * 1.5 * h.row + TAM + 6];
  const poligono = (x, y) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + TAM * Math.cos(a)).toFixed(1)},${(y + TAM * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const LARG = TAM * SQ3 * (GR.COLUNAS + 0.5) + 12, ALT = TAM * 1.5 * (GR.LINHAS - 1) + TAM * 2 + 12;

  U.rota(/^\/guerra\/jogo$/, (main) => {
    if (!S) { location.hash = '#/guerra/campanha'; return; }
    main.innerHTML = '<div class="gr-mesa" id="grMesa"></div>';
    render();
  });

  function unidadeSVG(u) {
    const h = GM.MAPA.hex[u.k]; const [x, y] = px(h);
    const raio = TAM * (u.tipo === 'boss' ? 0.9 : 0.76);
    const cor = u.lado === 'jogador' ? '#4fa3ff' : u.lado === 'mestre' ? '#ff5a3c' : '#aaa';
    const retrato = u.monstro === 'goraka' ? 'assets/guerra/goraka.webp' : null; // arte da HQ enviada pelo criador
    const img = retrato || (u.carta ? thumb(u.carta) : u.monstro === 'mortharyn' ? thumb('zr-ul02') : '');
    const vb = retrato ? '0 0 360 360' : '70 38 160 160';
    const sp = !img && u.monstro && (window.GUERRA_SPRITES || {})[u.monstro];
    const sele = sel === u.uid;
    const alvo = (modo && modo.alvos && modo.alvos.has(u.uid)) || (sel && podeAtacarAlvo(u));
    const fr = Math.max(0, u.pe / u.peMax);
    const iniciais = u.nome.split(' ').filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('');
    return `<g class="gr-un ${alvo ? 'alvo' : ''} ${sele ? 'sel' : ''}" data-uid="${u.uid}" tabindex="0" role="button" aria-label="${esc(u.nome)}, ${u.pe} de ${u.peMax} PE">
      <title>${esc(u.nome)} — P${GM.P(S, u)} R${GM.R(S, u)} · ${u.pe}/${u.peMax} PE</title>
      ${img ? `<clipPath id="cl${u.uid}"><circle cx="${x}" cy="${y}" r="${raio}"/></clipPath><g clip-path="url(#cl${u.uid})"><svg x="${x - raio}" y="${y - raio}" width="${raio * 2}" height="${raio * 2}" viewBox="${vb}" overflow="hidden"><image href="${esc(img)}" width="${retrato ? 360 : 300}" height="${retrato ? 360 : 450}"/></svg></g>`
        : sp ? `<clipPath id="cl${u.uid}"><circle cx="${x}" cy="${y}" r="${raio}"/></clipPath><circle cx="${x}" cy="${y}" r="${raio}" fill="${esc(u.cor || '#222')}"/><g clip-path="url(#cl${u.uid})"><svg x="${x - raio * 1.15}" y="${y - raio * 1.25}" width="${raio * 2.3}" height="${raio * 2.3}" viewBox="0 0 128 128" overflow="hidden"><image href="${esc(sp.arquivo)}" width="${128 * sp.n}" height="128" style="image-rendering:pixelated"><animate attributeName="x" values="${Array.from({ length: sp.n }, (_, i) => -128 * i).join(';')}" dur="${(sp.n / sp.fps).toFixed(2)}s" calcMode="discrete" repeatCount="indefinite"/></image></svg></g>`
        : `<circle cx="${x}" cy="${y}" r="${raio}" fill="${esc(u.cor || '#333')}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="gr-ini">${esc(iniciais)}</text>`}
      <circle cx="${x}" cy="${y}" r="${raio}" fill="none" stroke="${u.tipo === 'boss' ? '#ffd24a' : cor}" stroke-width="${sele ? 4 : 2.5}"/>
      <rect x="${x - raio}" y="${y + raio - 2}" width="${raio * 2}" height="5" rx="2" fill="#000"/><rect x="${x - raio}" y="${y + raio - 2}" width="${raio * 2 * fr}" height="5" rx="2" fill="${fr > 0.5 ? '#6fd46a' : fr > 0.25 ? '#e8b94a' : '#e0503c'}"/>
      ${u.atordoadoAte >= S.rodada ? `<text x="${x + raio - 4}" y="${y - raio + 8}" class="gr-mk">⛓</text>` : ''}
      ${u.lado === 'jogador' && S.fase === 'jogador' && GM.podeAgir(S, u) && (!u.moveu || !u.agiu) ? `<circle cx="${x - raio + 4}" cy="${y - raio + 4}" r="4" fill="#ffd24a"/>` : ''}
    </g>`;
  }
  function podeAtacarAlvo(u) {
    const s = sel != null && GM.porUid(S, sel); if (!s || modo) return false;
    return u.lado === 'mestre' && GM.podeAgir(S, s) && GM.alvosAtaque(S, s).includes(u);
  }

  function render() {
    const mesa = $('#grMesa'); if (!mesa || !S) return;
    const M = GR.missoes.find((m) => m.id === S.missao);
    const s = sel != null ? GM.porUid(S, sel) : null;
    const alc = s && s.lado === 'jogador' && S.fase === 'jogador' && !modo && s.entrou < S.rodada ? GM.alcancaveis(S, s) : new Map();
    const hexes = Object.entries(GM.MAPA.hex).map(([k, h]) => {
      const rg = GR.regioes.find((r) => r.id === h.regiao); const [x, y] = px(h);
      const cont = S.controle && S.controle[h.regiao];
      return `<polygon points="${poligono(x, y)}" class="gr-hex ${alc.has(k) ? 'mov' : ''}" data-k="${k}" style="fill:${rg.cor}" ${cont ? `data-cont="${cont}"` : ''}><title>${esc(rg.nome)}</title></polygon>`;
    }).join('');
    const rotulos = GR.regioes.map((rg) => { const h = Object.values(GM.MAPA.hex).find((x) => x.regiao === rg.id && x.centro) || Object.values(GM.MAPA.hex).find((x) => x.regiao === rg.id); const [x, y] = px(h); const cont = S.controle && S.controle[rg.id];
      return `<text x="${x}" y="${y - TAM * 0.98}" text-anchor="middle" class="gr-rot ${rg.principal ? 'principal' : ''}">${esc(rg.nome.split(' — ')[0])}${cont ? (cont === 'jogador' ? ' ◆' : ' ◇') : ''}</text>`; }).join('');
    const objetos = S.objetos.map((o) => { const [x, y] = px(GM.MAPA.hex[o.k]); return `<text x="${x}" y="${y + 7}" text-anchor="middle" class="gr-obj" aria-label="${esc(GR.reliquias[o.id].nome)}">📜</text>`; }).join('');
    const unidades = GM.vivos(S).map(unidadeSVG).join('');
    const sf = s ? fichaHTML(s) : '<p class="muted">Toque num herói seu (ponto amarelo = ainda pode agir).</p>';
    mesa.innerHTML = `
      <div class="gr-topo"><b>Missão ${M.n} — ${esc(M.titulo)}</b> <span class="chip">Rodada ${S.rodada}/${M.limite}</span> <span class="chip">${esc(GR.estilos[S.estilo].nome)}</span>
        ${S.fase === 'mestre' ? '<span class="chip aviso">Turno do Mestre…</span>' : ''}</div>
      <div class="gr-corpo">
        <div class="gr-tabuleiro"><svg viewBox="0 0 ${LARG.toFixed(0)} ${ALT.toFixed(0)}" class="gr-svg" role="img" aria-label="Mapa estratégico">${hexes}${rotulos}${objetos}${unidades}</svg></div>
        <aside class="gr-lado">
          <section class="gr-box"><h3>Objetivos</h3><ul class="gr-obj-l">${S.objetivos.map((o) => `<li class="${o.feito ? 'ok' : ''}">${o.feito ? '✔' : '◻'} ${esc(o.txt)}</li>`).join('')}${S.secundarias.map((o) => `<li class="sec ${o.feito ? 'ok' : ''}">${o.feito ? '✔' : '◇'} ${esc(o.txt)}</li>`).join('')}</ul>
            ${S.missao === 'c03' && S.flags.ritual ? `<p class="chip aviso">Ritual do Despertar: ${S.flags.ritual}/3</p>` : ''}${S.flags.selo ? `<p class="chip ouro">Selo do Destino: ${S.flags.selo}/3</p>` : ''}</section>
          <section class="gr-box">${sf}</section>
          <section class="gr-box"><h3>Grupo</h3><p class="mini">Campo: ${S.campo ? esc(GM.nomeCarta(S.campo)) : '—'} · Suporte: ${S.suporte.map((id) => esc(GM.nomeCarta(id))).join(', ') || '—'} · Armadilhas viradas: ${S.armadilhas.length} · Deck: ${S.deck.length}</p>
            <div class="gr-mao">${S.mao.map((c) => `<button type="button" class="gr-carta ${modo && modo.inst === c ? 'sel' : ''}" data-carta="${c.uid}" title="${esc(GM.nomeCarta(c.id))}"><img src="${esc(thumb(c.id))}" alt="${esc(GM.nomeCarta(c.id))}"></button>`).join('') || '<p class="muted">Sem cartas.</p>'}</div></section>
          <div class="gr-cmd">${modo ? '<button type="button" class="btn sec" id="grCancelar">Cancelar</button>' : ''}${S.fase === 'jogador' && !S.fim ? '<button type="button" class="btn" id="grFim">Encerrar turno ⏭</button>' : ''}${S.fim ? '<button type="button" class="btn" id="grRes">Ver resultado</button>' : ''}<button type="button" class="link" id="grSair">Abandonar</button></div>
          <section class="gr-box gr-log"><h3>Narração do Mestre</h3><ol>${S.log.slice(-40).reverse().map((l) => `<li class="${l.tipo}"><small>R${l.r}</small> ${esc(l.txt)}</li>`).join('')}</ol></section>
        </aside>
      </div>`;
    ligar(mesa);
    if (S.fim) registrar();
    if (S.pendente && S.pendente.tipo === 'teleporte' && $('#modal').hidden) pedirTeleporte();
  }

  function fichaHTML(u) {
    const classe = u.classe ? GR.classes[u.classe] : null;
    const buffs = u.buffs.filter((b) => b.n).map((b) => `${b.n > 0 ? '+' : ''}${b.n} ${b.attr}`).join(', ');
    const def = u.monstro ? (GR.monstros[u.monstro] || GR.bosses[u.monstro]) : null;
    return `<h3>${esc(u.nome)}</h3>
      <p class="chips"><span class="chip ${u.lado === 'jogador' ? 'ok' : 'erro'}">${u.lado === 'jogador' ? (u.tipo === 'heroi' ? 'Herói' : 'Aliado') : u.tipo === 'boss' ? 'Boss' : 'Mestre'}</span>${classe ? `<span class="chip ouro">${esc(classe.nome)}</span>` : ''}<span class="chip">P ${GM.P(S, u)}</span><span class="chip">R ${GM.R(S, u)}</span><span class="chip">${u.pe}/${u.peMax} PE</span>${u.tipo === 'heroi' ? `<span class="chip">${u.exp} EXP</span>` : ''}</p>
      ${def ? `<p class="mini">${esc(def.efeito)}</p>` : ''}${classe ? `<p class="mini">${esc(classe.desc)}</p>` : ''}
      ${u.equip.length ? `<p class="mini">Equipado: ${u.equip.map((id) => esc(GM.nomeCarta(id))).join(', ')}</p>` : ''}
      ${u.reliquias.length ? `<p class="mini">Relíquias: ${u.reliquias.map((r) => esc(GR.reliquias[r].nome)).join(', ')}</p>` : ''}
      ${buffs ? `<p class="mini">Efeitos: ${esc(buffs)}</p>` : ''}
      ${u.lado === 'jogador' && S.fase === 'jogador' ? `<p class="mini">${u.entrou >= S.rodada ? 'Acabou de entrar: age no próximo turno.' : `${u.moveu ? 'Já se moveu' : 'Pode mover'} · ${GM.podeAgir(S, u) && !u.agiu ? 'pode agir' : 'já agiu'}`}</p>` : ''}
      <p class="mini">Região: ${esc(regiaoNome(GM.regiaoDe(u.k)))}</p>`;
  }

  function ligar(mesa) {
    $$('.gr-hex', mesa).forEach((p) => p.addEventListener('click', () => clicarHex(p.dataset.k)));
    $$('.gr-un', mesa).forEach((g) => { g.addEventListener('click', (e) => { e.stopPropagation(); clicarUnidade(+g.dataset.uid); }); g.addEventListener('keydown', (e) => { if (e.key === 'Enter') clicarUnidade(+g.dataset.uid); }); });
    $$('[data-carta]', mesa).forEach((b) => b.addEventListener('click', () => clicarCarta(+b.dataset.carta)));
    const on = (id, fn) => { const el = $(id, mesa); el && el.addEventListener('click', fn); };
    on('#grFim', turnoMestre);
    on('#grCancelar', () => { modo = null; render(); });
    on('#grRes', resultado);
    on('#grSair', () => {
      const T = window.TRAVA_PARTIDA;
      if (T && T.ativa === travaGuerra) T.pedirSaida(() => { location.hash = '#/guerra/campanha'; });
      else if (T ? true : confirm('Abandonar a missão?')) { S = null; location.hash = '#/guerra/campanha'; }
    });
    // trava de partida: sair no meio da missão = abandonar (a missão recomeça do zero)
    const T = window.TRAVA_PARTIDA;
    if (T) { if (S && !S.fim) { if (T.ativa !== travaGuerra) T.registrar(travaGuerra); } else T.limpar(travaGuerra); }
  }

  function clicarHex(k) {
    if (!S || S.fase !== 'jogador' || modo) return;
    const s = sel != null && GM.porUid(S, sel);
    if (s && s.lado === 'jogador' && GM.alcancaveis(S, s).has(k)) { GM.mover(S, s.uid, k); aposAcao(); }
  }
  function clicarUnidade(uid) {
    if (!S) return;
    const u = GM.porUid(S, uid); if (!u) return;
    if (modo && modo.alvos.has(uid)) { const m = modo; modo = null; GM.jogarCarta(S, m.heroi, m.inst.uid, uid); aposAcao(); return; }
    const s = sel != null && GM.porUid(S, sel);
    if (s && s.lado === 'jogador' && u.lado === 'mestre' && S.fase === 'jogador' && GM.podeAgir(S, s) && GM.alvosAtaque(S, s).includes(u)) { GM.atacar(S, s.uid, uid); aposAcao(); return; }
    sel = uid; render();
  }
  function clicarCarta(cuid) {
    const inst = S.mao.find((c) => c.uid === cuid); if (!inst) return;
    const s = sel != null && GM.porUid(S, sel);
    const heroi = s && s.tipo === 'heroi' && s.lado === 'jogador' ? s : null;
    const motivo = heroi ? GM.motivoCarta(S, heroi, inst) : 'Selecione primeiro o herói que vai usar a carta.';
    const g = window.DUELO.cartas[inst.id]; const c = carta(inst.id);
    U.abrirModal(`<div class="modal-caixa dl-modal" role="dialog" aria-modal="true" aria-label="${esc(GM.nomeCarta(inst.id))}"><button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <div class="dl-modal-grade"><div id="grViva"></div><div><h2>${esc(GM.nomeCarta(inst.id))}</h2>
      <p class="chips"><span class="chip">${esc(U.CAT_NOME[c.categoria] || '')}</span><span class="chip">Custo ${heroi ? GM.custoCarta(S, heroi, inst.id) : g.custo} PE</span></p>
      <h3>Texto impresso</h3><p>${esc(c.efeito || '—')}</p><h3>No tabuleiro</h3><p>${esc(textoTabuleiro(g))}</p>
      ${motivo ? `<p class="dl-estado erro">${esc(motivo)}</p>` : `<p><button type="button" class="btn dl-grande" id="grUsar">Usar com ${esc(heroi.nome)}</button></p>`}</div></div></div>`);
    const slot = $('#grViva'); if (slot && window.Card3D) slot.append(window.Card3D.criar(c, { largura: 'min(220px, 60vw)' }));
    const b = $('#grUsar'); if (!b) return;
    b.addEventListener('click', () => {
      U.fecharModal();
      const alvos = GM.alvosCarta(S, heroi, inst);
      if (alvos.length > 1 || (alvos.length === 1 && alvos[0] !== heroi)) { modo = { inst, heroi: heroi.uid, alvos: new Set(alvos.map((x) => x.uid)) }; render(); return; }
      GM.jogarCarta(S, heroi.uid, inst.uid, alvos[0] ? alvos[0].uid : null); aposAcao();
    });
  }
  function textoTabuleiro(g) {
    const t = { unidade: 'Entra como aliado ao lado do herói (máx. 2 aliados).', equipamento: 'Equipa um herói (bônus permanente enquanto viver).', campo: 'Campo ativo para todo o grupo.', suporte: 'Bônus contínuo para o grupo.', armadilha: 'Fica virada; dispara sozinha quando o Mestre ataca.' }[g.tipo];
    return (t ? t + ' ' : '') + g.regra + (g.tipo === 'tecnica' ? ' (alcance 3 hexágonos; dano em dobro no tabuleiro).' : '');
  }
  function pedirTeleporte() {
    const p = S.pendente;
    U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Portal Onsep"><h2>Portal Antigo Onsep</h2><p>Mover-se instantaneamente para outra região por ${p.custo} PE?</p>
      <div class="dl-opcoes">${p.opcoes.map((r) => `<button type="button" class="dl-opcao" data-reg="${r}"><b>${esc(regiaoNome(r))}</b></button>`).join('')}</div><p><button type="button" class="btn sec" id="grNao">Ficar aqui</button></p></div>`, () => { if (S.pendente) { GM.resolverPendente(S, null); render(); } });
    $$('[data-reg]').forEach((b) => b.addEventListener('click', () => { GM.resolverPendente(S, b.dataset.reg); U.fecharModal(); aposAcao(); }));
    $('#grNao').addEventListener('click', () => U.fecharModal());
  }
  function aposAcao() { render(); if (S.fim) setTimeout(resultado, 600); }

  async function turnoMestre() {
    if (!S || S.fase !== 'jogador') return;
    sel = null; modo = null;
    const antes = S.log.length;
    GM.encerrarTurno(S);
    // revela a narração do Mestre aos poucos
    const novos = S.log.slice(antes);
    const mesa = $('#grMesa');
    render();
    const lista = mesa && $('.gr-log ol', mesa);
    if (lista) { [...lista.children].slice(0, novos.length).forEach((li) => { li.style.opacity = 0; }); for (const li of [...lista.children].slice(0, novos.length).reverse()) { await sleep(160); li.style.opacity = 1; } }
    if (S.fim) setTimeout(resultado, 500);
  }

  function registrar() { // grava o progresso assim que a missão termina (mesmo sem abrir o resultado)
    if (!S || !S.fim || S._registrado) return;
    S._registrado = true;
    const prog = ler(); const p = prog.missoes[S.missao] = prog.missoes[S.missao] || { vitorias: 0, derrotas: 0 };
    if (S.fim.venceu) { p.vitorias++; if (!p.melhor || S.fim.rodada < p.melhor.rodadas) p.melhor = { rodadas: S.fim.rodada, estilo: S.estilo }; if (S.secundarias.some((x) => x.id === 'rapido' && x.feito)) p.fragmento = true; } else p.derrotas++;
    gravar(prog);
  }
  function resultado() {
    if (!S || !S.fim) return;
    registrar();
    U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Fim da missão"><button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>${S.fim.venceu ? '🏆 Vitória' : 'Derrota'}</h2><p>${esc(S.fim.motivo)}</p><p>Rodadas: ${S.fim.rodada}</p>
      <ul>${S.objetivos.concat(S.secundarias).map((o) => `<li>${o.feito ? '✔' : '✖'} ${esc(o.txt)}</li>`).join('')}</ul>
      <p class="dl-acoes"><a class="btn" href="#/guerra/missao/${S.missao}">Jogar de novo</a><a class="btn sec" href="#/guerra/campanha">Campanha</a></p></div>`);
  }

  window.GuerraUI = { get estado() { return S; }, set estado(v) { S = v; }, render, turnoMestre, setup: () => setup };
})();
