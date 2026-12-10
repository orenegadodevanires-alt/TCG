window.V = window.V || {};
// Expansão dos Capítulos III e IV (cenários 28 a 42 de docs/CANONE_EXPANSAO.md §7.2; missões N23 a N52, §8.3 e §8.4).
//
// Salas novas, todas ligadas por porta, saída ou passagem à sala antiga que a tabela do cânone nomeia:
//   28 Celas Inferiores ........ descida em "As Celas" (lab_a)
//   29 Bancada de Agnes ........ porta em "Observação e Arquivos" (lab_d)
//   30 Casa de Máquinas ........ atrás do painel de "A Cela Aberta" (lab_b)
//   31 Escadaria do Sol ........ arco no começo do "Lugar Proibido" (ruinas_a)
//   32 Sala dos Ecos ........... entre a Porta de Sangue (ruinas_b) e a Arena do Guardião (ruinas_c)
//   33 Campo de Treino ......... junto ao Posto dos Iniciados (desf_b)
//   34 Ravina da Patrulha ...... trilha do alto do Desfiladeiro (desf_d)
//   35–40 Mansão Fortaleza Fozag: caserna, cozinhas, ala residencial, biblioteca (estante que gira),
//         galeria do trono e forja (passagem atrás do fole), a partir do Pátio (fort_a)
//   41 Galerias de Drenagem .... fim do Corredor de Emergência (sub_c), saída para a Avaliação (sub_d)
//   42 Torre da Cachoeira ...... escadaria a partir da Avaliação (sub_d)
//
// As travas das missões obrigatórias (a etapa seguinte do roteiro só fica disponível depois da missão)
// estão em data/expansao_c3c4_vida.js, junto das missões. Aqui ficam as salas, as portas novas nas salas
// antigas e as portas/grades que as travas abrem. Tudo o que só existe por decisão de produção está
// marcado com [produção] (regra 10 do cânone).
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;

  // ---------- construtores (o mesmo corredor de 12 linhas das salas antigas) ----------
  const mk = (w, teto) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, teto == null ? 2 : teto, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const saida = (tx, to, spawn, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn }, extra || {});
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, npc, tx, extra) => Object.assign({ type: 'pessoa', id, npc, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const placa = (tx, text, extra) => Object.assign({ type: 'sign', tx, ty: 10, text }, extra || {});
  const inimigo = (id, kind, tx, extra) => Object.assign({ type: 'enemy', id, kind, tx, ty: 10, dormant: true }, extra || {});
  const grade = (id, tx) => ({ type: 'door', id, tx, ty: 10, h: 3 });
  const sala = (id, nome, cen, w, tema, tiles, extra) => Object.assign({ id, name: nome, scenario: cen, w, h: 12, grid: mk(w), theme: tema, tileset: 'stone', tiles,
    wind: tema === 'interior' ? 0 : 0.15, dark: tema === 'interior' ? 0.3 : 0.15, spawns: {}, entities: [] }, extra || {});
  // escada de pedra andável: um degrau de um tile por coluna (src/world.js transforma em rampa)
  const escada = (g, x0, y0, n, dir) => { for (let i = 1; i <= n; i++) fill(g, x0 + i, y0 - i * (dir || 1), x0 + i, 11, 1); };

  // ---------- portas novas nas salas antigas ----------
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns || {}); r.entities.push(...(ents || [])); };
  const ent = (sala, id) => R[sala] && R[sala].entities.find((e) => e.id === id);
  const exitPara = (sala, to) => R[sala] && R[sala].entities.find((e) => e.type === 'exit' && e.to === to);

  // C08 — As Celas: descida para as celas de baixo; a grade do corredor de cima se ergue pela manivela de lá (N23)
  add('lab_a', { de_celas: { tx: 19, ty: 10, face: 1 } }, [
    porta('pv_celas_inf', 19, 'lab_celas', 'de_cima', 'Descer às Celas Inferiores', { forma: 'alcapao' }),
    grade('c3_grade_celas', 22),
  ]);
  add('lab_b', { de_maquinas: { tx: 65, ty: 10, face: -1 } }, [
    porta('pv_maquinas', 65, 'lab_maquinas', 'de_painel', 'Atrás do painel: Casa de Máquinas', { fachada: 'fachada_portal_05', alt: 220, se: { passoMin: 78 },
      texto: 'Atrás do painel da Cela 9, uma portinhola de serviço presa por parafusos. Com a coisa solta no corredor, não há tempo agora.' }),
  ]);
  add('lab_d', { de_bancada: { tx: 30, ty: 10, face: 1 } }, [
    porta('pv_bancada', 30, 'lab_bancada', 'de_obs', 'Bancada de Agnes', { fachada: 'fachada_portal_03', alt: 220, se: { semFlag: 'queimar_ativo' }, texto: 'O fogo já tomou a porta da bancada.' }),
  ]);
  // reserva de fusível que a placa do gerador ensina a achar (N27): o gerador religa mais depressa
  add('lab_c', null, [{ type: 'material', id: 'fus_reserva', mat: 'fusivel', tx: 5, ty: 10, label: 'Fusível reserva (sob a tampa)', se: { flag: 'mis_N27' } }]);

  // C09 — arco claro no começo do Lugar Proibido; a Sala dos Ecos entra entre a Porta de Sangue e a Arena
  add('ruinas_a', { de_escada: { tx: 13, ty: 10, face: 1 } }, [
    porta('pv_escada_sol', 13, 'ruinas_escada', 'de_ruinas', 'Escadaria clara', { fachada: 'fachada_arcada_01', alt: 260 }),
  ]);
  { const e = exitPara('ruinas_b', 'ruinas_c'); if (e) { e.to = 'ruinas_ecos'; e.spawn = 'de_porta'; } }
  { const e = exitPara('ruinas_c', 'ruinas_b'); if (e) { e.to = 'ruinas_ecos'; e.spawn = 'de_arena'; } }

  // C10 — campo de treino ao lado do posto (a travessia só sai com a formação treinada: N33); trilha da ravina (N35)
  add('desf_b', { de_treino: { tx: 52, ty: 10, face: -1 } }, [
    porta('pv_treino', 52, 'desf_treino', 'de_posto', 'Campo de Treino dos Iniciados', { fachada: 'palicada_portao_01', alt: 220 }),
  ]);
  { const e = exitPara('desf_b', 'desf_c'); if (e) e.requires = 'formacao_ok'; }
  add('desf_d', { de_ravina: { tx: 38, ty: 10, face: 1 } }, [
    placa(35, 'Do alto do desfiladeiro, uma trilha desce para a ravina. Lá embaixo passa uma patrulha pequena.'),
    porta('pv_ravina', 38, 'desf_ravina', 'de_alto', 'Trilha da ravina', { forma: 'passagem' }),
  ]);
  { const b = ent('desf_d', 'blade_desf'); if (b) b.se = [{ flag: 'mis_N35' }, { flag: 'viu_blade_desf' }]; }   // Blade só passa depois da ravina

  // C11 — Pátio da Fortaleza: caserna, portão do pátio interno (uniforme, N37), ala residencial, forja.
  // O ferreiro da Fortaleza (data/lojas_mundo.js) passa a trabalhar dentro da forja (cenário 40).
  if (R.fort_a) R.fort_a.entities = R.fort_a.entities.filter((e) => e.id !== 'ferreiro_forte' && e.id !== 'encomendas_forte');
  add('fort_a', { de_caserna: { tx: 14, ty: 10, face: 1 }, de_ala: { tx: 56, ty: 10, face: 1 }, de_forja: { tx: 70, ty: 10, face: -1 } }, [
    porta('pv_caserna', 14, 'fort_caserna', 'de_patio', 'Caserna da Fortaleza', { fachada: 'muralha_quartel_01', alt: 300 }),
    grade('c4_portao_patio', 31),
    porta('pv_ala', 56, 'fort_ala', 'de_patio', 'Corredor da Casa Fozag', { fachada: 'fachada_portal_02', alt: 260 }),
    porta('pv_forja', 70, 'fort_forja', 'de_patio', 'Forja da Fortaleza', { fachada: 'oficina_ferraria_01', alt: 300 }),
  ]);
  // o Livro de Linhagem chega ao pátio depois do pão com Blade (N39); o Relatório de Ciclo 9, depois da ala residencial (N41)
  { const e = ent('fort_a', 'herdeiro'); if (e) e.se = [{ flag: 'mis_N39' }, { passoMin: 104 }]; }
  { const e = ent('fort_a', 'exp_c11'); if (e) e.se = [{ flag: 'mis_N41' }, { passoMin: 105 }]; }
  { const e = exitPara('fort_a', 'fort_b'); if (e) e.requires = 'prova_chamada'; }      // o exercício é chamado depois da biblioteca (N43)
  { const e = exitPara('fort_b', 'fort_c'); if (e) e.requires = 'galeria_ok'; }         // o Comando se alcança pela galeria (N45)
  add('fort_b', null, [placa(63, 'A porta do Corredor do Comando está trancada por dentro. Pela galeria da casa, atrás da biblioteca, também se chega lá.')]);
  add('fort_c', { de_galeria: { tx: 6, ty: 10, face: 1 } }, []);

  // C12 — a fuga do Corredor de Emergência desemboca nas Galerias de Drenagem; delas se sai para a Avaliação
  { const e = exitPara('sub_c', 'sub_d'); if (e) { e.to = 'fort_drenagem'; e.spawn = 'de_emergencia'; } }
  { const e = exitPara('sub_d', 'sub_c'); if (e) { e.to = 'fort_drenagem'; e.spawn = 'de_avaliacao'; } }
  add('sub_d', { de_torre: { tx: 101, ty: 10, face: 1 } }, [
    porta('pv_torre', 101, 'fort_torre', 'de_avaliacao', 'Escadaria da Torre', { fachada: 'fachada_portal_01', alt: 230, se: { passoMin: 120 },
      texto: 'Uma escada sobe para a torre. Um guarda cruza o braço na frente: "Depois da Avaliação."' }),
  ]);

  // ======================================================================
  // ---------- 28. Celas Inferiores (ROT 72) ----------
  const celas = R.lab_celas = sala('lab_celas', 'Celas Inferiores', 28, 60, 'interior', 'masmorra', { bg: 'masmorra_arcos', audio: 'laboratorio', dark: 0.5 });
  celas.spawns = { de_cima: { tx: 3, ty: 10, face: 1 } };
  celas.entities.push(
    movel('mobilia_grade_cela_01', 12, { h: 150 }), movel('mobilia_grade_cela_03', 22, { h: 150 }), movel('mobilia_grade_cela_02', 32, { h: 150 }),
    movel('mobilia_grilhoes_02', 17, { h: 70, sobe: 2 }), movel('mobilia_grilhoes_04', 38, { h: 70, sobe: 2 }),
    saida(0, 'lab_a', 'de_celas', { label: 'Subir para As Celas' }),
    placa(6, 'Mais celas, mais fundas. Aqui embaixo ninguém vinha olhar.'),
    ponto('cela_1', 12, 'Examinar a cela', { falas: 'cela_1' }),
    ponto('cela_2', 21, 'Examinar a cela', { falas: 'cela_2' }),
    { type: 'material', id: 'boneco_osso_cela', mat: 'boneco_osso', tx: 23, ty: 10, label: 'Bonequinho de osso', onPick: 'c3_boneco' },
    ponto('cela_3', 32, 'Examinar a cela', { falas: 'cela_3' }),
    inimigo('lci_m1', 'mutante_lab', 28), inimigo('lci_d1', 'descarnado', 44),
    ponto('manivela_grade', 52, 'Girar a manivela da grade', { falas: 'manivela_grade' }),
    movel('mobilia_ferramenta_03', 52, { h: 60 }),
  );

  // ---------- 29. Bancada de Agnes (ROT 75; Agnes só aparece nos papéis) ----------
  const banc = R.lab_bancada = sala('lab_bancada', 'Bancada de Agnes', 29, 40, 'interior', 'lab', { bg: 'masmorra', audio: 'laboratorio', safe: true, dark: 0.3, flicker: 0.12 });
  banc.spawns = { de_obs: { tx: 3, ty: 10, face: 1 } };
  banc.entities.push(
    movel('mobilia_bancada_02', 16, { h: 62 }), movel('mobilia_estante_01', 26, { h: 130 }), movel('mobilia_escrivaninha_03', 33, { h: 64 }),
    saida(0, 'lab_d', 'de_bancada', { label: 'Observação e Arquivos' }),
    placa(7, 'BANCADA — A. FOZAG. Não mexer nas fichas.'),
    ponto('ficha_1', 13, 'Ler a ficha', { linhas: ['Ficha de ração, Setor de Contenção. Letra redonda, tinta preta, sem borrão: "Meia porção. Observar."'] }),
    ponto('ficha_2', 16, 'Ler a ficha', { linhas: ['Ficha de resistência ao frio. A mesma letra redonda. Números em coluna, todos certinhos.'] }),
    ponto('ficha_3', 19, 'Ler a ficha', { linhas: ['Ficha de uma série encerrada, riscada em cruz. Na margem, a mesma letra... outra tinta, apertada: "Isso é aceitável?"'] }),
    { type: 'item', id: 'ficha_folego', item: 'ficha_folego_copia', doc: true, tx: 33, ty: 10, label: 'Ficha de bancada dobrada' },
  );

  // ---------- 30. Casa de Máquinas (ROT 77–78) ----------
  const maq = R.lab_maquinas = sala('lab_maquinas', 'Casa de Máquinas', 30, 52, 'interior', 'subsolo', { bg: 'subsolo', audio: 'laboratorio', dark: 0.6, flicker: 0.2 });
  maq.spawns = { de_painel: { tx: 3, ty: 10, face: 1 } };
  maq.entities.push(
    movel('mobilia_fornalha_02', 20, { h: 150 }), movel('mobilia_barril_grande_01', 30, { h: 70 }), movel('mobilia_grade_05', 42, { h: 110, sobe: 3 }),
    saida(0, 'lab_b', 'de_maquinas', { label: 'A Cela Aberta' }),
    ponto('placa_gerador', 16, 'Ler a placa do gerador', { falas: 'placa_gerador' }),
    ponto('valvulas', 26, 'Examinar as válvulas', { linhas: ['Três válvulas com etiqueta: "Contenção", "Corredor", "Observação". A da Contenção está no vermelho. As outras, no zero.'] }),
    inimigo('lm_carn', 'carniceiro', 41),
  );

  // ---------- 31. Escadaria do Sol (ROT 81–82): sobe ao mirante de onde se vê o símbolo ----------
  const esc = R.ruinas_escada = sala('ruinas_escada', 'Escadaria do Sol', 31, 48, 'dusk', 'ruinas', { bg: 'deserto_ruinas', audio: 'ruinas', wind: 0.25, dark: 0.15 });
  esc.grid = mk(48, 0);
  // degraus baixos: o alto fica a meia tela, à vista (no topo da tela ele ficava sob o painel do objetivo)
  escada(esc.grid, 13, 10, 3);                 // 10 -> 7
  fill(esc.grid, 17, 7, 28, 11, 1);           // patamar
  escada(esc.grid, 28, 7, 2);                  // 7 -> 5
  fill(esc.grid, 31, 5, 41, 11, 1);           // o alto (depois dele, o chão volta: a linha do chão da sala é a de baixo)
  esc.spawns = { de_ruinas: { tx: 3, ty: 10, face: 1 } };
  esc.entities.push(
    saida(0, 'ruinas_a', 'de_escada', { label: 'Lugar Proibido' }),
    placa(5, 'Degraus claros, lisos, sem nenhuma marca Fozag. Alguém os varreu, e faz muito tempo.'),
    ponto('pedra_morna_1', 9, 'Tocar a pedra', { falas: 'pedra_morna' }),
    ponto('pedra_morna_2', 23, 'Tocar a pedra', { ty: 7, falas: 'pedra_morna' }),
    ponto('pedra_morna_3', 37, 'Tocar a pedra', { ty: 5, falas: 'pedra_morna' }),
    { type: 'zone', id: 'mirante_sol', tx: 38, ty: 2, w: 4, h: 3 },
  );

  // ---------- 32. Sala dos Ecos (ROT 85–86) ----------
  const ecos = R.ruinas_ecos = sala('ruinas_ecos', 'Sala dos Ecos', 32, 60, 'interior', 'ruinas', { bg: 'cavernas_profundas', audio: 'ruinas', dark: 0.5 });
  ecos.spawns = { de_porta: { tx: 2, ty: 10, face: 1 }, de_arena: { tx: 57, ty: 10, face: -1 } };
  ecos.entities.push(
    movel('mobilia_coluna_03', 18, { h: 230 }), movel('mobilia_coluna_05', 26, { h: 190 }), movel('mobilia_coluna_01', 34, { h: 120 }), movel('mobilia_coluna_02', 42, { h: 200 }),
    movel('mobilia_arco_02', 55, { h: 210 }),
    saida(0, 'ruinas_b', 'de_c', { label: 'A Porta de Sangue' }),
    placa(5, 'Cada passo volta duas vezes. A pedra daqui repete tudo, até o que não foi dito.'),
    ponto('eco_palmas', 9, 'Bater palmas e ouvir o eco', { falas: 'eco_palmas' }),
    { type: 'escuta', id: 'eco_1', tx: 12, ty: 7, w: 3, h: 3, linhas: [['eco_1', '"...asas de brasa..."']] },
    ponto('col_alta', 18, 'Bater na coluna alta', { faz: { evento: 'c3_coluna' }, se: { missao: 'N31', estado: 'ativa' } }),
    ponto('col_rachada', 26, 'Bater na coluna rachada', { faz: { evento: 'c3_coluna' }, se: { missao: 'N31', estado: 'ativa' } }),
    { type: 'escuta', id: 'eco_2', tx: 29, ty: 7, w: 3, h: 3, linhas: [['eco_2', '"...as filhas da lança..."']] },
    ponto('col_baixa', 34, 'Bater na coluna baixa', { faz: { evento: 'c3_coluna' }, se: { missao: 'N31', estado: 'ativa' } }),
    ponto('col_lisa', 42, 'Bater na coluna lisa', { faz: { evento: 'c3_coluna' }, se: { missao: 'N31', estado: 'ativa' } }),
    { type: 'escuta', id: 'eco_3', tx: 46, ty: 7, w: 3, h: 3, linhas: [['eco_3', '"...véu aberto sobre o tempo..."']] },
    placa(53, 'Uma laje de pedra fecha o arco do fundo. Em volta das colunas, o chão tem riscos de quem bateu ali antes.'),
    saida(59, 'ruinas_c', 'de_b', { requires: 'ecos_passagem', label: 'Arena do Guardião' }),
  );

  // ---------- 33. Campo de Treino dos Iniciados (ROT 93–94) ----------
  const tr = R.desf_treino = sala('desf_treino', 'Campo de Treino dos Iniciados', 33, 64, 'dusk', 'fortaleza', { bg: 'acampamento_militar', audio: 'fortaleza', wind: 0.3, dark: 0.2 });
  tr.spawns = { de_posto: { tx: 3, ty: 10, face: 1 } };
  const ini = (id, tx, lag) => ({ type: 'iniciado', id, tx, ty: 10, lag, flag: 'grupo_formado' });
  tr.entities.push(
    movel('mobilia_cabide_armas_02', 18, { h: 120 }), movel('mobilia_alvo_01', 30, { h: 110 }), movel('mobilia_manequim_01', 50, { h: 112 }),
    saida(0, 'desf_b', 'de_treino', { label: 'Posto dos Iniciados' }),
    placa(9, 'Riscos de giz no chão do campo: um círculo para esperar, uma linha para marchar. Ao fundo, a marca da chegada.'),
    ini('tr_ini_1', 5, 30), ini('tr_ini_2', 6, 52), ini('tr_ini_3', 7, 74),
    pessoa('tr_veterano', 'iniciado_velho', 24, { falas: 'tr_veterano', face: -1 }),
    { type: 'zone', id: 'tr_duelo_area', tx: 1, ty: 3, w: 62, h: 8, event: 'c4_duelo_vida' },
    { type: 'zone', id: 'marca_longe', tx: 40, ty: 7, w: 3, h: 3, event: 'c4_treino_longe' },
    { type: 'zone', id: 'marca_fim', tx: 56, ty: 7, w: 3, h: 3, event: 'c4_treino_fim' },
  );

  // ---------- 34. Ravina da Patrulha (ROT 97–98): Zero protege a patrulha de Blade sem ser visto ----------
  const rav = R.desf_ravina = sala('desf_ravina', 'Ravina da Patrulha', 34, 96, 'dusk', 'rochas', { bg: 'fortaleza_penhascos', audio: 'deserto', wind: 0.45, dark: 0.25 });
  rav.spawns = { de_alto: { tx: 3, ty: 10, face: 1 }, de_pego: { tx: 3, ty: 10, face: 1 } };
  rav.entities.push(
    saida(0, 'desf_d', 'de_ravina', { label: 'Acampamento Rubro' }),
    placa(6, 'A trilha desce pela pedra solta. Lá embaixo, entre os paredões, uma fila pequena: soldados, e um menino de espada nova.'),
    { type: 'sombra', tx: 22, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 36, ty: 7, w: 2, h: 3 },
    inimigo('rv_espreita', 'fera_deserto', 46, { onKill: 'c4_rav_fera' }),
    { type: 'item', id: 'rv_tira', item: 'tira_blade', tx: 54, ty: 10, label: 'Tira de couro caída' },
    { type: 'sombra', tx: 56, ty: 7, w: 2, h: 3 },
    { type: 'zone', id: 'rv_zona_patrulha', tx: 60, ty: 7, w: 3, h: 3, event: 'c4_rav_patrulha' },
    { type: 'vigia', id: 'rv_sold1', npc: 'soldado', nome: 'Soldado da patrulha', tx: 70, ty: 10, de: 66, ate: 78, alcance: 230, face: -1,
      pego: { flag: 'rav_visto', diz: 'Um soldado olha para cima. Zero se encolhe atrás da pedra e sobe a trilha antes que alguém grite.', sala: ['desf_ravina', 'de_pego'] } },
    { type: 'vigia', id: 'rv_blade', npc: 'blade_jovem', nome: 'Blade', tx: 76, ty: 10, de: 72, ate: 84, alcance: 200, face: -1,
      pego: { flag: 'rav_visto', diz: 'O menino da patrulha vira a cabeça para a pedra. Zero já não está lá.', sala: ['desf_ravina', 'de_pego'] } },
    { type: 'vigia', id: 'rv_sold2', npc: 'soldado', nome: 'Soldado da patrulha', tx: 82, ty: 10, de: 78, ate: 90, alcance: 230,
      pego: { flag: 'rav_visto', diz: 'Um grito lá embaixo: "Quem está aí?" Zero volta pela trilha, colado ao paredão.', sala: ['desf_ravina', 'de_pego'] } },
  );

  // ======================================================================
  // Mansão Fortaleza Fozag (cenários 35 a 40): interiores com o conjunto fortaleza_casa [produção nos
  // cômodos; o cânone só garante Sala do Trono, passagens em bibliotecas e forjas, torre e cachoeira]
  // ---------- 35. Caserna da Fortaleza (ROT 101–102) ----------
  const cas = R.fort_caserna = sala('fort_caserna', 'Caserna da Fortaleza', 35, 56, 'interior', 'fortaleza_casa', { bg: 'masmorra_arcos', audio: 'interiores', safe: true });
  cas.spawns = { de_patio: { tx: 3, ty: 10, face: 1 }, de_cozinha: { tx: 50, ty: 10, face: -1 } };
  cas.entities.push(
    movel('mobilia_cama_02', 11, { h: 56 }), movel('mobilia_cama_02', 15, { h: 56 }), movel('mobilia_cama_02', 19, { h: 56 }), movel('mobilia_bau_02', 23, { h: 44 }),
    movel('mobilia_armario_02', 34, { h: 130 }), movel('mobilia_sacos_02', 40, { h: 46 }), movel('mobilia_cama_06', 43, { h: 44 }), movel('mobilia_caixas_01', 46, { h: 52 }),
    saida(0, 'fort_a', 'de_caserna', { label: 'Pátio da Fortaleza' }),
    placa(7, 'ALOJAMENTO DOS INICIADOS. Cada catre tem um nome pregado. Nenhum é o de Zero.'),
    pessoa('intendente', 'intendente', 28, { falas: 'intendente', face: -1 }),
    ponto('armario_traje', 34, 'Abrir o armário de uniformes', { falas: 'armario_traje' }),
    ponto('catre_deposito', 43, 'Examinar o catre', { falas: 'catre_deposito' }),
    porta('pv_cozinha', 50, 'fort_cozinha', 'de_caserna', 'Porta da cozinha', { fachada: 'fachada_portal_02', alt: 220, se: { noite: true },
      texto: 'A porta da cozinha está trancada. Abre depois do toque de recolher, quando os cozinheiros vão dormir.' }),
  );

  // ---------- 36. Cozinhas da Casa Fozag (ROT 102–103): pão partilhado às escondidas ----------
  const coz = R.fort_cozinha = sala('fort_cozinha', 'Cozinhas da Casa Fozag', 36, 60, 'interior', 'fortaleza_casa', { bg: 'masmorra_arcos', audio: 'interiores', dark: 0.45 });
  coz.spawns = { de_caserna: { tx: 3, ty: 10, face: 1 }, de_pego: { tx: 3, ty: 10, face: 1 } };
  coz.entities.push(
    movel('mobilia_lareira_03', 10, { h: 150 }), movel('mobilia_mesa_jantar_02', 20, { h: 50 }), movel('mobilia_barris_02', 30, { h: 52 }),
    movel('mobilia_prateleira_03', 44, { h: 120 }), movel('mobilia_prateleira_04', 48, { h: 120 }), movel('mobilia_prateleira_03', 52, { h: 120 }), movel('mobilia_sacos_03', 56, { h: 46 }),
    saida(0, 'fort_caserna', 'de_cozinha', { label: 'Caserna' }),
    { type: 'sombra', tx: 14, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 24, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 33, ty: 7, w: 2, h: 3 },
    { type: 'vigia', id: 'cozinheira', npc: 'cozinheira', nome: 'Cozinheira', tx: 26, ty: 10, de: 16, ate: 36, alcance: 200,
      pego: { flag: 'cozinha_visto', tira: ['despensa_chegou', 'desp_1', 'desp_2', 'desp_3'], zeraObj: ['N39', 'despensa'], evento: 'c4_cozinha_pego',
        diz: 'A cozinheira ergue a vela: "Fora daqui! Cozinha não é lugar de iniciado." Zero volta para a porta.', sala: ['fort_cozinha', 'de_pego'] } },
    { type: 'zone', id: 'despensa_zona', tx: 41, ty: 7, w: 4, h: 3, event: 'c4_despensa_chegou' },
    ponto('desp_prat_1', 44, 'Pegar da prateleira', { faz: { evento: 'c4_despensa' } }),
    ponto('desp_prat_2', 48, 'Pegar da prateleira', { faz: { evento: 'c4_despensa' } }),
    pessoa('blade_cozinha', 'blade_jovem', 50, { falas: 'blade_cozinha', face: -1, se: { noite: true, semFlag: 'mis_N39' } }),
    ponto('desp_prat_3', 53, 'Pegar da prateleira', { faz: { evento: 'c4_despensa' } }),
  );

  // ---------- 37. Ala Residencial da Casa Fozag (ROT 103–104) ----------
  const ala = R.fort_ala = sala('fort_ala', 'Ala Residencial da Casa Fozag', 37, 64, 'interior', 'fortaleza_casa', { bg: 'masmorra_arcos', audio: 'interiores', dark: 0.3 });
  ala.spawns = { de_patio: { tx: 3, ty: 10, face: 1 }, de_biblioteca: { tx: 58, ty: 10, face: -1 } };
  ala.entities.push(
    movel('mobilia_tapecaria_02', 9, { h: 150, sobe: 2 }), movel('mobilia_cama_dossel_01', 16, { h: 130 }), movel('mobilia_quadro_10', 22, { h: 90, sobe: 3 }), movel('mobilia_comoda_02', 26, { h: 70 }),
    movel('mobilia_cama_05', 41, { h: 46, tom: 'grayscale(0.7) brightness(0.7)' }), movel('mobilia_criado_02', 45, { h: 50 }),
    saida(0, 'fort_a', 'de_ala', { label: 'Pátio da Fortaleza' }),
    placa(6, 'CORREDOR DA CASA. Quarto do herdeiro à esquerda. Biblioteca ao fundo.'),
    ponto('quarto_herdeiro', 15, 'Olhar o quarto', { linhas: ['O quarto do herdeiro: cama de dossel, um suporte com duas espadas de treino, um cobertor de lã dobrado em quatro.', 'Na parede, riscos de altura com datas. O último fica bem acima da cabeça de Zero.'] }),
    ponto('retrato_familia', 22, 'Examinar o retrato', { falas: 'retrato_familia' }),
    pessoa('criada_forte', 'criada_forte', 30, { falas: 'criada_forte' }),
    placa(35, 'Uma porta sem placa, no meio do corredor. A poeira do chão em frente não tem pegada nenhuma.'),
    ponto('berco_coberto', 41, 'Levantar o pano', { falas: 'berco_coberto' }),
    pessoa('criado_forte', 'criado_forte', 50, { falas: 'criado_forte', face: -1 }),
    porta('pv_biblioteca', 58, 'fort_biblioteca', 'de_ala', 'Biblioteca Fozag', { fachada: 'fachada_portal_04', alt: 240 }),
  );

  // ---------- 38. Biblioteca Fozag (ROT 104–105): a estante que gira ----------
  const bib = R.fort_biblioteca = sala('fort_biblioteca', 'Biblioteca Fozag', 38, 56, 'interior', 'biblioteca', { bg: 'masmorra_arcos', audio: 'interiores', dark: 0.28 });
  bib.spawns = { de_ala: { tx: 3, ty: 10, face: 1 }, de_galeria: { tx: 51, ty: 10, face: -1 } };
  bib.entities.push(
    movel('mobilia_atril_02', 9, { h: 80 }), movel('mobilia_estante_02', 14, { h: 140 }), movel('mobilia_estante_rolos_01', 20, { h: 130 }), movel('mobilia_estante_02', 26, { h: 140 }),
    movel('mobilia_estante_03', 43, { h: 150 }),
    saida(0, 'fort_ala', 'de_biblioteca', { label: 'Ala Residencial' }),
    { type: 'item', id: 'historia_cla_livro', item: 'historia_cla', doc: true, tx: 9, ty: 10, label: 'Livro aberto no atril' },
    ponto('simbolo_mascara', 32, 'Olhar o entalhe da estante', { falas: 'simbolo_mascara' }),
    ponto('livro_serpente', 37, 'Puxar o livro da serpente', { faz: { evento: 'c4_livro' }, se: { missao: 'N43', estado: 'ativa' } }),
    ponto('livro_esq', 40, 'Puxar o livro da meia máscara (esquerda)', { faz: { evento: 'c4_livro' }, se: { missao: 'N43', estado: 'ativa' } }),
    ponto('livro_corte', 43, 'Puxar o livro do risco reto', { faz: { evento: 'c4_livro' }, se: { missao: 'N43', estado: 'ativa' } }),
    ponto('livro_dir', 46, 'Puxar o livro da meia máscara (direita)', { faz: { evento: 'c4_livro' }, se: { missao: 'N43', estado: 'ativa' } }),
    ponto('livro_katanas', 49, 'Puxar o livro das katanas', { faz: { evento: 'c4_livro' }, se: { missao: 'N43', estado: 'ativa' } }),
    porta('pv_estante', 52, 'fort_galeria', 'de_biblioteca', 'Estante do fundo', { fachada: 'mobilia_estante_04', alt: 150, se: { flag: 'estante_ok' },
      texto: 'Uma estante pesada, encostada na parede. Os livros de cima estão mais gastos que os de baixo.' }),
  );

  // ---------- 39. Galeria do Trono (ROT 106–107): a Sala do Trono vista pela grade ----------
  const gal = R.fort_galeria = sala('fort_galeria', 'Galeria do Trono', 39, 72, 'interior', 'fortaleza_casa', { bg: 'masmorra_arcos', audio: 'fortaleza', dark: 0.42 });
  gal.spawns = { de_biblioteca: { tx: 3, ty: 10, face: 1 }, de_pego: { tx: 3, ty: 10, face: 1 }, de_comando: { tx: 39, ty: 10, face: -1 } };
  gal.entities.push(
    movel('mobilia_trono_03', 30, { h: 170, tom: 'brightness(0.55)' }), movel('mobilia_candelabro_03', 25, { h: 120, tom: 'brightness(0.6)' }), movel('mobilia_candelabro_03', 35, { h: 120, tom: 'brightness(0.6)' }),
    movel('mobilia_grade_09', 30, { h: 230 }),
    saida(0, 'fort_biblioteca', 'de_galeria', { label: 'Biblioteca Fozag' }),
    placa(7, 'GALERIA DO TRONO. Ninguém passa da grade.'),
    { type: 'zone', id: 'grade_zona', tx: 28, ty: 7, w: 4, h: 3 },
    ponto('grade_trono', 30, 'Olhar pela grade', { falas: 'grade_trono' }),
    porta('pv_escada_comando', 39, 'fort_c', 'de_galeria', 'Escada para o Corredor do Comando', { fachada: 'fachada_portal_05', alt: 230, se: { flag: 'galeria_ok' },
      texto: 'Uma escada estreita desce para o Corredor do Comando. Antes de descer, Zero quer ver o que há atrás da grade.' }),
    placa(44, 'Mais adiante, a galeria faz uma curva sem saída. Dois guardas conversam lá no fundo.'),
    { type: 'sombra', tx: 47, ty: 7, w: 4, h: 3 },
    { type: 'escuta', id: 'guardas_trono', tx: 47, ty: 7, w: 4, h: 3, furtivo: true, se: { missao: 'N46', estado: 'ativa' },
      linhas: [['gt_guarda1', 'O General não desce ao pátio. Diz que o exercício é para os números.'], ['gt_guarda2', 'E o herdeiro?'], ['gt_guarda1', 'O herdeiro tem nome.']] },
    pessoa('gt_guarda1', 'guarda_casa', 53, { olha: false, face: -1, falas: 'gt_guarda' }), pessoa('gt_guarda2', 'guarda_casa', 55, { olha: false, face: -1, falas: 'gt_guarda' }),
    { type: 'vigia', id: 'gt_ronda', npc: 'guarda_casa', nome: 'Guarda da casa', tx: 62, ty: 10, de: 57, ate: 68, alcance: 330, se: { missao: 'N46', estado: 'ativa' },
      pego: { diz: 'O guarda de ronda aponta a biblioteca com o queixo. Zero volta por onde veio.', sala: ['fort_galeria', 'de_pego'] } },
  );

  // ---------- 40. Forja da Fortaleza (ROT 109–110): onde trabalha o ferreiro da Fortaleza ----------
  const forja = R.fort_forja = sala('fort_forja', 'Forja da Fortaleza', 40, 50, 'interior', 'ferraria', { bg: 'masmorra_arcos', audio: 'forja', safe: true, dark: 0.3 });
  forja.spawns = { de_patio: { tx: 3, ty: 10, face: 1 }, de_passagem: { tx: 44, ty: 10, face: -1 } };
  forja.entities.push(
    movel('mobilia_forja_01', 14, { h: 160 }), movel('mobilia_bigorna_02', 21, { h: 50 }), movel('mobilia_cabide_armas_05', 30, { h: 120 }), movel('mobilia_fornalha_01', 39, { h: 130 }),
    saida(0, 'fort_a', 'de_forja', { label: 'Pátio da Fortaleza' }),
    { type: 'fogueira', id: 'fogueira_forja_forte', tx: 7, ty: 10 },
    pessoa('ferreiro_forte', 'ferreiro_forte', 24, { loja: 'forja_fortaleza', falas: 'ferreiro_forte', face: -1 }),
    ponto('encomendas_forte', 28, 'Encomendas da forja da Fortaleza', { linhas: ['Uma lousa de encomendas. Quase todas para soldados. Algumas para o herdeiro.'], faz: { encomendas: 'forja_fortaleza' } }),
    ponto('fole', 38, 'Examinar o fole', { falas: 'fole' }),
    ponto('alavanca_fole', 41, 'Girar a alavanca atrás do fole', { falas: 'alavanca_fole', se: { flag: 'fole_2' } }),
    ponto('passagem_fole', 44, 'Passagem atrás do fole', { falas: 'passagem_fole', se: { flag: 'mis_N47' } }),
  );

  // ---------- 41. Galerias de Drenagem (ROT 117–118): a fuga desemboca na cachoeira ----------
  const dr = R.fort_drenagem = sala('fort_drenagem', 'Galerias de Drenagem', 41, 100, 'interior', 'esgoto', { bg: 'esgoto_arcos', audio: 'galerias_esgoto', dark: 0.5 });
  dr.spawns = { de_emergencia: { tx: 3, ty: 10, face: 1 }, de_avaliacao: { tx: 96, ty: 10, face: -1 }, de_forja: { tx: 50, ty: 10, face: 1 } };
  dr.entities.push(
    saida(0, 'sub_c', 'de_d', { label: 'Corredor de Emergência' }),
    placa(6, 'Água escura corre no canal do meio, sempre para o mesmo lado. Para fora da fortaleza.'),
    ponto('roda_comporta_1', 26, 'Girar a roda da comporta', { faz: { evento: 'c4_comporta' } }),
    grade('c4_comporta_1', 30),
    inimigo('dr_r1', 'rastejador', 42),
    ponto('poco_forja', 50, 'Poço estreito (sobe para a forja)', { falas: 'poco_forja' }),
    ponto('roda_comporta_2', 62, 'Girar a roda da comporta', { faz: { evento: 'c4_comporta' } }),
    grade('c4_comporta_2', 66),
    inimigo('dr_ceifador', 'ceifador', 80),
    { type: 'zone', id: 'saida_cachoeira', tx: 90, ty: 7, w: 4, h: 3 },
    placa(93, 'A galeria termina numa boca de pedra. Lá fora, a água despenca da torre num véu branco. Uma escada de ferro leva para dentro, à Avaliação.'),
    saida(99, 'sub_d', 'de_c', { requires: 'drenagem_ok', label: 'Avaliação Final' }),
  );

  // ---------- 42. Torre da Cachoeira (ROT 119–120): "Mais um ano" ----------
  const tor = R.fort_torre = sala('fort_torre', 'Torre da Cachoeira', 42, 42, 'interior', 'fortaleza_casa', { bg: 'fortaleza_penhascos', audio: 'fortaleza', dark: 0.2 });
  tor.grid = mk(42, 0);
  escada(tor.grid, 7, 10, 7);                  // 10 -> 3
  fill(tor.grid, 15, 3, 40, 11, 1);
  tor.spawns = { de_avaliacao: { tx: 3, ty: 10, face: 1 } };
  tor.entities.push(
    saida(0, 'sub_d', 'de_torre', { label: 'Avaliação Final' }),
    placa(4, 'A escada da torre sobe em volta da parede. O barulho de água fica mais alto a cada degrau.'),
    ponto('degrau_partido', 11, 'Examinar o degrau partido', { ty: 6, linhas: ['Um degrau partido na quina. Entalhado pequeno, torto, de criança: "B."', 'Zero passa o dedo no risco. Não pergunta nada a ninguém.'] }),
    pessoa('torre_mestre', 'mestre', 28, { ty: 3, falas: 'torre_mestre', face: 1, se: { passoMin: 120 } }),
    movel('mobilia_janela_14', 35, { ty: 3, h: 140, sobe: 0.5 }),
    { type: 'zone', id: 'janela_torre', tx: 34, ty: 0, w: 4, h: 3 },
  );

  // ---------- clima, conjunto pintado ----------
  const CL = V.CLIMA, mae = { 28: 8, 29: 8, 30: 8, 31: 9, 32: 9, 33: 10, 34: 10, 35: 11, 36: 11, 37: 11, 38: 11, 39: 11, 40: 11, 41: 12, 42: 12 };
  if (CL) for (const n in mae) if (!CL[n] && CL[mae[n]]) CL[n] = Object.assign({}, CL[mae[n]]);
  V.SALAS_C3C4 = ['lab_celas', 'lab_bancada', 'lab_maquinas', 'ruinas_escada', 'ruinas_ecos', 'desf_treino', 'desf_ravina', 'fort_caserna', 'fort_cozinha', 'fort_ala', 'fort_biblioteca', 'fort_galeria', 'fort_forja', 'fort_drenagem', 'fort_torre'];
  for (const id of V.SALAS_C3C4) if (R[id] && R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;
})(window.V);
