window.V = window.V || {};
// Vida dos cenários 43–46 e 64: personagens, itens, documento, lojas, falas, as missões N53–N60 e
// N95–N96 (docs/CANONE_EXPANSAO.md §8.5 e §8.7) e as travas das etapas do roteiro.
// Salas em data/expansao_c5.js. Fazendeiros, estalajadeiro, apostadores, cavalariço e ajudantes Boamek
// são personagens [produção]; Oram (chefe da caravana) e os Mestres Fozag já existiam no jogo.
//
// Travas (regra: "entre X e Y" abre depois de X; a obrigatória segura a etapa Y):
//   N53 (121–122): a Resistência (etapa 122 -> 123) só conta depois do quadro da seleção; uma trava no
//        começo das Terras Ressecadas impede atravessar a tempestade à toa.
//   N56 (124–125): a Prova da Lâmina (125 -> 126) só começa depois de ouvir o Mestre da Lâmina no oásis.
//   N57 (130–131): o chefe da caravana (131 -> 132) só aceita Zero depois da fazenda.
//   N60 (134–135): os Portões (lista de chegada, 135 -> 136) só depois da noite na estalagem.
//   N95 (150–151): a quarta luta (151 -> 152) só começa depois das catacumbas. Nenhuma cura ali.
(function (V) {
  'use strict';

  // ---------- personagens (sprites do jogo com tom próprio) ----------
  V.NPCS_EXTRA = Object.assign(V.NPCS_EXTRA || {}, {
    mestre_lamina: { spr: 'comandante', filtro: 'brightness(0.78) contrast(1.15) hue-rotate(-12deg)', name: 'Mestre da Lâmina', h: 112 },
    fz_lauro: { spr: 'fazendeiro', filtro: 'hue-rotate(18deg) saturate(1.15) brightness(1.02)', name: 'Lauro, o fazendeiro', h: 100 },
    fz_ilse: { spr: 'mulher_jarra', filtro: 'hue-rotate(35deg) saturate(0.9) brightness(1.02)', name: 'Dona Ilse', h: 96 },
    fz_cira: { spr: 'menina', filtro: 'hue-rotate(25deg) saturate(1.1)', name: 'Cira', h: 78 },
    ef_cavalarico: { spr: 'menino', filtro: 'sepia(0.35) brightness(0.92)', name: 'Cavalariço', h: 88 },
    ef_carroceiro: { spr: 'carroceiro', filtro: 'hue-rotate(60deg) saturate(0.7)', name: 'Carroceiro da caravana', h: 92 },
    ef_estalajadeiro: { spr: 'fazendeiro', filtro: 'sepia(0.5) hue-rotate(-20deg) brightness(0.9)', esc: 1.06, name: 'Gusmão, o estalajadeiro', h: 102 },
    ef_apost1: { spr: 'carroceiro', filtro: 'hue-rotate(95deg) saturate(0.75) brightness(0.9)', name: 'Apostador de chapéu', h: 92 },
    ef_apost2: { spr: 'mulher_jarra', filtro: 'hue-rotate(200deg) saturate(0.6) brightness(0.9)', name: 'Apostadora', h: 94 },
    ef_apost3: { spr: 'herbalista', filtro: 'hue-rotate(-35deg) brightness(0.85)', name: 'Velho das apostas', h: 94 },
    cb_ajudante1: { spr: 'recruta', filtro: 'hue-rotate(-20deg) saturate(0.7) brightness(0.8)', name: 'Ajudante Boamek', h: 98 },
    cb_ajudante2: { spr: 'ferramenteiro', filtro: 'hue-rotate(-20deg) saturate(0.6) brightness(0.75)', name: 'Ajudante Boamek', h: 98 },
  });

  // ---------- itens ----------
  Object.assign(V.ITEMS, {
    racao_fozag: { name: 'Ração da Seleção', type: 'food', food: 30, desc: 'Carne seca e pão preto, embrulhados no pano do clã. Uma por candidato.' },
    pao_fresco: { name: 'Pão Fresco', type: 'food', food: 40, desc: 'Pão da fazenda da beira da estrada, ainda morno. Zero nunca comeu pão macio.' },
  });

  // ---------- documento ----------
  Object.assign(V.DOCS, {
    quadro_selecao: { title: 'Quadro da Seleção Final', lines: [
      'SELEÇÃO FINAL — REPRESENTANTE DO CLÃ NO TORNEIO DE VALFENDRA',
      'Candidato: 0.',
      '',
      '1. Resistência: Terras Ressecadas. Sem fogueira, sem cura.',
      '2. Caçada: a fera marcada.',
      '3. Estratégia: Corredor dos Mil Olhos.',
      '4. Prova da Lâmina: oponente designado pelo Mestre.',
      '5. Mãos Vazias.',
      '6. Sem Descanso.',
      '',
      'Aprovado em todas: parte com a caravana para Valfendra.',
    ] },
  });

  // ---------- lojas ----------
  V.LOJAS = V.LOJAS || {};
  const vende = (id, preco, est, se) => ({ id, preco, estoque: est, se });
  Object.assign(V.LOJAS, {
    fazenda: { nome: 'Fazenda do Lauro', vende: [vende('pao_fresco', 4, 6), vende('agua', 1, 8), vende('frutas_secas', 3, 5), vende('raiz_assada', 3, 4)], compra: ['food'], repoeHoras: 24 },
    estalagem: { nome: 'Balcão da Estalagem', vende: [vende('carne_assada', 7, 6), vende('pao_fresco', 4, 6), vende('agua', 2, 10), vende('peixe_defumado', 6, 4)], compra: ['food'], repoeHoras: 12 },
  });

  // ---------- falas ----------
  const L = (...t) => t;
  const Z = (text) => ({ who: null, text });          // narração (Zero não fala)
  V.FALAS = V.FALAS || {};
  Object.assign(V.FALAS, {
    // 43. Acampamento da Seleção
    tp_mestre: [
      { se: { missao: 'N53', estado: 'nao_feita' }, linhas: L('Candidato zero. Antes de atravessar, leia o quadro da seleção.', 'Ninguém começa uma prova sem saber qual é a última.'), faz: { inicia: 'N53' } },
      { se: { semFlag: 'tp_racao' }, linhas: L('Leu. Agora a ração, com o intendente. Uma só.'), faz: { inicia: 'N54' } },
      { linhas: L('Vá. As Terras Ressecadas não esperam ninguém.') },
    ],
    tp_intendente: [
      { se: { semFlag: 'tp_racao' }, linhas: L('Uma ração por candidato: o cantil ou o pano de comida. Escolha.', 'A outra fica aqui. Não tem segunda.'), faz: { inicia: 'N54' } },
      { se: { flag: 'tp_racao_agua' }, linhas: L('Água. Vai sentir fome antes do fim.') },
      { linhas: L('Comida. Vai sentir sede antes do fim.') },
    ],
    tp_racao_agua: [{ se: { semFlag: 'tp_racao' }, linhas: L(Z('Zero pega o cantil. O pano de comida fica na caixa, e o intendente fecha a tampa.')),
      faz: [{ inicia: 'N54' }, { da: 'agua' }, { flag: ['tp_racao', 'tp_racao_agua'] }, { obj: ['N54', 'escolha'] }] }],
    tp_racao_comida: [{ se: { semFlag: 'tp_racao' }, linhas: L(Z('Zero pega o pano de comida. O cantil fica no barril, e o intendente fecha a tampa.')),
      faz: [{ inicia: 'N54' }, { da: 'racao_fozag' }, { flag: ['tp_racao', 'tp_racao_comida'] }, { obj: ['N54', 'escolha'] }] }],
    tp_candidato: [{ linhas: L('Eu reprovei na Lâmina no ciclo passado. Este ano só olho.', 'Dizem que você atravessou o Campo sozinho. Eu não atravessava nem com o clã inteiro.') }],
    // 44. Oásis da Provação
    tp_mestre_lamina: [
      { se: { missao: 'N56', estado: 'nao_feita' }, linhas: L('Chegou ao fim do corredor e ainda achou o desvio. Bom. Sente na sombra e escute.',
        'Prova da Lâmina: só a Katana Rubi. Um duelo formal, até um dos dois não levantar.', 'O oponente é designado pelo Mestre. Ele tem nome. É tudo o que você precisa saber.'),
        faz: [{ inicia: 'N56' }, { obj: ['N56', 'mestre'] }] },
      { se: { missao: 'N55', estado: 'feita' }, uma: true, linhas: L(Z('O Mestre escreve no caderno sem olhar para Zero: "O sujeito encontrou água não designada."'), 'Não é trapaça. É estratégia. Anotado.') },
      { linhas: L('A Praça dos Duelos é adiante. O Oficial espera.') },
    ],
    // 45. Fazenda da Beira-Estrada
    fz_lauro: [
      { se: { missao: 'N57', estado: 'nao_feita' }, linhas: L('Mais um da caravana? Hoje passa gente o dia inteiro.', 'Olhe o trigo, menino. Alto assim, só neste ano. Depois passe aqui, que tem pão para a estrada.'),
        faz: [{ inicia: 'N57' }, { obj: ['N57', 'lauro'] }] },
      { se: { missao: 'N58', estado: 'nova' }, linhas: L('Uns bichos do deserto vieram atrás da caravana. Estão no fundo do trigal, comendo o que acham.', 'Se der cabo deles, eu pago. E vendo comida pelo preço de vizinho.'), faz: { inicia: 'N58' } },
      { se: { missao: 'N58', estado: 'ativa' }, linhas: L('Ainda tem bicho no fundo do trigal. Ouço daqui.') },
      { linhas: L('Os bichos sumiram. Para você, comida pelo preço de vizinho.'), faz: { loja: 'fazenda' } },
    ],
    fz_ilse: [{ linhas: L('Você é tão magro. Lá de onde você vem não tem comida?', Z('Zero não responde. Ela põe um pedaço de queijo na mão dele, sem perguntar mais nada.')) }],
    fz_cira: [{ linhas: L('Você vai lutar na capital? Meu pai diz que lá tem uma arena maior que o nosso campo.', 'Eu nunca fui. Volta e me conta?') }],
    // 46. Estalagem da Encruzilhada
    ef_cavalarico: [{ linhas: L('Os cavalos da caravana dormem aqui. Os viajantes, lá dentro.', 'Quem não tem quarto dorme com os cavalos. Eles não reclamam.') }],
    ef_carroceiro: [{ linhas: L('Amanhã cedo, estrada. A capital fica a um dia. Hoje, sopa.') }],
    ef_estalajadeiro: [
      { se: { missao: 'N60', estado: 'nao_feita', semFlag: 'ef_pediu' }, linhas: L('Estalagem da Encruzilhada. Um quarto? Para criança sozinha, não.', 'Aqui criança só dorme se um adulto responder por ela. Regra da casa.'),
        faz: [{ inicia: 'N60' }, { flag: 'ef_pediu' }, { obj: ['N60', 'estalajadeiro'] }] },
      { se: { missao: 'N60', estado: 'nao_feita' }, linhas: L('Ache um adulto que responda por você. Senão, é o estábulo.') },
      { linhas: L('O quarto é a porta do fundo. A caravana sai ao amanhecer.'), faz: { loja: 'estalagem' } },
    ],
    ef_oram: [
      { se: { flag: 'ef_pediu', missao: 'N60', estado: 'ativa' }, linhas: L('O Gusmão não quer te dar quarto? Deixa comigo.',
        'Gusmão! O menino Fozag viaja na minha caravana. Eu respondo por ele. Ponha o quarto na minha conta.',
        { who: 'Gusmão, o estalajadeiro', text: 'Se o Oram responde, está respondido. A chave é sua, garoto. Porta do fundo.' }), faz: { obj: ['N60', 'chefe'] } },
      { se: { missao: 'N60', estado: 'nao_feita' }, linhas: L('Comeu? Amanhã cedo a gente chega na capital. Peça um quarto ao Gusmão, no balcão.'), faz: { inicia: 'N60' } },
      { linhas: L('Durma. A capital não espera quem acorda tarde.') },
    ],
    ef_apost: [{ linhas: L('Sente longe, menino. Aqui se fala de dinheiro. Se quiser ouvir, ouça calado.') }],
    // 64. Catacumbas do Coliseu
    cb_ajudante1: [
      { se: { missao: 'N95', estado: 'ativa' }, linhas: L('Quarta luta. Dizem que ela muda a cada fase: katana, adaga, mãos vazias.',
        'Leve as duas lâminas. O que faltar, o clã empresta. No cabide você troca o resto.'), faz: { evento: 'cb_armas' } },
      { se: { missao: 'N95', passoMax: 151 }, linhas: L('Armas prontas. Agora suba. O juiz não espera.') },
      { linhas: L('Aqui embaixo só passa competidor. E ninguém fica muito tempo.') },
    ],
    cb_ajudante2: [{ linhas: L('Água? Pano? Unguento? Nada disso.', 'Ordem do juiz: entre a terceira e a quarta luta ninguém cura ninguém. Quem desce, sobe do mesmo jeito.') }],
  });

  // ---------- missões N53–N60, N95–N96 ----------
  const M = (id, titulo, obrig, entre, desc, objetivos, recompensa, extra) => Object.assign({ id, titulo, obrig, entre, desc, objetivos, recompensa }, extra || {});
  const o = (id, tipo, texto, extra) => {
    const r = Object.assign({ id, tipo, texto }, extra || {});
    if (tipo === 'entregar' && !r.alvo) r.alvo = 'c5_' + id;      // só o próprio gesto conta (nunca um 'entregar' qualquer do mundo)
    if (!r.se && typeof r.alvo === 'string') {
      if (tipo === 'examinar') r.se = { feito: 'visto_' + r.alvo };
      else if (tipo === 'escuta') r.se = { feito: 'escuta_' + r.alvo };
      else if (tipo === 'doc') r.se = { doc: r.alvo };
    }
    return r;
  };
  V.MISSOES = V.MISSOES || {};
  Object.assign(V.MISSOES, {
    N53: M('N53', 'Quadro da Seleção', true, [122, 123], 'Ler o quadro da seleção final no Acampamento da Seleção, antes de atravessar as Terras Ressecadas.',
      [o('quadro', 'doc', 'Ler o quadro da seleção', { alvo: 'quadro_selecao' })], { xp: 40 }, { auto: true, sala: 'tp_acampamento' }),
    N54: M('N54', 'Água Contada', false, [122, 123], 'Escolher a ração da travessia: o cantil ou a comida. A outra fica no acampamento.',
      [o('escolha', 'entregar', 'Escolher a ração')], { toast: 'A outra ração fica no acampamento.' }),
    N55: M('N55', 'Água de Ninguém', false, [125, 126], 'Achar a água fora do plano da prova e beber no oásis.',
      [o('agua', 'zona', 'Beber no oásis', { alvo: 'oasis_agua' })], [{ evento: 'tp_oasis_bebe' }, { xp: 60 }], { auto: true, sala: 'tp_oasis' }),
    N56: M('N56', 'O Mestre da Lâmina', true, [125, 126], 'Saber as regras da Prova da Lâmina com o Mestre, no oásis do desvio.',
      [o('mestre', 'entregar', 'Ouvir o Mestre da Lâmina')], { xp: 30 }),
    N57: M('N57', 'Trigo Alto', true, [131, 132], 'Conhecer a fazenda da beira da estrada: falar com o fazendeiro e ver a plantação.',
      [o('lauro', 'entregar', 'Falar com o fazendeiro'), o('trigal', 'examinar', 'Examinar a plantação', { alvo: 'trigal' })],
      [{ da: 'pao_fresco' }, { toast: 'Lauro: "Pão de hoje. Para a estrada."' }], { auto: true, sala: 'ef_fazenda' }),
    N58: M('N58', 'Pragas do Deserto', false, [131, 132], 'Matar os carniceiros que seguiram a caravana até o fundo do trigal.',
      [o('carn', 'matou', 'Derrotar três carniceiros na fazenda', { alvo: 'carniceiro', n: 3, sala: 'ef_fazenda' })], [{ ouro: 40 }, { toast: 'O fazendeiro passa a vender comida barata.' }]),
    N59: M('N59', 'Mesa dos Apostadores', false, [135, 136], 'Ouvir as previsões dos três apostadores do salão da estalagem.',
      [o('a1', 'escuta', 'O apostador de chapéu', { alvo: 'escuta_aposta1' }), o('a2', 'escuta', 'A apostadora', { alvo: 'escuta_aposta2' }), o('a3', 'escuta', 'O velho das apostas', { alvo: 'escuta_aposta3' })],
      { xp: 30 }, { auto: true, sala: 'ef_taverna' }),
    N60: M('N60', 'Um Quarto para a Noite', true, [135, 136], 'Conseguir onde dormir na Estalagem da Encruzilhada: o estalajadeiro e o chefe da caravana, que responde pelo garoto.',
      [o('estalajadeiro', 'entregar', 'Pedir um quarto ao estalajadeiro'), o('chefe', 'entregar', 'O chefe da caravana responde por Zero')],
      { toast: 'Um quarto na estalagem: descanse e salve. A caravana segue para a capital ao amanhecer.' }),
    N95: M('N95', 'Corredor dos Competidores', true, [151, 152], 'Descer às catacumbas e escolher as armas para a quarta luta: katana e adaga (o clã empresta a que faltar). Nenhuma cura.',
      [o('armas', 'entregar', 'Katana e adaga prontas para a quarta luta', { local: { sala: 'cb_catacumbas', tx: 18 } })], { toast: 'Armas prontas. Nenhuma cura: volte à arena e fale com o juiz.' }),
    N96: M('N96', 'Do Outro Lado da Grade', false, [151, 152], 'Ouvir, pela grade das catacumbas, a plateia de outra luta.',
      [o('grade', 'escuta', 'Ouvir pela grade', { alvo: 'escuta_grade' })], { xp: 20 }, { auto: true, sala: 'cb_catacumbas', abre: { passoMax: 151 } }),
  });

  // ---------- eventos ----------
  const EV = V.EVENTS, TK = V.TALK;
  const MS = () => V.missoes;
  const feita = (G, id) => MS().estado(G.S, id) === 'feita';
  const aponta = (G, id) => { if (MS().estado(G.S, id) === 'nova') MS().inicia(G, id); };
  const maisFala = (G, linhas) => { if (G.dialog && G.dialog.lines) G.dialog.lines.push(...linhas); else G.say(linhas); };
  // o quadro da seleção (N53)
  EV.tp_quadro = function (G) { V.acao(G, { doc: 'quadro_selecao' }); };
  // a água do oásis: Zero bebe até não aguentar mais (N55)
  EV.tp_oasis_bebe = function (G) { G.S.thirst = 100; G.say([{ text: 'Água fria, fora de qualquer plano. Zero bebe até não aguentar mais.' }]); };
  // empurra Zero para antes da trava, sem dano
  const recua = (G, z) => { const P = G.player; P.x = z.x - P.w - 10; P.vx = 0; };
  // começo das Terras Ressecadas: sem o quadro, o Mestre segura o candidato (N53)
  EV.tp_trava_quadro = function (G, z) {
    if (feita(G, 'N53') || G.S.step < 122 || G.S.flags.prov_a_ok) return;
    recua(G, z); aponta(G, 'N53');
    G.say([{ who: 'Mestre', text: 'O quadro primeiro. Ninguém atravessa sem saber o que vem. O acampamento é logo ali atrás.' }]);
  };
  // fim do Acampamento do Torneio: Oram segura a caravana até a noite na estalagem (N60)
  EV.ef_trava_portao = function (G, z) {
    if (feita(G, 'N60') || G.S.step < 135 || !G.S.flags.apostas_ok || G.S.flags.leu_lista_chegada) return;
    recua(G, z); aponta(G, 'N60');
    G.say([{ who: 'Oram', text: 'De noite os portões da capital não abrem para ninguém. A caravana dorme na Estalagem da Encruzilhada, aqui atrás. Amanhã cedo, a gente segue.' }]);
  };
  // catacumbas: katana e adaga para a quarta luta; o clã empresta a que faltar (N95)
  EV.cb_armas = function (G) {
    if (V.colLamina) V.colLamina(G);
    MS().avanca(G, 'N95', 'armas', 1);
  };

  // ---------- travas das etapas (as funções originais ficam em .original) ----------
  const embrulha = (tab, k, fn) => { const orig = tab[k]; if (!orig) return; tab[k] = function (G, ent) { return fn(G, ent, orig); }; tab[k].original = orig; };
  // 121 -> 122: o Mestre aponta o quadro do acampamento
  embrulha(EV, 'prov_inicio', (G, z, orig) => {
    const r = orig(G, z);
    if (!feita(G, 'N53')) { aponta(G, 'N53'); maisFala(G, [{ who: 'Mestre', text: 'Antes: o Acampamento da Seleção, logo à frente. Leia o quadro e pegue a sua ração.' }]); }
    return r;
  });
  // 122 -> 123: a Resistência só conta com o quadro lido
  embrulha(EV, 'resistencia_ok', (G, z, orig) => {
    if (!feita(G, 'N53')) { if (z && z.id) { G.S.flags['ev_' + z.id] = false; recua(G, z); } aponta(G, 'N53'); G.say([{ who: 'Mestre', text: 'Sem ler o quadro, a travessia não conta. Volte ao acampamento.' }]); return; }
    return orig(G, z);
  });
  // 124 -> 125: no fim do corredor, o desvio do oásis
  embrulha(EV, 'estrategia_ok', (G, z, orig) => {
    const r = orig(G, z);
    if (!feita(G, 'N56')) { aponta(G, 'N56'); maisFala(G, [{ text: 'Entre as rochas, no fim do corredor, um desvio. Alguém espera lá dentro: um Mestre, sentado na sombra.' }]); }
    return r;
  });
  // 125 -> 126: a Prova da Lâmina só começa depois do Mestre da Lâmina
  embrulha(TK, 'prov_instrutor', (G, ent, orig) => {
    const f = G.S.flags;
    if (!f.lamina_ok && !feita(G, 'N56') && !G.ents.some((e) => e.id === 'pd_1' && !e.dead)) {
      aponta(G, 'N56');
      G.say([{ who: 'Oficial', text: 'A Prova da Lâmina tem regras, e quem as diz é o Mestre da Lâmina. Ele espera no oásis, no desvio do fim do corredor. Volte depois.' }]);
      return;
    }
    return orig(G, ent);
  });
  // 130 -> 131: a fazenda ao lado da estrada
  embrulha(EV, 'outro_mundo', (G, z, orig) => {
    const r = orig(G, z);
    if (!feita(G, 'N57')) { aponta(G, 'N57'); maisFala(G, [{ text: 'Ao lado da estrada, uma porteira aberta e um campo dourado que balança. Alguém planta aquilo de propósito.' }]); }
    return r;
  });
  // 131 -> 132: o chefe da caravana manda conhecer a fazenda antes
  embrulha(TK, 'cv_chefe', (G, ent, orig) => {
    const f = G.S.flags;
    if (f.outro_ok && !f.caravana && !feita(G, 'N57')) {
      aponta(G, 'N57');
      G.say([{ who: 'Oram', text: 'Antes de sair andando com a caravana: a fazenda da beira da estrada, ali atrás. O Lauro tem pão para a viagem. Vá conhecer e volte.' }]);
      return;
    }
    return orig(G, ent);
  });
  // 134 -> 135: anoitece no acampamento; a caravana para na estalagem
  embrulha(EV, 'quadro_apostas', (G, z, orig) => {
    const antes = !!G.S.flags.apostas_ok, r = orig(G, z);
    if (!antes && G.S.flags.apostas_ok && !feita(G, 'N60')) { aponta(G, 'N60'); maisFala(G, [{ who: 'Oram', text: 'Anoiteceu. A caravana para na Estalagem da Encruzilhada, aqui no fim do acampamento. Arrume um quarto: amanhã a gente chega na capital.' }]); }
    return r;
  });
  // 150 -> 151 -> 152: depois de Gareth, as catacumbas; a quarta luta só depois delas
  embrulha(EV, 'col_baixa', (G, e, orig) => {
    const f = G.S.flags;
    if ((f.luta_n || 0) + 1 !== 3 || feita(G, 'N95')) return orig(G, e);
    f.luta_n = 3; G.arenaFight = false; G.arenaFoe = null; G.frenzy = 0;
    G.advance(151);
    G.say([{ who: 'Juiz', text: 'Gareth Aron está fora. Sem pausa e sem cura: desça às catacumbas, pegue as armas da quarta luta e volte. A grade está aberta.' }], () => aponta(G, 'N95'));
  });
  embrulha(TK, 'col_juiz', (G, ent, orig) => {
    const f = G.S.flags;
    if ((f.luta_n || 0) === 3 && G.S.step < 152) {
      if (!feita(G, 'N95')) { aponta(G, 'N95'); G.say([{ who: 'Juiz', text: 'As catacumbas primeiro. Katana e adaga: a quarta luta pede as duas. A grade é ali, no fundo da arena.' }]); return; }
      G.advance(152); if (V.colLamina) V.colLamina(G);
    }
    return orig(G, ent);
  });
})(window.V);
