window.V = window.V || {};
// Vida de Valfendra: personagens, itens, documentos, lojas, horários, rotinas, obra da Selaria,
// falas, conversas e rumores, e as missões N61–N94 (docs/CANONE_EXPANSAO.md §8.6).
// Salas em data/expansao_valfendra.js. Nomes de lojistas e prédios são [produção] (cânone §5.1: o
// cânone não nomeia comerciantes de Valfendra).
(function (V) {
  'use strict';

  // ---------- personagens (sprites do jogo com tom próprio) ----------
  V.NPCS_EXTRA = Object.assign(V.NPCS_EXTRA || {}, {
    feirante: { spr: 'carroceiro', filtro: 'hue-rotate(25deg) saturate(1.1)', name: 'Brás, o feirante', h: 90 },
    herbaria: { spr: 'mulher_jarra', filtro: 'hue-rotate(20deg) saturate(0.6) brightness(0.95)', name: 'Tália, a herbária', h: 94 },
    acougueiro: { spr: 'fazendeiro', filtro: 'sepia(0.35) saturate(1.3) hue-rotate(-12deg)', esc: 1.06, name: 'Tadeu, o açougueiro', h: 102 },
    moradora: { spr: 'mulher_jarra', filtro: 'hue-rotate(-40deg) brightness(0.95)', name: 'Moradora', h: 94 },
    morador: { spr: 'ferramenteiro', filtro: 'hue-rotate(30deg) brightness(0.9)', name: 'Morador', h: 98 },
    velho: { spr: 'herbalista', filtro: 'grayscale(0.4)', name: 'Velho do beco', h: 94 },
    menino_rua: { spr: 'menino', filtro: 'brightness(0.85) sepia(0.2)', name: 'Menino da praça', h: 84 },
    celes: { spr: 'mulher_jarra', filtro: 'hue-rotate(-25deg) saturate(0.85) brightness(1.05)', name: 'Dona Celes', h: 96 },
    ferreiro_boamek: { spr: 'fazendeiro', filtro: 'brightness(0.62) contrast(1.25) saturate(0.6)', esc: 1.1, name: 'Mestre-ferreiro Boamek', h: 106 },
    aprendiz: { spr: 'menino', filtro: 'brightness(0.7) contrast(1.1)', name: 'Aprendiz da forja', h: 90 },
    mestre_obra: { spr: 'fazendeiro', filtro: 'hue-rotate(40deg) brightness(0.9)', name: 'Mestre de obras Caio', h: 100 },
    seleiro: { spr: 'carroceiro', filtro: 'sepia(0.5) hue-rotate(-10deg)', name: 'Seleiro Ulisses', h: 92 },
    halio: { spr: 'ferramenteiro', filtro: 'hue-rotate(170deg) saturate(0.55) brightness(0.9)', name: 'Hálio', h: 100 },
    rute: { spr: 'mulher_jarra', filtro: 'hue-rotate(140deg) saturate(0.6)', name: 'Rute', h: 94 },
    nina: { spr: 'menina', filtro: 'hue-rotate(160deg) saturate(0.7)', name: 'Nina', h: 78 },
    fiel: { spr: 'carroceiro', filtro: 'grayscale(0.5) brightness(0.9)', name: 'Fiel do armazém', h: 92 },
    barqueiro: { spr: 'fazendeiro', filtro: 'hue-rotate(190deg) saturate(0.5)', name: 'Barqueiro', h: 98 },
    taverneiro: { spr: 'fazendeiro', filtro: 'sepia(0.6) brightness(0.85)', esc: 1.08, name: 'Osmar, o taverneiro', h: 102 },
    contador: { spr: 'herbalista', filtro: 'hue-rotate(-30deg) brightness(0.9)', name: 'Velho contador de histórias', h: 94 },
    escrivao_bebado: { spr: 'herbalista', filtro: 'hue-rotate(200deg) saturate(0.5) brightness(0.8)', name: 'Pélio, escrivão da Ordem', h: 96 },
    treinador: { spr: 'comandante', filtro: 'hue-rotate(190deg) saturate(0.6) brightness(0.85)', name: 'Treinador Boamek', h: 110 },
    gatuno: { spr: 'recruta', filtro: 'hue-rotate(200deg) brightness(0.7)', name: 'Gatuno', h: 96 },
    gatuno2: { spr: 'lamina', filtro: 'hue-rotate(200deg) brightness(0.7)', name: 'Gatuna', h: 96 },
    clerigo: { spr: 'herbalista', filtro: 'grayscale(0.8) brightness(1.25)', name: 'Irmão Anselmo', h: 96 },
    irma: { spr: 'mulher_jarra', filtro: 'grayscale(0.85) brightness(1.2)', name: 'Irmã Bruna', h: 94 },
    porteiro: { spr: 'recruta', filtro: 'saturate(0.6) brightness(0.95)', name: 'Porteiro da Casa Fozag', h: 100 },
    dama: { spr: 'mulher_jarra', filtro: 'hue-rotate(260deg) saturate(1.1)', name: 'Dama do Bairro Alto', h: 96 },
    criado: { spr: 'ferramenteiro', filtro: 'grayscale(0.3) brightness(1.05)', name: 'Criado', h: 98 },
    iolanda: { spr: 'mulher_jarra', filtro: 'hue-rotate(95deg) saturate(0.5) brightness(1.05)', name: 'Mestra Iolanda', h: 96 },
    aprendiz_lab: { spr: 'menino', filtro: 'hue-rotate(95deg) saturate(0.4) brightness(1.1)', name: 'Aprendiz Davi', h: 92 },
    cleriga: { spr: 'mulher_jarra', filtro: 'grayscale(0.9) brightness(1.15)', name: 'Irmã Lúcia', h: 94 },
    novico: { spr: 'menino', filtro: 'grayscale(0.9) brightness(1.1)', name: 'Noviço', h: 88 },
    john: { spr: 'lamina', filtro: 'grayscale(0.75) brightness(1.1)', name: 'John Vanberk', h: 104 },
    criada: { spr: 'mulher_jarra', filtro: 'grayscale(0.5)', name: 'Criada', h: 94 },
    escrivao_ordem: { spr: 'herbalista', filtro: 'brightness(0.6) contrast(1.2)', name: 'Escrivão da Ordem', h: 96 },
    instrutor: { spr: 'lamina', name: 'Instrutor Fozag', h: 100 },
    mascarado: { spr: 'recruta', filtro: 'brightness(0.4) contrast(1.35) saturate(0.4)', name: 'Sicário Mascarado', h: 100 },
    contrabandista: { spr: 'mulher_jarra', filtro: 'brightness(0.55) hue-rotate(250deg) saturate(0.8)', name: 'Contrabandista', h: 94 },
    encapuzado: { spr: 'ferramenteiro', filtro: 'brightness(0.45) saturate(0.4)', name: 'Encapuzado', h: 98 },
    guardiao: { spr: 'comandante', filtro: 'sepia(0.7) brightness(0.95)', name: 'Guardião do Hall', h: 110 },
  });

  // ---------- itens novos ----------
  Object.assign(V.ITEMS, {
    po_osso: { mat: true, name: 'Pó de Osso', type: 'material', valor: 4, desc: 'Osso moído fino. Ingrediente de elixires de energia.' },
    raiz_amarga: { mat: true, name: 'Raiz Amarga', type: 'material', valor: 3, desc: 'Raiz escura e torta. Amarga até no cheiro.' },
    sal_pedra: { mat: true, name: 'Sal de Pedra', type: 'material', valor: 3, desc: 'Sal cinza, em pedra, das salinas do norte.' },
    elixir_folego: { name: 'Elixir de Fôlego', type: 'consumivel', valor: 20, usa: { energia: 50 }, desc: 'Fórmula de Meriel Fozag. Recupera 50 de energia e acaba com a exaustão. Não cura feridas.' },
    balsamo: { name: 'Bálsamo do Véu Branco', type: 'consumivel', valor: 12, usa: { cura: 30 }, desc: 'Pomada de ervas dos clérigos. Fecha cortes: +30 de vida.' },
    lanterna: { name: 'Lanterna de Óleo', type: 'consumivel', valor: 15, usa: { tocha: 400 }, desc: 'Luz firme por 400 segundos. Melhor que tocha em galeria molhada.' },
    bolsa_moedas: { name: 'Bolsa de Moedas Esquecida', type: 'consumivel', valor: 0, usa: { ouro: 75, toast: 'Setenta e cinco moedas de bronze e prata.' }, desc: 'Couro molhado, nó apertado. Alguém perdeu isso fugindo.' },
    frasco_dourado: { name: 'Frasco Dourado', type: 'quest', desc: 'Um líquido que brilha como pedra das ruínas. Zero não bebe. Algo nele recusa.' },
    giz_runico: { name: 'Caixa de Giz Rúnico', type: 'quest', desc: 'Encomenda de John Vanberk para o Escrivão da Ordem.' },
    passe_mensageiro: { name: 'Passe de Mensageiro', type: 'key', desc: 'Lacre da Catedral. Abre o átrio da Ordem de dia a quem leva recados.' },
    tira_blade: { name: 'Tira de Couro de Blade', type: 'quest', desc: 'A tira de couro que caiu do pulso de Blade no desfiladeiro.' },
  });
  // ingredientes são materiais: não ocupam a bolsa (como ossos e engrenagens)
  for (const k of ['po_osso', 'raiz_amarga', 'sal_pedra']) V.MATS[k] = { name: V.ITEMS[k].name };
  Object.assign(V.WEAPONS, {
    adaga_treino_aron: { name: 'Adaga de Treino Aron', kind: 'dagger', minLevel: 10, dmg: 24, reach: 52, fps: 28, dur: 120, hh: 36, push: 120, stun: 0.2, rarity: 'incomum', color: '#9aa0a8', len: 36,
      desc: 'Cinza e simples, do Olho de Ferro. Rápida e quase não perde o fio. Boa para quem precisa alternar armas.' },
    gancho_telhadeiro: { name: 'Gancho do Telhadeiro', kind: 'dagger', minLevel: 12, dmg: 27, reach: 50, fps: 29, dur: 90, hh: 36, push: 140, stun: 0.24, rarity: 'rara', color: '#6a6458', len: 34,
      desc: 'Ferramenta de quem atravessa os telhados à noite, afiada até virar lâmina.' },
  });
  if (V.ENEMIES && V.ENEMIES.lamina_fozag) V.ENEMIES.gatuno_boamek = Object.assign({}, V.ENEMIES.lamina_fozag, {
    name: 'Gatuno Boamek', level: 12, xp: 120, hp: 230, attack: Object.assign({}, V.ENEMIES.lamina_fozag.attack, { dmg: 18, windup: 0.36 }), drops: [] });

  // ---------- documentos ----------
  Object.assign(V.DOCS, {
    ficha_meriel: { title: 'Elixir de Fôlego — fórmula de bancada de M. Fozag', lines: [
      'ELIXIR DE FÔLEGO — fórmula de bancada de M. Fozag',
      'Base: pó de osso, raiz amarga, sal de pedra. Ferver em três tempos.',
      'Primeiro o pó, até a água ficar branca. Depois a raiz. Por último o sal.',
      '',
      '[verso, outra tinta, rubrica A.F.]',
      'Variante do Sul: base substituída por reagente dourado.',
      'Rendimento muito maior. Lote do Sul recolhido ao General.',
      'Não fabricar fora do programa.',
    ] },
    certidao_fozag: { title: 'Certidão de Casa (cópia da Ordem)', lines: [
      'CASA FOZAG — CERTIDÃO DE CASA (cópia depositada na Ordem)',
      '',
      'Nome: Zero.        Casa: Fozag.',
      'Filiação declarada: Ludo Fozag, General da Ordem; Agnes Fozag.',
      'Apresentado à Casa no regresso da missão do Sul, com dois anos de idade.',
      'Testemunha: o próprio General.',
      '[lacre vermelho do General]',
      '',
      'À margem, na letra de Ludo: "Arquivar. Só entra no Livro se for necessário."',
    ] },
  });

  // ---------- lojas (preços em ouro; a guilda tabela) ----------
  V.LOJAS = V.LOJAS || {};
  const vende = (id, preco, est, se) => ({ id, preco, estoque: est, se });
  Object.assign(V.LOJAS, {
    feira: { nome: 'Banca do Brás', vende: [vende('pao', 3, 6), vende('agua', 2, 8), vende('frutas_secas', 4, 5), vende('nozes', 4, 5), vende('peixe_defumado', 6, 4), vende('sal_pedra', 5, 6)], compra: ['food', 'material'], repoeHoras: 24 },
    ervas: { nome: 'Ervas da Tália', vende: [vende('raiz_amarga', 6, 8), vende('cacto', 4, 4), vende('raiz_assada', 5, 4)], compra: ['material'], repoeHoras: 24 },
    acougue: { nome: 'Açougue do Tadeu', vende: [vende('carne', 5, 6), vende('carne_assada', 9, 4), vende('po_osso', 12, 6)], compra: ['food'], repoeHoras: 24 },
    balanca: { nome: 'Balança de Bronze', vende: [vende('lanterna', 30, 2), vende('agua', 2, 10), vende('pao', 3, 6), vende('sal_pedra', 5, 4), vende('elixir_folego', 40, 3, { flag: 'mis_N82' })], compra: true, repoeHoras: 24 },
    selaria: { nome: 'Selaria do Couro Novo', vende: [vende('bolsa_maior', 120, 3)], compra: [], repoeHoras: 72 },
    taverna: { nome: 'Taverna do Martelo Frio', vende: [vende('carne_assada', 8, 6), vende('pao', 3, 6), vende('agua', 2, 10), vende('peixe_defumado', 6, 4)], compra: ['food'], repoeHoras: 12 },
    cura: { nome: 'Casa de Cura do Véu Branco', vende: [vende('balsamo', 25, 3, { flag: 'mis_N77' }), vende('elixir_folego', 45, 2, { flag: 'mis_N82' })], compra: [], repoeHoras: 24 },
    mercado_negro: { nome: 'Banca da Contrabandista', vende: [vende('frasco_dourado', 60, 1, { semFlag: 'mis_N93', semItem: 'frasco_dourado' }), vende('lanterna', 45, 1)], compra: true, repoeHoras: 48 },
  });
  if (V.LOJAS.olho_de_ferro) V.LOJAS.olho_de_ferro.vende.push(vende('adaga_treino_aron', 80, 1));
  if (V.ITEMS && !V.ITEMS.bolsa_maior) V.ITEMS.bolsa_maior = { name: 'Bolsa Maior (+2 espaços)', type: 'servico', valor: 0, desc: 'Costura de alças e bolsos novos: dois espaços a mais, até doze.' };

  // ---------- horários dos estabelecimentos ----------
  Object.assign(V.HORARIOS, {
    feira: { nome: 'A feira', abre: 6, fecha: 19, quem: 'O feirante', textoFechado: 'As bancas da feira estão cobertas com lona.', despedida: 'Fechando a banca! Amanhã cedo tem pão quente.' },
    balanca: { nome: 'A Balança de Bronze', abre: 8, fecha: 19, quem: 'Dona Celes', textoFechado: 'A Balança de Bronze está fechada. A placa diz: "Fui jantar. Ladrão, aqui só tem sal."', despedida: 'Fechando, fechando! Amanhã cedo eu abro.' },
    acougue: { nome: 'O açougue', abre: 5, fecha: 16, quem: 'Tadeu', textoFechado: 'O açougue fechou. Os ganchos estão vazios e o chão, lavado.', despedida: 'Acabou a carne de hoje. Até amanhã.' },
    forja_boamek: { nome: 'A forja da guilda', abre: 7, fecha: 19, quem: 'O mestre-ferreiro', textoFechado: 'A forja da guilda apagou o fogo. O mestre-ferreiro foi à taverna.', despedida: 'Fogo apagado. Quem quer aço volta de manhã.' },
    arsenal: { nome: 'O Arsenal do Olho de Ferro', abre: 8, fecha: 18, quem: 'Hálio', textoFechado: 'O Arsenal do Olho de Ferro está fechado. Hálio foi para casa, no Bairro Baixo, jantar com a família.', despedida: 'Fechado por hoje! A pequena Nina me espera para o jantar.' },
    casa_halio: { nome: 'A casa de Hálio', abre: 17, fecha: 22, textoFechado: 'A casa de Hálio está às escuras. Ninguém atende.', quem: 'A família' },
    armazem_cais: { nome: 'O armazém do cais', abre: 6, fecha: 20, quem: 'O fiel', textoFechado: 'O armazém do cais está trancado.' },
    taverna: { nome: 'A Taverna do Martelo Frio', turnos: [[11, 24], [0, 2]], quem: 'Osmar', textoFechado: 'A taverna está fechada. Cadeiras viradas em cima das mesas.' },
    laboratorio: { nome: 'O Laboratório Central', abre: 7, fecha: 19, textoFechado: 'O Laboratório Central fechou. Só a lamparina do vigia acesa no portão.' },
    ordem_atrio: { nome: 'O átrio da Ordem', abre: 7, fecha: 21, textoFechado: 'O portão da Ordem está fechado. Dois mascarados de guarda. O átrio só abre de dia.' },
    corredor_generais: { nome: 'O corredor', turnos: [[19, 20]], desde: { missao: 'N88' }, textoAntes: 'Um Sicário mascarado guarda o corredor dos Generais. Visitante não passa.',
      textoFechado: 'Um mascarado guarda o corredor dos Generais. A escala diz: a guarda troca ao sino das vésperas.', quem: 'A guarda sai' },
    selaria: { nome: 'A Selaria', abre: 8, fecha: 18, desde: { flag: 'obra_selaria' }, quem: 'O seleiro', textoAntes: 'Ainda em obra.', textoFechado: 'A Selaria fechou por hoje.' },
    mercado_negro: { nome: 'A banca', turnos: [[20, 24], [0, 5]], quem: 'A contrabandista', textoFechado: 'A banca da contrabandista está vazia. Ela só aparece depois que escurece.' },
  });

  // ---------- rotinas: [h0, h1, sala, tx] ('casa' = fora de cena) ----------
  Object.assign(V.ROTINAS, {
    vf_feirante: [[6, 19, 'vf_praca', 19], [19, 6, 'casa']],
    vf_herbaria: [[6, 19, 'vf_praca', 26], [19, 6, 'casa']],
    vf_acougueiro: [[5, 16, 'vf_praca', 69], [16, 5, 'casa']],
    vf_celes: [[8, 19, 'vf_loja', 21], [19, 8, 'casa']],
    vf_boamek: [[7, 19, 'vf_forjas', 24], [19, 22, 'vf_taverna', 46], [22, 7, 'casa']],
    vf_halio: [[8, 18, 'vf_arsenal', 24], [18, 22, 'vf_casa_armeiro', 14], [22, 8, 'casa']],
    vf_rute: [[6, 22, 'vf_casa_armeiro', 20], [22, 6, 'casa']],
    vf_nina: [[7, 21, 'vf_casa_armeiro', 24], [21, 7, 'casa']],
    vf_gareth: [[9, 13, 'vf_arsenal', 38], [13, 9, 'casa']],
    vf_fiel: [[6, 20, 'vf_cais', 24], [20, 6, 'casa']],
    vf_escrivao_bebado: [[19, 24, 'vf_taverna', 51], [0, 2, 'vf_taverna', 51], [2, 19, 'casa']],
    guarda_corredor: [[20, 19, 'vf_ordem', 86]],
  });
  // o mestre-ferreiro bebe na taverna depois do trabalho
  if (V.ROOMS.vf_taverna) V.ROOMS.vf_taverna.entities.push({ type: 'pessoa', id: 'vf_boamek_tav', npc: 'ferreiro_boamek', tx: 46, ty: 10, rotina: 'vf_boamek', falas: 'vf_boamek_tav' });

  // ---------- obra: Selaria do Couro Novo (piloto de construção progressiva) ----------
  V.OBRAS.selaria = {
    nome: 'Selaria do Couro Novo', sala: 'vf_forjas', comeca: { passoMin: 137 }, h: 320,
    antes: 'Um terreno com escombros, marcado com estacas.',
    fechadoTexto: 'Ainda em obra. A porta é só um vão com tábuas.',
    estagios: [
      { nome: 'Escombros', horas: 3, peca: 'ruina_casa_07', trabalhadores: true, fala: 'Escombros de uma casa velha. Um homem de giz na orelha mede o terreno com passos.' },
      { nome: 'Paredes', horas: 4, peca: 'ruina_casa_06', andaime: 'andaime_plataforma_01', andaimeH: 180, trabalhadores: true, fala: 'Paredes novas sobem por dentro das velhas. Cheiro de cal e de couro.' },
      { nome: 'Telhado', horas: 4, peca: 'ruina_casa_08', andaime: 'andaime_plataforma_02', andaimeH: 180, trabalhadores: true, fala: 'O telhado está quase fechado. Um aprendiz pendura a placa: "Selaria do Couro Novo".' },
      { nome: 'Pronta', peca: 'casa_enxaimel_05', fala: 'A Selaria do Couro Novo abriu. Bolsas, cintos, alças. Uma bolsa maior cabe no bolso de quem tem ouro.' },
    ],
    ao_concluir: { toast: 'Rua das Forjas: a Selaria do Couro Novo abriu. Bolsa maior à venda.' },
  };

  // ---------- falas ----------
  const L = (...t) => t;
  const Z = (text) => ({ who: null, text });          // narração (Zero não fala)
  Object.assign(V.FALAS, {
    vf_feirante: [
      { se: { semFlag: 'mis_N61' }, linhas: L('Pão, água, fruta seca! Primeira vez na capital? Compra alguma coisa, que a praça inteira te olha diferente.'), faz: { loja: 'feira' } },
      { linhas: L('O que vai ser hoje?'), faz: { loja: 'feira' } },
    ],
    vf_herbaria: [
      { se: { missao: 'N82', estado: 'ativa' }, linhas: L('Raiz amarga para o laboratório? A Mestra Iolanda sempre compra aqui. Três raízes bastam.'), faz: { loja: 'ervas' } },
      { linhas: L('Ervas secas, raízes, cacto do sul. Para remédio, não para encantamento. Isso é com a Catedral.'), faz: { loja: 'ervas' } },
    ],
    vf_acougueiro: [
      { se: { mat: { osso: 3 }, semFlag: 'acougue_po' }, linhas: L('Ossos limpos? Três. Eu moo e te devolvo carne e pó. Pó de osso é o que o laboratório compra para os elixires.'),
        faz: [{ inicia: 'N62' }, { tiraMat: { osso: 3 } }, { da: 'carne' }, { da: 'po_osso' }, { flag: 'acougue_po' }, { obj: ['N62', 'ossos'] }, { lembra: ['tadeu', 'trocou_ossos'] }] },
      { se: { semFlag: 'acougue_po' }, linhas: L('Carne fresca e pó de osso. E se tiver ossos limpos, três que sejam, eu troco por carne e pó de graça.'), faz: [{ inicia: 'N62' }, { loja: 'acougue' }] },
      { se: { sabe: ['tadeu', 'trocou_ossos'] }, linhas: L('O garoto dos ossos! Trouxe mais? Senão, o pó está ali, no balcão.'), faz: { loja: 'acougue' } },
      { linhas: L('Carne do dia.'), faz: { loja: 'acougue' } },
    ],
    vf_mor1: [{ linhas: L('Você é do clã Fozag? Dá para ver pelo pano. Aqui na praça ninguém usa preto daquele jeito.') }],
    vf_mor2: [{ linhas: L('A fonte é de graça. O resto, nesta cidade, tem preço. Até a sombra da torre do relógio.') }],
    vf_menino_praca: [
      { se: { semFlag: 'contou_telhado' }, linhas: L('Quer saber um segredo? Os telhadeiros escondem as ferramentas no telhado mais alto do Bairro Baixo. Onde a guarda não sobe.'), faz: [{ flag: 'contou_telhado' }, { pista: ['gancho_telhado', 'Um telhadeiro guardou algo no telhado mais alto do Bairro Baixo.'] }] },
      { linhas: L('Eu vou ser Sicário. Ou açougueiro. Ainda não sei.') },
    ],
    vf_celes: [
      { se: { semFlag: 'mis_N63' }, linhas: L('Bem-vindo à Balança de Bronze. Corda, óleo, sal, lanterna. Elixir? Não tem. Olhe a prateleira e você vai entender.'), faz: [{ inicia: 'N63' }] },
      { se: { missao: 'N82', estado: 'feita' }, uma: true, linhas: L('O laboratório voltou a mandar o Elixir de Fôlego! Disseram que foi um garoto da casa Fozag que achou a fórmula. Foi você? Hm. Tem cara.'), faz: [{ lembra: ['celes', 'elixir'] }, { confianca: ['celes', 2] }, { loja: 'balanca' }] },
      { se: { sabe: ['celes', 'elixir'] }, linhas: L('Para o meu garoto do Elixir, sempre tem um frasco guardado.'), faz: { loja: 'balanca' } },
      { linhas: L('Precisa de quê?'), faz: [{ inicia: 'N64' }, { loja: 'balanca' }] },
    ],
    prateleira_elixir: [
      { se: { missao: 'N82', estado: 'feita' }, linhas: L('A prateleira está cheia de frascos verdes, com a etiqueta nova: "Elixir de Fôlego — Laboratório Central".') },
      { linhas: L('Uma prateleira vazia com marca de frascos no pó. Etiqueta: "Elixir de Fôlego".', { who: 'Dona Celes', text: 'O laboratório parou de mandar. Sem fórmula, sem frasco. A cópia se perdeu, dizem.' }), faz: { emite: ['examinar', { id: 'prateleira_elixir' }] } },
    ],
    vf_boamek: [
      { se: { item: 'katana_rubi_quebrada', ouro: 40 }, linhas: L('Aço rubro partido. Quarenta de ouro e ela volta inteira.'), faz: [{ toma: 'katana_rubi_quebrada' }, { ouro: -40 }, { da: 'katana_rubi' }, { flag: 'katana_reparada' }] },
      { se: { item: 'katana_rubi_quebrada' }, linhas: L('Aço rubro partido. Refazer custa quarenta de ouro. Volte com ele.') },
      { se: { semFlag: 'juramento_ouvido' }, linhas: L('Representante Fozag. Antes de comprar aço da guilda, ouça o Juramento da Arena.', 'Força sem disciplina é selvageria. Disciplina sem coragem é covardia. A vitória só existe se o Reino permanecer.'),
        faz: [{ flag: 'juramento_ouvido' }, { inicia: 'N65' }, { obj: ['N65', 'ouvir'] }] },
      { se: { item: 'katana_rubi', ouro: 50, semFlag: 'fio_torneio' }, linhas: L('Katana rubra. O fio está cansado. Por cinquenta, refaço o fio de torneio: dura a semana inteira e corta um pouco mais.'), faz: [{ inicia: 'N66' }, { ouro: -50 }, { evento: 'vf_fio_torneio' }, { obj: ['N66', 'fio'] }] },
      { se: { item: 'katana_rubi', semFlag: 'fio_torneio' }, linhas: L('Essa katana pede fio de torneio. Cinquenta de ouro. Volte quando tiver.'), faz: [{ inicia: 'N66' }, { loja: 'ferreiro_boamek' }] },
      { linhas: L('Aço da guilda. Reparo, venda e encomenda.'), faz: { loja: 'ferreiro_boamek' } },
    ],
    vf_boamek_tav: [{ linhas: L('Fora da forja eu não falo de aço. Sente, beba água, que você ainda é pequeno para o resto.') }],
    vf_aprendiz_forja: [{ linhas: L('O mestre diz que a melhor lâmina da rua não está à venda. Está no Arsenal, atrás do vidro. Ninguém compra. Ninguém pode.') }],
    vf_cliente_forja: [{ linhas: L('Vim afiar a faca da cozinha e saio com vergonha. Aqui só tem espada de lutador.') }],
    vf_mestre_obra: [
      { linhas: L('Vai ser uma selaria. Bolsa, cinto, alça. Os lutadores do torneio vivem rasgando as deles. Dê tempo ao tempo: casa não sobe na pressa.') },
    ],
    vf_seleiro: [{ linhas: L('Bolsa maior: costuro alças e bolsos novos, dois espaços a mais. Até doze. Mais que isso, só com carroça.'), faz: { loja: 'selaria' } }],
    vf_halio: [
      { se: { semFlag: 'mis_N67' }, linhas: L('Olho de Ferro. Tudo o que você vê aqui custa mais do que um soldado ganha num ano. Olhe as vitrines à vontade. Tocar, não.'), faz: [{ inicia: 'N67' }] },
      { se: { sabe: ['halio', 'visitou_casa'] }, linhas: L('A Nina não para de falar do "menino de preto" que foi lá em casa. Escolha alguma coisa barata, que eu faço preço de vizinho.'), faz: { loja: 'olho_de_ferro' } },
      { linhas: L('Tenho uma adaga de treino que cabe no seu bolso. O resto é para generais.'), faz: { loja: 'olho_de_ferro' } },
    ],
    vf_halio_casa: [{ linhas: L('Ué! O pequeno Fozag na minha casa? A loja fechou, garoto. Aqui só tem sopa. Quer um prato?'), faz: [{ lembra: ['halio', 'visitou_casa'] }, { confianca: ['halio', 1] }] }],
    vf_rute: [{ linhas: L('Ele trabalha o dia inteiro vendendo espada que ninguém pode comprar. Em casa, nem faca de pão ele afia.') }],
    vf_nina: [{ linhas: L('Você vai lutar no Coliseu? De verdade? Meu pai disse que lá dentro tem gente que voa.') }],
    vf_gareth: [
      { se: { semFlag: 'mis_N68' }, linhas: L('Você é o pequeno Fozag? Vou pegar leve.', 'Mentira.'), faz: [{ inicia: 'N68' }, { obj: ['N68', 'falar'] }, { flag: 'gareth_falou' }] },
      { linhas: L('A loja é do meu pai. Eu só quebro as coisas que ele vende.') },
    ],
    vf_fiel: [
      { se: { flag: 'armazem' }, linhas: L('Seu baú está ali, inteiro. Ninguém mexe no baú dos outros no meu cais.') },
      { se: { ouro: 10 }, linhas: L('Baú por temporada: dez de ouro. O que guardar aqui, pega em qualquer baú da cidade. Fechado?'), faz: [{ inicia: 'N69' }, { ouro: -10 }, { flag: 'armazem' }, { obj: ['N69', 'alugar'] }, { toast: 'Baú alugado: guarde e pegue itens no Armazém (também nas fogueiras).' }] },
      { linhas: L('Baú por temporada: dez de ouro. Sem ouro, sem baú.'), faz: { inicia: 'N69' } },
    ],
    vf_barqueiro: [
      { se: { semFlag: 'contou_pier' }, linhas: L('Semana passada caiu um caixote do laboratório na ponta do píer. Parte afundou. Parte ainda está lá embaixo, entre as estacas.'), faz: [{ flag: 'contou_pier' }, { pista: ['pier', 'Algo do laboratório caiu na ponta do píer do cais.'] }] },
      { linhas: L('O rio leva tudo. Menos o que fica preso nas estacas.') },
    ],
    vf_lavadeira: [{ linhas: L('No Bairro Baixo a gente vê os lutadores passarem para o Coliseu. Os que voltam, voltam diferentes.') }],
    vf_velho_beco: [
      { se: { semFlag: 'contou_esgoto' }, linhas: L('Um contrabandista fugiu pelo esgoto na semana do último torneio. Perdeu a bolsa perto do portão que não abre. Ninguém desce para buscar.'), faz: [{ flag: 'contou_esgoto' }, { pista: ['bolsa_esgoto', 'Uma bolsa perdida perto do portão sem fechadura, nos esgotos.'] }] },
      { linhas: L('Não desça no esgoto. Tem coisa lá embaixo que não é bicho de rio.') },
    ],
    vf_taverneiro: [{ linhas: L('Martelo Frio. Carne, pão e água para você. Histórias de graça, se ficar quieto perto do velho.'), faz: { loja: 'taverna' } }],
    vf_contador: [{ linhas: L('Senta, menino. As melhores histórias eu conto para os outros, mas você pode escutar.') }],
    vf_bebedor: [{ linhas: L('Aposto três moedas no garoto Koani. Nada contra você. É que eu gosto de ganhar.') }],
    vf_escrivao_bebado: [{ linhas: L('Hm? Não estou bêbado. Estou cansado. Escrivão da Ordem também cansa.') }],
    vf_treinador: [
      { se: { missao: 'N74', estado: 'nao_feita' }, linhas: L('Representante Fozag. Aqui é golpe visto, golpe feito. Eu mostro três vezes. Você copia no boneco, duas vezes, logo em seguida. Pronto?'),
        faz: [{ inicia: 'N74' }, { evento: 'vf_demonstra' }] },
      { se: { missao: 'N75', estado: 'nao_feita' }, linhas: L('Copiou. Quer mais? Três rodadas contra os meus Gatunos. Sem matar. Quem cai, cai.'), faz: [{ inicia: 'N75' }, { evento: 'vf_gatunos' }] },
      { linhas: L('Os Gatunos falam de você agora. Na arena, eles vão gritar seu nome.') },
    ],
    vf_gatuno1: [{ linhas: L('O treinador copia qualquer golpe que vê uma vez. Diz que um dia vai aparecer alguém que copia mais rápido.') }],
    vf_gatuno2: [{ se: { flag: 'mis_N75' }, linhas: L('Você bate como gente grande. Na quarta luta, a gente grita por você.') }, { linhas: L('Treino de Gatuno não é brincadeira de criança. Nem para você.') }],
    vf_clerigo: [
      { se: { item: 'frasco_dourado' }, linhas: L('Onde você achou isso? ... Não importa. É o mesmo dourado que eles beberam. Fica conosco, trancado. Obrigado.'), faz: [{ toma: 'frasco_dourado' }, { obj: ['N93', 'entregar'] }, { flag: 'contrabandista_sumiu' }] },
      { se: { mat: { raiz_amarga: 3 }, missao: 'N77', estado: 'ativa' }, linhas: L('Raiz amarga! Com isso o bálsamo volta. Tome dois, por sua conta.'), faz: [{ tiraMat: { raiz_amarga: 3 } }, { obj: ['N77', 'entregar'] }] },
      { se: { missao: 'N76', estado: 'nao_feita' }, linhas: L('Casa de Cura do Véu Branco. Não temos leito para curiosos, mas temos para quem precisa.', 'Esses aí? Beberam o dourado para lutar melhor. Agora não param de tremer.'), faz: [{ inicia: 'N76' }, { obj: ['N76', 'clerigo'] }] },
      { se: { missao: 'N77', estado: 'nova' }, linhas: L('Se trouxer três raízes amargas da feira, eu faço bálsamo. Está faltando.'), faz: { inicia: 'N77' } },
      { linhas: L('O Véu Branco cuida de quem cai. Do resto, cuida a Ordem.'), faz: { loja: 'cura' } },
    ],
    vf_irma_cura: [{ linhas: L('Eles pedem mais. Mais do dourado. Mesmo tremendo. É isso que dá medo.') }],
    vf_porteiro: [
      { se: { missao: 'N78', estado: 'nao_feita' }, linhas: L('A casa recebe o herdeiro. O representante dorme na estalagem. São as ordens.',
        { who: 'Blade (da janela)', text: 'Deixa, ele não vai entrar. ... Zero. Meu pai tem um gabinete na Ordem, onde ninguém usa o próprio poder. Ele guarda tudo lá. Até o que não mostra.' }), faz: [{ inicia: 'N78' }, { obj: ['N78', 'portao'] }, { pista: ['gabinete_blade', 'O General Fozag tem um gabinete na sede da Ordem.'] }] },
      { linhas: L('Ordens são ordens, garoto.') },
    ],
    vf_blade_janela: [{ se: { item: 'tira_blade' }, linhas: L({ who: 'Blade', text: 'Isso é meu. ... Era você, no desfiladeiro?' }, Z('Zero não responde.')), faz: [{ toma: 'tira_blade' }, { inicia: 'N79' }, { obj: ['N79', 'devolver'] }, { flag: 'blade_janela_visto' }] }],
    vf_dama: [{ linhas: L('Um Fozag a pé no Bairro Alto? Os Fozag andam de carruagem. Ou não andam.') }],
    vf_criado: [{ linhas: L('Na mansão Fozag, o herdeiro tem quarto com janela para o Coliseu. Dizem que ele treina até de noite.') }],
    vf_iolanda: [
      { se: { missao: 'N80', estado: 'nao_feita' }, linhas: L('Uniforme Fozag. Você é o garoto da casa? Bom. Preciso de alguém da casa para abrir o arquivo de Meriel.',
        'Fui aprendiz da Mestra Meriel Fozag. O Elixir de Fôlego é fórmula dela. A cópia da casa foi para o deserto com a equipe da Senhora Agnes. A nossa está no arquivo selado.',
        'Ache a gaveta certa. Índice, ciclo e lacre: as três coisas têm que bater. A errada solta fumaça e trava tudo.'),
        faz: [{ inicia: 'N80' }, { obj: ['N80', 'ouvir'] }, { inicia: 'N81' }] },
      { se: { missao: 'N81', estado: 'ativa' }, linhas: L('Índice por iniciais, quadro de ciclos e cor do lacre. Olhe os três antes de abrir qualquer gaveta.') },
      { se: [{ missao: 'N82', estado: 'nova', doc: 'ficha_meriel' }, { missao: 'N82', estado: 'nova', doc: 'ficha_folego_copia' }], linhas: L('É essa. A letra da Mestra.', '...Mas o verso não. Essa letra não é da Mestra Meriel.', Z('Dourado. Como a pedra das ruínas.'), 'Esqueça o verso. Reproduza a frente na bancada: pó de osso, raiz amarga e sal de pedra. Na ordem certa. Tome vinte e cinco para os ingredientes.'),
        faz: [{ inicia: 'N82' }, { ouro: 25 }, { pista: ['reagente_dourado', 'O verso da ficha fala de um "reagente dourado" e de um Lote do Sul recolhido ao General.'] }] },
      { se: { missao: 'N82', estado: 'ativa' }, linhas: L('Pó de osso no açougue, raiz amarga com a herbária da feira, sal de pedra no Brás ou na Balança. Depois a bancada.') },
      { se: { missao: 'N82', estado: 'feita' }, linhas: L('A Balança de Bronze já vende de novo. A cidade não sabe quem achou a fórmula. Melhor assim.') },
    ],
    vf_aprendiz_lab: [{ linhas: L('O arquivo de Meriel é selado por cor. Ninguém abre o vermelho. O vermelho é do General.') }],
    gaveta_errada: [{ linhas: L('A gaveta range. Fumaça amarga sai pelas frestas e o arquivo inteiro trava com um estalo.', { who: 'Mestra Iolanda', text: 'Gaveta errada! Espere a fumaça baixar e confira as três pistas.' }), faz: { fumaca: true } }],
    gaveta_certa: [
      { se: { pista: 'indice_meriel' }, linhas: L('Lacre verde, gaveta de baixo, terceira coluna, letra M. A gaveta corre sem ruído. Lá dentro, uma ficha amarelada.'), faz: [{ doc: 'ficha_meriel' }, { obj: ['N81', 'gaveta'] }] },
      { linhas: L('Pode ser essa. Pode não ser. Zero ainda não leu o índice do arquivo.') },
    ],
    bancada_po: [
      { se: { mat: { po_osso: 1 } }, linhas: L('O pó de osso cai na água quente. A água fica branca, como diz a ficha.'), faz: [{ flag: 'banc_po' }, { tira: 'banc_raiz' }] },
      { linhas: L('Falta pó de osso. O açougue da praça troca ossos por ele.') },
    ],
    bancada_raiz: [
      { se: { mat: { raiz_amarga: 1 }, flag: 'banc_po' }, linhas: L('A raiz amarga escurece a água branca. O cheiro sobe, forte.'), faz: { flag: 'banc_raiz' } },
      { se: { mat: { raiz_amarga: 1 } }, linhas: L('A raiz cai na água limpa e boia. Fumaça amarga. Tinha que vir depois do pó.'), faz: [{ fumaca: true }, { tira: ['banc_po', 'banc_raiz'] }] },
      { linhas: L('Falta raiz amarga. A herbária da feira vende.') },
    ],
    bancada_sal: [
      { se: { mat: { sal_pedra: 1 }, flag: ['banc_po', 'banc_raiz'] }, linhas: L('O sal por último. A mistura ferve três vezes e fica verde-clara.', { who: 'Mestra Iolanda', text: 'É isso. É o Elixir da Mestra. Depois de tantos anos.' }),
        faz: [{ tiraMat: { po_osso: 1, raiz_amarga: 1, sal_pedra: 1 } }, { tira: ['banc_po', 'banc_raiz'] }, { obj: ['N82', 'preparo'] }] },
      { se: { mat: { sal_pedra: 1 } }, linhas: L('O sal cai antes da hora e a mistura empedra. Fumaça. Começar de novo.'), faz: [{ fumaca: true }, { tira: ['banc_po', 'banc_raiz'] }] },
      { linhas: L('Falta sal de pedra. O Brás da feira e a Balança de Bronze vendem.') },
    ],
    vf_cleriga: [{ linhas: L('Quer acender uma vela? Pelos que não têm nome no livro. Aqui todo mundo tem direito a uma.'), faz: { inicia: 'N83' } }],
    vela_sem_nome: [
      { se: { missao: 'N83', estado: 'ativa' }, linhas: L('Zero acende a vela. A chama treme e fica.', { who: 'Noviço (sussurrando)', text: 'Tem um nome que não se diz aqui dentro. Nunca em voz alta. Nem eu sei qual é.' }), faz: { obj: ['N83', 'vela'] } },
      { linhas: L('Velas acesas por quem não tem nome no livro. Uma delas foi Zero quem acendeu.') },
    ],
    vf_novico: [{ linhas: L('Aurea-Thal é o distrito sagrado. Runas só se escrevem aqui dentro. Lá fora, é proibido.') }],
    vf_john: [
      { se: { missao: 'N84', estado: 'nova' }, linhas: L('John Vanberk. Você é o representante Fozag? Bom. Leve esta caixa de giz rúnico ao Escrivão da Ordem. Ele sabe o que fazer com ela.'), faz: [{ inicia: 'N84' }, { da: 'giz_runico' }] },
      { linhas: L('Protocolo de Tríade: em missão urbana, nunca se anda sozinho. Você anda sozinho. Cuidado.') },
    ],
    vf_criada_res: [{ linhas: L('A biblioteca é em círculos. Quem chega ao altar, chega cansado. Quem chega cansado, não rouba livro.') }],
    vf_escrivao_ordem: [
      { se: { item: 'giz_runico' }, linhas: L('O giz de John. Finalmente. Tome: o passe de mensageiro e quarenta pelo serviço.'), faz: [{ toma: 'giz_runico' }, { ouro: 40 }, { da: 'passe_mensageiro' }, { obj: ['N84', 'entregar'] }] },
      { se: { doc: 'certidao_fozag', semFlag: 'nome_livro' }, linhas: L('A certidão da casa... selada pelo General. Está em ordem.', '"Zero Fozag." Pronto, o nome está no Livro.', 'Apresentado à casa com dois anos. Curioso.', Z('Zero lê duas vezes a palavra "filiação". Não sabe por que ela pesa.')),
        faz: [{ flag: 'nome_livro' }, { obj: ['N90', 'entregar'] }] },
      { se: { flag: 'nome_livro' }, linhas: L('Zero Fozag. Está no Livro. Amanhã o Arauto chama.') },
      // testemunha: o Escrivão viu o mascarado trazer o garoto de volta do corredor (uma vez)
      { se: { sabe: ['escrivao_ordem', 'pego_corredor'], semFlag: 'nome_livro' }, uma: true, linhas: L('Trouxeram você de volta do corredor dos Generais? Hm. Não vi nada. Mas o mascarado viu.'), faz: { confianca: ['escrivao_ordem', -1] } },
      { se: { missao: 'N86', estado: 'ativa' }, linhas: L('Livro de Candidatos. Nome? Zero. Sem sobrenome?', 'Sem certidão da casa, não registro. É a regra.'), faz: { obj: ['N86', 'escrivao'] } },
      { linhas: L('Átrio público. Assunto de candidato, comigo. O resto, com quem tem máscara.') },
    ],
    vf_instrutor: [
      { se: { missao: 'N86', estado: 'ativa' }, linhas: L('Representante. A certidão está no gabinete do General, no corredor dos Generais. Não tenho a chave.', 'E lá dentro ninguém entra sem ser da Ordem. Nem ninguém usa o próprio poder. O Selo apaga tudo.'), faz: { obj: ['N86', 'instrutor'] } },
      { linhas: L('Dentro destas paredes você é só um menino. Lembre disso.') },
    ],
    vf_mascarado: [{ linhas: L(Z('O mascarado não responde. A máscara não tem boca.')) }],
    vf_guarda_corredor: [{ linhas: L(Z('O mascarado do corredor cruza a lança na frente da porta. Não diz nada.')) }],
    vf_contrabandista: [{ linhas: L('Quer o dourado? Sessenta. Não pergunte de onde vem. Não beba aqui na frente.'), faz: { loja: 'mercado_negro' } }],
    vf_encapuzado: [{ linhas: L('Daqui não se sai pelo mesmo caminho que se entra. Pelo menos não com a mesma cara.') }],
    vf_guardiao: [
      { se: { missao: 'N94', estado: 'nova' }, linhas: L('Hall da Fama do Coliseu. Os Boamek Ancestrais, os primeiros campeões. Leia os estandartes e a placa do ciclo.'), faz: { inicia: 'N94' } },
      { linhas: L('O Livro de Feitos registra quem passa por aqui. Criaturas, duelos, missões. Até os seus.') },
    ],
  });

  // ---------- conversas ambiente e rumores (levam a segredos reais) ----------
  Object.assign(V.CONVERSAS, {
    praca: [
      { linhas: [['vf_mor1', 'Dizem que o torneio deste ano tem um garoto do clã Fozag. Dez anos.'], ['vf_mor2', 'Dez? Com dez, eu carregava balde.'], ['vf_mor1', 'E o Koani tem o quê? Treze?']], repete: true },
      { se: { passoMin: 138 }, rumor: 'rumor_lab', linhas: [['vf_mor2', 'A Balança de Bronze está sem Elixir de Fôlego faz um mês.'], ['vf_mor1', 'O laboratório perdeu a fórmula. Uma fórmula de cem anos, perdida.']] },
      { linhas: [['vf_mor1', 'A fonte da praça nunca secou. Nem no ano da seca.'], ['vf_mor2', 'Porque a água vem de baixo da Ordem. Tudo aqui vem de baixo da Ordem.']], repete: true },
    ],
    forjas: [
      { linhas: [['vf_aprendiz_forja', 'O mestre aqueceu o forno três vezes hoje.'], ['vf_cliente_forja', 'Torneio. Todo mundo quer fio novo.']], repete: true },
      { rumor: 'rumor_selaria', linhas: [['vf_cliente_forja', 'Estão levantando uma selaria no fim da rua.'], ['vf_aprendiz_forja', 'Quando ficar pronta, bolsa maior para os lutadores. O mestre já encomendou cinto.']] },
    ],
    beco: [
      { rumor: 'rumor_esgoto', linhas: [['vf_velho_beco', 'Ontem a grade do esgoto estava aberta de novo.'], ['vf_lavadeira', 'Contrabandista. Eles entram por lá e saem no distrito que não existe.']] },
      { linhas: [['vf_lavadeira', 'A roupa não seca. Nunca seca no Bairro Baixo.'], ['vf_velho_beco', 'É a sombra do Bairro Alto em cima da gente.']], repete: true },
    ],
    lendas: [
      { rumor: 'lenda_cemiterio', linhas: [['vf_contador', 'Conhecem o Cemitério das Lâminas? Um campo onde as espadas dos que caíram ficam fincadas no chão.'], ['vf_contador', 'À noite, dizem, elas cantam com o vento. Quem pega uma, nunca mais dorme direito.'], ['vf_bebedor', 'Eu durmo mal sem pegar espada nenhuma.']] },
      { rumor: 'lenda_crianca', linhas: [['vf_contador', 'E a Criança das Trevas? Nasceu numa noite sem lua, longe de tudo.'], ['vf_contador', 'Ninguém sabe quem é o pai. Ninguém sabe quem é a mãe. Só sabem que, quando ela chora, as tochas apagam.'], ['vf_bebedor', 'História para assustar aprendiz.']] },
      { rumor: 'lenda_sombra', linhas: [['vf_contador', 'A última: a Sombra Sem Dono. Uma sombra que anda sozinha, sem ninguém em cima dela.'], ['vf_contador', 'Procura alguém que a aceite. Quem aceita, nunca mais fica sozinho. Nem quando quer.'], ['vf_bebedor', 'Essa eu não gosto.']] },
      { linhas: [['vf_contador', 'Mais uma rodada e eu conto de novo.'], ['vf_bebedor', 'Conta a do cemitério.']], repete: true },
    ],
    alto: [
      { linhas: [['vf_dama', 'A carruagem dos Koani passou cedo. O menino ia sozinho, olhando a janela.'], ['vf_criado', 'Dizem que ele não fala com ninguém, senhora.']], repete: true },
      { rumor: 'rumor_telhado', linhas: [['vf_criado', 'Os telhadeiros do Bairro Baixo vêm até aqui por cima das casas.'], ['vf_dama', 'E deixam coisas no telhado mais alto, como os pombos. Que gente.']] },
    ],
    negro: [
      { linhas: [['vf_encapuzado1', 'O dourado subiu de preço.'], ['vf_encapuzado2', 'Porque o lote acabou. Ninguém sabe de onde vinha o lote.']], repete: true },
    ],
  });

  // ---------- acontecimento do mundo: a caravana do norte na praça (estoque extra por algumas horas) ----------
  V.EVENTOS_MUNDO.caravana_praca = { se: { passoMin: 137 }, hora: [8, 12], dura: 7, chance: 0.6, intervaloDias: 2,
    inicio: [{ flag: 'caravana_na_praca' }, { toast: 'Uma caravana do norte chegou à Grande Praça.' }], fim: { tira: 'caravana_na_praca' } };
  V.LOJAS.feira.vende.push(vende('frutas_secas', 3, 6, { flag: 'caravana_na_praca' }), vende('raiz_amarga', 4, 6, { flag: 'caravana_na_praca' }), vende('lanterna', 26, 2, { flag: 'caravana_na_praca' }));
  V.NPCS_EXTRA.caravaneiro = { spr: 'carroceiro', filtro: 'hue-rotate(60deg) saturate(0.8)', name: 'Caravaneiro do norte', h: 92 };
  V.FALAS.vf_caravaneiro = [{ linhas: L('Três semanas de estrada. Fruta seca, raiz, óleo de lanterna. Tudo mais barato hoje: amanhã a caravana segue.'), faz: { loja: 'feira' } }];
  if (V.ROOMS.vf_praca) V.ROOMS.vf_praca.entities.push({ type: 'pessoa', id: 'vf_caravaneiro', npc: 'caravaneiro', tx: 88, ty: 10, falas: 'vf_caravaneiro', se: { flag: 'caravana_na_praca' } });
  // ecologia: criaturas de hábito noturno só saem depois do anoitecer (as de história ficam sempre)
  for (const k of ['morcego_fungo']) if (V.ENEMIES[k]) V.ENEMIES[k].noturno = true;

  // ---------- segredos de Valfendra (os rumores levam a eles) ----------
  const R = V.ROOMS;
  if (R.vf_telhados) R.vf_telhados.entities.push({ type: 'item', id: 'vf_segredo_gancho', item: 'gancho_telhadeiro', tx: 26, ty: 4, label: 'Gancho do Telhadeiro' });
  if (R.vf_esgoto) R.vf_esgoto.entities.push({ type: 'item', id: 'vf_segredo_bolsa', item: 'bolsa_moedas', tx: 93, ty: 10, label: 'Bolsa de couro molhada' });
  if (R.vf_cais) R.vf_cais.entities.push({ type: 'item', id: 'vf_segredo_pier', item: 'elixir_folego', tx: 73, ty: 10, label: 'Frasco preso entre as estacas' });

  // ---------- missões N61–N94 ----------
  const M = (id, titulo, obrig, entre, desc, objetivos, recompensa, extra) => Object.assign({ id, titulo, obrig, entre, desc, objetivos, recompensa }, extra || {});
  // objetivo; o que já foi visto ou ouvido antes de a missão começar também conta (marcos do mundo)
  const o = (id, tipo, texto, extra) => {
    const r = Object.assign({ id, tipo, texto }, extra || {});
    if (!r.se && typeof r.alvo === 'string') {
      if (tipo === 'examinar') r.se = { feito: 'visto_' + r.alvo };
      else if (tipo === 'escuta') r.se = { feito: 'escuta_' + r.alvo };
      else if (tipo === 'rumor') r.se = { rumor: r.alvo };
    }
    return r;
  };
  Object.assign(V.MISSOES, {
    N61: M('N61', 'Primeira Compra da Capital', true, [137, 138], 'Comprar qualquer coisa na feira da Grande Praça.', [o('compra', 'compra', 'Comprar na feira', { sala: 'vf_praca' })], { xp: 30 }, { auto: true, sala: 'vf_praca' }),
    N62: M('N62', 'O Açougueiro e o Osso', false, [137, 138], 'Trocar três ossos com o açougueiro por carne e pó de osso.', [o('ossos', 'entregar', 'Entregar três ossos ao açougueiro')], { xp: 20 }),
    N63: M('N63', 'Prateleira Vazia', true, [137, 138], 'Saber por que falta o Elixir de Fôlego na Balança de Bronze.', [o('celes', 'falar', 'Falar com Dona Celes', { alvo: 'vf_celes' }), o('prateleira', 'examinar', 'Examinar a prateleira vazia', { alvo: 'prateleira_elixir' })], { xp: 20 }, { auto: true, sala: 'vf_loja' }),
    N64: M('N64', 'Lanterna de Óleo', false, [137, 138], 'Comprar a lanterna da Balança de Bronze. Ajuda nos esgotos.', [o('lanterna', 'compra', 'Comprar a lanterna', { alvo: 'lanterna' })], { xp: 10 }),
    N65: M('N65', 'Juramento da Arena', false, [137, 138], 'Ouvir o Juramento da Arena do ferreiro da guilda Boamek.', [o('ouvir', 'entregar', 'Ouvir o juramento')], { xp: 20 }),
    N66: M('N66', 'Fio de Torneio', false, [137, 138], 'Refazer o fio da Katana Rubi na forja da guilda (50 de ouro).', [o('fio', 'entregar', 'Pagar o fio de torneio')], { xp: 20 }),
    N67: M('N67', 'Preço de General', false, [137, 138], 'Ver as três vitrines do Arsenal do Olho de Ferro.', [o('v1', 'examinar', 'Primeira vitrine', { alvo: 'vitrine_1' }), o('v2', 'examinar', 'Segunda vitrine', { alvo: 'vitrine_2' }), o('v3', 'examinar', 'Terceira vitrine', { alvo: 'vitrine_3' })], { xp: 20 }),
    N68: M('N68', 'O Aprendiz Explosivo', false, [137, 138], 'Falar com o filho de Roger Aron no Arsenal.', [o('falar', 'entregar', 'Falar com Gareth')], { xp: 20 }),
    N69: M('N69', 'Um Lugar para Guardar', false, [137, 138], 'Alugar um baú no armazém do cais (10 de ouro).', [o('alugar', 'entregar', 'Alugar o baú')], { xp: 10 }),
    N70: M('N70', 'Caixas sem Destino', false, [137, 138], 'Ler os rótulos das caixas do depósito do cais.', [o('c1', 'examinar', 'Primeira caixa', { alvo: 'caixa_1' }), o('c2', 'examinar', 'Segunda caixa', { alvo: 'caixa_2' }), o('c3', 'examinar', 'Terceira caixa', { alvo: 'caixa_3' })], { xp: 40 }, { auto: true, sala: 'vf_cais' }),
    N71: M('N71', 'Telhados', false, [137, 138], 'Atravessar a cidade por cima das casas.', [o('fim', 'zona', 'Chegar ao fim dos telhados', { alvo: 'fim_telhados' })], { xp: 30, flag: 'atalho_telhados' }, { auto: true, sala: 'vf_telhados' }),
    N72: M('N72', 'Histórias de Taverna', false, [140, 141], 'Ouvir as três histórias do velho contador do Martelo Frio.', [o('l1', 'rumor', 'O Cemitério das Lâminas', { alvo: 'lenda_cemiterio' }), o('l2', 'rumor', 'A Criança das Trevas', { alvo: 'lenda_crianca' }), o('l3', 'rumor', 'A Sombra Sem Dono', { alvo: 'lenda_sombra' })], { xp: 40 }, { auto: true, sala: 'vf_taverna' }),
    N73: M('N73', 'Quem Fala do Gabinete', false, [140, 141], 'Ouvir o escrivão cansado da Ordem até o fim, sem chamar atenção.', [o('ouvir', 'escuta', 'Ouvir o escrivão', { alvo: 'escuta_escrivao' })], { xp: 30 }, { auto: true, sala: 'vf_taverna', abre: { hora: [19, 2] } }),
    N74: M('N74', 'Golpe Visto, Golpe Feito', true, [140, 141], 'Ver o treinador repetir a Rasteira de Arena três vezes e copiar o golpe no boneco duas vezes, logo depois (chute).', [o('ver', 'entregar', 'Ver as três demonstrações', { n: 3 }), o('copiar', 'entregar', 'Acertar o boneco duas vezes com o chute copiado', { n: 2 })], { xp: 100, flag: 'rasteira_arena', toast: 'Técnica copiada: Rasteira de Arena (o chute derruba mais, até o fim do torneio).' }),
    N75: M('N75', 'Gatunos', false, [140, 141], 'Três rodadas contra os Gatunos Boamek.', [o('rodadas', 'entregar', 'Vencer as três rodadas', { n: 3 })], { ouro: 50 }),
    N76: M('N76', 'Os Que Tremem', false, [140, 141], 'Saber o que adoece os pacientes da Casa de Cura.', [o('clerigo', 'entregar', 'Falar com o clérigo'), o('l1', 'examinar', 'Primeiro leito', { alvo: 'leito_1' }), o('l2', 'examinar', 'Segundo leito', { alvo: 'leito_2' })], { xp: 50 }),
    N77: M('N77', 'Ervas para o Véu Branco', false, [140, 141], 'Levar três raízes amargas aos clérigos.', [o('entregar', 'entregar', 'Entregar três raízes amargas')], [{ da: ['balsamo', 2] }]),
    N78: M('N78', 'Portão da Casa', true, [142, 143], 'Tentar entrar na mansão Fozag da capital.', [o('portao', 'entregar', 'Falar com o porteiro')], { xp: 40 }),
    N79: M('N79', 'Devolver a Tira', false, [142, 143], 'Devolver a tira de couro a Blade, no portão.', [o('devolver', 'entregar', 'Devolver a tira')], { xp: 40 }, { abre: { item: 'tira_blade' } }),
    N80: M('N80', 'A Boticária (Missão II, 1/3)', true, [142, 143], 'Ouvir o pedido de Mestra Iolanda no Laboratório Central.', [o('ouvir', 'entregar', 'Ouvir Mestra Iolanda')], { xp: 20 }),
    N81: M('N81', 'Índice de Meriel (Missão II, 2/3)', true, [142, 143], 'Achar a gaveta certa no arquivo selado: índice por iniciais, ciclo e cor do lacre.',
      [o('gaveta', 'entregar', 'Abrir a gaveta certa e pegar a ficha', { se: { doc: 'ficha_folego_copia' }, pistas: ['indice_meriel', 'ciclo_meriel', 'lacre_meriel'] })], { xp: 80 }),
    N82: M('N82', 'Três Bases (Missão II, 3/3)', true, [142, 143], 'Reproduzir a fórmula de Meriel na bancada: pó de osso, raiz amarga e sal de pedra, na ordem certa.', [o('preparo', 'entregar', 'Preparar o Elixir de Fôlego')],
      [{ da: ['elixir_folego', 2] }, { xp: 150 }, { toast: 'A Balança de Bronze e a Casa de Cura voltam a ter o Elixir de Fôlego.' }]),
    N83: M('N83', 'Vela pelos Sem-Nome', false, [142, 143], 'Acender uma vela na Catedral de Vanberk.', [o('vela', 'entregar', 'Acender a vela')], { xp: 30, flag: 'bencao_vela', toast: 'Bênção: um pouco menos de dano recebido até o fim do torneio.' }),
    N84: M('N84', 'O Recado de John', false, [142, 143], 'Levar a caixa de giz rúnico de John Vanberk ao Escrivão da Ordem.', [o('entregar', 'entregar', 'Entregar o giz ao Escrivão da Ordem')], { xp: 20 }),
    N85: M('N85', 'Biblioteca Circular', false, [142, 143], 'Subir os círculos da biblioteca até o altar.', [o('altar', 'zona', 'Chegar ao altar', { alvo: 'altar_biblioteca' })], { xp: 40 }, { auto: true, sala: 'vf_residencia' }),
    N86: M('N86', 'Nome no Livro (Missão I, 1/5)', true, [145, 146], 'Saber o que falta para entrar na arena: falar com o Arauto, com o Escrivão da Ordem e com o instrutor Fozag.',
      [o('arauto', 'falar', 'Falar com o Arauto', { alvo: 'vl_arauto' }), o('escrivao', 'entregar', 'Falar com o Escrivão da Ordem'), o('instrutor', 'entregar', 'Falar com o instrutor Fozag', { se: { flag: 'mis_N73' } })], { xp: 40 }),
    N87: M('N87', 'Dentro destas Paredes (Missão I, 2/5)', true, [145, 146], 'Estudar o átrio e a Sala dos Sicários.',
      [o('mapas', 'examinar', 'Mapas táticos', { alvo: 'ordem_mapas' }), o('quadro', 'examinar', 'Quadro de missões', { alvo: 'ordem_quadro' }), o('emblema', 'examinar', 'Emblema dos clãs', { alvo: 'ordem_emblema' }), o('escala', 'examinar', 'Escala da guarda', { alvo: 'ordem_escala' })],
      { xp: 80 }, { auto: true, sala: 'vf_ordem', abre: { missao: 'N86' } }),
    N88: M('N88', 'Conversas de Máscara (Missão I, 3/5)', true, [145, 146], 'Ouvir dois guardas mascarados em dois pontos, escondido nas sombras.',
      [o('e1', 'escuta', 'Primeira conversa', { alvo: 'escuta_mascaras1' }), o('e2', 'escuta', 'Segunda conversa', { alvo: 'escuta_mascaras2' })], { xp: 80 }, { auto: true, sala: 'vf_ordem', abre: { missao: 'N87' } }),
    N89: M('N89', 'Ao Sino das Vésperas (Missão I, 4/5)', true, [145, 146], 'Entrar no gabinete do General no minuto sem guarda (19h) ou por baixo (esgotos) ou por cima (telhados) e sair com a certidão.',
      [o('certidao', 'doc', 'Pegar a certidão da casa', { alvo: 'certidao_fozag' })], { xp: 200 }, { auto: true, abre: { missao: 'N88' } }),
    N90: M('N90', 'Certidão de Casa (Missão I, 5/5)', true, [145, 146], 'Entregar a certidão ao Escrivão da Ordem.', [o('entregar', 'entregar', 'Entregar a certidão')], { xp: 100 }, { auto: true, abre: { missao: 'N89' } }),
    N91: M('N91', 'Por Baixo da Ordem', false, [145, 146], 'Achar o alçapão sob o arquivo da Ordem, nos esgotos.', [o('alcapao', 'examinar', 'Achar o alçapão', { alvo: 'pv_alcapao_esgoto' })], { xp: 30 }, { auto: true, sala: 'vf_esgoto' }),
    N92: M('N92', 'O Que Mora no Escoamento', false, [145, 146], 'Limpar a galeria principal dos esgotos.', [o('caca', 'matou', 'Derrotar quatro criaturas nos esgotos', { n: 4, sala: 'vf_esgoto' })], { ouro: 50 }, { auto: true, sala: 'vf_esgoto' }),
    N93: M('N93', 'Frasco Dourado', false, [145, 146], 'Obter o frasco dourado da contrabandista e levá-lo à Casa de Cura.', [o('entregar', 'entregar', 'Entregar o frasco ao clérigo')], { xp: 120 }, { auto: true, sala: 'vf_mercado' }),
    N94: M('N94', 'Placa em Branco', false, [145, 146], 'Percorrer o Hall da Fama: estandartes dos Boamek Ancestrais e a placa do ciclo.',
      [o('e1', 'examinar', 'Primeiro estandarte', { alvo: 'estandarte_1' }), o('e2', 'examinar', 'Segundo estandarte', { alvo: 'estandarte_2' }), o('placa', 'examinar', 'A placa sem nome', { alvo: 'placa_branca' })], { xp: 30, toast: 'O Livro de Feitos do Hall agora registra os seus feitos.' }),
  });

  // ---------- eventos ----------
  const EV = V.EVENTS;
  // fio de torneio: durabilidade cheia; +5% de dano com a Katana Rubi até o fim do torneio
  EV.vf_fio_torneio = function (G) {
    const S = G.S, k = S.inv.find((i) => i.id === 'katana_rubi'); if (k) k.dur = V.WEAPONS.katana_rubi.dur;
    S.flags.fio_torneio = true; G.toast('Katana Rubi: fio de torneio (+5% de dano até o fim do torneio).');
  };
  // treinador: três demonstrações seguidas; depois, 5 s para copiar no boneco (chute)
  EV.vf_demonstra = function (G) {
    const b = G.ents.find((e) => e.id === 'boneco_treino'), t = G.ents.find((e) => e.id === 'vf_treinador');
    if (!b) return;
    b.demo = { n: 0, t: 0.8, janela: 0, acertos: 0, mestre: t };
  };
  // Gatunos: três rodadas, um de cada vez
  EV.vf_gatunos = function (G) {
    const m = G.S.missoes && G.S.missoes.N75; if (!m || m.estado !== 'ativa') return;
    const r = (m.prog.rodadas || 0) + 1;
    if (G.ents.some((e) => e.type === 'enemy' && /^gatuno_r/.test(e.id) && !e.dead)) return;
    const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
    const e = new V.Enemy({ id: 'gatuno_r' + r, kind: 'gatuno_boamek', tx: Math.min(G.room.w - 3, px + 9), ty: 10, onKill: 'vf_gatuno_caiu', noGold: true }, G); e.go('chase'); G.ents.push(e);
    G.card('RODADA ' + r, 'Gatunos Boamek');
  };
  EV.vf_gatuno_caiu = function (G) {
    V.missoes.avanca(G, 'N75', 'rodadas', 1);
    const m = G.S.missoes.N75;
    if (m && m.estado === 'ativa') G.say([{ who: 'Treinador Boamek', text: 'Caiu. Próximo!' }], () => EV.vf_gatunos(G));
    else G.say([{ who: 'Treinador Boamek', text: 'Três. Os Gatunos vão lembrar do seu nome.' }]);
  };

  // boneco de treino: a demonstração e a janela de cópia
  const instalaBoneco = function () {
  const K = V.KINDS;
  if (K && K.boneco && !K.boneco._demo) {
    K.boneco._demo = true;
    const up = K.boneco.update, hit = K.boneco.hit;
    K.boneco.update = function (dt, G) {
      up.call(this, dt, G);
      const d = this.demo; if (!d || G.frozen()) return;
      if (d.janela > 0) {
        d.janela -= dt;
        if (d.janela <= 0) { this.demo = null; V.vida.fala(G, d.mestre || this, 'Lento. De novo: olhe outra vez.', 2.5); V.acao(G, { zeraObj: ['N74', 'ver'] }); V.acao(G, { zeraObj: ['N74', 'copiar'] }); EV.vf_demonstra(G); }
        return;
      }
      d.t -= dt;
      if (d.t <= 0 && d.n < 3) {
        d.n++; d.t = 1.7; this.tremor = 0.45; if (V.audio) V.audio.play('hit');
        if (d.mestre) { d.mestre.face = this.x > d.mestre.x ? 1 : -1; V.vida.fala(G, d.mestre, ['Rasteira! Baixo e rápido.', 'Rasteira. Olhe o pé, não a mão.', 'Rasteira. Agora você.'][d.n - 1], 1.6); }
        V.missoes.avanca(G, 'N74', 'ver', 1);
        if (d.n === 3) { d.janela = 5; G.S.mimetismo = { id: 'rasteira_arena', nome: 'Rasteira de Arena' }; G.toast('Golpe guardado: Rasteira de Arena. Chute o boneco duas vezes, já!'); }
      }
    };
    K.boneco.hit = function (G, hb) {
      hit.call(this, G, hb);
      const d = this.demo; if (!d || !(d.janela > 0)) return;
      if (hb && hb.atk && hb.atk.kind === 'kick') {
        d.acertos++; V.missoes.avanca(G, 'N74', 'copiar', 1);
        if (d.acertos >= 2) { this.demo = null; if (d.mestre) V.vida.fala(G, d.mestre, 'Golpe visto, golpe feito.', 2.5); }
      }
    };
  }
  };

  // lendas sobre Kael (etapa 142 -> 143) só depois da Missão II; o Arauto (146) só com o nome no Livro
  const TK = V.TALK;
  for (const k of ['vl_lenda1', 'vl_lenda2']) {
    const orig = TK[k]; if (!orig) continue;
    TK[k] = function (G, ent) {
      const f = G.S.flags;
      if (f.blade_valf && !f.mis_N82) {
        const who = k === 'vl_lenda1' ? 'Oram' : 'Ivo';
        G.say([{ who, text: 'Kael Koani? Hoje a cidade só fala do Laboratório Central, no Bairro Alto. A Mestra Iolanda procura alguém da casa Fozag. Vá lá primeiro. Depois eu conto.' }]);
        if (V.estado) V.estado.emite(G, 'falar', { id: k });
        if (V.missoes.estado(G.S, 'N80') === 'nova') V.missoes.inicia(G, 'N80');
        return;
      }
      return orig(G, ent);
    };
    TK[k].original = orig;               // a etapa que a fala original avança (auditoria do roteiro)
  }
  const arauto = TK.vl_arauto;
  if (arauto) TK.vl_arauto = function (G, ent) {
    const f = G.S.flags;
    if (V.estado) V.estado.emite(G, 'falar', { id: 'vl_arauto' });
    if (f.kael_silencio && !f.nome_livro && !f.c15_fim) {
      if (V.missoes.estado(G.S, 'N86') === 'nova') V.missoes.inicia(G, 'N86');
      V.missoes.ouve(G, 'falar', 'vl_arauto');
      G.say([{ who: 'Arauto', text: 'Amanhã só entra na arena quem tiver o nome no Livro de Candidatos da Ordem. O Livro fica com o Escrivão, no átrio da Ordem, no Bairro Alto.' },
        { who: 'Arauto', text: 'Representante Fozag... o seu nome não está lá. Resolva isso antes de dormir.' }]);
      return;
    }
    return arauto(G, ent);
  };
  if (arauto) TK.vl_arauto.original = arauto;

  // técnicas e bênçãos que duram até o fim do torneio
  const instalaBonus = function () {
    instalaBoneco();
    const G = V.game; if (!G || G._vfBonus) return; G._vfBonus = true;
    const dm = G.dmgMul;
    G.dmgMul = function () {
      const S = G.S, w = G.weapon && G.weapon(); let k = dm.apply(G, arguments);
      if (S.flags.fio_torneio && !S.flags.c16_fim && w && w.id === 'katana_rubi') k *= 1.05;
      return k;
    };
    const sd = G.scaleDamage;
    G.scaleDamage = function (base) { let d = sd.call(G, base); if (G.S.flags.bencao_vela && !G.S.flags.c16_fim) d = Math.max(1, Math.round(d * 0.95)); return d; };
    const ad = G.attackDef;
    G.attackDef = function (kind, P) {
      const out = ad.call(G, kind, P);
      if (kind === 'kick' && G.S.flags.rasteira_arena && !G.S.flags.c16_fim) { out.dmg = Math.round(out.dmg * 1.4); out.stun = (out.stun || 0.3) + 0.15; out.push = (out.push || 200) * 1.2; }
      return out;
    };
  };
  V.instalaValfendra = instalaBonus;
})(window.V);
