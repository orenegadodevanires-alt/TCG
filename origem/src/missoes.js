(function (V) {
  'use strict';
  // Missões novas (N01–N96 de docs/CANONE_EXPANSAO.md §8) e a linguagem comum de condições e ações
  // usada por missões, falas de NPCs, lojas, rumores e obras.
  //
  // As 160 etapas do roteiro continuam sendo o caminho principal (S.step). As missões novas ficam em
  // S.missoes[id] = { estado: 'ativa'|'feita', prog: { objetivo: n }, desde } e são registradas pelos
  // eventos do jogo (examinar, falar, entregar, matou, doc, item, escuta, zona, compra). A recompensa é
  // dada uma vez só (V.estado.uma), então recarregar, sair da sala ou repetir o gesto nunca duplica.
  //
  // Condição (objeto, todos os campos precisam valer; lista = basta uma):
  //   { flag, semFlag, passoMin, passoMax, missao: 'N80', estado: 'ativa'|'feita'|'nova'|'nao_feita',
  //     item, semItem, mat: {id: n}, doc, ouro, hora: [h0, h1], noite, aberto: 'loja', obra: ['id', estagio],
  //     nivelMin, classe: 'gatuno', promo: 'gatuno' (prova feita), titulo: 'sicario' }
  // Ação (objeto ou lista):
  //   { flag, tira: 'flag', inicia: 'N80', obj: ['N80', 'objetivo', n], conclui: 'N80', da: 'item' | ['item', n],
  //     toma: 'item' | ['item', n], tiraMat: {id: n}, ouro: n, xp: n, pista: [id, texto], lembra: [npc, fato],
  //     confianca: [npc, n], emite: [nome, dados], loja: 'id', armazem: true, arsenal: true, toast: texto, evento: 'V.EVENTS'}
  const MS = (V.missoes = {});
  const E = () => V.estado;

  // ---------- condições ----------
  V.cond = function (G, c) {
    if (!c) return true;
    if (Array.isArray(c)) return c.some((x) => V.cond(G, x));
    const S = G.S, f = S.flags;
    if (c.flag && !(Array.isArray(c.flag) ? c.flag.every((k) => f[k]) : f[c.flag])) return false;
    if (c.semFlag && (Array.isArray(c.semFlag) ? c.semFlag.some((k) => f[k]) : f[c.semFlag])) return false;
    if (c.passoMin != null && S.step < c.passoMin) return false;
    if (c.passoMax != null && S.step > c.passoMax) return false;
    if (c.missao) { const st = MS.estado(S, c.missao), q = c.estado || 'feita';
      if (q === 'nao_feita' ? st === 'feita' : q === 'nova' ? st !== 'nova' : st !== q) return false; }
    if (c.item && !MS.tem(S, c.item, c.n || 1)) return false;
    if (c.semItem && MS.tem(S, c.semItem)) return false;
    if (c.mat) for (const k in c.mat) if ((S.mats[k] || 0) < c.mat[k]) return false;
    if (c.doc && !S.docs.includes(c.doc)) return false;
    if (c.ouro != null && (S.gold || 0) < c.ouro) return false;
    if (c.hora) { const h = V.mundo.hora(S).h, [a, b] = c.hora; if (a <= b ? (h < a || h >= b) : (h < a && h >= b)) return false; }
    if (c.noite != null && V.mundo.noite(S) !== c.noite) return false;
    if (c.aberto && V.vida && !V.vida.aberto(G, c.aberto)) return false;
    if (c.obra && V.vida && (V.vida.estagio(G, c.obra[0]) < c.obra[1])) return false;
    if (c.pista && !(E() && E().temPista(S, c.pista))) return false;
    if (c.feito && !(E() && [].concat(c.feito).every((k) => E().feito(S, k)))) return false;   // marcos únicos (visto_<ponto>, escuta_<id>)
    if (c.sabe && !(E() && E().sabe(S, c.sabe[0], c.sabe[1]))) return false;          // memória de NPC: [npc, fato]
    if (c.naoSabe && E() && E().sabe(S, c.naoSabe[0], c.naoSabe[1])) return false;
    if (c.rumor && !(S.mundo && S.mundo.rumores && S.mundo.rumores[c.rumor] != null)) return false;
    // classes e títulos (src/classes.js): nível de base, classe atual, prova feita, título conquistado
    if (c.nivelMin != null && (S.level || 1) < c.nivelMin) return false;
    if (c.classe && (V.classeZero ? V.classeZero(G) : S.classe) !== c.classe) return false;
    if (c.promo && !(S.provas && S.provas[c.promo] && S.provas[c.promo].feita)) return false;
    if (c.titulo && !(Array.isArray(S.titulos) && S.titulos.includes(c.titulo))) return false;
    return true;
  };
  MS.tem = (S, id, n) => (S.inv.filter((i) => i.id === id).reduce((a, i) => a + (i.n || 1), 0)) >= (n || 1);

  // ---------- ações ----------
  V.acao = function (G, a, ctx) {
    if (!a) return;
    if (Array.isArray(a)) { for (const x of a) V.acao(G, x, ctx); return; }
    const S = G.S;
    if (a.flag) for (const k of [].concat(a.flag)) S.flags[k] = true;
    if (a.tira) for (const k of [].concat(a.tira)) delete S.flags[k];
    if (a.inicia) MS.inicia(G, a.inicia);
    if (a.obj) MS.avanca(G, a.obj[0], a.obj[1], a.obj[2] || 1);
    if (a.conclui) MS.conclui(G, a.conclui);
    if (a.da) {
      const [id, n] = [].concat(a.da), d = V.itemDef(id); let fora = 0;
      for (let i = 0; i < (n || 1); i++) {
        if (d && d.mat && V.MATS[id]) { S.mats[id] = (S.mats[id] || 0) + 1; continue; }
        // bolsa cheia: vai para o armazém quando houver; senão Zero larga o que menos importa (item de história) ou fica sem
        // sem armazém, o que não cabe cai no chão aos pés de Zero (antes sumia: a peça única de um chefe se perdia)
        if (!G.giveItem(id, true, d && (d.type === 'quest' || d.type === 'key'))) { if (V.economia && V.economia.temArmazem(G) && V.economia.guardaNoArmazem(G, id, 1)) fora++; else if (V.economia && V.economia.noChao(G, id)) fora += 100; else fora += 10000; }
      }
      G.toast('Recebeu: ' + (d ? d.name : id) + (n > 1 ? ' ×' + n : '') + (fora >= 10000 ? ' (sem espaço na bolsa)' : fora >= 100 ? ' (bolsa cheia: ficou no chão)' : fora ? ' (foi para o armazém)' : ''));
      if (V.audio) V.audio.play('pickup');
    }
    if (a.toma) { const [id, n] = [].concat(a.toma); MS.toma(G, id, n || 1); }
    if (a.tiraMat) for (const k in a.tiraMat) S.mats[k] = Math.max(0, (S.mats[k] || 0) - a.tiraMat[k]);
    if (a.ouro) { if (a.ouro > 0) G.addGold(a.ouro); else S.gold = Math.max(0, (S.gold || 0) + a.ouro); }
    if (a.xp) G.giveXp(a.xp, a.porque || null);
    if (a.pista && E()) E().pista(G, a.pista[0], a.pista[1]);
    if (a.lembra && E()) E().lembra(S, a.lembra[0], a.lembra[1]);
    if (a.confianca && E()) E().confianca(S, a.confianca[0], a.confianca[1]);
    if (a.emite && E()) E().emite(G, a.emite[0], a.emite[1]);
    if (a.toast) G.toast(a.toast);
    if (a.passo) G.avancaMundo(a.passo);
    if (a.evento && V.EVENTS[a.evento]) V.EVENTS[a.evento](G, ctx);
    if (a.loja && V.economia) V.economia.abreLoja(G, a.loja);
    if (a.armazem && V.economia) V.economia.abreArmazem(G);
    if (a.arsenal && V.economia) V.economia.abreArsenal(G);
    if (a.obraInicia && V.vida) V.vida.iniciaObra(G, a.obraInicia);
    if (a.cura) { S.hp = Math.min(S.maxHp, S.hp + a.cura); G.toast('Vida: +' + Math.round(a.cura)); }
    if (a.energia) { S.energia = Math.min(100, (S.energia == null ? 100 : S.energia) + a.energia); G.exaust = 0; G.toast('SP: +' + a.energia); }
    if (a.tocha) { S.tocha = Math.max(S.tocha || 0, a.tocha); G.toast('Luz: ' + a.tocha + ' s'); }
    if (a.zeraObj) { const m = S.missoes && S.missoes[a.zeraObj[0]]; if (m && m.estado === 'ativa') m.prog[a.zeraObj[1]] = 0; }
    if (a.fumaca && V.fx && V.fx.emit) { const P = G.player; V.fx.emit('dust', P.x + P.w / 2 + P.face * 30, P.y + 30, { n: 14, spread: 30 }); G.shake(0.15); }
    if (a.esperar) { V.mundo.init && V.mundo.init(S); S.min += a.esperar * 60; if (S.min >= 24 * 60) { S.min -= 24 * 60; S.dia++; } if (V.mundo.reposiciona) V.mundo.reposiciona(G, true); if (E()) E().emite(G, 'hora', { h: V.mundo.hora(S).h, dia: S.dia }); }
    if (a.encomendas && V.economia) V.economia.abreEncomendas(G, a.encomendas);
    if (a.ranking && V.economia) V.economia.abreRanking(G);
    if (a.recomeco && V.economia) V.economia.recomeca(G);
    if (a.diz) G.say([].concat(a.diz).map((t) => (typeof t === 'string' ? { text: t } : t)));
    if (a.sala) { const [sala, sp] = a.sala; G.changeRoom(sala, sp); }
    if (a.doc) { const S2 = G.S; if (!S2.docs.includes(a.doc)) S2.docs.push(a.doc); if (E()) E().emite(G, 'doc', { id: a.doc }); if (V.ui && V.ui.openDoc) V.ui.openDoc(a.doc); }
  };
  // tira n unidades de um item (pilhas inclusive), sem tocar no equipado se houver outro
  MS.toma = function (G, id, n) {
    const S = G.S; let falta = n;
    for (const it of S.inv.slice().sort((a, b) => (a.uid === S.equip) - (b.uid === S.equip))) {
      if (it.id !== id || falta <= 0) continue;
      const q = it.n || 1, usa = Math.min(q, falta); falta -= usa;
      if (q - usa <= 0) G.removeItem(it.uid); else it.n = q - usa;
    }
    return falta <= 0;
  };

  // ---------- missões ----------
  MS.def = (id) => (V.MISSOES || {})[id];
  MS.estado = (S, id) => { const m = S.missoes && S.missoes[id]; return m ? m.estado : 'nova'; };
  // pode começar agora? (ordem da cronologia: abre depois da etapa 'entre[0]')
  MS.disponivel = function (G, id) {
    const d = MS.def(id); if (!d) return false;
    if (MS.estado(G.S, id) !== 'nova') return false;
    if (d.entre && G.S.step < d.entre[0]) return false;
    return V.cond(G, d.abre);
  };
  MS.inicia = function (G, id) {
    const S = G.S, d = MS.def(id); if (!d) return false;
    E().init(S);
    if (S.missoes[id]) return false;
    if (!MS.disponivel(G, id)) return false;
    S.missoes[id] = { estado: 'ativa', prog: {}, desde: E().agora(S) };
    G.toast((d.obrig ? 'Missão: ' : 'Missão opcional: ') + d.titulo);
    E().emite(G, 'missao_inicia', { id });
    MS.confere(G, id);                // objetivos que já estavam cumpridos antes de começar
    return true;
  };
  MS.prog = (S, id, obj) => ((S.missoes[id] && S.missoes[id].prog[obj]) || 0);
  MS.avanca = function (G, id, obj, n) {
    const S = G.S, m = S.missoes && S.missoes[id]; if (!m || m.estado !== 'ativa') return;
    const d = MS.def(id), o = d.objetivos.find((x) => x.id === obj); if (!o) return;
    const antes = m.prog[obj] || 0, alvo = o.n || 1; if (antes >= alvo) return;
    m.prog[obj] = Math.min(alvo, antes + (n || 1));
    if (m.prog[obj] >= alvo && o.texto) G.toast('✓ ' + o.texto);
    MS.confere(G, id);
  };
  // objetivo por condição (estado do mundo) conta sozinho
  MS.confere = function (G, id) {
    const S = G.S, m = S.missoes[id], d = MS.def(id); if (!m || m.estado !== 'ativa' || !d) return;
    for (const o of d.objetivos) if (o.se && !(m.prog[o.id] >= (o.n || 1)) && V.cond(G, o.se)) m.prog[o.id] = o.n || 1;
    if (d.objetivos.every((o) => (m.prog[o.id] || 0) >= (o.n || 1))) MS.conclui(G, id);
  };
  MS.conclui = function (G, id) {
    const S = G.S, d = MS.def(id); if (!d) return;
    const m = S.missoes[id] || (S.missoes[id] = { estado: 'ativa', prog: {}, desde: E().agora(S) });
    if (m.estado === 'feita') return;
    m.estado = 'feita'; m.fim = E().agora(S); S.flags['mis_' + id] = true;
    E().uma(G, 'recompensa_' + id, () => {
      G.toast('Missão concluída: ' + d.titulo);
      V.acao(G, d.recompensa);
    });
    E().emite(G, 'missao_feita', { id });
  };
  // eventos do mundo -> objetivos (examinar, falar, entregar, escuta, zona, compra, matou, doc, item)
  const TIPOS = ['examinar', 'falar', 'entregar', 'escuta', 'zona', 'compra', 'matou', 'doc', 'item', 'tocar', 'furtivo', 'rumor'];
  MS.ouve = function (G, tipo, alvo, n) {
    const S = G.S; if (!S.missoes) return;
    for (const id in S.missoes) {
      const m = S.missoes[id]; if (m.estado !== 'ativa') continue;
      const d = MS.def(id); if (!d) continue;
      for (const o of d.objetivos) {
        if (o.tipo !== tipo) continue;
        // alvo pode vir com mais de um nome (monstro: espécie e id); basta um bater, e conta uma vez só
        if (o.alvo && ![].concat(alvo).some((a) => (Array.isArray(o.alvo) ? o.alvo.includes(a) : o.alvo === a || (o.alvo instanceof RegExp && o.alvo.test(a))))) continue;
        if (o.sala && G.room && G.room.id !== o.sala) continue;
        MS.avanca(G, id, o.id, n || 1);
      }
    }
  };
  MS.instala = function () {
    if (MS._ok || !V.estado) return; MS._ok = true;
    for (const t of TIPOS) if (t !== 'matou') V.estado.on(t, (G, d) => MS.ouve(G, t, d.id || d.kind, d.n));
    // morte de monstro: um ouvinte só (antes eram dois, e cada morte contava duas vezes nos objetivos sem alvo
    // ou quando o monstro não tinha id); o alvo pode ser a espécie (kind) ou o id do monstro
    V.estado.on('matou', (G, d) => { const k = (d.e && d.e.kind) || d.kind, i = d.id || (d.e && d.e.id); const al = [k, i].filter((x) => x != null); if (al.length) MS.ouve(G, 'matou', al, d.n); });
    // missões que começam sozinhas ao entrar no lugar (auto) ou quando a condição vale
    V.estado.on('entrou', (G) => MS.revisa(G));
    V.estado.on('hora', (G) => MS.revisa(G));
    V.estado.on('missao_feita', (G) => MS.revisa(G));
    // objetivo por condição (item na bolsa, materiais, documento) confere sozinho a cada segundo: antes só ao entrar
    // numa sala, na virada da hora ou no gesto da própria missão, e um trapo vindo de outro lugar (loja, saque, chão)
    // deixava "O Que Eles Jogam Fora" aberta (relato do autor, 14/11)
    const G0 = V.game;
    if (G0 && G0.frame && !G0.frame._ms) {
      const fr = G0.frame; let acc = 0;
      G0.frame = function (dt) {
        const r = fr.apply(this, arguments); acc += dt || 0;
        if (acc >= 1) { acc = 0; const S = G0.S; if (S && S.missoes && G0.scene === 'play') for (const id in S.missoes) if (S.missoes[id].estado === 'ativa') MS.confere(G0, id); }
        return r;
      };
      G0.frame._ms = true;
    }
  };
  MS.revisa = function (G) {
    const S = G.S; if (!V.MISSOES || !S) return;
    E().init(S);
    for (const id in V.MISSOES) {
      const d = V.MISSOES[id];
      if (d.auto && MS.estado(S, id) === 'nova' && (!d.sala || (G.room && [].concat(d.sala).includes(G.room.id))) && MS.disponivel(G, id)) MS.inicia(G, id);
      else if (MS.estado(S, id) === 'ativa') MS.confere(G, id);
    }
  };
  // lista para o diário
  MS.lista = function (S) {
    const out = []; if (!V.MISSOES) return out;
    for (const id in V.MISSOES) { const st = MS.estado(S, id); if (st !== 'nova') out.push({ id, d: V.MISSOES[id], st, m: S.missoes[id] }); }
    return out.sort((a, b) => (a.st === 'ativa' ? 0 : 1) - (b.st === 'ativa' ? 0 : 1) || (b.m.desde || 0) - (a.m.desde || 0));
  };
  MS.total = () => Object.keys(V.MISSOES || {}).filter((k) => !V.MISSOES[k].encomenda).length;   // encomendas ao ferreiro não contam
})((window.V = window.V || {}));
