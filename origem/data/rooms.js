window.V = window.V || {};
(function (V) {
  'use strict';
  // Salas jogáveis. Tiles: 0 vazio, 1 sólido, 2 plataforma de mão única.
  // Posições de entidades: tx = coluna do tile (centro); ty = linha cuja borda SUPERIOR é o chão onde a entidade está.
  function grid(w, h) { return Array.from({ length: h }, () => new Array(w).fill(0)); }
  function fill(g, x0, y0, x1, y1, v) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < g[y].length) g[y][x] = v;
  }

  const rooms = {};

  // ---------- Cenário 01 ----------
  // CAMPO DE DESCARTE (etapas 1 a 5)
  (function () {
    const w = 104, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1);       // chão
    fill(g, 0, 0, 0, h - 1, 1);         // parede esquerda
    // (a pequena duna de 24–28 saiu em 14/11: a Passagem Sob o Campo, na coluna 25, ficava enterrada nela e Zero
    //  andava por cima do arco)
    // (o monte de areia 38–46, entre os espinhos e o portão da Rota do Oeste, saiu a pedido do autor em 18/11;
    //  as plataformas de passagem desceram uma fileira para continuar ao alcance de um pulo do chão)
    fill(g, 50, 8, 54, 8, 2);           // plataformas de passagem
    fill(g, 74, 9, 78, 9, 1); fill(g, 75, 8, 77, 8, 1);
    // (o bloco 96–103 × 0–5, 'fachada do Posto', saiu na repaginação de 18/11: flutuava no céu; o Posto é o prédio
    //  desenhado na saída e ninguém alcança aquela altura)
    rooms.campo = {
      id: 'campo', name: 'Campo de Descarte', scenario: 1, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.25, dark: 0.18, bg: 'campo', bordaInvisivel: true, horizonte: 0.56,
      spawns: { start: { tx: 3, ty: 10, face: 1 }, de_aldeia: { tx: 3, ty: 10, face: 1 }, de_posto: { tx: 99, ty: 10, face: -1 }, de_torre: { tx: 96, ty: 10, face: -1 }, de_ruinas: { tx: 17, ty: 10, face: 1 }, de_dunas: { tx: 66, ty: 10, face: 1 }, de_camara: { tx: 85, ty: 10, face: -1 }, de_oculto: { tx: 23, ty: 10, face: 1 } },
      entities: [
        { type: 'item', id: 'bolsa', item: 'bolsa', tx: 14, ty: 10, step: 2, label: 'Bolsa' },
        { type: 'spikes', tx: 33, ty: 10, w: 1.5 },
        { type: 'water', id: 'fonte', tx: 57, ty: 10, label: 'Poça de água' },
        { type: 'tracks', tx: 63, ty: 10, w: 5 },
        { type: 'zone', id: 'pegadas', tx: 61, ty: 9, w: 4, h: 3, event: 'pegadas', once: true, requires: 'bebeu' },   // só depois da poça (antes pulava as etapas 3 e 4 e a N01)
        { type: 'enemy', id: 'lobo1', kind: 'lobo_demonio', tx: 88, ty: 10, dormant: true, defeatStep: 6 },
        { type: 'exit', tx: 101, ty: 9, w: 2, h: 3, to: 'posto', spawn: 'de_campo', se: { passoMin: 6 }, msg: 'Ainda não. Sem bolsa, sem água e com o lobo rondando, o deserto aberto mata antes do posto.' },  // 18/11: antes se pulava da etapa 1 à 7
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'aldeia', spawn: 'de_campo', requires: 'c02_fim' },
        { type: 'zone', id: 'volte_vivo', tx: 2, ty: 8, w: 6, h: 3, event: 'volte_vivo', once: true, requires: 'rayden_sozinho' },
        { type: 'sign', tx: 9, ty: 10, text: 'Ossos e farrapos. Ninguém volta para buscar o que joga aqui.' },
        { type: 'zone', id: 'volta_campo', tx: 68, ty: 9, w: 2, h: 3, event: 'volta_campo', once: true, requires: 'caca_paga' },
        { type: 'mecanismo', id: 'portao_campo', needs: 'peca_portao', adv: 49, doneAdv: 50, tx: 82, ty: 10, textMissing: 'Um portão de pedra, com um encaixe vazio do tamanho de uma mão. Faltou uma peça. Há três anos, talvez mais.', textDone: 'A peça encaixa. Pedra raspa em pedra, e a porta do portão desliza para dentro do chão.' },
        { type: 'mecanismo', id: 'selo_campo', needs: 'simbolo_final', doneAdv: 91, tx: 21, ty: 10, textMissing: 'Uma laje antiga no chão do campo, com um entalhe vazio em forma de símbolo. Zero já pisou aqui mil vezes e nunca viu.', textDone: 'O Símbolo Dourado encaixa. A laje desliza e abre uma escada sob o campo.' },
        { type: 'casa', id: 'porta_oculta', forma: 'passagem', tx: 25, ty: 10, w: 4, style: 1, to: 'campo_oculto', spawn: 'de_campo', label: 'Passagem Sob o Campo', requires: 'mec_selo_campo' },
        { type: 'casa', id: 'porta_tres_anos', forma: 'cripta', tx: 85, ty: 10, w: 4, style: 1, to: 'camara_campo', spawn: 'de_campo', label: 'Câmara Lacrada', requires: 'mec_portao_campo' },
      ],
    };
  })();

  // POSTO FOZAG ABANDONADO (etapas 6 e 7)
  (function () {
    const w = 38, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, 6, 1);
    fill(g, 12, 7, 15, 7, 2);
    rooms.posto = {
      id: 'posto', name: 'Posto Fozag Abandonado', scenario: 1, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0.05, dark: 0.55,
      spawns: { de_campo: { tx: 2, ty: 10, face: 1 }, de_duna: { tx: 35, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_posto' },
        { type: 'zone', id: 'posto_entrada', tx: 3, ty: 9, w: 3, h: 3, event: 'posto_entrada', once: true },
        { type: 'stake', id: 'estaca1', tx: 7, ty: 10, order: 0, door: 'porta_posto' },
        { type: 'stake', id: 'estaca2', tx: 13, ty: 10, order: 1, door: 'porta_posto' },
        { type: 'stake', id: 'estaca3', tx: 19, ty: 10, order: 2, door: 'porta_posto' },
        { type: 'door', id: 'porta_posto', tx: 26, ty: 10, h: 3, opens: 'stakes3' },
        { type: 'item', id: 'relatorio', item: 'relatorio_posto', doc: true, tx: 31, ty: 10, step: 7, label: 'Relatório' },
        { type: 'exit', tx: 36, ty: 9, w: 2, h: 3, to: 'duna', spawn: 'de_posto', requires: 'leu_relatorio' },
        { type: 'sign', tx: 22, ty: 10, text: 'Três estacas de madeira, fincadas no piso. A porta ao fundo não cede.' },
      ],
    };
  })();

  // DUNA DO SINO (etapa 8): primeira tempestade
  (function () {
    const w = 46, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 12, 7, 17, 7, 2);            // arco/ruína: teto que funciona como abrigo
    fill(g, 12, 8, 12, 9, 3); fill(g, 17, 8, 17, 9, 3);   // pilares decorativos (3 = sem colisão): o arco é um abrigo aberto
    fill(g, 28, 9, 31, 9, 1); fill(g, 29, 8, 30, 8, 1);
    rooms.duna = {
      id: 'duna', name: 'Duna do Sino', scenario: 1, w, h, grid: g, theme: 'storm', tileset: 'sand', wind: 1, dark: 0.25, stormRoom: true,
      spawns: { de_posto: { tx: 2, ty: 10, face: 1 }, de_abrigo: { tx: 43, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'posto', spawn: 'de_duna' },
        { type: 'shelter', tx: 14.5, ty: 10, w: 4.5, h: 3 },
        { type: 'bell', tx: 36, ty: 10 },
        { type: 'exit', tx: 45, ty: 9, w: 1, h: 3, to: 'abrigo', spawn: 'de_duna' },
        { type: 'item', id: 'carne_cad', item: 'carne', tx: 30, ty: 8, label: 'Carne seca' },
        { type: 'item', id: 'osso_duna', item: 'osso_afiado', tx: 22, ty: 10, label: 'Osso Afiado' },
        { type: 'item', id: 'adaga_duna', item: 'adaga_descarte', tx: 14.5, ty: 7, label: 'Adaga de Descarte' },
      ],
    };
  })();

  // ABRIGO — primeira safe room (etapas 9 e 10)
  (function () {
    const w = 32, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.abrigo = {
      id: 'abrigo', name: 'Abrigo da Duna', scenario: 1, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0.1, dark: 0.6, safe: true,
      spawns: { de_duna: { tx: 2, ty: 10, face: 1 }, de_garganta: { tx: 29, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'duna', spawn: 'de_abrigo' },
        { type: 'fogueira', id: 'fogueira1', tx: 14, ty: 10 },
        { type: 'npc', id: 'rayden', npc: 'rayden', tx: 18, ty: 10, face: -1, ate: 'rayden_sozinho' },
        { type: 'zone', id: 'abrigo_entrada', tx: 3, ty: 9, w: 5, h: 3, event: 'abrigo_entrada', once: true },
        { type: 'exit', tx: 31, ty: 9, w: 1, h: 3, to: 'garganta', spawn: 'de_abrigo', requires: 'c02_start' },
      ],
    };
  })();

  // ---------- Cenário 02: GARGANTA DO SINO (etapas 11 a 20) ----------
  // GARGANTA (etapas 11 a 13): caça, preparo de carne e Katana de Ossos
  (function () {
    const w = 90, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, 0, 0, w - 1, 1, 1);
    fill(g, 14, 9, 17, 9, 1);                    // degrau
    fill(g, 33, 8, 37, 8, 2);                    // plataforma alta (osso), 2 tiles acima do chão: alcançável com o salto
    fill(g, 26, 9, 28, 9, 1);
    fill(g, 54, 9, 58, 9, 3); fill(g, 55, 8, 57, 8, 3); // rochas da emboscada (decoração: a luta é no plano)
    fill(g, 80, 8, 89, 8, 3);
    rooms.garganta = {
      id: 'garganta', name: 'Garganta do Sino', scenario: 2, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.3, dark: 0.22,
      spawns: { de_abrigo: { tx: 2, ty: 10, face: 1 }, de_ponte: { tx: 86, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'abrigo', spawn: 'de_garganta' },
        { type: 'companion', id: 'rayden_c', npc: 'rayden', tx: 1, ty: 10, face: 1 },
        { type: 'zone', id: 'garganta_entrada', tx: 4, ty: 9, w: 3, h: 3, event: 'garganta_entrada', once: true },
        { type: 'water', id: 'nascente_g', tx: 12, ty: 10, label: 'Nascente' },
        { type: 'material', id: 'osso_g1', mat: 'osso', tx: 21, ty: 10 },
        { type: 'material', id: 'osso_g2', mat: 'osso', tx: 35, ty: 8 },
        { type: 'material', id: 'osso_g3', mat: 'osso', tx: 47, ty: 10 },
        { type: 'tracks', tx: 42, ty: 10, w: 5 },
        { type: 'zone', id: 'pegadas_g', tx: 48, ty: 9, w: 4, h: 3, event: 'pegadas_g', once: true },
        { type: 'enemy', id: 'presa', kind: 'chorador', tx: 62, ty: 10, dormant: true, defeatStep: 12, onKill: 'presa_morta', drops: [{ item: 'carne', chance: 1 }, { item: 'carne', chance: 1 }] },
        { type: 'cooking', id: 'cozinha', tx: 70, ty: 10 },
        { type: 'bancada', id: 'bancada1', tx: 77, ty: 10 },
        { type: 'sign', tx: 8, ty: 10, text: 'Riscos fundos na rocha: contagem de ciclos. Alguém marcou 211.' },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'ponte', spawn: 'de_garganta', requires: 'katana_feita' },
      ],
    };
  })();

  // PONTE QUE NÃO DESCE + ROTA DE TREINO (etapas 14 e 15)
  (function () {
    const w = 78, h = 12, g = grid(w, h);
    fill(g, 14, 10, 61, 11, 1);                  // piso da rota de treino
    fill(g, 0, 6, 13, 11, 1);                    // mirante esquerdo (chão da ponte)
    fill(g, 62, 6, w - 1, 11, 1);                // lado direito
    fill(g, 59, 9, 61, 9, 1); fill(g, 60, 8, 61, 8, 1); fill(g, 61, 7, 61, 7, 1);  // degraus de saída
    fill(g, 38, 8, 43, 8, 2);                    // plataforma da engrenagem
    fill(g, 26, 9, 27, 9, 3);                    // pedras soltas (decoração)
    fill(g, 0, 0, 0, h - 1, 1);
    rooms.ponte = {
      id: 'ponte', name: 'Ponte Que Não Desce', scenario: 2, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.45, dark: 0.2,
      levadica: { de: 14, ate: 62, y: 6 },        // ponte levadiça erguida à esquerda; o coto onde ela devia encostar, à direita
      spawns: { de_garganta: { tx: 2, ty: 6, face: 1 }, de_mirante: { tx: 74, ty: 6, face: -1 } },
      entities: [
        { type: 'zone', id: 'ponte_intro', tx: 3, ty: 3, w: 3, h: 3, event: 'ponte_intro', once: true },
        { type: 'npc', id: 'rayden_p', npc: 'rayden', tx: 8, ty: 6, face: 1, ate: 'rayden_sozinho' },
        { type: 'mecanismo', id: 'ponte', incomplete: true, adv: 15, tx: 11, ty: 6, textMissing: 'O mecanismo da ponte está sem uma engrenagem central. Não há nenhuma por aqui. Quem a tirou, não pretendia devolver.' },
        { type: 'zone', id: 'treino_inicio', tx: 15, ty: 7, w: 2, h: 3, event: 'treino_inicio', once: true },
        { type: 'spikes', tx: 29, ty: 10, w: 1.5 },
        { type: 'enemy', id: 'tr_chorador', kind: 'chorador', tx: 21, ty: 10, dormant: true },
        { type: 'enemy', id: 'tr_lobo', kind: 'lobo_demonio', tx: 34, ty: 10, dormant: true },
        { type: 'material', id: 'engrenagem1', mat: 'engrenagem', tx: 40, ty: 8 },
        { type: 'enemy', id: 'tr_carniceiro', kind: 'carniceiro', tx: 50, ty: 10, dormant: true },
        { type: 'item', id: 'carne_treino', item: 'carne', tx: 57, ty: 10, label: 'Carne seca' },
        { type: 'exit', tx: 76, ty: 3, w: 2, h: 3, to: 'mirante', spawn: 'de_ponte' },
      ],
    };
  })();

  // MIRANTE DA PATRULHA (etapas 16 e 17)
  (function () {
    const w = 60, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 26, 9, 29, 9, 1);
    fill(g, 44, 8, 48, 8, 2);
    rooms.mirante = {
      id: 'mirante', name: 'Mirante da Patrulha', scenario: 2, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.35, dark: 0.18,
      vista: { tipo: 'ponte', y: 0.3, f: 0.14, x0: 0.3, x1: 0.66 },      // a ponte alta do vale, ao longe: a patrulha (e o Blade) marcha sobre ela
      spawns: { de_ponte: { tx: 2, ty: 10, face: 1 }, de_torre: { tx: 57, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'ponte', spawn: 'de_mirante' },
        { type: 'water', id: 'nascente_m', tx: 12, ty: 10, label: 'Cisterna' },
        { type: 'zone', id: 'treino_fim', tx: 2, ty: 9, w: 3, h: 3, event: 'treino_fim', once: true },
        { type: 'patrulha', tx: 6, ty: 8, w: 38, blade: true },
        { type: 'zone', id: 'blade_vista', tx: 20, ty: 9, w: 3, h: 3, event: 'blade_vista', once: true },
        { type: 'enemy', id: 'mi_chorador', kind: 'chorador', tx: 36, ty: 10, dormant: true },
        { type: 'item', id: 'registro', item: 'registro_formacao', doc: true, tx: 46, ty: 8, step: 17, label: 'Registros de Formação' },
        { type: 'exit', tx: 59, ty: 9, w: 1, h: 3, to: 'torre', spawn: 'de_mirante', requires: 'leu_registro' },
      ],
    };
  })();

  // TORRE DO SINO (etapas 18 a 20)
  (function () {
    const w = 52, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, 0, 0, w - 1, 1, 1);
    rooms.torre = {
      id: 'torre', name: 'Torre do Sino', scenario: 2, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.3, dark: 0.3,
      spawns: { de_mirante: { tx: 2, ty: 10, face: 1 }, de_cofre: { tx: 38, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'mirante', spawn: 'de_torre' },
        { type: 'companion', id: 'rayden_t', npc: 'rayden', tx: 1, ty: 10, face: 1 },
        { type: 'npc', id: 'rayden_torre', npc: 'rayden', tx: 11, ty: 10, face: 1, desde: 'rayden_sozinho', ate: 'c02_fim' },
        { type: 'water', id: 'nascente_t', tx: 6, ty: 10, label: 'Cisterna' },
        { type: 'bell', tx: 22, ty: 10 },
        { type: 'mecanismo', id: 'torre', needs: 'engrenagem', door: 'porta_torre', adv: 18, doneAdv: 19, tx: 16, ty: 10,
          textMissing: 'O mecanismo do sino trava numa engrenagem que falta. Uma engrenagem Fozag serviria.',
          textDone: 'A engrenagem encaixa. A corrente range e o sino marca uma hora que ninguém contou. Uma porta lateral se abre.' },
        { type: 'door', id: 'porta_torre', tx: 33, ty: 10, h: 3, opens: 'torre' },
        { type: 'zone', id: 'torre_rayden', tx: 28, ty: 9, w: 3, h: 3, event: 'torre_rayden', once: true, requires: 'mec_torre' },
        { type: 'grade', id: 'grade1', tx: 40, ty: 10, to: 'cofre_sino', spawn: 'de_torre', requires: 'chave_fozag', text: 'Atrás da grade, algo dourado brilha. Os vãos são estreitos demais e a tranca é de uma chave que Zero não tem. Ele grava o lugar na memória.' },
        { type: 'exit', tx: 51, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_torre', requires: 'rayden_sozinho', label: 'Trilha de volta ao Campo de Descarte' },
      ],
    };
  })();

  // ---------- Cenário 03: ALDEIA DOS EXILADOS (etapas 21 a 30) ----------
  // ALDEIA: primeira aldeia segura (21 a 29)
  (function () {
    const w = 76, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    fill(g, 28, 9, 29, 9, 1);                      // caixotes
    rooms.aldeia = {
      id: 'aldeia', name: 'Aldeia dos Exilados', scenario: 3, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.15, dark: 0.2, safe: true,
      spawns: { de_campo: { tx: 2, ty: 10, face: 1 }, de_celeiro: { tx: 66, ty: 10, face: -1 }, de_caverna: { tx: 72, ty: 10, face: -1 }, de_quartel: { tx: 46, ty: 10, face: 1 }, de_galeria: { tx: 24, ty: 10, face: 1 } },
      entities: [
        { type: 'casa', tx: 12, ty: 10, w: 5, style: 0 },
        { type: 'casa', tx: 34, ty: 10, w: 5, style: 1 },
        { type: 'casa', id: 'casa_quartel', tx: 46, ty: 10, w: 6, style: 2, to: 'quartel', spawn: 'de_aldeia', label: 'Quartel' },
        { type: 'casa', id: 'casa_trancada', tx: 56, ty: 10, w: 5, style: 1, locked: true, step: 29,
          text: 'A porta tem um selo de três linhas dentro de um círculo, pintado em vermelho velho. A tranca não cede. Ninguém na aldeia olha para esta casa.' },
        { type: 'casa', id: 'casa_celeiro', tx: 66, ty: 10, w: 6, style: 0, to: 'celeiro', spawn: 'de_aldeia', label: 'Celeiro' },
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_aldeia' },
        { type: 'zone', id: 'aldeia_entrada', tx: 3, ty: 9, w: 3, h: 3, event: 'aldeia_entrada', once: true },
        { type: 'conversa', id: 'rayden_a', npc: 'rayden', talk: 'rayden_aldeia', tx: 8, ty: 10, face: 1 },
        { type: 'conversa', id: 'oram', npc: 'comerciante', talk: 'comerciante', tx: 17, ty: 10 },
        { type: 'fogueira', id: 'fogueira2', tx: 22, ty: 10 },
        { type: 'water', id: 'poco_aldeia', tx: 26, ty: 10, label: 'Poço' },
        { type: 'conversa', id: 'ivo', npc: 'civil', talk: 'civil', tx: 31, ty: 10 },
        { type: 'conversa', id: 'marga', npc: 'cacadora', talk: 'cacadora', tx: 38, ty: 10 },
        { type: 'conversa', id: 'sold_a', npc: 'soldado', talk: 'soldado', tx: 43, ty: 10 },
        { type: 'zone', id: 'aldeia_doente', tx: 4, ty: 9, w: 6, h: 3, event: 'aldeia_doente', once: true, requires: 'artefato' },
        { type: 'conversa', id: 'v_fazendeiro', npc: 'fazendeiro', talk: 'v_fazendeiro', tx: 50, ty: 10 },
        { type: 'conversa', id: 'v_carroceiro', npc: 'carroceiro', talk: 'v_carroceiro', tx: 53, ty: 10 },
        { type: 'conversa', id: 'v_jarra', npc: 'mulher_jarra', talk: 'v_jarra', tx: 64, ty: 10 },
        { type: 'conversa', id: 'v_menino', npc: 'menino', talk: 'v_menino', tx: 69, ty: 10 },
        { type: 'conversa', id: 'v_menina', npc: 'menina', talk: 'v_menina', tx: 71, ty: 10 },
        { type: 'conversa', id: 'v_herbalista', npc: 'herbalista', talk: 'v_herbalista', tx: 74, ty: 10 },
        { type: 'exit', tx: 74, ty: 9, w: 1, h: 3, to: 'caverna_a', spawn: 'de_aldeia', requires: 'cofre_visto' },
        { type: 'sign', id: 'poco_amargo', tx: 24, ty: 10, event: 'poco_amargo', text: 'O poço.' },
        { type: 'casa', id: 'tampa_poco', forma: 'alcapao', tx: 19, ty: 10, w: 2, style: 1, to: 'galerias', spawn: 'de_aldeia', label: 'Passagem sob o poço', requires: 'poco_visto' },
        { type: 'material', id: 'simbolo1', mat: 'simbolo', tx: 15.5, ty: 10, label: 'Símbolo de Pedra' },
        { type: 'material', id: 'simbolo2', mat: 'simbolo', tx: 41, ty: 10, label: 'Símbolo de Pedra' },
        { type: 'material', id: 'simbolo3', mat: 'simbolo', tx: 62, ty: 10, label: 'Símbolo de Pedra' },
        { type: 'zone', id: 'aldeia_pos_poco', tx: 14, ty: 9, w: 3, h: 3, event: 'aldeia_pos_poco', once: true, requires: 'poco_limpo' },
        { type: 'sign', tx: 5, ty: 10, text: 'Tábua riscada: ALDEIA. NÃO ROUBAR. NÃO ENCARAR OS FOZAG.' },
      ],
    };
  })();

  // CELEIRO: serviço por comida (etapa 22)
  (function () {
    const w = 38, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    fill(g, 12, 9, 14, 9, 2); fill(g, 22, 8, 25, 8, 2);
    rooms.celeiro = {
      id: 'celeiro', name: 'Celeiro dos Fundos', scenario: 3, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.5,
      spawns: { de_aldeia: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'aldeia', spawn: 'de_celeiro' },
        { type: 'water', id: 'bica_celeiro', tx: 5, ty: 10, label: 'Bica' },
        { type: 'enemy', id: 'cel_a1', kind: 'aranha_ossos', tx: 16, ty: 10, dormant: true, onKill: 'celeiro_aranha' },
        { type: 'enemy', id: 'cel_a2', kind: 'aranha_ossos', tx: 24, ty: 10, dormant: true, onKill: 'celeiro_aranha' },
        { type: 'enemy', id: 'cel_a3', kind: 'aranha_ossos', tx: 31, ty: 10, dormant: true, onKill: 'celeiro_aranha' },
        { type: 'sign', tx: 9, ty: 10, text: 'Sacas rasgadas, teias grossas como corda e restos de grão. Algo vive aqui.' },
      ],
    };
  })();

  // QUARTEL: ordens, relatório e a missão ruim (23, 24, 30)
  (function () {
    const w = 34, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, 6, 1);
    rooms.quartel = {
      id: 'quartel', name: 'Quartel da Aldeia', scenario: 3, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.45,
      spawns: { de_aldeia: { tx: 2, ty: 10, face: 1 }, de_trilha: { tx: 31, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'aldeia', spawn: 'de_quartel' },
        { type: 'water', id: 'cantil_quartel', tx: 4, ty: 10, label: 'Barril de água' },
        { type: 'item', id: 'ordens', item: 'ordens_general', doc: true, tx: 12, ty: 10, step: 23, label: 'Ordens do General' },
        { type: 'item', id: 'agnes', item: 'relatorio_agnes', doc: true, tx: 20, ty: 10, step: 24, label: 'Relatório de Campo' },
        { type: 'conversa', id: 'oficial1', npc: 'oficial', talk: 'oficial', tx: 27, ty: 10 },
        { type: 'exit', tx: 33, ty: 9, w: 1, h: 3, event: 'fim_c03', requires: 'ordem_recebida' },
      ],
    };
  })();

  // ---------- Cenário 04: COMPLEXO FOZAG DE OBSERVAÇÃO (etapas 31 a 40) ----------
  // TRILHA LESTE (31 e 32)
  (function () {
    const w = 96, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 16, 9, 19, 9, 1); fill(g, 36, 8, 40, 8, 2); fill(g, 56, 9, 58, 9, 1); fill(g, 57, 8, 58, 8, 1);
    rooms.trilha_leste = {
      id: 'trilha_leste', name: 'Trilha do Setor Leste', scenario: 4, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.4, dark: 0.22,
      spawns: { de_quartel: { tx: 2, ty: 10, face: 1 }, de_obs: { tx: 93, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'quartel', spawn: 'de_trilha' },
        { type: 'companion', id: 'rayden_c4a', npc: 'rayden', tx: 1, ty: 10, face: 1 },
        { type: 'zone', id: 'trilha_inicio', tx: 4, ty: 9, w: 3, h: 3, event: 'trilha_inicio', once: true },
        { type: 'water', id: 'nascente_l', tx: 10, ty: 10, label: 'Nascente' },
        { type: 'enemy', id: 'tl_a1', kind: 'aranha_ossos', tx: 24, ty: 10, dormant: true },
        { type: 'spikes', tx: 30, ty: 10, w: 1.5 },
        { type: 'enemy', id: 'tl_d1', kind: 'descarnado', tx: 44, ty: 10, dormant: true },
        { type: 'tracks', tx: 46, ty: 10, w: 4 },
        { type: 'zone', id: 'isca_vista', tx: 51, ty: 9, w: 3, h: 3, event: 'isca_vista', once: true },
        { type: 'sign', tx: 52, ty: 10, text: 'Uma estaca de ferro, nova. Sem ferrugem. Com um anel para prender corda.' },
        { type: 'enemy', id: 'tl_c1', kind: 'chorador', tx: 66, ty: 10, dormant: true },
        { type: 'enemy', id: 'tl_a2', kind: 'aranha_ossos', tx: 78, ty: 10, dormant: true },
        { type: 'water', id: 'nascente_l2', tx: 84, ty: 10, label: 'Poça' },
        { type: 'exit', tx: 95, ty: 9, w: 1, h: 3, to: 'observatorio', spawn: 'de_trilha' },
      ],
    };
  })();

  // OBSERVATÓRIO: área de teste e emboscada (33 e 34)
  (function () {
    const w = 64, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, 0, 0, w - 1, 1, 1);
    fill(g, 22, 8, 26, 8, 2); fill(g, 38, 8, 42, 8, 2);
    rooms.observatorio = {
      id: 'observatorio', name: 'Observatório do Setor Leste', scenario: 4, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.3, dark: 0.3,
      spawns: { de_trilha: { tx: 2, ty: 10, face: 1 }, de_posto: { tx: 61, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'trilha_leste', spawn: 'de_obs' },
        { type: 'companion', id: 'rayden_c4b', npc: 'rayden', tx: 1, ty: 10, face: 1 },
        { type: 'zone', id: 'vigias', tx: 6, ty: 9, w: 3, h: 3, event: 'vigias', once: true },
        { type: 'item', id: 'obs_registro', item: 'registro_observacao', doc: true, tx: 12, ty: 10, step: 33, label: 'Registro de Observação' },
        { type: 'water', id: 'cisterna_obs', tx: 16, ty: 10, label: 'Cisterna' },
        { type: 'zone', id: 'emboscada', tx: 28, ty: 9, w: 2, h: 3, event: 'emboscada', once: true },
        { type: 'enemy', id: 'amb_ceifador', kind: 'ceifador', tx: 44, ty: 10, dormant: true, passive: true, onKill: 'rayden_ferido_ev' },
        { type: 'enemy', id: 'amb_d1', kind: 'descarnado', tx: 40, ty: 10, dormant: true, passive: true },
        { type: 'enemy', id: 'amb_c1', kind: 'chorador', tx: 50, ty: 10, dormant: true, passive: true },
        { type: 'exit', tx: 63, ty: 9, w: 1, h: 3, to: 'posto_leste', spawn: 'de_obs', requires: 'rayden_ferido' },
      ],
    };
  })();

  // POSTO FOZAG LESTE: recusa, punição, Frenesi e flecha (35 a 39)
  (function () {
    const w = 52, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, 0, 0, w - 1, 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.posto_leste = {
      id: 'posto_leste', name: 'Posto Fozag do Leste', scenario: 4, w, h, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.15, dark: 0.35,
      spawns: { de_obs: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'observatorio', spawn: 'de_posto' },
        { type: 'companion', id: 'rayden_c4c', npc: 'rayden', tx: 1, ty: 10, face: 1 },
        { type: 'zone', id: 'chegada_posto', tx: 4, ty: 9, w: 3, h: 3, event: 'chegada_posto', once: true },
        { type: 'water', id: 'barril_posto', tx: 12, ty: 10, label: 'Barril' },
        { type: 'conversa', id: 'guarda1', npc: 'soldado', talk: 'guarda_posto', tx: 18, ty: 10 },
        { type: 'conversa', id: 'mestre1', npc: 'mestre', talk: 'mestre_posto', tx: 24, ty: 10 },
        { type: 'conversa', id: 'guarda2', npc: 'soldado', talk: 'guarda_posto', tx: 29, ty: 10 },
      ],
    };
  })();

  // ACAMPAMENTO DE ZERO (40): "Sem Ele"
  (function () {
    const w = 30, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.acampamento = {
      id: 'acampamento', name: 'Acampamento de Zero', scenario: 4, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.2, dark: 0.4, safe: true,
      spawns: { de_posto: { tx: 6, ty: 10, face: 1 }, de_dunas: { tx: 27, ty: 10, face: -1 } },
      entities: [
        { type: 'fogueira', id: 'fogueira3', tx: 11, ty: 10 },
        { type: 'water', id: 'poca_acamp', tx: 20, ty: 10, label: 'Poça' },
        { type: 'zone', id: 'acordar', tx: 4, ty: 9, w: 12, h: 3, event: 'acordar', once: true },
        { type: 'exit', tx: 29, ty: 9, w: 1, h: 3, to: 'dunas_a', spawn: 'de_acamp', requires: 'ev_acordar' },
      ],
    };
  })();

  // ---------- Cenário 05: DUNAS DAS AREIAS CORTANTES (etapas 41 a 50) ----------
  // DUNAS A: um ano depois e escassez (41 a 43)
  (function () {
    const w = 80, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 14, 9, 17, 9, 1); fill(g, 44, 9, 48, 9, 1); fill(g, 45, 8, 47, 8, 1);
    rooms.dunas_a = {
      id: 'dunas_a', name: 'Dunas das Areias Cortantes', scenario: 5, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.5, dark: 0.15,
      spawns: { de_acamp: { tx: 2, ty: 10, face: 1 }, de_dunas_b: { tx: 77, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'acampamento', spawn: 'de_dunas' },
        { type: 'zone', id: 'um_ano', tx: 3, ty: 9, w: 3, h: 3, event: 'um_ano', once: true },
        { type: 'item', id: 'cacto1', item: 'cacto', tx: 20, ty: 10, onPick: 'cacto_colhido', label: 'Cacto Carnudo' },
        { type: 'enemy', id: 'da_a1', kind: 'aranha_ossos', tx: 30, ty: 10, dormant: true },
        { type: 'enemy', id: 'da_v1', kind: 'inseto_deserto', tx: 12, ty: 10, dormant: true },
        { type: 'enemy', id: 'da_v2', kind: 'inseto_deserto', tx: 52, ty: 10, dormant: true },
        { type: 'item', id: 'cacto2', item: 'cacto', tx: 40, ty: 10, onPick: 'cacto_colhido', label: 'Cacto Carnudo' },
        { type: 'enemy', id: 'da_d1', kind: 'descarnado', tx: 58, ty: 10, dormant: true },
        { type: 'item', id: 'cacto3', item: 'cacto', tx: 46, ty: 8, onPick: 'cacto_colhido', label: 'Cacto Carnudo' },
        { type: 'water', id: 'poca_da', tx: 70, ty: 10, label: 'Poça rasa' },
        { type: 'sign', tx: 8, ty: 10, text: 'Areia que corta. O vento levanta grãos finos como vidro. Nada cresce aqui, só espinho.' },
        { type: 'exit', tx: 79, ty: 9, w: 1, h: 3, to: 'dunas_b', spawn: 'de_dunas_a', requires: 'coleta_feita' },
      ],
    };
  })();

  // DUNAS B: tempestade negra (43 e 44)
  (function () {
    const w = 110, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 26, 7, 33, 7, 2); fill(g, 66, 7, 73, 7, 2); fill(g, 48, 9, 51, 9, 1);
    fill(g, 26, 8, 26, 9, 3); fill(g, 33, 8, 33, 9, 3); fill(g, 66, 8, 66, 9, 3); fill(g, 73, 8, 73, 9, 3);
    rooms.dunas_b = {
      id: 'dunas_b', name: 'Tempestade Negra', scenario: 5, w, h, grid: g, theme: 'storm', tileset: 'sand', wind: 1, dark: 0.35, stormRoom: true, stormFlag: 'tempestade2_ok', stormMul: 1.7,
      spawns: { de_dunas_a: { tx: 2, ty: 10, face: 1 }, de_dunas_c: { tx: 107, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'dunas_a', spawn: 'de_dunas_b' },
        { type: 'shelter', tx: 29.5, ty: 10, w: 7.5, h: 3 },
        { type: 'shelter', tx: 69.5, ty: 10, w: 7.5, h: 3 },
        { type: 'enemy', id: 'db_c1', kind: 'chorador', tx: 56, ty: 10, dormant: true },
        { type: 'enemy', id: 'db_g1', kind: 'criatura_voadora', tx: 88, ty: 10, dormant: true },
        { type: 'item', id: 'cacto4', item: 'cacto', tx: 29, ty: 7, label: 'Cacto Carnudo' },
        { type: 'zone', id: 'fim_tempestade', tx: 103, ty: 9, w: 2, h: 3, event: 'fim_tempestade', once: true },
        { type: 'exit', tx: 109, ty: 9, w: 1, h: 3, to: 'dunas_c', spawn: 'de_dunas_b', requires: 'tempestade2_ok' },
      ],
    };
  })();

  // DUNAS C: o caçador (44 e 45)
  (function () {
    const w = 90, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 20, 8, 23, 8, 2); fill(g, 40, 8, 44, 8, 2); fill(g, 60, 8, 63, 8, 2);
    rooms.dunas_c = {
      id: 'dunas_c', name: 'Ninho das Dunas', scenario: 5, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.3, dark: 0.2,
      spawns: { de_dunas_b: { tx: 2, ty: 10, face: 1 }, de_caravana: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'dunas_b', spawn: 'de_dunas_c' },
        { type: 'water', id: 'poca_dc', tx: 6, ty: 10, label: 'Poça' },
        { type: 'sign', id: 'quadro', tx: 10, ty: 10, event: 'quadro_caca', text: 'Quadro de caça.' },
        { type: 'zone', id: 'caca_inicio', tx: 12, ty: 9, w: 2, h: 3, event: 'caca_inicio', once: true },
        { type: 'enemy', id: 'dc_a1', kind: 'aranha_ossos', tx: 28, ty: 10, dormant: true, onKill: 'caca_morte' },
        { type: 'enemy', id: 'dc_d1', kind: 'descarnado', tx: 46, ty: 10, dormant: true, onKill: 'caca_morte' },
        { type: 'enemy', id: 'dc_c1', kind: 'chorador', tx: 64, ty: 10, dormant: true, onKill: 'caca_morte' },
        { type: 'item', id: 'carne_dc', item: 'carne', tx: 52, ty: 10, label: 'Carne seca' },
        { type: 'enemy', id: 'dc_f1', kind: 'fera_deserto', tx: 76, ty: 10, dormant: true },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'caravana', spawn: 'de_dunas_c', requires: 'caca_paga' },
      ],
    };
  })();

  // CARAVANA PERDIDA (45 a 47)
  (function () {
    const w = 64, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 14, 9, 17, 9, 3); fill(g, 30, 9, 34, 9, 3);
    rooms.caravana = {
      id: 'caravana', name: 'Caravana Destruída', scenario: 5, w, h, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.25, dark: 0.25,
      spawns: { de_dunas_c: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'dunas_c', spawn: 'de_caravana' },
        { type: 'zone', id: 'caravana_chegada', tx: 4, ty: 9, w: 3, h: 3, event: 'caravana_chegada', once: true },
        { type: 'sign', tx: 15, ty: 10, text: 'Carroça virada. Rodas quebradas, eixo dobrado para fora, como se algo a tivesse arrancado de baixo.' },
        { type: 'item', id: 'manifesto', item: 'manifesto_caravana', doc: true, tx: 24, ty: 10, step: 45, label: 'Manifesto da Caravana' },
        { type: 'enemy', id: 'cv_d1', kind: 'descarnado', tx: 32, ty: 10, dormant: true },
        { type: 'item', id: 'acomp', item: 'acompanhamento_fisico', doc: true, tx: 40, ty: 10, step: 46, label: 'Relatório selado' },
        { type: 'enemy', id: 'cv_a1', kind: 'aranha_ossos', tx: 47, ty: 10, dormant: true },
        { type: 'enemy', id: 'cv_b1', kind: 'besta_voadora', tx: 58, ty: 10, dormant: true },
        { type: 'material', id: 'peca_portao1', mat: 'peca_portao', onPick: 'peca_pega', tx: 54, ty: 10, label: 'Peça de pedra gravada' },
        { type: 'exit', tx: 63, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_dunas', requires: 'peca_portao_pega' },
      ],
    };
  })();

  // CÂMARA LACRADA DO CAMPO (49 e 50)
  (function () {
    const w = 28, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.camara_campo = {
      id: 'camara_campo', name: 'Câmara Lacrada', scenario: 5, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.55,
      spawns: { de_campo: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_camara' },
        { type: 'water', id: 'cisterna_cam', tx: 4, ty: 10, label: 'Cisterna' },
        { type: 'enemy', id: 'cc_ceifador', kind: 'ceifador', tx: 16, ty: 10, dormant: true },
        { type: 'item', id: 'artefato', item: 'artefato_fozag', tx: 23, ty: 10, step: 50, story: true, onPick: 'artefato_pego', label: 'Artefato Fozag' },
      ],
    };
  })();

  // ---------- Cenário 06: ÁGUA AMARGA (etapas 51 a 60) ----------
  (function () {
    const w = 56, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.galerias = {
      id: 'galerias', name: 'Galerias sob a Aldeia', scenario: 6, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.6,
      spawns: { de_aldeia: { tx: 2, ty: 10, face: 1 }, de_cisterna: { tx: 50, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'aldeia', spawn: 'de_galeria' },
        { type: 'zone', id: 'galerias_entrada', tx: 4, ty: 9, w: 3, h: 3, event: 'galerias_entrada', once: true },
        { type: 'enemy', id: 'gal_d1', kind: 'descarnado', tx: 20, ty: 10, dormant: true },
        { type: 'mecanismo', id: 'selo_galeria', needs: 'simbolo', count: 3, door: 'porta_cisterna', adv: 53, doneAdv: 54, tx: 34, ty: 10,
          textMissing: 'Três nichos, três símbolos de pedra. Faltam peças. Há símbolos iguais espalhados pela aldeia, em cantos que ninguém olha.',
          textDone: 'Os três símbolos encaixam, um depois do outro. A parede range e abre caminho para o som úmido do outro lado.' },
        { type: 'door', id: 'porta_cisterna', tx: 40, ty: 10, h: 3, opens: 'cisterna' },
        { type: 'exit', tx: 55, ty: 9, w: 1, h: 3, to: 'cisterna', spawn: 'de_galerias', requires: 'mec_selo_galeria' },
      ],
    };
  })();
  (function () {
    const w = 40, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.cisterna = {
      id: 'cisterna', name: 'Cisterna', scenario: 6, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.65,
      spawns: { de_galerias: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'galerias', spawn: 'de_cisterna' },
        { type: 'zone', id: 'cisterna_entrada', tx: 3, ty: 9, w: 3, h: 3, event: 'cisterna_entrada', once: true },
        { type: 'zone', id: 'coisa_acorda', tx: 11, ty: 9, w: 3, h: 3, event: 'coisa_acorda', once: true },
        { type: 'enemy', id: 'coisa', kind: 'leviata', tx: 24, ty: 10, dormant: true, onKill: 'coisa_morta' },
      ],
    };
  })();
  (function () {
    const w = 24, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.cofre_sino = {
      id: 'cofre_sino', name: 'Cofre da Torre', scenario: 6, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.6,
      spawns: { de_torre: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'torre', spawn: 'de_cofre' },
        { type: 'zone', id: 'cofre_entrada', tx: 6, ty: 9, w: 3, h: 3, event: 'cofre_entrada', once: true },
      ],
    };
  })();

  // ---------- Cenário 07: CAVERNAS DA CARNIÇA (etapas 61 a 70) ----------
  (function () {
    const w = 90, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 22, 8, 26, 8, 2); fill(g, 54, 8, 58, 8, 2); fill(g, 44, 9, 46, 9, 3);
    rooms.caverna_a = {
      id: 'caverna_a', name: 'Boca da Caverna', scenario: 7, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0.05, dark: 0.55,
      spawns: { de_aldeia: { tx: 2, ty: 10, face: 1 }, de_ninho: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'aldeia', spawn: 'de_caverna' },
        { type: 'zone', id: 'cheiro_morte', tx: 3, ty: 9, w: 3, h: 3, event: 'cheiro_morte', once: true },
        { type: 'enemy', id: 'ca_m1', kind: 'morcego_fungo', tx: 24, ty: 10, dormant: true },
        { type: 'item', id: 'diario', item: 'diario_cacador', doc: true, tx: 32, ty: 10, step: 61, label: 'Diário de um Caçador' },
        { type: 'enemy', id: 'ca_r1', kind: 'rastejador', tx: 40, ty: 10, dormant: true },
        { type: 'water', id: 'poca_ca', tx: 36, ty: 10, label: 'Poça escura' },
        { type: 'enemy', id: 'ca_i1', kind: 'inseto_umido', tx: 52, ty: 10, dormant: true },
        { type: 'enemy', id: 'ca_r2', kind: 'rastejador', tx: 64, ty: 10, dormant: true },
        { type: 'enemy', id: 'ca_m2', kind: 'morcego_fungo', tx: 76, ty: 10, dormant: true },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'caverna_b', spawn: 'de_a' },
      ],
    };
  })();
  (function () {
    const w = 112, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1);
    fill(g, 20, 8, 24, 8, 2); fill(g, 46, 8, 50, 8, 2); fill(g, 74, 8, 78, 8, 2); fill(g, 98, 9, 104, 9, 3);
    rooms.caverna_b = {
      id: 'caverna_b', name: 'Ninho', scenario: 7, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.62,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 109, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'caverna_a', spawn: 'de_ninho' },
        { type: 'zone', id: 'ninho_zone', tx: 4, ty: 9, w: 3, h: 3, event: 'ninho', once: true },
        { type: 'zone', id: 'ninho_fundo', tx: 56, ty: 9, w: 3, h: 3, event: 'ninho_fundo', once: true },
        { type: 'item', id: 'cb_i1', item: 'adaga_garra', tx: 12, ty: 10, label: 'Adaga de Garra' },
        { type: 'item', id: 'cb_i2', item: 'faca_deserto', tx: 15, ty: 10, label: 'Faca do Deserto' },
        { type: 'enemy', id: 'cb_a1', kind: 'aranha_umida', tx: 28, ty: 10, dormant: true },
        { type: 'item', id: 'cb_i3', item: 'espada_ferro', tx: 33, ty: 10, label: 'Espada de Ferro Velho' },
        { type: 'item', id: 'cb_i4', item: 'osso_afiado', tx: 36, ty: 10, label: 'Osso Afiado' },
        { type: 'enemy', id: 'cb_f1', kind: 'aracnideo_fungo', tx: 42, ty: 10, dormant: true },
        { type: 'item', id: 'cb_i5', item: 'adaga_descarte', tx: 47, ty: 8, label: 'Adaga de Descarte' },
        { type: 'enemy', id: 'cb_d1', kind: 'demonio_umido', tx: 56, ty: 10, dormant: true },
        { type: 'enemy', id: 'cb_o1', kind: 'rastejador_osso', tx: 64, ty: 10, dormant: true },
        { type: 'enemy', id: 'cb_dm', kind: 'dama_aranha', tx: 72, ty: 10, dormant: true },
        { type: 'item', id: 'cb_i6', item: 'katares_rayden', tx: 76, ty: 8, label: 'Katares' },
        { type: 'enemy', id: 'cb_t1', kind: 'tecelao_gore', tx: 94, ty: 10, dormant: true },
        { type: 'item', id: 'rubi', item: 'katana_rubi', tx: 101, ty: 10, onPick: 'rubi_pega', label: 'Katana Rubi' },
        { type: 'exit', tx: 111, ty: 9, w: 1, h: 3, to: 'caverna_c', spawn: 'de_b', requires: 'rubi_pega' },
      ],
    };
  })();
  (function () {
    const w = 72, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.caverna_c = {
      id: 'caverna_c', name: 'Câmara do Alfa', scenario: 7, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.7,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_forja: { tx: 68, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'caverna_b', spawn: 'de_c' },
        { type: 'sign', tx: 4, ty: 10, text: 'Ossos empilhados em círculo. No centro da câmara, algo grande dorme.' },
        { type: 'door', id: 'arena_alfa', tx: 12, ty: 10, h: 3, startOpen: true },
        { type: 'zone', id: 'alfa_zone', tx: 14, ty: 9, w: 2, h: 3, event: 'alfa_inicio', once: true },
        { type: 'enemy', id: 'alfa', kind: 'colosso', tx: 52, ty: 10, dormant: true, phase: { at: 0.5, event: 'alfa_fase2' }, onKill: 'alfa_morto', noGold: true },
        { type: 'exit', tx: 71, ty: 9, w: 1, h: 3, to: 'forja', spawn: 'de_caverna', requires: 'alfa_morto' },
      ],
    };
  })();
  (function () {
    const w = 44, h = 12, g = grid(w, h);
    fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, h - 1, 1); fill(g, w - 1, 0, w - 1, h - 1, 1);
    rooms.forja = {
      id: 'forja', name: 'Forja do Deserto', scenario: 7, w, h, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.35, safe: true,
      spawns: { de_caverna: { tx: 2, ty: 10, face: 1 }, de_lab: { tx: 41, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'caverna_c', spawn: 'de_forja' },
        { type: 'exit', tx: 43, ty: 9, w: 1, h: 3, to: 'lab_a', spawn: 'de_forja', requires: 'c07_fim' },
        { type: 'fogueira', id: 'fogueira_forja', tx: 8, ty: 10 },
        { type: 'conversa', id: 'ferreiro', npc: 'ferreiro', talk: 'ferreiro', tx: 20, ty: 10 },
        { type: 'water', id: 'cisterna_forja', tx: 28, ty: 10, label: 'Barril de água' },
        { type: 'sign', tx: 34, ty: 10, text: 'Fendas de rocha lisa. A passagem para o norte foi aberta à força, por mãos treinadas.' },
        { type: 'zone', id: 'fim_c07', tx: 40, ty: 9, w: 2, h: 3, event: 'fim_c07', requires: 'saida_norte' },
      ],
    };
  })();

  // ---------- Cenário 08: Laboratório Fozag — Setor de Contenção ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    let w = 84, g = mk(w);
    fill(g, 26, 8, 30, 8, 2);
    rooms.lab_a = {
      id: 'lab_a', name: 'Setor de Contenção', scenario: 8, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.4,
      spawns: { de_forja: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 81, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'forja', spawn: 'de_lab' },
        { type: 'sign', tx: 5, ty: 10, text: 'PORTA DE CONTENÇÃO. Acesso por credencial Fozag. Uma placa de encaixe com o brasão do Artefato.' },
        { type: 'mecanismo', id: 'porta_cont', tx: 9, ty: 10, needsItem: 'artefato_fozag', needsFlag: 'chave_fozag', door: 'porta_cont', adv: 71, doneAdv: 72,
          textMissing: 'A placa de encaixe espera uma credencial Fozag. O Artefato do Campo de Descarte tem o mesmo brasão.',
          textDone: 'O Artefato encaixa. Algo pesado destrava dentro da parede e a Porta de Contenção se abre.' },
        { type: 'door', id: 'porta_cont', tx: 13, ty: 10, h: 3 },
        { type: 'zone', id: 'celas_zone', tx: 17, ty: 9, w: 2, h: 3, event: 'celas', once: true },
        { type: 'sign', tx: 21, ty: 10, text: 'Cela 3. Camas de ferro, tamanho pequeno. Riscos na parede, contando dias.' },
        { type: 'enemy', id: 'la_m1', kind: 'mutante_lab', tx: 24, ty: 10, dormant: true },
        { type: 'item', id: 'exp0', item: 'exp0', doc: true, tx: 28, ty: 8, step: 73, label: 'Ficha: Experimento Nº 0' },
        { type: 'enemy', id: 'la_m2', kind: 'mutante_lab', tx: 38, ty: 10, dormant: true },
        { type: 'item', id: 'ordens_ludo', item: 'ordens_ludo', doc: true, tx: 44, ty: 10, step: 74, label: 'Despacho de Ludo' },
        { type: 'enemy', id: 'la_c1', kind: 'construto_lab', tx: 50, ty: 10, dormant: true },
        { type: 'item', id: 'agnes_lab', item: 'registro_agnes_lab', doc: true, tx: 56, ty: 10, step: 75, label: 'Notas de Agnes' },
        { type: 'enemy', id: 'la_m3', kind: 'mutante_lab', tx: 64, ty: 10, dormant: true },
        { type: 'item', id: 'falhas', item: 'falhas_lab', doc: true, tx: 72, ty: 10, step: 76, label: 'Registro de Tentativas' },
        { type: 'exit', tx: 83, ty: 9, w: 1, h: 3, to: 'lab_b', spawn: 'de_a', requires: 'leu_falhas' },
      ],
    };
    w = 70; g = mk(w); fill(g, 24, 8, 28, 8, 2); fill(g, 50, 8, 54, 8, 2);
    rooms.lab_b = {
      id: 'lab_b', name: 'A Cela Aberta', scenario: 8, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.4,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 67, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'lab_a', spawn: 'de_b' },
        { type: 'sign', tx: 5, ty: 10, text: 'CELA 9 — CONTENÇÃO REFORÇADA. O painel central precisa de três fusíveis. Dois estão espalhados pelo corredor, um sobre a passarela.' },
        { type: 'zone', id: 'cela_zone', tx: 9, ty: 9, w: 2, h: 3, event: 'cela_aberta', once: true },
        { type: 'enemy', id: 'coletivo_cela', kind: 'coletivo', tx: 34, ty: 10, dormant: true, onKill: 'coletivo_morto', noGold: false },
        { type: 'material', id: 'fus1', mat: 'fusivel', tx: 14, ty: 10 },
        { type: 'material', id: 'fus2', mat: 'fusivel', tx: 26, ty: 8 },
        { type: 'material', id: 'fus3', mat: 'fusivel', tx: 52, ty: 8 },
        { type: 'enemy', id: 'lb_m1', kind: 'mutante_lab', tx: 44, ty: 10, dormant: true },
        { type: 'enemy', id: 'lb_c1', kind: 'construto_lab', tx: 58, ty: 10, dormant: true },
        { type: 'mecanismo', id: 'painel_cela', tx: 62, ty: 10, needs: 'fusivel', count: 3, doneAdv: 78, doneEvent: 'apagao',
          textMissing: 'O painel da Cela 9 está sem três fusíveis.', textDone: 'Os fusíveis encaixam. O painel acende... e todo o complexo estala. As luzes se apagam.' },
        { type: 'exit', tx: 69, ty: 9, w: 1, h: 3, to: 'lab_c', spawn: 'de_b', requires: 'mec_painel_cela' },
      ],
    };
    w = 80; g = mk(w);
    rooms.lab_c = {
      id: 'lab_c', name: 'Corredor Sem Luz', scenario: 8, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0,
      dark: 0.4, darkFlag: 'blackout', darkOffFlag: 'luz_ok', darkOn: 0.97, darkOff: 0.4,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 77, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'lab_b', spawn: 'de_c' },
        { type: 'zone', id: 'caca_zone', tx: 8, ty: 9, w: 2, h: 3, event: 'caca_escuro', once: true },
        { type: 'enemy', id: 'lc_m1', kind: 'mutante_lab', tx: 30, ty: 10, dormant: true },
        { type: 'enemy', id: 'lc_m2', kind: 'mutante_lab', tx: 44, ty: 10, dormant: true },
        { type: 'enemy', id: 'lc_m3', kind: 'mutante_lab', tx: 58, ty: 10, dormant: true },
        { type: 'material', id: 'fus4', mat: 'fusivel', tx: 36, ty: 10 },
        { type: 'mecanismo', id: 'gerador', tx: 72, ty: 10, needs: 'fusivel', count: 1, doneAdv: 79, doneEvent: 'luz_volta',
          textMissing: 'O gerador do setor está sem um fusível. Em algum ponto do corredor há um caído no chão.', textDone: 'O gerador pega. As luzes voltam, uma a uma.' },
        { type: 'exit', tx: 79, ty: 9, w: 1, h: 3, to: 'lab_d', spawn: 'de_c', requires: 'luz_ok' },
      ],
    };
    w = 104; g = mk(w);
    rooms.lab_d = {
      id: 'lab_d', name: 'Observação e Arquivos', scenario: 8, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.35,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_ruinas: { tx: 101, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'lab_c', spawn: 'de_d' },
        { type: 'exit', tx: 103, ty: 9, w: 1, h: 3, to: 'ruinas_a', spawn: 'de_lab', requires: 'c08_fim' },
        { type: 'fogueira', id: 'fogueira_lab', tx: 6, ty: 10 },
        { type: 'sign', tx: 12, ty: 10, text: 'SALA DE OBSERVAÇÃO. Vidro duplo. Do outro lado, uma câmara de testes e um instrutor Fozag.' },
        { type: 'zone', id: 'mimetismo_zone', tx: 18, ty: 9, w: 2, h: 3, event: 'mimetismo', once: true },
        { type: 'zone', id: 'queimar_zone', tx: 44, ty: 9, w: 2, h: 3, event: 'queimar_inicio', once: true, requires: 'mimetismo_ok' },
        { type: 'item', id: 'rl1', item: 'registro_lab_1', doc: true, tx: 60, ty: 10, label: 'Arquivo Condenado I' },
        { type: 'item', id: 'rl2', item: 'registro_lab_2', doc: true, tx: 72, ty: 10, label: 'Arquivo Condenado II' },
        { type: 'item', id: 'rl3', item: 'registro_lab_3', doc: true, tx: 84, ty: 10, label: 'Arquivo Condenado III' },
        { type: 'zone', id: 'fim_c08_zone', tx: 99, ty: 9, w: 3, h: 3, event: 'fim_c08', once: true, requires: 'queimar_ativo' },
      ],
    };
  })();

  // ---------- Cenário 09: Ruínas do Sul / Ecos Minaga ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    let w = 88, g = mk(w);
    fill(g, 30, 8, 34, 8, 2); fill(g, 58, 7, 62, 7, 2);
    rooms.ruinas_a = {
      id: 'ruinas_a', name: 'Lugar Proibido', scenario: 9, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.2, dark: 0.3,
      spawns: { de_lab: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 85, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'lab_d', spawn: 'de_ruinas' },
        { type: 'zone', id: 'ruinas_zone', tx: 6, ty: 9, w: 2, h: 3, event: 'ruinas_entrada', once: true },
        { type: 'enemy', id: 'ra_r1', kind: 'rastejador', tx: 20, ty: 10, dormant: true },
        { type: 'enemy', id: 'ra_o1', kind: 'rastejador_osso', tx: 34, ty: 10, dormant: true },
        { type: 'sign', tx: 44, ty: 10, event: 'simbolo_dourado', text: '' },
        { type: 'enemy', id: 'ra_d1', kind: 'dama_aranha', tx: 54, ty: 10, dormant: true },
        { type: 'enemy', id: 'ra_r2', kind: 'rastejador', tx: 68, ty: 10, dormant: true },
        { type: 'exit', tx: 87, ty: 9, w: 1, h: 3, to: 'ruinas_b', spawn: 'de_a', requires: 'simbolo_visto' },
      ],
    };
    w = 80; g = mk(w);
    rooms.ruinas_b = {
      id: 'ruinas_b', name: 'A Porta de Sangue', scenario: 9, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.5,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 77, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'ruinas_a', spawn: 'de_b' },
        { type: 'enemy', id: 'rb_o1', kind: 'rastejador_osso', tx: 14, ty: 10, dormant: true },
        { type: 'zone', id: 'porta_zone', tx: 26, ty: 9, w: 3, h: 3, event: 'porta_reage', once: true },
        { type: 'sign', tx: 34, ty: 10, event: 'porta_fechada', text: '' },
        { type: 'enemy', id: 'rb_d1', kind: 'dama_aranha', tx: 44, ty: 10, dormant: true },
        { type: 'sign', tx: 48, ty: 10, event: 'voz_1', text: '' },
        { type: 'sign', tx: 56, ty: 10, event: 'voz_2', text: '' },
        { type: 'enemy', id: 'rb_r1', kind: 'rastejador', tx: 62, ty: 10, dormant: true },
        { type: 'sign', tx: 68, ty: 10, event: 'voz_3', text: '' },
        { type: 'exit', tx: 79, ty: 9, w: 1, h: 3, to: 'ruinas_c', spawn: 'de_b', requires: 'vozes_ouvidas' },
      ],
    };
    w = 64; g = mk(w);
    rooms.ruinas_c = {
      id: 'ruinas_c', name: 'Arena do Guardião', scenario: 9, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.55,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 61, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'ruinas_b', spawn: 'de_c' },
        { type: 'door', id: 'arena_guardiao', tx: 10, ty: 10, h: 3, startOpen: true },
        { type: 'zone', id: 'guardiao_zone', tx: 12, ty: 9, w: 2, h: 3, event: 'guardiao_inicio', once: true },
        { type: 'enemy', id: 'go_o1', kind: 'rastejador_osso', tx: 28, ty: 10, dormant: true },
        { type: 'enemy', id: 'go_o2', kind: 'rastejador_osso', tx: 50, ty: 10, dormant: true },
        { type: 'enemy', id: 'guardiao', kind: 'casca_roxa', tx: 40, ty: 10, dormant: true, onKill: 'guardiao_morto', noGold: false },
        { type: 'exit', tx: 63, ty: 9, w: 1, h: 3, to: 'ruinas_d', spawn: 'de_c', requires: 'guardiao_morto' },
      ],
    };
    w = 72; g = mk(w);
    rooms.ruinas_d = {
      id: 'ruinas_d', name: 'Câmara dos Registros', scenario: 9, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.45,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'ruinas_c', spawn: 'de_d' },
        { type: 'fogueira', id: 'fogueira_ruinas', tx: 6, ty: 10 },
        { type: 'item', id: 'tessy', item: 'tessy_nome', doc: true, tx: 18, ty: 10, step: 87, label: 'Registro de Entrada' },
        { type: 'item', id: 'rasgado', item: 'documento_rasgado', doc: true, tx: 34, ty: 10, step: 88, label: 'Metade de um Registro' },
        { type: 'material', id: 'simbolo_final', mat: 'simbolo_final', tx: 54, ty: 10, onPick: 'simbolo_pego' },
        { type: 'exit', tx: 71, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_ruinas', requires: 'simbolo_pego' },
      ],
    };
    w = 32; g = mk(w);
    rooms.campo_oculto = {
      id: 'campo_oculto', name: 'Sob o Campo', scenario: 9, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.5,
      spawns: { de_campo: { tx: 2, ty: 10, face: 1 }, de_desf: { tx: 29, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'campo', spawn: 'de_oculto' },
        { type: 'exit', tx: 31, ty: 9, w: 1, h: 3, to: 'desf_a', spawn: 'de_oculto', requires: 'c09_fim' },
        { type: 'zone', id: 'oculto_zone', tx: 8, ty: 9, w: 2, h: 3, event: 'campo_oculto', once: true },
        { type: 'item', id: 'inscricao', item: 'inscricao_campo', doc: true, tx: 20, ty: 10, label: 'Inscrição Sob o Campo' },
        { type: 'zone', id: 'fim_c09_zone', tx: 28, ty: 9, w: 2, h: 3, event: 'fim_c09', once: true },
      ],
    };
  })();

  // ---------- Cenário 10: Desfiladeiro Rubro (Zero, 9 anos) ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    const ini = (id, tx, lag, flag) => ({ type: 'iniciado', id, tx, ty: 10, lag, flag });
    let w = 92, g = mk(w);
    rooms.desf_a = {
      id: 'desf_a', name: 'Desfiladeiro Rubro', scenario: 10, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.4, dark: 0.2,
      spawns: { de_oculto: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 89, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'campo_oculto', spawn: 'de_desf' },
        { type: 'zone', id: 'desf_zone', tx: 5, ty: 9, w: 2, h: 3, event: 'desf_entrada', once: true },
        { type: 'enemy', id: 'dp_l', kind: 'lobo_demonio', tx: 20, ty: 10, dormant: true, onKill: 'presa_morta' },
        { type: 'enemy', id: 'dp_c', kind: 'chorador', tx: 32, ty: 10, dormant: true, onKill: 'presa_morta' },
        { type: 'enemy', id: 'dp_k', kind: 'carniceiro', tx: 44, ty: 10, dormant: true, onKill: 'presa_morta' },
        { type: 'zone', id: 'emboscada_zone', tx: 62, ty: 9, w: 2, h: 3, event: 'emboscada_desf', once: true, requires: 'presa_facil' },
        { type: 'exit', tx: 91, ty: 9, w: 1, h: 3, to: 'desf_b', spawn: 'de_a', requires: 'emboscada_vencida' },
      ],
    };
    w = 70; g = mk(w);
    rooms.desf_b = {
      id: 'desf_b', name: 'Posto dos Iniciados', scenario: 10, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.3, dark: 0.2,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 67, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'desf_a', spawn: 'de_b' },
        { type: 'fogueira', id: 'fogueira_desf', tx: 6, ty: 10 },
        { type: 'sign', tx: 11, ty: 10, text: 'Marcas de treino: alvos de palha, lanças cravadas. Aqui os iniciados aprendem a matar o que o clã manda matar.' },
        ini('ini_1', 26, 30), ini('ini_2', 29, 52), ini('ini_3', 32, 74),
        { type: 'conversa', id: 'oficial_desf', npc: 'oficial', talk: 'oficial_desf', tx: 40, ty: 10 },
        { type: 'exit', tx: 69, ty: 9, w: 1, h: 3, to: 'desf_c', spawn: 'de_b', requires: 'grupo_formado' },
      ],
    };
    w = 112; g = mk(w);
    rooms.desf_c = {
      id: 'desf_c', name: 'Travessia do Desfiladeiro', scenario: 10, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.6, dark: 0.3,
      spawns: { de_b: { tx: 3, ty: 10, face: 1 }, de_d: { tx: 109, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'desf_b', spawn: 'de_c' },
        { type: 'zone', id: 'tat_zone', tx: 4, ty: 9, w: 2, h: 3, event: 'tatica_inicio', once: true },
        ini('ini_1', 1, 30, 'grupo_formado'), ini('ini_2', 1, 52, 'grupo_formado'), ini('ini_3', 1, 74, 'grupo_formado'),
        { type: 'zone', id: 'tat_w1', tx: 28, ty: 9, w: 2, h: 3, event: 'onda_1', once: true },
        { type: 'zone', id: 'tat_w2', tx: 58, ty: 9, w: 2, h: 3, event: 'onda_2', once: true },
        { type: 'zone', id: 'tat_w3', tx: 86, ty: 9, w: 2, h: 3, event: 'onda_3', once: true },
        { type: 'zone', id: 'tat_fim', tx: 106, ty: 9, w: 2, h: 3, event: 'tatica_fim' },
        { type: 'exit', tx: 111, ty: 9, w: 1, h: 3, to: 'desf_d', spawn: 'de_c', requires: 'travessia_ok' },
      ],
    };
    w = 90; g = mk(w);
    rooms.desf_d = {
      id: 'desf_d', name: 'Acampamento Rubro', scenario: 10, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.3, dark: 0.25,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_fort: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'desf_c', spawn: 'de_d' },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'fort_a', spawn: 'de_desf', requires: 'c10_fim' },
        { type: 'fogueira', id: 'fogueira_desf2', tx: 6, ty: 10 },
        ini('ini_1', 8, 30, 'grupo_formado'), ini('ini_2', 8, 52, 'grupo_formado'), ini('ini_3', 8, 74, 'grupo_formado'),
        { type: 'item', id: 'aprovacao', item: 'aprovacao_zero', doc: true, tx: 18, ty: 10, step: 96, label: 'Relatório de Aprovação' },
        { type: 'item', id: 'transfer', item: 'transferencia_blade', doc: true, tx: 30, ty: 10, step: 97, label: 'Ordem de Transferência' },
        { type: 'conversa', id: 'blade_desf', npc: 'blade_jovem', talk: 'blade_desf', tx: 46, ty: 10, face: -1 },
        { type: 'conversa', id: 'oficial_portao', npc: 'oficial', talk: 'oficial_portao', tx: 64, ty: 10 },
        { type: 'zone', id: 'fim_c10_zone', tx: 86, ty: 9, w: 2, h: 3, event: 'fim_c10', once: true, requires: 'acesso_fortaleza' },
      ],
    };
  })();

  // ---------- Cenário 11: Fortaleza das Sombras Esquecidas — Exterior ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    let w = 96, g = mk(w);
    rooms.fort_a = {
      id: 'fort_a', name: 'Pátio da Fortaleza', scenario: 11, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.2, dark: 0.3,
      spawns: { de_desf: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 93, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'desf_d', spawn: 'de_fort' },
        { type: 'zone', id: 'fort_zone', tx: 5, ty: 9, w: 2, h: 3, event: 'fort_entrada', once: true },
        { type: 'fogueira', id: 'fogueira_fort', tx: 10, ty: 10 },
        { type: 'conversa', id: 'sold_f1', npc: 'soldado', talk: 'fort_soldado', tx: 18, ty: 10 },
        { type: 'conversa', id: 'sold_f2', npc: 'oficial', talk: 'fort_oficial', tx: 26, ty: 10, face: 1 },
        { type: 'zone', id: 'blade_zone', tx: 36, ty: 9, w: 2, h: 3, event: 'campo_blade', once: true },
        { type: 'conversa', id: 'blade_fort', npc: 'blade_jovem', talk: 'blade_fort', tx: 44, ty: 10 },
        { type: 'conversa', id: 'sold_f3', npc: 'soldado', talk: 'fort_soldado', tx: 40, ty: 10, face: 1 },
        { type: 'conversa', id: 'sold_f4', npc: 'soldado', talk: 'fort_soldado', tx: 48, ty: 10, face: -1 },
        { type: 'item', id: 'herdeiro', item: 'herdeiro_blade', doc: true, tx: 60, ty: 10, step: 103, label: 'Livro de Linhagem' },
        { type: 'item', id: 'exp_c11', item: 'experimento_ciclo9', doc: true, tx: 76, ty: 10, step: 104, label: 'Relatório de Ciclo 9' },
        { type: 'exit', tx: 95, ty: 9, w: 1, h: 3, to: 'fort_b', spawn: 'de_a', requires: 'leu_exp_c11' },
      ],
    };
    w = 70; g = mk(w);
    rooms.fort_b = {
      id: 'fort_b', name: 'Campo de Provas', scenario: 11, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.2, dark: 0.25,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 67, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'fort_a', spawn: 'de_b' },
        { type: 'sign', tx: 8, ty: 10, text: 'CAMPO DE PROVAS. Exercício de combate: três adversários, um por vez. Os iniciados mais velhos não pegam leve.' },
        { type: 'door', id: 'arena_prova', tx: 14, ty: 10, h: 3, startOpen: true },
        { type: 'zone', id: 'prova_zone', tx: 18, ty: 9, w: 2, h: 3, event: 'prova_inicio', once: true },
        { type: 'exit', tx: 69, ty: 9, w: 1, h: 3, to: 'fort_c', spawn: 'de_b', requires: 'prova_vencida' },
      ],
    };
    w = 84; g = mk(w);
    rooms.fort_c = {
      id: 'fort_c', name: 'Corredor do Comando', scenario: 11, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.4,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 81, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'fort_b', spawn: 'de_c' },
        { type: 'sign', tx: 14, ty: 10, event: 'sala_ludo', text: '' },
        { type: 'door', id: 'arena_comando', tx: 26, ty: 10, h: 3, startOpen: true },
        { type: 'zone', id: 'cmd_zone', tx: 28, ty: 9, w: 2, h: 3, event: 'comandante_inicio', once: true },
        { type: 'enemy', id: 'comandante', kind: 'comandante_fozag', tx: 58, ty: 10, dormant: true, onKill: 'comandante_morto', noGold: false },
        { type: 'item', id: 'arm_guarda', item: 'espada_guarda', tx: 70, ty: 10, label: 'Espada da Guarda Fozag' },
        { type: 'exit', tx: 83, ty: 9, w: 1, h: 3, to: 'fort_d', spawn: 'de_c', requires: 'comandante_morto' },
      ],
    };
    w = 76; g = mk(w);
    rooms.fort_d = {
      id: 'fort_d', name: 'Ala dos Registros', scenario: 11, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.45,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_sub: { tx: 73, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'fort_c', spawn: 'de_d' },
        { type: 'fogueira', id: 'fogueira_fort2', tx: 6, ty: 10 },
        { type: 'item', id: 'agnes_nasc', item: 'registro_agnes_nasc', doc: true, tx: 24, ty: 10, step: 109, label: 'Registro de Agnes' },
        { type: 'door', id: 'porta_subsolo', tx: 50, ty: 10, h: 3 },
        { type: 'sign', tx: 46, ty: 10, event: 'subsolo_porta', text: '' },
        { type: 'zone', id: 'fim_c11_zone', tx: 62, ty: 9, w: 2, h: 3, event: 'fim_c11', once: true, requires: 'subsolo_aberto' },
        { type: 'exit', tx: 75, ty: 9, w: 1, h: 3, to: 'sub_a', spawn: 'de_fort', requires: 'subsolo_aberto' },
      ],
    };
  })();

  // ---------- Cenário 12: Fortaleza Fozag — Subsolo ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    let w = 88, g = mk(w);
    rooms.sub_a = {
      id: 'sub_a', name: 'O Berço', scenario: 12, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.55,
      spawns: { de_fort: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 85, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'fort_d', spawn: 'de_sub' },
        { type: 'zone', id: 'berco_zone', tx: 6, ty: 9, w: 2, h: 3, event: 'berco_entrada', once: true },
        { type: 'fogueira', id: 'fogueira_sub', tx: 11, ty: 10 },
        { type: 'enemy', id: 'sa_m1', kind: 'mutante_lab', tx: 30, ty: 10, dormant: true },
        { type: 'sign', tx: 24, ty: 10, event: 'incubadora_1', text: '' },
        { type: 'sign', tx: 46, ty: 10, event: 'incubadora_2', text: '' },
        { type: 'enemy', id: 'sa_c1', kind: 'construto_lab', tx: 56, ty: 10, dormant: true },
        { type: 'enemy', id: 'sa_m2', kind: 'mutante_lab', tx: 70, ty: 10, dormant: true },
        { type: 'exit', tx: 87, ty: 9, w: 1, h: 3, to: 'sub_b', spawn: 'de_a', requires: 'viu_incubadora' },
      ],
    };
    w = 96; g = mk(w);
    rooms.sub_b = {
      id: 'sub_b', name: 'Arquivo do Projeto', scenario: 12, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.5,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 93, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'sub_a', spawn: 'de_b' },
        { type: 'item', id: 'proj_mim', item: 'projeto_mimetismo', doc: true, tx: 18, ty: 10, step: 113, label: 'Projeto Mimetismo' },
        { type: 'enemy', id: 'sb_c1', kind: 'construto_lab', tx: 32, ty: 10, dormant: true },
        { type: 'item', id: 'sangue_min', item: 'sangue_minaga', doc: true, tx: 42, ty: 10, step: 114, label: 'Anexo Biológico' },
        { type: 'enemy', id: 'sb_m1', kind: 'mutante_lab', tx: 56, ty: 10, dormant: true },
        { type: 'enemy', id: 'sb_m2', kind: 'mutante_lab', tx: 64, ty: 10, dormant: true },
        { type: 'item', id: 'tessy_projeto', item: 'tessy_projeto', doc: true, tx: 74, ty: 10, step: 115, label: 'Ficha de Material' },
        { type: 'item', id: 'arm_sombra', item: 'adaga_sombra', tx: 86, ty: 10, label: 'Adaga Fozag' },
        { type: 'exit', tx: 95, ty: 9, w: 1, h: 3, to: 'sub_c', spawn: 'de_b', requires: 'leu_tessy_projeto' },
      ],
    };
    w = 100; g = mk(w);
    rooms.sub_c = {
      id: 'sub_c', name: 'Corredor de Emergência', scenario: 12, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.5,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 97, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'sub_b', spawn: 'de_c' },
        { type: 'zone', id: 'apague_zone', tx: 8, ty: 9, w: 2, h: 3, event: 'apague_inicio', once: true },
        { type: 'zone', id: 'alarme_zone', tx: 40, ty: 9, w: 2, h: 3, event: 'contencao_falha', once: true, requires: 'apague_vencido' },
        { type: 'zone', id: 'fuga_zone', tx: 96, ty: 9, w: 2, h: 3, event: 'fuga_ok', once: true, requires: 'contencao_falhou' },
        { type: 'exit', tx: 99, ty: 9, w: 1, h: 3, to: 'sub_d', spawn: 'de_c', requires: 'fuga_ok' },
      ],
    };
    w = 112; g = mk(w);
    rooms.sub_d = {
      id: 'sub_d', name: 'Avaliação Final', scenario: 12, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.35,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_prov: { tx: 109, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'sub_c', spawn: 'de_d' },
        { type: 'exit', tx: 111, ty: 9, w: 1, h: 3, to: 'prov_a', spawn: 'de_sub', requires: 'c12_fim' },
        { type: 'fogueira', id: 'fogueira_av', tx: 6, ty: 10 },
        { type: 'zone', id: 'av_inicio', tx: 10, ty: 9, w: 2, h: 3, event: 'avaliacao_inicio', once: true },
        { type: 'zone', id: 'av_t1', tx: 18, ty: 9, w: 2, h: 3, event: 'prova_combate2', once: true, requires: 'av_ativa' },
        { type: 'zone', id: 'av_t2', tx: 40, ty: 9, w: 2, h: 3, event: 'prova_resistencia', once: true, requires: 'av_t1_ok' },
        { type: 'zone', id: 'av_t2_fim', tx: 62, ty: 9, w: 2, h: 3, event: 'prova_resistencia_fim', requires: 'av_t2_ini' },
        { type: 'sign', tx: 68, ty: 10, text: 'Pista na parede: "Primeiro a alavanca A, depois a C, por último a B."' },
        { type: 'sign', tx: 72, ty: 10, event: 'alavanca_A', text: '' },
        { type: 'sign', tx: 76, ty: 10, event: 'alavanca_B', text: '' },
        { type: 'sign', tx: 80, ty: 10, event: 'alavanca_C', text: '' },
        { type: 'door', id: 'porta_av', tx: 84, ty: 10, h: 3 },
        { type: 'zone', id: 'av_t4', tx: 88, ty: 9, w: 2, h: 3, event: 'prova_sobrevivencia', once: true, requires: 'av_t3_ok' },
        { type: 'zone', id: 'decisao_zone', tx: 106, ty: 9, w: 2, h: 3, event: 'decisao', once: true, requires: 'av_t4_ok' },
      ],
    };
  })();

  // ---------- Cenário 13: Terras de Provação Fozag (Zero, 10 anos) ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    const en = (id, kind, tx, extra) => Object.assign({ type: 'enemy', id, kind, tx, ty: 10, dormant: true }, extra || {});
    let w = 120, g = mk(w);
    rooms.prov_a = {
      id: 'prov_a', name: 'Terras Ressecadas', scenario: 13, w, h: 12, grid: g, theme: 'storm', tileset: 'sand', wind: 1, dark: 0.3, stormRoom: true, stormFlag: 'prov_a_ok', stormMul: 0.9,
      spawns: { de_sub: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 117, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'sub_d', spawn: 'de_prov' },
        { type: 'zone', id: 'prov_zone', tx: 6, ty: 9, w: 2, h: 3, event: 'prov_inicio', once: true },
        en('pa_f1', 'fera_deserto', 28), en('pa_r1', 'rastejador', 44), en('pa_b1', 'besta_voadora', 60),
        en('pa_r2', 'rastejador_osso', 76), en('pa_f2', 'fera_deserto', 92), en('pa_r3', 'rastejador', 104),
        { type: 'zone', id: 'resist_fim', tx: 114, ty: 9, w: 2, h: 3, event: 'resistencia_ok', once: true },
        { type: 'exit', tx: 119, ty: 9, w: 1, h: 3, to: 'prov_b', spawn: 'de_a', requires: 'prov_a_ok' },
      ],
    };
    w = 90; g = mk(w);
    rooms.prov_b = {
      id: 'prov_b', name: 'Território da Fera Marcada', scenario: 13, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.4, dark: 0.25,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'prov_a', spawn: 'de_b' },
        { type: 'sign', tx: 8, ty: 10, text: 'Ordem de caçada: abater a fera marcada com a cicatriz vermelha. Os rastros seguem para o leste.' },
        { type: 'tracks', tx: 22, ty: 10, w: 8 }, { type: 'tracks', tx: 46, ty: 10, w: 8 },
        en('pb_r1', 'rastejador', 34), en('pb_r2', 'rastejador_osso', 56),
        en('marcada', 'fera_marcada', 74, { onKill: 'marcada_morta' }),
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'prov_c', spawn: 'de_b', requires: 'marcada_morta' },
      ],
    };
    w = 100; g = mk(w);

    fill(g, 8, 9, 9, 9, 2); fill(g, 10, 8, 11, 8, 2); fill(g, 12, 7, 13, 7, 2); fill(g, 14, 6, 86, 6, 2);   // escada de 48 px até o nível alto
    fill(g, 88, 7, 89, 7, 2); fill(g, 90, 8, 91, 8, 2); fill(g, 92, 9, 93, 9, 2);
    rooms.prov_c = {
      id: 'prov_c', name: 'Corredor dos Mil Olhos', scenario: 13, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.3, dark: 0.45,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 97, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'prov_b', spawn: 'de_c' },
        { type: 'sign', tx: 4, ty: 10, text: 'Mais de uma dúzia de criaturas dorme no corredor. Lutar contra todas é suicídio. Há outro nível acima.' },
        en('pc_1', 'rastejador', 24), en('pc_2', 'rastejador_osso', 29), en('pc_3', 'bruto_fozag', 34), en('pc_4', 'rastejador', 39),
        en('pc_5', 'fera_deserto', 44), en('pc_6', 'dama_aranha', 49), en('pc_7', 'rastejador_osso', 54), en('pc_8', 'bruto_fozag', 59),
        en('pc_9', 'rastejador', 64), en('pc_10', 'fera_deserto', 69), en('pc_11', 'dama_aranha', 74), en('pc_12', 'rastejador', 79),
        { type: 'zone', id: 'estr_fim', tx: 93, ty: 9, w: 2, h: 3, event: 'estrategia_ok', once: true },
        { type: 'exit', tx: 99, ty: 9, w: 1, h: 3, to: 'prov_d', spawn: 'de_c', requires: 'estrategia_ok' },
      ],
    };
    w = 90; g = mk(w);
    rooms.prov_d = {
      id: 'prov_d', name: 'Praça dos Duelos', scenario: 13, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.2, dark: 0.25,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_e: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'prov_c', spawn: 'de_d' },
        { type: 'fogueira', id: 'fogueira_prov1', tx: 6, ty: 10 },
        { type: 'conversa', id: 'instrutor_prov', npc: 'oficial', talk: 'prov_instrutor', tx: 24, ty: 10 },
        { type: 'sign', tx: 18, ty: 10, text: 'Dois duelos formais. Primeiro a Lâmina: só a Katana Rubi. Depois Mãos Vazias: sem arma alguma.' },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'prov_e', spawn: 'de_d', requires: 'maos_ok' },
      ],
    };
    w = 150; g = mk(w);
    rooms.prov_e = {
      id: 'prov_e', name: 'Sem Descanso', scenario: 13, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.5, dark: 0.35,
      spawns: { de_d: { tx: 2, ty: 10, face: 1 }, de_est: { tx: 147, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'prov_d', spawn: 'de_e' },
        { type: 'zone', id: 'semdesc_zone', tx: 6, ty: 9, w: 2, h: 3, event: 'sem_descanso', once: true },
        en('pe_1', 'rastejador', 20), en('pe_2', 'fera_deserto', 30), en('pe_3', 'soldado_fozag', 42), en('pe_4', 'lamina_fozag', 50),
        en('pe_5', 'rastejador_osso', 62), en('pe_6', 'besta_voadora', 72), en('pe_7', 'escudeiro_fozag', 84), en('pe_8', 'dama_aranha', 94),
        en('pe_9', 'bruto_fozag', 106), en('pe_10', 'fera_deserto', 116), en('pe_11', 'lamina_fozag', 124),
        { type: 'fogueira', id: 'fogueira_prov2', tx: 136, ty: 10 },
        { type: 'exit', tx: 149, ty: 9, w: 1, h: 3, to: 'est_a', spawn: 'de_prov', requires: 'c13_fim' },
        { type: 'zone', id: 'repr_zone', tx: 142, ty: 9, w: 2, h: 3, event: 'representante', once: true, requires: 'semdesc_ok' },
        { type: 'zone', id: 'semdesc_fim', tx: 134, ty: 9, w: 1, h: 3, event: 'sem_descanso_fim', once: true, requires: 'semdesc_ini' },
      ],
    };
  })();

  // ---------- Cenário 14: Estrada de Valfendra ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    const en = (id, kind, tx, extra) => Object.assign({ type: 'enemy', id, kind, tx, ty: 10, dormant: true }, extra || {});
    const npc = (id, n, talk, tx, face) => ({ type: 'conversa', id, npc: n, talk, tx, ty: 10, face: face || -1 });
    let w = 90, g = mk(w);
    rooms.est_a = {
      id: 'est_a', name: 'Fim do Deserto', scenario: 14, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0.3, dark: 0.1,
      spawns: { de_prov: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'prov_e', spawn: 'de_est' },
        { type: 'sign', tx: 5, ty: 10, text: 'A caravana do clã partiu antes do amanhecer. A estrada sai do deserto pelo leste.' },
        en('ea_1', 'rastejador', 30), en('ea_2', 'fera_deserto', 52),
        { type: 'zone', id: 'adeus_zone', tx: 70, ty: 9, w: 2, h: 3, event: 'adeus_deserto', once: true },
        { type: 'sign', tx: 74, ty: 10, text: 'Marco de pedra: aqui termina a terra Fozag. Quatro anos de areia ficam para trás.' },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'est_b', spawn: 'de_a', requires: 'adeus_ok' },
      ],
    };
    w = 96; g = mk(w);
    rooms.est_b = {
      id: 'est_b', name: 'Estrada Verde', scenario: 14, w, h: 12, grid: g, theme: 'verde', tileset: 'grass', wind: 0.1, dark: 0,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 93, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'est_a', spawn: 'de_b' },
        { type: 'zone', id: 'outro_zone', tx: 8, ty: 9, w: 2, h: 3, event: 'outro_mundo', once: true },
        { type: 'sign', tx: 14, ty: 10, text: 'Capim, árvores, um poço aberto, casas de pedra com telhado. Há gente que nunca viu o deserto.' },
        npc('cv_chefe', 'comerciante', 'cv_chefe', 40, -1),
        npc('cv_k1', 'cacadora', 'cv_kael1', 54, -1),
        npc('cv_k2', 'civil', 'cv_kael2', 64, 1),
        npc('cv_k3', 'soldado', 'cv_kael3', 76, -1),
        { type: 'exit', tx: 95, ty: 9, w: 1, h: 3, to: 'est_c', spawn: 'de_b', requires: 'kael_ok' },
      ],
    };
    w = 100; g = mk(w);
    rooms.est_c = {
      id: 'est_c', name: 'Acampamento do Torneio', scenario: 14, w, h: 12, grid: g, theme: 'verde', tileset: 'grass', wind: 0.1, dark: 0.05,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 97, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'est_b', spawn: 'de_c' },
        { type: 'fogueira', id: 'fogueira_est', tx: 8, ty: 10 },
        npc('cv_koani1', 'cacadora', 'cv_koani1', 28, -1),
        npc('cv_koani2', 'soldado', 'cv_koani2', 40, 1),
        npc('cv_apostador', 'comerciante', 'cv_apostador', 60, -1),
        { type: 'sign', id: 'quadro_apostas', tx: 70, ty: 10, event: 'quadro_apostas', text: 'Quadro de apostas.' },
        npc('cv_rumor', 'civil', 'cv_rumor', 78, 1),
        { type: 'exit', tx: 99, ty: 9, w: 1, h: 3, to: 'est_d', spawn: 'de_c', requires: 'apostas_ok' },
      ],
    };
    w = 90; g = mk(w);
    rooms.est_d = {
      id: 'est_d', name: 'Portões da Capital', scenario: 14, w, h: 12, grid: g, theme: 'verde', tileset: 'grass', wind: 0.1, dark: 0,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_val: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'est_c', spawn: 'de_d' },
        { type: 'item', id: 'lista_chegada', item: 'lista_chegada', doc: true, tx: 24, ty: 10, step: 135, label: 'Lista de Chegada' },
        { type: 'conversa', id: 'blade_estrada', npc: 'blade', talk: 'blade_estrada', tx: 50, ty: 10, face: -1 },
        { type: 'conversa', id: 'guarda_capital', npc: 'oficial', talk: 'guarda_capital', tx: 74, ty: 10, face: -1 },
        { type: 'sign', tx: 80, ty: 10, text: 'Valfendra. Distrito do Coliseu. Só com ordem de seleção.' },
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'val_a', spawn: 'de_est', requires: 'c14_fim' },
      ],
    };
  })();

  // ---------- Cenário 15: Valfendra / Distrito do Coliseu ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    const npc = (id, n, talk, tx, face) => ({ type: 'conversa', id, npc: n, talk, tx, ty: 10, face: face || -1 });
    let w = 100, g = mk(w);
    fill(g, 40, 8, 46, 8, 2);
    rooms.val_a = {
      id: 'val_a', name: 'Valfendra: Cidade Grande', scenario: 15, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.05, dark: 0,
      spawns: { de_est: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 97, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'est_d', spawn: 'de_val' },
        { type: 'sign', tx: 6, ty: 10, text: 'Valfendra. Primeira grande cidade de Vanires. Mercado a leste, fonte ao centro, ponte do Coliseu ao fim da avenida.' },
        npc('vl_n1', 'civil', 'vl_povo1', 16, 1), npc('vl_n2', 'comerciante', 'vl_povo2', 30, -1), npc('vl_n3', 'cacadora', 'vl_povo3', 58, 1),
        { type: 'sign', id: 'vl_mercado', tx: 22, ty: 10, event: 'vl_mercado', text: 'Mercado' },
        { type: 'sign', id: 'vl_fonte', tx: 50, ty: 10, event: 'vl_fonte', text: 'Fonte' },
        { type: 'sign', id: 'vl_ponte', tx: 86, ty: 10, event: 'vl_ponte', text: 'Ponte' },
        { type: 'exit', tx: 99, ty: 9, w: 1, h: 3, to: 'val_b', spawn: 'de_a', requires: 'cidade_ok' },
      ],
    };
    w = 80; g = mk(w);
    rooms.val_b = {
      id: 'val_b', name: 'Mesa de Inscrição', scenario: 15, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.1,
      spawns: { de_a: { tx: 2, ty: 10, face: 1 }, de_c: { tx: 77, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'val_a', spawn: 'de_b' },
        npc('vl_escriba', 'civil', 'vl_escriba', 30, -1),
        npc('vl_fila', 'soldado', 'vl_fila', 18, 1),
        npc('vl_juiz', 'oficial', 'vl_juiz', 58, -1),
        { type: 'exit', tx: 79, ty: 9, w: 1, h: 3, to: 'val_c', spawn: 'de_b', requires: 'eliminatoria_ok' },
      ],
    };
    w = 80; g = mk(w);
    rooms.val_c = {
      id: 'val_c', name: 'Pátio dos Aprendizes', scenario: 15, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.05, dark: 0,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 77, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'val_b', spawn: 'de_c' },
        npc('blade_valf', 'blade', 'blade_valf', 20, 1),
        npc('vl_lenda1', 'comerciante', 'vl_lenda1', 40, -1),
        npc('vl_lenda2', 'civil', 'vl_lenda2', 52, 1),
        { type: 'exit', tx: 79, ty: 9, w: 1, h: 3, to: 'val_d', spawn: 'de_c', requires: 'lenda_ok' },
      ],
    };
    w = 90; g = mk(w);
    rooms.val_d = {
      id: 'val_d', name: 'Terraço do Coliseu', scenario: 15, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.15, dark: 0,
      spawns: { de_c: { tx: 2, ty: 10, face: 1 }, de_e: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'val_c', spawn: 'de_d' },
        { type: 'zone', id: 'kael_zone', tx: 44, ty: 9, w: 2, h: 3, event: 'kael_aparece', requires: 'lenda_ok' },
        npc('kael_obs', 'kael', 'kael_obs', 70, -1),
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'val_e', spawn: 'de_d', requires: 'kael_silencio' },
      ],
    };
    w = 90; g = mk(w);
    rooms.val_e = {
      id: 'val_e', name: 'Estalagem da Última Noite', scenario: 15, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.15,
      spawns: { de_d: { tx: 2, ty: 10, face: 1 }, de_col: { tx: 87, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'val_d', spawn: 'de_e' },
        { type: 'cooking', id: 'cozinha_val', tx: 20, ty: 10 },
        { type: 'sign', tx: 30, ty: 10, text: 'Última noite antes do torneio. Arrume a bolsa, coma, descanse na fogueira e salve.' },
        { type: 'fogueira', id: 'fogueira_val', tx: 40, ty: 10 },
        npc('vl_arauto', 'oficial', 'vl_arauto', 76, -1),
        { type: 'exit', tx: 89, ty: 9, w: 1, h: 3, to: 'col_a', spawn: 'de_val', requires: 'c15_fim' },
      ],
    };
  })();

  // ---------- Cenário 16: Coliseu Boamek ----------
  (function () {
    const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
    const npc = (id, n, talk, tx, face) => ({ type: 'conversa', id, npc: n, talk, tx, ty: 10, face: face || -1 });
    let w = 60, g = mk(w);
    rooms.col_a = {
      id: 'col_a', name: 'Portões do Coliseu', scenario: 16, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', wind: 0.05, dark: 0.05,
      spawns: { de_val: { tx: 2, ty: 10, face: 1 }, de_b: { tx: 57, ty: 10, face: -1 } },
      entities: [
        { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'val_e', spawn: 'de_col' },
        { type: 'fogueira', id: 'fogueira_col1', tx: 8, ty: 10 },
        npc('col_c1', 'soldado', 'col_comp1', 20, 1), npc('col_c2', 'cacadora', 'col_comp2', 26, -1),
        { type: 'sign', tx: 33, ty: 10, text: 'Torneio de Valfendra. Seis rodadas. Quem cair, sai. Os portões se abrem agora.' },
        { type: 'zone', id: 'portoes_zone', tx: 44, ty: 9, w: 2, h: 3, event: 'abertura_portoes', once: true },
        { type: 'exit', tx: 59, ty: 9, w: 1, h: 3, to: 'col_b', spawn: 'de_a', requires: 'abertura_ok' },
      ],
    };
    w = 64; g = mk(w);
    rooms.col_b = {
      id: 'col_b', name: 'Arena Boamek', scenario: 16, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0, dark: 0, arena: true,
      spawns: { de_a: { tx: 3, ty: 10, face: 1 }, de_c: { tx: 61, ty: 10, face: -1 } },
      entities: [
        npc('col_juiz', 'oficial', 'col_juiz', 8, 1),
        { type: 'exit', tx: 63, ty: 9, w: 1, h: 3, to: 'col_c', spawn: 'de_b', requires: 'semi_ok' },
      ],
    };
    w = 56; g = mk(w);
    rooms.col_c = {
      id: 'col_c', name: 'Sala de Espera da Final', scenario: 16, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', wind: 0, dark: 0.2,
      spawns: { de_b: { tx: 2, ty: 10, face: 1 }, de_d: { tx: 53, ty: 10, face: -1 } },
      entities: [
        { type: 'fogueira', id: 'fogueira_col2', tx: 14, ty: 10 },
        { type: 'cooking', id: 'cozinha_col', tx: 22, ty: 10 },
        { type: 'sign', tx: 30, ty: 10, text: 'Última pausa antes da final. Descanse na fogueira e salve.' },
        npc('col_arauto', 'oficial', 'col_arauto', 44, -1),
        { type: 'item', id: 'arm_coliseu', item: 'lamina_coliseu', tx: 36, ty: 10, label: 'Lâmina do Coliseu' },
        { type: 'exit', tx: 55, ty: 9, w: 1, h: 3, to: 'col_d', spawn: 'de_c', requires: 'prep_ok' },
      ],
    };
    w = 64; g = mk(w);
    rooms.col_d = {
      id: 'col_d', name: 'Arena da Final', scenario: 16, w, h: 12, grid: g, theme: 'dusk', tileset: 'sand', wind: 0, dark: 0, arena: true,
      spawns: { de_c: { tx: 3, ty: 10, face: 1 } },
      entities: [
        npc('col_juiz_f', 'oficial', 'col_juiz_final', 8, 1),
      ],
    };
  })();


  // ---------- Sustos (zonas únicas): V.scare.run no evento ----------
  if (rooms.cisterna) rooms.cisterna.entities.push({ type: 'zone', id: 'scare_cisterna', tx: 18, ty: 9, w: 2, h: 3, event: 'scare_cisterna', once: true });
  if (rooms.caverna_b) rooms.caverna_b.entities.push({ type: 'zone', id: 'scare_caverna_b', tx: 44, ty: 9, w: 2, h: 3, event: 'scare_caverna_b', once: true });
  if (rooms.lab_c) rooms.lab_c.entities.push({ type: 'zone', id: 'scare_lab_c', tx: 34, ty: 9, w: 2, h: 3, event: 'scare_lab_c', once: true });
  if (rooms.ruinas_b) rooms.ruinas_b.entities.push({ type: 'zone', id: 'scare_ruinas_b', tx: 36, ty: 9, w: 2, h: 3, event: 'scare_ruinas_b', once: true });
  if (rooms.campo_oculto) rooms.campo_oculto.entities.push({ type: 'zone', id: 'scare_campo_oculto', tx: 14, ty: 9, w: 2, h: 3, event: 'scare_campo_oculto', once: true });
  if (rooms.fort_d) rooms.fort_d.entities.push({ type: 'zone', id: 'scare_fort_d', tx: 40, ty: 9, w: 2, h: 3, event: 'scare_fort_d', once: true });
  if (rooms.sub_a) rooms.sub_a.entities.push({ type: 'zone', id: 'scare_sub_a', tx: 32, ty: 9, w: 2, h: 3, event: 'scare_sub_a', once: true });
  if (rooms.sub_c) rooms.sub_c.entities.push({ type: 'zone', id: 'scare_sub_c', tx: 54, ty: 9, w: 2, h: 3, event: 'scare_sub_c', once: true });
  if (rooms.camara_campo) rooms.camara_campo.entities.push({ type: 'zone', id: 'scare_camara_campo', tx: 12, ty: 9, w: 2, h: 3, event: 'scare_camara_campo', once: true });
  if (rooms.galerias) rooms.galerias.entities.push({ type: 'zone', id: 'scare_galerias', tx: 26, ty: 9, w: 2, h: 3, event: 'scare_galerias', once: true });

  for (const k of ['lab_a', 'lab_b', 'lab_d', 'sub_d', 'fort_c']) if (rooms[k]) rooms[k].flicker = 0.35;
  V.ROOMS = rooms;
  V.START_ROOM = 'campo';
  V.gradeSala = grid; V.preenche = fill;      // para os arquivos da expansão (data/expansao_*.js)
})((window.V = window.V || {}));
