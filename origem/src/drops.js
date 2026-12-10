window.V = window.V || {};
// Drops pela raridade (versão 2.8.2; tabela em data/drops_raridade.js). Roda depois que as rotas, a Torre e as
// bolsas/cintos montaram as tabelas: acrescenta os drops que faltavam e ajusta cada chance pela raridade do item e
// pela categoria da criatura. Guarda a chance antiga em d.antes (auditoria).
(function (V) {
  'use strict';
  const DR = (V.drops = { mudou: 0, novos: 0 });
  DR.raridade = function (id) {
    const W = V.WEAPONS && V.WEAPONS[id], it = V.itemDef ? V.itemDef(id) : V.ITEMS[id];
    if (W) return { trilha: 'arma', r: W.rarity || 'comum' };
    if (it && (it.type === 'equip' || it.type === 'bolsa')) return { trilha: 'equip', r: it.grau || 'comum' };
    if ((V.MATS && V.MATS[id]) || (it && it.type === 'material')) {
      const fix = V.MAT_RARIDADE && V.MAT_RARIDADE[id]; if (fix) return { trilha: 'material', r: fix };
      const v = V.economia ? V.economia.valor(id) : 0;
      return { trilha: 'material', r: v <= 3 ? 'comum' : v <= 6 ? 'incomum' : v <= 11 ? 'rara' : v <= 15 ? 'especial' : 'lendaria' };
    }
    return null;   // comida, água, consumível, missão: não entram na regra
  };
  DR.categoria = function (k) {
    const E = V.ENEMIES[k] || {};
    if (E.chefe === true || E.boss || E.tcCat === 'chefe' || E.rotaCat === 'chefe') return 'chefe';
    if (/elite/.test(k) || E.classe === 'subchefe' || E.classe === 'elite' || E.tcCat === 'elite' || E.tcCat === 'raro' || E.rotaCat === 'elite' || E.mini) return 'elite';
    return 'comum';
  };
  DR.chance = function (k, id) {
    const R = DR.raridade(id), T = V.DROP_RARIDADE; if (!R || !T) return null;
    const base = T[R.trilha][R.r]; if (base == null) return null;
    return Math.min(1, +(base * T.mult[DR.categoria(k)]).toFixed(4));
  };
  const trofeus = () => new Set(Object.values((V.bolsas && V.bolsas.TROFEUS) || {}).flat());
  DR.aplica = function () {
    if (!V.ENEMIES || !V.DROP_RARIDADE) return;
    // cada criatura com a sua tabela (algumas nascem de Object.assign de outra e dividiam o mesmo vetor)
    for (const k in V.ENEMIES) V.ENEMIES[k].drops = (V.ENEMIES[k].drops || []).map((d) => Object.assign({}, d));
    for (const [k, item] of V.DROPS_NOVOS || []) {
      const E = V.ENEMIES[k]; if (!E || !(V.itemDef(item) || (V.MATS && V.MATS[item]))) continue;
      E.drops = E.drops || []; if (!E.drops.some((d) => d.item === item)) { E.drops.push({ item, chance: 0 }); DR.novos++; }
    }
    const TR = trofeus();
    for (const k in V.ENEMIES) for (const d of V.ENEMIES[k].drops || []) {
      if (TR.has(d.item) && d.chance >= 1) continue;                                         // troféu da 1ª vitória
      const cat = DR.categoria(k);
      if (cat === 'chefe' && d.chance >= 1) continue;                                         // assinatura do chefe
      const c = DR.chance(k, d.item); if (c == null || c === d.chance) continue;
      d.antes = d.chance; d.chance = c; DR.mudou++;
    }
  };
  // material que cai no chão: precisa de ficha de item (nome, ícone, prompt) e vai para os materiais (S.mats), como na
  // loja — antes, uma garra no chão travava o jogo ao ser pega (2.8.2: material puro, sem ficha de item)
  DR.fichas = function () {
    for (const k in V.ENEMIES) for (const d of V.ENEMIES[k].drops || []) {
      const id = d.item; if (V.ITEMS[id] || V.WEAPONS[id] || !V.MATS[id]) continue;
      const M = V.MATS[id];
      V.ITEMS[id] = { name: M.name, type: 'material', mat: true, valor: V.economia ? V.economia.valor(id) : 0, desc: M.desc || 'Material de forja e de costura.' };
    }
  };
  DR.ehMat = (id) => { const d = V.itemDef(id); return !!(d && d.mat && V.MATS && V.MATS[id]); };
  function pegaMat() {
    const G = V.game; if (!G || G._pegaMat) return; G._pegaMat = true;
    const pk = G.pickup;
    G.pickup = function (id, ent) {
      if (DR.ehMat(id) && !(ent && (ent.doc || ent.story))) {
        const S = G.S; S.mats = S.mats || {}; S.mats[id] = (S.mats[id] || 0) + 1;
        G.toast('Pegou: ' + V.MATS[id].name + ' (' + S.mats[id] + ')'); if (V.audio) V.audio.play('pickup');
        if (V.estado) V.estado.emite(G, 'item', { id, mat: true });
        if (ent && ent.step) G.avancaMundo(ent.step + 1);
        return true;
      }
      return pk.apply(this, arguments);
    };
  }
  DR.instala = function () { if (DR._ok) return; DR._ok = true; DR.aplica(); DR.fichas(); pegaMat(); };
})(window.V);
