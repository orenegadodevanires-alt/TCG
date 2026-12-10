window.V = window.V || {};
// Expansão do Capítulo V, cenários 13 e 14, e do Capítulo Final (docs/CANONE_EXPANSAO.md §7.2):
//   43 Acampamento da Seleção (início das Terras de Provação, entre as etapas 121 e 122)
//   44 Oásis da Provação (desvio no fim do Corredor dos Mil Olhos, entre 124 e 125)
//   45 Fazenda da Beira-Estrada (Estrada Verde, entre 130 e 131)
//   46 Estalagem da Encruzilhada (pátio, taverna e quarto; antes dos Portões, entre 134 e 135)
//   64 Catacumbas do Coliseu (corredor dos competidores entre a Arena e a Sala de Espera, entre 150 e 151;
//      troca de armas, nenhuma cura: as etapas 151 a 154 são desenhadas sem cura)
// Missões N53–N60 e N95–N96 em data/expansao_c5_vida.js. Nomes de fazendeiros, estalajadeiro, apostadores
// e ajudantes, e os prédios em si, são [produção] (regra 10 do cânone: o cânone não nomeia ninguém disso).
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;

  // ---------- construtores (o mesmo corredor de 12 linhas das salas antigas) ----------
  const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const saida = (tx, to, spawn, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn }, extra || {});
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, npc, tx, extra) => Object.assign({ type: 'pessoa', id, npc, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const sala = (id, nome, cen, w, tema, tiles, tileset, extra) => Object.assign({ id, name: nome, scenario: cen, w, h: 12, grid: mk(w), theme: tema, tileset, tiles,
    wind: tema === 'interior' ? 0 : 0.2, dark: tema === 'interior' ? 0.15 : 0.1, spawns: {}, entities: [] }, extra || {});
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns); r.entities.push(...ents); };

  // ---------- entradas novas nas salas antigas ----------
  // Terras Ressecadas: o acampamento logo depois do "Último Teste" (zona da etapa 121, tx 6); a trava
  // (tx 16) só deixa atravessar depois do quadro da seleção (N53).
  add('prov_a', { de_acamp: { tx: 12, ty: 10, face: 1 } }, [
    porta('pc_acamp', 12, 'tp_acampamento', 'de_terras', 'Acampamento da Seleção', { fachada: 'palicada_portao_01', alt: 200 }),
    { type: 'zone', id: 'tp_trava_quadro', tx: 16, ty: 7, w: 1, h: 4, event: 'tp_trava_quadro' },
  ]);
  // Corredor dos Mil Olhos: o desvio fica depois do fim da Estratégia (zona estr_fim, tx 93)
  add('prov_c', { de_oasis: { tx: 95, ty: 10, face: -1 } }, [
    porta('pc_oasis', 95, 'tp_oasis', 'de_corredor', 'Desvio entre as rochas', { forma: 'passagem' }),
  ]);
  // Estrada Verde: a porteira da fazenda entre o "Outro Mundo" (tx 8) e o chefe da caravana (tx 40)
  add('est_b', { de_fazenda: { tx: 26, ty: 10, face: 1 } }, [
    porta('pc_fazenda', 26, 'ef_fazenda', 'de_estrada', 'Fazenda da Beira-Estrada', { fachada: 'palicada_portao_01', alt: 200 }),
  ]);
  // Acampamento do Torneio: a estrada lateral para a estalagem, depois do quadro de apostas (tx 70);
  // a trava (tx 95) segura a caravana até a noite na estalagem (N60), antes dos Portões (etapa 135)
  add('est_c', { de_estalagem: { tx: 88, ty: 10, face: -1 } }, [
    porta('pc_estalagem', 88, 'ef_estalagem', 'de_estrada', 'Estalagem da Encruzilhada', { fachada: 'palicada_portao_01', alt: 200, se: { passoMin: 135 },
      texto: 'Uma porteira e uma placa: "Estalagem da Encruzilhada". Um homem varre o pátio e diz que só abre os quartos quando a caravana parar.' }),
    { type: 'zone', id: 'ef_trava_portao', tx: 95, ty: 7, w: 1, h: 4, event: 'ef_trava_portao' },
  ]);
  // a lista de chegada (etapa 135 -> 136) só está na mesa depois da noite na estalagem
  if (R.est_d) { const l = R.est_d.entities.find((e) => e.id === 'lista_chegada'); if (l && !l.se) l.se = { missao: 'N60' }; }
  // Arena Boamek: a grade das catacumbas abre entre a terceira e a quarta luta (N95) e depois da semifinal
  add('col_b', { de_catacumbas: { tx: 52, ty: 10, face: -1 } }, [
    porta('pc_catacumbas', 52, 'cb_catacumbas', 'de_arena', 'Catacumbas dos competidores', { forma: 'passagem', se: [{ missao: 'N95', estado: 'ativa' }, { flag: 'semi_ok' }],
      texto: 'A grade das catacumbas está baixada. Um ajudante Boamek do outro lado: "Só entre uma luta e outra, quando o juiz mandar."' }),
  ]);

  // ---------- 43. Acampamento da Seleção ----------
  const ac = R.tp_acampamento = sala('tp_acampamento', 'Acampamento da Seleção', 43, 60, 'dusk', 'deserto', 'sand',
    { bg: 'acampamento_militar', audio: 'deserto', wind: 0.5, dark: 0.25, cenarioClima: 13 });
  ac.spawns = { de_terras: { tx: 3, ty: 10, face: 1 } };
  ac.entities.push(
    movel('tenda_grande_01', 11, { h: 230 }), movel('tenda_pequena_01', 47, { h: 200 }), movel('torre_vigia_01', 55, { h: 330 }),
    movel('mobilia_barril_01', 39, { h: 52 }), movel('mobilia_sacos_01', 43, { h: 46 }),
    saida(0, 'prov_a', 'de_acamp'),
    { type: 'sign', tx: 5, ty: 10, text: 'ACAMPAMENTO DA SELEÇÃO. Clã Fozag. Só candidatos e mestres.' },
    pessoa('tp_mestre', 'mestre', 20, { nome: 'Mestre da Seleção', falas: 'tp_mestre' }),
    { type: 'sign', id: 'tp_quadro', tx: 25, ty: 10, event: 'tp_quadro', forma: 'quadro', text: 'Quadro da seleção.' },
    pessoa('tp_intendente', 'oficial', 34, { nome: 'Intendente da Seleção', falas: 'tp_intendente' }),
    ponto('racao_agua', 39, 'Pegar o cantil', { falas: 'tp_racao_agua', se: { semFlag: 'tp_racao' } }),
    ponto('racao_comida', 43, 'Pegar o pano de comida', { falas: 'tp_racao_comida', se: { semFlag: 'tp_racao' } }),
    pessoa('tp_candidato', 'soldado', 51, { nome: 'Iniciado reprovado', falas: 'tp_candidato' }),
  );

  // ---------- 44. Oásis da Provação ----------
  const oa = R.tp_oasis = sala('tp_oasis', 'Oásis da Provação', 44, 56, 'dusk', 'deserto', 'sand',
    { bg: 'deserto_cactos', audio: 'deserto', wind: 0.25, dark: 0.3, cenarioClima: 13 });
  oa.spawns = { de_corredor: { tx: 3, ty: 10, face: 1 } };
  fill(oa.grid, 22, 8, 26, 8, 2); fill(oa.grid, 28, 6, 32, 6, 2);    // pedras para subir e olhar o vale (o oásis fica atrás)
  oa.entities.push(
    saida(0, 'prov_c', 'de_oasis'),
    { type: 'sign', tx: 6, ty: 10, text: 'Riscos fundos na rocha: um caminho que não está no plano da prova. Alguém passou aqui antes.' },
    pessoa('tp_mestre_lamina', 'mestre_lamina', 12, { falas: 'tp_mestre_lamina', face: 1 }),
    { type: 'water', id: 'agua_oasis', tx: 45, ty: 10, label: 'Água do oásis' },
    { type: 'zone', id: 'oasis_agua', tx: 43, ty: 7, w: 4, h: 4 },
  );

  // ---------- 45. Fazenda da Beira-Estrada [produção] ----------
  const fz = R.ef_fazenda = sala('ef_fazenda', 'Fazenda da Beira-Estrada', 45, 100, 'verde', 'fazenda', 'grass',
    { bg: 'fazenda_campos', audio: 'estrada_verde', wind: 0.15, dark: 0, cenarioClima: 14 });
  fz.spawns = { de_estrada: { tx: 3, ty: 10, face: 1 } };
  const enf = (id, tx) => ({ type: 'enemy', id, kind: 'carniceiro', tx, ty: 10, dormant: true });
  fz.entities.push(
    movel('celeiro_grande_01', 17, { h: 270 }), movel('torre_silo_01', 33, { h: 300 }), movel('mobilia_cocho_01', 41, { h: 40 }),
    movel('mobilia_carrinho_01', 62, { h: 70 }), movel('moinho_vento_01', 92, { h: 400, alpha: 0.95 }),
    saida(0, 'est_b', 'de_fazenda'),
    { type: 'sign', tx: 6, ty: 10, text: 'Tábua riscada na porteira: "Fazenda da Beira-Estrada. Pão e água para a caravana. Feche a porteira."' },
    pessoa('fz_lauro', 'fz_lauro', 25, { falas: 'fz_lauro' }),
    pessoa('fz_ilse', 'fz_ilse', 29, { falas: 'fz_ilse', face: 1 }),
    pessoa('fz_cira', 'fz_cira', 37, { falas: 'fz_cira' }),
    { type: 'water', id: 'poco_fazenda', tx: 46, ty: 10, label: 'Poço da fazenda' },
    ponto('trigal', 54, 'Examinar a plantação', { w: 5, linhas: [{ who: null, text: 'Trigo até o peito de Zero. Ele passa a mão nas espigas. Nunca tinha tocado em nada que cresce de propósito.' }] }),
    // os carniceiros que seguiram a caravana desde o deserto, no fundo do trigal (N58)
    enf('fz_carn1', 72), enf('fz_carn2', 79), enf('fz_carn3', 86),
  );

  // ---------- 46. Estalagem da Encruzilhada [produção]: pátio, taverna e quarto ----------
  const ep = R.ef_estalagem = sala('ef_estalagem', 'Estalagem da Encruzilhada', 46, 64, 'dusk', 'estalagem', 'grass',
    { bg: 'estrada_floresta', audio: 'estrada_verde', wind: 0.12, dark: 0.2, cenarioClima: 14 });
  ep.spawns = { de_estrada: { tx: 3, ty: 10, face: 1 }, de_taverna: { tx: 34, ty: 10, face: 1 } };
  ep.entities.push(
    movel('celeiro_estabulo_01', 12, { h: 210 }), movel('mobilia_barril_02', 44, { h: 52 }), movel('tenda_pequena_01', 54, { h: 200 }),
    saida(0, 'est_c', 'de_estalagem'),
    { type: 'sign', tx: 6, ty: 10, text: 'Tábua riscada: "Estalagem da Encruzilhada. Cama, sopa e estábulo. A capital fica a um dia."' },
    pessoa('ef_cavalarico', 'ef_cavalarico', 20, { falas: 'ef_cavalarico', face: 1 }),
    porta('pc_taverna', 34, 'ef_taverna', 'de_patio', 'Estalagem: salão e quartos', { fachada: 'loja_estalagem_01', alt: 300 }),
    pessoa('ef_carroceiro', 'ef_carroceiro', 48, { falas: 'ef_carroceiro' }),
  );
  const tv = R.ef_taverna = sala('ef_taverna', 'Salão da Estalagem', 46, 60, 'interior', 'taverna', 'stone', { audio: 'interiores', safe: true, dark: 0.2, cenarioClima: 14 });
  tv.spawns = { de_patio: { tx: 3, ty: 10, face: 1 }, de_quarto: { tx: 56, ty: 10, face: -1 } };
  tv.entities.push(
    movel('fachada_parede_lareira_01', 10, { h: 270 }), movel('mobilia_balcao_01', 21, { h: 62 }), movel('mobilia_barris_01', 26, { h: 52 }),
    movel('mobilia_mesa_01', 35, { h: 50 }), movel('mobilia_mesa_01', 43, { h: 50 }), movel('mobilia_mesa_01', 51, { h: 50 }),
    saida(0, 'ef_estalagem', 'de_taverna'),
    pessoa('ef_estalajadeiro', 'ef_estalajadeiro', 22, { falas: 'ef_estalajadeiro' }),
    { type: 'balcao', id: 'balcao_estalagem', loja: 'estalagem', tx: 19, ty: 10, label: 'Balcão (sopa, pão e água)' },
    pessoa('ef_oram', 'comerciante', 30, { falas: 'ef_oram', face: 1 }),
    // a mesa dos apostadores: três conversas, uma por mesa (N59)
    pessoa('ef_apost1', 'ef_apost1', 37, { falas: 'ef_apost' }),
    pessoa('ef_apost2', 'ef_apost2', 45, { falas: 'ef_apost' }),
    pessoa('ef_apost3', 'ef_apost3', 53, { falas: 'ef_apost' }),
    { type: 'escuta', id: 'escuta_aposta1', tx: 33, ty: 7, w: 3, h: 3, se: { passoMin: 135 },
      linhas: [['ef_apost1', 'Kael Koani paga uma por uma. Apostar nele é guardar moeda no bolso dos outros.'], ['ef_apost1', 'O que vale é o segundo lugar. Quem chega na final contra ele?']] },
    { type: 'escuta', id: 'escuta_aposta2', tx: 41, ty: 7, w: 3, h: 3, se: { passoMin: 135 },
      linhas: [['ef_apost2', 'O filho do rei passa das primeiras. Os Vanires sempre passam das primeiras.'], ['ef_apost2', 'E o Aron do machado? Cabeça quente. Cai cedo ou cai tarde, mas cai.']] },
    { type: 'escuta', id: 'escuta_aposta3', tx: 49, ty: 7, w: 3, h: 3, se: { passoMin: 135 },
      linhas: [['ef_apost3', 'E o garoto Fozag? Ninguém aposta. Não tem nem cotação no quadro.'], ['ef_apost3', 'Se ele passar da primeira luta, eu pago a rodada para a estalagem inteira.']] },
    porta('pc_quarto', 56, 'ef_quarto', 'de_salao', 'Quarto da estalagem', { fachada: 'mobilia_porta_01', alt: 150, se: { missao: 'N60' },
      texto: 'Uma porta de quarto com o número pintado. Trancada. A chave fica no balcão, com o estalajadeiro.' }),
  );
  const qt = R.ef_quarto = sala('ef_quarto', 'Quarto da Estalagem', 46, 26, 'interior', 'residencia', 'stone', { audio: 'interiores', safe: true, dark: 0.25, cenarioClima: 14 });
  qt.spawns = { de_salao: { tx: 3, ty: 10, face: 1 } };
  qt.entities.push(
    movel('mobilia_cama_01', 18, { h: 56 }), movel('fachada_parede_lareira_02', 11, { h: 240 }),
    saida(0, 'ef_taverna', 'de_quarto'),
    { type: 'fogueira', id: 'fogueira_estalagem', tx: 11, ty: 10 },
    ponto('ef_janela', 22, 'Olhar pela janela', { linhas: [{ who: null, text: 'Lá fora, a estrada some no escuro. Do outro lado, uma luz grande e espalhada no horizonte: a capital, acordada a noite inteira.' }] }),
  );

  // ---------- 64. Catacumbas do Coliseu: corredor dos competidores (sem cura) ----------
  const cb = R.cb_catacumbas = sala('cb_catacumbas', 'Catacumbas do Coliseu', 64, 60, 'interior', 'masmorra', 'stone',
    { bg: 'masmorra_arcos', audio: 'coliseu_duelo', dark: 0.35, cenarioClima: 16 });
  cb.spawns = { de_arena: { tx: 3, ty: 10, face: 1 }, de_espera: { tx: 56, ty: 10, face: -1 } };
  cb.entities.push(
    movel('mobilia_castical_parede_01', 9, { h: 60, sobe: 3 }), movel('mobilia_cabide_armas_01', 15, { h: 120 }), movel('mobilia_armadura_01', 21, { h: 120 }),
    movel('mobilia_banco_01', 27, { h: 40 }), movel('mobilia_castical_parede_01', 34, { h: 60, sobe: 3 }), movel('mobilia_grade_01', 41, { h: 110, sobe: 2 }),
    movel('mobilia_castical_parede_01', 50, { h: 60, sobe: 3 }),
    saida(0, 'col_b', 'de_catacumbas', { label: 'Arena Boamek' }),
    { type: 'sign', tx: 5, ty: 10, text: 'CORREDOR DOS COMPETIDORES. Armas no cabide. Remédio, só depois do torneio.' },
    ponto('cb_cabide', 15, 'Trocar de arma no cabide', { linhas: [{ who: null, text: 'Lâminas do clã Boamek penduradas em fila, todas com o mesmo fio. Zero pode deixar e pegar o que quiser.' }], faz: { arsenal: true } }),
    pessoa('cb_ajudante1', 'cb_ajudante1', 18, { falas: 'cb_ajudante1' }),
    pessoa('cb_ajudante2', 'cb_ajudante2', 29, { falas: 'cb_ajudante2', face: 1 }),
    // a grade alta dá para a arena de outra luta (N96)
    { type: 'escuta', id: 'escuta_grade', tx: 40, ty: 7, w: 3, h: 3, se: { passoMax: 151 },
      linhas: [['escuta_grade', 'Pela grade, lá em cima: gritos, pés batendo na pedra, alguém caindo na areia.'], ['escuta_grade', 'A plateia ficou em silêncio de novo.']] },
    saida(59, 'col_c', 'de_b', { label: 'Sala de Espera da Final', requires: 'semi_ok' }),
  );

  // ---------- céu, clima, conjunto pintado ----------
  const C = V.CLIMA;
  if (C) for (const [n, base] of [[43, 13], [44, 13], [45, 14], [46, 14], [64, 16]]) if (!C[n] && C[base]) C[n] = Object.assign({}, C[base]);
  if (C && C[43]) C[43].nome = 'Acampamento da Seleção';
  if (C && C[44]) C[44].nome = 'Oásis da Provação';
  if (C && C[45]) C[45].nome = 'Fazenda da Beira-Estrada';
  if (C && C[46]) C[46].nome = 'Estalagem da Encruzilhada';
  if (C && C[64]) C[64].nome = 'Catacumbas do Coliseu';
  V.SALAS_C5 = ['tp_acampamento', 'tp_oasis', 'ef_fazenda', 'ef_estalagem', 'ef_taverna', 'ef_quarto', 'cb_catacumbas'];
  for (const id of V.SALAS_C5) if (R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;
})(window.V);
