window.V = window.V || {};
// Vida dos Capítulos III e IV: personagens, itens, documentos, falas, missões N23–N52
// (docs/CANONE_EXPANSAO.md §8.3 e §8.4), eventos, travas do roteiro e consequências.
// Salas em data/expansao_c3c4.js.
//
// Travas das missões obrigatórias (a etapa Y só fica disponível depois da missão; ponteiro = fala + "Missão: ..."):
//   N23 (72–73) grade do corredor de "As Celas" baixada; a manivela fica nas Celas Inferiores
//   N29 (81–82) o símbolo dourado só se vê do mirante da Escadaria do Sol (V.EVENTS.simbolo_dourado)
//   N31 (85–86) a Sala dos Ecos fica entre a Porta de Sangue e a Arena; a laje só desce com o som certo
//   N33 (93–94) a travessia (saída do Posto) só abre com a formação treinada
//   N35 (97–98) Blade só passa pelo acampamento depois da ravina (V.TALK.blade_desf, oficial_portao)
//   N37 (101–102) o portão do pátio interno só abre com o traje de exercício
//   N39 (102–103) o Livro de Linhagem só chega ao pátio depois do pão com Blade
//   N41 (103–104) o Relatório de Ciclo 9 só chega ao pátio depois da ala residencial
//   N43 (104–105) o exercício (Campo de Provas) só é chamado depois da estante
//   N45 (106–107) o Corredor do Comando só se alcança pela galeria do trono
//   N49 (117–118) a fuga desemboca nas Galerias de Drenagem; a Avaliação fica do outro lado
//   N51 (119–120) "Mais um ano" só na janela da torre (V.EVENTS.mais_um_ano)
// Nomes de NPCs novos (intendente, cozinheira, criados, veterano) e os cômodos da casa são [produção].
(function (V) {
  'use strict';
  const MS = () => V.missoes;

  // ---------- personagens (sprites do jogo com tom próprio) [produção] ----------
  V.NPCS_EXTRA = Object.assign(V.NPCS_EXTRA || {}, {
    intendente: { spr: 'comandante', filtro: 'brightness(0.72) saturate(0.55) hue-rotate(-10deg)', name: 'Intendente Fozag', h: 108 },
    cozinheira: { spr: 'mulher_jarra', filtro: 'sepia(0.45) brightness(0.82)', name: 'Cozinheira', h: 96 },
    criada_forte: { spr: 'mulher_jarra', filtro: 'grayscale(0.6) brightness(0.78)', name: 'Criada da casa', h: 94 },
    criado_forte: { spr: 'ferramenteiro', filtro: 'grayscale(0.55) brightness(0.8)', name: 'Criado da casa', h: 98 },
    iniciado_velho: { spr: 'recruta', filtro: 'hue-rotate(-25deg) brightness(0.86)', name: 'Iniciado veterano', h: 102 },
    guarda_casa: { spr: 'recruta', filtro: 'brightness(0.55) contrast(1.25) saturate(0.6)', name: 'Guarda da casa', h: 100 },
    ferreiro_forte: { spr: 'fazendeiro', filtro: 'brightness(0.55) contrast(1.3) saturate(0.5)', esc: 1.08, name: 'Ferreiro da Fortaleza', h: 104 },
  });

  // ---------- itens, materiais e documentos ----------
  Object.assign(V.ITEMS, {
    traje_exercicio: { name: 'Traje de Exercício', type: 'quest', desc: 'Pano cinza escuro de iniciado. Bordado no peito, só um número: 0.' },
  });
  V.MATS.boneco_osso = { name: 'Bonequinho de Osso' };       // lembrança: material não ocupa espaço na bolsa
  if (V.ENEMIES && V.ENEMIES.soldado_fozag) V.ENEMIES.iniciado_veterano = Object.assign({}, V.ENEMIES.soldado_fozag, { name: 'Iniciado Veterano', level: 7, hp: 110, xp: 40, drops: [] });
  Object.assign(V.DOCS, {
    // cópia da casa da fórmula de Meriel, que foi para o deserto com a equipe de Agnes (cânone §4.3; Valfendra N81)
    ficha_folego_copia: { title: 'Elixir de Fôlego — cópia de bancada', lines: [
      'ELIXIR DE FÔLEGO — cópia de bancada (original de M. Fozag)',
      'Base: pó de osso, raiz amarga, sal de pedra. Ferver em três tempos.',
      'Primeiro o pó, até a água ficar branca. Depois a raiz. Por último o sal.',
      '',
      'Carimbo: SETOR DE CONTENÇÃO — USO DO PROGRAMA.',
      'À margem, na letra redonda das notas de bancada: "Guardar fora do arquivo. Esta não queima."',
    ] },
    // [produção] títulos dos capítulos; "A Lealdade do Sul" arrancado (cânone N44, insinuação sem explicação)
    historia_cla: { title: 'História do Clã Fozag', lines: [
      'HISTÓRIA DO CLÃ FOZAG — livro de estudo do herdeiro',
      '',
      'I. A Casa e a Sombra. O dom dos Fozag é olhar e aprender.',
      'II. A Fortaleza nos Penhascos, onde a casa guarda os seus.',
      'III. Os Generais que a casa deu à Ordem.',
      'IV. A Lealdade do Sul.',
      '    [As folhas deste capítulo foram arrancadas. Só sobraram os talos do papel, presos na costura.]',
      'V. O Treino. "Quem olha, aprende. Quem aprende, sobrevive."',
    ] },
  });

  // ---------- falas ----------
  const L = (...t) => t;
  const Z = (text) => ({ who: null, text });          // narração (Zero não fala)
  const B = (text) => ({ who: 'Blade', text });
  Object.assign(V.FALAS, {
    // 28. Celas Inferiores
    cela_1: [{ linhas: L(Z('Riscos na parede, em grupos de cinco. Zero conta até perder a conta e começa de novo.'), Z('Na grade, um pino de ferro preso por corrente. Zero puxa. O pino sai.')), faz: { evento: 'c3_cela' } }],
    cela_2: [{ linhas: L(Z('Uma cama pequena. Os riscos são baixos, na altura de uma criança sentada. Nenhum nome. Só riscos.'), Z('Outro pino de ferro na grade. Zero puxa. Embaixo do colchão, alguma coisa branca.')), faz: { evento: 'c3_cela' } }],
    cela_3: [
      { se: { flag: 'marca_zero' }, linhas: L(Z('Os riscos param no meio de um grupo. Entre eles, um risco mais fundo e mais novo: o de Zero.')) },
      { linhas: L(Z('Os riscos param no meio de um grupo de cinco. Ninguém terminou de contar.'), Z('O último pino de ferro. Zero puxa.')), faz: { evento: 'c3_cela' } },
    ],
    manivela_grade: [
      { se: { flag: 'grade_celas_aberta' }, linhas: L(Z('A manivela está solta. Lá em cima, a grade do corredor ficou erguida.')) },
      { se: { flag: 'mis_N23' }, linhas: L(Z('Sem os pinos, a manivela gira. Correntes correm pelo teto, e lá em cima a grade do corredor sobe rangendo.')), faz: { evento: 'c3_abre_grade' } },
      { linhas: L(Z('A manivela não gira. Três pinos de ferro a travam. Cada pino tem uma corrente que some para dentro de uma cela.')) },
    ],
    // 30. Casa de Máquinas
    placa_gerador: [{ linhas: L('Placa de metal, parafusada no gerador: "GERADOR DO SETOR. Em caso de falha: fusível reserva sob a tampa da entrada do corredor."', Z('Zero lê duas vezes. A tampa da entrada. Ele vai lembrar.')) }],
    // 31. Escadaria do Sol
    pedra_morna: [{ linhas: L(Z('A pedra está morna, como se alguém tivesse acabado de sair de cima dela. O resto do degrau está frio.'), Z('Zero não entende. A pedra parece entender a ele.')) }],
    // 32. Sala dos Ecos
    eco_palmas: [{ linhas: L(Z('Zero bate palmas uma vez. O som vai e volta de três colunas, uma de cada vez:'), Z('primeiro da coluna mais alta, depois da coluna rachada, por último da coluna lisa. A coluna baixa fica muda.')) }],
    // 33. Campo de Treino
    tr_veterano: [
      { se: { flag: 'mis_N34' }, linhas: L('Garoto do deserto. Nem eu sei de onde você tirou aquele golpe.') },
      { se: { flag: 'duelo_ativo' }, linhas: L('Vem! Ainda estou de pé.') },
      { se: { passoMin: 94 }, linhas: L('Você é o mais novo deste pátio inteiro. Duelo de treino: sem lâmina de verdade. Se cair pela metade, não conta.'), faz: [{ inicia: 'N34' }, { evento: 'c4_duelo' }] },
      { linhas: L('O oficial ainda não falou com você. Fale com ele primeiro.') },
    ],
    // 35. Caserna
    intendente: [
      { se: { missao: 'N37', estado: 'nao_feita', semItem: 'traje_exercicio', semFlag: 'traje_vestido', passoMin: 102 },
        linhas: L('Você é o da Contenção. Sem nome no catre, sem nome no pano. Tome: o traje de exercício.', 'Vista no armário, ali. Sem traje, o portão do pátio interno não abre para você.'),
        faz: [{ inicia: 'N37' }, { da: 'traje_exercicio' }, { obj: ['N37', 'intendente'] }] },
      { se: { item: 'traje_exercicio' }, linhas: L('O armário, ali. Vista.') },
      { se: { flag: 'mis_N37', semFlag: 'catre_achado' }, linhas: L('Onde dormir? No alojamento não tem lugar para você.', 'Tem um catre no depósito, lá no fundo. É seu.'), faz: { inicia: 'N38' } },
      { se: { flag: 'cozinha_visto' }, linhas: L('A cozinheira reclamou de um iniciado na despensa. A ração do número zero diminui amanhã.') },
      { linhas: L('Traje limpo, catre feito, boca fechada. É o que a casa pede.') },
    ],
    armario_traje: [
      { se: { item: 'traje_exercicio' }, linhas: L(Z('Zero veste o traje de exercício. Fica um pouco grande. No peito, bordado em linha vermelha, só um número: 0.')),
        faz: [{ toma: 'traje_exercicio' }, { flag: 'traje_vestido' }, { obj: ['N37', 'vestir'] }] },
      { se: { flag: 'traje_vestido' }, linhas: L(Z('Uniformes dobrados, cada um com um nome bordado. O de Zero tem só um número.')) },
      { linhas: L(Z('Uniformes de exercício dobrados em pilha. Cada um com um nome bordado no peito.')) },
    ],
    catre_deposito: [
      { se: { flag: 'catre_achado' }, linhas: L(Z('O catre do depósito. Duro, mas longe da porta e do vento.')), faz: { evento: 'c4_catre' } },
      { linhas: L(Z('Um catre de palha entre sacos de farinha e caixas, longe do alojamento. Na madeira, uma etiqueta de giz: "0".'), Z('Sem alojamento.')),
        faz: [{ flag: 'catre_achado' }, { obj: ['N38', 'catre'] }] },
    ],
    // 36. Cozinhas
    blade_cozinha: [
      { se: { missao: 'N39', estado: 'ativa', flag: 'despensa_chegou' }, linhas: L(B('Psiu. Aqui, baixinho. Achei que você não vinha.'), Z('Blade parte um pão duro no joelho e estende a metade maior.'),
        B('Come. Ninguém conta pão na despensa do herdeiro.'), B('Amanhã cedo põem o Livro de Linhagem no pátio, para os instrutores. Com o meu nome. Vai lá ver, se quiser.'),
        B('Agora vai. Se pegarem a gente junto, quem apanha é você.'), Z('Zero come em silêncio. O pão é duro. Ele guarda o gosto mesmo assim.')), faz: { obj: ['N39', 'blade'] } },
      { se: { missao: 'N39', estado: 'ativa' }, linhas: L(B('Shh! A cozinheira. Vem pelas sombras até a despensa.')) },
      { linhas: L(B('Vai, baixinho. Amanhã a gente nem se conhece.')) },
    ],
    // 37. Ala Residencial
    retrato_familia: [
      { se: { flag: 'mis_N41', semFlag: 'retrato_visto' }, linhas: L(Z('Um retrato grande, a óleo. O General de pé. A Senhora Agnes sentada. Entre os dois, um menino de cabelo preto comprido: Blade, pequeno.'),
        Z('Ninguém mais no quadro. Nenhum lugar vazio, nenhum espaço para mais alguém.'), Z('Lá fora, no pátio, um escriba deixa papéis sobre a mesa e vai embora sem olhar.')), faz: { flag: 'retrato_visto' } },
      { linhas: L(Z('O retrato da casa: o General, a Senhora Agnes e Blade, pequeno. Zero não está no quadro.')) },
    ],
    berco_coberto: [{ linhas: L(Z('Embaixo de um pano cinza, um berço pequeno de madeira escura. O pano tem poeira de anos. O berço, não: alguém passava a mão nele.'), Z('Zero não sabe por que fica ali tanto tempo.')) }],
    criada_forte: [{ linhas: L('Shh. A Senhora não gosta de barulho na ala. Nem quando ela não está.') }],
    criado_forte: [{ linhas: L('A biblioteca é do herdeiro. Os outros só entram para tirar o pó.') }],
    // 38. Biblioteca
    simbolo_mascara: [{ linhas: L(Z('No alto da estante do fundo, entalhada na madeira: a máscara partida dos Fozag.'),
      Z('Primeiro a metade da esquerda, depois o risco do corte, depois a metade da direita. Embaixo, cinco lombadas com desenhos.')) }],
    // 39. Galeria do Trono
    grade_trono: [{ linhas: L(Z('Pela grade, a Sala do Trono: piso negro polido, paredes cobertas de símbolos de Origami, velas em forma de máscaras Fozag.'),
      Z('No meio, um trono feito de lâminas antigas, torcidas em espiral. Vazio.'), Z('Mesmo vazio, Zero tem vontade de abaixar a cabeça.'),
      Z('Ao lado da grade, uma escada estreita desce para o Corredor do Comando.')) }],
    gt_guarda: [{ linhas: L(Z('O guarda olha através de Zero, como se ele não estivesse ali.')) }],
    // 40. Forja da Fortaleza (o ferreiro vinha de data/lojas_mundo.js)
    ferreiro_forte: [
      { se: { item: 'katana_rubi_quebrada', ouro: 40 }, linhas: L('Aço rubro partido. Quarenta de ouro e ela volta inteira.'), faz: [{ toma: 'katana_rubi_quebrada' }, { ouro: -40 }, { da: 'katana_rubi' }, { flag: 'katana_reparada' }] },
      { se: { item: 'katana_rubi_quebrada' }, linhas: L('Aço rubro partido. Refazer custa quarenta de ouro. Volte com ele.') },
      { se: { item: 'katana_rubi', ouro: 20, semFlag: 'fio_exercicio', passoMin: 110 }, linhas: L('Katana rubra. Fio cansado. Vinte de ouro e eu faço o fio de exercício: aguenta mais que o de fábrica.'),
        faz: [{ inicia: 'N48' }, { ouro: -20 }, { evento: 'c4_fio_exercicio' }, { obj: ['N48', 'fio'] }] },
      { se: { item: 'katana_rubi', semFlag: 'fio_exercicio', passoMin: 110 }, linhas: L('Essa katana pede fio novo. Vinte de ouro. Volte quando tiver.'), faz: [{ inicia: 'N48' }, { loja: 'forja_fortaleza' }] },
      { linhas: L('Aço da casa. Para soldado da casa. Você é... da casa. Escolha e pague.'), faz: { loja: 'forja_fortaleza' } },
    ],
    fole: [
      { se: { semFlag: 'fole_1' }, linhas: L(Z('Um fole de couro do tamanho de uma porta. Zero aperta: o ar sai quente. Por trás do couro vem outro ar, frio, de outro lugar.')), faz: [{ flag: 'fole_1' }, { obj: ['N47', 'fole'] }] },
      { se: { semFlag: 'fole_2' }, linhas: L(Z('Zero afasta o couro com o ombro. Atrás do fole, na parede, uma alavanca de ferro preta de fuligem.')), faz: [{ flag: 'fole_2' }, { obj: ['N47', 'fole'] }] },
      { linhas: L(Z('O fole respira devagar. Atrás dele, a alavanca.')) },
    ],
    alavanca_fole: [
      { se: { semFlag: 'alavanca_fole' }, linhas: L(Z('A alavanca gira com um rangido. Atrás do fole, uma tampa de pedra se solta... mas não abre. Está presa do outro lado.'), Z('Uma passagem que só abre por dentro.')),
        faz: [{ flag: 'alavanca_fole' }, { obj: ['N47', 'alavanca'] }] },
      { linhas: L(Z('A alavanca já foi girada. A tampa espera ser empurrada de baixo.')) },
    ],
    passagem_fole: [
      { se: { flag: 'passagem_fole_aberta' }, linhas: L(Z('A passagem estreita desce, degrau de ferro por degrau de ferro, até as Galerias de Drenagem.')), faz: { sala: ['fort_drenagem', 'de_forja'] } },
      { linhas: L(Z('A tampa atrás do fole está solta, mas presa do outro lado. Seja lá o que for, se abre de baixo.')) },
    ],
    // 41. Galerias de Drenagem
    poco_forja: [
      { se: { flag: 'mis_N47' }, linhas: L(Z('Um poço estreito, com degraus de ferro cravados na pedra. Lá em cima, brilho de brasa e o bafo de um fole.'), Z('Zero empurra a tampa de baixo. Ela cede.')),
        faz: [{ flag: 'passagem_fole_aberta' }, { sala: ['fort_forja', 'de_passagem'] }] },
      { linhas: L(Z('Um poço estreito sobe pela pedra. Lá em cima, brilho de brasa. A tampa de cima está travada.')) },
    ],
    // 42. Torre
    torre_mestre: [{ linhas: L('A janela. Olhe.') }],
  });

  // ---------- missões N23–N52 ----------
  // entre: [passo em que abre, passo que ela trava] em termos de S.step (S.step = X + 1 quando a etapa X foi concluída)
  const M = (id, titulo, obrig, entre, desc, objetivos, recompensa, extra) => Object.assign({ id, titulo, obrig, entre, desc, objetivos, recompensa }, extra || {});
  const o = (id, tipo, texto, extra) => {
    const r = Object.assign({ id, tipo, texto }, extra || {});
    if (!r.se && typeof r.alvo === 'string') {
      if (tipo === 'examinar') r.se = { feito: 'visto_' + r.alvo };
      else if (tipo === 'escuta') r.se = { feito: 'escuta_' + r.alvo };
      else if (tipo === 'doc') r.se = { doc: r.alvo };
      else if (tipo === 'item') r.se = { item: r.alvo };
    }
    return r;
  };
  Object.assign(V.MISSOES, {
    // Capítulo III — 8 anos
    N23: M('N23', 'Marcas na Parede', true, [73, 74], 'Contar os riscos de dias nas três celas de baixo e soltar a manivela da grade.',
      [o('c1', 'examinar', 'Primeira cela', { alvo: 'cela_1' }), o('c2', 'examinar', 'Segunda cela', { alvo: 'cela_2' }), o('c3', 'examinar', 'Terceira cela', { alvo: 'cela_3' })],
      { xp: 60, toast: 'A manivela das Celas Inferiores está livre.' }, { auto: true, sala: ['lab_a', 'lab_celas'] }),
    N24: M('N24', 'Brinquedo de Osso', false, [73, 74], 'Guardar o bonequinho de osso que alguém deixou numa cela.', [o('pegar', 'item', 'Guardar o bonequinho', { se: { mat: { boneco_osso: 1 } } })],
      { xp: 15 }, { auto: true, sala: 'lab_celas' }),
    N25: M('N25', 'Tinta de Outra Mão', false, [76, 77], 'Comparar a letra das fichas da bancada com a anotação à margem.',
      [o('f1', 'examinar', 'Primeira ficha', { alvo: 'ficha_1' }), o('f2', 'examinar', 'Segunda ficha', { alvo: 'ficha_2' }), o('f3', 'examinar', 'Terceira ficha', { alvo: 'ficha_3' })],
      { xp: 40, pista: ['outra_tinta', 'A mesma letra. Outra tinta.'] }, { auto: true, sala: 'lab_bancada' }),
    N26: M('N26', 'Ficha de Bancada', false, [76, 77], 'Pegar a cópia da ficha do Elixir de Fôlego antes do fogo.', [o('ficha', 'doc', 'Pegar a ficha de bancada', { alvo: 'ficha_folego_copia' })],
      { xp: 30 }, { auto: true, sala: 'lab_bancada' }),
    N27: M('N27', 'Gerador Velho', false, [78, 79], 'Ler a placa de instruções do gerador da Casa de Máquinas.', [o('placa', 'examinar', 'Ler a placa', { alvo: 'placa_gerador' })],
      { xp: 30, toast: 'No Corredor Sem Luz, um fusível reserva espera sob a tampa da entrada.' }, { auto: true, sala: 'lab_maquinas' }),
    N28: M('N28', 'O Que Sai da Grade', false, [78, 79], 'Matar o carniceiro que saiu dos dutos da Casa de Máquinas.', [o('caca', 'matou', 'Matar o carniceiro dos dutos', { alvo: 'carniceiro', sala: 'lab_maquinas' })],
      [{ xp: 40 }, { evento: 'c3_menos_um' }], { auto: true, sala: 'lab_maquinas' }),
    N29: M('N29', 'Degraus Sem Marca', true, [82, 83], 'Subir a escadaria clara até o mirante.', [o('topo', 'zona', 'Chegar ao mirante', { alvo: 'mirante_sol' })],
      [{ xp: 50 }, { evento: 'c3_simbolo_de_cima' }], { auto: true, sala: ['ruinas_a', 'ruinas_escada'] }),
    N30: M('N30', 'Pedra Que Esquenta', false, [82, 83], 'Tocar as três pedras mornas da escadaria.',
      [o('p1', 'examinar', 'Primeira pedra', { alvo: 'pedra_morna_1' }), o('p2', 'examinar', 'Segunda pedra', { alvo: 'pedra_morna_2' }), o('p3', 'examinar', 'Terceira pedra', { alvo: 'pedra_morna_3' })],
      { xp: 30 }, { auto: true, sala: 'ruinas_escada' }),
    N31: M('N31', 'Repetir o Som', true, [86, 87], 'Bater nas colunas na ordem do eco para abrir a passagem para a Arena.', [o('seq', 'entregar', 'Bater na ordem do eco')],
      { xp: 60, flag: 'ecos_passagem', toast: 'A laje do fundo desce. A passagem para a Arena do Guardião está aberta.' }, { auto: true, sala: 'ruinas_ecos' }),
    N32: M('N32', 'Vozes Fragmentadas', false, [86, 87], 'Ficar parado nos três pontos onde a pedra devolve vozes.',
      [o('e1', 'escuta', 'Primeiro eco', { alvo: 'eco_1' }), o('e2', 'escuta', 'Segundo eco', { alvo: 'eco_2' }), o('e3', 'escuta', 'Terceiro eco', { alvo: 'eco_3' })],
      { xp: 40 }, { auto: true, sala: 'ruinas_ecos' }),
    // Capítulo IV — 9 anos
    N33: M('N33', 'Formação de Três', true, [94, 95], 'No campo de treino, mandar os três iniciados esperar (longe deles) e depois seguir até a marca da chegada. O sinal: falar com um iniciado.',
      [o('esperar', 'entregar', 'Os três esperam enquanto Zero vai à marca do meio', { local: { sala: 'desf_treino', tx: 41 } }), o('seguir', 'entregar', 'Os três seguem Zero até a marca da chegada', { local: { sala: 'desf_treino', tx: 57 } })],
      { xp: 60, flag: 'formacao_ok', toast: 'Os iniciados obedecem aos seus sinais. Na travessia, fale com um deles para mandar esperar ou seguir.' }, { auto: true, sala: ['desf_b', 'desf_treino'] }),
    N34: M('N34', 'O Mais Novo do Pátio', false, [94, 95], 'Vencer o duelo de treino contra o iniciado veterano sem cair abaixo da metade da vida.', [o('vencer', 'entregar', 'Vencer sem cair abaixo da metade')],
      [{ ouro: 30 }, { flag: 'garoto_deserto' }]),
    N35: M('N35', 'Algo Segue a Patrulha', true, [98, 99], 'Na ravina, matar a fera que espreita a patrulha de Blade antes que ela chegue, sem ser visto.',
      [o('fera', 'matou', 'Matar a fera da ravina', { alvo: 'fera_deserto', sala: 'desf_ravina' }), o('oculto', 'furtivo', 'Sem ser visto pela patrulha', { se: { flag: 'rav_nao_visto' } })],
      { xp: 120 }, { auto: true, sala: ['desf_d', 'desf_ravina'] }),
    N36: M('N36', 'Tira de Couro', false, [98, 99], 'Pegar a tira de couro com o selo que caiu da patrulha.', [o('tira', 'item', 'Pegar a tira de couro', { alvo: 'tira_blade' })],
      { xp: 15 }, { auto: true, sala: 'desf_ravina' }),
    N37: M('N37', 'Uniforme', true, [102, 103], 'Receber o traje de exercício do intendente, na caserna, e vesti-lo.',
      [o('intendente', 'entregar', 'Falar com o intendente'), o('vestir', 'entregar', 'Vestir o traje no armário', { se: { flag: 'traje_vestido' } })],
      [{ xp: 30 }, { toast: 'Traje de exercício: 3% a menos de dano até o fim do Capítulo IV. O portão do pátio interno abre para o número 0.' }, { evento: 'c4_portas' }], { auto: true, sala: ['fort_a', 'fort_caserna'] }),
    N38: M('N38', 'Catre no Depósito', false, [102, 103], 'Achar onde Zero vai dormir.', [o('catre', 'examinar', 'Examinar o catre do depósito', { alvo: 'catre_deposito' })],
      [{ pista: ['sem_alojamento', 'Sem alojamento.'] }, { toast: 'O catre do depósito vira lugar de descanso: deite nele para salvar.' }], { auto: true, sala: 'fort_caserna' }),
    N39: M('N39', 'Pão Escondido', true, [103, 104], 'À noite, pela caserna: chegar à despensa sem a cozinheira ver e partilhar o pão com Blade.',
      [o('despensa', 'entregar', 'Chegar à despensa sem ser visto', { local: { sala: 'fort_cozinha', tx: 42 } }), o('blade', 'entregar', 'Falar com Blade', { local: { sala: 'fort_cozinha', tx: 50 } })],
      [{ da: ['pao', 2] }, { xp: 80 }, { flag: 'pao_blade' }], { auto: true, sala: ['fort_a', 'fort_caserna', 'fort_cozinha'] }),
    N40: M('N40', 'Despensa do Clã', false, [103, 104], 'Pegar comida das três prateleiras da despensa sem ser visto.', [o('pegar', 'entregar', 'Pegar das três prateleiras', { n: 3 })],
      { toast: 'Três porções da despensa, sem ninguém ver.' }, { auto: true, sala: 'fort_cozinha' }),
    N41: M('N41', 'O Quarto do Herdeiro', true, [104, 105], 'Ver o quarto de Blade e o retrato da família, na ala residencial.', [o('retrato', 'examinar', 'Examinar o retrato', { alvo: 'retrato_familia' })],
      { xp: 60 }, { auto: true, sala: ['fort_a', 'fort_ala'] }),
    N42: M('N42', 'O Quarto Sem Placa', false, [104, 105], 'Abrir a sala que ninguém limpa.', [o('berco', 'examinar', 'Levantar o pano', { alvo: 'berco_coberto' })],
      { xp: 40 }, { auto: true, sala: 'fort_ala' }),
    N43: M('N43', 'Estante Falsa', true, [105, 106], 'Na biblioteca, puxar os três livros na ordem da máscara partida.', [o('estante', 'entregar', 'Girar a estante', { local: { sala: 'fort_biblioteca', tx: 32 } })],
      { xp: 60, flag: ['estante_ok', 'prova_chamada'], toast: 'A estante gira e abre uma passagem estreita. Lá fora, um sino chama para o exercício.' }, { auto: true, sala: ['fort_a', 'fort_ala', 'fort_biblioteca'] }),
    N44: M('N44', 'História do Clã', false, [105, 106], 'Ler o livro de História do Clã.', [o('livro', 'doc', 'Ler a História do Clã', { alvo: 'historia_cla' })],
      { xp: 30 }, { auto: true, sala: 'fort_biblioteca' }),
    N45: M('N45', 'A Sala do Trono', true, [107, 108], 'Pela passagem da biblioteca, chegar à grade da galeria e ver a Sala do Trono.',
      [o('grade', 'zona', 'Chegar à grade', { alvo: 'grade_zona' }), o('olhar', 'examinar', 'Olhar pela grade', { alvo: 'grade_trono' })],
      { xp: 60, flag: 'galeria_ok' }, { auto: true, sala: ['fort_b', 'fort_biblioteca', 'fort_galeria'] }),
    N46: M('N46', 'Conversa de Guardas', false, [107, 108], 'Ouvir os dois guardas da galeria sem ser visto.', [o('ouvir', 'escuta', 'Ouvir os guardas', { alvo: 'guardas_trono' })],
      { xp: 40 }, { auto: true, sala: 'fort_galeria' }),
    N47: M('N47', 'Fole e Brasa', false, [110, 111], 'Achar a passagem atrás do fole da forja.',
      [o('fole', 'entregar', 'Examinar o fole duas vezes', { n: 2, se: { flag: 'fole_2' } }), o('alavanca', 'entregar', 'Girar a alavanca', { se: { flag: 'alavanca_fole' } })],
      { xp: 30 }, { auto: true, sala: 'fort_forja' }),
    N48: M('N48', 'Fio de Exercício', false, [110, 111], 'Pagar 20 de ouro pela afiação da Katana Rubi na forja da Fortaleza.', [o('fio', 'entregar', 'Pagar a afiação')], { xp: 10 }),
    N49: M('N49', 'Para Onde Vai a Água', true, [118, 119], 'Atravessar as galerias de drenagem: girar as duas comportas e chegar à saída da cachoeira.',
      [o('c1', 'entregar', 'Primeira comporta', { se: { flag: 'c4_comp_1' }, local: { sala: 'fort_drenagem', tx: 26 } }), o('c2', 'entregar', 'Segunda comporta', { se: { flag: 'c4_comp_2' }, local: { sala: 'fort_drenagem', tx: 62 } }), o('saida', 'zona', 'Chegar à boca da cachoeira', { alvo: 'saida_cachoeira' })],
      { xp: 100, flag: 'drenagem_ok' }, { auto: true, sala: ['sub_c', 'fort_drenagem'] }),
    N50: M('N50', 'Restos do Apagão', false, [118, 119], 'Destruir o ceifador escapado nas galerias.', [o('caca', 'matou', 'Destruir o ceifador', { alvo: 'ceifador', sala: 'fort_drenagem' })],
      { ouro: 40 }, { auto: true, sala: 'fort_drenagem' }),
    N51: M('N51', 'A Janela', true, [120, 121], 'Subir à torre depois da Decisão e chegar à janela.', [o('janela', 'zona', 'Chegar à janela da torre', { alvo: 'janela_torre' })],
      [{ xp: 50 }, { evento: 'c4_mais_um_ano' }], { auto: true, sala: ['sub_d', 'fort_torre'] }),
    N52: M('N52', 'Degrau Partido', false, [120, 121], 'Achar as iniciais entalhadas na escada da torre.', [o('degrau', 'examinar', 'Examinar o degrau', { alvo: 'degrau_partido' })],
      { xp: 15 }, { auto: true, sala: 'fort_torre' }),
  });

  // ---------- eventos ----------
  const EV = V.EVENTS;
  const junta = (G, linhas) => { linhas = linhas.filter((l) => l && l.text); if (G.dialog) G.dialog.lines.push(...linhas); else G.say(linhas); };
  const iniciados = (G) => G.ents.filter((e) => e.kind === 'iniciado' && !e.gone && !(e.hidden && e.hidden(G)));
  const T = () => V.TILE;

  // 28. pinos das celas: os três soltos liberam a manivela
  EV.c3_cela = function (G, ent) {
    const f = G.S.flags; if (ent && ent.id) f['pino_' + ent.id] = true;
    if (f.pino_cela_1 && f.pino_cela_2 && f.pino_cela_3 && !f.marca_zero) {
      f.marca_zero = true;
      G.say([{ text: 'Zero acha uma pedra lascada no chão e risca uma marca também, ao lado das outras. Uma só.' }, { text: 'Ao fundo, a manivela da grade ficou sem pinos.' }]);
    }
  };
  EV.c3_abre_grade = function (G) {
    const S = G.S; S.flags.grade_celas_aberta = true; S.doorsOpen.c3_grade_celas = true; if (V.audio) V.audio.play('door'); G.shake(0.4);
    G.toast('A grade do corredor de As Celas está erguida.');
  };
  EV.c3_boneco = function (G) {
    if (V.estado) V.estado.pista(G, 'boneco_osso', 'Um bonequinho de osso, guardado numa cela de criança. Zero o guarda também.');
    MS().inicia(G, 'N24'); MS().confere(G, 'N24');
  };
  EV.c3_menos_um = function (G) { G.S.killed.lc_m3 = true; };          // o caçador dos dutos não chega ao Corredor Sem Luz
  // 31. o símbolo dourado visto de cima (etapa 82)
  EV.c3_simbolo_de_cima = function (G) {
    const f = G.S.flags; f.simbolo_visto = true; G.advance(83);
    G.say([{ text: 'Do alto da escadaria, o arco do Lugar Proibido aparece inteiro. No meio dele, um símbolo dourado: um círculo aberto, cortado por três traços que descem.' },
      { text: 'Daqui de cima, o dourado parece aceso. Zero não sabe o que é. Sente só que já devia saber.' }]);
  };
  // 32. colunas na ordem do eco
  const ECO = ['col_alta', 'col_rachada', 'col_lisa'];
  EV.c3_coluna = function (G, ent) {
    const S = G.S, f = S.flags; if (MS().estado(S, 'N31') !== 'ativa' || !ent) return;
    const n = f.eco_n || 0;
    if (ent.id === ECO[n]) {
      f.eco_n = n + 1; if (V.audio) V.audio.play('hit'); G.toast('A coluna responde (' + (n + 1) + ' de 3).');
      if (f.eco_n >= 3) { f.eco_n = 0; MS().avanca(G, 'N31', 'seq', 1); }
    } else { f.eco_n = 0; G.shake(0.2); G.say([{ text: 'O som sai torto e morre na pedra. A sala fica muda. Recomeçar do primeiro eco.' }]); }
  };
  // 33. treino de sinais e duelo de treino
  EV.c4_treino_longe = function (G) {
    if (MS().estado(G.S, 'N33') !== 'ativa' || MS().prog(G.S, 'N33', 'esperar') >= 1) return;
    const L2 = iniciados(G), px = G.player.x + G.player.w / 2;
    if (L2.length >= 3 && L2.every((e) => e.esperando && Math.abs(e.x - px) > 8 * T())) { MS().avanca(G, 'N33', 'esperar', 1); G.toast('Os três ficaram no lugar. Agora o sinal de seguir.'); }
  };
  EV.c4_treino_fim = function (G) {
    if (MS().estado(G.S, 'N33') !== 'ativa' || MS().prog(G.S, 'N33', 'esperar') < 1) return;
    const L2 = iniciados(G), px = G.player.x + G.player.w / 2;
    if (L2.length >= 3 && L2.every((e) => !e.esperando && Math.abs(e.x - px) < 7 * T())) MS().avanca(G, 'N33', 'seguir', 1);
  };
  EV.c4_duelo = function (G) {
    const f = G.S.flags; if (f.duelo_ativo || f.mis_N34) return;
    const v = G.ents.find((e) => e.id === 'tr_veterano'), px = Math.floor((G.player.x + G.player.w / 2) / T());
    const tx = v ? Math.floor(v.x / T()) : Math.min(G.room.w - 3, px + 6);
    if (v) v.gone = true;
    const e = new V.Enemy({ id: 'tr_duelo', kind: 'iniciado_veterano', tx, ty: 10, onKill: 'c4_duelo_fim', noGold: true }, G); e.go('chase'); G.ents.push(e);
    f.duelo_ativo = true; G._duelo = { min: G.S.hp / G.S.maxHp };
    G.card('DUELO DE TREINO', 'Iniciado Veterano');
  };
  EV.c4_duelo_vida = function (G) { if (G._duelo) G._duelo.min = Math.min(G._duelo.min, G.S.hp / G.S.maxHp); };
  EV.c4_duelo_fim = function (G) {
    const f = G.S.flags, d = G._duelo; delete f.duelo_ativo; G._duelo = null;
    if (d && d.min >= 0.5) { MS().avanca(G, 'N34', 'vencer', 1); G.say([{ who: 'Iniciado veterano', text: 'Ai. ... Garoto do deserto. É assim que vão te chamar aqui.' }]); }
    else G.say([{ who: 'Iniciado veterano', text: 'Ganhou, mas caiu feio no meio. Isso não conta. Fale comigo e a gente faz de novo.' }]);
  };
  // 34. ravina: fera morta sem a patrulha ver
  EV.c4_rav_fera = function (G) {
    const S = G.S, f = S.flags;
    if (MS().estado(S, 'N35') !== 'ativa') { delete S.killed.rv_espreita; return; }      // fora da missão a fera volta
    if (!f.rav_visto) f.rav_nao_visto = true;
  };
  EV.c4_rav_patrulha = function (G) {
    const S = G.S; if (S.flags.mis_N35 || S.killed.rv_espreita || G._ravFalhou) return;
    G._ravFalhou = true; S.flags.rav_visto = true;
    G.say([{ text: 'Zero chega perto demais da patrulha. A fera salta da pedra antes dele; os soldados gritam e ela some entre as rochas.' }, { text: 'Zero sobe a trilha antes que alguém olhe para cima. Tem de ser antes. E sem ninguém ver.' }],
      () => G.changeRoom('desf_ravina', 'de_pego'));
  };
  EV.c4_rav_reset = function (G) { if (!G.S.flags.mis_N35) delete G.S.killed.rv_espreita; };
  // 35. catre (descansar e salvar)
  EV.c4_catre = function (G, ent) { G.rest(ent); };
  // 36. cozinha
  EV.c4_cozinha_pego = function (G) { if (MS().estado(G.S, 'N39') === 'ativa') G.toast('A cozinheira viu. De novo, pelas sombras.'); };
  EV.c4_despensa_chegou = function (G) {
    const f = G.S.flags; if (f.despensa_chegou || MS().estado(G.S, 'N39') !== 'ativa') return;
    f.despensa_chegou = true; MS().avanca(G, 'N39', 'despensa', 1);
  };
  const DESP = { desp_prat_1: 'frutas_secas', desp_prat_2: 'nozes', desp_prat_3: 'peixe_defumado' };
  EV.c4_despensa = function (G, ent) {
    const f = G.S.flags, k = ent && ent.id, i = k ? k.slice(-1) : '';
    if (!DESP[k]) return;
    if (f.mis_N40 || f['desp_' + i]) { G.say([{ text: 'Nada que dê para levar sem fazer barulho.' }]); return; }
    f['desp_' + i] = true; V.acao(G, { da: DESP[k] }); MS().avanca(G, 'N40', 'pegar', 1);
  };
  // 38. estante falsa: meia máscara esquerda, risco do corte, meia máscara direita
  const LIVROS = ['livro_esq', 'livro_corte', 'livro_dir'];
  EV.c4_livro = function (G, ent) {
    const S = G.S, f = S.flags; if (MS().estado(S, 'N43') !== 'ativa' || !ent) return;
    const n = f.livros_n || 0;
    if (ent.id === LIVROS[n]) {
      f.livros_n = n + 1; if (V.audio) V.audio.play('land'); G.toast('O livro desce um pouco e fica (' + (n + 1) + ' de 3).');
      if (f.livros_n >= 3) { f.livros_n = 0; if (V.audio) V.audio.play('door'); G.shake(0.4); MS().avanca(G, 'N43', 'estante', 1); }
    } else { f.livros_n = 0; G.say([{ text: 'Os livros voltam para o lugar com um estalo. A máscara do alto parece olhar torto.' }]); }
  };
  // 40. fio de exercício: a lâmina volta com 10% a mais de fio
  EV.c4_fio_exercicio = function (G) {
    const S = G.S, k = S.inv.find((i) => i.id === 'katana_rubi'); if (k && V.WEAPONS.katana_rubi) k.dur = Math.round(V.WEAPONS.katana_rubi.dur * 1.1);
    S.flags.fio_exercicio = true; G.toast('Katana Rubi: fio de exercício (10% a mais de fio).');
  };
  // 41. comportas
  EV.c4_comporta = function (G, ent) {
    const S = G.S, i = ent && /2$/.test(ent.id) ? 2 : 1;
    if (S.flags['c4_comp_' + i]) { G.say([{ text: 'A comporta já está aberta. A água passa por baixo.' }]); return; }
    S.flags['c4_comp_' + i] = true; S.doorsOpen['c4_comporta_' + i] = true; if (V.audio) V.audio.play('door'); G.shake(0.3);
    G.toast('A roda gira. A comporta sobe e a água escura corre para a frente.');
    MS().confere(G, 'N49');
  };
  // 42. a janela da torre: "Mais um ano" (etapa 120)
  EV.c4_mais_um_ano = function (G) {
    G.say([{ who: 'Mestre', text: 'Mais um ano.' }, { text: 'Lá embaixo, a água despenca da torre num véu branco, sem fim. Zero olha até a cachoeira virar só barulho.' }], () => EV.mais_um_ano(G));
  };
  // portas e passagens que as travas abrem; saves de antes desta expansão já passaram delas
  EV.c4_portas = function (G) {
    const S = G.S, f = S.flags, st = S.step || 0;
    if (st >= 74) f.grade_celas_aberta = true;
    if (f.grade_celas_aberta) S.doorsOpen.c3_grade_celas = true;
    if (st >= 87) f.ecos_passagem = true;
    if (st >= 95) f.formacao_ok = true;
    if (f.mis_N37 || st >= 103) S.doorsOpen.c4_portao_patio = true;
    if (st >= 106) f.prova_chamada = true;
    if (st >= 108) f.galeria_ok = true;
    if (st >= 119) { f.drenagem_ok = true; f.c4_comp_1 = true; f.c4_comp_2 = true; }
    if (f.c4_comp_1) S.doorsOpen.c4_comporta_1 = true;
    if (f.c4_comp_2) S.doorsOpen.c4_comporta_2 = true;
  };

  // ---------- travas do roteiro e ponteiros (embrulham a fala/evento antigo; .original guarda a etapa) ----------
  const TK = V.TALK;
  const embrulha = (O, k, fn) => { const orig = O[k]; if (!orig) return; O[k] = function (G, ent) { return fn(G, ent, orig); }; O[k].original = orig.original || orig; };
  const temM = (id) => !!(V.MISSOES && V.MISSOES[id]);
  // C08: As Celas
  embrulha(EV, 'celas', (G, ent, orig) => { orig(G, ent); if (MS().inicia(G, 'N23')) junta(G, [{ text: 'Ao lado da Cela 3, uma escada desce para as celas de baixo. À frente, a grade do corredor está baixada.' }]); });
  // C09: Lugar Proibido e Símbolo Dourado
  embrulha(EV, 'ruinas_entrada', (G, ent, orig) => { orig(G, ent); if (MS().inicia(G, 'N29')) junta(G, [{ text: 'Ao lado da entrada, um arco claro abre para uma escadaria que sobe. Nenhuma marca Fozag nos degraus.' }]); });
  embrulha(EV, 'simbolo_dourado', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N29') && !f.mis_N29 && !f.simbolo_visto) {
      MS().inicia(G, 'N29');
      G.say([{ text: 'No alto do arco, um brilho dourado. Daqui de baixo, com a luz de frente, é só um brilho.' }, { text: 'A escadaria clara, perto da entrada, sobe até um mirante.' }]);
      return;
    }
    return orig(G, ent);
  });
  // C10: Os Iniciados, Irmão
  embrulha(TK, 'oficial_desf', (G, ent, orig) => {
    const f = G.S.flags; orig(G, ent);
    if (temM('N33') && !f.formacao_ok && f.grupo_formado) {
      MS().inicia(G, 'N33');
      junta(G, [{ who: 'Oficial', text: 'Antes da travessia, o campo de treino, aqui ao lado. Os três aprendem dois sinais seus: esperar e seguir. Quem não obedece, não atravessa.' }]);
    }
  });
  embrulha(EV, 'iniciados_fala', (G, ent, orig) => {
    if (G.S.flags.mis_N34) { G.say([{ who: 'Iniciado', text: 'Garoto do deserto! Hoje você manda e a gente obedece. Só não conta para ninguém.' }]); return; }
    return orig(G, ent);
  });
  embrulha(TK, 'blade_desf', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N35') && !f.viu_blade_desf && !f.mis_N35) { MS().inicia(G, 'N35'); G.say([{ text: 'A patrulha de Blade ainda não chegou ao acampamento. Lá embaixo, na ravina, ela vem vindo devagar.' }]); return; }
    const antes = !f.viu_blade_desf; orig(G, ent);
    if (antes && f.mis_N35) junta(G, [{ who: 'Blade', text: 'Alguém matou um bicho perto da gente ontem, na ravina. Os soldados acharam o corpo. Ninguém viu quem foi.' }]);
  });
  embrulha(TK, 'oficial_portao', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N35') && f.travessia_ok && !f.viu_blade_desf && !f.mis_N35) {
      MS().inicia(G, 'N35');
      G.say([{ who: 'Oficial', text: 'Espere. Uma patrulha da Fortaleza sobe pela ravina. Ninguém passa o portão antes de ela chegar.' }]); return;
    }
    return orig(G, ent);
  });
  // C11: Dentro do Clã, O Campo de Blade, Prova de Combate
  embrulha(EV, 'fort_entrada', (G, ent, orig) => { orig(G, ent); if (MS().inicia(G, 'N37')) junta(G, [{ who: 'Soldado', text: 'Você é o da Contenção? Caserna, a primeira porta. O intendente tem um traje para você. Sem traje, o portão do pátio não abre.' }]); });
  embrulha(TK, 'fort_soldado', (G, ent, orig) => {
    const f = G.S.flags;
    if (f.traje_vestido) { G.say([{ who: 'Soldado', text: 'O zero. Está bordado aí, no peito. Siga a trilha e não faça perguntas.' }]); return; }
    if (temM('N37') && !f.mis_N37) { G.say([{ who: 'Soldado', text: 'Sem traje, sem pátio. A caserna é ali, a primeira porta.' }]); return; }
    return orig(G, ent);
  });
  embrulha(EV, 'campo_blade', (G, ent, orig) => { orig(G, ent); if (MS().inicia(G, 'N39')) junta(G, [{ text: 'Por um instante, Blade olha para o portão. Só uma vez.' }]); });
  embrulha(TK, 'blade_fort', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N39') && !f.mis_N39 && G.S.step >= 103) {
      MS().inicia(G, 'N39');
      G.say([{ who: 'Blade', text: 'Agora não. Meu instrutor está olhando.' }, { who: 'Blade', text: '(baixinho) De noite. Na despensa da cozinha, depois do toque de recolher. Pela caserna.' }]); return;
    }
    return orig(G, ent);
  });
  embrulha(TK, 'fort_oficial', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N43') && !f.prova_chamada && !f.mis_N43) {
      if (G.S.step >= 105) MS().inicia(G, 'N43');
      G.say([{ who: 'Oficial', text: 'O exercício ainda não foi chamado. Quando o sino tocar, vá ao Campo de Provas.' }, { who: 'Oficial', text: 'Até lá, ninguém vai te procurar. A casa tem uma biblioteca, no fim da ala residencial. O herdeiro estuda lá.' }]); return;
    }
    return orig(G, ent);
  });
  embrulha(EV, 'prova_baixa', (G, ent, orig) => {
    orig(G, ent); const f = G.S.flags;
    if (f.prova_vencida && !f.mis_N45 && MS().inicia(G, 'N45')) junta(G, [{ who: 'Oficial', text: 'O Comando quer você. O corredor deles se tranca por dentro: quem é chamado sobe pela galeria da casa, atrás da biblioteca.' }]);
  });
  // C12: Saída de Emergência, Mais Um Ano
  embrulha(EV, 'fuga_ok', (G, ent, orig) => { orig(G, ent); if (MS().inicia(G, 'N49')) junta(G, [{ text: 'Adiante, o corredor vira galeria de drenagem. A água corre para baixo, para fora da fortaleza. Duas comportas fecham o caminho.' }]); });
  embrulha(EV, 'mais_um_ano', (G, ent, orig) => {
    const f = G.S.flags;
    if (temM('N51') && !f.c12_fim && !f.mis_N51) {
      MS().inicia(G, 'N51');
      G.say([{ who: 'Mestre', text: 'Antes de sair, suba à torre. A escada é ali atrás. Quero você lá em cima.' }]); return;
    }
    return orig(G, ent);
  });

  // ---------- ouvintes do mundo ----------
  const E = V.estado;
  if (E && !V._c3c4Ouvintes) {
    V._c3c4Ouvintes = true;
    E.on('entrou', (G) => {
      instala();
      EV.c4_portas(G);
      const f = G.S.flags; delete f.duelo_ativo; G._duelo = null; G._ravFalhou = false;
      if (G.room && G.room.id === 'desf_ravina') delete f.rav_visto;          // cada descida é uma tentativa nova
    });
    E.on('missao_feita', (G) => EV.c4_portas(G));
    // documento lido pode abrir a missão seguinte (N35, N41, N43): o documento avança a etapa logo depois
    // deste aviso (G.pickup), então o avanço é feito aqui primeiro, pela mesma regra (avancaMundo)
    E.on('doc', (G, d) => {
      const it = G.room && d && G.room.entities.find((e) => e.type === 'item' && e.item === d.id && e.step);
      if (it) G.avancaMundo(it.step + 1);
      if (MS() && MS().revisa) MS().revisa(G);
    });
  }
  // ser visto na ravina devolve a fera (a tentativa recomeça)
  for (const v of ((V.ROOMS.desf_ravina || {}).entities || [])) if (v.type === 'vigia' && v.pego) v.pego.evento = 'c4_rav_reset';

  // ---------- sinais aos iniciados (N33) e traje de exercício (N37) ----------
  function instala() {
    const K = V.KINDS && V.KINDS.iniciado;
    if (K && !K._c4) {
      K._c4 = true;
      const up = K.update, pr = K.prompt, it = K.interact;
      const comanda = (G) => G.S.flags.grupo_formado && MS() && MS().estado(G.S, 'N33') !== 'nova';
      K.prompt = function (G) { if (!this.hidden(G) && comanda(G)) return this.esperando ? 'Sinal: seguir' : 'Sinal: esperar'; return pr.call(this, G); };
      K.interact = function (G) {
        if (!comanda(G)) return it.call(this, G);
        const espera = !this.esperando;
        for (const e of iniciados(G)) { e.esperando = espera; e.volta = !espera; }
        G.toast(espera ? 'Sinal: esperar. Os três param.' : 'Sinal: seguir. Os três vêm atrás.');
        if (V.vida) V.vida.fala(G, this, espera ? 'Esperando.' : 'Atrás de você.', 1.6);
      };
      K.update = function (dt, G) {
        if (!this.hidden(G) && this.esperando) { this.t += dt; this.moving = false; this.flash = Math.max(0, this.flash - dt * 2); const P = G.player; this.face = P.x + P.w / 2 < this.x ? -1 : 1; return; }
        if (!this.hidden(G) && this.volta && G.S.flags.grupo_formado) {      // volta a andar até o rastro de Zero, sem saltar
          const tr = G.trail, q = tr.length >= this.lag ? tr[tr.length - this.lag] : null;
          if (q && Math.abs(q.x - this.x) > 10) { const s = Math.sign(q.x - this.x); this.x += s * Math.min(Math.abs(q.x - this.x), 280 * dt); this.y = q.y; this.face = s; this.moving = true; this.t += dt; return; }
          this.volta = false;
        }
        return up.call(this, dt, G);
      };
    }
    const G = V.game;
    if (G && !G._c4Traje && G.scaleDamage) {
      G._c4Traje = true;
      const sd = G.scaleDamage;
      G.scaleDamage = function (base) { let d = sd.apply(G, arguments); if (G.S.flags.traje_vestido && !G.S.flags.idade10) d = Math.max(1, Math.round(d * 0.97)); return d; };
    }
  }
})(window.V);
