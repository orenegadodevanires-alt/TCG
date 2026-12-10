window.V = window.V || {};
// Torre de Caça da Guarda (Equipe E, Operação Torre de Caça, 12/11/2026). Lógica em src/torre.js; auditoria e
// decisões em docs/AUDITORIA_TORRE.md.
//
// [produção] O que é: a torre de pedra da Guarda Fozag no Campo de Descarte (o campo onde os Fozag largam o que
// não serve, inclusive criaturas) e, debaixo dela, os níveis de caça que descem para dentro da terra: dunas
// cercadas pelo muro da torre, a Toca, o Oásis Podre, Ruínas Soterradas que correm por baixo do deserto até a
// Provação (onde a Guarda abre o Portão Sul na época da Seleção), a Fenda dos Ventos, o Fosso e o Coração.
// Nada de magia nova: o "teletransporte" do Capitão é o transporte da Guarda (gaiolas de corrente que descem
// pelo poço da torre até a entrada segura de cada nível). No jogo, é instantâneo (fade).
//
// Duas entradas, um sistema só (a geografia exige: Gatuno no Cap. III, perto do Campo; Mercenário no Cap. V,
// na Praça dos Duelos):
//   Portão do Descarte  (Campo de Descarte, tx 70)   abre na etapa 71 (Cap. III). O Capitão fica aqui até a 120.
//   Portão da Provação  (Praça dos Duelos, tx 50)    abre na etapa 121 (Cap. V). O Capitão é transferido para cá
//                                                    com a Seleção (o mesmo NPC; nunca os dois postos ao mesmo tempo).
// Por dentro, tudo se liga a pé: Átrio Norte - Dunas - Toca - Oásis - Ruínas - (Átrio Sul) - Fenda - Fosso - Coração.
// O lado de fora do Átrio Sul fica barrado até o Cap. V (porta visível e explicada, não barreira invisível):
// assim ninguém atravessa a Torre do Cap. III para a Provação e pula a história.
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;
  const T = V.TILE || 48;

  // ---------- regiões (faixas pela curva auditada; docs/AUDITORIA_TORRE.md §3) ----------
  // min = nível exigido pelo transporte do Capitão; faixa = recomendado. A pé, qualquer um entra em qualquer uma.
  V.TORRE_REGIOES = [
    { id: 'tc_r1', n: 1, nome: 'Dunas do Descarte', bioma: 'Deserto cercado pelo muro da torre', min: 6, faixa: [6, 9], mat: 'couro_duna',
      monstros: 'Feras das Dunas, vespas, carniceiros, aranhas peçonhentas; rara: besta alada albina; chefe: a Matriarca' },
    { id: 'tc_r2', n: 2, nome: 'Toca Funda', bioma: 'Cavernas úmidas e escuras', min: 8, faixa: [8, 11], mat: 'seda_toca',
      monstros: 'Aranhas úmidas, morcegos fúngicos, demônios úmidos, tecelãs; chefe: a Tecelã-Mãe' },
    { id: 'tc_r3', n: 3, nome: 'Oásis Podre', bioma: 'Pântano contaminado sob arcos alagados', min: 11, faixa: [11, 14], mat: 'glandula_lodo',
      monstros: 'Moscas e rastejadores do lodo, gestantes, aranhas ácidas; chefe: a Coisa do Oásis' },
    { id: 'tc_r4', n: 4, nome: 'Ruínas Soterradas', bioma: 'Ruínas antigas debaixo da areia', min: 13, faixa: [13, 16], mat: 'lasca_ruina',
      monstros: 'Descarnados, choradores, rastejadores ossudos, ceifadores; rara: gárgula de pedra; chefe: Braços-Aranha Rainha' },
    { id: 'tc_r5', n: 5, nome: 'Fenda dos Ventos', bioma: 'Penhascos abertos ao céu, vento forte', min: 16, faixa: [16, 20], mat: 'pena_vento',
      monstros: 'Bestas aladas, rastejadores, carniceiros, gárgulas; elite: fera dos penhascos; chefe: Gárgula-Matriarca' },
    { id: 'tc_r6', n: 6, nome: 'Fosso Corrompido', bioma: 'Subsolo de descarte, brasa e cinza', min: 19, faixa: [19, 24], mat: 'cinza_fosso',
      monstros: 'Mutantes, rastejadores, gestantes corrompidas, construtos descartados; chefe: Colosso do Fosso' },
    { id: 'tc_r7', n: 7, nome: 'Coração da Torre', bioma: 'Galerias de ossos no fundo da Torre', min: 24, faixa: [24, 30], mat: 'coracao_torre',
      monstros: 'Descarnados, ceifadores, braços-aranha, damas venenosas; rara: besta negra; chefe: o Coletivo Desperto' },
  ];
  // postos do Capitão (as duas entradas)
  V.TORRE_POSTOS = {
    norte: { sala: 'tc_atrio_n', nome: 'Portão do Descarte', de: 71, ate: 120, fora: 'campo', foraSpawn: 'de_torre_caca' },
    sul: { sala: 'tc_atrio_s', nome: 'Portão da Provação', de: 121, ate: 9999, fora: 'prov_d', foraSpawn: 'de_torre_caca' },
  };
  V.TORRE_CENARIO = 65;
  if (V.CENARIOS && !V.CENARIOS.some((c) => c.n === 65)) V.CENARIOS.push({ n: 65, title: 'Torre de Caça da Guarda', passo: 71 });

  // ---------- NPC: o Capitão da Guarda (sprite oficial do comandante; V.SOLDADOS.comandante) ----------
  V.NPCS = V.NPCS || {};
  V.NPCS.capitao_guarda = { spr: 'comandante', name: 'Capitão da Guarda', h: 112, skin: '#9a7a62', hair: '#101010', tunic: '#2a2a30', pants: '#1a1a1e', boots: '#0e0c0a', belt: '#8a7a4a' };

  // ---------- construtores ----------
  const mk = (w, teto) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); if (teto) fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const sala = (id, nome, w, tema, tiles, tileset, extra) => Object.assign({ id, name: nome, scenario: 65, w, h: 12, grid: mk(w, tema === 'interior'), theme: tema, tileset, tiles,
    wind: tema === 'interior' ? 0 : 0.2, dark: tema === 'interior' ? 0.4 : 0.15, spawns: {}, entities: [], torre: true }, extra || {});
  const saida = (tx, to, spawn, label, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn, label }, extra || {});
  const inimigo = (id, kind, tx, extra) => Object.assign({ type: 'enemy', id, kind, tx, ty: 10, noGold: true }, extra || {});
  const placa = (tx, text, extra) => Object.assign({ type: 'sign', tx, ty: 10, text }, extra || {});
  const trompa = () => ({ type: 'tc_trompa', id: 'tc_trompa', tx: 1, ty: 10 });
  // escada de pedra andável (um degrau por coluna; src/world.js faz a rampa)
  const degraus = (g, x0, topo, n, dir) => { for (let i = 0; i < n; i++) { const x = dir > 0 ? x0 + i : x0 - i; fill(g, x, topo + (n - 1 - i), x, 9, 1); } };
  const bloco = (g, x0, x1, topo) => fill(g, x0, topo, x1, 9, 1);
  const plataforma = (g, x0, x1, y) => fill(g, x0, y, x1, y, 2);

  // ============ Átrio Norte (Portão do Descarte) ============
  const an = R.tc_atrio_n = sala('tc_atrio_n', 'Torre de Caça: Portão do Descarte', 42, 'interior', 'fortaleza_casa', 'stone', { bg: 'acampamento_militar', audio: 'fortaleza', dark: 0.2, noProps: true, atrio: 'norte' });
  an.spawns = { start: { tx: 4, ty: 10, face: 1 }, de_campo: { tx: 4, ty: 10, face: 1 }, capitao: { tx: 11, ty: 10, face: -1 }, de_r1: { tx: 37, ty: 10, face: -1 } };
  an.entities.push(
    { type: 'tc_porta', id: 'tc_porta_n_dentro', tx: 1.5, to: 'campo', spawn: 'de_torre_caca', label: 'Sair: Campo de Descarte', interna: true },
    { type: 'conversa', id: 'tc_capitao_n', npc: 'capitao_guarda', talk: 'tc_capitao', tx: 7, ty: 10, face: 1, se: [{ passoMin: 71, passoMax: 120, semFlag: 'tc_viagem_sul' }, { flag: 'tc_viagem_norte' }] },
    placa(15, 'Quadro de caça da Guarda. Áreas de caça por nível: Dunas (6), Toca (8), Oásis (11), Ruínas (13), Fenda (16), Fosso (19), Coração (24). O Capitão leva quem tem o nível. A pé, por sua conta.', { forma: 'quadro' }),
    placa(9, 'O posto do Capitão está vazio. Um bilhete pregado: "Transferido para o Portão da Provação, com a Seleção."', { forma: 'placa_parede', se: { passoMin: 121, semFlag: 'tc_viagem_norte' } }),
    { type: 'fogueira', id: 'tc_fogo_n', tx: 22, ty: 10 },
    { type: 'movel', peca: 'mobilia_cabide_armas_03', tx: 27, ty: 10 },
    saida(41, 'tc_r1', 'de_esq', 'Descer às Dunas do Descarte (a pé)'));

  // ============ Átrio Sul (Portão da Provação) ============
  const as = R.tc_atrio_s = sala('tc_atrio_s', 'Torre de Caça: Portão da Provação', 42, 'interior', 'fortaleza_casa', 'stone', { bg: 'acampamento_militar', audio: 'fortaleza', dark: 0.2, noProps: true, atrio: 'sul' });
  as.spawns = { start: { tx: 4, ty: 10, face: 1 }, de_prova: { tx: 4, ty: 10, face: 1 }, capitao: { tx: 11, ty: 10, face: -1 }, de_r4: { tx: 37, ty: 10, face: -1 } };
  as.entities.push(
    { type: 'tc_porta', id: 'tc_porta_s_dentro', tx: 1.5, to: 'prov_d', spawn: 'de_torre_caca', label: 'Sair: Praça dos Duelos', interna: true, abre: { passoMin: 121 },
      texto: 'O portão de fora está barrado com a tranca da Guarda. Do outro lado fica a Provação, e a Guarda só abre este lado na época da Seleção.' },
    { type: 'conversa', id: 'tc_capitao_s', npc: 'capitao_guarda', talk: 'tc_capitao', tx: 7, ty: 10, face: 1, se: [{ passoMin: 121, semFlag: 'tc_viagem_norte' }, { flag: 'tc_viagem_sul' }] },
    placa(15, 'Quadro de caça da Guarda (Portão Sul). As mesmas áreas do Portão do Descarte. As Ruínas Soterradas começam atrás desta escada.', { forma: 'quadro' }),
    { type: 'fogueira', id: 'tc_fogo_s', tx: 22, ty: 10 },
    saida(41, 'tc_r4', 'de_sul', 'Escada para as Ruínas Soterradas (a pé)'));

  // ============ Regiões ============
  // As criaturas ficam a 20+ tiles da entrada segura (onde o Capitão deixa Zero) e a 12+ das passagens.
  // Raras aparecem só às vezes (src/torre.js sorteia ao entrar). Fogueira na entrada: salva e impede emboscadas
  // do diretor (a Torre controla a própria população).
  const regiao = (id, nome, w, tema, tiles, tileset, extra) => {
    const r = R[id] = sala(id, nome, w, tema, tiles, tileset, extra);
    r.spawns.start = { tx: 4, ty: 10, face: 1 }; r.spawns.seguro = { tx: 5, ty: 10, face: 1 };
    r.entities.push(trompa(), { type: 'fogueira', id: 'fg_' + id, tx: 9, ty: 10 });
    return r;
  };
  const povoa = (r, n, lista) => { lista.forEach(([k, tx], i) => r.entities.push(inimigo('tc' + n + 'e_' + i, 'tc' + n + '_' + k, tx))); };

  // ---- R1 Dunas do Descarte: deserto aberto, cactos e espinhos, poça de água ----
  const r1 = regiao('tc_r1', 'Dunas do Descarte', 124, 'dusk', 'deserto', 'sand', { bg: 'deserto_cactos', audio: 'deserto', wind: 0.35, dark: 0.1 });
  r1.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r1.spawns.de_dir = { tx: 120, ty: 10, face: -1 };
  degraus(r1.grid, 40, 8, 2, 1); bloco(r1.grid, 42, 49, 8); degraus(r1.grid, 52, 8, 2, -1);
  degraus(r1.grid, 76, 7, 3, 1); bloco(r1.grid, 79, 86, 7); degraus(r1.grid, 89, 7, 3, -1); plataforma(r1.grid, 62, 67, 6);
  r1.entities.push(saida(0, 'tc_atrio_n', 'de_r1', 'Subir ao Portão do Descarte'), saida(123, 'tc_r2', 'de_esq', 'Túnel para a Toca Funda'),
    { type: 'water', id: 'tc_r1_poca', tx: 15, ty: 10, label: 'Poça de água da cisterna' },
    { type: 'spikes', tx: 34, ty: 10, w: 1.5 }, { type: 'spikes', tx: 97, ty: 10, w: 2 },
    placa(12, 'Muro alto em volta: as dunas são da Guarda. Ossos de criaturas largadas aqui pelos Fozag, e rastros frescos.'));
  povoa(r1, 1, [['fera', 30], ['vespa', 46], ['carniceiro', 58], ['fera', 70], ['aranha', 83], ['vespa', 92], ['besta', 100], ['elite', 104], ['carniceiro', 66], ['chefe', 110]]);

  // ---- R2 Toca Funda: caverna úmida, escura, estalagmites ----
  const r2 = regiao('tc_r2', 'Toca Funda', 118, 'interior', 'caverna', 'stone', { bg: 'cavernas_profundas', audio: 'cavernas', dark: 0.4 });
  r2.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r2.spawns.de_dir = { tx: 114, ty: 10, face: -1 };
  fill(r2.grid, 30, 3, 36, 4, 1); fill(r2.grid, 70, 3, 80, 5, 1);
  plataforma(r2.grid, 44, 50, 7); plataforma(r2.grid, 54, 60, 5); degraus(r2.grid, 86, 8, 2, 1); bloco(r2.grid, 88, 95, 8); degraus(r2.grid, 98, 8, 2, -1);
  r2.entities.push(saida(0, 'tc_r1', 'de_dir', 'Túnel para as Dunas'), saida(117, 'tc_r3', 'de_esq', 'Escadaria alagada para o Oásis Podre'),
    { type: 'spikes', tx: 40, ty: 10, w: 1.5 }, { type: 'spikes', tx: 66, ty: 10, w: 1.5 },
    placa(13, 'Fios de seda nas paredes, grossos como corda. Alguma coisa grande tece aqui embaixo.'));
  povoa(r2, 2, [['aranha', 30], ['morcego', 42], ['demonio', 52], ['aranha', 62], ['tecela', 74], ['morcego', 84], ['aracnideo', 92], ['elite', 98], ['demonio', 70], ['chefe', 104]]);

  // ---- R3 Oásis Podre: pântano contaminado, poças de lodo venenoso ----
  const r3 = regiao('tc_r3', 'Oásis Podre', 120, 'interior', 'esgoto', 'stone', { bg: 'esgoto_arcos', audio: 'galerias_esgoto', dark: 0.3, nevoa: '60,90,50' });
  r3.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r3.spawns.de_dir = { tx: 116, ty: 10, face: -1 };
  plataforma(r3.grid, 36, 42, 7); plataforma(r3.grid, 64, 72, 7); plataforma(r3.grid, 90, 96, 6);
  r3.entities.push(saida(0, 'tc_r2', 'de_dir', 'Escadaria para a Toca Funda'), saida(119, 'tc_r4', 'de_esq', 'Galeria para as Ruínas Soterradas'),
    { type: 'tc_lodo', tx: 34, w: 10 }, { type: 'tc_lodo', tx: 62, w: 12 }, { type: 'tc_lodo', tx: 88, w: 10 },
    placa(13, 'A água do oásis apodreceu sob os arcos. O lodo verde arde na pele: quem fica parado nele se envenena. As plataformas passam por cima.'));
  povoa(r3, 3, [['mosca', 30], ['rastejador', 46], ['gestante', 56], ['mosca', 68], ['aranha', 78], ['rastejador', 86], ['morcego', 94], ['elite', 100], ['gestante', 74], ['chefe', 106]]);

  // ---- R4 Ruínas Soterradas: ruínas abertas, colunas e degraus; liga ao Átrio Sul ----
  const r4 = regiao('tc_r4', 'Ruínas Soterradas', 132, 'dusk', 'ruinas', 'stone', { bg: 'deserto_ruinas', audio: 'ruinas', wind: 0.15, dark: 0.25 });
  r4.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r4.spawns.de_dir = { tx: 128, ty: 10, face: -1 }; r4.spawns.de_sul = { tx: 17, ty: 10, face: 1 };
  degraus(r4.grid, 44, 7, 3, 1); bloco(r4.grid, 47, 58, 7); degraus(r4.grid, 61, 7, 3, -1); plataforma(r4.grid, 70, 76, 6); plataforma(r4.grid, 96, 104, 7);
  r4.entities.push(saida(0, 'tc_r3', 'de_dir', 'Galeria para o Oásis Podre'), saida(131, 'tc_r5', 'de_esq', 'Subir à Fenda dos Ventos'),
    { type: 'predio', id: 'tc_r4_escada_sul', tx: 17, ty: 10, to: 'tc_atrio_s', spawn: 'de_r4', label: 'Escada do Portão da Provação', fachada: 'fachada_arcada_01', alt: 230 },
    { type: 'zone', id: 'tc_r4_fundo', tx: 118, ty: 7, w: 4, h: 4 },
    placa(122, 'No fundo das ruínas, uma inscrição gasta demais para ler. Pegadas recentes de muitas patas descem por aqui.', { forma: 'inscricao' }),
    placa(12, 'Colunas que não são Fozag, enterradas na areia. A Guarda só anotou: "Ruínas Soterradas. Caça boa. Volte vivo."'));
  povoa(r4, 4, [['descarnado', 32], ['chorador', 42], ['rastejador', 52], ['descarnado', 66], ['ceifador', 78], ['chorador', 88], ['gargula', 98], ['elite', 106], ['rastejador', 84], ['chefe', 114]]);

  // ---- R5 Fenda dos Ventos: penhascos abertos, vento e rajadas, níveis altos ----
  const r5 = regiao('tc_r5', 'Fenda dos Ventos', 128, 'dusk', 'rochas', 'stone', { bg: 'fortaleza_penhascos', audio: 'fortaleza', wind: 0.75, dark: 0.12 });
  r5.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r5.spawns.de_dir = { tx: 124, ty: 10, face: -1 };
  degraus(r5.grid, 34, 6, 4, 1); bloco(r5.grid, 38, 50, 6); degraus(r5.grid, 54, 6, 4, -1); degraus(r5.grid, 74, 7, 3, 1); bloco(r5.grid, 77, 90, 7); degraus(r5.grid, 93, 7, 3, -1);
  plataforma(r5.grid, 60, 66, 5); plataforma(r5.grid, 100, 106, 6);
  r5.entities.push(saida(0, 'tc_r4', 'de_dir', 'Descer às Ruínas Soterradas'), saida(127, 'tc_r6', 'de_esq', 'Ponte de corda para o Fosso'),
    { type: 'tc_rajada', tx: 38, w: 13 }, { type: 'tc_rajada', tx: 77, w: 14 },
    placa(13, 'A fenda abre a torre para o céu. No alto dos blocos o vento empurra: segure o chão quando a areia levantar.'));
  povoa(r5, 5, [['besta', 30], ['rastejador', 44], ['carniceiro', 58], ['besta', 70], ['gargula', 82], ['rastejador', 96], ['dama', 102], ['elite', 108], ['carniceiro', 88], ['chefe', 114]]);

  // ---- R6 Fosso Corrompido: subsolo de descarte, brasa, luz fria que falha ----
  const r6 = regiao('tc_r6', 'Fosso Corrompido', 122, 'interior', 'subsolo', 'stone', { bg: 'subsolo', audio: 'laboratorio', dark: 0.36 });
  r6.spawns.de_esq = { tx: 3, ty: 10, face: 1 }; r6.spawns.de_dir = { tx: 118, ty: 10, face: -1 };
  plataforma(r6.grid, 40, 46, 7); bloco(r6.grid, 60, 70, 8); degraus(r6.grid, 58, 8, 2, 1); plataforma(r6.grid, 84, 92, 6);
  r6.entities.push(saida(0, 'tc_r5', 'de_dir', 'Ponte de corda para a Fenda'), saida(121, 'tc_r7', 'de_esq', 'Descer ao Coração da Torre'),
    { type: 'spikes', tx: 52, ty: 10, w: 2 }, { type: 'spikes', tx: 78, ty: 10, w: 2 },
    placa(13, 'Gaiolas abertas, correntes partidas, frascos quebrados com o selo Fozag. O que o laboratório não quis veio parar aqui.'));
  povoa(r6, 6, [['mutante', 30], ['rastejador', 42], ['gestante', 56], ['mutante', 68], ['construto', 80], ['rastejador', 90], ['tecelao', 96], ['elite', 102], ['gestante', 74], ['chefe', 108]]);

  // ---- R7 Coração da Torre: galerias de ossos, quase sem luz ----
  const r7 = regiao('tc_r7', 'Coração da Torre', 120, 'interior', 'masmorra', 'stone', { bg: 'masmorra_arcos', audio: 'interiores', dark: 0.46 });
  r7.spawns.de_esq = { tx: 3, ty: 10, face: 1 };
  plataforma(r7.grid, 36, 42, 7); plataforma(r7.grid, 48, 54, 5); bloco(r7.grid, 70, 80, 8); degraus(r7.grid, 68, 8, 2, 1); degraus(r7.grid, 82, 8, 2, -1);
  r7.entities.push(saida(0, 'tc_r6', 'de_dir', 'Subir ao Fosso Corrompido'),
    { type: 'spikes', tx: 60, ty: 10, w: 2 },
    placa(13, 'O fundo da Torre. Ossos empilhados até o teto e um som baixo, como respiração, vindo da última galeria.'));
  povoa(r7, 7, [['descarnado', 30], ['ceifador', 44], ['aranha', 56], ['descarnado', 66], ['dama', 76], ['ceifador', 86], ['besta', 94], ['elite', 100], ['aranha', 72], ['chefe', 108]]);

  V.TORRE_SALAS = ['tc_atrio_n', 'tc_atrio_s', 'tc_r1', 'tc_r2', 'tc_r3', 'tc_r4', 'tc_r5', 'tc_r6', 'tc_r7'];
  for (const id of V.TORRE_SALAS) if (R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;

  // ---------- portões nas salas antigas ----------
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns); for (const e of ents) if (!r.entities.some((x) => x.id === e.id)) r.entities.push(e); };
  add('campo', { de_torre_caca: { tx: 70, ty: 10, face: -1 } }, [
    { type: 'tc_porta', id: 'tc_porta_campo', tx: 71, to: 'tc_atrio_n', spawn: 'de_campo', label: 'Torre de Caça da Guarda', fachada: 'n_quartel_torre', alt: 300, abre: { passoMin: 71 },
      texto: 'A Torre de Caça da Guarda Fozag. Portão trancado: a Guarda só abre aos caçadores a partir dos oito anos.' },
  ]);
  add('prov_d', { de_torre_caca: { tx: 50, ty: 10, face: 1 } }, [
    { type: 'tc_porta', id: 'tc_porta_prova', tx: 50, to: 'tc_atrio_s', spawn: 'de_prova', label: 'Torre de Caça: Portão da Provação', fachada: 'n_fortim', alt: 260, abre: { passoMin: 121 },
      texto: 'Um portão da Guarda, fechado por dentro.' },
  ]);

  // ---------- contratos de caça (sistema de src/missoes.js; dados aqui, entregues ao Capitão) ----------
  // Recompensas modestas: XP de ~10–15% do nível da faixa e pouco ouro (a Torre não paga ouro por abate).
  V.MISSOES = V.MISSOES || {};
  const ent = (id) => ({ id: 'entrega', tipo: 'entregar', alvo: 'tc_entrega_' + id, texto: 'Entregar ao Capitão da Guarda' });
  const tipos = (n, cats) => cats.map((c) => 'tc' + n + '_' + c);
  Object.assign(V.MISSOES, {
    TC1: { id: 'TC1', titulo: 'Licença de Caça', torre: true, sala: 'tc_atrio_n', entre: [71, 9999], abre: { nivelMin: 6 },
      desc: 'O Capitão da Guarda quer ver Zero caçar antes de confiar nele. Derrubar seis criaturas nas Dunas do Descarte.',
      objetivos: [{ id: 'cacar', tipo: 'matou', alvo: tipos(1, ['fera', 'vespa', 'carniceiro', 'aranha', 'besta', 'elite', 'chefe']), n: 6, texto: 'Derrubar 6 criaturas das Dunas' }],
      recompensa: [{ xp: 150, porque: 'Licença de Caça' }, { ouro: 20 }] },
    TC2: { id: 'TC2', titulo: 'Corda para a Gaiola', torre: true, sala: 'tc_atrio_n', entre: [71, 9999], abre: { nivelMin: 8 },
      desc: 'As gaiolas da Guarda descem por cordas. A melhor corda é a seda da Toca Funda. Trazer cinco fios.',
      objetivos: [{ id: 'seda', tipo: 'coleta', texto: 'Juntar 5 Sedas da Toca', se: { mat: { seda_toca: 5 } } }, ent('TC2')],
      tira: { seda_toca: 5 }, recompensa: [{ xp: 300, porque: 'Corda para a Gaiola' }, { ouro: 35 }] },
    TC3: { id: 'TC3', titulo: 'A Matriarca das Dunas', torre: true, sala: 'tc_atrio_n', entre: [71, 9999], abre: { missao: 'TC1' },
      desc: 'Uma fera grande demais manda nas Dunas. Ela come o que a Guarda larga para os caçadores novos.',
      objetivos: [{ id: 'matriarca', tipo: 'matou', alvo: 'tc1_chefe', texto: 'Derrubar a Matriarca das Dunas' }],
      recompensa: [{ xp: 400, porque: 'A Matriarca das Dunas' }, { ouro: 45 }, { da: 'eq_mascara_areia' }] },
    TC4: { id: 'TC4', titulo: 'O Oásis Podre', torre: true, sala: 'tc_atrio_n', entre: [71, 9999], abre: { nivelMin: 11 },
      desc: 'O veneno do Oásis Podre serve aos curandeiros da Guarda. Limpar o lodo e trazer quatro glândulas.',
      objetivos: [{ id: 'cacar', tipo: 'matou', alvo: tipos(3, ['mosca', 'rastejador', 'gestante', 'aranha', 'morcego', 'elite', 'chefe']), n: 8, texto: 'Derrubar 8 criaturas do Oásis' },
        { id: 'glandula', tipo: 'coleta', texto: 'Juntar 4 Glândulas do Lodo', se: { mat: { glandula_lodo: 4 } } }, ent('TC4')],
      tira: { glandula_lodo: 4 }, recompensa: [{ xp: 900, porque: 'O Oásis Podre' }, { ouro: 55 }] },
    TC5: { id: 'TC5', titulo: 'Investigar as Ruínas Soterradas', torre: true, sala: 'tc_atrio_s', entre: [71, 9999], abre: { nivelMin: 13 },
      desc: 'A Guarda não sabe até onde vão as Ruínas Soterradas. Chegar ao fundo delas e derrubar o ceifador que ronda lá.',
      objetivos: [{ id: 'fundo', tipo: 'zona', alvo: 'tc_r4_fundo', texto: 'Chegar ao fundo das Ruínas' }, { id: 'elite', tipo: 'matou', alvo: 'tc4_elite', texto: 'Derrubar o Ceifador de Garras (elite)' }],
      recompensa: [{ xp: 1200, porque: 'Investigar as Ruínas' }, { ouro: 60 }] },
    TC6: { id: 'TC6', titulo: 'Penas do Vento', torre: true, sala: 'tc_atrio_s', entre: [71, 9999], abre: { nivelMin: 16 },
      desc: 'As penas das gárgulas da Fenda viram ponta de flecha para a Guarda. Trazer seis.',
      objetivos: [{ id: 'penas', tipo: 'coleta', texto: 'Juntar 6 Penas de Gárgula', se: { mat: { pena_vento: 6 } } }, ent('TC6')],
      tira: { pena_vento: 6 }, recompensa: [{ xp: 1800, porque: 'Penas do Vento' }, { ouro: 70 }] },
    TC7: { id: 'TC7', titulo: 'Os Caminhos da Torre', torre: true, sala: 'tc_atrio_n', entre: [71, 9999], abre: { nivelMin: 6 },
      desc: 'O Capitão quer saber se os caminhos de dentro ainda passam. Chegar a pé, pelas passagens, a cada nível da Torre.',
      objetivos: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ id: 'pe' + n, tipo: 'pe', texto: 'Chegar a pé: ' + V.TORRE_REGIOES[n - 1].nome, se: { flag: 'tc_pe_r' + n } })),
      recompensa: [{ xp: 700, porque: 'Os Caminhos da Torre' }, { ouro: 50 }] },
    TC8: { id: 'TC8', titulo: 'O Colosso do Fosso', torre: true, sala: 'tc_atrio_s', entre: [71, 9999], abre: { nivelMin: 19 },
      desc: 'No Fosso Corrompido anda um colosso que já matou três caçadores da Guarda.',
      objetivos: [{ id: 'colosso', tipo: 'matou', alvo: 'tc6_chefe', texto: 'Derrubar o Colosso do Fosso' }],
      recompensa: [{ xp: 3500, porque: 'O Colosso do Fosso' }, { ouro: 110 }, { da: 'eq_manto_brasa' }] },
  });
  V.TORRE_CONTRATOS = ['TC1', 'TC2', 'TC3', 'TC4', 'TC5', 'TC6', 'TC7', 'TC8'];

  // ---------- troféus de região (materiais; definidos aqui para viajarem junto com a Torre) ----------
  // Materiais (não ocupam a bolsa; contados em S.mats). Só servem aos contratos da Guarda (src/torre.js): a
  // Guarda paga por eles em ouro e XP, uma vez por contrato. Valor de venda baixo de propósito (sem inflação).
  Object.assign(V.MATS, {
    couro_duna: { name: 'Couro de Duna' },
    seda_toca: { name: 'Seda da Toca' },
    glandula_lodo: { name: 'Glândula do Lodo' },
    lasca_ruina: { name: 'Lasca de Ruína' },
    pena_vento: { name: 'Pena de Gárgula' },
    cinza_fosso: { name: 'Cinza do Fosso' },
    coracao_torre: { name: 'Fragmento do Coração' },
  });
  Object.assign(V.ITEMS, {
    couro_duna: { name: 'Couro de Duna', type: 'material', mat: true, valor: 3, desc: 'Couro grosso das feras das Dunas do Descarte. A Guarda paga por ele.' },
    seda_toca: { name: 'Seda da Toca', type: 'material', mat: true, valor: 4, desc: 'Fio das tecelãs da Toca Funda. A Guarda faz cordas com ele.' },
    glandula_lodo: { name: 'Glândula do Lodo', type: 'material', mat: true, valor: 6, desc: 'Bolsa de veneno das criaturas do Oásis Podre.' },
    lasca_ruina: { name: 'Lasca de Ruína', type: 'material', mat: true, valor: 7, desc: 'Pedra lavrada que as criaturas das Ruínas Soterradas carregam grudada no corpo.' },
    pena_vento: { name: 'Pena de Gárgula', type: 'material', mat: true, valor: 9, desc: 'Pena dura como lâmina, das gárgulas da Fenda dos Ventos.' },
    cinza_fosso: { name: 'Cinza do Fosso', type: 'material', mat: true, valor: 11, desc: 'Cinza quente do Fosso Corrompido. Não esfria na mão.' },
    coracao_torre: { name: 'Fragmento do Coração', type: 'material', mat: true, valor: 15, desc: 'Pedaço escuro tirado do fundo da Torre. Pulsa devagar.' },
  });

  // ---------- drops por região e categoria (src/torre.js; chance × sorte do jogador) ----------
  // mat: material da região (conta em S.mats); item: cai no chão (comida, peça existente do mesmo nível).
  // Peças de equipamento só em elite e chefe, com chance baixa e do grau da faixa (auditoria §6).
  V.TORRE_DROPS = {
    comum: [['mat', 0.35, 1]], resistente: [['mat', 0.5, 1], ['carne', 0.3]], especial: [['mat', 0.6, 1]],
    raro: [['mat', 1, 2], ['carne', 0.5]], elite: [['mat', 1, 2]], chefe: [['mat', 1, 4], ['carne', 1]],
  };
  V.TORRE_PECAS = {   // [elite, chefe] por região
    1: [['eq_faixas_couro', 0.04], ['eq_botas_couro', 0.12]], 2: [['eq_tunica_couro', 0.04], ['eq_amuleto_areia', 0.12]],
    3: [['eq_capuz_sentinela', 0.03], ['eq_luvas_garra', 0.1]], 4: [['eq_calca_patrulha', 0.03], ['eq_amuleto_selo', 0.1]],
    5: [['eq_anel_safira', 0.03], ['eq_cinto_guarda', 0.1]], 6: [['eq_couraca_fozag', 0.03], ['eq_capuz_vento_rubro', 0.08]],
    7: [['eq_anel_sol', 0.03], ['eq_manto_brasa', 0.08]],
  };

  // drops declarados nas variantes (lidos pela auditoria de itens); quem solta de verdade é src/torre.js (TC.drops)
  for (const k in V.ENEMIES) { const d = V.ENEMIES[k]; if (!d.tcCat) continue; const reg = V.TORRE_REGIOES[d.tcReg - 1]; const t = V.TORRE_DROPS[d.tcCat] || [];
    d.drops = t.map(([o, ch]) => ({ item: o === 'mat' ? reg.mat : o, chance: ch })); }
})(window.V);
