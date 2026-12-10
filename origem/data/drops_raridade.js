window.V = window.V || {};
// Chance de drop pela RARIDADE do item (versão 2.8.2, pedido do autor). Aplicada por src/drops.js em todas as tabelas
// V.ENEMIES[k].drops depois que os sistemas montam as criaturas; o Bestiário mostra a chance já ajustada.
//
// Raridade: armas pelo campo rarity; equipamentos, cintos e bolsas pelo grau; materiais pelo valor de venda
// (0–3 comum, 4–6 incomum, 7–11 rara, 12–15 especial, 16+ lendária) ou pela tabela MAT_RARIDADE abaixo.
// Criatura: comum ×1; elite/subchefe/rara ×2; chefe ×4 (teto 100%). Não mudam: comida e água (sustento, não
// raridade), troféus de chefe (primeira vitória) e o material-assinatura que o chefe da região sempre deixa.
(function (V) {
  'use strict';
  V.DROP_RARIDADE = {
    material: { comum: 0.55, incomum: 0.38, rara: 0.2, especial: 0.1, lendaria: 0.04 },
    equip: { comum: 0.05, incomum: 0.035, rara: 0.022, especial: 0.015, lendaria: 0.006 },
    arma: { comum: 0.04, incomum: 0.025, rara: 0.012, especial: 0.006, lendaria: 0.003 },
    mult: { comum: 1, elite: 2, chefe: 4 },
  };
  // materiais sem valor de venda (história, sucata) e os que precisam de raridade própria
  V.MAT_RARIDADE = { garra: 'comum', osso: 'comum', peca_ferro: 'incomum', po_sombrio: 'especial', gema_rubra: 'lendaria', nucleo_fera: 'lendaria', brasa: 'especial' };
  // materiais pedidos (encomendas do ferreiro, Costureira, Marga, Mãe Inácia, flechas) que nenhuma criatura deixava
  V.DROPS_NOVOS = [
    // Garra de Criatura: bichos de garra
    ['lobo_demonio', 'garra'], ['fera_deserto', 'garra'], ['ceifador', 'garra'], ['tc1_fera', 'garra'], ['rw_a1_m0', 'garra'], ['om_lobo', 'garra'], ['re_a2_m2', 'garra'], ['tc4_ceifador', 'garra'],
    // Peça de Ferro Forjado: soldados de armadura e máquinas
    ['escudeiro_fozag', 'peca_ferro'], ['soldado_fozag', 'peca_ferro'], ['construto_lab', 'peca_ferro'], ['tc6_construto', 'peca_ferro'], ['re_a3_m2', 'peca_ferro'], ['om_componente', 'peca_ferro'], ['re_a4_m4', 'peca_ferro'],
    // Pó Sombrio: o que vem das fendas e da corrupção
    ['om_cria', 'po_sombrio'], ['om_ceifador', 'po_sombrio'], ['om_ceifador_elite', 'po_sombrio'], ['om_casca', 'po_sombrio'], ['om_guardia', 'po_sombrio'], ['raiz_necrotica', 'po_sombrio'], ['tc7_chefe', 'po_sombrio'], ['re_a3_m4', 'po_sombrio'],
    // Gema Rubra: guardiões antigos e chefes do fundo
    ['casca_roxa', 'gema_rubra'], ['rw_a4_chefe', 'gema_rubra'], ['re_a4_chefe', 'gema_rubra'], ['tc5_chefe', 'gema_rubra'], ['tc7_chefe', 'gema_rubra'], ['om_guardia', 'gema_rubra'], ['re_a1_m4', 'gema_rubra'],
  ];
  // itens de missão que caem de uma criatura (no lugar onde ela cai): mostrados no Bestiário
  V.DROPS_MISSAO = [
    { kind: 'om_casca', item: 'om_amostra_respira', missao: 'OM16', como: 'no lugar onde ela cai, com a operação ativa' },
  ];
})(window.V);
