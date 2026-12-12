window.V = window.V || {};
// Cutscenes das missões (src/cenas_missoes.js). Pedido do autor de 11/12/2026.
// Cada plano: { texto: legenda, p: o que a ilustração mostra (pedido ao Gemini), img: arquivo em
// assets/cutscenes/missoes/ }. Plano sem 'img' ainda não foi ilustrado e fica de fora da cena.
// As legendas saem do texto da própria missão (descrição, falas, desfecho): nada de fato novo no cânone.
// Zero em A Origem tem 10 anos; a máscara negra só aparece depois da Prova da Sombra (PG2).
V.CS_MISSOES = {
  // ---------- Capítulos I e II: o deserto, Rayden, a aldeia ----------
  N05: { fim: [
    // refeita 12/12/2026 (pedido do autor: a roupa de Rayden não batia com o jogo; referência: assets/actors/rayden/pose.png)
    { p: 'Rayden como no sprite do jogo (cabelo preto longo com trancinha, olhos verdes, cachecol vinho, túnica vinho de manga curta sobre camisa preta, capa vermelha, calça escura, botas marrons; sem armadura) agachado ao lado de Zero (10 anos, cabelo branco, olhos amarelos) no capim seco à beira de um lago do deserto ao entardecer, a presa abatida aos pés deles', texto: 'Rayden: "Agora a parte difícil: não desperdiçar."' },
  ] },
  PG1: { ini: [
    { p: 'Pátio de terra batida de um quartel de aldeia no deserto, um oficial da guarda Fozag de armadura escura com um grande livro aberto, Zero (10 anos, cabelo branco, sem máscara) de pé diante dele, duas feras de treino acorrentadas ao fundo', texto: 'O Oficial do Quartel registra os exilados no Livro da Guarda. Sem o ingresso, nenhuma ordem é dada a Zero.' },
  ] },
  N15: { fim: [
    { p: 'Estacas de rota de madeira arrancadas e fincadas de novo na areia, marcas de rodas de carroça desviando para outro caminho entre as dunas, crepúsculo vermelho', texto: 'As estacas foram arrancadas e fincadas de novo. A caravana não se perdeu. Alguém mudou o caminho.' },
  ] },
  N17: { fim: [
    { p: 'Um poço de pedra antigo no centro de uma aldeia pobre do deserto, à noite; da escuridão lá embaixo sobe uma névoa fria esverdeada', texto: 'Todos bebem do mesmo poço. O que adoece a aldeia mora lá embaixo.' },
  ] },
  N19: { fim: [
    { p: 'Acampamento de caçadores abandonado na boca de uma caverna: fogueira apagada, mochilas rasgadas, lanças quebradas, marcas profundas de garras na rocha seguindo para o fundo escuro', texto: 'Os rastros de garra seguem para o fundo. Para o ninho.' },
  ] },
  PG2: { ini: [
    { p: 'Campo de Descarte Fozag à noite, sucata e ossos; um oficial da guarda joga uma máscara de pano escuro para Zero (10 anos, cabelo branco, cachecol vermelho de Rayden)', texto: 'O Oficial joga uma máscara de pano escuro. Zero a amarra sob o cachecol vermelho de Rayden.' },
    { p: 'Zero (cabelo branco solto ao vento, máscara negra, cachecol vermelho) de pé no alto de uma pilha de sucata do deserto contra a lua, silhueta de um vigia com lanterna ao longe', texto: 'O menino do Campo de Descarte já não parece um menino.' },
  ] },
  // ---------- Capítulo III/IV: a fortaleza, Blade ----------
  N23: { ini: [
    { p: 'Cela de pedra escura de masmorra, paredes cobertas de riscos de contagem de dias feitos à unha, uma manivela de ferro enferrujada presa a uma grade, luz fraca de tocha', texto: 'Riscos de dias, nas três celas de baixo. Alguém contou o tempo aqui.' },
  ] },
  N35: { ini: [
    { p: 'Ravina estreita de rocha ao entardecer; uma patrulha de soldados passa lá embaixo enquanto, numa saliência acima, uma fera escura espreita; Zero (máscara negra, cabelo branco) agachado nas sombras observando a fera', texto: 'Algo segue a patrulha de Blade. Precisa morrer antes que ela chegue, e sem que ninguém veja.' },
  ] },
  N39: { ini: [
    { p: 'Cozinha de caserna à noite, panelas penduradas, uma cozinheira cochilando perto do fogo; Zero (10 anos, cabelo branco) esgueirando-se até a despensa com um pão', texto: 'À noite, pela caserna. Um pão escondido, para dividir com Blade.' },
  ] },
  N41: { ini: [
    { p: 'Quarto austero de um herdeiro numa fortaleza: cama simples, armadura escura num suporte, e na parede um retrato de família pintado a óleo, meio na sombra', texto: 'O quarto de Blade. E o retrato da família.' },
  ] },
  N45: { ini: [
    { p: 'Vista por trás de uma grade de ferro de galeria para uma imensa Sala do Trono gótica e sombria, colunas altas, estandartes, um trono vazio sob uma luz fria', texto: 'Pela passagem da biblioteca, a grade da galeria. Lá embaixo, a Sala do Trono.' },
  ] },
  N51: { ini: [
    { p: 'Zero (máscara negra, cabelo branco, cachecol vermelho) no alto de uma torre de pedra, diante de uma janela em arco aberta para a noite e para as luzes distantes de uma cidade', texto: 'Depois da Decisão, a torre. E a janela.' },
  ] },
  PG3: { ini: [
    { p: 'Praça dos Duelos de pedra cercada de público, dois veteranos da Guarda Fozag de armadura pesada avançando ao mesmo tempo contra Zero (máscara negra, cabelo branco, katana)', texto: 'Dois veteranos da Guarda ao mesmo tempo. Dois minutos e meio. A Prova do Contrato.' },
  ] },
  N53: { ini: [
    { p: 'Acampamento militar no deserto ao amanhecer, tendas e estandartes; um quadro de madeira com folhas pregadas (a lista da seleção final), jovens candidatos reunidos diante dele; ao fundo as Terras Ressecadas', texto: 'O quadro da seleção final. Depois dele, as Terras Ressecadas.' },
  ] },
  // ---------- A estrada para a capital e o torneio ----------
  MC1: { ini: [
    { p: 'Elysia Onsep (cabelo preto longo, olhos violeta, capa verde-escura com runas verdes brilhantes) ajoelhada gravando runas luminosas num selo de pedra rachado numa ravina do deserto', texto: 'O selo Onsep da ravina rachou, e os bichos do deserto seguiram a caravana. Elysia vai regravá-lo.' },
    { p: 'Criaturas do deserto descendo as encostas de uma ravina ao entardecer em direção a um círculo de runas verdes brilhantes; Zero (máscara negra, cabelo branco) de guarda diante dele', texto: 'Enquanto ela grava as runas, alguém precisa segurar o resto.' },
  ] },
  MC2: { ini: [
    { p: 'Pátio de estalagem de estrada à noite, estábulo invadido por feras do deserto; Liam Vanires (cabelo castanho, olhos azuis, capa vermelha, armadura dourada) segurando o pátio sozinho com espada e escudo', texto: 'Na noite da estalagem, bichos do deserto invadem o estábulo. Liam Vanires, filho do Rei, segura o pátio.' },
    { p: 'Zero (máscara negra, cabelo branco) entrando por uma janela de palheiro de madeira à noite, luz de tochas e sombras de feras lá embaixo', texto: 'Zero entra pela janela do palheiro para abrir a porta.' },
  ] },
  MC3: { ini: [
    { p: 'Fornalha gigante de uma guilda de ferreiros apagada e fria, um duto de esgoto arrombado no chão de pedra com marcas de criaturas; Gareth Aron (cabelo castanho longo, faixa azul na testa) descendo pela abertura', texto: 'A fornalha do Olho de Ferro apagou: coisas subiram do esgoto pelo duto. Gareth Aron desce para resolver.' },
  ] },
  MC4: { ini: [
    { p: 'Curtume sombrio de bairro pobre, tanques de couro, uma grade velha de ferro no chão aberta para a escuridão; Isis Boamek (cabelo loiro, armadura prateada) descendo, Zero logo atrás', texto: 'Crianças somem no Curtume do Bairro Baixo. Isis Boamek desce atrás do que mora sob a grade velha.' },
  ] },
  MC5: { ini: [
    { p: 'Jaulas de ferro arrombadas nos subterrâneos de um coliseu, feras soltas nas galerias à luz de tochas; Draven Boamek (barba preta, cabelo espetado, gola de pele) de braços cruzados olhando para Zero', texto: 'As feras do torneio escaparam das jaulas sob o Coliseu. Draven quer resolver antes que o pai saiba.' },
  ] },
  MC6: { ini: [
    { p: 'Arcos de pedra de uma ponte sob o Coliseu à noite, água escura, algo enorme se movendo nas sombras; Kael Koani (cabelo preto preso, roupa escura) descendo em silêncio, Zero o seguindo', texto: 'À noite, algo caça sob os arcos da ponte. Kael Koani desce sem dizer nada. Zero vai atrás.' },
  ] },
  N78: { ini: [
    { p: 'Portão alto de ferro de uma mansão nobre do clã Fozag numa capital gótica à noite, estandarte preto e carmesim, guardas mascarados; Zero (máscara negra) pequeno diante do portão fechado', texto: 'A casa Fozag da capital. O portão não se abre para qualquer um.' },
  ] },
  N89: { ini: [
    { p: 'Telhados e torres de uma capital gótica ao entardecer com um grande sino de vésperas; Zero (máscara negra, cabelo branco) agachado numa beirada olhando a janela iluminada de um gabinete', texto: 'Ao sino das vésperas, o gabinete do General fica um minuto sem guarda.' },
  ] },
  N95: { ini: [
    { p: 'Catacumbas sob um coliseu, corredor dos competidores com armas penduradas nas paredes de pedra; Zero (máscara negra, cabelo branco) escolhendo uma katana e uma adaga à luz de velas', texto: 'Katana e adaga para a quarta luta. Nenhuma cura.' },
  ] },
  // ---------- Os Dossiês da Ordem ----------
  OM01: { ini: [
    { p: 'Salão do Conselho de uma ordem militar, uma grande mesa com o mapa operacional de Valfendra iluminado por velas, o General Ludo (figura imponente de armadura escura, de costas) apontando um posto no mapa', texto: 'O primeiro mandato: o mapa operacional do Conselho, a Guarita dos Portões e uma patrulha que deixou só um registro.' },
  ] },
  OM02: { ini: [
    { p: 'Estrada verde entre florestas sombrias até ruínas de um posto avançado abandonado; rastros de botas e de sangue na lama, um estandarte caído', texto: 'A Patrulha Sete não voltou. Os rastros levam às Ruínas do Leste.' },
  ] },
  OM03: { ini: [
    { p: 'Caravana destruída e queimada no fim de um deserto, carroças viradas, cinzas sopradas pelo vento ao crepúsculo', texto: 'Cinzas no vento. Uma caravana destruída, e uma carga que alguém quis esconder.' },
  ] },
  OM04: { ini: [
    { p: 'Uma fenda vertical rasgada no ar sobre a areia no fim do deserto, bordas roxas e pulsantes, a paisagem ao redor distorcida; Zero (máscara negra) a distância segura', texto: 'O primeiro rasgo. Recolher a amostra sem atravessar a abertura.' },
  ] },
  OM05: { ini: [
    { p: 'Claustro gótico de pedra branca com vitrais; John Vanberk (executor de armadura branca e dourada) diante de um círculo de sete pedestais rúnicos, três deles vazios', texto: 'Com o Executor John Vanberk, ao Claustro do Véu Branco: sete runas de contenção, e três pedras faltando.' },
  ] },
  OM06: { ini: [
    { p: 'Torre do sino numa garganta de rocha ao entardecer, mecanismo de engrenagens de bronze quebrado, sombras de criaturas subindo as encostas', texto: 'O sino da Garganta precisa tocar de novo. E as criaturas não querem.' },
  ] },
  OM07: { ini: [
    { p: 'Galerias subterrâneas inundadas sob um poço, água escura que exala névoa gelada, gelo nas pedras, luz fria esverdeada vindo do fundo de uma cisterna', texto: 'A água que rouba o calor. A corrupção do Poço Morto tem origem lá embaixo.' },
  ] },
  OM08: { ini: [
    { p: 'Rua das Forjas de uma capital à noite, uma grande fornalha de guilda parada e fria; dentro, um lingote de ferro escuro gravado (o Ferro de Âncora) sobre uma bigorna', texto: 'A Fornalha Aron parou. O Ferro de Âncora precisa chegar à Forja Viva dos Boamek.' },
  ] },
  OM09: { ini: [
    { p: 'Penhascos com ninhos de criaturas aladas; uma figura encapuzada antiga (o Guardião do Véu) conduz até a entrada de uma torre soterrada coberta de inscrições', texto: 'O Guardião do Véu leva até a torre soterrada. Só o que for autorizado volta com Zero.' },
  ] },
  OM10: { ini: [
    { p: 'Três manchas escuras idênticas no chão em três lugares (um esgoto, uma ruína, a areia do deserto), compostas lado a lado como um tríptico sombrio', texto: 'Três cicatrizes iguais, em três lugares distantes. Não é coincidência.' },
  ] },
  OM11: { ini: [
    { p: 'Arquivo de uma ordem antiga, estantes altíssimas, um mecanismo de três lacres coloridos (vermelho, verde e violeta) selando uma seção proibida', texto: 'O Arquivo dos Juramentos. Copiar só o que foi autorizado, sem tocar no que é selado.' },
  ] },
  OM12: { ini: [
    { p: 'Câmara subterrânea de registros sob um campo de sucata, dois braseiros acesos revelando inscrições antigas de uma guerra milenar nas paredes', texto: 'Sob o Campo de Descarte, as paredes guardam ecos da Guerra do Milênio.' },
  ] },
  OM13: { ini: [
    { p: 'Ala dos registros de uma fortaleza Fozag (preto e carmesim), estantes reviradas, uma máscara partida caída no chão, invasores encapuzados nas sombras', texto: 'Alguém entrou na Ala dos Registros e escondeu documentos dentro da própria Fortaleza.' },
  ] },
  OM14: { ini: [
    { p: 'Masmorra de correntes penduradas, uma batedora ferida encostada numa parede, criaturas se aproximando no escuro, uma saída distante iluminada', texto: 'Na Masmorra das Correntes, uma batedora ferida. Abrir a rota e trazê-la de volta.' },
  ] },
  OM15: { ini: [
    { p: 'Telhados de uma capital gótica à noite sob a lua, Zero (máscara negra, cabelo branco) seguindo pistas entre chaminés rumo a um distrito escondido', texto: 'O relatório roubado do Arquivo Koani. Pelos telhados e esgotos, sem ser pego.' },
  ] },
  OM16: { ini: [
    { p: 'Subsolo queimado e cavernoso, rochas carbonizadas, uma criatura com casca rachada que pulsa como se respirasse, luz de brasas e fenda roxa ao fundo', texto: 'No Subsolo Queimado, uma fenda que respira. E a Casca que a guarda.' },
  ] },
  OM17: { ini: [
    { p: 'Portões monumentais de uma capital sob cerco ao anoitecer, criaturas avançando em ondas, civis fugindo, soldados nos mecanismos de defesa', texto: 'O cerco aos Portões da Capital. Quatro ondas, e o mecanismo de contenção não pode cair.' },
    { p: 'Zero (máscara negra, cabelo branco) de pé diante de uma coluna de mecanismo de latão com engrenagens, enfrentando uma horda que chega pela estrada em chamas', texto: 'Evacuar os civis. Segurar o portão.' },
  ] },
  OM18: { ini: [
    { p: 'Núcleo antigo sob os esgotos de uma capital, uma máquina arcana corrompida com três componentes brilhando em roxo doentio, uma guardiã colossal despertando', texto: 'O Núcleo Antigo, sob os esgotos. Três componentes corrompidos, e a Guardiã.' },
  ] },
  OM19: { ini: [
    { p: 'Quatro generais de clãs diferentes reunidos em torno da mesa do Conselho, um grande objeto de ferro gravado (a Âncora) no centro, luz de velas', texto: 'Os quatro Generais dão as instruções. A Âncora desce ao Subsolo Queimado.' },
    { p: 'Especialistas de manto ativando pontos de ancoragem num subsolo em chamas, raios de contenção dourados contra uma fenda roxa, Zero defendendo-os', texto: 'A última contenção. Temporária, mas precisa aguentar.' },
  ] },
  OM20: { ini: [
    { p: 'Pátio de treino de uma ordem ao amanhecer, um estandarte azul do clã Vanires erguido no centro, quatro generais observando de uma galeria', texto: 'O Julgamento dos Quatro Generais. Proteger o estandarte, sem abandoná-lo.' },
  ], fim: [
    { p: 'Salão do Conselho, os quatro generais de pé, Zero (máscara negra) ajoelhado diante deles, luz dourada entrando por janelas altas', texto: 'A decisão do Conselho.' },
  ] },
  // ---------- Finais de Rank S e X (Torre de Caça) ----------
  LO5: { ini: [
    { p: 'Fosso profundo de uma torre de caça, um colosso de pedra e carne acorrentado se erguendo da escuridão, Zero minúsculo na borda', texto: 'O Colosso do Fosso. Com a autorização do Monarca.', tremor: 2.5 },
  ] },
  XO5: { ini: [
    { p: 'Coração de uma torre de caça tomado por uma raiz necrótica gigantesca, pulsante, cheia de rostos e ossos, luz doentia', texto: 'A Raiz Necrótica, no Coração da Torre.' },
  ] },
  KO6: { ini: [
    { p: 'Duas ameaças em lados opostos de uma torre de caça: um colosso no fosso e uma criatura deformada emergindo de um oásis podre', texto: 'O Julgador: o Colosso do Fosso e A Coisa do Oásis.' },
  ] },
  RO5: { ini: [
    { p: 'Uma matriarca de dunas monstruosa e uma criatura do oásis podre, frente a frente sob o sol vermelho do deserto', texto: 'As Duas Rainhas: a Matriarca das Dunas e A Coisa do Oásis.' },
  ] },
};
