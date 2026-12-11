(function (V) {
  'use strict';
  // Equipamento e forja (dados em data/equipamento.js; estrutura de Rusty Axe, números nossos).
  //
  //  - S.equipado[slot] = { id, apr }: peças vestidas saem da bolsa (não ocupam espaço);
  //  - arma (S.equip) e segunda arma (S.equip2) continuam sendo itens da bolsa por dentro (missões e
  //    desgaste procuram a arma ali), mas NÃO contam na ocupação: G.slots() soma as armas equipadas;
  //  - equipar troca direto (a peça que sai vai para o fim da bolsa, sem pedir espaço livre);
  //    desequipar com a bolsa cheia não faz nada e avisa;
  //  - anel e arma: primeiro espaço livre; com os dois ocupados, o jogador escolhe qual trocar;
  //  - atributos somados por espaço, com teto por atributo; aprimoramento sobre o valor base, arredondado;
  //  - vestir não muda a aparência de Zero (nada aqui toca no desenho do personagem).
  const EQ = (V.equipamento = {});
  const SL = () => V.EQUIP_SLOTS, F = () => V.FORJA;
  const def = (id) => V.itemDef(id) || {};
  EQ.ehPeca = (id) => def(id).type === 'equip';
  EQ.ehEquipavel = (id) => EQ.ehPeca(id) || V.isWeapon(id);
  EQ.grau = (id) => { const d = def(id); return V.GRAUS[d.grau || d.rarity] ? (d.grau || d.rarity) : 'comum'; };
  EQ.cor = (id) => V.GRAUS[EQ.grau(id)].cor;
  EQ.nivel = (id) => { const d = def(id); return d.nivel || d.minLevel || 1; };
  EQ.slotsDe = (id) => { const d = def(id); if (V.isWeapon(id)) return ['arma', 'arma2']; if (d.slot === 'anel') return ['anel', 'anel2']; return d.slot ? [d.slot] : []; };
  EQ.init = (S) => { if (!S.equipado) S.equipado = {}; if (S.equip2 === undefined) S.equip2 = null; if (!S.aprGuardado) S.aprGuardado = {}; return S; };

  // ---------- o que ocupa cada espaço ----------
  // devolve { id, apr, uid? } (arma: o item da bolsa) ou null
  EQ.noEspaco = function (G, slot) {
    const S = EQ.init(G.S);
    if (slot === 'arma' || slot === 'arma2') { const it = G.find(slot === 'arma' ? S.equip : S.equip2); return it ? it : null; }
    return S.equipado[slot] || null;
  };
  EQ.armasEquipadas = (S) => S.inv.filter((i) => i.uid === S.equip || (S.equip2 != null && i.uid === S.equip2)).length;
  EQ.naBolsa = (S) => S.inv.filter((i) => i.uid !== S.equip && !(S.equip2 != null && i.uid === S.equip2));
  EQ.cap = (S) => V.economia.slots(S);
  EQ.bolsaCheia = (S) => EQ.naBolsa(S).length >= EQ.cap(S);

  // ---------- atributos ----------
  EQ.atribDe = function (id, apr) {
    const d = def(id), o = {}; if (!d.at) return o;
    for (const k in d.at) o[k] = apr ? Math.ceil(d.at[k] * (1 + F().ganhoPeca * apr) - 1e-9) : d.at[k];   // arredonda para cima: o +1 sempre aparece
    return o;
  };
  EQ.danoArma = (id, apr) => Math.round((V.WEAPONS[id] ? V.WEAPONS[id].dmg : 0) * (1 + F().ganhoArma * (apr || 0)));
  EQ.total = function (S) {
    EQ.init(S); const t = {}; for (const k in V.EQUIP_ATRIB) t[k] = 0;
    for (const s of SL()) { const p = S.equipado[s.id]; if (!p) continue; const a = EQ.atribDe(p.id, p.apr); for (const k in a) t[k] = (t[k] || 0) + a[k]; }
    for (const k in t) t[k] = Math.min(V.EQUIP_ATRIB[k].teto, t[k]);
    return t;
  };
  // vida máxima: o bônus das peças entra e sai de S.maxHp (S.eqVida lembra quanto já foi somado)
  EQ.recalcula = function (G) {
    const S = G.S, v = EQ.total(S).vida || 0, d = v - (S.eqVida || 0);
    if (d) { S.maxHp += d; S.hp = Math.max(1, Math.min(S.maxHp, S.hp + Math.max(0, d))); S.eqVida = v; }
  };

  // ---------- equipar / desequipar ----------
  // devolve null (feito), uma mensagem, ou { escolha: [slotA, slotB] } quando os dois espaços estão ocupados
  EQ.equipa = function (G, uid, alvo) {
    const S = EQ.init(G.S), it = G.find(uid); if (!it) return 'Item não encontrado.';
    if (!EQ.ehEquipavel(it.id)) return 'Isso não se veste.';
    const nv = EQ.nivel(it.id); if (S.level < nv) return 'Requer nível ' + nv + ' (Zero: ' + S.level + ').';
    const op = EQ.slotsDe(it.id);
    if (V.isWeapon(it.id)) {
      if (it.uid === S.equip || it.uid === S.equip2) return 'Já está equipada.';
      return EQ.equipaArma(G, uid, alvo);
    }
    let s = alvo || op.find((x) => !S.equipado[x]) || (op.length > 1 ? null : op[0]);
    if (!s) return { escolha: op };
    const velho = S.equipado[s];
    S.inv = S.inv.filter((i) => i.uid !== uid);
    S.equipado[s] = { id: it.id, apr: it.apr || 0 };
    if (velho) S.inv.push({ uid: S.uid++, id: velho.id, apr: velho.apr || 0, n: 1 });   // a que sai vai para o fim da bolsa
    EQ.recalcula(G); G.toast('Vestiu: ' + def(it.id).name + (velho ? ' (guardou ' + def(velho.id).name + ')' : ''));
    if (V.estado) V.estado.emite(G, 'equipou', { id: it.id, slot: s });
    if (V.audio) V.audio.play('ui'); return null;
  };
  EQ.tira = function (G, slot) {
    if (slot === 'arma2' && EQ.maosOcupadas(G)) slot = 'arma';       // a arma de duas mãos também "está" no segundo espaço
    const S = EQ.init(G.S), p = EQ.noEspaco(G, slot); if (!p) return 'Espaço vazio.';
    if (EQ.bolsaCheia(S)) return 'Bolsa cheia: libere um espaço para tirar.';
    if (slot === 'arma') { S.equip = null; G.toast('Mãos livres.'); }
    else if (slot === 'arma2') { S.equip2 = null; G.toast('Segunda arma guardada na bolsa.'); }
    else { delete S.equipado[slot]; S.inv.push({ uid: S.uid++, id: p.id, apr: p.apr || 0, n: 1 }); EQ.recalcula(G); G.toast('Tirou: ' + def(p.id).name); }
    if (V.audio) V.audio.play('ui'); return null;
  };
  // ---------- mãos: uma ou duas (prompt 6, seção 3) ----------
  // Duas mãos = maos === 2 ou categoria arco / espada2m / lanca (o mesmo contrato que o combate usa).
  // A arma de duas mãos fica em S.equip e o segundo espaço (S.equip2) fica vazio: um item só, nunca duplicado.
  // Ao equipar, o que for incompatível volta para a bolsa (continua o mesmo item, com desgaste e +N);
  // se a bolsa não tiver lugar para o que volta, a troca é recusada com aviso e nada muda.
  EQ.DUAS_CATS = ['arco', 'espada2m', 'lanca'];
  EQ.duasMaos = (id) => { const w = V.WEAPONS[id]; return !!w && (w.maos === 2 || EQ.DUAS_CATS.includes(w.cat)); };
  EQ.maosDe = (id) => (EQ.duasMaos(id) ? 2 : V.isWeapon(id) ? 1 : 0);
  EQ.maosOcupadas = (G) => { const w = G.find(G.S.equip); return !!w && EQ.duasMaos(w.id); };   // a mão de cima ocupa as duas
  // plano da troca: em que espaço a arma entra e quais armas equipadas saem para a bolsa
  EQ.planoArma = function (G, uid, alvo) {
    const S = EQ.init(G.S), it = G.find(uid), tem = (u) => u != null && u !== uid && !!G.find(u);
    if (EQ.duasMaos(it.id)) return { slot: 'arma', sai: [S.equip, S.equip2].filter(tem) };
    if (EQ.maosOcupadas(G) && S.equip !== uid) return { slot: 'arma', sai: [S.equip] };
    if (uid === S.equip2 && alvo === 'arma') return { slot: 'arma', troca: true, sai: [] };
    const s = alvo || (!G.find(S.equip) ? 'arma' : !G.find(S.equip2) ? 'arma2' : null);
    if (!s) return { escolha: EQ.slotsDe(it.id) };
    const u = s === 'arma' ? S.equip : S.equip2;
    return { slot: s, sai: tem(u) ? [u] : [] };
  };
  EQ.equipaArma = function (G, uid, alvo) {
    const S = EQ.init(G.S), it = G.find(uid); if (!it || !V.isWeapon(it.id)) return 'Isso não se empunha.';
    if (!G.canEquip(it.id)) return 'Requer nível ' + V.WEAPONS[it.id].minLevel + ' (Zero: ' + S.level + ').';
    const pl = EQ.planoArma(G, uid, alvo); if (pl.escolha) return { escolha: pl.escolha };
    const nome = V.WEAPONS[it.id].name;
    if (pl.troca) { S.equip2 = S.equip; S.equip = uid; G.toast('Equipada: ' + nome); if (V.audio) V.audio.play('ui'); return null; }
    const naBolsa = uid !== S.equip && uid !== S.equip2;
    if (EQ.naBolsa(S).length - (naBolsa ? 1 : 0) + pl.sai.length > Math.max(EQ.cap(S), EQ.naBolsa(S).length)) {   // bolsa acima do limite (itens de história): trocar não piora, então pode
      if (V.audio) V.audio.play('ui');
      return 'Bolsa cheia: ' + pl.sai.map((u) => def(G.find(u).id).name).join(' e ') + (pl.sai.length > 1 ? ' não teriam' : ' não teria') + ' onde ficar. Libere um espaço.';
    }
    if (uid === S.equip) S.equip = null; if (uid === S.equip2) S.equip2 = null;
    for (const u of pl.sai) { if (S.equip === u) S.equip = null; if (S.equip2 === u) S.equip2 = null; }
    if (pl.slot === 'arma') S.equip = uid; else S.equip2 = uid;
    if (EQ.duasMaos(it.id)) S.equip2 = null;
    const volta = pl.sai.map((u) => def(G.find(u).id).name);
    G.toast((pl.slot === 'arma' ? 'Equipada: ' : 'Segunda arma: ') + nome + (EQ.duasMaos(it.id) ? ' (duas mãos)' : '') + (volta.length ? ' · voltou para a bolsa: ' + volta.join(', ') : ''));
    if (V.estado) V.estado.emite(G, 'equipou', { id: it.id, slot: pl.slot, maos: EQ.maosDe(it.id) });
    if (V.audio) V.audio.play('ui'); return null;
  };

  // ---------- regras de atributo por estilo (estrutura de Ragnarok: DES = mira, AGI = cadência; números nossos) ----------
  // Arco: DES dá acerto (precisão) e dano; AGI dá cadência; FOR não entra no dano do arco.
  // Armas pesadas (machado, espada de duas mãos): FOR pesa mais; AGI acelera menos. Lança: um pouco de DES.
  // Demais armas: as regras gerais de src/economia.js (EC.efeito) sem mudança.
  EQ.regraArma = function (S, id) {
    const EC = V.economia, w = V.WEAPONS[id] || {}, cat = w.cat || w.kind || 'desarmado', a = (k) => EC.a(S, k);
    const F = a('forca'), A = a('agilidade'), D = a('destreza'), ef = EC.efeito(S);
    const r = { cat, maos: EQ.maosDe(id), ritmo: ef.ritmo, dano: 1, precisao: 1, dispersao: 0, municao: w.municao || null, alcance: w.reach || 0 };
    if (cat === 'arco') {
      r.ritmo = 1 + Math.min(0.45, 0.009 * A);
      r.precisao = Math.min(0.98, (w.precisao || 0.75) + 0.006 * D);          // chance de a flecha sair certa
      r.dispersao = Math.round((1 - r.precisao) * 0.6 * 1000) / 1000;          // desvio máximo do tiro, em radianos
      r.dano = (1 + 0.012 * D + 0.004 * A) / ef.dano;                           // troca a parte da FOR pela da DES
      r.alcance = Math.round((w.reach || 400) * (1 + Math.min(0.15, 0.003 * D)));
    } else if (cat === 'machado' || cat === 'espada2m') {
      r.ritmo = 1 + Math.min(0.3, 0.006 * A); r.dano = 1 + 0.004 * F;
    } else if (cat === 'lanca') r.dano = 1 + 0.003 * D;
    return r;
  };

  // o espaço que a peça da bolsa substituiria (para comparar)
  EQ.comparaCom = function (G, id) { return EQ.slotsDe(id).filter((s) => EQ.noEspaco(G, s)); };

  // ---------- forja ----------
  EQ.APR_MAX = 5;
  EQ.custo = function (id, n) {
    const m = Object.assign({}, F().mats[n] || {}), ouro = F().ouroBase(EQ.nivel(id), EQ.grau(id), n);
    return { mats: m, ouro };
  };
  EQ.falta = function (S, c) {
    const f = [];
    for (const k in c.mats) if ((S.mats[k] || 0) < c.mats[k]) f.push(V.MATS[k].name + ' ×' + (c.mats[k] - (S.mats[k] || 0)));
    if ((S.gold || 0) < c.ouro) f.push((c.ouro - (S.gold || 0)) + ' de ouro');
    return f;
  };
  // alvo: { onde: 'bolsa', uid } | { onde: 'slot', slot }
  EQ.objeto = function (G, alvo) {
    if (alvo.onde === 'slot') return EQ.noEspaco(G, alvo.slot);
    return G.find(alvo.uid);
  };
  EQ.aprimora = function (G, alvo, ferreiro) {
    const S = G.S, o = EQ.objeto(G, alvo); if (!o) return 'Nada para aprimorar.';
    if (!EQ.ehEquipavel(o.id)) return 'Isso não se aprimora.';
    const n = (o.apr || 0) + 1, fz = F().ferreiros[ferreiro] || { max: EQ.APR_MAX };
    if (n > EQ.APR_MAX) return 'Já está no máximo (+' + EQ.APR_MAX + ').';
    if (n > fz.max) return 'Esta bancada só chega a +' + fz.max + '. Procure uma forja maior.';
    const c = EQ.custo(o.id, n), f = EQ.falta(S, c);
    if (f.length) return 'Falta: ' + f.join(', ') + '.';
    for (const k in c.mats) S.mats[k] -= c.mats[k];
    S.gold -= c.ouro; o.apr = n;                    // sem chance de falha
    if (alvo.onde === 'slot') EQ.recalcula(G);
    G.toast(def(o.id).name + ' +' + n); if (V.audio) V.audio.play('save');
    if (V.estado) V.estado.emite(G, 'aprimorou', { id: o.id, apr: n });
    return null;
  };
  // desmanche: prévia exata do que sai (determinístico)
  EQ.rende = function (id, apr) {
    const r = Object.assign({}, F().desmancha[EQ.grau(id)] || {});
    if (apr) { r.fragmento = (r.fragmento || 0) + apr; if (apr >= 4) r.liga = (r.liga || 0) + 1; }
    return r;
  };
  EQ.desmanchavel = function (G, it) {
    if (!it || !EQ.ehEquipavel(it.id)) return 'Só armas e peças.';
    const S = G.S;
    if (it.uid === S.equip || it.uid === S.equip2) return 'Está equipada.';
    if (G.deHistoria(it.id) || ['katana_rubi', 'katares_rayden', 'katana_ossos', 'osso_afiado'].includes(it.id) || (G.ARMAS_DA_HISTORIA || []).includes(it.id) || def(it.id).historia) return 'Arma da história: não se desmancha.';
    return null;
  };
  EQ.desmancha = function (G, uid) {
    const S = G.S, it = G.find(uid), p = EQ.desmanchavel(G, it); if (p) return p;
    const r = EQ.rende(it.id, it.apr);
    G.removeItem(uid);
    for (const k in r) S.mats[k] = (S.mats[k] || 0) + r[k];
    G.toast('Desmanchou: ' + def(it.id).name + ' → ' + EQ.textoMats(r)); if (V.audio) V.audio.play('hit');
    if (V.estado) V.estado.emite(G, 'desmanchou', { id: it.id });
    return null;
  };
  EQ.textoMats = (r) => Object.keys(r).map((k) => V.MATS[k].name + ' ×' + r[k]).join(', ');
  EQ.abreForja = function (G, ferreiro) { G.menu = { type: 'forja', ferreiro, aba: 0, idx: 0, msg: null }; if (V.audio) V.audio.play('ui'); };

  // ---------- ícones ----------
  // armas: o ícone do desenho do autor (assets/armas/icon); peças: imagem de assets/equip/atlas.js quando houver,
  // senão um ícone provisório desenhado aqui (troca-se a arte sem mexer no código)
  const imgs = {};
  const img = (src) => { let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.src = src; } return i.naturalWidth ? i : null; };
  // armas da história: a arte do autor sugerida em V.ARMAS_HISTORIA_ARTE (data/armas_catalogo.js)
  EQ.assetArma = (id) => { const w = V.WEAPONS[id]; return w ? w.asset || (V.ARMAS_HISTORIA_ARTE || {})[id] || null : null; };
  // arcos e flechas (Operação 07): ícone próprio recortado por tools/slice_arcos.py (data/equipamento.js)
  EQ.srcArco = (id) => (V.ARCOS_ICONES && V.ARCOS_ICONES[id]) || (V.WEAPONS[id] && V.WEAPONS[id].icone) || null;
  EQ.srcFlecha = (id) => (V.FLECHAS && V.FLECHAS[id] && V.FLECHAS[id].icone) || null;
  EQ.iconeFlecha = (id) => { const f = EQ.srcFlecha(id); return f ? img(f) : null; };
  // armas da história com ícone próprio (assets/armas/historia, tools/arte_loja_origem.py): só o ícone muda,
  // o desenho da arma na mão do Zero continua o mesmo (não entram em V.ARMAS_ATLAS)
  EQ.srcHistoria = (id) => (V.ARMAS_ICONES_HISTORIA && V.ARMAS_ICONES_HISTORIA[id]) || null;
  EQ.iconeArma = function (id) {
    const ar = EQ.srcArco(id); if (ar) return img(ar);
    const hi = EQ.srcHistoria(id); if (hi) return img(hi);
    const a = EQ.assetArma(id); if (!a || !V.ARMAS_ATLAS || !V.ARMAS_ATLAS[a]) return null;
    return img(V.ARMAS_ATLAS[a].icon || V.ARMAS_ATLAS[a].file);
  };
  EQ.srcIcone = function (id) {        // caminho da imagem original do item (ou null): o mesmo em todo contexto
    if (V.isWeapon(id) && EQ.srcArco(id)) return EQ.srcArco(id);
    if (V.isWeapon(id) && EQ.srcHistoria(id)) return EQ.srcHistoria(id);
    if (!V.isWeapon(id) && EQ.srcFlecha(id)) return EQ.srcFlecha(id);
    if (V.isWeapon(id)) { const a = EQ.assetArma(id); return a && V.ARMAS_ATLAS && V.ARMAS_ATLAS[a] ? V.ARMAS_ATLAS[a].icon || V.ARMAS_ATLAS[a].file : null; }
    const a = V.EQUIP_ATLAS && V.EQUIP_ATLAS[id]; return a ? a.file || a : null;
  };
  // sem arte enviada: marcador neutro e declaradamente provisório, não um desenho que imite o autor
  // (desde a Operação 07 os arcos e as flechas têm arte do autor; o marcador só volta se faltar o ícone)
  EQ.semArte = (id) => (V.isWeapon(id) ? V.WEAPONS[id].cat === 'arco' && !EQ.srcArco(id) : (id === 'flecha' || !!(V.FLECHAS && V.FLECHAS[id])) && !EQ.srcFlecha(id));
  EQ.marcador = function (ctx, id, x, y, s) {
    const k = s / 30, t = V.isWeapon(id) ? 'ARCO' : 'FLECHA';
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(60,60,60,0.55)'; ctx.fillRect(-13, -13, 26, 26);
    ctx.setLineDash([3, 2]); ctx.strokeStyle = '#9a9a9a'; ctx.lineWidth = 1.2; ctx.strokeRect(-13, -13, 26, 26); ctx.setLineDash([]);
    ctx.fillStyle = '#c8c8c8'; ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('?', 0, 2);
    ctx.font = 'bold 6px sans-serif'; ctx.fillText(t, 0, 10); ctx.textAlign = 'left';
    ctx.restore();
  };
  EQ.iconePeca = function (id) { const a = V.EQUIP_ATLAS && V.EQUIP_ATLAS[id]; return a ? img(a.file || a) : null; };
  EQ.provisorio = function (ctx, slot, x, y, s, cor) {
    const k = s / 30; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = cor || '#a08a64'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    const pth = (f) => { ctx.beginPath(); f(); ctx.fill(); ctx.stroke(); };
    switch (slot) {
      case 'cabeca': pth(() => { ctx.moveTo(-11, 11); ctx.quadraticCurveTo(-13, -12, 0, -13); ctx.quadraticCurveTo(13, -12, 11, 11); ctx.lineTo(6, 11); ctx.quadraticCurveTo(6, -2, 0, -3); ctx.quadraticCurveTo(-6, -2, -6, 11); ctx.closePath(); }); break;
      case 'torso': pth(() => { ctx.moveTo(-6, -12); ctx.lineTo(6, -12); ctx.lineTo(14, -6); ctx.lineTo(10, 0); ctx.lineTo(8, -3); ctx.lineTo(8, 12); ctx.lineTo(-8, 12); ctx.lineTo(-8, -3); ctx.lineTo(-10, 0); ctx.lineTo(-14, -6); ctx.closePath(); }); break;
      case 'pernas': pth(() => { ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(10, 13); ctx.lineTo(3, 13); ctx.lineTo(0, -2); ctx.lineTo(-3, 13); ctx.lineTo(-10, 13); ctx.closePath(); }); break;
      case 'maos': pth(() => { ctx.roundRect(-8, -12, 16, 24, 5); }); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; for (const yy of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(-8, yy - 2); ctx.lineTo(8, yy + 2); ctx.stroke(); } break;
      case 'anel': case 'anel2': ctx.lineWidth = 4.5; ctx.strokeStyle = cor; ctx.beginPath(); ctx.arc(0, 3, 9, 0, 7); ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 3, 11.3, 0, 7); ctx.stroke(); ctx.fillStyle = '#f0e8d0'; pth(() => { ctx.moveTo(0, -12); ctx.lineTo(5, -7); ctx.lineTo(0, -3); ctx.lineTo(-5, -7); ctx.closePath(); }); break;
      case 'cinto': pth(() => { ctx.rect(-14, -4, 28, 8); }); ctx.fillStyle = '#d8c070'; pth(() => { ctx.rect(-4, -6, 8, 12); }); break;
      case 'amuleto': ctx.lineWidth = 1.5; ctx.strokeStyle = '#6a5a40'; ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(0, 2); ctx.lineTo(10, -12); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; pth(() => { ctx.moveTo(0, 0); ctx.lineTo(6, 6); ctx.lineTo(0, 13); ctx.lineTo(-6, 6); ctx.closePath(); }); break;
      case 'botas': pth(() => { ctx.moveTo(-7, -13); ctx.lineTo(3, -13); ctx.lineTo(3, 4); ctx.lineTo(13, 7); ctx.lineTo(13, 12); ctx.lineTo(-7, 12); ctx.closePath(); }); break;
      default: pth(() => { ctx.arc(0, 0, 10, 0, 7); });
    }
    ctx.restore();
  };
  EQ.desenha = function (ctx, id, x, y, s) {
    if (EQ.semArte(id)) { EQ.marcador(ctx, id, x, y, s); return true; }
    if (!V.isWeapon(id) && EQ.srcFlecha(id)) {       // flecha: haste comprida na diagonal (como as armas na bolsa)
      const i = EQ.iconeFlecha(id); if (!i) return true;
      const q = s * 1.35 / i.naturalWidth; ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 4);
      ctx.drawImage(i, -i.naturalWidth * q / 2, -i.naturalHeight * q / 2, i.naturalWidth * q, i.naturalHeight * q); ctx.restore(); return true;
    }
    if (V.isWeapon(id)) { const i = EQ.iconeArma(id); if (i) { const q = s * 1.25 / Math.max(i.naturalWidth, i.naturalHeight); ctx.drawImage(i, x - i.naturalWidth * q / 2, y - i.naturalHeight * q / 2, i.naturalWidth * q, i.naturalHeight * q); return true; } return false; }
    if (!EQ.ehPeca(id)) return false;
    const i = EQ.iconePeca(id);
    if (i) { const q = s * 1.2 / Math.max(i.naturalWidth, i.naturalHeight); ctx.drawImage(i, x - i.naturalWidth * q / 2, y - i.naturalHeight * q / 2, i.naturalWidth * q, i.naturalHeight * q); return true; }
    EQ.provisorio(ctx, def(id).slot, x, y, s, def(id).cor); return true;
  };

  EQ.soltaFeixe = function (G, id, n, x, y) {
    const it = V.makeEntity({ type: 'item', id: 'drop_' + Math.random().toString(36).slice(2, 7), item: id, tx: 0, ty: 0 }, G); if (!it) return null;
    it.x = x; it.y = y; it.drop = true; it.n = n; it.label = def(id).name + ' ×' + n; G.ents.push(it); return it;
  };

  // ---------- ligações ----------
  EQ.instala = function () {
    if (EQ._ok) return; EQ._ok = true;
    const G = V.game, EC = V.economia;
    // armas equipadas não ocupam a bolsa
    G.slots = () => EC.slots(G.S) + EQ.armasEquipadas(G.S);
    // atributos das peças
    const dmgO = G.dmgMul; G.dmgMul = () => dmgO() * (1 + (EQ.total(G.S).dano || 0) / 100);
    const scO = G.scaleDamage; G.scaleDamage = (b) => Math.max(1, Math.round(scO(b) * (1 - (EQ.total(G.S).def || 0) / 100)));
    const velO = EC.velocidade; EC.velocidade = (S) => velO(S) + (EQ.total(S).vel || 0) / 100;
    const golO = EC.golpe; EC.golpe = function (G2, dmg) {
      const r = golO(G2, dmg), c = EQ.total(G2.S).certeiro || 0;
      if (!r.certeiro && c && Math.random() < c / 100) { r.d = Math.round(r.d * 1.5); r.certeiro = true; if (r.d > (G2.S.recordes.maiorDano || 0)) G2.S.recordes.maiorDano = r.d; }
      return r;
    };
    // aprimoramento da arma no golpe
    const atkO = G.attackDef; G.attackDef = function (kind, P) {
      const o = atkO.apply(this, arguments);
      const wa = o && o.weapon != null ? G.find(o.weapon) : null, rg = wa ? EQ.regraArma(G.S, wa.id) : null;
      if (o && o.fps) o.fps = o.fps * (rg ? rg.ritmo : EC.efeito(G.S).ritmo);   // AGI: golpe mais rápido (por estilo)
      if (!o || !o.weapon) return o;
      const w = wa; if (w && w.apr) o.dmg = Math.round(o.dmg * (1 + F().ganhoArma * w.apr));
      if (rg && rg.dano !== 1 && o.dmg) o.dmg = Math.max(1, Math.round(o.dmg * rg.dano));
      if (rg && rg.cat === 'arco') { o.precisao = rg.precisao; o.dispersao = rg.dispersao; o.municao = rg.municao; o.alcanceTiro = rg.alcance; }
      return o;
    };
    // segunda arma: sai junto com o item; quando a arma da mão some (quebrou, foi entregue), a segunda assume
    const remO = G.removeItem; G.removeItem = function (uid) {
      const S = G.S, it = G.find(uid), eraMao = uid === S.equip;
      if (it && it.apr && it.id === 'katana_rubi') S.aprGuardado.katana_rubi = it.apr;   // a lâmina partida e refeita guarda o aprimoramento
      remO(uid);
      if (S.equip2 === uid) S.equip2 = null;
      if (eraMao && S.equip2 != null && G.find(S.equip2)) { S.equip = S.equip2; S.equip2 = null; G.toast('Zero saca a segunda arma: ' + def(G.find(S.equip).id).name); }
    };
    // trocar de arma pela mão: a que estava na segunda vai para a mão e vice-versa
    // (atalhos, lista da bolsa, toque, robô de testes): toda troca de arma passa pela regra das mãos
    const eqO = G.equip; G.equip = function (uid) {
      const S = EQ.init(G.S), it = G.find(uid);
      if (!it || !V.isWeapon(it.id) || uid === S.equip || !G.canEquip(it.id)) return eqO(uid);
      const r = EQ.equipaArma(G, uid, 'arma'); if (typeof r === 'string') G.toast(r);
    };
    // guarda barata: nenhuma combinação proibida sobrevive (salvamento antigo, evento que mexe em S.equip2,
    // arma recuperada depois de desarme). A segunda arma só sai do espaço: continua na bolsa, sem perda.
    const wO = G.weapon; G.weapon = function () {
      const w = wO.apply(this, arguments), S = G.S;
      if (S.equip2 != null && ((w && EQ.duasMaos(w.id)) || EQ.duasMaos((G.find(S.equip2) || {}).id))) S.equip2 = null;
      return w;
    };
    // itens novos: marca de "novo" (aparece uma vez na bolsa)
    const giveO = G.giveItem; G.giveItem = function (id, silent, force) {
      const S = EQ.init(G.S), n0 = S.inv.length, ok = giveO(id, silent, force);
      const it = S.inv[S.inv.length - 1];
      if (ok && S.inv.length > n0 && it && it.id === id && EQ.ehEquipavel(id)) { it.novo = true; if (id === 'katana_rubi' && S.aprGuardado.katana_rubi) { it.apr = S.aprGuardado.katana_rubi; delete S.aprGuardado.katana_rubi; } }
      return ok;
    };
    // a ação 'forja' abre a bancada
    const acO = V.acao; V.acao = function (G2, a, ctx) { acO(G2, a, ctx); if (a && !Array.isArray(a) && a.forja) EQ.abreForja(G2, a.forja); };
    // ícones
    const drO = V.drawItem; V.drawItem = function (ctx, id, x, y, s) { if (EQ.desenha(ctx, id, x, y, s || 30)) return; drO(ctx, id, x, y, s); };
    // materiais e peças dos monstros
    V.estado.on('matou', (G2, d) => {
      const S = G2.S, e = d.e, dd = e && e.def; if (!dd) return;
      const D = F().dropsMonstros, ganha = (t) => { for (const k in t) S.mats[k] = (S.mats[k] || 0) + t[k]; };
      if (dd.chefe) {
        ganha(D.chefe); G2.toast('A fera deixou: ' + EQ.textoMats(D.chefe) + '.');
        const p = V.EQUIP_CHEFES[e.kind];
        if (p && V.estado.marca(S, 'peca_chefe_' + e.kind)) V.acao(G2, { da: p });
      } else if (dd.classe === 'subchefe') ganha(D.subchefe);
      else if (!e.emboscada && Math.random() < D.chanceComum * (EC.sorteDrop ? EC.sorteDrop(S) : 1)) ganha(D.comum);
    });
    // flechas dos soldados (V.FLECHAS_DROPS: [chance, mín, máx]); caem num feixe só, com a quantidade
    V.estado.on('matou', (G2, d) => {
      const t = V.FLECHAS_DROPS && V.FLECHAS_DROPS[d.kind], e = d.e; if (!t || !e || e.emboscada) return;
      if (Math.random() >= t[0] * (EC.sorteDrop ? EC.sorteDrop(G2.S) : 1)) return;
      EQ.soltaFeixe(G2, 'flecha', t[1] + Math.floor(Math.random() * (t[2] - t[1] + 1)), e.cx(), e.feetY());
    });
    // flechas especiais de quem anda armado (V.FLECHAS_DROPS_TIPO: [tipo, chance, mín, máx])
    V.estado.on('matou', (G2, d) => {
      const t = V.FLECHAS_DROPS_TIPO && V.FLECHAS_DROPS_TIPO[d.kind], e = d.e; if (!t || !e || e.emboscada || !V.itemDef(t[0])) return;
      if (Math.random() >= t[1] * (EC.sorteDrop ? EC.sorteDrop(G2.S) : 1)) return;
      EQ.soltaFeixe(G2, t[0], t[2] + Math.floor(Math.random() * (t[3] - t[2] + 1)), e.cx() + 14, e.feetY());
    });
    // arco-troféu de chefe (V.ARCOS_CHEFES): o drop de chance 1 só vale na primeira vez ('matou' vem antes dos drops)
    V.estado.on('matou', (G2, d) => {
      const arco = V.ARCOS_CHEFES && V.ARCOS_CHEFES[d.kind], e = d.e; if (!arco || !e) return;
      if (!V.estado.marca(G2.S, 'trofeu_arco_' + d.kind)) e.dropsOv = (e.dropsOv || (e.def && e.def.drops) || []).filter((x) => x.item !== arco);
    });
    // item no chão com quantidade (feixe de flechas): pega tudo de uma vez, ou nada se não couber
    const K = V.KINDS && V.KINDS.item;
    if (K && !K._feixe) {
      K._feixe = true;
      const inO = K.interact;
      K.interact = function (G2) {
        const n = this.n || 1;
        if (n > 1 && !EC.cabeN(G2, this.item, n)) { G2.toast('Sem espaço na bolsa para ' + n + ' ' + def(this.item).name.toLowerCase() + 's.'); return; }
        const n0 = G2.S.inv.length;
        inO.call(this, G2);
        if (n > 1 && this.gone) for (let k = 1; k < n; k++) G2.giveItem(this.item, true);
        // item largado pela bolsa volta com o mesmo desgaste e +N
        const novo = this.gone && this.dados && G2.S.inv.length > n0 ? G2.S.inv[G2.S.inv.length - 1] : null;
        if (novo && novo.id === this.item) { if (this.dados.dur != null) novo.dur = this.dados.dur; if (this.dados.apr) novo.apr = this.dados.apr; }
      };
    }
    // largar da bolsa: o item aparece no chão aos pés de Zero, com o mesmo ícone (some ao sair da sala, como drop)
    const dropO = G.dropItem; G.dropItem = function (uid) {
      const it = G.find(uid); if (!it) return dropO(uid);
      const id = it.id, n0 = V.inventario ? V.inventario.conta(G, id) : 0, dados = { dur: it.dur, apr: it.apr || 0 };
      dropO(uid);
      if (V.inventario && V.inventario.conta(G, id) < n0 && EC.noChao(G, id)) { const e = G.ents[G.ents.length - 1]; if (e && e.item === id) e.dados = dados; }
    };
    // salvamentos antigos e partidas novas
    V.estado.on('entrou', (G2) => { EQ.init(G2.S); G2.weapon(); });
  };
})((window.V = window.V || {}));
