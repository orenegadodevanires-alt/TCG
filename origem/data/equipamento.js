window.V = window.V || {};
// Equipamento de Zero (estrutura estudada em Rusty Axe: docs/ESTUDO_EQUIPAMENTO_RUSTY_AXE.md; nomes,
// números e arte são nossos). Vestir NÃO muda a aparência de Zero: a tela da bolsa mostra o que ele
// usa e o grau de cada peça.
//
// Espaços (o índice segue o estudo: 0 cabeça ... 10 anel extra). Arma e segunda arma usam as armas do
// jogo (assets/armas); as outras peças usam ícones provisórios até a atualização de arte
// (assets/equip/atlas.js: basta listar a imagem de uma peça para ela substituir o ícone provisório).
(function (V) {
  'use strict';
  V.EQUIP_SLOTS = [
    { id: 'cabeca', nome: 'Cabeça' },          // 0  capuz, máscara
    { id: 'torso', nome: 'Túnica' },           // 1
    { id: 'pernas', nome: 'Calças' },          // 2
    { id: 'maos', nome: 'Faixas de mão' },     // 3
    { id: 'anel', nome: 'Anel' },              // 4
    { id: 'cinto', nome: 'Cinto' },            // 5
    { id: 'amuleto', nome: 'Amuleto' },        // 6
    { id: 'arma', nome: 'Arma' },              // 7  (arma equipada: S.equip)
    { id: 'arma2', nome: 'Segunda arma' },     // 8  (reserva: S.equip2; entra sozinha quando a primeira quebra)
    { id: 'botas', nome: 'Botas' },            // 9
    { id: 'anel2', nome: 'Anel extra' },       // 10
  ];
  // graus (os mesmos nomes de raridade das armas): cor do texto e da moldura do espaço
  V.GRAUS = {
    comum: { nome: 'Comum', cor: '#c9c2b2', fundo: '#3a362e', i: 0 },
    incomum: { nome: 'Incomum', cor: '#6fc46a', fundo: '#1f3a1e', i: 1 },
    rara: { nome: 'Rara', cor: '#5b9be6', fundo: '#18294a', i: 2 },
    especial: { nome: 'Especial', cor: '#b277e8', fundo: '#2f1a46', i: 3 },
    lendaria: { nome: 'Lendária', cor: '#f0973a', fundo: '#4a2810', i: 4 },
  };
  // atributos das peças (somados por espaço, sem bônus de conjunto) e o teto de cada um
  V.EQUIP_ATRIB = {
    def: { nome: 'Defesa', suf: '%', teto: 30, desc: 'menos dano recebido' },
    vida: { nome: 'Vida', suf: '', teto: 999, desc: 'vida máxima' },
    dano: { nome: 'Dano', suf: '%', teto: 25, desc: 'dano dos golpes' },
    vel: { nome: 'Velocidade', suf: '%', teto: 10, desc: 'corrida' },
    certeiro: { nome: 'Golpe certeiro', suf: '%', teto: 10, desc: 'chance de golpe 1,5x' },
  };

  // materiais da forja (não ocupam a bolsa; contados em S.mats)
  Object.assign(V.MATS, {
    fragmento: { name: 'Fragmento de Metal' },
    liga: { name: 'Liga Temperada' },
    brasa: { name: 'Brasa Viva' },
    nucleo_fera: { name: 'Núcleo de Fera' },
  });
  Object.assign(V.ITEMS, {
    fragmento: { name: 'Fragmento de Metal', type: 'material', mat: true, valor: 2, preco: 7, desc: 'Sobra de lâmina e fivela. A forja usa no primeiro fio.' },
    liga: { name: 'Liga Temperada', type: 'material', mat: true, valor: 6, preco: 22, desc: 'Metal já batido e esfriado. Para o aprimoramento médio.' },
    brasa: { name: 'Brasa Viva', type: 'material', mat: true, valor: 14, desc: 'Um carvão que não apaga. Só sai de peça muito boa ou de fera grande.' },
    nucleo_fera: { name: 'Núcleo de Fera', type: 'material', mat: true, valor: 20, desc: 'O caroço quente que as feras grandes deixam ao cair. Sem ele, nenhum ferreiro passa do +3.' },
  });

  // ---------- peças ----------
  // slot, grau, nivel (requisito), atributos base, cor (ícone provisório), valor (venda), preco (compra)
  const P = (id, nome, slot, grau, nivel, at, cor, desc, extra) => {
    const mul = { comum: 1, incomum: 2.2, rara: 4.5, especial: 7, lendaria: 12 }[grau];
    V.ITEMS[id] = Object.assign({ name: nome, type: 'equip', slot, grau, nivel, at, cor, desc, unico: true,
      valor: Math.round((3 + nivel * 2) * mul), preco: Math.round((3 + nivel * 2) * mul * 3) }, extra || {});
  };
  // cabeça
  P('eq_capuz_linho', 'Capuz de Linho', 'cabeca', 'comum', 1, { def: 2 }, '#b9a27a', 'Pano grosso contra o sol. Não segura golpe, mas ajuda.');
  P('eq_mascara_areia', 'Máscara de Areia', 'cabeca', 'incomum', 4, { def: 3, vida: 6 }, '#a8865a', 'Couro fino com tela nos olhos. Feita para tempestade de areia.');
  P('eq_capuz_sentinela', 'Capuz de Sentinela', 'cabeca', 'rara', 9, { def: 5, vida: 10 }, '#6a6f78', 'Capuz forrado de malha. Usado nas guaritas.');
  P('eq_mascara_fera', 'Máscara de Casca', 'cabeca', 'especial', 7, { def: 6, dano: 3 }, '#7a4aa0', 'Feita da casca que o Guardião das Ruínas deixou cair.');
  P('eq_capuz_vento_rubro', 'Capuz do Vento Rubro', 'cabeca', 'lendaria', 15, { def: 8, vida: 16, dano: 3 }, '#a8323a', 'Ninguém sabe quem costurou. O vento parece desviar dele.');
  // túnica
  P('eq_tunica_retalhos', 'Túnica de Retalhos', 'torso', 'comum', 1, { def: 3, vida: 5 }, '#9a8662', 'Pedaços de pano de várias cores, costurados com pressa.');
  P('eq_tunica_couro', 'Túnica de Couro', 'torso', 'incomum', 4, { def: 5, vida: 8 }, '#8a5e36', 'Couro curtido no sal. Duro no começo, macio depois.');
  P('eq_couraca_fozag', 'Couraça de Patrulha', 'torso', 'rara', 9, { def: 8, vida: 14 }, '#5c6270', 'Placas pequenas presas em couro. Pesada, mas segura.');
  P('eq_manto_brasa', 'Manto de Brasa', 'torso', 'lendaria', 14, { def: 11, vida: 24 }, '#c05a22', 'Tecido escuro que guarda calor por dentro.');
  // calças
  P('eq_calca_lona', 'Calças de Lona', 'pernas', 'comum', 1, { def: 2 }, '#8a7a5a', 'Lona de tenda velha. Aguenta espinho.');
  P('eq_calca_reforcada', 'Calças Reforçadas', 'pernas', 'incomum', 5, { def: 3, vel: 2 }, '#6e5a3e', 'Joelhos com couro dobrado. Correr não rasga.');
  P('eq_calca_patrulha', 'Calças de Patrulha', 'pernas', 'rara', 10, { def: 5, vel: 3 }, '#4e5560', 'Corte de soldado, leves e firmes.');
  // faixas de mão
  P('eq_faixas_pano', 'Faixas de Pano', 'maos', 'comum', 1, { certeiro: 1 }, '#cbbd9c', 'Enrolar a mão ajuda a não soltar a arma.');
  P('eq_faixas_couro', 'Faixas de Couro', 'maos', 'incomum', 4, { certeiro: 2, dano: 1 }, '#9a6a3e', 'Tiras de couro cru, apertadas no punho.');
  P('eq_luvas_garra', 'Luvas de Garra', 'maos', 'rara', 9, { certeiro: 4, dano: 2 }, '#5a5248', 'Luvas com pontas de garra costuradas nos dedos.');
  P('eq_faixas_rubras', 'Faixas da Cisterna', 'maos', 'especial', 6, { certeiro: 5, dano: 2 }, '#3e7a8a', 'Escamas do Leviatã trançadas em faixa. Nunca secam.');
  // anéis (servem no Anel e no Anel extra)
  P('eq_anel_osso', 'Anel de Osso', 'anel', 'comum', 2, { dano: 2 }, '#e0d6bc', 'Um aro lixado de osso. Dá firmeza ao golpe.');
  P('eq_anel_cobre', 'Anel de Cobre', 'anel', 'incomum', 5, { vida: 8 }, '#c07a3e', 'Cobre batido. Esquenta na mão quando há perigo, dizem.');
  P('eq_anel_safira', 'Anel de Safira', 'anel', 'rara', 10, { dano: 4, certeiro: 1 }, '#4a7ad0', 'Pedra azul pequena num aro de prata.');
  P('eq_anel_olho', 'Anel do Coletivo', 'anel', 'especial', 8, { dano: 5, vida: 10 }, '#8a4ab0', 'Um olho de vidro preso num aro. Às vezes parece piscar.');
  P('eq_anel_sol', 'Anel do Sol Enterrado', 'anel', 'lendaria', 15, { dano: 7, vida: 12, certeiro: 2 }, '#e8b040', 'Ouro velho achado em areia funda.');
  // cinto
  P('eq_cinto_corda', 'Cinto de Corda', 'cinto', 'comum', 1, { vida: 6 }, '#a89064', 'Corda trançada. Segura a calça e a coragem.');
  P('eq_cinto_caravana', 'Cinto de Caravana', 'cinto', 'incomum', 5, { vida: 10, def: 1 }, '#7a5230', 'Largo, com bolsos pequenos. De quem anda longe.');
  P('eq_cinto_guarda', 'Cinto da Guarda', 'cinto', 'rara', 10, { vida: 16, def: 2 }, '#50545e', 'Fivela de ferro com marca de guarnição.');
  // amuleto
  P('eq_amuleto_dente', 'Amuleto de Dente', 'amuleto', 'comum', 2, { dano: 2 }, '#e8e0c8', 'Um dente de lobo num cordão.');
  P('eq_amuleto_areia', 'Amuleto de Vidro de Areia', 'amuleto', 'incomum', 6, { dano: 3, vel: 1 }, '#d8c070', 'Vidro que o raio fez na duna.');
  P('eq_amuleto_selo', 'Amuleto do Selo Velho', 'amuleto', 'rara', 11, { dano: 5, vida: 8 }, '#7a8a9a', 'Um selo de metal sem nome, gasto de tanto ser tocado.');
  P('eq_amuleto_fera', 'Amuleto da Fera Marcada', 'amuleto', 'especial', 10, { dano: 6, vida: 12, certeiro: 1 }, '#b0303a', 'A marca da fera, gravada em osso.');
  // botas
  P('eq_sandalias', 'Sandálias de Couro', 'botas', 'comum', 1, { vel: 2 }, '#a07a4a', 'Sola fina. Melhor que pé no chão quente.');
  P('eq_botas_couro', 'Botas de Couro', 'botas', 'incomum', 4, { vel: 3, def: 1 }, '#7a4e2a', 'Cano curto, costura dupla.');
  P('eq_botas_duna', 'Botas de Duna', 'botas', 'rara', 9, { vel: 5, def: 2 }, '#c09a5a', 'Sola larga que não afunda na areia.');
  P('eq_botas_vento', 'Botas do Alfa', 'botas', 'especial', 8, { vel: 6, def: 3 }, '#6a3a2a', 'Pele do Alfa, curtida. Quem calça corre como ele corria.');

  // ---------- de onde vêm ----------
  // lojas: os ferreiros vendem e compram peças; o Barracão de Oram troca as mais simples por carne
  const vende = (loja, itens, compra, se) => {
    const L = V.LOJAS && V.LOJAS[loja]; if (!L) return;
    for (const [id, estoque, preco] of itens) if (!L.vende.some((v) => v.id === id)) L.vende.push(Object.assign({ id, estoque }, preco != null ? { preco } : {}, se ? { se } : {}));
    if (compra && Array.isArray(L.compra) && !L.compra.includes('equip')) L.compra.push('equip');
  };
  vende('troca_oram', [['eq_capuz_linho', 1, 3], ['eq_sandalias', 1, 3], ['eq_cinto_corda', 1, 3]], false, { flag: 'mis_N07' });   // a troca só abre com a N07
  vende('forja_qadir', [['eq_tunica_retalhos', 2], ['eq_calca_lona', 2], ['eq_faixas_pano', 2], ['eq_anel_osso', 2], ['eq_amuleto_dente', 2],
    ['eq_mascara_areia', 1], ['eq_tunica_couro', 1], ['eq_botas_couro', 1], ['fragmento', 6]], true);
  vende('forja_fortaleza', [['eq_faixas_couro', 2], ['eq_calca_reforcada', 2], ['eq_anel_cobre', 2], ['eq_cinto_caravana', 2], ['eq_amuleto_areia', 2],
    ['fragmento', 8], ['liga', 3]], true);
  vende('ferreiro_boamek', [['eq_capuz_sentinela', 1], ['eq_couraca_fozag', 1], ['eq_calca_patrulha', 1], ['eq_luvas_garra', 1], ['eq_anel_safira', 1],
    ['eq_cinto_guarda', 1], ['eq_amuleto_selo', 1], ['eq_botas_duna', 1], ['fragmento', 10], ['liga', 5]], true);
  vende('olho_de_ferro', [['eq_manto_brasa', 1], ['eq_capuz_vento_rubro', 1], ['eq_anel_sol', 1]], true);

  // chefes: na primeira vitória deixam uma peça própria; toda vitória sobre chefe deixa Núcleo e Brasa
  V.EQUIP_CHEFES = { leviata: 'eq_faixas_rubras', casca_roxa: 'eq_mascara_fera', colosso: 'eq_botas_vento', coletivo: 'eq_anel_olho', fera_marcada: 'eq_amuleto_fera' };

  // bancadas da forja (aprimorar e desmanchar) ao lado de cada ferreiro
  const bancada = (sala, tx, fz, se) => {
    const R = V.ROOMS && V.ROOMS[sala]; if (!R || R.entities.some((e) => e.id === 'bancada_' + fz)) return;
    R.entities.push(Object.assign({ type: 'ponto', id: 'bancada_' + fz, tx, ty: 10, label: 'Bancada da forja (aprimorar e desmanchar)',
      linhas: ['Bigorna, lima e fogo. Aqui se aprimora uma arma ou peça, ou se desmancha o que não serve mais.'], faz: { forja: fz } }, se ? { se } : {}));
  };
  bancada('forja', 11, 'qadir');
  bancada('fort_forja', 18, 'fortaleza');
  bancada('vf_forjas', 15, 'boamek', { aberto: 'forja_boamek' });

  // ---------- forja: aprimorar (+1 a +5, sem chance de falha) e desmanchar (com prévia) ----------
  // custo do nível n (1..5): materiais fixos + ouro pelo nível de requisito e pelo grau
  V.FORJA = {
    ferreiros: {
      qadir: { nome: 'Bancada de Qadir', loja: 'forja_qadir', max: 3 },
      fortaleza: { nome: 'Bancada da Forja da Fortaleza', loja: 'forja_fortaleza', max: 4 },
      boamek: { nome: 'Bancada da Guilda Boamek', loja: 'ferreiro_boamek', max: 5 },
    },
    mats: [null, { fragmento: 2 }, { fragmento: 4 }, { fragmento: 4, liga: 1 }, { liga: 2, nucleo_fera: 1 }, { liga: 3, brasa: 1, nucleo_fera: 1 }],
    ouroBase: (nivel, grau, n) => Math.round((6 + nivel * 2) * n * (1 + 0.3 * ((V.GRAUS[grau] || V.GRAUS.comum).i))),
    ganhoArma: 0.08,      // +8% do dano base por nível
    ganhoPeca: 0.15,      // +15% de cada atributo base por nível (arredondado para cima)
    // materiais que os monstros deixam (lido por src/equipamento.js ao matar): chefe sempre, subchefe sempre, comum com chance
    dropsMonstros: { chefe: { nucleo_fera: 1, brasa: 1 }, subchefe: { liga: 1 }, comum: { fragmento: 1 }, chanceComum: 0.22 },
    desmancha: { comum: { fragmento: 2 }, incomum: { fragmento: 3 }, rara: { fragmento: 2, liga: 1 }, especial: { liga: 2 }, lendaria: { liga: 2, brasa: 1 } },
  };

  // =====================================================================================================
  // MÃOS, ESPADA DE DUAS MÃOS, ARCOS E FLECHAS (prompt 6, parte de dados/regras/economia)
  // Números nossos. Regra de ocupação lida por src/equipamento.js (EQ.duasMaos) e pelo combate (Equipe 1):
  // duas mãos = maos === 2 ou cat em ['arco', 'espada2m', 'lanca'].
  // =====================================================================================================
  const CAT = V.ARMAS_CATALOGO || [], POR = V.ARMAS_CATALOGO_POR_ID || {};
  // ---------- classificação individual (pelo desenho de cada arma) ----------
  // machados: os de lâmina única e cabo curto são de uma mão; cabeça dupla, cutelo grande e cabo de gaiola, duas
  V.MAOS_ARMAS = {
    machado_carcomido: 1, machadinha_de_lenha: 1, machado_de_lenhador: 1, machado_de_picao: 1, machado_da_caveira: 1,
    machado_de_acougueiro: 1, machado_lanca_esguio: 1,
    machado_da_gaiola: 2, machado_de_ossos_negros: 2, cutelo_do_ossario: 2, machado_duplo_carmesim: 2, machado_duplo_gravado: 2, machado_do_selo_infernal: 2,
    // espadas longas (folha de Lâminas): as três maiores e mais pesadas viram espada de duas mãos
    espada_da_cruz_de_espinhos: 2, espada_da_vigilia_rubra: 2, espada_do_pomo_dourado: 2,
    espada_do_escolta: 1, espada_de_lamina_fina: 1,
  };
  // lanças: todas as treze da folha são hastes longas (140–160 px, cabo a 30% do pé) -> duas mãos
  for (const c of CAT) if (c.categoria === 'lanca') V.MAOS_ARMAS[c.id] = 2;
  // espada de duas mãos: categoria própria, mais dano/alcance/empurrão, golpe mais lento (compensa perder a 2ª arma)
  for (const id of ['espada_da_cruz_de_espinhos', 'espada_da_vigilia_rubra', 'espada_do_pomo_dourado']) {
    const c = POR[id]; if (!c || c.categoria === 'espada2m') continue;
    c.categoria = 'espada2m'; c.dano = Math.round(c.dano * 1.15); c.alcance += 8; c.velocidade = Math.max(12, c.velocidade - 1);
    c.combate = Object.assign({}, c.combate, { hh: (c.combate.hh || 44) + 4, push: (c.combate.push || 230) + 30, stun: Math.round(((c.combate.stun || 0.34) + 0.04) * 100) / 100 });
  }

  // ---------- flechas (munição; empilha até 99 por espaço) ----------
  // V.FLECHAS: tipos de munição. A flecha comum continua com o id 'flecha' (saves antigos, lojas, drops e
  // missões da operação anterior usam esse id). As especiais (Operação 07, Equipe C) usam os estados que já
  // existem no combate (src/tecnicas.js: veneno, lento, sangra, atordoa, cego) e uma queimadura curta
  // (src/arco.js, mesmo molde do veneno: tira vida com o tempo e nunca dá o golpe final).
  //   dano: soma ao dano do disparo; mult: multiplica; fura: alvos a mais que a flecha atravessa;
  //   efeito: [estado, segundos, chance 0..1] (vários: lista de listas); puxa: empurrão invertido (arpão);
  //   sagrada: multiplicador contra o que não é gente (monstros, feras, crias do laboratório);
  //   elemento: casa com a afinidade de alguns arcos (+15% de dano e +20% de chance do efeito).
  // Arte: assets/equip/icones/flechas (tools/slice_arcos.py), ponta sempre para a direita; o mesmo desenho é o
  // ícone e o projétil.
  const IF = (f) => 'assets/equip/icones/flechas/flechas_' + f + '.webp';
  V.FLECHAS = {
    flecha: { dano: 1, nome: 'Flecha', icone: IF('comuns_01'), curto: 'Comum' },
    flecha_farpada: { dano: 2, nome: 'Flecha Farpada', icone: IF('comuns_05'), curto: 'Farpada', efeito: ['sangra', 5, 0.6], elemento: 'corte' },
    flecha_romba: { dano: 0, mult: 0.85, nome: 'Flecha de Ponta Romba', icone: IF('comuns_06'), curto: 'Romba', efeito: ['atordoa', 1.0, 0.5], empurra: 1.7 },
    flecha_perfurante: { dano: 3, nome: 'Flecha Perfurante', icone: IF('comuns_10'), curto: 'Perfurante', fura: 1 },
    flecha_fogo: { dano: 3, nome: 'Flecha de Fogo', icone: IF('elementais_01'), curto: 'Fogo', efeito: ['queima', 4, 1], elemento: 'fogo', cor: '255,140,40' },
    flecha_gelo: { dano: 2, nome: 'Flecha de Gelo', icone: IF('elementais_02'), curto: 'Gelo', efeito: ['lento', 4, 1], elemento: 'gelo', cor: '170,215,255' },
    flecha_raio: { dano: 3, nome: 'Flecha de Raio', icone: IF('elementais_03'), curto: 'Raio', efeito: ['atordoa', 0.8, 0.55], elemento: 'raio', cor: '255,240,150' },
    flecha_peconha: { dano: 1, nome: 'Flecha de Peçonha', icone: IF('elementais_05'), curto: 'Peçonha', efeito: ['veneno', 8, 1], elemento: 'veneno', cor: '90,170,70' },
    flecha_sagrada: { dano: 2, nome: 'Flecha de Prata Benta', icone: IF('elementais_09'), curto: 'Prata', sagrada: 1.4, elemento: 'sagrado', cor: '255,236,170' },
    flecha_sombra: { dano: 2, nome: 'Flecha de Sombra', icone: IF('elementais_10'), curto: 'Sombra', efeito: ['cego', 5, 1], elemento: 'sombra', cor: '120,80,160' },
    flecha_arpao: { dano: 3, nome: 'Flecha-Arpão', icone: IF('especiais_11'), curto: 'Arpão', puxa: true, efeito: ['atordoa', 0.4, 1] },
    flecha_celeste: { dano: 5, nome: 'Flecha Celeste', icone: IF('especiais_04'), curto: 'Celeste', sagrada: 1.4, fura: 1, elemento: 'sagrado', cor: '255,236,170' },
    flecha_demoniaca: { dano: 6, nome: 'Flecha Demoníaca', icone: IF('especiais_01'), curto: 'Demoníaca', efeito: [['queima', 5, 1], ['sangra', 4, 0.6]], elemento: 'fogo', cor: '255,90,40' },
  };
  // itens da bolsa: munição (type 'consumivel' + municao: empilha, não é arma, não se usa como arma)
  const FL_DESC = {
    flecha: 'Haste reta, ponta de ferro e penas de ave do deserto. O arco gasta uma por disparo.',
    flecha_farpada: 'Ponta com farpas viradas para trás. Entra fácil e sai rasgando: a ferida sangra.',
    flecha_romba: 'Ponta de ferro redonda, sem fio. Não corta, mas derruba e deixa tonto.',
    flecha_perfurante: 'Ponta fina e comprida, de agulha. Passa por um corpo e ainda acerta o de trás.',
    flecha_fogo: 'Ponta embebida em resina que pega fogo no disparo. Queima por alguns segundos.',
    flecha_gelo: 'Ponta de metal branco, sempre fria. O que ela acerta fica lento.',
    flecha_raio: 'Haste com fio de cobre enrolado. O estalo do impacto deixa o alvo parado um instante.',
    flecha_peconha: 'Penas verdes e ponta oca cheia de peçonha. Veneno que não mata sozinho, mas cansa.',
    flecha_sagrada: 'Ponta de prata com cruzes riscadas na haste. Fere mais o que não é gente.',
    flecha_sombra: 'Toda negra, penas e ponta. Quem é acertado perde a vista por um tempo.',
    flecha_arpao: 'Ponta de gancho presa a uma corrente curta. Puxa o alvo para perto de Zero.',
    flecha_celeste: 'Ponta em estrela de metal claro. Atravessa e fere mais o que não é gente.',
    flecha_demoniaca: 'Ponta de chifre negro e penas de couro. Queima e rasga ao mesmo tempo.',
  };
  const FL_VALOR = { flecha: 1, flecha_farpada: 2, flecha_romba: 1, flecha_perfurante: 3, flecha_fogo: 4, flecha_gelo: 4, flecha_raio: 5, flecha_peconha: 3,
    flecha_sagrada: 5, flecha_sombra: 5, flecha_arpao: 4, flecha_celeste: 9, flecha_demoniaca: 10 };
  // grau só para a moldura na bolsa e na loja (a munição não se aprimora)
  const FL_GRAU = { flecha_fogo: 'incomum', flecha_gelo: 'incomum', flecha_raio: 'incomum', flecha_peconha: 'incomum', flecha_sagrada: 'incomum', flecha_sombra: 'incomum',
    flecha_arpao: 'incomum', flecha_celeste: 'rara', flecha_demoniaca: 'rara' };
  for (const id in V.FLECHAS) {
    V.ITEMS[id] = Object.assign(V.ITEMS[id] || {}, { name: V.FLECHAS[id].nome, type: 'consumivel', municao: true, valor: FL_VALOR[id], desc: FL_DESC[id] }, FL_GRAU[id] ? { grau: FL_GRAU[id] } : {});
  }
  // feixes sob encomenda no balcão do ferreiro (ouro + material: ver data abaixo); o texto aparece na loja
  const ENC_FL = { flecha_arpao: 'forja_fortaleza', flecha_celeste: 'ferreiro_boamek', flecha_demoniaca: 'ferreiro_boamek' };
  V.ITEMS.flecha_arpao.desc += ' Sob encomenda na Forja da Fortaleza: o feixe pede 1 Engrenagem.';
  V.ITEMS.flecha_celeste.desc += ' Sob encomenda na guilda Boamek: o feixe pede 1 Gema Rubra.';
  V.ITEMS.flecha_demoniaca.desc += ' Sob encomenda na guilda Boamek: o feixe pede 1 Brasa Viva e 1 Pó Sombrio.';
  void ENC_FL;

  // ---------- arcos (cat 'arco', kind 'bow', duas mãos; alcance = distância do tiro em px) ----------
  // dano ~ 0,85x a reta das adagas (tiro à distância é mais seguro); precisao = acerto-base (DES soma, ver src/equipamento.js)
  // icone: arte do autor (assets/equip/icones/arcos, tools/slice_arcos.py). O desenho do Zero atirando já traz um
  // arco de madeira na própria folha (assets/zero4/arco_*): o arco equipado aparece na bolsa, na loja e no chão.
  // afinidade: o elemento de flecha que o arco favorece (+15% de dano, +20% de chance do efeito).
  const IA = (f) => 'assets/equip/icones/arcos/arcos_' + f + '.webp';
  const arco = (id, nome, nivel, dano, alcance, vel, dur, rar, venda, compra, origem, precisao, desc, extra) => Object.assign({
    id, nome, categoria: 'arco', kind: 'bow', nivel, dano, alcance, velocidade: vel, durabilidade: dur, venda, compra, origem,
    drop: null, receita: null, raridade: rar, descricao: desc, asset: null, combate: { hh: 30, push: 90, stun: 0.12 },
    maos: 2, municao: 'flecha', precisao }, extra || {});
  const ARCOS = [
    // os sete da operação anterior (números mantidos; agora com ícone original)
    arco('arco_curto_de_caca', 'Arco Curto de Caça', 3, 12, 420, 16, 40, 'comum', 8, 26, 'ferreiro', 0.72, 'Madeira curta e corda de tripa. Para lebre e ave; serve para o resto.', { icone: IA('simples_01') }),
    arco('arco_de_chifre', 'Arco de Chifre', 6, 17, 480, 16, 55, 'incomum', 21, 70, 'ferreiro', 0.76, 'Chifre colado em madeira, como os nômades fazem. Pequeno e forte.', { icone: IA('simples_06') }),
    arco('arco_do_cacador_perdido', 'Arco do Caçador Perdido', 8, 22, 540, 15, 70, 'rara', 38, null, 'fabricacao', 0.8,
      'Qadir refez o arco dos caçadores que não voltaram, com garra e osso das coisas que os pegaram.', { receita: { materiais: { garra: 3, osso: 2 }, ouro: 60 }, icone: IA('sombrios_01') }),
    arco('arco_de_patrulha_fozag', 'Arco de Patrulha Fozag', 10, 23, 520, 17, 80, 'incomum', 42, 140, 'ferreiro', 0.8, 'Arco de guarnição do clã. Sem marca de dono: todos são iguais.',
      { drop: { monstros: ['comandante_fozag'], chance: 0.03 }, icone: IA('simples_05') }),
    arco('arco_de_ossos_negros', 'Arco de Ossos Negros', 13, 30, 580, 15, 105, 'rara', 75, null, 'mapa', 0.82, 'Costelas escuras amarradas em curva. Ninguém sabe que bicho deu tantas.', { icone: IA('sombrios_10') }),
    arco('arco_longo_da_guarda', 'Arco Longo da Guarda', 15, 33, 620, 14, 120, 'rara', 126, 420, 'ferreiro', 0.85, 'Da altura de um homem. Pede costas largas e braço firme.', { icone: IA('simples_07') }),
    arco('arco_do_eclipse', 'Arco do Eclipse', 18, 42, 660, 15, 150, 'lendaria', 230, null, 'fabricacao', 0.88, 'Ferro negro com veios roxos. A corda não faz barulho.',
      { receita: { materiais: { gema_rubra: 2, po_sombrio: 2, engrenagem: 4 }, ouro: 520 }, icone: IA('celestiais_05'), afinidade: 'sombra' }),
    // novos (Operação 07): madeira simples no começo; dourados, celestiais, sombrios e demoníacos raros e tardios
    // (nível até 20: tests/integridade.js ainda trava as armas em 20, embora o teto de nível agora seja 30)
    arco('arco_de_treino', 'Arco de Treino', 1, 9, 380, 17, 30, 'comum', 3, null, 'missao', 0.7, 'Vara curta e corda encerada, feita para aprender a mirar. Errar com ele ensina.', { icone: IA('simples_12') }),
    arco('arco_entalhado_da_aldeia', 'Arco Entalhado da Aldeia', 2, 11, 400, 16, 36, 'comum', 5, 18, 'ferreiro', 0.71, 'Madeira clara com marcas riscadas a faca. Cada dono deixou a sua.', { icone: IA('simples_02') }),
    arco('arco_remendado', 'Arco Remendado', 4, 14, 430, 15, 34, 'comum', 6, null, 'troca', 0.69, 'Galhos quebrados amarrados com tira de couro. Atira meio torto e não quebra fácil.', { icone: IA('simples_10') }),
    arco('arco_de_galho_retorcido', 'Arco de Galho Retorcido', 5, 16, 450, 15, 60, 'incomum', 14, null, 'missao', 0.75, 'Achado no último acampamento dos caçadores. Madeira cheia de nós, dura como osso.', { icone: IA('simples_09') }),
    arco('arco_de_milicia', 'Arco da Milícia', 7, 19, 470, 17, 70, 'incomum', 24, 80, 'ferreiro', 0.77, 'Curto, com anéis de ferro nas pontas. Dado aos vigias das muralhas.', { icone: IA('simples_03') }),
    arco('arco_da_escolta', 'Arco da Escolta', 9, 22, 500, 16, 80, 'incomum', 34, 115, 'ferreiro', 0.78, 'Ponteiras de cobre e empunhadura gasta. Quem guarda caravana não tem tempo de trocar de arco.', { icone: IA('simples_11') }),
    arco('arco_de_espinhos_mortos', 'Arco de Espinhos Mortos', 12, 28, 560, 15, 95, 'rara', 64, null, 'mapa', 0.81, 'Galho seco cheio de espinhos, com uma névoa fria em volta. Ninguém o plantou.', { icone: IA('sombrios_04'), afinidade: 'sombra' }),
    arco('arco_da_engrenagem', 'Arco da Engrenagem', 14, 32, 590, 16, 115, 'rara', 92, null, 'fabricacao', 0.83, 'Roda dentada e corrente no punho: a corda puxa menos do que o arco devolve.',
      { receita: { materiais: { engrenagem: 3, peca_ferro: 2, liga: 2 }, ouro: 190 }, icone: IA('dourados_11'), afinidade: 'raio' }),
    arco('arco_de_chifres_rubros', 'Arco de Chifres Rubros', 14, 34, 570, 14, 120, 'especial', 0, null, 'drop', 0.84, 'Chifres da Fera Marcada presos em madeira escura. As marcas parecem brasa quando a corda estica.',
      { icone: IA('demoniacos_01'), afinidade: 'fogo', trofeu: 'fera_marcada' }),
    arco('arco_das_correntes', 'Arco das Correntes', 16, 36, 600, 15, 125, 'especial', 128, null, 'drop', 0.85, 'Placas de osso presas com corrente. Os gatunos da guilda o levam desmontado.',
      { drop: { monstros: ['gatuno_boamek'], chance: 0.03 }, icone: IA('sombrios_07'), afinidade: 'sombra' }),
    arco('arco_da_rosa_dourada', 'Arco da Rosa Dourada', 17, 39, 630, 16, 140, 'especial', 158, null, 'fabricacao', 0.86, 'Encomenda de um nobre que ninguém buscou. A rosa do punho é ouro de verdade.',
      { receita: { materiais: { gema_rubra: 1, pepita: 4, liga: 2 }, ouro: 380 }, icone: IA('dourados_02') }),
    arco('arco_serpente_dourada', 'Arco da Serpente Dourada', 18, 41, 640, 17, 150, 'especial', 176, null, 'mapa', 0.86, 'Escamas de ouro batido sobre alma de ferro. Enrolado, parece bicho dormindo.', { icone: IA('dourados_08'), afinidade: 'veneno' }),
    arco('arco_das_asas_de_prata', 'Arco das Asas de Prata', 19, 44, 660, 16, 160, 'especial', 196, 680, 'ferreiro', 0.87, 'Asas de prata martelada; as faixas têm letras que ninguém na guilda sabe ler.', { icone: IA('celestiais_02'), afinidade: 'sagrado' }),
    arco('arco_do_halo', 'Arco do Halo', 20, 48, 690, 16, 175, 'lendaria', 262, null, 'fabricacao', 0.89, 'Madeira clara como osso polido e um aro de ouro sobre o punho. Leve demais para o tamanho.',
      { receita: { materiais: { gema_rubra: 2, nucleo_fera: 2, brasa: 1 }, ouro: 650 }, icone: IA('celestiais_12'), afinidade: 'sagrado' }),
    arco('arco_brasa_do_abismo', 'Arco Brasa do Abismo', 20, 50, 700, 15, 190, 'lendaria', 276, null, 'fabricacao', 0.9, 'Rachaduras de brasa viva no lombo. A corda é quente ao toque.',
      { receita: { materiais: { brasa: 3, po_sombrio: 3, nucleo_fera: 2 }, ouro: 820 }, icone: IA('demoniacos_10'), afinidade: 'fogo' }),
    arco('arco_da_aurora', 'Arco da Aurora', 20, 52, 720, 16, 210, 'lendaria', 290, null, 'mapa', 0.91, 'Um rosto sereno entre asas de ouro. Ninguém lembra de onde veio.', { icone: IA('celestiais_09'), afinidade: 'sagrado' }),
  ];
  for (const a of ARCOS) { if (!POR[a.id]) { CAT.push(a); POR[a.id] = a; } else Object.assign(POR[a.id], { icone: a.icone, afinidade: a.afinidade, trofeu: a.trofeu }); V.MAOS_ARMAS[a.id] = 2; }
  // ícone de cada arco (src/equipamento.js lê esta tabela; os arcos não têm folha de arma na mão: asset null)
  V.ARCOS_ICONES = {}; for (const a of ARCOS) V.ARCOS_ICONES[a.id] = a.icone;
  // troféu de chefe: cai uma vez, sempre (drop de chance 1 que src/equipamento.js tira das mortes seguintes),
  // e não se vende nem se desmancha (não enche a economia)
  V.ARCOS_CHEFES = {}; for (const a of ARCOS) if (a.trofeu) V.ARCOS_CHEFES[a.trofeu] = a.id;

  // ---------- onde se acha (lojas, encomendas, drops, esconderijo, missões, trocas) ----------
  // (o texto do prompt 6 chegou cortado no início da seção 8, "Lojas e compra de flechas": o que segue nessa
  //  parte foi completado com bom senso — feixes nas forjas, troca com Oram, venda abaixo do menor preço por unidade)
  const L = V.LOJAS || {};
  const poeLoja = (loja, itens, compraIds) => {
    const S = L[loja]; if (!S) return;
    for (const v of itens) if (!S.vende.some((x) => x.id === v.id && (x.qtd || 1) === (v.qtd || 1))) S.vende.push(v);
    if (compraIds && Array.isArray(S.compra)) for (const id of compraIds) if (!S.compra.includes(id)) S.compra.push(id);
  };
  // flechas em feixe (qtd unidades por compra): o preço por flecha (2 a 2,5) fica sempre acima da venda (1)
  poeLoja('forja_qadir', [{ id: 'flecha', qtd: 10, preco: 25, estoque: 6 }, { id: 'arco_curto_de_caca', estoque: 1 }, { id: 'arco_de_chifre', estoque: 1 }], ['flecha']);
  poeLoja('forja_fortaleza', [{ id: 'flecha', qtd: 10, preco: 22, estoque: 8 }, { id: 'arco_de_patrulha_fozag', estoque: 1 }], ['flecha']);
  poeLoja('ferreiro_boamek', [{ id: 'flecha', qtd: 20, preco: 40, estoque: 6 }, { id: 'arco_longo_da_guarda', estoque: 1 }], ['flecha']);
  poeLoja('olho_de_ferro', [{ id: 'flecha', qtd: 20, preco: 44, estoque: 4 }], ['flecha']);
  // troca com Oram (paga-se em carne): 6 flechas por 1 carne; o arco curto por 4 carnes
  poeLoja('troca_oram', [{ id: 'flecha', qtd: 6, preco: 1, estoque: 5, se: { flag: 'mis_N07' } }, { id: 'arco_curto_de_caca', preco: 4, estoque: 1, se: { flag: 'mis_N07' } }]);
  // ---- Operação 07: arcos novos e flechas especiais nas lojas (estoque curto; preço por flecha sempre acima
  // da venda: a venda nunca alcança o menor preço de compra, src/economia.js EC.menorPreco/valorLoja) ----
  const FL = Object.keys(V.FLECHAS).filter((k) => k !== 'flecha');
  poeLoja('forja_qadir', [{ id: 'arco_entalhado_da_aldeia', estoque: 1 }, { id: 'flecha_farpada', qtd: 10, preco: 45, estoque: 3 }, { id: 'flecha_romba', qtd: 10, preco: 32, estoque: 3 }], FL);
  poeLoja('forja_fortaleza', [{ id: 'arco_de_milicia', estoque: 1 }, { id: 'flecha_farpada', qtd: 10, preco: 42, estoque: 4 }, { id: 'flecha_perfurante', qtd: 10, preco: 60, estoque: 3 },
    { id: 'flecha_gelo', qtd: 10, preco: 78, estoque: 2 },
    // encomenda no balcão: ouro e material (src/economia.js: 'mats' na oferta)
    { id: 'flecha_arpao', qtd: 8, preco: 70, estoque: 2, mats: { engrenagem: 1 } }], FL);
  poeLoja('ferreiro_boamek', [{ id: 'arco_das_asas_de_prata', estoque: 1 }, { id: 'flecha_perfurante', qtd: 10, preco: 58, estoque: 4 }, { id: 'flecha_fogo', qtd: 10, preco: 80, estoque: 3 },
    { id: 'flecha_gelo', qtd: 10, preco: 76, estoque: 3 }, { id: 'flecha_raio', qtd: 10, preco: 92, estoque: 2 }, { id: 'flecha_sagrada', qtd: 10, preco: 96, estoque: 2 },
    { id: 'flecha_celeste', qtd: 6, preco: 150, estoque: 1, mats: { gema_rubra: 1 } }, { id: 'flecha_demoniaca', qtd: 6, preco: 160, estoque: 1, mats: { brasa: 1, po_sombrio: 1 } }], FL);
  poeLoja('olho_de_ferro', [{ id: 'arco_da_escolta', estoque: 1 }, { id: 'flecha_fogo', qtd: 10, preco: 84, estoque: 2 }, { id: 'flecha_sombra', qtd: 10, preco: 94, estoque: 2 }], FL);
  poeLoja('mercado_negro', [{ id: 'flecha_peconha', qtd: 10, preco: 66, estoque: 2 }]);      // contrabando: veneno não se vende em balcão de ferreiro
  poeLoja('troca_oram', [{ id: 'arco_remendado', preco: 3, estoque: 1, se: { flag: 'mis_N07' } }, { id: 'flecha_romba', qtd: 6, preco: 1, estoque: 3, se: { flag: 'mis_N07' } }]);
  // encomendas (troca por materiais com o ferreiro)
  V.RECEITAS = V.RECEITAS || [];
  const rec = (id, ferreiro) => { const a = POR[id]; if (a && a.receita && !V.RECEITAS.some((r) => r.id === id)) V.RECEITAS.push(Object.assign({ id, ferreiro }, a.receita)); };
  rec('arco_do_cacador_perdido', 'forja_qadir'); rec('arco_do_eclipse', 'ferreiro_boamek');
  rec('arco_da_engrenagem', 'forja_fortaleza'); rec('arco_da_rosa_dourada', 'ferreiro_boamek'); rec('arco_do_halo', 'ferreiro_boamek'); rec('arco_brasa_do_abismo', 'ferreiro_boamek');
  // drops de armas coerentes com quem carrega
  V.ARMAS_DROPS = V.ARMAS_DROPS || {};
  const dropa = (mon, item, chance) => { const t = (V.ARMAS_DROPS[mon] = V.ARMAS_DROPS[mon] || []); if (!t.some((x) => x.item === item)) t.push({ item, chance }); };
  dropa('comandante_fozag', 'arco_de_patrulha_fozag', 0.03);
  dropa('gatuno_boamek', 'arco_das_correntes', 0.03);
  for (const k in V.ARCOS_CHEFES) dropa(k, V.ARCOS_CHEFES[k], 1);
  dropa('bruto_fozag', 'machado_de_lenhador', 0.04); dropa('bruto_fozag', 'machado_de_acougueiro', 0.012);
  dropa('escudeiro_fozag', 'lanca_de_ferro', 0.04); dropa('escudeiro_fozag', 'lanca_de_guarnicao', 0.012);
  dropa('cavaleiro_fozag', 'espada_da_vigilia_rubra', 0.008);
  // flechas que os soldados do clã carregam (o clã tem arqueiros: a flecha da Centelha). [chance, mín, máx]
  V.FLECHAS_DROPS = { soldado_fozag: [0.35, 2, 4], comandante_fozag: [0.5, 4, 8], cavaleiro_fozag: [0.2, 3, 5], escudeiro_fozag: [0.15, 2, 3] };
  // flechas especiais que só gente armada carrega: [tipo, chance, mín, máx] (bicho não carrega aljava)
  V.FLECHAS_DROPS_TIPO = {
    iniciado_veterano: ['flecha_farpada', 0.15, 2, 3], mestre_fozag: ['flecha_romba', 0.15, 2, 4], comandante_fozag: ['flecha_fogo', 0.1, 2, 3],
    lamina_fozag: ['flecha_sombra', 0.08, 1, 3], cavaleiro_fozag: ['flecha_perfurante', 0.12, 2, 4], gatuno_boamek: ['flecha_peconha', 0.2, 2, 4],
  };
  // esconderijo (arma rara no mapa, como as outras do catálogo)
  V.SEGREDOS_ARMAS = V.SEGREDOS_ARMAS || [];
  const esconde = (arma, sala, fx, alt) => { if (!V.SEGREDOS_ARMAS.some((s) => s.arma === arma)) V.SEGREDOS_ARMAS.push({ arma, sala, fx, alt }); };
  esconde('arco_de_ossos_negros', 'sub_b', 0.9, ['sub_a', 'prov_b']);
  esconde('arco_de_espinhos_mortos', 'ruinas_ecos', 0.85, ['ruinas_d']);
  esconde('arco_serpente_dourada', 'ruinas_escada', 0.15, ['ruinas_c']);
  esconde('arco_da_aurora', 'fort_torre', 0.5, ['est_b']);
  // recompensas de missão (somadas à recompensa que já existia)
  const soma = (mid, ...acoes) => { const M = V.MISSOES && V.MISSOES[mid]; if (!M || M._arco) return; M._arco = true; M.recompensa = [].concat(M.recompensa || [], acoes); };
  soma('N20', { da: ['flecha', 10] });                                       // a aljava da carga dos caçadores
  soma('N58', { da: 'arco_de_chifre' }, { da: ['flecha', 15] });            // o fazendeiro paga também com o arco das pragas
  soma('N05', { da: 'arco_de_treino' }, { da: ['flecha', 8] });            // paciência de caçador: o primeiro arco, para treinar a mira
  soma('N19', { da: 'arco_de_galho_retorcido' }, { da: ['flecha_farpada', 6] });   // o último acampamento dos caçadores
  soma('N35', { da: ['flecha_perfurante', 10] });                           // a fera que seguia a patrulha
  soma('N92', { da: ['flecha_fogo', 8] });                                  // limpar o escoamento
})(window.V);
