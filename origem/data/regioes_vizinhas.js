window.V = window.V || {};
// Rotas de Caça e vilarejos (pedidos do autor de 13/11, versão 1.6.0). O mundo não gira em torno de Zero: o
// protagonista vive dentro dele.
//
// Duas rotas, uma em cada ponta do mundo:
//   - Rota do Oeste ("para trás"): começa no Campo de Descarte;
//   - Rota do Leste ("para frente"): começa nos Portões da Capital.
// Cada rota tem:
//   - 4 andares de Área de Caça, cada um num bioma diferente, com muitos monstros que renascem em 1 hora de
//     jogo. Os monstros soltam materiais que só existem ali. Um portal no fim de cada andar leva ao próximo;
//   - depois, 4 andares de vilarejo, da periferia ao centro. Quanto mais perto do centro, mais ricas as famílias:
//     casas maiores e mais bonitas, interiores mais finos, missões mais difíceis (pedem materiais dos andares mais
//     fundos) e equipamento mais caro.
// Estas rotas NÃO se ligam às Áreas de Caça da Torre (as do Capitão) e seguem regras próprias:
//   - nível moderado: Oeste 7 a 13, Leste 15 a 21;
//   - sem viagem pelo Capitão nem pela Trompa;
//   - feitas para as missões secundárias e para completar a coleção de armas.
//
// Cânone (docs/CANONE_EXPANSAO.md §10):
//   - BÔNUS DE LORE (pedido do autor, 13/11): nas vilas e missões das rotas, o lore inteiro pode ser dito, com Asmerya,
//     as Valquírias, Nokarion, a linhagem Minaga, Val'Zaruun e os dragões, Khalira e os Koani. É prêmio para quem
//     explora. Tudo é dito como lenda de família, nunca como revelação sobre Zero. Fica de fora o que é da vida de
//     Zero depois dos 10 anos. Esses textos estão listados em V.LORE_BONUS (a auditoria não os cobra);
//   - fora daqui (VU.historias, que vale para o mundo todo), segue a regra antiga: só títulos;
//   - as lendas e os códigos vêm do Lorebook: o Cemitério das Lâminas, a Criança das Trevas, o Espelho dos Onsep, o
//     código dos Aron, as superstições Koani e a Guilda dos Caçadores de Criaturas;
//   - "Guardião do Véu" é título da Enciclopédia;
//   - vilas, famílias, nomes e materiais são [produção].
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;
  const L = (...t) => t;
  const mk = (w, teto) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); if (teto) fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const sala = (id, nome, cen, w, tema, tiles, extra) => Object.assign({ id, name: nome, scenario: cen, w, h: 12, grid: mk(w, tema === 'interior'), theme: tema, tileset: 'stone', tiles, noProps: true,
    wind: tema === 'interior' ? 0 : 0.15, dark: tema === 'interior' ? 0.28 : 0.08, spawns: {}, entities: [] }, extra || {});
  const saida = (tx, to, spawn, label) => ({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn, label });
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, npc, tx, extra) => Object.assign({ type: 'pessoa', id, npc, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const placa = (tx, text) => ({ type: 'sign', tx, ty: 10, text });
  const degraus = (g, x0, topo, n, dir) => { for (let i = 0; i < n; i++) { const x = dir > 0 ? x0 + i : x0 - i; fill(g, x, topo + (n - 1 - i), x, 9, 1); } };
  const bloco = (g, x0, x1, topo) => fill(g, x0, topo, x1, 9, 1);
  const T = V.TILE || 48;
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ================== materiais que só caem nas rotas ==================
  const MATS = {
    casco_duna: ['Casco de Duna', 'Placa de carapaça das feras do deserto do Oeste. Leve e quente ao toque.'],
    ferrao_vespa: ['Ferrão Seco', 'Ferrão comprido das vespas do Oeste. Ainda tem veneno na ponta.'],
    casca_espinho: ['Casca de Espinheiro', 'Casca dura das criaturas da Floresta Seca. Os carpinteiros da vila pagam bem.'],
    seiva_negra: ['Seiva Negra', 'Escorre das criaturas da floresta como resina escura. Cheira a remédio e a medo.'],
    escama_lodo: ['Escama do Lodo', 'Escama gosmenta das galerias alagadas do Oeste. Seca, vira couro de barco.'],
    olho_lodo: ['Olho Leitoso', 'Olho de criatura que vive sem luz. Os curandeiros usam para febre.'],
    cristal_toca: ['Cristal da Toca', 'Lasca de cristal que cresce nas paredes das cavernas fundas. Brilha sem fogo.'],
    osso_lamina: ['Osso Cortado', 'Osso com marca de lâmina antiga. Só as feras grandes das cavernas carregam isso.'],
    po_ruina: ['Pó de Ruína', 'Pó fino das ruínas do Leste. Gruda na garganta e nas lâminas.'],
    lasca_selo: ['Lasca de Selo', 'Pedaço de pedra com risco de runa apagada. Ninguém sabe quem escreveu.'],
    pena_escarpa: ['Pena da Escarpa', 'Pena dura das feras que voam nos penhascos do Leste. Corta como faca.'],
    garra_paredao: ['Garra do Paredão', 'Garra curva das feras que sobem a rocha. Os cordoeiros fazem ganchos com ela.'],
    cinza_viva: ['Cinza Viva', 'Cinza que não esfria, do subsolo do Leste. Esquenta a mão por um dia inteiro.'],
    nucleo_rachado: ['Núcleo Rachado', 'Caroço de criatura de laboratório abandonado. Pulsa um pouco, depois para.'],
    corrente_velha: ['Elo de Corrente Velha', 'Elo de ferro das masmorras do Leste. Alguém foi preso com isso, muito tempo atrás.'],
    chifre_topo: ['Chifre do Topo', 'Chifre das feras mais fortes do fundo da rota do Leste. Vale mais que ouro na vila.'],
  };
  V.MATS = V.MATS || {}; V.ROTAS_MATS = Object.keys(MATS);
  for (const id in MATS) { V.ITEMS[id] = { name: MATS[id][0], type: 'material', mat: true, valor: 6, desc: MATS[id][1] }; V.MATS[id] = { name: MATS[id][0] }; }
  Object.assign(V.ITEMS, {
    mapa_laminas: { name: 'Mapa Rasgado das Lâminas', type: 'quest', desc: 'Couro velho com um risco de caminho e três espadas desenhadas. Do lado: "onde a pedra é riscada".' },
    chave_ferro_velho: { name: 'Chave de Ferro Velho', type: 'key', desc: 'Pesada, sem dente gasto. Orvan diz que nunca abriu nada. Ainda.' },
    carta_dalia: { name: 'Carta de Dália', type: 'quest', desc: 'Lacrada com cera de vela. Para Tobias, o barqueiro, no Arrabalde do Junco (Rota do Oeste).' },
    piao_pipo: { name: 'Pião de Osso', type: 'quest', desc: 'Um pião entalhado em osso, com um "P" riscado. Leve e bem feito.' },
    lente_faris: { name: 'Lente de Vidro Negro', type: 'quest', desc: 'Um caco de vidro escuro e frio. Do outro lado, as coisas parecem mais longe.' },
  });
  Object.assign(V.DOCS, {
    nomes_laminas: { title: 'Nomes nas Lâminas', lines: [
      'Riscados no metal, um por espada, alguns já quase apagados:',
      '"Ivar, que segurou o vau." "Mãe Tirza, que não deixou passar." "O Sem-Nome do Junco."',
      '"Os três irmãos da cerca." "Quem caiu primeiro, para que os outros vissem."',
      'Na pedra do meio, mais fundo que o resto: "Toda arma tem um nome. Toda morte também."'] },
    espelho_escarpa: { title: 'O que o Espelho mostrou', lines: [
      'Faris pediu que Zero contasse o que viu. Zero não contou tudo.',
      'Mostrou a Escarpa sem ninhos e sem gente. Mostrou uma fenda no céu, pequena, igual à das histórias.',
      'Por um instante mostrou alguém de cabelo branco, de costas, mais velho. Depois só vidro.',
      'Os vigias antigos diziam que o espelho não mostra o futuro: mostra o que você vai ter de olhar.'] },
    diario_vigia: { title: 'Diário de um Guardião do Véu (cópia de família)', lines: [
      'Os da minha casa subiam a Escarpa para vigiar as fendas. Não as do chão: as do céu.',
      'Depois da Guerra do Milênio, o Véu Celestial ficou fino em alguns lugares. Rachaduras. Rupturas, diziam os velhos.',
      'O título que nos deram era bonito: Guardiões do Véu. O trabalho não era. Era esperar, contar, anotar.',
      'Ninguém nunca soube dizer o que faríamos se a fenda abrisse. Nós sabíamos: ficaríamos.',
      'Meu avô jurava que do outro lado do Véu existe Val\'Zaruun, uma terra onde os dragões são como anjos e o tempo corre de outro jeito.',
      'Asmerya e as Valquírias selaram Nokarion atrás do Véu. Se o Véu rasga, dizia ele, não é só a luz que passa.'] },
    carta_avo_brandao: { title: 'Bilhete numa caixa de lata', lines: [
      'Letra tremida, de velho. Metade apagada pela umidade.',
      '"...marchamos para o Sul com a coluna. A horda de Goraka chegou na mesma noite que nós. Na mesma hora."',
      '"Os bichos dele passavam do nosso lado sem olhar. Eu achei que era sorte. Sorte de herói."',
      '"...não lembro de ouvir os sinos do Quartel tocarem o alarme. Lembro de ouvir quando pararam."',
      'O resto não dá para ler.'] },
    decreto_okoda: { title: 'Decreto de Okoda (cópia emoldurada)', lines: [
      'Por vontade de Okoda Vanires, Rei de Vanires e Controlador da Ordem dos Sicários:',
      'Considerando que o Clã Minaga foi destruído pela horda do demônio Goraka no Sul, e que seu Quartel Sagrado restou sem guardiões;',
      'Fica entregue ao Clã Fozag a guarda do Sul, o comando dos guerreiros de elite que serviam ao Quartel e a vigilância das ruínas, para sempre.',
      'Que ninguém entre nas ruínas do Sul sem a permissão dos Fozag. Que ninguém fale dos Minaga como se ainda fossem.',
      'Selado com a Lâmina Real.'] },
    cronica_junco: { title: 'Crônica do Junco (livro da família Varela)', lines: [
      'Ano da fundação: três famílias fugidas da fome do deserto acharam água parada e junco alto. Ficaram.',
      'Ano da peste: metade da vila morreu de febre. A outra metade aprendeu a ferver a água.',
      'Ano do risco no céu: uma noite inteira de luz no alto. Os velhos lembraram das histórias da Guerra do Milênio, de Asmerya e das Valquírias, e rezaram para o selo de Nokarion aguentar. De manhã, não havia mais nada.',
      'Ano de agora: a Guarda cobra imposto de passagem. A vila paga. A vila sempre paga.'] },
  });

  // ================== monstros das rotas (cópias das criaturas da Torre, com nível e saque próprios) ==================
  const CAT = { comum: [1, 1, 1], resistente: [1.6, 1.05, 1.3], especial: [1.2, 1.1, 1.5], elite: [2.4, 1.3, 3.2], chefe: [4.2, 1.4, 7] };
  const monstro = (id, base, nivel, cat, nome, drops) => {
    const b = V.ENEMIES[base]; if (!b) return null;
    const [mh, md, mx] = CAT[cat];
    V.ENEMIES[id] = Object.assign({}, b, { name: nome, level: nivel, hp: Math.round(20 * nivel * mh), xp: Math.round(14 * nivel * mx),
      attack: Object.assign({}, b.attack, { dmg: Math.round((2.6 * nivel + 2) * md) }), respawnH: cat === 'chefe' ? 24 : 1, drops,
      chefe: false, titulo: null, unico: false, rota: true, rotaCat: cat, tcCat: undefined, tcBase: undefined, gigante: false,
      esp: /^(especial|elite|chefe)$/.test(cat) ? ((V.ESPECIAIS_DE && V.ESPECIAIS_DE[b.tcBase || base]) || b.esp || null) : null });
    if (V.SENTIDOS && V.SENTIDOS[b.tcBase || base]) V.SENTIDOS[id] = V.SENTIDOS[b.tcBase || base];
    return id;
  };

  // proporção (largura / altura) das fachadas, para dispor as casas sem encostar
  const FW = { casa_cabana_01: 1.57, casa_cabana_02: 1.4, casa_madeira_01: 1.94, casa_madeira_02: 0.7, casa_enxaimel_01: 0.89, casa_enxaimel_02: 1.39, casa_enxaimel_03: 1.58,
    casa_enxaimel_04: 1.12, casa_enxaimel_05: 1.14, casa_enxaimel_06: 1.17, casa_enxaimel_07: 1.15, casa_enxaimel_08: 1.39, casa_pedra_01: 1.68, casa_pedra_02: 1.08, casa_capela_01: 0.95,
    mansao_enxaimel_01: 1.73, mansao_estufa_01: 1.68, mansao_gotica_01: 2.22, mansao_gotica_02: 1.74, mansao_gotica_03: 1.48, mansao_gotica_04: 1.23, mansao_gotica_05: 1.14, mansao_torre_01: 1.49,
    tenda_banca_01: 1.48, tenda_banca_02: 1.51, tenda_banca_03: 1.63, tenda_banca_04: 1.32, tenda_banca_armas_01: 1.6, tenda_banca_carnes_01: 1.15, tenda_banca_carnes_02: 0.78, tenda_grande_01: 1.32, tenda_grande_02: 1.81, tenda_pequena_01: 1.41 };
  // variantes de móveis (quantas peças numeradas existem de cada): cada casa sorteia a sua
  const NVAR = { mobilia_mesa: 6, mobilia_banco: 4, mobilia_barris: 6, mobilia_cadeira: 6, mobilia_estante: 6, mobilia_mesa_jantar: 4, mobilia_quadro: 12, mobilia_poltrona: 6, mobilia_castical: 2,
    mobilia_lustre: 6, mobilia_cristaleira: 5, mobilia_sofa: 4, mobilia_candelabro: 6, mobilia_estatua: 6, mobilia_cama: 6, mobilia_comoda: 6, mobilia_bau: 8, mobilia_vaso: 8, mobilia_sacos: 6, mobilia_cama_dossel: 4, mobilia_tapecaria: 8 };
  const varia = (pc, k) => { const m = /^(.*)_(\d+)$/.exec(pc); if (!m || !NVAR[m[1]]) return pc; return m[1] + '_' + String(1 + (k % NVAR[m[1]])).padStart(2, '0'); };

  // ================== construção de uma rota ==================
  // r = { lado, nome, entrada: {sala, pref, label}, nivel0, andares: [...], vila: {...} }
  V.ROTAS_CACA = V.ROTAS_CACA || {};
  const rota = (r) => {
    V.ROTAS_CACA[r.lado] = r;
    const pre = r.lado === 'oeste' ? 'rw' : 're', ids = r.andares.map((a, i) => pre + '_a' + (i + 1)), vilas = r.vila.andares.map((a, i) => pre + '_v' + (i + 1));
    const cadeia = [r.entrada.sala].concat(ids, vilas);
    // entrada: portal na sala do mundo, num trecho livre
    const ent = R[r.entrada.sala];
    if (ent) {
      const livre = (tx) => tx > 5 && tx < ent.w - 6 && [7, 8, 9].every((y) => !ent.grid[y][tx] && !ent.grid[y][tx - 1] && !ent.grid[y][tx + 1]) && ent.grid[10][tx] && !ent.entities.some((e) => e.tx != null && e.type !== 'exit' && Math.abs(e.tx - tx) < 5);
      let tx = r.entrada.pref; for (let d = 0; d < 2 * ent.w && !livre(tx); d++) tx = r.entrada.pref + (d % 2 ? -1 : 1) * Math.ceil((d + 1) / 2);
      ent.entities.push(porta('portal_rota_' + r.lado, tx, ids[0], 'inicio', r.entrada.label, { fachada: r.entrada.fachada || 'fachada_portal_02', alt: 220 }));
      ent.spawns['de_rota_' + r.lado] = { tx, ty: 10, face: 1 };
    }
    // andares de caça
    r.andares.forEach((a, i) => {
      const id = ids[i], w = 132, s = R[id] = sala(id, r.titulo + ': ' + a.nome, r.cen, w, a.tema, a.tiles, Object.assign({ bg: a.bg, audio: a.audio, wind: a.wind || 0.15, dark: a.dark || 0.12, nevoa: a.nevoa },
        { rota: { lado: r.lado, tipo: 'caca', andar: i + 1, titulo: r.titulo, nome: a.nome } }));
      s.spawns = { inicio: { tx: 3, ty: 10, face: 1 }, volta: { tx: w - 6, ty: 10, face: -1 } };
      // relevo: duas elevações por andar
      degraus(s.grid, 28, 8, 2, 1); bloco(s.grid, 30, 36, 8); degraus(s.grid, 39, 8, 2, -1);
      degraus(s.grid, 78, 7, 3, 1); bloco(s.grid, 81, 88, 7); degraus(s.grid, 91, 7, 3, -1);
      const antes = i === 0 ? [r.entrada.sala, 'de_rota_' + r.lado] : [ids[i - 1], 'volta'];
      const depois = i === r.andares.length - 1 ? [vilas[0], 'inicio'] : [ids[i + 1], 'inicio'];
      s.entities.push(saida(0, antes[0], antes[1], i === 0 ? 'Voltar' : 'Voltar ao andar ' + i),
        porta('portal_' + id, w - 4, depois[0], depois[1], i === r.andares.length - 1 ? 'Portal: ' + r.vila.nome : 'Portal: andar ' + (i + 2), { fachada: r.portal || 'fachada_portal_02', alt: 220 }),
        { type: 'fogueira', id: 'fg_' + id, tx: 8, ty: 10 }, placa(5, a.placa));
      if (a.agua) s.entities.push({ type: 'water', id: 'ag_' + id, tx: 13, ty: 10, label: a.agua });
      // monstros: muitos, com saque da rota
      const nv = r.nivel0 + i * 2, [mc, mr] = a.mats, kinds = [];
      a.mobs.forEach(([base, nome, cat], k) => kinds.push(monstro(id + '_m' + k, base, nv + (cat === 'elite' ? 1 : cat === 'especial' ? 1 : 0), cat, nome,
        cat === 'elite' ? [{ item: mr, chance: 0.55 }, { item: mc, chance: 0.6 }] : [{ item: mc, chance: 0.38 }, { item: mr, chance: 0.05 }])));
      const pos = [16, 22, 27, 33, 44, 50, 56, 62, 68, 74, 84, 96, 102, 108, 114, 120];
      pos.forEach((tx, k) => { const kk = k === pos.length - 2 || k === 7 ? kinds[kinds.length - 1] : kinds[k % (kinds.length - 1)]; if (kk) s.entities.push({ type: 'enemy', id: id + '_e' + k, kind: kk, tx, ty: 10 }); });
      if (a.chefe) { const c = monstro(id + '_chefe', a.chefe[0], nv + 2, 'chefe', a.chefe[1], [{ item: a.chefe[2], chance: 1 }, { item: mr, chance: 1 }]); s.entities.push({ type: 'enemy', id: id + '_chefe', kind: c, tx: 124, ty: 10 }); }
      for (const extra of a.extra || []) s.entities.push(extra);
    });
    // andares do vilarejo
    // vilarejo: cada andar é um bairro (um "centrinho"), não um corredor. Praça no meio (poço, fogueira, bancas,
    // bancos, estátua nos bairros ricos) e casas dos dois lados, cada uma com a sua família lá dentro. As casas são
    // dispostas pela largura real da fachada (FW), sem se encostar.
    // porta de adulto (19/11): a fachada cresce (ou troca) antes de a fila ser medida, para nada se encostar
    const PA = V.portasAdultas;
    if (PA) { for (const v of r.vila.andares) for (const c of v.casas) [c.fachada, c.alt] = PA.ajusta(c.fachada, c.alt);
      if (r.vila.centro) for (const it of r.vila.centro.itens) if (it.fachada && it.tipo !== 'banca' && it.tipo !== 'praca') [it.fachada, it.alt] = PA.ajusta(it.fachada, it.alt); }
    const fw = (id) => FW[id] || (PA && PA.razao(id)) || 1.4;
    r.vila.andares.forEach((v, i) => {
      const id = vilas[i], larg = (c) => Math.ceil(c.alt * fw(c.fachada) / T) + 1;
      const metade = Math.ceil(v.casas.length / 2), PL = v.largPraca || 22, GAP = 3;
      let x = 9; const pos = [];
      v.casas.forEach((c, k) => { if (k === metade) x += PL; const lw = larg(c); pos.push(x + Math.floor(lw / 2)); x += lw + GAP; });
      const w = x + 7, praca = 9 + v.casas.slice(0, metade).reduce((a, c) => a + larg(c) + GAP, 0) + Math.floor(PL / 2) - 1;
      const s = R[id] = sala(id, r.vila.nome + ': ' + v.nome, r.cen, w, v.tema, v.tiles, { bg: v.bg, audio: v.audio || (i >= 2 ? 'valfendra' : 'estrada_verde'), wind: 0.08, dark: v.dark || 0.04, safe: true,
        rota: { lado: r.lado, tipo: 'vila', andar: i + 1, titulo: r.vila.nome, nome: v.nome }, praca });
      s.spawns = { inicio: { tx: 3, ty: 10, face: 1 }, volta: { tx: w - 5, ty: 10, face: -1 } };
      const antes = i === 0 ? [ids[ids.length - 1], 'volta'] : [vilas[i - 1], 'volta'];
      s.entities.push(saida(0, antes[0], antes[1], i === 0 ? 'Voltar à Área de Caça' : 'Voltar: ' + r.vila.andares[i - 1].nome), placa(5, v.placa));
      if (i < r.vila.andares.length - 1) s.entities.push(saida(w - 1, vilas[i + 1], 'inicio', 'Seguir: ' + r.vila.andares[i + 1].nome));
      // a praça: tudo em posição relativa ao centro
      for (const m of v.praca || []) {
        const tx = praca + m.dx;
        if (m.fogo) s.entities.push({ type: 'fogueira', id: 'fg_' + id, tx, ty: 10 });
        else if (m.agua) s.entities.push({ type: 'water', id: 'ag_' + id, tx, ty: 10, label: m.agua });
        else if (m.ponto) s.entities.push(Object.assign({}, m.ponto, { tx }));
        else s.entities.push(movel(m.peca, tx, { h: m.h, face: m.face }));
      }
      // casas
      v.casas.forEach((c, k) => {
        const cid = id + '_c' + (k + 1), tx = pos[k];
        s.entities.push(porta('p_' + cid, tx, cid, 'de_fora', c.nome, { fachada: c.fachada, alt: c.alt }));
        s.spawns['de_' + cid] = { tx, ty: 10, face: 1 };
        const ci = R[cid] = sala(cid, c.nome, r.cen, v.largCasa || 32, 'interior', v.tilesCasa, { audio: 'interiores', safe: true, dark: v.escuroCasa != null ? v.escuroCasa : 0.28, rota: { lado: r.lado, tipo: 'casa', andar: i + 1, titulo: r.vila.nome, nome: c.nome } });
        ci.spawns = { de_fora: { tx: 3, ty: 10, face: 1 } }; ci.familia = c.familia ? c.familia.nome : c.nome;
        // móveis: o conjunto do bairro, com variação de peça por casa (nenhuma casa igual à vizinha)
        ci.entities.push(saida(0, id, 'de_' + cid, 'Sair'), ...v.interior.map(([pc, ptx, h], j) => movel(varia(pc, h32(cid) + j), ptx, { h })));
        if (v.lareira) ci.entities.push({ type: 'fogueira', id: 'lar_' + cid, tx: v.lareira, ty: 10 });
        if (c.npc) ci.entities.push(pessoa(c.npc, c.npc, c.npcTx || (v.largCasa || 32) - 9, { face: -1 }));
        for (const e of c.extra || []) ci.entities.push(e);
        if (c.familia && V.FIGURANTES) {
          const EL = { pai: ['fazendeiro', 'ajudante_fazenda', 'jovem_aldeao', 'senhor_aldeia'], mae: ['mulher_aldea'], filho: ['garoto'], filha: ['garota'], avo: ['velho_aldeao'], avo_f: ['mercadora_pocoes'] };
          V.FIGURANTES.salas[cid] = { gente: c.familia.gente.map(([o, papel], j) => ({ o, papel, emCasa: true, familia: c.familia.nome, elenco: EL[papel][(h32(cid) + j) % EL[papel].length] })) };
        }
      });
      if (v.gente && V.FIGURANTES) V.FIGURANTES.salas[id] = { gente: v.gente.map((o) => ({ o })) };
    });
    // centro comercial: entre o último bairro de casas e a vila das mansões. Lojas de verdade (entra-se, tem
    // lojista e horário), bancas de feira na rua e uma praça onde a vila inteira se encontra
    const C = r.vila.centro;
    if (C) {
      const id = (r.lado === 'oeste' ? 'rw' : 're') + '_centro', a = vilas[C.apos], b2 = vilas[C.apos + 1], GAP = 2;
      const larg = (it) => it.tipo === 'praca' ? it.larg : Math.ceil((it.alt || it.h) * fw(it.fachada || it.peca) / T) + (it.tipo === 'banca' ? 2 : 1);
      let x = 9; const pos = C.itens.map((it) => { const lw = larg(it), c = x + Math.floor(lw / 2); x += lw + GAP; return c; });
      const w = x + 7;
      const s = R[id] = sala(id, r.vila.nome + ': ' + C.nome, r.cen, w, C.tema, C.tiles, { bg: C.bg, audio: 'valfendra', wind: 0.06, dark: 0.03, safe: true,
        rota: { lado: r.lado, tipo: 'centro', andar: C.apos + 1, titulo: r.vila.nome, nome: C.nome } });
      s.spawns = { inicio: { tx: 3, ty: 10, face: 1 }, volta: { tx: w - 5, ty: 10, face: -1 } };
      s.entities.push(saida(0, a, 'volta', 'Voltar: ' + r.vila.andares[C.apos].nome), saida(w - 1, b2, 'inicio', 'Seguir: ' + r.vila.andares[C.apos + 1].nome), placa(5, C.placa));
      // o bairro de antes e a vila das mansões passam pelo centro
      for (const e of R[a].entities) if (e.type === 'exit' && e.to === b2) { e.to = id; e.label = 'Seguir: ' + C.nome; }
      for (const e of R[b2].entities) if (e.type === 'exit' && e.to === a) { e.to = id; e.spawn = 'volta'; e.label = 'Voltar: ' + C.nome; }
      C.itens.forEach((it, k) => {
        const tx = pos[k];
        if (it.tipo === 'praca') { s.praca = tx; for (const m of it.coisas) { const t2 = tx + m.dx; if (m.fogo) s.entities.push({ type: 'fogueira', id: 'fg_' + id, tx: t2, ty: 10 }); else if (m.agua) s.entities.push({ type: 'water', id: 'ag_' + id, tx: t2, ty: 10, label: m.agua }); else s.entities.push(movel(m.peca, t2, { h: m.h, face: m.face })); } return; }
        if (it.tipo === 'banca') { s.entities.push(movel(it.peca, tx, { h: it.h }), pessoa(it.dono, it.dono, tx + 1, { loja: it.loja, horario: it.loja, face: -1 })); return; }
        // loja com interior
        const cid = id + '_l' + (k + 1);
        s.entities.push(porta('p_' + cid, tx, cid, 'de_fora', it.nome, { fachada: it.fachada, alt: it.alt, horario: it.loja }));
        s.spawns['de_' + cid] = { tx, ty: 10, face: 1 };
        const li = R[cid] = sala(cid, it.nome, r.cen, it.largInt || 26, 'interior', it.tiles, { audio: 'interiores', safe: true, dark: it.taverna ? 0.1 : 0.12, rota: { lado: r.lado, tipo: 'loja', andar: C.apos + 1, titulo: r.vila.nome, nome: it.nome } });
        li.spawns = { de_fora: { tx: 3, ty: 10, face: 1 } };
        li.entities.push(saida(0, id, 'de_' + cid, 'Sair'), ...(it.moveis || []).map(([pc, ptx, h]) => movel(pc, ptx, { h })), pessoa(it.dono, it.dono, it.donoTx || (it.largInt || 26) - 8, { loja: it.loja, horario: it.loja, face: -1 }));
        if (it.taverna) li.taverna = true;
      });
      if (C.gente && V.FIGURANTES) V.FIGURANTES.salas[id] = { gente: C.gente.map((o) => ({ o })) };
      r.centroId = id;
    }
    if (V.CENARIOS && !V.CENARIOS.some((c) => c.n === r.cen)) V.CENARIOS.push({ n: r.cen, title: r.titulo, passo: r.passo || 1 });
  };

  // ================== interiores por riqueza ==================
  const INT = {
    pobre: [['mobilia_cama_01', 7, 48], ['mobilia_mesa_01', 11, 46], ['mobilia_banco_01', 14, 36], ['mobilia_barris_01', 23, 50]],
    simples: [['fachada_parede_lareira_01', 16, 240], ['mobilia_mesa_01', 10, 50], ['mobilia_cadeira_01', 7, 56], ['mobilia_estante_01', 24, 104], ['mobilia_cama_02', 28, 56], ['mobilia_bau_01', 13, 40]],
    boa: [['fachada_parede_lareira_01', 18, 250], ['mobilia_mesa_jantar_01', 11, 58], ['mobilia_tapete_01', 18, 14], ['mobilia_quadro_01', 26, 60, ], ['mobilia_poltrona_01', 23, 70], ['mobilia_castical_01', 6, 90], ['mobilia_comoda_01', 32, 70], ['mobilia_cama_dossel_01', 29, 110]],
    rica: [['mobilia_lustre_01', 19, 90], ['fachada_parede_lareira_01', 22, 260], ['mobilia_mesa_jantar_02', 12, 62], ['mobilia_tapete_01', 22, 16], ['mobilia_cristaleira_01', 6, 120],
      ['mobilia_relogio_alto_01', 30, 140], ['mobilia_sofa_01', 27, 66], ['mobilia_quadro_02', 16, 66], ['mobilia_candelabro_01', 34, 110], ['mobilia_estatua_04', 38, 130]],
  };

  // ================== ROTA DO OESTE ==================
  rota({
    lado: 'oeste', titulo: 'Área de Caça do Oeste', cen: 66, nivel0: 7, passo: 10, portal: 'fachada_portal_02',
    entrada: { sala: 'campo', pref: 48, label: 'Rota de Caça do Oeste (andares 1 a 4 e a Vila do Junco)' },
    andares: [
      { nome: 'Andar 1 — Dunas Quebradas', tema: 'dusk', tiles: 'deserto', bg: 'deserto_cactos', audio: 'deserto', wind: 0.35, agua: 'Poça de água quente', mats: ['casco_duna', 'ferrao_vespa'],
        placa: 'ÁREA DE CAÇA DO OESTE — Andar 1. Nível 7. As dunas daqui são velhas e cheias de feras. Portal no fim.',
        mobs: [['tc1_fera', 'Fera das Dunas Quebradas', 'comum'], ['tc1_vespa', 'Vespa do Oeste', 'comum'], ['tc1_carniceiro', 'Carniceiro das Dunas', 'resistente'], ['tc1_aranha', 'Aranha de Ossos do Oeste', 'especial'], ['tc1_elite', 'Fera-Mãe das Dunas', 'elite']] },
      { nome: 'Andar 2 — Floresta Seca', tema: 'verde', tiles: 'estrada', bg: 'floresta', audio: 'estrada_verde', dark: 0.18, mats: ['casca_espinho', 'seiva_negra'],
        placa: 'ÁREA DE CAÇA DO OESTE — Andar 2. Nível 9. Árvores mortas e coisas que se escondem nelas.',
        mobs: [['tc1_besta', 'Besta dos Galhos', 'comum'], ['tc2_aranha', 'Aranha da Casca', 'comum'], ['tc2_morcego', 'Morcego do Espinheiro', 'comum'], ['tc2_tecela', 'Tecelã da Floresta Seca', 'especial'], ['tc2_elite', 'Tecelão do Espinheiro', 'elite']],
        extra: [ponto('rw_piao', 60, 'Examinar o mato amassado', { se: { missao: 'W05', estado: 'ativa', semItem: 'piao_pipo' }, linhas: ['No meio do mato amassado, um pião de osso com um "P" riscado. Alguém pequeno passou correndo por aqui.'], faz: [{ da: 'piao_pipo' }] })] },
      { nome: 'Andar 3 — Galerias Alagadas', tema: 'interior', tiles: 'esgoto', bg: 'esgoto_arcos', audio: 'galerias_esgoto', dark: 0.32, nevoa: '60,90,50', mats: ['escama_lodo', 'olho_lodo'],
        placa: 'ÁREA DE CAÇA DO OESTE — Andar 3. Nível 11. Antigos canais da vila, hoje dos bichos do lodo.',
        mobs: [['tc3_mosca', 'Mosca das Galerias', 'comum'], ['tc3_rastejador', 'Rastejador do Canal', 'comum'], ['tc3_gestante', 'Gestante do Lodo', 'resistente'], ['tc3_aranha', 'Aranha Ácida do Canal', 'especial'], ['tc3_elite', 'Demônio das Galerias', 'elite']] },
      { nome: 'Andar 4 — Cavernas do Cristal', tema: 'interior', tiles: 'caverna', bg: 'cavernas_profundas', audio: 'cavernas', dark: 0.4, mats: ['cristal_toca', 'osso_lamina'],
        placa: 'ÁREA DE CAÇA DO OESTE — Andar 4. Nível 13. O cristal brilha. As feras grandes também.',
        mobs: [['tc2_demonio', 'Demônio da Toca de Cristal', 'comum'], ['tc4_rastejador', 'Rastejador de Cristal', 'comum'], ['tc4_descarnado', 'Descarnado da Caverna', 'resistente'], ['tc4_chorador', 'Chorador do Cristal', 'especial'], ['tc4_elite', 'Guardião Cortado', 'elite']],
        chefe: ['tc4_elite', 'O Velho das Lâminas', 'osso_lamina'],
        extra: [porta('rw_pedra_laminas', 56, 'rw_laminas', 'de_caverna', 'Pedra riscada por lâminas', { fachada: 'muralha_portao_03', alt: 190, se: { flag: 'laminas_abertas' },
          texto: 'Uma pedra larga, riscada por centenas de cortes. Atrás dela, um vão tapado por uma grade enferrujada com fechadura. Ninguém da vila passa daqui.' })] },
    ],
    vila: { nome: 'Vila do Junco', centro: { nome: 'Mercado do Junco', apos: 2, tema: 'dusk', tiles: 'cidade_praca', bg: 'valfendra_dia', placa: 'VILA DO JUNCO — Mercado. Onde o Junco inteiro vem comprar, vender e falar da vida alheia.',
      gente: ['mascate', 'mercadora', 'carregador', 'viajante', 'guarda', 'crianca', 'mercadora'],
      itens: [
        { tipo: 'loja', nome: 'Padaria da Dona Olívia', fachada: 'casa_enxaimel_04', alt: 320, tiles: 'loja', loja: 'rw_padaria', dono: 'rw_padeiro',
          moveis: [['mobilia_sacos_01', 6, 40], ['mobilia_barris_01', 9, 50], ['mobilia_balcao_01', 15, 60], ['mobilia_prateleira_01', 21, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_carnes_01', h: 140, loja: 'rw_acougue', dono: 'rw_acougueiro' },
        { tipo: 'loja', nome: 'Botica do Cássio', fachada: 'casa_pedra_02', alt: 320, tiles: 'casa_cura', loja: 'rw_botica', dono: 'rw_boticario',
          moveis: [['mobilia_vaso_05', 6, 50], ['mobilia_estante_02', 10, 120], ['mobilia_balcao_03', 15, 60], ['mobilia_prateleira_03', 21, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_01', h: 180, loja: 'rw_feira', dono: 'rw_feirante' },
        { tipo: 'praca', larg: 22, coisas: [{ dx: -8, peca: 'mobilia_vaso_03', h: 44 }, { dx: -4, peca: 'mobilia_banco_03', h: 40 }, { dx: 0, peca: 'mobilia_estatua_07', h: 150 }, { dx: 4, peca: 'mobilia_banco_03', h: 40, face: -1 }, { dx: 8, peca: 'mobilia_vaso_03', h: 44 }] },
        { tipo: 'banca', peca: 'tenda_banca_03', h: 185, loja: 'rw_utilidades', dono: 'rw_mascate' },
        { tipo: 'loja', nome: 'Armaria Lâmina do Junco', fachada: 'casa_enxaimel_08', alt: 330, tiles: 'ferraria', loja: 'rw_armaria', dono: 'rw_armeiro',
          moveis: [['mobilia_cabide_armas_01', 6, 120], ['mobilia_armadura_01', 10, 120], ['mobilia_bigorna_01', 14, 46], ['mobilia_balcao_03', 17, 60], ['mobilia_cabide_armas_03', 22, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_02', h: 185, loja: 'rw_banca2', dono: 'rw_feirante2' },
        { tipo: 'loja', nome: 'Taverna do Barco Torto', fachada: 'casa_enxaimel_06', alt: 340, tiles: 'taverna', loja: 'rw_taverna', dono: 'rw_taverneiro', taverna: true, largInt: 40, donoTx: 33,
          moveis: [['mobilia_lareira_01', 7, 140], ['mobilia_mesa_02', 12, 50], ['mobilia_cadeira_02', 10, 56], ['mobilia_mesa_03', 19, 50], ['mobilia_mesa_02', 26, 50], ['mobilia_barril_01', 30, 60], ['mobilia_balcao_01', 34, 60], ['mobilia_barris_01', 37, 50]] },
      ] }, andares: [
      { nome: 'Arrabalde do Junco', tema: 'verde', tiles: 'fazenda', bg: 'fazenda_campos', tilesCasa: 'loja', interior: INT.pobre, largCasa: 28, escuroCasa: 0.3,
        placa: 'VILA DO JUNCO — Arrabalde. Barcos velhos, redes remendadas e gente que não sai daqui faz três gerações.',
        gente: ['lavrador', 'aguadeira', 'crianca', 'carregador', 'lavrador', 'crianca', 'velho'],
        praca: [{ dx: -7, peca: 'torre_poco_01', h: 150 }, { dx: -7, agua: 'Poço do arrabalde' }, { dx: -2, peca: 'mobilia_barris_01', h: 52 }, { dx: 1, fogo: 1 }, { dx: 6, peca: 'tenda_banca_04', h: 170 }, { dx: 10, peca: 'mobilia_sacos_02', h: 40 }],
        casas: [
          { nome: 'Casa do Barqueiro', fachada: 'casa_cabana_01', alt: 250, npc: 'w_tobias', familia: { nome: 'do Barqueiro', gente: [['aguadeira', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa da Avó Selma', fachada: 'casa_cabana_02', alt: 250, npc: 'w_selma', familia: { nome: 'da Avó Selma', gente: [['crianca', 'filha'], ['crianca', 'filho']] } },
          { nome: 'Casa dos Irmãos', fachada: 'casa_madeira_01', alt: 260, npc: 'w_saul', familia: { nome: 'dos Irmãos', gente: [['crianca', 'filho'], ['crianca', 'filha']] } },
          { nome: 'Casa dos Lima, pescadores', fachada: 'casa_cabana_02', alt: 240, familia: { nome: 'Lima', gente: [['lavrador', 'pai'], ['aguadeira', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa da Lavadeira Rosa', fachada: 'casa_cabana_01', alt: 240, familia: { nome: 'da Lavadeira', gente: [['aguadeira', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Casebre do Velho Anselmo', fachada: 'casa_madeira_01', alt: 250, familia: { nome: 'Anselmo', gente: [['velho', 'avo']] } },
        ] },
      { nome: 'Rua dos Barqueiros', tema: 'verde', tiles: 'estrada', bg: 'estrada_floresta', tilesCasa: 'residencia', interior: INT.simples, lareira: 16,
        placa: 'VILA DO JUNCO — Rua dos Barqueiros. Quem tem barco próprio mora aqui.', gente: ['mascate', 'aguadeira', 'viajante', 'crianca', 'lavrador', 'artesao', 'crianca'],
        praca: [{ dx: -8, peca: 'mobilia_banco_01', h: 36 }, { dx: -4, fogo: 1 }, { dx: 3, peca: 'tenda_banca_01', h: 180 }, { dx: 9, peca: 'tenda_banca_carnes_01', h: 130 }],
        casas: [
          { nome: 'Casa da Curandeira', fachada: 'casa_madeira_02', alt: 300, npc: 'w_iara', familia: { nome: 'da Curandeira', gente: [['crianca', 'filha'], ['velho', 'avo']] } },
          { nome: 'Casa de Orvan', fachada: 'casa_enxaimel_01', alt: 300, npc: 'w_orvan', extra: [movel('mobilia_bigorna_01', 22, { h: 46 })], familia: { nome: 'de Orvan', gente: [['artesao', 'pai']] } },
          { nome: 'Casa dos Cardo', fachada: 'casa_enxaimel_02', alt: 300, npc: 'w_cardo', familia: { nome: 'Cardo', gente: [['aguadeira', 'mae'], ['crianca', 'filho'], ['crianca', 'filha']] } },
          { nome: 'Casa dos Mendes, tecelões', fachada: 'casa_enxaimel_07', alt: 295, familia: { nome: 'Mendes', gente: [['artesao', 'pai'], ['aguadeira', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Casa do Mestre-Escola Doran', fachada: 'casa_madeira_02', alt: 300, familia: { nome: 'Doran', gente: [['viajante', 'pai'], ['crianca', 'filho']] } },
          { nome: 'Casa da Parteira Lúcia', fachada: 'casa_enxaimel_01', alt: 295, familia: { nome: 'da Parteira', gente: [['curandeira', 'avo_f'], ['aguadeira', 'mae']] } },
        ] },
      { nome: 'Praça do Junco', tema: 'dusk', tiles: 'cidade_praca', bg: 'valfendra_dia', tilesCasa: 'taverna', interior: INT.boa, lareira: 18, largCasa: 36, escuroCasa: 0.2, largPraca: 26,
        placa: 'VILA DO JUNCO — Praça. Mercadores de couro de barco e de cristal. Aqui a vila é rica.', gente: ['mascate', 'mercadora', 'artesao', 'curandeira', 'crianca', 'viajante', 'mercadora', 'guarda'],
        praca: [{ dx: -11, peca: 'mobilia_vaso_01', h: 40 }, { dx: -8, peca: 'tenda_banca_02', h: 190 }, { dx: -3, peca: 'mobilia_banco_02', h: 40 }, { dx: 0, peca: 'mobilia_estatua_03', h: 150 }, { dx: 3, peca: 'mobilia_banco_02', h: 40, face: -1 }, { dx: 8, peca: 'tenda_banca_03', h: 190 }, { dx: 12, peca: 'mobilia_vaso_01', h: 40 }],
        casas: [
          { nome: 'Casa dos Varela', fachada: 'casa_enxaimel_04', alt: 330, npc: 'w_varela', extra: [ponto('w_cronica', 6, 'Ler o livro da família', { linhas: ['Um livro grosso, encadernado em couro de barco.'], faz: { doc: 'cronica_junco' } })], familia: { nome: 'Varela', gente: [['mercadora', 'mae'], ['crianca', 'filha'], ['velho', 'avo']] } },
          { nome: 'Casa dos Moura', fachada: 'casa_enxaimel_06', alt: 340, npc: 'w_moura', familia: { nome: 'Moura', gente: [['aguadeira', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa dos Brandão', fachada: 'casa_enxaimel_03', alt: 330, npc: 'w_brandao', extra: [ponto('w_carta_avo', 6, 'Examinar a caixa de lata no canto', { se: { missao: 'W12', estado: 'feita' }, linhas: ['Uma carta dobrada muitas vezes, guardada no fundo de uma caixa de lata.'], faz: [{ doc: 'carta_avo_brandao' }, { flag: 'ovo_caixa' }] })], familia: { nome: 'Brandão', gente: [['mercadora', 'mae'], ['crianca', 'filho'], ['velho', 'avo']] } },
          { nome: 'Casa dos Faro, cristaleiros', fachada: 'casa_enxaimel_05', alt: 335, familia: { nome: 'Faro', gente: [['artesao', 'pai'], ['mercadora', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa do Oficial Dario', fachada: 'casa_pedra_02', alt: 340, familia: { nome: 'Dario', gente: [['guarda', 'pai'], ['mercadora', 'mae']] } },
          { nome: 'Casa das Irmãs Valença', fachada: 'casa_enxaimel_07', alt: 335, familia: { nome: 'Valença', gente: [['mercadora', 'mae'], ['crianca', 'filha']] } },
        ] },
      { nome: 'Alto do Junco', tema: 'dusk', tiles: 'cidade_alta', bg: 'valfendra_dia', tilesCasa: 'mansao', interior: INT.rica, lareira: 22, largCasa: 44, escuroCasa: 0.14, largPraca: 24,
        placa: 'VILA DO JUNCO — Alto do Junco. As famílias que mandam no comércio do cristal. Até a lama aqui é mais limpa.', gente: ['mercadora', 'mascate', 'velho', 'curandeira', 'guarda', 'mercadora', 'guarda'],
        praca: [{ dx: -9, peca: 'mobilia_vaso_02', h: 50 }, { dx: -6, peca: 'mobilia_banco_03', h: 40 }, { dx: 0, peca: 'mobilia_estatua_06', h: 140 },
          { dx: 0, ponto: ponto('w_estatua_fozag', 0, 'Ler a placa da estátua', { linhas: ['AO CLÃ FOZAG, ESCUDO DO REINO.', 'Quando a horda de Goraka, o demônio Sicário, devorou o Clã Minaga no Sul, foram os Fozag que marcharam e limparam a terra.', 'A Vila do Junco dorme em paz por eles. — Doada pelas famílias do Alto.', 'Embaixo, riscado à faca por alguém, bem pequeno: "limparam o quê?"'] }) },
          { dx: 6, peca: 'mobilia_banco_03', h: 40, face: -1 }, { dx: 9, peca: 'mobilia_vaso_02', h: 50 }],
        casas: [
          { nome: 'Solar dos Salgueiro', fachada: 'mansao_enxaimel_01', alt: 380, npc: 'w_salgueiro', familia: { nome: 'Salgueiro', gente: [['mercadora', 'mae'], ['crianca', 'filha'], ['crianca', 'filho']] } },
          { nome: 'Mansão Teixo', fachada: 'mansao_gotica_02', alt: 400, npc: 'w_teixo', familia: { nome: 'Teixo', gente: [['velho', 'avo'], ['mercadora', 'mae']] } },
          { nome: 'Mansão dos Arantes', fachada: 'mansao_gotica_03', alt: 390, familia: { nome: 'Arantes', gente: [['mascate', 'pai'], ['mercadora', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Estufa dos Lírios', fachada: 'mansao_estufa_01', alt: 380, familia: { nome: 'dos Lírios', gente: [['curandeira', 'avo_f'], ['crianca', 'filho']] } },
          { nome: 'Mansão Corvo', fachada: 'mansao_gotica_01', alt: 380, familia: { nome: 'Corvo', gente: [['mascate', 'pai'], ['mercadora', 'mae'], ['crianca', 'filho']] } },
        ] },
    ] },
  });

  // ================== ROTA DO LESTE ==================
  rota({
    lado: 'leste', titulo: 'Área de Caça do Leste', cen: 67, nivel0: 15, passo: 130, portal: 'fachada_portal_05',
    entrada: { sala: 'est_d', pref: 70, label: 'Rota de Caça do Leste (andares 1 a 4 e o Povoado da Escarpa)', fachada: 'fachada_portal_05' },
    andares: [
      { nome: 'Andar 1 — Ruínas do Leste', tema: 'dusk', tiles: 'ruinas', bg: 'deserto_ruinas', audio: 'ruinas', wind: 0.2, mats: ['po_ruina', 'lasca_selo'],
        placa: 'ÁREA DE CAÇA DO LESTE — Andar 1. Nível 15. Ruínas sem nome, pedras com runas apagadas.',
        mobs: [['tc4_ceifador', 'Ceifador das Ruínas', 'comum'], ['tc4_gargula', 'Gárgula da Pedra Velha', 'comum'], ['tc4_descarnado', 'Descarnado do Leste', 'resistente'], ['tc4_rastejador', 'Rastejador de Runa', 'especial'], ['tc4_elite', 'Sentinela das Ruínas', 'elite']] },
      { nome: 'Andar 2 — Penhascos dos Ninhos', tema: 'dusk', tiles: 'rochas', bg: 'fortaleza_penhascos', audio: 'fortaleza', wind: 0.65, mats: ['pena_escarpa', 'garra_paredao'],
        placa: 'ÁREA DE CAÇA DO LESTE — Andar 2. Nível 17. Vento forte. Os ninhos são das feras; as cordas, do povoado.',
        mobs: [['tc5_gargula', 'Gárgula dos Ninhos', 'comum'], ['tc5_besta', 'Besta do Penhasco', 'comum'], ['tc5_rastejador', 'Escalador do Paredão', 'resistente'], ['tc5_dama', 'Dama dos Ninhos', 'especial'], ['tc5_elite', 'Rainha dos Ninhos', 'elite']],
        extra: [{ type: 'tc_rajada', tx: 60, w: 12 }] },
      { nome: 'Andar 3 — Subsolo Queimado', tema: 'interior', tiles: 'subsolo', bg: 'subsolo', audio: 'laboratorio', dark: 0.36, mats: ['cinza_viva', 'nucleo_rachado'],
        placa: 'ÁREA DE CAÇA DO LESTE — Andar 3. Nível 19. Restos de um laboratório que ninguém reclama.',
        mobs: [['tc6_mutante', 'Mutante do Subsolo', 'comum'], ['tc6_rastejador', 'Rastejador de Cinza', 'comum'], ['tc6_construto', 'Construto Rachado', 'resistente'], ['tc6_gestante', 'Gestante Queimada', 'especial'], ['tc6_elite', 'Aberração do Subsolo', 'elite']],
        extra: [porta('re_fenda_espelho', 58, 're_espelho', 'de_subsolo', 'Fenda estreita na rocha', { fachada: 'muralha_portao_03', alt: 190, se: { flag: 'espelho_aberto' },
          texto: 'Uma fenda escura, fria como poço. Lá dentro algo devolve um brilho que não vem de lugar nenhum. Sem saber enxergar lá dentro, é melhor não entrar.' })] },
      { nome: 'Andar 4 — Masmorra das Correntes', tema: 'interior', tiles: 'masmorra', bg: 'masmorra_arcos', audio: 'interiores', dark: 0.42, mats: ['corrente_velha', 'chifre_topo'],
        placa: 'ÁREA DE CAÇA DO LESTE — Andar 4. Nível 21. Correntes nas paredes. O que estava preso saiu.',
        mobs: [['tc7_aranha', 'Aranha das Correntes', 'comum'], ['tc7_ceifador', 'Ceifador da Masmorra', 'comum'], ['tc7_descarnado', 'Preso Sem Rosto', 'resistente'], ['tc7_dama', 'Dama das Grades', 'especial'], ['tc7_elite', 'Carcereiro Antigo', 'elite']],
        chefe: ['tc7_elite', 'A Fera do Topo', 'chifre_topo'] },
    ],
    vila: { nome: 'Povoado da Escarpa', centro: { nome: 'Feira Alta da Escarpa', apos: 2, tema: 'dusk', tiles: 'cidade', bg: 'valfendra_noite', placa: 'POVOADO DA ESCARPA — Feira Alta. Lã, queijo, gancho e notícia: tudo se vende aqui.',
      gente: ['mascate', 'mercadora', 'carregador', 'viajante', 'guarda', 'crianca', 'mercadora'],
      itens: [
        { tipo: 'loja', nome: 'Forno da Viúva Tânia', fachada: 'casa_enxaimel_05', alt: 320, tiles: 'loja', loja: 're_padaria', dono: 're_padeiro',
          moveis: [['mobilia_sacos_01', 6, 40], ['mobilia_barris_01', 9, 50], ['mobilia_balcao_01', 15, 60], ['mobilia_prateleira_01', 21, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_carnes_02', h: 140, loja: 're_acougue', dono: 're_acougueiro' },
        { tipo: 'loja', nome: 'Botica da Mãe Inácia', fachada: 'casa_pedra_01', alt: 320, tiles: 'casa_cura', loja: 're_botica', dono: 're_boticario',
          moveis: [['mobilia_vaso_05', 6, 50], ['mobilia_estante_02', 10, 120], ['mobilia_balcao_03', 15, 60], ['mobilia_prateleira_03', 21, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_01', h: 180, loja: 're_feira', dono: 're_feirante' },
        { tipo: 'praca', larg: 22, coisas: [{ dx: -8, peca: 'mobilia_vaso_03', h: 44 }, { dx: -4, peca: 'mobilia_banco_03', h: 40 }, { dx: 0, peca: 'mobilia_estatua_07', h: 150 }, { dx: 4, peca: 'mobilia_banco_03', h: 40, face: -1 }, { dx: 8, peca: 'mobilia_vaso_03', h: 44 }] },
        { tipo: 'banca', peca: 'tenda_banca_03', h: 185, loja: 're_utilidades', dono: 're_mascate' },
        { tipo: 'loja', nome: 'Armaria do Paredão', fachada: 'casa_enxaimel_08', alt: 330, tiles: 'ferraria', loja: 're_armaria', dono: 're_armeiro',
          moveis: [['mobilia_cabide_armas_01', 6, 120], ['mobilia_armadura_01', 10, 120], ['mobilia_bigorna_01', 14, 46], ['mobilia_balcao_03', 17, 60], ['mobilia_cabide_armas_03', 22, 110]] },
        { tipo: 'banca', peca: 'tenda_banca_02', h: 185, loja: 're_banca2', dono: 're_feirante2' },
        { tipo: 'loja', nome: 'Taverna da Corda Bamba', fachada: 'casa_enxaimel_07', alt: 340, tiles: 'taverna', loja: 're_taverna', dono: 're_taverneiro', taverna: true, largInt: 40, donoTx: 33,
          moveis: [['mobilia_lareira_01', 7, 140], ['mobilia_mesa_02', 12, 50], ['mobilia_cadeira_02', 10, 56], ['mobilia_mesa_03', 19, 50], ['mobilia_mesa_02', 26, 50], ['mobilia_barril_01', 30, 60], ['mobilia_balcao_01', 34, 60], ['mobilia_barris_01', 37, 50]] },
      ] }, andares: [
      { nome: 'Beira da Escarpa', tema: 'dusk', tiles: 'rochas', bg: 'fortaleza_penhascos', tilesCasa: 'loja', interior: INT.pobre, largCasa: 28, escuroCasa: 0.3,
        placa: 'POVOADO DA ESCARPA — Beira. Pastores de fera e cordoeiros. Daqui se vê a Fenda inteira.', gente: ['carregador', 'aguadeira', 'crianca', 'viajante', 'lavrador', 'crianca', 'velho'],
        praca: [{ dx: -7, peca: 'torre_poco_01', h: 150 }, { dx: -7, agua: 'Cisterna de chuva' }, { dx: -2, peca: 'mobilia_sacos_01', h: 40 }, { dx: 1, fogo: 1 }, { dx: 6, peca: 'tenda_banca_04', h: 170 }, { dx: 10, peca: 'mobilia_barris_02', h: 52 }],
        casas: [
          { nome: 'Casa do Pastor', fachada: 'casa_cabana_01', alt: 250, npc: 'e_halim', familia: { nome: 'do Pastor', gente: [['aguadeira', 'mae'], ['crianca', 'filho'], ['crianca', 'filha']] } },
          { nome: 'Casa da Viúva Dália', fachada: 'casa_madeira_01', alt: 260, npc: 'e_dalia', familia: { nome: 'da Viúva', gente: [['crianca', 'filho']] } },
          { nome: 'Casa do Cordoeiro', fachada: 'casa_cabana_02', alt: 250, npc: 'e_cordoeiro', familia: { nome: 'do Cordoeiro', gente: [['crianca', 'filha']] } },
          { nome: 'Casa dos Tosquiadores', fachada: 'casa_cabana_01', alt: 240, familia: { nome: 'Tosquiador', gente: [['lavrador', 'pai'], ['aguadeira', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa da Velha Hanna', fachada: 'casa_madeira_01', alt: 250, familia: { nome: 'Hanna', gente: [['velho', 'avo_f'], ['crianca', 'filha']] } },
          { nome: 'Casa do Vigia Tomé', fachada: 'casa_cabana_02', alt: 240, familia: { nome: 'Tomé', gente: [['guarda', 'pai']] } },
        ] },
      { nome: 'Rua das Cordas', tema: 'dusk', tiles: 'fortaleza', bg: 'acampamento_militar', tilesCasa: 'residencia', interior: INT.simples, lareira: 16,
        placa: 'POVOADO DA ESCARPA — Rua das Cordas. Corda, gancho e lã. Tudo que sobe e desce passa por aqui.', gente: ['artesao', 'mascate', 'aguadeira', 'crianca', 'velho', 'carregador', 'crianca'],
        praca: [{ dx: -5, peca: 'mobilia_banco_01', h: 36 }, { dx: -1, fogo: 1 }, { dx: 5, peca: 'tenda_banca_armas_01', h: 150 }, { dx: 10, peca: 'tenda_banca_carnes_02', h: 130 }],
        casas: [
          { nome: 'Casa de Faris', fachada: 'casa_pedra_01', alt: 300, npc: 'e_faris', extra: [ponto('e_diario_vigia', 6, 'Ler o caderno na estante', { linhas: ['Um caderno de capa de couro, copiado à mão muitas vezes.'], faz: { doc: 'diario_vigia' } })], familia: { nome: 'de Faris', gente: [['aguadeira', 'mae']] } },
          { nome: 'Casa dos Brasa', fachada: 'casa_enxaimel_05', alt: 310, npc: 'e_breno', extra: [movel('mobilia_cabide_armas_03', 22, { h: 110 })], familia: { nome: 'Brasa', gente: [['carregador', 'pai'], ['aguadeira', 'mae']] } },
          { nome: 'Casa da Ferreira Nádia', fachada: 'casa_pedra_02', alt: 300, npc: 'e_nadia', extra: [movel('mobilia_bigorna_02', 22, { h: 46 })], familia: { nome: 'da Ferreira', gente: [['crianca', 'filho']] } },
          { nome: 'Casa dos Pardal, gancheiros', fachada: 'casa_enxaimel_03', alt: 295, familia: { nome: 'Pardal', gente: [['artesao', 'pai'], ['crianca', 'filho'], ['crianca', 'filha']] } },
          { nome: 'Casa da Tintureira Sela', fachada: 'casa_madeira_02', alt: 300, familia: { nome: 'da Tintureira', gente: [['aguadeira', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Casa do Mineiro Bruno', fachada: 'casa_enxaimel_01', alt: 300, familia: { nome: 'Bruno', gente: [['carregador', 'pai'], ['aguadeira', 'mae']] } },
        ] },
      { nome: 'Largo dos Pastores', tema: 'dusk', tiles: 'cidade', bg: 'valfendra_noite', tilesCasa: 'taverna', interior: INT.boa, lareira: 18, largCasa: 36, escuroCasa: 0.2, largPraca: 26,
        placa: 'POVOADO DA ESCARPA — Largo. As famílias donas dos rebanhos e das minas de cinza.', gente: ['mercadora', 'mascate', 'curandeira', 'crianca', 'artesao', 'mercadora', 'guarda'],
        praca: [{ dx: -11, peca: 'mobilia_vaso_03', h: 40 }, { dx: -8, peca: 'tenda_banca_03', h: 190 }, { dx: -3, peca: 'mobilia_banco_02', h: 40 }, { dx: 0, peca: 'mobilia_estatua_02', h: 150 }, { dx: 3, peca: 'mobilia_banco_02', h: 40, face: -1 }, { dx: 8, peca: 'tenda_banca_02', h: 190 }, { dx: 12, peca: 'mobilia_vaso_03', h: 40 }],
        casas: [
          { nome: 'Casa dos Ventania', fachada: 'casa_enxaimel_07', alt: 340, npc: 'e_ventania', familia: { nome: 'Ventania', gente: [['mercadora', 'mae'], ['crianca', 'filho'], ['velho', 'avo']] } },
          { nome: 'Casa dos Rocha', fachada: 'casa_enxaimel_08', alt: 340, npc: 'e_rocha', familia: { nome: 'Rocha', gente: [['aguadeira', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Casa dos Aldren', fachada: 'casa_enxaimel_02', alt: 335, npc: 'e_aldren', extra: [ponto('e_decreto', 6, 'Ler o quadro na parede', { linhas: ['Um pergaminho emoldurado, com o selo dourado da Casa Vanires. Cópia, mas cópia cara.'], faz: { doc: 'decreto_okoda' } })], familia: { nome: 'Aldren', gente: [['mercadora', 'mae'], ['crianca', 'filha'], ['crianca', 'filho']] } },
          { nome: 'Casa dos Lã-Fina', fachada: 'casa_enxaimel_04', alt: 335, familia: { nome: 'Lã-Fina', gente: [['mascate', 'pai'], ['mercadora', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Casa do Juiz Otaviano', fachada: 'casa_pedra_01', alt: 330, familia: { nome: 'Otaviano', gente: [['viajante', 'pai'], ['velho', 'avo']] } },
          { nome: 'Casa da Professora Isolda', fachada: 'casa_enxaimel_06', alt: 335, familia: { nome: 'Isolda', gente: [['mercadora', 'mae'], ['crianca', 'filho']] } },
        ] },
      { nome: 'Mirante dos Guardiões', tema: 'dusk', tiles: 'cidade_alta', bg: 'catedral_exterior', tilesCasa: 'mansao', interior: INT.rica, lareira: 22, largCasa: 44, escuroCasa: 0.14, largPraca: 24,
        placa: 'POVOADO DA ESCARPA — Mirante. As casas antigas dos Guardiões do Véu. Hoje, as mais ricas da Escarpa.', gente: ['mercadora', 'velho', 'guarda', 'curandeira', 'mascate', 'guarda'],
        praca: [{ dx: -9, peca: 'mobilia_vaso_04', h: 50 }, { dx: -6, peca: 'mobilia_banco_04', h: 40 }, { dx: 0, peca: 'mobilia_estatua_05', h: 140 },
          { dx: 0, ponto: ponto('e_estatua_fozag', 0, 'Ler a placa da estátua', { linhas: ['AO GENERAL LUDO FOZAG E À SUA CASA.', 'Pela vontade do Rei Okoda Vanires, os Fozag guardam o Sul desde que o Clã Minaga caiu.', 'Os Guardiões do Véu vigiam o céu. Os Fozag vigiam a terra. — O Povoado da Escarpa, agradecido.'] }) },
          { dx: 6, peca: 'mobilia_banco_04', h: 40, face: -1 }, { dx: 9, peca: 'mobilia_vaso_04', h: 50 }],
        casas: [
          { nome: 'Solar dos Corda-Velha', fachada: 'mansao_torre_01', alt: 400, npc: 'e_cordavelha', familia: { nome: 'Corda-Velha', gente: [['mercadora', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Mansão do Mirante', fachada: 'mansao_gotica_04', alt: 410, npc: 'e_mirante', familia: { nome: 'do Mirante', gente: [['velho', 'avo'], ['mercadora', 'mae'], ['crianca', 'filha']] } },
          { nome: 'Mansão Altamira', fachada: 'mansao_gotica_05', alt: 400, familia: { nome: 'Altamira', gente: [['mascate', 'pai'], ['mercadora', 'mae'], ['crianca', 'filho']] } },
          { nome: 'Casa-Torre dos Vigias Antigos', fachada: 'mansao_gotica_03', alt: 390, familia: { nome: 'dos Vigias', gente: [['velho', 'avo'], ['crianca', 'filha']] } },
          { nome: 'Mansão Escarlate', fachada: 'mansao_enxaimel_01', alt: 385, familia: { nome: 'Escarlate', gente: [['mercadora', 'mae'], ['crianca', 'filha']] } },
        ] },
    ] },
  });

  // ================== lugares secretos ==================
  const cl = R.rw_laminas = sala('rw_laminas', 'Cemitério das Lâminas', 66, 64, 'dusk', 'ruinas', { bg: 'deserto_ruinas', audio: 'ruinas', wind: 0.25, dark: 0.22, nevoa: '80,80,90', segredo: true });
  cl.spawns = { de_caverna: { tx: 3, ty: 10, face: 1 } };
  R.rw_a4.spawns.de_laminas = { tx: 56, ty: 10, face: -1 };
  cl.entities.push(saida(0, 'rw_a4', 'de_laminas', 'Voltar às Cavernas do Cristal'),
    ...[14, 19, 23, 28, 33, 37, 42, 47, 51].map((tx, i) => ({ type: 'lamina_cravada', id: 'lc_' + i, tx, ty: 10, arma: ['espada_01', 'katana_02', 'lanca_03', 'espada_04', 'machado_02', 'katana_05', 'adaga_03', 'espada_06', 'lanca_07'][i] })),
    { type: 'enemy', id: 'cl_guardiao', kind: 'rw_a4_m4', tx: 40, ty: 10 },
    ponto('altar_laminas', 56, 'Ler a pedra do meio', { uma: true, linhas: ['Uma pedra mais alta que as outras, coberta de nomes. Aos pés dela, uma lâmina sem nome, limpa, como se esperasse alguém.', 'Zero lembra do que Orvan disse: toda arma forjada deve ter um nome.'],
      faz: [{ da: 'katana_jade_antiga' }, { doc: 'nomes_laminas' }, { obj: ['W06', 'cemiterio'] }, { xp: 600 }] }));
  const es = R.re_espelho = sala('re_espelho', 'Gruta do Espelho', 67, 48, 'interior', 'caverna', { bg: 'cavernas_profundas', audio: 'cavernas', dark: 0.5, segredo: true });
  es.spawns = { de_subsolo: { tx: 3, ty: 10, face: 1 } };
  R.re_a3.spawns.de_espelho = { tx: 58, ty: 10, face: -1 };
  es.entities.push(saida(0, 're_a3', 'de_espelho', 'Voltar ao Subsolo Queimado'), { type: 'enemy', id: 'es_guardiao', kind: 're_a3_m4', tx: 22, ty: 10 },
    ponto('espelho_onsep', 38, 'Olhar o espelho', { uma: true, linhas: ['Um espelho de pedra polida, maior que um homem, encravado na rocha. Não há reflexo de Zero. Há outra coisa.', 'Quando a imagem some, aos pés do espelho brilha uma lâmina de pomo dourado, deixada por alguém que também olhou.'],
      faz: [{ da: 'espada_do_pomo_dourado' }, { doc: 'espelho_escarpa' }, { obj: ['E04', 'espelho'] }, { xp: 1200 }] }));

  // ================== easter eggs (pedido do autor, 13/11) ==================
  // A verdade sobre a queda dos Minaga (o pacto dos Fozag com Goraka, o demônio Sicário) NUNCA é dita. São alfinetadas
  // para quem conhece a HQ ligar os pontos. As linhas só descrevem o que se vê: Zero não tira conclusão nenhuma
  // (ele só descobre aos 17). Cada achado conta no contador de segredos (src/rotas_caca.js).
  V.OVOS = [];
  const ovo = (sala, id, tx, label, linhas) => { V.OVOS.push(id); if (R[sala]) R[sala].entities.push(ponto(id, tx, label, { uma: true, linhas, faz: { flag: id } })); };
  ovo('rw_a2', 'ovo_tigre', 100, 'Examinar o tronco entalhado', ['Num tronco morto, um tigre entalhado e pintado de dourado.', 'Alguém raspou a cabeça dele com cinzel, faz muito tempo. A tinta do resto ainda brilha um pouco.']);
  ovo('rw_a3', 'ovo_marca_canal', 70, 'Examinar os riscos na parede', ['Riscados na pedra do canal, com ponta de faca: um F dentro de um círculo e, logo abaixo, uma garra de três dedos.', 'Os dois riscos têm a mesma profundidade, o mesmo jeito de curvar. Foram feitos pela mesma mão.']);
  ovo('re_a1', 'ovo_sino', 66, 'Examinar o sino enterrado', ['Um sino de bronze rachado, meio enterrado na areia. Na borda, em letra antiga: QUARTEL SAGRADO.', 'O badalo não caiu. Foi arrancado: a argola está torta para fora.']);
  ovo('re_a3', 'ovo_frasco', 100, 'Examinar o frasco quebrado', ['Um frasco quebrado com um resto dourado seco no fundo.', 'No rótulo, em letra de escriba: "Lote T. Não diluir. Não vender abaixo do preço da casa."']);
  ovo('re_a4', 'ovo_argola', 66, 'Examinar a argola na parede', ['Uma argola de ferro presa na parede da cela, com um brasão gasto na chapa. O mesmo brasão das bandeiras da Guarda do Sul.', 'A argola é estreita. Foi feita para um pulso fino.']);
  ovo('re_v2', 'ovo_cantiga', R.re_v2 ? R.re_v2.praca - 9 : 38, 'Ler o giz no muro', ['Riscado a giz por mão de criança, no muro baixo:', '"Um, dois, a horda vem. Três, quatro, não mordeu ninguém. Cinco, seis, de quem é o cão?"']);
  ovo('rw_v4_c2', 'ovo_retrato', 14, 'Olhar o quadro antigo', ['Um quadro antigo de um baile no Quartel Sagrado. Todos com os olhos pintados em dourado.', 'Num canto, um rosto foi recortado da tela com cuidado, sem rasgar o resto.']);
  ovo('re_v4_c2', 'ovo_mapa', 14, 'Olhar o mapa emoldurado', ['Um mapa antigo do Sul. As ruínas Minaga estão marcadas com um X vermelho.', 'Ao lado do X, a data da marca. Dois dias antes da data que todos dizem que a horda chegou.']);
  V.OVOS.push('ovo_caixa');

  // ================== NPCs das missões (cores originais) ==================
  const npc = (id, spr, name, h) => { const d = { spr, name, h: h || 98 }; V.NPCS_EXTRA = V.NPCS_EXTRA || {}; V.NPCS_EXTRA[id] = d; if (V.NPCS) V.NPCS[id] = d; };
  npc('w_tobias', 'fazendeiro', 'Tobias, o barqueiro', 100); npc('w_selma', 'mercadora_pocoes', 'Avó Selma', 92); npc('w_saul', 'jovem_aldeao', 'Saul');
  npc('w_iara', 'mulher_jarra', 'Iara, a curandeira', 94); npc('w_orvan', 'ferramenteiro', 'Orvan, ferreiro aposentado', 100); npc('w_cardo', 'carroceiro', 'Mestre Cardo, carpinteiro de barcos', 96);
  npc('w_varela', 'senhor_aldeia', 'Senhor Varela', 100); npc('w_moura', 'mulher_jarra', 'Dona Moura', 94); npc('w_salgueiro', 'mercador_armas', 'Lorde Salgueiro', 104); npc('w_teixo', 'herbalista', 'Velho Teixo', 96);
  npc('rw_padeiro', 'mulher_jarra', 'Dona Olívia, padeira', 94); npc('rw_acougueiro', 'fazendeiro', 'Gaspar, açougueiro', 100); npc('rw_boticario', 'herbalista', 'Cássio, boticário', 96);
  npc('rw_feirante', 'carroceiro', 'Seu Dito, feirante', 96); npc('rw_mascate', 'mercadora_pocoes', 'Dona Zuleica', 92); npc('rw_armeiro', 'mercador_armas', 'Mestre Ulisses, armeiro', 102);
  npc('rw_feirante2', 'mulher_jarra', 'Marisa, peixeira', 94); npc('rw_taverneiro', 'senhor_aldeia', 'Fausto, do Barco Torto', 100);
  npc('re_padeiro', 'mercadora_pocoes', 'Viúva Tânia, forneira', 92); npc('re_acougueiro', 'ferramenteiro', 'Baltazar, açougueiro', 100); npc('re_boticario', 'herbalista', 'Mãe Inácia, boticária', 94);
  npc('re_feirante', 'mulher_jarra', 'Dona Fia, queijeira', 94); npc('re_mascate', 'jovem_aldeao', 'Quim, das cordas', 98); npc('re_armeiro', 'mercador_armas', 'Mestra Odete, armeira', 100);
  npc('re_feirante2', 'carroceiro', 'Seu Abel, lã e couro', 96); npc('re_taverneiro', 'senhor_aldeia', 'Josué, da Corda Bamba', 100); npc('w_brandao', 'mulher_jarra', 'Dona Brandão', 94);
  npc('e_halim', 'carroceiro', 'Halim, pastor de feras', 96); npc('e_dalia', 'mercadora_pocoes', 'Viúva Dália', 92); npc('e_cordoeiro', 'ferramenteiro', 'Ulric, o cordoeiro');
  npc('e_faris', 'herbalista', 'Faris, o cego', 94); npc('e_breno', 'mercador_armas', 'Mestre Breno Brasa', 102); npc('e_nadia', 'mulher_jarra', 'Nádia, a ferreira', 96);
  npc('e_ventania', 'senhor_aldeia', 'Senhor Ventania', 100); npc('e_rocha', 'mulher_jarra', 'Dona Rocha', 94); npc('e_cordavelha', 'mercador_armas', 'Lady Corda-Velha', 102); npc('e_mirante', 'herbalista', 'O Ancião do Mirante', 96); npc('e_aldren', 'senhor_aldeia', 'Mestre Aldren, escrivão do povoado', 100);

  // ================== centros comerciais: lojas, horários e lojistas ==================
  V.LOJAS = V.LOJAS || {}; V.HORARIOS = V.HORARIOS || {};
  const vd = (id, preco, est) => ({ id, preco, estoque: est });
  const ARM_O = ['wakizashi_lunar', 'katar_azul_abismo', 'wakizashi_da_fita_rubra', 'katar_de_obsidiana', 'katana_de_brasas', 'wakizashi_espinho_de_sangue', 'lamina_de_dentes_de_prata', 'machado_da_gaiola', 'lanca_de_espinhos', 'arco_de_espinhos_mortos', 'katar_de_cristal_gelido'];
  const ARM_L = ['katar_aurora', 'garra_do_abismo_rubro', 'cutelo_do_ossario', 'arco_das_correntes', 'katar_da_gargula_rubra', 'lanca_da_chama_violeta', 'wakizashi_da_coroa_sangrenta', 'arco_serpente_dourada', 'arco_do_eclipse'];
  Object.assign(V.LOJAS, {
    rw_padaria: { nome: 'Padaria da Dona Olívia', vende: [vd('pao', 3, 8), vd('pao_fresco', 6, 6), vd('frutas_secas', 4, 5), vd('nozes', 4, 5), vd('agua', 2, 10)], compra: ['food'], repoeHoras: 24 },
    rw_acougue: { nome: 'Açougue do Gaspar', vende: [vd('carne', 5, 8), vd('carne_assada', 9, 5), vd('po_osso', 12, 4)], compra: ['food'], repoeHoras: 24 },
    rw_botica: { nome: 'Botica do Cássio', vende: [vd('balsamo', 24, 4), vd('elixir_folego', 40, 3), vd('raiz_amarga', 6, 8), vd('trapo', 3, 10)], compra: ['material'], repoeHoras: 24 },
    rw_feira: { nome: 'Banca do Seu Dito', vende: [vd('frutas_secas', 4, 6), vd('raiz_assada', 5, 6), vd('nozes', 4, 6), vd('agua', 2, 10)], compra: ['food', 'material'], repoeHoras: 24 },
    rw_utilidades: { nome: 'Utilidades da Dona Zuleica', vende: [vd('lanterna', 30, 3), vd('sal_pedra', 5, 6), vd('trapo', 3, 8)], compra: true, repoeHoras: 24 },
    rw_armaria: { nome: 'Armaria Lâmina do Junco', vende: ARM_O.map((id) => ({ id, estoque: 1 })), compra: true, repoeHoras: 72 },
    rw_banca2: { nome: 'Peixaria da Marisa', vende: [vd('peixe_defumado', 6, 8), vd('sal_pedra', 5, 6), vd('agua', 2, 8)], compra: ['food'], repoeHoras: 24 },
    rw_taverna: { nome: 'Taverna do Barco Torto', vende: [vd('carne_assada', 8, 6), vd('peixe_defumado', 6, 5), vd('pao', 3, 6), vd('agua', 2, 10)], compra: ['food'], repoeHoras: 12 },
    re_padaria: { nome: 'Forno da Viúva Tânia', vende: [vd('pao', 4, 8), vd('pao_fresco', 7, 6), vd('nozes', 5, 5), vd('agua', 2, 10)], compra: ['food'], repoeHoras: 24 },
    re_acougue: { nome: 'Açougue do Baltazar', vende: [vd('carne', 6, 8), vd('carne_assada', 10, 5), vd('po_osso', 14, 4)], compra: ['food'], repoeHoras: 24 },
    re_botica: { nome: 'Botica da Mãe Inácia', vende: [vd('balsamo', 28, 4), vd('elixir_folego', 46, 3), vd('raiz_amarga', 7, 8), vd('trapo', 4, 10)], compra: ['material'], repoeHoras: 24 },
    re_feira: { nome: 'Banca de Queijos da Dona Fia', vende: [vd('frutas_secas', 5, 6), vd('raiz_assada', 6, 6), vd('pao', 4, 6), vd('agua', 2, 10)], compra: ['food', 'material'], repoeHoras: 24 },
    re_utilidades: { nome: 'Cordas e Coisas do Quim', vende: [vd('lanterna', 34, 3), vd('sal_pedra', 6, 6), vd('trapo', 4, 8)], compra: true, repoeHoras: 24 },
    re_armaria: { nome: 'Armaria do Paredão', vende: ARM_L.map((id) => ({ id, estoque: 1 })), compra: true, repoeHoras: 72 },
    re_banca2: { nome: 'Lã e Couro do Seu Abel', vende: [vd('sal_pedra', 6, 6), vd('peixe_defumado', 8, 4), vd('agua', 2, 8)], compra: ['food', 'material'], repoeHoras: 24 },
    re_taverna: { nome: 'Taverna da Corda Bamba', vende: [vd('carne_assada', 10, 6), vd('pao', 4, 6), vd('agua', 2, 10)], compra: ['food'], repoeHoras: 12 },
  });
  const hr = (id, nome, abre, fecha, quem, fechado, extra) => { V.HORARIOS[id] = Object.assign({ nome, abre, fecha, quem, textoFechado: fechado }, extra || {}); };
  hr('rw_padaria', 'A padaria', 5, 18, 'Dona Olívia', 'A padaria fechou. Ainda sai cheiro de pão pelas frestas.');
  hr('rw_acougue', 'O açougue', 5, 16, 'Gaspar', 'Os ganchos do açougue estão vazios. Gaspar foi para casa.');
  hr('rw_botica', 'A botica', 8, 19, 'Cássio', 'A botica está fechada. Na porta: "Febre forte, procurar a Iara, Rua dos Barqueiros."');
  hr('rw_feira', 'A banca', 6, 18, 'Seu Dito', 'A banca está coberta com lona.');
  hr('rw_utilidades', 'A banca', 7, 19, 'Dona Zuleica', 'A banca de utilidades está fechada.');
  hr('rw_armaria', 'A armaria', 8, 18, 'Mestre Ulisses', 'A armaria fechou. Atrás da grade, as lâminas dormem.');
  hr('rw_banca2', 'A peixaria', 5, 14, 'Marisa', 'A peixaria fechou. Só o cheiro ficou.');
  hr('rw_taverna', 'A taverna', 0, 0, 'Fausto', 'A taverna está fechada. Cadeiras viradas em cima das mesas.', { turnos: [[11, 24], [0, 2]] });
  hr('re_padaria', 'O forno', 5, 17, 'Viúva Tânia', 'O forno apagou. Volta de madrugada.');
  hr('re_acougue', 'O açougue', 5, 15, 'Baltazar', 'O açougue fechou. O cutelo está pendurado na parede.');
  hr('re_botica', 'A botica', 8, 19, 'Mãe Inácia', 'A botica está fechada. Bata só se for caso de vida.');
  hr('re_feira', 'A banca', 6, 17, 'Dona Fia', 'A banca de queijos está coberta.');
  hr('re_utilidades', 'A banca', 7, 19, 'Quim', 'A banca de cordas está fechada.');
  hr('re_armaria', 'A armaria', 8, 18, 'Mestra Odete', 'A armaria fechou. A mestra foi para a forja de casa.');
  hr('re_banca2', 'A banca', 6, 17, 'Seu Abel', 'A banca de lã e couro está fechada.');
  hr('re_taverna', 'A taverna', 0, 0, 'Josué', 'A taverna está fechada. Lá dentro, alguém varre.', { turnos: [[11, 24], [0, 2]] });

  // ================== missões e falas ==================
  // q(): missão de entrega de materiais da rota, com conversa de história antes, pedido, andamento e fim
  const M = (id, titulo, desc, objetivos, recompensa) => ({ id, titulo, obrig: false, entre: [1, 999], desc, objetivos, recompensa });
  const o = (id, tipo, texto, extra) => Object.assign({ id, tipo, texto }, extra || {});
  const nomeMat = (m) => Object.keys(m).map((k) => m[k] + ' ' + MATS[k][0]).join(' e ');
  const q = (mid, npcId, titulo, historia, pedido, mats, premio, fim, depois) => {
    V.MISSOES[mid] = M(mid, titulo, 'Levar ' + nomeMat(mats) + ' para ' + V.NPCS_EXTRA[npcId].name + '.', [o('entrega', 'entregar', 'Entregar ' + nomeMat(mats))], premio);
    V.FALAS[npcId] = [
      { se: { missao: mid, estado: 'feita' }, linhas: L(...depois) },
      { se: { missao: mid, estado: 'ativa', mat: mats }, linhas: L(...fim), faz: [{ tiraMat: mats }, { obj: [mid, 'entrega'] }] },
      { se: { missao: mid, estado: 'ativa' }, linhas: L('Ainda espero ' + nomeMat(mats) + '. Só nos monstros da rota daqui.') },
      { uma: true, linhas: L(...historia) },
      { linhas: L(...pedido), faz: { inicia: mid } },
    ];
  };

  // ---- Oeste ----
  q('W01', 'w_tobias', 'As Redes do Barqueiro',
    ['Um caçador pequeno. Entra, a casa é pobre mas é seca.', 'Meu avô contava que, na Guerra do Milênio, o céu rachou em cima do charco. Desceu luz, gente de asas que ninguém sabia se era gente.', 'Ele chamava de Valquírias. Na frente delas vinha uma mulher feita de luz: Asmerya. Lutaram contra uma coisa que não morria, Nokarion, o Lorde das Trevas, e no fim não mataram: selaram.', 'Por isso a água daqui é escura, segundo ele. Eu acho que é lodo. Mas meu avô nunca mentiu sobre o resto.'],
    ['As feras das dunas rasgam minhas redes de couro. Couro bom vem do casco delas mesmas.', 'Me traz oito Cascos de Duna, do primeiro andar da rota, e eu te dou a lança do meu pai.'],
    { casco_duna: 8 }, [{ da: 'lamina_dente_de_serra' }, { ouro: 80 }, { xp: 300 }],
    ['Oito cascos! Com isso eu faço rede para o ano inteiro.', 'Toma. Meu pai trouxe essa lâmina da Guarda. Ele dizia que ela corta melhor que conversa.'],
    ['As redes estão inteiras. O charco ainda é dos bichos, mas um pouco menos.', 'Se um dia passar pela Escarpa, do outro lado do mundo, minha irmã mora lá. Dália.']);
  V.FALAS.w_tobias.unshift({ se: { item: 'carta_dalia' }, linhas: L('Uma carta... da Dália? Minha irmã. Faz nove anos que ela subiu a Escarpa com o marido.', 'Ela escreve que ele morreu. Que o menino está bem. Que pensa em mim quando chove.', 'Obrigado, garoto. Era do meu avô: dizia que sorte de barqueiro não se compra.'),
    faz: [{ toma: 'carta_dalia' }, { obj: ['E03', 'entregar'] }, { da: 'katar_do_morcego' }, { ouro: 120 }] });

  V.MISSOES.W02 = M('W02', 'A Canção das Lâminas', 'Ouvir os três versos da Avó Selma.', [o('v1', 'entregar', 'Primeiro verso'), o('v2', 'entregar', 'Segundo verso'), o('v3', 'entregar', 'Terceiro verso')], [{ xp: 300 }]);
  V.FALAS.w_selma = [
    { se: { missao: 'W02', estado: 'feita' }, linhas: L('Ainda está com o mapa? Orvan, na Rua dos Barqueiros, sabe ler o resto.') },
    { uma: true, linhas: L('Senta, menino. Velha não morde. Velha conta.', 'Minha avó ouviu da avó dela: "Onde a pedra é riscada, as lâminas dormem de pé."', 'Dizem que existe um campo escondido onde as espadas dos maiores guerreiros caídos ficam cravadas no chão. Quem encontra sai abençoado. Ou amaldiçoado.', 'Na capital chamam de Cemitério das Lâminas. Aqui, de "o lugar que não se fala".'),
      faz: [{ inicia: 'W02' }, { obj: ['W02', 'v1'] }, { emite: ['rumor', { id: 'lenda_cemiterio' }] }] },
    { uma: true, se: { missao: 'W02', estado: 'ativa' }, linhas: L('O segundo verso: "Quem leva nome, não volta sem ele."', 'Por isso os soldados de antigamente gravavam o nome na lâmina. Para a lâmina saber voltar.'), faz: { obj: ['W02', 'v2'] } },
    { uma: true, se: { missao: 'W02', estado: 'ativa' }, linhas: L('O último: "E quem chega sem nome, sai com um."', 'Toma. Esse couro estava com meu marido quando ele morreu nas cavernas, faz trinta anos. Ele achava que sabia o caminho.'), faz: [{ obj: ['W02', 'v3'] }, { da: 'mapa_laminas' }] },
    { linhas: L('As crianças daqui correm para o junco quando eu canto. Acham que a canção é sobre bichos. Deixa elas acharem.') },
  ];
  V.MISSOES.W03 = M('W03', 'O Pião de Osso', 'Achar o pião do Pipo no mato amassado da Floresta Seca (andar 2).', [o('piao', 'entregar', 'Devolver o pião a Saul')], [{ da: 'adaga_do_escaravelho' }, { xp: 250 }]);
  V.FALAS.w_saul = [
    { se: { item: 'piao_pipo' }, linhas: L('O pião do Pipo!', 'Ele foi atrás de uma menina no mato. Uma menina que pedia ajuda. Eu achei ele desmaiado, e não tinha menina nenhuma.', 'Toma, era do pai deles. E se um dia uma criança pedir ajuda nas ruínas... pensa duas vezes antes de seguir.'),
      faz: [{ toma: 'piao_pipo' }, { obj: ['W03', 'piao'] }, { emite: ['rumor', { id: 'lenda_crianca' }] }] },
    { se: { missao: 'W03', estado: 'ativa' }, linhas: L('No mato amassado da Floresta Seca. Um pião de osso.') },
    { se: { missao: 'W03', estado: 'nova' }, linhas: L('Eu cuido dos dois desde que os pais não voltaram da Escarpa. Pipo e Bia.', 'O Pipo perdeu o pião na Floresta Seca, no segundo andar da rota. Não deixa ele voltar lá. Se você passar, olha no mato amassado.'), faz: { inicia: 'W03' } },
    { linhas: L('Os pais deles eram cordoeiros na Escarpa, do outro lado do mundo. Subiram e não desceram.') },
  ];
  q('W04', 'w_iara', 'Febre do Arrabalde',
    ['A febre voltou. Começa nas crianças: tremem, suam, veem coisas.', 'Uma irmã do Véu Branco esteve aqui há anos. Ensinou que o remédio sai da seiva das criaturas da floresta.', 'Minha avó dizia que, depois da Guerra do Milênio, muita gente adoeceu de um jeito que nenhum remédio curava. Ela achava que era do céu rachado. Eu acho que era fome.'],
    ['Cinco Seivas Negras, da Floresta Seca. E dois Olhos Leitosos das galerias, para a febre forte.'],
    { seiva_negra: 5, olho_lodo: 2 }, [{ da: ['elixir_folego', 2] }, { da: ['balsamo', 3] }, { da: 'wakizashi_trepadeira' }, { xp: 450 }],
    ['Seiva e olho. Com isso as crianças dormem sem tremer hoje.', 'Tome os frascos. E essa lâmina curta: era do meu irmão, que caçava nas galerias. Ele ia querer que fosse de quem salvou o arrabalde.'],
    ['O arrabalde está dormindo. Melhor barulho que existe.']);
  V.MISSOES.W05 = M('W05', 'A Chave do Mestre', 'Levar o mapa de Selma e quatro Cristais da Toca para Orvan.', [o('chave', 'entregar', 'Receber a chave')], [{ xp: 400 }]);
  V.MISSOES.W06 = M('W06', 'Onde a Pedra é Riscada', 'Abrir a grade da pedra riscada nas Cavernas do Cristal (andar 4) e ler a pedra do meio.', [o('cemiterio', 'entregar', 'Ler a pedra do meio')], [{ xp: 300 }]);
  V.FALAS.w_orvan = [
    { se: { missao: 'W06', estado: 'feita' }, linhas: L('Você foi lá. Dá para ver no jeito que você segura a arma. Com cuidado, como quem segura um nome.') },
    { se: { missao: 'W06', estado: 'ativa' }, linhas: L('A chave é sua. A grade fica no quarto andar, nas Cavernas do Cristal, atrás da pedra riscada.') },
    { se: { item: 'mapa_laminas', mat: { cristal_toca: 4 } }, linhas: L('O mapa da Selma e cristal da toca.', 'Aprendi na forja da capital, com um velho do Clã Aron. O código deles diz: toda arma forjada deve ter um nome. Armas amaldiçoadas não podem ser vendidas.', 'Com o cristal eu termino a chave que meu mestre deixou. Vai. E traz de volta o nome, não a espada.'),
      faz: [{ tiraMat: { cristal_toca: 4 } }, { inicia: 'W05' }, { obj: ['W05', 'chave'] }, { da: 'chave_ferro_velho' }, { flag: 'laminas_abertas' }, { inicia: 'W06' }] },
    { se: { item: 'mapa_laminas' }, linhas: L('O mapa da Selma. A grade de lá é trancada. Me traz quatro Cristais da Toca, das Cavernas do Cristal, e eu termino a chave do meu mestre.') },
    { linhas: L('Ferreiro aposentado é ferreiro que ainda escuta o martelo de noite.', 'Na capital, as lojas Aron são tão caras que nem general compra. Aqui eu conserto panela. Durmo melhor.') },
  ];
  q('W07', 'w_cardo', 'Casco Novo',
    ['Barco bom se faz com escama de lodo, curtida três semanas. Meu avô fazia, meu pai fazia, eu faço.', 'A Guarda compra meus barcos para atravessar os rios da capital e paga metade do preço. Diz que é imposto da muralha.'],
    ['Seis Escamas do Lodo, das Galerias Alagadas, e três Cascas de Espinheiro. É um barco inteiro.'],
    { escama_lodo: 6, casca_espinho: 3 }, [{ da: 'katana_veia_de_brasa' }, { ouro: 160 }, { xp: 600 }],
    ['Isso é um barco! Senta que eu te pago como se paga gente.', 'Essa katana veio de um freguês que não voltou para buscar. Doze anos. Já é sua.'],
    ['O barco novo desceu o rio ontem. Pintei o nome dele de "Caçador". Não conta para ninguém.']);
  q('W08', 'w_varela', 'Crônica da Vila',
    ['Os Varela escrevem a crônica da vila desde a fundação. Está no livro, ali na estante. Pode ler.', 'Meu bisavô anotou a noite do risco no céu. Uma luz inteira no alto, depois nada. Os velhos lembraram das histórias da Guerra do Milênio e rezaram até de manhã.'],
    ['Quero gravar a crônica em pedra, para não apodrecer. Preciso de cristal para a tinta e de osso cortado para a ponta.', 'Seis Cristais da Toca e dois Ossos Cortados. Os ossos só as feras grandes das cavernas carregam.'],
    { cristal_toca: 6, osso_lamina: 2 }, [{ da: 'lanca_de_prata_azul' }, { ouro: 250 }, { xp: 900 }],
    ['Agora a vila não esquece. Nem quando a gente esquecer.', 'Essa lança enfeitava a parede desde o meu avô. Prefiro que ela ande.'],
    ['Escrevi seu nome na pedra nova. No fim, pequeno. Um dia alguém vai perguntar quem era.']);
  q('W09', 'w_moura', 'O Dote de Moura',
    ['Minha filha vai casar com um rapaz da Rua dos Barqueiros. O pai dele quer dote. Na vila, dote é cristal.', 'Quando eu casei, minha mãe me deu um colar de ferrão de vespa. Diziam que espantava a febre. Não espantou, mas era bonito.'],
    ['Oito Cristais da Toca e quatro Ferrões Secos. Faço o colar e o dote de uma vez.'],
    { cristal_toca: 8, ferrao_vespa: 4 }, [{ da: 'katana_da_geada' }, { ouro: 300 }, { xp: 1000 }],
    ['Que colar vai sair disso! Minha filha vai chorar, e de felicidade, para variar.', 'Leva essa katana. Era do pai dela. Ele não ia querer pendurada.'],
    ['O casamento é no próximo mês. Você está convidado. Traz cristal.']);
  q('W10', 'w_salgueiro', 'O Brasão Salgueiro',
    ['Os Salgueiro controlam o comércio do cristal do Junco faz cem anos. A Guarda nos respeita porque nós pagamos. Simples assim.', 'Dizem que nossa família tem sangue de quem lutou na Guerra do Milênio. Eu digo que temos sangue de quem vendeu as espadas para quem lutou.'],
    ['Quero um brasão novo para o solar. Ossos Cortados para a moldura, Olhos Leitosos para o brilho, Cascas de Espinheiro para o fundo.', 'Quatro, quatro e seis. E não me traga lixo.'],
    { osso_lamina: 4, olho_lodo: 4, casca_espinho: 6 }, [{ da: 'katana_esmeralda_funda' }, { ouro: 500 }, { xp: 1600 }],
    ['Excelente material. Você caça melhor do que os três caçadores que eu pago.', 'A katana esmeralda é sua. Não é generosidade: é investimento. Volte quando for mais forte.'],
    ['Quem quer chegar à capital pelo caminho rápido passa pelo Desfiladeiro Rubro. Quem quer chegar vivo, pelo caminho longo. Escolha.']);
  q('W11', 'w_teixo', 'O Último Teixo',
    ['Sou o último Teixo com memória. Meus netos só lembram do dinheiro.', 'Meu bisavô dizia que, depois da Guerra do Milênio, as Valquírias não voltaram todas para o céu. Dizia que a própria Asmerya ficou, e teve filhos com um homem chamado Minaga. Daí a linhagem Minaga: gente de olhos amarelos, que enxerga no escuro e se acende quando a raiva vem.', 'Ele dizia que os Minaga foram caçados até quase não sobrar nenhum. Por inveja, ou por medo.', 'Eu nunca enxerguei. Mas sempre soube onde estava a porta.'],
    ['Quero ser enterrado com uma lâmina de verdade. Para isso, preciso de quem a faça: Orvan faz, se eu der o material.', 'Seis Ossos Cortados e oito Cristais da Toca. É o meu último pedido nesta vida. Paga bem.'],
    { osso_lamina: 6, cristal_toca: 8 }, [{ da: 'machado_de_ossos_negros' }, { ouro: 700 }, { xp: 2200 }],
    ['Agora sim. Posso morrer com nome e com lâmina. Quando for a hora, não antes.', 'O machado era o que meu pai usava para abrir caminho no junco. Abra o seu.'],
    ['Ainda vivo. A lâmina espera. Nós dois somos pacientes.', 'Um conselho de velho: siga para o sul quando a estrada acabar. É lá que as coisas que você procura começam.']);

  q('W12', 'w_brandao', 'O Escudo na Porta',
    ['Na nossa vila todo mundo deve alguma coisa aos Fozag. O Junco deve a vida.', 'Os velhos contam que, no Sul, a horda de Goraka, o demônio Sicário, devorou o Clã Minaga inteiro. Uma noite só. Gente de olho amarelo, guerreiros do Quartel Sagrado do rei, e não sobrou ninguém.',
      'Se os Fozag não tivessem marchado, os monstros de Goraka teriam subido até aqui. O General Ludo é duro, dizem. Mas é por homens duros que a gente dorme.',
      'Meu sogro marchou com eles. Voltou calado e ficou assim dez anos. Herói é assim, não fala.'],
    ['Quero pendurar um escudo com o brasão Fozag na porta, como as casas do Alto. Casca de Espinheiro para a madeira e Escama do Lodo para o couro.', 'Seis e quatro. Que todo mundo veja de que lado a família Brandão está.'],
    { casca_espinho: 6, escama_lodo: 4 }, [{ da: 'alabarda' }, { ouro: 260 }, { xp: 950 }],
    ['Que escudo! A Guarda vai passar devagar na frente da nossa casa agora.', 'A alabarda era do meu sogro. Da marcha do Sul. Ele nunca mais pegou nela.', 'Arrumando as coisas dele achei uma caixa de lata velha. Deixei ali no canto. Papel de velho, ninguém entende a letra.'],
    ['O escudo está na porta. Toda manhã eu limpo. Toda noite o meu sogro, que já morreu, ainda parece olhar torto para ele.']);

  // ---- Leste ----
  q('E01', 'e_halim', 'Ninhos Saqueados',
    ['A minha casa vigiava as fendas. Não as do chão: as do céu.', 'Depois da Guerra do Milênio, diziam os velhos, o Véu Celestial ficou fino em alguns lugares. Rupturas. Daqui de cima dá para ver um risco no céu nas noites limpas.', 'Deram aos meus antepassados um título bonito: Guardiões do Véu. Hoje eu cuido de feras de lã e conto as noites. É quase a mesma coisa.'],
    ['As feras dos penhascos roubam meus filhotes. Me traz seis Penas da Escarpa, que eu faço uma cerca de penas: elas têm medo do próprio cheiro.'],
    { pena_escarpa: 6 }, [{ da: 'garra_alada_carmesim' }, { ouro: 200 }, { xp: 900 }],
    ['Cerca de pena. Meu avô ria disso. Funciona.', 'Leva essa garra. Era de um caçador que dormiu aqui uma noite e foi embora sem ela.'],
    ['O rebanho está quieto. As feras respeitam quem volta inteiro.']);
  q('E02', 'e_cordoeiro', 'Ganchos para a Corda',
    ['Corda sem gancho é cobra sem dente. Na Escarpa, gancho bom é de garra de fera.', 'Os pais do Pipo e da Bia, lá no Junco, eram cordoeiros comigo. Subiram a Fenda numa tempestade. Só a corda voltou.'],
    ['Cinco Garras do Paredão. E três Pós de Ruína para curtir a corda.'],
    { garra_paredao: 5, po_ruina: 3 }, [{ da: 'machado_duplo_carmesim' }, { ouro: 220 }, { xp: 1000 }],
    ['Ganchos que seguram uma casa inteira. Obrigado.', 'Esse machado corta corda velha e osso de fera. Leva.'],
    ['Se encontrar as crianças do Junco, diz que a corda dos pais delas ainda está pendurada aqui. Inteira.']);
  V.MISSOES.E03 = M('E03', 'Carta para o Junco', 'Levar a carta de Dália ao irmão dela, Tobias, no Arrabalde do Junco (do outro lado do mundo, Rota do Oeste).', [o('entregar', 'entregar', 'Entregar a carta')], [{ xp: 900 }]);
  V.FALAS.e_dalia = [
    { se: { missao: 'E03', estado: 'feita' }, linhas: L('O Tobias leu? Não precisa responder. Eu sei que ele leu. Ele sempre lê duas vezes.') },
    { se: { missao: 'E03', estado: 'ativa' }, linhas: L('A carta é para o Tobias, no Arrabalde do Junco. Do outro lado do mundo: a Rota do Oeste, que começa no Campo de Descarte.') },
    { linhas: L('Meu marido era da Guarda. Caiu numa ronda, faz um ano. Mandaram o escudo de volta. Só o escudo.', 'Tenho um irmão do outro lado do mundo, no Junco. Tobias, o barqueiro. Faz nove anos que não nos falamos, por uma bobagem.', 'Leva essa carta? Ninguém daqui atravessa o mundo.'),
      faz: [{ inicia: 'E03' }, { da: 'carta_dalia' }] },
  ];
  V.MISSOES.E04 = M('E04', 'O Espelho dos Onsep', 'Dar a Faris três Lascas de Selo para polir a lente e olhar o espelho na fenda do Subsolo Queimado (andar 3).', [o('lente', 'entregar', 'Polir a lente com Faris'), o('espelho', 'entregar', 'Olhar o espelho')], [{ xp: 600 }]);
  V.FALAS.e_faris = [
    { se: { missao: 'E04', estado: 'feita' }, linhas: L('Não precisa me contar o que viu. Eu também não contei a ninguém.') },
    { se: { missao: 'E04', estado: 'ativa', flag: 'espelho_aberto' }, linhas: L('A fenda fica no Subsolo Queimado, terceiro andar da rota. Com a lente, você enxerga o caminho lá dentro.') },
    { se: { missao: 'E04', estado: 'ativa', mat: { lasca_selo: 3 } }, linhas: L('Lasca de selo. Com o pó dela eu polia a lente quando tinha olhos.', 'Pronto. Com isso você enxerga dentro da fenda. O espelho não fere. Só mostra.'),
      faz: [{ tiraMat: { lasca_selo: 3 } }, { da: 'lente_faris' }, { flag: 'espelho_aberto' }, { obj: ['E04', 'lente'] }] },
    { se: { missao: 'E04', estado: 'ativa' }, linhas: L('Três Lascas de Selo, das ruínas do primeiro andar. Sem elas, a lente não serve.') },
    { linhas: L('Sou cego há quarenta anos. Antes, eu vi uma coisa.', 'Os velhos falavam de um espelho maldito que mostra a sua morte futura. Diziam que era dos Onsep, gente do silêncio. Eu achei o espelho numa fenda da rota.',
      'Ele não mostrou minha morte. Mostrou outra coisa, que eu não conto. Silêncio é respeito, diziam os Onsep. Hoje eu falo, porque você vai procurar de qualquer jeito.', 'Minha lente de vidro negro está aqui, mas precisa de polimento.'), faz: { inicia: 'E04' } },
  ];
  V.MISSOES.E05 = M('E05', 'Contrato da Guilda', 'Derrubar a Fera do Topo, no fim da Masmorra das Correntes (andar 4), e levar três Chifres do Topo.',
    [o('chefe', 'matou', 'A Fera do Topo', { alvo: 're_a4_chefe' }), o('chifres', 'entregar', 'Entregar três Chifres do Topo')], [{ da: 'katana_do_sol_enterrado' }, { ouro: 900 }, { xp: 3000 }]);
  V.FALAS.e_breno = [
    { se: { missao: 'E05', estado: 'feita' }, linhas: L('Contrato fechado. Seu nome está na parede da casa, do lado dos vivos. A Guilda paga o que promete.') },
    { se: { missao: 'E05', estado: 'ativa', mat: { chifre_topo: 3 } }, linhas: L('Três chifres. Então ela caiu mesmo. Dois dos nossos não voltaram dessa fera.', 'A Katana do Sol Enterrado é o pagamento do contrato. A Guilda guardava para quem fechasse esse.'),
      faz: [{ tiraMat: { chifre_topo: 3 } }, { obj: ['E05', 'chifres'] }] },
    { se: { missao: 'E05', estado: 'ativa' }, linhas: L('A Fera do Topo fica no fim da Masmorra das Correntes. Derruba e traz três chifres: um é dela, os outros das feras da masmorra.') },
    { uma: true, linhas: L('Somos da Guilda dos Caçadores de Criaturas. Independentes: nem Ordem, nem clã, nem Guarda.', 'Nosso código é curto: caça o que ameaça, não o que foge; nunca vende parte de criatura doente; e quem cai na caçada tem o nome na parede da casa.') },
    { linhas: L('Tem uma fera grande no fundo da Masmorra das Correntes. Se você derrubar e trouxer os chifres, o contrato é seu. Paga o melhor que a Guilda tem.'), faz: { inicia: 'E05' } },
  ];
  q('E06', 'e_nadia', 'Forja de Cinza',
    ['Forja que esquenta com cinza viva não apaga nem com chuva. Meu pai descobriu isso no subsolo e morreu disso também: respirou demais.', 'Os Aron dizem que sangue é parte da forja, mas nunca de inocente. Eu digo que cinza também.'],
    ['Seis Cinzas Vivas do Subsolo Queimado e dois Núcleos Rachados. Faço a melhor lâmina da Escarpa.'],
    { cinza_viva: 6, nucleo_rachado: 2 }, [{ da: 'espada_da_vigilia_rubra' }, { ouro: 300 }, { xp: 1400 }],
    ['A forja está viva de novo. Ouve? Isso é fogo feliz.', 'A primeira lâmina que saiu dela é sua. A Vigília Rubra. Dei esse nome. Toda arma tem que ter um.'],
    ['Faço encomenda, se trouxer cinza. Mas a primeira foi de graça, e foi a melhor.']);
  q('E07', 'e_ventania', 'Os Rebanhos dos Ventania',
    ['Os Ventania têm o maior rebanho da Escarpa. Trezentas feras de lã. A Guarda cobra uma por dez, todo ano.', 'Minha avó dizia que, na Guerra do Milênio, as feras de lã foram as únicas que não fugiram. Ficaram olhando para o céu a noite inteira. Desde então a gente não come fera de lã velha.'],
    ['Quero cercar o pasto alto. Oito Garras do Paredão para os mourões, quatro Elos de Corrente Velha para as porteiras.'],
    { garra_paredao: 8, corrente_velha: 4 }, [{ da: 'glaive_crescente' }, { ouro: 450 }, { xp: 1800 }],
    ['Cerca que nem fera do topo derruba. Os Ventania agradecem.', 'A glaive era do meu tio, o que lutou na Guarda. Ele dizia: se for para cortar o vento, que seja com lâmina comprida.'],
    ['Os rebanhos dormem no pasto alto agora. Você ajudou trezentas feras a dormir.']);
  q('E08', 'e_rocha', 'Os Mineiros Perdidos',
    ['Os Rocha têm a mina de cinza do subsolo. Tinham. Cinco mineiros desceram e não subiram.', 'Meu marido diz que é o laboratório velho. Que coisas foram feitas lá embaixo. Eu digo que é ganância: a nossa.'],
    ['Não peço que traga os mineiros. Peço prova: quatro Núcleos Rachados e três Elos de Corrente Velha. Assim eu fecho a mina com consciência.'],
    { nucleo_rachado: 4, corrente_velha: 3 }, [{ da: 'lanca_do_demonio_rubro' }, { ouro: 500 }, { xp: 2000 }],
    ['Então é isso. A mina fecha amanhã. Ninguém mais desce por cinza.', 'A lança era da guarda da mina. Não protegeu ninguém. Talvez com você proteja.'],
    ['A mina está fechada. Os filhos dos mineiros vêm aqui comer toda semana. É o mínimo.']);
  q('E09', 'e_cordavelha', 'O Juramento dos Corda-Velha',
    ['Os Corda-Velha eram Guardiões do Véu. Subíamos o Mirante toda noite. Meu bisavô contou as estrelas que sumiam no risco do céu por quarenta anos.', 'Hoje somos ricos. Ninguém sobe. A família trocou a vigília por terra.'],
    ['Quero restaurar a torre do Mirante. Por vergonha, não por dinheiro. Preciso de cinco Lascas de Selo, quatro Chifres do Topo e seis Pós de Ruína.'],
    { lasca_selo: 5, chifre_topo: 4, po_ruina: 6 }, [{ da: 'katar_do_anjo_dourado' }, { ouro: 800 }, { xp: 2800 }],
    ['A torre vai ter vigia de novo. Eu mesma subo, se precisar.', 'O katar dourado era do primeiro Corda-Velha que subiu o Mirante. Ninguém da família tem mão para ele. Você tem.'],
    ['Subi ontem. O risco do céu estava lá. Pequeno. Quieto. Anotei.']);
  q('E10', 'e_mirante', 'A Última Vigília',
    ['Sou o mais velho do Mirante. Vi três gerações de Guardiões desistirem.', 'Dizem que a cada cem anos a guerra milenar respira de novo. Que Nokarion se mexe dentro do selo que Asmerya fechou. Eu já ouvi esse respiro uma vez, menino. Foi baixo. Como alguém dormindo do outro lado de uma porta.', 'Os dragões, dizia meu pai, vigiam do lado de lá, em Val\'Zaruun. Nós vigiamos do lado de cá. Ninguém nunca nos agradeceu. Nem a eles.'],
    ['Antes de morrer, quero acender o fogo de vigília no topo, como no tempo dos Guardiões. Preciso do que só o fundo da rota dá: seis Chifres do Topo, seis Cinzas Vivas e seis Elos de Corrente Velha.'],
    { chifre_topo: 6, cinza_viva: 6, corrente_velha: 6 }, [{ da: 'machado_do_selo_infernal' }, { ouro: 1200 }, { xp: 4000 }],
    ['O fogo está aceso. A Escarpa inteira vê. Os outros povoados também.', 'O machado do selo foi feito para cortar o que não devia passar pelas fendas. Nunca precisou. Espero que você também não precise.'],
    ['O fogo continua aceso. Enquanto ele queimar, alguém está olhando. Às vezes basta isso.', 'Se procura respostas sobre o que você é, menino, não procure no céu. Procure nas ruínas do sul.']);
  q('E11', 'e_aldren', 'Cópia Fiel',
    ['Sou o escrivão do povoado. Copio contratos, cartas de amor e decretos. Esse aí na parede é o meu orgulho: o Decreto de Okoda.', 'Depois que o Clã Minaga caiu no Sul, comido pela horda de Goraka, o demônio Sicário, o Rei Okoda Vanires decidiu entregar aos Fozag a guarda do Sul e o comando dos guerreiros do Quartel Sagrado. Foi uma decisão sábia, dizem todos.',
      'O rei é chamado de Rei dos Sicários. Dizem que a espada dele, Jürkan, só sai da bainha para selar decreto ou cabeça.', 'Uma coisa me incomoda, como escrivão: "que ninguém fale dos Minaga como se ainda fossem". Por que proibir de falar de quem já morreu?'],
    ['O povoado quer uma cópia em pedra do decreto, na entrada do Mirante. Lascas de Selo para gravar e Garras do Paredão para a moldura.', 'Quatro de cada. Pedra dura para palavra dura.'],
    { lasca_selo: 4, garra_paredao: 4 }, [{ da: 'katana_da_sombra_viva' }, { ouro: 420 }, { xp: 1600 }],
    ['Está gravado. Agora até a chuva vai ler o decreto do rei.', 'Essa katana me pagaram por um contrato que nunca foi cumprido. Escuro como tinta. Fica com quem sabe escrever com ela.'],
    ['Copiei o decreto quarenta vezes na vida. Na quadragésima, reparei que ele não diz quem viu a horda. Ninguém assina como testemunha.']);
  V.FALAS.e_cordoeiro.unshift({ uma: true, se: { missao: 'E02', estado: 'feita' }, linhas: L('Trabalhei com um Koani na Fenda, anos atrás. Bom de corda. Não atravessava a própria sombra com a lâmina, nem por dinheiro.',
    'Bebeu demais numa noite e contou que o clã dele descende de Nokarion, o Sombrasférico, e de uma tal Khalira. Que é por isso que eles enxergam tão bem no escuro.', 'De manhã jurou que nunca disse nada. Eu também jurei que nunca ouvi. Agora você também não ouviu.') });
  V.FALAS.e_cordoeiro.push({ linhas: L('Corda boa, gancho bom, e cuidado com o vento.') });

  // ================== opiniões: heróis ou vilões? (pedido do autor, 13/11) ==================
  // Cada casa e cada rua das rotas tem falas próprias, por papel na família. Parte defende os Fozag (a versão oficial:
  // a horda de Goraka destruiu os Minaga, os Fozag salvaram o reino), parte desconfia. Ninguém prova nada nem diz com
  // clareza: é boato, impressão, um detalhe que não fecha. O jogador tira as próprias conclusões; Zero só ouve.
  // P = defende; D = desconfia. debate = conversa entre parentes que discordam.
  V.OPINIOES = {
    // ---- Vila do Junco ----
    rw_v1: { todos: [
      'Os Fozag mandam ração para o arrabalde no inverno. Quem fala mal deles nunca passou fome aqui.',
      'Na Praça dizem que os Fozag salvaram o reino. No Arrabalde a gente só quer que salvem a colheita.',
      'Meu pai jura que viu carroças fechadas subindo para a Fortaleza de noite. Meu pai também jura que viu sereia no charco.',
      'Herói ou não, a Guarda do Sul nunca pagou um barco inteiro. Herói paga.'] },
    rw_v1_c1: { mae: ['O Tobias não gosta que eu fale da Guarda. Eu não falo. Eu só lembro.', 'Graças aos Fozag a estrada é segura. Segura para quem, eu não sei.'],
      filho: ['Quando eu crescer quero ser da Guarda do Sul! Eles mataram os monstros do Goraka!', 'A mãe diz que os Fozag são heróis. Mas ela fala baixinho.'],
      debate: [['Os Fozag mandaram ração no inverno.', 'Mandaram. E levaram o dobro em imposto na primavera.']] },
    rw_v1_c2: { filha: ['A vó Selma canta das lâminas. Nunca canta dos Fozag. Eu perguntei por quê e ela mandou eu buscar água.'],
      filho: ['O Goraka tinha mil monstros! E os Fozag mataram todos! Foi o que o soldado falou.', 'A vó diz que história de soldado é que nem peixe: com três dias fede.'] },
    rw_v1_c3: { filho: ['Meus pais subiram a Escarpa e não voltaram. Mas os Fozag não deixam ninguém subir sem pagar.'],
      filha: ['O Saul diz que não é para eu ter medo da Guarda. Então por que ele esconde a gente quando ela passa?'] },
    rw_v2: { todos: [
      'Antes dos Fozag o Sul era terra de monstro. Hoje é terra de imposto. Eu prefiro o imposto.',
      'O Quartel Sagrado era dos Minaga. Agora é dos Fozag. Engraçado como a desgraça de uns é a sorte de outros.',
      'Meu tio foi trabalhar no subsolo da Fortaleza. Voltou rico e não fala mais com ninguém.',
      'Os Fozag são duros porque o mundo é duro. Quem quer guarda mole que durma de porta aberta.',
      'Dizem que tem laboratório debaixo da Fortaleza. Tem também quem diga que tem dragão debaixo da cama.'] },
    rw_v2_c1: { filha: ['A mãe trata gente que bebeu um frasco dourado da capital. Ficam fortes um pouco, depois ficam vazios.'],
      avo: ['Na minha época ninguém falava dos Minaga. Na época da minha mãe, ninguém parava de falar. O que mudou?', 'Herói de verdade a gente conhece pelo enterro. Os Minaga não tiveram enterro.'],
      debate: [['Os Fozag limparam o Sul. Ponto.', 'Limparam tão bem que não sobrou nem cova para contar.']] },
    rw_v2_c2: { pai: ['O Orvan forjava para a capital. Diz que certas encomendas ele não faria de novo. Não diz quais.'] },
    rw_v2_c3: { mae: ['O Cardo vende barco para a Guarda. Não fala mal de freguês. Eu falo, quando ele dorme.'],
      filho: ['O pai diz que os Fozag são clientes. A mãe diz que são outra coisa. Eu acho que são as duas.'],
      filha: ['Na escola da vila a gente aprende que o Goraka era um demônio Sicário. O que é Sicário? Ninguém explica.'],
      debate: [['Freguês bom é freguês que paga.', 'Freguês bom não manda carroça fechada de noite.'], ['Fala baixo, as paredes são finas.', 'Por isso mesmo. Que as paredes aprendam.']] },
    rw_v3: { todos: [
      'Na Praça tem brasão Fozag em metade das portas. Na outra metade, tem gente com medo de não ter.',
      'Os Fozag trouxeram ordem. Ordem é cara, mas desordem é mais.',
      'Um mascate me vendeu um frasco dourado dizendo que era força dos antigos. Joguei no rio. O peixe boiou.',
      'Ninguém viu a horda de Goraka chegar ao Junco. Os Fozag dizem que foi por causa deles. Pode ser.',
      'Os velhos dizem que os Minaga tinham olhos de ouro. Hoje, se uma criança nasce de olho amarelo, a família esconde.'] },
    rw_v3_c1: { mae: ['Meu sogro anota tudo na crônica. Tem um ano em branco. Ele diz que esqueceu. Ele nunca esquece nada.'],
      filha: ['Na crônica do vô tem uma página arrancada. Eu perguntei. Ele disse que foi o rato.'],
      avo: ['Escrevi o que me mandaram escrever naquele ano. O resto eu guardei na cabeça. Lá ninguém confisca.'],
      debate: [['A crônica diz que os Fozag salvaram o Junco.', 'A crônica diz o que deixaram a gente escrever.']] },
    rw_v3_c2: { mae: ['Todo dote no Junco tem um brasão Fozag pendurado no pescoço. Dá sorte, dizem.'], filho: ['Eu queria um brasão Fozag. A mãe disse que o vô não ia gostar. O vô já morreu.'] },
    rw_v3_c3: { mae: ['O escudo na porta deixa a Guarda contente. Contente com a gente, ainda bem.'],
      filho: ['O vô nunca brincava de guerra comigo. Dizia que já tinha brincado demais no Sul.'],
      avo: ['Marchar para o Sul era honra. Voltar do Sul era outra coisa. Não me pergunte o quê.'],
      debate: [['Pendurei o brasão para todo mundo ver.', 'Seu sogro ia tirar no primeiro dia.'], ['Ele era herói!', 'Ele era um velho que acordava gritando.']] },
    rw_v4: { todos: [
      'No Alto ninguém fala mal dos Fozag. Não por medo: por contrato.',
      'Os Salgueiro jantam com oficiais da Guarda do Sul. Dizem que a conversa é sobre cristal. Nunca é só cristal.',
      'A estátua dos Fozag custou o preço de vinte barcos. Alguém riscou "limparam o quê?" embaixo. Já trocaram a placa duas vezes.',
      'O General Ludo visitou o Alto uma vez. Não sorriu para ninguém. Deixou todo mundo mais seguro e mais quieto.'] },
    rw_v4_c1: { mae: ['Herói, vilão... palavra de pobre. Os Fozag são sócios. E sócio a gente não julga, a gente lucra.'],
      filha: ['O pai diz que eu vou casar com um oficial Fozag. Eu disse que prefiro casar com o barqueiro. Fiquei sem jantar.'],
      filho: ['Um oficial da Guarda veio aqui e disse que um dia eu posso ver o laboratório da Fortaleza. A mãe ficou branca.'],
      debate: [['Os Fozag pagam em dia.', 'Os Fozag cobram em dia também. E não é só em ouro.']] },
    rw_v4_c2: { avo: ['O quadro do baile tem um rosto recortado. Eu sei de quem era. Você não vai saber por mim.', 'Os Minaga dançavam bem. Os Fozag marcham bem. Fique com a imagem que quiser.'],
      mae: ['Meu pai fala demais quando o fogo está alto. Não leve a sério. Não leve a ninguém.'],
      debate: [['Pai, não conta essa história de novo.', 'Conto até alguém acreditar.']] },
    // ---- Povoado da Escarpa ----
    re_v1: { todos: [
      'Daqui da Beira dá para ver a estrada do Sul. Quando a Guarda Fozag passa, até as feras de lã ficam quietas.',
      'A horda de Goraka nunca subiu a Escarpa. Os Fozag dizem que foi graças a eles. As feras de lã dizem que foi o vento.',
      'Quem desce para o Sul sem permissão dos Fozag não volta. Dizem que é por causa dos monstros. Dizem.',
      'Os Fozag deram cerca, ração e paz. Não sei o que mais um povoado pode querer.'] },
    re_v1_c1: { mae: ['O Halim vigia o céu. Eu vigio a estrada. Do céu nunca desceu nada. Da estrada, sim.'],
      filho: ['O pai diz que os Guardiões do Véu e os Fozag são parecidos: os dois vigiam. A mãe diz que vigiam coisas diferentes.'],
      filha: ['Eu vi um soldado Fozag chorando atrás da cisterna. Ele me deu um doce para eu não contar. Contei para você.'] },
    re_v1_c2: { filho: ['Meu pai era da Guarda. Morreu numa ronda no Sul. Ronda contra o quê, se a horda já morreu faz tanto tempo?'] },
    re_v1_c3: { filha: ['O pai disse que os Koani e os Fozag não se gostam. Que cada um sabe um segredo do outro.'] },
    re_v2: { todos: [
      'Os Fozag compram corda boa e ganchos de garra. Muita corda. Para descer onde?',
      'Ferreira Nádia diz que a cinza do subsolo é de forja. Os mineiros dizem que tem coisa mais funda que forja lá embaixo.',
      'Os Fozag não deixam ninguém perto das ruínas do Sul. Dizem que é para proteger a gente. Proteger de quê, se a horda acabou?',
      'Meu avô era cordoeiro dos Minaga, antes. Dizia que pagavam melhor e gritavam menos.',
      'O Decreto de Okoda está pendurado na parede de todo escrivão. Ninguém lê até o fim.'] },
    re_v2_c2: { pai: ['A Guilda caça o que ameaça. Já recusei contrato da Guarda do Sul. Não perguntei o motivo, nem eles explicaram o alvo.'],
      mae: ['Os nomes na parede da Guilda são de caçadores. Tem uma parede atrás, que só o Breno vê. Lá os nomes são de outro tipo.'],
      debate: [['Contrato dos Fozag paga o triplo.', 'Por isso mesmo eu recusei.']] },
    re_v2_c3: { filho: ['A mãe faz lâminas. Uma vez um oficial Fozag pediu lâmina pequena, de cirurgião. Ela disse que não sabia fazer. Ela sabe.'] },
    re_v3: { todos: [
      'O Largo enriqueceu com a lã que a Guarda do Sul compra. Dinheiro não tem cheiro, mas tem dono.',
      'Os Fozag são a muralha do reino. Sem eles, a horda de Goraka teria voltado. Quem duvida nunca viu um monstro.',
      'A horda de Goraka sumiu na mesma noite em que os Minaga caíram. Monstro que some depois de vencer... é estranho, não é?',
      'O Rei Okoda decidiu bem: quem limpou o Sul que cuide dele. Simples.',
      'Simples demais. As coisas certas nunca são tão simples.'] },
    re_v3_c1: { mae: ['Minha avó dizia que as feras de lã olharam o céu a noite inteira na Guerra do Milênio. Na noite dos Minaga, olharam para o Sul.'],
      filho: ['Eu quero ser General que nem o Ludo Fozag! A vó disse que generais não dormem. Eu durmo muito.'],
      avo: ['Em noventa anos vi duas coisas que ninguém explica: o risco no céu e o silêncio do Sul. Do céu, pelo menos, falam.'],
      debate: [['Os Fozag são a muralha do reino.', 'Muralha protege dos dois lados. Também prende.']] },
    re_v3_c2: { mae: ['A mina fechou. Os Fozag mandaram oferecer trabalho no subsolo deles para os órfãos dos mineiros. Recusei por todos.'],
      filha: ['A mãe não deixou meu primo ir trabalhar na Fortaleza. Disse que de lá ninguém volta criança.'] },
    re_v3_c3: { mae: ['Meu marido copia o decreto e acredita em cada palavra. Eu leio e conto as palavras que faltam.'],
      filha: ['O pai diz que o Rei Okoda é sábio. A mãe diz que o rei é sábio e longe.'],
      filho: ['O decreto diz que ninguém pode falar dos Minaga. Então como eu sei que eles existiram?'],
      debate: [['O rei decidiu, o povoado obedece.', 'O rei decidiu com o que contaram para ele. Quem contou?']] },
    re_v4: { todos: [
      'No Mirante as famílias ricas penduram retrato do General Ludo. Para dar sorte, ou para os soldados verem.',
      'Os Guardiões do Véu vigiavam o céu. Hoje a Guarda do Sul vigia o Mirante. Quem vigia quem?',
      'Um velho do Mirante diz que a horda de Goraka andava em fila. Os outros velhos mandam ele calar.',
      'Os Fozag salvaram o reino. Está na estátua, no decreto e na boca de todo mundo. Deve ser verdade, então.'] },
    re_v4_c1: { mae: ['Os Corda-Velha ficaram ricos quando pararam de subir o Mirante. Coincidência é a palavra que os ricos mais usam.'],
      filho: ['Meu tio-avô dizia que na noite dos Minaga o céu ficou limpo. Nem nuvem, nem fenda. Só o Sul aceso.'] },
    re_v4_c2: { avo: ['Eu vi a horda passar, de longe, a caminho do Sul. Monstro não anda em fila, menino. Soldado anda.', 'Não estou dizendo nada. Estou dizendo o que vi. É diferente.'],
      mae: ['O meu pai está velho. Os Fozag são nossos protetores. Repete comigo, pai.'],
      filha: ['O vô me ensinou a contar estrelas. Ele disse que conta até hoje as luzes que apagaram no Sul.'],
      debate: [['Pai, os soldados podem ouvir.', 'Que ouçam. Na minha idade a única coisa que se pode perder é a vergonha.']] },
    // ---- casas novas dos bairros (1.6.0, centrinhos) ----
    rw_v1_c4: { pai: ['Pescador não tem opinião, tem rede. Mas a rede vem cheia desde que a Guarda do Sul afastou os bichos do charco.'],
      mae: ['O meu marido acha que os Fozag são santos. Eu acho que santo não cobra pedágio.'], filho: ['Eu brinco de Fozag contra Goraka. Sempre ganho. Os Fozag sempre ganham.'],
      debate: [['A rede voltou cheia por causa da Guarda.', 'A rede voltou cheia porque choveu.']] },
    rw_v1_c5: { mae: ['Lavo roupa de soldado do Sul toda semana. Sangue sai fácil. O cheiro de outra coisa, não sei de quê, demora mais.'],
      filha: ['A mãe mandou eu não brincar com o uniforme dos soldados. Tem um bordado de olho dourado do lado de dentro. Riscado.'] },
    rw_v1_c6: { avo: ['Tenho noventa anos. Vi a Guarda dos Minaga passar aqui uma vez, bonita, com sino tocando. Depois vi a dos Fozag. Sem sino.', 'Não digo que foi um ou outro. Digo que mudou o som.'] },
    rw_v2_c4: { pai: ['Os Fozag compram tecido escuro, muito. Para uniforme, dizem. Uniforme não precisa de tanto.'],
      mae: ['O Rei Okoda decidiu, e o rei sabe o que faz. Pronto. Tecido é tecido.'], filha: ['O pai e a mãe brigam por causa dos Fozag. Depois fazem as pazes por causa do dinheiro.'],
      debate: [['O rei decidiu, acabou.', 'O rei decide. Quem conta para o rei é que me preocupa.']] },
    rw_v2_c5: { pai: ['Ensino as crianças que os Fozag salvaram o reino. Está no livro. Os livros também têm dono.', 'Uma aluna perguntou quem escreveu o livro. Eu disse que não sabia. Eu sabia.'],
      filho: ['O pai é professor. Ele diz uma coisa na escola e outra no jantar.'] },
    rw_v2_c6: { avo_f: ['Fiz parto a vida inteira. Já fiz de mulher do Sul fugida, olho amarelo, que não dizia o nome. Isso faz muito tempo.', 'Ela pediu que eu não contasse. Não estou contando. Estou lembrando.'],
      mae: ['Minha mãe fala demais. Os Fozag protegem a gente, e ponto.'] },
    rw_v3_c4: { pai: ['Cristal do Junco vai para a Fortaleza Fozag em caixa lacrada. Cristal fino, de lente. Para quê um clã de guerreiros quer lente?'],
      mae: ['A gente vende para quem paga. Os Fozag pagam o dobro e não pechincham.'], filho: ['O pai faz lente para a Fortaleza. Disse que lá dentro tem gente que olha pela lente o dia inteiro.'] },
    rw_v3_c5: { pai: ['Servi trinta anos na Guarda do Sul. Os Fozag são a única coisa entre vocês e o que tem lá embaixo. Escreve isso.', 'Quem fala mal do Clã nunca viu um monstro de perto. Eu vi. E vi quem ficou de pé.'],
      mae: ['O Dario não dorme direito desde que saiu da Guarda. Diz que é o costume. Costume de quê, eu pergunto.'],
      debate: [['Os Fozag são o escudo do reino.', 'E você acorda de noite falando de um portão de ferro. Escudo não tem portão.']] },
    rw_v3_c6: { mae: ['Minha irmã acha tudo suspeito. Eu acho tudo ótimo. Uma de nós é feliz.'], filha: ['A tia diz que tem uma ruína no Sul que ninguém pode visitar. A mãe diz que é para a gente não se machucar.'],
      debate: [['Por que ninguém pode ir às ruínas?', 'Porque é perigoso. E porque mandaram.']] },
    rw_v4_c3: { pai: ['Os Arantes devem a fortuna à Guarda do Sul. E a Guarda do Sul deve a fortuna aos Arantes. Isso se chama ordem.'],
      mae: ['Vilão? Os Fozag? Fale isso numa festa do Alto e veja quantos convites você recebe depois.'], filha: ['Eu queria saber como era um Minaga. Não tem retrato de nenhum em lugar nenhum. Nem na capital.'] },
    rw_v4_c4: { avo_f: ['Cultivo lírios que só crescem com sombra. Muita gente no Alto também.', 'Os Fozag me compraram uma estufa inteira de flor dourada, a que acalma febre. Para curar quem, eu nunca soube.'],
      filho: ['A vó guarda uma semente que ela diz que veio do jardim do Quartel Sagrado. Não deixa ninguém plantar.'] },
    rw_v4_c5: { pai: ['Os Corvo não tomam partido. A gente espera para ver quem ganha.', 'Meu avô dizia que os Minaga também eram os heróis. Até não serem.'],
      mae: ['O meu marido mantém um pé em cada canoa. Um dia o rio decide.'], filho: ['O pai diz que herói é quem conta a história por último.'] },
    re_v1_c4: { pai: ['A lã dos Fozag é a melhor da Escarpa: eles escolhem as feras primeiro. Escolhem tudo primeiro.'],
      mae: ['Sem a Guarda do Sul, a horda já tinha subido. Eu agradeço todo dia, mesmo quando o imposto dói.'], filho: ['O pai deixou eu tosquiar uma fera. Ela olhou para o Sul a tosquia inteira.'],
      debate: [['Eles escolhem as melhores feras.', 'Escolhem porque podem. Quem pode, escolhe.']] },
    re_v1_c5: { avo_f: ['Eu era menina quando o Sul se acendeu. Minha mãe tapou minha boca a noite inteira. Não era medo de monstro. Monstro não ouve choro de longe.'],
      filha: ['A vó Hanna conta a mesma história toda noite e para sempre no mesmo pedaço.'] },
    re_v1_c6: { pai: ['Sou vigia do povoado. Vejo a estrada do Sul a noite inteira. Às vezes passa carroça fechada da Guarda. Não é da minha conta. Anoto do mesmo jeito.'] },
    re_v2_c1: { mae: ['Cuido do Faris desde que ele ficou cego. Ele fala de bandeiras paradas olhando. Eu digo que é o sonho. Ele diz que sonho não tem cheiro de fumaça.'] },
    re_v2_c4: { pai: ['Os Fozag encomendam gancho de descer, não de subir. Descer onde? Não tem nada para descer no Sul. Tem?'],
      filho: ['Eu vou ser soldado Fozag! O pai disse que só por cima do cadáver dele. O que é cadáver?'], filha: ['O pai faz ganchos. Os da Guarda do Sul voltam sempre limpos. Os dos caçadores voltam sujos.'] },
    re_v2_c5: { mae: ['Tinjo de preto os panos da Guarda do Sul. Antes, os do Quartel Sagrado eram brancos com fio dourado. Tingi os últimos de preto também.'],
      filha: ['A mãe guardou um retalho branco com fio dourado. Ela diz que é para lembrar. Lembrar de quê?'] },
    re_v2_c6: { pai: ['Trabalhei na mina de cinza. Mais fundo que a mina tem outra coisa, de pedra lisa, com porta de ferro. A Guarda fechou a passagem no dia seguinte.'],
      mae: ['O Bruno fala demais da mina. A Guarda pagou bem para a gente esquecer. A gente esqueceu.'],
      debate: [['Tinha uma porta de ferro lá embaixo.', 'Não tinha nada. A gente recebeu para não ter.']] },
    re_v3_c4: { pai: ['Vendemos lã fina para a corte. A corte só compra de quem a Guarda do Sul recomenda. A gente é recomendado. Somos fiéis.'],
      mae: ['Fiéis e ricos. Nesta ordem, querido? Ou na outra?'], filha: ['Eu bordei um brasão Fozag para o meu pai. Ele pendurou na sala. Ninguém vê, mas a Guarda vê.'] },
    re_v3_c5: { pai: ['Sou juiz de paz há vinte anos. Julguei ladrão, bêbado e assassino. Nunca me deixaram julgar o que aconteceu no Sul.', 'Não digo que houve crime. Digo que não houve julgamento. Para um juiz, isso já incomoda.'],
      avo: ['O meu filho pergunta demais. Na idade dele eu já tinha aprendido a calar. Viveu-se mais.'] },
    re_v3_c6: { mae: ['Ensino as crianças a ler. Uma pediu para ler o Decreto de Okoda em voz alta. Na última linha, a sala ficou em silêncio.', 'Ninguém sabia o que dizer de uma lei que proíbe lembrar.'],
      filho: ['A mãe ensina que herói é quem protege os outros. Eu perguntei se os Fozag protegeram os Minaga. Ela mudou de assunto.'] },
    re_v4_c3: { pai: ['A casa Altamira financiou a marcha do Sul. Meu avô recebeu medalha do próprio Rei Okoda. Está na parede, pode ver.', 'Quem duvida dos Fozag duvida do rei. Quem duvida do rei... bom, não dura muito no Mirante.'],
      mae: ['Meu sogro nunca usou a medalha. Guardava no fundo da gaveta, embrulhada num pano preto.'], filho: ['O vô ganhou uma medalha por uma guerra que ninguém conta direito.'],
      debate: [['A medalha está na parede.', 'Está. Seu pai nunca quis.']] },
    re_v4_c4: { avo: ['Os Vigias Antigos contavam as estrelas. Na noite do Sul, contei as que apagaram. Não eram estrelas. Eram janelas.'],
      filha: ['O vô diz que o céu tem um risco e a terra também. O da terra fica no Sul.'] },
    re_v4_c5: { mae: ['Os Escarlate têm um retrato do General Ludo na entrada e outro no quarto. Um para as visitas. Outro para lembrar de quem ter medo.'],
      filha: ['A mãe diz que o General Ludo nunca sorri. Eu acho que ele sorri só por dentro, e não é para a gente.'] },
  };
  // NPCs de missão: depois que Zero ajuda, alguns contam o que acham (uma vez). Opinião, nunca prova.
  const opiniao = (npcId, mid, linhas) => { if (V.FALAS[npcId]) V.FALAS[npcId].unshift({ uma: true, se: { missao: mid, estado: 'feita' }, linhas: L(...linhas) }); };
  opiniao('w_iara', 'W04', ['Já tratei três homens que beberam um frasco dourado vendido na capital. Ficam fortes como fera por um instante. Depois, nada.', 'Os três tinham vindo do Sul. Não sei o que isso quer dizer. Talvez nada.']);
  opiniao('w_orvan', 'W06', ['Uma vez a forja da capital recebeu uma encomenda da Guarda do Sul: correntes finas, para pulso fino. Muitas.', 'O código dos Aron diz que arma amaldiçoada não se vende. Corrente não é arma, me disseram. Eu fiz. Ainda escuto o martelo de noite.']);
  opiniao('w_salgueiro', 'W10', ['Herói ou vilão, isso é pergunta de quem não tem negócio a cuidar. Os Fozag protegem a estrada do cristal. Para mim, basta.', 'Quem procura demais nas ruínas do Sul costuma achar o que não queria. Conselho de comerciante.']);
  opiniao('e_faris', 'E04', ['Antes de ficar cego, vi o Sul pegar fogo de longe. Vi bandeiras paradas na colina, olhando.', 'Bandeira não olha, eu sei. Mas quem segura a bandeira olha.']);
  opiniao('e_ventania', 'E07', ['Os Fozag são a muralha do reino, e eu digo isso na frente de qualquer um. A Guarda do Sul compra metade da nossa lã.', 'Minha filha diz que eu defendo quem me paga. Defendo. Quem não defende?']);
  opiniao('e_cordavelha', 'E09', ['Os Fozag mandaram sentinelas para o Mirante quando a gente parou de subir. Nunca olham para o céu. Olham para o povoado.', 'Guardião que vigia gente e não vigia o céu... tem outro nome. Eu não vou dizer qual.']);
  opiniao('e_breno', 'E05', ['A Guilda não caça gente. A Guarda do Sul já nos ofereceu contrato que não dizia o alvo. Recusamos.', 'Nosso código: caça o que ameaça, não o que foge. Tem quem cace o que foge.']);
  opiniao('e_mirante', 'E10', ['Vi a horda de Goraka passar uma vez, de longe, a caminho do Sul. Ia em fila, com tochas.', 'Monstro não anda em fila, menino. Mas eu sou velho. Os velhos veem coisas.']);

  // textos do bônus de lore (a auditoria de nomes não os cobra; ver o topo do arquivo)
  V.LORE_BONUS = { FALAS: Object.keys(V.FALAS).filter((k) => /^[we]_/.test(k)), MISSOES: Object.keys(V.MISSOES).filter((k) => /^[WE]\d\d$/.test(k)),
    DOCS: ['nomes_laminas', 'espelho_escarpa', 'diario_vigia', 'cronica_junco', 'carta_avo_brandao', 'decreto_okoda'], PONTOS: ['w_estatua_fozag', 'e_estatua_fozag'], OVOS: V.OVOS, OPINIOES: Object.keys(V.OPINIOES) };

  // ---- histórias novas para os moradores (vida urbana) ----
  const VU = V.VIDA_URBANA;
  if (VU && VU.historias) {
    VU.historias.lavrador.push('No Junco a terra é mole e o peixe é pouco. Mas ninguém pergunta de que clã você é.', 'Minha bisavó dizia que, depois da Guerra, o charco ficou escuro uma semana inteira.');
    VU.historias.aguadeira.push('A cisterna da Escarpa só enche com chuva. Quando não chove, a gente desce até a Fenda. Ninguém gosta.', 'Nunca atravesse sua própria sombra com a lâmina, dizia meu avô Koani. Eu nem tenho lâmina, mas não atravesso.');
    VU.historias.velho.push('Vi a Guarda subir a Escarpa com escudo novo e descer com escudo vazio. Muitas vezes.', 'Na minha juventude, os Guardiões do Véu ainda subiam toda noite. Hoje só sobem os pastores.');
    VU.historias.crianca.push('Minha avó canta uma música das lâminas. Eu finjo que tenho medo para ela cantar de novo.', 'Lá em cima tem um risco no céu! Meu pai diz que é nuvem. Não é.');
    VU.historias.mercadora.push('Cristal do Junco vale mais na capital do que aqui. Por isso aqui ninguém fica rico vendendo para vizinho.', 'Lã da Escarpa, cinza do subsolo, corda dos cordoeiros. Tudo que é bom aqui sai para longe.');
  }
})(window.V);
