window.V = window.V || {};
// Fortalezas dos clãs (pedido do autor, 13/11). Os clãs são a alta cúpula do reino, então as fortalezas são luxuosas,
// vivas e cheias da história de cada clã. Em cada uma:
//   - guardas que contam histórias e conversam entre si (roda de conversa);
//   - funcionários e famílias com nome e vida própria (figurantes nomeados, src/rotas_caca.js);
//   - lore nos objetos;
//   - uma missão que dá equipamento próprio do clã e um Selo de Cortesia. Os quatro selos abrem a audiência no Castelo Real.
//
// Onde fica cada uma:
//   - Boamek: saída do Terraço do Coliseu, nas Planícies de Forja. Forja Viva, Juramento da Arena, Vex e o Solkar, Kira e Varann;
//   - Onsep: depois do Alto do Junco, no bosque do Oeste. Seladores, runas, Drakar "o Gai de Vanires", o Silêncio;
//   - Vanires: Castelo Real, pela Grande Praça Central. Okoda, Jürkan, Jade e o lobo Wyrd, Liam e o Código de Prata;
//   - Koani: pelo Bairro Alto (perto do castelo, não colado). Inteligência do reino, selo em espiral, Rokan, a origem;
//   - Vanberk: Adro de Aurea-Thal, uma catedral gigante. Véu Branco, Véu Cinzento, o nome que não se diz;
//   - Fozag: Salão Nobre novo no pátio da Fortaleza, mais luxo nas salas que já existem.
//
// Cânone (docs/CANONE_EXPANSAO.md §2, §5, §6):
//   - fatos dos clãs como as fontes dão; o que falta é [produção];
//   - personagens de história (Vex, Draven, Rokan, Kael, Ludo, Okoda, Jade, Liam) só aparecem em menção, nunca em cena;
//   - Caelthas Rennivar só como nome numa lista;
//   - nada da vida de Zero depois dos 10 anos;
//   - a verdade sobre os Minaga continua em alfinetadas.
// Textos de lore com nomes do cânone entram em V.LORE_BONUS, como nas rotas.
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;
  const T = V.TILE || 48, L = (...t) => t;
  const mk = (w, teto) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); if (teto) fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const sala = (id, nome, w, ext, tiles, extra) => Object.assign({ id, name: nome, scenario: 68, w, h: 12, grid: mk(w, !ext), theme: ext ? 'dusk' : 'interior', tileset: 'stone', tiles, noProps: true,
    wind: ext ? 0.1 : 0, dark: ext ? 0.05 : 0.16, safe: true, audio: ext ? 'valfendra' : 'interiores', spawns: {}, entities: [] }, extra || {});
  const saida = (tx, to, spawn, label) => ({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn, label });
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const pessoa = (id, tx, extra) => Object.assign({ type: 'pessoa', id, npc: id, tx, ty: 10 }, extra || {});
  const ponto = (id, tx, label, linhas, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label, linhas }, extra || {});
  const movel = (peca, tx, h, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10, h }, extra || {});
  const cast = (id, tx, duplo) => ({ type: 'castical', id, tx, ty: 10, sobe: 2.3, peca: duplo ? 'castical_duplo' : 'castical_tres' });
  const estand = (id, tx, leao) => ({ type: 'estandarte', id, tx, ty: 10, sobe: 2, h: 96, peca: leao ? 'estandarte_leao' : 'estandarte_torre' });
  const roda = (id, tx) => ({ type: 'roda', id, tx, ty: 10, raio: 5 });
  const npc = (id, spr, name, h, filtro) => { V.NPCS = V.NPCS || {}; V.NPCS[id] = { spr, name, h: h || 100, filtro }; };
  const EL = { pai: ['fazendeiro', 'senhor_aldeia', 'jovem_aldeao'], mae: ['mulher_aldea'], filho: ['garoto'], filha: ['garota'], avo: ['velho_aldeao'], avo_f: ['mercadora_pocoes'] };
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // gente com nome: [nome, papel, ocupação, família, ofício, ...vida]
  const gente = (sid, lista) => {
    if (!V.FIGURANTES) return;
    V.FIGURANTES.salas[sid] = { gente: lista.map(([nome, papel, o, familia, oficio, ...vida], j) => ({ o, papel, nome, familia, oficio, vida, casa: sid, emCasa: false, elenco: EL[papel][(h32(sid) + j) % EL[papel].length] })) };
  };
  V.OPINIOES = V.OPINIOES || {}; V.CONVERSAS = V.CONVERSAS || {}; V.CONVERSAS_RUA = V.CONVERSAS_RUA || {};
  V.FORTALEZAS = {};

  // construtor: a sala-pátio é o centro; cada porta leva a um interior que volta à porta de onde veio
  const fortaleza = (F) => {
    V.FORTALEZAS[F.cla] = F;
    for (const sid in F.salas) {
      const d = F.salas[sid];
      const s = R[sid] = sala(sid, d.nome, d.w, d.ext, d.tiles, { bg: d.bg, dark: d.dark != null ? d.dark : undefined, audio: d.audio, nevoa: d.nevoa, conversas: F.cla, fortaleza: { cla: F.cla, nome: F.nome, hub: sid === F.hub } });
      if (d.dark == null) delete s.dark, s.dark = d.ext ? 0.05 : 0.16;
      s.spawns.inicio = { tx: 3, ty: 10, face: 1 }; s.spawns.de_fora = { tx: 3, ty: 10, face: 1 };
      for (const f of d.fundo || []) s.entities.push(movel(f[0], f[1], f[2], f[3]));
      for (const m of d.moveis || []) s.entities.push(movel(m[0], m[1], m[2], m[3]));
      for (const e of d.ents || []) s.entities.push(e);
      if (d.gente) gente(sid, d.gente);
      if (d.fala) V.OPINIOES[sid] = { todos: d.fala };
    }
    // entrada: porta no mundo → pátio; pátio, saída à esquerda → de volta à porta
    const E = F.entrada, ent = R[E.sala];
    if (ent) {
      ent.entities.push(porta('pf_' + F.cla, E.tx, F.hub, 'inicio', E.label, { fachada: E.fachada, alt: E.alt }));
      ent.spawns['de_' + F.cla] = { tx: E.tx, ty: 10, face: 1 };
    }
    R[F.hub].entities.push(saida(0, E.sala, 'de_' + F.cla, 'Sair: ' + (E.volta || 'de volta')));
    // portas internas
    for (const [de, tx, para, label, fachada, alt, extra] of F.portas) {
      R[de].entities.push(porta('pf_' + para, tx, para, 'de_fora', label, Object.assign({ fachada, alt }, extra || {})));
      R[de].spawns['de_' + para] = { tx, ty: 10, face: 1 };
      R[para].entities.push(saida(0, de, 'de_' + para, 'Sair'));
    }
  };

  // ====================================================================================================
  // equipamento dos clãs e selos de cortesia
  // ====================================================================================================
  const P = (id, nome, slot, grau, nivel, at, cor, desc) => {
    const mul = { comum: 1, incomum: 2.2, rara: 4.5, especial: 7, lendaria: 12 }[grau];
    V.ITEMS[id] = { name: nome, type: 'equip', slot, grau, nivel, at, cor, desc, unico: true, valor: Math.round((3 + nivel * 2) * mul), preco: Math.round((3 + nivel * 2) * mul * 3) };
  };
  P('eq_couraca_coracao', 'Couraça Coração de Brasa', 'torso', 'lendaria', 18, { def: 15, vida: 34, dano: 2 }, '#8a2a24', 'Forjada na bigorna dos Boamek à imagem do Coração de Ferro de Vex. Esquenta quando o golpe vem.');
  P('eq_elmo_juramento', 'Elmo do Juramento', 'cabeca', 'especial', 17, { def: 9, vida: 18, dano: 3 }, '#9a3a30', 'Por dentro, gravado: "Força sem disciplina é selvageria."');
  P('eq_amuleto_runico', 'Amuleto Rúnico dos Seladores', 'amuleto', 'lendaria', 14, { dano: 6, vida: 14, certeiro: 2 }, '#3a7a52', 'Uma runa de selo dentro de prata verde. Quando o perigo chega, ela esfria.');
  P('eq_anel_selador', 'Anel do Selador', 'anel', 'especial', 13, { dano: 4, vida: 10 }, '#4a8a5a', 'Anel de aprendiz dos Seladores Onsep. Só se dá a quem guardou silêncio.');
  P('eq_manto_nevoa', 'Manto da Névoa Koani', 'torso', 'lendaria', 20, { def: 13, vida: 28, dano: 4 }, '#5a3a7a', 'Violeta tão escuro que parece cinza à luz do dia. Dizem que a sombra de quem usa demora a seguir.');
  P('eq_anel_espiral', 'Anel da Espiral', 'anel', 'especial', 19, { dano: 6, certeiro: 3 }, '#6a4a8a', 'Uma espiral gravada por dentro, onde só a pele vê.');
  P('eq_veste_veu', 'Veste do Véu Branco', 'torso', 'lendaria', 19, { def: 12, vida: 36 }, '#e8dcb0', 'Linho branco com fio dourado. As irmãs do Véu Branco só a dão a quem curou sem cobrar.');
  P('eq_amuleto_asas', 'Amuleto das Asas Douradas', 'amuleto', 'lendaria', 18, { vida: 24, dano: 4 }, '#e0b440', 'Duas asas de ouro fechadas sobre nada. A irmã que o deu disse: "Elas guardam o que não se diz."');
  P('eq_elmo_real', 'Elmo da Guarda Real', 'cabeca', 'lendaria', 22, { def: 12, vida: 26, dano: 4 }, '#d8b85a', 'Prata e ouro, com asas no lugar das orelhas. A Guarda Real de Vanires não empresta: confia.');
  P('eq_anel_real', 'Anel do Selo Real', 'anel', 'lendaria', 22, { dano: 8, vida: 16, certeiro: 2 }, '#e8c050', 'Um selo de cortesia do Rei Okoda. Ninguém da guarda barra quem o usa.');
  P('eq_mascara_partida', 'Máscara Partida', 'cabeca', 'lendaria', 16, { def: 9, dano: 6, certeiro: 2 }, '#2a1418', 'O símbolo dos Fozag: uma máscara partida ao meio. Por dentro, uma linha de prata costura as duas metades.');
  const icone = (cat, n) => ({ file: 'assets/equip/icones/' + cat + '/' + cat + '_' + (n < 10 ? '0' : '') + n + '.webp' });
  V.EQUIP_ATLAS = V.EQUIP_ATLAS || {};
  Object.assign(V.EQUIP_ATLAS, { eq_couraca_coracao: icone('armaduras', 33), eq_elmo_juramento: icone('capacetes', 5), eq_amuleto_runico: icone('colares', 5), eq_anel_selador: icone('aneis', 76),
    eq_manto_nevoa: icone('armaduras', 99), eq_anel_espiral: icone('aneis', 79), eq_veste_veu: icone('armaduras', 13), eq_amuleto_asas: icone('colares', 25), eq_elmo_real: icone('capacetes', 52),
    eq_anel_real: icone('aneis', 63), eq_mascara_partida: icone('capacetes', 2) });
  Object.assign(V.ITEMS, {
    selo_boamek: { name: 'Selo de Cortesia Boamek', type: 'quest', desc: 'Lacre vermelho-escuro com um martelo sobre uma bigorna. A Casa Boamek reconhece quem o carrega.' },
    selo_onsep: { name: 'Selo de Cortesia Onsep', type: 'quest', desc: 'Lacre verde-escuro com uma runa fechada em círculo. Os Seladores reconhecem quem o carrega.' },
    selo_koani: { name: 'Selo de Cortesia Koani', type: 'quest', desc: 'Lacre violeta, quase cinza, com uma espiral. Não diz de quem é. Quem precisa saber, sabe.' },
    selo_vanberk: { name: 'Selo de Cortesia Vanberk', type: 'quest', desc: 'Lacre branco com asas douradas. O Véu Branco reconhece quem o carrega.' },
    carta_koani: { name: 'Carta Lacrada sem Remetente', type: 'quest', desc: 'Lacre violeta sem brasão. Para "a Mestra dos Seladores, Fortaleza Onsep, no bosque do Oeste".' },
    resposta_onsep: { name: 'Resposta dos Seladores', type: 'quest', desc: 'Um pergaminho enrolado num fio verde. Selado com runa. Para o Mestre das Sombras, Fortaleza Koani.' },
  });

  // ====================================================================================================
  // CLÃ BOAMEK — Fortaleza Boamek, nas Planícies de Forja (saída do Terraço do Coliseu)
  // ====================================================================================================
  const fB = 'hue-rotate(-25deg) saturate(1.1) brightness(0.85)';
  npc('bm_sentinela1', 'cavaleiro', 'Sentinela Boamek Torvald', 110, fB); npc('bm_sentinela2', 'escudeiro', 'Sentinela Boamek Hilde', 104, fB);
  npc('bm_instrutor', 'comandante', 'Instrutor Brann Boamek', 112, fB); npc('bm_forjador', 'bruto', 'Mestre Forjador Hadrim Boamek', 118, fB);
  npc('bm_guardamor', 'cavaleiro', 'Guarda-Mor Ulf Boamek', 112, fB); npc('bm_kira', 'mercadora_pocoes', 'Kira Boamek, alquimista', 94, 'hue-rotate(-20deg) saturate(1.05)');
  fortaleza({
    cla: 'boamek', nome: 'Fortaleza Boamek', hub: 'bm_patio',
    entrada: { sala: 'val_d', tx: 14, label: 'Fortaleza Boamek (Planícies de Forja)', fachada: 'n_portaria_militar', alt: 300, volta: 'Terraço do Coliseu' },
    salas: {
      bm_patio: { nome: 'Fortaleza Boamek: Pátio da Forja', w: 112, ext: true, tiles: 'fortaleza', bg: 'fortaleza', audio: 'forja',
        fundo: [['torre_vigia_01', 8, 400], ['muralha_quartel_02', 22, 300], ['torre_arsenal_01', 44, 390], ['muralha_parede_01', 72, 200], ['n_quartel_torre', 84, 330], ['torre_vigia_02', 104, 400]],
        moveis: [['mobilia_estatua_08', 40, 180], ['mobilia_cabide_armas_02', 48, 120], ['mobilia_armadura_04', 51, 130], ['mobilia_bigorna_03', 55, 50], ['mobilia_barris_02', 68, 52], ['mobilia_cabide_armas_04', 97, 120]],
        ents: [{ type: 'fogueira', id: 'bm_braseiro', tx: 58, ty: 10 }, pessoa('bm_sentinela1', 7, { face: 1 }), pessoa('bm_sentinela2', 11, { face: -1 }), roda('bm_roda_portao', 9), pessoa('bm_instrutor', 76, { face: -1 }),
          { type: 'boneco', id: 'bm_boneco1', tx: 80, ty: 10 }, { type: 'boneco', id: 'bm_boneco2', tx: 84, ty: 10 },
          ponto('bm_estatua', 40, 'Ler a base da estátua', ['Um guerreiro de bronze com um martelo apoiado no ombro. Não tem nome na base: só a palavra ANCESTRAL e o Juramento da Arena.', '"Força sem disciplina é selvageria. Disciplina sem coragem é covardia. A vitória só existe se o Reino permanecer."']),
          { type: 'sign', tx: 17, ty: 10, text: 'FORTALEZA BOAMEK. Casa da Guilda dos Ferreiros e do Coliseu. Quem entra armado, entra para aprender.' }],
        gente: [['Gunnar', 'pai', 'artesao', 'Ferro-Vivo', 'ferreiro da guilda', 'Bato metal desde os oito anos. O Valkirion foi achado pelos Boamek na Era da Forja, em 845. Desde então, metal que não canta não entra nesta fortaleza.', 'Meu avô ajudou a forjar o portão do Coliseu. Cada rebite tem a marca dele. Eu passo a mão quando ninguém vê.'],
          ['Sigrid', 'mae', 'aguadeira', 'Ferro-Vivo', 'aguadeira da forja', 'Forja bebe mais água que homem. Carrego cem baldes por dia para esfriar lâmina.', 'Meu marido foi Gatuno. Quebrou o braço na segunda prova e virou ferreiro. Diz que foi a melhor coisa que lhe aconteceu. Eu concordo.'],
          ['Ivar', 'filho', 'crianca', 'Ferro-Vivo', 'filho de ferreiro', 'Eu vou ser Gatuno! Depois Sicário! Depois campeão do Torneio!', 'O instrutor Brann deixou eu segurar uma lâmina de Valkirion. Ela zumbiu na minha mão. Eu juro.'],
          ['Ragna', 'filha', 'crianca', 'Ferro-Vivo', 'filha de ferreiro', 'Os Boamek treinam os Gatunos que viram Sicários. Eu vou treinar os Gatunos que vão treinar os Sicários. É mais importante.'],
          ['Bjorn', 'pai', 'carregador', 'Martelo-Velho', 'Gatuno em treino', 'Fui recrutado no Pátio dos Aprendizes. Aqui é diferente: aqui ninguém grita. Só olham. É pior.', 'Dizem que o General Vex treinou com o General Ludo e o General Drakar. Os três juntos, aos trinta anos. Eu queria ter visto.'],
          ['Astrid', 'mae', 'mercadora', 'Martelo-Velho', 'tesoureira da guilda', 'A Guilda dos Ferreiros é a única autorizada no reino. Isso quer dizer que cada lâmina que você vê passou por nós. Ou devia.', 'Os Aron saíram daqui, sabia? Forjavam com a gente. Discordaram. Hoje vendem caro na Rua das Forjas. Ninguém aqui diz o nome deles na mesa.']],
        fala: ['Bem-vindo à Planície de Forja. Aqui o chão é quente o ano inteiro.', 'Os Boamek controlam o Coliseu e a forja. Um faz guerreiro, o outro faz arma. Os dois fazem o reino.', 'Quem entra no Coliseu jura pela arena. Quem entra na forja jura pelo metal.'] },
      bm_forja: { nome: 'Salão da Forja Viva', w: 54, ext: false, tiles: 'ferraria', audio: 'forja', dark: 0.12,
        fundo: [['fachada_parede_ferraria_01', 12, 250], ['fachada_parede_arsenal_01', 40, 250]],
        moveis: [['mobilia_lareira_04', 8, 170], ['mobilia_bigorna_05', 20, 64], ['mobilia_cabide_armas_05', 26, 120], ['mobilia_barril_02', 34, 60], ['mobilia_armadura_06', 44, 130], ['mobilia_cabide_armas_06', 48, 120]],
        ents: [{ type: 'fogueira', id: 'bm_forno', tx: 14, ty: 10 }, pessoa('bm_forjador', 30, { face: -1 }),
          ponto('bm_bigorna', 20, 'Examinar a bigorna sagrada', ['Uma bigorna negra, gasta no meio como pedra de rio. Ninguém usa: é a bigorna em que o General Vex bate nos dias de juramento.', 'Dizem que, quando ele bate, o salão inteiro canta junto. Hoje está em silêncio.']),
          ponto('bm_valkirion', 38, 'Examinar o lingote na redoma', ['Um lingote de metal claro, quase branco, debaixo de uma redoma de vidro. A placa diz: VALKIRION — ERA DA FORJA, ANO 845.', 'Zero encosta a mão no vidro. Por um instante, um zumbido baixo, como alguém cantando de boca fechada.']),
          cast('bm_cs_f1', 6), cast('bm_cs_f2', 46, true)],
        gente: [['Leif', 'pai', 'artesao', 'Brasa-Funda', 'aprendiz de forja', 'Três anos só soprando fole. Este ano o mestre deixou eu temperar. Queimei a mão. Valeu.', 'Lâmina de Valkirion tem que ouvir o nome do dono antes de esfriar. É regra. Se esquecer, ela nunca corta direito.'],
          ['Freya', 'mae', 'artesao', 'Brasa-Funda', 'gravadora de runas', 'Gravo o nome nas lâminas. Toda arma forjada aqui tem nome. Os Aron aprenderam isso conosco, depois fingiram que inventaram.']],
        fala: ['Cuidado com a brasa, garoto. Ela não sabe que você é pequeno.', 'Metal bom canta. Metal ruim reclama.'] },
      bm_salao: { nome: 'Salão do Juramento', w: 64, ext: false, tiles: 'mansao', dark: 0.1,
        fundo: [['mobilia_tapecaria_05', 10, 200], ['mobilia_tapecaria_05', 54, 200]],
        moveis: [['mobilia_lustre_03', 18, 100, { sobe: 5 }], ['mobilia_armadura_05', 24, 140], ['mobilia_trono_06', 34, 170], ['mobilia_armadura_05', 44, 140], ['mobilia_lustre_03', 48, 100, { sobe: 5 }], ['mobilia_quadro_14', 58, 80, { sobe: 2 }]],
        ents: [estand('bm_es1', 14, true), estand('bm_es2', 30), estand('bm_es3', 38), estand('bm_es4', 52, true), cast('bm_cs_s1', 6), cast('bm_cs_s2', 60, true), pessoa('bm_guardamor', 50, { face: -1 }),
          ponto('bm_trono', 34, 'Examinar o trono de ferro', ['Um trono de ferro escuro com braços em forma de martelo. Ao lado, um suporte vazio, do tamanho de um homem.', 'A placa: "SOLKAR". O martelo divino do General Vex não fica aqui quando ele não está. Hoje, não está.']),
          ponto('bm_coracao', 24, 'Examinar a armadura', ['Uma réplica da armadura "Coração de Ferro", de Vex Boamek. A original, dizem, foi feita com um pedaço de cada lâmina quebrada no Coliseu.']),
          ponto('bm_quadro', 58, 'Olhar o quadro', ['Um retrato de família: um homem enorme de barba ruiva, uma mulher de olhar firme e dois meninos. A placa diz "Halra Boamek, que nos deixou cedo".', 'Embaixo, escrito pequeno, a lápis: "Draven, o Punho da Ordem, campeão do Torneio".'])],
        fala: ['Este salão só abre aberto no dia do Juramento. Hoje abriu porque a Casa recebe visita.', 'O General Vex legitima os ranks de missão da Ordem. Nada sobe de rank sem passar por ele.'] },
      bm_ala: { nome: 'Ala das Famílias Boamek', w: 56, ext: false, tiles: 'residencia',
        moveis: [['mobilia_cama_dossel_02', 8, 110], ['mobilia_comoda_04', 13, 70], ['mobilia_mesa_jantar_03', 20, 60], ['mobilia_estante_05', 33, 120], ['mobilia_mesa_mapa_03', 38, 70], ['mobilia_vaso_06', 42, 60], ['mobilia_prateleira_05', 46, 110]],
        ents: [{ type: 'fogueira', id: 'bm_lareira', tx: 26, ty: 10 }, pessoa('bm_kira', 40, { face: -1 }),
          ponto('bm_porta_varann', 51, 'Examinar a porta trancada', ['Uma porta pesada com uma marca de queimado do lado de dentro, como se o fogo tivesse tentado sair.', 'Na placa: "Varann Boamek". Embaixo, recente, alguém escreveu: "Ainda não."'])],
        gente: [['Erik Boamek', 'pai', 'carregador', 'Boamek', 'primo do General', 'Sou primo do General Vex. Primo de terceiro grau, o que aqui quer dizer que eu limpo as armaduras dos primos de primeiro.', 'Na Guerra Civil dos Clãs, em 702, os Boamek forjaram para todo mundo. Depois cobraram de todo mundo. Assim nasceu a nossa fortuna.'],
          ['Inga Boamek', 'mae', 'mercadora', 'Boamek', 'senhora da ala', 'A Kira passa a noite com os frascos dela. Desde que o tio Varann sumiu no Fogo da Alma, ela quer entender o que ele queria. Eu peço para ela não entender demais.'],
          ['Sven Boamek', 'filho', 'crianca', 'Boamek', 'filho da Casa', 'O primo Draven é o capitão do Coliseu! Ele me ensinou a fechar o punho. Doeu. Foi bom.'],
          ['Liv Boamek', 'filha', 'crianca', 'Boamek', 'filha da Casa', 'Tem uma porta aqui que ninguém abre. Às vezes ela está quente. Eu encosto o ouvido e não ouço nada. Isso é o que dá medo.']],
        fala: ['Família Boamek janta junta, briga junta e treina junta. É o único jeito de sobreviver a ela.'] },
    },
    portas: [['bm_patio', 30, 'bm_forja', 'Salão da Forja Viva', 'n_casa_baixa_armas', 250], ['bm_patio', 64, 'bm_salao', 'Salão do Juramento', 'n_portal_gotico_marrom', 300], ['bm_patio', 92, 'bm_ala', 'Ala das Famílias', 'n_casa_torre_pedra', 290]],
  });

  // ====================================================================================================
  // CLÃ ONSEP — Fortaleza Onsep, no Bosque dos Selos (depois do Alto do Junco, no Oeste)
  // ====================================================================================================
  const fO = 'hue-rotate(95deg) saturate(0.8) brightness(0.85)';
  npc('on_sentinela1', 'lamina', 'Sentinela Onsep Ayra', 102, fO); npc('on_sentinela2', 'escudeiro', 'Sentinela Onsep Teodric', 104, fO);
  npc('on_mestra', 'herbalista', 'Mestra Seladora Ilsa Onsep', 98, 'hue-rotate(80deg) saturate(0.85)'); npc('on_monge', 'senhor_aldeia', 'Mestre Halven Onsep, do Taijutsu', 100, 'hue-rotate(80deg) saturate(0.8)');
  fortaleza({
    cla: 'onsep', nome: 'Fortaleza Onsep', hub: 'on_bosque',
    entrada: { sala: 'rw_v4', tx: null, label: 'Bosque dos Selos (Fortaleza Onsep)', volta: 'Alto do Junco' },
    salas: {
      on_bosque: { nome: 'Fortaleza Onsep: Bosque dos Selos', w: 112, ext: true, tiles: 'estrada', bg: 'floresta', audio: 'estrada_verde', dark: 0.14, nevoa: '60,110,80',
        fundo: [['torre_gotica_01', 52, 330], ['muralha_aqueduto_01', 62, 260], ['torre_gotica_03', 80, 360], ['n_claustro_gotico', 96, 420], ['torre_gotica_02', 108, 400]],
        moveis: [['mobilia_estatua_09', 16, 150], ['mobilia_coluna_03', 24, 160], ['mobilia_coluna_03', 32, 160], ['mobilia_estatua_10', 40, 150]],
        ents: [pessoa('on_sentinela1', 56, { face: -1 }), pessoa('on_sentinela2', 59, { face: 1 }), roda('on_roda_portao', 57),
          ponto('on_pedras', 24, 'Examinar as pedras rúnicas', ['Duas colunas de pedra com runas que brilham verde quando a sombra das folhas passa por cima.', 'Uma placa: "Daqui em diante, o Selo te vê." Zero sente as costas arrepiarem e não sabe por quê.']),
          ponto('on_estatua', 40, 'Ler a base da estátua', ['Um homem descalço, de mãos abertas, olhos fechados. A base diz: "O Gai de Vanires. Oitavo Pulso."', 'Embaixo, menor: "Drakar Onsep, General da Ordem. Ele não precisa de arma. Ele é a arma."']),
          { type: 'sign', tx: 8, ty: 10, text: 'BOSQUE DOS SELOS. Terras do Clã Onsep. Silêncio é respeito.' }],
        gente: [['Rowan', 'pai', 'lavrador', 'Musgo', 'guarda-florestal', 'Os Onsep moram perto da floresta porque runa gosta de raiz. Pelo menos foi o que me disseram quando me contrataram.', 'Já vi um Selador fechar um portal pequeno com dois dedos. O ar ficou com gosto de moeda.'],
          ['Elin', 'mae', 'aguadeira', 'Musgo', 'colhedora de casca', 'Colho casca de árvore velha para a tinta das runas. Só árvore com mais de cem anos serve. As novas não lembram de nada.'],
          ['Pim', 'filho', 'crianca', 'Musgo', 'filho do guarda', 'Eu brinco de Selador: desenho um círculo no chão e ninguém pode entrar. O meu cachorro entra.']],
        fala: ['Fala baixo. Aqui a floresta escuta.', 'Os Onsep são os Seladores do reino. Runas, selos, portais. Se tem uma porta que não deve abrir, foi um Onsep que fechou.'] },
      on_salao: { nome: 'Salão dos Selos', w: 58, ext: false, tiles: 'biblioteca', dark: 0.18, nevoa: '60,120,90',
        moveis: [['mobilia_estante_06', 7, 130], ['mobilia_mesa_mapa_05', 13, 70], ['mobilia_tapecaria_07', 20, 190, { sobe: 1 }], ['mobilia_trono_02', 28, 150], ['mobilia_tapecaria_07', 36, 190, { sobe: 1 }], ['mobilia_escrivaninha_04', 42, 80], ['mobilia_estante_06', 50, 130], ['mobilia_lustre_06', 28, 90, { sobe: 5 }]],
        ents: [cast('on_cs1', 4), cast('on_cs2', 54, true), pessoa('on_mestra', 45, { face: -1 }),
          ponto('on_trono', 28, 'Examinar o assento vazio', ['Um assento de pedra verde sem encosto, para sentar de pernas cruzadas. É o lugar do General Drakar quando vem ao Salão.', 'Na pedra, gasto: oito marcas, como oito batidas de coração.']),
          ponto('on_bracelete', 13, 'Examinar a mesa de mapas', ['Sobre o mapa do reino, um bracelete de metal com runas que mudam de lugar quando ninguém olha. Uma réplica do Bracelete Rúnico, diz a etiqueta.', 'No mapa, um círculo vermelho fundo no subsolo da capital: "Ynthar — selado pelos Onsep, com metal negro Boamek. Nunca reabrir."']),
          ponto('on_livro', 42, 'Ler o livro aberto', ['Um livro de leis dos Seladores, aberto numa página marcada:', '"Nenhuma runa deve ser escrita fora dos templos ou das casas de selo. Runa solta é porta aberta."', '"O Espelho dos Onsep não é para ser olhado duas vezes."'])],
        fala: ['A Guilda dos Seladores é dos Onsep há trezentos anos. Ninguém mais tem a mão firme o bastante.', 'Ki e Taijutsu primeiro. Runa depois. Quem não controla o próprio corpo não controla um selo.'] },
      on_ala: { nome: 'Casas da Floresta', w: 52, ext: false, tiles: 'mansao', dark: 0.14,
        moveis: [['mobilia_cama_dossel_03', 8, 110], ['mobilia_tapecaria_07', 14, 180, { sobe: 1 }], ['mobilia_mesa_jantar_04', 22, 60], ['mobilia_vaso_07', 30, 60], ['mobilia_estante_04', 36, 120], ['mobilia_lustre_05', 22, 90, { sobe: 5 }]],
        ents: [{ type: 'fogueira', id: 'on_lareira', tx: 27, ty: 10 }, pessoa('on_monge', 44, { face: -1 })],
        gente: [['Kalin Onsep', 'pai', 'artesao', 'Onsep', 'selador da Casa', 'Desenho a mesma runa todo dia, mil vezes. No dia em que ela sair errada, alguém morre. Por isso, mil vezes.', 'O capitão Kaisen Onsep passou aqui no inverno. Não falou nada a noite inteira. Foi a melhor visita do ano.'],
          ['Mira Onsep', 'mae', 'mercadora', 'Onsep', 'senhora da Casa', 'Os Onsep dizem pouco. Quando dizem, escreve. É assim que os nossos avós guardaram a história: em silêncio e em papel.', 'Os Koani dizem que guardam segredos. Nós guardamos portas. Às vezes é a mesma coisa.'],
          ['Tavi Onsep', 'filho', 'crianca', 'Onsep', 'filho da Casa', 'Hoje eu fiquei uma hora sem falar! O mestre disse que amanhã são duas. Eu vou explodir.'],
          ['Wren Onsep', 'filha', 'crianca', 'Onsep', 'filha da Casa', 'A vó disse que existe um espelho que mostra a morte da gente. Eu perguntei se mostra a morte boa ou a ruim. Ela riu e não respondeu.']],
        fala: ['Silêncio é respeito. Mas se quiser conversar, a gente conversa baixinho.'] },
      on_silencio: { nome: 'Sala do Silêncio', w: 36, ext: false, tiles: 'catedral', dark: 0.45, nevoa: '40,80,60',
        moveis: [['mobilia_espelho_05', 20, 170], ['mobilia_incensario_03', 13, 90], ['mobilia_incensario_03', 27, 90]],
        ents: [ponto('on_espelho', 20, 'Olhar o espelho coberto', ['Um espelho alto, coberto por um pano verde. Ninguém proíbe tirar o pano. Ninguém tira.', 'Zero levanta só a ponta. Vê o próprio olho. Ele parece mais velho. Baixa o pano.'], { faz: { flag: 'ovo_espelho_onsep' } })],
        fala: [] },
    },
    portas: [['on_bosque', 70, 'on_salao', 'Salão dos Selos', 'n_portal_runico', 300], ['on_bosque', 88, 'on_silencio', 'Sala do Silêncio', 'igreja_capela_03', 220], ['on_bosque', 100, 'on_ala', 'Casas da Floresta', 'n_portal_gotico_marrom', 300]],
  });

  // ====================================================================================================
  // CLÃ VANIRES — Castelo Real (pela Grande Praça Central)
  // ====================================================================================================
  const fR = 'sepia(0.35) saturate(1.3) brightness(1.05)';
  npc('cv_guarda1', 'cavaleiro', 'Guarda Real Aldric', 112, fR); npc('cv_guarda2', 'cavaleiro', 'Guarda Real Severina', 108, fR);
  npc('cv_guarda3', 'escudeiro', 'Guarda Real Otto', 106, fR); npc('cv_camareiro', 'senhor_aldeia', 'Camareiro-Mor Bertram', 100, 'sepia(0.2) saturate(1.1)');
  npc('cv_cronista', 'herbalista', 'Cronista Real Ysolde', 96, 'sepia(0.25)'); npc('cv_jardineiro', 'fazendeiro', 'Mestre Jardineiro Oswin', 100);
  fortaleza({
    cla: 'vanires', nome: 'Castelo Real de Vanires', hub: 'cv_esplanada',
    entrada: { sala: 'vf_praca', tx: 60, label: 'Avenida Real (Castelo de Vanires)', fachada: 'n_arco_triunfal', alt: 250, volta: 'Grande Praça Central' },
    salas: {
      cv_esplanada: { nome: 'Castelo Real: Esplanada', w: 132, ext: true, tiles: 'cidade_alta', bg: 'valfendra_dia',
        fundo: [['torre_vigia_02', 10, 420], ['muralha_quartel_02', 22, 300], ['torre_relogio_02', 34, 410], ['n_torre_portao', 46, 330], ['n_portao_castelo', 66, 370], ['n_torre_portao', 86, 330], ['torre_relogio_02', 98, 410], ['muralha_quartel_02', 110, 300], ['torre_vigia_02', 122, 420]],
        moveis: [['mobilia_estatua_09', 26, 170], ['mobilia_vaso_08', 40, 70], ['mobilia_vaso_08', 92, 70], ['mobilia_estatua_10', 106, 170]],
        ents: [{ type: 'water', id: 'cv_fonte', tx: 52, ty: 10, label: 'Fonte Real' }, { type: 'water', id: 'cv_fonte2', tx: 80, ty: 10, label: 'Fonte Real' },
          pessoa('cv_guarda1', 60, { face: 1 }), pessoa('cv_guarda2', 72, { face: -1 }), roda('cv_roda_portao', 66), pessoa('cv_guarda3', 18, { face: 1 }),
          ponto('cv_estatua_rei', 26, 'Ler a base da estátua', ['Um rei de pedra com uma espada larga apoiada à frente, as duas mãos no punho. "OKODA VANIRES, REI DE VANIRES, CONTROLADOR DA ORDEM DOS SICÁRIOS."', 'Quem passa toca o pé da estátua. O bronze ali está claro de tanto ser tocado.']),
          ponto('cv_estatua_fund', 106, 'Ler a base da estátua', ['Uma mulher de pedra com uma coroa simples e um livro aberto. "A FUNDADORA. Dela vem o nome desta casa e a lei de que o rei serve ao reino."', 'O nome dela foi raspado da pedra há muito tempo e nunca mais gravado. Os guias dizem que é por respeito.']),
          { type: 'sign', tx: 6, ty: 10, text: 'CASTELO REAL DE VANIRES. A Esplanada é aberta ao povo do nascer ao pôr do sol. O Salão das Audiências, aos visitantes de bem. A Sala do Trono, a quem for chamado.' }],
        gente: [['Lady Morgana Valcourt', 'mae', 'mercadora', 'Valcourt', 'dama da corte', 'Venho à Esplanada todo dia para ser vista. Ser vista no castelo é metade do trabalho de uma família nobre. A outra metade é não ser vista em outros lugares.', 'A princesa Jade passeia com o lobo Wyrd nos jardins. O lobo é maior que um cavalo. A princesa é mais assustadora.'],
          ['Sir Edmund Valcourt', 'pai', 'mascate', 'Valcourt', 'nobre da corte', 'Os clãs têm fortaleza; nós, da corte, temos castelo emprestado. Cada família tem um quarto aqui, e briga por ele há cem anos.', 'O príncipe Liam saiu em missão externa. Guerreiro sagrado, dizem. Quando volta, o castelo fica mais quieto, como se até as paredes ficassem em posição de sentido.'],
          ['Tomás', 'filho', 'crianca', 'Pajens', 'pajem do castelo', 'Sou pajem! Carrego recado de um lado para o outro o dia inteiro. Uma vez carreguei um para a sala do conselho. Não li. Quase li.'],
          ['Bianca', 'filha', 'crianca', 'Pajens', 'pajem do castelo', 'O Camareiro-Mor sabe o nome de todo mundo que entra. Até o meu. Até o do meu gato.'],
          ['Gaspard', 'avo', 'velho', 'Guarda-Velha', 'veterano da Guarda Real', 'Servi três décadas na Guarda Real. Vi o Rei Okoda jovem, antes da coroa pesar. Ele ria. Hoje ri só com a princesa.', 'Vi o Rei Okoda assinar a licença que deixou o General Ludo Fozag fundar a Ordem dos Sicários. Uma noite de papel e tinta. Depois disso, os clãs pararam de se matar na rua.']],
        fala: ['Bem-vindo à Esplanada Real. Não corra, não grite, não toque nos guardas.', 'O rei é chamado de Rei dos Sicários. Não porque mata: porque comanda quem mata.'] },
      cv_salao: { nome: 'Salão das Audiências', w: 74, ext: false, tiles: 'mansao', dark: 0.06,
        fundo: [['mobilia_vitral_07', 12, 220, { sobe: 1 }], ['mobilia_vitral_07', 36, 220, { sobe: 1 }], ['mobilia_vitral_07', 60, 220, { sobe: 1 }]],
        moveis: [['mobilia_lustre_08', 12, 110, { sobe: 5 }], ['mobilia_lustre_08', 36, 110, { sobe: 5 }], ['mobilia_lustre_08', 60, 110, { sobe: 5 }], ['mobilia_coluna_07', 6, 220], ['mobilia_coluna_07', 24, 220], ['mobilia_coluna_07', 48, 220],
          ['mobilia_coluna_07', 68, 220], ['mobilia_armadura_09', 18, 140], ['mobilia_armadura_09', 30, 140], ['mobilia_poltrona_06', 42, 80], ['mobilia_poltrona_06', 54, 80], ['mobilia_relogio_alto_01', 64, 140]],
        ents: [estand('cv_es1', 9, true), estand('cv_es2', 21), estand('cv_es3', 51), estand('cv_es4', 65, true), cast('cv_cs1', 15, true), cast('cv_cs2', 57, true), pessoa('cv_camareiro', 40, { face: -1 }),
          ponto('cv_conselho', 30, 'Ler o quadro do Conselho Real', ['Um quadro de madeira dourada com os nomes do Conselho Real, em letras de prata:', '"Okoda Vanires, Rei. Os quatro Generais da Ordem: Fozag, Koani, Onsep, Boamek. O Grão-Liturgista de Vanberk. O Conselheiro Caelthas Rennivar."', 'Há espaço para mais um nome, embaixo. Vazio, com a madeira mais clara, como se um nome tivesse saído dali.'])],
        gente: [['Delegado Fennick', 'pai', 'mascate', 'Delegações', 'enviado do Clã Aron', 'Os Aron vendem as armas mais caras do reino e mesmo assim esperam três horas por uma audiência. O rei faz todo mundo esperar. É política.'],
          ['Dona Celestine', 'mae', 'mercadora', 'Delegações', 'enviada da Casa Vanberk', 'Trago a bênção do Grão-Liturgista para o rei toda lua nova. O rei agradece sem levantar os olhos do papel. Bento diz que é sinal de fé.'],
          ['Mestre Corvin', 'avo', 'velho', 'Escrivães', 'escrivão da corte', 'Escrevo tudo o que se diz neste salão. Tudo mesmo. Até o que o rei manda não escrever. Esse eu escrevo em outro livro.']],
        fala: ['Silêncio no Salão. O Camareiro-Mor anota quem fala alto.'] },
      cv_galeria: { nome: 'Galeria dos Reis', w: 62, ext: false, tiles: 'biblioteca', dark: 0.1,
        moveis: [['mobilia_quadro_20', 8, 110, { sobe: 2 }], ['mobilia_quadro_06', 16, 110, { sobe: 2 }], ['mobilia_quadro_22', 24, 110, { sobe: 2 }], ['mobilia_quadro_21', 32, 110, { sobe: 2 }], ['mobilia_quadro_23', 40, 110, { sobe: 2 }],
          ['mobilia_relicario_06', 54, 120], ['mobilia_lustre_07', 20, 100, { sobe: 5 }], ['mobilia_lustre_07', 44, 100, { sobe: 5 }]],
        ents: [pessoa('cv_cronista', 57, { face: -1 }), cast('cv_cs3', 4), cast('cv_cs4', 36, true),
          ponto('cv_r1', 8, 'Olhar o primeiro retrato', ['O retrato mais antigo, escurecido. Um rei sem coroa, só com um livro. A placa diz: "O que fundou o reino e a Ordem." O nome está coberto por uma faixa de veludo.']),
          ponto('cv_r2', 24, 'Olhar o retrato', ['Um rei jovem com uma espada que brilha dourada: "Okoda Vanires, no dia da coroação. A Lâmina Real e a Jürkan, a espada do rei."', 'A Cronista diz que a Jürkan só sai da bainha para selar decreto ou cabeça.']),
          ponto('cv_r3', 40, 'Olhar o retrato', ['Dois jovens lado a lado: uma moça de cabelo escuro com a mão sobre a cabeça de um lobo enorme, e um rapaz de armadura de prata.', '"Jade Vanires, herdeira, e o lobo Wyrd. Liam Vanires, guerreiro sagrado do Código de Prata: um golpe só é justo se não falhar."']),
          ponto('cv_r4', 48, 'Olhar o último retrato', ['Um quadro vazio, só a moldura dourada e o fundo vermelho. A placa: "Ao próximo."', 'A Cronista: "Toda galeria real tem um. Lembra ao rei que ele é só um da fila."']),
          ponto('cv_relicario', 54, 'Examinar o relicário', ['Atrás do vidro, uma placa de pedra com um selo gravado, gasto: um círculo dentro de outro, dentro de outro.', '"Cópia do Selo Primordial. Os Vanires guardam o selamento que mantém o reino de pé." Ninguém explica o que ele sela.'])],
        fala: ['Cada retrato aqui custou uma guerra. Alguns, duas.'] },
      cv_trono: { nome: 'Sala do Trono', w: 54, ext: false, tiles: 'mansao', dark: 0.04,
        fundo: [['mobilia_rosacea_04', 27, 200, { sobe: 3 }], ['mobilia_tapecaria_09', 10, 210, { sobe: 1 }], ['mobilia_tapecaria_09', 44, 210, { sobe: 1 }]],
        moveis: [['mobilia_coluna_06', 6, 230], ['mobilia_coluna_06', 18, 230], ['mobilia_trono_08', 27, 190], ['mobilia_coluna_06', 36, 230], ['mobilia_coluna_06', 48, 230], ['mobilia_lustre_08', 27, 110, { sobe: 6 }], ['mobilia_armadura_09', 22, 140], ['mobilia_armadura_09', 32, 140]],
        ents: [estand('cv_es5', 13, true), estand('cv_es6', 41, true), cast('cv_cs5', 3, true), cast('cv_cs6', 51, true),
          ponto('cv_trono_vazio', 27, 'Examinar o trono', ['O trono de Vanires: ouro velho sobre pedra negra, alto demais para uma pessoa só. Ao lado, um suporte de espada vazio.', 'O rei está no conselho e a Jürkan vai com ele. O lugar dela no suporte tem a forma exata da lâmina, como uma sombra.', 'Um guarda sussurra: "Você foi chamado. Pouca gente da sua idade pisou aqui. Lembre disso."'])],
        fala: [] },
      cv_jardim: { nome: 'Jardins Reais', w: 70, ext: true, tiles: 'fazenda', bg: 'fazenda_campos', audio: 'estrada_verde',
        moveis: [['mobilia_estatua_04', 12, 140], ['mobilia_vaso_08', 20, 70], ['mobilia_banco_04', 26, 40], ['torre_poco_01', 36, 150], ['mobilia_banco_04', 46, 40, { face: -1 }], ['mobilia_vaso_08', 52, 70], ['mobilia_estatua_07', 60, 150]],
        ents: [{ type: 'water', id: 'cv_fonte_jardim', tx: 36, ty: 10, label: 'Fonte dos Jardins' }, pessoa('cv_jardineiro', 30, { face: 1 }),
          ponto('cv_canil', 64, 'Examinar o portão de ferro', ['Um portão de ferro alto, com marcas de garra do lado de dentro. Lá no fundo, um rosnado baixo, como trovão longe.', 'Uma placa: "Wyrd. Não alimentar. Não olhar nos olhos. Não correr." Zero não corre. Por pouco.'])],
        gente: [['Lise', 'mae', 'aguadeira', 'Jardineiros', 'jardineira', 'Planto flor branca porque a princesa Jade gosta. Planto flor vermelha porque o rei gosta. O lobo pisa nas duas.'],
          ['Benno', 'filho', 'crianca', 'Jardineiros', 'filho da jardineira', 'Eu vi o lobo Wyrd! Ele bocejou e eu caí sentado. A princesa riu. Valeu a pena.']],
        fala: ['Os jardins são do rei, mas as flores são da gente que planta.'] },
    },
    portas: [['cv_esplanada', 66, 'cv_salao', 'Salão das Audiências', 'mobilia_porta_22', 190], ['cv_esplanada', 114, 'cv_jardim', 'Jardins Reais', 'n_arco_pedra', 260], ['cv_salao', 70, 'cv_galeria', 'Galeria dos Reis', 'n_portal_gotico', 260],
      ['cv_salao', 4, 'cv_trono', 'Sala do Trono', 'n_portal_gotico_grade', 300, { se: { flag: 'audiencia_real' }, texto: 'Dois guardas cruzam as lanças. "A Sala do Trono é para quem foi chamado. Fale com o Camareiro-Mor."' }]],
  });

  // ====================================================================================================
  // CLÃ KOANI — Fortaleza Koani (pelo Bairro Alto, perto do castelo, não colado)
  // ====================================================================================================
  const fK = 'hue-rotate(230deg) saturate(0.7) brightness(0.8)';
  npc('ko_sentinela1', 'lamina', 'Sombra Koani Veyra', 102, fK); npc('ko_sentinela2', 'recruta', 'Sombra Koani Dace', 98, fK);
  npc('ko_mestre', 'senhor_aldeia', 'Mestre das Sombras Ezen Koani', 100, 'hue-rotate(230deg) saturate(0.6) brightness(0.85)'); npc('ko_arquivista', 'herbalista', 'Arquivista Noor Koani', 96, 'hue-rotate(220deg) saturate(0.6)');
  fortaleza({
    cla: 'koani', nome: 'Fortaleza Koani', hub: 'ko_jardim',
    entrada: { sala: 'vf_alto', tx: 36, label: 'Fortaleza Koani (Jardim das Névoas)', fachada: 'mansao_escura_01', alt: 270, volta: 'Bairro Alto' },
    salas: {
      ko_jardim: { nome: 'Fortaleza Koani: Jardim das Névoas', w: 96, ext: true, tiles: 'cidade_alta', bg: 'valfendra_noite', dark: 0.32, nevoa: '90,70,120',
        fundo: [['torre_gotica_02', 10, 410], ['mansao_gotica_05', 30, 420], ['torre_gotica_03', 50, 370], ['n_casarao_pedra', 72, 340], ['torre_gotica_02', 90, 410]],
        moveis: [['mobilia_estatua_02', 20, 150], ['mobilia_vaso_04', 40, 60], ['mobilia_vaso_04', 60, 60], ['mobilia_estatua_01', 82, 150]],
        ents: [pessoa('ko_sentinela1', 15, { face: 1 }), pessoa('ko_sentinela2', 25, { face: -1 }), roda('ko_roda', 20),
          ponto('ko_estatua', 20, 'Examinar a estátua', ['Um vulto de pedra coberto por um manto. Sem rosto, sem nome. Na base, só uma espiral gravada.', 'A sombra da estátua não bate com a luz. Zero olha duas vezes. Bate, sim. Deve ter sido impressão.']),
          ponto('ko_estatua2', 82, 'Examinar a estátua', ['Uma mulher de pedra com as mãos juntas em oração e uma serpente de névoa em volta dos ombros.', 'Na base: "Alyssara. Que a sacerdotisa guarde a casa do Julgador das Trevas."']),
          { type: 'sign', tx: 6, ty: 10, text: 'Uma placa sem brasão: "Visitas, pelo portão da frente. Os outros, vocês já sabem por onde."' }],
        gente: [['Silas Morrow', 'pai', 'mascate', 'Morrow', 'mensageiro da Casa', 'Levo cartas sem saber o que dizem. Os Koani pagam bem e pedem pouco: só que eu esqueça para onde fui.', 'Dizem que os Koani têm olhos em todos os reinos vizinhos. Uma vez, num porto do outro lado do mar, um estranho me chamou pelo nome. Ele era Koani.'],
          ['Nell Morrow', 'mae', 'aguadeira', 'Morrow', 'criada dos jardins', 'Trabalho aqui há vinte anos e nunca ouvi um Koani levantar a voz. Quando eles ficam bravos, ficam mais quietos. É assim que eu sei.'],
          ['Jory', 'filho', 'crianca', 'Morrow', 'filho do mensageiro', 'Brinquei de esconde-esconde com um menino Koani. Ele ganhou todas. Uma vez estava atrás de mim o tempo todo.'],
          ['Velho Abner', 'avo', 'velho', 'Abner', 'porteiro antigo', 'Os Koani são um clã muito antigo. Estavam aqui antes de muitos clãs terem nome. Viram os Minaga de perto. Sobreviveram a tudo, inclusive ao que veio depois.', 'Os Koani não esquecem nada. Têm arquivo de coisa que o próprio rei acha que ninguém sabe.']],
        fala: ['Nunca atravesse sua própria sombra com a lâmina. É a primeira coisa que se ensina aqui.', 'Os Koani são a inteligência do reino. Sabem dos outros reinos, sabem dos clãs, sabem de você.', 'Monstro se combate com espada. O resto, com informação.'] },
      ko_salao: { nome: 'Salão das Sombras', w: 60, ext: false, tiles: 'mansao', dark: 0.3, nevoa: '80,60,110',
        fundo: [['mobilia_tapecaria_08', 14, 200, { sobe: 1 }], ['mobilia_tapecaria_08', 46, 200, { sobe: 1 }]],
        moveis: [['mobilia_lustre_04', 18, 100, { sobe: 5 }], ['mobilia_trono_07', 30, 160], ['mobilia_lustre_04', 42, 100, { sobe: 5 }], ['mobilia_mesa_mapa_07', 22, 70], ['mobilia_poltrona_08', 38, 80], ['mobilia_relogio_alto_01', 54, 140]],
        ents: [cast('ko_cs1', 6, true), cast('ko_cs2', 52, true), pessoa('ko_mestre', 36, { face: -1 }),
          ponto('ko_tapecaria', 14, 'Examinar a tapeçaria', ['Uma tapeçaria violeta com uma espiral prateada que parece girar quando se olha de lado. É o selo da Casa Koani.', 'Embaixo, em fio cinza, quase invisível: um rosto de chifres e uma mulher de véu, de costas um para o outro. Nokarion, o Sombrasférico, e Khalira, dizem os que sabem. Ninguém aqui diz em voz alta.']),
          ponto('ko_trono', 30, 'Examinar a cadeira alta', ['Uma cadeira alta de madeira negra, sem dourado nenhum. É do General Rokan Koani, o Julgador das Trevas.', 'Nos braços, gravadas, serpentes de névoa. A Devoradora da Névoa, a técnica do General, tem a forma delas.']),
          ponto('ko_mapa', 22, 'Examinar o mapa', ['Um mapa de reinos que Zero nunca ouviu falar, cheio de alfinetes violeta. Alguns alfinetes estão dentro de Vanires: na Fortaleza Fozag, no Coliseu, na Catedral, no castelo.', 'Um alfinete está espetado no deserto do Sul, sozinho, e tem uma fita preta amarrada.'])],
        fala: ['O General está fora. O General está sempre fora. É assim que ele está em todo lugar.', 'O herdeiro da Casa fez voto de silêncio por cinco anos. Aprendeu mais calado do que nós todos falando.'] },
      ko_arquivo: { nome: 'Arquivo dos Sussurros', w: 50, ext: false, tiles: 'biblioteca', dark: 0.35, nevoa: '70,60,100',
        moveis: [['mobilia_estante_07', 6, 140], ['mobilia_estante_08', 11, 140], ['mobilia_escrivaninha_06', 18, 80], ['mobilia_estante_07', 26, 140], ['mobilia_estante_08', 31, 140], ['mobilia_estante_07', 38, 140], ['mobilia_escrivaninha_07', 44, 80]],
        ents: [pessoa('ko_arquivista', 22, { face: 1 }), cast('ko_cs3', 15), cast('ko_cs4', 41, true),
          ponto('ko_dossie_fozag', 31, 'Ler a pasta "FOZAG"', ['Uma pasta grossa, com lacre violeta. Dentro, a maior parte está riscada a tinta preta. O que dá para ler:', '"...a marcha do Sul chegou na mesma noite que a horda..." "...o General Fozag requisitou o Quartel Sagrado três dias DEPOIS..." "...o pacto (?)..."', 'Na última página, uma anotação em letra pequena: "Não arquivar. Lembrar."'], { faz: { flag: 'ovo_dossie_koani' } }),
          ponto('ko_dossie_minaga', 38, 'Ler a pasta "MINAGA"', ['A pasta mais antiga do arquivo. O papel é tão velho que esfarela nas bordas. Os Koani estavam aqui antes de muitos clãs, e a pasta começa antes da queda.', '"Linhagem de olhos dourados. Guarda do Quartel Sagrado. Frenesi: não documentar fora deste arquivo."', 'A última folha foi arrancada. Sobrou só a costura.']),
          ponto('ko_dossie_reinos', 6, 'Ler as pastas dos reinos vizinhos', ['Pastas e pastas com nomes de reinos, portos e generais de outros exércitos. Movimentos de tropas, casamentos, dívidas, traições.', 'Uma pasta tem só uma palavra na capa: "NÓS". Está vazia. Ou foi esvaziada.'])],
        fala: ['Tudo que alguém já tentou esconder em Vanires passou por esta sala. Inclusive o que ainda não foi escondido.'] },
      ko_ala: { nome: 'Ala da Família Koani', w: 50, ext: false, tiles: 'mansao', dark: 0.22,
        moveis: [['mobilia_cama_dossel_04', 8, 110], ['mobilia_comoda_07', 13, 70], ['mobilia_mesa_jantar_02', 22, 60], ['mobilia_altar_03', 32, 90], ['mobilia_incensario_05', 35, 90], ['mobilia_estante_04', 42, 120]],
        ents: [{ type: 'fogueira', id: 'ko_lareira', tx: 27, ty: 10 },
          ponto('ko_altar', 32, 'Examinar o pequeno altar', ['Um altar de pedra violeta com velas apagadas e uma fita cinza. É de Alyssara, a sacerdotisa da Casa.', 'Ao lado, um bilhete com letra de menina: "Mãe, no Templo das Névoas não deixam ter vela. Acende uma por mim." A vela do meio está mais gasta que as outras.'])],
        gente: [['Darian Koani', 'pai', 'mascate', 'Koani', 'primo da Casa', 'Somos ricos e antigos. A riqueza a gente explica; a antiguidade, ninguém pergunta.', 'Meu pai dizia que os Koani têm uma maldição tatuada no corpo e uma bênção escondida no sangue. Eu nunca soube qual é qual.'],
          ['Selene Koani', 'mae', 'mercadora', 'Koani', 'senhora da Casa', 'Nas festas da corte, as outras casas me abraçam e contam os segredos delas. Elas acham que é amizade. É arquivo.'],
          ['Ravi Koani', 'filho', 'crianca', 'Koani', 'filho da Casa', 'Eu sei andar sem fazer barulho nenhum! Meu pai só me ouviu chegar quando eu quis.'],
          ['Ione Koani', 'filha', 'crianca', 'Koani', 'filha da Casa', 'A prima Sariel foi para o Templo das Névoas. Lá não pode falar alto, nem acender vela, nem ter medo. Eu ia ter medo.']],
        fala: ['Em casa Koani, ninguém pergunta onde você estava. Já sabem.'] },
    },
    portas: [['ko_jardim', 48, 'ko_salao', 'Salão das Sombras', 'n_portal_gotico_grade', 300], ['ko_salao', 46, 'ko_arquivo', 'Arquivo dos Sussurros', 'fachada_portal_04', 280,
      { se: [{ missao: 'KO1', estado: 'ativa' }, { missao: 'KO1', estado: 'feita' }], texto: 'Um Koani encosta no batente sem barulho: "O Arquivo é para quem já trabalhou para a Casa. Fale com o Mestre das Sombras."' }],
      ['ko_jardim', 70, 'ko_ala', 'Ala da Família Koani', 'mobilia_porta_02', 160]],
  });

  // ====================================================================================================
  // CLÃ VANBERK — Adro de Aurea-Thal e a Catedral de Vanberk (pelo Bairro Alto)
  // ====================================================================================================
  const fV = 'sepia(0.15) saturate(0.6) brightness(1.15)';
  npc('vb_irma', 'mulher_jarra', 'Irmã Celina, do Véu Branco', 94, 'saturate(0.4) brightness(1.15)'); npc('vb_monge', 'herbalista', 'Irmão Anselm, bibliotecário', 96, 'saturate(0.4) brightness(1.1)');
  npc('vb_guarda1', 'cavaleiro', 'Guarda do Templo Lucan', 110, fV); npc('vb_guarda2', 'escudeiro', 'Guarda do Templo Marisol', 104, fV);
  fortaleza({
    cla: 'vanberk', nome: 'Aurea-Thal, o distrito sagrado', hub: 'vb_adro',
    entrada: { sala: 'vf_alto', tx: 110, label: 'Aurea-Thal: Adro da Catedral', fachada: 'igreja_portal_01', alt: 230, volta: 'Bairro Alto' },
    salas: {
      vb_adro: { nome: 'Aurea-Thal: Adro da Catedral de Vanberk', w: 124, ext: true, tiles: 'cidade_alta', bg: 'catedral_exterior', audio: 'igreja',
        fundo: [['n_paco_sino', 10, 470], ['igreja_claustro_01', 22, 220], ['n_campanario_gotico', 34, 480], ['n_galeria_gotica', 46, 480], ['n_catedral_portal', 60, 480], ['n_galeria_gotica', 74, 480], ['n_campanario_gotico', 86, 480], ['torre_campanario_01', 96, 420], ['igreja_cupula_01', 106, 220], ['n_torre_sino_pequena', 118, 385]],
        moveis: [['mobilia_estatua_03', 52, 170], ['mobilia_estatua_03', 68, 170], ['mobilia_pia_batismal_04', 40, 80], ['mobilia_pia_batismal_04', 80, 80]],
        ents: [pessoa('vb_guarda1', 55, { face: 1 }), pessoa('vb_guarda2', 65, { face: -1 }), roda('vb_roda', 60),
          porta('pf_vb_catedral', 60, 'vf_catedral', 'de_adro', 'Catedral de Vanberk', { fachada: 'mobilia_porta_22', alt: 200 }),
          ponto('vb_inscricao', 40, 'Ler a inscrição da pia', ['Uma pia de pedra branca com água parada. Na borda, em letra dourada: "Nenhuma runa deve ser escrita fora dos templos."', 'Embaixo, menor: "E há um nome que não se diz dentro destas paredes. Quem o souber, que o guarde."']),
          { type: 'sign', tx: 6, ty: 10, text: 'AUREA-THAL, O DISTRITO SAGRADO. Catedral de Vanberk, o templo mais sagrado do reino. Ordem do Véu Branco.' }],
        gente: [['Irmão Teodoro', 'pai', 'curandeira', 'Véu Branco', 'monge do Véu Branco', 'O Véu Branco cuida do culto e dos doentes. O Véu Cinzento pergunta e investiga. Nós rezamos para que eles nunca precisem bater à sua porta.', 'O Grão-Liturgista Bento Vanberk reza no altar toda madrugada. Diz que é quando os selos sagrados ouvem melhor.'],
          ['Irmã Aurélia', 'mae', 'curandeira', 'Véu Branco', 'irmã do Véu Branco', 'Vim da Planície Divina, onde fica a Catedral de Aurélia. Lá o céu é tão aberto que dá vontade de pedir desculpa.', 'A Ritutarica é a arte dos selos sagrados. Não é runa: é oração que segura coisa pesada.'],
          ['Pedrinho', 'filho', 'crianca', 'Noviços', 'noviço', 'Eu toco o sino menor. Se eu errar a hora, a cidade inteira acorda errado.', 'O Executor John Vanberk passou ontem. Todo mundo ficou mais reto. Ele tem um olhar que mede a gente.'],
          ['Clarinha', 'filha', 'crianca', 'Noviços', 'noviça', 'Na biblioteca a gente anda em círculo, porque as estantes são em círculo. O irmão Anselm diz que é para o saber nunca ter fim.']],
        fala: ['Fale baixo no adro. As pedras daqui guardam as orações de mil anos.', 'Os Vanberk guardam os selos sagrados. O que eles seguram, ninguém quer ver solto.'] },
      vb_claustro: { nome: 'Claustro do Véu Branco', w: 52, ext: false, tiles: 'catedral', dark: 0.1,
        moveis: [['mobilia_coluna_04', 6, 210], ['mobilia_banco_igreja_04', 12, 80], ['mobilia_coluna_04', 18, 210], ['mobilia_altar_02', 26, 100], ['mobilia_coluna_04', 34, 210], ['mobilia_banco_igreja_04', 40, 80], ['mobilia_coluna_04', 46, 210], ['mobilia_vitral_03', 26, 210, { sobe: 2 }]],
        ents: [pessoa('vb_irma', 30, { face: -1 }), cast('vb_cs1', 22, true), cast('vb_cs2', 44)],
        gente: [['Irmã Benedita', 'avo_f', 'curandeira', 'Véu Branco', 'irmã mais velha', 'Estou no Véu Branco há sessenta anos. Curei soldado, ladrão e nobre. Na mesa de cura, todo sangue é da mesma cor.', 'O Véu Cinzento me visitou uma vez, há muito tempo. Perguntaram de uma moça que eu tinha curado. Eu disse que não lembrava. Lembrava.']],
        fala: ['Aqui se cura sem perguntar o nome.'] },
      vb_biblioteca: { nome: 'Biblioteca dos Círculos', w: 50, ext: false, tiles: 'biblioteca', dark: 0.14,
        moveis: [['mobilia_estante_09', 6, 140], ['mobilia_estante_10', 12, 140], ['mobilia_atril_01', 19, 90], ['mobilia_estante_09', 25, 140], ['mobilia_estante_10', 31, 140], ['mobilia_atril_02', 37, 90], ['mobilia_estante_09', 44, 140], ['mobilia_lustre_02', 25, 100, { sobe: 5 }]],
        ents: [pessoa('vb_monge', 22, { face: 1 }), cast('vb_cs3', 16), cast('vb_cs4', 40, true),
          ponto('vb_nome', 37, 'Ler o livro no atril', ['Um livro grosso, aberto. Uma linha inteira da página foi coberta com folha de ouro, por cima da tinta.', 'Na margem, uma nota de outro tempo: "O nome do dragão não se pronuncia em voz alta dentro do Templo. Escrito, apenas sob ouro."']),
          ponto('vb_circulos', 19, 'Examinar o mapa da biblioteca', ['Um desenho da biblioteca vista de cima: círculos dentro de círculos, até um centro marcado com uma estrela.', 'Embaixo: "Ao centro, só o Grão-Liturgista." O desenho do centro foi raspado.'])],
        fala: ['Livro aqui não sai. Quem quer saber, entra.'] },
    },
    portas: [['vb_adro', 22, 'vb_claustro', 'Claustro do Véu Branco', 'mobilia_porta_18', 170], ['vb_adro', 106, 'vb_biblioteca', 'Biblioteca dos Círculos', 'mobilia_porta_19', 170]],
  });
  // a catedral também se abre para o adro (a entrada de sempre, pelo Bairro Alto, continua)
  if (R.vf_catedral && R.vb_adro) {
    R.vf_catedral.spawns.de_adro = { tx: 77, ty: 10, face: -1 };
    R.vb_adro.spawns.de_catedral = { tx: 60, ty: 10, face: 1 };
    const C = R.vf_catedral.entities;
    C.push(movel('mobilia_vitral_05', 14, 230, { sobe: 1 }), movel('mobilia_rosacea_06', 62, 200, { sobe: 3 }), movel('mobilia_candelabro_07', 58, 140), movel('mobilia_relicario_04', 66, 120),
      movel('mobilia_lustre_02', 30, 100, { sobe: 5 }), movel('mobilia_lustre_02', 46, 100, { sobe: 5 }),
      porta('pf_catedral_adro', 77, 'vb_adro', 'de_catedral', 'Sair para o Adro de Aurea-Thal', { fachada: 'mobilia_porta_18', alt: 170 }));
  }

  // ====================================================================================================
  // CLÃ FOZAG — Salão Nobre (novo, no pátio da Fortaleza) e mais luxo nas salas da Casa
  // ====================================================================================================
  const fF = 'saturate(0.6) brightness(0.75) contrast(1.1)';
  npc('fz_mordomo', 'senhor_aldeia', 'Mordomo Cassius, da Casa Fozag', 100, 'saturate(0.5) brightness(0.8)'); npc('fz_guarda1', 'cavaleiro', 'Guarda Fozag Varga', 110, fF); npc('fz_guarda2', 'lamina', 'Guarda Fozag Isolde', 102, fF);
  fortaleza({
    cla: 'fozag', nome: 'Casa Fozag', hub: 'fz_salao',
    entrada: { sala: 'fort_a', tx: 84, label: 'Salão Nobre da Casa Fozag', fachada: 'mansao_gotica_05', alt: 340, volta: 'Pátio da Fortaleza' },
    salas: {
      fz_salao: { nome: 'Salão Nobre da Casa Fozag', w: 72, ext: false, tiles: 'mansao', dark: 0.12,
        fundo: [['mobilia_tapecaria_06', 10, 210, { sobe: 1 }], ['mobilia_vitral_09', 36, 220, { sobe: 1 }], ['mobilia_tapecaria_06', 62, 210, { sobe: 1 }]],
        moveis: [['mobilia_lustre_01', 18, 110, { sobe: 5 }], ['mobilia_lustre_01', 36, 110, { sobe: 5 }], ['mobilia_lustre_01', 54, 110, { sobe: 5 }], ['mobilia_mesa_jantar_01', 30, 64], ['mobilia_mesa_jantar_01', 42, 64],
          ['mobilia_cristaleira_04', 8, 130], ['mobilia_armadura_07', 14, 140], ['mobilia_quadro_06', 24, 100, { sobe: 2 }], ['mobilia_quadro_28', 48, 100, { sobe: 2 }], ['mobilia_armadura_07', 58, 140], ['mobilia_relogio_alto_01', 66, 150]],
        ents: [estand('fz_es1', 5), estand('fz_es2', 21, true), estand('fz_es3', 51, true), estand('fz_es4', 69), cast('fz_cs1', 27, true), cast('fz_cs2', 45, true),
          pessoa('fz_mordomo', 36, { face: -1 }), pessoa('fz_guarda1', 62, { face: -1 }), pessoa('fz_guarda2', 66, { face: -1 }), roda('fz_roda', 64),
          ponto('fz_q1', 24, 'Olhar o retrato', ['Um homem magro de cabelo grisalho, com runas desenhadas nos dedos. "Dorian Fozag, Mestre Runista e erudito de Valfendra."', 'O pintor deixou as runas dos dedos brilhando de verdade, com tinta prateada.']),
          ponto('fz_q2', 48, 'Olhar o retrato', ['Uma mulher de olhar calmo segurando um frasco aberto. "Meriel Fozag, médica espiritual, criadora dos primeiros elixires de energia."', 'Do frasco sai um fio de luz cor-de-rosa que o pintor não terminou.']),
          ponto('fz_mascaras', 36, 'Examinar as velas da mesa', ['Velas em forma de máscaras Fozag, todas acesas ao mesmo tempo. A cera escorre pelos olhos como lágrimas.', 'O mordomo: "No Salão do Trono, o piso é negro polido e o trono é feito de lâminas antigas em espiral. Aqui, só comemos. Mas comemos bem."']),
          ponto('fz_quadro_coberto', 12, 'Examinar o quadro coberto', ['Um quadro do tamanho de uma porta, coberto com pano preto. Ninguém mexe nele. O pano não tem poeira: alguém troca toda semana.', 'Por baixo, só dá para ver a ponta de uma moldura dourada e um pedaço de céu pintado de amarelo-ouro.'], { faz: { flag: 'ovo_quadro_fozag' } })],
        gente: [['Helga', 'mae', 'aguadeira', 'Criadagem Fozag', 'copeira da Casa', 'Sirvo a mesa dos Fozag há doze anos. Nunca derrubei uma taça. Quem derruba não serve no dia seguinte.', 'A Casa Fozag é a mais rica do Sul. Tudo aqui brilha. Até o silêncio.'],
          ['Otto', 'pai', 'carregador', 'Criadagem Fozag', 'carregador da adega', 'Desço à adega todo dia. Tem uma porta lá embaixo que não é da adega. Eu desço até a adega. Só até a adega.'],
          ['Mina', 'filha', 'crianca', 'Criadagem Fozag', 'filha da copeira', 'O jovem senhor Blade ri muito quando ninguém olha. Quando olham, ele fica sério que nem estátua.'],
          ['Velho Gregor', 'avo', 'velho', 'Criadagem Fozag', 'antigo mordomo', 'Servi o pai do General. Naquele tempo a Casa era menor e mais barulhenta. Depois do Sul, ficou grande e quieta.', 'O símbolo da Casa é a máscara partida ao meio. Os moços dizem que é força. Eu sempre achei que é alguém que tem duas caras e escolheu mostrar as duas.']],
        fala: ['A Casa Fozag protege o Sul. Isto aqui é o que o Sul paga para ser protegido.', 'Preto e carmesim. As cores da Casa. Combinam com tudo, menos com perguntas.'] },
    },
    portas: [],
  });
  // mais luxo nas salas que já existem (só fundo: as salas têm vigia, escuta e sombra da história, nada muda de lugar)
  const decora = (sid, lista) => { if (R[sid]) for (const [pc, tx, h, ex] of lista) R[sid].entities.unshift(movel(pc, tx, h, Object.assign({ fundo: true }, ex || {}))); };
  decora('fort_ala', [['mobilia_lustre_01', 20, 100, { sobe: 5 }], ['mobilia_lustre_01', 44, 100, { sobe: 5 }], ['mobilia_tapecaria_06', 37, 190, { sobe: 1 }], ['mobilia_cristaleira_04', 54, 120]]);
  decora('fort_galeria', [['mobilia_tapecaria_06', 26, 220, { sobe: 1 }], ['mobilia_tapecaria_06', 34, 220, { sobe: 1 }], ['mobilia_lustre_01', 30, 120, { sobe: 6 }], ['mobilia_armadura_07', 66, 140], ['mobilia_armadura_07', 69, 140]]);
  decora('fort_biblioteca', [['mobilia_lustre_07', 22, 100, { sobe: 5 }], ['mobilia_tapecaria_06', 34, 190, { sobe: 1 }]]);

  // a Fortaleza Onsep fica depois do Alto do Junco: a vila das mansões ganha a saída para o bosque
  if (R.rw_v4 && R.on_bosque) {
    const w = R.rw_v4.w; R.rw_v4.entities.push(saida(w - 1, 'on_bosque', 'inicio', 'Seguir: Bosque dos Selos (Fortaleza Onsep)'));
    R.rw_v4.spawns.de_onsep = { tx: w - 5, ty: 10, face: -1 };
    R.rw_v4.entities = R.rw_v4.entities.filter((e) => !(e.type === 'predio' && e.id === 'pf_onsep'));
  }

  // ====================================================================================================
  // rodas de conversa dos guardas (eles conversam entre si quando Zero chega perto)
  // ====================================================================================================
  const conv = (id, lista) => { V.CONVERSAS[id] = lista.map((l, i) => ({ linhas: l, repete: i >= 2 })); };
  conv('bm_roda_portao', [
    [['bm_sentinela1', 'O instrutor Brann quebrou mais um boneco hoje.'], ['bm_sentinela2', 'Com a mão?'], ['bm_sentinela1', 'Com a testa. Disse que era para os Gatunos entenderem a diferença.']],
    [['bm_sentinela2', 'Dizem que o General Vex treinou com o General Ludo e com o General Drakar aos trinta anos.'], ['bm_sentinela1', 'Os três juntos. Imagina o barulho.'], ['bm_sentinela2', 'O Drakar não fazia barulho nenhum. Era isso que assustava.']],
    [['bm_sentinela1', 'O Draven vem jantar com a família no fim do mês.'], ['bm_sentinela2', 'Então eu peço a ronda da noite.']],
    [['bm_sentinela2', 'Juramento da Arena, de manhã?'], ['bm_sentinela1', 'Força sem disciplina é selvageria. Disciplina sem coragem é covardia.'], ['bm_sentinela2', 'A vitória só existe se o Reino permanecer. Pronto, acordei.']],
  ]);
  conv('on_roda_portao', [
    [['on_sentinela1', '...'], ['on_sentinela2', '...'], ['on_sentinela1', 'Concordo.']],
    [['on_sentinela2', 'Selaram mais um portal pequeno no bosque esta semana.'], ['on_sentinela1', 'Portal de quê?'], ['on_sentinela2', 'Não perguntei. Os Seladores também não responderam.']],
    [['on_sentinela1', 'A Prisão de Ynthar foi selada com runas nossas.'], ['on_sentinela2', 'E com metal negro dos Boamek. Os Boamek nunca deixam a gente esquecer essa parte.']],
    [['on_sentinela2', 'O General Drakar passou ontem.'], ['on_sentinela1', 'Eu não vi.'], ['on_sentinela2', 'Ninguém vê.']],
  ]);
  conv('cv_roda_portao', [
    [['cv_guarda1', 'A princesa Jade saiu com o Wyrd de novo.'], ['cv_guarda2', 'Para onde?'], ['cv_guarda1', 'Para onde o lobo quis. Ela diz que é ele que escolhe.']],
    [['cv_guarda2', 'O conselho está reunido desde cedo.'], ['cv_guarda1', 'Os quatro Generais?'], ['cv_guarda2', 'Três. A cadeira do General Fozag ficou vazia. Mandou relatório.']],
    [['cv_guarda1', 'O príncipe Liam voltou da missão?'], ['cv_guarda2', 'Ainda não. A sala de armas está arrumada demais sem ele.']],
    [['cv_guarda2', 'Turno longo.'], ['cv_guarda1', 'Turno de castelo é sempre longo. Ninguém ataca. É isso que cansa.']],
  ]);
  conv('ko_roda', [
    [['ko_sentinela1', 'O mensageiro do Norte voltou.'], ['ko_sentinela2', 'Com o quê?'], ['ko_sentinela1', 'Com o que ele não devia ter visto. Já está no Arquivo.']],
    [['ko_sentinela2', 'Os Fozag compraram mais pano preto este mês.'], ['ko_sentinela1', 'Anotado.'], ['ko_sentinela2', 'Você anota tudo.'], ['ko_sentinela1', 'Nós anotamos tudo.']],
    [['ko_sentinela1', 'Tem uma criança olhando para cá.'], ['ko_sentinela2', 'Eu sei. Faz um tempo.']],
    [['ko_sentinela2', 'Nunca atravessar a própria sombra com a lâmina.'], ['ko_sentinela1', 'Nem a dos outros, se der para evitar.']],
  ]);
  conv('vb_roda', [
    [['vb_guarda1', 'O Grão-Liturgista rezou até o sol nascer outra vez.'], ['vb_guarda2', 'Pelos selos?'], ['vb_guarda1', 'Ele não disse. Só disse que ouviu alguma coisa responder.']],
    [['vb_guarda2', 'O Véu Cinzento passou com dois presos ontem.'], ['vb_guarda1', 'Hereges?'], ['vb_guarda2', 'Escreveram runa fora do templo. Num muro do Bairro Baixo.']],
    [['vb_guarda1', 'Sabe o nome que não se diz aqui dentro?'], ['vb_guarda2', 'Sei.'], ['vb_guarda1', 'Então não diga.']],
  ]);
  conv('fz_roda', [
    [['fz_guarda1', 'O General mandou relatório para o conselho do rei.'], ['fz_guarda2', 'Não foi pessoalmente?'], ['fz_guarda1', 'O General nunca vai pessoalmente. As coisas vêm até ele.']],
    [['fz_guarda2', 'Os Koani estão olhando para o Sul de novo.'], ['fz_guarda1', 'Os Koani olham para tudo. É o único trabalho deles.'], ['fz_guarda2', 'E o nosso?'], ['fz_guarda1', 'O nosso é não deixar ver.']],
    [['fz_guarda1', 'Boa a ceia de hoje.'], ['fz_guarda2', 'A Casa come bem. O Sul paga.']],
  ]);
  V.CONVERSAS_RUA.boamek = [['Treino amanhã cedo?', 'Treino sempre cedo. Cedo é quando o metal está frio e o homem, quente.'], ['O Valkirion cantou ontem na forja.', 'Canta quando gosta do dono. Quando não gosta, quebra.'], ['Os Aron abriram outra loja.', 'Que abram. Arma boa nasce aqui.'], ['Viu o Gatuno novo?', 'Vi. Cai bonito. Levanta melhor.']];
  V.CONVERSAS_RUA.onsep = [['...', '...'], ['A runa de hoje saiu firme.', 'A de ontem também. É a de amanhã que me preocupa.'], ['O bosque está quieto demais.', 'O bosque está como deve estar. Nós é que estamos falando.'], ['Viu o espelho?', 'Uma vez. Não de novo.']];
  V.CONVERSAS_RUA.vanires = [['O rei recebeu os Generais hoje.', 'Três deles. O quarto mandou papel.'], ['A princesa cortou o cabelo.', 'O lobo também? Ele também estava diferente.'], ['O conselho tem um lugar vazio na placa.', 'Melhor não ler placa no castelo.'], ['Ouvi que o Torneio deste ano vai ser o maior de todos.', 'Ouve-se isso todo ano. Todo ano é verdade.']];
  V.CONVERSAS_RUA.koani = [['Chegou carta do Sul.', 'Sem remetente?'], ['Sabe aquele nobre da corte?', 'Sei de todos.'], ['Um menino Fozag andando sozinho por Valfendra.', 'Anotado.'], ['O Arquivo precisa de mais estante.', 'O Arquivo precisa de menos segredo no mundo. Isso não vai acontecer.']];
  V.CONVERSAS_RUA.vanberk = [['Acendeu as velas da nave?', 'Todas. Menos a que nunca se acende.'], ['O Véu Cinzento está fazendo perguntas no Bairro Baixo.', 'Então é bom ninguém ter respostas.'], ['Quantos círculos tem a biblioteca?', 'Os que você consegue andar.']];
  V.CONVERSAS_RUA.fozag = [['A mesa está posta.', 'Para quantos?'], ['O jovem senhor treinou até tarde.', 'O outro também. Cada um no seu canto.'], ['Não suba sem chamar.', 'Eu nunca subo. Nem chamado.']];

  // ====================================================================================================
  // falas dos guardas e missões
  // ====================================================================================================
  const M = (id, titulo, desc, objetivos, recompensa) => ({ id, titulo, obrig: false, entre: [1, 999], desc, objetivos, recompensa });
  const o = (id, tipo, texto, extra) => Object.assign({ id, tipo, texto }, extra || {});
  const MATS = (m) => Object.keys(m).map((k) => m[k] + ' ' + ((V.MATS && V.MATS[k]) ? V.MATS[k].name : k)).join(', ');
  // histórias sequenciais: cada conversa, uma nova; depois, uma fala de sempre
  const contador = (id, historias, sempre) => { V.FALAS[id] = historias.map((h) => ({ uma: true, linhas: h })).concat([{ linhas: sempre }]); };
  contador('bm_sentinela1', [L('Os Boamek são dois clãs num só: a forja e a arena. Um faz a lâmina, o outro ensina a segurar.', 'Na Era da Forja, em 845, um Boamek achou um metal que canta: o Valkirion. No mesmo ano nasceu o Torneio de Valfendra. Coincidência, dizem os outros clãs.'),
    L('Já ouviu falar dos Boamek Ancestrais? Os primeiros campeões. Escreveram o Juramento da Arena com o próprio sangue no portão do Coliseu.', 'Hoje a gente escreve com tinta. É mais barato e menos dramático.'),
    L('O capitão do Coliseu é o Draven, filho do General. Campeão do Torneio, o Punho da Ordem.', 'A mãe dele, a senhora Halra, morreu cedo. Ele nunca fala dela. Bate mais forte nos dias em que lembra.')], L('Passe, garoto. E não toque em nada que esteja quente.'));
  contador('bm_sentinela2', [L('O General Vex é um dos quatro Generais da Ordem. É ele quem legitima os ranks de missão.', 'O martelo dele se chama Solkar, e a armadura, Coração de Ferro. Quando ele toca a bigorna sagrada, a fortaleza inteira para para ouvir.'),
    L('Tem uma porta na ala das famílias que ninguém abre. Era do Varann, irmão do General.', 'Ele queria dominar o Fogo da Alma. O fogo o dominou primeiro. Não acharam nem as cinzas.')], L('Força, disciplina, coragem. Nessa ordem.'));
  contador('bm_guardamor', [L('Este é o Salão do Juramento. Aqui o General recebe as delegações dos outros clãs.', 'Os Fozag mandam relatório. Os Koani mandam ninguém e mesmo assim sabem o que se disse. Os Onsep mandam um monge que não fala. Os Vanberk mandam bênção.'),
    L('Os Aron saíram daqui, sabia? Discordaram do jeito de forjar. Fundaram o Olho de Ferro.', 'Hoje vendem caro na Rua das Forjas. Nas festas da guilda, a cadeira deles continua posta. Vazia. É um aviso.')], L('Respeite o salão. O salão se lembra de quem entra.'));
  contador('on_sentinela1', [L('...', 'Você esperou. Bom. Quem espera aqui ouve mais.', 'Os Onsep são os Seladores do reino. Selam portas que não devem abrir: portais, fendas, prisões.'),
    L('O General Drakar Onsep é chamado de Gai de Vanires. Chegou ao Oitavo Pulso.', 'Ninguém sabe ao certo o que é. Quem viu, não conta.')], L('Silêncio é respeito.'));
  contador('on_sentinela2', [L('A Prisão de Ynthar, no subsolo extremo da capital, foi selada com runas Onsep e metal negro dos Boamek.', 'O guardião dela é Tharkon, o Inquebrável. Dizem que nunca dormiu. Dizem que nunca precisou.'),
    L('Já ouviu falar do Espelho dos Onsep? Mostra a sua morte futura, dizem.', 'A gente tem um, coberto, na Sala do Silêncio. Não é o verdadeiro. Eu acho. Espero.')], L('Fale baixo. A floresta escuta.'));
  contador('on_monge', [L('Ki primeiro. Taijutsu depois. Runa por último.', 'Quem não domina o próprio corpo não domina um selo. Quem não domina um selo vira porta para o que está do outro lado.'),
    L('Você tem um jeito de ficar parado que eu já vi antes. Em gente muito mais velha.', 'Não é elogio. É aviso.')], L('Respire. Mais fundo. Isso.'));
  contador('cv_guarda1', [L('Bem-vindo ao Castelo de Vanires. A Esplanada é do povo; o castelo, do rei; o rei, do reino. Assim diz a lei da Fundadora.', 'Foi deste castelo que saiu a licença do Rei para o General Ludo Fozag fundar a Ordem dos Sicários. Desde então, o rei é chamado de Rei dos Sicários.'),
    L('O Rei Okoda carrega a Jürkan, a espada real, e domina a Lâmina Real. Nunca o vi desembainhar.', 'Dizem que, quando ele desembainha, o castelo inteiro sente frio. Prefiro não descobrir.')], L('Não toque nos guardas. Nem nos cavalos. Nem na fonte.'));
  contador('cv_guarda2', [L('A princesa Jade é a herdeira. Anda com o lobo Wyrd, maior que um cavalo. Ninguém ousa contrariar a princesa. Nem o lobo.'),
    L('O príncipe Liam segue o Código de Prata. Seção V: um golpe só é justo se não falhar.', 'Ele treina na sala de armas até as tochas apagarem. Um dia vai ser o maior cavaleiro do reino. Ou já é.')], L('Mantenha-se na Esplanada, garoto.'));
  contador('cv_guarda3', [L('Os Vanires não têm o poder dos outros clãs. Não têm Frenesi, nem Origami, nem runa.', 'Têm a política. E o selamento: o Selo Primordial, que segura o reino de pé. É mais forte que qualquer espada, dizem.')], L('Em frente, sem pressa.'));
  contador('cv_cronista', [L('Sou a Cronista Real. Escrevo o que os reis querem lembrar. E, num caderno separado, o que eles querem esquecer.'),
    L('O primeiro retrato está coberto. Ordem antiga: o fundador do reino e da Ordem não tem o nome dito na galeria.', 'Uns dizem que é humildade. Outros, que o nome dele pesa demais nas paredes.')], L('Volte quando quiser. A galeria não sai daqui.'));
  contador('cv_jardineiro', [L('Planto para o rei, para a princesa e para o lobo. O lobo é o mais exigente.'), L('Na frente do castelo, um dia, vai ter mais uma estátua. Toda geração ganha uma.', 'Eu só espero que seja de alguém que goste de flor.')], L('Pise na trilha, não na grama.'));
  contador('ko_sentinela1', [L('Você está numa casa Koani. Tudo o que disser aqui, já sabíamos. Tudo o que não disser, também.', 'Os Koani são as operações especiais do reino. Investigamos outros reinos, outros exércitos, outros clãs.'),
    L('Os Koani agem nas sombras: contra monstros, mas também contra soldados de outras bandeiras, que entram onde não deviam.', 'Nunca se sabe quando um Koani está trabalhando. Nem os Koani sabem, às vezes.')], L('Nunca atravesse sua sombra com a lâmina.'));
  contador('ko_sentinela2', [L('Clã antigo, o nosso. Estávamos aqui quando os Minaga guardavam o Quartel Sagrado.', 'Vimos os Minaga subir. Vimos cair. E continuamos aqui. Isso diz mais sobre os Koani do que qualquer brasão.'),
    L('A origem da Casa é tabu. Tem quem diga que viemos de algo que não era humano.', 'Eu digo que viemos de gente que sabia esperar.')], L('Siga. Ou fique. Tanto faz: a gente sabe onde você está.'));
  contador('ko_arquivista', [L('O Arquivo dos Sussurros. Cada pasta, um segredo. Cada segredo, uma dívida de alguém.', 'Leia o que quiser. O que você ler, nós anotamos que você leu.'),
    L('A pasta dos Minaga é a mais antiga. Começa antes da queda deles. Termina com uma folha arrancada.', 'Não fomos nós que arrancamos. Ainda estamos procurando quem foi.')], L('Silêncio entre as estantes.'));
  contador('vb_guarda1', [L('Aurea-Thal, o distrito sagrado. A Catedral de Vanberk é o templo mais sagrado do reino.', 'Os Vanberk se dividem em dois véus: o Véu Branco, que reza e cura, e o Véu Cinzento, que investiga e julga.'),
    L('Lei do templo: nenhuma runa deve ser escrita fora dos templos.', 'E há um nome, de um dragão antigo, que não se diz em voz alta aqui dentro. Eu sei qual é. Por isso não digo.')], L('A paz do Véu esteja com você.'));
  contador('vb_guarda2', [L('O Grão-Liturgista Bento Vanberk é a maior autoridade da fé. O filho dele, o Executor John, criou o Protocolo de Tríade para as missões na cidade.', 'Três sempre. Um que fala, um que olha, um que age.'),
    L('Há quem diga que existe um terceiro véu, escondido até dos outros dois.', 'Eu digo que quem diz isso devia rezar mais e falar menos.')], L('Fale baixo no adro.'));
  contador('vb_monge', [L('A Biblioteca dos Círculos guarda os livros dos selos sagrados: a Ritutarica, a arte de segurar o que é pesado com oração.', 'Os círculos são para o saber nunca acabar. O centro, só o Grão-Liturgista conhece.'),
    L('Há uma linha coberta com folha de ouro em muitos livros daqui. Sempre o mesmo nome.', 'O ouro não é enfeite. É tampa.')], L('Livro aqui não sai. Quem quer saber, entra.'));
  contador('fz_guarda1', [L('Representante da Casa. O Salão Nobre está à sua disposição.', 'Preto e carmesim, a máscara partida. A Casa Fozag é a mais temida do Sul e a mais rica também.'),
    L('A Casa protege o reino desde que o Sul caiu. O rei mesmo assinou o decreto.', 'Sem os Fozag, a horda de Goraka teria subido até a capital. É o que se diz. É o que se deve dizer.')], L('A Casa agradece a visita.'));
  contador('fz_guarda2', [L('Já esteve no Salão do Trono? Piso negro polido, paredes com símbolos de Origami, trono de lâminas antigas em espiral.', 'Velas em forma de máscara Fozag. Quando apagam todas de uma vez, dizem, é porque o General chegou.'),
    L('Os Fozag escondem passagens nas bibliotecas e nas forjas. Todo mundo sabe. Ninguém sabe onde.')], L('Siga, senhor. A Casa é sua. Por enquanto.'));

  // ---------- missões ----------
  // Boamek: a Prova da Bigorna (materiais das duas Rotas de Caça) → Couraça Coração de Brasa + Selo
  V.MISSOES.BM1 = M('BM1', 'A Prova da Bigorna', 'Levar 4 Chifres do Topo e 4 Ossos Cortados ao Mestre Forjador Hadrim, na Fortaleza Boamek.', [o('entrega', 'entregar', 'Entregar ' + MATS({ chifre_topo: 4, osso_lamina: 4 }))], [{ da: 'eq_couraca_coracao' }, { da: 'selo_boamek' }, { flag: 'selo_boamek_ok' }, { ouro: 600 }, { xp: 3000 }]);
  V.FALAS.bm_forjador = [
    { se: { missao: 'BM1', estado: 'feita' }, linhas: L('A couraça cantou quando esfriou. Bom sinal. Metal que canta escolheu o dono.') },
    { se: { missao: 'BM1', estado: 'ativa', mat: { chifre_topo: 4, osso_lamina: 4 } }, linhas: L('Chifre do Topo e osso cortado. Material dos dois cantos do mundo, como pede a Prova.', 'Segura o fole. Força sem disciplina é selvageria: sopre devagar.', 'Pronto. A Couraça Coração de Brasa, à imagem do Coração de Ferro do General. E o selo da Casa: os Boamek reconhecem você.'),
      faz: [{ tiraMat: { chifre_topo: 4, osso_lamina: 4 } }, { obj: ['BM1', 'entrega'] }] },
    { se: { missao: 'BM1', estado: 'ativa' }, linhas: L('Quatro Chifres do Topo, do fundo da Rota do Leste. Quatro Ossos Cortados, das Cavernas do Cristal, no Oeste. Sem os dois, a bigorna não aceita.') },
    { uma: true, linhas: L('Sou o Mestre Forjador da Casa. Faço lâmina para Sicário, armadura para campeão e panela para a cozinha. A panela é a mais difícil.', 'Na Era da Forja, os Boamek acharam o Valkirion. Desde então, toda peça desta fortaleza tem que cantar.') },
    { linhas: L('Quer uma peça Boamek? Faça a Prova da Bigorna: traga material dos dois cantos do mundo.', 'Quatro Chifres do Topo, do fundo da Rota do Leste, e quatro Ossos Cortados, das Cavernas do Cristal. Eu forjo o resto.'), faz: { inicia: 'BM1' } },
  ];
  // Kira: o Fogo da Alma (cinza viva e núcleo rachado) → Elmo do Juramento
  V.MISSOES.BM2 = M('BM2', 'O Fogo da Alma', 'Levar 5 Cinzas Vivas e 3 Núcleos Rachados para Kira Boamek, na ala das famílias.', [o('entrega', 'entregar', 'Entregar ' + MATS({ cinza_viva: 5, nucleo_rachado: 3 }))], [{ da: 'eq_elmo_juramento' }, { ouro: 400 }, { xp: 2200 }]);
  V.FALAS.bm_kira = [
    { se: { missao: 'BM2', estado: 'feita' }, linhas: L('A chama ficou azul e depois branca. O tio Varann escreveu que, se ficasse branca, era porque o fogo estava ouvindo.', 'Não vou mais longe que isso. Prometi à minha mãe. Por enquanto.') },
    { se: { missao: 'BM2', estado: 'ativa', mat: { cinza_viva: 5, nucleo_rachado: 3 } }, linhas: L('Cinza viva e núcleo rachado! Agora eu consigo repetir a primeira página do caderno do tio Varann.', 'Toma este elmo. Forjei para mim, para o dia do meu Juramento. Mas você entrou no fogo por mim. Os Boamek pagam as dívidas.'),
      faz: [{ tiraMat: { cinza_viva: 5, nucleo_rachado: 3 } }, { obj: ['BM2', 'entrega'] }] },
    { se: { missao: 'BM2', estado: 'ativa' }, linhas: L('Cinco Cinzas Vivas e três Núcleos Rachados, do Subsolo Queimado, na Rota do Leste. Cuidado: lá embaixo foi laboratório de alguém.') },
    { uma: true, linhas: L('Sou Kira Boamek. Meu irmão luta, meu pai forja, eu misturo. Na família, sou a que explode as coisas.', 'Meu tio Varann quis dominar o Fogo da Alma. Sumiu. A porta do quarto dele ainda esquenta às vezes.') },
    { linhas: L('Quero entender o que o tio Varann viu, sem me perder como ele. Preciso de cinza que não esfria e de um núcleo que ainda pulse.', 'Cinco Cinzas Vivas, três Núcleos Rachados. Do Subsolo Queimado.'), faz: { inicia: 'BM2' } },
  ];
  // Onsep: a Runa Apagada → Amuleto Rúnico + Anel do Selador + Selo
  V.MISSOES.ON1 = M('ON1', 'A Runa Apagada', 'Levar 6 Lascas de Selo e 4 Cristais da Toca para a Mestra Seladora Ilsa, na Fortaleza Onsep.', [o('entrega', 'entregar', 'Entregar ' + MATS({ lasca_selo: 6, cristal_toca: 4 }))], [{ da: 'eq_amuleto_runico' }, { da: 'eq_anel_selador' }, { da: 'selo_onsep' }, { flag: 'selo_onsep_ok' }, { ouro: 500 }, { xp: 2400 }]);
  V.FALAS.on_mestra = [
    { se: { item: 'carta_koani' }, linhas: L('Uma carta sem remetente, com lacre violeta. Os Koani.', '...', 'Leia você mesmo, menino? Não. Ainda bem que não. Leve a resposta. E esqueça o caminho.'),
      faz: [{ toma: 'carta_koani' }, { da: 'resposta_onsep' }, { obj: ['KO1', 'onsep'] }] },
    { se: { missao: 'ON1', estado: 'feita' }, linhas: L('A runa voltou a brilhar. O bosque respirou diferente esta noite. Você ouviu?') },
    { se: { missao: 'ON1', estado: 'ativa', mat: { lasca_selo: 6, cristal_toca: 4 } }, linhas: L('Lascas de selo antigo e cristal de toca. Com o pó de um e a luz do outro, a runa apagada do bosque volta.', '...', 'Pronto. Fique com o amuleto rúnico: ele esfria quando o perigo chega. E o anel de aprendiz, e o selo da Casa. Os Onsep não dão isso a quem fala demais.'),
      faz: [{ tiraMat: { lasca_selo: 6, cristal_toca: 4 } }, { obj: ['ON1', 'entrega'] }] },
    { se: { missao: 'ON1', estado: 'ativa' }, linhas: L('Seis Lascas de Selo, das Ruínas do Leste. Quatro Cristais da Toca, das Cavernas do Cristal. Os dois cantos do mundo, de novo. Selo bom é selo equilibrado.') },
    { uma: true, linhas: L('...', 'Você esperou eu falar. Poucos esperam. Sou Ilsa, Mestra Seladora da Guilda.', 'Os Onsep fecham o que não deve abrir: portais, fendas, a Prisão de Ynthar. Mas uma runa do nosso bosque se apagou, e coisas pequenas começaram a passar.') },
    { linhas: L('Ajude a reacender a runa. Seis Lascas de Selo e quatro Cristais da Toca.'), faz: { inicia: 'ON1' } },
  ];
  // Koani: a Carta sem Remetente (leva à Fortaleza Onsep e volta) → Manto da Névoa + Anel da Espiral + Selo
  V.MISSOES.KO1 = M('KO1', 'Carta sem Remetente', 'Levar a carta lacrada do Mestre das Sombras à Mestra Seladora Ilsa, na Fortaleza Onsep (bosque do Oeste), e trazer a resposta.',
    [o('onsep', 'entregar', 'Entregar a carta à Mestra Ilsa Onsep'), o('volta', 'entregar', 'Trazer a resposta ao Mestre das Sombras')], [{ da: 'eq_manto_nevoa' }, { da: 'eq_anel_espiral' }, { da: 'selo_koani' }, { flag: 'selo_koani_ok' }, { ouro: 700 }, { xp: 3200 }]);
  V.FALAS.ko_mestre = [
    { se: { missao: 'KO1', estado: 'feita' }, linhas: L('A resposta foi útil. Você não perguntou o que dizia. Isso foi mais útil ainda.', 'O Arquivo está aberto para você. Leia com cuidado: o que se lê não se desaprende.') },
    { se: { item: 'resposta_onsep' }, linhas: L('A resposta dos Seladores. Lacre intacto. Você não abriu.', 'Não pergunto se teve vontade. Teve. Todo mundo tem.', 'O manto da névoa e o anel da espiral. E o selo da Casa, para que nenhum Koani te barre. Bem-vindo, de certa forma.'),
      faz: [{ toma: 'resposta_onsep' }, { obj: ['KO1', 'volta'] }] },
    { se: { missao: 'KO1', estado: 'ativa' }, linhas: L('A Fortaleza Onsep fica depois da vila das mansões do Junco, no fim da Rota do Oeste, num bosque. A Mestra Ilsa recebe. Ninguém mais.') },
    { uma: true, linhas: L('Sou o Mestre das Sombras desta Casa. O General Rokan, o Julgador das Trevas, está fora. Ele está sempre fora. É assim que ele está em todo lugar.', 'Os Koani são os olhos e os ouvidos do reino. Outros clãs têm exércitos. Nós temos o que os exércitos não sabem.') },
    { linhas: L('Preciso que uma carta chegue à Mestra Seladora dos Onsep sem passar por mãos que contam histórias.', 'Uma criança atravessando o mundo com uma carta não chama atenção. Leve, entregue, traga a resposta.'), faz: [{ inicia: 'KO1' }, { da: 'carta_koani' }] },
  ];
  // Vanberk: as Velas do Véu → Veste do Véu Branco + Amuleto das Asas + Selo
  V.MISSOES.VB1 = M('VB1', 'Óleo para o Véu Branco', 'Levar 6 Seivas Negras e 4 Olhos Leitosos para a Irmã Celina, no Claustro do Véu Branco.', [o('entrega', 'entregar', 'Entregar ' + MATS({ seiva_negra: 6, olho_lodo: 4 }))], [{ da: 'eq_veste_veu' }, { da: 'eq_amuleto_asas' }, { da: 'selo_vanberk' }, { flag: 'selo_vanberk_ok' }, { ouro: 500 }, { xp: 2600 }]);
  V.FALAS.vb_irma = [
    { se: { missao: 'VB1', estado: 'feita' }, linhas: L('Curamos onze doentes do Bairro Baixo com o óleo. Nenhum perguntou de onde veio. Nenhum precisou.') },
    { se: { missao: 'VB1', estado: 'ativa', mat: { seiva_negra: 6, olho_lodo: 4 } }, linhas: L('Seiva negra e olho leitoso. Com isso a irmandade faz o óleo santo que baixa a febre e acalma os que tremem.', 'A veste branca é sua: as irmãs só a dão a quem curou sem cobrar. E o amuleto das asas. E o selo do Véu.'),
      faz: [{ tiraMat: { seiva_negra: 6, olho_lodo: 4 } }, { obj: ['VB1', 'entrega'] }] },
    { se: { missao: 'VB1', estado: 'ativa' }, linhas: L('Seis Seivas Negras, da Floresta Seca, e quatro Olhos Leitosos, das Galerias Alagadas. Os dois no Oeste. Que a estrada te seja leve.') },
    { uma: true, linhas: L('Sou a Irmã Celina, do Véu Branco. Cuidamos do culto e dos doentes. Aqui se cura sem perguntar o nome.', 'O Véu Cinzento é o outro lado da casa: investiga, julga. Rezamos para que nunca bata à sua porta.') },
    { linhas: L('Nosso óleo santo acabou. Os doentes do Bairro Baixo esperam.', 'Preciso de seis Seivas Negras e quatro Olhos Leitosos.'), faz: { inicia: 'VB1' } },
  ];
  // Vanires: a Audiência Real (os quatro selos de cortesia) → Sala do Trono, Elmo da Guarda Real e Anel do Selo Real
  V.MISSOES.VR1 = M('VR1', 'Audiência Real', 'Reunir os Selos de Cortesia dos clãs Boamek, Onsep, Koani e Vanberk e apresentá-los ao Camareiro-Mor Bertram, no Castelo Real.',
    [o('selos', 'entregar', 'Apresentar os quatro selos')], [{ da: 'eq_elmo_real' }, { da: 'eq_anel_real' }, { flag: 'audiencia_real' }, { ouro: 1200 }, { xp: 5000 }]);
  V.FALAS.cv_camareiro = [
    { se: { missao: 'VR1', estado: 'feita' }, linhas: L('A Sala do Trono está aberta para você, como manda o rei. Ele não estava, mas mandou dizer: "Quem os quatro clãs reconhecem, a coroa reconhece."') },
    { se: { missao: 'VR1', estado: 'ativa', flag: ['selo_boamek_ok', 'selo_onsep_ok', 'selo_koani_ok', 'selo_vanberk_ok'] }, linhas: L('Boamek, Onsep, Koani e Vanberk. Os quatro selos. Há anos ninguém junta os quatro. Os clãs não costumam concordar em nada.', 'Em nome do Rei Okoda Vanires: a Sala do Trono te recebe. O elmo da Guarda Real e o anel do selo real são seus. Use com juízo.'),
      faz: [{ toma: 'selo_boamek' }, { toma: 'selo_onsep' }, { toma: 'selo_koani' }, { toma: 'selo_vanberk' }, { obj: ['VR1', 'selos'] }] },
    { se: { missao: 'VR1', estado: 'ativa' }, linhas: L('Os selos de cortesia: Boamek, nas Planícies de Forja; Onsep, no bosque do Oeste; Koani, no Bairro Alto; Vanberk, em Aurea-Thal.', 'Cada clã dá o seu a quem lhe presta um serviço. Os Fozag não dão selo a ninguém. Não precisa.') },
    { uma: true, linhas: L('Sou o Camareiro-Mor. Sei o nome de todo mundo que entra no castelo. O seu, por exemplo.', 'O rei não recebe quem pede. Recebe quem os clãs reconhecem.') },
    { linhas: L('Quer ver a Sala do Trono? Traga os Selos de Cortesia dos quatro clãs: Boamek, Onsep, Koani e Vanberk.'), faz: { inicia: 'VR1' } },
  ];
  // Fozag: a Máscara Partida → Máscara Partida
  V.MISSOES.FZ1 = M('FZ1', 'A Prata da Máscara', 'Levar 6 Elos de Corrente Velha e 6 Cascos de Duna ao Mordomo Cassius, no Salão Nobre da Casa Fozag.', [o('entrega', 'entregar', 'Entregar ' + MATS({ corrente_velha: 6, casco_duna: 6 }))], [{ da: 'eq_mascara_partida' }, { ouro: 500 }, { xp: 2400 }]);
  V.FALAS.fz_mordomo = [
    { se: { missao: 'FZ1', estado: 'feita' }, linhas: L('A máscara lhe cai bem, jovem senhor. As duas metades.') },
    { se: { missao: 'FZ1', estado: 'ativa', mat: { corrente_velha: 6, casco_duna: 6 } }, linhas: L('Ferro de corrente velha para a prata. Casco de duna para o molde. O ferreiro da Casa fará o resto esta noite.', '...', 'Aqui está: a Máscara Partida. Por dentro, uma linha de prata costura as duas metades. É assim que a Casa gosta das coisas: partidas por fora, unidas por dentro.'),
      faz: [{ tiraMat: { corrente_velha: 6, casco_duna: 6 } }, { obj: ['FZ1', 'entrega'] }] },
    { se: { missao: 'FZ1', estado: 'ativa' }, linhas: L('Seis Elos de Corrente Velha, da Masmorra das Correntes, e seis Cascos de Duna, das Dunas Quebradas.') },
    { uma: true, linhas: L('Sou o Mordomo da Casa Fozag. Sirvo a mesa, guardo as chaves e esqueço o que ouço. Nessa ordem.', 'O Salão Nobre é a parte da Casa que os outros clãs veem. Por isso brilha.') },
    { linhas: L('Toda criança da Casa ganha um dia a sua máscara partida. A sua ainda não foi feita. O ferreiro precisa de material.', 'Seis Elos de Corrente Velha e seis Cascos de Duna.'), faz: { inicia: 'FZ1' } },
  ];

  // easter eggs novos (entram no contador das rotas)
  if (V.OVOS) V.OVOS.push('ovo_espelho_onsep', 'ovo_dossie_koani', 'ovo_quadro_fozag');
  // bônus de lore: os textos das fortalezas podem dizer os nomes do cânone
  if (V.LORE_BONUS) {
    const npcs = Object.keys(V.FALAS).filter((k) => /^(bm|on|cv|ko|vb|fz)_/.test(k));
    V.LORE_BONUS.FALAS.push(...npcs); V.LORE_BONUS.MISSOES.push('BM1', 'BM2', 'ON1', 'KO1', 'VB1', 'VR1', 'FZ1');
  }
  if (V.CENARIOS && !V.CENARIOS.some((c) => c.n === 68)) V.CENARIOS.push({ n: 68, title: 'Fortalezas dos Clãs', passo: 137 });   // entra no fim da história (fz_reconhecido), não no Cap. I
  // o mesmo construtor serve ao Palácio da Ordem (data/sede_ordem.js)
  V._FORT = { fortaleza, sala, saida, porta, pessoa, ponto, movel, cast, estand, roda, npc, gente, contador };
})(window.V);
