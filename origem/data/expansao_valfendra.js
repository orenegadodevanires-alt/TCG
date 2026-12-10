window.V = window.V || {};
// Expansão de Valfendra (cenários 47 a 63 de docs/CANONE_EXPANSAO.md §7.2 e missões N61 a N94, §8.6).
//
// A cidade cresce a partir das salas que já existiam (val_a, val_c, val_d): praça e feira, loja de
// utilidades, rua das forjas com o ferreiro da guilda e o arsenal do Olho de Ferro, cais e armazém,
// bairro baixo (residências, taverna, casa de cura, telhados, grade do esgoto), bairro alto (portão da
// mansão Fozag, Laboratório Central, sede da Ordem), distrito sagrado (catedral e residência do
// Grão-Liturgista), esgotos, distrito escondido e Hall da Fama.
//
// Tudo o que só existe por decisão de produção (nomes de lojistas, prédios, ruas) está marcado com
// [produção] no comentário, como manda a regra 10 do cânone. As duas missões obrigatórias:
//   II (N80–N82, Laboratório Central): entre as etapas 141 e 142 do roteiro. As lendas sobre Kael
//      (etapa 142 -> 143) só contam depois do Elixir de Fôlego reproduzido.
//   I  (N86–N90, Sede da Ordem): entre 144 e 145. Sem o nome no Livro de Candidatos, salvar na
//      Última Noite não fecha a etapa 145 e o Arauto não chama para a arena (146).
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;

  // ---------- construtores ----------
  // rua ao ar livre e interior: o mesmo corredor de 12 linhas das salas de Valfendra
  const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const saida = (tx, to, spawn, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn }, extra || {});
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, npc, tx, extra) => Object.assign({ type: 'pessoa', id, npc, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const sala = (id, nome, cen, w, tema, tiles, extra) => Object.assign({ id, name: nome, scenario: cen, w, h: 12, grid: mk(w), theme: tema, tileset: 'stone', tiles,
    wind: tema === 'interior' ? 0 : 0.05, dark: tema === 'interior' ? 0.12 : 0, cenarioClima: 15, spawns: {}, entities: [] }, extra || {});

  // ---------- portas novas nas salas antigas ----------
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns); r.entities.push(...ents); };
  add('val_a', { de_praca: { tx: 11, ty: 10, face: 1 }, de_forjas: { tx: 66, ty: 10, face: -1 }, de_cais: { tx: 77, ty: 10, face: -1 } }, [
    porta('pv_praca', 11, 'vf_praca', 'de_val', 'Grande Praça Central', { fachada: 'muralha_portao_02', alt: 200 }),
    porta('pv_forjas', 66, 'vf_forjas', 'de_val', 'Rua das Forjas', { fachada: 'muralha_portao_01', alt: 190 }),
    porta('pv_cais', 77, 'vf_cais', 'de_val', 'Descida ao Cais', { fachada: 'muralha_portao_03', alt: 190 }),
  ]);
  add('val_c', { de_treino: { tx: 64, ty: 10, face: -1 } }, [
    porta('pv_treino', 64, 'vf_treino', 'de_val', 'Campo dos Gatunos', { fachada: 'palicada_portao_01', alt: 200, se: { flag: 'eliminatoria_ok' }, texto: 'O campo de treino é só para quem passou na eliminatória.' }),
  ]);
  add('val_d', { de_hall: { tx: 30, ty: 10, face: 1 } }, [
    porta('pv_hall', 30, 'vf_hall', 'de_val', 'Hall da Fama', { fachada: 'fachada_portal_04', alt: 300 }),
  ]);

  // ---------- 47. Grande Praça Central (feira e açougue) ----------
  const praca = R.vf_praca = sala('vf_praca', 'Grande Praça Central', 47, 96, 'dusk', 'cidade_praca', { bg: 'valfendra_dia', audio: 'valfendra' });
  praca.spawns = { de_val: { tx: 3, ty: 10, face: 1 }, de_loja: { tx: 34, ty: 10, face: 1 }, de_baixo: { tx: 92, ty: 10, face: -1 } };
  praca.entities.push(
    movel('tenda_banca_02', 16, { h: 200 }), movel('tenda_banca_03', 24, { h: 205 }), movel('torre_relogio_02', 50, { h: 400, alpha: 0.96 }),
    movel('loja_acougue_01', 66, { h: 330 }), movel('tenda_banca_carnes_01', 72, { h: 150 }), movel('tenda_banca_04', 84, { h: 180 }),
    saida(0, 'val_a', 'de_praca'),
    { type: 'sign', tx: 6, ty: 10, text: 'Grande Praça Central. Mercado Livre: comida, materiais, ferramentas. Preços da guilda pregados na coluna.' },
    pessoa('vf_feirante', 'feirante', 19, { loja: 'feira', horario: 'feira', rotina: 'vf_feirante', falas: 'vf_feirante', face: 1 }),
    pessoa('vf_herbaria', 'herbaria', 26, { loja: 'ervas', horario: 'feira', rotina: 'vf_herbaria', falas: 'vf_herbaria' }),
    porta('pv_loja', 34, 'vf_loja', 'de_praca', 'Balança de Bronze', { fachada: 'loja_utilidades_01', alt: 300, horario: 'balanca' }),
    { type: 'roda', id: 'roda_praca', conv: 'praca', tx: 44, raio: 6 },
    pessoa('vf_mor1', 'moradora', 42, { abriga: true, falas: 'vf_mor1', face: 1 }), pessoa('vf_mor2', 'morador', 46, { abriga: true, falas: 'vf_mor2' }),
    { type: 'water', id: 'fonte_praca', tx: 54, ty: 10, label: 'Fonte da Praça' },
    pessoa('vf_acougueiro', 'acougueiro', 69, { loja: 'acougue', horario: 'acougue', rotina: 'vf_acougueiro', falas: 'vf_acougueiro' }),
    pessoa('vf_menino_praca', 'menino_rua', 79, { abriga: true, falas: 'vf_menino_praca', se: { hora: [7, 19] } }),
    saida(95, 'vf_baixo', 'de_praca'),
  );

  // ---------- 48. Loja de Utilidades "Balança de Bronze" [produção] ----------
  const loja = R.vf_loja = sala('vf_loja', 'Balança de Bronze', 48, 34, 'interior', 'loja', { audio: 'interiores', safe: true });
  loja.spawns = { de_praca: { tx: 3, ty: 10, face: 1 } };
  loja.entities.push(
    movel('fachada_parede_prateleiras_01', 17, { h: 230 }), movel('mobilia_balcao_01', 20, { h: 60 }), movel('mobilia_sacos_01', 8, { h: 46 }), movel('mobilia_barris_01', 28, { h: 50 }),
    saida(0, 'vf_praca', 'de_loja'),
    pessoa('vf_celes', 'celes', 21, { loja: 'balanca', horario: 'balanca', rotina: 'vf_celes', falas: 'vf_celes' }),
    { type: 'balcao', id: 'balcao_celes', loja: 'balanca', horario: 'balanca', tx: 18, ty: 10, label: 'Balcão (comprar e vender)' },
    ponto('prateleira_elixir', 12, 'Examinar a prateleira vazia', { falas: 'prateleira_elixir' }),
  );

  // ---------- 49. Rua das Forjas: Ferreiro da Guilda Boamek ----------
  const forjas = R.vf_forjas = sala('vf_forjas', 'Rua das Forjas', 49, 92, 'dusk', 'cidade_praca', { bg: 'valfendra_dia', audio: 'forja' });
  forjas.spawns = { de_val: { tx: 3, ty: 10, face: 1 }, de_arsenal: { tx: 52, ty: 10, face: -1 }, de_selaria: { tx: 74, ty: 10, face: -1 } };
  forjas.entities.push(
    movel('oficina_ferraria_03', 20, { h: 286 }), movel('mobilia_bigorna_01', 26, { h: 50 }),
    saida(0, 'val_a', 'de_forjas'),
    { type: 'sign', tx: 7, ty: 10, text: 'Rua das Forjas. Guilda dos Ferreiros, clã Boamek. Juramento da Arena gravado no portal.' },
    pessoa('vf_boamek', 'ferreiro_boamek', 24, { loja: 'ferreiro_boamek', horario: 'forja_boamek', rotina: 'vf_boamek', falas: 'vf_boamek' }),
    ponto('encomendas_boamek', 30, 'Encomendar uma arma', { faz: { encomendas: 'ferreiro_boamek' }, linhas: ['O quadro de encomendas da guilda. Material e ouro primeiro; a lâmina sai depois.'] }),
    { type: 'roda', id: 'roda_forjas', conv: 'forjas', tx: 40, raio: 5 },
    pessoa('vf_aprendiz_forja', 'aprendiz', 38, { falas: 'vf_aprendiz_forja', face: 1 }), pessoa('vf_cliente_forja', 'morador', 42, { abriga: true, falas: 'vf_cliente_forja' }),
    porta('pv_arsenal', 52, 'vf_arsenal', 'de_forjas', 'Arsenal do Olho de Ferro', { fachada: 'fachada_arsenal_01', alt: 360, horario: 'arsenal' }),
    { type: 'obra', id: 'obra_selaria', obra: 'selaria', tx: 74, ty: 10, w: 7 },
    porta('pv_selaria', 74, 'vf_selaria', 'de_forjas', 'Selaria do Couro Novo', { obra: 'selaria', horario: 'selaria' }),
    pessoa('vf_mestre_obra', 'mestre_obra', 84, { falas: 'vf_mestre_obra', se: { semFlag: 'obra_selaria' } }),
  );
  // selaria pronta: a obra vira loja (bolsa maior)
  const sel = R.vf_selaria = sala('vf_selaria', 'Selaria do Couro Novo', 49, 30, 'interior', 'loja', { audio: 'interiores', safe: true });
  sel.spawns = { de_forjas: { tx: 3, ty: 10, face: 1 } };
  sel.entities.push(
    movel('mobilia_bancada_01', 18, { h: 60 }), movel('mobilia_cabide_armas_01', 10, { h: 120 }),
    saida(0, 'vf_forjas', 'de_selaria'),
    pessoa('vf_seleiro', 'seleiro', 20, { loja: 'selaria', horario: 'selaria', falas: 'vf_seleiro' }),
  );

  // ---------- 50. Arsenal do Olho de Ferro (guilda Aron) ----------
  const ars = R.vf_arsenal = sala('vf_arsenal', 'Arsenal do Olho de Ferro', 50, 44, 'interior', 'ferraria', { audio: 'interiores', safe: true });
  ars.spawns = { de_forjas: { tx: 3, ty: 10, face: 1 } };
  ars.entities.push(
    movel('fachada_parede_arsenal_01', 22, { h: 250 }), movel('mobilia_vitrine_01', 10, { h: 80 }), movel('mobilia_cabide_armas_01', 16, { h: 120 }), movel('mobilia_armadura_01', 32, { h: 120 }),
    saida(0, 'vf_forjas', 'de_arsenal'),
    ponto('vitrine_1', 10, 'Examinar a vitrine', { linhas: ['Uma espada com o fio de vidro negro. A plaquinha diz o preço. Zero conta os zeros duas vezes.'] }),
    ponto('vitrine_2', 16, 'Examinar a vitrine', { linhas: ['Lanças de raio, com o olho de ferro gravado na ponta. "Encomenda de general", diz o cartão. Nem general paga.'] }),
    ponto('vitrine_3', 32, 'Examinar a vitrine', { linhas: ['Uma armadura do tamanho de um homem grande. Ao lado, uma adaga de treino, cinza, simples. É a única coisa com preço de gente.'] }),
    pessoa('vf_halio', 'halio', 24, { loja: 'olho_de_ferro', horario: 'arsenal', rotina: 'vf_halio', falas: 'vf_halio' }),
    { type: 'balcao', id: 'balcao_halio', loja: 'olho_de_ferro', horario: 'arsenal', tx: 21, ty: 10, label: 'Balcão do Olho de Ferro' },
    pessoa('vf_gareth', 'gareth', 38, { rotina: 'vf_gareth', falas: 'vf_gareth' }),
  );

  // ---------- 51. Armazém do Cais e Depósitos [produção] ----------
  const cais = R.vf_cais = sala('vf_cais', 'Cais de Valfendra', 51, 76, 'dusk', 'cidade_baixa', { bg: 'valfendra_dia', audio: 'valfendra', wind: 0.12 });
  cais.spawns = { de_val: { tx: 3, ty: 10, face: 1 } };
  cais.entities.push(
    movel('celeiro_grande_01', 30, { h: 270 }), movel('mobilia_barris_01', 44, { h: 50 }), movel('mobilia_caixas_01', 52, { h: 52 }), movel('mobilia_sacos_01', 58, { h: 46 }),
    saida(0, 'val_a', 'de_cais'),
    { type: 'sign', tx: 8, ty: 10, text: 'Cais do Rio. Armazém de aluguel. Baú por temporada: 10 de ouro. Não guardamos animais nem segredos.' },
    pessoa('vf_fiel', 'fiel', 24, { falas: 'vf_fiel', horario: 'armazem_cais', rotina: 'vf_fiel' }),
    { type: 'bau', id: 'bau_cais', tx: 34, ty: 10, se: { flag: 'armazem' } },
    ponto('caixa_1', 44, 'Ler o rótulo da caixa', { linhas: ['"Lab. Central — devolução". O lacre é o mesmo dos caixotes da caravana do deserto.'] }),
    ponto('caixa_2', 52, 'Ler o rótulo da caixa', { linhas: ['"Setor científico. Não abrir no cais." Alguém riscou "científico" e escreveu por cima: "do Sul".'] }),
    ponto('caixa_3', 58, 'Ler o rótulo da caixa', { linhas: ['"Vidraria vazia, 40 frascos. Retorno ao laboratório." Os frascos têm um resto seco no fundo. Brilha um pouco.'] }),
    { type: 'water', id: 'rio_cais', tx: 68, ty: 10, label: 'Água do rio' },
    pessoa('vf_barqueiro', 'barqueiro', 64, { abriga: true, falas: 'vf_barqueiro', se: { hora: [5, 20] } }),
  );

  // ---------- 52. Bairro Baixo: residências, becos e telhados ----------
  const baixo = R.vf_baixo = sala('vf_baixo', 'Bairro Baixo', 52, 112, 'dusk', 'cidade_baixa', { bg: 'valfendra_noite', audio: 'valfendra' });
  baixo.spawns = { de_praca: { tx: 3, ty: 10, face: 1 }, de_casa_armeiro: { tx: 16, ty: 10, face: 1 }, de_taverna: { tx: 32, ty: 10, face: 1 }, de_cura: { tx: 50, ty: 10, face: 1 },
    de_telhados: { tx: 64, ty: 10, face: 1 }, de_esgoto: { tx: 80, ty: 10, face: 1 }, de_alto: { tx: 108, ty: 10, face: -1 } };
  baixo.entities.push(
    saida(0, 'vf_praca', 'de_baixo'),
    porta('pv_casa_armeiro', 16, 'vf_casa_armeiro', 'de_baixo', 'Casa de Hálio', { fachada: 'casa_enxaimel_02', alt: 330, horario: 'casa_halio' }),
    porta('pv_vizinho1', 24, null, null, 'Porta', { fachada: 'casa_madeira_01', alt: 300, texto: 'Uma criança abre uma fresta, vê o uniforme Fozag e fecha. Do lado de dentro: "Mãe, é um deles."' }),
    porta('pv_taverna', 32, 'vf_taverna', 'de_baixo', 'Taverna do Martelo Frio', { fachada: 'loja_taverna_01', alt: 330, horario: 'taverna' }),
    { type: 'roda', id: 'roda_beco', conv: 'beco', tx: 41, raio: 5 },
    pessoa('vf_lavadeira', 'moradora', 39, { abriga: true, falas: 'vf_lavadeira', se: { hora: [6, 18] }, face: 1 }), pessoa('vf_velho_beco', 'velho', 43, { abriga: true, falas: 'vf_velho_beco' }),
    porta('pv_cura', 50, 'vf_cura', 'de_baixo', 'Casa de Cura do Véu Branco', { fachada: 'casa_pedra_01', alt: 330 }),
    porta('pv_vizinho2', 57, null, null, 'Porta', { fachada: 'casa_cabana_02', alt: 290, texto: 'Ninguém atende. Pela janela, uma mesa posta para três e só dois pratos usados.' }),
    porta('pv_telhados', 64, 'vf_telhados', 'de_baixo', 'Escada para os telhados', { fachada: 'torre_escada_01', alt: 360 }),
    porta('pv_vizinho3', 72, null, null, 'Porta', { fachada: 'casa_enxaimel_07', alt: 320, texto: 'Uma voz de velho: "Se é do torneio, a arena é do outro lado. Aqui só tem gente cansada."' }),
    porta('pv_esgoto', 80, 'vf_esgoto', 'de_baixo', 'Grade do esgoto', { forma: 'alcapao', se: { flag: 'kael_silencio' }, texto: 'Uma grade no chão do beco, presa com corrente nova. Lá embaixo, água correndo e um cheiro velho.' }),
    porta('pv_vizinho4', 92, null, null, 'Porta', { fachada: 'casa_madeira_02', alt: 330, texto: 'Trancada. Riscos de giz na porta contam dias. Muitos dias.' }),
    { type: 'sign', tx: 102, ty: 10, text: 'Subida para o Bairro Alto. Mansões dos clãs, Laboratório Central e a sede da Ordem.' },
    saida(111, 'vf_alto', 'de_baixo'),
  );

  // casa de Hálio, o balconista do Arsenal: à noite ele janta com a família [produção]
  const ch = R.vf_casa_armeiro = sala('vf_casa_armeiro', 'Casa de Hálio', 52, 32, 'interior', 'residencia', { audio: 'interiores', safe: true });
  ch.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 } };
  ch.entities.push(
    movel('fachada_parede_lareira_01', 18, { h: 260 }), movel('mobilia_mesa_01', 16, { h: 50 }), movel('mobilia_cadeira_01', 12, { h: 58 }),
    saida(0, 'vf_baixo', 'de_casa_armeiro'),
    pessoa('vf_halio_casa', 'halio', 14, { rotina: 'vf_halio', falas: 'vf_halio_casa', face: 1 }),
    pessoa('vf_rute', 'rute', 20, { falas: 'vf_rute', rotina: 'vf_rute' }),
    pessoa('vf_nina', 'nina', 24, { falas: 'vf_nina', rotina: 'vf_nina' }),
  );

  // ---------- 53. Taverna do Martelo Frio ----------
  const tav = R.vf_taverna = sala('vf_taverna', 'Taverna do Martelo Frio', 53, 60, 'interior', 'taverna', { audio: 'interiores', safe: true, dark: 0.18 });
  tav.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 } };
  tav.entities.push(
    movel('fachada_parede_lareira_01', 12, { h: 270 }), movel('mobilia_balcao_01', 26, { h: 62 }), movel('mobilia_barris_01', 31, { h: 52 }),
    movel('mobilia_mesa_01', 40, { h: 50 }), movel('mobilia_banco_01', 37, { h: 40 }), movel('mobilia_mesa_01', 50, { h: 50 }),
    saida(0, 'vf_baixo', 'de_taverna'),
    { type: 'fogueira', id: 'fogueira_taverna', tx: 12, ty: 10 },
    pessoa('vf_taverneiro', 'taverneiro', 27, { loja: 'taverna', horario: 'taverna', falas: 'vf_taverneiro' }),
    { type: 'balcao', id: 'balcao_taverna', loja: 'taverna', horario: 'taverna', tx: 24, ty: 10, label: 'Balcão (comida e bebida)' },
    pessoa('vf_contador', 'contador', 39, { falas: 'vf_contador', face: 1 }), pessoa('vf_bebedor', 'morador', 42, { falas: 'vf_bebedor' }),
    { type: 'roda', id: 'roda_lendas', conv: 'lendas', tx: 40, raio: 4 },
    pessoa('vf_escrivao_bebado', 'escrivao_bebado', 51, { falas: 'vf_escrivao_bebado', rotina: 'vf_escrivao_bebado' }),
    { type: 'escuta', id: 'escuta_escrivao', tx: 47, ty: 7, w: 7, h: 3, se: [{ passoMin: 141 }], rumor: 'gabinete_escrivao',
      linhas: [['vf_escrivao_bebado', 'Mais uma. A última. Amanhã o Livro abre e eu tenho que estar de pé.'], ['vf_escrivao_bebado', 'Sem certidão da casa, nome não entra no Livro. Regra da Ordem.'], ['vf_escrivao_bebado', 'E o General Fozag? Nem mandou a dele. A do outro garoto, digo. A do herdeiro vem todo ano.']] },
  );

  // ---------- 54. Campo de Treinamento dos Gatunos ----------
  const tr = R.vf_treino = sala('vf_treino', 'Campo dos Gatunos', 54, 70, 'dusk', 'coliseu', { bg: 'coliseu_ruinas', audio: 'coliseu_duelo' });
  tr.spawns = { de_val: { tx: 3, ty: 10, face: 1 } };
  tr.entities.push(
    movel('tenda_campo_tiro_01', 50, { h: 167 }), movel('mobilia_alvo_01', 60, { h: 110 }),
    saida(0, 'val_c', 'de_treino'),
    { type: 'sign', tx: 7, ty: 10, text: 'Campo dos Gatunos. Os Boamek formam aqui quem vai virar Sicário. "Golpe visto, golpe feito."' },
    pessoa('vf_treinador', 'treinador', 20, { falas: 'vf_treinador', face: 1 }),
    { type: 'boneco', id: 'boneco_treino', tx: 27, ty: 10, peca: 'mobilia_manequim_01', h: 112 },
    pessoa('vf_gatuno1', 'gatuno', 40, { falas: 'vf_gatuno1' }), pessoa('vf_gatuno2', 'gatuno2', 44, { falas: 'vf_gatuno2', face: 1 }),
  );

  // ---------- 55. Casa de Cura do Véu Branco ----------
  const cura = R.vf_cura = sala('vf_cura', 'Casa de Cura do Véu Branco', 55, 52, 'interior', 'casa_cura', { audio: 'interiores', safe: true });
  cura.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 } };
  cura.entities.push(
    movel('mobilia_cama_01', 24, { h: 56 }), movel('mobilia_cama_01', 34, { h: 56 }), movel('mobilia_armario_01', 12, { h: 130 }), movel('mobilia_prateleira_01', 44, { h: 120 }),
    saida(0, 'vf_baixo', 'de_cura'),
    pessoa('vf_clerigo', 'clerigo', 16, { loja: 'cura', falas: 'vf_clerigo', face: 1 }),
    ponto('leito_1', 24, 'Olhar o doente', { linhas: ['Um rapaz da idade de um aprendiz de arena. As mãos tremem sobre o cobertor sem parar, como se ainda segurassem alguma coisa.'] }),
    ponto('leito_2', 34, 'Olhar o doente', { linhas: ['Um homem forte, de ombros de lutador. Olha o teto. A boca está seca e os dentes, manchados de um amarelo que não é de comida.'] }),
    pessoa('vf_irma_cura', 'irma', 44, { falas: 'vf_irma_cura' }),
  );

  // ---------- 56. Bairro Alto: mansão Fozag da capital e casas de clã ----------
  const alto = R.vf_alto = sala('vf_alto', 'Bairro Alto', 56, 120, 'dusk', 'cidade_alta', { bg: 'catedral_exterior', audio: 'valfendra' });
  alto.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 }, de_lab: { tx: 46, ty: 10, face: 1 }, de_ordem: { tx: 78, ty: 10, face: 1 }, de_telhados: { tx: 96, ty: 10, face: -1 }, de_sagrado: { tx: 116, ty: 10, face: -1 } };
  alto.entities.push(
    saida(0, 'vf_baixo', 'de_alto'),
    porta('pv_mansao', 18, null, null, 'Portão da Casa Fozag', { fachada: 'mansao_gotica_01', alt: 400, texto: 'O portão de ferro tem o punhal e a serpente dos Fozag. Está fechado. Atrás das grades, um jardim bem cuidado e janelas acesas.' }),
    pessoa('vf_porteiro', 'porteiro', 26, { falas: 'vf_porteiro' }),
    pessoa('vf_blade_janela', 'blade', 12, { falas: 'vf_blade_janela', se: { flag: 'mis_N78', semFlag: 'blade_janela_visto', passoMin: 142 }, face: 1, olha: false }),
    porta('pv_lab', 46, 'vf_lab', 'de_alto', 'Laboratório Central de Valfendra', { fachada: 'oficina_laboratorio_01', alt: 400, se: { flag: 'blade_valf' }, horario: 'laboratorio',
      texto: 'Um porteiro de avental: "Laboratório Central. Só funcionários e gente da casa Fozag com assunto." Ele olha o uniforme de Zero. "Volte depois do torneio começar, garoto."' }),
    { type: 'roda', id: 'roda_alto', conv: 'alto', tx: 60, raio: 5 },
    pessoa('vf_dama', 'dama', 58, { abriga: true, falas: 'vf_dama', se: { hora: [8, 20] }, face: 1 }), pessoa('vf_criado', 'criado', 62, { abriga: true, falas: 'vf_criado', se: { hora: [8, 20] } }),
    porta('pv_ordem', 78, 'vf_ordem', 'de_alto', 'Sede da Ordem dos Sicários', { fachada: 'fachada_gotica_02', alt: 400, horario: 'ordem_atrio' }),
    porta('pv_telhados_alto', 96, 'vf_telhados', 'de_alto', 'Escada para os telhados', { fachada: 'torre_escada_03', alt: 380 }),
    { type: 'sign', tx: 106, ty: 10, text: 'Aurea-Thal, distrito sagrado. Catedral de Vanberk. Silêncio e cabeça baixa.' },
    saida(119, 'vf_catedral', 'de_alto'),
  );

  // ---------- 57. Laboratório Central de Valfendra (Missão Obrigatória II) ----------
  const lab = R.vf_lab = sala('vf_lab', 'Laboratório Central de Valfendra', 57, 84, 'interior', 'laboratorio_cidade', { audio: 'laboratorio', safe: true, flicker: 0.15 });
  lab.spawns = { de_alto: { tx: 3, ty: 10, face: 1 } };
  lab.entities.push(
    movel('mobilia_estante_01', 34, { h: 130 }), movel('mobilia_estante_01', 40, { h: 130 }), movel('mobilia_estante_01', 46, { h: 130 }), movel('mobilia_bancada_01', 66, { h: 62 }),
    saida(0, 'vf_alto', 'de_lab'),
    { type: 'sign', tx: 7, ty: 10, text: 'Laboratório Central de Valfendra. Fundado por Vahen Fozag. Remédios da guilda, elixires e reagentes.' },
    pessoa('vf_iolanda', 'iolanda', 18, { falas: 'vf_iolanda', face: 1 }),
    pessoa('vf_aprendiz_lab', 'aprendiz_lab', 24, { falas: 'vf_aprendiz_lab' }),
    // as três pistas do arquivo de Meriel (índice, data, lacre) e as cinco gavetas
    ponto('lab_indice', 30, 'Ler o índice do arquivo', { se: { missao: 'N80' }, linhas: ['Índice do arquivo, por iniciais. "M.F. — fórmulas de bancada." A letra M vem na terceira coluna.'], faz: { pista: ['indice_meriel', 'Arquivo de Meriel: iniciais M.F., terceira coluna.'] } }),
    ponto('lab_calendario', 50, 'Ler o quadro de ciclos', { se: { missao: 'N80' }, linhas: ['Quadro de ciclos do arquivo. As fórmulas de Meriel são do segundo ciclo. Gaveta de baixo para os ciclos pares.'], faz: { pista: ['ciclo_meriel', 'Segundo ciclo: gaveta de baixo.'] } }),
    ponto('lab_lacres', 56, 'Examinar os lacres', { se: { missao: 'N80' }, linhas: ['Cada gaveta tem um lacre de cor. Uma etiqueta antiga: "Fórmulas de Meriel: lacre verde. Vermelho é do General. Não abrir."'], faz: { pista: ['lacre_meriel', 'Lacre verde. O vermelho é do General.'] } }),
    ponto('gaveta_1', 34, 'Abrir uma gaveta (lacre azul, em cima)', { falas: 'gaveta_errada', se: { missao: 'N81', estado: 'ativa' } }),
    ponto('gaveta_2', 37, 'Abrir uma gaveta (lacre verde, em cima)', { falas: 'gaveta_errada', se: { missao: 'N81', estado: 'ativa' } }),
    ponto('gaveta_3', 40, 'Abrir uma gaveta (lacre verde, embaixo)', { falas: 'gaveta_certa', se: { missao: 'N81', estado: 'ativa' } }),
    ponto('gaveta_4', 43, 'Abrir uma gaveta (lacre vermelho, embaixo)', { falas: 'gaveta_errada', se: { missao: 'N81', estado: 'ativa' } }),
    ponto('gaveta_5', 46, 'Abrir uma gaveta (lacre cinza, embaixo)', { falas: 'gaveta_errada', se: { missao: 'N81', estado: 'ativa' } }),
    // bancada: pó de osso, raiz amarga, sal de pedra, nessa ordem
    ponto('bancada_po', 63, 'Bancada: pó de osso', { falas: 'bancada_po', se: { missao: 'N82', estado: 'ativa' } }),
    ponto('bancada_raiz', 66, 'Bancada: raiz amarga', { falas: 'bancada_raiz', se: { missao: 'N82', estado: 'ativa' } }),
    ponto('bancada_sal', 69, 'Bancada: sal de pedra', { falas: 'bancada_sal', se: { missao: 'N82', estado: 'ativa' } }),
    ponto('lab_caixa_sul', 78, 'Examinar o caixote', { linhas: ['Caixote vazio, forrado de palha. Etiqueta: "Lote do Sul — devolvido". A palha tem pó dourado preso nas fibras.'], uma: false }),
  );

  // ---------- 58. Aurea-Thal: Catedral de Vanberk ----------
  const cat = R.vf_catedral = sala('vf_catedral', 'Catedral de Vanberk', 58, 80, 'interior', 'catedral', { audio: 'igreja', dark: 0.18 });
  cat.spawns = { de_alto: { tx: 3, ty: 10, face: 1 }, de_residencia: { tx: 72, ty: 10, face: -1 } };
  cat.entities.push(
    movel('mobilia_banco_igreja_01', 22, { h: 50 }), movel('mobilia_banco_igreja_01', 30, { h: 50 }), movel('mobilia_banco_igreja_01', 38, { h: 50 }), movel('mobilia_altar_01', 54, { h: 90 }),
    saida(0, 'vf_alto', 'de_sagrado'),
    { type: 'sign', tx: 7, ty: 10, text: 'Catedral de Vanberk. "Nenhuma runa se escreve fora destes muros."' },
    pessoa('vf_cleriga', 'cleriga', 46, { falas: 'vf_cleriga' }),
    ponto('vela_sem_nome', 50, 'Acender uma vela', { falas: 'vela_sem_nome' }),
    pessoa('vf_novico', 'novico', 34, { falas: 'vf_novico', face: 1 }),
    porta('pv_residencia', 72, 'vf_residencia', 'de_catedral', 'Residência do Grão-Liturgista', { fachada: 'igreja_portal_01', alt: 220 }),
  );

  // ---------- 59. Residência do Grão-Liturgista ("Mansão na Basílica") e biblioteca circular ----------
  const res = R.vf_residencia = sala('vf_residencia', 'Residência do Grão-Liturgista', 59, 64, 'interior', 'biblioteca', { audio: 'igreja', dark: 0.15 });
  res.spawns = { de_catedral: { tx: 3, ty: 10, face: 1 } };
  // os círculos da biblioteca: plataformas que sobem até o altar
  fill(res.grid, 30, 8, 34, 8, 2); fill(res.grid, 37, 6, 41, 6, 2); fill(res.grid, 44, 4, 48, 4, 2); fill(res.grid, 51, 6, 55, 6, 2);
  res.entities.push(
    movel('mobilia_estante_01', 32, { h: 130 }), movel('mobilia_estante_01', 46, { h: 130, sobe: 6 }), movel('mobilia_poltrona_01', 14, { h: 60 }),
    saida(0, 'vf_catedral', 'de_residencia'),
    pessoa('vf_john', 'john', 16, { falas: 'vf_john', face: 1 }),
    pessoa('vf_criada_res', 'criada', 22, { falas: 'vf_criada_res' }),
    { type: 'zone', id: 'altar_biblioteca', tx: 45, ty: 2, w: 3, h: 2 },
    { type: 'ponto', id: 'livro_altar', tx: 46, ty: 4, label: 'Abrir o livro do altar', linhas: ['O livro sobre o altar tem capa de couro sem título. Zero tenta abrir. A capa não cede, como se estivesse presa por dentro.', 'Gravado na borda: "Só abre para quem já fez o voto."'] },
  );

  // ---------- 60. Sede da Ordem dos Sicários (Missão Obrigatória I) ----------
  const ordem = R.vf_ordem = sala('vf_ordem', 'Sede da Ordem: Átrio e Sala dos Sicários', 60, 92, 'interior', 'sede_ordem', { bg: 'masmorra_arcos', audio: 'ordem_sicarios', selo: true, dark: 0.2 });
  ordem.spawns = { de_alto: { tx: 3, ty: 10, face: 1 }, de_corredor: { tx: 84, ty: 10, face: -1 }, de_pego: { tx: 10, ty: 10, face: 1 } };
  // furtividade no átrio: sombra 1 (ouvir a primeira conversa), sombra do meio (o vigia passa sem ver) e sombra 2
  // (segunda conversa); o vigia faz ronda entre elas. Corredor dos Generais ao fundo.
  ordem.entities.push(
    movel('mobilia_mesa_mapa_01', 26, { h: 70 }), movel('mobilia_tapecaria_01', 40, { h: 160, sobe: 2 }), movel('mobilia_escrivaninha_01', 14, { h: 62 }),
    saida(0, 'vf_alto', 'de_ordem'),
    { type: 'sign', tx: 6, ty: 10, text: 'Ordem dos Sicários. Átrio aberto ao público de dia. "Dentro da Ordem, o passado não existe."' },
    pessoa('vf_escrivao_ordem', 'escrivao_ordem', 14, { falas: 'vf_escrivao_ordem', face: 1 }),
    pessoa('vf_instrutor', 'instrutor', 20, { falas: 'vf_instrutor' }),
    ponto('ordem_mapas', 26, 'Examinar os mapas táticos', { linhas: ['Mapas táticos com punhais cravados. O deserto do Sul está quase todo coberto por um pano. Só se vê a borda: "Setor de Contenção".'] }),
    ponto('ordem_quadro', 34, 'Ler o quadro de missões', { linhas: ['Quadro de missões, do rank D ao X. Embaixo do X, só um selo do Monarca. Na lista de capitães, um nome escrito a mão, mais novo que os outros: "K. Koani".'] }),
    ponto('ordem_emblema', 44, 'Olhar o emblema no chão', { linhas: ['O emblema de todos os clãs, em pedra polida, no centro da sala. Zero procura a serpente dos Fozag e acha. Pisa ao lado, sem saber por quê.'] }),
    ponto('ordem_escala', 52, 'Ler a escala da guarda', { linhas: ['Escala da guarda. "Corredor dos Generais: guarda trocada ao sino das vésperas, às 19h. Uma hora de ronda pelo pátio de fora."'], faz: { pista: ['sino_vesperas', 'Corredor dos Generais: sem guarda das 19h às 20h.'] } }),
    { type: 'sombra', tx: 59, ty: 7, w: 3, h: 3 }, { type: 'sombra', tx: 66, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 75, ty: 7, w: 3, h: 3 },
    pessoa('vf_mascara1', 'mascarado', 55, { olha: false, face: 1, falas: 'vf_mascarado' }), pessoa('vf_mascara2', 'mascarado', 57, { olha: false, falas: 'vf_mascarado' }),
    pessoa('vf_mascara3', 'mascarado', 79, { olha: false, face: 1, falas: 'vf_mascarado' }), pessoa('vf_mascara4', 'mascarado', 81, { olha: false, falas: 'vf_mascarado' }),
    { type: 'escuta', id: 'escuta_mascaras1', tx: 58, ty: 7, w: 5, h: 3, se: { missao: 'N88', estado: 'ativa' }, furtivo: true,
      linhas: [['vf_mascara1', 'O General Fozag não vem ao torneio.'], ['vf_mascara2', 'Nunca vem. Mandou só o selo, como sempre.'], ['vf_mascara1', 'Então quem assina pelo garoto da casa?']] },
    { type: 'escuta', id: 'escuta_mascaras2', tx: 74, ty: 7, w: 5, h: 3, se: { missao: 'N88', estado: 'ativa' }, furtivo: true,
      linhas: [['vf_mascara3', 'O gabinete Fozag guarda as certidões da casa.'], ['vf_mascara4', 'A do herdeiro sai todo ano, com fita e tudo.'], ['vf_mascara3', 'A do outro nunca saiu da gaveta de baixo.']] },
    { type: 'vigia', id: 'vigia_atrio', npc: 'mascarado', nome: 'Sicário Mascarado', tx: 67, ty: 10, de: 62, ate: 72, alcance: 190, se: { missao: 'N88', estado: 'ativa' },
      pego: { diz: 'O mascarado aponta o átrio. Não diz nada. Não precisa.', sala: ['vf_ordem', 'de_pego'], lembra: ['escrivao_ordem', 'pego_atrio'] } },
    pessoa('vf_guarda_corredor', 'mascarado', 86, { rotina: 'guarda_corredor', olha: false, falas: 'vf_guarda_corredor' }),
    porta('pv_corredor', 88, 'vf_corredor', 'de_atrio', 'Corredor dos Generais', { horario: 'corredor_generais', fachada: 'fachada_portal_03', alt: 230 }),
  );
  const cor = R.vf_corredor = sala('vf_corredor', 'Corredor dos Generais', 60, 72, 'interior', 'sede_ordem', { bg: 'masmorra_arcos', audio: 'ordem_sicarios', selo: true, dark: 0.32 });
  cor.spawns = { de_atrio: { tx: 3, ty: 10, face: 1 }, de_gabinete: { tx: 62, ty: 10, face: -1 }, de_esgoto: { tx: 36, ty: 10, face: 1 }, de_telhado: { tx: 68, ty: 10, face: -1 } };
  cor.entities.push(
    movel('mobilia_castical_parede_01', 14, { h: 60, sobe: 3 }), movel('mobilia_tapecaria_01', 28, { h: 150, sobe: 2 }), movel('mobilia_castical_parede_01', 46, { h: 60, sobe: 3 }),
    saida(0, 'vf_ordem', 'de_corredor'),
    { type: 'sombra', tx: 18, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 32, ty: 7, w: 2, h: 3 }, { type: 'sombra', tx: 50, ty: 7, w: 2, h: 3 },
    { type: 'vigia', id: 'vigia_corredor', npc: 'mascarado', nome: 'Sicário de Ronda', tx: 40, ty: 10, de: 22, ate: 56, alcance: 230,
      pego: { diz: 'Uma mão de luva no ombro. O mascarado leva Zero de volta ao átrio sem uma palavra.', sala: ['vf_ordem', 'de_pego'], lembra: ['escrivao_ordem', 'pego_corredor'] } },
    porta('pv_alcapao_ordem', 36, null, null, 'Alçapão', { forma: 'alcapao', texto: 'Um alçapão de ferro no chão do corredor. Por baixo, o som de água.' }),
    porta('pv_gabinete', 62, 'vf_gabinete', 'de_corredor', 'Gabinete do General Fozag', { fachada: 'fachada_portal_05', alt: 260, se: { missao: 'N88' }, texto: 'Uma porta com a serpente dos Fozag. Zero ainda não sabe o que procurar lá dentro.' }),
  );
  const gab = R.vf_gabinete = sala('vf_gabinete', 'Gabinete do General Fozag (Sede da Ordem)', 60, 34, 'interior', 'sede_ordem', { bg: 'masmorra_arcos', audio: 'ordem_sicarios', selo: true, dark: 0.35, safe: true });
  gab.spawns = { de_corredor: { tx: 3, ty: 10, face: 1 } };
  gab.entities.push(
    movel('mobilia_escrivaninha_01', 18, { h: 64 }), movel('mobilia_mapa_parede_01', 25, { h: 110, sobe: 2 }), movel('mobilia_estante_01', 10, { h: 130 }),
    saida(0, 'vf_corredor', 'de_gabinete'),
    ponto('gab_mascara', 12, 'Olhar a máscara', { linhas: ['Uma máscara Fozag pendurada na parede. Ninguém a usa há muito tempo. O couro por dentro ainda tem a forma de um rosto.'] }),
    ponto('gab_mapa', 25, 'Examinar o mapa', { linhas: ['O mapa dos setores do deserto: Posto de Descarte, Setor de Contenção, Fortaleza. Zero reconhece cada nome. Esteve em todos.'] }),
    { type: 'item', id: 'certidao', item: 'certidao_fozag', doc: true, tx: 18, ty: 10, label: 'Gaveta de baixo da escrivaninha', se: { missao: 'N88' } },
    ponto('gab_caixa', 29, 'Examinar a caixa vazia', { linhas: ['Uma caixa vazia sobre a estante. Etiqueta: "Lote do Sul — recolhido ao General". O forro ainda brilha dourado no canto.'] }),
  );

  // ---------- telhados: atalho entre o Bairro Baixo e o Bairro Alto (N71) ----------
  const tel = R.vf_telhados = sala('vf_telhados', 'Telhados de Valfendra', 52, 90, 'dusk', 'cidade_baixa', { bg: 'valfendra_noite', audio: 'valfendra', wind: 0.3 });
  tel.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 }, de_alto: { tx: 86, ty: 10, face: -1 } };
  for (const [x0, x1, y] of [[10, 14, 8], [17, 21, 6], [24, 28, 4], [32, 38, 6], [42, 46, 4], [50, 54, 6], [58, 62, 8], [66, 70, 6], [74, 78, 8]]) fill(tel.grid, x0, y, x1, y, 2);
  tel.entities.push(
    saida(0, 'vf_baixo', 'de_telhados'),
    { type: 'sign', tx: 6, ty: 10, text: 'Telhados. Os moradores do Bairro Baixo atravessam por aqui quando a rua está cheia de guarda.' },
    { type: 'zone', id: 'fim_telhados', tx: 80, ty: 7, w: 3, h: 4 },
    porta('pv_janela_corredor', 46, 'vf_corredor', 'de_telhado', 'Janela alta da Ordem', { forma: 'alcapao', sobe: 6, se: { missao: 'N88' }, texto: 'Uma janela alta com grade solta. Do outro lado, um corredor de pedra e passos de bota.' }),
    saida(89, 'vf_alto', 'de_telhados'),
  );
  tel.entities.find((e) => e.id === 'pv_janela_corredor').ty = 4;

  // ---------- 61. Esgotos de Valfendra ----------
  const esg = R.vf_esgoto = sala('vf_esgoto', 'Esgotos de Valfendra', 61, 110, 'interior', 'esgoto_cidade', { bg: 'esgoto_arcos', audio: 'galerias_esgoto', dark: 0.55 });
  esg.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 }, de_mercado: { tx: 106, ty: 10, face: -1 }, de_ordem: { tx: 60, ty: 10, face: -1 } };
  esg.entities.push(
    saida(0, 'vf_baixo', 'de_esgoto'),
    { type: 'enemy', id: 'vfe_1', kind: 'aranha_umida', tx: 22, ty: 10 }, { type: 'enemy', id: 'vfe_2', kind: 'inseto_umido', tx: 34, ty: 8 },
    { type: 'enemy', id: 'vfe_3', kind: 'rastejador', tx: 46, ty: 10 }, { type: 'enemy', id: 'vfe_4', kind: 'aranha_umida', tx: 72, ty: 10 },
    { type: 'enemy', id: 'vfe_5', kind: 'inseto_umido', tx: 86, ty: 8 },
    porta('pv_alcapao_esgoto', 60, 'vf_corredor', 'de_esgoto', 'Alçapão de ferro (acima)', { forma: 'alcapao', se: { missao: 'N88' }, texto: 'Um alçapão no teto da galeria, com a serpente gravada. Por cima, pedra seca e passos. Ainda não é hora.' }),
    ponto('portao_ynthar', 96, 'Examinar o portão', { linhas: ['No fundo da galeria, um portão de metal negro coberto de runas. Não tem fechadura. Não tem dobradiça.', 'Zero encosta a mão. O metal está frio como o fundo de um poço. Nem deveria abrir.'] }),
    saida(109, 'vf_mercado', 'de_esgoto'),
  );

  // ---------- 62. Distrito Escondido (Mercado Negro) ----------
  const mn = R.vf_mercado = sala('vf_mercado', 'Distrito Escondido', 62, 50, 'interior', 'armazem_cidade', { bg: 'esgoto_arcos', audio: 'cavernas', dark: 0.45, safe: true });
  mn.spawns = { de_esgoto: { tx: 3, ty: 10, face: 1 } };
  mn.entities.push(
    movel('tenda_pequena_01', 24, { h: 250 }), movel('mobilia_caixas_01', 30, { h: 50 }),
    saida(0, 'vf_esgoto', 'de_mercado'),
    pessoa('vf_contrabandista', 'contrabandista', 22, { loja: 'mercado_negro', horario: 'mercado_negro', falas: 'vf_contrabandista', se: { semFlag: 'contrabandista_sumiu' } }),
    { type: 'roda', id: 'roda_negro', conv: 'negro', tx: 36, raio: 4 },
    pessoa('vf_encapuzado1', 'encapuzado', 34, { falas: 'vf_encapuzado', face: 1 }), pessoa('vf_encapuzado2', 'encapuzado', 38, { falas: 'vf_encapuzado' }),
  );

  // ---------- 63. Hall da Fama do Coliseu ----------
  const hall = R.vf_hall = sala('vf_hall', 'Hall da Fama do Coliseu', 63, 60, 'interior', 'mansao', { audio: 'coliseu_duelo', safe: true });
  hall.spawns = { de_val: { tx: 3, ty: 10, face: 1 } };
  hall.entities.push(
    movel('mobilia_armadura_01', 14, { h: 120 }), movel('mobilia_tapecaria_01', 22, { h: 160, sobe: 2 }), movel('mobilia_tapecaria_01', 30, { h: 160, sobe: 2 }), movel('mobilia_trofeu_01', 40, { h: 70 }),
    saida(0, 'val_d', 'de_hall'),
    pessoa('vf_guardiao', 'guardiao', 10, { falas: 'vf_guardiao', face: 1 }),
    ponto('estandarte_1', 22, 'Ler o estandarte', { linhas: ['Estandarte dos Boamek Ancestrais: "Força sem disciplina é selvageria."'] }),
    ponto('estandarte_2', 30, 'Ler o estandarte', { linhas: ['"Disciplina sem coragem é covardia. A vitória só existe se o Reino permanecer."'] }),
    ponto('placa_branca', 40, 'Olhar a placa sem nome', { linhas: ['Uma placa de bronze sem nenhum nome gravado. "Campeão deste ciclo", diz embaixo. O bronze reflete o rosto de Zero, torto.'] }),
    ponto('registro_feitos', 48, 'Livro de Feitos', { se: { missao: 'N94' }, linhas: ['O Livro de Feitos do Hall. Cada criatura, cada duelo, cada missão de quem passa pela arena.'], faz: { ranking: true } }),
  );

  // ---------- áudio, céu e conjunto pintado por sala ----------
  for (let n = 47; n <= 63; n++) if (V.CLIMA && !V.CLIMA[n] && V.CLIMA[15]) V.CLIMA[n] = Object.assign({}, V.CLIMA[15], { nome: 'Valfendra' });
  for (const id in R) if (/^vf_/.test(id) && R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;
  V.SALAS_VALFENDRA = Object.keys(R).filter((k) => /^vf_/.test(k));
})(window.V);
