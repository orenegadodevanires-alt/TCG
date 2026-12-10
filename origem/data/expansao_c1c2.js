window.V = window.V || {};
// Expansão dos Capítulos I e II (cenários 17 a 27 de docs/CANONE_EXPANSAO.md §7.2; missões N01 a N22, §8.1 e §8.2).
//
// Salas novas ligadas às salas antigas por portas físicas (sem editar data/rooms.js):
//   17 Sucata do Descarte ........ porta lateral do Campo, depois da bolsa        (N01 O, N02)
//   18 A Toca .................... buraco sob as pedras do Campo, depois do lobo   (N03, N04)
//   19 Lago Seco da Garganta ..... passagem na Garganta, durante a caçada         (N05 O, N06)
//   20 Barracão de Troca de Oram . casa da Aldeia ao lado de Oram (troca em carne) (N07 O, N08)
//   21 Casa do Velho Haddad ...... casa da Aldeia                                  (N09, N10)
//   22 Enfermaria do Posto Leste . porta dentro do Posto Fozag do Leste           (N11 O, N12)
//   23 Torre dos Sentinelas ...... torre nas Dunas                                 (N13 O, N14)
//   24 Rota Desviada ............. a saída das Dunas para a Caravana passa por ela (N15 O, N16)
//   25 Casa dos Doentes .......... casa de Nahla, na Aldeia                       (N17 O, N18)
//   26 Acampamento dos Caçadores . fenda na Boca da Caverna                        (N19 O, N20)
//   27 Mina Velha dos Exilados ... porta atrás da Forja                            (N21, N22)
//
// Conteúdo (personagens, itens, documentos, falas, missões e as travas das etapas) em
// data/expansao_c1c2_vida.js. Tudo o que só existe por decisão de produção está marcado [produção]
// (regra 10 do cânone): os nomes das salas novas, as mobílias, os textos de ambiente.
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;

  // ---------- construtores ----------
  // ao ar livre: chão nas linhas 10 e 11 e uma parede em cada ponta (o fim da sala é parede)
  const ext = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  // interior: chão, teto (linhas 0 a 2) e paredes
  const int = (w) => { const g = ext(w); fill(g, 0, 0, w - 1, 2, 1); return g; };
  const saida = (tx, to, spawn, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn }, extra || {});
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, npc, tx, extra) => Object.assign({ type: 'pessoa', id, npc, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const mat = (id, m, tx, extra) => Object.assign({ type: 'material', id, mat: m, tx, ty: 10 }, extra || {});
  const sala = (id, nome, cen, grade, tema, tiles, extra) => Object.assign({ id, name: nome, scenario: cen, w: grade[0].length, h: 12, grid: grade, theme: tema,
    tileset: tema === 'interior' ? 'stone' : 'sand', tiles, wind: tema === 'interior' ? 0.02 : 0.25, dark: tema === 'interior' ? 0.3 : 0.18, spawns: {}, entities: [] }, extra || {});

  // ---------- portas novas nas salas antigas ----------
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns); r.entities.push(...ents); };
  const acha = (id, f) => (R[id] ? R[id].entities.find(f) : null);

  // Campo de Descarte: a sucata (depois da bolsa) e a toca do lobo (depois do Primeiro Sangue)
  add('campo', { de_sucata: { tx: 17, ty: 10, face: 1 }, de_toca: { tx: 91, ty: 10, face: -1 } }, [
    porta('pv_sucata', 17, 'c1_sucata', 'de_campo', 'Sucata do Descarte', { fachada: 'ruina_fragmento_03', alt: 150, se: { passoMin: 3 },
      texto: 'Uma pilha de ferro velho e caixas quebradas. Sem bolsa, Zero não tem onde levar nada.' }),
    { type: 'zone', id: 'c1_aviso_sucata', tx: 15, ty: 8, w: 4, h: 3, event: 'c1_aviso_sucata' },
    porta('pv_toca', 92, 'c1_toca', 'de_campo', 'A Toca', { fachada: 'ruina_torre_01', alt: 260, se: { passoMin: 6 },
      texto: 'Pegadas grandes entram por baixo das pedras. Lá dentro, escuro e cheiro de bicho. Ainda não.' }),
    // N02: quem mexeu na caixa lacrada deixa rastro (botas que voltaram para buscar a peça)
    { type: 'tracks', tx: 18, ty: 10, w: 4, se: { flag: 'sucata_caixa' } },
  ]);
  // Garganta do Sino: o lago seco, durante a caçada com Rayden
  add('garganta', { de_lago: { tx: 66, ty: 10, face: -1 } }, [
    porta('pv_lago', 66, 'c1_lago', 'de_garganta', 'Lago Seco', { fachada: 'ruina_fragmento_03', alt: 140, se: { passoMin: 12 },
      texto: 'Uma fenda entre as rochas desce para um leito seco. Rayden: "Primeiro a presa daqui. Depois eu te mostro o lago."' }),
  ]);
  // Aldeia: o barracão de Oram e a casa de Haddad são as duas casas sem dono que já estavam lá;
  // a casa de Nahla (Casa dos Doentes, C06) fica no vão entre a casa trancada e o celeiro [produção]
  const casaBarracao = acha('aldeia', (e) => e.type === 'casa' && e.tx === 12 && !e.to);
  if (casaBarracao) Object.assign(casaBarracao, { id: 'casa_barracao', to: 'c1_barracao', spawn: 'de_aldeia', label: 'Barracão de Troca de Oram' });
  const casaHaddad = acha('aldeia', (e) => e.type === 'casa' && e.tx === 34 && !e.to);
  if (casaHaddad) Object.assign(casaHaddad, { id: 'casa_haddad', to: 'c1_haddad', spawn: 'de_aldeia', label: 'Casa do Velho Haddad' });
  add('aldeia', { de_barracao: { tx: 12, ty: 10, face: 1 }, de_haddad: { tx: 34, ty: 10, face: 1 }, de_doentes: { tx: 59, ty: 10, face: 1 } }, [
    porta('pv_doentes', 59, 'c2_doentes', 'de_aldeia', 'Casa de Nahla', { fachada: 'casa_madeira_02', alt: 250 }),
  ]);
  // o balcão de troca de Oram mora agora dentro do barracão (veio de data/lojas_mundo.js)
  if (R.aldeia) R.aldeia.entities = R.aldeia.entities.filter((e) => e.id !== 'balcao_oram');
  // Posto Fozag do Leste: a enfermaria
  add('posto_leste', { de_enfermaria: { tx: 40, ty: 10, face: -1 } }, [
    porta('pv_enfermaria', 40, 'c1_enfermaria', 'de_posto', 'Enfermaria do Posto', { fachada: 'fachada_portal_02', alt: 176, se: { flag: 'rayden_ferido' },
      texto: 'Uma porta com o selo vermelho do clã e uma placa: "Enfermaria". Trancada por dentro.' }),
  ]);
  // Dunas: a torre dos sentinelas
  add('dunas_a', { de_torre: { tx: 64, ty: 10, face: -1 } }, [
    porta('pv_torre_sent', 64, 'c2_torre', 'de_dunas', 'Torre dos Sentinelas', { fachada: 'torre_vigia_02', alt: 380 }),
    { type: 'zone', id: 'c2_aviso_torre', tx: 6, ty: 8, w: 3, h: 3, event: 'c2_aviso_torre' },
  ]);
  // Dunas -> Rota Desviada -> Caravana: as estacas mudadas levam ao lugar do ataque
  const daDunas = acha('dunas_c', (e) => e.type === 'exit' && e.to === 'caravana');
  if (daDunas) Object.assign(daDunas, { to: 'c2_rota', spawn: 'de_dunas' });
  const daCaravana = acha('caravana', (e) => e.type === 'exit' && e.to === 'dunas_c');
  if (daCaravana) Object.assign(daCaravana, { to: 'c2_rota', spawn: 'de_caravana' });
  // Boca da Caverna: a fenda do último acampamento; a chegada do atalho da mina
  add('caverna_a', { de_acampamento: { tx: 46, ty: 10, face: 1 }, de_mina: { tx: 84, ty: 10, face: -1 } }, [
    porta('pv_acampamento', 46, 'c2_acampamento', 'de_caverna', 'Fenda com pegadas de bota', { fachada: 'ruina_fragmento_03', alt: 150 }),
  ]);
  // Forja do Deserto: a mina velha, atrás da forja
  add('forja', { de_mina: { tx: 37, ty: 10, face: -1 } }, [
    porta('pv_mina', 37, 'c2_mina', 'de_forja', 'Mina Velha', { fachada: 'mobilia_porta_quebrada_03', alt: 130, se: { passoMin: 70 },
      texto: 'Tábuas pregadas numa boca de mina. Qadir, de longe: "A mina velha? Primeiro a gente acerta o preço do aço."' }),
  ]);

  // ---------- 17. Sucata do Descarte [produção] ----------
  {
    const g = ext(60);
    fill(g, 20, 9, 25, 9, 1); fill(g, 21, 8, 24, 8, 1);          // monte de sucata
    fill(g, 40, 7, 44, 7, 2);                                    // chapa de ferro presa entre dois montes
    const s = R.c1_sucata = sala('c1_sucata', 'Sucata do Descarte', 17, g, 'dusk', 'deserto', { bg: 'deserto_ruinas', audio: 'deserto', noProps: true });
    s.spawns = { de_campo: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      saida(0, 'campo', 'de_sucata'),
      { type: 'sign', tx: 7, ty: 10, text: 'Ferro torto, caixas rachadas, panos queimados. Aqui os Fozag jogam o que não serve mais.' },
      { type: 'deco', id: 'c1_carroca', prop: 'carroca', tx: 13, ty: 10, h: 92, face: -1 },
      movel('mobilia_pilha_09', 17, { h: 52 }), movel('mobilia_caixas_01', 30, { h: 50 }), movel('mobilia_pilha_10', 36, { h: 52 }), movel('mobilia_carrinho_01', 51, { h: 48 }),
      mat('c1_eng1', 'engrenagem_torta', 22, { ty: 8, onPick: 'c1_sucata_peca', label: 'Engrenagem Torta' }),
      mat('c1_eng2', 'engrenagem_torta', 38, { onPick: 'c1_sucata_peca', label: 'Engrenagem Torta' }),
      { type: 'item', id: 'c1_trapo', item: 'trapo', tx: 34, ty: 10, onPick: 'c1_sucata_peca', label: 'Trapo limpo' },
      ponto('c1_carimbo', 30, 'Examinar a caixa', { linhas: ['Uma caixa de madeira com carimbo vermelho: "DEVOLVER PEÇAS AO LABORATÓRIO". Está vazia.', 'Alguém não devolveu.'] }),
      ponto('c1_caixa_presa', 47, 'Soltar a caixa presa', { falas: 'c1_caixa_presa', se: { semFlag: 'sucata_caixa' } }),
      { type: 'sign', tx: 55, ty: 10, text: 'No alto da duna, longe, um vulto parado com uma luneta. Não desce. Só olha.' },
    );
  }

  // ---------- 18. A Toca [produção; retoma "A Toca" do protótipo, sem a chave de bronze: DEC D3] ----------
  {
    const g = int(50);
    fill(g, 0, 3, 8, 3, 1); fill(g, 18, 3, 22, 4, 1); fill(g, 30, 3, 33, 3, 1);   // teto baixo de pedra
    fill(g, 12, 9, 15, 9, 1); fill(g, 26, 9, 27, 9, 1);
    const s = R.c1_toca = sala('c1_toca', 'A Toca', 18, g, 'interior', 'caverna', { bg: 'cavernas_profundas', audio: 'cavernas', torchMode: true, dark: 0.7, noProps: true });
    s.spawns = { de_campo: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      saida(0, 'campo', 'de_toca'),
      { type: 'tracks', tx: 5, ty: 10, w: 6 },
      { type: 'sign', tx: 9, ty: 10, text: 'Pelo cinza preso nas pedras. O cheiro fica mais forte a cada passo. Aqui embaixo não tem sol nenhum.' },
      { type: 'enemy', id: 'c1_lobo_toca', kind: 'lobo_demonio', tx: 31, ty: 10, dormant: true, noGold: true },
      mat('c1_osso1', 'osso_lobo', 38, { label: 'Osso velho de lobo' }), mat('c1_osso2', 'osso_lobo', 42, { label: 'Osso velho de lobo' }), mat('c1_osso3', 'osso_lobo', 46, { label: 'Osso velho de lobo' }),
      { type: 'zone', id: 'c1_toca_fundo', tx: 43, ty: 8, w: 4, h: 3 },
      { type: 'sign', tx: 44, ty: 10, text: 'O fundo da toca. Uma cama de ossos e pelo, ainda morna. Ele dormia aqui.' },
    );
  }

  // ---------- 19. Lago Seco da Garganta [produção; Rayden é do jogo: DEC D8] ----------
  {
    const g = ext(70);
    fill(g, 58, 9, 62, 9, 1); fill(g, 59, 8, 61, 8, 1);
    const s = R.c1_lago = sala('c1_lago', 'Lago Seco da Garganta', 19, g, 'dusk', 'rochas', { tileset: 'stone', bg: 'deserto_variantes', audio: 'deserto', noProps: true, wind: 0.3 });
    s.spawns = { de_garganta: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      saida(0, 'garganta', 'de_lago'),
      { type: 'companion', id: 'rayden_lago', npc: 'rayden', tx: 1, ty: 10, face: 1 },
      { type: 'zone', id: 'c1_lago_entrada', tx: 5, ty: 8, w: 3, h: 3, event: 'c1_lago_entrada', once: true },
      { type: 'sign', tx: 15, ty: 10, text: 'O leito de um lago que secou faz tempo. Rachaduras fundas como cicatriz. Capim seco nas bordas.' },
      // o capim alto: escondido nele, parado ou agachado, a presa não vê Zero
      { type: 'sombra', tx: 18, ty: 7, w: 14, h: 3, capim: true }, { type: 'sombra', tx: 47, ty: 7, w: 4, h: 3, capim: true },
            ponto('c1_leito_1', 12, 'Cavar perto das raízes verdes', { uma: true, falas: 'c1_leito' }),
      ponto('c1_leito_2', 40, 'Cavar perto das raízes verdes', { uma: true, falas: 'c1_leito' }),
      ponto('c1_leito_3', 64, 'Cavar perto das raízes verdes', { uma: true, falas: 'c1_leito' }),
    );
  }

  // ---------- 20. Barracão de Troca de Oram [produção; Oram: DEC "Cenário 03"] ----------
  {
    const s = R.c1_barracao = sala('c1_barracao', 'Barracão de Troca de Oram', 20, int(34), 'interior', 'abrigo', { bg: 'masmorra', audio: 'interiores', safe: true, noProps: true, dark: 0.35 });
    s.spawns = { de_aldeia: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      movel('mobilia_sacos_01', 7, { h: 50 }), movel('mobilia_prateleira_01', 14, { h: 120, sobe: 1 }), movel('mobilia_barris_01', 29, { h: 52 }),
      movel('mobilia_balcao_01', 19, { h: 56 }),
      saida(0, 'aldeia', 'de_barracao'),
      ponto('c1_quadro_trocas', 10, 'Ler o quadro de trocas', { linhas: ['Um quadro de tábua com riscos de carvão. Cada risco é uma troca: uma faca por três carnes, um katar por quatro.', 'No canto, em letra grande: "AQUI NÃO TEM MOEDA. TEM CARNE."'] }),
      { type: 'balcao', id: 'balcao_oram', loja: 'troca_oram', tx: 19, ty: 10, label: 'Balcão de troca (paga-se em carne)' },
      ponto('c1_balanca', 25, 'Examinar a balança', { falas: 'c1_balanca' }),
      ponto('c1_pedra', 25, 'Levantar o prato da balança', { se: { flag: 'c1_balanca_vista', semFlag: 'c1_pedra_achada' }, falas: 'c1_pedra' }),
    );
  }

  // ---------- 21. Casa do Velho Haddad [produção; NPC existente] ----------
  {
    const s = R.c1_haddad = sala('c1_haddad', 'Casa do Velho Haddad', 21, int(36), 'interior', 'abrigo', { bg: 'masmorra', audio: 'interiores', safe: true, noProps: true, dark: 0.35 });
    s.spawns = { de_aldeia: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      movel('mobilia_prateleira_02', 9, { h: 120, sobe: 1 }), movel('mobilia_mesa_01', 16, { h: 46 }), movel('mobilia_cama_03', 24, { h: 46 }), movel('mobilia_cocho_02', 31, { h: 34 }),
      saida(0, 'aldeia', 'de_haddad'),
      pessoa('c1_haddad_casa', 'herbalista', 13, { falas: 'c1_haddad', se: { hora: [21, 6] }, face: 1 }),
      { type: 'item', id: 'c1_caderno', item: 'caderno_haddad', doc: true, tx: 16, ty: 10, label: 'Caderno de ervas', se: { passoMin: 25 } },
      ponto('c1_prateleira_ervas', 9, 'Olhar a prateleira', { linhas: ['Potes de barro com cacto seco, casca de espinho e raiz amarga. Etiquetas na letra torta de Haddad: "febre", "tosse", "veneno de aranha (pouco)".'] }),
      // a horta dos fundos: uma raiz amarga que ainda presta
      ponto('c1_raiz_horta', 31, 'Arrancar raiz amarga', { uma: true, falas: 'c1_raiz' }),
    );
  }

  // ---------- 22. Enfermaria do Posto Leste [produção; ROT 35–36] ----------
  {
    const s = R.c1_enfermaria = sala('c1_enfermaria', 'Enfermaria do Posto Leste', 22, int(42), 'interior', 'fortaleza_casa', { bg: 'masmorra_arcos', audio: 'fortaleza', noProps: true, dark: 0.32 });
    s.spawns = { de_posto: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      movel('mobilia_armario_17', 11, { h: 132 }), movel('mobilia_armario_18', 18, { h: 132 }), movel('mobilia_armario_17', 25, { h: 132 }),
      movel('mobilia_cama_03', 31, { h: 46 }), movel('mobilia_cama_03', 37, { h: 46 }),
      saida(0, 'posto_leste', 'de_enfermaria'),
      pessoa('c1_rayden_enf', 'rayden', 5, { falas: 'c1_rayden_enf', se: { flag: 'rayden_ferido', semFlag: 'punicao' }, face: 1 }),
      ponto('c1_armario_1', 11, 'Abrir o armário', { linhas: ['Lacrado. Um selo de cera vermelha com o símbolo do clã cobre a fechadura.', 'Pela fresta: rolos de pano limpo, frascos. Tudo ali. Nada para ele.'] }),
      ponto('c1_letreiro', 14.5, 'Ler a placa', { linhas: ['Uma placa pregada na parede: "LEITOS RESERVADOS AO PESSOAL DO CLÃ."'] }),
      ponto('c1_armario_2', 18, 'Abrir o armário', { linhas: ['O mesmo selo vermelho. A porta nem mexe.'] }),
      ponto('c1_armario_3', 25, 'Abrir o armário', { linhas: ['Lacrado também. Alguém riscou a madeira com a unha, perto do selo. Muitas vezes.'] }),
      { type: 'item', id: 'c1_livro_leitos', item: 'livro_leitos', doc: true, tx: 34, ty: 10, label: 'Livro de Leitos' },
      pessoa('c1_mestre_enf', 'mestre', 39, { falas: 'c1_mestre_enf', olha: false }),
    );
  }

  // ---------- 23. Torre dos Sentinelas [CONFIRMADO: sentinelas, DOS p.46, p.306–307; sala: produção] ----------
  {
    const g = ext(36); fill(g, 0, 0, 35, 1, 1);      // teto alto: o posto de vigia fica lá em cima
    // degraus de madeira até o posto de vigia lá em cima
    fill(g, 8, 8, 12, 8, 2); fill(g, 11, 6, 16, 6, 2); fill(g, 15, 4, 34, 4, 2);
    const s = R.c2_torre = sala('c2_torre', 'Torre dos Sentinelas', 23, g, 'interior', 'fortaleza', { bg: 'masmorra_arcos', audio: 'fortaleza', noProps: true, dark: 0.3 });
    s.spawns = { de_dunas: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      movel('mobilia_barris_01', 6, { h: 50 }), movel('mobilia_caixa_06', 27, { h: 38 }),
      saida(0, 'dunas_a', 'de_torre'),
      { type: 'sign', tx: 18, ty: 10, text: 'A torre está vazia. Cinza fria num braseiro, um catre desfeito. Quem vigiava foi embora com pressa.' },
      { type: 'item', id: 'c2_racao', item: 'pao', tx: 27, ty: 10, onPick: 'c2_racao_pega', label: 'Caixa de ração' },
      { type: 'zone', id: 'c2_torre_topo', tx: 21, ty: 2, w: 4, h: 2 },
      { type: 'item', id: 'c2_livro_vigia', item: 'livro_vigia', doc: true, tx: 30, ty: 4, label: 'Livro de turnos' },
      ponto('c2_janela_torre', 33, 'Olhar pela janela', { ty: 4, linhas: ['Da janela se vê o deserto inteiro. A pedra onde Zero dormiu ontem. A poça onde bebeu. Tudo.'] }),
    );
  }

  // ---------- 24. Rota Desviada [doc. manifesto_caravana: "Fomos desviados"] ----------
  {
    const g = ext(80);
    fill(g, 22, 9, 26, 9, 1); fill(g, 23, 8, 25, 8, 1); fill(g, 52, 9, 55, 9, 1);
    const s = R.c2_rota = sala('c2_rota', 'Rota Desviada', 24, g, 'dusk', 'deserto', { bg: 'deserto_cactos', audio: 'deserto', noProps: true, wind: 0.45 });
    s.spawns = { de_dunas: { tx: 3, ty: 10, face: 1 }, de_caravana: { tx: 76, ty: 10, face: -1 } };
    s.entities.push(
      saida(0, 'dunas_c', 'de_caravana'),
      { type: 'sign', tx: 6, ty: 10, text: 'Marcas de roda na areia. Fundas, de carroça carregada. Elas não seguem a estrada: viram para as dunas.' },
      { type: 'tracks', tx: 8, ty: 10, w: 6 }, { type: 'tracks', tx: 33, ty: 10, w: 8 }, { type: 'tracks', tx: 64, ty: 10, w: 6 },
      movel('ruina_fragmento_01', 14, { h: 74 }), ponto('c2_estaca_1', 14, 'Examinar a estaca', { linhas: ['Uma estaca de rota, de ferro. A areia em volta foi revirada: arrancaram e fincaram de novo, virada para o lado das dunas.'] }),
      movel('ruina_fragmento_01', 30, { h: 74 }), ponto('c2_estaca_2', 30, 'Examinar a estaca', { linhas: ['Outra estaca. A ponta de baixo ainda tem a terra escura da estrada velha. Não é desta areia.'] }),
      { type: 'enemy', id: 'c2_rota_vespa', kind: 'inseto_deserto', tx: 40, ty: 10, dormant: true, noGold: true },
      movel('ruina_fragmento_01', 46, { h: 74 }), ponto('c2_estaca_3', 46, 'Examinar a estaca', { linhas: ['A corda de marcação foi cortada a faca e amarrada de novo. Nó de soldado.'] }),
      movel('ruina_fragmento_01', 62, { h: 74 }), ponto('c2_estaca_4', 62, 'Examinar a estaca', { linhas: ['A última estaca aponta direto para o ninho. No anel, um selo pequeno, gravado: o símbolo do clã.'] }),
      ponto('c2_estaca_selo', 63, 'Arrancar a estaca marcada', { se: { feito: 'visto_c2_estaca_4' }, uma: true, falas: 'c2_estaca_selo' }),
      { type: 'sign', tx: 72, ty: 10, text: 'Adiante, fumaça fina e carroças viradas. A estrada certa ficava muito longe daqui.' },
      saida(79, 'caravana', 'de_dunas_c', { requires: 'mis_N15' }),
    );
  }

  // ---------- 25. Casa dos Doentes (casa de Nahla) [produção; ROT 51 + NPCs existentes] ----------
  {
    const s = R.c2_doentes = sala('c2_doentes', 'Casa dos Doentes', 25, int(40), 'interior', 'abrigo', { bg: 'masmorra', audio: 'interiores', safe: true, noProps: true, dark: 0.42 });
    s.spawns = { de_aldeia: { tx: 3, ty: 10, face: 1 } };
    const doente = { flag: 'ev_aldeia_doente', semFlag: 'poco_limpo' };
    s.entities.push(
      movel('mobilia_cama_03', 11, { h: 46 }), movel('mobilia_cama_03', 21, { h: 46 }), movel('mobilia_cama_03', 31, { h: 46 }), movel('mobilia_barril_01', 36, { h: 40 }),
      saida(0, 'aldeia', 'de_doentes'),
      { type: 'sign', tx: 6, ty: 10, text: 'Esteiras no chão, panos molhados, uma bacia com água escura. Cheiro de febre.' },
      pessoa('c2_nahla', 'mulher_jarra', 13, { falas: 'c2_nahla', se: doente }),
      pessoa('c2_lia', 'menina', 23, { falas: 'c2_lia', se: doente }),
      pessoa('c2_teodor', 'fazendeiro', 33, { falas: 'c2_teodor', se: doente }),
      pessoa('c2_nahla_bem', 'mulher_jarra', 13, { falas: 'c2_nahla_bem', se: { flag: 'poco_limpo' } }),
    );
  }

  // ---------- 26. Acampamento dos Caçadores Perdidos [ROT 61; sala: produção] ----------
  {
    const g = int(54);
    fill(g, 0, 3, 6, 3, 1); fill(g, 40, 3, 53, 4, 1); fill(g, 20, 9, 22, 9, 1);
    const s = R.c2_acampamento = sala('c2_acampamento', 'Acampamento dos Caçadores Perdidos', 26, g, 'interior', 'caverna', { bg: 'cavernas_profundas', audio: 'cavernas', noProps: true, dark: 0.5 });
    s.spawns = { de_caverna: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      saida(0, 'caverna_a', 'de_acampamento'),
      { type: 'zone', id: 'c2_saida_acamp', tx: 1, ty: 8, w: 4, h: 3, event: 'c2_carga' },
      { type: 'deco', id: 'c2_tenda', prop: 'tenda', tx: 15, ty: 10, h: 96 },
      { type: 'deco', id: 'c2_caldeirao', prop: 'caldeirao', tx: 25, ty: 10, h: 40 },
      { type: 'sign', tx: 9, ty: 10, text: 'Uma tenda rasgada, cinza de fogueira velha. Os caçadores pararam aqui. Não saíram daqui.' },
      ponto('c2_arco', 12, 'Examinar o arco quebrado', { linhas: ['Um arco de caça partido ao meio. A corda ainda está esticada numa das metades. Quebrou na mão de alguém.'] }),
      ponto('c2_bolsa_cacador', 19, 'Examinar a bolsa', { linhas: ['Uma bolsa de couro aberta. Corda, pederneira, um pedaço de pão de três dias. Ninguém larga comida assim.'] }),
      ponto('c2_plaqueta', 29, 'Examinar a plaqueta', { linhas: ['Uma plaqueta de osso numa tira de couro, com três riscos e um nó. A tira está arrebentada.'] }),
      { type: 'item', id: 'c2_carga_1', item: 'carne_assada', tx: 34, ty: 10, onPick: 'c2_carga_pega', label: 'Carga do caçador (carne)' },
      { type: 'item', id: 'c2_carga_2', item: 'peixe_defumado', tx: 36, ty: 10, onPick: 'c2_carga_pega', label: 'Carga do caçador (peixe)' },
      { type: 'enemy', id: 'c2_acamp_rast', kind: 'rastejador', tx: 44, ty: 10, dormant: true, noGold: true },
      { type: 'sign', tx: 49, ty: 10, text: 'Riscos de garra na pedra, indo para o fundo. Para o ninho.' },
    );
  }

  // ---------- 27. Mina Velha dos Exilados [ROT 69 (economia) + produção] ----------
  {
    const g = int(72);
    fill(g, 0, 3, 10, 3, 1); fill(g, 28, 3, 36, 4, 1); fill(g, 56, 3, 71, 3, 1); fill(g, 16, 9, 18, 9, 1); fill(g, 46, 9, 47, 9, 1);
    const s = R.c2_mina = sala('c2_mina', 'Mina Velha dos Exilados', 27, g, 'interior', 'caverna', { bg: 'cavernas_profundas', audio: 'cavernas', dark: 0.45 });
    s.spawns = { de_forja: { tx: 3, ty: 10, face: 1 } };
    s.entities.push(
      saida(0, 'forja', 'de_mina'),
      { type: 'sign', tx: 6, ty: 10, text: 'Escoras de madeira podre, trilhos sem vagonete. Os exilados cavavam aqui antes de o cobre acabar. Não acabou de todo.' },
      movel('mobilia_carrinho_01', 9, { h: 48 }), movel('mobilia_ferramenta_01', 21, { h: 40 }),
      ...[13, 20, 25, 31, 37, 42, 50, 57].map((tx, i) => ponto('c2_veio_' + (i + 1), tx, 'Raspar o veio de cobre', { uma: true, falas: 'c2_veio' })),
      { type: 'sign', tx: 40, ty: 10, text: 'Daqui para o fundo, teia grossa entre as escoras. Algo mora na galeria funda.' },
      { type: 'enemy', id: 'c2_mina_a1', kind: 'aranha_ossos', tx: 48, ty: 10, dormant: true },
      { type: 'enemy', id: 'c2_mina_a2', kind: 'aranha_ossos', tx: 56, ty: 10, dormant: true },
      { type: 'enemy', id: 'c2_mina_a3', kind: 'aranha_ossos', tx: 63, ty: 10, dormant: true },
      // atalho para a Boca da Caverna: só depois de limpar a galeria funda (N22)
      saida(71, 'caverna_a', 'de_mina', { event: 'c2_mina_atalho' }),
    );
  }

  // ---------- céu, conjunto pintado e lista das salas ----------
  const CLIMA_DE = { 17: 1, 18: 1, 19: 2, 20: 3, 21: 3, 22: 4, 23: 5, 24: 5, 25: 6, 26: 7, 27: 7 };
  const NOMES = { 17: 'Sucata do Descarte', 18: 'A Toca', 19: 'Lago Seco da Garganta', 20: 'Barracão de Troca de Oram', 21: 'Casa do Velho Haddad', 22: 'Enfermaria do Posto Leste',
    23: 'Torre dos Sentinelas', 24: 'Rota Desviada', 25: 'Casa dos Doentes', 26: 'Acampamento dos Caçadores Perdidos', 27: 'Mina Velha dos Exilados' };
  for (const n in CLIMA_DE) if (V.CLIMA && !V.CLIMA[n] && V.CLIMA[CLIMA_DE[n]]) V.CLIMA[n] = Object.assign({}, V.CLIMA[CLIMA_DE[n]], { nome: NOMES[n] });
  V.SALAS_C1C2 = Object.keys(R).filter((k) => /^c[12]_/.test(k));
  for (const id of V.SALAS_C1C2) if (R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;
})(window.V);
