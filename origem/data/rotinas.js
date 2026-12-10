window.V = window.V || {};
// Rotinas de habitantes e soldados (src/rotinas.js, Operação 11/11, Superprompt 10 §5 e §6).
//
// Figurantes: gente sem papel na história que dá vida às salas — andam pelo chão da sala, entram e saem
// pelas portas de verdade (prédios e casas com passagem), trabalham nos pontos de trabalho que a sala já
// tem (bancada, balcão, obra, poço, fogueira), conversam entre si, descansam, voltam para casa à noite.
// Soldados e guardas fazem ronda e guardam portas. Ninguém aqui tem [E]: não roubam a fala da história.
//
// Elenco: se a Equipe 3 registrar V.ELENCO (data/elenco_npcs.js), o figurante usa o primeiro id do elenco
// que casar com 'elenco' (expressão) da ocupação; senão usa a ilustração do jogo em 'spr' (+ 'filtro').
//
// horario: [h0, h1, atividade]; atividades: 'trabalho', 'rua' (andar, visitar, conversar), 'descanso',
// 'casa' (dentro de uma construção), 'ronda', 'guarda'. A primeira faixa que contém a hora vale.
V.FIGURANTES = {
  ocupacoes: {
    lavrador:   { nome: 'Lavrador', spr: 'fazendeiro', filtro: 'hue-rotate(25deg) brightness(0.88)', elenco: /fazendeiro|ajudante|lavrador/i, h: 98,
      horario: [[5, 11, 'trabalho'], [11, 13, 'casa'], [13, 18, 'trabalho'], [18, 21, 'rua'], [21, 5, 'casa']], trabalha: ['obra', 'bancada', 'water', 'campo'], fala: 'lavrador' },
    carregador: { nome: 'Carregador', spr: 'carroceiro', filtro: 'hue-rotate(-30deg) saturate(0.8) brightness(0.9)', elenco: /carriola|carregador|carroceiro/i, h: 90,
      horario: [[6, 12, 'trabalho'], [12, 14, 'rua'], [14, 19, 'trabalho'], [19, 22, 'descanso'], [22, 6, 'casa']], trabalha: ['balcao', 'bancada', 'campo'], fala: 'carregador' },
    aguadeira:  { nome: 'Aguadeira', spr: 'mulher_jarra', filtro: 'hue-rotate(40deg) saturate(0.75) brightness(0.9)', elenco: /mulher|alde/i, h: 96,
      horario: [[5, 9, 'trabalho'], [9, 12, 'rua'], [12, 14, 'casa'], [14, 18, 'trabalho'], [18, 20, 'rua'], [20, 5, 'casa']], trabalha: ['water', 'cooking', 'fogueira', 'balcao'], fala: 'aguadeira' },
    artesao:    { nome: 'Artesão', spr: 'ferramenteiro', filtro: 'sepia(0.35) brightness(0.85)', elenco: /senhor|artes|ferramenteiro/i, h: 100,
      horario: [[7, 12, 'trabalho'], [12, 13, 'casa'], [13, 18, 'trabalho'], [18, 21, 'descanso'], [21, 7, 'casa']], trabalha: ['bancada', 'obra', 'balcao'], fala: 'artesao' },
    velho:      { nome: 'Velho', spr: 'herbalista', filtro: 'hue-rotate(-15deg) brightness(0.92)', elenco: /velho|anci/i, h: 96,
      horario: [[7, 11, 'rua'], [11, 15, 'descanso'], [15, 18, 'rua'], [18, 7, 'casa']], trabalha: ['fogueira', 'water'], fala: 'velho' },
    mercadora:  { nome: 'Mercadora', spr: 'mulher_jarra', filtro: 'hue-rotate(-50deg) saturate(1.1) brightness(0.9)', elenco: /mercador|po[cç]/i, h: 96,
      horario: [[7, 19, 'trabalho'], [19, 21, 'rua'], [21, 7, 'casa']], trabalha: ['balcao', 'campo'], fala: 'mercadora' },
    crianca:    { nome: 'Criança', spr: 'menino', filtro: 'hue-rotate(30deg) brightness(0.9)', elenco: /garot|crian|jovem/i, h: 84,
      horario: [[8, 12, 'rua'], [12, 14, 'casa'], [14, 18, 'rua'], [18, 8, 'casa']], trabalha: [], fala: 'crianca' },
    soldado:    { nome: 'Soldado', spr: 'recruta', elenco: /soldado|lan[cç]a|recruta/i, h: 98, soldado: true, hp: 100, dano: 9,
      horario: [[6, 14, 'ronda'], [14, 16, 'descanso'], [16, 22, 'ronda'], [22, 6, 'guarda']], fala: 'soldado' },
    guarda:     { nome: 'Guarda', spr: 'escudeiro', elenco: /escudeiro|guarda|capit/i, h: 100, soldado: true, hp: 130, dano: 11,
      horario: [[0, 24, 'guarda']], fala: 'soldado' },
  },

  // quem vive em cada sala (as salas sem esta lista ficam como estão). 'se': condição (V.cond) para existir.
  // 'ronda': [tx0, tx1] do soldado; 'posto': tx do guarda (sem ele, a porta mais perto da entrada).
  salas: {
    aldeia:         { gente: [{ o: 'lavrador' }, { o: 'aguadeira' }, { o: 'crianca' }, { o: 'artesao' }, { o: 'soldado', ronda: [8, 66] }] },
    posto_leste:    { gente: [{ o: 'soldado', ronda: [6, 46] }, { o: 'guarda' }, { o: 'carregador' }] },
    est_b:          { gente: [{ o: 'carregador' }, { o: 'lavrador' }, { o: 'soldado', ronda: [10, 86] }] },
    est_c:          { gente: [{ o: 'aguadeira' }, { o: 'velho' }, { o: 'crianca' }] },
    val_a:          { gente: [{ o: 'mercadora' }, { o: 'artesao' }, { o: 'guarda' }, { o: 'soldado', ronda: [12, 88] }, { o: 'crianca' }] },
    val_c:          { gente: [{ o: 'aguadeira' }, { o: 'velho' }, { o: 'carregador' }] },
    vf_praca:       { gente: [{ o: 'mercadora' }, { o: 'carregador' }, { o: 'guarda' }, { o: 'soldado', ronda: [8, 88] }] },
    vf_baixo:       { gente: [{ o: 'aguadeira' }, { o: 'artesao' }, { o: 'crianca' }, { o: 'velho' }] },
    vf_alto:        { gente: [{ o: 'mercadora' }, { o: 'guarda' }, { o: 'soldado', ronda: [10, 110] }] },
    vf_forjas:      { gente: [{ o: 'artesao' }, { o: 'carregador' }] },
    tp_acampamento: { gente: [{ o: 'carregador' }, { o: 'soldado', ronda: [8, 52] }] },
    ef_fazenda:     { gente: [{ o: 'lavrador' }, { o: 'lavrador' }, { o: 'crianca' }, { o: 'soldado', ronda: [8, 60] }] },
    ef_estalagem:   { gente: [{ o: 'carregador' }, { o: 'aguadeira' }] },
  },

  // falas curtas, ditas em balões (sem caixa de diálogo). Tom: gente cansada num deserto que caça.
  falas: {
    lavrador:   ['A terra devolve pouco e cobra tudo.', 'Mais um dia sem chuva.', 'Se o poço secar, a gente vai junto.', 'Achei ossos no sulco de novo.'],
    carregador: ['Essa carga pesa mais que a paga.', 'A estrada anda cheia de olhos.', 'Três caixas e nenhuma volta.', 'Ninguém conta o que tem dentro.'],
    aguadeira:  ['Água turva. Ferve antes.', 'O balde volta mais leve a cada dia.', 'Não deixe a criança perto do poço.', 'Ouvi arranhar debaixo da casa.'],
    artesao:    ['Madeira seca racha. Gente também.', 'Uma dobradiça a mais e a porta aguenta.', 'O ferro está caro.', 'Faço trancas. Vendem bem ultimamente.'],
    velho:      ['No meu tempo, a areia não tinha fome.', 'Escute o silêncio. É quando vêm.', 'Já enterrei gente demais.', 'Os cães pararam de latir.'],
    mercadora:  ['Preço justo para quem paga.', 'Sal, corda, óleo de lamparina.', 'Fiado só para quem eu enterro.', 'O que você olha, você compra.'],
    crianca:    ['Eu vi uma sombra com dentes!', 'Minha mãe diz para não correr no escuro.', 'Aposto que chego no poço primeiro.', 'Por que os soldados não dormem?'],
    soldado:    ['Olhos abertos.', 'Ronda feita. Nada. Ainda.', 'Ninguém passa sem nome.', 'Mantenham as tochas acesas.'],
  },
  // pares que se cruzam e trocam duas ou três falas (a primeira é de quem puxa a conversa)
  encontros: [
    ['Viu o que levaram ontem?', 'Vi o sangue. Basta.'],
    ['A caravana atrasou de novo.', 'Ou não vem mais.'],
    ['Dormiu?', 'Com aqueles arranhões no telhado? Não.'],
    ['Tem pão hoje?', 'Tem casca. Pão é para quem paga.', 'Então casca.'],
    ['Ouvi gritos perto das dunas.', 'Não fale alto. Eles ouvem.'],
    ['Seu filho voltou?', 'Voltou. Calado. Não fala mais.'],
    ['Os soldados dobraram a ronda.', 'Dobraram o medo, isso sim.'],
    ['Feche bem a porta hoje.', 'Fecho todo dia. Não adianta.'],
    ['Que cheiro é esse?', 'O vento traz o que o deserto mata.'],
    ['Vai à feira?', 'Se a feira ainda existir amanhã.'],
  ],
  encontrosSoldado: [
    ['Algo na linha das dunas?', 'Rastros. Grandes. Indo para o leste.'],
    ['Troca de guarda ao pôr do sol.', 'Se o sol deixar.'],
    ['Lança afiada?', 'Afiada. A coragem é que cega.'],
  ],
  medo:     ['Uma criatura!', 'Corram!', 'Para dentro, agora!', 'Não olhe para trás!', 'Ela está vindo!'],
  alerta:   ['O quê?!', 'Para as casas!', 'Chamem os soldados!', 'Fechem as portas!'],
  golpe:    ['Socorro!', 'Ahh! Larga!', 'Me ajudem!'],
  combate:  ['Às armas!', 'Comigo! Segurem a linha!', 'Afastem-se, eu cuido dela!', 'Pela muralha!'],
  ferido:   ['Estou ferido... recuando!', 'Não aguento mais um golpe!'],
  alivio:   ['Foi embora?', 'Acabou... por hoje.', 'Alguém se feriu?', 'Voltem ao trabalho. Devagar.'],
};

