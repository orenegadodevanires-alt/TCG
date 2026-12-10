window.V = window.V || {};
// O DOSSIÊ DAS FENDAS — as 20 operações principais da Ordem dos Sicários (pedido do autor, 13/11;
// docs/PEDIDO_DOSSIE_FENDAS.txt). Zero aos 10 anos, Mercenário, registrado na Ordem. Só a Ordem emite e recebe
// estas missões; o Coliseu só abre depois da OM20.
//   - categoria MAIN_QUEST (principal: true; o marcador amarelo do minimapa vale só para elas);
//   - fonte ORDER_OF_SICARII, idade 10, classe Mercenário, arco DOSSIER_OF_RIFTS, ordemSo (as fichas vão em cada missão);
//   - ids estáveis OM01..OM20 (código ORDER_MAIN_01..20), objetivos com id próprio;
//   - cada missão abre só depois da anterior; entrega e recebimento dentro do Palácio da Ordem (o General responsável,
//     ou o Oficial de Operações da Sala dos Sicários quando o General não está).
// Geografia: só salas que existem (a sala nova é o Núcleo sob os esgotos, OM18). Criaturas: cópias das que existem,
// marcadas com Corrupção Vital (demônios do Lord das Trevas); nada de almas ou correntes carmesim (Necromante).
// Segredos que NÃO saem aqui: Mimetismo Absoluto, Tessy, a origem de Zero, o pacto com Goraka, Caelthas como
// receptáculo, o culto, o Fragmento da Criação, o portal de Val'Zaruun. O Lord das Trevas não é vencido; o selo não é
// resolvido; a contenção final é temporária.
(function (V) {
  'use strict';
  const R = V.ROOMS; if (!R) return;
  const L = (...t) => t, Z = (text) => ({ who: 'Zero', text }), N = (text) => ({ text });
  const QUEM = { ludo: ['ludo_ordem', 'General Ludo Fozag', 'lider_ludo'], drakar: ['drakar_ordem', 'General Drakar Onsep', 'lider_drakar'], rokan: ['rokan_ordem', 'General Rokan Koani', 'lider_rokan'],
    vex: ['vex_ordem', 'General Vex Boamek', 'lider_vex'], john: ['or_john', 'John Vanberk', 'or_john'] };
  const RANK = { D: { ouro: 140, xp: 900 }, C: { ouro: 240, xp: 1600 }, B: { ouro: 400, xp: 2600 }, A: { ouro: 650, xp: 4200 } };
  const ativa = (id) => ({ missao: id, estado: 'ativa' });
  const ponto = (id, tx, label, linhas, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label, linhas }, extra || {});
  const add = (sala, ...ents) => { if (R[sala]) R[sala].entities.push(...ents); else console.warn('Dossiê: sala ausente ' + sala); };

  // ---------- criaturas (cópias das que existem; Corrupção Vital nos demônios do Lord das Trevas) ----------
  const CAT = { comum: [1, 1, 1], resistente: [1.6, 1.05, 1.3], especial: [1.2, 1.1, 1.5], elite: [2.4, 1.3, 3.2], chefe: [4.6, 1.4, 7] };
  const monstro = (id, base, nivel, cat, nome, extra) => {
    const b = V.ENEMIES && V.ENEMIES[base]; if (!b) return;
    const [mh, md, mx] = CAT[cat];
    V.ENEMIES[id] = Object.assign({}, b, { name: nome, level: nivel, hp: Math.round(20 * nivel * mh), xp: Math.round(14 * nivel * mx), attack: Object.assign({}, b.attack, { dmg: Math.round((2.4 * nivel + 2) * md) }),
      respawnH: 9999, chefe: cat === 'chefe', titulo: cat === 'chefe' ? nome : null, unico: false, tcCat: undefined, tcBase: undefined, rotaCat: undefined, gigante: false, dossie: true }, extra || {});
    if (V.SENTIDOS && V.SENTIDOS[base]) V.SENTIDOS[id] = V.SENTIDOS[base];
  };
  monstro('om_cria', 'chorador', 14, 'comum', 'Cria da Fenda', { corrompido: true });
  monstro('om_lobo', 'lobo_demonio', 15, 'comum', 'Lobo Corrompido', { corrompido: true });
  monstro('om_umido', 'demonio_umido', 16, 'resistente', 'Demônio da Água Fria', { corrompido: true });
  monstro('om_rastejador', 'rastejador', 17, 'comum', 'Rastejador Corrompido', { corrompido: true });
  monstro('om_ceifador', 'ceifador', 19, 'especial', 'Ceifador da Fenda', { corrompido: true });
  monstro('om_ceifador_elite', 'ceifador', 22, 'elite', 'Ceifador da Fenda (elite)', { corrompido: true });
  monstro('om_casca', 'casca_roxa', 20, 'chefe', 'Casca que Respira', { corrompido: true });
  monstro('om_guardia', 'gestante', 22, 'chefe', 'Guardiã do Núcleo', { corrompido: true });
  monstro('om_componente', 'construto_lab', 18, 'resistente', 'Componente Corrompido', { corrompido: true, parado: true });
  monstro('om_infiltrado', 'lamina_fozag', 17, 'resistente', 'Infiltrado Mascarado');
  monstro('om_ladrao_runas', 'soldado_fozag', 14, 'resistente', 'Ladrão de Runas');
  monstro('om_ladrao_faca', 'lamina_fozag', 14, 'resistente', 'Ladrão de Runas (faca)');
  monstro('om_sim_escudeiro', 'escudeiro_fozag', 16, 'comum', 'Recruta da Simulação');
  monstro('om_sim_lamina', 'lamina_fozag', 16, 'comum', 'Lâmina da Simulação');

  // ---------- itens e documentos ----------
  Object.assign(V.ITEMS, {
    om_amostra_cinza: { name: 'Cinza que Não Queima', type: 'quest', desc: 'Cinza fria e pesada, recolhida da caravana. Não suja os dedos. Não voa com o vento.' },
    om_amostra_rasgo: { name: 'Amostra do Rasgo', type: 'quest', desc: 'Um fragmento escuro dentro de um frasco lacrado. O vidro fica frio na mão, sempre.' },
    om_pedra_runica: { name: 'Pedra Rúnica de Contenção', type: 'quest', desc: 'Pedra lisa com um traço gravado. Encaixa num pedestal de runas.' },
    om_peca_sino: { name: 'Peça do Mecanismo do Sino', type: 'quest', desc: 'Engrenagem de bronze gasta. Pertence ao mecanismo da Torre do Sino.' },
    om_amostra_agua: { name: 'Água Fria do Poço', type: 'quest', desc: 'Um cantil cheio de água que não esquenta nem ao sol.' },
    om_ferro_ancora: { name: 'Ferro de Âncora', type: 'quest', desc: 'Liga pesada da Fornalha Aron, encomendada pela Ordem para suportes de contenção.' },
    om_ancora: { name: 'Âncora de Contenção', type: 'quest', desc: 'Peça técnica forjada pelos Boamek com o ferro dos Aron e runas dos Onsep. Segura uma estrutura de contenção, por um tempo.' },
    om_cicatriz_1: { name: 'Pedra Marcada (Esgotos)', type: 'quest', desc: 'Pedra com uma mancha escura em espiral, dos Esgotos de Valfendra.' },
    om_cicatriz_2: { name: 'Pedra Marcada (Ruínas do Leste)', type: 'quest', desc: 'Pedra com uma mancha escura em espiral, das Ruínas do Leste.' },
    om_cicatriz_3: { name: 'Pedra Marcada (Fim do Deserto)', type: 'quest', desc: 'Pedra com uma mancha escura em espiral, do Fim do Deserto.' },
    om_amostra_respira: { name: 'Núcleo de Fenda', type: 'quest', desc: 'Um caroço escuro do tamanho de uma noz. Pulsa devagar, como quem respira. Lacrado em três camadas.' },
    om_relatorio_roubado: { name: 'Relatório das Fendas (recuperado)', type: 'quest', desc: 'O relatório que sumiu do Arquivo Koani. Lacre violeta rompido e refeito por mão desconhecida.' },
    om_mandato: { name: 'Mandato do Coliseu', type: 'quest', desc: 'Pergaminho com o selo dos quatro Generais: autoriza o Mercenário Zero, do Clã Fozag, a entrar no Coliseu de Valfendra.' },
  });
  const DOC = (id, title, origem, missao, data, corpo) => { V.DOCS[id] = { title, lines: ['Origem: ' + origem, 'Missão: ' + missao, 'Data: ' + data, ''].concat(corpo) }; };
  DOC('om_registro', 'Registro de Mercenário — Ordem dos Sicários', 'Sala dos Sicários, Palácio da Ordem', 'Registro', 'ciclo do Torneio, 984',
    ['Nome: Zero. Casa: Fozag. Idade: dez anos. Classe: Mercenário (licença operacional da Ordem).', 'Rank de operação: D. Autorizado a receber mandatos dos Generais e a entregar relatórios ao Conselho.', 'Regras de Ouro lidas e aceitas. Assinatura do Fundador.', '', 'Observação à margem: "Acompanhar de perto." Sem assinatura.']);
  DOC('om_doc_posto', 'Livro de Turno da Guarita (folha arrancada)', 'Guarita dos Portões', 'OM01 · O Primeiro Mandato', 'três noites antes',
    ['"...a patrulha da noite passou às duas. Tudo quieto. Às quatro, um zumbido no ar, sem vento. Os cavalos não quiseram sair."', '"De manhã, marcas no chão em volta do muro: não são de bicho. São de algo que se arrastou e parou de existir no meio do caminho."', '"Anomalia anotada para o Conselho. Pedido de—" (a folha acaba aqui)']);
  DOC('om_doc_patrulha', 'Relatório da Patrulha Sete', 'Posto abandonado nas Ruínas do Leste', 'OM02 · A Patrulha que Não Voltou', 'cinco dias antes',
    ['Cabo Tavin, Patrulha Sete. Missão: verificar movimentação de criaturas na rota leste.', '"Primeiro dia: nada. Segundo dia: um som vindo do céu, como pano rasgando longe. Depois o ar ficou pesado."', '"A criatura chegou junto com o frio. Quem chegava perto dela perdia a força das pernas. Não era veneno."', '"Recuamos para o posto. Esperamos reforço. Escrevo isto para quem vier."']);
  DOC('om_doc_contencao', 'Fragmento de Manifesto de Carga', 'Destroços da caravana, Fim do Deserto', 'OM03 · Cinzas no Vento', 'semana passada',
    ['Carga: doze caixas lacradas da Ordem. Conteúdo declarado: "material de contenção — placas rúnicas e grampos de ferro".', 'Destino: Posto de Vigia do Sul. Escolta: duas lanças.', 'Na margem, letra diferente: "trocar a rota no último trecho, por ordem de—" (queimado)']);
  DOC('om_doc_rasgo', 'Relatório de Reconhecimento: O Primeiro Rasgo', 'Fim do Deserto', 'OM04 · O Primeiro Rasgo', 'ciclo do Torneio',
    ['Escrito pela mão de um Koani, ditado por Zero:', '"Uma abertura vertical no ar, da altura de dois homens. Bordas que tremem. Dentro, escuro que não reflete a tocha."', '"O som: um zumbido que se ouve com os dentes. O chão em volta, sem calor. A criatura saiu de perto dela, não de dentro."', 'Conclusão do General Koani: "Ruptura real. Pequena. Instável. Não é portal: não leva a lugar nenhum que se possa andar. Ainda."']);
  DOC('om_doc_runas', 'Ata da Reativação do Círculo do Claustro', 'Claustro do Véu Branco', 'OM05 · As Sete Runas de Contenção', 'ciclo do Torneio',
    ['As sete runas do círculo antigo do Claustro foram reativadas na ordem dos traços: de um a sete.', 'Estabilização temporária confirmada pelo Executor John Vanberk e por dois Seladores Onsep.', 'Observação do especialista: "As inscrições da base estão se apagando por dentro, não por fora. Não é desgaste do tempo."']);
  DOC('om_doc_sino', 'Diário de Manutenção da Torre do Sino', 'Torre do Sino, Garganta', 'OM06 · O Sino da Garganta', 'antigo; última linha nova',
    ['"O sino avisa tempestade, bicho e fogo. Três toques, dois toques, um toque."', '"As engrenagens foram trocadas no inverno. O som continuou bom."', 'Última linha, com a letra de Zero: "Peças roubadas, não quebradas. Sino religado. Quatro toques: um sinal que não estava no diário."']);
  DOC('om_doc_poco', 'Relatório do Poço Morto', 'Aldeia dos Exilados (o Poço Morto) e cisterna', 'OM07 · A Água que Rouba o Calor', 'ciclo do Torneio',
    ['Sintomas na aldeia: cansaço, frio constante, perda de força. Nenhuma febre.', 'A água do poço não esquenta ao sol. Na cisterna, uma fissura pequena no ar, perto da parede funda, cercada de criaturas da água.', 'Executor John: "Corrupção Vital. A mesma marca dos demônios da Guerra. Ela não mata de uma vez: tira a vida aos poucos e deixa o corpo andando."']);
  DOC('om_doc_ancora', 'Encomenda nº 7 da Ordem: Âncora de Contenção', 'Fornalha Aron (Rua das Forjas) → Forja Viva Boamek', 'OM08 · A Âncora de Ferro', 'ciclo do Torneio',
    ['Ferro: liga pesada da Fornalha Aron (Guilda O Olho de Ferro). Forja: Mestre Hadrim Boamek. Runas: dois Seladores Onsep.', 'Peça técnica, não relíquia. Função: segurar uma estrutura de contenção enquanto o selo é refeito.', 'Nota do Mestre Hadrim: "Três clãs numa peça só. Faz tempo que eu não via isso."']);
  DOC('om_doc_guardiao', 'Leitura do Guardião do Véu', 'Antiga torre de vigia dos Vanberk, Penhascos dos Ninhos', 'OM09 · O Guardião do Véu', 'ciclo do Torneio',
    ['O Guardião Irmão Aurelio leu as inscrições da torre soterrada:', '"Estas torres foram erguidas para escutar. Não o vento: o selo. Quando ele fala mais alto, a pedra daqui treme."', '"A pedra tremeu três vezes este ano. No século passado, nenhuma." O resto da leitura foi entregue lacrado ao Grão-Liturgista.']);
  DOC('om_doc_cicatrizes', 'Levantamento das Três Cicatrizes', 'Esgotos de Valfendra · Ruínas do Leste · Fim do Deserto', 'OM10 · Três Cicatrizes', 'ciclo do Torneio',
    ['Três manchas escuras em espiral, na pedra, nos três lugares. A mesma forma, o mesmo frio.', 'Comparadas no mapa do Conselho: as três estão na mesma linha. A linha não para nelas.', 'Ela segue para o Sul.', 'Anotação do General Koani: "Não escrever mais nada neste documento."']);
  DOC('om_doc_juramentos', 'Cópia Autorizada: Registro dos Selos de Contenção', 'Arquivo da Ordem, seção dos Juramentos', 'OM11 · O Arquivo dos Juramentos', 'cópia de registro antigo',
    ['"Ao fim da Guerra do Milênio, o selamento deixou pelo reino pontos de pressão. Sobre eles, os primeiros clãs ergueram estruturas de contenção."', '"Lista dos pontos: (seis linhas cobertas por tarja negra)."', '"Quando um ponto falha, a falha procura o próximo, como água procura a descida."', 'Carimbo: "Cópia autorizada pelo General Onsep. O original não sai do Arquivo."']);
  DOC('om_doc_ecos', 'Inscrições da Câmara dos Registros (cópia de Zero)', 'Câmara dos Registros, ruínas sob o Campo', 'OM12 · Ecos da Guerra do Milênio', 'mil anos atrás (inscrição)',
    ['Quatro inscrições, gastas. Zero copiou o que deu:', '1. "...as Valquírias desceram e o céu ficou branco por sete dias. Contra elas, o Lord das Trevas e o exército sem fim..."', '2. "...Asmerya ergueu a ... e disse que o selo pedia um preço..."', '3. "...o preço foi pago por quem ... (raspado) ... e a luz desceu para dentro da terra..."', '4. "...os Minaga guardaram o portão do Sul enquanto o selo fechava. Do que sobrou da guerra nasceram as linhagens: cada clã, um eco do que viu..."', 'John Vanberk, à margem: "Não leia como história. Leia como aviso."']);
  DOC('om_doc_mascara', 'Pasta Recuperada: Estudos de Imitação', 'Ala dos Registros, Fortaleza Fozag', 'OM13 · A Máscara Partida', 'vários ciclos',
    ['Relatórios antigos dos Fozag sobre a arte de estudar e copiar técnicas de outros combatentes: posturas, respirações, ritmos.', '"A cópia perfeita exige ver o golpe de perto, várias vezes, e sobreviver a ele."', 'Uma folha solta, quase toda riscada: "...energia de lado claro e de lado escuro no mesmo..." O resto foi arrancado.', 'Etiqueta da pasta: "Devolver ao Fundador. Não arquivar na Ordem."']);
  DOC('om_doc_sobrevivente', 'Depoimento da Batedora Ilse', 'Masmorra das Correntes', 'OM14 · O Sobrevivente da Fenda', 'ciclo do Torneio',
    ['"Éramos cinco. A ordem era conter a fissura com grampos e runas. Estava funcionando."', '"Aí veio uma coisa maior por trás dela. Não saiu da fissura: veio andando, como quem já estava aqui."', '"O sargento mandou recuar. Eu fiquei para trás com a perna quebrada. Ninguém me abandonou: eles morreram voltando para me buscar."']);
  DOC('om_doc_relatorio', 'Relatório das Fendas (o roubado)', 'Distrito Escondido', 'OM15 · O Relatório Roubado', 'ciclo do Torneio',
    ['Dados de nove regiões: datas, frio medido, criaturas vistas. As datas formam uma escada: cada fissura abre poucos dias depois da anterior.', 'No verso, alguém riscou três nomes de lugar e escreveu um quarto, que também foi riscado.', 'Junto do relatório estava um orbe escuro e lacrado, de vidro grosso. A Ordem recolheu. Zero não tocou.']);
  DOC('om_doc_respira', 'Relatório: A Fenda que Respira', 'Subsolo Queimado', 'OM16 · A Fenda que Respira', 'ciclo do Torneio',
    ['A ruptura do Subsolo Queimado abre e fecha num ritmo de respiração: quatro tempos para dentro, seis para fora.', 'Três pontos de concentração em volta dela, como raízes. Uma criatura grande protegia o lugar: a Casca que Respira, derrubada por Zero.', 'Rokan Koani: "Não fechou. Ninguém fecha uma dessas sozinho. Mas agora sabemos o tamanho do problema."']);
  DOC('om_doc_cerco', 'Relatório do Cerco aos Portões da Capital', 'Portões da Capital', 'OM17 · O Cerco do Posto Fronteiriço', 'ciclo do Torneio',
    ['Quatro ondas de criaturas contra o posto. Barreiras Boamek, runas Onsep, vigias Koani, a estratégia de um Fozag de dez anos, a bênção Vanberk no portão.', 'Civis evacuados: todos. Mecanismo de contenção do portão: inteiro.', 'Nota do General Boamek: "O garoto mandou a gente recuar dois passos antes da terceira onda. Foi o certo. Não conte a ele que eu disse."']);
  DOC('om_doc_nucleo', 'Registro Técnico do Núcleo Antigo', 'Núcleo sob os Esgotos de Valfendra', 'OM18 · O Núcleo Corrompido', 'antigo; leitura nova',
    ['Sob Valfendra, uma câmara antiga com canais de pedra e três pilares de contenção. Construída para aguentar forças muito maiores do que as que passam hoje.', 'Os três componentes corrompidos foram desligados. A Guardiã do Núcleo, derrubada.', 'Num pilar, gravado: um mapa de pontos ligados por linhas. Valfendra é um ponto. Há outros. A linha das Três Cicatrizes passa por aqui.']);
  DOC('om_doc_contencao_final', 'Relatório Final: A Última Contenção', 'Subsolo Queimado', 'OM19 · A Última Contenção', 'ciclo do Torneio',
    ['Operação coordenada dos quatro Generais, com o apoio do Véu Branco. Âncora de Contenção instalada. Pontos de ancoragem protegidos. Sequência completa.', 'Resultado: contenção TEMPORÁRIA. A ruptura dorme; não foi fechada.', 'Conclusão do Conselho: as fendas não são ocorrências isoladas. A pressão vem de baixo e de muito antes. O Dossiê das Fendas segue aberto, em rank S.']);
  DOC('om_doc_mandato', 'Mandato do Coliseu', 'Salão do Conselho, Palácio da Ordem', 'OM20 · O Julgamento dos Quatro Generais', 'véspera do Torneio',
    ['Os Generais Fozag, Koani, Onsep e Boamek, reunidos em Conselho, depois de examinar os vinte relatórios do Mercenário Zero:', '"Autorizamos o Mercenário Zero, da Casa Fozag, a entrar no Coliseu de Valfendra como representante do clã."', 'Votos: três a favor, um com ressalva registrada. Selo do Fundador. Ciência da Coroa.']);

  // ---------- as vinte operações ----------
  // obj: [id, tipo, texto, extra]; tipos: chegar (sala), examinar (ponto), doc, matou (alvo), falar (pessoa), zona (id), entregar (entrega na Ordem)
  const OPS = [
    { id: 'OM01', n: 1, titulo: 'O Primeiro Mandato', rank: 'D', quem: 'ludo', ato: 1,
      desc: 'Consultar o mapa operacional do Conselho, ir à Guarita dos Portões, achar o registro da patrulha, os sinais de invasão e o documento, e voltar ao General Ludo.',
      obj: [['mapa', 'examinar', 'Consultar o mapa operacional (Salão do Conselho)', { alvo: 'om_mapa_operacional' }], ['posto', 'chegar', 'Seguir até o posto avançado (Guarita dos Portões)', { alvo: 'est_guarita' }],
        ['registro', 'examinar', 'Encontrar o registro da patrulha anterior', { alvo: 'om01_registro' }], ['sinais', 'examinar', 'Identificar sinais de invasão', { alvo: ['om01_marcas', 'om01_desloc'], n: 2 }],
        ['doc', 'doc', 'Recuperar o documento de missão', { alvo: 'om_doc_posto' }]],
      pede: L('Mercenário. Na Ordem, isso não quer dizer "solto". Quer dizer "pago para obedecer melhor do que os outros".', 'A Guarita dos Portões não mandou o relatório desta semana. Vá até lá, veja, pegue o que for papel e volte.', 'Não lute com o que não precisa. Não abra o que não é seu. Primeiro, olhe o mapa operacional ali na mesa.'),
      lembra: 'A Guarita dos Portões. Olhe, recolha, volte. Nada mais.',
      fim: L(Z('Marcas no chão que não são de bicho. Coisas mexidas. E esta folha: falam de uma anomalia.'), '...', 'Você voltou com papel e sem sangue. É o que eu pedi.', 'A anomalia, eu já conhecia. Queria saber se você ia ver o que viu. Viu.', N('Ludo guarda a folha na manga sem ler a última linha.')) },
    { id: 'OM02', n: 2, titulo: 'A Patrulha que Não Voltou', rank: 'D', quem: 'drakar', ato: 1,
      desc: 'Seguir os rastros da Patrulha Sete pela Estrada Verde até o posto abandonado nas Ruínas do Leste, achar o sobrevivente, afastar as criaturas e trazer o relatório.',
      obj: [['rastros', 'examinar', 'Seguir os rastros da patrulha (Estrada Verde)', { alvo: 'om02_rastros' }], ['equip', 'examinar', 'Encontrar os equipamentos abandonados', { alvo: 'om02_equip' }],
        ['posto', 'examinar', 'Investigar o posto (Ruínas do Leste)', { alvo: 'om02_posto' }], ['criaturas', 'matou', 'Eliminar as criaturas que impedem o resgate', { alvo: /^om02_c/, n: 3 }],
        ['sobrevivente', 'falar', 'Localizar o sobrevivente', { alvo: 'om02_tavin' }], ['doc', 'doc', 'Recuperar o relatório da patrulha', { alvo: 'om_doc_patrulha' }]],
      pede: L('...', 'Patrulha Sete. Cinco homens. Última comunicação: Estrada Verde, seguindo para o Leste.', 'Encontre. Traga quem respira. Traga o papel.', 'Nunca abandonar um companheiro. Você leu as regras. Agora vai cumprir uma.'),
      lembra: '...Estrada Verde. Depois o Leste.',
      fim: L(Z('Um sobrevivente, o Cabo Tavin. Ele disse que ouviu um barulho vindo do céu, como pano rasgando. E que a criatura tirava a força de quem chegava perto.'), '...', 'Tirava a força.', 'Bom.', N('Drakar fica olhando o relatório mais tempo do que se lê um relatório. Depois o dobra em quatro.'), 'O Tavin vai viver. Isso também foi você.') },
    { id: 'OM03', n: 3, titulo: 'Cinzas no Vento', rank: 'C', quem: 'ludo', ato: 1,
      desc: 'Investigar a caravana destruída no Fim do Deserto, seguir os transportadores até a fazenda abandonada da Estrada Verde, enfrentar as criaturas do acampamento e achar o registro da carga.',
      obj: [['local', 'examinar', 'Investigar o local da caravana (Fim do Deserto)', { alvo: 'om03_destrocos' }], ['cinza', 'examinar', 'Recolher a cinza que não queima', { alvo: 'om03_cinza' }],
        ['rastros', 'examinar', 'Encontrar os rastros dos transportadores', { alvo: 'om03_rastros' }], ['itens', 'examinar', 'Identificar os itens desaparecidos', { alvo: 'om03_caixas' }],
        ['acampamento', 'chegar', 'Localizar o acampamento dos sobreviventes (Fazenda da Estrada Verde)', { alvo: 'ef_fazenda' }], ['criaturas', 'matou', 'Enfrentar as criaturas que ocupam o acampamento', { alvo: /^om03_c/, n: 4 }],
        ['registro', 'doc', 'Encontrar o fragmento de registro da carga', { alvo: 'om_doc_contencao' }]],
      pede: L('Uma caravana da Ordem não chegou ao Posto do Sul. Acharam os destroços no Fim do Deserto. Falta carga.', 'Quero saber o que aconteceu, o que levaram e para onde. Os sobreviventes, se houver, fugiram para algum lugar com água e telhado.', 'Rank C, Mercenário. A primeira de verdade.'),
      lembra: 'Fim do Deserto. Depois, para onde a água chama.',
      fim: L(Z('A carga era material de contenção. Placas rúnicas e grampos. Uma parte virou essa cinza fria. E alguém mandou trocar a rota no último trecho.'), 'Mandou.', Z('O nome queimou.'), 'Claro que queimou.', N('Ludo vira a cinza na palma da mão. Ela não se espalha.'), 'Não comente isto fora desta sala. Nem dentro, se puder evitar.') },
    { id: 'OM04', n: 4, titulo: 'O Primeiro Rasgo', rank: 'C', quem: 'rokan', ato: 1,
      desc: 'Ir ao Fim do Deserto, achar os sinais de alteração, identificar a ruptura, sobreviver à criatura, recolher a amostra sem atravessar a abertura e voltar ao General Rokan.',
      obj: [['ponto', 'chegar', 'Alcançar o ponto indicado no mapa (Fim do Deserto)', { alvo: 'est_a' }], ['sinais', 'examinar', 'Encontrar sinais de alteração ambiental', { alvo: ['om04_geada', 'om04_passaros'], n: 2 }],
        ['ruptura', 'examinar', 'Identificar a ruptura', { alvo: 'om04_ruptura' }], ['criatura', 'matou', 'Sobreviver à criatura que surge', { alvo: /^om04_c/, n: 1 }],
        ['amostra', 'examinar', 'Recuperar uma amostra do material deixado', { alvo: 'om04_amostra' }], ['evitar', 'evitar', 'Sair da área sem atravessar a ruptura', { sala: 'est_a', fenda: 'om04_fenda' }]],
      pede: L('Os relatórios do Fundador e do Onsep falam de frio, força que some e um som no céu. Eu quero ver com os olhos de alguém.', 'Fim do Deserto, perto das pedras altas. Reconhecimento. Não destruir. Identificar.', 'Se encontrar uma abertura no ar: não atravesse. Não toque. Traga uma amostra do que estiver em volta e volte vivo.', 'É isso que eu peço. É mais difícil do que parece.'),
      lembra: 'Fim do Deserto. Não atravesse.',
      fim: L(Z('Era uma abertura de pé no ar. Escura por dentro. O chão em volta, sem calor. Uma criatura veio de perto dela.'), 'Você atravessou?', Z('Não.'), 'Bom.', 'Isto é uma ruptura de verdade. Pequena. Instável. Não leva a lugar nenhum onde se possa andar.', '...Ainda.', 'A partir de hoje você está autorizado a operações de contenção. Considere isso um aviso, não um prêmio.') },
    { id: 'OM05', n: 5, titulo: 'As Sete Runas de Contenção', rank: 'C', quem: 'drakar', ato: 1, apoio: 'john',
      desc: 'Acompanhar o Executor John Vanberk ao Claustro do Véu Branco, achar as três pedras rúnicas que faltam, reativar as sete runas na ordem certa, proteger o círculo e confirmar a estabilização.',
      obj: [['john', 'falar', 'Encontrar o Executor John no Claustro do Véu Branco', { alvo: 'om05_john' }], ['pedras', 'examinar', 'Encontrar as pedras rúnicas que faltam', { alvo: ['om05_pedra1', 'om05_pedra2', 'om05_pedra3'], n: 3 }],
        ['posicoes', 'examinar', 'Investigar o estado das sete posições', { alvo: 'om05_placa' }], ['runas', 'zona', 'Ativar as sete runas na ordem certa', { alvo: 'om05_runas_ok' }],
        ['defender', 'zona', 'Proteger o círculo durante a ativação', { alvo: 'om05_onda_fim' }], ['estavel', 'examinar', 'Confirmar a estabilização temporária', { alvo: 'om05_confirma' }]],
      pede: L('...', 'O Claustro do Véu Branco guarda um círculo de contenção mais velho que a catedral. Sete runas.', 'O Executor John Vanberk vai com você. Ele sabe. Você não. Faça o que ele mandar.', 'Os Seladores dizem que o círculo está falhando. Eu quero que não falhe.'),
      lembra: '...O Claustro. O John espera.',
      fim: L(Z('As sete runas acenderam. O John disse que as inscrições estão se apagando por dentro.'), '...Por dentro.', N('Drakar fecha os olhos por um momento. Quando abre, parece mais velho.'), 'O primeiro ato acabou, Mercenário. O resto do mapa vem agora.') },
    { id: 'OM06', n: 6, titulo: 'O Sino da Garganta', rank: 'C', quem: 'vex', ato: 2,
      desc: 'Voltar à Garganta do Sino, achar as peças do mecanismo, investigar as criaturas, religar o sino na Torre e defendê-la durante o teste.',
      obj: [['garganta', 'chegar', 'Retornar à Garganta do Sino', { alvo: 'garganta' }], ['sinais', 'examinar', 'Investigar os sinais de criaturas', { alvo: 'om06_sinais' }],
        ['pecas', 'examinar', 'Encontrar as peças danificadas', { alvo: ['om06_peca1', 'om06_peca2', 'om06_peca3'], n: 3 }], ['mecanismo', 'examinar', 'Localizar e religar o mecanismo (Torre do Sino)', { alvo: 'om06_mecanismo' }],
        ['defender', 'zona', 'Defender a torre durante o teste', { alvo: 'om06_onda_fim' }], ['testar', 'examinar', 'Testar o sino', { alvo: 'om06_sino' }]],
      pede: L('A Garganta do Sino. Você conhece. Você atravessou aquilo com seis anos, dizem.', 'O sino de lá avisava as patrulhas de tempestade e de bicho. Parou. Patrulha sem aviso é patrulha morta.', 'Vá, religue, teste. Se alguma coisa aparecer enquanto ele toca, segure a torre.', 'O Koani mais novo da Ordem fez uma operação parecida com doze anos. Você tem dez. Vamos ver.'),
      lembra: 'A Garganta. O sino. Não volte sem ouvir ele tocar.',
      fim: L(Z('As peças não estavam quebradas. Foram arrancadas. E o sino tocou quatro vezes: no diário só tem até três.'), 'Quatro.', 'O sino não inventa toque. Alguém inventou o quarto por ele.', N('Vex bate com o nó dos dedos na mesa, quatro vezes, devagar.'), 'A Carruagem da Ordem agora te leva à Garganta. Você vai voltar lá. Eu sinto isso.') },
    { id: 'OM07', n: 7, titulo: 'A Água que Rouba o Calor', rank: 'B', quem: 'john', ato: 2,
      desc: 'Investigar a Aldeia dos Exilados (o Poço Morto), examinar a água, descer pelas galerias até a cisterna, enfrentar as criaturas, achar a origem da corrupção e trazer uma amostra.',
      obj: [['aldeia', 'examinar', 'Investigar a aldeia: ouvir os doentes', { alvo: ['om07_doente1', 'om07_doente2'], n: 2 }], ['agua', 'examinar', 'Examinar a água do poço', { alvo: 'om07_poco' }],
        ['passagem', 'chegar', 'Descobrir a passagem subterrânea (Galerias)', { alvo: 'galerias' }], ['criaturas', 'matou', 'Enfrentar as criaturas das galerias', { alvo: /^om07_c/, n: 4 }],
        ['origem', 'examinar', 'Localizar o ponto de origem da corrupção (Cisterna)', { alvo: 'om07_origem' }], ['amostra', 'doc', 'Registrar a origem e recolher a amostra', { alvo: 'om_doc_poco' }]],
      pede: L('John Vanberk, Executor do Véu Branco. Você é o garoto do Claustro. Ótimo, já sabe obedecer.', 'A aldeia do Poço Morto, no deserto. A gente de lá cansa, sente frio no sol e perde a força. Não é febre.', 'Vá ouvir os doentes. Examine a água. Se houver um caminho para baixo, desça.', 'Protocolo de Tríade: um fala, um olha, um age. Hoje, você é os três.'),
      lembra: 'Poço Morto. Água. Para baixo.',
      fim: L(Z('A água não esquenta. Embaixo, na cisterna, tinha uma fissura pequena e criaturas da água em volta.'), 'Corrupção Vital.', 'A mesma marca dos demônios da Guerra. Não mata de uma vez. Rouba a vida aos poucos e deixa o corpo andando.', 'Vou mandar irmãs do Véu Branco para a aldeia. E vou rezar pela água, que também é viva.') },
    { id: 'OM08', n: 8, titulo: 'A Âncora de Ferro', rank: 'B', quem: 'vex', ato: 2,
      desc: 'Ir à Fornalha Aron na Rua das Forjas, descobrir por que a produção parou, limpar as criaturas, levar o Ferro de Âncora à Forja Viva dos Boamek, acompanhar a forja e voltar.',
      obj: [['porao', 'chegar', 'Localizar a instalação (Rua das Forjas, Fornalha Aron)', { alvo: 'vf_forjas' }], ['parada', 'examinar', 'Investigar por que a produção parou', { alvo: 'om08_parada' }],
        ['criaturas', 'matou', 'Descer ao esgoto sob as forjas e acabar com as criaturas que sobem de lá', { alvo: /^om08_c/, n: 4 }], ['ferro', 'examinar', 'Recuperar o Ferro de Âncora', { alvo: 'om08_ferro' }],
        ['forja', 'falar', 'Entregar o ferro ao Mestre Forjador Hadrim (Forja Viva)', { alvo: 'om08_hadrim' }], ['ancora', 'examinar', 'Acompanhar a preparação da âncora', { alvo: 'om08_bigorna' }]],
      pede: L('A Ordem encomendou aos Aron um ferro pesado. Liga que não verga. A Fornalha parou de responder.', 'Vá à Fornalha, na Rua das Forjas, veja por que parou, traga o ferro e leve à minha forja. O Mestre Hadrim faz a peça.', 'Não é relíquia, Mercenário. É ferro bom com runa boa. Às vezes isso salva mais gente que relíquia.'),
      lembra: 'Fornalha Aron. Depois a Forja Viva. Depois aqui.',
      fim: L('A âncora está pronta. Aron no ferro, Boamek na forja, Onsep nas runas.', 'Faz trinta anos que três clãs não trabalham numa peça só. Foi preciso um rasgo no céu.', Z('Vai ser usada onde?'), 'Onde estiver pior. Você vai estar lá. Guarde a peça: ela vai com você até o fim.') },
    { id: 'OM09', n: 9, titulo: 'O Guardião do Véu', rank: 'B', quem: 'john', ato: 2,
      desc: 'Encontrar o Guardião do Véu nos Penhascos dos Ninhos, acompanhá-lo até a torre soterrada, defender a leitura das inscrições e voltar com o que foi autorizado.',
      obj: [['guardiao', 'falar', 'Encontrar o Guardião autorizado (Penhascos dos Ninhos)', { alvo: 'om09_aurelio' }], ['escolta', 'zona', 'Acompanhar o Guardião até a estrutura antiga', { alvo: 'om09_chegou' }],
        ['leitura', 'zona', 'Proteger o local durante a leitura', { alvo: 'om09_onda_fim' }], ['registro', 'doc', 'Recuperar as informações autorizadas', { alvo: 'om_doc_guardiao' }]],
      pede: L('Um Guardião do Véu precisa chegar a uma torre velha dos Vanberk, soterrada nos Penhascos dos Ninhos. Ele vai ler a pedra.', 'Você vai na frente, ele atrás. Os ninhos de lá não gostam de visita.', 'Ele não vai te contar tudo. Não pergunte o que não te disserem.'),
      lembra: 'O Guardião Aurelio. Penhascos. Na frente dele, sempre.',
      fim: L('O Irmão Aurelio voltou inteiro e calado. Bom sinal: quando o Véu fala muito, é porque não entendeu.', 'As torres escutam o selo, garoto. E a pedra tremeu três vezes este ano.', Z('E antes?'), 'No século passado, nenhuma.') },
    { id: 'OM10', n: 10, titulo: 'Três Cicatrizes', rank: 'B', quem: 'rokan', ato: 2,
      desc: 'Achar as três manchas iguais (Esgotos de Valfendra, Ruínas do Leste e Fim do Deserto), recolher a pedra de cada uma e comparar os três registros no mapa do Conselho.',
      obj: [['c1', 'examinar', 'Registrar a primeira cicatriz (Esgotos de Valfendra)', { alvo: 'om10_c1' }], ['c2', 'examinar', 'Registrar a segunda cicatriz (Ruínas do Leste)', { alvo: 'om10_c2' }],
        ['c3', 'examinar', 'Registrar a terceira cicatriz (Fim do Deserto)', { alvo: 'om10_c3' }], ['comparar', 'examinar', 'Comparar os três registros no mapa do Conselho', { alvo: 'om10_comparar' }]],
      pede: L('Os relatórios não estão espalhados ao acaso. Eu marquei. Três lugares têm a mesma mancha.', 'Esgotos de Valfendra. Ruínas do Leste. Fim do Deserto. Traga a pedra de cada uma e coloque no mapa do Conselho.', 'Não tire conclusões no caminho. Tire na mesa.'),
      lembra: 'Três pedras. Uma mesa.',
      fim: L(Z('As três estão na mesma linha. E a linha continua para o Sul.'), '...', 'Eu sei.', 'Agora você também sabe. Isso é um problema para nós dois.', 'Ato dois encerrado. A investigação vai entrar nos arquivos. E nos arquivos moram coisas que ninguém lê por prazer.') },
    { id: 'OM11', n: 11, titulo: 'O Arquivo dos Juramentos', rank: 'B', quem: 'drakar', ato: 3,
      desc: 'Com a autorização do General Onsep, achar no Arquivo da Ordem a seção dos Juramentos, abrir o mecanismo dos três lacres e copiar só o registro autorizado, sem tocar no que é selado.',
      obj: [['secao', 'examinar', 'Identificar a seção correta (Arquivo da Ordem)', { alvo: 'om11_indice' }], ['mecanismo', 'zona', 'Resolver o mecanismo dos três lacres', { alvo: 'om11_lacres_ok' }],
        ['registro', 'doc', 'Recuperar o documento autorizado', { alvo: 'om_doc_juramentos' }], ['selos', 'evitar', 'Sair do Arquivo sem romper o selo da estante proibida', { sala: 'or_arquivo', flagFalha: 'om11_tocou' }]],
      pede: L('...', 'As Três Cicatrizes pedem papel antigo. Autorizo uma busca no Arquivo da Ordem, seção dos Juramentos.', 'Uma folha. A que eu autorizei. Nada além.', 'Há uma estante com selo vermelho. O livro de lá não é para você. Não é para mim também.'),
      lembra: '...O Arquivo. Uma folha. Não a estante vermelha.',
      fim: L(Z('O registro fala de pontos de pressão deixados pela Guerra do Milênio. E que a falha de um procura o próximo.'), '...Como água procura a descida.', 'Você leu só o que eu autorizei?', Z('Só.'), '...Bom.') },
    { id: 'OM12', n: 12, titulo: 'Ecos da Guerra do Milênio', rank: 'B', quem: 'john', ato: 3,
      desc: 'Ir à Câmara dos Registros sob o Campo de Descarte, acender os dois braseiros que revelam as inscrições, enfrentar as criaturas e copiar os quatro fragmentos.',
      obj: [['regiao', 'chegar', 'Atravessar até a Câmara dos Registros', { alvo: 'ruinas_d' }], ['braseiros', 'examinar', 'Restaurar os braseiros que revelam os registros', { alvo: ['om12_braseiro1', 'om12_braseiro2'], n: 2 }],
        ['criaturas', 'matou', 'Enfrentar as criaturas que ocupam o local', { alvo: /^om12_c/, n: 3 }], ['inscricoes', 'examinar', 'Registrar os símbolos das quatro inscrições', { alvo: ['om12_i1', 'om12_i2', 'om12_i3', 'om12_i4'], n: 4 }],
        ['copia', 'doc', 'Recuperar as informações preservadas', { alvo: 'om_doc_ecos' }]],
      pede: L('O registro do Arquivo aponta para uma câmara antiga, sob o Campo de Descarte. Dizem que a pedra de lá lembra a Guerra do Milênio.', 'As inscrições estão sumindo. Copie o que conseguir antes que sumam de vez.', 'Não leia como história, garoto. Leia como aviso.'),
      lembra: 'A Câmara dos Registros. Os braseiros primeiro, senão a pedra não fala.',
      fim: L('Valquírias. Asmerya. Um preço. Os Minaga no portão do Sul.', N('John lê a cópia de Zero devagar, mexendo os lábios.'), 'Ninguém te conta isto inteiro, garoto. Nem eu. Mas agora você sabe que o frio das fendas tem mil anos.', 'O resto do Dossiê vai pesar mais.') },
    { id: 'OM13', n: 13, titulo: 'A Máscara Partida', rank: 'B', quem: 'ludo', ato: 3,
      desc: 'Na Fortaleza Fozag, investigar a Ala dos Registros, achar o acesso não autorizado e o lugar onde os documentos foram escondidos, recuperá-los e enfrentar ou evitar os invasores.',
      obj: [['entrar', 'chegar', 'Entrar na instalação (Ala dos Registros, Fortaleza Fozag)', { alvo: 'fort_d' }], ['salas', 'examinar', 'Investigar as salas', { alvo: ['om13_gaveta', 'om13_armario'], n: 2 }],
        ['acesso', 'examinar', 'Encontrar sinais de acesso não autorizado', { alvo: 'om13_janela' }], ['esconderijo', 'examinar', 'Identificar onde os documentos foram escondidos (Biblioteca)', { alvo: 'om13_estante' }],
        ['registros', 'doc', 'Recuperar os registros', { alvo: 'om_doc_mascara' }], ['invasores', 'se', 'Enfrentar ou evitar os responsáveis', { se: [{ flag: 'om13_inf_mortos' }, { flag: 'om13_evitou' }] }]],
      pede: L('Sumiram papéis da Ala dos Registros, na Fortaleza. Papéis da Casa, não da Ordem.', 'Operação discreta, filho. Você circula lá dentro. Os guardas sabem quem você é.', 'Ache os papéis. Descubra quem levou. Se encontrar alguém, decida: luta ou sai. As duas respostas podem estar certas.'),
      lembra: 'A Ala dos Registros. Discreto.',
      fim: L(Z('Eram estudos sobre copiar técnicas de outros lutadores. E uma folha sobre energia de lado claro e de lado escuro.'), '...', 'Você leu.', Z('Li o que estava na pasta.'), 'Os Fozag sempre estudaram os outros. É assim que um clã pequeno sobrevive entre clãs grandes.', N('Ludo guarda a pasta numa gaveta que tranca com duas chaves.'), 'Não houve pasta. Não houve folha. Entendeu, filho?', Z('...Entendi.')) },
    { id: 'OM14', n: 14, titulo: 'O Sobrevivente da Fenda', rank: 'B', quem: 'drakar', ato: 3,
      desc: 'Seguir até a Masmorra das Correntes, achar a batedora ferida, abrir uma rota de fuga, protegê-la das criaturas e trazê-la de volta pela saída.',
      obj: [['sinal', 'examinar', 'Encontrar o primeiro sinal dos desaparecidos (Subsolo Queimado)', { alvo: 'om14_sinal' }], ['entrada', 'chegar', 'Localizar a entrada do posto (Masmorra das Correntes)', { alvo: 're_a4' }],
        ['ilse', 'falar', 'Encontrar a sobrevivente', { alvo: 'om14_ilse' }], ['rota', 'examinar', 'Abrir uma rota de fuga', { alvo: 'om14_escombros' }],
        ['bloqueio', 'matou', 'Enfrentar as criaturas que bloqueiam a saída', { alvo: /^om14_c/, n: 4 }], ['volta', 'zona', 'Levar a sobrevivente até a saída, viva', { alvo: 'om14_salva' }]],
      pede: L('...', 'Uma equipe de contenção entrou na Masmorra das Correntes e não saiu. Um sinal incompleto: alguém vivo.', 'Nunca abandonar um companheiro sem justificativa.', '...Não existe justificativa.'),
      lembra: '...A Masmorra. Viva. Traga viva.',
      fim: L('A batedora Ilse está na Casa de Cura. Vai andar de novo.', 'Ela contou que quatro morreram voltando para buscá-la.', '...', 'Eles cumpriram a regra. Você também.', N('Drakar põe a mão no ombro de Zero. Tira logo em seguida, como quem se queimou.')) },
    { id: 'OM15', n: 15, titulo: 'O Relatório Roubado', rank: 'A', quem: 'rokan', ato: 3,
      desc: 'Investigar o Arquivo Koani, achar o acesso usado, seguir as pistas pelos telhados e esgotos até o Distrito Escondido, recuperar o relatório sem ser pego e sem tocar no objeto selado.',
      obj: [['arquivo', 'examinar', 'Investigar o arquivo (Arquivo dos Sussurros)', { alvo: 'om15_prateleira' }], ['acesso', 'examinar', 'Identificar o ponto de acesso', { alvo: 'om15_janela' }],
        ['movimento', 'examinar', 'Encontrar registros de movimentação suspeita', { alvo: 'om15_livro_visitas' }], ['pistas', 'examinar', 'Seguir as evidências (telhados e esgotos)', { alvo: ['om15_pegada', 'om15_lacre'], n: 2 }],
        ['relatorio', 'doc', 'Recuperar o relatório (Distrito Escondido)', { alvo: 'om_doc_relatorio' }], ['orbe', 'examinar', 'Encontrar a evidência sobrenatural, sem tocá-la', { alvo: 'om15_orbe' }],
        ['sair', 'chegar', 'Sair da instalação com o relatório', { alvo: 'vf_baixo' }]],
      pede: L('O relatório que juntava os dados das fendas sumiu do meu arquivo.', 'Do meu arquivo.', 'Alguém não quer que a Ordem entenda o tamanho do problema. Isso me interessa mais do que o relatório.', 'Ache. Siga. Se encontrar algo estranho junto do papel, não toque. A Ordem recolhe.'),
      lembra: 'O meu arquivo. O caminho que o ladrão fez. O papel.',
      fim: L(Z('Estava no Distrito Escondido. Com um orbe escuro, lacrado. Eu não toquei.'), '...Fez bem.', 'A Ordem recolheu o orbe. Ele vai para a Sala das Relíquias. Ninguém fala dele.', 'Alguém de dentro mexeu no meu arquivo, Mercenário. Não procure quem. Ainda não.', 'Você está autorizado a operações de maior risco. O ato três acabou.') },
    { id: 'OM16', n: 16, titulo: 'A Fenda que Respira', rank: 'A', quem: 'rokan', ato: 4,
      desc: 'No Subsolo Queimado, achar a origem da instabilidade e os três pontos de concentração, derrubar as criaturas e a Casca que Respira, recolher o núcleo e voltar.',
      obj: [['regiao', 'chegar', 'Alcançar a região (Subsolo Queimado)', { alvo: 're_a3' }], ['origem', 'examinar', 'Identificar a origem da instabilidade', { alvo: 'om16_origem' }],
        ['pontos', 'examinar', 'Encontrar os pontos de concentração de energia', { alvo: ['om16_raiz1', 'om16_raiz2', 'om16_raiz3'], n: 3 }], ['guardas', 'matou', 'Eliminar as criaturas que protegem a ruptura', { alvo: /^om16_c/, n: 4 }],
        ['casca', 'matou', 'Sobreviver à manifestação da Casca que Respira', { alvo: /^om16_casca/ }], ['material', 'examinar', 'Recuperar o material para análise', { alvo: 'om16_nucleo' }]],
      pede: L('Uma ruptura no Subsolo Queimado está fazendo o que as outras não fizeram: está respirando.', 'Contenção emergencial. Você vai na frente. Observe antes de bater.', 'Não tente fechar. Ninguém fecha uma dessas sozinho.'),
      lembra: 'Subsolo Queimado. Observe. Depois bata.',
      fim: L(Z('Abre e fecha, como quem respira. Três raízes em volta. A coisa grande caiu.'), 'E a fenda?', Z('Continua lá.'), 'Claro que continua. Agora sabemos o tamanho do problema.', 'Ele não é regional, Mercenário. Nunca foi.') },
    { id: 'OM17', n: 17, titulo: 'O Cerco do Posto Fronteiriço', rank: 'A', quem: 'drakar', ato: 4, apoio: 'vex',
      desc: 'Nos Portões da Capital, ativar os três mecanismos de defesa, evacuar os civis, defender o mecanismo de contenção do portão e sobreviver às quatro ondas.',
      obj: [['posto', 'chegar', 'Alcançar o posto (Portões da Capital)', { alvo: 'est_d' }], ['defesas', 'examinar', 'Ativar os mecanismos de proteção', { alvo: ['om17_barreira', 'om17_runa', 'om17_vigia'], n: 3 }],
        ['civis', 'examinar', 'Evacuar os civis em risco', { alvo: ['om17_civil1', 'om17_civil2', 'om17_civil3'], n: 3 }], ['ondas', 'zona', 'Defender o portão e sobreviver à última onda', { alvo: 'om17_onda_fim' }],
        ['mecanismo', 'se', 'Manter o mecanismo de contenção do portão inteiro', { se: { flag: 'om17_onda_fim', semFlag: 'om17_mec_caiu' } }]],
      pede: L('...', 'Criaturas contra os Portões da Capital. Grupos. Vindo do Leste.', 'O General Boamek manda a barreira, eu mando as runas, o Koani manda os olhos. Você ocupa o portão.', 'Primeiro os civis. Depois o resto.'),
      lembra: '...Os Portões. Civis primeiro.',
      fim: L('Quatro ondas. Nenhum civil perdido.', N('Vex Boamek entra na sala ainda com poeira na armadura.'), { who: 'General Vex Boamek', text: 'O garoto mandou a linha recuar dois passos antes da terceira onda. Foi o certo.' }, '...Foi.', { who: 'General Vex Boamek', text: 'Não conte a ele que eu disse.' }, '...Ele está aqui, Vex.') },
    { id: 'OM18', n: 18, titulo: 'O Núcleo Corrompido', rank: 'A', quem: 'john', ato: 4,
      desc: 'Com a autorização do General Koani, descer pelos Esgotos de Valfendra até o Núcleo Antigo, abrir o acesso, desligar os três componentes corrompidos, derrubar a Guardiã e trazer o registro.',
      obj: [['entrada', 'chegar', 'Localizar a entrada subterrânea (Núcleo sob os Esgotos)', { alvo: 'om_nucleo' }], ['acesso', 'zona', 'Resolver o mecanismo de acesso', { alvo: 'om18_acesso_ok' }],
        ['componentes', 'matou', 'Desativar os componentes corrompidos', { alvo: /^om18_comp/, n: 3 }], ['guardia', 'matou', 'Enfrentar a criatura que protege o núcleo', { alvo: /^om18_guardia/ }],
        ['registro', 'doc', 'Recuperar o registro do local', { alvo: 'om_doc_nucleo' }]],
      pede: L('Os dados apontam para baixo de Valfendra. Bem embaixo. O General Koani autorizou.', 'Há uma câmara antiga sob os esgotos. Construída para aguentar forças grandes. Algo nela está apodrecendo.', 'Desligue o que estiver corrompido. Se houver relíquia, não toque, não quebre, não leve.'),
      lembra: 'Esgotos. Mais fundo. O Núcleo.',
      fim: L(Z('Uma câmara de pilares. Num deles, um mapa de pontos ligados por linhas. Valfendra é um ponto. A linha das cicatrizes passa por ela.'), '...', 'Então é uma rede.', 'Uma rede de contenção, mais velha que os clãs. E está cansando.', 'O Conselho vai querer você na operação final. Vá dormir, garoto. Reze se souber.') },
    { id: 'OM19', n: 19, titulo: 'A Última Contenção', rank: 'A', quem: 'ludo', ato: 4, apoio: 'todos',
      desc: 'Receber as instruções dos quatro Generais no Conselho, levar a Âncora ao Subsolo Queimado, ativar os mecanismos auxiliares, proteger os especialistas e os pontos de ancoragem e concluir a contenção temporária.',
      obj: [['reuniao', 'zona', 'Comparecer à reunião dos quatro Generais (Salão do Conselho)', { alvo: 'om19_reuniao' }], ['ancora', 'se', 'Preparar os equipamentos: a Âncora de Contenção', { se: { item: 'om_ancora' } }],
        ['regiao', 'chegar', 'Alcançar a região da ruptura (Subsolo Queimado)', { alvo: 're_a3' }], ['auxiliares', 'examinar', 'Ativar os mecanismos auxiliares', { alvo: ['om19_aux1', 'om19_aux2', 'om19_aux3'], n: 3 }],
        ['ancoragem', 'examinar', 'Instalar a âncora no ponto de ancoragem', { alvo: 'om19_ancoragem' }], ['ondas', 'zona', 'Proteger os especialistas até o fim da sequência', { alvo: 'om19_onda_fim' }],
        ['sequencia', 'examinar', 'Concluir a sequência de contenção temporária', { alvo: 'om19_selo' }], ['relatorio', 'doc', 'Recuperar o relatório final', { alvo: 'om_doc_contencao_final' }]],
      pede: L('Dezenove relatórios, filho. O Conselho leu todos. A Fenda que Respira é a maior. É lá que fazemos a contenção.', 'Os quatro Generais autorizam. Os Seladores e o Véu Branco vão junto. Você vai como combatente de campo. Não como herói.', 'Antes, venha à reunião no Salão do Conselho. Ouça os quatro. Depois leve a âncora.'),
      lembra: 'Reunião. Âncora. Subsolo Queimado. Nessa ordem.',
      fim: L(Z('A âncora segurou. A fenda dormiu.'), 'Dormiu.', 'Não fechou. Dormiu.', 'Ninguém aqui achava que ia fechar. Agora o Conselho sabe que as fendas não são acaso. Vêm de baixo e de muito antes.', 'O Dossiê sobe para rank S. Você não vai poder ler o que vier depois.', N('Ludo olha Zero por um tempo.'), 'Mas o que está escrito até aqui, quem escreveu foi você.') },
    { id: 'OM20', n: 20, titulo: 'O Julgamento dos Quatro Generais', rank: 'A', quem: 'ludo', ato: 4, apoio: 'todos',
      desc: 'Apresentar os registros aos quatro Generais, responder à avaliação tática, proteger o estandarte na simulação do Pátio de Treino sem abandoná-lo e receber a decisão do Conselho.',
      obj: [['reuniao', 'zona', 'Comparecer à reunião dos quatro Generais', { alvo: 'om20_reuniao' }], ['registros', 'se', 'Apresentar os registros das operações (pelo menos 18 documentos do Dossiê)', { se: { omDocs: 18 } }],
        ['avaliacao', 'zona', 'Participar da avaliação tática', { alvo: 'om20_avaliacao_ok' }], ['simulacao', 'zona', 'Proteger o estandarte na simulação (Pátio de Treino)', { alvo: 'om20_sim_ok' }],
        ['decisao', 'zona', 'Receber a decisão oficial da Ordem', { alvo: 'om20_decisao' }]],
      pede: L('Último relatório. Desta vez, o relatório é você.', 'Os quatro Generais vão te avaliar: o Boamek pelo combate e pela disciplina, o Onsep pelo cumprimento e pelos aliados, o Koani pela percepção, eu pela adaptação.', 'Não vai lutar contra nós. Ninguém aqui quer explicar ao Rei um General ferido por um garoto.', 'Venha ao Conselho.'),
      lembra: 'O Conselho espera, filho.',
      fim: L('O registro das vinte operações está fechado. Selo do Fundador. Ciência da Coroa.', 'O Mercenário Zero, da Casa Fozag, está autorizado a entrar no Coliseu de Valfendra.', Z('E o Dossiê?'), 'O Dossiê é da Ordem. O Coliseu é seu.', N('Ludo entrega o mandato sem cerimônia. A mão dele demora um instante a soltar o papel.')) },
  ];

  // ---------- missões no formato do jogo ----------
  const MAIN = { principal: true, categoria: 'MAIN_QUEST', fonte: 'ORDER_OF_SICARII', obrigatoria: true, idade: 10, classe: 'mercenario', arco: 'DOSSIER_OF_RIFTS', ordemSo: true };
  V.DOSSIE = { OPS, QUEM, ids: OPS.map((o) => o.id) };
  OPS.forEach((op, i) => {
    const r = RANK[op.rank];
    const objetivos = op.obj.map(([id, tipo, texto, ex]) => Object.assign({ id, tipo: tipo === 'se' ? 'entregar' : tipo, texto }, ex || {})).concat([{ id: 'entrega', tipo: 'entregar', texto: 'Entregar o relatório na Ordem (' + QUEM[op.quem][1] + ')' }]);
    const doc = { OM01: 'om_doc_posto', OM04: 'om_doc_rasgo', OM05: 'om_doc_runas', OM06: 'om_doc_sino', OM08: 'om_doc_ancora', OM17: 'om_doc_cerco', OM20: 'om_doc_mandato' }[op.id];
    // as provas vão junto com o relatório: saem da bolsa na entrega
    const provas = { OM03: ['om_amostra_cinza'], OM04: ['om_amostra_rasgo'], OM07: ['om_amostra_agua'], OM15: ['om_relatorio_roubado'], OM16: ['om_amostra_respira'] }[op.id] || [];
    const extra0 = provas.map((it) => ({ tira_item: it }));
    const extra = { OM04: [{ flag: 'om_licenca_contencao' }], OM06: [{ flag: 'carruagem_garganta' }], OM08: [{ da: 'om_ancora' }], OM15: [{ flag: 'om_licenca_risco' }], OM20: [{ da: 'om_mandato' }, { flag: 'mandato_coliseu' }, { tira: 'om_registro_aberto' }] }[op.id] || [];
    const mats = { C: [{ da: ['balsamo', 2] }], B: [{ da: ['balsamo', 2] }, { da: ['elixir_folego', 1] }], A: [{ da: ['balsamo', 3] }, { da: ['elixir_folego', 2] }] }[op.rank] || [];
    V.MISSOES[op.id] = Object.assign({ id: op.id, codigo: 'ORDER_MAIN_' + String(op.n).padStart(2, '0'), titulo: 'Dossiê ' + String(op.n).padStart(2, '0') + ' · ' + op.titulo + ' (Rank ' + op.rank + ')', obrig: true, entre: [137, 999],
      desc: op.desc, rank: op.rank, ato: op.ato, emissor: op.quem, objetivos,
      abre: Object.assign({ flag: 'ordem_registro' }, i ? { missao: OPS[i - 1].id, estado: 'feita' } : {}),
      recompensa: [{ ouro: r.ouro }, { xp: r.xp, porque: 'Dossiê das Fendas' }, { respeito: 6 }].concat(doc ? [{ doc }] : [], mats, extra, extra0) }, MAIN);
  });

  // ---------- falas dos emissores: pedido, entrega, lembrete ----------
  V.NPCS.or_john = { spr: 'lamina', filtro: 'grayscale(0.75) brightness(1.1)', name: 'John Vanberk', h: 104 };
  V.NPCS.or_oficial_op = { spr: 'comandante', filtro: 'brightness(0.55) contrast(1.25) saturate(0.4)', name: 'Oficial de Operações', h: 110 };
  V.FALAS.or_john = V.FALAS.or_john || [{ linhas: L('John Vanberk, Executor do Véu Branco. Três sempre: um que fala, um que olha, um que age.') }];
  V.FALAS.or_oficial_op = V.FALAS.or_oficial_op || [];
  const emissor = (op) => QUEM[op.quem][0];
  const pronto = (op) => ({ missao: op.id, estado: 'ativa', omPronto: op.id });
  OPS.forEach((op, i) => {
    const k = emissor(op); V.FALAS[k] = V.FALAS[k] || [];
    const fim = { se: pronto(op), linhas: op.fim, faz: { obj: [op.id, 'entrega'] } };
    const lembra = { se: ativa(op.id), linhas: L(op.lembra) };
    const pede = { se: Object.assign({ missao: op.id, estado: 'nova', flag: 'ordem_registro' }, i ? { depois: OPS[i - 1].id } : {}), linhas: op.pede, faz: { inicia: op.id } };
    V.FALAS[k].unshift(fim, lembra, pede);
    // o Oficial de Operações da Sala dos Sicários: entrega o mandato lacrado e recebe o relatório quando o General não está
    V.FALAS.or_oficial_op.unshift(
      { se: Object.assign(pronto(op), { ausente: QUEM[op.quem][2] }), linhas: L('Relatório da operação ' + op.n + '? Lacre aqui. Segue ao ' + QUEM[op.quem][1] + ' ainda hoje.', 'Registro feito. O General confirma ao voltar.'), faz: { obj: [op.id, 'entrega'] } },
      { se: Object.assign({ missao: op.id, estado: 'nova', flag: 'ordem_registro', ausente: QUEM[op.quem][2] }, i ? { depois: OPS[i - 1].id } : {}),
        linhas: L('O ' + QUEM[op.quem][1] + ' deixou o seu mandato lacrado: operação ' + op.n + ', "' + op.titulo + '".', N('O Oficial rompe o lacre e lê em voz baixa:')).concat(op.pede.map((t) => (typeof t === 'string' ? { who: QUEM[op.quem][1] + ' (mandato)', text: t } : t))), faz: { inicia: op.id } });
  });
  // registro de Mercenário (a porta de entrada do Dossiê) e as recusas
  const recusas = [
    { se: { semFlag: 'idade10' }, linhas: L('Criança, a Sala dos Sicários não registra quem ainda não tem licença.') },
    { se: { semFlag: 'promo_mercenario' }, linhas: L('Mercenário? Sem a licença do Oficial da Guarda Fozag, não há registro. Volte com a Prova do Contrato.') },
    { se: { passoMax: 136 }, linhas: L('Os registros da Ordem para o ciclo do Torneio abrem quando o representante chega à capital.') },
  ];
  const registro = { se: { semFlag: 'ordem_registro', flag: ['idade10', 'promo_mercenario'], passoMin: 137 }, linhas: L('Mercenário Zero, da Casa Fozag. Dez anos.', 'A Ordem registra você com licença operacional: rank D, mandatos dos Generais, relatórios a este Conselho.',
    'Regras de Ouro: não revelar o que é interno; não abandonar companheiro; não trair a Ordem; não negociar com o Lord das Trevas; não tocar em artefato sem permissão.', 'Assine aqui. O Fundador assina depois.', N('Zero escreve o próprio nome. É a primeira vez que um papel da Ordem o chama por ele.')), faz: [{ flag: ['ordem_registro', 'om_registro_aberto'] }, { doc: 'om_registro' }, { toast: 'Dossiê das Fendas: 20 operações obrigatórias antes do Coliseu.' }] };
  V.FALAS.or_oficial_op.unshift(registro);
  V.FALAS.or_oficial_op.push(...recusas, { linhas: L('Oficial de Operações. Mandatos saem daqui, relatórios voltam para cá.', 'O quadro do Dossiê está na parede. Leia antes de perguntar.') });
  if (V.FALAS.ludo_ordem) V.FALAS.ludo_ordem.unshift(Object.assign({}, registro, { linhas: L('Zero.', 'Na Ordem, eu sou o Fundador e você é Mercenário. Lá fora, o resto. Entendido?', Z('Entendido.'), 'O Oficial de Operações fará o registro. Assine e volte aqui para o primeiro mandato.'), faz: null }));
  // depois do mandato: quem perguntar sobre as operações
  V.FALAS.or_oficial_op.splice(V.FALAS.or_oficial_op.length - 1, 0, { se: { flag: 'mandato_coliseu' }, linhas: L('Vinte operações. Mandato do Coliseu emitido. O Dossiê agora é rank S: não passa por mim nem por você.') });

  // ---------- o que existe no mundo durante cada operação ----------
  const P = (mid, sala, id, tx, label, linhas, ex) => add(sala, ponto(id, tx, label, linhas, Object.assign({ se: ativa(mid) }, ex || {})));
  const E = (mid, sala, id, kind, tx, ex) => add(sala, Object.assign({ type: 'enemy', id, kind, tx, ty: 10, se: ativa(mid), noGold: false }, ex || {}));
  // a Sala dos Sicários e o Conselho: Oficial de Operações, quadro do Dossiê e mapa operacional
  add('vf_ordem', { type: 'pessoa', id: 'or_oficial_op', npc: 'or_oficial_op', tx: 9, ty: 10, falas: 'or_oficial_op', face: 1 },
    ponto('om_quadro_dossie', 3, 'Ler o quadro do Dossiê das Fendas', ['O quadro do Dossiê das Fendas: vinte operações, do rank D ao A.'], { se: { flag: 'ordem_registro' }, dossie: 'quadro' }));
  add('or_conselho', ponto('om_mapa_operacional', 46, 'Consultar o mapa operacional', ['O mapa operacional do Conselho: o reino inteiro em couro curtido, com alfinetes de cor para cada operação.', 'Os alfinetes pretos são fendas confirmadas. Há mais alfinetes pretos do que Zero esperava.'], { se: { flag: 'ordem_registro' } }));
  add('or_gab_vanberk', { type: 'pessoa', id: 'or_john', npc: 'or_john', tx: 12, ty: 10, falas: 'or_john', face: 1 });

  // OM01 — Guarita dos Portões
  P('OM01', 'est_guarita', 'om01_registro', 8, 'Examinar o livro de turno', ['O livro de turno da guarita, aberto e úmido. Uma folha foi arrancada com pressa. As anteriores falam de noites quietas.']);
  P('OM01', 'est_guarita', 'om01_marcas', 16, 'Examinar as marcas no chão', ['Marcas de arrasto em volta do muro. Começam fundas e terminam no meio do caminho, de repente, como se a coisa tivesse deixado de existir.', 'Não são de bicho. Bicho não some no meio de um passo.']);
  P('OM01', 'est_guarita', 'om01_desloc', 24, 'Examinar o armário de lanças', ['As lanças do armário estão no chão, todas para o mesmo lado. Como se um vento muito forte tivesse passado por dentro da guarita, sem quebrar a janela.']);
  P('OM01', 'est_guarita', 'om01_folha', 32, 'Pegar a folha caída atrás do banco', ['Atrás do banco, a folha arrancada do livro de turno, dobrada em quatro.'], { faz: { doc: 'om_doc_posto' } });

  // OM02 — Estrada Verde e Ruínas do Leste
  P('OM02', 'est_b', 'om02_rastros', 44, 'Examinar os rastros', ['Cinco pares de botas, em fila, seguindo para o Leste. Num ponto, a fila desmancha: dois correm para trás, três continuam.']);
  P('OM02', 'est_b', 'om02_equip', 70, 'Examinar o equipamento caído', ['Um escudo da Ordem amassado por dentro, como se tivesse sido apertado. Um cantil cheio, gelado. Ninguém larga água cheia.']);
  P('OM02', 're_a1', 'om02_posto', 40, 'Investigar o posto abandonado', ['Um posto de patrulha improvisado entre as ruínas: barricada de pedra, uma fogueira apagada há dias.', 'No chão, sangue seco e marcas de garra. E um frio que não tem de onde vir.']);
  for (let i = 0; i < 3; i++) E('OM02', 're_a1', 'om02_c' + i, i === 1 ? 'om_lobo' : 'om_cria', 56 + i * 6);
  V.NPCS.om02_tavin = { spr: 'recruta', filtro: 'saturate(0.4) brightness(0.8)', name: 'Cabo Tavin', h: 100 };
  add('re_a1', { type: 'pessoa', id: 'om02_tavin', npc: 'om02_tavin', tx: 76, ty: 10, falas: 'om02_tavin', face: -1, se: ativa('OM02') });
  V.FALAS.om02_tavin = [
    { se: { missao: 'OM02', estado: 'ativa', obj: ['OM02', 'criaturas'] }, linhas: L('Você é da Ordem? Tão pequeno... não importa. Escuta:', 'A gente ouviu um som vindo do céu. Como pano rasgando, bem longe. Depois o ar ficou pesado, frio.', 'A criatura veio junto com o frio. Quem chegava perto dela ficava fraco. Não era veneno.', 'O relatório está aqui. Leva. Eu espero os batedores.'), faz: { doc: 'om_doc_patrulha' } },
    { linhas: L('Tem... tem coisa lá fora. Não deixa chegar perto. Ela tira a força das pernas.') },
  ];

  // OM03 — Fim do Deserto e Ravina do Marco
  P('OM03', 'est_a', 'om03_destrocos', 30, 'Investigar os destroços da caravana', ['Três carroças da Ordem tombadas. A madeira não queimou: escureceu, como se tivesse envelhecido cem anos numa noite.']);
  P('OM03', 'est_a', 'om03_cinza', 36, 'Recolher a cinza', ['Uma cinza cinzenta e pesada sobre as caixas. Fria. Não suja os dedos e não voa com o vento.', 'Zero guarda um punhado num pano.'], { faz: { da: 'om_amostra_cinza' } });
  P('OM03', 'est_a', 'om03_rastros', 50, 'Examinar os rastros', ['Pés descalços e botas, correndo de volta pela estrada, para a fazenda abandonada da Estrada Verde, onde há poço e telhado.']);
  P('OM03', 'est_a', 'om03_caixas', 42, 'Contar as caixas', ['Doze lugares de caixa nas carroças. Sete caixas vazias, quebradas. Cinco não estão aqui.', 'As vazias tinham placas rúnicas: os encaixes ainda têm o formato.']);
  for (let i = 0; i < 4; i++) E('OM03', 'ef_fazenda', 'om03_c' + i, i % 2 ? 'om_lobo' : 'om_cria', 40 + i * 7);
  P('OM03', 'ef_fazenda', 'om03_acampamento', 58, 'Revistar o acampamento abandonado', ['Um acampamento improvisado, abandonado às pressas. Os sobreviventes seguiram para a capital: há pegadas na estrada.', 'Embaixo de uma lona, um manifesto de carga meio queimado.'], { faz: { doc: 'om_doc_contencao' } });

  // OM04 — Fim do Deserto: a ruptura
  P('OM04', 'est_a', 'om04_geada', 64, 'Examinar a geada no chão', ['Geada fina sobre a areia, ao meio-dia. Zero toca: some na hora. A areia por baixo está fria até um palmo de fundo.']);
  P('OM04', 'est_a', 'om04_passaros', 70, 'Examinar os pássaros', ['Pássaros mortos em fila, todos com a cabeça virada para o mesmo lado. Sem ferida nenhuma.']);
  add('est_a', { type: 'fenda', id: 'om04_fenda', tx: 80, ty: 10, nivel: 1, se: ativa('OM04') }, { type: 'onda', id: 'om04_onda', tx: 80, ty: 10, se: ativa('OM04'), perto: 9, pos: [86], ondas: [[['om_cria', 1]]], prefixo: 'om04_c', fim: 'om04_onda_fim' });
  P('OM04', 'est_a', 'om04_ruptura', 77, 'Observar a ruptura', ['Uma abertura de pé no ar, da altura de dois homens. As bordas tremem. Dentro, um escuro que não reflete a tocha.', 'Um zumbido que se ouve com os dentes. Zero não chega mais perto.']);
  P('OM04', 'est_a', 'om04_amostra', 74, 'Recolher a amostra', ['No chão, perto da abertura, lascas escuras que parecem vidro e pesam como ferro. Zero recolhe uma num frasco, sem encostar a mão.'], { faz: { da: 'om_amostra_rasgo' }, se: { missao: 'OM04', estado: 'ativa', obj: ['OM04', 'criatura'] } });

  // OM05 — Claustro do Véu Branco: as sete runas
  V.NPCS.om05_john = V.NPCS.or_john;
  add('vb_claustro', { type: 'pessoa', id: 'om05_john', npc: 'or_john', tx: 8, ty: 10, falas: 'om05_john', face: 1, se: ativa('OM05') });
  V.FALAS.om05_john = [
    { se: { missao: 'OM05', estado: 'ativa', semFlag: 'om05_pedras' }, uma: true, linhas: L('Garoto. O círculo é este: sete pedestais, sete runas. Três pedras sumiram.', 'Uma está aqui no Claustro, alguém a usou de calço. As outras, na Biblioteca dos Círculos e no Adro. Traga as três.', 'Depois leia a placa da base antes de tocar em qualquer coisa.') },
    { se: ativa('OM05'), linhas: L('Conte os traços, garoto. A pedra não mente sobre os próprios traços.') },
  ];
  P('OM05', 'vb_claustro', 'om05_pedra1', 46, 'Pegar a pedra que calça o banco', ['Uma pedra rúnica servindo de calço para um banco torto. Um traço gravado.'], { faz: { da: 'om_pedra_runica' } });
  P('OM05', 'vb_biblioteca', 'om05_pedra2', 40, 'Pegar a pedra no atril', ['Sobre um atril, usada de peso de papel: uma pedra rúnica.'], { faz: { da: 'om_pedra_runica' } });
  P('OM05', 'vb_adro', 'om05_pedra3', 100, 'Pegar a pedra no canteiro', ['Entre as flores do canteiro, meio enterrada: uma pedra rúnica.'], { faz: { da: 'om_pedra_runica' } });
  P('OM05', 'vb_claustro', 'om05_placa', 14, 'Ler a placa da base do círculo', ['Placa de bronze gasta: "Da menor para a maior. O primeiro traço abre, o sétimo fecha. Quem pular um, recomeça do um."', 'Os sete pedestais estão fora de ordem. Cada runa tem de um a sete traços.']);
  add('vb_claustro', { type: 'runa', id: 'om05_runas', tx: 18, ty: 10, se: ativa('OM05'), ordem: [4, 1, 6, 3, 7, 2, 5], passo: 3.4, pedras: ['om_pedra_runica', 3], pedrasObj: ['OM05', ['pedras']], ok: 'om05_runas_ok' },
    { type: 'onda', id: 'om05_onda', tx: 28, ty: 10, se: ativa('OM05'), gatilho: 'om05_runas_ok', ondas: [[['om_ladrao_runas', 2]], [['om_ladrao_faca', 2]]], prefixo: 'om05_c', fim: 'om05_onda_fim' });   // gente atrás das pedras, não bicho: é o claustro de uma fortaleza
  P('OM05', 'vb_claustro', 'om05_confirma', 34, 'Confirmar a estabilização com o John', ['As sete runas brilham num círculo. O ar do claustro fica mais leve.', 'John se ajoelha, passa o dedo pela base: "As inscrições estão se apagando por dentro, não por fora. Não é o tempo. Anote isso para o Onsep."'], { se: { missao: 'OM05', estado: 'ativa', flag: 'om05_onda_fim' } });

  // OM06 — Garganta do Sino, Mirante e Torre do Sino
  P('OM06', 'garganta', 'om06_sinais', 30, 'Examinar os sinais de criaturas', ['Arranhões frescos na pedra da garganta, de baixo para cima. Coisas que sobem paredes, e muitas.']);
  P('OM06', 'garganta', 'om06_peca1', 56, 'Pegar a engrenagem caída', ['Uma engrenagem de bronze no meio das pedras. Não caiu: foi jogada.'], { faz: { da: 'om_peca_sino' } });
  P('OM06', 'mirante', 'om06_peca2', 30, 'Pegar a engrenagem no posto', ['No posto da patrulha, outra engrenagem do sino, embrulhada num pano, como se alguém fosse levá-la e desistisse.'], { faz: { da: 'om_peca_sino' } });
  P('OM06', 'torre', 'om06_peca3', 12, 'Pegar a terceira peça', ['Ao pé da escada da torre, a terceira peça do mecanismo.'], { faz: { da: 'om_peca_sino' } });
  P('OM06', 'torre', 'om06_mecanismo', 30, 'Religar o mecanismo do sino', ['Zero encaixa as três peças. O mecanismo range, gira e trava no lugar.'], { se: { missao: 'OM06', estado: 'ativa', item: 'om_peca_sino', n: 3 }, faz: [{ toma: ['om_peca_sino', 3] }, { flag: 'om06_religado' }] });
  add('torre', { type: 'onda', id: 'om06_onda', tx: 28, ty: 10, se: ativa('OM06'), gatilho: 'om06_religado', pos: [24, 27, 31], ondas: [[['om_lobo', 2]], [['om_cria', 2], ['om_lobo', 1]]], prefixo: 'om06_c', fim: 'om06_onda_fim' });
  P('OM06', 'torre', 'om06_sino', 23, 'Puxar a corda do sino', ['O sino da Garganta toca. Uma, duas, três vezes. E uma quarta, sem Zero puxar.', 'O som desce a garganta inteira e volta. Lá longe, uma patrulha responde com uma trompa.'], { se: { missao: 'OM06', estado: 'ativa', flag: 'om06_onda_fim' }, faz: [{ emite: ['sino_garganta', {}] }, { doc: 'om_doc_sino' }] });

  // OM07 — Aldeia dos Exilados (o Poço Morto), Galerias e Cisterna
  P('OM07', 'aldeia', 'om07_doente1', 27, 'Ouvir a mulher na porta', ['Uma mulher enrolada em dois cobertores, ao sol do meio-dia: "Frio. Sempre frio. As pernas não obedecem desde a lua passada."']);
  P('OM07', 'aldeia', 'om07_doente2', 40, 'Ouvir o velho no banco', ['"O poço, menino. A gente bebe e fica mais cansado. Os bichos não bebem mais dali. Eles sabem."']);
  P('OM07', 'aldeia', 'om07_poco', 23, 'Examinar a água do poço', ['A água do balde não esquenta ao sol. Zero enche o cantil: frio na mão como neve.'], { faz: { da: 'om_amostra_agua' } });
  for (let i = 0; i < 4; i++) E('OM07', 'galerias', 'om07_c' + i, i < 3 ? 'om_umido' : 'om_cria', 14 + i * 6);   // antes do mecanismo do selo (col. 40+)
  add('cisterna', { type: 'fenda', id: 'om07_fenda', tx: 30, ty: 10, nivel: 1, se: ativa('OM07') });
  P('OM07', 'cisterna', 'om07_origem', 24, 'Examinar a parede funda', ['Na parede mais funda da cisterna, uma fissura pequena no ar, do tamanho de uma mão. A água em volta tem uma película escura.', 'Zero anota o que vê para o Véu Branco e enche um frasco da película, sem tocar a fissura.'], { faz: { doc: 'om_doc_poco' } });

  // OM08 — Porão da Fornalha Aron e Forja Viva Boamek
  P('OM08', 'vf_forjas', 'om08_parada', 24, 'Examinar a linha de produção parada', ['Os foles parados, o metal endurecido no meio do molde. Os ferreiros saíram correndo: as luvas ficaram em cima da bigorna.', 'Na parede do fundo, uma mancha escura em espiral, fria. Por baixo da grelha do chão, alguma coisa raspa: vem do esgoto.']);
  for (let i = 0; i < 4; i++) E('OM08', 'vf_esgoto', 'om08_c' + i, i % 2 ? 'om_rastejador' : 'om_cria', 16 + i * 7);   // no esgoto sob as forjas: na rua da cidade, não
  P('OM08', 'vf_forjas', 'om08_ferro', 70, 'Recuperar o Ferro de Âncora', ['Um lingote escuro e pesado, com o carimbo do Olho de Ferro e o selo da Ordem: "Encomenda nº 7".'], { faz: { da: 'om_ferro_ancora' } });
  V.NPCS.om08_hadrim = Object.assign({}, V.NPCS.bm_forjador || { spr: 'bruto', name: 'Mestre Forjador Hadrim Boamek', h: 118 });
  add('bm_forja', { type: 'pessoa', id: 'om08_hadrim', npc: 'om08_hadrim', tx: 34, ty: 10, falas: 'om08_hadrim', face: -1, se: ativa('OM08') });
  V.FALAS.om08_hadrim = [
    { se: { missao: 'OM08', estado: 'ativa', item: 'om_ferro_ancora' }, linhas: L('O ferro dos Aron. Finalmente. Dois Seladores Onsep estão esperando no canto, com as runas.', 'Fique e olhe. Ninguém aprende forja de longe.'), faz: [{ toma: 'om_ferro_ancora' }, { flag: 'om08_ferro_entregue' }] },
    { linhas: L('Sem o ferro, não tem âncora. Sem âncora, não tem conversa.') },
  ];
  P('OM08', 'bm_forja', 'om08_bigorna', 28, 'Acompanhar a forja da âncora', ['Hadrim bate o ferro dos Aron na bigorna dos Boamek. Os dois Seladores gravam as runas no metal ainda vermelho.', 'Três clãs numa peça só. A âncora esfria, escura, com um brilho verde nas runas.'], { se: { missao: 'OM08', estado: 'ativa', flag: 'om08_ferro_entregue' }, faz: { doc: 'om_doc_ancora' } });

  // OM09 — Penhascos dos Ninhos: escolta do Guardião
  V.NPCS.om09_aurelio = { spr: 'herbalista', filtro: 'grayscale(0.85) brightness(1.2)', name: 'Irmão Aurelio, Guardião do Véu', h: 98 };
  add('re_a2', { type: 'protegido', id: 'om09_aurelio', npc: 'om09_aurelio', tx: 10, ty: 10, ate: 112, hp: 220, se: ativa('OM09'), chegou: 'om09_chegou', falas: 'om09_aurelio' },
    { type: 'onda', id: 'om09_onda', tx: 112, ty: 10, se: ativa('OM09'), gatilho: 'om09_chegou', ondas: [[['om_lobo', 2]], [['om_rastejador', 2]], [['om_cria', 3]]], prefixo: 'om09_c', fim: 'om09_onda_fim' });
  for (let i = 0; i < 3; i++) E('OM09', 're_a2', 'om09_n' + i, i === 2 ? 'om_rastejador' : 'om_lobo', 40 + i * 20);
  V.FALAS.om09_aurelio = [{ uma: true, linhas: L('Você é o garoto do Executor. Bom. Vá na frente. Eu sigo os seus passos, não os meus.', 'A torre fica no fim dos penhascos. Lá eu leio. Enquanto eu leio, ninguém me interrompe.') }, { linhas: L('Siga. A pedra está esperando.') }];
  P('OM09', 're_a2', 'om09_leitura', 114, 'Receber a leitura do Guardião', ['O Irmão Aurelio passa as mãos pela pedra da torre soterrada, de olhos fechados.', '"Estas torres escutam o selo. A pedra tremeu três vezes este ano." Ele lacra o resto num envelope e entrega a Zero a parte autorizada.'], { se: { missao: 'OM09', estado: 'ativa', flag: 'om09_onda_fim' }, faz: { doc: 'om_doc_guardiao' } });

  // OM10 — as três cicatrizes e a mesa do Conselho
  P('OM10', 'vf_esgoto', 'om10_c1', 76, 'Examinar a mancha na pedra', ['Uma mancha escura em espiral, fria, na parede do esgoto. Zero lasca um pedaço da pedra.'], { faz: { da: 'om_cicatriz_1' } });
  P('OM10', 're_a1', 'om10_c2', 104, 'Examinar a mancha na pedra', ['A mesma espiral escura, numa coluna caída das ruínas. Zero lasca um pedaço.'], { faz: { da: 'om_cicatriz_2' } });
  P('OM10', 'est_a', 'om10_c3', 20, 'Examinar a mancha na pedra', ['A mesma espiral, numa pedra alta à beira da estrada. A mesma frieza. Zero lasca um pedaço.'], { faz: { da: 'om_cicatriz_3' } });
  add('or_conselho', ponto('om10_comparar', 40, 'Comparar as três pedras no mapa', ['Zero coloca as três pedras sobre o mapa, cada uma no seu lugar. Puxa um fio de uma à outra.', 'As três estão na mesma linha reta. O fio passa delas e continua. Para o Sul.'],
    { se: { missao: 'OM10', estado: 'ativa', objs: ['OM10', ['c1', 'c2', 'c3']] }, faz: [{ toma: 'om_cicatriz_1' }, { toma: 'om_cicatriz_2' }, { toma: 'om_cicatriz_3' }, { doc: 'om_doc_cicatrizes' }] }));

  // OM11 — Arquivo da Ordem: três lacres e a estante proibida
  P('OM11', 'or_arquivo', 'om11_indice', 26, 'Consultar o índice (seção dos Juramentos)', ['Seção dos Juramentos: corredor do fundo. Três lacres na grade: vermelho, verde e violeta.', 'Anotação do Arquivista: "A ordem é a do juramento: primeiro quem forja, depois quem sela, por fim quem cala."']);
  add('or_arquivo', { type: 'runa', id: 'om11_lacres', tx: 36, ty: 10, se: ativa('OM11'), ordem: [2, 3, 1], passo: 4, cores: ['#7a1c1c', '#2f6a3a', '#4a2f6a'], rotulos: ['Lacre vermelho (Boamek)', 'Lacre verde (Onsep)', 'Lacre violeta (Koani)'], certa: [0, 1, 2], ok: 'om11_lacres_ok' });
  P('OM11', 'or_arquivo', 'om11_registro', 46, 'Copiar o registro autorizado', ['Na seção dos Juramentos, a folha com o carimbo do General Onsep. Zero copia só ela.'], { se: { missao: 'OM11', estado: 'ativa', flag: 'om11_lacres_ok' }, faz: { doc: 'om_doc_juramentos' } });
  P('OM11', 'or_arquivo', 'om11_proibida', 58, 'Olhar a estante do selo vermelho', ['Uma estante fechada com selo vermelho de cera e uma corrente. Atrás do vidro, um livro grosso sem título: o Livro dos Ecos Eternos.', 'A mão de Zero chega a subir. Ele a abaixa. Não é para ele.']);

  // OM12 — Câmara dos Registros (ruínas sob o Campo)
  for (let i = 1; i <= 2; i++) P('OM12', 'ruinas_d', 'om12_braseiro' + i, i === 1 ? 14 : 58, 'Acender o braseiro', ['Zero acende o braseiro antigo. A luz bate na parede e as inscrições aparecem, como se tivessem esperado por ela.'], { faz: { flag: 'om12_b' + i } });
  for (let i = 0; i < 3; i++) E('OM12', 'ruinas_d', 'om12_c' + i, i === 2 ? 'om_ceifador' : 'om_rastejador', 30 + i * 8);
  const ins = [['om12_i1', 22, '...as Valquírias desceram e o céu ficou branco por sete dias. Contra elas, o Lord das Trevas e o exército sem fim...'], ['om12_i2', 32, '...Asmerya ergueu a ... e disse que o selo pedia um preço...'],
    ['om12_i3', 42, '...o preço foi pago por quem ... (a pedra foi raspada) ... e a luz desceu para dentro da terra...'], ['om12_i4', 50, '...os Minaga guardaram o portão do Sul enquanto o selo fechava. Do que sobrou da guerra nasceram as linhagens: cada clã, um eco do que viu...']];
  for (const [id, tx, t] of ins) P('OM12', 'ruinas_d', id, tx, 'Copiar a inscrição', ['A inscrição aparece à luz dos braseiros, gasta:', '"' + t + '"', 'Zero copia o que dá.'], { se: { missao: 'OM12', estado: 'ativa', flag: ['om12_b1', 'om12_b2'] } });
  P('OM12', 'ruinas_d', 'om12_copia', 66, 'Reunir as cópias', ['Zero junta as quatro cópias numa folha só, na ordem da parede.'], { se: { missao: 'OM12', estado: 'ativa', obj: ['OM12', 'inscricoes'] }, faz: { doc: 'om_doc_ecos' } });

  // OM13 — Fortaleza Fozag: Ala dos Registros e Biblioteca
  P('OM13', 'fort_d', 'om13_gaveta', 20, 'Examinar as gavetas', ['Gavetas de registro abertas e fechadas de novo, fora de ordem. Quem mexeu conhecia o arquivo, mas não a ordem da Casa.']);
  P('OM13', 'fort_d', 'om13_armario', 34, 'Examinar o armário de pastas', ['Um vão entre as pastas, do tamanho de uma pasta grossa. A poeira em volta foi limpa com a manga.']);
  P('OM13', 'fort_d', 'om13_janela', 52, 'Examinar a janela alta', ['A grade da janela foi solta por dentro e recolocada. Marca de luva de couro no parapeito.']);
  P('OM13', 'fort_biblioteca', 'om13_estante', 30, 'Examinar a estante falsa', ['Atrás da estante falsa da biblioteca, no vão onde a passagem começa, a pasta que sumiu, embrulhada em lona.'], { faz: [{ doc: 'om_doc_mascara' }, { flag: 'om13_pasta' }] });
  add('fort_biblioteca', { type: 'onda', id: 'om13_onda', tx: 40, ty: 10, se: ativa('OM13'), gatilho: 'om13_pasta', ondas: [[['om_infiltrado', 2]]], prefixo: 'om13_inf', fim: 'om13_inf_mortos', fuga: 'om13_evitou' });
  V.NPCS.om13_blade = Object.assign({}, V.NPCS.fz_blade || {}, { name: 'Blade' });
  add('fort_d', { type: 'pessoa', id: 'om13_blade', npc: 'fz_blade', tx: 64, ty: 10, falas: 'om13_blade', face: -1, se: { missao: 'OM13', estado: 'ativa', flag: 'fz_reconhecido' } });
  V.FALAS.om13_blade = [{ uma: true, linhas: L('Irmão? Aqui na Ala? ...O pai mandou você.', 'Então eu não vi nada. Nem ninguém de luva de couro descendo a escada da biblioteca hoje cedo.', 'Cuidado.') }, { linhas: L('Eu não vi nada, irmão.') }];

  // OM14 — Subsolo Queimado e Masmorra das Correntes: a sobrevivente
  P('OM14', 're_a3', 'om14_sinal', 60, 'Examinar o grampo de contenção', ['Um grampo de ferro da Ordem cravado na pedra, torto, com uma corda rompida. Uma trilha de sangue segue para baixo.']);
  V.NPCS.om14_ilse = { spr: 'lamina', filtro: 'saturate(0.5) brightness(0.85)', name: 'Batedora Ilse', h: 100 };
  add('re_a4', { type: 'protegido', id: 'om14_ilse', npc: 'om14_ilse', tx: 110, ty: 10, ate: 4, hp: 180, lenta: true, se: ativa('OM14'), segue: 'om14_rota', chegou: 'om14_salva', falas: 'om14_ilse' });
  V.FALAS.om14_ilse = [{ se: { semFlag: 'om14_rota' }, linhas: L('Da Ordem? ...Graças. A perna quebrou. Os outros... voltaram para me buscar e não chegaram.', 'A saída está bloqueada por escombros. Se você abrir o caminho, eu me arrasto atrás de você.') }, { linhas: L('Vá na frente. Eu sigo. Não me deixe para trás.') }];
  P('OM14', 're_a4', 'om14_escombros', 96, 'Remover os escombros', ['Zero empurra pedra por pedra até abrir uma passagem baixa. Atrás, o corredor de volta.', 'Do outro lado, algo se mexe no escuro.'], { faz: { flag: 'om14_rota' } });
  add('re_a4', { type: 'onda', id: 'om14_onda', tx: 60, ty: 10, se: ativa('OM14'), gatilho: 'om14_rota', ondas: [[['om_rastejador', 2]], [['om_rastejador', 1], ['om_ceifador', 1]]], prefixo: 'om14_c', fim: 'om14_onda_fim', pos: [40, 52, 64, 76] });
  P('OM14', 're_a4', 'om14_relato', 6, 'Ouvir o relato da Ilse', ['Na saída, a batedora Ilse encosta na parede e conta o que viu.'], { se: { missao: 'OM14', estado: 'ativa', flag: 'om14_salva' }, faz: { doc: 'om_doc_sobrevivente' } });

  // OM15 — Arquivo Koani, telhados, esgotos e o Distrito Escondido. O General Koani abre o Arquivo dos Sussurros
  for (const sid in R) for (const e of R[sid].entities) if (e.to === 'ko_arquivo' && e.se) e.se = [].concat(e.se, [ativa('OM15')]);
  P('OM15', 'ko_arquivo', 'om15_prateleira', 22, 'Examinar a prateleira vazia', ['Na prateleira das pastas violetas, um vão. O lacre de uma pasta vizinha foi rompido e refeito: a cera nova é de outra cor.']);
  P('OM15', 'ko_arquivo', 'om15_janela', 36, 'Examinar a claraboia', ['A claraboia do arquivo tem uma corda de seda presa por fora. Quem entrou, veio pelos telhados.']);
  P('OM15', 'ko_arquivo', 'om15_livro_visitas', 10, 'Ler o livro de visitas', ['O livro de visitas do Arquivo: na noite do sumiço, uma linha a mais, sem nome, só um carimbo de acesso da Ordem.', 'Um carimbo de acesso que só quem trabalha no Palácio tem.']);
  P('OM15', 'vf_telhados', 'om15_pegada', 50, 'Examinar a pegada no telhado', ['Pegada de bota fina no limo do telhado, indo para a escada dos esgotos.']);
  P('OM15', 'vf_esgoto', 'om15_lacre', 90, 'Examinar o pedaço de cera', ['Um pedaço de cera violeta no chão do esgoto, perto da passagem para o Distrito Escondido.']);
  P('OM15', 'vf_mercado', 'om15_relatorio', 40, 'Pegar o relatório escondido', ['Num caixote marcado de sal, embaixo de sacos vazios, o relatório roubado.'], { faz: [{ da: 'om_relatorio_roubado' }, { doc: 'om_doc_relatorio' }] });
  P('OM15', 'vf_mercado', 'om15_orbe', 44, 'Olhar o objeto lacrado (sem tocar)', ['Ao lado do relatório, um orbe escuro de vidro grosso, preso numa gaiola de arame com selos. Dentro, uma névoa que gira contra o sentido do mundo.', 'Regra de Ouro: jamais tocar num artefato sem permissão. Zero marca o lugar com giz para a Ordem e se afasta.']);
  for (let i = 0; i < 2; i++) add('vf_mercado', { type: 'vigia', id: 'om15_vigia' + i, npc: 'mascarado', nome: 'Vigia do Distrito', tx: 20 + i * 18, ty: 10, de: 14 + i * 18, ate: 24 + i * 18, alcance: 170, se: ativa('OM15'),
    pego: { diz: 'O vigia apita. Zero sai pela escada dos esgotos antes que juntem mais gente.', sala: ['vf_esgoto', Object.keys((R.vf_esgoto || {}).spawns || { inicio: 1 })[0]] } });

  // OM16 — Subsolo Queimado: a Fenda que Respira
  add('re_a3', { type: 'fenda', id: 'om16_fenda', tx: 96, ty: 10, nivel: 3, respira: true, se: ativa('OM16') });
  P('OM16', 're_a3', 'om16_origem', 90, 'Observar a ruptura', ['A fenda abre e fecha, devagar: quatro tempos para dentro, seis para fora. O ar inteiro do subsolo respira junto.']);
  for (let i = 1; i <= 3; i++) P('OM16', 're_a3', 'om16_raiz' + i, [78, 104, 118][i - 1], 'Examinar o ponto de concentração', ['Uma veia escura no chão, grossa como um braço, que pulsa no ritmo da fenda. Uma das raízes dela.']);
  for (let i = 0; i < 4; i++) E('OM16', 're_a3', 'om16_c' + i, i % 2 ? 'om_ceifador' : 'om_rastejador', 62 + i * 4);   // no chão plano, antes do morro (col. 79–91)
  add('re_a3', { type: 'onda', id: 'om16_onda', tx: 110, ty: 10, se: ativa('OM16'), gatilho: { obj: ['OM16', 'guardas'] }, ondas: [[['om_casca', 1]]], prefixo: 'om16_casca', fim: 'om16_casca_fim', pos: [112] });
  P('OM16', 're_a3', 'om16_nucleo', 112, 'Recolher o núcleo', ['Onde a Casca caiu, um caroço escuro que pulsa como quem respira. Zero o lacra em três camadas de pano.'], { se: { missao: 'OM16', estado: 'ativa', obj: ['OM16', 'casca'] }, faz: [{ da: 'om_amostra_respira' }, { doc: 'om_doc_respira' }] });

  // OM17 — Portões da Capital: o cerco
  P('OM17', 'est_d', 'om17_barreira', 20, 'Erguer a barreira Boamek', ['Zero puxa a alavanca: estacas de ferro Boamek sobem do chão diante do portão.']);
  P('OM17', 'est_d', 'om17_runa', 40, 'Acender a runa Onsep', ['A runa de contenção no pilar acende, verde. As criaturas vão sentir.']);
  P('OM17', 'est_d', 'om17_vigia', 60, 'Dar o sinal aos vigias Koani', ['Zero acena com a tocha. Lá em cima, nos muros, três sombras respondem: os vigias Koani.']);
  for (let i = 1; i <= 3; i++) P('OM17', 'est_d', 'om17_civil' + i, [12, 30, 52][i - 1], 'Mandar o civil entrar', ['"Para dentro dos portões, agora. Sem bagagem."', 'O viajante obedece ao menino de dez anos sem discutir.']);
  add('est_d', { type: 'alvo_defesa', id: 'om17_mec', tx: 72, ty: 10, hp: 900, nome: 'Mecanismo de contenção do portão', se: ativa('OM17'), caiu: 'om17_mec_caiu' },
    { type: 'onda', id: 'om17_onda', tx: 72, ty: 10, se: ativa('OM17'), gatilho: { objs: ['OM17', ['defesas', 'civis']] }, ondas: [[['om_cria', 3]], [['om_lobo', 3]], [['om_rastejador', 3], ['om_cria', 1]], [['om_ceifador', 2], ['om_lobo', 2]]], prefixo: 'om17_c', fim: 'om17_onda_fim', alvo: 'om17_mec', pos: [54, 58, 62, 50] });

  // OM18 — o Núcleo Antigo sob os Esgotos de Valfendra (sala nova)
  const grid = V.gradeSala, fill = V.preenche;
  if (grid && R.vf_esgoto) {
    const w = 100, g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1);
    R.om_nucleo = { id: 'om_nucleo', name: 'Núcleo Antigo sob Valfendra', scenario: 61, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', tiles: 'masmorra', noProps: true, wind: 0, dark: 0.55, audio: 'galerias_esgoto', nevoa: '60,30,80',
      spawns: { de_esgoto: { tx: 3, ty: 10, face: 1 } }, entities: [{ type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'vf_esgoto', spawn: 'de_nucleo', label: 'Subir: Esgotos de Valfendra' },
        { type: 'movel', peca: 'mobilia_coluna_03', tx: 30, ty: 10, h: 230 }, { type: 'movel', peca: 'mobilia_coluna_03', tx: 54, ty: 10, h: 230 }, { type: 'movel', peca: 'mobilia_coluna_03', tx: 78, ty: 10, h: 230 },
        { type: 'castical', id: 'nuc_cs1', tx: 10, ty: 10, sobe: 2.3, peca: 'castical_tres' }, { type: 'castical', id: 'nuc_cs2', tx: 90, ty: 10, sobe: 2.3, peca: 'castical_tres' }] };
    R.vf_esgoto.entities.push({ type: 'predio', id: 'pv_nucleo', tx: 100, ty: 10, to: 'om_nucleo', spawn: 'de_esgoto', label: 'Grade antiga (para baixo)', forma: 'alcapao', se: [ativa('OM18'), { missao: 'OM18', estado: 'feita' }],
      texto: 'Uma grade de ferro antigo no chão do esgoto, com um selo da Ordem em cima. Sem mandato, ela não se abre.' });
    R.vf_esgoto.spawns.de_nucleo = { tx: 100, ty: 10, face: -1 };
    if (V.CENARIOS) {} // o Núcleo conta como parte dos Esgotos (cenário 61)
  }
  add('om_nucleo', { type: 'runa', id: 'om18_acesso', tx: 14, ty: 10, se: ativa('OM18'), ordem: [3, 1, 2], passo: 3, rotulos: ['Canal do Norte', 'Canal do Leste', 'Canal do Sul'], certa: [1, 2, 0], ok: 'om18_acesso_ok' },
    ponto('om18_dica', 8, 'Ler a inscrição da entrada', ['Gravado na pedra: "A água entra pelo Leste, desce pelo Sul e sobe pelo Norte."'], { se: ativa('OM18') }));
  add('om_nucleo', { type: 'onda', id: 'om18_onda', tx: 54, ty: 10, se: ativa('OM18'), gatilho: 'om18_acesso_ok', ondas: [[['om_componente', 3]]], prefixo: 'om18_comp', fim: 'om18_comp_fim', pos: [30, 54, 78] },
    { type: 'onda', id: 'om18_onda2', tx: 88, ty: 10, se: ativa('OM18'), gatilho: { obj: ['OM18', 'componentes'] }, ondas: [[['om_guardia', 1]]], prefixo: 'om18_guardia', fim: 'om18_guardia_fim', pos: [88] });
  P('OM18', 'om_nucleo', 'om18_pilar', 66, 'Ler o mapa gravado no pilar', ['Num pilar, um mapa de pontos ligados por linhas. Valfendra é um ponto. A linha das Três Cicatrizes passa por aqui e segue para o Sul.'], { se: { missao: 'OM18', estado: 'ativa', obj: ['OM18', 'guardia'] }, faz: { doc: 'om_doc_nucleo' } });

  // OM19 — a reunião e a última contenção no Subsolo Queimado
  add('or_conselho', { type: 'cena_om', id: 'om19_reuniao', tx: 36, ty: 10, se: ativa('OM19'), cena: 'om19' }, { type: 'cena_om', id: 'om20_reuniao', tx: 36, ty: 10, se: ativa('OM20'), cena: 'om20' });
  add('re_a3', { type: 'fenda', id: 'om19_fenda', tx: 96, ty: 10, nivel: 3, respira: true, se: ativa('OM19') });
  for (let i = 1; i <= 3; i++) P('OM19', 're_a3', 'om19_aux' + i, [70, 84, 116][i - 1], 'Ativar o mecanismo auxiliar', ['Zero gira a manivela do mecanismo auxiliar dos Seladores. Uma runa verde acende no chão.']);
  V.NPCS.om19_selador = { spr: 'herbalista', filtro: 'hue-rotate(80deg) saturate(0.6)', name: 'Selador Onsep', h: 96 };
  add('re_a3', { type: 'protegido', id: 'om19_sel1', npc: 'om19_selador', tx: 88, ty: 10, hp: 260, fixo: true, se: ativa('OM19') }, { type: 'protegido', id: 'om19_sel2', npc: 'om19_selador', tx: 102, ty: 10, hp: 260, fixo: true, se: ativa('OM19') });
  P('OM19', 're_a3', 'om19_ancoragem', 92, 'Instalar a Âncora de Contenção', ['Zero crava a âncora no ponto de ancoragem. Os Seladores amarram as runas nela. O chão para de tremer por um segundo, e volta.'],
    { se: { missao: 'OM19', estado: 'ativa', item: 'om_ancora', obj: ['OM19', 'auxiliares'] }, faz: [{ toma: 'om_ancora' }, { flag: 'om19_ancorado' }] });
  add('re_a3', { type: 'onda', id: 'om19_onda', tx: 95, ty: 10, se: ativa('OM19'), gatilho: 'om19_ancorado', ondas: [[['om_rastejador', 3]], [['om_ceifador', 2], ['om_cria', 2]], [['om_lobo', 3], ['om_rastejador', 2]], [['om_ceifador_elite', 1], ['om_ceifador', 2]]], prefixo: 'om19_c', fim: 'om19_onda_fim' });
  P('OM19', 're_a3', 'om19_selo', 98, 'Concluir a sequência de contenção', ['Os Seladores cantam a última runa. A fenda solta o ar uma última vez e para no meio do fôlego, aberta e quieta.', 'Não fechou. Dormiu.'], { se: { missao: 'OM19', estado: 'ativa', flag: 'om19_onda_fim' }, faz: { doc: 'om_doc_contencao_final' } });

  // OM20 — avaliação e simulação no Pátio de Treino
  add('or_patio', { type: 'alvo_defesa', id: 'om20_estandarte', tx: 50, ty: 10, hp: 700, nome: 'Estandarte da Simulação', se: ativa('OM20'), caiu: 'om20_estandarte_caiu', estandarte: true },
    { type: 'onda', id: 'om20_onda', tx: 50, ty: 10, se: { missao: 'OM20', estado: 'ativa', flag: 'om20_avaliacao_ok' }, gatilho: 'om20_sim_inicia', ondas: [[['om_sim_escudeiro', 2]], [['om_sim_lamina', 2], ['om_sim_escudeiro', 1]], [['om_sim_lamina', 3]]], prefixo: 'om20_s', fim: 'om20_sim_fim', alvo: 'om20_estandarte', area: 22, abandono: 'om20_abandonou' },
    ponto('om20_sim_placa', 44, 'Começar a simulação', ['O Instrutor-Chefe: "Proteja o estandarte. Não saia de perto dele. Três ondas. Os Generais estão olhando da varanda."'], { se: { missao: 'OM20', estado: 'ativa', flag: 'om20_avaliacao_ok', semFlag: 'om20_sim_ok' }, faz: { flag: 'om20_sim_inicia', tira: ['om20_estandarte_caiu', 'om20_abandonou', 'om20_sim_fim'] } }));

  // a Carruagem da Ordem (na Colina): leva aos lugares que Zero já conhece e que as operações pedem
  V.NPCS.or_cocheiro = { spr: 'carroceiro', filtro: 'brightness(0.6) saturate(0.5)', name: 'Cocheiro da Ordem', h: 96 };
  add('or_colina', { type: 'pessoa', id: 'or_cocheiro', npc: 'or_cocheiro', tx: 12, ty: 10, face: 1, falas: 'or_cocheiro', carruagem: true });
  V.FALAS.or_cocheiro = [{ linhas: L('A Carruagem da Ordem leva a quem tem mandato. Para onde?') }];
  V.CARRUAGEM = [
    { sala: 'est_d', spawn: null, nome: 'Portões da Capital' }, { sala: 'est_a', spawn: null, nome: 'Fim do Deserto' }, { sala: 'campo', spawn: null, nome: 'Campo de Descarte' },
    { sala: 'garganta', spawn: null, nome: 'Garganta do Sino', se: [{ flag: 'carruagem_garganta' }, { missao: 'OM06', estado: 'ativa' }] }, { sala: 'aldeia', spawn: null, nome: 'Aldeia dos Exilados (o Poço Morto)' },
    { sala: 're_a3', spawn: 'inicio', nome: 'Subsolo Queimado (Área de Caça do Leste, Andar 3)' },
    { sala: 'fort_a', spawn: null, nome: 'Fortaleza Fozag', se: { flag: 'fz_reconhecido' } }, { sala: 'or_colina', spawn: 'inicio', nome: 'Palácio da Ordem (volta)' },
  ];

  if (V.LORE_BONUS) {
    V.LORE_BONUS.FALAS = (V.LORE_BONUS.FALAS || []).concat(['or_oficial_op', 'or_john', 'om02_tavin', 'om05_john', 'om08_hadrim', 'om09_aurelio', 'om13_blade', 'om14_ilse', 'or_cocheiro', 'ludo_ordem', 'drakar_ordem', 'rokan_ordem', 'vex_ordem']);
    V.LORE_BONUS.MISSOES = (V.LORE_BONUS.MISSOES || []).concat(V.DOSSIE.ids);
    V.LORE_BONUS.DOCS = (V.LORE_BONUS.DOCS || []).concat(Object.keys(V.DOCS).filter((k) => /^om_/.test(k)));
  }
})(window.V);
