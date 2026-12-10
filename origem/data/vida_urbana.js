window.V = window.V || {};
// Vida urbana (pedido do autor de 13/11): os figurantes com as cores novas (src/variantes.js) são a população.
// Os NPCs de cor original continuam sendo os importantes (missões, lojas, história); os figurantes nunca têm [E].
// Cada figurante ganha:
//  - nome e sobrenome de família;
//  - papel na casa (pai, mãe, filho, filha, avô, avó) e parentes na mesma sala;
//  - uma história própria vivida neste mundo;
//  - memória de Zero: quantas vezes o viu (S.mundo.conhecidos).
// Famílias conversam entre si com falas próprias, crianças seguem o pai ou a mãe, e a casa se reúne à noite.
// Dentro de casa, as famílias ficam reunidas (casas novas da Aldeia).
// Tom: gente cansada num deserto que caça, a Guerra e a Guarda ao fundo. Sem nomes do canon.
V.VIDA_URBANA = {
  nomes: {
    h: ['Tobias', 'Halim', 'Orvan', 'Bento', 'Remo', 'Saul', 'Tarik', 'Edran', 'Lúcio', 'Nadir', 'Joran', 'Breno', 'Elias', 'Iago', 'Malek', 'Davi', 'Caetano', 'Ruy', 'Faris', 'Otávio'],
    m: ['Lena', 'Marta', 'Iara', 'Selma', 'Nádia', 'Ruth', 'Alba', 'Yara', 'Clara', 'Dália', 'Hana', 'Zaira', 'Tessa', 'Mira', 'Odete', 'Sara', 'Lia', 'Joana', 'Amina', 'Vera'],
    menino: ['Pipo', 'Téo', 'Nico', 'Duda', 'Caio', 'Beto', 'Lino', 'Rafa'],
    menina: ['Bia', 'Lulu', 'Nina', 'Tata', 'Mel', 'Rosa', 'Cora', 'Lis'],
  },
  sobrenomes: ['Areal', 'Sorvo', 'Duarte', 'Quebra-Pedra', 'Vasques', 'Moura', 'Talhado', 'Brasa', 'Poço-Fundo', 'Rocha', 'Varela', 'Cardo', 'Salgueiro', 'Ventania', 'Corda-Velha', 'Teixo'],
  // sprites que são de mulher e de criança (o resto: homem adulto)
  fem: /mulher_jarra|menina|mercadora_pocoes/, crianca: /^(menina|menino)/, idoso: /herbalista|mercadora_pocoes|senhor_aldeia/,

  // histórias próprias: uma é contada quando Zero passa perto (uma por visita). Por ocupação e, se houver, por papel.
  historias: {
    lavrador: ['Perdi duas colheitas para a praga. Este ano, a cerca aguenta.', 'Meu pai plantava aqui antes da Guerra. A terra lembra dele mais que eu.', 'Achei um osso do tamanho de uma porta no sulco. Enterrei de novo.', 'Quando a chuva vem, a gente nem dorme. Fica olhando.'],
    carregador: ['Levei carga para a Fortaleza por dez anos. Nunca me deixaram passar do portão.', 'Uma vez a carroça voltou sem o boi. Até hoje não sei o que levou.', 'Minhas costas contam cada estrada desta terra.', 'Carrego para quem paga. Já carreguei caixão de criança. Pesa mais.'],
    aguadeira: ['O poço do meu bairro secou no ano da tempestade vermelha. Ando o dobro desde então.', 'Minha mãe dizia que água limpa é a primeira riqueza. Ela tinha razão.', 'Já tirei um bicho do balde que tinha olhos demais.', 'Criei três filhos com o que cabe num balde por dia.'],
    artesao: ['Fiz a tranca da casa do vizinho. Não aguentou a noite. Faço melhor agora.', 'Aprendi o ofício com um velho que perdeu as duas mãos na Guerra. Ensinava com a voz.', 'Madeira boa vem do sul. Quem vai buscar nem sempre volta.', 'Cada dobradiça que faço é uma porta que fica de pé.'],
    velho: ['Vi a Guerra começar. Não vou ver acabar.', 'Já fui caçador. Hoje caço o sono.', 'Enterrei dois filhos e um neto. A areia não devolve nada.', 'Lembro de quando o céu não tinha aquele risco. Ninguém mais lembra.'],
    mercadora: ['Vendo sal para quem tem medo do escuro. Vende bem.', 'Meu marido abriu esta banca. Eu mantive aberta.', 'Já troquei tecido por uma faca e a faca por um remédio. Tudo gira.', 'Quem pechincha muito não volta. Quem volta, eu lembro.'],
    crianca: ['Meu irmão diz que vai entrar na Guarda. Eu vou primeiro.', 'Achei um dente de fera! Minha mãe mandou jogar fora. Escondi.', 'De noite eu conto os sinos. Se faltar um, alguém sumiu.', 'Quando eu crescer, vou ter uma espada igual à sua.'],
    viajante: ['Atravessei o deserto a pé duas vezes. Na segunda, sozinho.', 'Venho de uma vila que não existe mais. Não pergunte qual.', 'Durmo onde a fogueira é maior. Aprendi isso cedo.', 'Já vi uma fera do tamanho de uma torre andar ao longe. Não olhou para mim. Sorte.'],
    mascate: ['Compro barato de quem foge e vendo caro para quem fica. Não me orgulho.', 'Minha carroça já cruzou três fronteiras sem ser roubada. Quatro, contando esta manhã.', 'Tenho tudo. Menos sossego.', 'O Fozag cobra pedágio até da sombra.'],
    curandeira: ['Costurei mais gente do que lembro o nome. Lembro das cicatrizes.', 'Minha avó curava com erva. Eu curo com erva e com mentira: "vai ficar bem".', 'Já tirei veneno de mordida com a boca. Não recomendo.', 'Febre de deserto mata mais que fera. Ninguém canta sobre febre.'],
  },
  // falas de família (conversa entre parentes): pares [a, b, ...]
  casal: [
    ['Comeu alguma coisa hoje?', 'Comi a sua preocupação. Engorda.'],
    ['O telhado vai aguentar a próxima tempestade?', 'Vai. Se não aguentar, a gente aguenta.'],
    ['Lembra quando a gente chegou aqui?', 'Lembro. Você jurou que era por pouco tempo.'],
    ['Guardei um pouco de carne para amanhã.', 'Amanhã a gente vê. Hoje você come.'],
    ['Ouvi barulho no telhado ontem.', 'Era o vento. Diz que era o vento.'],
    ['O menino anda falando da Guarda.', 'Deixa sonhar. Sonhar ainda é de graça.'],
  ],
  paisFilhos: [
    ['Não vá longe!', 'Só até a esquina!'],
    ['Lavou as mãos?', 'Lavei... quase.'],
    ['Quem te ensinou essa palavra?', 'O tio da carroça!'],
    ['Segura minha mão na rua.', 'Eu já sou grande!'],
    ['Pai, as feras têm mãe?', 'Têm. E elas também mandam ficar perto de casa.'],
    ['Conta a história do caçador de novo?', 'Só se dormir logo depois.'],
  ],
  irmaos: [['É minha vez!', 'Não é não!'], ['Aposto que eu corro mais.', 'Aposta perdida.'], ['Você viu o garoto da espada?', 'Vi! Ele nem piscou.']],
  avos: [['Vovô, conta da Guerra?', 'Conto da paz. É mais curta.'], ['Vó, por que o céu tem um risco?', 'Porque alguém quebrou o que não devia.']],
  // reunião da casa (à noite e dentro de casa)
  reuniao: ['A mesa é pouca, mas é nossa.', 'Hoje ninguém sai depois do sino.', 'Passa o pão. Devagar.', 'Amanhã é outro dia. Se vier.'],

  // reconhecimento de Zero (cresce com o progresso e com quantas vezes o morador o viu)
  reconhece: {
    primeira: ['Hum. Forasteiro.', 'Você não é daqui.', 'Ei, garoto. Cuidado por onde anda.'],
    deNovo: ['Você de novo por aqui?', 'Lembro de você. O garoto calado.', 'Já te vi passar. Sempre com pressa.'],
    amigo: ['Zero! A rua fica mais segura quando você passa.', 'Volta sempre, menino. Sério.', 'Meu filho fala de você o dia inteiro.'],
    nivel: [[10, 'Dizem que você caça sozinho. É verdade?'], [25, 'É você que limpa as estradas? Obrigado.'], [45, 'Ouvi falar das feras que você derrubou. Até no mercado comentam.'], [80, 'É ele... O caçador dos gigantes.']],
    classe: { gatuno: 'Um Gatuno da Guarda... vou segurar a bolsa.', mercenario: 'O Mercenário de dez anos. Dizem que não erra um golpe.' },
    crianca: ['Você é da Guarda? Me ensina a lutar?', 'Olha, mãe! É ele!', 'Posso ver sua arma? Só olhar!'],
  },
  // casas novas com famílias reunidas (a Aldeia não tem trecho livre: Fazenda da Beira-Estrada e Valfendra)
  casas: [
    { id: 'casa_areal', nome: 'Casa dos Areal', sala: 'ef_fazenda', tx: 40, familia: 'Areal',
      gente: [{ o: 'lavrador', papel: 'pai' }, { o: 'aguadeira', papel: 'mae' }, { o: 'crianca', papel: 'filho' }, { o: 'velho', papel: 'avo' }] },
    { id: 'casa_sorvo', nome: 'Casa dos Sorvo', sala: 'val_a', tx: 50, familia: 'Sorvo',
      gente: [{ o: 'artesao', papel: 'pai' }, { o: 'mercadora', papel: 'mae' }, { o: 'crianca', papel: 'filha' }, { o: 'crianca', papel: 'filho' }] },
  ],
};
