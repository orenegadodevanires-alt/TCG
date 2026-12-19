/* Guerra do Renegado — interface: lobby, campanha em 3 tabuleiros (Vanires → Val'Zaruun → Reino das Trevas),
   preparação do grupo e o tabuleiro vivo: mapa pintado, bonecos de corpo inteiro andando e lutando sobre os hexágonos,
   efeitos (golpes, projéteis, dano, morte, portais), partículas do clima e o Mestre IA. */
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
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const heroiDef = (id) => GR.herois.find((h) => h.id === id);
  const TABS = () => GR.tabuleiros || {};
  const ORDEM = ['vanires', 'valzaruun', 'inferno'];
  const regiaoNome = (id) => { for (const t of Object.values(TABS())) { const r = t.regioes.find((x) => x.id === id); if (r) return r.nome; } return id; };
  const tabDe = (M) => M.tabuleiro || GR.tabuleiroInicial || 'vanires';
  // um tabuleiro abre quando o grupo vence qualquer missão do tabuleiro anterior
  function liberado(tabId, prog) {
    const i = ORDEM.indexOf(tabId); if (i <= 0) return true;
    const ant = ORDEM[i - 1];
    return GR.missoes.some((m) => tabDe(m) === ant && (prog.missoes[m.id] || {}).vitorias);
  }

  let setup = { missao: 'c01', lado: 'reino', herois: [], deckId: 'liam', estilo: 'neutro' };
  let S = null, sel = null, modo = null; // modo: {inst, heroi, alvos:Set}
  const travaGuerra = {
    rota: /^#\/guerra\/jogo/, titulo: 'Abandonar a missão?', sim: 'Abandonar e sair',
    texto: 'Se sair agora, você perde esta missão. Quando voltar, ela começa do zero.',
    abandonar: () => { S = null; }, aoFechar: () => { S = null; },
  };

  // ======================================================================= LOBBY
  U.rota(/^\/guerra$/, (main) => {
    const prog = ler();
    const feitas = GR.missoes.filter((m) => (prog.missoes[m.id] || {}).vitorias).length;
    main.innerHTML = `
    <section class="gr-capa" style="background-image:url(assets/guerra/capa.webp)">
      <div class="gr-capa-txt">
        <p class="gr-capa-sobre">Expansão oficial da TCG · RPG tático de tabuleiro</p>
        <h1 class="gr-logo">Guerra <small>do</small> Renegado</h1>
        <p class="gr-capa-frase">Monte seu grupo de 3 heróis, use as cartas do seu deck e atravesse Vanires, Val'Zaruun e o Reino das Trevas. O Mestre move os monstros, sorteia os eventos e não perdoa.</p>
        <div class="dl-botoes-grandes"><a class="btn dl-grande gr-jogar" href="#/guerra/campanha">⚔ Jogar campanha</a><a class="btn sec dl-grande" href="#/guerra/regras">📜 Como jogar</a></div>
        <p class="gr-capa-prog">Missões concluídas: <b>${feitas}</b> de ${GR.missoes.length}</p>
      </div>
    </section>
    <section class="gr-online" id="grOnline"></section>
    <h2 class="gr-sec-tit">Os três tabuleiros</h2>
    <div class="gr-tabs">${ORDEM.filter((id) => TABS()[id]).map((id, i) => { const T = TABS()[id]; const ok = liberado(id, prog); const ms = GR.missoes.filter((m) => tabDe(m) === id); return `
      <a class="gr-tab ${ok ? '' : 'trancado'}" href="#/guerra/campanha">
        <span class="gr-tab-img" style="background-image:url(${esc(T.arte.replace('.webp', '-mini.webp'))})"></span>
        <span class="gr-tab-n">${['I', 'II', 'III'][i]}</span>
        <b>${esc(T.nome)}</b><small>${esc(T.sub.replace(/^Tabuleiro [IV]+ ?·? ?/, '') || T.sub)}</small>
        <span class="gr-tab-st">${ok ? `${ms.filter((m) => (prog.missoes[m.id] || {}).vitorias).length}/${ms.length} missões` : '🔒 Vença uma missão do tabuleiro anterior'}</span>
      </a>`; }).join('')}</div>`;
    if (window.GuerraOnline) window.GuerraOnline.lobby($('#grOnline', main));
  });

  // ======================================================================= CAMPANHA
  U.rota(/^\/guerra\/campanha$/, (main) => {
    const prog = ler();
    main.innerHTML = `<p class="mini"><a href="#/guerra">← Guerra do Renegado</a></p><h1>Campanha</h1>
      <p>Cada tabuleiro leva a um destino. Vença uma missão de um tabuleiro para abrir o próximo.</p>
      ${ORDEM.filter((id) => TABS()[id]).map((id, i) => { const T = TABS()[id]; const ok = liberado(id, prog); return `
      <section class="gr-camp ${ok ? '' : 'trancado'}" id="tab-${id}">
        <div class="gr-camp-topo" style="background-image:linear-gradient(90deg,rgba(8,5,3,.92),rgba(8,5,3,.35)),url(${esc(T.arte.replace('.webp', '-mini.webp'))})">
          <span class="gr-tab-n">${['I', 'II', 'III'][i]}</span><div><h2>${esc(T.nome)}</h2><p>${esc(T.sub)}</p></div></div>
        ${ok ? '' : '<p class="gr-tranca">🔒 Vença uma missão do tabuleiro anterior para viajar até aqui.</p>'}
        <div class="gr-missoes">${GR.missoes.filter((m) => tabDe(m) === id).map((m) => { const p = prog.missoes[m.id] || {}; return `
          <a class="gr-missao ${p.vitorias ? 'feita' : ''}" href="${ok ? '#/guerra/missao/' + m.id : '#/guerra/campanha'}">
            <span class="gr-n">${m.n}</span><div><b>${esc(m.titulo)}</b><p>${esc(m.resumo)}</p>
            <p class="mini">${p.vitorias ? `✔ ${p.vitorias} vitória(s) · melhor: ${p.melhor.rodadas} rodadas (${esc(GR.estilos[p.melhor.estilo].nome)})` : 'Ainda não concluída'}${p.fragmento ? ' · 🜂 Fragmento de Selamento' : ''}</p></div></a>`; }).join('')}</div>
      </section>`; }).join('')}`;
  });

  // ======================================================================= PREPARAÇÃO
  U.rota(/^\/guerra\/missao\/(c\d\d)$/, (main, [id]) => {
    const M = GR.missoes.find((m) => m.id === id); if (!M) { main.innerHTML = '<p class="vazio">Missão não encontrada.</p>'; return; }
    if (!liberado(tabDe(M), ler())) { location.hash = '#/guerra/campanha'; return; }
    if (setup.missao !== id) setup = Object.assign(setup, { missao: id, lado: M.lado || 'reino', herois: [] });
    const T = TABS()[tabDe(M)] || {};
    const desenhar = () => {
      const lado = M.escolheLado ? setup.lado : (M.lado || 'reino');
      const permitido = (h) => h.lado === 'ambos' || h.lado === lado;
      setup.herois = setup.herois.filter((x) => permitido(heroiDef(x)));
      const exigeZero = id === 'c03' && lado === 'fantasma';
      const ok = setup.herois.length === 3 && (!exigeZero || setup.herois.includes('zero'));
      main.innerHTML = `
      <p class="mini"><a href="#/guerra/campanha">← Campanha</a></p>
      <section class="gr-camp-topo gr-prep-topo" style="background-image:linear-gradient(90deg,rgba(8,5,3,.94),rgba(8,5,3,.45)),url(${esc(T.arte || '')})">
        <div><p class="mini">${esc(T.nome || '')} · Missão ${M.n}</p><h1>${esc(M.titulo)}</h1><p>${esc(M.resumo)}</p></div></section>
      <section class="painel"><p><b>Objetivo:</b> ${esc(M.objetivo)}</p><p><b>Secundário:</b> ${esc(M.secundaria)}</p><p class="mini">${esc(M.mapa)} · Limite de ${M.limite} rodadas.</p></section>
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
        S.fx = [];
        sel = null; modo = null; atores.clear(); location.hash = '#/guerra/jogo';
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
      <li><b>Movimento</b>: toque num herói; os hexágonos que brilham mostram até onde ele anda (3, ou 4 para o Gatuno). Entrar numa região faz o Mestre sortear um evento.</li>
      <li><b>Ação</b>: cada herói faz 1 ação. Pode atacar um inimigo com anel vermelho, ou usar 1 carta da mão (técnica, item, campo, armadilha ou personagem aliado), pagando o custo com os próprios PE.</li>
      <li><b>Reação</b>: as armadilhas posicionadas disparam sozinhas quando o Mestre ataca.</li>
      <li><b>Final</b>: toque em <b>Encerrar turno</b>. O Mestre narra, invoca reforços, move as tropas e ataca.</li></ol>
      <p>Dano de ataque = P do atacante + D6 − R do alvo (mínimo 1). Os PE são vida e também pagam as cartas.</p></section>
    <section class="painel"><h2>Os três tabuleiros</h2><ol>${ORDEM.filter((id) => TABS()[id]).map((id) => { const T = TABS()[id]; return `<li><b>${esc(T.nome)}</b> — ${esc(T.sub)}. Regiões: ${T.regioes.map((r) => esc(r.nome)).join(', ')}.</li>`; }).join('')}</ol>
      <p class="mini">Vença uma missão de um tabuleiro para abrir o próximo.</p></section>
    <section class="painel"><h2>Regras adotadas no jogo digital</h2><table class="tabela"><tbody>${GR.regrasDigitais.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}<br><span class="mini">${esc(r[2])}</span></td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Classes</h2><table class="tabela"><tbody>${Object.values(GR.classes).map((c) => `<tr><th>${esc(c.nome)}</th><td>${esc(c.desc)}</td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Monstros e bosses</h2><table class="tabela"><thead><tr><th>Criatura</th><th>P</th><th>R</th><th>Efeito</th></tr></thead><tbody>${[...Object.values(GR.monstros), ...Object.values(GR.bosses)].map((m) => `<tr><td>${esc(m.nome)}</td><td>${m.P}</td><td>${m.R}</td><td>${esc(m.efeito)}</td></tr>`).join('')}</tbody></table></section>
    <section class="painel"><h2>Eventos por região</h2>${Object.entries(GR.eventos).map(([r, l]) => `<h3>${esc(regiaoNome(r))}</h3><ol>${l.map((e) => `<li>${esc(e.txt)}</li>`).join('')}</ol>`).join('')}</section>`;
  });

  // ======================================================================= TABULEIRO VIVO
  // geometria: o motor dá o centro de cada hexágono em fração da arte (h.x, h.y); o SVG usa "unidades de lado".
  const cantos = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const ARESTA = { '1,0': [0, 1], '0,1': [1, 2], '-1,1': [2, 3], '-1,0': [3, 4], '0,-1': [4, 5], '1,-1': [5, 0] };
  let fronteirasCache = { id: null, d: '' };
  function fronteiras() {
    const MP = GM.MAPA; if (fronteirasCache.id === MP.id) return fronteirasCache.d;
    let d = '';
    Object.values(MP.hex).forEach((h) => {
      const cs = cantos(h.x * MP.larg, h.y * MP.alt, 1);
      Object.entries(ARESTA).forEach(([dir, [a, b]]) => {
        const [dq, dr] = dir.split(',').map(Number); const n = MP.hex[(h.q + dq) + ',' + (h.r + dr)];
        if (n && n.regiao !== h.regiao && h.regiao < n.regiao) d += `M${cs[a][0].toFixed(2)} ${cs[a][1].toFixed(2)}L${cs[b][0].toFixed(2)} ${cs[b][1].toFixed(2)}`;
      });
    });
    fronteirasCache = { id: MP.id, d }; return d;
  }
  const posHex = (k) => { const h = GM.MAPA.hex[k]; return h ? [h.x * 100, h.y * 100] : [50, 50]; };

  // ---- sprites dos bonecos
  const holo = (id) => (window.TCG_HOLO || {})[id];
  function folhaDe(u) {
    const id = u.carta || (u.monstro === 'mortharyn' ? 'zr-ul02' : null);
    const h = id && holo(id);
    if (h) return { arq: h.arquivo, cols: h.n, rows: 1, ar: h.fw / h.fh, alt: 1, anims: { idle: { linha: 0, n: h.n, fps: h.fps }, atk: { linha: 0, n: h.n, fps: h.fps * 2.5 }, hurt: { linha: 0, n: h.n, fps: h.fps * 3 }, die: { linha: 0, n: h.n, fps: h.fps } }, holo: true };
    const m = u.monstro && (window.GUERRA_SPRITES2 || {})[u.monstro];
    if (m) return { arq: m.arquivo, cols: m.colunas, rows: 4, ar: 1, alt: 1.7, anims: m.anims };
    const p = u.monstro && (window.GUERRA_SPRITES || {})[u.monstro];
    if (p) return { arq: p.arquivo, cols: p.n, rows: 1, ar: 1, alt: 1.1, anims: { idle: { linha: 0, n: p.n, fps: p.fps }, atk: { linha: 0, n: p.n, fps: p.fps * 2 }, hurt: { linha: 0, n: p.n, fps: p.fps * 2 }, die: { linha: 0, n: p.n, fps: p.fps } } };
    return null;
  }
  const atores = new Map(); // uid -> {el, spr, folha, anim, t0, k, uid}
  let raf = 0;
  function tique(t) {
    raf = 0;
    if (!document.getElementById('grMapa')) { atores.clear(); return; }
    atores.forEach((a) => {
      if (!a.folha || !a.spr) return;
      const an = a.folha.anims[a.anim] || a.folha.anims.idle;
      let f = Math.floor(((t - a.t0) / 1000) * an.fps);
      if (a.umaVez) { if (f >= an.n) { f = an.n - 1; if (a.fimAnim) { const cb = a.fimAnim; a.fimAnim = null; cb(); } } } else f %= an.n;
      const x = a.folha.cols > 1 ? (f / (a.folha.cols - 1)) * 100 : 0;
      const y = a.folha.rows > 1 ? (an.linha / (a.folha.rows - 1)) * 100 : 0;
      const bp = `${x}% ${y}%`;
      if (a.bp !== bp) { a.spr.style.backgroundPosition = bp; a.bp = bp; }
    });
    raf = requestAnimationFrame(tique);
  }
  const ligarTique = () => { if (!raf) raf = requestAnimationFrame(tique); };
  function animar(a, nome, umaVez) {
    return new Promise((res) => {
      if (!a || !a.folha) { res(); return; }
      a.anim = a.folha.anims[nome] ? nome : 'idle'; a.t0 = performance.now(); a.umaVez = !!umaVez;
      if (umaVez) a.fimAnim = () => { res(); }; else res();
    });
  }
  function corUn(u) { return u.lado === 'jogador' ? 'aliado' : u.lado === 'mestre' ? 'inimigo' : 'neutro'; }
  function criarAtor(u, camada) {
    const folha = folhaDe(u);
    const el = document.createElement('div');
    const boss = u.tipo === 'boss' || u.tipo === 'campeao';
    el.className = `gr-ator ${corUn(u)} t-${u.tipo}${boss ? ' grande' : ''}`;
    el.dataset.uid = u.uid;
    el.style.setProperty('--alt', ((folha ? folha.alt : 1) * (boss ? 1.35 : 1) * (u.tipo === 'estrutura' ? 0.9 : 1)).toFixed(2));
    el.innerHTML = `<span class="gr-sombra"></span><span class="gr-anel"></span>
      <span class="gr-boneco">${folha ? `<span class="gr-spr" style="background-image:url(${esc(folha.arq)});background-size:${folha.cols * 100}% ${folha.rows * 100}%;aspect-ratio:${folha.ar.toFixed(3)}"></span>`
        : `<img class="gr-carta-pe" src="${esc(u.carta ? thumb(u.carta) : 'assets/ui/verso.webp')}" alt="">`}</span>
      <span class="gr-hp"><i></i></span><span class="gr-nome">${esc(u.nome.split(' — ')[0].split(',')[0])}</span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); clicarUnidade(u.uid); });
    camada.appendChild(el);
    const a = { el, spr: el.querySelector('.gr-spr'), folha, anim: 'idle', t0: performance.now() - Math.random() * 2000, uid: u.uid, k: null };
    atores.set(u.uid, a);
    return a;
  }
  function posicionar(a, k, semTransicao) {
    const [x, y] = posHex(k); a.k = k;
    if (semTransicao) { a.el.style.transition = 'none'; a.el.style.left = x + '%'; a.el.style.top = y + '%'; void a.el.offsetWidth; a.el.style.transition = ''; }
    else { a.el.style.left = x + '%'; a.el.style.top = y + '%'; }
    a.el.style.zIndex = String(10 + Math.round(y * 10));
  }
  function olhar(a, deK, paraK) {
    const [x1] = posHex(deK), [x2] = posHex(paraK);
    if (Math.abs(x2 - x1) < 0.3) return;
    a.el.classList.toggle('vira', x2 < x1);
  }
  // ---- partida online: quem sou eu nesta mesa (0 = anfitrião, 1 = convidado) e o que posso comandar
  const OL = () => (S && S.online && window.GuerraOnline && window.GuerraOnline.ativo()) ? window.GuerraOnline : null;
  const euQuem = () => (OL() ? OL().quem() : 0);
  const souMestre = () => !!OL() && GM.papel(S, euQuem()).mestre;
  const souHerois = () => !OL() || GM.papel(S, euQuem()).herois;
  const meuU = (u) => !!u && u.lado === 'jogador' && (!OL() || u.dono === euQuem());
  function estadoAtor(a, u) {
    if (!u) return;
    const fr = Math.max(0, u.pe / u.peMax);
    const hp = a.el.querySelector('.gr-hp i'); if (hp) { hp.style.width = (fr * 100) + '%'; hp.className = fr > 0.5 ? 'ok' : fr > 0.25 ? 'meio' : 'baixo'; }
    const s = sel != null && GM.porUid(S, sel);
    a.el.classList.toggle('sel', sel === u.uid);
    const alvoMestre = souMestre() && s && s.lado === 'mestre' && GM.alvosMestre(S, s).includes(u);
    a.el.classList.toggle('alvo', !!((modo && modo.alvos.has(u.uid)) || alvoMestre || (s && !modo && meuU(s) && u.lado === 'mestre' && S.fase === 'jogador' && GM.podeAgir(S, s) && GM.alvosAtaque(S, s).includes(u))));
    a.el.classList.toggle('amigo', !!OL() && S.online.modo === 'coop' && u.lado === 'jogador' && u.dono !== euQuem());
    a.el.classList.toggle('pronto', (meuU(u) && S.fase === 'jogador' && u.entrou < S.rodada && GM.podeAgir(S, u) && (!u.moveu || !u.agiu))
      || (souMestre() && u.lado === 'mestre' && GM.podeAgirMestre(S, u) && !u.agiu));
    a.el.classList.toggle('dorme', !!u.flags.dormente);
    a.el.classList.toggle('preso', u.atordoadoAte >= S.rodada);
  }
  // deixa a camada de bonecos igual ao estado do motor (usado depois das animações ou ao abrir a tela)
  function sincronizar() {
    const camada = $('#grAtores'); if (!camada) return;
    const vivosU = GM.vivos(S); const ids = new Set(vivosU.map((u) => u.uid));
    atores.forEach((a, uid) => { if (!ids.has(uid)) { a.el.remove(); atores.delete(uid); } });
    vivosU.forEach((u) => {
      let a = atores.get(u.uid);
      if (!a || !a.el.isConnected) { if (a) atores.delete(u.uid); a = criarAtor(u, camada); posicionar(a, u.k, true); if (u.lado !== 'jogador') a.el.classList.add('vira'); }
      else if (a.k !== u.k) { const longe = GM.dist(GM.deChave(a.k), GM.deChave(u.k)) > 4; if (longe) piscar(a.k); posicionar(a, u.k, longe); }
      estadoAtor(a, u);
    });
    ligarTique();
  }

  // ---- efeitos
  let rapido = false;
  const espera = (ms) => (rapido ? Promise.resolve() : sleep(ms));
  function camadaFx() { return $('#grFx'); }
  function flutuar(k, txt, cls) {
    const c = camadaFx(); if (!c) return;
    const [x, y] = posHex(k); const d = document.createElement('div');
    d.className = 'gr-flut ' + (cls || ''); d.textContent = txt; d.style.left = x + '%'; d.style.top = y + '%';
    c.appendChild(d); setTimeout(() => d.remove(), 1400);
  }
  function explosao(k, cls) {
    const c = camadaFx(); if (!c) return;
    const [x, y] = posHex(k); const d = document.createElement('div');
    d.className = 'gr-boom ' + (cls || ''); d.style.left = x + '%'; d.style.top = y + '%';
    c.appendChild(d); setTimeout(() => d.remove(), 900);
  }
  function piscar(k) { explosao(k, 'portal'); }
  function projetil(deK, paraK, cls) {
    return new Promise((res) => {
      const c = camadaFx(); if (!c || rapido) { res(); return; }
      const [x1, y1] = posHex(deK), [x2, y2] = posHex(paraK); const d = document.createElement('div');
      d.className = 'gr-proj ' + (cls || ''); d.style.left = x1 + '%'; d.style.top = y1 + '%';
      c.appendChild(d); void d.offsetWidth;
      d.style.transition = 'left .32s ease-in, top .32s ease-in'; d.style.left = x2 + '%'; d.style.top = y2 + '%';
      setTimeout(() => { d.remove(); res(); }, 330);
    });
  }
  function tremer(forte) { const m = $('#grMapa'); if (!m || rapido) return; m.classList.remove('treme', 'treme2'); void m.offsetWidth; m.classList.add(forte ? 'treme2' : 'treme'); }
  function dado(k, n, critico) {
    const c = camadaFx(); if (!c) return;
    const [x, y] = posHex(k); const d = document.createElement('div');
    d.className = 'gr-dado' + (critico ? ' crit' : ''); d.innerHTML = `<b>${n}</b>${critico ? '<small>CRÍTICO!</small>' : ''}`;
    d.style.left = x + '%'; d.style.top = y + '%'; c.appendChild(d); setTimeout(() => d.remove(), 1100);
  }
  function faixa(txt, sub, cls) {
    const m = $('#grPalco'); if (!m) return;
    const d = document.createElement('div'); d.className = 'gr-faixa ' + (cls || '');
    d.innerHTML = `<b>${esc(txt)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    m.appendChild(d); setTimeout(() => d.remove(), 1900);
  }
  let animando = false;
  async function tocarFx() {
    if (!S || !S.fx) { sincronizar(); return; }
    const fila = S.fx.splice(0);
    animando = true; $('#grMapa') && $('#grMapa').classList.add('animando');
    const camada = $('#grAtores');
    const unid = (uid) => S.unidades.find((x) => x.uid === uid);
    try {
      for (const e of fila) {
        if (!camada || !camada.isConnected) break;
        if (e.t === 'surge') {
          const u = unid(e.uid); if (!u || atores.has(e.uid)) continue;
          const a = criarAtor(u, camada); posicionar(a, e.k, true); if (u.lado !== 'jogador') a.el.classList.add('vira');
          estadoAtor(a, u);
          if (S.rodada > 1 || u.lado !== 'jogador') { explosao(e.k, 'portal'); a.el.classList.add('surgindo'); setTimeout(() => a.el.classList.remove('surgindo'), 700); await espera(260); }
        } else if (e.t === 'move') {
          const a = atores.get(e.uid); if (!a) continue;
          olhar(a, e.de, e.para);
          const passos = Math.max(1, GM.dist(GM.deChave(e.de), GM.deChave(e.para)));
          const dur = Math.min(900, 170 * passos);
          a.el.style.setProperty('--anda', dur + 'ms'); a.el.classList.add('andando'); animar(a, 'idle');
          posicionar(a, e.para);
          await espera(dur);
          a.el.classList.remove('andando');
        } else if (e.t === 'ataque') {
          const a = atores.get(e.de), b = atores.get(e.para); if (!a || !b) continue;
          olhar(a, a.k, b.k);
          const ua = unid(e.de);
          dado(a.k, e.d6, e.critico || e.d6 === 6);
          animar(a, 'atk', true);
          if (e.alcance > 1) await projetil(a.k, b.k, ua && ua.lado === 'jogador' ? 'luz' : 'trevas');
          else {
            const [x1, y1] = posHex(a.k), [x2, y2] = posHex(b.k);
            a.el.style.setProperty('--dx', ((x2 - x1) * 0.45) + '%'); a.el.style.setProperty('--dy', ((y2 - y1) * 0.45) + '%');
            a.el.classList.remove('golpe'); void a.el.offsetWidth; a.el.classList.add('golpe');
            await espera(170);
          }
          explosao(b.k, 'corte' + ((e.critico || e.d6 === 6) ? ' crit' : ''));
          if (e.critico || e.d6 === 6 || (ua && ua.tipo === 'boss')) tremer(ua && ua.tipo === 'boss');
          await espera(150);
          animar(a, 'idle');
        } else if (e.t === 'dano') {
          const a = atores.get(e.uid); const u = unid(e.uid);
          if (!a) { continue; }
          a.el.classList.remove('ferido'); void a.el.offsetWidth; a.el.classList.add('ferido');
          animar(a, 'hurt', true).then(() => { if (a.anim === 'hurt') animar(a, 'idle'); });
          flutuar(a.k, '-' + e.n, u && u.lado === 'jogador' ? 'sofre' : 'causa');
          if (u) { const fr = Math.max(0, e.pe / u.peMax); const hp = a.el.querySelector('.gr-hp i'); if (hp) { hp.style.width = (fr * 100) + '%'; hp.className = fr > 0.5 ? 'ok' : fr > 0.25 ? 'meio' : 'baixo'; } }
          await espera(140);
        } else if (e.t === 'morte') {
          const a = atores.get(e.uid); if (!a) continue;
          a.el.classList.add('morrendo');
          explosao(a.k, 'morte');
          await Promise.race([animar(a, 'die', true), sleep(900)]);
          await espera(120);
          a.el.remove(); atores.delete(e.uid);
        }
      }
    } finally {
      animando = false; $('#grMapa') && $('#grMapa').classList.remove('animando');
      sincronizar();
    }
  }

  // ---- partículas do clima (canvas leve; pausa sozinho fora da tela)
  let clima = null;
  function iniciarClima(cv, tipo) {
    if (clima) clima.parar();
    const ctx = cv.getContext('2d'); let vivo = true, id = 0;
    const modoG = (document.documentElement.dataset.grafico || localStorage.getItem('databook-grafico') || 'alto');
    const N = modoG === 'basico' ? 0 : modoG === 'medio' ? 30 : modoG === 'ultra' ? 110 : 60;
    const P = [];
    const novo = (inicio) => {
      const p = { x: Math.random(), y: inicio ? Math.random() : 1.05, v: 0.0006 + Math.random() * 0.0014, r: 0.6 + Math.random() * 2.2, f: Math.random() * 6.28, a: 0.3 + Math.random() * 0.7 };
      if (tipo === 'estrelas') { p.y = Math.random(); p.v = (Math.random() - 0.5) * 0.0004; }
      return p;
    };
    for (let i = 0; i < N; i++) P.push(novo(true));
    function passo() {
      if (!vivo) return;
      if (!cv.isConnected) { vivo = false; return; }
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      ctx.clearRect(0, 0, w, h);
      if (!document.hidden) P.forEach((p, i) => {
        p.f += 0.03;
        if (tipo === 'estrelas') { p.x += Math.sin(p.f) * 0.0003; p.y += p.v; }
        else { p.y -= p.v; p.x += Math.sin(p.f) * 0.0007; }
        if (p.y < -0.05 || p.y > 1.05 || p.x < -0.05 || p.x > 1.05) P[i] = novo(tipo === 'estrelas');
        const al = tipo === 'estrelas' ? p.a * (0.5 + 0.5 * Math.sin(p.f * 2)) : p.a * Math.min(1, (1.05 - p.y) * 3);
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, 6.283);
        ctx.fillStyle = tipo === 'estrelas' ? `rgba(200,220,255,${al})` : tipo === 'cinzas' ? (i % 3 ? `rgba(255,90,40,${al})` : `rgba(170,160,160,${al * 0.7})`) : `rgba(255,170,70,${al})`;
        ctx.shadowBlur = 6; ctx.shadowColor = tipo === 'estrelas' ? '#9cc4ff' : '#ff7a2a';
        ctx.fill();
      });
      id = requestAnimationFrame(passo);
    }
    if (N) id = requestAnimationFrame(passo);
    clima = { parar() { vivo = false; cancelAnimationFrame(id); } };
  }

  // ---- montagem da mesa
  let zoom = 1;
  U.rota(/^\/guerra\/jogo$/, (main) => {
    if (!S || S.online) { location.hash = '#/guerra/campanha'; return; }
    montarMesa(main);
  });
  function montarMesa(main) {
    if (!S.fx) S.fx = [];
    GM.usarTabuleiro(S.tabuleiro || 'vanires');
    atores.clear();
    const T = GM.MAPA.tab || {};
    const M = GR.missoes.find((m) => m.id === S.missao);
    main.innerHTML = `<div class="gr-mesa gr-tab-${esc(GM.MAPA.id)}" id="grMesa">
      <div class="gr-topo" id="grTopo"></div>
      <div class="gr-corpo">
        <div class="gr-palco" id="grPalco">
          <div class="gr-rolagem" id="grRolagem">
            <div class="gr-mapa" id="grMapa" style="background-image:url(${esc(T.arte || '')})">
              <svg class="gr-svg" viewBox="0 0 ${GM.MAPA.larg.toFixed(3)} ${GM.MAPA.alt.toFixed(3)}" preserveAspectRatio="none" id="grSvg" aria-label="Tabuleiro ${esc(T.nome || '')}"></svg>
              <div class="gr-rotulos" id="grRotulos"></div>
              <div class="gr-atores" id="grAtores"></div>
              <canvas class="gr-clima" id="grClima"></canvas>
              <div class="gr-fx" id="grFx"></div>
            </div>
          </div>
          <div class="gr-zoom"><button type="button" class="btn sec" id="grZmenos" aria-label="Afastar">−</button><button type="button" class="btn sec" id="grZmais" aria-label="Aproximar">+</button></div>
        </div>
        <aside class="gr-lado" id="grLado"></aside>
      </div></div>`;
    // rótulos das regiões (escritos pelo código, nunca na arte)
    $('#grRotulos').innerHTML = (T.regioes || GR.regioes).map((rg) => {
      const c = GM.MAPA.centros[rg.id]; const h = c && GM.MAPA.hex[c[0] + ',' + c[1]]; if (!h) return '';
      return `<div class="gr-rot ${rg.principal ? 'principal' : ''} ${rg.isolada ? 'fenda' : ''}" data-reg="${rg.id}" style="left:${(h.x * 100).toFixed(2)}%;top:${(h.y * 100).toFixed(2)}%"><b>${esc(rg.nome)}</b>${rg.sub ? `<small>${esc(rg.sub)}</small>` : ''}</div>`;
    }).join('');
    aplicarZoom();
    $('#grZmais').addEventListener('click', () => { zoom = Math.min(2.6, zoom + 0.35); aplicarZoom(); });
    $('#grZmenos').addEventListener('click', () => { zoom = Math.max(1, zoom - 0.35); aplicarZoom(); });
    iniciarClima($('#grClima'), T.clima || 'brasas');
    render();
    faixa(M ? `Missão ${M.n}` : 'Missão', M ? M.titulo : '', 'abre');
    tocarFx();
  }
  function aplicarZoom() {
    const m = $('#grMapa'); if (!m) return;
    m.style.width = (zoom * 100) + '%';
    m.parentElement.classList.toggle('zoom', zoom > 1);
  }

  function render() {
    const mesa = $('#grMesa'); if (!mesa || !S) return;
    const M = GR.missoes.find((m) => m.id === S.missao);
    const s = sel != null ? GM.porUid(S, sel) : null;
    const alc = s && meuU(s) && souHerois() && S.fase === 'jogador' && !modo && s.entrou < S.rodada ? GM.alcancaveis(S, s)
      : s && souMestre() && s.lado === 'mestre' ? GM.alcanceMestre(S, s) : new Map();
    const ol = OL();
    const MP = GM.MAPA;
    // hexágonos (transparentes; brilham quando dá para andar)
    const hexes = Object.entries(MP.hex).map(([k, h]) => {
      const cont = S.controle && S.controle[h.regiao];
      const pts = cantos(h.x * MP.larg, h.y * MP.alt, 0.97).map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
      return `<polygon points="${pts}" class="gr-hex ${alc.has(k) ? 'mov' : ''} ${cont ? 'c-' + cont : ''}" data-k="${k}"><title>${esc(regiaoNome(h.regiao))}</title></polygon>`;
    }).join('');
    const objetos = S.objetos.map((o) => { const h = MP.hex[o.k]; if (!h) return ''; return `<g class="gr-objeto"><circle cx="${(h.x * MP.larg).toFixed(2)}" cy="${(h.y * MP.alt).toFixed(2)}" r="0.7"/><text x="${(h.x * MP.larg).toFixed(2)}" y="${(h.y * MP.alt + 0.3).toFixed(2)}" text-anchor="middle">📜</text></g>`; }).join('');
    const svg = $('#grSvg');
    if (svg) svg.innerHTML = `<defs><filter id="grBrilho"><feGaussianBlur stdDeviation="0.12"/></filter></defs><path class="gr-front" d="${fronteiras()}"/>${hexes}${objetos}`;
    $$('.gr-rot', mesa).forEach((r) => { const c = S.controle && S.controle[r.dataset.reg]; r.classList.toggle('c-jogador', c === 'jogador'); r.classList.toggle('c-mestre', c === 'mestre'); });
    // topo estilo TCG: retratos dos heróis com barra de PE
    const hs = S.unidades.filter((u) => u.tipo === 'heroi' && u.lado === 'jogador');
    $('#grTopo').innerHTML = `
      <div class="gr-missao-tit"><small>${esc((MP.tab || {}).nome || '')} · Missão ${M.n}</small><b>${esc(M.titulo)}</b></div>
      <div class="gr-herois-topo">${hs.map((u) => { const fr = u.morto ? 0 : Math.max(0, u.pe / u.peMax); return `
        <button type="button" class="gr-ht ${u.morto ? 'caido' : ''} ${sel === u.uid ? 'sel' : ''} ${ol && S.online.modo === 'coop' && u.dono !== euQuem() ? 'amigo' : ''}" data-hsel="${u.uid}" title="${esc(u.nome)}">
          <span class="gr-ht-img" style="background-image:url(${esc(thumb(u.carta))})"></span>
          <span class="gr-ht-info"><b>${esc(u.nome.split(' ')[0])}</b><span class="gr-hp2"><i style="width:${fr * 100}%" class="${fr > 0.5 ? 'ok' : fr > 0.25 ? 'meio' : 'baixo'}"></i></span><small>${u.morto ? 'Caído' : `${u.pe}/${u.peMax} PE`}</small>${ol && S.online.modo === 'coop' ? `<em class="gr-dono">${u.dono === euQuem() ? 'Seu' : esc(ol.nomeOutro())}</em>` : ''}</span></button>`; }).join('')}</div>
      <div class="gr-rodada"><span class="chip">Rodada ${S.rodada}/${M.limite}</span>${S.fase === 'mestre' || animando ? `<span class="chip aviso">Turno do Mestre${ol && S.online.modo === 'pvp' ? (souMestre() ? ' (você)' : ` (${esc(ol.nomeOutro())})`) : ''}</span>` : ''}${ol ? ol.chipsTopo() : ''}</div>`;
    const sf = s ? fichaHTML(s) : (souMestre() ? '<p class="muted">Você comanda o Mestre. No turno do Mestre, toque num monstro (brilho = ainda pode agir), mova e ataque um herói com anel vermelho.</p>'
      : '<p class="muted">Toque num herói seu no mapa (brilho dourado = ainda pode agir).</p>');
    $('#grLado').innerHTML = `
      <section class="gr-box"><h3>Objetivos</h3><ul class="gr-obj-l">${S.objetivos.map((o) => `<li class="${o.feito ? 'ok' : ''}">${o.feito ? '✔' : '◻'} ${esc(o.txt)}</li>`).join('')}${S.secundarias.map((o) => `<li class="sec ${o.feito ? 'ok' : ''}">${o.feito ? '✔' : '◇'} ${esc(o.txt)}</li>`).join('')}</ul>
        ${S.missao === 'c03' && S.flags.ritual ? `<p class="chip aviso">Ritual do Despertar: ${S.flags.ritual}/3</p>` : ''}${S.flags.selo ? `<p class="chip ouro">Selo do Destino: ${S.flags.selo}/3</p>` : ''}</section>
      <section class="gr-box gr-ficha">${sf}</section>
      <section class="gr-box"><h3>Mão do grupo <small class="mini">Deck ${S.deck.length}</small></h3>
        <div class="gr-mao">${S.mao.map((c) => `<button type="button" class="gr-carta ${modo && modo.inst === c ? 'sel' : ''}" data-carta="${c.uid}" title="${esc(GM.nomeCarta(c.id))}"><img src="${esc(thumb(c.id))}" alt="${esc(GM.nomeCarta(c.id))}"></button>`).join('') || '<p class="muted">Sem cartas.</p>'}</div>
        <p class="mini">Campo: ${S.campo ? esc(GM.nomeCarta(S.campo)) : '—'} · Suporte: ${S.suporte.map((id) => esc(GM.nomeCarta(id))).join(', ') || '—'} · Armadilhas: ${S.armadilhas.length}</p></section>
      <div class="gr-cmd">${modo ? '<button type="button" class="btn sec" id="grCancelar">Cancelar carta</button>' : ''}${botaoFim()}${animando ? '<button type="button" class="btn sec" id="grRapido">⏩ Acelerar</button>' : ''}${S.fim ? '<button type="button" class="btn" id="grRes">Ver resultado</button>' : ''}<button type="button" class="link" id="grSair">${ol ? 'Desistir' : 'Abandonar'}</button></div>
      <section class="gr-box gr-log"><h3>Narração do Mestre</h3><ol>${S.log.slice(-40).reverse().map((l) => `<li class="${l.tipo}"><small>R${l.r}</small> ${esc(l.txt)}</li>`).join('')}</ol></section>`;
    ligar(mesa);
    if (!animando) sincronizar(); else atores.forEach((a, uid) => estadoAtor(a, GM.porUid(S, uid)));
    if (S.fim) registrar();
    if (S.pendente && S.pendente.tipo === 'teleporte' && $('#modal').hidden && (!OL() || (meuU(GM.porUid(S, S.pendente.uid)) && !OL().ocupado()))) pedirTeleporte();
  }
  function botaoFim() {
    if (S.fim) return '';
    const ol = OL(), dis = animando ? 'disabled' : '';
    if (!ol) return S.fase === 'jogador' ? `<button type="button" class="btn gr-fim" id="grFim" ${dis}>Encerrar turno ⏭</button>` : '';
    if (S.online.modo === 'coop') {
      if (S.fase !== 'jogador') return '';
      const eu = S.online.prontos.includes(euQuem()), ele = S.online.prontos.includes(1 - euQuem());
      return eu ? `<button type="button" class="btn sec" id="grFim" ${dis}>✔ Pronto — esperando ${esc(ol.nomeOutro())} (desfazer)</button>`
        : `<button type="button" class="btn gr-fim" id="grFim" ${dis}>${ele ? `${esc(ol.nomeOutro())} já está pronto · ` : ''}Pronto ⏭</button>`;
    }
    if (souHerois() && S.fase === 'jogador') return `<button type="button" class="btn gr-fim" id="grFim" ${dis}>Encerrar turno ⏭</button>`;
    if (souMestre() && S.fase === 'mestre') return `<button type="button" class="btn gr-fim mestre" id="grFim" ${dis}>Encerrar turno do Mestre ⏭</button>`;
    return `<span class="chip">Vez de ${esc(ol.nomeOutro())}…</span>`;
  }
  // depois que uma ação online foi aplicada: anima, avisa a troca de turno e mostra o fim
  async function aposOnline(antes) {
    rapido = false;
    const virou = antes.fase !== S.fase || antes.rodada !== S.rodada;
    if (virou && antes.fase === 'jogador' && !S.fim) {
      faixa('Turno do Mestre', S.online.modo === 'pvp' ? (souMestre() ? 'Sua vez de comandar as trevas' : `${OL() ? OL().nomeOutro() : 'O outro jogador'} comanda as trevas`) : 'As trevas se movem…', 'mestre');
      render(); await espera(700);
    }
    render(); await tocarFx(); render();
    if (S.fim) { setTimeout(resultado, 700); return; }
    if (virou && S.fase === 'jogador') faixa(souHerois() ? 'Sua vez' : 'Vez dos heróis', `Rodada ${S.rodada}`, 'jogador');
  }

  function fichaHTML(u) {
    const classe = u.classe ? GR.classes[u.classe] : null;
    const buffs = u.buffs.filter((b) => b.n).map((b) => `${b.n > 0 ? '+' : ''}${b.n} ${b.attr}`).join(', ');
    const def = u.monstro ? (GR.monstros[u.monstro] || GR.bosses[u.monstro]) : null;
    const img = u.carta ? thumb(u.carta) : null;
    return `<div class="gr-ficha-topo">${img ? `<img src="${esc(img)}" alt="">` : ''}<div><h3>${esc(u.nome)}</h3>
      <p class="chips"><span class="chip ${u.lado === 'jogador' ? 'ok' : 'erro'}">${u.lado === 'jogador' ? (u.tipo === 'heroi' ? 'Herói' : 'Aliado') : u.tipo === 'boss' ? 'Boss' : 'Mestre'}</span>${classe ? `<span class="chip ouro">${esc(classe.nome)}</span>` : ''}<span class="chip">P ${GM.P(S, u)}</span><span class="chip">R ${GM.R(S, u)}</span><span class="chip">${u.pe}/${u.peMax} PE</span>${u.tipo === 'heroi' ? `<span class="chip">${u.exp} EXP</span>` : ''}</p></div></div>
      ${def ? `<p class="mini">${esc(def.efeito)}</p>` : ''}${classe ? `<p class="mini">${esc(classe.desc)}</p>` : ''}
      ${u.equip.length ? `<p class="mini">Equipado: ${u.equip.map((id) => esc(GM.nomeCarta(id))).join(', ')}</p>` : ''}
      ${u.reliquias.length ? `<p class="mini">Relíquias: ${u.reliquias.map((r) => esc((GR.reliquias[r] || {}).nome || r)).join(', ')}</p>` : ''}
      ${buffs ? `<p class="mini">Efeitos: ${esc(buffs)}</p>` : ''}
      ${u.flags && u.flags.dormente ? '<p class="mini">💤 Dormindo: desperta se alguém chegar perto.</p>' : ''}
      ${u.lado === 'jogador' && S.fase === 'jogador' ? `<p class="mini">${u.entrou >= S.rodada ? 'Acabou de entrar: age no próximo turno.' : `${u.moveu ? 'Já se moveu' : 'Pode mover'} · ${GM.podeAgir(S, u) && !u.agiu ? 'pode agir' : 'já agiu'}`}</p>` : ''}
      <p class="mini">Região: ${esc(regiaoNome(GM.regiaoDe(u.k)))}</p>`;
  }

  function ligar(mesa) {
    $$('.gr-hex', mesa).forEach((p) => p.addEventListener('click', () => clicarHex(p.dataset.k)));
    $$('[data-hsel]', mesa).forEach((b) => b.addEventListener('click', () => { const u = GM.porUid(S, +b.dataset.hsel); if (u) { sel = u.uid; render(); centralizar(u.k); } }));
    $$('[data-carta]', mesa).forEach((b) => b.addEventListener('click', () => clicarCarta(+b.dataset.carta)));
    const on = (id, fn) => { const el = $(id, mesa); el && el.addEventListener('click', fn); };
    on('#grFim', turnoMestre);
    on('#grRapido', () => { rapido = true; });
    on('#grCancelar', () => { modo = null; render(); });
    on('#grRes', resultado);
    on('#grSair', () => {
      if (OL()) { OL().desistir(); return; }
      const T = window.TRAVA_PARTIDA;
      if (T && T.ativa === travaGuerra) T.pedirSaida(() => { location.hash = '#/guerra/campanha'; });
      else if (T ? true : confirm('Abandonar a missão?')) { S = null; location.hash = '#/guerra/campanha'; }
    });
    // trava de partida: sair no meio da missão = abandonar (a missão recomeça do zero)
    const T = window.TRAVA_PARTIDA;
    if (T && !OL()) { if (S && !S.fim) { if (T.ativa !== travaGuerra) T.registrar(travaGuerra); } else T.limpar(travaGuerra); }
  }
  function centralizar(k) {
    const r = $('#grRolagem'), m = $('#grMapa'); if (!r || !m || zoom <= 1) return;
    const [x, y] = posHex(k);
    r.scrollTo({ left: m.clientWidth * x / 100 - r.clientWidth / 2, top: m.clientHeight * y / 100 - r.clientHeight / 2, behavior: 'smooth' });
  }

  function clicarHex(k) {
    if (!S || modo || animando) return;
    const s = sel != null && GM.porUid(S, sel);
    if (souMestre() && S.fase === 'mestre' && s && s.lado === 'mestre' && GM.alcanceMestre(S, s).has(k)) { OL().enviar({ t: 'm_mover', uid: s.uid, k }); return; }
    if (S.fase === 'jogador' && s && meuU(s) && souHerois() && s.entrou < S.rodada && GM.alcancaveis(S, s).has(k)) {
      if (OL()) { OL().enviar({ t: 'mover', uid: s.uid, k }); return; }
      GM.mover(S, s.uid, k); aposAcao(); return;
    }
    const u = S.unidades.find((x) => !x.morto && x.k === k); if (u) clicarUnidade(u.uid);
  }
  function clicarUnidade(uid) {
    if (!S || animando) return;
    const u = GM.porUid(S, uid); if (!u) return;
    if (modo && modo.alvos.has(uid)) {
      const m = modo; modo = null;
      if (OL()) { OL().enviar({ t: 'carta', uid: m.heroi, carta: m.inst.uid, alvo: uid }); render(); return; }
      GM.jogarCarta(S, m.heroi, m.inst.uid, uid); aposAcao(); return;
    }
    const s = sel != null && GM.porUid(S, sel);
    if (souMestre() && s && s.lado === 'mestre' && GM.alvosMestre(S, s).includes(u)) { OL().enviar({ t: 'm_atacar', uid: s.uid, alvo: uid }); return; }
    if (s && meuU(s) && souHerois() && u.lado === 'mestre' && S.fase === 'jogador' && GM.podeAgir(S, s) && GM.alvosAtaque(S, s).includes(u)) {
      if (OL()) { OL().enviar({ t: 'atacar', uid: s.uid, alvo: uid }); return; }
      GM.atacar(S, s.uid, uid); aposAcao(); return;
    }
    sel = uid; render();
  }
  function clicarCarta(cuid) {
    if (animando) return;
    const inst = S.mao.find((c) => c.uid === cuid); if (!inst) return;
    const s = sel != null && GM.porUid(S, sel);
    const heroi = s && s.tipo === 'heroi' && meuU(s) && souHerois() ? s : null;
    const motivo = heroi ? GM.motivoCarta(S, heroi, inst)
      : souMestre() ? 'As cartas são do grupo de heróis. Você comanda o Mestre.'
      : s && s.tipo === 'heroi' && s.lado === 'jogador' && OL() ? `${s.nome} é herói de ${OL().nomeOutro()}. Selecione um herói seu.`
      : 'Selecione primeiro o herói que vai usar a carta.';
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
      const a = atores.get(heroi.uid); if (a) explosao(a.k, 'carta');
      if (OL()) { OL().enviar({ t: 'carta', uid: heroi.uid, carta: inst.uid, alvo: alvos[0] ? alvos[0].uid : null }); return; }
      GM.jogarCarta(S, heroi.uid, inst.uid, alvos[0] ? alvos[0].uid : null); aposAcao();
    });
  }
  function textoTabuleiro(g) {
    const t = { unidade: 'Entra como aliado ao lado do herói (máx. 2 aliados).', equipamento: 'Equipa um herói (bônus permanente enquanto viver).', campo: 'Campo ativo para todo o grupo.', suporte: 'Bônus contínuo para o grupo.', armadilha: 'Fica virada; dispara sozinha quando o Mestre ataca.' }[g.tipo];
    return (t ? t + ' ' : '') + g.regra + (g.tipo === 'tecnica' ? ' (alcance 3 hexágonos; dano em dobro no tabuleiro).' : '');
  }
  function pedirTeleporte() {
    const p = S.pendente;
    U.abrirModal(`<div class="modal-caixa" role="dialog" aria-modal="true" aria-label="Portal"><h2>Portal Antigo</h2><p>Mover-se instantaneamente para outra região por ${p.custo} PE?</p>
      <div class="dl-opcoes">${p.opcoes.map((r) => `<button type="button" class="dl-opcao" data-reg="${r}"><b>${esc(regiaoNome(r))}</b></button>`).join('')}</div><p><button type="button" class="btn sec" id="grNao">Ficar aqui</button></p></div>`, () => {
      if (!S.pendente) return;
      if (OL()) { if (!pedirTeleporte.enviado) OL().enviar({ t: 'pendente', escolha: null }); pedirTeleporte.enviado = false; return; }
      GM.resolverPendente(S, null); render();
    });
    pedirTeleporte.enviado = false;
    $$('[data-reg]').forEach((b) => b.addEventListener('click', () => {
      if (OL()) { pedirTeleporte.enviado = true; OL().enviar({ t: 'pendente', escolha: b.dataset.reg }); U.fecharModal(); return; }
      GM.resolverPendente(S, b.dataset.reg); U.fecharModal(); aposAcao();
    }));
    $('#grNao').addEventListener('click', () => U.fecharModal());
  }
  async function aposAcao() {
    rapido = false;
    render(); await tocarFx(); render();
    if (S && S.fim) setTimeout(resultado, 700);
  }

  async function turnoMestre() {
    if (OL()) {   // online: o botão manda a ação; o servidor numera e os dois aparelhos aplicam
      if (animando || S.fim) return;
      if (S.online.modo === 'coop') OL().enviar({ t: S.online.prontos.includes(euQuem()) ? 'despronto' : 'pronto' });
      else if (souMestre()) OL().enviar({ t: 'm_fim' });
      else OL().enviar({ t: 'fim_turno' });
      return;
    }
    if (!S || S.fase !== 'jogador' || animando) return;
    sel = null; modo = null; rapido = false;
    GM.encerrarTurno(S);
    animando = true; render(); animando = false;
    faixa('Turno do Mestre', 'As trevas se movem…', 'mestre');
    await espera(900);
    await tocarFx();
    render();
    if (S && S.fim) { setTimeout(resultado, 600); return; }
    if (S) faixa('Sua vez', `Rodada ${S.rodada}`, 'jogador');
  }

  function registrar() { // grava o progresso assim que a missão termina (mesmo sem abrir o resultado)
    if (!S || !S.fim || S._registrado) return;
    S._registrado = true;
    if (S.online) { if (OL()) OL().fimLocal(); return; }   // online: o resultado vai para o servidor (ranking e Passe)
    registrarSolo();
    const prog = ler(); const p = prog.missoes[S.missao] = prog.missoes[S.missao] || { vitorias: 0, derrotas: 0 };
    if (S.fim.venceu) { p.vitorias++; if (!p.melhor || S.fim.rodada < p.melhor.rodadas) p.melhor = { rodadas: S.fim.rodada, estilo: S.estilo }; if (S.secundarias.some((x) => x.id === 'rapido' && x.feito)) p.fragmento = true; } else p.derrotas++;
    gravar(prog);
  }
  // missão solo concluída vale XP no Passe da Temporada do TCG (o servidor limita: até 6 por dia)
  async function registrarSolo() {
    const O = window.Online; if (!O || !O.cliente) return;
    try {
      const sb = await O.cliente(); if (!sb) return;
      const { data: ses } = await sb.auth.getSession(); if (!ses || !ses.session) return;
      const chave = 'g' + S.seed.toString(36) + S.missao + S.fim.rodada + Date.now().toString(36);
      const { data } = await sb.rpc('guerra_registrar_solo', { p_missao: S.missao, p_venceu: !!S.fim.venceu, p_rodadas: S.fim.rodada, p_chave: chave });
      if (S) S._xp = data && data.ok && data.xp ? data.xp : 0;
      const el = $('#grXpSolo'); if (el && S && S._xp) el.innerHTML = `👑 +${S._xp} XP no Passe da Temporada`;
    } catch (e) { /* sem conexão: a missão continua valendo no aparelho */ }
  }
  function resultado() {
    if (!S || !S.fim) return;
    if (S.online && OL()) { registrar(); OL().mostrarResultado(); return; }
    registrar();
    const M = GR.missoes.find((m) => m.id === S.missao);
    const prox = ORDEM[ORDEM.indexOf(tabDe(M)) + 1];
    const abriu = S.fim.venceu && prox && TABS()[prox];
    U.abrirModal(`<div class="modal-caixa gr-resultado ${S.fim.venceu ? 'vit' : 'der'}" role="dialog" aria-modal="true" aria-label="Fim da missão"><button class="modal-fechar" type="button" aria-label="Fechar">×</button>
      <h2>${S.fim.venceu ? '🏆 Vitória' : '☠ Derrota'}</h2><p>${esc(S.fim.motivo)}</p><p>Rodadas: ${S.fim.rodada}</p>
      <ul>${S.objetivos.concat(S.secundarias).map((o) => `<li>${o.feito ? '✔' : '✖'} ${esc(o.txt)}</li>`).join('')}</ul>
      ${abriu ? `<p class="gr-abriu">🗺 Novo destino aberto: <b>${esc(TABS()[prox].nome)}</b></p>` : ''}
      <p class="gr-xp" id="grXpSolo">${S._xp ? `👑 +${S._xp} XP no Passe da Temporada` : ''}</p>
      <p class="dl-acoes"><a class="btn" href="#/guerra/missao/${S.missao}">Jogar de novo</a><a class="btn sec" href="#/guerra/campanha">Campanha</a></p></div>`);
  }

  window.GuerraUI = {
    get estado() { return S; }, set estado(v) { S = v; }, render, turnoMestre, setup: () => setup, tocarFx,
    // partida online: o módulo guerra-online.js cria o estado com GM.criarOnline e monta a mesma mesa
    abrirOnline(main, estado) { S = estado; S.fx = S.fx || []; sel = null; modo = null; rapido = false; atores.clear(); montarMesa(main); },
    aposOnline, ocupado: () => animando, faixa, limparSel() { sel = null; modo = null; },
  };
})();
