/* Guerra do Renegado — dados do jogo de tabuleiro digital (expansão da TCG).
   Fonte: pasta "5. EXPANSÕES E SPIN-OFFS/JOGO DE MESA - GUERRA DO RENEGADO" (Bíblia, Manual, Eventos por Região,
   Guia do Mestre, Livro de Campanha, Classes). O que os documentos não quantificam está marcado "regra do jogo digital". */
(function () {
  'use strict';
  const GR = {};

  // ------------------------------------------------------------------ tabuleiros (hex pointy-top, offset odd-r)
  // Três mapas, um por destino: Vanires → Val'Zaruun → Reino das Trevas. Nomes do cânone (Enciclopédia,
  // Lorebook §8 "Mapas e Locais Importantes", Bíblia da Guerra, bestiário). A arte não tem texto: os nomes são do código.
  // pos = [x, y] em fração da arte (0–1). vazios = mar / céu / abismo: hexágonos sem passagem.
  GR.tabuleiros = {
    vanires: {
      id: 'vanires', nome: 'Reino de Vanires', sub: 'Tabuleiro I', arte: 'assets/guerra/tab-vanires.webp', colunas: 20, linhas: 13, clima: 'brasas',
      regioes: [
        { id: 'valfendra', nome: 'Valfendra', sub: 'Capital · Castelo de Vanires', pos: [0.48, 0.50], cor: '#6b5a2a', principal: true, sagrada: true },
        { id: 'goraka', nome: 'Castelo de Goraka', sub: 'Trono do Sicário', pos: [0.86, 0.12], cor: '#5a1e2a', principal: true, amaldicoada: true },
        { id: 'trevas', nome: 'Campos de Trevas', sub: 'Terras corrompidas', pos: [0.72, 0.18], cor: '#3a1e3a', amaldicoada: true },
        { id: 'onsep', nome: 'Floresta Onsep', sub: 'Portal Antigo · Cavernas Rúnicas', pos: [0.49, 0.12], cor: '#1f3a2a' },
        { id: 'negras', nome: 'Montanhas Negras', sub: 'Território Koani', pos: [0.14, 0.10], cor: '#2a2a30' },
        { id: 'koani', nome: 'Floresta Koani', sub: 'Mata do Clã Koani', pos: [0.28, 0.27], cor: '#1a2e1c' },
        { id: 'fozag', nome: 'Castelo Fozag', sub: 'Penhascos do Oeste', pos: [0.10, 0.42], cor: '#3a1a14', principal: true },
        { id: 'mercado', nome: 'Mercado Negro Koani', sub: 'Vilarejos do rio', pos: [0.27, 0.52], cor: '#3a3020' },
        { id: 'coliseu', nome: 'Coliseu Boamek', sub: 'Torneio das Elites', pos: [0.65, 0.33], cor: '#5c3a1c', principal: true },
        { id: 'torre', nome: 'Torre Esquecida', sub: 'dos Vanberk', pos: [0.92, 0.36], cor: '#5a5a48' },
        { id: 'aurelia', nome: 'Catedral de Aurélia', sub: 'Santuário Vanberk · Planície Divina', pos: [0.80, 0.53], cor: '#7a7048', principal: true, sagrada: true },
        { id: 'aron', nome: 'Montanhas Forjadas', sub: 'Catacumbas do Clã Aron', pos: [0.14, 0.72], cor: '#4a2614', amaldicoada: true },
        { id: 'minaga', nome: 'Ruínas dos Minaga', sub: "Entrada de Val'Zaruun", pos: [0.27, 0.84], cor: '#6a3c18', principal: true, amaldicoada: true },
        { id: 'pradarias', nome: 'Pradarias de Sangue', sub: 'Campo de batalha', pos: [0.53, 0.80], cor: '#4a2020' },
        { id: 'caverna', nome: 'Caverna dos Ossos Eternos', sub: 'Guardada por Boamek', pos: [0.75, 0.76], cor: '#2a2430', amaldicoada: true },
        { id: 'drakar', nome: 'Costa Drakar', sub: 'Litoral Boamek', pos: [0.91, 0.84], cor: '#1e3040' },
        { id: 'valzaruun', nome: "Fenda de Val'Zaruun", sub: 'Só o sangue Minaga abre', pos: [0.36, 0.95], cor: '#3a1030', isolada: true, raio: 1, portal: 'valzaruun' },
      ],
      vazios: [[0.0, 0.30], [0.0, 0.52], [0.0, 0.66], [0.99, 0.58], [0.995, 0.72], [0.99, 0.99], [0.83, 0.995]],
    },
    valzaruun: {
      id: 'valzaruun', nome: "Val'Zaruun", sub: 'Tabuleiro II · O Véu do Julgamento Eterno', arte: 'assets/guerra/tab-valzaruun.webp', colunas: 20, linhas: 13, clima: 'estrelas',
      regioes: [
        { id: 'entrada', nome: 'Entrada Original', sub: 'Portal dos Minaga', pos: [0.50, 0.88], cor: '#6a5a2a', principal: true, sagrada: true },
        { id: 'ruinasvz', nome: "Ruínas de Val'Zaruun", sub: 'Fragmento da Lança', pos: [0.50, 0.50], cor: '#6b5a3a', principal: true },
        { id: 'espelho', nome: 'Espelho Invertido', sub: 'O lago que reflete o céu', pos: [0.25, 0.72], cor: '#1e3a5a', principal: true },
        { id: 'sussurrantes', nome: 'Montanhas Sussurrantes', sub: 'Cemitério dos dragões', pos: [0.22, 0.27], cor: '#4a4038', principal: true },
        { id: 'coracao', nome: 'Coração Celeste', sub: 'Núcleo espiritual', pos: [0.50, 0.14], cor: '#7a7048', principal: true, sagrada: true },
        { id: 'cratera', nome: 'Cratera Final', sub: 'Ninhos de dragão', pos: [0.82, 0.24], cor: '#5a1e10', amaldicoada: true },
        { id: 'vortice', nome: 'Vórtice Sombrio', sub: 'Fenda do caos', pos: [0.78, 0.72], cor: '#3a1a4a', principal: true, amaldicoada: true },
      ],
      vazios: [[0.03, 0.05], [0.33, 0.06], [0.67, 0.06], [0.03, 0.50], [0.97, 0.48], [0.04, 0.97], [0.34, 0.97], [0.64, 0.97], [0.97, 0.97], [0.36, 0.36], [0.64, 0.40]],
    },
    inferno: {
      id: 'inferno', nome: 'Reino das Trevas', sub: 'Tabuleiro III · Onde Nokarion está selado', arte: 'assets/guerra/tab-inferno.webp', colunas: 20, linhas: 13, clima: 'cinzas',
      regioes: [
        { id: 'planicies', nome: 'Planícies Negras', sub: 'Fenda de chegada', pos: [0.50, 0.88], cor: '#2a2020', principal: true },
        { id: 'ecos', nome: 'Estrada dos Ecos', sub: 'Vozes dos condenados', pos: [0.10, 0.52], cor: '#3a3a3a', principal: true },
        { id: 'pantano', nome: 'Pântano dos Mortos', sub: 'Rituais do Necromante', pos: [0.88, 0.62], cor: '#1e3a1e', principal: true, amaldicoada: true },
        { id: 'torren', nome: 'Torre do Necromante', sub: 'Chamas espectrais', pos: [0.19, 0.14], cor: '#4a1010', amaldicoada: true },
        { id: 'eternas', nome: 'Trevas Eternas', sub: 'Fortaleza das correntes', pos: [0.82, 0.16], cor: '#2a1a2a', principal: true, amaldicoada: true },
        { id: 'camposT', nome: 'Campos de Trevas', sub: 'Almas acorrentadas', pos: [0.50, 0.22], cor: '#3a1a1a', amaldicoada: true },
        { id: 'lago', nome: 'Lago de Trevas', sub: 'Trevas líquidas', pos: [0.30, 0.66], cor: '#1a1a30', amaldicoada: true },
        { id: 'abismo', nome: 'Abismo das Almas', sub: 'Descida final', pos: [0.70, 0.44], cor: '#3a0a1a', amaldicoada: true },
        { id: 'selo', nome: 'Selo do Tempo', sub: 'Prisão de Nokarion', pos: [0.50, 0.50], cor: '#6a5a20', principal: true, amaldicoada: true },
      ],
      vazios: [],
    },
  };
  GR.tabuleiroInicial = 'vanires';
  // compatibilidade: código antigo lê GR.regioes / COLUNAS / LINHAS (o motor troca isto ao mudar de tabuleiro)
  GR.regioes = GR.tabuleiros.vanires.regioes;
  GR.COLUNAS = GR.tabuleiros.vanires.colunas; GR.LINHAS = GR.tabuleiros.vanires.linhas;

  // ------------------------------------------------------------------ heróis jogáveis (ficha = carta de personagem)
  // classe: interpretação do Sistema de Classes; lado conforme o Manual (§2 Objetivo do Jogo)
  GR.herois = [
    { id: 'zero', carta: 'zr-001', nome: 'Zero Fozag', classe: 'frenesi', lado: 'fantasma', herdeiro: true },
    { id: 'kael', carta: 'kk-001', nome: 'Kael Koani', classe: 'sicario', lado: 'ambos' },
    { id: 'sariel', carta: 'sk-001', nome: 'Sariel Koani', classe: 'trevoso', lado: 'ambos' },
    { id: 'aryk', carta: 'ao-002', nome: 'Aryk Onsep', classe: 'gatuno', lado: 'ambos' },
    { id: 'blade', carta: 'zb-002', nome: 'Blade Fozag', classe: 'sicario', lado: 'reino' },
    { id: 'liam', carta: 'zl-001', nome: 'Liam Vanires', classe: 'paladino', lado: 'reino' },
    { id: 'john', carta: 'jv-002', nome: 'John Vanberk', classe: 'paladino', lado: 'reino' },
    { id: 'drakar', carta: 'exo-001', nome: 'Drakar Onsep', classe: 'runomante', lado: 'reino' },
    { id: 'gareth', carta: 'ar-001', nome: 'Gareth Aron', classe: 'ferreiro', lado: 'reino' },
    { id: 'lys', carta: 'lo-001', nome: 'Lys Onsep', classe: 'runomante', lado: 'ambos' },
  ];

  GR.classes = {
    gatuno: { nome: 'Gatuno', desc: 'Evasão e movimento rápido: anda 4 hexágonos.', mov: 4 },
    sicario: { nome: 'Sicário', desc: 'Dano crítico: tirar 6 no D6 de ataque causa +3 de dano.' },
    runomante: { nome: 'Runomante', desc: 'Runas e interrupções: ataca a 2 hexágonos e armadilhas custam 1 PE a menos.', alcance: 2 },
    ferreiro: { nome: 'Ferreiro Lendário', desc: 'Equipamentos pesados: cada Item equipado dá +1 a mais.' },
    frenesi: { nome: 'Guerreiro do Frenesi', desc: 'Alto poder e risco: +2 P quando estiver com metade dos PE ou menos.' },
    paladino: { nome: 'Paladino Real', desc: 'Proteção espiritual: aliados adjacentes ganham +1 R.' },
    trevoso: { nome: 'Feiticeiro Trevoso', desc: 'Maldições e trevas: ataca a 2 hexágonos e ganha +1 P em regiões amaldiçoadas.', alcance: 2 },
  };

  // ------------------------------------------------------------------ monstros e bosses (Guia do Mestre §4–5)
  // PE dos monstros não é definido nos documentos: regra do jogo digital (2×R + 3; bosses fixos).
  GR.monstros = {
    sombra: { nome: 'Sombra Aprisionada', P: 2, R: 1, efeito: 'Quem a derrota perde 1 PE.', mov: 3, cor: '#2a2a3a' },
    guardiao: { nome: 'Guardião Rúnico', P: 3, R: 3, efeito: 'Anula habilidades de aura: técnicas não o afetam.', mov: 2, cor: '#2a4a3a' },
    demonio: { nome: "Demônio de Val'Zaruun", P: 4, R: 2, efeito: 'Ataca duas vezes por turno.', mov: 3, cor: '#5a1a3a' },
    besta: { nome: 'Besta Fozag Corrompida', P: 5, R: 4, efeito: 'Ao ser destruída, explode: 2 de dano em quem estiver adjacente.', mov: 2, cor: '#4a2010' },
    servo: { nome: 'Servo do Necromante', P: 3, R: 2, efeito: 'Revive uma vez após ser destruído.', mov: 3, cor: '#2a3a2a' },
    sentinela: { nome: 'Sentinela Onsep', P: 2, R: 5, efeito: 'Bloqueia o movimento na sua região: heróis ali andam só 1 hexágono.', mov: 1, cor: '#1a3a4a' },
    // específicos das missões (interpretação; marcados no relatório)
    ladrao: { nome: 'Ladrão do Contrato', P: 3, R: 2, pe: 12, efeito: 'Foge com o Contrato de Almas rumo ao Castelo de Goraka.', mov: 2, cor: '#3a3a1a' },
    portal: { nome: 'Portal Aberto', P: 0, R: 3, pe: 10, efeito: 'Estrutura: a cada 2 rodadas libera uma criatura.', mov: 0, cor: '#4a1a5a', estrutura: true },
    devoto: { nome: 'Devoto Sagrado', P: 4, R: 4, pe: 14, efeito: 'Surge com escudo (evento da Catedral).', mov: 2, cor: '#6a6040' },
    campeao: { nome: 'Campeão do Coliseu', P: 4, R: 3, pe: 10, efeito: 'Duelo forçado do Coliseu Boamek.', mov: 2, cor: '#6a3a1a' },
    traidor: { nome: 'Traidor da Ordem', P: 5, R: 3, pe: 14, efeito: 'Revelado pelo Mestre (missão secreta).', mov: 3, cor: '#3a1a1a' },
    guarda: { nome: 'Guarda da Ordem', P: 3, R: 3, pe: 9, efeito: 'Guarda real de Valfendra.', mov: 2, cor: '#4a4a5a' },
    // Val'Zaruun e Reino das Trevas (Lorebook — bestiário e criaturas)
    carnical: { nome: 'Carniçal Vazio', P: 3, R: 1, efeito: "Demônio menor de Val'Zaruun: ataca em bando.", mov: 3, cor: '#3a2a3a' },
    espectro: { nome: 'Goraka Specter', P: 3, R: 2, efeito: 'Alma corrompida: movimentação rápida e dano espiritual.', mov: 4, cor: '#2a1a3a' },
    onirico: { nome: 'Guardião Onírico', P: 4, R: 4, efeito: 'Criatura do Necromante: ilusões e terror.', mov: 2, cor: '#3a2a4a' },
  };
  GR.bosses = {
    necromante: { nome: 'Necromante', P: 6, R: 6, pe: 40, efeito: 'Pode reviver qualquer criatura do cemitério 1 vez por turno.', mov: 2, cor: '#1a3a1a' },
    goraka: { nome: 'Sicário Goraka', P: 7, R: 4, pe: 36, efeito: 'Dano contínuo; ignora a resistência de inimigos com aura ativa.', mov: 3, cor: '#5a0a0a' },
    ulgor: { nome: 'Ulgor, o Dragão Espectral', P: 7, R: 5, pe: 38, efeito: "Dragão espectral de Val'Zaruun (bestiário, ameaça A).", mov: 3, cor: '#2a3a5a' },
    abominacao: { nome: 'Abominação das Trevas', P: 8, R: 5, pe: 40, efeito: 'Demônio de elite do Lorde das Trevas: força bruta e trevas ao redor.', mov: 2, cor: '#3a0a0a' },
    mortharyn: { nome: 'Mortharyn (versão de evento)', P: 10, R: 10, pe: 50, efeito: 'Ignora campo, selos e maldições. Cada ataque remove 1 carta do deck adversário.', mov: 2, cor: '#2a0a2a' },
  };

  // ------------------------------------------------------------------ eventos por região (texto canônico + efeito no jogo)
  // ops interpretadas pelo motor. Cada região tem 4 eventos; o Mestre sorteia 1 (D4).
  GR.eventos = {
    goraka: [
      { txt: 'Boss surge em campo com escudo mágico ativo (PE +5).', op: 'escudoInimigo', n: 5, peso: -2 },
      { txt: 'Ativa armadilha que causa 2 de dano direto se não tiver carta de Trevas.', op: 'armadilhaTrevas', n: 2, peso: -1 },
      { txt: "Drop de carta: 'Contrato de Almas Incompleto'.", op: 'reliquia', reliquia: 'contrato_incompleto', peso: 1 },
      { txt: 'Sombras se fecham e bloqueiam ataque no próximo turno.', op: 'semAtaque', peso: -1 },
    ],
    valfendra: [
      { txt: 'Recupera +3 PE por estar em zona sagrada.', op: 'curar', n: 3, peso: 2 },
      { txt: 'Pode trocar uma carta com um NPC do Reino.', op: 'trocarCarta', peso: 1 },
      { txt: "Recebe uma missão especial: 'Escoltar relíquia até Vanberk'.", op: 'missaoEscolta', peso: 1 },
      { txt: 'Guarda Real exige um teste de lealdade (D20). Falha remove carta de clã temporariamente.', op: 'testeLealdade', dado: 20, alvo: 10, peso: -1 },
    ],
    aurelia: [
      { txt: 'Se Aura for Celestial, ganha +2 R por 2 turnos.', op: 'auraCelestial', n: 2, peso: 1 },
      { txt: 'Caso contrário, deve realizar teste de pureza (D10 ≥ 6).', op: 'testePureza', dado: 10, alvo: 6, n: 2, peso: 0 },
      { txt: 'Boss alternativo pode surgir: Devoto Sagrado com escudo.', op: 'surgir', monstro: 'devoto', peso: -2 },
      { txt: 'Pode selar cartas de Trevas em campo por 1 turno.', op: 'selarTrevas', peso: -1 },
    ],
    minaga: [
      { txt: "Ativa portal para Val'Zaruun se houver carta de Zero ou Aura Frenesi.", op: 'portalValzaruun', peso: 0 },
      { txt: 'Todos os personagens do jogador recebem +1 P por 2 turnos.', op: 'buffGrupo', attr: 'P', n: 1, rodadas: 2, peso: 2 },
      { txt: 'Sorteia carta lendária se passar em teste de sangue (D20 ≥ 15).', op: 'testeSangue', dado: 20, alvo: 15, peso: 1 },
      { txt: 'Risco: aura entra em colapso, perde 2 PE se falhar no teste (D10 < 4).', op: 'testeColapso', dado: 10, alvo: 4, n: 2, peso: -1 },
    ],
    fozag: [
      { txt: 'Equipamento do jogador é duplicado por 1 turno (se for da família Fozag).', op: 'duplicaEquip', cla: 'fozag', peso: 1 },
      { txt: 'Ativa memória genética: pode buscar 1 carta de Mimetismo no deck.', op: 'buscarCarta', chave: 'mimet', peso: 1 },
      { txt: 'Dano colateral: ativa armadilha do laboratório se carta de Origem estiver ativa.', op: 'armadilhaOrigem', n: 2, peso: -1 },
      { txt: 'Surge Blade Fozag como aliado temporário (1 turno).', op: 'aliadoTemp', carta: 'zb-002', peso: 2 },
    ],
    coliseu: [
      { txt: 'PvP forçado: mestre escolhe jogador adversário para combate rápido.', op: 'surgir', monstro: 'campeao', peso: -1 },
      { txt: 'Quem vencer recebe +2 PE e 1 carta extra.', op: 'premioDuelo', peso: 1 },
      { txt: 'Pode convocar aliado Elite por 1 turno.', op: 'aliadoElite', peso: 2 },
      { txt: 'Perde 1 PE se fugir do duelo.', op: 'perderPE', n: 1, peso: -1 },
    ],
    caverna: [
      { txt: 'Névoa impede ações mágicas no próximo turno.', op: 'nevoa', peso: -1 },
      { txt: 'Carta de Trevas recebe buff: +2 poder enquanto estiver na caverna.', op: 'buffTrevas', n: 2, peso: 1 },
      { txt: "Chance de encontrar carta rara: 'Sombra Antiga' (D10 ≥ 8).", op: 'testeReliquia', dado: 10, alvo: 8, reliquia: 'sombra_antiga', peso: 1 },
      { txt: 'Testemunha uma alma aprisionada: ganha visão do futuro, puxa 1 carta extra.', op: 'comprar', n: 1, peso: 2 },
    ],
    onsep: [
      { txt: 'Permite mover-se instantaneamente para outra região ao custo de 2 PE.', op: 'teleporte', n: 2, peso: 1 },
      { txt: "Se personagem for Onsep, ativa efeito de 'Camada de Runas' (escudo total por 1 turno).", op: 'camadaRunas', cla: 'onsep', peso: 1 },
      { txt: 'Ao falhar no controle do portal, perde 1 personagem temporariamente.', op: 'perdeTemporario', dado: 20, alvo: 8, peso: -2 },
      { txt: "Recebe uma missão de espionagem: 'Infiltrar-se em região inimiga'.", op: 'missaoEspionagem', peso: 1 },
    ],
    aron: [
      { txt: 'Campo amaldiçoado: cartas de item custam +1 PE enquanto estiver aqui.', op: 'itemCaro', peso: -1 },
      { txt: 'Se personagem for do Clã Aron, dobra o efeito dos equipamentos.', op: 'dobraEquipAron', peso: 1 },
      { txt: "Pode encontrar item sagrado: 'Punhal Sangrento'.", op: 'ganharCarta', carta: 'ar-022', peso: 2 },
      { txt: 'Ativa selo de proteção: impede entrada de oponentes por 1 rodada.', op: 'seloProtecao', peso: 1 },
    ],
  };

  GR.reliquias = {
    contrato_incompleto: { nome: 'Contrato de Almas Incompleto', desc: 'Relíquia do Castelo de Goraka. O portador ganha +1 P.', P: 1 },
    sombra_antiga: { nome: 'Sombra Antiga', desc: 'Carta rara da Caverna dos Ossos Eternos. O portador ganha +1 P e +1 R.', P: 1, R: 1 },
    contrato: { nome: 'Contrato de Almas', desc: 'Artefato capaz de reviver ou aprisionar seres espirituais. Elemento-chave da campanha.' },
    origem: { nome: 'Carta de Origem', desc: 'Zero precisa carregá-la nas Ruínas para o Ritual do Despertar.' },
    escolta: { nome: 'Relíquia do Reino', desc: 'Escoltar até a Catedral de Aurélia (Vanberk).' },
    fragmento: { nome: 'Fragmento de Selamento', desc: 'Relíquia ganha ao vencer o Necromante em menos de 5 rodadas.' },
  };

  // ------------------------------------------------------------------ campanha (Livro de Campanha)
  GR.missoes = [
    { id: 'c01', n: '01', titulo: 'O Contrato de Almas',
      resumo: 'A Ordem dos Sicários sofre um roubo inesperado. O Contrato de Almas foi furtado do templo Onsep. A missão é rastrear o ladrão, atravessar três regiões e impedir que ele o leve até Goraka.',
      objetivo: 'Impedir que o contrato chegue até o Castelo de Goraka.', secundaria: 'Reaver o artefato e entregá-lo a John Vanberk (Catedral de Aurélia).',
      mapa: 'Começa em Valfendra. Passa por Catacumbas Aron, Torre Onsep e termina no Castelo de Goraka.', lado: 'reino', inicio: 'valfendra', limite: 14 },
    { id: 'c02', n: '02', titulo: 'Sombras sobre Valfendra',
      resumo: 'Portais começam a se abrir dentro do reino. Zero reaparece com parte de sua legião. A Ordem precisa reunir os capitães.',
      objetivo: 'Fechar os portais da Floresta Koani, do Coliseu Boamek e do Santuário Vanberk e reunir o grupo em Valfendra para ativar a "Estratégia do Trono".', secundaria: 'Missão secreta: desmascarar o traidor na Ordem.',
      mapa: 'Começa no Castelo Fozag. Envolve Floresta Koani, Coliseu Boamek e Santuário Vanberk.', lado: 'reino', inicio: 'fozag', limite: 18 },
    { id: 'c03', n: '03', titulo: 'O Ritual do Despertar',
      resumo: 'Zero se aproxima das Ruínas do Clã Minaga. Lá, pretende ativar o portal para Val’Zaruun e se fundir com o legado do Frenesi.',
      objetivo: 'Impedir (ou permitir) o Ritual do Despertar.', secundaria: 'Condição: Zero deve sobreviver por 3 turnos dentro da Ruína enquanto carrega a carta de Origem.',
      mapa: 'Ação direta nas Ruínas do Clã Minaga.', escolheLado: true, inicioPorLado: { reino: 'valfendra', fantasma: 'pradarias' }, limite: 12 },
    { id: 'c04', n: '04', titulo: 'O Necromante em Marcha',
      resumo: 'O Necromante marcha com um pequeno exército de espíritos. Sua presença contamina regiões sagradas.',
      objetivo: 'Vencer o Necromante em uma batalha de múltiplas fases.', secundaria: 'Bônus: vencer em menos de 5 rodadas garante a relíquia "Fragmento de Selamento".',
      mapa: 'Início aleatório: Catedral de Aurélia (Torre Vanberk) ou Catacumbas Aron.', lado: 'reino', inicio: 'valfendra', limite: 16 },
    { id: 'c05', n: '05', titulo: 'Guerra Total',
      resumo: 'Após os portais se abrirem, as forças do Clã Fantasma atacam diretamente Valfendra. O reino se divide.',
      objetivo: 'Vencer a guerra dominando 4 das 6 regiões principais do mapa.', secundaria: 'Vitória alternativa: ativar o Selo do Destino com personagem sagrado (herdeiro do Frenesi + carta de Clã ativa por 3 rodadas).',
      mapa: 'Mapa completo. Todos os territórios entram em disputa.', escolheLado: true, inicioPorLado: { reino: 'valfendra', fantasma: 'minaga' }, limite: 20 },
    // Tabuleiro II e III: tipos de missão citados no Lorebook ("Caçar criaturas corrompidas no Abismo de Val'Zaruun",
    // "Selar portais do Lord das Trevas"). Roteiro de jogo = regra do jogo digital; criaturas do bestiário canônico.
    { id: 'c06', n: '06', tabuleiro: 'valzaruun', titulo: "Caçada no Abismo de Val'Zaruun",
      resumo: "O grupo atravessa a Entrada Original dos Minaga. No Véu do Julgamento Eterno, o Vórtice Sombrio despeja criaturas corrompidas e Ulgor, o Dragão Espectral, ronda a Cratera Final.",
      objetivo: 'Destruir o Vórtice Sombrio e derrotar Ulgor, o Dragão Espectral.', secundaria: 'Levar um herói às Ruínas de Val\'Zaruun, onde repousa o Fragmento da Lança.',
      mapa: "Começa na Entrada Original. Envolve as Ruínas, o Espelho Invertido, a Cratera Final e o Vórtice Sombrio.", lado: 'reino', inicio: 'entrada', limite: 16, requer: 'vanires' },
    { id: 'c07', n: '07', tabuleiro: 'inferno', titulo: 'Os Portais do Lorde das Trevas',
      resumo: 'No fundo do Reino das Trevas, Nokarion está preso ao Selo do Tempo. Três portais alimentam o selo com trevas: se ficarem abertos, a prisão cede.',
      objetivo: 'Selar os 3 portais (Torre do Necromante, Trevas Eternas, Pântano dos Mortos) e reunir o grupo no Selo do Tempo.', secundaria: 'Derrotar a Abominação das Trevas que guarda o selo.',
      mapa: 'Começa nas Planícies Negras. Os anéis descem até o Selo do Tempo, no centro do abismo.', lado: 'reino', inicio: 'planicies', limite: 18, requer: 'valzaruun' },
  ];

  GR.estilos = {
    iniciante: { nome: 'Mestre Iniciante', desc: 'Menos criaturas e eventos mais generosos. Para aprender o jogo.', spawnMul: 0.6, eventos: 'melhor', foco: 'perto', forca: { P: -1 } },
    neutro: { nome: 'Narrador Neutro', desc: 'Segue o roteiro da HQ e aplica os eventos sem favorecer lados. (Guia do Mestre)', spawnMul: 1, eventos: 'sorte', foco: 'perto' },
    criativo: { nome: 'Mestre Criativo', desc: 'Cria desvios, ganchos e interferências: escolhe os piores eventos, reforça as tropas e caça o herói mais fraco. (Guia do Mestre)', spawnMul: 1.3, eventos: 'pior', foco: 'fraco', forca: { P: 1 } },
  };

  GR.regrasDigitais = [
    ['Turno', 'Cada herói tem, por turno: movimento (até 3 hexágonos) e 1 ação — atacar, usar 1 carta ou equipar 1 item. O grupo compra 1 carta por turno, e cada herói regenera +1 PE (Manual §5).', 'Manual §5 (adaptado para um grupo de 3 heróis)'],
    ['PE', 'Cada herói tem PE = 10 + 2×R da carta (entre 10 e 20). PE é vida e também paga o custo das cartas (Manual §8: "usados para habilidades pesadas… perde-se PE por dano direto").', 'Manual §4 e §8; fórmula: regra do jogo digital'],
    ['Combate', 'Ataque corpo a corpo (adjacente) ou à distância (2 hexágonos, para Runomante e Feiticeiro Trevoso). Dano = P do atacante + D6 − R do alvo (mínimo 1).', 'Manual §7; fórmula: regra do jogo digital'],
    ['Cartas', 'O grupo usa 1 deck oficial. Técnicas aplicam o efeito do modo Duelo num alvo a até 3 hexágonos (dano em dobro, por causa dos PE maiores). Personagens do deck entram como aliados. Armadilhas ficam posicionadas e disparam sozinhas quando o Mestre ataca.', 'Manual §6; conversão: regra do jogo digital'],
    ['Eventos', 'Ao entrar numa região numerada, o Mestre sorteia 1 dos 4 eventos (D4) e aplica o efeito.', 'Eventos por Região; Guia do Mestre §3'],
    ['EXP', 'Cada inimigo derrotado dá 1 EXP. A cada 5 EXP o herói ganha +2 PE máximo.', 'Sistema de Classes §4'],
    ['Monstros', 'PE dos monstros = 3×R + 5; bosses com PE fixo (Necromante 40, Goraka 36, Mortharyn 50).', 'Guia do Mestre §4–5; PE: regra do jogo digital'],
  ];

  window.GUERRA = GR;
})();
