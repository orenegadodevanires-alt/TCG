window.V = window.V || {};
// Biblioteca das casas (versão 2.8.0, docs/pedidos/2.8.0_casas.txt §6.4). Sistema autocontido; as casas chamam
//   V.biblioteca.abre(G, secao, opcoes)   secao: 'builds' | 'bestiario' | 'pocoes' (ou 0, 1, 2); opcoes.aoFechar(G)
// Tudo é calculado dos dados do jogo na hora de abrir (nada de lista fixa: peça ou arma nova aparece sozinha).
//  A. Guia de Builds: armas (V.WEAPONS) e peças (V.ITEMS type 'equip', cintos inclusos) escolhidas por estilo a partir
//     dos atributos que existem (dano, alcance, velocidade, durabilidade, atordoamento; def, vida, dano, vel, certeiro).
//     Vantagens e limitações saem dos números (posição da arma entre todas as armas, teto dos atributos das peças).
//  B. Bestiário: registro S.bestiario = { kind: { visto, mortes } }. 'matou' (V.estado) conta a morte; a cada meio
//     segundo, criatura viva na tela fica "vista". Saves antigos: semeado uma vez com S.killed (ids de monstros das
//     salas que Zero já matou). Visto: nome, imagem, região, comportamento, nível. Drops, materiais e o que funciona
//     contra ela só depois de derrotar. Busca por material ("quem dá isto"): criatura ainda não vista aparece como ???.
//     Eficaz/ineficaz só com regra real do jogo (flecha de prata ×1,4 no que não é gente, chefes imunes a cegueira/
//     lentidão/atordoar/sangramento e com veneno pela metade, stunMul, noFlinch, parry); sem regra: "desconhecido".
//  C. Poções e Venenos: consumíveis de cura, energia e veneno que existem (efeito do campo 'usa'), onde comprar
//     (V.LOJAS), quem dá, e o preparo com a Alquimista.
// A Alquimista é Kira Boamek ('bm_kira', Ala das Famílias da Fortaleza Boamek): a única NPC chamada alquimista.
// Não há segunda alquimista. O preparo (V.RECEITAS_ALQUIMIA, mesmo formato das encomendas: id, materiais, ouro) é
// pago na hora, de forma atômica (confere ouro, material e espaço; só então cobra, uma vez). As encomendas de armas
// (V.RECEITAS) não foram tocadas: elas são missões de uma vez só e só aceitam arma.
(function (V) {
  'use strict';
  const BB = (V.biblioteca = {});
  const def = (id) => V.itemDef(id) || {};
  const nomeDe = (id) => (V.itemDef(id) && V.itemDef(id).name) || (V.MATS[id] && V.MATS[id].name) || id;
  const tm = () => V.toqueMenus;
  const toque = () => !!(V.toque && V.toque.ativo);
  const som = () => { if (V.audio && V.audio.play) V.audio.play('ui'); };
  const fmt = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
  const pct = (c) => { const p = c * 100; return (p >= 10 || p === Math.round(p) ? Math.round(p) : fmt(p)) + '%'; };
  const COR = { tit: '#d9c9a3', sel: '#f0d9a0', txt: '#cbbd9c', fraco: '#9a8a6c', dica: '#7a6a4c', ouro: '#e0b84a', bom: '#8ad08a', mau: '#e89a7a', sec: '#b08a3a' };
  const ABAS = [{ id: 'builds', nome: 'Guia de Builds' }, { id: 'bestiario', nome: 'Bestiário' }, { id: 'pocoes', nome: 'Poções e Venenos' }];
  BB.ABAS = ABAS;
  BB._ver = 0;

  // =====================================================================================================
  // B. registro do bestiário
  // =====================================================================================================
  BB.reg = function (S) { if (!S) return {}; if (!S.bestiario || typeof S.bestiario !== 'object' || Array.isArray(S.bestiario)) S.bestiario = {}; return S.bestiario; };
  BB.ve = function (S, kind) {
    if (!S || !V.ENEMIES[kind]) return false;
    const R = BB.reg(S), r = R[kind]; if (r && r.visto) return false;
    R[kind] = { visto: true, mortes: (r && r.mortes) || 0 }; BB._ver++; return true;
  };
  BB.mata = function (S, kind) {
    if (!S || !V.ENEMIES[kind]) return;
    const R = BB.reg(S), r = (R[kind] = R[kind] || { visto: true, mortes: 0 });
    r.visto = true; r.mortes = (r.mortes || 0) + 1; BB._ver++;
  };
  BB.estado = (S, kind) => { const r = S && S.bestiario && S.bestiario[kind]; return !r ? 0 : (r.mortes > 0 ? 2 : r.visto ? 1 : 0); };
  // save antigo: os monstros das salas que Zero já matou (S.killed guarda o id da entidade)
  BB.semeia = function (S) {
    const R = BB.reg(S), porId = indice().porId; let n = 0;
    for (const id in (S.killed || {})) {
      const k = porId[id]; if (!k || !S.killed[id]) continue;
      const r = (R[k] = R[k] || { visto: true, mortes: 0 }); r.visto = true; r.mortes = (r.mortes || 0) + 1; n++;
    }
    if (n) BB._ver++;
    return n;
  };
  // criaturas vivas na tela ficam "vistas" (chamado a cada meio segundo)
  BB.olha = function (G) {
    if (!G || G.scene !== 'play' || !G.ents || !G.cam || !G.S) return 0;
    const cx = G.cam.x, cy = G.cam.y; let n = 0;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.oculto || !e.kind) continue;
      if (e.x + e.w < cx || e.x > cx + V.W || e.y + e.h < cy || e.y > cy + V.H) continue;
      if (BB.ve(G.S, e.kind)) n++;
    }
    return n;
  };

  // ---------- índice dos dados (salas, lojas, chão, NPCs) ----------
  let IDX = null;
  function indice() {
    if (IDX) return IDX;
    const R = V.ROOMS, porKind = {}, porId = {}, lojaSala = {}, chao = {}, npcSala = {};
    const add = (T, k, sid) => { const L = (T[k] = T[k] || []); if (!L.includes(sid)) L.push(sid); };
    for (const sid in R) for (const e of R[sid].entities || []) {
      if (e.type === 'enemy' && e.kind && V.ENEMIES[e.kind]) {
        add(porKind, e.kind, sid);
        if (e.id) porId[e.id] = porId[e.id] === undefined || porId[e.id] === e.kind ? e.kind : null;   // id ambíguo: não semeia
      }
      if (e.type === 'onda' && Array.isArray(e.ondas)) for (const o of e.ondas) for (const p of [].concat(o)) if (Array.isArray(p) && V.ENEMIES[p[0]]) add(porKind, p[0], sid);
      if (e.loja) add(lojaSala, e.loja, sid);
      if (e.type === 'material' && e.mat) add(chao, e.mat, sid);
      if (e.npc && !npcSala[e.npc]) npcSala[e.npc] = sid;
    }
    IDX = { porKind, porId, lojaSala, chao, npcSala };
    return IDX;
  }
  BB.indice = indice;
  const nomesCen = () => (V.mapa && V.mapa.grafo ? V.mapa.grafo().nomes : {});
  BB.regiaoDe = function (sid) { const R = V.ROOMS[sid]; if (!R) return null; return nomesCen()[R.scenario] || R.name; };
  // regiões onde a criatura aparece: [{ regiao, locais: [nome da sala] }]
  BB.regioes = function (kind) {
    const d = V.ENEMIES[kind]; if (!d) return [];
    const salas = indice().porKind[kind] || [], G = {};
    for (const sid of salas) { const r = BB.regiaoDe(sid), nm = V.ROOMS[sid].name.indexOf(r + ': ') === 0 ? V.ROOMS[sid].name.slice(r.length + 2) : V.ROOMS[sid].name; (G[r] = G[r] || []).includes(nm) || G[r].push(nm); }
    if (!salas.length && d.tcReg && V.TORRE_REGIOES && V.TORRE_REGIOES[d.tcReg - 1]) G['Torre de Caça da Guarda'] = [V.TORRE_REGIOES[d.tcReg - 1].nome];
    return Object.keys(G).map((regiao) => ({ regiao, locais: G[regiao] }));
  };
  BB.habitat = function (kind) {
    const d = V.ENEMIES[kind]; if (!d) return [];
    const L = [], TR = V.TORRE_REGIOES || [];
    if (d.tcReg && TR[d.tcReg - 1]) L.push(TR[d.tcReg - 1].bioma);
    for (const sid of indice().porKind[kind] || []) {
      const R = V.ROOMS[sid], tr = TR.find((t) => t.id === sid);
      const h = tr ? tr.bioma : R.rota && R.rota.nome ? R.rota.nome.replace(/^Andar \d+\s*—\s*/, '') : null;
      if (h && !L.includes(h)) L.push(h);
    }
    if (!L.length) { const S = indice().porKind[kind] || []; if (S.length) { const fora = S.some((s) => V.ROOMS[s].theme !== 'interior'), dentro = S.some((s) => V.ROOMS[s].theme === 'interior'); L.push(fora && dentro ? 'ao ar livre e em lugares fechados' : fora ? 'ao ar livre' : 'lugares fechados'); } }
    return L;
  };

  // ---------- ficha de uma criatura ----------
  const ehGente = (d) => !!(d && (d.soldado || d.puppet || d.duelo || d.actor || d.humano));
  const efeitosDe = (F) => (!F || !F.efeito ? [] : (Array.isArray(F.efeito[0]) ? F.efeito : [F.efeito]).map((x) => x[0]));
  const flechas = (pred) => Object.keys(V.FLECHAS || {}).filter((k) => pred(V.FLECHAS[k])).map((k) => V.FLECHAS[k].curto || V.FLECHAS[k].nome);
  const CATNOME = { adaga: 'Adaga', dagger: 'Adaga', katar: 'Katar', katana: 'Katana', katana_curta: 'Katana curta', espada: 'Espada', espada_curta: 'Espada curta', espada2m: 'Espada de duas mãos', machado: 'Machado', lanca: 'Lança', arco: 'Arco', sword: 'Espada', spear: 'Lança', axe: 'Machado', bow: 'Arco' };
  const catDe = (w) => (w.cat || { dagger: 'adaga', sword: 'espada', spear: 'lanca', bow: 'arco', axe: 'machado' }[w.kind] || w.kind || 'arma');
  const catNome = (c) => CATNOME[c] || (c ? c.charAt(0).toUpperCase() + c.slice(1).replace(/_/g, ' ') : 'Arma');
  // atordoamento médio por família (o que a criatura sofre é arma.stun × stunMul)
  let stunCats = null;
  function stunPorCat() {
    if (stunCats) return stunCats;
    const s = {}; for (const id in V.WEAPONS) { const w = V.WEAPONS[id], c = catDe(w); if (c === 'arco' || !w.stun) continue; (s[c] = s[c] || []).push(w.stun); }
    stunCats = Object.keys(s).map((c) => ({ c, m: s[c].reduce((a, b) => a + b, 0) / s[c].length })).sort((a, b) => b.m - a.m);
    return stunCats;
  }
  BB.categoria = function (d) {
    const C = { comum: 'Comum', resistente: 'Resistente', especial: 'Especial', raro: 'Rara', elite: 'Elite', chefe: 'Chefe' };
    const c = d.chefe ? 'Chefe' : C[d.tcCat] || C[d.rotaCat] || (d.classe === 'subchefe' ? 'Subchefe' : 'Comum');
    return (ehGente(d) ? 'Gente' : 'Criatura') + ' · ' + c + (d.gigante ? ' · gigante' : '');
  };
  BB.comportamento = function (d) {
    const L = [];
    if (d.chefe || V.ehChefe(d)) L.push('chefe');
    if (d.farejador) L.push('fareja o rastro');
    if (d.noturno) L.push('noturno: de dia fica na toca');
    if (d.hover) L.push('voa');
    if (d.poison) L.push('golpe venenoso (' + d.poison + ' s)');
    if (d.sp && d.sp.length) L.push('golpe especial à distância');
    if (d.esp) L.push(d.espNome ? 'golpe especial: ' + d.espNome : 'golpes especiais de chefe');
    if (d.kite) L.push('recua para manter distância');
    if (d.parry) L.push('apara golpes de frente');
    if (d.flee && d.flee.at) L.push('foge com ' + pct(d.flee.at) + ' da vida');
    if (d.noFlinch) L.push('não recua ao apanhar');
    if (d.poise) L.push('firme depois de atordoado');
    if (d.corrompido) L.push('Corrupção Vital por perto');
    if (d.sight) L.push('visão ' + d.sight + ', audição ' + (d.hearing || 0));
    return L;
  };
  BB.eficacia = function (d) {
    const ef = [], inef = [], dicas = [], gente = ehGente(d), chefe = V.ehChefe(d);
    const sag = Object.keys(V.FLECHAS || {}).filter((k) => V.FLECHAS[k].sagrada);
    if (sag.length) {
      const nm = sag.map((k) => V.FLECHAS[k].curto || V.FLECHAS[k].nome).join(', '), mul = V.FLECHAS[sag[0]].sagrada;
      if (gente) inef.push('Flechas ' + nm + ': sem bônus contra gente'); else ef.push('Flechas ' + nm + ': dano ×' + fmt(mul) + ' (não é gente)');
    }
    const est = flechas((F) => efeitosDe(F).some((x) => ['cego', 'lento', 'atordoa', 'sangra'].includes(x))), ven = flechas((F) => efeitosDe(F).includes('veneno'));
    if (chefe) {
      if (est.length) inef.push('Cegueira, lentidão, atordoar e sangramento não pegam (flechas ' + est.join(', ') + ')');
      if (ven.length) inef.push('Veneno dura metade (flecha ' + ven.join(', ') + ')');
    }
    const sm = d.stunMul != null ? d.stunMul : 1, sc = stunPorCat();
    if (d.noFlinch) inef.push('Não recua com golpes: atordoar não adianta');
    else if (sm < 1 && sc.length > 3) {
      ef.push('Atordoamento alto: ' + sc.slice(0, 2).map((x) => catNome(x.c)).join(', ') + ' (ainda o fazem recuar)');
      inef.push('Atordoamento baixo: ' + sc.slice(-2).map((x) => catNome(x.c)).join(', ') + ' (recua ×' + fmt(sm) + ')');
    }
    if (d.parry) dicas.push('Apara golpes de frente: ataque pelas costas.');
    if (d.poison) dicas.push('Envenena: o Chá de Raiz Amarga corta o veneno pela metade.');
    if (d.flee && d.flee.at) dicas.push('Foge com ' + pct(d.flee.at) + ' da vida: termine antes.');
    if (d.kite) dicas.push('Recua para longe: encurrale contra a parede.');
    if (d.noturno) dicas.push('Só sai à noite.');
    return { eficaz: ef, ineficaz: inef, dicas };
  };
  // materiais e prêmios fora da tabela de drops (regras gerais do jogo)
  BB.extras = function (kind) {
    const d = V.ENEMIES[kind], L = []; if (!d) return L;
    const D = V.FORJA && V.FORJA.dropsMonstros, tx = (t) => Object.keys(t).map((k) => nomeDe(k) + (t[k] > 1 ? ' ×' + t[k] : '')).join(', ');
    if (D) {
      if (d.chefe) L.push(tx(D.chefe) + ' (toda vitória)');
      else if (d.classe === 'subchefe') L.push(tx(D.subchefe) + ' (toda vitória)');
      else L.push(tx(D.comum) + ' (' + pct(D.chanceComum) + ')');
    }
    const f = V.FLECHAS_DROPS && V.FLECHAS_DROPS[kind]; if (f) L.push('Flecha ×' + f[1] + '–' + f[2] + ' (' + pct(f[0]) + ')');
    const ft = V.FLECHAS_DROPS_TIPO && V.FLECHAS_DROPS_TIPO[kind]; if (ft) L.push(nomeDe(ft[0]) + ' ×' + ft[2] + '–' + ft[3] + ' (' + pct(ft[1]) + ')');
    const tp = d.tcReg && V.TORRE_PECAS && V.TORRE_PECAS[d.tcReg], par = tp && (d.tcCat === 'elite' ? tp[0] : d.tcCat === 'chefe' ? tp[1] : null);
    if (par && V.itemDef(par[0])) L.push(nomeDe(par[0]) + ' (' + pct(par[1]) + ')');
    return L;
  };
  BB.trofeus = function (kind) {
    const L = [];
    for (const id of (V.bolsas && V.bolsas.TROFEUS && V.bolsas.TROFEUS[kind]) || []) L.push(id);
    if (V.EQUIP_CHEFES && V.EQUIP_CHEFES[kind]) L.push(V.EQUIP_CHEFES[kind]);
    if (V.ARCOS_CHEFES && V.ARCOS_CHEFES[kind]) L.push(V.ARCOS_CHEFES[kind]);
    return L.filter((id, i) => V.itemDef(id) && L.indexOf(id) === i);
  };
  BB.ficha = function (kind, S) {
    const d = V.ENEMIES[kind]; if (!d) return null;
    const r = (S && S.bestiario && S.bestiario[kind]) || {};
    return {
      kind, nome: d.name, titulo: d.titulo || null, nivel: d.level, vida: d.hp, golpe: d.attack ? d.attack.dmg : null, categoria: BB.categoria(d),
      regioes: BB.regioes(kind), habitat: BB.habitat(kind), comportamento: BB.comportamento(d), estado: BB.estado(S, kind), mortes: r.mortes || 0,
      drops: (d.drops || []).map((x) => ({ item: x.item, chance: x.chance, nome: nomeDe(x.item), mat: !!V.MATS[x.item] })),
      extras: BB.extras(kind), trofeus: BB.trofeus(kind), ...BB.eficacia(d),
    };
  };
  BB.descobertos = function (S) {
    const R = (S && S.bestiario) || {};
    return Object.keys(R).filter((k) => V.ENEMIES[k] && R[k] && (R[k].visto || R[k].mortes > 0))
      .sort((a, b) => (V.ENEMIES[a].level || 0) - (V.ENEMIES[b].level || 0) || V.ENEMIES[a].name.localeCompare(V.ENEMIES[b].name));
  };

  // ---------- quem dá o material X ----------
  BB.quemDa = function (mat) {
    const L = [];
    for (const k in V.ENEMIES) for (const x of V.ENEMIES[k].drops || []) if (x.item === mat) L.push({ kind: k, chance: x.chance });
    return L;
  };
  BB.lojasDe = function (id) {
    const L = [];
    for (const lid in V.LOJAS || {}) for (const v of V.LOJAS[lid].vende || []) if (v.id === id) {
      const sala = (indice().lojaSala[lid] || [])[0], F = V.LOJAS[lid];
      const mid = v.se && v.se.flag && /^mis_/.test(v.se.flag) ? v.se.flag.slice(4) : null;
      L.push({ lid, nome: F.nome, preco: v.preco != null ? v.preco : (V.economia ? V.economia.preco(id) : 0), qtd: v.qtd || 1, moeda: F.moeda || null, mats: v.mats || null,
        regiao: sala ? BB.regiaoDe(sala) : null, cond: v.se ? (mid && V.MISSOES && V.MISSOES[mid] ? 'depois de "' + V.MISSOES[mid].titulo + '"' : 'só sob condição') : null });
    }
    return L;
  };
  // fontes de um material, respeitando a descoberta: criatura não vista vira "???"; chance só depois de derrotar
  BB.fontesMat = function (mat, S) {
    const mons = [], porReg = {};
    for (const q of BB.quemDa(mat)) {
      const st = BB.estado(S, q.kind), regs = BB.regioes(q.kind).map((r) => r.regiao);
      mons.push({ kind: q.kind, nome: st ? V.ENEMIES[q.kind].name : null, chance: st === 2 ? q.chance : null, regioes: regs, estado: st });
      for (const r of regs.length ? regs : ['região não registrada']) (porReg[r] = porReg[r] || []).push(mons[mons.length - 1]);
    }
    const regras = [], D = V.FORJA && V.FORJA.dropsMonstros;
    if (D) {
      if (D.comum && D.comum[mat]) regras.push('Qualquer criatura comum (' + pct(D.chanceComum) + ')');
      if (D.subchefe && D.subchefe[mat]) regras.push('Subchefes e elites (toda vitória)');
      if (D.chefe && D.chefe[mat]) regras.push('Chefes (toda vitória)');
    }
    const chao = (indice().chao[mat] || []).map((sid) => V.ROOMS[sid].name).filter((n, i, a) => a.indexOf(n) === i);
    return { mons, porReg, lojas: BB.lojasDe(mat), chao, regras };
  };
  BB.materiais = () => Object.keys(V.MATS || {}).sort((a, b) => nomeDe(a).localeCompare(nomeDe(b)));

  // =====================================================================================================
  // A. Guia de Builds
  // =====================================================================================================
  const SLOTS_PECA = () => (V.EQUIP_SLOTS || []).filter((s) => s.id !== 'arma' && s.id !== 'arma2');
  const ESTILOS = [
    { id: 'rapido', nome: 'Combate rápido', nota: (w) => w.fps * 1000 + w.dmg, filtro: (w) => catDe(w) !== 'arco', pesos: { vel: 3, certeiro: 2, dano: 1 },
      texto: 'Muitos golpes curtos: entrar, cortar e sair antes do revide.' },
    { id: 'dano', nome: 'Dano elevado', nota: (w) => w.dmg * 1000 + w.fps, filtro: (w) => catDe(w) !== 'arco', pesos: { dano: 3, certeiro: 1.5, vel: 0.3 },
      texto: 'Poucos golpes que contam: esperar a abertura e acertar forte.' },
    { id: 'defesa', nome: 'Defesa', nota: (w) => w.dmg * 1000 + (w.dur || 0), filtro: (w) => !!w.guard, pesos: { def: 3, vida: 1.5 },
      texto: 'Aguentar na frente: segurar a guarda e responder.' },
    { id: 'resistencia', nome: 'Resistência', nota: (w) => (w.dur || 0) * 1000 + w.dmg, filtro: (w) => catDe(w) !== 'arco', pesos: { vida: 3, def: 1.5 },
      texto: 'Lutas longas: muita vida e arma que não quebra cedo.' },
    { id: 'certeiro', nome: 'Golpe certeiro', nota: (w) => w.dmg * w.fps, filtro: (w) => catDe(w) !== 'arco', pesos: { certeiro: 3, dano: 1.5, vel: 0.5 },
      texto: 'Golpe certeiro vale 1,5x: quanto mais golpes por segundo, mais chances.' },
    { id: 'alcance', nome: 'Alcance', nota: (w) => w.reach * 1000 + w.dmg, filtro: (w) => catDe(w) !== 'arco', pesos: { dano: 2, def: 1, vida: 1 },
      texto: 'Manter a criatura na ponta da arma, longe dos dentes.' },
    { id: 'distancia', nome: 'À distância', nota: (w) => w.dmg * (w.precisao || 0.75), filtro: (w) => catDe(w) === 'arco', pesos: { certeiro: 2, dano: 2, vel: 1 },
      texto: 'De longe, com flecha: acertar antes que cheguem.' },
  ];
  BB.ESTILOS = ESTILOS;
  // normalização de cada atributo das peças pelo maior valor que existe (vida tem números maiores que defesa)
  function maximos() {
    const mx = {}; for (const k in V.EQUIP_ATRIB) mx[k] = 1;
    for (const id in V.ITEMS) { const d = V.ITEMS[id]; if (d.type !== 'equip' || !d.at) continue; for (const k in d.at) mx[k] = Math.max(mx[k] || 1, d.at[k]); }
    return mx;
  }
  const notaPeca = (d, pesos, mx) => { let s = 0; for (const k in d.at || {}) s += (pesos[k] || 0) * d.at[k] / (mx[k] || 1); return s; };
  function escolhePecas(pesos, nvMax, mx) {
    const out = {}, usados = new Set();
    for (const s of SLOTS_PECA()) {
      const tipo = s.id === 'anel2' ? 'anel' : s.id;
      let melhor = null, mn = 0;
      for (const id in V.ITEMS) {
        const d = V.ITEMS[id]; if (d.type !== 'equip' || d.slot !== tipo || usados.has(id) || (d.nivel || 1) > nvMax) continue;
        const n = notaPeca(d, pesos, mx);
        if (n > mn + 1e-9 || (melhor && Math.abs(n - mn) < 1e-9 && (d.nivel || 1) < (V.ITEMS[melhor].nivel || 1))) { melhor = id; mn = n; }
      }
      out[s.id] = melhor; if (melhor) usados.add(melhor);
    }
    return out;
  }
  // posição da arma entre todas (0 = pior, 1 = melhor)
  let DIST = null;
  function distribuicao() {
    if (DIST && DIST.n === Object.keys(V.WEAPONS).length) return DIST;
    const ws = Object.values(V.WEAPONS), corpo = ws.filter((w) => catDe(w) !== 'arco'), ord = (L, f) => L.map(f).filter((x) => x != null).sort((a, b) => a - b);
    DIST = { n: ws.length, dmg: ord(ws, (w) => w.dmg), fps: ord(ws, (w) => w.fps), reach: ord(corpo, (w) => w.reach), dur: ord(ws, (w) => w.dur), stun: ord(corpo, (w) => w.stun) };
    return DIST;
  }
  const posicao = (L, v) => { if (!L.length || v == null) return 0.5; let i = 0; while (i < L.length && L[i] < v) i++; let j = i; while (j < L.length && L[j] === v) j++; return ((i + j) / 2) / L.length; };
  BB.analisa = function (wid, pecas, S) {
    const w = V.WEAPONS[wid], D = distribuicao(), vant = [], lim = [];
    if (!w) return { vant, lim };
    const arco = catDe(w) === 'arco';
    const p = { dmg: posicao(D.dmg, w.dmg), fps: posicao(D.fps, w.fps), dur: posicao(D.dur, w.dur), reach: arco ? null : posicao(D.reach, w.reach), stun: arco ? null : posicao(D.stun, w.stun) };
    if (p.fps >= 0.75) vant.push('Rápida: velocidade ' + w.fps + ' (entre as mais rápidas)'); else if (p.fps <= 0.25) lim.push('Lenta: velocidade ' + w.fps);
    if (p.dmg >= 0.75) vant.push('Dano alto: ' + w.dmg); else if (p.dmg <= 0.25) lim.push('Dano baixo: ' + w.dmg);
    if (p.reach != null) { if (p.reach >= 0.75) vant.push('Alcance longo: ' + w.reach); else if (p.reach <= 0.25) lim.push('Alcance curto (' + w.reach + '): precisa chegar perto'); }
    if (p.dur >= 0.75) vant.push('Durável: ' + w.dur); else if (p.dur <= 0.25) lim.push('Gasta rápido: durabilidade ' + w.dur);
    if (p.stun != null && p.stun >= 0.75) vant.push('Atordoa mais: ' + fmt(w.stun) + ' s por golpe');
    if (w.guard) vant.push('Defende com a arma (guarda)');
    if (V.equipamento && V.equipamento.duasMaos(wid)) lim.push('Duas mãos: sem segunda arma');
    if (w.municao) lim.push('Gasta ' + nomeDe(w.municao).toLowerCase() + 's; precisão ' + pct(w.precisao || 0.75));
    if (S && (w.minLevel || 1) > S.level) lim.push('Requer nível ' + w.minLevel + ' (Zero: ' + S.level + ')');
    const bruto = {}; for (const k in V.EQUIP_ATRIB) bruto[k] = 0;
    for (const s in pecas) { const id = pecas[s]; if (!id) continue; for (const k in V.ITEMS[id].at || {}) bruto[k] = (bruto[k] || 0) + V.ITEMS[id].at[k]; }
    const total = {}; for (const k in bruto) total[k] = Math.min(V.EQUIP_ATRIB[k].teto, bruto[k]);
    for (const k in bruto) if (bruto[k] > V.EQUIP_ATRIB[k].teto) lim.push(V.EQUIP_ATRIB[k].nome + ' passa do teto (' + V.EQUIP_ATRIB[k].teto + V.EQUIP_ATRIB[k].suf + '): ' + (bruto[k] - V.EQUIP_ATRIB[k].teto) + ' se perdem');
    if (total.def != null && total.def < 5) lim.push('Pouca defesa nas peças (' + total.def + '%)');
    const vazios = Object.keys(pecas).filter((s) => !pecas[s]); if (vazios.length) lim.push(vazios.length + (vazios.length > 1 ? ' espaços sem peça' : ' espaço sem peça') + ' útil nesta faixa');
    return { vant, lim, bruto, total };
  };
  // builds para a faixa de nível ('nivel': até o nível de Zero; 'todas')
  BB.builds = function (S, faixa) {
    const nv = faixa === 'todas' ? 999 : Math.max(1, (S && S.level) || 1), mx = maximos();
    let armas = Object.keys(V.WEAPONS).filter((id) => (V.WEAPONS[id].minLevel || 1) <= nv);
    if (!armas.length) { const m = Math.min(...Object.values(V.WEAPONS).map((w) => w.minLevel || 1)); armas = Object.keys(V.WEAPONS).filter((id) => (V.WEAPONS[id].minLevel || 1) === m); }
    const L = [], mk = (id, nome, texto, ids, nota, pesos, fam) => {
      if (!ids.length) return;
      const ord = ids.slice().sort((a, b) => nota(V.WEAPONS[b]) - nota(V.WEAPONS[a]) || a.localeCompare(b));
      const pecas = escolhePecas(pesos, nv, mx);
      L.push({ id, nome, texto, familia: fam || null, arma: ord[0], alternativas: ord.slice(0, 6), pecas, pesos, ...BB.analisa(ord[0], pecas, S) });
    };
    for (const e of ESTILOS) mk(e.id, e.nome, e.texto, armas.filter((id) => e.filtro(V.WEAPONS[id])), e.nota, e.pesos);
    const cats = [...new Set(armas.map((id) => catDe(V.WEAPONS[id])))].sort((a, b) => catNome(a).localeCompare(catNome(b)));
    for (const c of cats) mk('fam_' + c, 'Família: ' + catNome(c), 'O melhor da família ' + catNome(c).toLowerCase() + ' nesta faixa, com peças equilibradas.',
      armas.filter((id) => catDe(V.WEAPONS[id]) === c), (w) => w.dmg * 1000 + w.fps, { dano: 1.2, def: 1, vida: 1, vel: 0.5, certeiro: 0.5 }, c);
    return L;
  };
  BB.possui = function (S) {
    const P = new Set(); if (!S) return P;
    for (const it of S.inv || []) P.add(it.id);
    for (const a of (S.arsenal && S.arsenal.armas) || []) P.add(a.id);
    for (const s in S.equipado || {}) if (S.equipado[s]) P.add(S.equipado[s].id);
    for (const x of S.armazem || []) P.add(x.id);
    return P;
  };
  BB.atribArma = function (id) {
    const w = V.WEAPONS[id]; if (!w) return [];
    const L = ['Dano ' + w.dmg, (catDe(w) === 'arco' ? 'Alcance ' : 'Alcance ') + w.reach, 'Velocidade ' + w.fps, 'Durabilidade ' + w.dur];
    if (w.stun) L.push('Atordoa ' + fmt(w.stun) + ' s');
    L.push(V.equipamento && V.equipamento.duasMaos(id) ? 'Duas mãos' : 'Uma mão');
    if (w.precisao) L.push('Precisão ' + pct(w.precisao));
    if (w.afinidade) L.push('Afinidade: ' + w.afinidade);
    return L;
  };
  const atribTexto = (at) => Object.keys(at || {}).map((k) => (V.EQUIP_ATRIB[k] ? V.EQUIP_ATRIB[k].nome : k) + ' +' + at[k] + (V.EQUIP_ATRIB[k] ? V.EQUIP_ATRIB[k].suf : '')).join(' · ');

  // =====================================================================================================
  // C. Poções, venenos e a Alquimista
  // =====================================================================================================
  const RECEITAS = [   // [produto, quantidade, materiais, ouro] — só produtos e materiais que existem; checado na instalação
    ['pocao_vermelha', 1, { raiz_amarga: 2, casca_espinho: 1 }, 18],
    ['pocao_azul', 1, { cristal_toca: 1, sal_pedra: 1 }, 18],
    ['balsamo', 1, { raiz_amarga: 2, seiva_negra: 1 }, 10],
    ['elixir_folego', 1, { cinza_viva: 1, raiz_amarga: 1 }, 22],
    ['cha_raiz', 1, { raiz_amarga: 1 }, 3],
    ['flecha_peconha', 6, { glandula_lodo: 2, ferrao_vespa: 1 }, 30],
  ];
  // Mãe Inácia, a boticária da Escarpa, também prepara (desde a 2.8.0, pedido do autor): mais cedo na história,
  // do jeito antigo — pede materiais da própria região (Escarpa, Rotas) e em quantidade maior, e rende menos flecha.
  // Kira, mais tarde, é a alquimista de verdade: receita mais curta, com material de caverna e lodo.
  const RECEITAS_INACIA = [
    ['pocao_vermelha', 1, { raiz_amarga: 3, seda_toca: 2, garra: 2 }, 24],
    ['pocao_azul', 1, { sal_pedra: 3, pena_escarpa: 2 }, 26],
    ['balsamo', 1, { raiz_amarga: 4, couro_duna: 1 }, 14],
    ['elixir_folego', 1, { pena_escarpa: 2, sal_pedra: 2, raiz_amarga: 2 }, 30],
    ['cha_raiz', 1, { raiz_amarga: 2 }, 4],
    ['flecha_peconha', 3, { ferrao_vespa: 2, osso: 2 }, 24],
  ];
  BB.ALQUIMISTA = 'bm_kira';
  BB.BOTICARIA = 're_boticario';
  BB.PREPARADORES = [BB.ALQUIMISTA, BB.BOTICARIA];
  BB.receitas = (npc) => (V.RECEITAS_ALQUIMIA || []).filter((r) => !npc || r.alquimista === npc);
  BB.receitaDe = (id, npc) => (V.RECEITAS_ALQUIMIA || []).find((r) => r.id === id && (!npc || r.alquimista === npc)) || null;
  BB.ehProduto = function (id) {
    const d = V.ITEMS[id]; if (!d || d.type !== 'consumivel') return false;
    const u = d.usa || {};
    return !!(u.cura || u.energia || /veneno|peçonha/i.test((d.name || '') + ' ' + (d.desc || '')) || BB.receitaDe(id));
  };
  BB.produtos = () => Object.keys(V.ITEMS).filter(BB.ehProduto).sort((a, b) => {
    const t = (id) => ({ Cura: 0, Energia: 1, 'Antídoto': 2, Veneno: 3 }[BB.tipo(id)] || 4);
    return t(a) - t(b) || nomeDe(a).localeCompare(nomeDe(b));
  });
  BB.tipo = function (id) {
    const d = V.ITEMS[id] || {}, u = d.usa || {}, F = V.FLECHAS && V.FLECHAS[id];
    if (u.cura) return 'Cura'; if (u.energia) return 'Energia';
    if (F && efeitosDe(F).includes('veneno')) return 'Veneno';
    if (/veneno/i.test(d.desc || '') && u.evento) return 'Antídoto';
    return 'Veneno';
  };
  const tecQueProduz = (id) => { const T = V.TECNICAS || {}; for (const k in T) if (T[k].produz === id) return k; return null; };
  const tecQueUsa = (tid) => { const T = V.TECNICAS || {}; for (const k in T) if (T[k].req && T[k].req[tid] != null && T[k].tipo === 'ativa') return k; return null; };
  BB.efeito = function (id) {
    const d = V.ITEMS[id] || {}, u = d.usa || {}, F = V.FLECHAS && V.FLECHAS[id];
    if (u.cura) return 'Recupera ' + u.cura + ' de vida na hora.';
    if (u.energia) return 'Devolve ' + u.energia + ' de SP (energia) e acaba com a exaustão.';
    if (F && F.efeito) { const e = Array.isArray(F.efeito[0]) ? F.efeito : [F.efeito]; return 'Flecha (+' + (F.dano || 0) + ' de dano): ' + e.map((x) => x[0] + ' por ' + x[1] + ' s, ' + pct(x[2])).join('; ') + '.'; }
    const tp = tecQueProduz(id), tu = tp && tecQueUsa(tp);
    if (tu && V.TECNICAS[tu].desc) return 'Usado pela técnica ' + V.TECNICAS[tu].nome + ': ' + V.TECNICAS[tu].desc(1);
    return d.desc || '';
  };
  BB.combate = function (id) {
    const t = BB.tipo(id), dps = V.BALANCE && V.BALANCE.poison ? V.BALANCE.poison.dps : null, F = V.FLECHAS && V.FLECHAS[id];
    if (t === 'Cura') return 'Cura direta: não tira o veneno.';
    if (t === 'Energia') return 'Para técnicas, Origami Sombra e guarda.';
    if (t === 'Antídoto') return 'O veneno tira ' + (dps != null ? fmt(dps) : '?') + ' de vida por segundo e nunca desce de 25% da vida.';
    if (F) return 'Em chefes, o veneno dura metade.';
    const tp = tecQueProduz(id); if (tp) return 'Só a técnica ' + (V.TECNICAS[tecQueUsa(tp)] || {}).nome + ' consome.';
    return '';
  };
  // outras fontes reais: falas de NPC e recompensas de missão que dão o item
  BB.outrasFontes = function (id) {
    const L = [], da = (a) => { const x = [].concat(a || []); for (const y of x) { if (!y) continue; if (Array.isArray(y)) { if (y.some(da)) return true; continue; } const v = y.da; if (v === id || (Array.isArray(v) && v[0] === id)) return true; } return false; };
    for (const k in V.FALAS || {}) for (const r of V.FALAS[k] || []) if (r && da(r.faz) && V.NPCS && V.NPCS[k]) { const n = V.NPCS[k].name + ' (em conversa)'; if (!L.includes(n)) L.push(n); }
    const ms = Object.keys(V.MISSOES || {}).filter((mid) => da(V.MISSOES[mid].recompensa)).map((mid) => '"' + V.MISSOES[mid].titulo + '"');
    if (ms.length) L.push('Recompensa de ' + (ms.length > 1 ? ms.length + ' missões: ' : 'missão ') + ms.slice(0, 2).join(', ') + (ms.length > 2 ? '…' : ''));
    const tp = tecQueProduz(id); if (tp) L.push('Técnica ' + V.TECNICAS[tp].nome + ' (' + (V.TECNICAS[tp].classe || '') + '): ' + (V.TECNICAS[tp].desc ? V.TECNICAS[tp].desc(1) : ''));
    const ft = Object.keys(V.FLECHAS_DROPS_TIPO || {}).filter((k) => V.FLECHAS_DROPS_TIPO[k][0] === id);
    if (ft.length) L.push('Drop de gente armada (' + ft.length + (ft.length > 1 ? ' tipos' : ' tipo') + ')');
    if (V.origami && V.origami.lootPocao && /^pocao_/.test(id)) L.push('Às vezes em vasos e caixotes quebrados');
    return L;
  };
  BB.alquimista = function (npc) {
    npc = npc || BB.ALQUIMISTA; const N = (V.NPCS || {})[npc] || {}, sid = indice().npcSala[npc], R = sid && V.ROOMS[sid];
    const F = R && R.fortaleza && V.FORTALEZAS && V.FORTALEZAS[R.fortaleza.cla], E = F && F.entrada, ER = E && V.ROOMS[E.sala];
    const servicos = npc === BB.BOTICARIA
      ? ['Loja da botica (bálsamo, elixir, raiz, trapo)', 'Preparo do jeito antigo: mais erva e material da região, mas desde cedo']
      : ['Preparo de poções e venenos: material e ouro na mesa, frasco na hora'];
    for (const r of (V.FALAS && V.FALAS[npc]) || []) for (const a of [].concat(r.faz || [])) if (a && a.inicia && V.MISSOES[a.inicia]) servicos.push('Missão: ' + V.MISSOES[a.inicia].titulo);
    const mats = []; for (const r of BB.receitas(npc)) for (const k in r.materiais) if (!mats.includes(k)) mats.push(k);
    return { npc, nome: N.name || npc, sala: sid || null, local: R ? R.name : '?', regiao: R ? (R.fortaleza ? R.fortaleza.nome : BB.regiaoDe(sid)) : '?',
      entrada: ER ? ER.name + ' (' + BB.regiaoDe(E.sala) + ')' : null, servicos, prepara: BB.receitas(npc).map((r) => r.id), materiais: mats };
  };
  // preparo atômico: confere tudo; só então cobra (uma vez) e entrega
  BB.prepara = function (G, r) {
    const S = G.S, EC = V.economia, q = r.qtd || 1;
    if (!r || !V.itemDef(r.id)) return 'Receita sem produto.';
    if ((S.gold || 0) < r.ouro) return 'Falta ouro: ' + r.ouro + ' (você tem ' + (S.gold || 0) + '). Nada foi gasto.';
    S.mats = S.mats || {};
    const falta = []; for (const k in r.materiais) if ((S.mats[k] || 0) < r.materiais[k]) falta.push(nomeDe(k) + ' ' + (S.mats[k] || 0) + '/' + r.materiais[k]);
    if (falta.length) return 'Falta material: ' + falta.join(', ') + '. Nada foi gasto.';
    if (!(q > 1 ? EC.cabeN(G, r.id, q) : EC.cabe(G, r.id))) return 'Sem espaço na bolsa. Nada foi gasto.';
    S.gold -= r.ouro; for (const k in r.materiais) S.mats[k] -= r.materiais[k];
    let dados = 0; for (let i = 0; i < q; i++) if (G.giveItem(r.id, true)) dados++;
    if (dados < q && !(EC.temArmazem(G) && EC.guardaNoArmazem(G, r.id, q - dados)) && EC.noChao) EC.noChao(G, r.id, q - dados);
    if (V.estado) V.estado.emite(G, 'preparo', { id: r.id, qtd: q, npc: r.alquimista });
    G.toast(BB.alquimista(r.alquimista).nome.split(',')[0] + ' preparou: ' + nomeDe(r.id) + (q > 1 ? ' ×' + q : '') + ' · −' + r.ouro + ' ouro');
    if (V.audio) V.audio.play('pickup');
    return null;
  };
  BB.qtdTem = (S, id) => (S.inv || []).filter((x) => x.id === id).reduce((a, x) => a + (x.n || 1), 0) + (S.armazem || []).filter((x) => x.id === id).reduce((a, x) => a + (x.n || 1), 0);

  // =====================================================================================================
  // desenho: texto com quebra em cache, listas roláveis, retratos
  // =====================================================================================================
  const QB = new Map();
  function quebra(ctx, k, s, w) {
    const ch = ctx.font + '|' + w + '|' + s; let r = QB.get(ch);
    if (!r) { if (QB.size > 900) QB.clear(); r = k.wrap(ctx, s, w); QB.set(ch, r); }
    return r;
  }
  // seções [{ t, linhas: [{ s, cor, b, px, ic }] }] em fluxo; devolve o y final
  function secoes(ctx, k, L, x, y, w, yMax) {
    ctx.textAlign = 'left';
    for (const sc of L) {
      if (!sc || y > yMax - 14) break;
      if (sc.t) { ctx.fillStyle = COR.sec; ctx.font = k.font(12, 'bold'); ctx.fillText(sc.t.toUpperCase(), x, y); y += 18; }
      for (const l of sc.linhas || []) {
        if (l == null) continue;
        const ind = l.ic ? 24 : 0; ctx.font = k.font(l.px || 13, l.b ? 'bold' : '');
        const ls = quebra(ctx, k, l.s, w - ind);
        for (let i = 0; i < ls.length; i++) {
          if (y > yMax) return y;
          if (i === 0 && l.ic) V.drawItem(ctx, l.ic, x + 9, y - 5, 18);
          ctx.fillStyle = l.cor || COR.txt; ctx.fillText(ls[i], x + ind, y); y += l.lh || 17;
        }
      }
      y += 7;
    }
    return y;
  }
  function lista(ctx, k, m, campo, n, x, y, w, h, alt, linha, aoConfirmar) {
    const vis = Math.max(1, Math.floor(h / alt)); m[campo] = Math.max(0, Math.min(m[campo] || 0, n - 1));
    const ini = Math.max(0, Math.min((m[campo] || 0) - Math.floor(vis / 2), n - vis));
    for (let i = ini; i < Math.min(n, ini + vis); i++) {
      const yy = y + (i - ini) * alt, sel = i === m[campo];
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.26)' : 'rgba(0,0,0,0.28)'; ctx.fillRect(x, yy, w, alt - 4);
      if (sel) { ctx.strokeStyle = COR.sel; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, yy + 0.5, w - 1, alt - 5); }
      linha(i, x, yy, w, alt - 4, sel);
      if (tm()) tm().linha(m, campo, i, x, yy, w, alt - 4, aoConfirmar);
    }
    if (!n) { ctx.fillStyle = COR.fraco; ctx.font = k.font(14); ctx.textAlign = 'left'; ctx.fillText('— nada ainda —', x + 10, y + 22); }
    if (n > vis) {     // rolagem: indicador e botões (página)
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.textAlign = 'right'; ctx.fillText((m[campo] + 1) + '/' + n, x + w, y + vis * alt + 14); ctx.textAlign = 'left';
      if (tm()) {
        const by = y + vis * alt + 22, bw = (w - 60) / 2;
        tm().botao(ctx, x, by, bw, 36, '▲', () => { m[campo] = Math.max(0, m[campo] - vis); }, { fonte: 16, desligado: m[campo] <= 0 });
        tm().botao(ctx, x + bw + 6, by, bw, 36, '▼', () => { m[campo] = Math.min(n - 1, m[campo] + vis); }, { fonte: 16, desligado: m[campo] >= n - 1 });
      }
    }
    return vis;
  }
  // retrato da criatura: desenhada uma vez numa tela de lado (a mesma arte do jogo) e recortada
  const RET = {};
  BB.retrato = function (kind) {
    let r = RET[kind]; const agora = performance.now();
    if (r && (r.ok || r.n >= 12 || agora - r.t < 400)) return r;
    const c = (r && r.c) || document.createElement('canvas'); c.width = 720; c.height = 720;
    const x = c.getContext('2d', { willReadFrequently: true });
    try {
      const e = new V.Enemy({ kind, id: 'bib_' + kind, tx: 0, ty: 10 }, V.game);
      e.state = 'dormant'; e.t = 0.4; e.face = 1; e.showHp = 0; e.flash = 0; e.auraT = 0;
      e.draw(x, { x: e.cx() - 360, y: e.feetY() - 620 });
    } catch (err) { /* sem arte: fica a moldura */ }
    let px = 0, x0 = 720, y0 = 720, x1 = 0, y1 = 0;
    try {
      const d = x.getImageData(0, 0, 720, 720).data;
      for (let yy = 0; yy < 720; yy += 3) for (let xx = 0; xx < 720; xx += 3) if (d[(yy * 720 + xx) * 4 + 3] > 12) { px++; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    } catch (err) { /* tela protegida */ }
    r = RET[kind] = { c, ok: px > 40, n: ((r && r.n) || 0) + 1, t: agora, bb: px ? { x: Math.max(0, x0 - 3), y: Math.max(0, y0 - 3), w: Math.min(720, x1 + 4) - Math.max(0, x0 - 3), h: Math.min(720, y1 + 4) - Math.max(0, y0 - 3) } : null };
    return r;
  };
  function desenhaRetrato(ctx, kind, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(176,138,58,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const r = BB.retrato(kind); if (!r || !r.bb) return;
    const s = Math.min((w - 12) / r.bb.w, (h - 12) / r.bb.h, 1.8), dw = r.bb.w * s, dh = r.bb.h * s;
    ctx.drawImage(r.c, r.bb.x, r.bb.y, r.bb.w, r.bb.h, x + (w - dw) / 2, y + h - 6 - dh, dw, dh);
  }

  // =====================================================================================================
  // menu da Biblioteca
  // =====================================================================================================
  const ABA_IDX = { builds: 0, bestiario: 1, pocoes: 2 };
  BB.abre = function (G, secao, opcoes) {
    G = G || V.game; const o = opcoes || {};
    const aba = typeof secao === 'number' ? Math.max(0, Math.min(2, secao)) : ABA_IDX[secao] != null ? ABA_IDX[secao] : 0;
    G.menu = { type: 'biblioteca', aba, iA: 0, iB: 0, iM: 0, iC: 0, alt: 0, det: false, faixa: 'nivel', modoB: 'criaturas', aoFechar: o.aoFechar || null, msg: null };
    som(); return G.menu;
  };
  BB.fecha = function (G, m) { const f = m && m.aoFechar; G.menu = null; if (typeof f === 'function') f(G); };
  const CACHE = {};
  function dados(G, m) {
    const S = G.S;
    if (m.aba === 0) {
      const ch = m.faixa + '|' + S.level + '|' + Object.keys(V.ITEMS).length + '|' + Object.keys(V.WEAPONS).length;
      if (CACHE.bk !== ch) { CACHE.bk = ch; CACHE.b = BB.builds(S, m.faixa); }
      return CACHE.b;
    }
    if (m.aba === 1) {
      if (m.modoB === 'material') { if (!CACHE.mats) CACHE.mats = BB.materiais(); return CACHE.mats; }
      const ch = BB._ver + '|' + Object.keys(S.bestiario || {}).length + '|' + (S === CACHE.dS);
      if (CACHE.dk !== ch) { CACHE.dk = ch; CACHE.dS = S; CACHE.d = BB.descobertos(S); }
      return CACHE.d;
    }
    if (!CACHE.p || CACHE.pn !== Object.keys(V.ITEMS).length) { CACHE.pn = Object.keys(V.ITEMS).length; CACHE.p = BB.PREPARADORES.map((n) => '@' + n).concat(BB.produtos()); }
    return CACHE.p;
  }
  BB.dados = dados;
  const campoDe = (m) => (m.aba === 0 ? 'iA' : m.aba === 2 ? 'iC' : m.modoB === 'material' ? 'iM' : 'iB');
  function navega(m, campo, n) {
    const I = V.input; if (!n) { m[campo] = 0; return; }
    if (I.pressed('up')) { m[campo] = ((m[campo] || 0) + n - 1) % n; som(); }
    if (I.pressed('down')) { m[campo] = ((m[campo] || 0) + 1) % n; som(); }
    m[campo] = Math.max(0, Math.min(m[campo] || 0, n - 1));
  }
  const trocaModo = (m) => { if (m.aba === 0) { m.faixa = m.faixa === 'todas' ? 'nivel' : 'todas'; m.iA = 0; m.alt = 0; } else if (m.aba === 1) { m.modoB = m.modoB === 'material' ? 'criaturas' : 'material'; } m.det = false; };
  const UPD = function (G, m) {
    const I = V.input;
    if (I.pressed('pause')) { I.consume('pause'); if (m.det) { m.det = false; som(); return; } BB.fecha(G, m); return; }
    if (I.pressed('left') || I.pressed('right')) { m.aba = (m.aba + (I.pressed('left') ? 2 : 1)) % 3; m.det = false; m.msg = null; som(); return; }
    const L = dados(G, m), campo = campoDe(m);
    if (m.det && m.aba === 0) { const b = L[m.iA]; navega(m, 'alt', b ? b.alternativas.length : 0); }
    else navega(m, campo, L.length);
    if (I.pressed('punch') && m.aba !== 2) { I.consume('punch'); trocaModo(m); som(); }
    if ((I.pressed('interact') || I.pressed('jump')) && !m.det && L.length) { I.consume('interact'); I.consume('jump'); m.det = true; m.alt = 0; som(); }
  };

  function cabecalho(ctx, G, m, k) {
    const W = V.W, H = V.H;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 14, 12, W - 28, H - 24, 0.97);
    ctx.textAlign = 'left'; ctx.fillStyle = COR.tit; ctx.font = k.font(22, 'bold'); ctx.fillText('Biblioteca', 32, 48);
    ABAS.forEach((a, i) => {
      const x = 196 + i * 190, sel = m.aba === i;
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.3)' : 'rgba(0,0,0,0.3)'; ctx.fillRect(x, 24, 180, 36);
      ctx.strokeStyle = sel ? COR.sel : 'rgba(176,138,58,0.4)'; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(x + 0.5, 24.5, 179, 35);
      ctx.fillStyle = sel ? '#fff2cf' : COR.fraco; ctx.font = k.font(15, sel ? 'bold' : ''); ctx.textAlign = 'center'; ctx.fillText(a.nome, x + 90, 47); ctx.textAlign = 'left';
      if (tm()) tm().aba(m, 'aba', i, x, 24, 180, 36, () => { m.det = false; m.msg = null; });
    });
    if (tm()) tm().botao(ctx, W - 116, 24, 84, 36, m.det ? 'Voltar' : 'Fechar', () => { if (m.det) m.det = false; else BB.fecha(G, m); });
  }
  function rodape(ctx, G, m, k) {
    const W = V.W, H = V.H;
    if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.textAlign = 'left'; ctx.fillText(m.msg, 32, H - 46, W - 64); }
    const modo = m.aba === 0 ? 'J faixa de nível · ' : m.aba === 1 ? 'J criaturas/material · ' : '';
    const t = toque() ? 'Toque na aba para trocar · na linha para escolher, de novo para ver os detalhes · ☰ ' + (m.det ? 'volta' : 'fecha')
      : '↑ ↓ escolher · ← → seção · E detalhes · ' + modo + 'Esc ' + (m.det ? 'voltar' : 'fechar');
    ctx.fillStyle = COR.dica; ctx.font = k.font(12); ctx.textAlign = 'left'; ctx.fillText(t, 32, H - 24, W - 64);
  }
  function botaoModo(ctx, m, k, txt) {
    if (tm()) tm().botao(ctx, 32, 72, 270, 32, txt, () => trocaModo(m), { fonte: 13 });
    else { ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText(txt, 36, 94); }
  }

  // ---------- A. desenho ----------
  const GRAU = (g) => (V.GRAUS && (V.GRAUS[g] || V.GRAUS.comum)) || { cor: '#ccc', nome: g };
  function moldura(ctx, id, x, y, s, tem) {
    const d = def(id), g = GRAU(d.grau || d.rarity);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x, y, s, s); ctx.strokeStyle = id ? g.cor : 'rgba(120,100,70,0.4)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    if (id) V.drawItem(ctx, id, x + s / 2, y + s / 2, Math.round(s * 0.72));
    if (id && tem) { ctx.fillStyle = COR.bom; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'right'; ctx.fillText('✓', x + s - 3, y + 13); ctx.textAlign = 'left'; }
  }
  function desenhaBuilds(ctx, G, m, k) {
    const S = G.S, L = dados(G, m), P = BB.possui(S), b = L[m.iA];
    if (m.det && b) return detalheBuild(ctx, G, m, k, b, P);
    botaoModo(ctx, m, k, m.faixa === 'todas' ? 'Faixa: todas as armas' : 'Faixa: até o nível ' + S.level);
    lista(ctx, k, m, 'iA', L.length, 32, 112, 270, 306, 38, (i, x, y, w, h, sel) => {
      const B = L[i], g = GRAU(V.WEAPONS[B.arma].rarity);
      V.drawItem(ctx, B.arma, x + 18, y + h / 2, 24);
      ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(14, 'bold'); ctx.fillText(B.nome, x + 38, y + 15, w - 44);
      ctx.fillStyle = g.cor; ctx.font = k.font(12); ctx.fillText(V.WEAPONS[B.arma].name + (P.has(B.arma) ? '  ✓' : ''), x + 38, y + 30, w - 44);
    }, () => { m.det = true; m.alt = 0; });
    if (!b) return;
    const x = 318, w = V.W - 32 - x;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, 72, w, 396);
    blocoArma(ctx, k, b.arma, x + 14, 84, w - 28, P, S);
    // peças por espaço
    ctx.fillStyle = COR.sec; ctx.font = k.font(12, 'bold'); ctx.fillText('PEÇAS COMPATÍVEIS (E: ver nomes e atributos)', x + 14, 196);
    SLOTS_PECA().forEach((s, i) => { const id = b.pecas[s.id]; moldura(ctx, id, x + 14 + i * 62, 204, 54, id && P.has(id)); });
    secoes(ctx, k, [
      { linhas: [{ s: 'Peças somam: ' + (atribTexto(b.total) || 'nada nesta faixa'), cor: COR.tit, b: true }] },
      { t: 'Estilo indicado', linhas: [{ s: b.texto }] },
      { t: 'Vantagens', linhas: (b.vant.length ? b.vant.slice(0, 2) : ['—']).map((s) => ({ s: '+ ' + s, cor: COR.bom })) },
      { t: 'Limitações', linhas: (b.lim.length ? b.lim.slice(0, 2) : ['—']).map((s) => ({ s: '− ' + s, cor: COR.mau })) },
    ], x + 14, 280, w - 28, 462);
  }
  function blocoArma(ctx, k, id, x, y, w, P, S) {
    const wd = V.WEAPONS[id], g = GRAU(wd.rarity);
    moldura(ctx, id, x, y, 76, P.has(id));
    ctx.textAlign = 'left'; ctx.fillStyle = g.cor; ctx.font = k.font(18, 'bold'); ctx.fillText(wd.name, x + 90, y + 20, w - 90);
    ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText(catNome(catDe(wd)) + ' · ' + g.nome + ' · nível ' + (wd.minLevel || 1) + (P.has(id) ? ' · Zero possui' : ''), x + 90, y + 40, w - 90);
    const at = BB.atribArma(id); ctx.fillStyle = COR.txt; ctx.font = k.font(13);
    const l = quebra(ctx, k, at.join(' · '), w - 90); l.slice(0, 3).forEach((s, i) => ctx.fillText(s, x + 90, y + 60 + i * 17));
    if ((wd.minLevel || 1) > S.level) { ctx.fillStyle = COR.mau; ctx.fillText('Requer nível ' + wd.minLevel, x, y + 96); }
  }
  function detalheBuild(ctx, G, m, k, b, P) {
    const S = G.S, alt = b.alternativas, wid = alt[Math.min(m.alt || 0, alt.length - 1)] || b.arma, an = BB.analisa(wid, b.pecas, S);
    ctx.fillStyle = COR.tit; ctx.font = k.font(17, 'bold'); ctx.textAlign = 'left'; ctx.fillText(b.nome, 32, 92);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(32, 102, 330, 366);
    blocoArma(ctx, k, wid, 42, 112, 310, P, S);
    ctx.fillStyle = COR.sec; ctx.font = k.font(12, 'bold'); ctx.fillText('OUTRAS ARMAS DESTE ESTILO (↑ ↓)', 42, 232);
    alt.forEach((id, i) => {
      const y = 240 + i * 36, sel = id === wid, g = GRAU(V.WEAPONS[id].rarity);
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.26)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(42, y, 310, 32);
      V.drawItem(ctx, id, 60, y + 16, 22); ctx.fillStyle = g.cor; ctx.font = k.font(13, sel ? 'bold' : ''); ctx.fillText(V.WEAPONS[id].name + (P.has(id) ? '  ✓' : ''), 80, y + 15, 260);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText('Dano ' + V.WEAPONS[id].dmg + ' · vel ' + V.WEAPONS[id].fps + ' · alc ' + V.WEAPONS[id].reach + ' · nv ' + (V.WEAPONS[id].minLevel || 1), 80, y + 29, 260);
      if (tm()) tm().zona(42, y, 310, 32, () => { m.alt = i; }, 'bib:alt:' + i);
    });
    const x = 378, w = V.W - 32 - x;
    SLOTS_PECA().forEach((s, i) => {
      const y = 102 + i * 30, id = b.pecas[s.id], d = def(id);
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y, w, 28);
      if (id) V.drawItem(ctx, id, x + 14, y + 14, 22);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText(s.nome, x + 30, y + 18);
      ctx.fillStyle = id ? GRAU(d.grau).cor : COR.dica; ctx.font = k.font(13, 'bold'); ctx.fillText(id ? d.name + (P.has(id) ? ' ✓' : '') : '— sem peça útil', x + 124, y + 18, 190);
      if (id) { ctx.fillStyle = COR.txt; ctx.font = k.font(12); ctx.fillText(atribTexto(d.at) + ' · nv ' + (d.nivel || 1), x + 320, y + 18, w - 326); }
    });
    secoes(ctx, k, [
      { linhas: [{ s: 'Soma: ' + (atribTexto(an.total) || 'nada'), cor: COR.tit, b: true }, { s: b.texto, cor: COR.fraco }] },
      { linhas: an.vant.slice(0, 3).map((s) => ({ s: '+ ' + s, cor: COR.bom })).concat(an.lim.slice(0, 3).map((s) => ({ s: '− ' + s, cor: COR.mau }))) },
    ], x, 392, w, 466);
  }

  // ---------- B. desenho ----------
  function secoesMonstro(f, S, curto) {
    const nada = (s) => [{ s, cor: COR.dica }];
    const regs = f.regioes.length ? f.regioes.map((r) => ({ s: r.regiao + (r.locais.length && r.locais[0] !== r.regiao ? ' — ' + r.locais.slice(0, curto ? 2 : 8).join(', ') + (curto && r.locais.length > 2 ? '…' : '') : '') })) : nada('Sem lugar fixo registrado (aparece em eventos).');
    const L = [];
    // a lenda (data/bestiario_lendas.js): o que se conta da criatura; aparece assim que Zero a vê
    const ld = V.BESTIARIO_LENDAS && V.BESTIARIO_LENDAS[f.kind];
    if (ld && f.estado >= 1) {
      let t = ld.t; if (curto) { const m = t.match(/^.+?[.!?](\s|$)/); if (m && m[0].length < t.length) t = m[0].trim() + ' … (E para ler)'; }
      L.push({ t: /^Lenda/.test(ld.de) ? ld.de : 'Lenda · ' + ld.de, linhas: [{ s: t, cor: '#d8c9a4' }] });
    }
    L.push({ t: 'Onde aparece', linhas: (curto ? regs.slice(0, 2) : regs) });
    if (f.habitat.length) L.push({ t: 'Habitat', linhas: [{ s: f.habitat.join(' · ') }] });
    L.push({ t: 'Comportamento', linhas: f.comportamento.length ? [{ s: f.comportamento.join(' · ') }] : nada('Desconhecido.') });
    if (f.estado < 2) {
      L.push({ t: 'Drops e materiais', linhas: nada('??? — derrote esta criatura para conhecer.') }, { t: 'Armas eficazes / ineficazes', linhas: nada('??? — desconhecido até a primeira vitória.') });
      return L;
    }
    const rar = (id) => { const R = V.drops && V.drops.raridade(id); return R ? ' · ' + ({ lendaria: 'lendária' }[R.r] || R.r) : ''; };
    const dr = f.drops.map((x) => ({ s: x.nome + ' — ' + pct(x.chance) + (x.chance >= 1 && (f.trofeus || []).includes(x.item) ? ' (troféu, 1ª vitória)' : rar(x.item)), ic: x.item }));
    L.push({ t: 'Drops (tabela)', linhas: dr.length ? (curto ? dr.slice(0, 3).concat(dr.length > 3 ? [{ s: '+' + (dr.length - 3) + ' (E para ver tudo)', cor: COR.dica }] : []) : dr) : nada('Nenhum item na tabela.') });
    const dm = (V.DROPS_MISSAO || []).filter((x) => x.kind === f.kind);
    if (dm.length) L.push({ t: 'Drops de missão', linhas: dm.map((x) => ({ s: nomeDe(x.item) + ' — 100% ' + x.como + (V.MISSOES && V.MISSOES[x.missao] ? ' ("' + V.MISSOES[x.missao].titulo + '")' : ''), ic: x.item })) });
    L.push({ t: 'Materiais (regras gerais)', linhas: f.extras.map((s) => ({ s })) });
    if (f.trofeus.length && !curto) L.push({ t: 'Troféus (primeira vitória)', linhas: f.trofeus.map((id) => ({ s: nomeDe(id), ic: id })) });
    L.push({ t: 'Mais eficaz', linhas: f.eficaz.length ? f.eficaz.map((s) => ({ s, cor: COR.bom })) : nada('Desconhecido.') });
    L.push({ t: 'Menos eficaz', linhas: f.ineficaz.length ? f.ineficaz.map((s) => ({ s, cor: COR.mau })) : nada('Desconhecido.') });
    if (f.dicas.length) L.push({ t: 'Para o combate', linhas: f.dicas.map((s) => ({ s })) });
    return L;
  }
  function cabecaMonstro(ctx, k, f, S, x, y, w) {
    ctx.textAlign = 'left'; ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText(f.nome, x, y, w);
    let yy = y + 20;
    if (f.titulo) { ctx.fillStyle = COR.fraco; ctx.font = k.font(13, 'italic'); ctx.fillText(f.titulo, x, yy, w); yy += 18; }
    ctx.fillStyle = COR.txt; ctx.font = k.font(13); ctx.fillText(f.categoria, x, yy, w); yy += 18;
    const dif = f.nivel - S.level, dt = dif >= 3 ? 'acima de Zero' : dif <= -3 ? 'abaixo de Zero' : 'no nível de Zero';
    ctx.fillText('Nível ' + f.nivel + ' (' + dt + ')', x, yy, w); yy += 18;
    ctx.fillText(f.estado === 2 ? 'Vida ' + f.vida + ' · golpe ' + (f.golpe != null ? f.golpe : '?') : 'Vida ??? · golpe ???', x, yy, w); yy += 18;
    ctx.fillStyle = f.estado === 2 ? COR.bom : COR.ouro; ctx.fillText(f.estado === 2 ? 'Derrotada ' + f.mortes + (f.mortes > 1 ? ' vezes' : ' vez') : 'Vista, ainda não derrotada', x, yy, w);
  }
  const FICHA = {};
  const fichaC = (kind, S) => { const ch = BB._ver + '|' + S.level; if (!FICHA[kind] || FICHA[kind].ch !== ch || FICHA[kind].S !== S) FICHA[kind] = { ch, S, f: BB.ficha(kind, S) }; return FICHA[kind].f; };
  function desenhaBestiario(ctx, G, m, k) {
    const S = G.S, L = dados(G, m);
    if (m.modoB === 'material') return desenhaMateriais(ctx, G, m, k, L);
    const kind = L[m.iB], f = kind && fichaC(kind, S);
    if (m.det && f) {
      desenhaRetrato(ctx, kind, 32, 72, 280, 210);
      cabecaMonstro(ctx, k, f, S, 32, 304, 280);
      secoes(ctx, k, secoesMonstro(f, S, false), 334, 86, V.W - 32 - 334, 466);
      return;
    }
    botaoModo(ctx, m, k, 'Criaturas (' + L.length + '/' + Object.keys(V.ENEMIES).length + ') · buscar material');
    lista(ctx, k, m, 'iB', L.length, 32, 112, 270, 306, 34, (i, x, y, w, h, sel) => {
      const kk = L[i], st = BB.estado(S, kk);
      ctx.fillStyle = st === 2 ? COR.bom : COR.ouro; ctx.font = k.font(13, 'bold'); ctx.fillText(st === 2 ? '●' : '○', x + 8, y + 19);
      ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(V.ENEMIES[kk].name, x + 26, y + 19, w - 74);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.textAlign = 'right'; ctx.fillText('Nv ' + V.ENEMIES[kk].level, x + w - 8, y + 19); ctx.textAlign = 'left';
    }, () => { m.det = true; });
    if (!L.length) { ctx.fillStyle = COR.fraco; ctx.font = k.font(14); secoes(ctx, k, [{ linhas: [{ s: 'O Bestiário se preenche com as criaturas que Zero vê e derrota pelo caminho.', cor: COR.fraco }] }], 330, 110, V.W - 32 - 330, 460); return; }
    if (!f) return;
    const x = 318, w = V.W - 32 - x;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, 72, w, 396);
    desenhaRetrato(ctx, kind, x + 10, 82, 150, 128);
    cabecaMonstro(ctx, k, f, S, x + 172, 100, w - 182);
    secoes(ctx, k, secoesMonstro(f, S, true), x + 12, 232, w - 24, 462);
  }
  function linhasFontes(fm, S, curto) {
    const L = [], regs = Object.keys(fm.porReg);
    if (regs.length) L.push({ t: 'Criaturas que soltam', linhas: regs.slice(0, curto ? 4 : 12).map((r) => {
      const ms = fm.porReg[r], conh = ms.filter((x) => x.nome), desc = ms.length - conh.length;
      const nomes = conh.slice(0, curto ? 3 : 8).map((x) => x.nome + (x.chance != null ? ' (' + pct(x.chance) + ')' : '')).join(', ');
      return { s: r + ': ' + (nomes || '') + (desc ? (nomes ? ' e ' : '') + desc + ' ???' : '') };
    }) });
    if (fm.regras.length) L.push({ t: 'Regras gerais', linhas: fm.regras.map((s) => ({ s })) });
    if (fm.lojas.length) L.push({ t: 'Lojas', linhas: fm.lojas.slice(0, curto ? 3 : 10).map((l) => ({ s: l.nome + (l.regiao ? ' (' + l.regiao + ')' : '') + ' — ' + l.preco + ' ' + (l.moeda ? nomeDe(l.moeda) : 'ouro') + (l.qtd > 1 ? ' por ' + l.qtd : '') + (l.cond ? ', ' + l.cond : '') })) });
    if (fm.chao.length) L.push({ t: 'No chão', linhas: [{ s: fm.chao.join(', ') }] });
    if (!L.length) L.push({ t: 'Fontes', linhas: [{ s: 'Fonte desconhecida (sem registro nos dados de monstros e lojas).', cor: COR.dica }] });
    return L;
  }
  function desenhaMateriais(ctx, G, m, k, L) {
    const S = G.S, mat = L[m.iM];
    if (m.det && mat) {
      ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText('Quem dá: ' + nomeDe(mat), 32, 92);
      secoes(ctx, k, linhasFontes(BB.fontesMat(mat, S), S, false), 32, 122, V.W - 64, 466); return;
    }
    botaoModo(ctx, m, k, 'Por material · voltar às criaturas');
    lista(ctx, k, m, 'iM', L.length, 32, 112, 270, 306, 34, (i, x, y, w, h, sel) => {
      const id = L[i]; V.drawItem(ctx, id, x + 16, y + h / 2, 20);
      ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(nomeDe(id), x + 34, y + 19, w - 80);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.textAlign = 'right'; ctx.fillText('×' + ((S.mats || {})[id] || 0), x + w - 8, y + 19); ctx.textAlign = 'left';
    }, () => { m.det = true; });
    if (!mat) return;
    const x = 318, w = V.W - 32 - x;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, 72, w, 396);
    V.drawItem(ctx, mat, x + 34, 108, 40);
    ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText(nomeDe(mat), x + 66, 104, w - 80);
    ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText('Zero tem ' + ((S.mats || {})[mat] || 0) + (def(mat).desc ? ' · ' + def(mat).desc : ''), x + 66, 124, w - 80);
    secoes(ctx, k, linhasFontes(BB.fontesMat(mat, S), S, true), x + 12, 160, w - 24, 462);
  }

  // ---------- C. desenho ----------
  function secoesProduto(id, S, curto) {
    const L = [{ t: 'Efeito', linhas: [{ s: BB.efeito(id) }] }];
    const cb = BB.combate(id); if (cb) L.push({ t: 'Em combate', linhas: [{ s: cb }] });
    for (const npc of BB.PREPARADORES) {
    const r = BB.receitaDe(id, npc), A = BB.alquimista(npc);
    if (r) {
      const ln = Object.keys(r.materiais).map((mk) => {
        const tem = (S.mats || {})[mk] || 0, fm = BB.fontesMat(mk, S), regs = Object.keys(fm.porReg), onde = [];
        if (regs.length) onde.push(regs.slice(0, 2).map((rg) => { const c = fm.porReg[rg].filter((x) => x.nome); return rg + (c.length ? ' (' + c[0].nome + (c.length > 1 ? '…' : '') + ')' : ' (criatura ???)'); }).join('; '));
        if (fm.lojas.length) onde.push('loja: ' + fm.lojas.slice(0, curto ? 1 : 3).map((l) => l.nome).join(', '));
        if (fm.regras.length) onde.push(fm.regras[0]);
        return { s: nomeDe(mk) + ' ×' + r.materiais[mk] + ' (tem ' + tem + ') — ' + (onde.join(' · ') || 'fonte desconhecida'), cor: tem >= r.materiais[mk] ? COR.txt : COR.mau, ic: mk };
      });
      ln.push({ s: 'Ouro ' + r.ouro + (r.qtd > 1 ? ' · rende ' + r.qtd : '') + ' (tem ' + (S.gold || 0) + ')', cor: (S.gold || 0) >= r.ouro ? COR.ouro : COR.mau });
      L.push({ t: 'Preparo com ' + A.nome, linhas: ln });
      L.push({ t: 'Requisitos', linhas: [{ s: 'Ir até ' + A.nome.split(',')[0] + ' (' + A.local + ', ' + A.regiao + '), levar o material e o ouro, espaço na bolsa.' }] });
    }
    }
    const lj = BB.lojasDe(id);
    L.push({ t: 'Onde comprar', linhas: lj.length ? lj.slice(0, curto ? 3 : 10).map((l) => ({ s: l.nome + (l.regiao ? ' (' + l.regiao + ')' : '') + ' — ' + l.preco + ' ' + (l.moeda ? nomeDe(l.moeda) : 'ouro') + (l.qtd > 1 ? ' por ' + l.qtd : '') + (l.cond ? ', ' + l.cond : '') })) : [{ s: 'Nenhuma loja vende.', cor: COR.dica }] });
    const of = BB.outrasFontes(id); if (of.length) L.push({ t: 'Outras fontes', linhas: of.slice(0, curto ? 3 : 10).map((s) => ({ s })) });
    return L;
  }
  function secoesAlquimista(npc) {
    const A = BB.alquimista(npc);
    return [
      { t: 'Local', linhas: [{ s: A.local + ' — ' + A.regiao }].concat(A.entrada ? [{ s: 'Entrada: ' + A.entrada, cor: COR.fraco }] : []) },
      { t: 'Serviços', linhas: A.servicos.map((s) => ({ s })) },
      { t: 'Prepara', linhas: A.prepara.map((id) => { const r = BB.receitaDe(id); return { s: nomeDe(id) + (r.qtd > 1 ? ' ×' + r.qtd : '') + ' — ' + Object.keys(r.materiais).map((mk) => nomeDe(mk) + ' ×' + r.materiais[mk]).join(', ') + ' + ' + r.ouro + ' ouro', ic: id }; }) },
      { t: 'Materiais que pede', linhas: [{ s: A.materiais.map(nomeDe).join(', ') }] },
    ];
  }
  function desenhaPocoes(ctx, G, m, k) {
    const S = G.S, L = dados(G, m), id = L[m.iC];
    if (m.det && id) {
      const A = id[0] === '@' ? id.slice(1) : null;
      if (!A) V.drawItem(ctx, id, 52, 92, 36);
      ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.textAlign = 'left'; ctx.fillText(A ? BB.alquimista(A).nome : nomeDe(id) + ' · ' + BB.tipo(id), A ? 32 : 78, 98);
      secoes(ctx, k, A ? secoesAlquimista(A) : secoesProduto(id, S, false), 32, 132, V.W - 64, 466); return;
    }
    ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.textAlign = 'left'; ctx.fillText('Alquimista, boticária, curas e venenos', 32, 92, 270);
    lista(ctx, k, m, 'iC', L.length, 32, 112, 270, 306, 38, (i, x, y, w, h, sel) => {
      const it = L[i];
      if (it[0] === '@') { const n = it.slice(1); ctx.fillStyle = sel ? COR.sel : COR.ouro; ctx.font = k.font(14, 'bold'); ctx.fillText(n === BB.ALQUIMISTA ? 'A Alquimista' : 'A Boticária', x + 12, y + 15); ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText(BB.alquimista(n).nome, x + 12, y + 30, w - 20); return; }
      V.drawItem(ctx, it, x + 18, y + h / 2, 24);
      ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(nomeDe(it), x + 38, y + 15, w - 44);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText(BB.tipo(it) + (BB.receitaDe(it) ? ' · prepara-se' : '') + ' · tem ' + BB.qtdTem(S, it), x + 38, y + 30, w - 44);
    }, () => { m.det = true; });
    if (!id) return;
    const x = 318, w = V.W - 32 - x;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, 72, w, 396);
    if (id[0] === '@') {
      ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText(BB.alquimista(id.slice(1)).nome, x + 14, 100);
      secoes(ctx, k, secoesAlquimista(id.slice(1)), x + 14, 126, w - 28, 462); return;
    }
    V.drawItem(ctx, id, x + 36, 106, 44);
    ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText(nomeDe(id), x + 70, 100, w - 84);
    ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText(BB.tipo(id) + ' · Zero tem ' + BB.qtdTem(S, id), x + 70, 120, w - 84);
    secoes(ctx, k, secoesProduto(id, S, true), x + 14, 150, w - 28, 462);
  }

  const DRAW = function (ctx, G, m, k) {
    cabecalho(ctx, G, m, k);
    ctx.textAlign = 'left';
    if (m.aba === 0) desenhaBuilds(ctx, G, m, k); else if (m.aba === 1) desenhaBestiario(ctx, G, m, k); else desenhaPocoes(ctx, G, m, k);
    ctx.textAlign = 'left';
    rodape(ctx, G, m, k);
  };

  // =====================================================================================================
  // menu da Alquimista (preparo)
  // =====================================================================================================
  BB.abreAlquimia = function (G, npc) { G.menu = { type: 'alquimia', npc: npc || BB.ALQUIMISTA, idx: 0, msg: null }; som(); return G.menu; };
  function preparaMenu(G, m) {
    if (m.trava && performance.now() < m.trava) return;      // toque duplo / clique repetido: uma cobrança só
    m.trava = performance.now() + 500;
    const r = BB.receitas(m.npc)[m.idx]; if (!r) return;
    const err = BB.prepara(G, r); m.msg = err || 'Pronto: ' + nomeDe(r.id) + (r.qtd > 1 ? ' ×' + r.qtd : '') + '.'; m.ok = !err;
  }
  BB.preparaMenu = preparaMenu;
  const UPD_ALQ = function (G, m, dt, k) {
    const I = V.input, L = BB.receitas(m.npc);
    if (I.pressed('pause')) { I.consume('pause'); G.menu = null; return; }
    navega(m, 'idx', L.length);
    if (I.pressed('interact') || I.pressed('jump')) { I.consume('interact'); I.consume('jump'); preparaMenu(G, m); }
  };
  const DRAW_ALQ = function (ctx, G, m, k) {
    const W = V.W, H = V.H, S = G.S, L = BB.receitas(m.npc), A = BB.alquimista(m.npc);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 14, 12, W - 28, H - 24, 0.97);
    ctx.textAlign = 'left'; ctx.fillStyle = COR.tit; ctx.font = k.font(22, 'bold'); ctx.fillText(A.nome, 32, 48);
    ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText(m.npc === BB.BOTICARIA ? '"Do jeito da minha avó: mais erva, mais paciência. Mas sai, menino."' : '"Material e ouro na mesa. Eu misturo; você não chega perto do fogo."', 32, 68, 600);
    ctx.fillStyle = COR.ouro; ctx.font = k.font(15, 'bold'); ctx.textAlign = 'right'; ctx.fillText('OURO ' + (S.gold || 0), W - 140, 46); ctx.textAlign = 'left';
    if (tm()) tm().botao(ctx, W - 116, 24, 84, 36, 'Sair', () => { G.menu = null; });
    lista(ctx, k, m, 'idx', L.length, 32, 86, 270, 342, 38, (i, x, y, w, h, sel) => {
      const r = L[i]; V.drawItem(ctx, r.id, x + 18, y + h / 2, 24);
      ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(nomeDe(r.id) + (r.qtd > 1 ? ' ×' + r.qtd : ''), x + 38, y + 15, w - 44);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText(BB.tipo(r.id) + ' · ' + r.ouro + ' ouro', x + 38, y + 30, w - 44);
    }, () => preparaMenu(G, m));
    const r = L[m.idx], x = 318, w = W - 32 - x;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, 86, w, 342);
    if (r) {
      V.drawItem(ctx, r.id, x + 36, 120, 44);
      ctx.fillStyle = COR.sel; ctx.font = k.font(18, 'bold'); ctx.fillText(nomeDe(r.id) + (r.qtd > 1 ? ' ×' + r.qtd : ''), x + 70, 116, w - 84);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(13); ctx.fillText(BB.tipo(r.id) + ' · Zero tem ' + BB.qtdTem(S, r.id), x + 70, 136, w - 84);
      const ln = Object.keys(r.materiais).map((mk) => { const tem = (S.mats || {})[mk] || 0; return { s: nomeDe(mk) + '  ' + tem + '/' + r.materiais[mk], cor: tem >= r.materiais[mk] ? COR.bom : COR.mau, ic: mk }; });
      ln.push({ s: 'Ouro  ' + (S.gold || 0) + '/' + r.ouro, cor: (S.gold || 0) >= r.ouro ? COR.ouro : COR.mau });
      secoes(ctx, k, [{ t: 'Efeito', linhas: [{ s: BB.efeito(r.id) }] }, { t: 'Será consumido', linhas: ln }], x + 14, 168, w - 28, 384);
      const falta = Object.keys(r.materiais).some((mk) => ((S.mats || {})[mk] || 0) < r.materiais[mk]), sem = (S.gold || 0) < r.ouro;
      if (tm()) tm().botao(ctx, x + w - 190, 386, 176, 36, 'Preparar', () => preparaMenu(G, m), { desligado: falta || sem, motivo: sem ? 'Falta ouro.' : 'Falta material.' });
    }
    if (m.msg) { ctx.fillStyle = m.ok ? COR.bom : '#e0b070'; ctx.font = k.font(14); ctx.fillText(m.msg, 32, H - 52, W - 64); }
    ctx.fillStyle = COR.dica; ctx.font = k.font(12);
    ctx.fillText(toque() ? 'Toque na receita para escolher, de novo (ou em Preparar) para preparar · ☰ sai' : '↑ ↓ escolher · E preparar · Esc sair · nada é cobrado se faltar algo', 32, H - 24, W - 64);
  };

  // escolha na botica da Mãe Inácia: comprar, preparar ou sair
  const OPC_BOT = ['Comprar na botica', 'Preparar remédios', 'Sair'];
  const escolheBotica = (G, i) => { if (i === 0) V.economia.abreLoja(G, 're_botica', true); else if (i === 1) BB.abreAlquimia(G, BB.BOTICARIA); else G.menu = null; };
  const BOTICA = {
    update(G, m) {
      const I = V.input; navega(m, 'idx', OPC_BOT.length);
      if (I.pressed('pause')) { I.consume('pause'); G.menu = null; return; }
      if (I.pressed('interact') || I.pressed('jump')) { I.consume('interact'); I.consume('jump'); escolheBotica(G, m.idx); }
    },
    draw(ctx, G, m, k) {
      const W = V.W, H = V.H; k.panel(ctx, W / 2 - 220, H / 2 - 120, 440, 240, 0.97);
      ctx.textAlign = 'center'; ctx.fillStyle = COR.tit; ctx.font = k.font(21, 'bold'); ctx.fillText(BB.alquimista(BB.BOTICARIA).nome, W / 2, H / 2 - 80, 400);
      ctx.fillStyle = COR.fraco; ctx.font = k.font(12); ctx.fillText('"Quer comprar pronto ou trazer o que eu preciso?"', W / 2, H / 2 - 58, 400);
      OPC_BOT.forEach((t, i) => { const y = H / 2 - 20 + i * 38, sel = m.idx === i; ctx.fillStyle = sel ? COR.sel : COR.txt; ctx.font = k.font(sel ? 18 : 16, sel ? 'bold' : ''); ctx.fillText(t, W / 2, y);
        if (k.linha) k.linha(m, 'idx', i, W / 2 - 170, y - 24, 340, 34, () => escolheBotica(G, i)); });
      ctx.fillStyle = COR.dica; ctx.font = k.font(11); ctx.fillText(toque() ? k.DICA_TOQUE : '↑ ↓ escolher · E confirmar · Esc sair', W / 2, H / 2 + 108); ctx.textAlign = 'left';
    },
  };

  // =====================================================================================================
  // instalação
  // =====================================================================================================
  BB.instala = function () {
    if (BB._ok) return; BB._ok = true;
    const U = V.ui, G = V.game;
    // receitas da Alquimista (só produto e material que existem)
    V.RECEITAS_ALQUIMIA = V.RECEITAS_ALQUIMIA || [];
    for (const [npc, LR] of [[BB.ALQUIMISTA, RECEITAS], [BB.BOTICARIA, RECEITAS_INACIA]]) for (const [id, qtd, materiais, ouro] of LR) {
      if (!V.itemDef(id) || Object.keys(materiais).some((mk) => !V.MATS[mk]) || V.RECEITAS_ALQUIMIA.some((r) => r.id === id && r.alquimista === npc)) continue;
      V.RECEITAS_ALQUIMIA.push({ id, alquimista: npc, materiais, ouro, qtd });
    }
    // Mãe Inácia: falar com ela na botica pergunta o que Zero quer (loja ou preparo)
    const EC = V.economia;
    if (EC && !EC._botica) {
      EC._botica = true; const al = EC.abreLoja;
      EC.abreLoja = function (G2, loja, direto) {
        if (loja === 're_botica' && !direto && BB.receitas(BB.BOTICARIA).length) { G2.menu = { type: 'botica_escolha', idx: 0 }; som(); return; }
        return al.apply(this, arguments);
      };
    }
    if (U && U.MENUS) { U.MENUS.biblioteca = { update: UPD, draw: DRAW }; U.MENUS.alquimia = { update: UPD_ALQ, draw: DRAW_ALQ }; U.MENUS.botica_escolha = BOTICA; }
    // Kira oferece o preparo depois das falas que não dão nada (a entrega do Fogo da Alma continua como era)
    const FK = V.FALAS && V.FALAS[BB.ALQUIMISTA];
    if (FK && !FK._alquimia) { FK._alquimia = true; for (const r of FK) if (r && !r.faz) r.faz = { alquimia: BB.ALQUIMISTA }; }
    const ac = V.acao; V.acao = function (G2, a) { const r = ac.apply(this, arguments); if (a && !Array.isArray(a) && a.alquimia) BB.abreAlquimia(G2, a.alquimia); return r; };
    // registro do bestiário
    const mg = V.estado.migra;
    V.estado.migra = function (S) { const r = mg.apply(this, arguments); if (S && typeof S === 'object') { if (S.bestiario == null) { BB.reg(S); BB.semeia(S); } else BB.reg(S); } return r; };
    V.estado.on('matou', (G2, d) => { if (G2 && G2.S && d && d.kind) BB.mata(G2.S, d.kind); });
    if (G && G.update) {
      const up = G.update; let acc = 0;
      G.update = function (dt) { const r = up.apply(this, arguments); acc += dt || 0; if (acc >= 0.5) { acc = 0; try { BB.olha(G); } catch (e) { /* enfeite */ } } return r; };
    }
  };
})(window.V);
