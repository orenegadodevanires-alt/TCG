/* Guerra do Renegado — dados do jogo de tabuleiro digital (expansão da TCG).
   Fonte: pasta "5. EXPANSÕES E SPIN-OFFS/JOGO DE MESA - GUERRA DO RENEGADO" (Bíblia, Manual, Eventos por Região,
   Guia do Mestre, Livro de Campanha, Classes). O que os documentos não quantificam está marcado "regra do jogo digital". */
(function () {
  'use strict';
  const GR = {};

  // ------------------------------------------------------------------ mapa (hex pointy-top, 15 colunas × 11 linhas)
  GR.COLUNAS = 15; GR.LINHAS = 11;
  GR.regioes = [
    { id: 'goraka', nome: 'Castelo de Goraka', centro: [10, 1], cor: '#5a1e2a', icone: 'castelo', principal: true, amaldicoada: true },
    { id: 'valfendra', nome: 'Valfendra — Castelo de Vanires', centro: [7, 5], cor: '#6b5a2a', icone: 'coroa', principal: true, sagrada: true },
    { id: 'aurelia', nome: 'Catedral de Aurélia', centro: [13, 5], cor: '#7a7048', icone: 'catedral', principal: true, sagrada: true, alias: 'Santuário / Torre Vanberk' },
    { id: 'minaga', nome: 'Ruínas do Clã Minaga', centro: [3, 9], cor: '#6a3c18', icone: 'ruina', principal: true, amaldicoada: true },
    { id: 'fozag', nome: 'Castelo Fozag', centro: [1, 5], cor: '#3a1a14', icone: 'castelo', principal: true },
    { id: 'coliseu', nome: 'Coliseu Boamek', centro: [2, 1], cor: '#5c3a1c', icone: 'coliseu', principal: true },
    { id: 'caverna', nome: 'Caverna dos Ossos Eternos', centro: [13, 1], cor: '#2a2430', icone: 'caverna', amaldicoada: true },
    { id: 'onsep', nome: 'Portal Antigo Onsep', centro: [6, 1], cor: '#1f3a2a', icone: 'portal', alias: 'Torre Onsep' },
    { id: 'aron', nome: 'Catacumbas do Clã Aron', centro: [4, 4], cor: '#4a2614', icone: 'forja', amaldicoada: true },
    { id: 'koani', nome: 'Floresta Koani', centro: [10, 4], cor: '#1a2e1c', icone: 'floresta' },
    { id: 'pradarias', nome: 'Pradarias de Sangue', centro: [9, 8], cor: '#4a2020', icone: 'campo' },
    { id: 'valzaruun', nome: "Val'Zaruun", centro: [7, 10], cor: '#3a1030', icone: 'dragao', isolada: true, raio: 1 },
  ];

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
  };
  GR.bosses = {
    necromante: { nome: 'Necromante', P: 6, R: 6, pe: 40, efeito: 'Pode reviver qualquer criatura do cemitério 1 vez por turno.', mov: 2, cor: '#1a3a1a' },
    goraka: { nome: 'Sicário Goraka', P: 7, R: 4, pe: 36, efeito: 'Dano contínuo; ignora a resistência de inimigos com aura ativa.', mov: 3, cor: '#5a0a0a' },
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
