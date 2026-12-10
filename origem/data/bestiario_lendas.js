window.V = window.V || {};
// Lendas do Bestiário (versão 2.8.2, pedido do autor). Uma por criatura; aparece na Biblioteca quando Zero já viu
// a criatura. Fontes:
//   - "Dossiês da Guarda": inspiradas no Bestiário dos documentos do autor (Lorebook: Carniçal Vazio, Vermar, Ralgar,
//     Murnak, Grivok, Narthul, Kraiven, Thalmos, Thermoth, Neroth, Bluthion, Guardião Onírico, Krolth, Vezkar, Yshnar,
//     Abominação das Trevas, Corrupção Vital dos demônios do Lord das Trevas, as Fendas e o Véu);
//   - "Lenda local — <lugar>": o que se conta nos vilarejos de perto (Aldeia dos Exilados, Poço Morto, Vila do Junco,
//     Povoado da Escarpa, Fazenda, Acampamento Rubro), para o que os documentos não dizem;
//   - "Caderno do Caçador": anotações dos caçadores da Torre de Caça da Guarda;
//   - "Dito de taverna": o que se fala dos lutadores do Torneio.
// Cânone: nada da vida de Zero depois dos 10 anos; a verdade sobre os Fozag e Goraka só como sombra (ninguém sabe);
// Nokarion, as Valquírias, o Véu, Val'Zaruun, os Minaga e os clãs como os documentos contam.
(function (V) {
  'use strict';
  const DG = 'Dossiês da Guarda', CC = 'Caderno do Caçador', DT = 'Dito de taverna';
  const LL = (l) => 'Lenda local — ' + l;
  const L = {};
  const p = (k, de, t) => { L[k] = { de, t }; };

  // ---------- Campo de Descarte, Garganta, Desfiladeiro ----------
  p('lobo_demonio', DG, 'Os Dossiês chamam de Ralgar o lobo de ossos das montanhas sombrias. Na Aldeia dos Exilados dizem que estes são os filhotes que desceram: magros, de costela à mostra, seguindo o cheiro de sangue por léguas. Uma matilha nunca ataca de frente; espera o ferido ficar para trás.');
  p('carniceiro', DG, 'Os Dossiês falam dos Carniçais Vazios, demônios menores que passaram por fendas antigas e ficaram presos deste lado. Os velhos do Campo juram que o Carniceiro só come o que já está morto — e que, quando falta morto, ele espera.');
  p('chorador', DG, 'Parente distante do Guardião Onírico: um choro de criança no escuro, para atrair quem tem pena. Na Garganta do Sino as mães tapam o ouvido dos filhos à noite. Quem segue o choro acha só a boca.');
  p('tecela', LL('Aldeia dos Exilados'), 'As velhas da Aldeia contam que a Tecelã foi uma costureira que fez fio da própria pele para pagar uma dívida. A teia dela é morna. Quem acorda enrolado nela não acorda de novo.');
  p('gestante', LL('Aldeia dos Exilados'), 'Ninguém sabe o que ela carrega. Os exilados dizem que é a fome do Campo inteiro, guardada para o inverno. Nunca se viu uma Gestante dar à luz; só se viu o que sai quando ela é rasgada.');
  p('coisa_agua', LL('Aldeia do Poço Morto'), 'O Poço Morto já foi o poço bom da região. Depois que a Coisa subiu, a água ficou salgada de sangue e a aldeia ficou com o nome. Os Dossiês a comparam a Thermoth, o ser das trevas líquidas: fundo, paciente, e sempre com sede.');
  p('colosso', LL('Cavernas da Carniça'), 'Os caçadores que voltaram da Carniça falam do Alfa como se falassem de um rei. Ele não caça: os outros caçam para ele. Dizem que deixa um sobrevivente de propósito, para que a história chegue às aldeias e ninguém mais desça.');
  p('descarnado', DG, 'Carniçal Vazio dos Dossiês: perdeu a pele para o vento do deserto e não percebeu. Fogo e corte limpo o derrubam. Os soldados do Complexo de Observação riem dele em voz alta e baixam a voz quando escurece.');
  p('ceifador', DG, 'Os Dossiês o põem entre as crias que atravessaram fendas pequenas: garras longas como foices, feitas para colher. Nas Dunas das Areias Cortantes contam que ele aprendeu a andar ouvindo os soldados marcharem — e anda no mesmo passo deles.');
  p('aranha_ossos', DG, 'Murnak, o bestial de ossos vivos, é o pai de todas, segundo os Dossiês. Na Aldeia dos Exilados ensinam às crianças a contar as patas antes de chegar perto: se faltar uma, ela está fingindo de morta.');

  // ---------- gente do Clã Fozag ----------
  p('soldado_fozag', LL('Terras de Provação'), 'Nas Terras de Provação o soldado Fozag é a primeira coisa que se aprende a temer. Os moradores dizem que eles não falam o nome de onde vieram, só o número do turno. Ninguém pergunta o que guardam no Campo de Descarte.');
  p('mestre_fozag', DT, 'Dizem nas tavernas que um Mestre Fozag dobra papel enquanto conversa, sem olhar as mãos, e que no fim da conversa o papel virou uma lâmina. O Origami é a base de todas as técnicas de Valfendra; nos Fozag, ele vira outra coisa.');
  p('comandante_fozag', LL('Fortaleza das Sombras Esquecidas'), 'O Comandante não sai da Fortaleza das Sombras Esquecidas. Quem serviu lá conta que ele sabe o nome de todos os soldados e de nenhuma criança. Para o clã, é a máscara dividida ao meio: o que mostra e o que esconde.');
  p('escudeiro_fozag', LL('Terras de Provação'), 'O Escudeiro é o Fozag que ainda não ganhou a lâmina. Os moradores dizem que é o mais perigoso, porque ainda tem algo a provar. O escudo dele traz a máscara do clã pintada pela metade.');
  p('lamina_fozag', DT, 'Lâmina é título, não posto. Nas tavernas se diz que só recebe o nome quem já usou o Mimetismo do clã em luta de verdade, copiando o golpe do inimigo antes do segundo golpe. Os Fozag não confirmam nem negam.');
  p('bruto_fozag', LL('Terras de Provação'), 'O Bruto é o Fozag que o clã não conseguiu afinar: forte demais para a sutileza do Origami, teimoso demais para ser mandado embora. Os soldados contam que eles lutam melhor quando estão com fome.');
  p('cavaleiro_fozag', DT, 'O cavaleiro Fozag é raro: o clã prefere sombra a cavalo. Quando aparece, é porque alguém importante está sendo escoltado — ou caçado. Os mercadores da Estrada aprendem a sair do caminho antes de ver a cor da capa.');

  // ---------- cavernas, ruínas, laboratório ----------
  p('tecelao_gore', DG, 'Os Dossiês ligam o Tecelão de Carne aos Demônios do Necromante, que costuram ossos com correntes. Este costura com o que acha. Os caçadores dizem que cada pedaço dele foi de um bicho diferente — e que alguns não eram bichos.');
  p('rastejador', DG, 'Yshnar, o demônio rastejante das planícies sombrias, segundo os Dossiês. Não tem pressa porque não tem para onde ir: rasteja onde a luz não alcança e espera a luz ir embora.');
  p('rastejador_osso', DG, 'Um Yshnar que comeu ossos demais e ficou com eles por fora. Nas Ruínas do Sul, os Ecos Minaga, dizem que ele rói as pedras dos túmulos procurando um nome que perdeu.');
  p('casca_roxa', DG, 'Grivok e Narthul, os guardiões das ruínas antigas e sagradas dos Dossiês, deixaram herdeiros. A Casca Roxa guarda as Ruínas do Sul há mais tempo do que os clãs existem. Os Vanberk dizem que ela não protege o lugar: protege o que está enterrado nele, e só abre passagem para o sangue certo.');
  p('coletivo', LL('Laboratório Fozag'), 'Ninguém fora do Laboratório deveria saber que o Coletivo existe. Os poucos que viram falam de muitas vozes numa garganta só, e de uma palavra que todas repetem. Os papéis do Setor de Contenção chamam isso de "resultado parcial".');
  p('aranha_braco', DG, 'Vermar, a aranha gigante do pântano venenoso, ensinou o caminho; o resto foi mão humana. Os exilados dizem que Braços-Aranha anda com braços de gente, e que nas noites de lua ela acena.');
  p('dama_aranha', LL('Ruínas do Sul'), 'A Dama Rastejante tem o rosto calmo de uma senhora em velório. Nas Ruínas do Sul contam que ela era a carpideira dos Minaga e que nunca parou de chorar os mortos — só mudou o jeito de chorar.');
  p('construto_lab', LL('Laboratório Fozag'), 'Construto é o que o Laboratório faz quando a carne não serve. Engrenagem, runa apagada e um pedaço de algo vivo no meio. Os soldados da Fortaleza chamam de "o que sobrou do Mimetismo" e mudam de assunto.');
  p('mutante_lab', LL('Laboratório Fozag'), 'Os guardas das Celas Inferiores falam pouco do Mutante. O que dizem: que ele tem nome escrito na pulseira, que o nome está riscado, e que ele ainda atende quando chamam.');
  p('morcego_fungo', DG, 'Thalmos, o ser voador das neblinas, é parente rico; o Morcego Fúngico é o primo pobre da Carniça. O fungo cresce nas asas e o morcego dorme de dia sem perceber que está sendo comido. Quem respira o pó dele sonha com cavernas.');
  p('inseto_umido', LL('Esgotos de Valfendra'), 'Nos Esgotos de Valfendra dizem que a Mosca Úmida nasce do que a cidade joga fora. Onde há uma, há um morto que ninguém foi buscar.');
  p('aranha_umida', DG, 'Uma Vermar das águas paradas, menor e mais esperta. Os Dossiês avisam: a teia dela fica embaixo d\'água, e quem cai no canal não volta à tona.');
  p('demonio_umido', DG, 'Neroth, o demônio da floresta negra dos Dossiês, desceu para as cavernas quando as árvores secaram. Ficou úmido, pálido e com raiva. Na Carniça dizem que ele imita o barulho de goteira para os caçadores pararem e escutarem.');
  p('aracnideo_fungo', LL('Cavernas da Carniça'), 'O fungo não mata o Aracnídeo: anda com ele. Os caçadores da Carniça juram que o fungo é que escolhe a presa. Nunca durma onde o chão brilha.');

  // ---------- deserto ----------
  p('besta_voadora', DG, 'Kraiven, a fera alada carnívora dos céus do norte, segundo os Dossiês, desceu atrás das caravanas. Na Provação dizem que ela segue quem anda sozinho no deserto e conta os passos dele: quando ele tropeça, ela desce.');
  p('inseto_deserto', LL('Acampamento Rubro'), 'A Vespa do Deserto faz ninho no casco das feras mortas. No Acampamento Rubro ensinam: se ouvir o zumbido e não vir a vespa, já é tarde. O ferrão seco ainda serve, e o Guarda paga por ele.');
  p('criatura_voadora', DG, 'As Gárgulas da Fenda dos Ventos, dizem os Dossiês, eram estátuas de vigia que as Valquírias deixaram para olhar o Véu. Com o tempo esqueceram o que vigiavam e começaram a vigiar quem passa.');
  p('fera_deserto', LL('Terras de Provação'), 'A Fera das Dunas é o primeiro troféu de quem quer ser alguém na Provação. As crianças desenham a fera nas paredes antes de saber escrever. Fareja sangue a uma duna de distância e não esquece o rastro.');
  p('leviata', LL('Aldeia do Poço Morto'), 'Os anciãos do Poço Morto contam que a Coisa na Água é antiga como o Véu: uma das sombras de Nokarion que escapou pelo lado molhado do mundo. A aldeia jogava oferendas no poço. Um dia jogaram uma criança. O poço secou na semana seguinte e a Coisa ficou.');
  p('fera_marcada', LL('Terras de Provação'), 'A marca na testa da Fera não é cicatriz: é ferro do Clã. Na Provação dizem que os Fozag soltam uma fera marcada a cada geração para ver quem dos jovens volta. Quem volta com o couro dela não precisa mais provar nada a ninguém.');

  // ---------- o Torneio ----------
  p('elysia_onsep', DT, 'Elysia Onsep escreve runas no chão antes de a luta começar, e a arena vira o terreno dela. Nas tavernas do Coliseu dizem que os Onsep fecham os olhos para enxergar melhor — o olho fechado rodeado de lâminas do clã.');
  p('liam_vanires', DT, 'Sangue da Família Vanires: coroa acima de uma espada flamejante. O povo diz que Liam luta como se a cidade inteira estivesse olhando, porque está. A guarda de prata dele foi feita para não deixar passar nada.');
  p('gareth_aron', DT, 'Os Aron são os ferreiros dos clãs: uma forja ardente com duas lâminas cruzadas. Gareth faz as próprias armas e diz que um machado de raio só obedece a quem o forjou. Nas tavernas apostam que ele vai superar até o velho Vex Boamek na forja.');
  p('isis_boamek', DT, 'Os Boamek são martelo contra montanha, mas Isis é a exceção que o clã não comenta: luta com veneno e com paciência. Dizem que ela estuda o adversário por semanas antes do torneio.');
  p('draven_boamek', DT, 'Draven Boamek é o Punho da Ordem, campeão do Torneio de Valfendra. Dizem que ele nunca recusou um desafio limpo e nunca aceitou um sujo. Os meninos do Coliseu treinam imitando o jeito dele de plantar os pés.');
  p('blade_fozag', DT, 'Blade é o filho de Ludo e Agnes, o orgulho da casa Fozag: Origami e Mimetismo desde pequeno. Nas tavernas dizem que ele aprende o golpe do adversário no meio da luta. Quem o conhece de perto diz que, por baixo da sombra, ele ri de verdade.');
  p('kael_koani', DT, 'Kael Koani, o estrategista. Os Koani rasgam o véu e se escondem nas trevas; Kael, dizem, parece estar sempre um passo adiante, como se já tivesse visto a luta antes. Os mais velhos falam de fendas que só os Koani sabem abrir — e mudam de assunto.');

  // ---------- Torre de Caça (cada andar, uma nota de caçador) ----------
  p('tc1_fera', CC, 'Dunas do Descarte, 1º andar. A Guarda soltou feras das dunas dentro do muro para treinar recrutas. Elas cresceram presas e com raiva. Não corra em linha reta: ela fareja o medo.');
  p('tc1_vespa', CC, 'As vespas da Torre fazem ninho nos ossos das feras que os recrutas deixaram para trás. Vá de manhã: à tarde elas estão todas acordadas.');
  p('tc1_carniceiro', CC, 'O Carniceiro do Descarte vive do que a Torre joga fora. Os caçadores velhos dizem que é o mesmo bicho do Campo, só que mais gordo.');
  p('tc1_aranha', CC, 'Esta Aranha de Ossos aprendeu a usar veneno dentro do muro. Leve raiz amarga. Se ela fugir, deixe ir: ela volta com outras.');
  p('tc1_besta', CC, 'A Besta Albina nasceu na sombra da Torre e nunca viu o sol direito. Os caçadores juram que ela enxerga no escuro e se perde ao meio-dia.');
  p('tc1_elite', CC, 'Toda manada tem a que não foge. Esta tem cicatriz de lança de recruta no lombo e não esqueceu.');
  p('tc1_chefe', CC, 'A Matriarca das Dunas é a mãe de quase todas as feras do primeiro andar. A Guarda tentou matá-la três vezes para limpar o andar. Desistiu e transformou a caça dela em prova.');
  p('tc2_aranha', CC, 'Toca Funda, 2º andar. A Aranha Úmida daqui é a mesma da Carniça, trazida em jaulas. Não confie no chão molhado.');
  p('tc2_morcego', CC, 'O Morcego Fúngico da Toca solta pó quando apanha. Os caçadores amarram pano no rosto. Os que não amarram contam sonhos estranhos por uma semana.');
  p('tc2_demonio', CC, 'O Demônio Úmido da Toca imita goteira, igual ao da Carniça. Se o barulho de água chegar mais perto, não é água.');
  p('tc2_tecela', CC, 'A Tecelã Peçonhenta é a que a Aldeia dos Exilados conta nas histórias, só que de verdade. O fio dela queima.');
  p('tc2_aracnideo', CC, 'Esporo claro: o fungo deste aracnídeo é branco e brilha. Os caçadores usam o brilho para achar o caminho de volta. É a única coisa boa que ele dá.');
  p('tc2_elite', CC, 'Um Tecelão de Carne que a Guarda prendeu na Toca. Costura com o que sobra das caçadas. Não deixe corpo para trás.');
  p('tc2_chefe', CC, 'A Tecelã-Mãe teceu a Toca Funda inteira: as paredes são fio velho, duro como pedra. Os caçadores que voltam do fundo dizem que ela fala baixinho, com voz de avó.');
  p('tc3_mosca', CC, 'Oásis Podre, 3º andar. A Mosca do Lodo nasce no pântano que a Guarda deixou apodrecer. Onde ela pousa, a ferida não fecha.');
  p('tc3_rastejador', CC, 'O Rastejador do Lodo é um Yshnar que aprendeu a nadar. Fica debaixo da lama com só os olhos para fora.');
  p('tc3_gestante', CC, 'A Gestante do Oásis carrega lodo em vez de fome. Rasgue de longe.');
  p('tc3_aranha', CC, 'Aranha Ácida: o veneno dela come o couro da bota. Os caçadores do Oásis trocam de bota a cada caçada e ainda assim reclamam.');
  p('tc3_morcego', CC, 'Morcego Branco do Lodo, cego e de ouvido fino. Ande devagar e ele passa por você.');
  p('tc3_elite', CC, 'O Demônio do Lodo é um Neroth que se afogou e voltou. Mais lento, mais pesado, mais bravo.');
  p('tc3_chefe', CC, 'A Coisa do Oásis é filha da Coisa do Poço Morto, dizem os caçadores — ou foi trazida de lá num barril, dizem os guardas, que preferem não falar disso.');
  p('tc4_descarnado', CC, 'Ruínas Soterradas, 4º andar. O Descarnado das Ruínas usa trapos de túnica antiga. Os sábios da Guarda acham que as ruínas são mais velhas que os clãs.');
  p('tc4_chorador', CC, 'Debaixo da areia o choro ecoa e parece vir de todo lado. Tape um ouvido e siga o outro.');
  p('tc4_rastejador', CC, 'O Rastejador Ossudo Antigo tem ossos com runas riscadas. Os Vanberk pagariam caro para saber de quem eram.');
  p('tc4_ceifador', CC, 'Ceifador das Ruínas: colhe em silêncio. As foices dele estão gastas de raspar pedra.');
  p('tc4_gargula', CC, 'Gárgula de Pedra Velha. Era vigia de algum templo debaixo da areia. Ainda vigia, só não sabe mais o quê.');
  p('tc4_elite', CC, 'O maior ceifador das ruínas. Os caçadores dizem que ele tem um ninho de ossos onde guarda as foices dos outros.');
  p('tc4_chefe', CC, 'A Braços-Aranha Rainha mora no altar soterrado. Os braços dela têm anéis. Ninguém quis tirar.');
  p('tc5_besta', CC, 'Fenda dos Ventos, 5º andar. A Besta Alada dos Penhascos mergulha com o vento a favor. Lute de costas para a parede.');
  p('tc5_rastejador', CC, 'Rastejador dos Penhascos, preso às pedras pelas garras. Quando cai, cai junto com você, se puder.');
  p('tc5_carniceiro', CC, 'O Carniceiro dos Penhascos come o que as gárgulas derrubam. É o único que nunca passa fome lá em cima.');
  p('tc5_gargula', CC, 'As penas da Gárgula dos Ventos viram ponta de flecha para a Guarda. Lá na Escarpa dizem que essas gárgulas vigiam as fendas desde as Valquírias.');
  p('tc5_dama', CC, 'Dama Rastejante Cinzenta: o vento tirou a cor dela. Ainda chora.');
  p('tc5_elite', CC, 'Uma fera dos penhascos que aprendeu a pular de uma rocha para outra. Não fique na borda.');
  p('tc5_chefe', CC, 'A Gárgula-Matriarca é a mais antiga das estátuas vivas. Os caçadores dizem que ela tem uma inscrição nas costas em língua de Valquíria. Ninguém chegou perto o bastante para ler.');
  p('tc6_mutante', CC, 'Fosso Corrompido, 6º andar. O fosso é onde a Guarda queima o que não quer guardar. Os mutantes daqui nasceram na brasa e na cinza.');
  p('tc6_rastejador', CC, 'Rastejador do Fosso: casca queimada, carne viva por baixo. Não toque na cinza que ele deixa.');
  p('tc6_gestante', CC, 'A Gestante Corrompida carrega brasa. Quando estoura, o chão pega fogo.');
  p('tc6_construto', CC, 'Construto Descartado: alguém jogou fora esta máquina no fosso, e ela continua trabalhando. Os caçadores juram ver o símbolo da máscara dividida numa das placas.');
  p('tc6_tecelao', CC, 'O Tecelão Pálido costura com fio de cinza. Dizem que ele refaz o que a Guarda queima.');
  p('tc6_elite', CC, 'O maior mutante do fosso. Os caçadores dão nome a ele toda semana, porque ele sempre volta.');
  p('tc6_chefe', CC, 'O Colosso do Fosso já foi o Alfa de outra caverna, contam os caçadores velhos: a Guarda o capturou e o jogou aqui. A fome dele não esfriou com a cinza.');
  p('tc7_descarnado', CC, 'Coração da Torre, 7º andar. Galerias de ossos. O Descarnado do Coração já foi caçador.');
  p('tc7_ceifador', CC, 'Ceifador do Coração: as foices dele são de osso de outras feras. Ele colhe e guarda.');
  p('tc7_aranha', CC, 'Braços-Aranha do Coração: tantos braços que não dá para contar. Os caçadores contam mesmo assim, para não enlouquecer.');
  p('tc7_dama', CC, 'A Dama Rastejante Venenosa é a última carpideira. O veneno dela dura mais do que a coragem.');
  p('tc7_besta', CC, 'A Besta Alada Negra não deveria caber nas galerias. Cabe. Ninguém sabe como.');
  p('tc7_elite', CC, 'O Ceifador mais velho do Coração. Os ossos que ele carrega têm marca de dente humano.');
  p('tc7_chefe', CC, 'A Raiz Necrótica é o que segura a Torre de pé, dizem os mais antigos da Guarda: se ela morrer de vez, a Torre cai. Por isso ela sempre volta. Por isso a Guarda deixa.');

  // ---------- gente de fora da lei e da Ordem ----------
  p('gatuno_boamek', DT, 'Nem todo Boamek gosta de martelo. Os Gatunos do clã aprenderam que a mão leve vale tanto quanto o punho. Nas fortalezas dizem que um Gatuno rouba a bolsa e devolve vazia, por educação.');
  p('iniciado_veterano', DT, 'O Iniciado Veterano não passou na prova da Ordem e ficou para treinar os novos. Conhece todos os truques da arena porque perdeu para cada um deles.');

  // ---------- Área de Caça do Oeste (Vila do Junco) ----------
  p('rw_a1_m0', LL('Vila do Junco'), 'Nas Dunas Quebradas do Oeste, os do Junco dizem que esta fera é a irmã mais velha das feras da Provação: maior, mais lenta e mais esperta. Ela sabe onde a areia esconde buraco.');
  p('rw_a1_m1', LL('Vila do Junco'), 'A Vespa do Oeste faz ninho nos juncos do rio. As crianças do Junco aprendem cedo a não mexer em junco seco que zumbe.');
  p('rw_a1_m2', LL('Vila do Junco'), 'O Carniceiro das Dunas segue as caravanas do Junco como um cão. Os barqueiros jogam restos para ele ficar longe da vila. Funciona, quase sempre.');
  p('rw_a1_m3', LL('Vila do Junco'), 'Aranha de Ossos do Oeste, peçonhenta. A Dona Olívia, da padaria, guarda um frasco com o veneno de uma que matou o marido dela. Diz que é para não esquecer.');
  p('rw_a1_m4', LL('Vila do Junco'), 'A Fera-Mãe das Dunas não ataca quem passa longe dos filhotes. O povo do Junco sabe e passa longe. Quem não é do Junco aprende.');
  p('rw_a2_m0', LL('Vila do Junco'), 'A Besta dos Galhos dorme pendurada na Floresta Seca e parece galho morto. Os lenhadores do Junco batem na árvore antes de cortar.');
  p('rw_a2_m1', DG, 'Krolth, o ser dos espinhos eternos dos Dossiês, deixou a floresta seca e espinhenta. A Aranha da Casca é cria dela: veste a casca das árvores mortas e espera.');
  p('rw_a2_m2', LL('Vila do Junco'), 'O Morcego do Espinheiro vive entre os espinhos e não se fere. Os curandeiros do Junco dizem que o sangue dele fecha corte. Ninguém conseguiu provar, porque ninguém conseguiu pegar um vivo.');
  p('rw_a2_m3', LL('Vila do Junco'), 'A Tecelã da Floresta Seca prende os pássaros pelo pé e deixa cantar. É o canto que atrai o resto.');
  p('rw_a2_m4', DG, 'Tecelão do Espinheiro: costura espinho em carne. Os Dossiês o põem na família dos Demônios do Necromante, os que trabalham com corrente; este trabalha com espinho.');
  p('rw_a3_m0', LL('Vila do Junco'), 'A Mosca das Galerias nasce nas Galerias Alagadas, debaixo do Junco. Os barqueiros dizem que ela é a alma de quem se afogou no canal e não pagou o barqueiro.');
  p('rw_a3_m1', LL('Vila do Junco'), 'O Rastejador do Canal entope as comportas das Galerias. A vila paga a Guarda para limpar; a Guarda paga caçadores; os caçadores reclamam do preço.');
  p('rw_a3_m2', LL('Vila do Junco'), 'A Gestante do Lodo, dizem no Junco, carrega o que o rio levou. Quando um barco some, as mães olham para ela.');
  p('rw_a3_m3', LL('Vila do Junco'), 'Aranha Ácida do Canal. O ácido dela abre buraco em casco de barco. Os barqueiros pintam o casco com cal para ela não gostar.');
  p('rw_a3_m4', DG, 'O Demônio das Galerias é um Neroth que desceu demais. Os Dossiês falam de Coisas pequenas que passam por fendas pequenas; esta passou por uma comporta.');
  p('rw_a4_m0', LL('Vila do Junco'), 'Na Toca de Cristal, o Demônio brilha por dentro quando está com fome. Os mineiros do Junco desligam as lanternas para ver se alguma luz se mexe.');
  p('rw_a4_m1', LL('Vila do Junco'), 'Rastejador de Cristal: o cristal cresce nas costas dele e corta. Os ourives do Junco compram as lascas e não perguntam de onde vieram.');
  p('rw_a4_m2', DG, 'Um Carniçal Vazio dos Dossiês que se perdeu nas cavernas do Oeste. O frio da Toca conservou o que sobrou dele.');
  p('rw_a4_m3', LL('Vila do Junco'), 'Na Toca de Cristal o choro ecoa nas pedras e vira música. Os mineiros pararam de cantar no trabalho para não responder.');
  p('rw_a4_m4', LL('Vila do Junco'), 'O Guardião Cortado tem uma cicatriz que o atravessa inteiro. Dizem no Junco que foi o Velho das Lâminas que o cortou, para ensinar quem manda.');
  p('rw_a4_chefe', LL('Vila do Junco'), 'O Velho das Lâminas é o mais antigo da Toca de Cristal. Os do Junco contam que ele já foi gente — um ferreiro que desceu atrás do cristal perfeito e não quis mais subir. As lâminas que ele usa ainda têm marca de forja.');

  // ---------- Área de Caça do Leste (Povoado da Escarpa) ----------
  p('re_a1_m0', LL('Povoado da Escarpa'), 'Nas Ruínas do Leste, os da Escarpa dizem que o Ceifador colhe o trigo que ninguém plantou: o que cresce nos túmulos.');
  p('re_a1_m1', LL('Povoado da Escarpa'), '"Os da minha casa subiam a Escarpa para vigiar as fendas", dizem os velhos. As Gárgulas da Pedra Velha vigiavam junto. Um dia pararam de ser do nosso lado.');
  p('re_a1_m2', DG, 'O Descarnado do Leste usa armadura podre de um exército que ninguém lembra. Os Dossiês falam da Guerra Celestial; a Escarpa acha que ele lutou nela.');
  p('re_a1_m3', DG, 'Rastejador de Runa: as runas Vanberk que ele carrega nas costas não protegem mais ninguém. Os Dossiês dizem que runa quebrada atrai o que ela prendia.');
  p('re_a1_m4', DG, 'A Sentinela das Ruínas é um Narthul menor, guardião de ruína sagrada dos Dossiês. Ainda faz a ronda, a mesma, há séculos.');
  p('re_a2_m0', LL('Povoado da Escarpa'), 'As Gárgulas dos Ninhos chocam ovos de pedra. Na Escarpa, quem acha um ovo inteiro é chamado de sortudo — e de idiota, se levar para casa.');
  p('re_a2_m1', DG, 'Kraiven dos Dossiês, a fera alada carnívora, tem ninho nos Penhascos dos Ninhos. A Besta do Penhasco é cria dela, criada no vento.');
  p('re_a2_m2', LL('Povoado da Escarpa'), 'O Escalador do Paredão sobe a Escarpa de noite e olha pelas janelas do povoado. Os de lá fecham as cortinas e fingem que é o vento.');
  p('re_a2_m3', LL('Povoado da Escarpa'), 'A Dama dos Ninhos cuida dos ovos das outras. A Escarpa diz que ela é a única que lembra de quando as gárgulas eram de pedra de verdade.');
  p('re_a2_m4', LL('Povoado da Escarpa'), 'A Rainha dos Ninhos não sai do topo. Os pastores da Escarpa dizem que, nas noites de vento, ela canta, e as ovelhas param de comer.');
  p('re_a3_m0', DG, 'Subsolo Queimado. Os Dossiês falam da Fenda que Respira: quatro tempos para dentro, seis para fora. O Mutante do Subsolo respira no mesmo ritmo.');
  p('re_a3_m1', DG, 'Vezkar, a fera das cinzas ardentes dos Dossiês, deixou o Rastejador de Cinza para trás: brasa por dentro, cinza por fora.');
  p('re_a3_m2', LL('Povoado da Escarpa'), 'O Construto Rachado veio de longe, ninguém da Escarpa sabe de onde. Tem engrenagem de Rynthar e runa apagada. Os ferreiros querem estudar; a Guarda não deixa.');
  p('re_a3_m3', LL('Povoado da Escarpa'), 'A Gestante Queimada caiu na fenda e voltou. O que ela carrega agora é quente.');
  p('re_a3_m4', DG, 'A Aberração do Subsolo é o que os Dossiês chamam de Abominação: força bruta e trevas em volta. Só que menor, e com mais fome.');
  p('re_a4_m0', DG, 'Bluthion, o demônio das correntes das ruínas antigas, dizem os Dossiês. A Aranha das Correntes tece com os grilhões da Masmorra do Topo.');
  p('re_a4_m1', LL('Povoado da Escarpa'), 'O Ceifador da Masmorra colhe os presos que ninguém soltou. Os da Escarpa dizem que a Masmorra do Topo nunca teve juiz.');
  p('re_a4_m2', LL('Povoado da Escarpa'), 'O Preso Sem Rosto esqueceu quem era de tanto tempo na cela. Às vezes repete um nome. Nunca o mesmo.');
  p('re_a4_m3', LL('Povoado da Escarpa'), 'A Dama das Grades chora pelos presos e envenena quem chega perto. Para ela, quem vem de fora é carcereiro.');
  p('re_a4_m4', DG, 'O Carcereiro Antigo ainda tem a chave. Os Dossiês falam das Correntes da Alma Selada, que prendem quem tem vontade própria; ele usa as de ferro, mas a ideia é a mesma.');
  p('re_a4_chefe', LL('Povoado da Escarpa'), 'A Fera do Topo é a dona da Masmorra. Os velhos da Escarpa contam que ela foi presa lá para guardar os outros presos — e que, um dia, comeu o último guarda e virou a lei.');

  // ---------- Ordem das Missões: as criaturas da Fenda ----------
  p('om_cria', DG, 'Os Dossiês das Fendas descrevem as crias como coisas pequenas que passam por fendas pequenas. Trazem a Corrupção Vital dos demônios do Lord das Trevas: quem fica perto envelhece um pouco a cada respiração.');
  p('om_lobo', DG, 'Um Ralgar que bebeu da fenda. Na Fazenda da Beira-Estrada contam que o lobo corrompido não come as ovelhas: só as olha, e elas ficam velhas.');
  p('om_umido', LL('Aldeia do Poço Morto'), 'O Demônio da Água Fria subiu pelo poço depois da Coisa. Os do Poço Morto dizem que ele é o frio que ela deixou para trás.');
  p('om_rastejador', DG, 'Rastejador Corrompido: um Yshnar que atravessou a fenda e voltou com a Corrupção Vital colada no corpo. Por onde ele passa, o musgo seca.');
  p('om_ceifador', DG, 'O Ceifador da Fenda é o que os expurgos da Guarda caçam primeiro. "Se a fenda corre, a lei corre junto", diz o ditado dos esquadrões.');
  p('om_ceifador_elite', DG, 'O maior Ceifador da Fenda que a Guarda registrou. Os relatórios dizem que ele sai primeiro e entra por último, como um capitão.');
  p('om_casca', DG, 'A Casca que Respira é a maior. Os Dossiês das Fendas descrevem uma veia escura no chão, grossa como um braço, pulsando no ritmo da ruptura. A Casca é o coração dessa veia.');
  p('om_guardia', LL('Esgotos de Valfendra'), 'A Guardiã do Núcleo dorme no fundo dos Esgotos, enrolada no que sobrou de uma fenda. Os trabalhadores do esgoto deixam pão na grade para ela. Ninguém sabe se ela come.');
  p('om_componente', LL('Esgotos de Valfendra'), 'O Componente Corrompido é peça de máquina que a fenda pegou. Nos Esgotos dizem que ele procura o resto da máquina.');
  p('om_infiltrado', DT, 'Ninguém viu o rosto do Infiltrado Mascarado na Biblioteca Fozag. A máscara não é de nenhum clã conhecido. Os Fozag disseram que não era nada. Disseram rápido demais.');
  p('om_ladrao_runas', DT, 'O Ladrão de Runas raspa as runas Vanberk das paredes das fortalezas e vende o pó. Dizem que o pó, misturado com sangue, abre coisa que não devia.');
  p('om_ladrao_faca', DT, 'O Ladrão de Runas da faca é o que não foge. Raspa runa com a mesma faca com que corta quem tenta impedir.');
  p('om_sim_escudeiro', LL('Palácio da Ordem dos Sicários'), 'Dentro do Palácio da Ordem, o Selo dos Sicários impede técnica proibida. As simulações de treino são feitas de Origami e de memória: o Recruta luta como os recrutas de verdade lutavam.');
  p('om_sim_lamina', LL('Palácio da Ordem dos Sicários'), 'A Lâmina da Simulação copia um Sicário que caiu em serviço. Os instrutores não dizem qual. Os veteranos reconhecem o jeito e saem da sala.');

  // ---------- chefes de história ----------
  p('tecelao_carne', LL('Cavernas da Carniça'), 'O Tecelão de Carne da Carniça é o pai dos outros, dizem os caçadores. Costurou a si mesmo de tanto costurar os outros. No fundo da caverna há um trono de pele, e ele não deixa ninguém sentar.');
  p('raiz_necrotica', DG, 'Os Dossiês falam de artefatos perdidos que ressuscitam entidades antigas. A Raiz Necrótica não é artefato: é o que cresce em volta de um. Ninguém sabe o que ela abraça lá embaixo.');

  V.BESTIARIO_LENDAS = L;
})(window.V);
