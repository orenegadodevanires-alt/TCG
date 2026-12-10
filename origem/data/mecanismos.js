window.V = window.V || {};
// Equipe 4 (11/11/2026) — arquitetura, portais, interiores, mecanismos, puzzles e pisos, por dados.
// Carregar DEPOIS das expansões (data/expansao_*.js) e antes de src/game.js. Não muda nenhuma conexão
// de sala existente: só troca fachadas por peças novas com a porta na escala de Zero, acrescenta dois
// interiores (ligados a salas abertas, fora do caminho obrigatório), três puzzles opcionais e máquinas.
//
//   Puzzle 1  Gemas e Estátuas ...... Galeria do Trono (Castelo Fozag). Gemas na Ala Residencial, na Biblioteca e na Galeria.
//   Puzzle 2  Guindaste do Cais ..... Armazém do Cais (interior novo, a partir de vf_cais): soltar a trava, girar o guincho, subir ao mezanino.
//   Puzzle 3  Manobra do Portão ..... Guarita dos Portões (interior novo, a partir de est_d): três alavancas na ordem certa erguem a grade.
// Estado só em S.flags (mz_*): save antigo sem essas chaves = tudo no começo.
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid || !fill) return;
  const C = V.CONSTRUCOES || {};
  const ent = (sala, id) => R[sala] && R[sala].entities.find((e) => e.id === id);
  const add = (sala, spawns, L) => { const r = R[sala]; if (!r) return; Object.assign(r.spawns, spawns || {}); r.entities.push(...(L || [])); };
  const hj = (id, falta) => (C[id] && C[id].hj) || falta;
  // troca a fachada mantendo a porta (posição, destino, condição): a altura vem do catálogo (porta na escala de Zero)
  // peça marcada 'curta' (porta abaixo do mínimo mesmo na altura máxima) nunca vira entrada: fica a fachada antiga
  const fachada = (sala, id, peca) => { const e = ent(sala, id); if (e && C[peca] && !C[peca].curta) { e.fachada = peca; e.alt = hj(peca, e.alt); } };

  // ======================================================================
  // Prompt 5 — fachadas: cada porta pertence a um prédio da classe do lugar; passagem externa = portal
  // ======================================================================
  // Valfendra, avenida (externo ↔ externo): portões de cidade, não portas de casa
  fachada('val_a', 'pv_praca', 'n_portao_relogio');     // a Grande Praça: portão monumental do relógio
  fachada('val_a', 'pv_forjas', 'n_portao_ponte');      // Rua das Forjas
  fachada('val_a', 'pv_cais', 'n_portao_cidade');       // descida ao Cais
  // Bairro Baixo (popular): casas de enxaimel e palha do pacote novo, porta ~1,4 x Zero
  fachada('vf_baixo', 'pv_casa_armeiro', 'n_casa_enxaimel_pedra');
  fachada('vf_baixo', 'pv_vizinho1', 'n_casa_palha_pequena');
  fachada('vf_baixo', 'pv_taverna', 'n_casarao_pedra');
  fachada('vf_baixo', 'pv_cura', 'n_casa_enxaimel_simples');
  fachada('vf_baixo', 'pv_vizinho2', 'n_casa_celeiro_dupla');
  fachada('vf_baixo', 'pv_vizinho3', 'n_casa_palha_chamine');
  fachada('vf_baixo', 'pv_vizinho4', 'n_casa_celeiro');
  // Rua das Forjas e Praça: a selaria tinha só a porta de vila do deserto; o arsenal é militar
  fachada('vf_forjas', 'pv_selaria', 'n_casa_celeiro');
  fachada('vf_forjas', 'pv_arsenal', 'n_casa_baixa_armas');
  fachada('vf_praca', 'pv_loja', 'n_casa_enxaimel_pedra');
  // Bairro Alto (nobre): a Sede da Ordem ganha o portal gótico negro
  fachada('vf_alto', 'pv_ordem', 'n_portal_catedral_negra');
  // Castelo Fozag (pátio da Fortaleza): caserna militar com torre; a Casa Fozag entra pelo portão do castelo
  fachada('fort_a', 'pv_caserna', 'n_quartel_torre');
  fachada('fort_a', 'pv_ala', 'n_portao_castelo');
  // Posto Leste: a enfermaria é um fortim militar
  fachada('posto_leste', 'pv_enfermaria', 'n_fortim');

  // pisos nobres (assets/tiles/nobre: madeira com marchetaria de mármore, mármore cinza) nos interiores nobres
  const PISO = { fort_ala: 'fortaleza_nobre', fort_galeria: 'fortaleza_nobre', fort_biblioteca: 'biblioteca_nobre', vf_residencia: 'biblioteca_nobre',
    vf_hall: 'mansao_nobre', vf_ordem: 'ordem_nobre', vf_corredor: 'ordem_nobre', vf_gabinete: 'ordem_nobre', vf_catedral: 'catedral_nobre' };
  const T_ = V.TILESETS || {};
  for (const id in PISO) if (R[id] && T_[PISO[id]]) R[id].tiles = PISO[id];

  // ======================================================================
  // Prompt 8 — iluminação por ambiente: perfis (src/mecanismos.js) + algumas fontes de luz pintadas
  // ======================================================================
  for (const [sala, xs] of [['fort_ala', [12, 33, 47]], ['fort_galeria', [5, 23, 37]], ['vf_hall', [8, 24, 40]], ['fort_biblioteca', [6, 30]]]) {
    if (!R[sala]) continue;
    xs.forEach((tx, i) => R[sala].entities.push({ type: 'castical', id: 'mz_cs_' + sala + '_' + i, tx, ty: 10, sobe: 2.3, peca: i % 2 ? 'castical_duplo' : 'castical_tres' }));
  }
  for (const [sala, xs] of [['fort_caserna', [9, 26]], ['fort_forja', [34]], ['desf_treino', [12, 40]]]) {
    if (!R[sala]) continue;
    xs.forEach((tx, i) => R[sala].entities.push({ type: 'estandarte', id: 'mz_es_' + sala + '_' + i, tx, ty: 10, sobe: sala === 'desf_treino' ? 0 : 2, h: sala === 'desf_treino' ? 150 : 96, peca: ['estandarte_torre', 'estandarte_leao'][i % 2] }));
  }

  // ======================================================================
  // Prompt 4 — máquinas vivas nas casas de máquinas e laboratórios
  // ======================================================================
  add('lab_maquinas', null, [
    { type: 'maquina', id: 'mz_bobina_1', peca: 'bobina_a', tx: 8, ty: 10, h: 140, faisca: true, luz: '150,200,255', label: 'Examinar a bobina', linhas: ['Uma bobina de cobre do tamanho de um homem. Zumbe. O ar em volta cheira a chuva, aqui embaixo, onde não chove.'] },
    { type: 'engrenagens', id: 'mz_eng_maq', tx: 12, ty: 10, sobe: 0, rpm: 0.9, lista: [['eng_ferro_grande', 0, -80, 76, 1], ['eng_bronze_b', 48, -52, 40, -1], ['eng_planeta_b', -30, -34, 34, -1]] },
    { type: 'maquina', id: 'mz_turbina', peca: 'turbina', tx: 35, ty: 10, h: 150, vapor: 0.8, luz: '120,190,220', label: 'Examinar a turbina', linhas: ['Atrás do vidro sujo, duas hélices giram na água escura. Alguém mantém isso funcionando todo dia.'] },
  ]);
  add('vf_lab', null, [
    { type: 'maquina', id: 'mz_alambique', peca: 'alambique', tx: 76, ty: 10, h: 130, vapor: 1, luz: '200,140,255', label: 'Examinar o alambique', linhas: ['Cobre polido, vidro fino, líquidos de três cores borbulhando em fila. Nada aqui parece com o laboratório do deserto. E tudo parece.'] },
  ]);
  add('fort_forja', null, [{ type: 'engrenagens', id: 'mz_eng_fole', tx: 42, ty: 10, sobe: 2.2, rpm: 0.5, lista: [['eng_ferro_a', 0, 0, 44, 1], ['eng_ferro_b', 30, 18, 28, -1]] }]);

  // ======================================================================
  // Puzzle 1 — Gemas e Estátuas (Galeria do Trono, Castelo Fozag) — opcional
  //   A dama chora o sangue da casa (rubi), o cavaleiro jurou pelo céu (safira), o rei veste a coroa verde (esmeralda).
  // ======================================================================
  if (R.fort_galeria && R.fort_ala && R.fort_biblioteca) {
    const est = (id, peca, tx, quer, nome) => ({ type: 'estatua', id, peca, tx, ty: 10, h: 128, quer, chave: 'mz_nicho_' + id, grupo: 'mz_gemas_ok', nome });
    add('fort_galeria', null, [
      { type: 'ponto', id: 'mz_inscricao_gemas', tx: 9, ty: 10, label: 'Ler a inscrição dos pedestais',
        linhas: ['Letras finas no mármore, sob as três estátuas:', '"A dama chora o sangue da casa. O cavaleiro jurou pelo céu. O rei veste a coroa verde das terras que tomou."', 'Cada pedestal tem um nicho em losango. Vazio.'] },
      est('mz_dama', 'estatua_dama', 12, 'r', 'a dama'), est('mz_cavaleiro', 'estatua_cavaleiro', 15, 's', 'o cavaleiro'), est('mz_rei', 'estatua_rei', 18, 'e', 'o rei'),
      { type: 'bau2', id: 'mz_bau_galeria', tx: 21.5, ty: 10, se: { flag: 'mz_gemas_ok' }, flag: 'mz_bau_galeria_aberto', faz: [{ ouro: 120 }, { xp: 40 }],
        texto: 'Um baú de bronze lavrado, sem buraco de fechadura. A tampa só tem três losangos gravados.',
        linhas: ['A tampa cede com um suspiro de ar velho. Moedas de prata do clã, embrulhadas em veludo. Ninguém contou estas faz anos.'] },
      { type: 'gema', id: 'mz_gema_e', gema: 'e', tx: 42, ty: 10, pedestal: true, linhas: ['Uma pedra verde lapidada, num pedestal de ferro torcido. Fria como água de poço.'] },
    ]);
    add('fort_ala', null, [{ type: 'gema', id: 'mz_gema_r', gema: 'r', tx: 26, ty: 10, sobe: 1.4, linhas: ['Em cima da cômoda, entre pentes e fitas, uma pedra vermelha lapidada. Parece guardar um pouco de luz.'] }]);
    add('fort_biblioteca', null, [{ type: 'gema', id: 'mz_gema_s', gema: 's', tx: 29, ty: 10, pedestal: true, linhas: ['Uma pedra azul lapidada, num pedestal de ferro. Ao lado, um bilhete: "Devolver à galeria". Ninguém devolveu.'] }]);
  }

  // ======================================================================
  // Puzzle 2 — Guindaste do Cais (interior novo: Armazém do Cais, cenário 51) — opcional
  // ======================================================================
  if (R.vf_cais) {
    const w = 46, g = grid(w, 12);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1);
    fill(g, 26, 10, 28, 10, 0);          // poço raso do elevador (a plataforma, embaixo, fica rente ao chão)
    fill(g, 29, 5, 43, 5, 2);            // mezanino de tábuas; termina antes da parede: pela ponta (x 44) se desce caindo, sem precisar do guindaste
    R.vf_armazem = { id: 'vf_armazem', name: 'Armazém do Cais', scenario: 51, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', tiles: 'armazem_cidade',
      wind: 0, dark: 0.32, spawns: { de_cais: { tx: 3, ty: 10, face: 1 } }, perfil: 'popular', bg: 'masmorra', audio: 'interiores',
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'vf_cais', spawn: 'de_armazem', label: 'Cais do Rio' },
        { type: 'movel', peca: 'mobilia_caixas_01', tx: 6, ty: 10, h: 52 }, { type: 'movel', peca: 'mobilia_barris_01', tx: 13, ty: 10, h: 50 }, { type: 'movel', peca: 'mobilia_sacos_01', tx: 16, ty: 10, h: 44 },
        { type: 'movel', peca: 'mobilia_caixas_01', tx: 37, ty: 10, h: 52 }, { type: 'movel', peca: 'mobilia_barris_01', tx: 41, ty: 10, h: 50 },
        { type: 'sign', tx: 9, ty: 10, text: 'GUINDASTE DO CAIS. Solte a trava antes de girar. Quem gira com a trava presa paga o dente quebrado da engrenagem.', forma: 'placa_parede' },
        { type: 'alavanca2', id: 'mz_arm_trava', tx: 21, ty: 10, flag: 'mz_arm_trava', label: 'Soltar a trava do guindaste', estilo: 'grande', faz: { toast: 'A trava de ferro salta. O tambor do guindaste fica livre.' } },
        { type: 'guincho', id: 'mz_arm_guincho', tx: 24.6, ty: 10, elevador: 'mz_arm_elev', se: { flag: 'mz_arm_trava' },
          texto: 'A manivela não cede. Uma trava de ferro prende o tambor do guindaste. Na placa, alguém escreveu sobre isso.' },
        { type: 'elevador', id: 'mz_arm_elev', tx: 26, w: 3, de: 10, ate: 5, flag: 'mz_arm_cima', teto: 3 },
        { type: 'alavanca2', id: 'mz_arm_chama', tx: 29.3, ty: 5, mola: true, label: 'Puxar a corda do guindaste', faz: { mzElev: 'mz_arm_elev' } },
        { type: 'ponto', id: 'mz_arm_janela', tx: 35, ty: 5, label: 'Olhar pela fresta', linhas: ['Pela fresta das tábuas, o rio passa devagar. Barcos amarrados, ninguém neles. Daqui se vê a ponte do Coliseu inteira.'] },
        { type: 'bau2', id: 'mz_arm_bau', tx: 40, ty: 5, peca: 'baus', h: 48, flag: 'mz_arm_bau_aberto', faz: [{ ouro: 60 }, { xp: 30 }],
          linhas: ['Caixa de ferramentas do guindasteiro, esquecida no mezanino. No fundo, uma bolsinha de couro com moedas de Valfendra.'] },
      ] };
    add('vf_cais', { de_armazem: { tx: 14, ty: 10, face: 1 } }, []);
    R.vf_cais.entities.unshift({ type: 'predio', id: 'pv_armazem', tx: 14, ty: 10, to: 'vf_armazem', spawn: 'de_cais', label: 'Armazém do Cais', fachada: 'n_casa_celeiro_dupla', alt: hj('n_casa_celeiro_dupla', 300) });
  }

  // ======================================================================
  // Puzzle 3 — Manobra do Portão (interior novo: Guarita dos Portões da Capital) — opcional
  //   Ordem escrita na parede: contrapeso, corrente, trava. Fora de ordem, as alavancas voltam.
  // ======================================================================
  if (R.est_d) {
    const w = 40, g = grid(w, 12);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1);
    const alav = (id, tx, ordem, label, icone, extra) => Object.assign({ type: 'alavanca2', id, tx, ty: 10, grupo: 'mz_gua', ordem, flag: 'mz_gua_' + ordem, label, icone, estilo: 'ferro',
      texto: 'Um tranco seco. A corrente escorrega no tambor e as três alavancas voltam para cima.' }, extra || {});
    R.est_guarita = { id: 'est_guarita', name: 'Guarita dos Portões', scenario: 14, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', tiles: 'fortaleza_casa',
      wind: 0, dark: 0.35, spawns: { de_estrada: { tx: 3, ty: 10, face: 1 } }, perfil: 'militar', bg: 'masmorra_arcos', audio: 'fortaleza',
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'est_d', spawn: 'de_guarita', label: 'Portões da Capital' },
        { type: 'peca', id: 'mz_gua_beliche', peca: 'beliche', tx: 5, ty: 10, h: 96 },
        { type: 'sign', tx: 8, ty: 10, forma: 'placa_parede', text: 'MANOBRA DO PORTÃO DO DEPÓSITO. Primeiro o contrapeso, depois a corrente, por último a trava. Fora de ordem, a corrente desce.' },
        alav('mz_gua_corrente', 12, 1, 'Puxar a alavanca da corrente', 'corrente'),
        alav('mz_gua_contrapeso', 16, 0, 'Puxar a alavanca do contrapeso', 'peso'),
        alav('mz_gua_trava', 20, 2, 'Puxar a alavanca da trava', 'trava', { faz: [{ xp: 30 }, { toast: 'Correntes rangem no teto. A grade do depósito sobe.' }] }),
        { type: 'engrenagens', id: 'mz_gua_eng', tx: 24, ty: 10, sobe: 3.6, se: { flag: 'mz_gua_ok' }, rpm: 1.2, lista: [['eng_ferro_a', 0, 0, 52, 1], ['eng_ferro_b', 36, 16, 30, -1]] },
        { type: 'portao2', id: 'mz_gua_portao', tx: 27, ty: 10, h: 3.4, abre: { flag: 'mz_gua_ok' },
          texto: 'A grade do depósito da guarita. As correntes sobem para um tambor no teto. As alavancas devem mexer nisso.' },
        { type: 'peca', id: 'mz_gua_cavalete', peca: 'cavalete_armas', tx: 31, ty: 10, h: 82 },
        { type: 'peca', id: 'mz_gua_alvo', peca: 'alvo_escudo', tx: 34, ty: 10, h: 92 },
        { type: 'estandarte', id: 'mz_gua_est', tx: 36, ty: 10, sobe: 2, h: 96, peca: 'estandarte_torre' },
        { type: 'bau2', id: 'mz_gua_bau', tx: 37, ty: 10, peca: 'baus', h: 46, flag: 'mz_gua_bau_aberto', faz: [{ ouro: 50 }, { cura: 30 }],
          linhas: ['O baú da guarita: pão duro, um cantil cheio e uma bolsa de soldo que alguém não veio buscar.'] },
      ] };
    add('est_d', { de_guarita: { tx: 64, ty: 10, face: 1 } }, []);
    R.est_d.entities.unshift({ type: 'predio', id: 'pv_guarita', tx: 64, ty: 10, to: 'est_guarita', spawn: 'de_estrada', label: 'Guarita dos Portões', fachada: 'n_fortim', alt: hj('n_fortim', 280) });
  }
  // os interiores novos entram no mapa e nas tabelas de conjunto
  if (V.TILESET_POR_SALA) { V.TILESET_POR_SALA.vf_armazem = 'armazem_cidade'; V.TILESET_POR_SALA.est_guarita = 'fortaleza_casa'; }
})(window.V);