// Mais gente (pedido do autor, 13/11): as variantes de cor (src/variantes.js) dão a cada figurante pele, cabelo e
// roupa próprios; com isso dá para pôr mais moradores sem parecer clone. Ocupações novas com o elenco que
// sobrava (viajante, mascate, curandeira) e mais salas com vida: cidades, estalagens, acampamentos e a Fortaleza.
(function (F) {
  const O = F.ocupacoes;
  O.viajante = { nome: 'Viajante', spr: 'jovem_aldeao', elenco: /jovem_aldeao|senhor_aldeia/i, h: 98,
    horario: [[6, 12, 'rua'], [12, 14, 'descanso'], [14, 20, 'rua'], [20, 6, 'casa']], trabalha: ['fogueira', 'water'], fala: 'viajante' };
  O.mascate = { nome: 'Mascate', spr: 'mercador_armas', elenco: /mercador_armas|carriola/i, h: 98,
    horario: [[7, 19, 'trabalho'], [19, 22, 'rua'], [22, 7, 'casa']], trabalha: ['balcao', 'bancada', 'campo'], fala: 'mascate' };
  O.curandeira = { nome: 'Curandeira', spr: 'mercadora_pocoes', elenco: /mercadora_pocoes|mulher_aldea/i, h: 94,
    horario: [[6, 11, 'trabalho'], [11, 13, 'rua'], [13, 18, 'trabalho'], [18, 6, 'casa']], trabalha: ['cooking', 'water', 'fogueira', 'balcao'], fala: 'curandeira' };
  const add = (sala, ...os) => { const s = (F.salas[sala] = F.salas[sala] || { gente: [] }); for (const o of os) s.gente.push(typeof o === 'string' ? { o } : o); };
  // salas que já tinham gente: mais moradores
  add('aldeia', 'velho', 'aguadeira', 'carregador');
  add('val_a', 'viajante', 'mascate', 'aguadeira', 'velho');
  add('vf_praca', 'viajante', 'mascate', 'curandeira', 'crianca', 'aguadeira');
  add('vf_baixo', 'carregador', 'mascate', 'crianca');
  add('vf_alto', 'viajante', 'curandeira', 'velho');
  add('vf_forjas', 'artesao', 'mascate', 'viajante');
  add('est_b', 'viajante', 'mascate');
  add('est_c', 'viajante', 'mascate', 'carregador', { o: 'soldado', ronda: [10, 90] });
  add('val_c', 'viajante', 'crianca');
  add('ef_estalagem', 'viajante', 'mascate');
  add('tp_acampamento', 'viajante', 'curandeira');
  add('posto_leste', 'viajante');
  // salas novas
  add('est_d', 'viajante', 'mascate', 'carregador', 'guarda', { o: 'soldado', ronda: [8, 80] });
  add('val_d', 'viajante', 'velho', 'crianca', 'mascate');
  add('val_e', 'viajante', 'carregador', 'aguadeira');
  add('col_a', 'viajante', 'mascate', 'crianca', 'guarda', 'velho');
  add('vf_cais', 'carregador', 'carregador', 'mascate', 'artesao');
  add('vf_taverna', 'viajante', 'carregador', 'velho', 'aguadeira');
  add('vf_mercado', 'mascate', 'viajante', 'curandeira');
  add('vf_hall', 'viajante', 'crianca', 'velho');
  add('vf_treino', 'viajante', { o: 'soldado', ronda: [8, 62] });
  add('fort_a', 'carregador', 'artesao', 'aguadeira', { o: 'soldado', ronda: [10, 86] }, 'guarda');
  add('desf_b', 'viajante', 'carregador', { o: 'soldado', ronda: [8, 60] });
  add('desf_d', 'carregador', 'curandeira', 'viajante', { o: 'soldado', ronda: [10, 80] });
  add('prov_d', 'viajante', 'mascate', 'velho');
  add('ef_taverna', 'viajante', 'carregador', 'aguadeira');
  add('c1_sucata', 'carregador', 'velho');
  F.falas.viajante = ['A estrada é longa e não perdoa pé mole.', 'Vim do sul. Lá está pior.', 'Dormi com a faca na mão de novo.', 'Alguém sabe onde a água é limpa?'];
  F.falas.mascate = ['Tudo tem preço. Até o silêncio.', 'Corda, sal e lâmina. O resto é luxo.', 'Paguei pedágio duas vezes no mesmo dia.', 'Não fio para quem caça. Caçador morre.'];
  F.falas.curandeira = ['Ferve o pano antes de enrolar a ferida.', 'Erva amarga cura mais que reza.', 'Mordida de fera? Venha antes de inchar.', 'Já costurei gente pior que você.'];
})(V.FIGURANTES);
