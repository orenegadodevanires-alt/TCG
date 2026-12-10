(function (V) {
  'use strict';
  // Economia e sistemas de progressão (SUPERPROMPT 02), em cima do estado único do jogo (G.S):
  //  - catálogo de armas (data/armas_catalogo.js) registrado no mesmo V.WEAPONS das armas da história;
  //  - mochila: 6 espaços com a bolsa, até 12 com bolsas maiores; pilhas de até 99 para o que empilha;
  //  - preço central (todo comprador paga o mesmo pelo mesmo item); itens protegidos não se vendem;
  //  - lojas com estoque e reposição pelo relógio; compra sem destino válido não cobra;
  //  - armazém único (o mesmo baú em todos os pontos autorizados) e arsenal (coleção de armas fora da bolsa,
  //    até três carregadas);
  //  - atributos distribuídos na mochila, com efeito de verdade no combate e no corpo;
  //  - recordes locais (maior nível, maior dano, coleção), mostrados como locais: não há servidor;
  //  - reaparecimento de monstros comuns pelo relógio do jogo (chefes demoram mais; os da história, nunca).
  const EC = (V.economia = {});
  const E = () => V.estado;
  const PILHA = 99, BOLSA_MAX = 12;

  // ---------- catálogo de armas ----------
  EC.registraCatalogo = function () {
    for (const c of (V.ARMAS_CATALOGO || [])) {
      if (V.WEAPONS[c.id]) continue;
      V.WEAPONS[c.id] = { name: c.nome, kind: c.kind, cat: c.categoria, minLevel: c.nivel, dmg: c.dano, reach: c.alcance, fps: c.velocidade, dur: c.durabilidade,
        hh: (c.combate && c.combate.hh) || 40, push: (c.combate && c.combate.push) || 160, stun: (c.combate && c.combate.stun) || 0.25, rarity: c.raridade, valor: c.venda,
        preco: c.compra, origem: c.origem, receita: c.receita, drop: c.drop, asset: c.asset, desc: c.descricao, color: '#a9a39a', len: 40, catalogo: true,
        maos: c.maos || (V.MAOS_ARMAS || {})[c.id] || 1, municao: c.municao, precisao: c.precisao,
        icone: c.icone, afinidade: c.afinidade, historia: c.trofeu ? true : undefined };   // arcos: ícone próprio, afinidade de flecha; troféu de chefe não se vende
    }
    // mãos de toda arma (as da história são de uma mão): src/equipamento.js lê EQ.duasMaos
    for (const k in V.WEAPONS) if (!V.WEAPONS[k].maos) V.WEAPONS[k].maos = (V.MAOS_ARMAS || {})[k] || 1;
    for (const k in (V.ARMAS_MATS_PROPOSTOS || {})) if (!V.MATS[k]) V.MATS[k] = { name: V.ARMAS_MATS_PROPOSTOS[k] };
    // drops do catálogo nas tabelas dos monstros
    for (const k in (V.ARMAS_DROPS || {})) { const d = V.ENEMIES[k]; if (!d) continue; d.drops = (d.drops || []).concat(V.ARMAS_DROPS[k].filter((x) => !(d.drops || []).some((y) => y.item === x.item))); }
    // armas escondidas: entram nos dados da sala, no chão, longe de outras coisas
    for (const sg of (V.SEGREDOS_ARMAS || [])) {
      const R = V.ROOMS[sg.sala]; if (!R || R.entities.some((e) => e.id === 'seg_' + sg.arma)) continue;
      const livre = (tx) => !R.entities.some((e) => e.tx != null && Math.abs(e.tx - tx) < 3) && !Object.values(R.spawns).some((p) => Math.abs(p.tx - tx) < 3);
      const chao = (tx) => { for (let ty = 2; ty < R.h; ty++) if (R.grid[ty][tx] === 1 && !R.grid[ty - 1][tx] && !R.grid[ty - 2][tx]) return ty; return -1; };
      let tx = -1;
      for (const f of [sg.fx, 1 - sg.fx, 0.5]) {        // o lado pedido; senão o outro fundo; senão o meio
        const base = Math.max(3, Math.min(R.w - 4, Math.round(f * R.w)));
        for (let k = 0; k < 30 && tx < 0; k++) { const c = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2); if (c > 2 && c < R.w - 3 && livre(c) && chao(c) > 0) tx = c; }
        if (tx >= 0) break;
      }
      if (tx < 0) continue;
      R.entities.push({ type: 'item', id: 'seg_' + sg.arma, item: sg.arma, tx, ty: chao(tx), segredo: true });
    }
    // encomendas ao ferreiro: missões de fabricação (não entram na contagem das 96 missões da campanha)
    V.MISSOES = V.MISSOES || {};
    for (const r of (V.RECEITAS || [])) {
      const w = V.WEAPONS[r.id]; if (!w) continue;
      const obj = Object.keys(r.materiais).map((m) => ({ id: 'mat_' + m, texto: (V.MATS[m] ? V.MATS[m].name : m) + ' ×' + r.materiais[m], se: { mat: { [m]: r.materiais[m] } } }));
      obj.push({ id: 'ouro', texto: r.ouro + ' de ouro', se: { ouro: r.ouro } }, { id: 'entrega', texto: 'Voltar ao ferreiro e entregar', tipo: 'entregar', alvo: 'enc_' + r.id });
      V.MISSOES['E_' + r.id] = { titulo: 'Encomenda: ' + w.name, encomenda: true, obrig: false, ferreiro: r.ferreiro,
        desc: 'O ferreiro faz a ' + w.name + ' se Zero trouxer o material e o ouro. Nada é cobrado antes da entrega.', objetivos: obj, recompensa: [] };
    }
    const CAT = { osso_afiado: 'adaga', adaga_descarte: 'adaga', faca_deserto: 'adaga', katares_rayden: 'katar', katana_ossos: 'katana', espada_ferro: 'espada', katana_rubi: 'katana', adaga_garra: 'adaga', espada_guarda: 'espada', adaga_sombra: 'adaga', lamina_coliseu: 'espada' };
    for (const k in CAT) if (V.WEAPONS[k] && !V.WEAPONS[k].cat) V.WEAPONS[k].cat = CAT[k];
  };

  // ---------- empilhar ----------
  const EMPILHA = { food: true, water: true, consumivel: true, material: true };   // peças (type 'equip') não empilham: cada uma tem o seu +N
  EC.empilha = (id) => { const d = V.itemDef(id); return !!(d && EMPILHA[d.type] && !d.unico); };
  EC.slots = (S) => (S.hasBag ? Math.min(BOLSA_MAX, V.BALANCE.player.slotsBag + (S.bolsaExtra || 0)) : V.BALANCE.player.slotsNoBag);

  // ---------- preço central ----------
  const BASE = { food: 3, water: 2, consumivel: 8, material: 4, tool: 10 };
  EC.valor = function (id) {
    const d = V.itemDef(id); if (!d) return 0;
    if (d.valor != null) return d.valor;
    if (d.type === 'weapon') return Math.max(2, Math.round((d.dmg || 10) * (d.minLevel || 1) * 0.35));
    return BASE[d.type] || 0;
  };
  EC.preco = (id) => { const d = V.itemDef(id); return d && d.preco != null ? d.preco : Math.max(1, EC.valor(id) * 3); };
  EC.protegido = function (G, it) {
    const d = V.itemDef(it.id); if (!d) return true;
    return G.deHistoria(it.id) || d.type === 'doc' || d.type === 'key' || it.uid === G.S.equip || (G.S.equip2 != null && it.uid === G.S.equip2) || d.historia || ['katana_rubi', 'katares_rayden', 'katana_ossos'].includes(it.id) || (G.ARMAS_DA_HISTORIA || []).includes(it.id);
  };

  // ---------- lojas ----------
  // V.LOJAS[id] = { nome, horario, vende: [{ id, preco?, estoque?, se? }], compra: true | ['food', ...], repoeHoras }
  EC.estoque = function (G, loja) {
    const S = G.S, L = V.LOJAS[loja]; E().init(S);
    let st = S.mundo.estoque[loja], agora = E().agora(S);
    if (!st || (st._repoe != null && agora >= st._repoe)) {
      const novo = { _repoe: agora + (L.repoeHoras || 24) * 60 };
      for (const v of L.vende) if (v.estoque != null) novo[v.id] = Math.max(v.estoque, st && st[v.id] != null ? st[v.id] : 0);
      S.mundo.estoque[loja] = st = novo;
    }
    return st;
  };
  EC.oferta = (G, loja) => V.LOJAS[loja].vende.filter((v) => V.cond(G, v.se) && V.itemDef(v.id));
  // ---------- negociação (Desconto e Superfaturar do Ragnarok, pela freguesia) ----------
  // Cada loja lembra quanto ouro Zero já movimentou nela (compras e vendas). A cada 100 de ouro, um nível
  // de freguês (até 10): (4 + 2n)% de desconto na compra e o mesmo a mais na venda, até 24%. Trava contra
  // lucro infinito: o que se vende nunca rende mais do que o item custa com o desconto máximo.
  EC.FREGUES_PASSO = 100; EC.FREGUES_MAX = 10;
  EC.fregues = (G, loja) => { const f = (G.S.mundo && G.S.mundo.freguesia && G.S.mundo.freguesia[loja]) || 0; return Math.min(EC.FREGUES_MAX, Math.floor(f / EC.FREGUES_PASSO)); };
  EC.taxaFregues = (n) => (n > 0 ? (4 + 2 * n) / 100 : 0);
  EC.movimenta = (G, loja, ouro) => { const M = G.S.mundo; M.freguesia = M.freguesia || {}; const n0 = EC.fregues(G, loja); M.freguesia[loja] = (M.freguesia[loja] || 0) + ouro; const n1 = EC.fregues(G, loja); if (n1 > n0) G.toast('Freguês nível ' + n1 + ' em ' + V.LOJAS[loja].nome + ': ' + Math.round(EC.taxaFregues(n1) * 100) + '% de vantagem.'); };
  // menor preço de compra de cada item entre todas as lojas (a venda nunca alcança isso)
  let menor = null;
  EC.menorPreco = function (id) {
    if (!menor) { menor = {}; for (const l in V.LOJAS) { if (V.LOJAS[l].moeda) continue; for (const x of V.LOJAS[l].vende) { const p = (x.preco != null ? x.preco : EC.preco(x.id)) / (x.qtd || 1); if (menor[x.id] == null || p < menor[x.id]) menor[x.id] = p; } } }
    return menor[id];
  };
  // nunca alcança o menor preço de compra: comprar e revender sempre perde ao menos 1 de ouro. Com venda igual à
  // compra (pão a 3 na feira e a 3 na forja; Adaga de Treino Aron a 80 e a 80), o vaivém não custava nada e
  // enchia a freguesia das duas lojas de graça, até o desconto máximo.
  // (preço por unidade: um feixe de 10 flechas a 25 = 2,5 por flecha; a venda de uma flecha fica abaixo disso)
  const tetoVenda = (id) => { const m = EC.menorPreco(id); return m == null ? Infinity : Math.max(0, Math.ceil(m) - 1); };
  EC.valorLoja = function (G, loja, id) { return Math.min(Math.round(EC.valor(id) * (1 + EC.taxaFregues(EC.fregues(G, loja)))), tetoVenda(id)); };
  EC.precoLoja = function (G, loja, v) {
    const base = v.preco != null ? v.preco : EC.preco(v.id); if (V.LOJAS[loja].moeda) return base;
    const q = v.qtd || 1, vendaMax = Math.min(Math.round(EC.valor(v.id) * (1 + EC.taxaFregues(EC.FREGUES_MAX))), tetoVenda(v.id));
    return Math.max(Math.round(base * (1 - EC.taxaFregues(EC.fregues(G, loja)))), Math.min(base, vendaMax * q + 1));
  };
  // compra: confere ouro e destino antes de cobrar; sem destino, falha sem cobrar
  EC.compra = function (G, loja, v) {
    const S = G.S, preco = EC.precoLoja(G, loja, v), st = EC.estoque(G, loja);
    if (v.estoque != null && (st[v.id] || 0) <= 0) return 'Esgotado. Reposição ' + EC.quandoRepoe(G, loja) + '.';
    const moeda = V.LOJAS[loja].moeda;          // troca (sem ouro): paga-se com unidades de um item
    if (moeda) { if (!V.missoes.tem(S, moeda, preco)) return 'Oram quer ' + preco + ' de ' + V.itemDef(moeda).name + ' por isso.'; }
    else if ((S.gold || 0) < preco) return 'Faltam ' + (preco - (S.gold || 0)) + ' de ouro.';
    const fm = EC.faltaMats(S, v); if (fm) return 'Encomenda: o ferreiro precisa de ' + fm + '. Nada foi cobrado.';
    const d = V.itemDef(v.id);
    if (v.id === 'bolsa_maior') { if (EC.slots(S) >= BOLSA_MAX) return 'A bolsa já está no maior tamanho.'; S.gold -= preco; S.bolsaExtra = (S.bolsaExtra || 0) + 2; G.toast('Bolsa ampliada: ' + EC.slots(S) + ' espaços.'); return null; }
    let ok = false, onde = 'bolsa'; const q = v.qtd || 1;
    if (d.mat && V.MATS[v.id]) { S.mats[v.id] = (S.mats[v.id] || 0) + q; ok = true; onde = 'materiais'; }      // material: não ocupa a bolsa
    else if (q > 1) { ok = EC.cabeN(G, v.id, q); if (ok) for (let k = 0; k < q; k++) G.giveItem(v.id, k > 0); }   // feixe: tudo ou nada
    else ok = EC.cabe(G, v.id) ? G.giveItem(v.id, false) : false;
    if (!ok && V.LOJAS[loja].armazem !== false && EC.temArmazem(G) && EC.guardaNoArmazem(G, v.id, q)) { ok = true; onde = 'armazém'; }
    if (!ok) return 'Sem espaço na bolsa' + (EC.temArmazem(G) ? ' nem no armazém' : '') + '. Nada foi cobrado.';
    if (moeda) V.missoes.toma(G, moeda, preco); else { S.gold -= preco; EC.movimenta(G, loja, preco); }
    if (v.mats) for (const k in v.mats) S.mats[k] -= v.mats[k];      // encomenda: o material sai junto com o ouro
    if (v.estoque != null) st[v.id]--;
    G.toast((moeda ? 'Trocou por: ' : 'Comprou: ') + d.name + (q > 1 ? ' ×' + q : '') + (onde === 'armazém' ? ' (foi para o armazém)' : '') + ' · −' + preco + ' ' + (moeda ? V.itemDef(moeda).name : 'ouro'));
    E().emite(G, 'compra', { id: v.id, loja }); if (V.audio) V.audio.play('pickup');
    return null;
  };
  // oferta com material (feixe sob encomenda, data/equipamento.js): o que falta, em texto, ou null
  EC.faltaMats = function (S, v) {
    if (!v || !v.mats) return null; const f = [];
    for (const k in v.mats) if (((S.mats || {})[k] || 0) < v.mats[k]) f.push((V.MATS[k] ? V.MATS[k].name : k) + ' ×' + (v.mats[k] - ((S.mats || {})[k] || 0)));
    return f.length ? f.join(', ') : null;
  };
  EC.quandoRepoe = function (G, loja) { const st = G.S.mundo.estoque[loja]; if (!st) return 'amanhã'; const h = Math.max(0, Math.ceil((st._repoe - E().agora(G.S)) / 60)); return h <= 1 ? 'em menos de uma hora' : 'em ' + h + ' horas'; };
  EC.vende = function (G, loja, it) {
    const L = V.LOJAS[loja], d = V.itemDef(it.id);
    if (EC.protegido(G, it)) return 'Isso não se vende.';
    if (L.compra !== true && !(Array.isArray(L.compra) && (L.compra.includes(d.type) || L.compra.includes(it.id)))) return L.nome + ' não compra isso.';   // a lista aceita tipos e ids (flecha)
    const v = EC.valorLoja(G, loja, it.id); if (v <= 0) return 'Não vale nada aqui.';
    if ((it.n || 1) > 1) it.n--; else G.removeItem(it.uid);
    G.addGold(v); EC.movimenta(G, loja, v); E().emite(G, 'venda', { id: it.id, loja }); return null;
  };
  EC.cabe = function (G, id) {
    const S = G.S; if (EC.empilha(id) && S.inv.some((i) => i.id === id && (i.n || 1) < PILHA)) return true;
    return S.inv.length < (V.game.slots ? V.game.slots() : EC.slots(S));   // armas equipadas não ocupam a bolsa (src/equipamento.js)
  };

  // cabem n unidades? (sobra nas pilhas + espaços livres x 99)
  EC.cabeN = function (G, id, n) {
    const S = G.S; if (!EC.empilha(id)) return n <= 1 && EC.cabe(G, id);
    const sobra = S.inv.filter((i) => i.id === id).reduce((a, i) => a + Math.max(0, PILHA - (i.n || 1)), 0);
    const livres = Math.max(0, (V.game.slots ? V.game.slots() : EC.slots(S)) - S.inv.length);
    return sobra + livres * PILHA >= n;
  };
  EC.PILHA = PILHA;

  // ---------- bolsa cheia ----------
  // item no chão, aos pés de Zero (como o que um monstro solta): some ao sair da sala, mas não some na hora
  // n > 1 vira um feixe só (pega tudo de uma vez); 'orig' guarda desgaste e +N da peça largada
  EC.noChao = function (G, id, n, orig) {
    const P = G.player; if (!P || !V.makeEntity || !V.itemDef(id)) return false;
    const it = V.makeEntity({ type: 'item', id: 'chao_' + Math.random().toString(36).slice(2, 7), item: id, tx: 0, ty: 0 }, G); if (!it) return false;
    if (n > 1) it.n = n;
    if (orig && (orig.dur != null || orig.apr)) it.dados = { dur: orig.dur, apr: orig.apr || 0 };
    it.x = P.x + P.w / 2 + (P.face || 1) * 24; it.y = P.y + P.h; it.drop = true; G.ents.push(it); return true;
  };
  // item de história chegando com a bolsa cheia: sai o que menos importa (comida primeiro), nunca a arma da mão
  // nem a segunda arma (antes a segunda saía e o espaço dela sumia junto, porque arma equipada não ocupa a
  // bolsa: o item de história era perdido). O que sai vai para o armazém (arma para o arsenal, com desgaste e
  // +N) ou fica no chão.
  EC.abreEspaco = function (G) {
    const S = G.S, livre = (i) => i.uid !== S.equip && !(S.equip2 != null && i.uid === S.equip2) && !G.deHistoria(i.id) && !(G.ARMAS_DA_HISTORIA || []).includes(i.id);
    const comida = (i) => livre(i) && (V.itemDef(i.id) || {}).type === 'food';
    const v = S.inv.find((i) => comida(i) && (i.n || 1) === 1) || S.inv.find(comida) || S.inv.find((i) => livre(i) && (i.n || 1) === 1) || S.inv.find(livre);
    if (!v) return false;
    const n = v.n || 1, nome = V.itemDef(v.id).name + (n > 1 ? ' ×' + n : '');
    let guardou = false;
    if (EC.temArmazem(G)) {
      if (V.isWeapon(v.id)) { S.arsenal.armas.push({ id: v.id, dur: v.dur, apr: v.apr || 0 }); guardou = true; }
      else if (EC.guardaNoArmazem(G, v.id, n)) { guardou = true; if (!EC.empilha(v.id)) { const x = S.armazem[S.armazem.length - 1]; if (v.dur != null) x.dur = v.dur; if (v.apr) x.apr = v.apr; } }
    }
    G.removeItem(v.uid);
    if (!guardou) { EC.noChao(G, v.id, n, v); }
    G.toast((guardou ? 'Foi para o armazém: ' : 'Largou: ') + nome);
    return true;
  };

  // ---------- armazém (único) ----------
  EC.temArmazem = (G) => !!G.S.flags.armazem;
  EC.CAP_ARMAZEM = 48;
  EC.cap = (G) => Math.max(EC.CAP_ARMAZEM, (G && G.S && G.S.armazemCap) || 0);   // o save da última missão traz um armazém maior (todos os itens)
  EC.guardaNoArmazem = function (G, id, n) {
    const A = G.S.armazem, d = V.itemDef(id); if (!d) return false;
    const p = A.find((x) => x.id === id && EC.empilha(id) && x.n < PILHA);
    if (p) { p.n += n; return true; }
    if (A.length >= EC.cap(G)) return false;
    A.push({ id, n, dur: d.dur || null }); return true;
  };
  EC.guarda = function (G, it) {
    if (EC.protegido(G, it) && G.deHistoria(it.id)) return 'Zero fica com isso.';
    if (it.uid === G.S.equip) return 'Desequipe antes de guardar.';
    const n = it.n || 1;
    if (it.uid === G.S.equip2) return 'Desequipe antes de guardar.';
    if (V.isWeapon(it.id)) { G.S.arsenal.armas.push({ id: it.id, dur: it.dur, apr: it.apr || 0 }); G.removeItem(it.uid); return null; }   // arma vai para a coleção
    if (!EC.guardaNoArmazem(G, it.id, n)) return 'O armazém está cheio.';
    const last = EC.empilha(it.id) ? G.S.armazem.find((x) => x.id === it.id) : G.S.armazem[G.S.armazem.length - 1];
    if (last && it.dur != null) last.dur = it.dur;
    if (last && it.apr) last.apr = it.apr;          // peça aprimorada guarda o +N
    G.removeItem(it.uid); return null;
  };
  EC.retira = function (G, idx) {
    const S = G.S, x = S.armazem[idx]; if (!x) return null;
    if (!EC.cabe(G, x.id)) return 'Sem espaço na bolsa.';
    G.giveItem(x.id, true);
    if (!EC.empilha(x.id)) { const novo = S.inv[S.inv.length - 1]; if (novo && novo.id === x.id) { if (x.dur != null) novo.dur = x.dur; if (x.apr) novo.apr = x.apr; } }
    x.n--; if (x.n <= 0) S.armazem.splice(idx, 1); return null;
  };

  // ---------- arsenal ----------
  EC.armasNaBolsa = (S) => S.inv.filter((i) => V.isWeapon(i.id)).length;
  EC.carrega = function (G, idx) {
    const S = G.S, w = S.arsenal.armas[idx]; if (!w) return null;
    if (EC.armasNaBolsa(S) >= 3) return 'Zero já carrega três armas.';
    if (S.inv.length >= V.game.slots()) return 'Sem espaço na bolsa.';
    S.inv.push({ uid: S.uid++, id: w.id, dur: w.dur, apr: w.apr || 0, n: 1 }); S.arsenal.armas.splice(idx, 1); return null;
  };
  // coleção: armas-base únicas que Zero possui agora (bolsa + arsenal); skins não contam
  EC.colecao = (S) => new Set(S.inv.filter((i) => V.isWeapon(i.id)).map((i) => i.id).concat(S.arsenal.armas.map((a) => a.id))).size;

  // ---------- encomendas (fabricação) ----------
  EC.receitasDe = (lid) => (V.RECEITAS || []).filter((r) => r.ferreiro === lid);
  // entrega: confere tudo antes; consome material e ouro uma vez só; a arma vai para o arsenal
  EC.entrega = function (G, r) {
    const S = G.S, id = 'E_' + r.id, m = S.missoes[id];
    if (E().feito(S, 'fabricou_' + r.id)) return 'Essa já foi entregue.';
    if (!m || m.estado !== 'ativa') return 'Essa encomenda não foi feita.';
    const falta = [];
    for (const k in r.materiais) if ((S.mats[k] || 0) < r.materiais[k]) falta.push((V.MATS[k] ? V.MATS[k].name : k) + ' ×' + (r.materiais[k] - (S.mats[k] || 0)));
    if ((S.gold || 0) < r.ouro) falta.push((r.ouro - (S.gold || 0)) + ' de ouro');
    if (falta.length) return 'Ainda falta: ' + falta.join(', ') + '.';
    if (!E().marca(S, 'fabricou_' + r.id)) return 'Essa já foi entregue.';
    V.missoes.confere(G, id);              // material e ouro contam como cumpridos antes de serem gastos
    for (const k in r.materiais) S.mats[k] -= r.materiais[k];
    S.gold -= r.ouro;
    const w = V.WEAPONS[r.id];
    if (EC.cabe(G, r.id) && EC.armasNaBolsa(S) < 3) G.giveItem(r.id, false); else S.arsenal.armas.push({ id: r.id, dur: w.dur });
    S.flags.arsenal = true;
    E().emite(G, 'entregar', { id: 'enc_' + r.id });
    if (V.audio) V.audio.play('save');
    return null;
  };

  // ---------- atributos (estrutura de Ragnarok Online, docs/PROPOSTA_RAGNAROK.md; números nossos) ----------
  // Seis atributos: FOR, AGI, VIT, INT, DES, SOR. Pontos por nível crescem +1 a cada 5 níveis; subir um
  // atributo custa mais a cada 10 pontos (build focada x equilibrada). Efeitos em EC.efeito().
  EC.ATTR = {
    forca: { nome: 'FOR · Força', curto: 'FOR', desc: 'Dano dos golpes: +1,5% por ponto e um salto a cada 10 pontos' },
    agilidade: { nome: 'AGI · Agilidade', curto: 'AGI', desc: 'Golpes mais rápidos, corrida e esquiva' },
    vitalidade: { nome: 'VIT · Vitalidade', curto: 'VIT', desc: 'Vida máxima (+1% por ponto) e menos dano recebido' },
    inteligencia: { nome: 'INT · Inteligência', curto: 'INT', desc: 'Energia volta mais rápido (Origami Sombra, guarda, técnicas)' },
    destreza: { nome: 'DES · Destreza', curto: 'DES', desc: 'Golpes mais firmes (+0,6% de dano) e Origami Sombra mais barato' },
    sorte: { nome: 'SOR · Sorte', curto: 'SOR', desc: 'Golpe certeiro (1,5x), esquiva perfeita e mais drops' },
  };
  EC.ATTR_MAX = 60;
  EC.ATTR_V = 2;                                   // versão das regras de atributo (salvamentos antigos são convertidos)
  EC.pontosDoNivel = (n) => (n < 2 ? 0 : 3 + Math.floor((n - 1) / 5));   // +3 nos níveis 2–5, +4 nos 6–10 ... +8 nos 26–30
  EC.pontosAte = (L) => { let t = 0; for (let n = 2; n <= L; n++) t += EC.pontosDoNivel(n); return t; };
  EC.custo = (v) => 1 + Math.floor(v / 10);        // de v para v+1: 1 ponto até 10, 2 até 20, 3 até 30...
  EC.base = (S, k) => (S.attr && S.attr[k]) || 0;   // pontos distribuídos (o que custa)
  EC.a = (S, k) => EC.base(S, k);                    // valor efetivo (src/tecnicas.js soma o bônus da classe)
  EC.gastos = (S) => { let t = 0; for (const k in EC.ATTR) for (let v = 0; v < EC.base(S, k); v++) t += EC.custo(v); return t; };
  EC.efeito = function (S) {
    const a = (k) => EC.a(S, k), F = a('forca'), A = a('agilidade'), Vt = a('vitalidade'), I = a('inteligencia'), D = a('destreza'), L = a('sorte');
    return {
      dano: 1 + 0.015 * F + Math.pow(Math.floor(F / 10), 2) / 100 + 0.006 * D,
      ritmo: 1 + Math.min(0.4, 0.008 * A),                       // velocidade da animação de ataque
      corrida: 1 + Math.min(0.15, 0.003 * A),
      esquiva: Math.min(0.25, 0.003 * A + 0.002 * L),             // chance de evitar um golpe de inimigo
      vida: Vt / 100,                                             // % sobre a vida-base
      defesa: Math.min(0.2, 0.004 * Vt),
      energia: 1 + 0.025 * I,
      origami: 1 - Math.min(0.25, 0.005 * D),
      certeiro: 0.005 * L,
      drop: 1 + 0.03 * L,
    };
  };
  // vida da VIT: entra e sai de S.maxHp como o bônus das peças (S.vitHp lembra quanto já foi somado)
  EC.recalcVit = function (S) {
    const base = S.maxHp - (S.vitHp || 0) - (S.eqVida || 0), v = Math.round(base * EC.efeito(S).vida), d = v - (S.vitHp || 0);
    if (d) { S.maxHp += d; S.hp = Math.max(1, Math.min(S.maxHp, S.hp + Math.max(0, d))); S.vitHp = v; }
  };
  // salvamento das regras antigas (Resistência, 3 pontos por nível, +6 de vida por Vitalidade): devolve tudo
  EC.migraAtributos = function (S) {
    if (!S || S.attrV === EC.ATTR_V) return S;
    const velho = S.attr || {};
    if (velho.vitalidade && S.attrV == null) S.maxHp = Math.max(1, S.maxHp - 6 * velho.vitalidade);
    S.attr = {}; for (const k in EC.ATTR) S.attr[k] = 0;
    S.vitHp = 0; S.pontos = EC.pontosAte(S.level || 1); S.attrV = EC.ATTR_V;
    if (S.hp > S.maxHp) S.hp = S.maxHp;
    return S;
  };
  EC.distribui = function (G, k) {
    const S = G.S; if (!EC.ATTR[k]) return false;
    const v = EC.base(S, k), c = EC.custo(v);
    if (v >= EC.ATTR_MAX || (S.pontos || 0) < c) return false;
    S.pontos -= c; S.attr[k] = v + 1;
    if (k === 'vitalidade') EC.recalcVit(S);
    return true;
  };
  // Juramento do Recomeço (item raro da Ordem): todos os pontos voltam para redistribuir
  EC.recomeca = function (G) {
    const S = G.S; S.pontos = (S.pontos || 0) + EC.gastos(S);
    for (const k in EC.ATTR) S.attr[k] = 0; EC.recalcVit(S);
    G.toast('Pontos de atributo devolvidos: ' + S.pontos + '. "Dentro da Ordem, o passado não existe."');
  };

  // ---------- reaparecimento ----------
  // Monstros comuns voltam depois de um tempo do jogo (horas): cada tipo tem o seu (def.respawnH).
  // Nunca voltam os ligados à história (evento ao morrer, avanço de etapa, encontro de zona, chefes da
  // história) nem com Zero na sala (o cálculo é feito ao entrar).
  EC.respawnH = (d) => (d.chefe ? 72 : d.respawnH != null ? d.respawnH : 20);
  // ids de monstros citados por eventos e falas da história: nunca reaparecem (as condições olham o registro de mortes)
  let citados = null;
  EC.citado = function (id) {
    if (!citados) { citados = Object.values(V.EVENTS || {}).concat(Object.values(V.TALK || {})).map((f) => String(f)).join('\n'); }
    return citados.includes("'" + id + "'") || citados.includes('.' + id + ' ') || citados.includes('killed.' + id);
  };
  EC.registraMorte = function (G, e) {
    if (!e.id || EC.citado(e.id) || e.emboscada || e.defeatStep || e.onKillEvent || e._zona || (e.def && e.def.unico)) return;
    if (e.def && e.def.chefe && G.room && G.room.arena) return;
    E().init(G.S); G.S.mundo.respawn[e.id] = E().agora(G.S) + EC.respawnH(e.def || {}) * 60;
  };
  EC.revive = function (G) {
    const S = G.S, R = S.mundo && S.mundo.respawn; if (!R) return;
    const agora = E().agora(S);
    for (const id in R) if (agora >= R[id]) { delete S.killed[id]; delete R[id]; }
  };

  // ---------- ligações ----------
  EC.instala = function () {
    if (EC._ok) return; EC._ok = true;
    EC.registraCatalogo();
    const G = V.game;
    G.slots = () => EC.slots(G.S);
    // dar item: empilha quando pode
    const giveOrig = G.giveItem;
    G.giveItem = function (id, silent, force) {
      const S = G.S;
      if (EC.empilha(id)) { const p = S.inv.find((i) => i.id === id && (i.n || 1) < PILHA); if (p) { p.n = (p.n || 1) + 1; if (!silent && V.audio) V.audio.play('pickup'); E().emite(G, 'item', { id }); return true; } }
      if (id !== 'bolsa' && (force || G.deHistoria(id)) && S.inv.length >= G.slots()) EC.abreEspaco(G);   // item de história com a bolsa cheia
      const ok = giveOrig(id, silent, force);
      if (ok) { const it = S.inv[S.inv.length - 1]; if (it && it.id === id && it.n == null) it.n = 1; E().emite(G, 'item', { id }); }
      return ok;
    };
    // usar e largar consomem uma unidade da pilha
    const remOrig = G.removeItem;
    G.consomeUm = function (uid) { const it = G.find(uid); if (!it) return; if ((it.n || 1) > 1) it.n--; else remOrig(uid); };
    const useOrig = G.useItem;
    G.useItem = function (uid) {
      const S = G.S, it = G.find(uid); if (!it) return;
      const d = V.itemDef(it.id);
      if (d.type === 'food') { S.hunger = Math.min(100, S.hunger + d.food); if (d.water || d.thirst) S.thirst = V.clamp(S.thirst + (d.water || 0) + (d.thirst || 0), 0, 100); G.consomeUm(uid); G.toast('Fome: +' + d.food); if (V.audio) V.audio.play('pickup'); return; }
      if (d.type === 'water') { S.thirst = Math.min(100, S.thirst + d.water); G.consomeUm(uid); G.toast('Sede: +' + d.water); if (V.audio) V.audio.play('pickup'); return; }
      if (d.type === 'consumivel' && d.usa) { V.acao(G, d.usa); G.consomeUm(uid); if (V.audio) V.audio.play('pickup'); return; }
      useOrig(uid);
    };
    const dropOrig = G.dropItem;
    G.dropItem = function (uid) { const it = G.find(uid); if (it && (it.n || 1) > 1 && !G.deHistoria(it.id)) { it.n--; G.toast('Largou: ' + V.itemDef(it.id).name); return; } dropOrig(uid); };
    // nível -> pontos de atributo
    const xpOrig = G.giveXp;
    G.giveXp = function (n, why) {
      const S = G.S, l0 = S.level; xpOrig(n, why);
      if (S.level > l0) { let p = 0; for (let L = l0 + 1; L <= S.level; L++) p += EC.pontosDoNivel(L); S.pontos = (S.pontos || 0) + p; EC.recalcVit(S); G.toast('+' + p + ' pontos de atributo (Bolsa > Chute)'); }
    };
    // atributos no combate
    const dmgOrig = G.dmgMul; G.dmgMul = () => dmgOrig() * EC.efeito(G.S).dano;
    const scOrig = G.scaleDamage; G.scaleDamage = (b) => Math.max(1, Math.round(scOrig(b) * (1 - EC.efeito(G.S).defesa)));
    // (o ritmo de ataque da AGI é aplicado por fora de tudo, em src/equipamento.js, depois do combate do Zero)
    // esquiva (AGI e SOR): só contra golpes de inimigos (os que empurram); um instante de invulnerabilidade
    const tk = V.Player.prototype.take;
    V.Player.prototype.take = function (G2, dmg, fromX, opts) {
      if (!this.dead && !(this.invuln > 0) && opts && opts.knock != null && fromX != null && !(G2.frenzy > 0)) {
        const e = EC.efeito(G2.S).esquiva;
        if (e > 0 && Math.random() < e) { this.invuln = Math.max(this.invuln, 0.25); G2.toast('Esquivou!'); if (V.audio) V.audio.play('jump'); return false; }
      }
      return tk.apply(this, arguments);
    };
    // salvamentos de antes das regras novas
    V.estado.on('entrou', (G2) => EC.migraAtributos(G2.S));
    // morte de monstro: recorde, reaparecimento e sorte nos drops
    V.estado.on('matou', (G2, d) => { if (d.e) EC.registraMorte(G2, d.e); });
    V.estado.on('entrou', (G2) => { const S = G2.S; S.recordes.maiorNivel = Math.max(S.recordes.maiorNivel || 0, S.level); S.recordes.colecao = EC.colecao(S); });
  };
  // golpe certeiro (destreza) e recorde de dano, chamados pelo combate
  EC.golpe = function (G, dmg) {
    const S = G.S; let d = dmg, certeiro = false;
    if (Math.random() < EC.efeito(S).certeiro) { d = Math.round(d * 1.5); certeiro = true; }
    if (d > (S.recordes.maiorDano || 0)) S.recordes.maiorDano = d;
    return { d, certeiro };
  };
  EC.velocidade = (S) => EC.efeito(S).corrida;
  EC.sorteDrop = (S) => EC.efeito(S).drop;
  EC.energiaRegen = (S) => EC.efeito(S).energia;

  // ---------- menus ----------
  EC.abreLoja = function (G, loja) { if (!V.LOJAS || !V.LOJAS[loja]) return; G.menu = { type: 'loja', loja, aba: 0, idx: 0, msg: null }; EC.estoque(G, loja); if (V.audio) V.audio.play('ui'); };
  EC.abreArmazem = function (G) { G.S.flags.armazem = true; G.menu = { type: 'armazem', aba: 0, idx: 0, msg: null }; if (V.audio) V.audio.play('ui'); };
  EC.abreArsenal = function (G) { G.S.flags.arsenal = true; G.menu = { type: 'arsenal', idx: 0, msg: null }; if (V.audio) V.audio.play('ui'); };
  EC.abreAtributos = function (G, prev) { G.menu = { type: 'atributos', idx: 0, prev }; };
  EC.abreRanking = function (G, prev) { G.menu = { type: 'ranking', idx: 0, prev }; };
  EC.abreEncomendas = function (G, lid) { G.menu = { type: 'encomendas', loja: lid, idx: 0, msg: null }; if (V.audio) V.audio.play('ui'); };
})((window.V = window.V || {}));
