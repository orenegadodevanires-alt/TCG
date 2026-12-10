window.V = window.V || {};
// Palácio da Ordem dos Sicários (pedido do autor, 13/11): a Sede não fica na Fortaleza Fozag nem dentro da cidade,
// mas nos arredores de Valfendra, na Colina da Ordem, saindo pelo Bairro Alto. É um palácio enorme e luxuoso, à altura
// do Castelo Real e das fortalezas: esplanada com estátuas e fontes, saguão, Sala dos Sicários (a sala da Missão I,
// que não muda), Salão do Conselho, a Ala dos Chefes (uma sala para cada chefe de clã), Sala de Armas, Sala das
// Relíquias Seladas, Arquivo da Ordem e Pátio de Treino.
// Ludo Fozag é o líder da Ordem: fundou-a com a permissão do Rei Okoda (cânone do autor; o Lorebook põe a criação "na
// juventude de Ludo, Rokan, Drakar e Vex"). O Rei é o controlador; o General Fozag preside o Conselho.
// Nomes de salas, funcionários e objetos são [produção].
(function (V) {
  'use strict';
  const R = V.ROOMS, F = V._FORT; if (!R || !F || !R.vf_alto) return;
  const { fortaleza, pessoa, ponto, movel, cast, roda, npc, contador } = F;
  const L = (...t) => t;
  const em = (cla, tx, h, sobe, modo) => ({ type: 'emblema', id: 'em_or_' + cla + '_' + tx, cla, tx, ty: 10, h: h || 110, sobe: sobe == null ? 2.6 : sobe, modo: modo || 'pano' });
  const CLAS = ['fozag', 'koani', 'onsep', 'boamek', 'vanberk', 'vanires'];
  const fO = 'brightness(0.4) contrast(1.35) saturate(0.4)';
  npc('or_sentinela1', 'cavaleiro', 'Sentinela da Ordem', 112, fO); npc('or_sentinela2', 'lamina', 'Sentinela da Ordem', 104, fO);
  npc('or_mordomo', 'senhor_aldeia', 'Mordomo-Mor Aurelian', 100, 'saturate(0.4) brightness(0.85)');
  npc('or_intendente', 'comandante', 'Intendente de Armas Varek', 112, 'saturate(0.5) brightness(0.8)');
  npc('or_arquivista', 'herbalista', 'Arquivista Selene', 96, 'hue-rotate(200deg) saturate(0.4) brightness(0.9)');
  npc('or_guardiao_rel', 'cavaleiro', 'Guardião das Relíquias', 112, 'grayscale(0.7) brightness(0.7)');
  npc('or_instrutor', 'comandante', 'Instrutor-Chefe Harlan', 112, 'hue-rotate(190deg) saturate(0.5) brightness(0.8)');

  fortaleza({
    cla: 'ordem', nome: 'Palácio da Ordem dos Sicários', hub: 'or_colina',
    entrada: { sala: 'vf_alto', tx: 78, label: 'Estrada da Colina: Palácio da Ordem dos Sicários', fachada: 'n_portao_cidade', alt: 380, volta: 'Bairro Alto' },
    salas: {
      or_colina: { nome: 'Colina da Ordem: Esplanada do Palácio', w: 168, ext: true, tiles: 'cidade_alta', bg: 'catedral_exterior', audio: 'ordem_sicarios',
        fundo: [['torre_vigia_02', 8, 420], ['muralha_castelo_01', 22, 320], ['torre_pinaculo_01', 40, 460], ['n_torre_portao', 62, 360], ['torre_gotica_02', 74, 470], ['n_portao_castelo', 88, 400],
          ['torre_gotica_02', 102, 470], ['n_torre_portao', 114, 360], ['torre_pinaculo_01', 136, 460], ['muralha_castelo_01', 150, 320], ['torre_vigia_02', 162, 420]],
        moveis: [['mobilia_estatua_05', 30, 190], ['mobilia_vaso_08', 50, 70], ['mobilia_vaso_08', 126, 70], ['mobilia_estatua_08', 146, 190], ['mobilia_estatua_03', 80, 150], ['mobilia_estatua_03', 96, 150]],
        ents: [{ type: 'water', id: 'or_fonte1', tx: 56, ty: 10, label: 'Fonte da Colina' }, { type: 'water', id: 'or_fonte2', tx: 120, ty: 10, label: 'Fonte da Colina' },
          em('fozag', 16, 140, 3.2), em('koani', 23, 140, 3.2), em('onsep', 70, 150, 3.6), em('boamek', 106, 150, 3.6), em('vanberk', 154, 140, 3.2), em('vanires', 160, 140, 3.2),
          pessoa('or_sentinela1', 84, { face: 1 }), pessoa('or_sentinela2', 92, { face: -1 }), roda('or_roda_portao', 88),
          ponto('or_estatua_fundador', 30, 'Ler a base da estátua', ['Um homem de pedra com uma capa longa e uma lâmina curta apoiada no antebraço. Não tem rosto esculpido: a pedra ali ficou lisa.',
            '"LUDO FOZAG. FUNDADOR DA ORDEM DOS SICÁRIOS, POR PERMISSÃO DE SUA MAJESTADE OKODA VANIRES."', 'Embaixo, menor: "Dentro da Ordem, o passado não existe."']),
          ponto('or_estatua_juramento', 146, 'Ler a base da estátua', ['Quatro figuras de costas umas para as outras, cada uma olhando para um lado do reino. As mãos se tocam atrás, nos punhos.',
            '"O PRIMEIRO JURAMENTO. Fozag, Koani, Onsep e Boamek: os quatro Generais, que juraram nunca mais erguer clã contra clã."']),
          ponto('or_vista', 136, 'Olhar a cidade lá embaixo', ['Da colina dá para ver Valfendra inteira: a Grande Praça, o Coliseu, o Castelo Real com as torres de ouro velho, a fumaça das forjas.',
            'Dizem que o General quis a Sede fora da cidade para que a cidade nunca soubesse direito o que entra e o que sai.']),
          { type: 'sign', tx: 6, ty: 10, text: 'PALÁCIO DA ORDEM DOS SICÁRIOS. Esplanada aberta de dia. Saguão: com assunto. O resto: com ordem.' }],
        gente: [['Dama Isolda Rennard', 'mae', 'mercadora', 'Visitantes', 'peticionária', 'Vim pedir proteção para a caravana da minha família. Três dias esperando. Na Ordem, o tempo é deles.', 'Daqui de cima, o Coliseu parece um prato. Lá embaixo, parece o mundo.'],
          ['Mestre Oberon', 'avo', 'velho', 'Visitantes', 'cronista aposentado', 'Escrevi sobre a Ordem por quarenta anos. Nunca entrei além do saguão. Escrevi bem assim mesmo.', 'Este palácio foi erguido em sete anos. Os Boamek deram o ferro, os Onsep as runas das portas, os Koani os corredores que ninguém vê.'],
          ['Pip', 'filho', 'crianca', 'Pajens', 'mensageiro', 'Eu corro recado da Ordem até o castelo. Ida e volta antes do sino. Se atrasar, o Cavaleiro Theobald chega primeiro e ri de mim.']],
        fala: ['O Palácio da Ordem. Ninguém sobe a colina por acaso.', 'Os mascarados não falam. Os de capa, falam pouco. Os de botas douradas, mandam.'] },

      or_saguao: { nome: 'Palácio da Ordem: Grande Saguão', w: 132, ext: false, tiles: 'mansao', bg: 'masmorra_arcos', dark: 0.08, audio: 'ordem_sicarios',
        fundo: [['mobilia_vitral_12', 20, 230, { sobe: 1 }], ['mobilia_rosacea_05', 66, 220, { sobe: 3 }], ['mobilia_vitral_12', 112, 230, { sobe: 1 }], ['mobilia_tapecaria_04', 44, 210, { sobe: 1 }], ['mobilia_tapecaria_04', 88, 210, { sobe: 1 }]],
        moveis: [['mobilia_lustre_08', 20, 110, { sobe: 6 }], ['mobilia_lustre_08', 44, 110, { sobe: 6 }], ['mobilia_lustre_08', 66, 120, { sobe: 6 }], ['mobilia_lustre_08', 88, 110, { sobe: 6 }], ['mobilia_lustre_08', 112, 110, { sobe: 6 }],
          ['mobilia_coluna_07', 10, 240], ['mobilia_coluna_07', 32, 240], ['mobilia_coluna_07', 56, 240], ['mobilia_coluna_07', 76, 240], ['mobilia_coluna_07', 100, 240], ['mobilia_coluna_07', 122, 240],
          ['mobilia_estatua_09', 61, 180], ['mobilia_estatua_10', 71, 180], ['mobilia_armadura_09', 26, 140], ['mobilia_armadura_09', 38, 140], ['mobilia_armadura_09', 94, 140], ['mobilia_armadura_09', 106, 140],
          ['mobilia_sofa_03', 48, 70], ['mobilia_sofa_03', 84, 70, { face: -1 }], ['mobilia_balcao_08', 14, 80], ['mobilia_relogio_alto_01', 128, 150]],
        ents: CLAS.map((c, i) => em(c, 16 + i * 20, 120, 2.8)).concat([cast('or_cs_s1', 5, true), cast('or_cs_s2', 127, true),
          pessoa('or_mordomo', 14, { face: 1 }), pessoa('or_sentinela1', 58, { face: 1 }), pessoa('or_sentinela2', 74, { face: -1 }),
          ponto('or_saguao_mosaico', 59, 'Olhar o piso do saguão', ['O piso é de mármore negro com veios de ouro. No centro, a coroa dos Vanires; em volta, as quatro lâminas dos Generais apontando para fora.',
            'O Mordomo-Mor: "As lâminas apontam para fora porque a Ordem protege o reino. As costas da Ordem ficam para o Rei."']),
          ponto('or_saguao_carta', 22, 'Ler a carta emoldurada', ['Atrás do vidro, uma carta com o selo dourado do Rei: "Concedo ao General Ludo Fozag licença para fundar e reger a Ordem dos Sicários, que servirá à Coroa e a nenhum clã sozinho."',
            'Embaixo, duas assinaturas: a do Rei, larga, e a do General, pequena e reta.'])]),
        gente: [['Lacaio Benedito', 'pai', 'carregador', 'Criadagem da Ordem', 'lacaio do saguão', 'Polir o mármore é a primeira tarefa do dia e a última da noite. Bota de General marca. Bota de mascarado, não. Eles andam como se não pesassem.'],
          ['Aia Rosalind', 'mae', 'aguadeira', 'Criadagem da Ordem', 'aia do palácio', 'Cada chefe de clã tem a sua ala e o seu gosto. O General Koani quer as velas apagadas. O General Boamek quer a lareira acesa até no verão.']],
        fala: ['Fale baixo no saguão. Aqui as paredes têm ouvido e os ouvidos têm rank.'] },

      or_ala: { nome: 'Ala dos Chefes de Clã', w: 150, ext: false, tiles: 'mansao', bg: 'masmorra_arcos', dark: 0.12, audio: 'ordem_sicarios',
        fundo: [['mobilia_tapecaria_05', 12, 200, { sobe: 1 }], ['mobilia_tapecaria_07', 36, 200, { sobe: 1 }], ['mobilia_tapecaria_08', 60, 200, { sobe: 1 }], ['mobilia_tapecaria_06', 84, 200, { sobe: 1 }],
          ['mobilia_tapecaria_09', 108, 200, { sobe: 1 }], ['mobilia_tapecaria_04', 132, 200, { sobe: 1 }]],
        moveis: [['mobilia_lustre_07', 24, 100, { sobe: 6 }], ['mobilia_lustre_07', 48, 100, { sobe: 6 }], ['mobilia_lustre_07', 72, 100, { sobe: 6 }], ['mobilia_lustre_07', 96, 100, { sobe: 6 }], ['mobilia_lustre_07', 120, 100, { sobe: 6 }],
          ['mobilia_quadro_06', 30, 100, { sobe: 2 }], ['mobilia_quadro_20', 54, 100, { sobe: 2 }], ['mobilia_quadro_22', 78, 100, { sobe: 2 }], ['mobilia_quadro_23', 102, 100, { sobe: 2 }], ['mobilia_quadro_21', 126, 100, { sobe: 2 }],
          ['mobilia_vaso_08', 44, 70], ['mobilia_vaso_08', 92, 70], ['mobilia_poltrona_06', 140, 80]],
        ents: [cast('or_cs_a1', 6, true), cast('or_cs_a2', 66, true), cast('or_cs_a3', 144, true), pessoa('or_sentinela1', 74, { face: -1 }),
          ponto('or_ala_regra', 6, 'Ler a placa da ala', ['"Ala dos Chefes de Clã. Cada porta, um clã. Nenhuma porta se abre por dentro para outra."', 'Embaixo, em letra mais nova: "O Fundador tem a primeira porta. O Rei tem a última."'])],
        fala: ['Seis portas e seis silêncios diferentes.'] },

      or_gab_fozag: { nome: 'Câmara do Fundador (Fozag)', w: 44, ext: false, tiles: 'mansao', dark: 0.16,
        fundo: [['mobilia_tapecaria_06', 10, 210, { sobe: 1 }], ['mobilia_vitral_09', 30, 210, { sobe: 1 }]],
        moveis: [['mobilia_trono_05', 21.6, 170, { id: 'trono_or_gab_fozag' }], ['mobilia_escrivaninha_02', 23.2, 76, { id: 'mesa_or_gab_fozag', frente: true }], ['mobilia_estante_rolos_02', 6, 130], ['mobilia_armadura_07', 36, 140], ['mobilia_lustre_01', 22, 100, { sobe: 5 }], ['mobilia_mapa_parede_01', 14, 90, { sobe: 2 }]],
        ents: [em('fozag', 22, 60, 4.4, 'placa'), cast('or_cs_f1', 4), cast('or_cs_f2', 40),
          ponto('or_fz_mapa', 14, 'Examinar o mapa da parede', ['Um mapa do reino inteiro. Os quatro pontos cardeais têm uma lâmina cravada cada. O Sul tem duas.']),
          ponto('or_fz_ordem', 32, 'Ler o livro aberto', ['O Livro de Fundação da Ordem, aberto na primeira página: os nomes dos quatro primeiros Generais, a data do juramento, a licença do Rei.', 'Na margem, a mão do Fundador: "Ninguém aqui dentro tem passado. Nem eu."'])],
        fala: [] },
      or_gab_koani: { nome: 'Gabinete do General Koani', w: 40, ext: false, tiles: 'biblioteca', dark: 0.42, nevoa: '60,50,90',
        fundo: [['mobilia_tapecaria_08', 10, 200, { sobe: 1 }]], moveis: [['mobilia_trono_07', 19.6, 160, { id: 'trono_or_gab_koani' }], ['mobilia_mesa_mapa_02', 21.3, 72, { id: 'mesa_or_gab_koani', frente: true }], ['mobilia_estante_07', 30, 140], ['mobilia_estante_08', 35, 140]],
        ents: [em('koani', 20, 58, 4.4, 'placa'), ponto('or_ko_mesa', 26, 'Olhar a mesa', ['Nenhum papel sobre a mesa. Só um tinteiro seco e uma vela que nunca foi acesa.', 'O Arquivista diz que o General Koani não escreve. Lembra.'])],
        fala: [] },
      or_gab_onsep: { nome: 'Gabinete do General Onsep', w: 40, ext: false, tiles: 'catedral', dark: 0.22, nevoa: '40,80,60',
        fundo: [['mobilia_tapecaria_07', 10, 200, { sobe: 1 }]], moveis: [['mobilia_trono_02', 19.6, 160, { id: 'trono_or_gab_onsep' }], ['mobilia_mesa_mapa_05', 21.3, 70, { id: 'mesa_or_gab_onsep', frente: true }], ['mobilia_relicario_04', 32, 120], ['mobilia_estante_06', 6, 130]],
        ents: [em('onsep', 20, 58, 4.4, 'placa'), ponto('or_on_runas', 32, 'Examinar o relicário', ['Sete pedras pequenas em fila, cada uma com uma runa. Uma delas está rachada e foi colada com prata.'])],
        fala: [] },
      or_gab_boamek: { nome: 'Gabinete do General Boamek', w: 42, ext: false, tiles: 'ferraria', dark: 0.12,
        fundo: [['mobilia_tapecaria_05', 10, 200, { sobe: 1 }]], moveis: [['mobilia_lareira_04', 30, 150], ['mobilia_escrivaninha_11', 20, 76], ['mobilia_bigorna_03', 36, 60], ['mobilia_trofeu_01', 6, 120], ['mobilia_armadura_05', 14, 140]],
        ents: [em('boamek', 20, 60, 4.4, 'placa'), { type: 'fogueira', id: 'or_bm_lareira', tx: 30, ty: 10 },
          ponto('or_bm_bigorna', 36, 'Examinar a bigorna', ['Uma bigorna pequena dentro de um gabinete. Tem marcas novas: o General Boamek martela enquanto pensa.'])],
        fala: [] },
      or_gab_vanberk: { nome: 'Oratório Vanberk', w: 40, ext: false, tiles: 'catedral', dark: 0.1,
        fundo: [['mobilia_vitral_05', 20, 220, { sobe: 1 }]], moveis: [['mobilia_altar_02', 20, 100], ['mobilia_banco_igreja_01', 10, 60], ['mobilia_banco_igreja_01', 30, 60, { face: -1 }], ['mobilia_candelabro_05', 26, 110]],
        ents: [em('vanberk', 20, 58, 4.6, 'placa'), ponto('or_vb_altar', 20, 'Olhar o altar', ['Um altar pequeno, sem ouro. Uma vela branca e um livro fechado com fita.', 'Aqui o Grão-Liturgista reza pela Ordem. E, quando o Executor John vem, a Tríade recebe a bênção antes das missões.'])],
        fala: [] },
      or_gab_real: { nome: 'Câmara Real da Ordem', w: 46, ext: false, tiles: 'mansao', dark: 0.05,
        fundo: [['mobilia_rosacea_04', 23, 200, { sobe: 3 }], ['mobilia_tapecaria_09', 8, 210, { sobe: 1 }], ['mobilia_tapecaria_09', 38, 210, { sobe: 1 }]],
        moveis: [['mobilia_trono_08', 22.6, 180, { id: 'trono_or_gab_real' }], ['mobilia_escrivaninha_08', 24.3, 76, { id: 'mesa_or_gab_real', frente: true }], ['mobilia_coluna_06', 4, 230], ['mobilia_coluna_06', 42, 230], ['mobilia_lustre_08', 23, 110, { sobe: 6 }]],
        ents: [em('vanires', 14, 130, 2.6), em('vanires', 32, 130, 2.6), ponto('or_vr_selo', 30, 'Olhar o selo na mesa', ['O selo dourado do Rei, pesado, sobre uma almofada. Só é usado aqui dentro para uma coisa: autorizar missão de rank X.'])],
        fala: [] },

      or_armas: { nome: 'Sala de Armas da Ordem', w: 84, ext: false, tiles: 'ferraria', dark: 0.12,
        fundo: [['fachada_parede_arsenal_01', 42, 260]],
        moveis: [['mobilia_cabide_armas_03', 8, 140], ['mobilia_cabide_armas_07', 16, 140], ['mobilia_cabide_armas_11', 24, 140], ['mobilia_manequim_02', 32, 140], ['mobilia_manequim_04', 38, 140],
          ['mobilia_vitrine_01', 48, 110], ['mobilia_cabide_armas_14', 58, 140], ['mobilia_cabide_armas_17', 66, 140], ['mobilia_escudo_03', 74, 90, { sobe: 2 }], ['mobilia_escudo_06', 78, 90, { sobe: 2 }], ['mobilia_lustre_03', 40, 100, { sobe: 6 }]],
        ents: [pessoa('or_intendente', 52, { face: -1, loja: 'or_armaria' }), cast('or_cs_ar1', 4), cast('or_cs_ar2', 80),
          ponto('or_armas_vitrine', 48, 'Olhar a vitrine', ['Atrás do vidro, lâminas de cada clã: uma katana negra Fozag, um martelo Boamek de cabo curto, um bastão rúnico Onsep, uma adaga sem brilho dos Koani.', 'A placa: "Armas da Ordem. Emprestadas para a missão. Devolvidas com o relatório."'])],
        fala: ['Arma da Ordem volta limpa. Se não voltar, volta quem a levou, para explicar.'] },
      or_reliquias: { nome: 'Sala das Relíquias Seladas', w: 56, ext: false, tiles: 'catedral', dark: 0.34, nevoa: '90,40,40',
        moveis: [['mobilia_relicario_10', 8, 130], ['mobilia_relicario_12', 16, 130], ['mobilia_relicario_14', 26, 140], ['mobilia_relicario_16', 36, 130], ['mobilia_relicario_18', 46, 130], ['mobilia_grade_cela_02', 28, 160], ['mobilia_grilhoes_02', 52, 90, { sobe: 1 }]],
        ents: [pessoa('or_guardiao_rel', 6, { face: 1 }), cast('or_cs_r1', 20), cast('or_cs_r2', 40),
          ponto('or_rel_lamina', 16, 'Olhar o relicário', ['Uma lâmina partida em três, presa por correntes de prata. A placa diz só: "Não tocar." A letra é a do Fundador.']),
          ponto('or_rel_orbe', 36, 'Olhar o relicário', ['Um nicho vazio forrado de veludo preto, do tamanho de um punho. A placa: "Reservado." O veludo ainda guarda a forma de uma esfera.'])],
        fala: ['Regra de Ouro: jamais tocar num artefato sem permissão.'] },
      or_arquivo: { nome: 'Arquivo da Ordem', w: 64, ext: false, tiles: 'biblioteca', dark: 0.2,
        moveis: [['mobilia_estante_01', 6, 150], ['mobilia_estante_03', 12, 150], ['mobilia_estante_rolos_03', 18, 140], ['mobilia_atril_02', 26, 80], ['mobilia_estante_05', 34, 150], ['mobilia_estante_09', 40, 150],
          ['mobilia_estante_rolos_04', 46, 140], ['mobilia_escrivaninha_14', 54, 76], ['mobilia_lustre_05', 30, 100, { sobe: 6 }]],
        ents: [pessoa('or_arquivista', 54, { face: -1 }), cast('or_cs_q1', 22), cast('or_cs_q2', 50),
          ponto('or_arq_secoes', 26, 'Ler o índice', ['O índice do Arquivo: Relatórios de Missão. Despachos do Rei. Juramentos. Registros de Mercenários. E uma seção sem nome, só com um cadeado.'])],
        fala: ['No Arquivo não se lê o que não se pediu. E não se pede o que não se tem rank para ler.'] },
      or_patio: { nome: 'Pátio de Treino da Ordem', w: 110, ext: true, tiles: 'cidade_alta', bg: 'catedral_exterior', audio: 'ordem_sicarios',
        fundo: [['muralha_quartel_02', 14, 300], ['n_quartel_torre', 50, 380], ['muralha_quartel_02', 90, 300]],
        moveis: [['mobilia_alvo_01', 28, 90], ['mobilia_alvo_02', 34, 90], ['mobilia_cabide_armas_05', 72, 140], ['mobilia_cabide_armas_09', 80, 140]],
        ents: [{ type: 'boneco', id: 'or_boneco1', tx: 42, ty: 10 }, { type: 'boneco', id: 'or_boneco2', tx: 58, ty: 10 }, pessoa('or_instrutor', 64, { face: -1 }),
          ponto('or_patio_placa', 8, 'Ler a placa', ['"Pátio de Treino. Os Elites treinam ao amanhecer, a Infantaria Mascarada ao meio-dia, os Mercenários quando sobra espaço."'])],
        fala: [] },
    },
    portas: [['or_colina', 88, 'or_saguao', 'Portões do Palácio da Ordem', 'n_portal_gotico', 330],
      ['or_saguao', 30, 'or_armas', 'Sala de Armas', 'mobilia_porta_22', 190], ['or_saguao', 52, 'or_ala', 'Ala dos Chefes de Clã', 'n_portal_gotico_marrom', 300],
      ['or_saguao', 80, 'or_reliquias', 'Sala das Relíquias Seladas', 'mobilia_porta_grade_05', 190], ['or_saguao', 118, 'or_arquivo', 'Arquivo da Ordem', 'mobilia_porta_18', 180],
      ['or_colina', 128, 'or_patio', 'Pátio de Treino', 'n_arco_pedra', 260],
      ['or_ala', 18, 'or_gab_fozag', 'Câmara do Fundador (Fozag)', 'mobilia_porta_25', 180], ['or_ala', 42, 'or_gab_koani', 'Gabinete Koani', 'mobilia_porta_19', 180],
      ['or_ala', 66, 'or_gab_onsep', 'Gabinete Onsep', 'mobilia_porta_02', 180], ['or_ala', 90, 'or_gab_boamek', 'Gabinete Boamek', 'mobilia_porta_22', 180],
      ['or_ala', 114, 'or_gab_vanberk', 'Oratório Vanberk', 'mobilia_porta_18', 180], ['or_ala', 138, 'or_gab_real', 'Câmara Real', 'n_portal_gotico_grade', 260]],
  });

  // ---------- a Sala dos Sicários (vf_ordem) e o Salão do Conselho passam a ser alas do Palácio ----------
  const sag = R.or_saguao;
  const tira = (sala, f) => { if (R[sala]) R[sala].entities = R[sala].entities.filter((e) => !f(e)); };
  // no Bairro Alto, a porta antiga da Ordem e a do Conselho dão lugar à estrada da colina
  tira('vf_alto', (e) => e.id === 'pv_ordem' || e.id === 'pv_conselho');
  const porta = (id, tx, to, spawn, label, fachada, alt) => ({ type: 'predio', id, tx, ty: 10, to, spawn, label, fachada, alt });
  sag.entities.push(porta('pv_sicarios', 66, 'vf_ordem', 'de_alto', 'Sala dos Sicários', 'fachada_portal_03', 300),
    porta('pv_or_conselho', 100, 'or_conselho', 'de_fora', 'Salão do Conselho', 'n_portal_gotico', 300));
  sag.spawns.de_sicarios = { tx: 66, ty: 10, face: 1 }; sag.spawns.de_conselho = { tx: 100, ty: 10, face: 1 };
  if (R.vf_ordem) for (const e of R.vf_ordem.entities) if (e.type === 'exit' && e.to === 'vf_alto') { e.to = 'or_saguao'; e.spawn = 'de_sicarios'; e.label = 'Sair: Grande Saguão'; }
  if (R.or_conselho) for (const e of R.or_conselho.entities) if (e.type === 'exit' && e.to === 'vf_alto') { e.to = 'or_saguao'; e.spawn = 'de_conselho'; e.label = 'Sair: Grande Saguão'; }
  if (R.vf_ordem) R.vf_ordem.name = 'Palácio da Ordem: Átrio e Sala dos Sicários';
  if (R.or_conselho) R.or_conselho.name = 'Palácio da Ordem: Salão do Conselho';
  // o horário do átrio continua valendo na porta que leva a ele
  const velha = (V.ROOMS_ORIG_PV_ORDEM || null);
  if (V.HORARIOS && V.HORARIOS.ordem_atrio) sag.entities.find((e) => e.id === 'pv_sicarios').horario = 'ordem_atrio';
  void velha;
  // todas as salas do Palácio contam como o mesmo cenário (69) do Conselho
  for (const id of Object.keys(V.FORTALEZAS.ordem.salas)) R[id].scenario = 69;
  if (V.CENARIOS) { const c = V.CENARIOS.find((x) => x.n === 69); if (c) c.title = 'Palácio da Ordem dos Sicários'; }

  // ---------- agenda dos chefes (regra do autor, 13/11) ----------
  // 12h–16h: todos no Conselho do Palácio. 16h até anoitecer (18h): cada um na sua sala da Ala dos Chefes.
  // Manhã e noite: cada um na sua fortaleza.
  const LI = V.LIDERES || {}, SENTA = (falas, sobe) => ({ falas, sentado: true, sobe: sobe || 36, face: 1 });
  const CONS = (k, tx, face) => ['or_conselho', tx, 12, 16, { falas: k + '_ordem', face: face || 1 }];
  const ag = {
    ludo: [['fz_gabinete', 16, 6, 12, SENTA('ludo_casa')], CONS('ludo', 28), ['or_gab_fozag', 22, 16, 18, SENTA('ludo_ordem')], ['fz_salao', 50, 18, 23, { falas: 'ludo_casa', face: 1 }]],
    vex: [['bm_forja', 23, 6, 12, { falas: 'vex_casa', face: -1 }], CONS('vex', 31), ['or_gab_boamek', 22, 16, 18, { falas: 'vex_ordem', face: -1 }], ['bm_salao', 38, 18, 23, { falas: 'vex_casa', face: -1 }]],
    rokan: [['ko_salao', 30, 6, 12, SENTA('rokan_casa', 34)], CONS('rokan', 34), ['or_gab_koani', 20, 16, 18, SENTA('rokan_ordem', 34)], ['ko_salao', 30, 18, 26, SENTA('rokan_casa', 34)]],
    drakar: [['on_salao', 28, 5, 12, SENTA('drakar_casa', 30)], CONS('drakar', 38, -1), ['or_gab_onsep', 20, 16, 18, SENTA('drakar_ordem', 30)], ['on_salao', 28, 18, 22, SENTA('drakar_casa', 30)]],
    okoda: [['cv_salao', 44, 8, 12, SENTA('okoda_casa', 38)], CONS('okoda', 41, -1), ['or_gab_real', 23, 16, 18, SENTA('okoda_ordem', 38)], ['cv_jardim', 42, 18, 19, { falas: 'okoda_casa', face: -1 }], ['cv_salao', 44, 19, 22, SENTA('okoda_casa', 38)]],
    bento: [['vf_catedral', 57, 4, 12, { falas: 'bento_casa', face: -1 }], ['or_conselho', 44, 12, 16, { falas: 'bento_ordem', face: -1 }], ['or_gab_vanberk', 22, 16, 18, { falas: 'bento_ordem', face: -1 }], ['vf_catedral', 57, 18, 22, { falas: 'bento_casa', face: -1 }]],
    cavaleiro: [['cv_salao', 49, 8, 11, { falas: 'cv_cavaleiro_desp', face: -1 }], ['or_conselho', 24, 12, 14, { falas: 'cv_cavaleiro_desp', face: 1 }], ['cv_salao', 49, 15, 18, { falas: 'cv_cavaleiro_desp', face: -1 }]],
  };
  for (const k in ag) if (LI[k]) LI[k].postos = ag[k];
  if (V.BLADE_CASA && !Object.getOwnPropertyDescriptor(V, 'BLADE_CASA').get) V.BLADE_CASA.h = [18, 23];
  for (const k of ['or_gab_fozag', 'or_gab_koani', 'or_gab_onsep', 'or_gab_real', 'or_saguao', 'or_ala']) R[k].semFrente = true;

  // ---------- Ludo preside o Conselho; o Rei controla ----------
  const C = V.CONVERSAS && V.CONVERSAS.or_conselho;
  if (C && C[0] && C[0].linhas[0][0] === 'lider_okoda') {
    C[0].linhas = [['lider_ludo', 'O Conselho está aberto. Majestade.'], ['lider_okoda', 'A Coroa ouve, Fundador.'], ['lider_vex', 'Os ranks deste ciclo estão legitimados. Doze novos Elites.'], ['lider_rokan', 'Dois deles são espiões de outro reino.'], ['lider_vex', 'Então dez.']];
    C[0].se = { presente: ['lider_ludo', 'lider_okoda', 'lider_vex', 'lider_rokan'] };
  }
  if (C) C.push({ se: { presente: ['lider_ludo', 'lider_okoda'] }, repete: true, linhas: [['lider_okoda', 'Fundador, a Ordem me custa caro.'], ['lider_ludo', 'Menos que uma guerra entre clãs, Majestade.'], ['lider_okoda', 'Foi o que você disse quando eu assinei a licença.'], ['lider_ludo', 'E continua sendo verdade.']] });

  // ---------- falas do Palácio ----------
  contador('or_mordomo', [L('Bem-vindo ao Palácio da Ordem. Eu sou o Mordomo-Mor. Aqui, quem manda é o Fundador, o General Ludo Fozag. Quem controla é Sua Majestade.', 'À esquerda, a Sala de Armas. Ao centro, a Ala dos Chefes e a Sala dos Sicários. À direita, as Relíquias, o Salão do Conselho e o Arquivo.'),
    L('Cada chefe de clã tem a sua sala na Ala. O Fundador tem a primeira porta, o Rei a última. Os outros brigaram cinco anos pela ordem do meio.', 'Os Boamek perderam. Ficaram com a do meio para a direita. Fingem que escolheram.'),
    L('O palácio foi erguido em sete anos, com a licença do Rei e o ouro dos quatro Generais. Nenhum clã pagou mais que o outro. Foi a primeira regra.')], L('O Palácio está à disposição de quem tem assunto.'));
  contador('or_sentinela1', [L('Sentinela da Ordem. Eu falo. O meu irmão de máscara, não.'), L('Os mascarados são a Infantaria. Nós, sentinelas, guardamos o palácio. O General Koani diz que os dois são a mesma parede, com pintura diferente.')], L('Siga.'));
  contador('or_sentinela2', [L('Já viu o Fundador entrar? Ele não passa pelo portão. Ele já está lá dentro quando a gente olha.')], L('...'));
  contador('or_intendente', [L('Intendente Varek. A Sala de Armas da Ordem: o que um Sicário usa em missão, sai daqui e volta para cá.', 'Para Mercenário, eu vendo. Empréstimo é para quem tem rank.')], L('Precisa de lâmina? Então fale de preço.'));
  contador('or_arquivista', [L('Arquivista Selene. O Arquivo guarda tudo o que a Ordem fez e quase tudo o que ela sabe.', 'O "quase" fica atrás daquele cadeado. A chave não está comigo.')], L('Pedido de leitura? Com o carimbo de um General.'));
  contador('or_guardiao_rel', [L('Não se aproxime dos relicários. Não é ameaça: é instrução.', 'Algumas coisas aqui dentro ainda escutam.')], L('...'));
  contador('or_instrutor', [L('Instrutor-Chefe Harlan. Aqui se treina a Infantaria Mascarada e, quando sobra espaço, os Mercenários.', 'Mercenário de dez anos? Já vi de tudo. Bata no boneco. Depois conversamos.')], L('O boneco não reclama. Bata.'));
  // roda das sentinelas da Colina (as fortalezas têm a sua; o Palácio também)
  V.CONVERSAS = V.CONVERSAS || {};
  V.CONVERSAS.or_roda_portao = [
    [['or_sentinela1', 'O Conselho entra ao meio-dia. Os seis, sem atraso.'], ['or_sentinela2', 'O Rei também?'], ['or_sentinela1', 'O Rei chega primeiro. O Fundador senta por último.']],
    [['or_sentinela2', 'Lustrei o piso do Saguão três vezes hoje.'], ['or_sentinela1', 'E?'], ['or_sentinela2', 'E um Mercenário de botas de areia atravessou ele inteiro.']],
    [['or_sentinela1', 'A Carruagem voltou do Fim do Deserto com as rodas cobertas de cinza.'], ['or_sentinela2', 'Cinza no deserto. Isso não se escreve no livro de ronda.'], ['or_sentinela1', 'Se escreve. Só não se comenta.']],
  ].map((l, i) => ({ linhas: l, repete: i >= 2 }));
  V.LOJAS = V.LOJAS || {};
  const armas = Object.keys(V.WEAPONS || {}).filter((k) => { const w = V.WEAPONS[k]; return w && (w.minLevel || 0) >= 12 && (w.minLevel || 0) <= 22 && w.rarity !== 'lendaria'; }).slice(0, 8);
  V.LOJAS.or_armaria = { nome: 'Sala de Armas da Ordem', vende: armas.map((id) => ({ id, estoque: 1 })), compra: true, repoeHoras: 96 };
  if (V.LORE_BONUS) V.LORE_BONUS.FALAS = (V.LORE_BONUS.FALAS || []).concat(['or_mordomo', 'or_sentinela1', 'or_sentinela2', 'or_intendente', 'or_arquivista', 'or_guardiao_rel', 'or_instrutor']);
})(window.V);
