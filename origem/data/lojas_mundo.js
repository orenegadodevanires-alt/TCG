window.V = window.V || {};
// Balcões das lojas do catálogo de armas nas salas antigas (data/armas_fontes.js gera o que cada uma
// vende; aqui fica onde o jogador compra). Sem isso as lojas existiam só nos dados.
//   (a troca do Oram fica no Barracão de Troca, cenário 20: data/expansao_c1c2.js)
//   Forja do Deserto: forja de Qadir e o quadro de encomendas
//   (o ferreiro da Fortaleza trabalha na Forja da Fortaleza, cenário 40: data/expansao_c3c4.js)
(function (V) {
  'use strict';
  const R = V.ROOMS; if (!R) return;
  V.NPCS_EXTRA = Object.assign(V.NPCS_EXTRA || {}, {
    ferreiro_forte: { spr: 'fazendeiro', filtro: 'brightness(0.55) contrast(1.3) saturate(0.5)', esc: 1.08, name: 'Ferreiro da Fortaleza', h: 104 },
  });
  const poe = (id, ...ents) => { if (R[id]) R[id].entities.push(...ents); };
  poe('forja',
    { type: 'balcao', id: 'balcao_qadir', loja: 'forja_qadir', tx: 24, ty: 10, peca: 'mobilia_balcao_01', h: 56, label: 'Balcão da forja (comprar e vender)' },
    { type: 'ponto', id: 'encomendas_qadir', tx: 15, ty: 10, label: 'Encomendar uma arma a Qadir', linhas: ['Qadir aponta a parede de pedidos: material primeiro, ouro depois. A lâmina sai quando sai.'], faz: { encomendas: 'forja_qadir' } });
  V.FALAS = V.FALAS || {};
  V.FALAS.ferreiro_forte = [
    { linhas: ['Aço da casa. Para soldado da casa. Você é... da casa. Escolha e pague.'], faz: { loja: 'forja_fortaleza' } },
  ];
})(window.V);
