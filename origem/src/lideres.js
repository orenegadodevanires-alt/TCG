// Líderes dos clãs (pedido do autor, 13/11; dados em data/lideres.js):
//   - agenda: a cada mudança de hora (e ao entrar na sala), quem está naquele posto aparece; quem não está, some.
//     Durante a Missão I (N88, N89) ninguém aparece na Ordem;
//   - sentado: o líder fica à mesa de trabalho, na altura do assento do trono, com a mesa desenhada na frente
//     (a pose "Sit" do autor é no chão; com o trono atrás e a mesa na frente, vira "sentado trabalhando");
//   - condições novas: { obj: [missão, objetivo] } (etapa cumprida), { depois: missão } (a anterior está feita),
//     { presente: [ids] } (quem fala está na sala); ação nova: { respeito: n };
//   - S.flags.esteve_<sala> ao entrar em qualquer sala (objetivos de "ir até");
//   - Blade na Casa Fozag na hora da ceia (a partir da etapa 97).
(function (V) {
  'use strict';
  const LD = (V.lideres = {});
  const hora = (G) => (V.mundo && G.S ? V.mundo.hora(G.S).h : 12);
  const dentro = (h, a, b) => (b > 24 ? h >= a || h < b - 24 : h >= a && h < b);
  LD.missaoI = (S) => ['N88', 'N89'].some((k) => S.missoes && S.missoes[k] && S.missoes[k].estado === 'ativa');
  // onde cada um está agora: { chave: [sala, tx, opts] } ou nada
  LD.onde = function (G, k) {
    const L = V.LIDERES[k], h = hora(G);
    for (const p of L.postos) if (dentro(h, p[2], p[3])) { if (p[0] === 'or_conselho' && LD.missaoI(G.S)) return null; return p; }
    return null;
  };
  LD.ordena = function (G) {      // mesas da frente vão para o fim da lista (desenhadas depois de quem está atrás delas)
    const fr = G.ents.filter((e) => e.def && e.def.frente);
    if (!fr.length) return; G.ents = G.ents.filter((e) => !(e.def && e.def.frente)).concat(fr);
  };
  LD.poe = function (G) {
    if (!G.room || !V.makeEntity) return;
    const sala = G.room.id; let mudou = false;
    for (const k in V.LIDERES) {
      const L = V.LIDERES[k], p = LD.onde(G, k), ja = G.ents.find((e) => e.kind === 'pessoa' && e.npc === L.npc);
      const deve = p && p[0] === sala;
      if (ja && (!deve || ja._posto !== p)) { ja.gone = true; ja.removed = true; G.ents = G.ents.filter((e) => e !== ja); mudou = true; }
      if (deve && !(ja && ja._posto === p)) {
        const o = p[4] || {};
        const e = V.makeEntity({ type: 'pessoa', id: L.npc, npc: L.npc, tx: p[1], ty: 10, falas: o.falas || k + '_ordem', face: o.face || 1, olha: !o.sentado }, G);
        if (!e) continue;
        e._posto = p; e.sentado = !!o.sentado; if (o.sentado) { e.sobe = o.sobe || 36; e.y -= e.sobe; e.face = o.face || 1; }
        G.ents.push(e); mudou = true;
      }
    }
    // Blade na ceia da Casa Fozag
    const B = V.BLADE_CASA, hb = hora(G), blade = G.ents.find((e) => e.id === 'fz_blade');
    const bDeve = B && sala === B.sala && (G.S.step || 0) >= B.passo && dentro(hb, B.h[0], B.h[1]);
    if (blade && !bDeve) { G.ents = G.ents.filter((e) => e !== blade); mudou = true; }
    if (!blade && bDeve) { const e = V.makeEntity({ type: 'pessoa', id: 'fz_blade', npc: 'fz_blade', tx: B.tx, ty: 10, falas: 'fz_blade', face: -1 }, G); if (e) { G.ents.push(e); G.S.flags.viu_blade_casa = true; mudou = true; } }
    if (mudou) LD.ordena(G);
  };
  LD.instala = function () {
    const G = V.game; if (!G || LD._ok) return; LD._ok = true;
    // condições e ações novas
    const cond = V.cond;
    V.cond = function (G2, c) {
      if (c && !Array.isArray(c) && (c.obj || c.depois || c.presente)) {
        const S = G2.S;
        if (c.obj) { const m = S.missoes && S.missoes[c.obj[0]], d = V.MISSOES[c.obj[0]], o = d && d.objetivos.find((x) => x.id === c.obj[1]); if (!m || !o || !((m.prog && m.prog[c.obj[1]]) >= (o.n || 1))) return false; }
        if (c.depois && !(S.missoes && S.missoes[c.depois] && S.missoes[c.depois].estado === 'feita')) return false;
        if (c.presente && !c.presente.every((id) => G2.ents.some((e) => e.id === id && !e.gone))) return false;
        const resto = Object.assign({}, c); delete resto.obj; delete resto.depois; delete resto.presente;
        return cond.call(this, G2, resto);
      }
      return cond.apply(this, arguments);
    };
    const ac = V.acao;
    V.acao = function (G2, a) {
      if (a && !Array.isArray(a) && a.respeito && V.respeito) V.respeito.ganha(G2, a.respeito, 'serviço à Ordem');
      return ac.apply(this, arguments);
    };
    for (const k in ac) if (!(k in V.acao)) V.acao[k] = ac[k];
    const lr = G.loadRoom;
    G.loadRoom = function () {
      const r = lr.apply(this, arguments);
      try { if (G.room && G.S) { G.S.flags['esteve_' + G.room.id] = true; LD.poe(G); LD._h = hora(G); } } catch (e) { console.error(e); }
      return r;
    };
    const up = G.update;
    G.update = function (dt) {
      const r = up.apply(this, arguments);
      try { if (G.S && G.room) { const h = hora(G); if (h !== LD._h) { LD._h = h; LD.poe(G); if (V.missoes) V.missoes.revisa(G); } } } catch (e) { console.error(e); }
      return r;
    };
  };
})((window.V = window.V || {}));
