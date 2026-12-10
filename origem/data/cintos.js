window.V = window.V || {};
// Cintos (versão 2.7.0, arte do autor: assets/equip/icones/cintos, 7 folhas, 87 peças, tools/arte_2_7.py).
//  - Os 3 cintos que já existiam (Corda, Caravana, Guarda) só ganharam a arte: ids, atributos, grau, nível,
//    preço e origem continuam os mesmos (data/equipamento.js).
//  - 84 cintos novos, todos no espaço Cinto, com os atributos que o jogo já tem (vida, def, dano, vel,
//    certeiro), no mesmo molde de preço das outras peças. O tema do desenho escolhe o atributo secundário:
//    escudo/cruz/anjo = defesa; caveira/demônio/dragão de guerra = dano; asa/pena = velocidade;
//    olho/serpente/runa/cristal = golpe certeiro; liso = só vida.
//  - Origem espalhada pela progressão: lojas (24), monstros (28), chefes na primeira vitória (12), missões (9),
//    baús de exploração (12) e a Costureira (1). Ligado em src/bolsas.js (instala), sobre os sistemas que já
//    existem: V.LOJAS, drops dos monstros (V.ARMAS_DROPS), V.acao { da }, recompensas de missão e baú (bau2).
(function (V) {
  'use strict';
  const IC = (f, n) => 'assets/equip/icones/cintos/cintos_' + f + '_' + (n < 10 ? '0' : '') + n + '.webp';
  // arte dos cintos antigos
  V.CINTOS_ARTE_ANTIGOS = { eq_cinto_corda: IC('g', 3), eq_cinto_caravana: IC('g', 7), eq_cinto_guarda: IC('g', 10) };
  // [folha, nº, id, nome, grau, nível, tema, origem, descrição]
  //  origem: ['loja', loja] · ['drop', monstro, chance] · ['chefe', monstro] · ['missao', id] · ['bau', sala, tx] · ['costureira']
  V.CINTOS_NOVOS = [
    ['g', 0, 'cinto_tropeiro', 'Cinto do Tropeiro', 'comum', 2, 'v', ['loja', 'troca_oram'], 'Couro curtido no sal, fivela de ferro preto. Aguenta o peso de qualquer carga.'],
    ['g', 1, 'cinto_novico', 'Cinto Branco de Noviço', 'incomum', 4, 'r', ['drop', 'descarnado', 0.04], 'Couro claro com duas asas gravadas. Era de quem rezava antes de correr.'],
    ['g', 2, 'cinto_caveirinha', 'Cinto da Caveirinha', 'incomum', 5, 'a', ['drop', 'carniceiro', 0.04], 'Uma caveira de chifres do tamanho de um polegar presa ao couro preto.'],
    ['g', 4, 'cinto_chifre_torto', 'Cinto do Chifre Torto', 'incomum', 6, 'a', ['drop', 'fera_deserto', 0.04], 'A fivela é um aro com dois chifres tortos. Pesa mais do que parece.'],
    ['g', 5, 'cinto_peregrino', 'Cinto do Peregrino', 'comum', 3, 'd', ['loja', 'troca_oram'], 'Couro cru com uma fivela em cruz. Gasto de tanto caminho.'],
    ['g', 6, 'cinto_couro_rasgado', 'Cinto de Couro Rasgado', 'comum', 1, 'v', ['drop', 'lobo_demonio', 0.05], 'Rasgado nas bordas, mas a fivela ainda segura.'],
    ['g', 8, 'cinto_morcego_rubro', 'Cinto do Morcego Rubro', 'rara', 9, 'c', ['drop', 'tc2_morcego', 0.03], 'Couro vermelho com rebites e um morcego de ferro abrindo as asas.'],
    ['g', 9, 'cinto_sela', 'Cinto de Sela', 'comum', 2, 'r', ['loja', 'forja_qadir'], 'Couro de sela, macio, com uma cruz pequena marcada a fogo.'],
    ['g', 11, 'corrente_halo', 'Corrente do Halo Partido', 'rara', 11, 'c', ['drop', 'rw_a3_m2', 0.03], 'Meia corrente, meio couro, e um halo de prata que não fecha.'],
    ['a', 0, 'cinto_asas_bronze', 'Cinto das Asas de Bronze', 'rara', 9, 'r', ['drop', 'besta_voadora', 0.03], 'Duas asas de bronze abertas na frente. Brilham quando Zero corre.'],
    ['a', 1, 'cinto_tranca_caveira', 'Cinto Trançado da Caveira', 'rara', 10, 'a', ['drop', 'tc2_demonio', 0.03], 'Couro trançado e uma caveira de chifres que olha para quem chega.'],
    ['a', 2, 'cinto_runas_gastas', 'Cinto das Runas Gastas', 'rara', 11, 'c', ['drop', 'rw_a2_m3', 0.03], 'Placas de bronze com runas que ninguém mais lê.'],
    ['a', 3, 'cinto_placas_rubras', 'Cinto de Placas Rubras', 'incomum', 7, 'd', ['loja', 'forja_fortaleza'], 'Placas de latão com pedras vermelhas. Coisa de oficial.'],
    ['a', 4, 'cinto_espinho_demonio', 'Cinto do Espinho Demoníaco', 'rara', 12, 'a', ['loja', 'mercado_negro'], 'Espinhos de ouro em volta de um rosto de demônio. Vendido sem perguntas.'],
    ['a', 5, 'cinto_dragao_dourado', 'Cinto do Dragão Dourado', 'especial', 13, 'a', ['chefe', 'tc1_chefe'], 'Um dragão de ouro enrolado na fivela. O chefe do primeiro andar o usava.'],
    ['a', 6, 'cinto_rebites_rubros', 'Cinto de Rebites Vermelhos', 'incomum', 5, 'd', ['loja', 'forja_qadir'], 'Couro marrom, rebites de pedra vermelha e ponta de latão.'],
    ['a', 7, 'cinto_coroa_trancada', 'Cinto da Coroa Trançada', 'rara', 10, 'v', ['loja', 'ferreiro_boamek'], 'Faixa dourada trançada com uma coroa pequena no meio.'],
    ['a', 8, 'cinto_rebites_azuis', 'Cinto de Rebites Azuis', 'incomum', 6, 'r', ['loja', 'forja_fortaleza'], 'Couro escuro com pedras azuis. Leve como pano.'],
    ['a', 9, 'cinto_pele_garras', 'Cinto de Pele e Garras', 'incomum', 7, 'a', ['drop', 'tc1_fera', 0.04], 'Pele de fera com duas garras de latão se fechando na frente.'],
    ['a', 10, 'cinto_lua_crescente', 'Cinto da Lua Crescente', 'rara', 9, 'c', ['loja', 'rw_armaria'], 'Uma lua crescente de latão no meio de arabescos.'],
    ['a', 11, 'cinto_batedor', 'Cinto do Batedor', 'incomum', 5, 'r', ['costureira'], 'Ponta de flecha na fivela. Presente da Costureira a quem aprimora a primeira bolsa.'],
    ['a', 12, 'cinto_fivela_lavrada', 'Cinto de Fivela Lavrada', 'incomum', 4, 'v', ['loja', 'forja_qadir'], 'Fivela de latão lavrada à mão. Simples, firme.'],
    ['a', 13, 'cinto_placa_osso', 'Cinto de Placa e Osso', 'rara', 11, 'd', ['drop', 'rw_a4_m0', 0.03], 'Uma placa de aço entre dois ossos amarrados. Protege o ventre.'],
    ['a', 14, 'cinto_folhas_douradas', 'Cinto de Folhas Douradas', 'rara', 12, 'v', ['bau', 'caverna_c', 30], 'Couro branco com folhas de ouro gravadas. Estava guardado na caverna, sem dono.'],
    ['b', 0, 'cinto_dentes_ossario', 'Cinto dos Dentes do Ossário', 'especial', 14, 'a', ['drop', 'tc4_ceifador', 0.02], 'Presas presas ao couro e uma caveira de chifres no meio.'],
    ['b', 1, 'cinto_asa_runica', 'Cinto da Asa Rúnica', 'especial', 13, 'r', ['chefe', 'tecelao_carne'], 'Placas de aço com runas e uma asa dourada na fivela.'],
    ['b', 2, 'cinto_serpe_verde', 'Cinto da Serpe Verde', 'rara', 12, 'c', ['drop', 'rw_a3_m3', 0.03], 'Escamas verdes e uma serpe de bronze enrolada.'],
    ['b', 3, 'cinto_cruz_alada', 'Cinto da Cruz Alada', 'especial', 14, 'd', ['missao', 'N43'], 'Couro trançado com uma cruz de asas abertas.'],
    ['b', 4, 'cinto_morcego_ferro', 'Cinto do Morcego de Ferro', 'rara', 11, 'c', ['drop', 'tc3_morcego', 0.03], 'Couro preto, espinhos de ferro e um morcego no centro.'],
    ['b', 5, 'cinto_anjo_rubro', 'Cinto do Anjo Rubro', 'especial', 15, 'v', ['bau', 'sub_c', 40], 'Couro branco, asas de ouro e uma pedra vermelha que parece quente.'],
    ['b', 6, 'cinto_no_ferro', 'Cinto do Nó de Ferro', 'incomum', 7, 'd', ['loja', 'forja_fortaleza'], 'Um nó de ferro fecha o cinto. Não abre sozinho.'],
    ['b', 7, 'cinto_brasao_real', 'Cinto do Brasão Real', 'rara', 12, 'd', ['loja', 'ferreiro_boamek'], 'Prata gravada e um escudo com coroa.'],
    ['b', 8, 'cinto_ossos_pendurados', 'Cinto dos Ossos Pendurados', 'rara', 10, 'a', ['drop', 'tc2_aracnideo', 0.03], 'Ossos pendurados em volta de uma caveira. Faz barulho ao correr.'],
    ['b', 9, 'cinto_voto_trancado', 'Cinto do Voto Trançado', 'rara', 12, 'd', ['missao', 'N33'], 'Fios de ouro e prata trançados com uma cruz no meio.'],
    ['b', 10, 'cinto_mascara_oni', 'Cinto da Máscara Oni', 'especial', 13, 'a', ['loja', 'mercado_negro'], 'Uma máscara de demônio de chifres, vermelha de verdade.'],
    ['b', 11, 'cinto_elos_alados', 'Cinto dos Elos Alados', 'especial', 14, 'r', ['chefe', 'tc2_chefe'], 'Elos de prata e um par de asas douradas.'],
    ['e', 0, 'cinto_dragao_esmeralda', 'Cinto do Dragão Esmeralda', 'rara', 13, 'v', ['bau', 'ruinas_d', 30], 'Escamas verdes e um dragão de ouro mordendo a própria cauda.'],
    ['e', 1, 'cinto_serpente_trancada', 'Cinto da Serpente Trançada', 'incomum', 8, 'c', ['loja', 'rw_armaria'], 'Couro trançado e duas serpentes de ferro se cruzando.'],
    ['e', 2, 'cinto_aranha_rubra', 'Cinto da Aranha Rubra', 'rara', 12, 'c', ['drop', 'tc3_aranha', 0.03], 'Uma aranha de bronze segurando uma pedra vermelha.'],
    ['e', 3, 'cinto_escamas_ferro', 'Cinto de Escamas de Ferro', 'rara', 13, 'd', ['drop', 'rw_a4_m1', 0.03], 'Escamas de ferro sobrepostas. Corte escorrega nelas.'],
    ['e', 4, 'cinto_cranio_dragao', 'Cinto do Crânio de Dragão', 'especial', 16, 'a', ['drop', 're_a2_m0', 0.02], 'O crânio de um dragão pequeno entre espinhos de ferro.'],
    ['e', 5, 'cinto_serpe_azul', 'Cinto da Serpe Azul', 'rara', 12, 'r', ['drop', 'rw_a3_m4', 0.03], 'Escamas azuis e uma serpe de asas de ferro.'],
    ['e', 6, 'cinto_runas_antigas', 'Cinto das Runas Antigas', 'rara', 11, 'c', ['loja', 're_armaria'], 'Couro escuro com uma linha inteira de runas.'],
    ['e', 7, 'cinto_cabeca_dragao', 'Cinto da Cabeça de Dragão', 'especial', 17, 'd', ['chefe', 'tc4_chefe'], 'Placas de aço com pedras claras e uma cabeça de dragão no meio.'],
    ['e', 8, 'cinto_garras_ossos', 'Cinto de Garras e Ossos', 'rara', 10, 'a', ['drop', 'tc1_besta', 0.03], 'Garras e ossos amarrados no couro gasto.'],
    ['e', 9, 'cinto_garra_rubra', 'Cinto da Garra Rubra', 'especial', 15, 'a', ['drop', 're_a1_m2', 0.02], 'Escamas vermelhas e uma garra de ouro fechando a fivela.'],
    ['e', 10, 'cinto_dragao_aco', 'Cinto do Dragão de Aço', 'especial', 16, 'd', ['drop', 're_a2_m3', 0.02], 'Aço lavrado em nós e uma cabeça de dragão prateada.'],
    ['e', 11, 'cinto_medalhao_dragao', 'Cinto do Medalhão do Dragão', 'rara', 14, 'v', ['loja', 'olho_de_ferro'], 'Couro largo com placas de ferro e um medalhão de dragão.'],
    ['f', 0, 'cinto_carneiro', 'Cinto do Carneiro', 'rara', 10, 'a', ['drop', 'rw_a2_m4', 0.03], 'Couro vermelho e o crânio de um carneiro de chifres enrolados.'],
    ['f', 1, 'cinto_asa_branca', 'Cinto da Asa Branca', 'rara', 11, 'r', ['missao', 'N39'], 'Couro branco com uma asa de ouro presa à fivela.'],
    ['f', 2, 'cinto_caveira_presas', 'Cinto da Caveira de Presas', 'rara', 12, 'a', ['drop', 'tc3_gestante', 0.03], 'Uma caveira grande e presas de bicho presas ao couro.'],
    ['f', 3, 'cinto_cristal_alado', 'Cinto do Cristal Alado', 'especial', 15, 'c', ['chefe', 'tc3_chefe'], 'Prata com asas e um cristal azul que reflete o que vem atrás.'],
    ['f', 4, 'cinto_serpente_negra', 'Cinto da Serpente Negra', 'rara', 11, 'c', ['drop', 'tc3_rastejador', 0.03], 'Couro preto em gomos e uma serpente de ferro.'],
    ['f', 5, 'cinto_asas_ouro', 'Cinto das Asas de Ouro', 'especial', 16, 'r', ['chefe', 'rw_a4_chefe'], 'Asas de ouro cravejadas de safira cobrindo o cinto todo.'],
    ['f', 6, 'cinto_andarilho', 'Cinto do Andarilho', 'comum', 3, 'v', ['bau', 'observatorio', 20], 'Couro rasgado e uma fivela de ferro torta. Ainda serve.'],
    ['f', 7, 'cinto_runa_celeste', 'Cinto da Runa Celeste', 'especial', 14, 'c', ['bau', 'fort_drenagem', 50], 'Fios azuis trançados e uma moeda de ouro com uma runa acesa.'],
    ['f', 8, 'cinto_dragao_pardo', 'Cinto do Dragão Pardo', 'rara', 12, 'a', ['drop', 'rw_a4_m2', 0.03], 'Couro trançado e uma cabeça de dragão pardo de boca aberta.'],
    ['f', 9, 'cinto_pena_dourada', 'Cinto da Pena Dourada', 'rara', 10, 'r', ['missao', 'N31'], 'Couro branco e uma pena de ouro deitada ao longo da fivela.'],
    ['f', 10, 'cinto_mercador', 'Cinto do Mercador', 'incomum', 6, 'v', ['loja', 'selaria'], 'Couro bom, fivela redonda de latão. De quem conta moedas.'],
    ['f', 11, 'cinto_relicario', 'Cinto do Relicário de Prata', 'especial', 17, 'd', ['bau', 'est_b', 30], 'Prata gravada com anjos e uma fivela de relicário.'],
    ['d', 0, 'faixa_asa_nobre', 'Faixa da Asa Nobre', 'rara', 13, 'r', ['missao', 'N49'], 'Faixa branca de ponta prateada com uma asa de ouro.'],
    ['d', 1, 'faixa_maos_unidas', 'Faixa das Mãos Unidas', 'rara', 12, 'd', ['loja', 'ordem_intendencia'], 'Duas mãos de prata se segurando no lugar da fivela.'],
    ['d', 2, 'faixa_pluma_prata', 'Faixa da Pluma de Prata', 'rara', 13, 'r', ['drop', 'tc4_gargula', 0.02], 'Prata gravada e uma pluma de prata de fivela.'],
    ['d', 3, 'faixa_safira', 'Faixa da Safira Lavrada', 'especial', 16, 'c', ['bau', 'val_e', 60], 'Ouro trabalhado em volta de uma safira azul.'],
    ['d', 4, 'faixa_anjo_pedra', 'Faixa do Anjo de Pedra', 'especial', 17, 'd', ['bau', 'cb_catacumbas', 30], 'Um anjo de asas fechadas segura a faixa branca.'],
    ['d', 5, 'faixa_olho_vigilante', 'Faixa do Olho Vigilante', 'rara', 14, 'c', ['loja', 'olho_de_ferro'], 'Prata com um olho aberto gravado na fivela.'],
    ['d', 6, 'faixa_cristal_claro', 'Faixa do Cristal Claro', 'especial', 16, 'v', ['missao', 'N81'], 'Um cristal claro preso entre dois aros de prata.'],
    ['d', 7, 'faixa_juramento', 'Faixa do Juramento', 'rara', 12, 'd', ['loja', 'ordem_intendencia'], 'Prata trançada e couro, com uma cruz simples.'],
    ['d', 8, 'faixa_halo_prata', 'Faixa do Halo de Prata', 'especial', 18, 'v', ['missao', 'N88'], 'Um halo de prata com duas asas curvas.'],
    ['d', 9, 'faixa_placa_alada', 'Faixa da Placa Alada', 'especial', 17, 'r', ['missao', 'MC2'], 'Faixa dourada com uma placa de asas abertas.'],
    ['d', 10, 'faixa_livro_chamas', 'Faixa do Livro em Chamas', 'lendaria', 20, 'c', ['bau', 're_espelho', 30], 'Um livro aberto que arde sem queimar, preso à faixa de prata.'],
    ['d', 11, 'faixa_grifo', 'Faixa do Grifo', 'lendaria', 21, 'r', ['bau', 're_a3', 40], 'Um grifo de ouro em pé, de asas abertas.'],
    ['c', 0, 'laco_senhor_demonio', 'Laço do Senhor Demônio', 'lendaria', 24, 'a', ['bau', 're_a4', 40], 'A caveira de chifres de um senhor demônio, em ferro escuro.'],
    ['c', 1, 'abraco_serafico', 'Abraço Seráfico', 'lendaria', 23, 'v', ['bau', 'vf_esgoto', 40], 'Asas brancas abraçando um coração de ouro que brilha sozinho.'],
    ['c', 2, 'cinta_abismo', 'Cinta do Abismo', 'lendaria', 25, 'a', ['chefe', 're_a4_chefe'], 'Placas de couro vermelho e uma caveira de olhos acesos.'],
    ['c', 3, 'santidade_alada', 'Santidade Alada', 'especial', 20, 'r', ['chefe', 'tc5_chefe'], 'Prata gravada com duas asas e uma safira.'],
    ['c', 4, 'estilhacos_infernais', 'Estilhaços Infernais', 'especial', 21, 'a', ['drop', 're_a4_m0', 0.015], 'Estilhaços de ferro cravados no couro como espinhos.'],
    ['c', 5, 'justica_divina', 'Justiça Divina', 'lendaria', 22, 'd', ['chefe', 'om_guardia'], 'Aço com uma cruz de ouro e penas brancas.'],
    ['c', 6, 'trofeus_macabros', 'Troféus Macabros', 'especial', 19, 'a', ['drop', 'tc5_carniceiro', 0.015], 'Ossos e uma presa grande pendurados como troféus.'],
    ['c', 7, 'harmonia_celeste', 'Harmonia Celeste', 'especial', 20, 'v', ['chefe', 'om_casca'], 'Couro trançado e dois anjos de prata face a face.'],
    ['c', 8, 'serpente_vazio', 'Serpente do Vazio', 'lendaria', 24, 'c', ['chefe', 'tc6_chefe'], 'Uma cabeça de serpe com pedras roxas, sobre escamas negras.'],
    ['c', 9, 'ira_dos_ceus', 'Ira dos Céus', 'lendaria', 26, 'r', ['chefe', 'tc7_chefe'], 'Asas de ouro em torno de um cristal; o couro tem marcas de raio.'],
    ['c', 10, 'bocarra_runica', 'Bocarra Rúnica', 'especial', 21, 'c', ['drop', 'tc6_construto', 0.015], 'Uma fivela que parece uma boca de ferro, com runas acesas.'],
    ['c', 11, 'santuario_eterno', 'Santuário Eterno', 'lendaria', 26, 'd', ['missao', 'MC5'], 'Bronze gravado com um anjo de pé dentro de um nicho.'],
  ];
  // atributos pelo nível, pelo grau e pelo tema (vida sempre; um secundário; os lendários têm dois)
  const GM = { comum: 1, incomum: 1.1, rara: 1.2, especial: 1.35, lendaria: 1.55 };
  const SEG = { d: 'def', a: 'dano', r: 'vel', c: 'certeiro' };
  const MUL = { comum: 1, incomum: 2.2, rara: 4.5, especial: 7, lendaria: 12 };
  V.atributosCinto = function (grau, nivel, tema) {
    const g = GM[grau], at = { vida: Math.round(4 + nivel * 1.2 * g) };
    const sec = (t) => { const k = SEG[t]; if (!k) return; at[k] = (at[k] || 0) + Math.max(1, Math.ceil((k === 'def' || k === 'dano' ? nivel / 6 : nivel / 8) * g)); };
    sec(tema);
    if (grau === 'lendaria') sec(tema === 'd' ? 'a' : tema === 'a' ? 'd' : 'd');
    return at;
  };
  for (const [f, n, id, nome, grau, nivel, tema, , desc] of V.CINTOS_NOVOS) {
    V.ITEMS[id] = { name: nome, type: 'equip', slot: 'cinto', grau, nivel, at: V.atributosCinto(grau, nivel, tema), cor: '#8a6a40', desc, unico: true,
      valor: Math.round((3 + nivel * 2) * MUL[grau]), preco: Math.round((3 + nivel * 2) * MUL[grau] * 3), icone: IC(f, n) };
  }
  // a arte entra no mesmo atlas das outras peças (V.EQUIP_ATLAS, lido por src/equipamento.js)
  V.EQUIP_ATLAS = V.EQUIP_ATLAS || {};
  for (const id in V.CINTOS_ARTE_ANTIGOS) V.EQUIP_ATLAS[id] = { file: V.CINTOS_ARTE_ANTIGOS[id] };
  for (const [f, n, id] of V.CINTOS_NOVOS) V.EQUIP_ATLAS[id] = { file: IC(f, n) };
  // as bolsas usam o mesmo atlas para o ícone
  for (const id in (V.BOLSAS || {})) V.EQUIP_ATLAS[id] = { file: V.BOLSAS[id].icone };
})(window.V);
