// Origin Survival 2.9.2 — remaster dos pisos (Superprompt Master 02, 16/12/2026).
// Corrige pisos que não combinavam com o lugar (areia e dunas dentro de casa, calçada de rua na biblioteca,
// piso de loja e de taverna nas casas dos moradores, entulho de masmorra no laboratório...).
// Só a IMAGEM do piso muda: cada conjunto novo é uma cópia do conjunto que a sala já usava (paredes, props, som,
// iluminação e perfil de mecanismos continuam iguais) com outro chão e outra massa. A colisão é a grade da sala
// e não é tocada. Para desfazer uma sala, basta tirar a linha dela de SALAS abaixo.
(function () {
  'use strict';
  const T = window.V && V.TILESETS, R = window.V && V.ROOMS;
  if (!T || !R) return;
  // pisos novos pintados (assets/tiles/pisos2) — faixa de 124 px com a superfície em y = 40, como as demais
  const NOVO = {
    pedra_int: { file: 'pisos2/pedra_int.webp', topo: 40, w: 868, h: 124 },        // lajes cinza dos fundos pintados int_*
    tabuas_palha: { file: 'pisos2/tabuas_palha.webp', topo: 40, w: 902, h: 124 },  // celeiro e estábulo
    madeira_casa: { file: 'pisos2/madeira_casa.webp', topo: 40, w: 902, h: 124 },  // casas de morador
  };
  const piso = (k) => NOVO[k] || (T[k] && T[k].chao);
  const massa = (k) => T[k] && T[k].massa;
  // conjunto derivado: base (o que a sala já usava) + chão + massa de outro material
  // (os nomes não casam com nenhum filtro novo de som/luz/mecanismos: tudo continua como era)
  const DERIVADOS = {
    abrigo_pedra: ['abrigo', 'pedra_int', 'ferraria'],
    abrigo_tabuas: ['abrigo', 'tabuas_palha', 'fortaleza_casa'],
    abrigo_forja: ['abrigo', 'ferraria', 'ferraria'],
    cidade_biblio: ['cidade', 'biblioteca', 'biblioteca'],
    cidade_tav: ['cidade', 'taverna', 'taverna'],
    cidade_salao: ['cidade', 'mansao', 'mansao'],
    masmorra_pedra: ['masmorra', 'pedra_int', 'ferraria'],
    masmorra_biblio: ['masmorra', 'biblioteca', 'biblioteca'],
    masmorra_marmore: ['masmorra', 'laboratorio_cidade', 'laboratorio_cidade'],
    fortaleza_pedra: ['fortaleza', 'pedra_int', 'ferraria'],
    fortaleza_rua: ['fortaleza', 'estrada', 'estrada'],
    mansao_terra: ['mansao', 'fazenda', 'fazenda'],
    mansao_madeira: ['mansao', 'madeira_casa', 'residencia'],
    loja_madeira: ['loja', 'madeira_casa', 'residencia'],
    loja_pedra: ['loja', 'pedra_int', 'ferraria'],
    taverna_madeira: ['taverna', 'madeira_casa', 'residencia'],
    taverna_pedra: ['taverna', 'pedra_int', 'ferraria'],
  };
  for (const k in DERIVADOS) {
    const [b, p, m] = DERIVADOS[k], base = T[b], ch = piso(p);
    if (!base || !ch || T[k]) continue;
    const c = JSON.parse(JSON.stringify(base));
    c.chao = JSON.parse(JSON.stringify(ch));
    if (massa(m)) c.massa = JSON.parse(JSON.stringify(massa(m)));
    delete c.chao_ini; delete c.chao_fim;
    c.pisoV2 = p;
    T[k] = c;
  }
  const SALAS = {
    // interiores do deserto que tinham o chão de fora (lajes com dunas e esqueleto)
    posto: 'abrigo_pedra', abrigo: 'abrigo_pedra', quartel: 'abrigo_pedra', c1_haddad: 'abrigo_pedra', c2_doentes: 'abrigo_pedra',
    camara_campo: 'abrigo_pedra', cofre_sino: 'abrigo_pedra',
    celeiro: 'abrigo_tabuas', c1_barracao: 'abrigo_tabuas', mc_liam_estabulo: 'abrigo_tabuas',
    forja: 'abrigo_forja',
    // Valfendra e Coliseu: calçada de rua dentro de prédio
    val_b: 'cidade_biblio', val_e: 'cidade_tav', col_c: 'cidade_salao',
    // fortaleza e laboratório com entulho de masmorra
    fort_c: 'masmorra_pedra', fort_d: 'masmorra_biblio', om_nucleo: 'masmorra_marmore',
    // torre (interior) e rua de vila com cercas e entulho militar
    c2_torre: 'fortaleza_pedra', re_v2: 'fortaleza_rua',
    // piso de mansão numa estufa e nas casas da floresta
    rw_v4_c4: 'mansao_terra', on_ala: 'mansao_madeira',
  };
  // casas dos moradores das vilas: piso de casa (madeira e pedra alternadas), não mais o da loja ou da taverna
  for (const v of ['rw_v1', 're_v1']) for (let i = 1; i <= 6; i++) SALAS[v + '_c' + i] = i % 2 ? 'loja_madeira' : 'loja_pedra';
  for (const v of ['rw_v3', 're_v3']) for (let i = 1; i <= 6; i++) SALAS[v + '_c' + i] = i % 2 ? 'taverna_pedra' : 'taverna_madeira';
  const POR_SALA = V.TILESET_POR_SALA || (V.TILESET_POR_SALA = {});
  V.PISOS_V2 = {};
  for (const id in SALAS) {
    const k = SALAS[id], r = R[id];
    if (!r || !T[k]) continue;
    if (r.tiles) r.tiles = k; else POR_SALA[id] = k;
    V.PISOS_V2[id] = k;
  }

  // Baús interativos (bau2) por ambiente: o baú nobre dourado aparecia igual em caverna, esgoto e catacumba.
  // Só muda a arte (peca); abrir, trancar, recompensa e flag continuam iguais. Arte da biblioteca de móveis
  // (assets/construcoes/mobilia_bau_XX), registrada no catálogo de mecanismos como bau_v2_XX.
  const BAU = {
    observatorio: 'bau_v2_03', est_b: 'bau_v2_03',                     // rocha e estrada: madeira escura com ferro
    caverna_c: 'bau_v2_09', re_espelho: 'bau_v2_09',                    // caverna: baú velho e gasto
    ruinas_d: 'bau_v2_13',                                              // câmara dos registros: madeira entalhada
    sub_c: 'bau_v2_20', re_a3: 'bau_v2_20',                             // subsolo: ferro escuro
    val_e: 'bau_v2_08',                                                 // estalagem: madeira com latão
    vf_esgoto: 'bau_v2_07', fort_drenagem: 'bau_v2_07',                 // esgoto: ferro negro
    cb_catacumbas: 'bau_v2_21', re_a4: 'bau_v2_21',                     // masmorra e catacumba: ferro com cintas
  };                                                                    // fort_galeria (Galeria do Trono) fica com o nobre
  // os baús de equipamento (src/bolsas.js) nascem depois deste arquivo: a arte é aplicada quando a sala carrega
  V.BAUS_V2 = {};
  const aplicaBaus = (id) => {
    const r = R[id], p = BAU[id]; if (!r || !p) return;
    for (const e of r.entities || []) if (e.type === 'bau2' && (!e.peca || e.peca === 'bau_nobre')) { e.peca = p; e.h = 40; V.BAUS_V2[e.id] = p; }
  };
  const instala = () => {
    const G = V.game; if (!G || !G.loadRoom || G._bausV2) return;
    const lr = G.loadRoom; G._bausV2 = true;
    G.loadRoom = function (id) { try { aplicaBaus(id); } catch (e) { /* a arte nunca impede a sala de abrir */ } return lr.apply(this, arguments); };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instala); else instala();
})();
