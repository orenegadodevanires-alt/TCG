window.V = window.V || {};
// Vida dos Capítulos I e II (cenários 17–27): itens, documentos, falas, missões N01–N22
// (docs/CANONE_EXPANSAO.md §8.1 e §8.2) e as travas das etapas do roteiro. Salas em data/expansao_c1c2.js.
//
// Missões obrigatórias e a etapa que cada uma segura (o gesto que fecha a etapa só vale depois dela):
//   N01 Sucata (2–3) ............ beber na poça do Campo não fecha a etapa 3 (Sede)
//   N05 Lago Seco (11–12) ....... assar a carne não fecha a etapa 12 (Não Desperdice Carne)
//   N07 Barracão (21–22) ........ Oram não paga o serviço (etapa 22)
//   N11 Enfermaria (35–36) ...... o Mestre não recebe Zero (fim da etapa 35, a recusa)
//   N13 Torre (41–42) ........... os três cactos não fecham a etapa 42
//   N15 Rota Desviada (44–45) ... a passagem para a Caravana (etapa 45) só abre seguindo as estacas
//   N17 Casa dos Doentes (51–52)  a passagem sob o poço (etapa 52) só depois de ouvir os doentes
//   N19 Acampamento (61–62) ..... a passagem para o Ninho (etapa 62) só depois do acampamento
// Nenhuma recompensa em ouro antes da etapa 66 (N21, a única com ouro, abre depois da 69).
// Rayden só aparece entre as etapas 10 e 40 e nunca é curado (N05, N06, N11).
(function (V) {
  'use strict';
  const L = (...t) => t;
  const Z = (text) => ({ who: null, text });          // narração (Zero não fala)
  const MS = () => V.missoes, VD = () => V.vida;
  const est = (S, id) => (V.missoes ? V.missoes.estado(S, id) : 'nova');
  const feita = (S, id) => est(S, id) === 'feita';
  const inicia = (G, id) => { if (V.missoes && est(G.S, id) === 'nova') V.missoes.inicia(G, id); };

  // ---------- itens e materiais ----------
  Object.assign(V.ITEMS, {
    trapo: { name: 'Trapo', type: 'consumivel', valor: 2, usa: { cura: 10 }, desc: 'Pano limpo da sucata. Amarrado na ferida, segura o sangue: +10 de vida.' },
    cantil_vazio: { name: 'Cantil Vazio', type: 'tool', valor: 3, desc: 'Couro velho e seco. Enche numa fonte: a poça do Campo serve.' },
    agua_turva: { name: 'Água Turva', type: 'consumivel', valor: 1, usa: { evento: 'c1_agua_turva' }, desc: 'Água cavada no leito seco. Mata a sede (+25) e deixa a barriga ruim (−2 de vida).' },
    cha_raiz: { name: 'Chá de Raiz Amarga', type: 'consumivel', valor: 5, usa: { evento: 'c1_cha_raiz' }, desc: 'Receita de Haddad. Corta pela metade o veneno de bicho. Não cura feridas.' },
    luneta: { name: 'Luneta de Sentinela', type: 'key', desc: 'Achada na Torre dos Sentinelas. Por ela se vê longe no deserto aberto. Foi assim que olharam Zero.' },
    estaca_marcada: { name: 'Estaca Marcada', type: 'quest', desc: 'Estaca de rota de ferro com o selo do clã no anel. Alguém a mudou de lugar.' },
    pepita: { mat: true, name: 'Pepita de Cobre', type: 'material', valor: 6, desc: 'Cobre da mina velha. Qadir compra.' },
  });
  Object.assign(V.MATS, {
    engrenagem_torta: { name: 'Engrenagem Torta' },
    osso_lobo: { name: 'Osso Velho de Lobo' },
    pepita: { name: 'Pepita de Cobre' },
  });

  // ---------- documentos ----------
  Object.assign(V.DOCS, {
    caderno_haddad: { title: 'Caderno de Ervas de Haddad', lines: [
      'CADERNO DE ERVAS — H.',
      '',
      'Cacto carnudo: tirar a casca, comer o miolo. Água para dois dias.',
      'Raiz amarga: ferver três vezes. Corta a febre. Corta pela metade o veneno de aranha.',
      'Casca de espinho: só em ferida aberta. Arde.',
      '',
      '[a página seguinte foi arrancada; sobrou só a margem]',
      '"...pó de osso para o fôlego — levaram para o laboratório os homens do posto."',
    ] },
    livro_leitos: { title: 'Livro de Leitos do Posto Leste', lines: [
      'POSTO FOZAG DO LESTE — LIVRO DE LEITOS',
      '',
      'Leito 1: soldado do clã, perna aberta. Alta em seis dias.',
      'Leito 2: mestre do clã, febre. Alta em dois dias.',
      '',
      'Leitos reservados ao pessoal do clã.',
      'Exilados não constam.',
    ] },
    livro_vigia: { title: 'Livro de Turnos da Torre', lines: [
      'TORRE DE OBSERVAÇÃO — LIVRO DE TURNOS',
      '',
      'Noite. Vento leste. O sujeito sobreviveu à terceira noite fria. Não intervir.',
      'Dia. O sujeito achou cacto. Comeu a casca também.',
      'Noite. O sujeito dormiu de costas para a pedra. Aprendeu sozinho.',
      '',
      'Ordem do posto: as sentinelas só impedem a morte. Nada mais.',
      '[última folha] Torre desativada. Turno transferido para as Dunas.',
    ] },
  });

  // ---------- loja: o barracão de Oram (troca em carne; nada de ouro antes da etapa 66) ----------
  // abre com N07 (o quadro de trocas); com N08 (a pedra da balança), cada troca custa uma carne a menos
  const TO = V.LOJAS && V.LOJAS.troca_oram;
  if (TO && !TO._c1) {
    TO._c1 = true;
    const orig = TO.vende.slice(), novos = [];
    for (const v of orig) {
      novos.push(Object.assign({}, v, { se: { flag: 'mis_N07', semFlag: 'mis_N08' } }));
      novos.push(Object.assign({}, v, { preco: Math.max(1, v.preco - 1), se: { flag: ['mis_N07', 'mis_N08'] } }));
    }
    TO.vende = novos;
  }

  // ---------- falas ----------
  const H = (t) => ({ who: 'Velho Haddad', text: t });
  const RAY = (t) => ({ who: 'Rayden', text: t });
  Object.assign(V.FALAS, {
    // N02: a caixa presa debaixo da chapa
    c1_caixa_presa: [{ linhas: L(Z('A caixa está presa debaixo de uma chapa de ferro. Zero puxa com as duas mãos. Puxa de novo.'), Z('A tampa cede. Dentro, enrolado num pano, um cantil de couro. Vazio e seco.')),
      faz: [{ flag: 'sucata_caixa' }, { inicia: 'N02' }, { obj: ['N02', 'caixa'] }] }],
    // N06: o leito seco
    c1_leito: [{ linhas: L(Z('Zero cava com as mãos onde a raiz ainda é verde. Embaixo, a terra é fria e úmida.')) }],
    // N08: a balança e a pedra
    c1_balanca: [{ linhas: L(Z('Uma balança de pratos de cobre. Vazia, ela pende para a esquerda. Não devia pender para lado nenhum.')),
      faz: [{ flag: 'c1_balanca_vista' }, { inicia: 'N08' }, { obj: ['N08', 'balanca'] }] }],
    c1_pedra: [{ linhas: L(Z('Debaixo do prato esquerdo, presa com resina, uma pedrinha chata. Pesa o bastante para enganar.'),
      { who: 'Oram (da porta)', text: 'Achou, é? Tá bom, tá bom. Daqui em diante, troca honesta. E um pouco mais, para você esquecer.' }),
      faz: [{ flag: 'c1_pedra_achada' }, { obj: ['N08', 'pedra'] }] }],
    // raiz amarga (horta de Haddad, celeiro, Campo)
    c1_raiz: [{ linhas: L(Z('Zero arranca a raiz. Escura, torta, amarga até no cheiro.')), faz: { da: 'raiz_amarga' } }],
    // Haddad (em casa à noite; de dia na rua, pela mesma memória)
    c1_haddad: [
      { se: { mat: { raiz_amarga: 3 }, missao: 'N09', estado: 'ativa' }, linhas: L(H('Três raízes. Boas, grossas. Fervo agora. Leva duas canecas: corta pela metade o veneno de bicho.'), H('Não é remédio de tudo. Ferida feia, flecha de soldado, isso o chá não resolve.')),
        faz: [{ tiraMat: { raiz_amarga: 3 } }, { obj: ['N09', 'raizes'] }] },
      { se: { missao: 'N09', estado: 'nova', passoMin: 25 }, linhas: L(H('Você é o menino que veio do Campo. Faz um favor a um velho? Três raízes amargas.'), H('Ela cresce onde a água some: na horta atrás de casa, no fundo do celeiro, perto da poça do Campo. Com elas eu faço chá.')),
        faz: { inicia: 'N09' } },
      { se: { missao: 'N10', estado: 'nova', passoMin: 25 }, linhas: L(H('Meu caderno de ervas fica na mesa, lá em casa. Pode ler. Só não ria da letra.'), H('Falta uma folha. Os homens do posto levaram, faz tempo. Para o laboratório, disseram.')),
        faz: { inicia: 'N10' } },
      { se: { flag: 'mis_N09' }, linhas: L(H('Chá de raiz, uma carne a caneca. Tem uma caneca na mesa de casa, para quem pagar.')) },
    ],
    c1_troca_cha: [
      { se: { item: 'carne' }, linhas: L(Z('Zero deixa uma carne crua na mesa. Haddad enche uma caneca de chá e tampa com pano.')), faz: [{ toma: 'carne' }, { da: 'cha_raiz' }] },
      { linhas: L(Z('Uma caneca de chá tampada com pano. Haddad troca por uma carne crua.')) },
    ],
    // N11: Rayden ferido na enfermaria
    c1_rayden_enf: [
      { se: { flag: 'mis_N11' }, linhas: L(RAY('Lacrado. Eu sabia. Tudo bem.'), RAY('Vai lá. Fala com o mestre. Eu aguento em pé.')) },
      { linhas: L(RAY('Os armários. Olha os armários. Qualquer pano limpo serve.'), RAY('Eu só preciso parar de sangrar.')) },
    ],
    c1_mestre_enf: [{ linhas: L('Enfermaria do clã. Exilado não entra aqui.', 'Saia antes que eu chame alguém.') }],
    // N17 e N18: os doentes
    c2_nahla: [{ linhas: L('Fervo duas vezes. Não adianta. A água tem gosto de ferro, menino.', 'Todo mundo bebe do mesmo poço. Não tem outro.') }],
    c2_lia: [
      { se: { item: 'cha_raiz', missao: 'N18', estado: 'nao_feita' }, linhas: L('Chá do Haddad? Amargo... mas é bom. Obrigada.', Z('A menina dorme logo depois, quieta pela primeira vez.')),
        faz: [{ inicia: 'N18' }, { toma: 'cha_raiz' }, { obj: ['N18', 'entregar'] }] },
      { se: { item: 'agua', missao: 'N18', estado: 'nao_feita' }, linhas: L('Água de cantil? Não é do poço? ... É doce. Obrigada.', Z('A menina bebe devagar e fecha os olhos.')),
        faz: [{ inicia: 'N18' }, { toma: 'agua' }, { obj: ['N18', 'entregar'] }] },
      { se: { missao: 'N18', estado: 'feita' }, linhas: L('A febre baixou um pouco. Quando eu sarar, vou ver o que tem no fundo do poço.') },
      { linhas: L('Tá quente. Tudo tá quente.', 'A água do poço tem gosto de moeda velha. Eu queria água de outro lugar.'), faz: { inicia: 'N18' } },
    ],
    c2_teodor: [{ linhas: L('Bebi do poço, como todo dia. Desde a chuva negra a água pesa na barriga.', 'Gosto de ferro na boca o dia inteiro. Até no sono.') }],
    c2_nahla_bem: [{ linhas: L('A água voltou a ser água. As esteiras eu vou queimar.', 'Lia já corre pela aldeia. Obrigada, menino.') }],
    // N16: a estaca marcada
    c2_estaca_selo: [{ linhas: L(Z('Zero arranca a estaca. É pesada, de ferro bom, e o selo do clã brilha no anel.')), faz: [{ inicia: 'N16' }, { da: 'estaca_marcada' }, { obj: ['N16', 'estaca'] }] }],
    // N21: os veios de cobre
    c2_veio: [{ linhas: L(Z('Zero raspa o veio com a ponta da lâmina. Uma pepita de cobre cai na palma da mão.')), faz: { da: 'pepita' } }],
  });

  // ---------- missões N01–N22 ----------
  const M = (id, titulo, obrig, entre, desc, objetivos, recompensa, extra) => Object.assign({ id, titulo, obrig, entre, desc, objetivos, recompensa }, extra || {});
  const o = (id, tipo, texto, extra) => {
    const r = Object.assign({ id, tipo, texto }, extra || {});
    if (!r.se && typeof r.alvo === 'string') {
      if (tipo === 'examinar') r.se = { feito: 'visto_' + r.alvo };
      else if (tipo === 'escuta') r.se = { feito: 'escuta_' + r.alvo };
    }
    return r;
  };
  // objetivo marcado só pela fala ou evento da própria missão (alvo que nenhum gesto genérico emite)
  const m = (id, texto, extra) => Object.assign({ id, tipo: 'entregar', alvo: '__c12_' + id, texto }, extra || {});
  // "Entre X e Y" do cânone: abre com a etapa X concluída (S.step > X, ou seja, entre[0] = X + 1)
  Object.assign(V.MISSOES, {
    // ---- Capítulo I ----
    N01: M('N01', 'O Que Eles Jogam Fora', true, [3, 4], 'Juntar peças úteis na sucata do Campo: duas engrenagens tortas e um trapo limpo. Materiais não ocupam a bolsa; o trapo, sim.',
      [o('pecas', 'entregar', 'Duas engrenagens tortas', { alvo: '__c12_pecas', se: { mat: { engrenagem_torta: 2 } } }), o('trapo', 'item', 'Um trapo limpo na bolsa', { alvo: 'trapo', se: { item: 'trapo' } })],
      { xp: 15, toast: 'A poça do Campo continua lá. Agora dá para voltar a ela.' }, { auto: true, sala: 'c1_sucata' }),
    N02: M('N02', 'Caixa Lacrada', false, [3, 4], 'Soltar a caixa presa debaixo da sucata.', [m('caixa', 'Soltar a caixa')], [{ da: 'cantil_vazio' }, { xp: 10 }, { toast: 'O cantil enche numa fonte. A poça do Campo serve.' }], { auto: true, sala: 'c1_sucata' }),
    N03: M('N03', 'Onde Ele Dorme', false, [6, 7], 'Seguir o rastro do lobo até o fundo da toca.', [o('fundo', 'zona', 'Chegar ao fundo da toca', { alvo: 'c1_toca_fundo' })], [{ da: ['carne', 2] }, { xp: 25 }], { auto: true, sala: 'c1_toca' }),
    N04: M('N04', 'Ossos Velhos', false, [6, 7], 'Pegar os ossos antigos no fundo da toca. Não servem para a katana de Rayden: são de outro bicho, mais velho.',
      [o('ossos', 'entregar', 'Três ossos velhos de lobo', { alvo: '__c12_ossos', se: { mat: { osso_lobo: 3 } } })], { xp: 20 }, { auto: true, sala: 'c1_toca' }),
    N05: M('N05', 'Paciência de Caçador', true, [12, 13], 'Esperar no capim seco do lago, parado, e abater a presa pelas costas, como Rayden ensina.',
      [m('abate', 'Esperar parado no capim e abater a presa pelas costas')],
      [{ da: 'carne' }, { xp: 30 }, { diz: [{ who: 'Rayden', text: 'Agora a parte difícil: não desperdiçar.' }, { who: 'Rayden', text: 'Volta para a fogueira da Garganta. Carne crua não serve para nada.' }] }], { auto: true, sala: 'c1_lago' }),
    N06: M('N06', 'Água Que Some', false, [12, 13], 'Cavar no leito seco onde as raízes ainda estão verdes.',
      [o('cavar', 'examinar', 'Cavar em três pontos do leito', { alvo: ['c1_leito_1', 'c1_leito_2', 'c1_leito_3'], n: 3, se: { feito: ['visto_c1_leito_1', 'visto_c1_leito_2', 'visto_c1_leito_3'] } })],
      [{ da: 'agua_turva' }, { xp: 15 }], { auto: true, sala: 'c1_lago' }),
    N07: M('N07', 'Sem Moeda', true, [22, 23], 'Entender a troca de Oram: falar com ele e ler o quadro de trocas do barracão.',
      [m('oram', 'Falar com Oram'), o('quadro', 'examinar', 'Ler o quadro de trocas', { alvo: 'c1_quadro_trocas' })],
      { xp: 20, toast: 'O balcão do barracão de Oram está aberto: troca por carne.' }, { auto: true, sala: 'c1_barracao' }),
    N08: M('N08', 'Pesos Errados', false, [22, 23], 'Descobrir o que há de errado com a balança do barracão.', [m('balanca', 'Examinar a balança'), m('pedra', 'Achar o que pesa no prato')],
      [{ da: 'frutas_secas' }, { xp: 20 }, { toast: 'Oram: cada troca custa uma carne a menos.' }]),
    N09: M('N09', 'Raiz Amarga', false, [25, 26], 'Levar três raízes amargas ao Velho Haddad.', [m('raizes', 'Entregar três raízes amargas')],
      [{ da: ['cha_raiz', 2] }, { xp: 25 }, { toast: 'Haddad troca chá por carne: a caneca fica na mesa da casa dele.' }]),
    N10: M('N10', 'O Caderno de Haddad', false, [25, 26], 'Ler o caderno de ervas do Velho Haddad.', [o('caderno', 'doc', 'Ler o caderno', { alvo: 'caderno_haddad', se: { doc: 'caderno_haddad' } })],
      [{ xp: 20 }, { pista: ['po_osso_folego', 'Caderno de Haddad: "pó de osso para o fôlego — levaram para o laboratório os homens do posto."'] }], { auto: true, sala: 'c1_haddad' }),
    N11: M('N11', 'Bandagens', true, [35, 36], 'Procurar na enfermaria do posto algo para estancar o sangue de Rayden.',
      [o('a1', 'examinar', 'Primeiro armário', { alvo: 'c1_armario_1' }), o('a2', 'examinar', 'Segundo armário', { alvo: 'c1_armario_2' }), o('a3', 'examinar', 'Terceiro armário', { alvo: 'c1_armario_3' }),
        o('placa', 'examinar', 'A placa da parede', { alvo: 'c1_letreiro' })],
      [{ xp: 20 }, { diz: [Z('Tudo lacrado. Nada para ele.'), { who: 'Rayden', text: 'Fala com o mestre. Eu aguento.' }] }], { auto: true, sala: 'c1_enfermaria' }),
    N12: M('N12', 'O Livro de Leitos', false, [35, 36], 'Ler o registro da enfermaria.', [o('livro', 'doc', 'Ler o Livro de Leitos', { alvo: 'livro_leitos', se: { doc: 'livro_leitos' } })],
      [{ xp: 15 }, { pista: ['livro_leitos', 'Leitos reservados ao pessoal do clã. Exilados não constam.'] }], { auto: true, sala: 'c1_enfermaria' }),
    // ---- Capítulo II ----
    N13: M('N13', 'Quem Vigia', true, [42, 43], 'Subir a Torre dos Sentinelas e ler o livro de turnos.', [o('livro', 'doc', 'Ler o livro de turnos', { alvo: 'livro_vigia', se: { doc: 'livro_vigia' } })],
      [{ da: 'luneta' }, { xp: 40 }, { evento: 'c2_coleta_libera' }], { auto: true, sala: 'c2_torre' }),
    N14: M('N14', 'Ração dos Vigias', false, [42, 43], 'Achar a ração escondida na torre.', [m('racao', 'Pegar a ração da caixa')], { toast: 'Uma ração só. O deserto continua não dando nada.' }, { auto: true, sala: 'c2_torre' }),
    N15: M('N15', 'Rastro de Rodas', true, [45, 46], 'Seguir as estacas de rota até a caravana.',
      [o('e1', 'examinar', 'Primeira estaca', { alvo: 'c2_estaca_1' }), o('e2', 'examinar', 'Segunda estaca', { alvo: 'c2_estaca_2' }), o('e3', 'examinar', 'Terceira estaca', { alvo: 'c2_estaca_3' }), o('e4', 'examinar', 'Quarta estaca', { alvo: 'c2_estaca_4' })],
      [{ xp: 40 }, { diz: [Z('As estacas foram arrancadas e fincadas de novo. A caravana não se perdeu. Alguém mudou o caminho.')] }], { auto: true, sala: 'c2_rota' }),
    N16: M('N16', 'Estaca Marcada', false, [45, 46], 'Guardar a estaca com o selo do clã.', [m('estaca', 'Arrancar a estaca marcada')], { xp: 20 }),
    N17: M('N17', 'Gosto de Ferro', true, [52, 53], 'Ouvir os doentes na casa de Nahla antes de descer sob o poço.',
      [o('nahla', 'falar', 'Falar com Nahla', { alvo: 'c2_nahla' }), o('lia', 'falar', 'Falar com Lia', { alvo: 'c2_lia' }), o('teodor', 'falar', 'Falar com Teodor', { alvo: 'c2_teodor' })],
      [{ xp: 30 }, { diz: [Z('Todos bebem do mesmo poço. O que adoece a aldeia mora lá embaixo.')] }], { auto: true, sala: 'c2_doentes' }),
    N18: M('N18', 'Febre da Noite', false, [52, 53], 'Levar água limpa ou chá de raiz amarga a Lia.', [m('entregar', 'Dar água ou chá a Lia')], [{ da: 'frutas_secas' }, { xp: 25 }]),
    N19: M('N19', 'Último Acampamento', true, [62, 63], 'Achar o último acampamento dos caçadores desaparecidos, na fenda da Boca da Caverna.',
      [o('arco', 'examinar', 'O arco quebrado', { alvo: 'c2_arco' }), o('bolsa', 'examinar', 'A bolsa', { alvo: 'c2_bolsa_cacador' }), o('plaqueta', 'examinar', 'A plaqueta', { alvo: 'c2_plaqueta' })],
      [{ xp: 50 }, { diz: [Z('Os rastros de garra seguem para o fundo. Para o ninho.')] }], { auto: true, sala: ['caverna_a', 'c2_acampamento'] }),
    N20: M('N20', 'Carga Largada', false, [62, 63], 'Levar de volta a carga do caçador até a saída do acampamento.', [m('carga', 'Chegar à saída com a carne e o peixe da carga')],
      { xp: 30, toast: 'A bolsa pesa. Lá dentro, no ninho, vai pesar mais.' }, { auto: true, sala: 'c2_acampamento' }),
    N21: M('N21', 'Veio de Cobre', false, [70, 71], 'Minerar cobre na mina velha e vender a Qadir: cinco pepitas.', [m('pepitas', 'Entregar cinco pepitas a Qadir')],
      [{ ouro: 60 }, { toast: 'Qadir compra pepitas de cobre: dez de ouro cada.' }], { auto: true, sala: 'c2_mina' }),
    N22: M('N22', 'Teias no Fundo', false, [70, 71], 'Limpar a galeria funda da mina.', [o('aranhas', 'matou', 'Derrotar três Aranhas de Ossos na mina', { alvo: 'aranha_ossos', n: 3, sala: 'c2_mina' })],
      { xp: 60, toast: 'A galeria funda está limpa: a mina vira atalho até a Boca da Caverna.' }, { auto: true, sala: 'c2_mina' }),
  });

  // ---------- eventos ----------
  const EV = V.EVENTS, TK = V.TALK;
  EV.c1_aviso_sucata = function (G) {
    const S = G.S, f = S.flags; if (f.c1_aviso_sucata || S.step < 3 || feita(S, 'N01')) return;
    f.c1_aviso_sucata = true; inicia(G, 'N01');
    G.say([Z('Logo ali, um monte de ferro velho e caixas quebradas. Os Fozag jogam fora o que não querem mais.'), Z('Agora há onde levar alguma coisa.')]);
  };
  EV.c1_sucata_peca = function (G) {
    const S = G.S, f = S.flags;
    if (!f.c1_dica_mat && (S.mats.engrenagem_torta || 0) >= 1) { f.c1_dica_mat = true; G.toast('Materiais não ocupam a bolsa. Itens, sim.'); }
    if (V.missoes) V.missoes.confere(G, 'N01');
  };
  EV.c1_agua_turva = function (G) { const S = G.S; S.thirst = Math.min(100, S.thirst + 25); S.hp = Math.max(1, S.hp - 2); G.toast('Sede: +25 · a barriga reclama (−2 de vida)'); };
  // o chá corta pela metade o veneno comum; a flecha da etapa 39 é roteirizada e não cede a nada
  EV.c1_cha_raiz = function (G) {
    const S = G.S;
    if (S.flags.veneno && !S.flags.rayden_ausente) { G.toast('O chá desce amargo. Não faz nada contra isto.'); return; }
    if ((S.poison || 0) > 0) { S.poison = Math.floor(S.poison / 2); G.toast('Veneno pela metade.'); } else G.toast('Chá amargo. Nada para curar agora.');
  };
  EV.c1_lago_entrada = function (G) {
    if (feita(G.S, 'N05')) return;
    G.say([RAY('Aqui a presa vem procurar o que sobrou de água. Fica no capim, parado. Agachado, se quiser.'), RAY('Deixa ela passar e virar as costas. Aí, um golpe só. Quem corre atrás come menos.')]);
  };
  EV.c2_aviso_torre = function (G) {
    const S = G.S, f = S.flags; if (f.c2_aviso_torre || S.step < 42 || feita(S, 'N13')) return;
    f.c2_aviso_torre = true; inicia(G, 'N13');
    G.say([Z('Ao longe, sobre a duna, uma torre de pedra. Dali se vê tudo.'), Z('Dali alguém viu tudo.')]);
  };
  EV.c2_racao_pega = function (G) { inicia(G, 'N14'); if (V.missoes) V.missoes.avanca(G, 'N14', 'racao', 1); };
  EV.c2_carga_pega = function (G, ent) { G.S.flags[ent && ent.id === 'c2_carga_2' ? 'c2_carga2' : 'c2_carga1'] = true; };
  EV.c2_carga = function (G) {
    const S = G.S, f = S.flags;
    if (est(S, 'N20') !== 'ativa' || !f.c2_carga1 || !f.c2_carga2) return;
    if (V.missoes.tem(S, 'carne_assada') && V.missoes.tem(S, 'peixe_defumado')) V.missoes.avanca(G, 'N20', 'carga', 1);
  };
  EV.c2_mina_atalho = function (G) {
    if (feita(G.S, 'N22')) { G.changeRoom('caverna_a', 'de_mina'); return; }
    G.say([Z('Escombros e teia grossa fecham a galeria. Do outro lado, vento de caverna.'), Z('Enquanto as aranhas morarem aqui, ninguém passa.')]);
  };
  // N13 libera a etapa 42: se os três cactos já foram colhidos, a coleta fecha agora
  EV.c2_coleta_libera = function (G) {
    const f = G.S.flags, orig = EV.cacto_colhido && EV.cacto_colhido.original;
    if (orig && (f.cactos || 0) >= 3 && !f.coleta_feita) { f.cactos -= 1; orig(G); }
  };

  // ---------- segredos e raízes nas salas antigas (raiz amarga: celeiro e Campo) ----------
  const R = V.ROOMS;
  if (R.celeiro) R.celeiro.entities.push({ type: 'ponto', id: 'c1_raiz_celeiro', tx: 35, ty: 10, label: 'Arrancar raiz amarga', uma: true, falas: 'c1_raiz' });
  if (R.campo) R.campo.entities.push({ type: 'ponto', id: 'c1_raiz_campo', tx: 60, ty: 10, label: 'Arrancar raiz amarga', uma: true, falas: 'c1_raiz' });
  if (R.c1_haddad) R.c1_haddad.entities.push({ type: 'ponto', id: 'c1_caneca', tx: 18, ty: 10, label: 'Trocar uma carne por chá', se: { flag: 'mis_N09' }, falas: 'c1_troca_cha' });
  // a passagem para o Ninho espera o último acampamento (N19)
  const paraNinho = R.caverna_a && R.caverna_a.entities.find((e) => e.type === 'exit' && e.to === 'caverna_b');
  if (paraNinho) paraNinho.requires = 'mis_N19';
  // enquanto a água adoece a aldeia, Nahla, Lia e Teodor estão de cama na casa de Nahla
  if (R.aldeia) for (const e of R.aldeia.entities) if (/^(v_jarra|v_menina|v_fazendeiro)$/.test(e.id) && !e.se) e.se = [{ semFlag: 'ev_aldeia_doente' }, { flag: 'poco_limpo' }];

  // ---------- travas das etapas (cada embrulho guarda a função original em .original) ----------
  const embrulha = (obj, k, fn) => { const orig = obj[k]; if (!orig || orig._c12) return; obj[k] = function (G, ent) { return fn(orig, G, ent); }; obj[k].original = orig; obj[k]._c12 = true; };
  const empurra = (G, linhas) => { if (G.dialog && G.dialog.lines) G.dialog.lines.push(...linhas); else G.say(linhas); };

  // N05: a primeira presa da Garganta foi caçada correndo; a lição de espera vem no lago seco
  embrulha(EV, 'presa_morta', (orig, G, e) => {
    if (feita(G.S, 'N05') || !G.room || G.room.scenario !== 2) return orig(G, e);   // o mesmo evento serve a outras caçadas (Desfiladeiro Rubro): só a da Garganta
    G.S.flags.presa_morta = true;
    G.say([RAY('Caiu. Mas você correu atrás dela, e ela te viu chegar.'), RAY('Antes de assar, vem comigo. Mais adiante na Garganta tem um lago seco. Lá eu te mostro como se caça sem ser visto.')]);
    inicia(G, 'N05');
  });
  embrulha(EV, 'assar', (orig, G, e) => {
    const S = G.S;
    if (S.flags.presa_morta && !S.flags.cozinhou && !feita(S, 'N05') && S.step <= 20) { G.say([RAY('Ainda não. Primeiro o lago seco: a passagem fica ali, entre as rochas.')]); inicia(G, 'N05'); return; }
    return orig(G, e);
  });
  embrulha(EV, 'rayden_dica', (orig, G, e) => {
    const S = G.S, f = S.flags;
    if (f.presa_morta && !f.cozinhou && !feita(S, 'N05') && S.step <= 20) {
      G.say([RAY(G.room && G.room.id === 'c1_lago' ? 'No capim. Parado. Deixa ela passar de costas.' : 'O lago seco fica na fenda entre as rochas, antes da fogueira. Vem.')]); inicia(G, 'N05'); return;
    }
    if (feita(S, 'N06') && !f.c1_dica_raiz && !f.rayden_sozinho && G.room && G.room.theme !== 'interior') { f.c1_dica_raiz = true; G.say([RAY('Raiz verde no meio da pedra quer dizer água embaixo. Lembra disso quando eu não estiver.')]); return; }
    return orig(G, e);
  });
  // N04: os ossos velhos de lobo reforçam a Katana de Ossos (+10% de durabilidade)
  embrulha(EV, 'forjar', (orig, G, e) => {
    const S = G.S, antes = !!S.flags.katana_feita, r = orig(G, e);
    if (!antes && S.flags.katana_feita && (S.mats.osso_lobo || 0) >= 3 && !S.flags.c1_katana_lobo) {
      S.flags.c1_katana_lobo = true; S.mats.osso_lobo -= 3;
      const k = S.inv.find((i) => i.id === 'katana_ossos'); if (k && V.WEAPONS.katana_ossos) k.dur = Math.round(V.WEAPONS.katana_ossos.dur * 1.1);
      G.toast('Os ossos velhos de lobo reforçam o cabo: Katana de Ossos +10% de durabilidade.');
    }
    return r;
  });
  // N07: o pagamento do serviço é no barracão, depois de entender a troca
  embrulha(TK, 'comerciante', (orig, G, e) => {
    const S = G.S, f = S.flags;
    if (!f.servico_aceito) {
      const r = orig(G, e);
      if (f.servico_aceito) { inicia(G, 'N07'); if (V.missoes) V.missoes.avanca(G, 'N07', 'oram', 1);
        empurra(G, [{ who: 'Oram', text: 'E aprenda como funciona aqui: entra no barracão, ao lado, e lê o quadro de trocas. Moeda não vale nada nesta aldeia.' }]); }
      return r;
    }
    if (f.servico_feito && !f.servico_pago && !feita(S, 'N07')) {
      inicia(G, 'N07'); if (V.missoes) V.missoes.avanca(G, 'N07', 'oram', 1);
      G.say([{ who: 'Oram', text: 'Limpou o celeiro? Bom. O pagamento sai do barracão.' }, { who: 'Oram', text: 'Antes, lê o quadro de trocas lá dentro. Quem não sabe o preço das coisas, aqui, passa fome.' }]);
      return;
    }
    return orig(G, e);
  });
  // N11: antes da recusa, a procura na enfermaria
  embrulha(EV, 'chegada_posto', (orig, G, e) => {
    const r = orig(G, e);
    if (!feita(G.S, 'N11')) { inicia(G, 'N11'); empurra(G, [RAY('Ali... a porta da enfermaria. Procura pano lá dentro. Qualquer coisa.')]); }
    return r;
  });
  embrulha(TK, 'mestre_posto', (orig, G, e) => {
    const S = G.S;
    if (!S.flags.punicao && S.flags.rayden_ferido && !feita(S, 'N11')) {
      inicia(G, 'N11');
      G.say([{ who: 'Mestre Fozag', text: 'Fila. Ninguém fala comigo de mãos vazias.' }, RAY('A enfermaria, Zero. Procura lá primeiro.')]);
      return;
    }
    return orig(G, e);
  });
  // N13: os três cactos só fecham a coleta depois de ver quem vigia
  embrulha(EV, 'cacto_colhido', (orig, G, e) => {
    const S = G.S, f = S.flags;
    if (!f.coleta_feita && (f.cactos || 0) + 1 >= 3 && !feita(S, 'N13')) {
      f.cactos = (f.cactos || 0) + 1; inicia(G, 'N13');
      G.toast('Cacto bastante. Mas a torre na duna não sai da cabeça de Zero.');
      return;
    }
    return orig(G, e);
  });
  // N17: depois de olhar o poço, ouvir quem bebeu dele
  embrulha(EV, 'poco_amargo', (orig, G, e) => {
    const r = orig(G, e), S = G.S;
    if (S.flags.poco_visto && !S.flags.poco_limpo && !feita(S, 'N17')) { inicia(G, 'N17'); empurra(G, [Z('Da casa de Nahla vem tosse. Muita. Gente que bebeu desta água.')]); }
    return r;
  });
  // N19: Marga reconhece a plaqueta do acampamento
  embrulha(TK, 'cacadora', (orig, G, e) => {
    const f = G.S.flags;
    if (feita(G.S, 'N19') && !f.c2_marga_plaqueta) {
      f.c2_marga_plaqueta = true;
      G.say([{ who: 'Marga', text: 'Uma plaqueta de osso, três riscos e um nó? É do Davo. Ele caçava comigo antes da chuva negra.' }, { who: 'Marga', text: 'Se a plaqueta ficou lá, ele não saiu. Ninguém mais desce naquela caverna sozinho.' }]);
      return;
    }
    return orig(G, e);
  });
  // N09/N10: Haddad na rua usa a mesma memória de quando está em casa
  embrulha(TK, 'v_herbalista', (orig, G, e) => { if (VD() && VD().conversa(G, e, 'c1_haddad')) return; return orig(G, e); });
  // N21: Qadir compra pepitas (sem passar na frente do conserto da katana)
  embrulha(TK, 'ferreiro', (orig, G, e) => {
    const S = G.S, n = S.mats.pepita || 0, quebrada = S.inv.some((i) => i.id === 'katana_rubi_quebrada');
    if (!quebrada && n >= 5 && est(S, 'N21') === 'ativa') {
      S.mats.pepita -= 5; G.say([{ who: 'Qadir', text: 'Cobre da mina velha. Bom, limpo. Cinco pepitas, sessenta de ouro.' }, { who: 'Qadir', text: 'Trouxer mais, eu compro. Dez cada.' }]);
      V.missoes.avanca(G, 'N21', 'pepitas', 1); return;
    }
    if (!quebrada && n > 0 && feita(S, 'N21')) { S.mats.pepita = 0; G.addGold(n * 10); G.say([{ who: 'Qadir', text: n + ' pepitas. ' + n * 10 + ' de ouro. Negócio é negócio.' }]); return; }
    return orig(G, e);
  });

  // ---------- gestos por sala (portas e poças antigas que passam a esperar uma missão) ----------
  const T = () => V.TILE;
  const ossoDraw = function (ctx, cam) {
    if (V.arteObjetos && V.arteObjetos.osso && V.arteObjetos.osso(ctx, this, cam)) return;     // ossos da arte do Campo
    const x = this.x - cam.x, y = this.y - cam.y - 12 + Math.sin(this.bob) * 1.5;
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.5); ctx.fillStyle = '#b8ad94'; ctx.fillRect(-11, -2.5, 22, 5);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 11, sy * 3, 3.2, 0, 7); ctx.fill(); }
    ctx.restore();
  };
  // a presa do lago: não ouve quem está escondido no capim; o golpe pelas costas, depois da espera, abate
  const novaPresa = (G) => {
    const e = new V.Enemy({ id: 'c1_presa', kind: 'chorador', tx: 33, ty: 10, noGold: true }, G);
    const canSee = e.canSee; e.canSee = function (P) { return V.escondido(G) ? false : canSee.call(this, P); };
    e.presaLago = true; G.ents.push(e); return e;
  };
  const vigiaLago = { kind: 'c1_espreita', t: 0, mov: -99, volta: 0,
    update(dt, G) {
      this.t += dt; const P = G.player, px = P.x + P.w / 2;
      if (feita(G.S, 'N05')) { this.gone = true; return; }
      const p = G.ents.find((e) => e.presaLago && !e.dead);
      if (!p) { this.volta -= dt; if (this.volta <= 0 && est(G.S, 'N05') === 'ativa') { delete G.S.killed.c1_presa; novaPresa(G); } return; }
      p.home = 32 * T();         // a presa volta sempre para o mesmo trecho do leito (o bebedouro), que entra pela beira do capim
      if (V.escondido(G) && /^(chase|notice|search)$/.test(p.state) && Math.abs(p.cx() - px) > 60) p.go('patrol');   // escondido, ela perde o rastro e volta a beber
      if (Math.abs(p.cx() - px) < 200 && Math.abs(P.vx) > 30) this.mov = this.t;
      p._costas = p.state === 'patrol' && Math.sign(px - p.cx()) !== p.face;
      p._quieto = this.t - this.mov >= 8; p._perto = Math.abs(p.cx() - px) < 130 && Math.abs(p.feetY() - (P.y + P.h)) < 60;
    },
    draw() {} };
  V.estado.on('acertou', (G, d) => {
    const e = d.e; if (!e || !e.presaLago || e.dead) return;
    if (e._costas && e._quieto && e._perto) { e._emboscada = true; e.hp = 0; e.die(G); }
  });
  V.estado.on('matou', (G, d) => {
    const e = d.e; if (!e || !e.presaLago) return;
    const v = G.ents.find((x) => x.kind === 'c1_espreita');
    if (e._emboscada || (e._costas && e._quieto && e._perto)) { inicia(G, 'N05'); V.missoes.avanca(G, 'N05', 'abate', 1); return; }
    if (v) v.volta = 5;
    G.say([RAY('Ela te viu. Viu ou ouviu. Assim não.'), RAY('No capim, parado. Espera ela passar de costas. Outra vai descer para beber.')]);
  });
  // N19: o diário do caçador aponta o acampamento (a missão abre quando a etapa 61 fecha, no quadro seguinte)
  V.estado.on('doc', (G, d) => {
    if (d.id !== 'diario_cacador' || feita(G.S, 'N19')) return;
    G.ents.push({ kind: 'c12_depois', update(dt, G2) { this.gone = true; inicia(G2, 'N19'); }, draw() {} });
  });
  V.estado.on('entrou', (G, d) => {
    const id = d.id, S = G.S;
    for (const e of G.ents) if (e.kind === 'material' && e.mat === 'osso_lobo') e.draw = ossoDraw;
    if (id === 'campo') {
      // N01: a poça só fecha a etapa 3 depois da sucata; o cantil da caixa lacrada enche aqui
      const fonte = G.ents.find((e) => e.id === 'fonte');
      if (fonte && !fonte._c12) {
        fonte._c12 = true; const orig = fonte.interact;
        fonte.interact = function (G2) {
          const S2 = G2.S, f = S2.flags, c = S2.inv.find((i) => i.id === 'cantil_vazio');
          if (c) { c.id = 'agua'; c.dur = null; G2.toast('Cantil cheio: Cantil de Água.'); }
          if (!f.bebeu && S2.step === 3 && !feita(S2, 'N01')) {
            S2.thirst = 100; inicia(G2, 'N01');
            G2.say([Z('Zero bebe até a barriga doer. A poça é rasa e amanhã já secou.'), Z('Sem nada para guardar água, ele vai voltar aqui sempre. A sucata, perto da bolsa, tem pano e peças.')]);
            return;
          }
          if (!f.bebeu && S2.step === 3) S2.thirst = Math.min(S2.thirst, 98);
          return orig.call(this, G2);
        };
      }
    }
    if (id === 'aldeia') {
      // N17: a passagem sob o poço espera os doentes
      const tampa = G.ents.find((e) => e.id === 'tampa_poco');
      if (tampa && !tampa._c12) {
        tampa._c12 = true; const orig = tampa.interact;
        tampa.interact = function (G2) {
          const f = G2.S.flags;
          if (f.poco_visto && !f.poco_limpo && !feita(G2.S, 'N17')) { inicia(G2, 'N17'); G2.say([Z('Antes de descer, Zero ouve tosse na casa de Nahla. Quem bebeu desta água sabe o que ela faz.')]); return; }
          return orig.call(this, G2);
        };
      }
    }
    if (id === 'c1_lago' && S.step >= 12 && !feita(S, 'N05')) {
      if (!G.ents.some((e) => e.kind === 'c1_espreita')) G.ents.push(Object.assign({}, vigiaLago, { t: 0, mov: -99, volta: 0 }));
      if (!G.ents.some((e) => e.presaLago && !e.dead)) { delete S.killed.c1_presa; novaPresa(G); }
    }
  });
  V.C1C2 = { novaPresa };
})(window.V);
