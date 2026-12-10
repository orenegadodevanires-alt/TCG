window.V = window.V || {};
// Arte das peças de equipamento: ícones originais do autor recortados das folhas de
// novos_assets/Equipamentos por tools/slice_icones.py (biblioteca completa em assets/equip/icones/atlas.json,
// 572 ícones). Cada peça do jogo (data/equipamento.js) aponta para o desenho que combina com o tipo,
// o material da descrição e o grau. O mesmo ícone serve a bolsa, a tela de equipamento, lojas, forja,
// item no chão, drop e descarte (tudo passa por V.drawItem).
// Sem arte enviada: os três cintos (nenhuma folha de cintos) — continuam com o ícone desenhado.
(function (V) {
  const I = (cat, n) => ({ file: 'assets/equip/icones/' + cat + '/' + cat + '_' + (n < 10 ? '0' : '') + n + '.webp' });
  V.EQUIP_ATLAS = {
    // cabeça
    eq_capuz_linho: I('capacetes', 16), eq_mascara_areia: I('capacetes', 19), eq_capuz_sentinela: I('capacetes', 23),
    eq_mascara_fera: I('capacetes', 9), eq_capuz_vento_rubro: I('capacetes', 11),
    // túnica
    eq_tunica_retalhos: I('armaduras', 73), eq_tunica_couro: I('armaduras', 49), eq_couraca_fozag: I('armaduras', 58), eq_manto_brasa: I('armaduras', 110),
    // calças
    eq_calca_lona: I('calcas', 56), eq_calca_reforcada: I('calcas', 49), eq_calca_patrulha: I('calcas', 4),
    // faixas de mão
    eq_faixas_pano: I('luvas', 23), eq_faixas_couro: I('luvas', 18), eq_luvas_garra: I('luvas', 56), eq_faixas_rubras: I('luvas', 36),
    // anéis
    eq_anel_osso: I('aneis', 22), eq_anel_cobre: I('aneis', 36), eq_anel_safira: I('aneis', 68), eq_anel_olho: I('aneis', 78), eq_anel_sol: I('aneis', 13),
    // amuletos
    eq_amuleto_dente: I('colares', 18), eq_amuleto_areia: I('colares', 24), eq_amuleto_selo: I('colares', 16), eq_amuleto_fera: I('colares', 55),
    // botas
    eq_sandalias: I('botas', 34), eq_botas_couro: I('botas', 36), eq_botas_duna: I('botas', 44), eq_botas_vento: I('botas', 66),
  };
})(window.V);
