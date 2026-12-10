window.V = window.V || {};
// As 12 bolsas (versão 2.7.0, arte do autor: assets/equip/icones/bolsas, tools/arte_2_7.py).
// A bolsa equipada define a capacidade real da bolsa de Zero (V.economia.slots). Ela não ocupa espaço; as
// bolsas guardadas viajam na bolsa como itens únicos ou ficam no Armazém. O nível de aprimoramento (Costureira)
// é o campo 'apr' do item (o mesmo campo do +N da forja, que o Armazém já guarda).
//
// Progressão (capacidade inicial -> máxima):
//   comum      6 -> 12   Bolsa Improvisada (a da história)       8 -> 14   Mochila Militar (soldados Fozag)
//   incomum   12 -> 20   Alforje do Viajante (Costureira, Selaria) 14 -> 24  Mochila do Mercenário (missão N37)
//   rara      16 -> 28   Mochila-Aljava do Caçador (Marga)        18 -> 30  Alforje do Alquimista (Botica do Cássio)
//   especial  24 -> 40   Equipagem do Explorador (baú, Ruínas)    26 -> 44  Mochila do Andarilho do Deserto (Fera Marcada)
//   lendária  34 -> 58   Mochila de Expedição (missão N95)        40 -> 64  Mochila de Couro de Fera (chefe da Rota Leste)
//             48 -> 80   Mochila Encantada (baú, Esgotos de Valfendra)
//             64 -> 99   Cofre Umbral (chefe do 7º andar da Torre de Caça) — nenhuma passa de 99
// Materiais: os que os monstros de cada região já deixam (Torre de Caça, Rotas Oeste e Leste, cavernas);
// ouro em escala com o que a história dá (≈200 na etapa 50, ≈700 na 100, ≈1600 na 147; a Torre de Caça depois).
(function (V) {
  'use strict';
  const IC = (n) => 'assets/equip/icones/bolsas/bolsas_' + (n < 10 ? '0' : '') + n + '.webp';
  // id, nome, grau, arte (folha), base, por nível, [ [materiais, ouro] por nível ], obtenção, descrição
  const B = (id, nome, grau, arte, base, por, niveis, onde, desc) => ({ id, nome, grau, icone: IC(arte), base, por, niveis, max: Math.min(99, base + por * niveis.length), onde, desc });
  V.BOLSAS = {};
  for (const b of [
    B('bg_improvisada', 'Bolsa Improvisada', 'comum', 0, 6, 2,
      [[{ garra: 2 }, 40], [{ garra: 3, osso: 2 }, 70], [{ casco_duna: 2, couro_duna: 1 }, 110]],
      'A primeira bolsa de Zero (Campo de Descarte).', 'Retalhos costurados com corda. Aguenta pouco, mas aguenta.'),
    B('bg_militar', 'Mochila Militar', 'comum', 8, 8, 2,
      [[{ fragmento: 4 }, 90], [{ fragmento: 6, liga: 1 }, 150], [{ liga: 3 }, 220]],
      'Cai de soldados e Lâminas Fozag (rara).', 'Lona grossa da guarnição. Duas fivelas, nenhum enfeite.'),
    B('bg_viajante', 'Alforje do Viajante', 'incomum', 1, 12, 2,
      [[{ couro_duna: 3 }, 120], [{ casco_duna: 3 }, 180], [{ couro_duna: 4, ferrao_vespa: 2 }, 260], [{ casca_espinho: 3, seiva_negra: 1 }, 340]],
      'À venda com a Costureira da aldeia e na Selaria de Valfendra.', 'Couro macio, dois bolsos laterais. A bolsa de quem anda longe.'),
    B('bg_mercenario', 'Mochila do Mercenário', 'incomum', 4, 14, 2,
      [[{ fragmento: 6, couro_duna: 2 }, 160], [{ liga: 2, casco_duna: 3 }, 230], [{ casca_espinho: 4 }, 300], [{ seiva_negra: 3, liga: 2 }, 380], [{ escama_lodo: 3, liga: 3 }, 460]],
      'Recompensa da missão do uniforme na Fortaleza (N37).', 'Couro escuro com fivela de ferro. Já pertenceu a alguém que não voltou.'),
    B('bg_cacador', 'Mochila-Aljava do Caçador', 'rara', 2, 16, 3,
      [[{ couro_duna: 5, garra: 4 }, 220], [{ seda_toca: 4, ferrao_vespa: 3 }, 320], [{ pena_vento: 3, casca_espinho: 4 }, 450], [{ osso_lamina: 4, seda_toca: 4 }, 600]],
      'Marga, a caçadora da aldeia, costura uma para quem lhe traz couro e garras.', 'Facas, flechas e uma aljava presa ao lado. Feita para a trilha.'),
    B('bg_alquimista', 'Alforje do Alquimista', 'rara', 5, 18, 3,
      [[{ glandula_lodo: 3, olho_lodo: 2 }, 260], [{ escama_lodo: 4, seiva_negra: 2 }, 360], [{ cristal_toca: 3, glandula_lodo: 4 }, 500], [{ po_ruina: 4, olho_lodo: 4 }, 650]],
      'À venda na Botica do Cássio (Rota Oeste).', 'Frascos presos em alças, cada um no seu lugar. Nada quebra lá dentro.'),
    B('bg_explorador', 'Equipagem do Explorador', 'especial', 3, 24, 4,
      [[{ cristal_toca: 4, osso_lamina: 3 }, 420], [{ lasca_ruina: 5, po_ruina: 3 }, 600], [{ pena_escarpa: 4, lasca_selo: 3 }, 800], [{ garra_paredao: 4, cinza_fosso: 3 }, 1000]],
      'Num baú esquecido nas Ruínas, além do Guardião.', 'Saco de dormir enrolado em cima e bolsos para tudo. Para quem não sabe quando volta.'),
    B('bg_deserto', 'Mochila do Andarilho do Deserto', 'especial', 6, 26, 3,
      [[{ casco_duna: 6, couro_duna: 4 }, 380], [{ ferrao_vespa: 5, casca_espinho: 4 }, 520], [{ cinza_viva: 3, casco_duna: 6 }, 680], [{ lasca_selo: 4, pena_escarpa: 3 }, 850], [{ nucleo_rachado: 2, cinza_viva: 4 }, 1050], [{ chifre_topo: 3, garra_paredao: 3 }, 1300]],
      'A Fera Marcada a deixa na primeira vez que cai (Provação).', 'Lona clara que não guarda o calor. A areia escorrega por ela.'),
    B('bg_expedicao', 'Mochila de Expedição', 'lendaria', 7, 34, 4,
      [[{ cinza_viva: 4, pena_escarpa: 4 }, 900], [{ nucleo_rachado: 3, lasca_selo: 4 }, 1150], [{ chifre_topo: 3, corrente_velha: 3 }, 1400], [{ coracao_torre: 2, garra_paredao: 4 }, 1700], [{ coracao_torre: 3, cinza_fosso: 4 }, 2000], [{ gema_rubra: 1, coracao_torre: 3 }, 2400]],
      'Recompensa das catacumbas do Coliseu (N95).', 'Feita para meses de estrada. Pesada vazia, leve cheia, dizem os carregadores.'),
    B('bg_couro_fera', 'Mochila de Couro de Fera', 'lendaria', 10, 40, 4,
      [[{ garra_paredao: 5, chifre_topo: 2 }, 1100], [{ chifre_topo: 4, cinza_viva: 4 }, 1400], [{ coracao_torre: 2, nucleo_rachado: 3 }, 1700], [{ coracao_torre: 3, corrente_velha: 4 }, 2100], [{ gema_rubra: 1, coracao_torre: 3 }, 2500], [{ po_sombrio: 2, gema_rubra: 1 }, 3000]],
      'O chefe do fim da Rota Leste a deixa na primeira vitória.', 'Escamas de uma coisa grande, presas com garras de outra maior.'),
    B('bg_encantada', 'Mochila Encantada', 'lendaria', 9, 48, 4,
      [[{ coracao_torre: 2, pena_escarpa: 5 }, 1400], [{ coracao_torre: 3, lasca_selo: 5 }, 1700], [{ po_sombrio: 1, cinza_fosso: 5 }, 2000], [{ gema_rubra: 1, coracao_torre: 3 }, 2400], [{ po_sombrio: 2, chifre_topo: 4 }, 2800], [{ gema_rubra: 1, po_sombrio: 2 }, 3300], [{ coracao_torre: 5, nucleo_rachado: 4 }, 3800], [{ gema_rubra: 2, po_sombrio: 3 }, 4400]],
      'Num baú lacrado nos Esgotos de Valfendra.', 'Runas que acendem no escuro. Cabe mais do que devia caber.'),
    B('bg_umbral', 'Cofre Umbral', 'lendaria', 11, 64, 7,
      [[{ coracao_torre: 5, po_sombrio: 2 }, 3000], [{ gema_rubra: 2, cinza_fosso: 6 }, 3800], [{ coracao_torre: 6, chifre_topo: 5 }, 4600], [{ po_sombrio: 4, nucleo_rachado: 6 }, 5500], [{ gema_rubra: 3, coracao_torre: 8, po_sombrio: 4 }, 6500]],
      'O chefe do 7º andar da Torre de Caça o guarda. Ninguém o tirou de lá ainda.', 'Uma placa negra com uma gema que pulsa. Abre para dentro de algum lugar.'),
  ]) V.BOLSAS[b.id] = b;
  V.BOLSA_TETO = 99;
  // itens: únicos (não empilham), viajam na bolsa, vão ao Armazém; vendem por pouco (nunca dá lucro comprar e vender)
  const MUL = { comum: 1, incomum: 2.2, rara: 4.5, especial: 7, lendaria: 12 };
  for (const id in V.BOLSAS) {
    const b = V.BOLSAS[id];
    V.ITEMS[id] = { name: b.nome, type: 'bolsa', grau: b.grau, unico: true, icone: b.icone, desc: b.desc + ' (' + b.base + ' espaços, até ' + b.max + ' com a Costureira.)',
      valor: Math.round(10 * MUL[b.grau] * (1 + b.base / 12)), preco: Math.round(40 * MUL[b.grau] * (1 + b.base / 12)) };
  }
  V.ITEMS.bg_viajante.preco = 180;
  V.ITEMS.bg_alquimista.preco = 950;
})(window.V);
