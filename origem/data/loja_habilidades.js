window.V = window.V || {};
// Loja de Habilidades: estrutura pronta, catálogo vazio. O autor vai mandar as folhas das habilidades novas.
//
// Regras, ditadas pelo autor em 12/11:
//  - Cada habilidade exige uma CLASSE e um NÍVEL DE CLASSE mínimo (não o nível do personagem, que vai até 150).
//  - Ao atingir o nível, a habilidade fica disponível na loja e é preciso COMPRAR.
//  - Depois de comprada, o jogador escolhe qual sequência de combo ela substitui. Exemplo: o "soco, soco, chute"
//    (seq 'PPK') das mãos passa a sair com o golpe novo. Dá para desfazer e trocar de volta.
//
// Formato de uma entrada (todos os campos são dados; o golpe e a folha seguem o padrão de data/combos.js):
//   { id: 'hab_x', nome: '…', desc: '…',
//     classe: 'aprendiz' | 'gatuno' | 'mercenario', nivelClasse: 12, preco: 800,
//     familia: 'desarmado' | 'katana' | 'adaga' | 'machado' | 'lanca' | 'espada' | …, (a mesma de V.combos.familia)
//     seqs: ['PPK', 'PKP'],    sequências que ela pode substituir (o jogador escolhe uma)
//     golpe: 'id_em_V.COMBOS_DATA.golpes',   com a folha nova recortada como as outras
//     skin: 'crianca' | 'dez' | null }        se a folha só existir para uma idade
//
// Estado salvo em S: S.habilidades = { id: true } (compradas) e S.combosTrocados = { 'familia:SEQ': golpe }.
V.LOJA_HABILIDADES = [];
// Catálogo (folhas do autor de 13/11; recorte em tools/slice_habilidades.py). Na loja a vitrine mostra a folha
// inteira, com o monstro levando o golpe; o golpe comprado sai sem o monstro (decisão do autor). Nomes nossos.
// Criança: Aprendiz e Gatuno (katar e katana); aos 10: Mercenário (adaga e espada). Preço em ouro.
(function () {
  const KT = ['PPPP', 'PPP', 'KPP', 'PK'], KN = ['PPP', 'PK', 'KPK', 'PPK'], AD = ['PP', 'KPP', 'PKP', 'PK'], ES = ['PPP', 'PK', 'KPK', 'PPK'];
  const h = (id, nome, classe, nivelClasse, preco, familia, skin, seqs, desc) => ({ id: 'hab_' + id, nome, classe, nivelClasse, preco, familia, skin, seqs, golpe: 'hab_' + id, desc });
  V.LOJA_HABILIDADES = [
    h('cruz_sangrenta', 'Cruz Sangrenta', 'aprendiz', 4, 500, 'katar', 'crianca', KT, 'Os dois katares cruzam no peito do inimigo e se abrem em X. Dois impactos, o segundo mais forte.'),
    h('petalas', 'Pétalas de Sangue', 'aprendiz', 8, 900, 'katana', 'crianca', KN, 'Quatro cortes curtos em sequência, cada um puxando o próximo, como pétalas soltas no vento.'),
    h('salto_cabeca', 'Salto sobre a Cabeça', 'gatuno', 4, 1400, 'katar', 'crianca', KT, 'Zero corre, crava o katar na cabeça do inimigo e aterrissa do outro lado com um segundo golpe.'),
    h('corte_tendao', 'Corte no Tendão', 'gatuno', 8, 2000, 'katar', 'crianca', KT, 'Um golpe baixo atrás do joelho derruba a guarda; o segundo vem antes de o inimigo se firmar.'),
    h('sob_a_fera', 'Sob o Ventre da Fera', 'gatuno', 12, 2800, 'katar', 'crianca', KT, 'Zero desliza por baixo do inimigo e abre o ventre dele com os dois katares para cima.'),
    h('escalada', 'Escalada da Presa', 'gatuno', 16, 3600, 'katar', 'crianca', KT, 'Sobe pelo corpo do inimigo cravando os katares e desce com um golpe do alto. Três impactos.'),
    h('tempestade', 'Tempestade de Adagas', 'mercenario', 5, 4500, 'adaga', 'dez', AD, 'Seis lâminas de vento em seguida, de perto e de longe. Fraco a cada corte, devastador no total.'),
    h('joelho_gigante', 'Joelho do Gigante', 'mercenario', 12, 6000, 'adaga', 'dez', AD, 'Um corte no joelho põe o inimigo de joelhos; o segundo vem de cima, na nuca.'),
    h('danca_lamina', 'Dança da Lâmina Longa', 'mercenario', 20, 7500, 'espada', 'dez', ES, 'Quatro giros da espada, cada um mais largo. O último afasta quem estiver perto.'),
    h('peito_aberto', 'Peito Aberto', 'mercenario', 30, 9500, 'adaga', 'dez', AD, 'As duas adagas entram juntas no peito e abrem a armadura; o golpe final atravessa.'),
    h('dorso_fera', 'Montaria do Caçador', 'mercenario', 45, 13000, 'adaga', 'dez', AD, 'Zero salta no dorso da presa e crava as adagas até ela cair. O golpe mais forte do Mercenário.'),
  ];
  // golpes (mesmo formato de V.COMBOS_DATA.golpes; janelas = quadros de impacto da folha de 25 quadros)
  const g = (id, anim, janelas, mult, hh, oy, nome, extra) => Object.assign({ anim, janelas, mult, hh, oy, final: 1, teto: 1.05, nome, hab: true }, extra || {});
  Object.assign(V.COMBOS_DATA.golpes, {
    hab_escalada: g('escalada', 'z4:g6_hab_escalada', [[10, 12], [14, 16], [19, 22]], 1.5, 80, -20, 'Escalada da Presa'),
    hab_salto_cabeca: g('salto_cabeca', 'z4:g6_hab_salto_cabeca', [[10, 12], [19, 21]], 1.7, 70, -10, 'Salto sobre a Cabeça'),
    hab_cruz_sangrenta: g('cruz_sangrenta', 'z4:g6_hab_cruz_sangrenta', [[8, 9], [18, 21]], 1.6, 50, 20, 'Cruz Sangrenta'),
    hab_corte_tendao: g('corte_tendao', 'z4:g6_hab_corte_tendao', [[8, 10], [18, 20]], 1.8, 50, 30, 'Corte no Tendão'),
    hab_sob_a_fera: g('sob_a_fera', 'z4:g6_hab_sob_a_fera', [[11, 13], [20, 22]], 1.9, 50, 40, 'Sob o Ventre da Fera'),
    hab_petalas: g('petalas', 'z4:g6_hab_petalas', [[8, 9], [12, 13], [17, 18], [20, 21]], 1.2, 60, 10, 'Pétalas de Sangue'),
    hab_tempestade: g('tempestade', 'z10:hab_tempestade', [[3, 3], [7, 7], [12, 12], [15, 15], [18, 18], [22, 22]], 1.1, 60, 10, 'Tempestade de Adagas'),
    hab_joelho_gigante: g('joelho_gigante', 'z10:hab_joelho_gigante', [[8, 9], [20, 21]], 2.0, 70, 0, 'Joelho do Gigante'),
    hab_danca_lamina: g('danca_lamina', 'z10:hab_danca_lamina', [[7, 8], [12, 13], [17, 18], [21, 23]], 1.5, 70, 0, 'Dança da Lâmina Longa', { area: 1 }),
    hab_peito_aberto: g('peito_aberto', 'z10:hab_peito_aberto', [[8, 10], [22, 24]], 2.4, 60, 10, 'Peito Aberto'),
    hab_dorso_fera: g('dorso_fera', 'z10:hab_dorso_fera', [[13, 15], [20, 21]], 2.8, 90, -30, 'Montaria do Caçador'),
  });
})();
(function (V) {
  'use strict';
  const L = (V.lojaHabilidades = {});
  const cl = (G) => (V.classeZero ? V.classeZero(G) : G.S.classe);
  const ORDEM = ['aprendiz', 'gatuno', 'mercenario'];
  L.def = (id) => V.LOJA_HABILIDADES.find((h) => h.id === id) || null;
  // requisito: a classe atual é a da habilidade ou uma posterior; o nível de classe só conta na própria classe
  L.pode = function (G, id) {
    const h = L.def(id), S = G.S; if (!h) return { ok: false, motivo: 'não existe' };
    const a = ORDEM.indexOf(cl(G)), b = ORDEM.indexOf(h.classe);
    if (a < b) return { ok: false, motivo: 'exige a classe ' + ((V.CLASSES && V.CLASSES[h.classe] && V.CLASSES[h.classe].nome) || h.classe) };
    if (a === b && (S.nivelClasse || 1) < h.nivelClasse) return { ok: false, motivo: 'exige nível de classe ' + h.nivelClasse };
    if (h.skin && V.combos && V.combos.grupo(G) !== h.skin) return { ok: false, motivo: h.skin === 'dez' ? 'só aos 10 anos' : 'só na infância' };
    return { ok: true };
  };
  L.comprar = function (G, id) {
    const h = L.def(id), S = G.S, p = L.pode(G, id); if (!p.ok) return p;
    S.habilidades = S.habilidades || {}; if (S.habilidades[id]) return { ok: false, motivo: 'já comprada' };
    if ((S.gold || 0) < h.preco) return { ok: false, motivo: 'ouro insuficiente' };
    S.gold -= h.preco; S.habilidades[id] = true; return { ok: true };
  };
  L.equipar = function (G, id, seq) {
    const h = L.def(id), S = G.S; if (!h || !(S.habilidades && S.habilidades[id])) return { ok: false, motivo: 'não comprada' };
    if (!h.seqs.includes(seq)) return { ok: false, motivo: 'essa sequência não pode ser trocada por ela' };
    S.combosTrocados = S.combosTrocados || {}; S.combosTrocados[h.familia + ':' + seq] = h.golpe; return { ok: true };
  };
  L.desfazer = function (G, familia, seq) { const t = G.S.combosTrocados; if (t) delete t[familia + ':' + seq]; return { ok: true }; };
})(window.V);
