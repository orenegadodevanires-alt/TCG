window.V = window.V || {};
// Moradores das Rotas de Caça (pedido do autor, 13/11): cada família tem nome, gente com nome próprio e uma vida
// vivida naquele lugar. Ninguém gira em torno de Zero.
//
// Cada pessoa: [nome, papel, ocupação, vai, ...vida]
//   - vai = 'c' (vai ao centro comercial de dia), 't' (vai à taverna à noite), 'ct' (os dois) ou '' (fica em casa);
//   - vida = lembranças, trabalhos, perdas e lendas que a pessoa conta a Zero. Cada visita, uma diferente;
//   - as opiniões sobre os Fozag ficam em V.OPINIOES (data/regioes_vizinhas.js) e entram na mesma roda.
//
// Cânone: lendas e lugares do Lorebook e do Dossiê, sempre como coisa ouvida:
//   - lendas de taverna: o Cemitério das Lâminas, a Criança das Trevas, a Sombra Sem Dono;
//   - história do reino: a Guerra Civil dos Clãs (702), a Era da Forja e o Torneio de Valfendra (845), Boamek e o Valkirion;
//   - lugares e ordens: a Prisão de Ynthar e Tharkon, o Inquebrável; o Véu Branco e o Véu Cinzento; Aurea-Thal;
//     os Nameks; as guildas dos Ferreiros, dos Seladores e dos Caçadores.
// Nada da vida de Zero depois dos 10 anos. Nada diz com clareza o que os Fozag fizeram.
(function (V) {
  'use strict';
  const m = (nome, papel, o, vai, ...vida) => ({ nome, papel, o, vai, vida });
  V.MORADORES = {
    // =============== VILA DO JUNCO ===============
    // ---- Arrabalde ----
    rw_v1_c1: [m('Marta', 'mae', 'aguadeira', 'c', 'O Tobias rema desde os nove anos. Eu carrego água desde os sete. A gente se conheceu no meio do rio, cada um num barco.', 'Perdi dois bebês na febre do ano seco. O terceiro está aí, correndo. Por isso eu fervo a água duas vezes.'),
      m('Nico', 'filho', 'crianca', 'c', 'Eu sei nadar até a pedra grande! O pai diz que até a pedra grande é o mundo inteiro.', 'Achei uma moeda velha no charco. Tem uma cara de rei que não é o Rei Okoda. A mãe guardou.')],
    rw_v1_c2: [m('Lia', 'filha', 'crianca', '', 'A vó Selma faz a gente decorar o caminho de volta de qualquer lugar. Diz que quem sabe voltar não se perde nunca.', 'Eu quero ser barqueira que nem o Tobias. A vó diz que menina não rema. Aí ela me ensina escondido.'),
      m('Téo', 'filho', 'crianca', 'c', 'Na feira do centro tem um homem que faz bicho de vidro. Eu fico olhando até ele me expulsar.', 'A vó diz que eu tenho cara de quem vai longe. Eu acho que tenho cara de fome.')],
    rw_v1_c3: [m('Pipo', 'filho', 'crianca', '', 'Eu segui uma menina no mato. Ela chorava. Quando eu cheguei perto, não tinha rosto. O Saul diz que eu sonhei.', 'Meus pais eram cordoeiros. Toda corda que eu vejo eu puxo, para ver se aguenta.'),
      m('Bia', 'filha', 'crianca', 'c', 'O Saul trabalha carregando caixa no centro. Às vezes ele me leva e eu ganho pão da Dona Olívia.', 'Quando chove eu conto as gotas no telhado. O Pipo diz que é coisa de doida. Mas quando chove ele conta comigo.')],
    rw_v1_c4: [m('Joel Lima', 'pai', 'lavrador', 'ct', 'Pesco no charco desde menino. Uma vez a rede voltou com um capacete antigo dentro, de bronze, com um sol gravado. Vendi na feira por dez Nameks. Me arrependo até hoje.', 'Na taverna eu ouço mais história que peixe. A melhor é a da Sombra Sem Dono: um homem que vendeu a própria sombra e ela continuou trabalhando sem ele.'),
      m('Cida Lima', 'mae', 'aguadeira', 'c', 'Salgo peixe e vendo na banca do centro. Peixe do Junco vai até a capital, dizem. Nunca vi a capital.', 'Minha mãe era do deserto. Fugiu da fome com três famílias e achou água parada aqui. Ela dizia que o Junco foi feito de gente que não tinha para onde ir.'),
      m('Duda Lima', 'filho', 'crianca', 'c', 'O pai pescou um capacete de rei! Ele vendeu. A mãe ficou brava uma semana.', 'Quando eu crescer quero ir no Torneio de Valfendra. Ou pelo menos ver de longe.')],
    rw_v1_c5: [m('Rosa', 'mae', 'aguadeira', 'c', 'Lavo a roupa de meio arrabalde e da Guarda que passa. Roupa conta tudo: quem trabalhou, quem brigou, quem chorou.', 'Fiquei viúva cedo. O rio levou o meu Davi numa cheia. Desde então eu lavo de costas para o rio.'),
      m('Clara', 'filha', 'crianca', '', 'A mãe sabe de quem é cada camisa só pelo cheiro. Eu ainda erro a do padeiro com a do açougueiro.', 'Eu conto as camisas da Guarda toda semana. Às vezes vem uma a menos. A mãe não deixa eu perguntar.')],
    rw_v1_c6: [m('Anselmo', 'avo', 'velho', 't', 'Fui barqueiro sessenta anos. Atravessei gente fugida da Guerra Civil dos Clãs quando era menino, que meu avô ainda contava. Meu avô contava, quero dizer. A idade mistura tudo.', 'Na taverna me deixam ficar com uma caneca só a noite inteira. É o preço de quem lembra das histórias antigas.', 'Dizem que nenhum preso nunca saiu da Prisão de Ynthar, porque o Tharkon, o Inquebrável, não dorme. Eu dormi a vida inteira e nunca prendi ninguém. Cada um com seu ofício.')],
    // ---- Rua dos Barqueiros ----
    rw_v2_c1: [m('Iana', 'filha', 'crianca', 'c', 'Eu ajudo a mãe a moer raiz. A raiz amarga deixa a mão amarela por três dias.', 'Uma irmã do Véu Branco passou aqui e me deu uma fita branca. Disse que quem cura também precisa ser lembrado.'),
      m('Vó Dirce', 'avo', 'velho', 't', 'Fui parteira antes da Iara. Pus no mundo meio Junco. A outra metade veio sozinha, de teimosa.', 'Minha avó jurava que o Véu Branco e o Véu Cinzento eram irmãos que brigaram. Um cura, o outro pergunta. Nunca soube qual eu preferia.')],
    rw_v2_c2: [m('Orvan', 'pai', 'artesao', 't', 'Forjei para a capital vinte anos, na sombra da Guilda dos Ferreiros. Os Boamek mandam nas forjas desde a Era da Forja, quando acharam o Valkirion. Ninguém compete com metal que canta.', 'Hoje conserto panela e enxada. O martelo é o mesmo. O que muda é o que a gente aceita bater.')],
    rw_v2_c3: [m('Neusa Cardo', 'mae', 'aguadeira', 'c', 'O Cardo faz barco e eu faço as contas. Barco bom sem conta certa afunda do mesmo jeito.', 'Meu pai era da Guarda da Ponte, antes da Guarda do Sul existir. Dizia que a ponte dele nunca caiu. A ponte caiu depois que ele morreu.'),
      m('Beto Cardo', 'filho', 'crianca', '', 'O pai deixou eu pregar a primeira tábua do barco novo. Ficou torta. Ele não trocou.'),
      m('Mila Cardo', 'filha', 'crianca', 'c', 'Na escola o Mestre Doran conta da Era da Forja: um Boamek achou um metal que canta, o Valkirion. Eu quero ouvir ele cantar um dia.')],
    rw_v2_c4: [m('Ezequiel Mendes', 'pai', 'artesao', 'c', 'Teço o pano escuro que vai para a Fortaleza. Pagam bem e pedem pressa. Pano de luto não tem pressa, eu digo. Eles riem.', 'Meu bisavô teceu bandeira para os dois lados da Guerra Civil dos Clãs. Ele dizia que pano não escolhe lado. Mas a mão que tece, sim.'),
      m('Sônia Mendes', 'mae', 'aguadeira', 'c', 'Tinjo os fios com casca de espinheiro. Por isso o Junco veste marrom: é a cor que a floresta deixa.', 'Fui a Valfendra uma vez, na época do Torneio. Tanta gente que eu perdi o Ezequiel por meio dia. Achei ele olhando um tear.'),
      m('Lívia Mendes', 'filha', 'crianca', '', 'Eu sei fazer trança com três fios. A mãe sabe com nove. A vó sabia com doze, mas a vó morreu.')],
    rw_v2_c5: [m('Doran', 'pai', 'viajante', 'ct', 'Vim da capital ensinar as crianças do Junco a ler. Trouxe vinte livros. Oito foram recolhidos pela Guarda na primeira semana.', 'Dei aula em Aurea-Thal, no distrito sagrado, antes de vir. Lá ensinam que a dúvida é uma oração. Aqui, que a dúvida é falta de serviço.'),
      m('Caio', 'filho', 'crianca', 'c', 'O pai tem um livro escondido debaixo do colchão. Eu sei porque eu também escondo os meus doces lá.')],
    rw_v2_c6: [m('Lúcia', 'avo_f', 'curandeira', 't', 'Fiz quatrocentos partos. Cada criança chega diferente: umas chorando, umas caladas, umas olhando como se já conhecessem o mundo.', 'Uma noite, há muitos anos, uma moça chegou do Sul sem nome e com os olhos amarelos. Teve o bebê no meu chão e sumiu antes do sol. Nunca contei a ninguém para onde ela foi. Também nunca soube.'),
      m('Ana', 'mae', 'aguadeira', 'c', 'Minha mãe fala do passado como quem conta dinheiro: devagar e baixinho. Eu ajudo nos partos agora. Aprendi a não perguntar o nome do pai.')],
    // ---- Praça ----
    rw_v3_c1: [m('Helena Varela', 'mae', 'mercadora', 'c', 'Compro couro de barco no Arrabalde e vendo na capital pelo triplo. Não é roubo: é estrada.', 'Meu sogro escreve a crônica. Eu escrevo o livro-caixa. Os dois mentem um pouco, cada um do seu jeito.'),
      m('Sofia Varela', 'filha', 'crianca', '', 'O vô me deixa ler a crônica, menos o ano em branco. Eu já tentei segurar a página contra a luz. Não tem nada. Raspado.'),
      m('Vovô Varela', 'avo', 'velho', 't', 'Escrevo a crônica do Junco há cinquenta anos. Minha letra mudou três vezes. A vila mudou mais.', 'Quando eu era moço o Torneio de Valfendra tinha gente de todos os clãs. Hoje tem menos clãs. As arquibancadas continuam cheias.')],
    rw_v3_c2: [m('Fátima Moura', 'mae', 'aguadeira', 'c', 'Criei três filhos sozinha depois que o pai deles foi para a capital e não voltou. Dois casaram. O terceiro é esse que vive com fome.', 'A Dona Olívia da padaria era minha amiga de infância. Hoje eu compro pão dela fiado e pago em fofoca.'),
      m('Tiago Moura', 'filho', 'crianca', 'c', 'A minha irmã vai casar e vai ter colar de cristal. Eu vou ter que carregar as caixas.')],
    rw_v3_c3: [m('Dona Brandão', 'mae', 'mercadora', 'c', 'Tenho a banca de tecidos na feira do centro. Vendo mais para a Guarda do Sul do que para o Junco inteiro.', 'Meu sogro morreu dizendo uma palavra que ninguém entendeu. Parecia "sino". Ou "Sul". Eu escolhi não saber.'),
      m('Gael Brandão', 'filho', 'crianca', '', 'O vô me deixou a alabarda. A mãe deu para um caçador. Eu fiquei com a caixa de lata, mas não abro.'),
      m('Vô Brandão (tio-avô)', 'avo', 'velho', 't', 'Sou o irmão mais novo do que marchou. Eu não fui ao Sul: quebrei a perna uma semana antes. Até hoje eu agradeço aquela perna.')],
    rw_v3_c4: [m('Renato Faro', 'pai', 'artesao', 'c', 'Corto cristal da toca para lentes, joias e lamparinas. Cristal bom tem uma linha por dentro, como um rio parado.', 'Os Seladores Onsep compravam lente de mim para ler runa apagada. Pararam de vir. Quem compra agora não diz o nome.'),
      m('Elisa Faro', 'mae', 'mercadora', 'c', 'Cuido da banca de joias. Mulher de oficial compra brinco; mulher de pescador compra conta de vidro. As duas saem sorrindo do mesmo jeito.'),
      m('Pedro Faro', 'filho', 'crianca', '', 'Eu achei um cristal com uma bolha dentro. O pai disse que é ar de mil anos. Eu cheiro de vez em quando.')],
    rw_v3_c5: [m('Dario', 'pai', 'guarda', 't', 'Trinta anos na Guarda do Sul. Fiz ronda nas ruínas até não poder mais andar no escuro. Tem lugar lá que nem tocha clareia.', 'Na taverna eu bebo devagar e falo pouco. Soldado velho que fala muito acaba sem pensão.'),
      m('Cecília', 'mae', 'mercadora', 'c', 'O Dario acorda gritando um nome de mulher que não é o meu. Já perguntei. Ele diz que é o nome de um portão.')],
    rw_v3_c6: [m('Inês Valença', 'mae', 'mercadora', 'c', 'Eu e minha irmã herdamos a casa e a briga. Ela acha que o mundo é ótimo; eu acho que o mundo é um contrato mal lido.', 'Fui noiva de um rapaz do Clã Onsep. Ele foi chamado para os Seladores e escolheu as runas. Hoje eu escolho com cuidado de quem compro.'),
      m('Júlia Valença', 'filha', 'crianca', 'c', 'A tia Inês diz que eu tenho que aprender a ler contrato antes de aprender a dançar. A mãe diz o contrário.')],
    // ---- Alto ----
    rw_v4_c1: [m('Dona Cássia Salgueiro', 'mae', 'mercadora', 'c', 'Os Salgueiro vendem cristal para meio reino. Eu vendo os Salgueiro para o outro meio: casamentos, alianças, jantares.', 'Meu avô começou com uma banca de pedra no Arrabalde. Não me envergonho. Lembro sempre que alguém quer me lembrar.'),
      m('Aurora Salgueiro', 'filha', 'crianca', '', 'Meu pai quer que eu case com um oficial. Eu quero ser escriba da crônica do Junco. Ele riu. O Vovô Varela não riu.'),
      m('Henrique Salgueiro', 'filho', 'crianca', 'c', 'Eu tenho uma espada de verdade, mas sem fio. O pai disse que fio é para quando eu tiver juízo. Vai demorar.')],
    rw_v4_c2: [m('Velho Teixo', 'avo', 'velho', 't', 'Os Teixo foram madeireiros, depois mercadores, depois nobres. Cada geração esqueceu um pouco das mãos.', 'Fui ao Torneio de Valfendra trinta vezes. Vi campeão Boamek, campeão Onsep, campeão Koani. Nunca vi um Minaga. Diziam que já não competiam. Já não existiam, eu acho.'),
      m('Dona Ester Teixo', 'mae', 'mercadora', 'c', 'Cuido do meu pai e dos negócios. Ele cuida das lembranças. Às vezes eu queria trocar.')],
    rw_v4_c3: [m('Lauro Arantes', 'pai', 'mascate', 'ct', 'Financio caravanas. Cada carroça que sai do Junco tem um pouco do meu ouro e muito do meu medo.', 'Na taverna do centro eu pago a primeira rodada. É o jeito mais barato de saber o que a vila pensa.'),
      m('Beatriz Arantes', 'mae', 'mercadora', 'c', 'Organizo o baile do Alto todo ano. Este ano a Guarda do Sul mandou três oficiais. Dançam mal e ninguém recusa.'),
      m('Clarice Arantes', 'filha', 'crianca', '', 'Eu coleciono retratos de gente famosa da capital. Tenho General Ludo, General Vex e o Rei Okoda. O do rei é o mais feio.')],
    rw_v4_c4: [m('Dona Íris dos Lírios', 'avo_f', 'curandeira', 'c', 'Cultivo flores para remédio e para enterro. As de enterro vendem mais. Não é tristeza: é costume.', 'Fui criada no jardim do Quartel Sagrado, filha de jardineiro. Lembro de um sino tocando ao meio-dia e de gente de olho dourado rindo. Depois a lembrança acaba.'),
      m('Mateus', 'filho', 'crianca', '', 'A vó Íris fala com as flores. Eu respondo escondido atrás da estufa. Ela acha que as flores respondem.')],
    rw_v4_c5: [m('Silas Corvo', 'pai', 'mascate', 'ct', 'Os Corvo têm cadeira na mesa de todo mundo e não comem em nenhuma.', 'Meu avô apostava no Torneio de Valfendra. Ganhou uma casa e perdeu outra. Ficamos com a maior. Sorte é isso.'),
      m('Dália Corvo', 'mae', 'mercadora', 'c', 'Coleciono cartas de família. As dos outros. Ninguém sabe o quanto uma carta velha vale até precisar dela.'),
      m('Otávio Corvo', 'filho', 'crianca', '', 'O pai diz que eu nunca devo dizer o que penso. Então eu penso muito.')],

    // =============== POVOADO DA ESCARPA ===============
    // ---- Beira ----
    re_v1_c1: [m('Samira do Pastor', 'mae', 'aguadeira', 'c', 'O Halim conta estrelas. Eu conto feras. As duas contas nunca fecham.', 'Nasci na Beira e nunca desci a Escarpa. Dizem que lá embaixo as pessoas falam mais rápido e morrem mais cedo.'),
      m('Zé do Pastor', 'filho', 'crianca', 'c', 'O pai me ensinou o assobio que chama as feras de lã. Eu chamei uma vez e veio o rebanho do vizinho.'),
      m('Lua do Pastor', 'filha', 'crianca', '', 'Eu tenho uma fera de lã só minha. Chama Nuvem. Ela tem medo de nuvem.')],
    re_v1_c2: [m('Dino', 'filho', 'crianca', '', 'Meu pai era da Guarda. Mandaram o escudo de volta. Eu durmo com ele em cima da cama, para ele saber o caminho de casa.', 'A mãe escreveu para o tio do outro lado do mundo. Se ele vier, quero que me ensine a remar.')],
    re_v1_c3: [m('Mirela', 'filha', 'crianca', 'c', 'O pai faz corda. Eu faço nó. Sei vinte e dois. O vigésimo terceiro é segredo dos cordoeiros.', 'Os pais do Pipo e da Bia eram nossos amigos. Subiram na tempestade. A corda deles está pendurada lá fora. Ninguém tira.')],
    re_v1_c4: [m('Ivo Tosquiador', 'pai', 'lavrador', 'ct', 'Tosquio duzentas feras por estação. Mão de tosquiador não treme nem com frio nem com medo.', 'Na taverna da Feira Alta a gente aposta qual fera dá mais lã. Eu sempre aposto na mais feia. Ganho sempre.'),
      m('Rita Tosquiador', 'mae', 'aguadeira', 'c', 'Fio a lã que o Ivo tira. Do fio sai o pano que vai para a capital. Da capital volta dinheiro pouco e notícia nenhuma.'),
      m('Toninho Tosquiador', 'filho', 'crianca', 'c', 'Eu fui com a mãe na Feira Alta! Tinha um homem que engolia fogo. A mãe disse que era truque. Eu vi a fumaça.')],
    re_v1_c5: [m('Velha Hanna', 'avo_f', 'velho', 't', 'Tenho oitenta e sete anos e lembro de quando a Escarpa não tinha Guarda. Tinha os Guardiões do Véu e a gente se virava.', 'Minha mãe me contava da Criança das Trevas: uma criança que pede ajuda nas ruínas e, quando você chega perto, tem a sua cara. Eu nunca fui às ruínas. Por isso tenho oitenta e sete anos.'),
      m('Nina', 'filha', 'crianca', '', 'A vó Hanna é minha bisavó. Ela fala devagar e eu escuto rápido.')],
    re_v1_c6: [m('Tomé', 'pai', 'guarda', 't', 'Sou vigia do povoado, não da Guarda do Sul. Vigio de graça, por costume da minha casa. Meu pai vigiou, meu avô vigiou.', 'Anoto tudo que passa na estrada do Sul num caderno. Ninguém me pediu. Um dia alguém vai pedir.')],
    // ---- Rua das Cordas ----
    re_v2_c1: [m('Sara', 'mae', 'aguadeira', 'c', 'O Faris é meu sogro. Ficou cego e ficou mais teimoso. Ele diz que agora enxerga o que importa. Eu enxergo a louça.', 'Compro óleo de lamparina na feira toda semana. O Faris não precisa de luz, mas gosta de ouvir a chama.')],
    re_v2_c2: [m('Mestre Breno', 'pai', 'carregador', 't', 'Caço para a Guilda desde os quinze. Já derrubei fera do tamanho de uma casa. O que mais me assustou foi uma lebre que não fugia.', 'Nosso código é curto e bom: caça o que ameaça, não o que foge; nunca vende parte de fera doente; e quem cai tem nome na parede.'),
      m('Joana Brasa', 'mae', 'aguadeira', 'c', 'Costuro as couraças dos caçadores. Cada furo que volta eu remendo e não pergunto. Pergunto só quando não volta ninguém.')],
    re_v2_c3: [m('Rui da Ferreira', 'filho', 'crianca', 'c', 'A mãe forja e eu sopro o fole. Um dia vou fazer uma espada com nome. Vai se chamar Rui, para ninguém esquecer.', 'A mãe recusou fazer uma faca pequena para um oficial. Depois ela ficou a noite inteira martelando nada.')],
    re_v2_c4: [m('Gaspar Pardal', 'pai', 'artesao', 'c', 'Faço gancho de garra de fera. O melhor gancho do reino sai desta rua. A Guilda dos Caçadores compra, a Guarda compra, os loucos compram.', 'Minha mulher morreu de febre há três anos. Os meninos acham que eu não choro. Eu choro no fole, que faz barulho.'),
      m('Chico Pardal', 'filho', 'crianca', '', 'Eu e a Tina temos um esconderijo atrás da cisterna. Lá a gente guarda pedra bonita e um dente de fera.'),
      m('Tina Pardal', 'filha', 'crianca', 'c', 'O pai me leva na Feira Alta para vender gancho. Eu grito o preço e ele faz desconto escondido.')],
    re_v2_c5: [m('Sela', 'mae', 'aguadeira', 'c', 'Tinjo pano desde menina. Minhas mãos são azuis até o cotovelo. As da minha mãe eram roxas: era outra moda.', 'O Templo das Névoas, lá longe, pede pano cinza para os noviços. Eu tinjo um cinza que parece névoa de verdade. É meu orgulho.'),
      m('Flor', 'filha', 'crianca', '', 'A mãe tem um retalho branco com fio de ouro numa caixa. Quando eu pergunto, ela diz que é de um vestido de festa. Festa de quem?')],
    re_v2_c6: [m('Bruno', 'pai', 'carregador', 'ct', 'Desci na mina de cinza vinte anos. Cinza viva queima por dentro do pulmão. Eu tusso quando rio. Rio pouco.', 'Na taverna eu conto da mina para quem paga a caneca. Conto até a parte da pedra lisa. Depois paro.'),
      m('Lurdes', 'mae', 'aguadeira', 'c', 'O Bruno recebeu um dinheiro da Guarda quando a passagem fechou. Comprei a casa com ele. Durmo mal numa casa boa.')],
    // ---- Largo ----
    re_v3_c1: [m('Senhora Ventania', 'mae', 'mercadora', 'c', 'Os Ventania têm trezentas feras e uma dívida com cada uma delas. Toda primavera eu agradeço o rebanho com sal.', 'Minha avó ganhou a primeira fera num jogo de dados com um Koani. Ele perdeu e riu. Dizem que Koani só ri quando perde de propósito.'),
      m('Vítor Ventania', 'filho', 'crianca', '', 'Eu sei montar fera de lã. Caí onze vezes. Na décima segunda ela que caiu.'),
      m('Vô Ventania', 'avo', 'velho', 't', 'Vi três guerras pequenas e uma paz grande. A paz cobra mais caro.', 'Na minha mocidade fui ver o Torneio de Valfendra. Um campeão Boamek quebrou a lança no escudo do outro e a lança cantou. Era o Valkirion. Nunca esqueci aquele som.')],
    re_v3_c2: [m('Dona Rocha', 'mae', 'aguadeira', 'c', 'A mina era do meu sogro, depois do meu marido, depois de ninguém. Cinco homens não subiram. Eu levo pão para as famílias deles toda semana.'),
      m('Celeste Rocha', 'filha', 'crianca', '', 'Meu primo queria trabalhar na Fortaleza. A mãe disse não. Ele chorou. Ela também, mas escondida.')],
    re_v3_c3: [m('Dona Aldren', 'mae', 'mercadora', 'c', 'O meu marido copia papéis. Eu vendo papel. Somos o casal mais chato e mais necessário do Largo.', 'Já vendi tinta para o Véu Cinzento. Pediram tinta que apaga com vinagre. Para documento que pode precisar sumir, disseram rindo.'),
      m('Lara Aldren', 'filha', 'crianca', '', 'O pai me ensina caligrafia. Eu faço o "M" de Minaga mais bonito que ele. Ele mandou eu treinar outra letra.'),
      m('Davi Aldren', 'filho', 'crianca', 'c', 'Na feira tem um velho que conta história por uma moeda. Ele contou do Cemitério das Lâminas. Agora toda espada que eu vejo eu acho que tem nome.')],
    re_v3_c4: [m('Fábio Lã-Fina', 'pai', 'mascate', 'ct', 'Levo lã para a corte duas vezes por ano. Na corte, todo mundo é educado e ninguém olha nos olhos.', 'Uma vez vi o Rei Okoda passar, de longe. A espada dele, a Jürkan, ia na frente, carregada por outro. O rei parecia cansado de ser rei.'),
      m('Marta Lã-Fina', 'mae', 'mercadora', 'c', 'Cuido da loja de lã fina no centro. Escolho cada novelo como quem escolhe noiva para o filho: pela firmeza.'),
      m('Bela Lã-Fina', 'filha', 'crianca', '', 'Eu bordei um brasão Fozag. O pai pendurou. Eu queria ter bordado uma fera de lã, mas o pai disse que fera não abre porta na corte.')],
    re_v3_c5: [m('Juiz Otaviano', 'pai', 'viajante', 't', 'Julgo briga de cerca, roubo de fera e promessa de casamento. Coisa grande vai para a capital e não volta.', 'Estudei leis em Aurea-Thal. Lá aprendi que a Guerra Civil dos Clãs acabou num acordo escrito em uma noite. Leis escritas em uma noite costumam durar séculos.'),
      m('Vô Otaviano', 'avo', 'velho', 't', 'Fui juiz antes do meu filho. Aprendi a calar. Ele não aprendeu. Tenho orgulho e medo na mesma medida.')],
    re_v3_c6: [m('Isolda', 'mae', 'mercadora', 'c', 'Ensino as crianças a ler, contar e desconfiar. A última matéria eu não cobro.', 'Vim de Valfendra depois que o meu irmão foi preso na Prisão de Ynthar. Nunca soube por quê. Dizem que de lá ninguém sai. Eu escrevo para ele mesmo assim.'),
      m('Lucas', 'filho', 'crianca', 'c', 'A mãe escreve carta para o tio todo mês. Nunca vem resposta. Ela diz que é porque o correio é lento.')],
    // ---- Mirante ----
    re_v4_c1: [m('Lady Corda-Velha', 'mae', 'mercadora', 'c', 'Os Corda-Velha subiam o Mirante toda noite por duzentos anos. Meu pai foi o primeiro a dormir em casa. Disse que o céu não precisava mais de nós.', 'Ontem eu subi. O vento é o mesmo do diário da minha bisavó. Parece que ela ainda está lá, contando.'),
      m('Artur Corda-Velha', 'filho', 'crianca', '', 'A mãe subiu no Mirante de noite! Ninguém da família sobe faz trinta anos. Eu quero subir também.')],
    re_v4_c2: [m('O Ancião do Mirante', 'avo', 'velho', 't', 'Tenho noventa e quatro anos e vigiei o céu por setenta. Vi o risco piscar três vezes. Escrevi as três. Ninguém leu.', 'Na taverna da Feira Alta os moços acham que eu invento. Deixo. Velho que é levado a sério é velho perigoso.'),
      m('Dona Clara do Mirante', 'mae', 'mercadora', 'c', 'Meu pai fala de coisas que podem nos custar a casa. Eu falo de lã, de chuva e de casamento. Alguém precisa falar de coisas seguras.'),
      m('Estela', 'filha', 'crianca', '', 'O vô me ensinou a contar estrelas. Já conto até quinhentas. Ele diz que quando eu contar todas, vou entender o Véu.')],
    re_v4_c3: [m('Lorde Altamira', 'pai', 'mascate', 'ct', 'A casa Altamira financiou a marcha do Sul, a muralha nova e a reforma do Mirante. Somos a parte do reino que paga para o reino existir.', 'Na taverna eu brindo aos Fozag toda noite. Uns brindam junto. Outros erguem a caneca um pouco mais devagar. Eu reparo.'),
      m('Lady Altamira', 'mae', 'mercadora', 'c', 'Meu sogro recebeu medalha do Rei Okoda. Embrulhou num pano preto e nunca mais tirou. Meu marido pendurou na sala no dia do enterro.'),
      m('Rafael Altamira', 'filho', 'crianca', 'c', 'Quando eu crescer vou ser da Guarda do Sul que nem o vô. O vô dizia que não. Mas o vô morreu.')],
    re_v4_c4: [m('Vô Vigia', 'avo', 'velho', 't', 'Os Vigias Antigos eram os olhos dos Guardiões do Véu. Contávamos estrelas, eles anotavam. Hoje eu conto sozinho.', 'Na noite que o Sul acendeu, contei luzes que não eram estrelas. Eram janelas. Cada uma apagou de um jeito.'),
      m('Íris Vigia', 'filha', 'crianca', '', 'O vô tem um caderno com o céu inteiro desenhado. No canto de baixo tem um pedaço todo pintado de preto.')],
    re_v4_c5: [m('Lady Escarlate', 'mae', 'mercadora', 'c', 'Fiquei viúva aos vinte e herdei uma mansão e trinta credores. Paguei todos. Agora me chamam de Lady. Antes, de viúva.', 'Tenho um retrato do General Ludo na entrada. Fui ao jantar dele uma vez. Ele não comeu nada e ninguém teve coragem de comer muito.'),
      m('Raquel Escarlate', 'filha', 'crianca', '', 'A mãe é a mulher mais rica do Mirante e ainda conta as moedas toda noite. Ela diz que dinheiro que não é contado foge.')],
  };

  // Conversas de rua (entre vizinhos de casas diferentes): fofoca, trabalho, lenda e a dúvida de sempre
  V.CONVERSAS_RUA = {
    oeste: [
      ['A Dona Olívia aumentou o pão de novo.', 'Aumentou o pão e diminuiu o pão. É talento.'],
      ['Viu o barco novo do Cardo?', 'Vi. Chamou de "Caçador". Que nome para um barco.'],
      ['A Guarda do Sul passou com carroça fechada ontem.', 'Passa toda lua nova. Eu já nem olho.'],
      ['Meu filho quer ir ao Torneio de Valfendra.', 'O meu também. Eu queria que ele quisesse pescar.'],
      ['Ouviu a história da Sombra Sem Dono?', 'Ouvi na taverna. O Anselmo conta diferente cada vez.'],
      ['Dizem que o Mestre Doran esconde livro.', 'Livro escondido é livro que alguém tem medo de ler.'],
      ['A estátua dos Fozag ganhou placa nova.', 'De novo? O que riscaram dessa vez?'],
      ['O cristal subiu três Nameks.', 'Quem ganha é o Salgueiro. Quem paga é a gente.'],
      ['Meu avô dizia que o Junco foi feito por gente fugida.', 'O meu dizia que a gente ainda está fugindo, só que devagar.'],
      ['A Iara curou a febre do menino dos Lima.', 'Aquela mulher vale mais que a Guarda inteira.'],
      ['Na feira tem um mascate vendendo frasco dourado.', 'Fica longe. O que brilha assim custa mais que o preço.'],
      ['Os Seladores Onsep não aparecem mais por aqui.', 'Nem os de olho amarelo. Tem gente que some e ninguém repara.'],
    ],
    leste: [
      ['O Halim jurou que o risco no céu piscou.', 'O Halim jura isso toda lua cheia.'],
      ['A lã baixou na capital.', 'A lã sempre baixa quando a Guarda compra.'],
      ['Viu a Lady Corda-Velha subindo o Mirante?', 'Vi. Faz trinta anos que ninguém daquela casa sobe.'],
      ['O Bruno contou da pedra lisa de novo.', 'E parou na mesma parte. Sempre na mesma parte.'],
      ['A Guilda recusou contrato da Guarda.', 'O Breno é teimoso. Teimoso e vivo, o que é raro.'],
      ['A Velha Hanna contou da Criança das Trevas para o meu filho.', 'Bom. Assim ele não vai brincar nas ruínas.'],
      ['O juiz Otaviano anda fazendo perguntas.', 'Juiz que pergunta demais costuma ser transferido.'],
      ['Meu cunhado viu o Rei Okoda na capital.', 'E o rei viu o seu cunhado?'],
      ['A feira está cheia de soldado do Sul.', 'Soldado com folga gasta. Deixa gastar.'],
      ['Dizem que o irmão da professora está em Ynthar.', 'Lá não entra visita. Nem notícia.'],
      ['Os Altamira brindam aos Fozag toda noite.', 'Quem financia a guerra brinda à vitória. É o mínimo.'],
      ['A Nádia ferreira recusou encomenda de novo.', 'Ferreira honesta não fica rica. Mas dorme.'],
    ],
  };
})(window.V);
