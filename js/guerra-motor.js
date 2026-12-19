/* Guerra do Renegado — motor do tabuleiro e Mestre IA (sem DOM; testável no Node).
   Depende de: window.GUERRA (guerra-dados.js), window.DATABOOK, window.DUELO e window.DueloMotor (para os decks). */
(function () {
  'use strict';
  const GR = window.GUERRA, D = window.DATABOOK, DU = window.DUELO;
  if (!GR || !D || !DU) return;
  const INFO = Object.fromEntries(D.cartas.map((c) => [c.id, c]));
  const g = (id) => DU.cartas[id];
  const info = (id) => INFO[id] || {};
  const nomeCarta = (id) => { const c = info(id); return c.categoria === 'personagem' && c.subtitulo ? `${c.nome} — ${c.subtitulo}` : (c.nome || id); };
  const MAX_MAO = 6, MAX_ALIADOS = 2, ALCANCE_CARTA = 3;

  // ------------------------------------------------------------------ hexágonos (pointy-top, offset "odd-r")
  const chave = (q, r) => q + ',' + r;
  const deChave = (k) => k.split(',').map(Number);
  function offAxial(col, row) { return [col - (row - (row & 1)) / 2, row]; }
  function axialOff(q, r) { return [q + (r - (r & 1)) / 2, r]; }
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  function dist(a, b) { return (Math.abs(a[0] - b[0]) + Math.abs(a[0] + a[1] - b[0] - b[1]) + Math.abs(a[1] - b[1])) / 2; }

  // mapa: cada hexágono pertence à região mais próxima (na arte); "vazios" (mar, céu, abismo) não têm hexágono;
  // regiões isoladas (fendas) só são alcançadas por portal. usarTabuleiro() remonta tudo ao trocar de tabuleiro.
  const MAPA = { id: null, tab: null, colunas: 0, linhas: 0, hex: {}, regiao: {}, centros: {} };
  const SQ3 = Math.sqrt(3);
  // centro do hexágono em "unidades de lado" e em fração da arte
  function hexXY(col, row) { return [SQ3 * (col + 0.5 + 0.5 * (row & 1)), 1 + 1.5 * row]; }
  function usarTabuleiro(id) {
    const T = (GR.tabuleiros && GR.tabuleiros[id]) || (GR.tabuleiros && GR.tabuleiros[GR.tabuleiroInicial]) || { id: 'antigo', colunas: GR.COLUNAS, linhas: GR.LINHAS, regioes: GR.regioes, vazios: [] };
    if (MAPA.id === T.id) return MAPA;
    const C = T.colunas, L = T.linhas, W = SQ3 * (C + 0.5), H = 1.5 * L + 0.5;
    MAPA.id = T.id; MAPA.tab = T; MAPA.colunas = C; MAPA.linhas = L; MAPA.larg = W; MAPA.alt = H;
    MAPA.hex = {}; MAPA.regiao = {}; MAPA.centros = {};
    const todos = [];
    for (let row = 0; row < L; row++) for (let col = 0; col < C; col++) todos.push([col, row]);
    const px = (p) => [p[0] * W, p[1] * H];
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    // centro de cada região = hexágono mais perto do ponto marcado na arte (ou o "centro" antigo em col,row)
    const sementes = [];
    T.regioes.forEach((rg) => {
      MAPA.regiao[rg.id] = rg;
      let cr = rg.centro;
      if (rg.pos) { const p = px(rg.pos); cr = todos.reduce((m, c) => (d2(hexXY(c[0], c[1]), p) < d2(hexXY(m[0], m[1]), p) ? c : m)); }
      MAPA.centros[rg.id] = offAxial(cr[0], cr[1]);
      sementes.push({ id: rg.id, p: hexXY(cr[0], cr[1]), rg });
    });
    (T.vazios || []).forEach((v) => sementes.push({ id: null, p: px(v) }));
    todos.forEach(([col, row]) => {
      const a = offAxial(col, row), xy = hexXY(col, row);
      let melhor = null, md = 1e9;
      // fendas isoladas ganham os hexágonos do seu raio; o resto vai para a semente mais próxima
      const iso = T.regioes.find((rg) => rg.isolada && dist(a, MAPA.centros[rg.id]) <= (rg.raio || 1));
      if (iso) melhor = iso.id;
      else sementes.forEach((s) => { if (s.rg && s.rg.isolada) return; const d = d2(xy, s.p); if (d < md) { md = d; melhor = s.id; } });
      if (!melhor) return; // mar / céu / abismo
      const c = MAPA.centros[melhor];
      MAPA.hex[chave(a[0], a[1])] = { q: a[0], r: a[1], col, row, regiao: melhor, centro: c[0] === a[0] && c[1] === a[1], x: xy[0] / W, y: xy[1] / H };
    });
    GR.regioes = T.regioes; GR.COLUNAS = C; GR.LINHAS = L;
    return MAPA;
  }
  usarTabuleiro(GR.tabuleiroInicial);
  function vizinhos(k) {
    const [q, r] = deChave(k);
    return DIRS.map(([dq, dr]) => chave(q + dq, r + dr)).filter((n) => MAPA.hex[n] && !(MAPA.regiao[MAPA.hex[n].regiao].isolada !== MAPA.regiao[MAPA.hex[k].regiao].isolada));
  }
  const regiaoDe = (k) => (MAPA.hex[k] || {}).regiao;
  const hexesDaRegiao = (id) => Object.keys(MAPA.hex).filter((k) => MAPA.hex[k].regiao === id);
  const centroK = (id) => chave(...MAPA.centros[id]);

  // ------------------------------------------------------------------ utilidades de estado
  function rng(S) { let t = (S.seed = (S.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const dado = (S, lados) => 1 + Math.floor(rng(S) * lados);
  function embaralhar(S, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function log(S, txt, tipo) { S.log.push({ r: S.rodada, txt, tipo: tipo || '' }); }
  // fila de efeitos para a tela animar (movimento, golpe, dano, morte, invocação). Sem S.fx, não faz nada.
  function fx(S, e) { if (S.fx) S.fx.push(e); }
  const vivos = (S, lado) => S.unidades.filter((u) => !u.morto && (lado == null || u.lado === lado) && !(u.foraAte != null && u.foraAte >= S.rodada));
  const herois = (S) => vivos(S, 'jogador').filter((u) => u.tipo === 'heroi');
  const unidadeEm = (S, k) => S.unidades.find((u) => !u.morto && u.k === k);
  const porUid = (S, uid) => S.unidades.find((u) => u.uid === uid && !u.morto);
  function livreProximo(S, k, regiao) {
    const vis = new Set([k]); let fila = [k];
    while (fila.length) {
      const prox = [];
      for (const x of fila) {
        if (!unidadeEm(S, x) && (!regiao || regiaoDe(x) === regiao)) return x;
        vizinhos(x).forEach((n) => { if (!vis.has(n)) { vis.add(n); prox.push(n); } });
      }
      fila = prox;
    }
    return null;
  }
  function temAura(id, aura) { const c = info(id); return (c.auras || []).includes(aura) || new RegExp(aura.slice(0, 5), 'i').test((c.efeito || '') + ' ' + (c.nome || '') + ' ' + (c.subtitulo || '')); }

  // ------------------------------------------------------------------ criação de unidades
  function heroiUnidade(S, hid) {
    const h = GR.herois.find((x) => x.id === hid); const c = g(h.carta);
    const pe = Math.max(10, Math.min(20, 10 + 2 * c.R));
    return { uid: S.uid++, tipo: 'heroi', lado: 'jogador', heroi: hid, carta: h.carta, nome: h.nome, classe: h.classe, cla: info(h.carta).cla, P: c.P, R: c.R, pe, peMax: pe,
      mov: (GR.classes[h.classe].mov || 3), alcance: GR.classes[h.classe].alcance || 1, buffs: [], equip: [], reliquias: [], exp: 0, flags: {}, herdeiro: !!h.herdeiro };
  }
  function monstroUnidade(S, tipo, lado) {
    const m = GR.monstros[tipo] || GR.bosses[tipo]; const boss = !!GR.bosses[tipo];
    const pe = m.pe || (3 * m.R + 5);
    return { uid: S.uid++, tipo: boss ? 'boss' : (m.estrutura ? 'estrutura' : 'monstro'), lado: lado || 'mestre', monstro: tipo, nome: m.nome, P: m.P, R: m.R, pe, peMax: pe, mov: m.mov, alcance: 1, buffs: [], equip: [], reliquias: [], flags: {}, cor: m.cor };
  }
  function cartaUnidade(S, cartaId, lado, extra) {
    const c = g(cartaId);
    const pe = c.R + 4;
    return Object.assign({ uid: S.uid++, tipo: 'aliado', lado, carta: cartaId, nome: nomeCarta(cartaId), cla: info(cartaId).cla, P: c.P, R: c.R, pe, peMax: pe, mov: 3, alcance: 1, buffs: [], equip: [], reliquias: [], flags: {} }, extra || {});
  }
  function heroiInimigo(S, hid) { // herói controlado pelo Mestre (C03/C05)
    const u = heroiUnidade(S, hid); u.lado = 'mestre'; u.tipo = 'campeao'; u.pe = u.peMax = u.pe + 12; u.P += 1; u.R += 1; return u;
  }
  function colocar(S, u, k, regiao) { const x = livreProximo(S, k, regiao); if (!x) return null; u.k = x; u.entrou = S.rodada; S.unidades.push(u); fx(S, { t: 'surge', uid: u.uid, k: x }); return u; }
  function surgir(S, tipo, perto, regiao) {
    const u = colocar(S, monstroUnidade(S, tipo), perto, regiao);
    if (u) log(S, `O Mestre invoca ${u.nome}${regiao ? ' em ' + MAPA.regiao[regiao].nome : ''}.`, 'mestre');
    return u;
  }

  // ------------------------------------------------------------------ partida
  function criar(cfg) {
    const M = GR.missoes.find((m) => m.id === cfg.missao) || GR.missoes[0];
    usarTabuleiro(M.tabuleiro || GR.tabuleiroInicial);
    const S = { tabuleiro: MAPA.id, missao: M.id, lado: cfg.lado || M.lado || 'reino', estilo: cfg.estilo || 'neutro', seed: (cfg.seed >>> 0) || ((Math.random() * 2 ** 32) >>> 0),
      rodada: 1, fase: 'jogador', fim: null, uid: 1, unidades: [], objetos: [], log: [], flags: {}, objetivos: [], secundarias: [],
      deck: [], mao: [], cemiterio: [], campo: null, suporte: [], armadilhas: [], mestreCemiterio: [], pendente: null, auto: !!cfg.auto, deckId: cfg.deckId };
    // deck do grupo (deck oficial da TCG em versão de duelo)
    const lista = (window.DueloMotor ? window.DueloMotor.deckPronto(cfg.deckId || 'zero', 'classico') : DU.decks[cfg.deckId || 'zero']).filter((id) => g(id));
    S.deck = embaralhar(S, lista.map((id) => ({ uid: S.uid++, id })));
    for (let i = 0; i < 5; i++) comprar(S);
    const inicio = cfg.inicio || M.inicio || (M.inicioPorLado || {})[S.lado] || (S.lado === 'fantasma' ? 'minaga' : 'valfendra');
    (cfg.herois || ['kael', 'blade', 'liam']).slice(0, 3).forEach((hid) => colocar(S, heroiUnidade(S, hid), centroK(inicio), inicio));
    log(S, `Missão ${M.n} — ${M.titulo}. ${M.resumo}`, 'mestre');
    SETUP[M.id](S, cfg);
    log(S, `Rodada 1. O grupo começa em ${MAPA.regiao[inicio].nome}.`, 'sistema');
    S.unidades.filter((u) => u.lado === 'jogador').forEach((u) => { u.entrou = 0; });
    return S;
  }

  function comprar(S, n = 1) { for (let i = 0; i < n; i++) { const c = S.deck.shift(); if (!c) { log(S, 'O deck do grupo acabou.', 'sistema'); return false; } S.mao.push(c); } return true; }

  // ------------------------------------------------------------------ atributos
  function fontesGrupo(S) {
    const out = [];
    const add = (id, src) => { const c = g(id); if (!c) return; c.efeitos.forEach((e) => { if (e.quando === 'continuo') out.push(Object.assign({}, e, { cla: info(id).cla, src })); }); };
    if (S.campo) add(S.campo, null);
    if (!(S.flags.claBloqueadoAte >= S.rodada)) S.suporte.forEach((id) => add(id, null));
    vivos(S, 'jogador').forEach((u) => { if (u.carta) add(u.carta, u.uid); });
    return out;
  }
  function atributo(S, u, attr) {
    let v = u[attr];
    const regiao = regiaoDe(u.k);
    if (u.lado === 'jogador') {
      const mult = (u.classe === 'ferreiro' ? 1 : 0);
      const dobra = (u.flags.dupEquipAte >= S.rodada) || (S.flags.dobraEquipAron && regiao === 'aron' && u.cla === 'aron') ? 2 : 1;
      u.equip.forEach((id) => g(id).efeitos.forEach((e) => { if (e.op === 'buff' + attr && (e.alvo === 'portador' || e.alvo === 'proprio')) v += (e.n + mult) * dobra; }));
      if (u.equip.length) fontesGrupo(S).forEach((e) => { if (e.op === 'bonusEquipados') v += e[attr] || 0; });
      fontesGrupo(S).forEach((e) => {
        if (e.op !== 'buff' + attr) return;
        if (e.alvo === 'proprio') { if (e.src === u.uid) v += e.n; } else if (e.alvo === 'aliados') v += e.n; else if (e.alvo === 'cla' && (!e.cla || e.cla === u.cla)) v += e.n;
      });
      u.reliquias.forEach((r) => { v += (GR.reliquias[r] || {})[attr] || 0; });
      if (attr === 'P' && u.classe === 'frenesi' && u.pe <= u.peMax / 2) v += 2;
      if (attr === 'P' && u.classe === 'trevoso' && regiao && MAPA.regiao[regiao].amaldicoada) v += 1;
      if (attr === 'P' && S.flags.buffTrevasCaverna && regiao === 'caverna' && u.carta && temAura(u.carta, 'trevas')) v += 2;
      if (attr === 'R' && vivos(S, 'jogador').some((x) => x !== u && x.classe === 'paladino' && dist(deChave(x.k), deChave(u.k)) === 1)) v += 1;
      if (attr === 'R' && S.flags.contaminadas && S.flags.contaminadas.includes(regiao)) v -= 1;
    }
    if (u.lado === 'mestre' && !(u.tipo === 'boss' && attr === 'R')) v += (GR.estilos[S.estilo].forca || {})[attr] || 0;
    u.buffs.forEach((b) => { if (b.attr === attr) v += b.n; });
    return Math.max(0, v);
  }
  const P = (S, u) => atributo(S, u, 'P');
  const R = (S, u) => atributo(S, u, 'R');

  // ------------------------------------------------------------------ movimento
  function movimentoDe(S, u) {
    if (u.moveu || u.mov <= 0) return 0;
    const reg = regiaoDe(u.k);
    if (u.lado === 'jogador' && vivos(S, 'mestre').some((m) => m.monstro === 'sentinela' && regiaoDe(m.k) === reg)) return 1;
    return u.mov;
  }
  function alcancaveis(S, u, movMax) {
    const max = movMax != null ? movMax : movimentoDe(S, u);
    const out = new Map(); const vis = new Map([[u.k, 0]]); let fila = [u.k];
    for (let passo = 1; passo <= max; passo++) {
      const prox = [];
      for (const x of fila) for (const n of vizinhos(x)) {
        if (vis.has(n)) continue;
        const oc = unidadeEm(S, n);
        if (oc && oc.lado !== u.lado) continue;                       // não atravessa inimigos
        if (u.lado === 'mestre' && S.flags.seloAronAte >= S.rodada && regiaoDe(n) === 'aron') continue;
        if (u.flags.soRegiao && regiaoDe(n) !== u.flags.soRegiao) continue;
        vis.set(n, passo); prox.push(n);
        if (!oc) out.set(n, passo);
      }
      fila = prox;
    }
    return out;
  }

  function mover(S, uid, k) {
    const u = porUid(S, uid); if (!u || S.fim || S.pendente) return false;
    const opc = alcancaveis(S, u); if (!opc.has(k)) return false;
    const de = regiaoDe(u.k);
    fx(S, { t: 'move', uid: u.uid, de: u.k, para: k });
    u.k = k; u.moveu = true;
    const para = regiaoDe(k);
    // objetos no chão
    S.objetos.filter((o) => o.k === k).forEach((o) => { if (u.lado === 'jogador') { u.reliquias.push(o.id); S.objetos = S.objetos.filter((x) => x !== o); log(S, `${u.nome} recolhe: ${GR.reliquias[o.id].nome}.`, 'evento'); } });
    if (u.lado === 'jogador' && para !== de) {
      log(S, `${u.nome} entra em ${MAPA.regiao[para].nome}.`);
      if (u.tipo === 'heroi' && GR.eventos[para] && !(u.flags.eventos || {})[para + S.rodada]) { (u.flags.eventos = u.flags.eventos || {})[para + S.rodada] = 1; eventoRegiao(S, u, para); }
      checarSecundarias(S, u);
    }
    checarFim(S);
    return true;
  }

  // ------------------------------------------------------------------ combate
  function alcanceDe(S, u) { return u.flags.diretoAte >= S.rodada ? 3 : u.alcance; }
  function alvosAtaque(S, u) {
    if (u.lado === 'jogador' && u.flags.semAtaqueAte >= S.rodada) return [];
    const inimigo = u.lado === 'jogador' ? 'mestre' : 'jogador';
    return vivos(S, inimigo).filter((x) => dist(deChave(x.k), deChave(u.k)) <= alcanceDe(S, u) && !(x.imuneTotalAte >= S.rodada && x.lado === 'jogador' && false));
  }
  function podeAgir(S, u) { return !u.morto && !(u.atordoadoAte >= S.rodada) && u.entrou < S.rodada && (!u.agiu || (u.ataquesExtra || 0) > 0); }

  function dano(S, alvo, n, fonte, motivo) {
    if (alvo.morto || n <= 0) return 0;
    if (alvo.imuneTotalAte >= S.rodada) { log(S, `A Camada de Runas protege ${alvo.nome}.`, 'evento'); return 0; }
    alvo.pe -= n;
    fx(S, { t: 'dano', uid: alvo.uid, n, pe: alvo.pe, fonte: fonte && fonte.uid, motivo: motivo || '' });
    log(S, `${alvo.nome} sofre ${n} de dano${motivo ? ' (' + motivo + ')' : ''} — ${Math.max(0, alvo.pe)}/${alvo.peMax} PE.`, 'dano');
    if (alvo.pe <= 0) morrer(S, alvo, fonte);
    return n;
  }

  function atacar(S, uid, alvoUid, opts) {
    const u = porUid(S, uid), a = porUid(S, alvoUid);
    if (!u || !a || S.fim || S.pendente) return false;
    if (!opts || !opts.mestre) { if (!podeAgir(S, u) || !alvosAtaque(S, u).includes(a)) return false; }
    if (u.agiu && u.ataquesExtra) u.ataquesExtra--; else u.agiu = true;
    // armadilhas do grupo reagem a ataques do Mestre
    if (u.lado === 'mestre' && a.lado === 'jogador') {
      const t = S.armadilhas.findIndex((id) => g(id).efeitos.some((e) => e.quando === 'reacao_ataque'));
      if (t >= 0) {
        const id = S.armadilhas.splice(t, 1)[0]; S.cemiterio.push({ uid: S.uid++, id });
        log(S, `Armadilha! ${nomeCarta(id)} é ativada contra ${u.nome}.`, 'reacao');
        let negado = false;
        g(id).efeitos.filter((e) => e.quando === 'reacao_ataque').forEach((e) => { if (e.op === 'negar') negado = true; else aplicarOp(S, e, { heroi: a, alvo: u, fonte: id }); });
        if (negado) { log(S, 'O ataque foi anulado.'); return true; }
        if (u.morto) return true;
      }
    }
    const d6 = dado(S, 6);
    let pa = P(S, u), ra = R(S, a);
    if (u.monstro === 'goraka' && a.buffs.some((b) => b.n > 0)) ra = 0;     // ignora R de quem tem aura ativa
    let n = Math.max(1, pa + d6 - ra);
    let extra = '';
    if (u.classe === 'sicario' && d6 === 6) { n += 3; extra = ' — crítico de Sicário!'; }
    fx(S, { t: 'ataque', de: u.uid, para: a.uid, d6, critico: !!extra, alcance: dist(deChave(u.k), deChave(a.k)) });
    log(S, `${u.nome} ataca ${a.nome}: 🎲 D6 = ${d6} (P ${pa} + ${d6} − R ${ra})${extra}.`, 'dado');
    dano(S, a, n, u, null);
    if (u.monstro === 'demonio' && !opts?.segundo && !a.morto) atacar(S, uid, alvoUid, { mestre: true, segundo: true });
    if (u.monstro === 'mortharyn' && a.lado === 'jogador' && S.deck.length) { const c = S.deck.shift(); S.cemiterio.push(c); log(S, `Mortharyn devora uma carta do deck do grupo: ${nomeCarta(c.id)}.`, 'dano'); }
    checarFim(S);
    return true;
  }

  function morrer(S, u, fonte) {
    u.morto = true;
    fx(S, { t: 'morte', uid: u.uid });
    log(S, `${u.nome} caiu.`, 'destruido');
    if (u.lado === 'mestre') {
      S.mestreCemiterio.push(u.monstro || null);
      if (fonte && fonte.lado === 'jogador' && fonte.tipo === 'heroi') {
        fonte.exp++;
        if (fonte.exp % 5 === 0) { fonte.peMax += 2; fonte.pe += 2; log(S, `${fonte.nome} juntou 5 EXP: +2 PE máximo.`, 'evento'); }
        if (fonte.flags.premioDuelo) { fonte.flags.premioDuelo = false; fonte.pe = Math.min(fonte.peMax, fonte.pe + 2); comprar(S); log(S, `${fonte.nome} vence o duelo do Coliseu: +2 PE e 1 carta.`, 'evento'); }
        if (u.monstro === 'sombra') { fonte.pe -= 1; log(S, `A Sombra Aprisionada arranca 1 PE de ${fonte.nome}.`, 'dano'); if (fonte.pe <= 0) morrer(S, fonte, null); }
      }
      if (u.monstro === 'besta') { vivos(S).filter((x) => dist(deChave(x.k), deChave(u.k)) === 1).forEach((x) => dano(S, x, 2, null, 'explosão da Besta')); }
      if (u.monstro === 'servo' && !u.flags.revivido) { u.morto = false; u.flags.revivido = true; u.pe = Math.ceil(u.peMax / 2); log(S, 'O Servo do Necromante se reergue!', 'mestre'); return; }
      if (u.monstro === 'ladrao') { S.objetos.push({ id: 'contrato', k: u.k }); S.flags.ladraoCaiu = true; objetivo(S, 'ladrao', true); log(S, 'O Contrato de Almas cai no chão. Recolha-o e leve até John Vanberk na Catedral de Aurélia.', 'mestre'); }
      if (u.monstro === 'traidor') { secundaria(S, 'traidor', true); }
      if (u.monstro === 'portal' && u.flags.vortice) { objetivo(S, 'vortice', true); log(S, 'O Vórtice Sombrio se fecha!', 'evento'); }
      else if (u.monstro === 'portal') { S.flags.portais = (S.flags.portais || 0) + 1; log(S, `${S.missao === 'c07' ? 'Portal selado' : 'Portal fechado'} (${S.flags.portais}/3).`, 'evento'); }
      if (u.monstro === 'ulgor') objetivo(S, 'ulgor', true);
      if (u.monstro === 'abominacao') secundaria(S, 'abominacao', true);
    } else {
      const t = S.armadilhas.findIndex((id) => g(id).efeitos.some((e) => e.quando === 'aliado_destruido'));
      if (t >= 0 && vivos(S, 'jogador').length) { const id = S.armadilhas.splice(t, 1)[0]; log(S, `${nomeCarta(id)} é ativada!`, 'reacao'); g(id).efeitos.forEach((e) => aplicarOp(S, e, { heroi: vivos(S, 'jogador')[0], fonte: id, auto: true })); }
      u.equip.forEach((id) => g(id).efeitos.filter((e) => e.quando === 'destruido').forEach((e) => aplicarOp(S, e, { heroi: u, fonte: id })));
    }
    checarFim(S);
  }

  // ------------------------------------------------------------------ cartas
  function custoCarta(S, u, id) {
    const c = g(id); let k = c.custo || 0;
    if (c.tipo === 'armadilha' && u.classe === 'runomante') k -= 1;
    if (c.tipo === 'equipamento') { if (S.campo) g(S.campo).efeitos.forEach((e) => { if (e.op === 'descontoItem') k -= e.n; }); if (S.flags.itemCaroAron && regiaoDe(u.k) === 'aron') k += 1; }
    return Math.max(0, k);
  }
  function precisa(id) {
    const ef = g(id).efeitos.filter((e) => e.quando === 'ativar' || e.quando === 'ao_entrar');
    return { inimigo: ef.some((e) => ['ferir', 'danoPE', 'debuffP', 'atordoar', 'destruir'].includes(e.op) && e.alvo !== 'inimigos'), aliado: ef.some((e) => e.alvo === 'aliado') };
  }
  function motivoCarta(S, u, inst) {
    const c = g(inst.id);
    if (!c) return 'Carta sem uso no tabuleiro.';
    if (S.fim) return 'A missão terminou.';
    if (S.fase !== 'jogador') return 'Espere o seu turno.';
    if (u.tipo !== 'heroi') return 'Só heróis usam cartas.';
    if (!podeAgir(S, u) || u.agiu) return `${u.nome} já agiu neste turno.`;
    const k = custoCarta(S, u, inst.id);
    if (u.pe <= k) return `PE insuficiente: custa ${k} PE e ${u.nome} tem ${u.pe}.`;
    if (c.tipo === 'tecnica' && S.flags.nevoaAte >= S.rodada) return 'A névoa da Caverna impede ações mágicas neste turno.';
    if (S.flags.trevasSeladasAte >= S.rodada && temAura(inst.id, 'trevas')) return 'As cartas de Trevas estão seladas pela Catedral neste turno.';
    if (c.tipo === 'unidade' && vivos(S, 'jogador').filter((x) => x.tipo === 'aliado').length >= MAX_ALIADOS) return 'Já há 2 aliados invocados.';
    if (c.tipo === 'suporte' && S.suporte.length >= 3) return 'Os 3 espaços de suporte estão ocupados.';
    if (c.tipo === 'armadilha' && S.armadilhas.length >= 3) return 'Já há 3 armadilhas posicionadas.';
    if (c.tipo === 'armadilha' && !c.efeitos.some((e) => ['reacao_ataque', 'aliado_destruido'].includes(e.quando))) return 'Esta reação não tem gatilho no tabuleiro.';
    if (c.tipo === 'tecnica') {
      const p = precisa(inst.id);
      if (p.inimigo && !alvosCarta(S, u, inst).length) return 'Nenhum inimigo a até 3 hexágonos.';
    }
    return '';
  }
  function alvosCarta(S, u, inst) {
    const c = g(inst.id); const p = c.tipo === 'tecnica' ? precisa(inst.id) : {};
    const perto = (x) => dist(deChave(x.k), deChave(u.k)) <= ALCANCE_CARTA;
    if (p.inimigo) {
      const destr = c.efeitos.find((e) => e.op === 'destruir');
      return vivos(S, 'mestre').filter(perto).filter((x) => !(x.monstro === 'guardiao') && !(x.monstro === 'mortharyn') && (!destr || destr.maxR == null || x.tipo === 'boss' || R(S, x) <= destr.maxR));
    }
    if (p.aliado || c.tipo === 'equipamento') return vivos(S, 'jogador').filter((x) => perto(x) && (c.tipo !== 'equipamento' || x.tipo === 'heroi'));
    return [];
  }
  function jogarCarta(S, uid, cartaUid, alvoUid) {
    const u = porUid(S, uid); const inst = S.mao.find((x) => x.uid === cartaUid);
    if (!u || !inst || motivoCarta(S, u, inst)) return false;
    const c = g(inst.id);
    const alvos = alvosCarta(S, u, inst);
    let alvo = alvoUid != null ? porUid(S, alvoUid) : null;
    if (alvos.length && (!alvo || !alvos.includes(alvo))) { if (c.tipo === 'equipamento') alvo = u; else return false; }
    const k = custoCarta(S, u, inst.id);
    u.pe -= k; u.agiu = true;
    S.mao = S.mao.filter((x) => x !== inst);
    log(S, `${u.nome} usa ${nomeCarta(inst.id)}${k ? ` (−${k} PE)` : ''}.`, 'carta');
    if (c.tipo === 'unidade') {
      const al = cartaUnidade(S, inst.id, 'jogador');
      if (colocar(S, al, u.k)) log(S, `${al.nome} entra no tabuleiro como aliado.`, 'carta');
      return fimAcao(S);
    }
    if (c.tipo === 'equipamento') { (alvo || u).equip.push(inst.id); fontesGrupo(S).forEach((e) => { if (e.op === 'compraAoEquipar') comprar(S, e.n || 1); }); return fimAcao(S); }
    if (c.tipo === 'campo') { if (S.campo) S.cemiterio.push({ uid: S.uid++, id: S.campo }); S.campo = inst.id; log(S, `Campo ativo: ${nomeCarta(inst.id)}.`, 'carta'); return fimAcao(S); }
    if (c.tipo === 'suporte') { S.suporte.push(inst.id); c.efeitos.filter((e) => e.quando === 'ao_entrar').forEach((e) => aplicarOp(S, e, { heroi: u, alvo, fonte: inst.id })); return fimAcao(S); }
    if (c.tipo === 'armadilha') { S.armadilhas.push(inst.id); log(S, 'Uma carta é posicionada virada para baixo.', 'carta'); return fimAcao(S); }
    S.cemiterio.push(inst);
    c.efeitos.filter((e) => e.quando === 'ativar' || e.quando === 'ao_entrar').forEach((e) => aplicarOp(S, e, { heroi: u, alvo, fonte: inst.id }));
    return fimAcao(S);
  }
  function fimAcao(S) { limparMortos(S); checarFim(S); return true; }
  function limparMortos(S) { S.unidades.forEach((u) => { if (!u.morto && u.pe <= 0) morrer(S, u, null); }); }

  function aplicarOp(S, e, ctx) {
    const h = ctx.heroi; const ate = e.dur === 'turno' ? S.rodada : null;
    const perto = (x) => !h || dist(deChave(x.k), deChave(h.k)) <= ALCANCE_CARTA;
    const inimigos = () => {
      if (e.alvo === 'inimigos') return vivos(S, 'mestre').filter(perto).filter((x) => x.monstro !== 'guardiao');
      if (e.alvo === 'atacante') return ctx.alvo && !ctx.alvo.morto ? [ctx.alvo] : [];
      if (ctx.alvo && ctx.alvo.lado === 'mestre') return [ctx.alvo];
      const l = vivos(S, 'mestre').filter(perto).sort((a, b) => a.pe - b.pe); return l.slice(0, 1);
    };
    const aliados = () => {
      if (e.alvo === 'aliados') return vivos(S, 'jogador');
      if (e.alvo === 'cla') { const cl = info(ctx.fonte).cla; return vivos(S, 'jogador').filter((x) => !cl || x.cla === cl); }
      if (ctx.alvo && ctx.alvo.lado === 'jogador') return [ctx.alvo];
      return h ? [h] : [];
    };
    switch (e.op) {
      case 'buffP': case 'buffR': aliados().forEach((x) => x.buffs.push({ attr: e.op.slice(-1), n: e.n, ate: e.dur === 'perm' || e.dur === 'continuo' ? null : S.rodada })); break;
      case 'debuffP': inimigos().forEach((x) => x.buffs.push({ attr: 'P', n: -e.n, ate: e.dur === 'perm' ? null : S.rodada + 1 })); break;
      case 'ferir': case 'danoPE': inimigos().forEach((x) => dano(S, x, 2 * (e.n || 1), h, nomeCarta(ctx.fonte))); break;
      case 'destruir': {
        const l = e.menorR ? vivos(S, 'mestre').filter(perto).sort((a, b) => R(S, a) - R(S, b)).slice(0, 1) : inimigos();
        l.forEach((x) => { if (x.tipo === 'boss' || x.tipo === 'campeao') dano(S, x, 6, h, nomeCarta(ctx.fonte)); else if (e.maxR == null || R(S, x) <= e.maxR) { log(S, `${nomeCarta(ctx.fonte)} destrói ${x.nome}.`, 'destruido'); x.pe = 0; morrer(S, x, h); } });
        break;
      }
      case 'curaPE': case 'curarR': aliados().forEach((x) => { x.pe = Math.min(x.peMax, x.pe + 2 * (e.n || 1)); log(S, `${x.nome} recupera ${2 * (e.n || 1)} PE.`, 'cura'); }); break;
      case 'energia': if (h) { h.pe = Math.min(h.peMax, h.pe + (e.n || 1)); } break;
      case 'comprar': comprar(S, e.n || 1); break;
      case 'recuperar': { const k = S.cemiterio.map((c, i) => [c, i]).filter(([c]) => g(c.id) && (!e.soItem || g(c.id).tipo === 'equipamento') && (!e.soPersonagem || g(c.id).tipo === 'unidade')).pop(); if (k) { S.cemiterio.splice(k[1], 1); S.mao.push(k[0]); } break; }
      case 'atordoar': inimigos().forEach((x) => { x.atordoadoAte = S.rodada; log(S, `${x.nome} fica atordoado e perde a próxima ação.`, 'evento'); }); break;
      case 'ataqueExtra': aliados().forEach((x) => { x.ataquesExtra = (x.ataquesExtra || 0) + (e.n || 1); }); break;
      case 'ataqueDireto': aliados().forEach((x) => { x.flags.diretoAte = S.rodada; }); break;
      case 'imune': aliados().forEach((x) => { x.imuneTotalAte = S.rodada; }); break;
      case 'token': for (let i = 0; i < (e.n || 1); i++) { const t = { uid: S.uid++, tipo: 'aliado', lado: 'jogador', nome: 'Ficha de ' + (info(ctx.fonte).nome || 'invocação'), P: e.P, R: e.R, pe: 2 * e.R + 2, peMax: 2 * e.R + 2, mov: 3, alcance: 1, buffs: [], equip: [], reliquias: [], flags: {} }; if (h) colocar(S, t, h.k); } break;
      case 'perderPE': if (h) { h.pe -= e.n; log(S, `${h.nome} perde ${e.n} PE (${nomeCarta(ctx.fonte)}).`, 'dano'); } break;
      default: break; // efeitos sem equivalente no tabuleiro são ignorados (documentado)
    }
  }

  // ------------------------------------------------------------------ eventos regionais (o Mestre sorteia)
  function eventoRegiao(S, u, reg) {
    const lista = GR.eventos[reg]; const est = GR.estilos[S.estilo];
    let i = dado(S, 4) - 1;
    if (est.eventos !== 'sorte') { const j = dado(S, 4) - 1; i = (est.eventos === 'pior' ? lista[j].peso < lista[i].peso : lista[j].peso > lista[i].peso) ? j : i; }
    const ev = lista[i];
    log(S, `🎲 O Mestre sorteia um evento em ${MAPA.regiao[reg].nome} (D4 = ${i + 1}): ${ev.txt}`, 'mestre');
    const teste = () => { const v = dado(S, ev.dado); const ok = v >= ev.alvo; log(S, `🎲 D${ev.dado} = ${v} (precisa ${ev.alvo}+): ${ok ? 'sucesso' : 'falha'}.`, 'dado'); return ok; };
    switch (ev.op) {
      case 'escudoInimigo': { const alvo = vivos(S, 'mestre').sort((a, b) => b.P - a.P)[0]; if (alvo) { alvo.pe += ev.n; alvo.peMax += ev.n; log(S, `${alvo.nome} recebe escudo mágico: +${ev.n} PE.`, 'mestre'); } else surgir(S, 'sombra', u.k, reg); break; }
      case 'armadilhaTrevas': if (!temAura(u.carta, 'trevas') && !S.mao.some((c) => temAura(c.id, 'trevas'))) dano(S, u, ev.n, null, 'armadilha de Goraka'); else log(S, 'A carta de Trevas protege o grupo da armadilha.'); break;
      case 'reliquia': u.reliquias.push(ev.reliquia); log(S, `${u.nome} recebe: ${GR.reliquias[ev.reliquia].nome}.`, 'evento'); break;
      case 'semAtaque': u.flags.semAtaqueAte = S.rodada + 1; break;
      case 'curar': u.pe = Math.min(u.peMax, u.pe + ev.n); log(S, `${u.nome} recupera ${ev.n} PE.`, 'cura'); break;
      case 'trocarCarta': if (S.mao.length) { const k = Math.floor(rng(S) * S.mao.length); const [c] = S.mao.splice(k, 1); S.cemiterio.push(c); comprar(S); log(S, `Troca com o NPC: sai ${nomeCarta(c.id)}, entra uma carta nova.`, 'evento'); } break;
      case 'missaoEscolta': if (!S.secundarias.some((s) => s.id === 'escolta')) { u.reliquias.push('escolta'); S.secundarias.push({ id: 'escolta', txt: 'Escoltar a relíquia até a Catedral de Aurélia (Vanberk).', feito: false, regiao: 'aurelia', reliquia: 'escolta' }); } break;
      case 'testeLealdade': if (!teste()) { if (S.suporte.some((id) => info(id).categoria === 'cla')) { S.flags.claBloqueadoAte = S.rodada + 1; log(S, 'As cartas de Clã do grupo ficam sem efeito até o fim da próxima rodada.', 'mestre'); } else { const k = S.mao.findIndex((c) => info(c.id).categoria === 'cla'); if (k >= 0) { S.cemiterio.push(S.mao.splice(k, 1)[0]); log(S, 'A Guarda Real confisca uma carta de Clã da mão.', 'mestre'); } } } break;
      case 'auraCelestial': if (temAura(u.carta, 'celestial')) { u.buffs.push({ attr: 'R', n: 2, ate: S.rodada + 1 }); log(S, `${u.nome} tem Aura Celestial: +2 R por 2 turnos.`, 'evento'); break; } // sem aura: teste de pureza
      // falls through
      case 'testePureza': if (teste()) { u.buffs.push({ attr: 'R', n: 2, ate: S.rodada + 1 }); log(S, `${u.nome} passa no teste de pureza: +2 R por 2 turnos.`, 'evento'); } break;
      case 'surgir': surgir(S, ev.monstro, u.k, null); if (ev.monstro === 'campeao') u.flags.premioDuelo = true; break;
      case 'selarTrevas': S.flags.trevasSeladasAte = S.rodada + 1; break;
      case 'portalValzaruun': if (u.heroi === 'zero' || temAura(u.carta, 'frenesi')) { const k = livreProximo(S, centroK('valzaruun'), 'valzaruun'); if (k) { u.k = k; log(S, `O portal se abre: ${u.nome} é levado a Val'Zaruun.`, 'mestre'); } } else log(S, 'Sem Zero nem Aura Frenesi, o portal permanece fechado.'); break;
      case 'buffGrupo': vivos(S, 'jogador').forEach((x) => x.buffs.push({ attr: ev.attr, n: ev.n, ate: S.rodada + 1 })); break;
      case 'testeSangue': if (teste()) { const k = S.deck.findIndex((c) => ['UL', 'U'].includes(info(c.id).raridade)); if (k >= 0) { const c = S.deck.splice(k, 1)[0]; S.mao.push(c); log(S, `Carta lendária encontrada: ${nomeCarta(c.id)}.`, 'evento'); } else log(S, 'Não há carta lendária no deck.'); } break;
      case 'testeColapso': { const v = dado(S, ev.dado); log(S, `🎲 D${ev.dado} = ${v} (falha com menos de ${ev.alvo}).`, 'dado'); if (v < ev.alvo) dano(S, u, ev.n, null, 'colapso da aura'); break; }
      case 'duplicaEquip': if (u.cla === ev.cla) { u.flags.dupEquipAte = S.rodada; log(S, `Os equipamentos de ${u.nome} são duplicados neste turno.`, 'evento'); } break;
      case 'buscarCarta': { const k = S.deck.findIndex((c) => new RegExp(ev.chave, 'i').test((info(c.id).nome || '') + ' ' + (info(c.id).efeito || ''))); if (k >= 0) { const c = S.deck.splice(k, 1)[0]; S.mao.push(c); log(S, `Memória genética: ${nomeCarta(c.id)} vai para a mão.`, 'evento'); } else log(S, 'Nenhuma carta de Mimetismo no deck.'); break; }
      case 'armadilhaOrigem': if (u.reliquias.includes('origem')) dano(S, u, ev.n, null, 'armadilha do laboratório'); break;
      case 'aliadoTemp': { const al = cartaUnidade(S, ev.carta, 'jogador', { expira: S.rodada + 1 }); if (colocar(S, al, u.k)) log(S, `${al.nome} surge como aliado temporário.`, 'evento'); break; }
      case 'premioDuelo': u.flags.premioDuelo = true; break;
      case 'aliadoElite': { const al = { uid: S.uid++, tipo: 'aliado', lado: 'jogador', nome: 'Elite do Coliseu', P: 4, R: 3, pe: 9, peMax: 9, mov: 3, alcance: 1, buffs: [], equip: [], reliquias: [], flags: {}, expira: S.rodada + 1 }; if (colocar(S, al, u.k)) log(S, 'Um Elite do Coliseu luta ao lado do grupo por 1 turno.', 'evento'); break; }
      case 'perderPE': dano(S, u, ev.n, null, 'fuga do duelo'); break;
      case 'nevoa': S.flags.nevoaAte = S.rodada + 1; break;
      case 'buffTrevas': S.flags.buffTrevasCaverna = true; break;
      case 'testeReliquia': if (teste()) { u.reliquias.push(ev.reliquia); log(S, `${u.nome} encontra: ${GR.reliquias[ev.reliquia].nome}.`, 'evento'); } break;
      case 'comprar': comprar(S, ev.n); break;
      case 'teleporte': if (u.pe > ev.n) { S.pendente = { tipo: 'teleporte', uid: u.uid, custo: ev.n, opcoes: GR.regioes.filter((r) => !r.isolada && r.id !== reg).map((r) => r.id) }; if (S.auto) resolverPendente(S, alvoAuto(S, u)); } break;
      case 'camadaRunas': if (u.cla === ev.cla) { u.imuneTotalAte = S.rodada; log(S, `Camada de Runas: ${u.nome} não sofre dano até o próximo turno.`, 'evento'); } break;
      case 'perdeTemporario': if (!teste()) { u.foraAte = S.rodada; log(S, `${u.nome} se perde no portal e some do tabuleiro até o próximo turno.`, 'mestre'); } break;
      case 'missaoEspionagem': if (!S.secundarias.some((s) => s.id === 'espionagem')) S.secundarias.push({ id: 'espionagem', txt: 'Infiltrar-se em região inimiga: alcance o Castelo de Goraka.', feito: false, regiao: 'goraka' }); break;
      case 'itemCaro': S.flags.itemCaroAron = true; break;
      case 'dobraEquipAron': S.flags.dobraEquipAron = true; break;
      case 'ganharCarta': if (g(ev.carta)) { S.mao.push({ uid: S.uid++, id: ev.carta }); log(S, `O grupo encontra: ${nomeCarta(ev.carta)}.`, 'evento'); } break;
      case 'seloProtecao': S.flags.seloAronAte = S.rodada + 1; break;
      default: break;
    }
    limparMortos(S);
  }
  function resolverPendente(S, escolha) {
    const p = S.pendente; if (!p) return false;
    S.pendente = null;
    if (p.tipo === 'teleporte' && escolha) {
      const u = porUid(S, p.uid); const k = livreProximo(S, centroK(escolha), escolha);
      if (u && k) { u.pe -= p.custo; u.k = k; log(S, `${u.nome} atravessa o portal até ${MAPA.regiao[escolha].nome} (−${p.custo} PE).`, 'evento'); checarSecundarias(S, u); }
    }
    checarFim(S);
    return true;
  }
  function alvoAuto(S, u) { // destino mais útil para a IA de teste / resolução automática
    const alvo = vivos(S, 'mestre').sort((a, b) => (a.tipo === 'boss' ? -1 : 0) - (b.tipo === 'boss' ? -1 : 0))[0];
    return alvo ? regiaoDe(alvo.k) : MAPA.tab.regioes[0].id;
  }

  function objetivo(S, id, feito) { const o = S.objetivos.find((x) => x.id === id); if (o) o.feito = feito; }
  function secundaria(S, id, feito) { const o = S.secundarias.find((x) => x.id === id); if (o && !o.feito) { o.feito = feito; log(S, `Objetivo secundário cumprido: ${o.txt}`, 'evento'); } }
  function checarSecundarias(S, u) {
    S.secundarias.forEach((s) => {
      if (s.feito || !s.regiao || regiaoDe(u.k) !== s.regiao) return;
      if (s.reliquia && !u.reliquias.includes(s.reliquia)) return;
      s.feito = true; log(S, `Objetivo secundário cumprido: ${s.txt}`, 'evento');
      if (s.id === 'escolta' || s.id === 'espionagem' || s.bonus) { comprar(S, 2); u.exp++; }
      if (s.id === 'contrato') { S.flags.entregue = true; }
    });
  }

  // ------------------------------------------------------------------ roteiros das missões
  const SETUP = {
    c01(S) {
      S.objetivos = [{ id: 'ladrao', txt: 'Deter o ladrão antes que ele alcance o Castelo de Goraka.', feito: false }];
      S.secundarias = [{ id: 'contrato', txt: 'Entregar o Contrato de Almas a John Vanberk (Catedral de Aurélia).', feito: false, regiao: 'aurelia', reliquia: 'contrato' }];
      const l = colocar(S, monstroUnidade(S, 'ladrao'), centroK('aron'), 'aron'); l.flags.rota = ['aron', 'onsep', 'goraka']; l.flags.passo = 1;
      surgir(S, 'sombra', centroK('aron'), 'aron'); surgir(S, 'servo', centroK('aron'), 'aron'); surgir(S, 'sentinela', centroK('onsep'), 'onsep');
      const fundo = hexesDaRegiao('goraka').sort((x, y) => dist(deChave(y), MAPA.centros.onsep) - dist(deChave(x), MAPA.centros.onsep))[0];
      const gk = colocar(S, monstroUnidade(S, 'goraka'), fundo, 'goraka'); gk.flags.dormente = true;
      log(S, 'No Castelo de Goraka, o Sicário Goraka aguarda. Ele só desperta se alguém se aproximar do seu trono.', 'mestre');
    },
    c02(S) {
      S.objetivos = [{ id: 'portais', txt: 'Fechar os 3 portais (Floresta Koani, Coliseu Boamek, Santuário Vanberk).', feito: false }, { id: 'trono', txt: 'Reunir o grupo em Valfendra para ativar a Estratégia do Trono.', feito: false }];
      S.secundarias = [{ id: 'traidor', txt: 'Missão secreta: desmascarar e derrotar o traidor na Ordem.', feito: false }];
      ['koani', 'coliseu', 'aurelia'].forEach((r) => colocar(S, monstroUnidade(S, 'portal'), centroK(r), r));
      const gs = [colocar(S, monstroUnidade(S, 'guarda', 'neutro'), centroK('valfendra'), 'valfendra'), colocar(S, monstroUnidade(S, 'guarda', 'neutro'), centroK('valfendra'), 'valfendra')];
      gs[Math.floor(rng(S) * 2)].flags.traidor = true;
    },
    c03(S) {
      if (S.lado === 'fantasma') {
        S.objetivos = [{ id: 'ritual', txt: 'Zero precisa sobreviver 3 turnos seguidos dentro das Ruínas carregando a carta de Origem.', feito: false }];
        const z = herois(S).find((u) => u.heroi === 'zero'); if (z) z.reliquias.push('origem');
        ['blade', 'liam', 'john'].filter((h) => !herois(S).some((u) => u.heroi === h)).slice(0, 2).forEach((h, i) => colocar(S, heroiInimigo(S, h), centroK(i ? 'aron' : 'valfendra')));
        surgir(S, 'sentinela', centroK('minaga'), 'minaga'); surgir(S, 'guardiao', centroK('minaga'), 'minaga');
      } else {
        S.objetivos = [{ id: 'zero', txt: 'Derrotar Zero antes que ele complete 3 turnos dentro das Ruínas.', feito: false }];
        const z = colocar(S, heroiInimigo(S, 'zero'), centroK('pradarias'), 'pradarias'); z.pe = z.peMax = 34; z.reliquias.push('origem'); z.flags.zeroRitual = true; z.mov = 2;
        surgir(S, 'sombra', centroK('pradarias'), 'pradarias'); surgir(S, 'demonio', centroK('minaga'), 'minaga'); surgir(S, 'servo', centroK('minaga'), 'minaga');
        log(S, 'Zero caminha das Pradarias de Sangue rumo às Ruínas do Clã Minaga.', 'mestre');
      }
    },
    c04(S) {
      S.objetivos = [{ id: 'necro', txt: 'Vencer o Necromante (batalha em 3 fases).', feito: false }];
      S.secundarias = [{ id: 'rapido', txt: 'Vencer em menos de 5 rodadas: relíquia "Fragmento de Selamento".', feito: false }];
      const r = rng(S) < 0.5 ? 'aurelia' : 'aron';
      const n = colocar(S, monstroUnidade(S, 'necromante'), centroK(r), r); n.flags.fase = 1;
      log(S, `O Necromante surge em ${MAPA.regiao[r].nome}.`, 'mestre');
      surgir(S, 'servo', centroK(r), r);
      S.flags.contaminadas = [r];
    },
    c05(S) {
      const meu = S.lado; const base = meu === 'fantasma' ? 'valfendra' : 'minaga';
      S.objetivos = [{ id: 'dominio', txt: 'Controlar 4 das 6 regiões principais ao fim de uma rodada.', feito: false }];
      S.secundarias = [{ id: 'selo', txt: 'Selo do Destino: herdeiro do Frenesi (Zero) em campo + carta de Clã ativa por 3 rodadas seguidas.', feito: false }];
      const rivais = meu === 'fantasma' ? ['blade', 'liam', 'john'] : ['zero', 'kael', 'sariel'];
      rivais.filter((h) => !herois(S).some((u) => u.heroi === h)).slice(0, 3).forEach((h) => colocar(S, heroiInimigo(S, h), centroK(base)));
      S.flags.baseMestre = base; S.controle = {};
      GR.regioes.filter((r) => r.principal).forEach((r) => { S.controle[r.id] = null; });
    },
    c06(S) {
      S.objetivos = [{ id: 'vortice', txt: 'Destruir o Vórtice Sombrio.', feito: false }, { id: 'ulgor', txt: 'Derrotar Ulgor, o Dragão Espectral.', feito: false }];
      S.secundarias = [{ id: 'lanca', txt: "Levar um herói às Ruínas de Val'Zaruun (Fragmento da Lança).", feito: false, regiao: 'ruinasvz', bonus: true }];
      const v = colocar(S, monstroUnidade(S, 'portal'), centroK('vortice'), 'vortice'); v.nome = 'Vórtice Sombrio'; v.flags.vortice = true;
      const ul = colocar(S, monstroUnidade(S, 'ulgor'), centroK('cratera'), 'cratera'); ul.flags.dormente = true;
      surgir(S, 'carnical', centroK('espelho'), 'espelho'); surgir(S, 'carnical', centroK('ruinasvz'), 'ruinasvz'); surgir(S, 'demonio', centroK('vortice'), 'vortice');
      log(S, 'Na Cratera Final, Ulgor dorme sobre os ninhos. Ele desperta se alguém chegar perto ou se o Vórtice cair.', 'mestre');
    },
    c07(S) {
      S.objetivos = [{ id: 'portais', txt: 'Selar os 3 portais (Torre do Necromante, Trevas Eternas, Pântano dos Mortos).', feito: false }, { id: 'selo', txt: 'Reunir o grupo no Selo do Tempo.', feito: false }];
      S.secundarias = [{ id: 'abominacao', txt: 'Derrotar a Abominação das Trevas.', feito: false }];
      ['torren', 'eternas', 'pantano'].forEach((r) => colocar(S, monstroUnidade(S, 'portal'), centroK(r), r));
      const ab = colocar(S, monstroUnidade(S, 'abominacao'), centroK('selo'), 'selo'); ab.flags.dormente = true;
      surgir(S, 'espectro', centroK('ecos'), 'ecos'); surgir(S, 'onirico', centroK('abismo'), 'abismo');
      log(S, 'Nokarion pulsa preso ao Selo do Tempo. A Abominação das Trevas guarda o selo e desperta na 7ª rodada ou quando os 3 portais caírem.', 'mestre');
    },
  };

  // eventos do roteiro no turno do Mestre
  const ROTEIRO = {
    c01(S) {
      const l = vivos(S, 'mestre').find((u) => u.monstro === 'ladrao');
      if (l) {
        const destino = l.flags.rota[l.flags.passo];
        moverRumo(S, l, centroK(destino), l.mov);
        if (regiaoDe(l.k) === destino && l.flags.passo < l.flags.rota.length - 1) { l.flags.passo++; log(S, `O ladrão atravessa ${MAPA.regiao[destino].nome} e segue para ${MAPA.regiao[l.flags.rota[l.flags.passo]].nome}.`, 'mestre'); }
        if (l.k === centroK('goraka') || (regiaoDe(l.k) === 'goraka' && l.flags.passo === 2 && dist(deChave(l.k), MAPA.centros.goraka) <= 1)) fim(S, false, 'O ladrão entregou o Contrato de Almas no Castelo de Goraka.');
      }
      const ondas = { 1: [['sombra', 'onsep']], 2: [['servo', 'aron'], ['sombra', 'onsep']], 3: [['demonio', 'onsep']], 4: [['servo', 'aron'], ['sombra', 'aron']], 5: [['demonio', 'goraka'], ['sombra', 'onsep']], 6: [['besta', 'onsep']], 8: [['besta', 'goraka']] };
      reforcos(S, ondas[S.rodada]);
    },
    c02(S) {
      vivos(S, 'mestre').filter((u) => u.monstro === 'portal').forEach((p) => { if (S.rodada % 2 === 0) surgir(S, rng(S) < 0.5 ? 'sombra' : 'demonio', p.k, regiaoDe(p.k)); });
      if (S.rodada === 4) { const t = S.unidades.find((u) => !u.morto && u.flags.traidor); if (t) { const nu = monstroUnidade(S, 'traidor'); nu.k = t.k; t.morto = true; nu.entrou = S.rodada - 1; S.unidades.push(nu); log(S, 'Um dos Guardas da Ordem revela a verdadeira face: é o traidor!', 'mestre'); } }
      if (S.estilo === 'criativo' && S.rodada % 3 === 0) surgir(S, 'besta', centroK('pradarias'), 'pradarias');
    },
    c03(S) {
      if (S.lado === 'fantasma') {
        if (S.rodada % 2 === 0) reforcos(S, [['guarda', 'valfendra'], ['sentinela', 'pradarias']]);
      } else if (S.rodada % 2 === 0) reforcos(S, [['sombra', 'minaga']]);
    },
    c04(S) {
      const n = vivos(S, 'mestre').find((u) => u.monstro === 'necromante'); if (!n) return;
      const f = n.pe > n.peMax * 2 / 3 ? 1 : n.pe > n.peMax / 3 ? 2 : 3;
      if (f !== n.flags.fase) { n.flags.fase = f; log(S, f === 2 ? 'Fase 2: o Necromante marcha sobre o reino e contamina as regiões por onde passa.' : 'Fase 3: o Necromante ergue os mortos sem parar.', 'mestre'); }
      if (f === 1) surgir(S, 'servo', n.k, null);
      if (f >= 2) { const r = regiaoDe(n.k); if (!S.flags.contaminadas.includes(r)) { S.flags.contaminadas.push(r); log(S, `${MAPA.regiao[r].nome} está contaminada: heróis ali perdem 1 R.`, 'mestre'); } }
      if (f === 3) { const tipo = S.mestreCemiterio.filter(Boolean).filter((t) => t !== 'necromante').pop(); if (tipo) { S.mestreCemiterio.splice(S.mestreCemiterio.lastIndexOf(tipo), 1); surgir(S, tipo, n.k, null); log(S, 'O Necromante revive uma criatura do cemitério.', 'mestre'); } }
    },
    c05(S) {
      if (S.rodada % 2 === 0) reforcos(S, S.lado === 'fantasma' ? [['guarda', S.flags.baseMestre], ['sentinela', 'aurelia']] : [['sombra', S.flags.baseMestre], ['demonio', 'goraka']]);
    },
    c06(S) {
      const v = vivos(S, 'mestre').find((u) => u.flags.vortice);
      if (v && S.rodada % 2 === 0) surgir(S, rng(S) < 0.6 ? 'carnical' : 'demonio', v.k, 'vortice');
      const ul = vivos(S, 'mestre').find((u) => u.monstro === 'ulgor');
      if (ul && ul.flags.dormente && (!v || S.rodada >= 6)) { ul.flags.dormente = false; log(S, 'Ulgor abre as asas e deixa a Cratera Final!', 'mestre'); }
      if (S.rodada % 3 === 0) reforcos(S, [['carnical', 'sussurrantes']]);
    },
    c07(S) {
      const ps = vivos(S, 'mestre').filter((u) => u.monstro === 'portal'); if (S.rodada % 3 === 0 && ps.length) { const p = ps[S.rodada % ps.length]; surgir(S, rng(S) < 0.6 ? 'espectro' : 'onirico', p.k, regiaoDe(p.k)); }
      const ab = vivos(S, 'mestre').find((u) => u.monstro === 'abominacao');
      if (ab && ab.flags.dormente && (S.rodada >= 7 || (S.flags.portais || 0) >= 3)) { ab.flags.dormente = false; log(S, 'A Abominação das Trevas se ergue diante do Selo do Tempo!', 'mestre'); }
      if (S.estilo === 'criativo' && S.rodada % 3 === 0) surgir(S, 'carnical', centroK('camposT'), 'camposT');
    },
  };
  function reforcos(S, lista) {
    if (!lista) return;
    const mul = GR.estilos[S.estilo].spawnMul;
    const n = Math.max(1, Math.round(lista.length * mul));
    for (let i = 0; i < n; i++) { const [t, r] = lista[i % lista.length]; surgir(S, t, centroK(r), r); }
  }

  // ------------------------------------------------------------------ Mestre IA: move e ataca com as tropas
  function moverRumo(S, u, alvoK, mov) {
    const opc = alcancaveis(S, u, mov);
    let melhor = u.k, md = dist(deChave(u.k), deChave(alvoK));
    opc.forEach((_, k) => { const d = dist(deChave(k), deChave(alvoK)); if (d < md) { md = d; melhor = k; } });
    if (melhor !== u.k) { fx(S, { t: 'move', uid: u.uid, de: u.k, para: melhor }); u.k = melhor; }
  }
  function escolherAlvo(S, u) {
    const alvos = vivos(S, 'jogador');
    if (!alvos.length) return null;
    const est = GR.estilos[S.estilo];
    if (est.foco === 'fraco') {
      const ao = alvos.filter((a) => dist(deChave(a.k), deChave(u.k)) <= u.mov + u.alcance);
      if (ao.length) return ao.sort((a, b) => a.pe - b.pe)[0];
    }
    return alvos.sort((a, b) => dist(deChave(a.k), deChave(u.k)) - dist(deChave(b.k), deChave(u.k)) || a.pe - b.pe)[0];
  }
  // O turno do Mestre tem 3 partes: abertura (roteiro da missão: invocações e eventos, sempre automática),
  // ordens às tropas (IA, ou o jogador do Mestre no PvP online) e fechamento (ritual, domínio, fim, nova rodada).
  function turnoMestre(S) {
    if (S.fim) return;
    abrirTurnoMestre(S);
    if (S.fim || S.mestreHumano) return;   // PvP: espera as ordens do jogador que comanda o Mestre
    iaTropas(S);
    fecharTurnoMestre(S);
  }
  function abrirTurnoMestre(S) {
    S.fase = 'mestre';
    log(S, `Turno do Mestre — rodada ${S.rodada}.`, 'mestre');
    ROTEIRO[S.missao](S);
    if (S.fim || !S.mestreHumano) return;
    vivos(S, 'mestre').forEach((u) => {
      u.moveu = false; u.agiu = false;
      if (u.flags.dormente && vivos(S, 'jogador').some((a) => dist(deChave(a.k), deChave(u.k)) <= 1)) { u.flags.dormente = false; log(S, `${u.nome} desperta! O castelo foi invadido.`, 'mestre'); }
    });
  }
  // ---- ordens do jogador do Mestre (PvP online). Mesmas regras da IA: anda até "mov", ataca quem está no alcance.
  function podeAgirMestre(S, u) {
    return !!u && S.fase === 'mestre' && !S.fim && !u.morto && u.lado === 'mestre' && u.tipo !== 'estrutura' && u.monstro !== 'ladrao'
      && !u.flags.dormente && !(u.atordoadoAte >= S.rodada) && (u.entrou < S.rodada || u.tipo === 'boss');
  }
  function alcanceMestre(S, u) { return podeAgirMestre(S, u) && !u.moveu && !u.agiu ? alcancaveis(S, u, u.mov) : new Map(); }
  function alvosMestre(S, u) { return podeAgirMestre(S, u) && !u.agiu ? vivos(S, 'jogador').filter((a) => dist(deChave(a.k), deChave(u.k)) <= u.alcance) : []; }
  function moverMestre(S, uid, k) {
    const u = porUid(S, uid); if (!alcanceMestre(S, u).has(k)) return false;
    fx(S, { t: 'move', uid: u.uid, de: u.k, para: k }); u.k = k; u.moveu = true;
    return true;
  }
  function atacarMestre(S, uid, alvoUid) {
    const u = porUid(S, uid), a = porUid(S, alvoUid);
    if (!u || !a || !alvosMestre(S, u).includes(a)) return false;
    u.agiu = true; u.moveu = true;
    atacar(S, u.uid, a.uid, { mestre: true });
    if (!S.fim && u.monstro === 'goraka' && !u.morto) vivos(S, 'jogador').filter((x) => dist(deChave(x.k), deChave(u.k)) === 1).forEach((x) => dano(S, x, 1, u, 'dano contínuo de Goraka'));
    limparMortos(S); checarFim(S);
    return true;
  }
  function encerrarTurnoMestre(S) {
    if (S.fim || S.fase !== 'mestre' || !S.mestreHumano) return false;
    // Goraka que não atacou ainda queima quem está colado nele (como na IA)
    vivos(S, 'mestre').filter((u) => u.monstro === 'goraka' && !u.agiu && !u.flags.dormente).forEach((u) => vivos(S, 'jogador').filter((x) => dist(deChave(x.k), deChave(u.k)) === 1).forEach((x) => dano(S, x, 1, u, 'dano contínuo de Goraka')));
    limparMortos(S);
    fecharTurnoMestre(S);
    return true;
  }
  function iaTropas(S) {
    const tropas = vivos(S, 'mestre').filter((u) => u.tipo !== 'estrutura' && u.monstro !== 'ladrao');
    for (const u of tropas) {
      if (S.fim || u.morto) continue;
      if (u.flags.dormente) { if (vivos(S, 'jogador').some((a) => dist(deChave(a.k), deChave(u.k)) <= 1)) { u.flags.dormente = false; log(S, `${u.nome} desperta! O castelo foi invadido.`, 'mestre'); } else continue; }
      if (u.atordoadoAte >= S.rodada) { log(S, `${u.nome} está atordoado.`); continue; }
      if (u.entrou >= S.rodada && u.tipo !== 'boss') continue; // recém-invocado não age
      const alvo = escolherAlvo(S, u); if (!alvo) break;
      if (dist(deChave(alvo.k), deChave(u.k)) > u.alcance) { u.moveu = false; moverRumo(S, u, alvo.k, u.mov); }
      const emAlcance = vivos(S, 'jogador').filter((a) => dist(deChave(a.k), deChave(u.k)) <= u.alcance).sort((a, b) => a.pe - b.pe);
      if (emAlcance.length) atacar(S, u.uid, (emAlcance.includes(alvo) ? alvo : emAlcance[0]).uid, { mestre: true });
      if (u.monstro === 'goraka') vivos(S, 'jogador').filter((a) => dist(deChave(a.k), deChave(u.k)) === 1).forEach((a) => dano(S, a, 1, u, 'dano contínuo de Goraka'));
    }
  }
  function fecharTurnoMestre(S) {
    if (S.fim) return;
    // ritual do Zero (C03)
    if (S.missao === 'c03' && !S.fim) {
      const z = S.lado === 'fantasma' ? herois(S).find((u) => u.heroi === 'zero') : vivos(S, 'mestre').find((u) => u.flags.zeroRitual);
      if (z && regiaoDe(z.k) === 'minaga' && z.reliquias.includes('origem')) { S.flags.ritual = (S.flags.ritual || 0) + 1; log(S, `O Ritual do Despertar avança: ${S.flags.ritual}/3.`, 'mestre'); } else if (S.lado === 'fantasma') S.flags.ritual = 0;
      if (S.flags.ritual >= 3) fim(S, S.lado === 'fantasma', S.lado === 'fantasma' ? 'Zero completou o Ritual do Despertar.' : 'Zero completou o Ritual do Despertar nas Ruínas.');
    }
    if (S.missao === 'c05' && !S.fim) controleRegioes(S);
    checarFim(S);
    if (!S.fim) iniciarTurnoJogador(S);
  }

  function controleRegioes(S) {
    Object.keys(S.controle).forEach((r) => {
      const j = vivos(S, 'jogador').some((u) => regiaoDe(u.k) === r), m = vivos(S, 'mestre').some((u) => regiaoDe(u.k) === r);
      if (j && !m) S.controle[r] = 'jogador'; else if (m && !j) S.controle[r] = 'mestre';
    });
    const nj = Object.values(S.controle).filter((v) => v === 'jogador').length, nm = Object.values(S.controle).filter((v) => v === 'mestre').length;
    log(S, `Domínio das regiões principais: grupo ${nj}/6 · Mestre ${nm}/6.`, 'sistema');
    if (nj >= 4) fim(S, true, 'O grupo domina 4 das 6 regiões principais.');
    else if (nm >= 4) fim(S, false, 'O Mestre domina 4 das 6 regiões principais.');
    const zero = herois(S).find((u) => u.herdeiro);
    const cla = S.suporte.some((id) => info(id).categoria === 'cla');
    S.flags.selo = zero && cla ? (S.flags.selo || 0) + 1 : 0;
    if (S.flags.selo) log(S, `Selo do Destino: ${S.flags.selo}/3.`, 'evento');
    if (S.flags.selo >= 3) { secundaria(S, 'selo', true); fim(S, true, 'O Selo do Destino foi ativado.'); }
  }

  function iniciarTurnoJogador(S) {
    S.rodada++;
    S.fase = 'jogador';
    S.unidades.forEach((u) => { u.moveu = false; u.agiu = false; u.ataquesExtra = 0; u.buffs = u.buffs.filter((b) => b.ate == null || b.ate >= S.rodada); if (u.expira != null && u.expira < S.rodada && !u.morto) { u.morto = true; log(S, `${u.nome} parte.`); } });
    herois(S).forEach((u) => { u.pe = Math.min(u.peMax, u.pe + 1); });
    if (!comprar(S)) { /* deck vazio não derrota no tabuleiro, só avisa */ }
    while (S.mao.length > MAX_MAO + 1) S.cemiterio.push(S.mao.shift());
    log(S, `Rodada ${S.rodada}. Fase de Preparação: o grupo compra 1 carta e cada herói recupera 1 PE.`, 'sistema');
    const M = GR.missoes.find((m) => m.id === S.missao);
    if (S.rodada > M.limite) fim(S, S.missao === 'c01' && S.flags.ladraoCaiu, S.missao === 'c01' && S.flags.ladraoCaiu ? 'O Contrato está a salvo.' : `O tempo acabou (limite de ${M.limite} rodadas).`);
  }

  function encerrarTurno(S) {
    if (S.fim || S.fase !== 'jogador' || S.pendente) return false;
    if (S.mao.length > MAX_MAO) { while (S.mao.length > MAX_MAO) S.cemiterio.push(S.mao.shift()); log(S, 'Fase Final: o grupo descarta até ficar com 6 cartas.'); }
    turnoMestre(S);
    return true;
  }

  function fim(S, venceu, motivo) {
    if (S.fim) return;
    S.fim = { venceu, motivo, rodada: S.rodada }; S.fase = 'fim';
    if (venceu && S.missao === 'c04' && S.rodada < 5) secundaria(S, 'rapido', true);
    log(S, (venceu ? 'VITÓRIA — ' : 'DERROTA — ') + motivo, 'fim');
  }
  function checarFim(S) {
    if (S.fim) return true;
    if (!herois(S).length && !S.unidades.some((u) => u.tipo === 'heroi' && !u.morto)) { fim(S, false, 'Quebra da Alma: todos os heróis caíram.'); return true; }
    if (S.missao === 'c01' && S.flags.ladraoCaiu && S.secundarias.find((s) => s.id === 'contrato').feito) fim(S, true, 'O Contrato de Almas foi entregue a John Vanberk.');
    if (S.missao === 'c02') {
      if ((S.flags.portais || 0) >= 3) objetivo(S, 'portais', true);
      const hs = herois(S);
      if ((S.flags.portais || 0) >= 3 && hs.length && hs.every((u) => regiaoDe(u.k) === 'valfendra')) { objetivo(S, 'trono', true); fim(S, true, 'A Estratégia do Trono foi ativada em Valfendra.'); }
    }
    if (S.missao === 'c03') {
      if (S.lado === 'fantasma' && !herois(S).some((u) => u.heroi === 'zero')) fim(S, false, 'Zero caiu antes de completar o ritual.');
      if (S.lado !== 'fantasma' && !vivos(S, 'mestre').some((u) => u.flags.zeroRitual)) { objetivo(S, 'zero', true); fim(S, true, 'Zero foi detido e o Ritual do Despertar foi impedido.'); }
    }
    if (S.missao === 'c04' && !vivos(S, 'mestre').some((u) => u.monstro === 'necromante')) { objetivo(S, 'necro', true); fim(S, true, 'O Necromante foi vencido.'); }
    if (S.missao === 'c05' && !vivos(S, 'mestre').some((u) => u.tipo === 'campeao')) fim(S, true, 'Os campeões inimigos caíram.');
    if (S.missao === 'c06' && S.objetivos.every((o) => o.feito)) fim(S, true, "O Vórtice caiu e Ulgor foi vencido. O Véu de Val'Zaruun se acalma.");
    if (S.missao === 'c07') {
      if ((S.flags.portais || 0) >= 3) objetivo(S, 'portais', true);
      const hs = herois(S);
      if ((S.flags.portais || 0) >= 3 && hs.length && hs.every((u) => regiaoDe(u.k) === 'selo')) { objetivo(S, 'selo', true); fim(S, true, 'Os portais foram selados e o Selo do Tempo voltou a prender Nokarion.'); }
    }
    return !!S.fim;
  }

  // ------------------------------------------------------------------ jogador automático (testes e "sugestão")
  function jogadaAuto(S) {
    // devolve a próxima ação sugerida para o grupo, ou {t:'fim'}
    if (S.pendente) return { t: 'pendente', escolha: alvoAuto(S, porUid(S, S.pendente.uid)) };
    const unidades = vivos(S, 'jogador').filter((u) => u.entrou < S.rodada);
    const destinoDe = (u) => {
      if (S.missao === 'c01' && S.objetos.length) return S.objetos[0].k;
      if (S.missao === 'c01' && u.reliquias.includes('contrato')) return centroK('aurelia');
      if (S.missao === 'c02' && (S.flags.portais || 0) >= 3) return centroK('valfendra');
      if (S.missao === 'c07' && (S.flags.portais || 0) >= 3) return centroK('selo');
      if (S.missao === 'c03' && S.lado === 'fantasma' && u.heroi === 'zero') return centroK('minaga');
      if (S.missao === 'c05') { const alvoR = Object.keys(S.controle).find((r) => S.controle[r] !== 'jogador'); if (alvoR && !vivos(S, 'mestre').length) return centroK(alvoR); }
      const alvo = vivos(S, 'mestre').filter((m) => m.lado === 'mestre' && !m.flags.dormente).sort((a, b) => dist(deChave(a.k), deChave(u.k)) - dist(deChave(b.k), deChave(u.k)))[0];
      return alvo ? alvo.k : centroK(MAPA.tab.regioes[0].id);
    };
    for (const u of unidades) {
      if (u.tipo === 'heroi' && !u.agiu) {
        for (const inst of S.mao) {
          if (motivoCarta(S, u, inst)) continue;
          const c = g(inst.id); const al = alvosCarta(S, u, inst);
          if (c.tipo === 'tecnica' && precisa(inst.id).inimigo) return { t: 'carta', uid: u.uid, carta: inst.uid, alvo: al.sort((a, b) => a.pe - b.pe)[0].uid };
          if (['equipamento', 'unidade', 'campo', 'suporte', 'armadilha'].includes(c.tipo) && u.pe > custoCarta(S, u, inst.id) + 4) return { t: 'carta', uid: u.uid, carta: inst.uid, alvo: c.tipo === 'equipamento' ? u.uid : null };
        }
      }
      if (podeAgir(S, u)) { const al = alvosAtaque(S, u).filter((a) => a.lado === 'mestre'); if (al.length) return { t: 'atacar', uid: u.uid, alvo: al.sort((a, b) => a.pe - b.pe)[0].uid }; }
      if (!u.moveu) {
        const dest = destinoDe(u); const opc = alcancaveis(S, u);
        let melhor = null, md = dist(deChave(u.k), deChave(dest));
        opc.forEach((_, k) => { const d = dist(deChave(k), deChave(dest)); if (d < md) { md = d; melhor = k; } });
        if (melhor) return { t: 'mover', uid: u.uid, k: melhor };
        u.moveu = true;
      }
    }
    return { t: 'fim' };
  }
  function executar(S, a) {
    if (a.t === 'mover') return mover(S, a.uid, a.k);
    if (a.t === 'atacar') return atacar(S, a.uid, a.alvo);
    if (a.t === 'carta') return jogarCarta(S, a.uid, a.carta, a.alvo);
    if (a.t === 'pendente') return resolverPendente(S, a.escolha);
    if (a.t === 'fim') return encerrarTurno(S);
    return false;
  }

  // ------------------------------------------------------------------ partida online (cooperativo e PvP)
  // Os dois aparelhos criam a mesma partida (mesma semente) e aplicam a mesma lista de ações, na ordem do servidor.
  // Cada ação diz quem a fez (0 = anfitrião, 1 = convidado); ação proibida para esse jogador é ignorada nos dois lados.
  // cfg.modo: 'coop' (os dois dividem os heróis contra o Mestre IA) | 'pvp' (cfg.herois_de comanda os heróis, o outro o Mestre).
  function criarOnline(cfg) {
    const S = criar(cfg);
    const heroisDe = cfg.herois_de === 1 ? 1 : 0;
    S.online = { modo: cfg.modo === 'pvp' ? 'pvp' : 'coop', heroisDe, prontos: [] };
    S.mestreHumano = S.online.modo === 'pvp';
    const donos = cfg.donos || [0, 1, 0];
    herois(S).forEach((u, i) => { u.dono = S.online.modo === 'pvp' ? heroisDe : (donos[i] === 1 ? 1 : 0); });
    return S;
  }
  function papel(S, quem) {
    const o = S.online || {};
    return { herois: o.modo === 'coop' || quem === o.heroisDe, mestre: o.modo === 'pvp' && quem !== o.heroisDe };
  }
  const meuHeroi = (S, u, quem) => !!u && u.lado === 'jogador' && !u.morto && u.dono === quem;
  function aplicarOnline(S, a, quem) {
    if (!S || !S.online || !a || S.fim) return false;
    const p = papel(S, quem), turnoHerois = S.fase === 'jogador';
    switch (a.t) {
      case 'mover': { const u = porUid(S, a.uid); return turnoHerois && p.herois && meuHeroi(S, u, quem) && u.entrou < S.rodada ? mover(S, a.uid, a.k) : false; }
      case 'atacar': { const u = porUid(S, a.uid); return turnoHerois && p.herois && meuHeroi(S, u, quem) ? atacar(S, a.uid, a.alvo) : false; }
      case 'carta': {
        const u = porUid(S, a.uid); if (!turnoHerois || !p.herois || !meuHeroi(S, u, quem)) return false;
        const antes = new Set(S.unidades.map((x) => x.uid));
        const ok = jogarCarta(S, a.uid, a.carta, a.alvo);
        if (ok) S.unidades.forEach((x) => { if (!antes.has(x.uid) && x.lado === 'jogador') x.dono = u.dono; });   // aliado invocado é de quem jogou
        return ok;
      }
      case 'pendente': { if (!S.pendente || !p.herois) return false; const u = porUid(S, S.pendente.uid); if (u && !meuHeroi(S, u, quem)) return false; resolverPendente(S, a.escolha || null); return true; }
      case 'pronto': {   // cooperativo: o turno acaba quando os dois estão prontos
        if (S.online.modo !== 'coop' || !turnoHerois || S.pendente) return false;
        if (!S.online.prontos.includes(quem)) S.online.prontos.push(quem);
        if (S.online.prontos.length < 2) return true;
        S.online.prontos = [];
        return encerrarTurno(S);
      }
      case 'despronto': { if (S.online.modo !== 'coop') return false; S.online.prontos = S.online.prontos.filter((x) => x !== quem); return true; }
      case 'fim_turno': return S.online.modo === 'pvp' && p.herois && turnoHerois ? encerrarTurno(S) : false;
      case 'm_mover': return p.mestre ? moverMestre(S, a.uid, a.k) : false;
      case 'm_atacar': return p.mestre ? atacarMestre(S, a.uid, a.alvo) : false;
      case 'm_fim': return p.mestre ? encerrarTurnoMestre(S) : false;
      case 'desistir': {
        const heroisPerdem = S.online.modo === 'coop' || p.herois;
        fim(S, !heroisPerdem, S.online.modo === 'coop' ? 'Um jogador abandonou a missão.' : (p.herois ? 'Quem comandava os heróis desistiu.' : 'Quem comandava o Mestre desistiu.'));
        S.fim.desistencia = quem;
        return true;
      }
      default: return false;
    }
  }
  // resumo do estado para conferir se os dois aparelhos estão iguais
  function assinatura(S) {
    let h = (S.seed >>> 0) ^ (S.rodada * 7919) ^ (S.uid * 104729);
    S.unidades.forEach((u) => { h = Math.imul(h ^ (u.uid * 31 + (u.morto ? 1 : 0) + (u.pe | 0) * 131), 16777619) >>> 0; h = Math.imul(h ^ String(u.k).length ^ (+String(u.k).replace(',', '') || 0), 2246822519) >>> 0; });
    return (h >>> 0).toString(36) + '.' + S.mao.length + '.' + S.log.length;
  }

  window.GuerraMotor = {
    criarOnline, aplicarOnline, papel, assinatura, alcanceMestre, alvosMestre, podeAgirMestre,
    MAPA, usarTabuleiro, hexXY, criar, mover, atacar, jogarCarta, encerrarTurno, resolverPendente, alcancaveis, alvosAtaque, alvosCarta, motivoCarta, custoCarta, podeAgir,
    P, R, vivos, herois, porUid, regiaoDe, hexesDaRegiao, deChave, axialOff, dist, nomeCarta, jogadaAuto, executar, precisa, info,
  };
})();
