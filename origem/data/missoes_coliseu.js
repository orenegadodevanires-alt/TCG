window.V = window.V || {};
// Missões dos personagens do Coliseu (SUPERPROMPT 10, §7 e §11). Equipe 6.
//
// Quem é "do Coliseu" no cânone do projeto: os seis oponentes da lista oficial do autor (docs/DECISOES.md,
// "Oponentes do Coliseu", 21/10): Elysia Onsep (148), Liam Vanires (149), Gareth Aron (150), Isis Boamek
// (152), Draven Boamek (154) e Kael Koani (157). Blade (Prova da Lâmina, C13) e Rayden (C01–C04) não lutam
// no Coliseu: as cenas deles estão em data/cutscenes_coliseu.js (§8 e §9).
//
// Cronologia (todas antes da etapa 147, "Abertura dos Portões"; nenhum antes de a caravana partir):
//   MC1 Elysia  — Estrada Verde, depois de "Todo Mundo Fala Dele" (133). Trava: a passagem para o
//                 Acampamento do Torneio (Koani, 133->134). Ela viaja na caravana como competidora.
//   MC2 Liam    — Estalagem da Encruzilhada, na noite da N60 (135). Trava: os Portões (135->136). O cânone
//                 diz que Liam é "guerreiro sagrado em missão externa" (ENC §6.4): ele volta de uma.
//   MC3 Gareth  — Rua das Forjas, depois de "A Cidade Grande" (138). Trava: a Inscrição (138->139) pede a
//                 plaqueta de competidor, forjada pelo Olho de Ferro (guilda dos Aron, DOS p.182).
//   MC4 Isis    — Bairro Baixo, depois da Primeira Eliminatória (141).
//   MC5 Draven  — Campo dos Gatunos (Draven treina os Gatunos, ENC §6.3), depois da eliminatória (141).
//   MC6 Kael    — Terraço do Coliseu, depois de "Nenhuma Palavra" (145). Kael NÃO fala (voto de silêncio,
//                 DOS p.78; regra 3 do cânone: não fala antes da 157). Ele se comunica por gestos.
//   MC4, MC5 e MC6 travam o Arauto (146->147): ninguém entra no Coliseu sem conhecer os seis.
//
// Estrutura de cada missão (variações do §7.3): MC1 separação de caminhos e reencontro numa área perigosa
// enquanto ela grava as runas; MC2 Zero entra sozinho e abre a porta para o aliado; MC3 Zero passa pelo
// duto enquanto Gareth abre a rota na força; MC4 a ilusão de Isis some e reaparece em outro caminho e Zero
// baixa a grade; MC5 os dois limpam lados diferentes de uma grade ao mesmo tempo; MC6 Kael some na sombra,
// cada um enfrenta um grupo e os dois se reencontram no ninho.
// Recompensas: itens que já existem (data/armas_catalogo.js, data/equipamento.js). Lugares das missões são
// [produção] (regra 10 do cânone).
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche, T = V.TILE;
  if (!R || !grid) return;
  const AL = () => V.aliados, MS = () => V.missoes;
  const EV = V.EVENTS, TK = V.TALK;

  // ---------- construtores ----------
  const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const sala = (id, nome, cen, w, tema, tiles, tileset, extra) => Object.assign({ id, name: nome, scenario: cen, w, h: 12, grid: mk(w), theme: tema, tileset, tiles,
    wind: tema === 'interior' ? 0 : 0.15, dark: tema === 'interior' ? 0.4 : 0.3, cenarioClima: cen, spawns: {}, entities: [], mcAliado: true, noProps: true }, extra || {});
  const saida = (tx, to, spawn, extra) => Object.assign({ type: 'exit', tx, ty: 9, w: 1, h: 3, to, spawn }, extra || {});
  const porta = (id, tx, to, spawn, label, extra) => Object.assign({ type: 'predio', id, tx, ty: 10, to, spawn, label }, extra || {});
  const ponto = (id, tx, label, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label }, extra || {});
  const movel = (peca, tx, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10 }, extra || {});
  const aliado = (id, perfil, tx, se, extra) => Object.assign({ type: 'aliado', id, perfil, tx, ty: 10, se }, extra || {});
  const ctrl = (sl) => ({ type: 'mc_ctrl', id: 'ctrl_' + sl, sala: sl, tx: 1, ty: 10 });
  const add = (id, spawns, ents) => { const r = R[id]; if (!r) return; Object.assign(r.spawns, spawns); r.entities.push(...ents); };
  const ativa = (id, extra) => Object.assign({ missao: id, estado: 'ativa' }, extra || {});

  // ---------- falas curtas ----------
  const Z = (text) => ({ text });
  const dz = (who) => (text) => ({ who, text });
  const ELY = dz('Elysia'), LIAM = dz('Liam'), GAR = dz('Gareth'), ISI = dz('Isis'), DRA = dz('Draven');
  const say = (G, linhas, cb) => G.say(linhas, cb);
  const P = (G) => G.player, pcx = (G) => G.player.x + G.player.w / 2;
  const passou = (tx) => (G) => pcx(G) > tx * T;
  const flag = (k) => (G) => !!G.S.flags[k];
  const marca = (k) => (G) => { G.S.flags[k] = true; };
  const avanca = (id, obj) => (G) => { if (MS()) MS().avanca(G, id, obj, 1); };
  const fala = (G, a, t, d) => AL() && AL().fala(G, a, t, d);
  const some = (a) => { if (!a) return; if (V.fx && V.fx.emit) V.fx.emit('smoke', a.cx(), a.y + a.h / 2, { n: 12, c: '20,16,28' }); a.modo = 'fora'; a.ally = false; };
  const surge = (G, a, tx, modo) => { if (!a) return; a.x = tx * T - a.w / 2; a.y = 10 * T - a.h; a.vy = 0; a.modo = modo || 'segue'; a.ally = true; if (V.fx && V.fx.emit) V.fx.emit('smoke', a.cx(), a.y + a.h / 2, { n: 12, c: '20,16,28' }); };

  // ---------- missões (diário, recompensas) ----------
  const M = (id, titulo, entre, desc, objetivos, recompensa) => ({ id, titulo, obrig: true, entre, desc, objetivos, recompensa, coliseu: true });
  const o = (id, texto, n) => ({ id, tipo: 'entregar', alvo: 'mc_' + id, texto, n: n || 1 });
  V.MISSOES = V.MISSOES || {};
  Object.assign(V.MISSOES, {
    MC1: M('MC1', 'Runas na Estrada', [133, 137], 'Elysia Onsep, competidora do torneio, vai regravar o selo Onsep da ravina, que rachou e deixou os bichos do deserto seguirem a caravana. Proteger Elysia enquanto ela grava as runas.',
      [o('ravina', 'Atravessar a ravina'), o('runas', 'Proteger as três runas', 3)], [{ da: 'eq_amuleto_selo' }, { xp: 300 }, { ouro: 60 }]),
    MC2: M('MC2', 'Código de Prata', [135, 137], 'Na noite da estalagem, bichos do deserto invadem o estábulo. Liam Vanires, filho do Rei, de volta de uma missão fora da capital, segura o pátio. Zero entra pela janela do palheiro e abre a porta para ele.',
      [o('patio', 'Segurar o pátio com Liam'), o('tranca', 'Tirar a tranca da porta do estábulo'), o('estabulo', 'Limpar o estábulo')], [{ da: 'katar_do_anjo_de_prata' }, { xp: 320 }, { ouro: 70 }]),
    MC3: M('MC3', 'Fornalha Fria', [138, 147], 'A fornalha do Olho de Ferro apagou: coisas subiram do esgoto pelo duto. Sem fornalha não há plaqueta de competidor, e sem plaqueta não há inscrição. Gareth Aron desce para resolver.',
      [o('porao', 'Limpar o porão com Gareth'), o('duto', 'Passar pelo duto e segurar a fornalha'), o('fornalha', 'Reacender a fornalha')], [{ da: 'wakizashi_coracao_de_brasa' }, { xp: 340 }, { flag: 'plaqueta_competidor' }]),
    MC4: M('MC4', 'O Que Sobe da Grade', [141, 147], 'Crianças somem no Curtume do Bairro Baixo. Isis Boamek desce atrás do que mora sob a grade velha, e leva Zero junto.',
      [o('becos', 'Atravessar os becos do Curtume'), o('grade', 'Baixar a grade quando os bichos passarem'), o('ninho', 'Destruir o ninho')], [{ da: 'eq_luvas_garra' }, { xp: 360 }, { ouro: 80 }]),
    MC5: M('MC5', 'As Jaulas', [141, 147], 'As feras da exibição do torneio escaparam das jaulas sob o Coliseu. Draven Boamek quer resolver antes que o pai saiba, e quer ver como luta o Fozag de dez anos.',
      [o('lados', 'Limpar o seu lado da grade'), o('grade', 'Erguer a grade para Draven'), o('fosso', 'Limpar o fosso de exibição')], [{ da: 'adaga_noturna' }, { xp: 380 }, { ouro: 80 }]),
    MC6: M('MC6', 'Sem Palavras', [145, 147], 'À noite, algo caça sob os arcos da ponte do Coliseu. Kael Koani desce sem dizer nada. Zero vai atrás.',
      [o('arcos', 'Descer aos arcos com Kael'), o('sozinho', 'Atravessar a passarela de baixo'), o('ninho', 'Limpar o ninho do arco maior')], [{ da: 'katar_ametista_sombria' }, { xp: 420 }, { flag: 'viu_pantano' }]),
  });
  const MISS = {
    MC1: { perfil: 'elysia', prefixo: 'mc_ely_', salas: ['mc_ely_ravina', 'mc_ely_circulo'], inicio: ['mc_ely_ravina', 'de_estrada'] },
    MC2: { perfil: 'liam', prefixo: 'mc_liam_', salas: ['mc_liam_patio', 'mc_liam_estabulo'], inicio: ['mc_liam_patio', 'de_estalagem'] },
    MC3: { perfil: 'gareth', prefixo: 'mc_gar_', salas: ['mc_gar_porao', 'mc_gar_fornalha'], inicio: ['mc_gar_porao', 'de_forjas'] },
    MC4: { perfil: 'isis', prefixo: 'mc_isis_', salas: ['mc_isis_becos', 'mc_isis_ninho'], inicio: ['mc_isis_becos', 'de_baixo'] },
    MC5: { perfil: 'draven', prefixo: 'mc_dra_', salas: ['mc_dra_jaulas', 'mc_dra_fosso'], inicio: ['mc_dra_jaulas', 'de_treino'] },
    MC6: { perfil: 'kael', prefixo: 'mc_kael_', salas: ['mc_kael_arcos'], inicio: ['mc_kael_arcos', 'de_terraco'] },
  };
  V.MC_MISSOES = MISS;
  const est = (G, id) => (MS() ? MS().estado(G.S, id) : 'nova');
  const feita = (G, id) => est(G, id) === 'feita';
  // começar: diálogo de contexto, bálsamo de quem pede ajuda (para Zero poder entregar), e a primeira sala
  const comeca = (G, id, linhas, presente) => {
    const vai = () => { const m = MISS[id]; G.changeRoom(m.inicio[0], m.inicio[1]); };
    if (est(G, id) === 'ativa') { vai(); return; }
    say(G, linhas, () => {
      if (!MS().inicia(G, id)) return;
      if (presente) V.acao(G, { da: presente });
      vai();
    });
  };

  // ---------- quem chama Zero (o aliado parado no lugar de origem) ----------
  V.MC_FALAS = Object.assign(V.MC_FALAS || {}, {
    mc1: { prompt: (G) => (est(G, 'MC1') === 'ativa' ? 'Seguir Elysia até a ravina' : 'Falar com Elysia'),
      faz: (G) => comeca(G, 'MC1', [ELY('Você é o Fozag da caravana. Bom. Preciso de alguém que não corra.'),
        ELY('Sou Elysia, dos Onsep. Os Onsep gravam selos nesta estrada há gerações: é o que mantém o deserto do lado de lá.'),
        ELY('O marco da ravina rachou. Foi por ali que os bichos seguiram a caravana até a fazenda.'),
        ELY('Eu regravo as runas, mas enquanto gravo não me defendo. Você me cobre.'),
        ELY('Toma: bálsamo do Véu Branco. Se eu cair, você me passa. Se eu cair de vez, a estrada fica aberta.')], ['balsamo', 2]) },
    mc2: { prompt: (G) => (est(G, 'MC2') === 'ativa' ? 'Seguir Liam até o pátio' : 'Falar com o cavaleiro'),
      faz: (G) => comeca(G, 'MC2', [Z('Um rapaz de armadura clara, com o brasão real no ombro coberto de poeira de estrada. Liam Vanires, filho do Rei, voltando de uma missão fora da capital.'),
        LIAM('Você. O garoto da caravana. Os bichos do deserto entraram no estábulo. O carroceiro ficou lá dentro, com os cavalos.'),
        LIAM('Código de Prata, Seção V: golpe só é justo se não falhar. Então não erre.'),
        LIAM('Bálsamo. Se eu cair, use em mim. Um príncipe caído no estábulo seria uma história ruim para a capital.')], ['balsamo', 2]) },
    mc3: { prompt: (G) => (est(G, 'MC3') === 'ativa' ? 'Descer ao porão com Gareth' : 'Falar com Gareth'),
      faz: (G) => comeca(G, 'MC3', [GAR('O pequeno Fozag! Veio buscar plaqueta? A fila parou. A fornalha de baixo apagou.'),
        GAR('Coisa subiu do esgoto pelo duto da fornalha. Comeram o carvão, morderam um aprendiz. Meu pai mandou fechar e esperar a guarda.'),
        GAR('Eu não espero. Sem fornalha não tem plaqueta, e sem plaqueta ninguém se inscreve. Nem você.'),
        GAR('Bálsamo. Se eu cair, me acorda com isso. Se eu morrer, meu pai me mata.')], ['balsamo', 2]) },
    mc4: { prompt: (G) => (est(G, 'MC4') === 'ativa' ? 'Seguir Isis pelo beco' : 'Falar com a garota de vinho'),
      faz: (G) => comeca(G, 'MC4', [ISI('Psst. Fozag. Não olha para mim, olha para a grade do beco.'),
        ISI('Três crianças sumiram do Curtume em dez noites. A guarda diz que fugiram. Criança do Bairro Baixo não foge: some.'),
        ISI('Sou Isis. Boamek. A arena é nossa, e a cidade em volta também. Se meu irmão souber que desci sozinha, me tranca.'),
        ISI('Então não desço sozinha. Toma: bálsamo que eu tirei de um clérigo. Se eu cair, devolve.')], ['balsamo', 2]) },
    mc5: { prompt: (G) => (est(G, 'MC5') === 'ativa' ? 'Descer às jaulas com Draven' : 'Falar com Draven'),
      faz: (G) => comeca(G, 'MC5', [DRA('Então é você o Fozag de dez anos. Pensei que fosse conversa de apostador.'),
        DRA('Eu treino os Gatunos. Hoje não: as jaulas embaixo do Coliseu abriram. As feras da exibição do torneio estão soltas no subsolo.'),
        DRA('Meu pai não pode saber antes de eu resolver. Os Boamek não perdem fera e não perdem a cara.'),
        DRA('Você vem porque eu quero ver um Fozag lutar antes da arena. Bálsamo, se precisar de mim. Não vai precisar.')], ['balsamo', 2]) },
  });

  // ---------- portas nas salas antigas ----------
  add('est_b', { de_ravina: { tx: 86, ty: 10, face: -1 } }, [
    aliado('al_ely_host', 'elysia', 84, null, { cond: { flag: 'kael_ok', semFlag: 'mis_MC1' }, modo: 'parado', fala: 'mc1', face: -1 }),
  ]);
  add('ef_estalagem', { de_patio_mc: { tx: 9, ty: 10, face: 1 } }, [
    aliado('al_liam_host', 'liam', 7, null, { cond: { missao: 'N60', semFlag: 'mis_MC2' }, modo: 'parado', fala: 'mc2', face: 1 }),
  ]);
  add('vf_forjas', { de_porao: { tx: 60, ty: 10, face: -1 } }, [
    aliado('al_gar_host', 'gareth', 62, null, { cond: { passoMin: 138, semFlag: 'mis_MC3' }, modo: 'parado', fala: 'mc3', face: -1 }),
  ]);
  add('vf_baixo', { de_curtume: { tx: 86, ty: 10, face: 1 } }, [
    aliado('al_isis_host', 'isis', 88, null, { cond: { passoMin: 141, semFlag: 'mis_MC4' }, modo: 'parado', fala: 'mc4', face: -1 }),
  ]);
  add('vf_treino', { de_jaulas: { tx: 64, ty: 10, face: -1 } }, [
    aliado('al_dra_host', 'draven', 64, null, { cond: { passoMin: 141, semFlag: 'mis_MC5' }, modo: 'parado', fala: 'mc5', face: -1 }),
  ]);
  add('val_d', { de_arcos: { tx: 74, ty: 10, face: -1 } }, []);
  // a passagem para o Acampamento do Torneio espera a missão de Elysia (antes: só as conversas sobre Kael)
  if (R.est_b) { const x = R.est_b.entities.find((e) => e.type === 'exit' && e.to === 'est_c'); if (x) x.requires = 'mc_ely_estrada'; }

  // =================== MC1 — Elysia Onsep: Runas na Estrada ===================
  const r1 = R.mc_ely_ravina = sala('mc_ely_ravina', 'Ravina do Marco', 14, 96, 'dusk', 'rochas', 'stone', { bg: 'fortaleza_penhascos', audio: 'deserto', wind: 0.35 });
  r1.spawns = { de_estrada: { tx: 3, ty: 10, face: 1 }, de_circulo: { tx: 92, ty: 10, face: -1 } };
  fill(r1.grid, 44, 6, 50, 6, 2); fill(r1.grid, 40, 8, 43, 8, 2);
  r1.entities.push(saida(0, 'est_b', 'de_ravina'), saida(95, 'mc_ely_circulo', 'de_ravina'), ctrl('mc_ely_ravina'),
    { type: 'sign', tx: 9, ty: 10, text: 'Marco de pedra dos Onsep, rachado de cima a baixo. As runas verdes estão apagadas na metade.' },
    aliado('al_ely', 'elysia', 5, ativa('MC1', { semFlag: 'mc_ely_separou' })));
  const r2 = R.mc_ely_circulo = sala('mc_ely_circulo', 'Círculo do Marco', 14, 70, 'dusk', 'ruinas', 'stone', { bg: 'deserto_ruinas', audio: 'deserto', wind: 0.3 });
  r2.spawns = { de_ravina: { tx: 3, ty: 10, face: 1 } };
  r2.entities.push(saida(0, 'mc_ely_ravina', 'de_circulo'), saida(69, 'est_b', 'de_ravina', { requires: 'mis_MC1', label: 'Estrada Verde' }), ctrl('mc_ely_circulo'),
    { type: 'sign', tx: 26, ty: 10, text: 'Marco de pedra: a primeira runa, apagada.' }, { type: 'sign', tx: 36, ty: 10, text: 'Marco de pedra: a segunda runa, rachada.' },
    { type: 'sign', tx: 46, ty: 10, text: 'Marco de pedra: a terceira runa, quase sumida.' },
    aliado('al_ely2', 'elysia', 30, ativa('MC1'), { modo: 'fora' }));
  const runa = (n, tx) => ({
    faz(G, c) { const a = c.ally; if (!a) return; a.modo = 'vai'; a.alvoX = tx * T; a.depois = 'conjura'; a.conjT = 7; fala(G, a, n === 1 ? 'Primeira runa. Não deixa nada chegar em mim.' : n === 2 ? 'Segunda. Eles sentem o selo fechando.' : 'Última. Agora vêm todos.', 2.4); },
    onda: n === 1 ? [['carniceiro', tx + 16], ['fera_deserto', tx - 14]] : n === 2 ? [['fera_deserto', tx + 18], ['carniceiro', tx - 16], ['aranha_ossos', tx + 22]] : [['carniceiro', tx + 18], ['fera_deserto', tx - 18], ['descarnado', tx + 22], ['fera_deserto', tx - 22]],
    ate(G, c) { const a = c.ally; return !a || (a.modo === 'conjura' && a.conjT <= 0) || a.modo === 'segue'; },
    fim(G, c) { if (c.ally) c.ally.modo = 'segue'; avanca('MC1', 'runas')(G); G.toast('Runa ' + n + ' de 3 gravada.'); if (V.audio) V.audio.play('save'); },
  });
  V.MC_ROTEIRO = Object.assign(V.MC_ROTEIRO || {}, {
    mc_ely_ravina: [
      { quando: passou(16), faz(G, c) { fala(G, c.ally, 'Fica perto. Eles vêm pelo cheiro da carne da caravana.', 2.2); }, onda: [['fera_deserto', 32], ['fera_deserto', 36], ['carniceiro', 40]] },
      { quando: passou(42), faz(G, c) { say(G, [ELY('O marco de cima é meu: subo pela trilha dos Onsep.'), ELY('Você vai por baixo, pela ravina. Nos vemos no Círculo. Não morra antes.')], () => { const a = AL().aliado(G); if (a) { a.modo = 'vai'; a.alvoX = 48 * T; a.depois = 'fora'; } G.S.flags.mc_ely_separou = true; }); },
        ate: (G) => !AL().aliado(G) || AL().aliado(G).modo === 'fora' },
      { quando: passou(54), faz(G) { G.toast('Sozinho na ravina. Elysia segue pela trilha de cima.'); }, onda: [['carniceiro', 64], ['aranha_braco', 70], ['carniceiro', 76], ['fera_deserto', 82]], fim: avanca('MC1', 'ravina') },
    ],
    mc_ely_circulo: [
      { quando: passou(12), faz(G, c) { const a = c.ally; if (a) { surge(G, a, 30, 'segue'); a.y = 4 * T; } say(G, [Z('Elysia desce da trilha de cima e cai de pé na areia do Círculo.'), ELY('Cheguei. Eles também.')]); },
        onda: [['carniceiro', 52], ['fera_deserto', 58], ['descarnado', 8]] },
      runa(1, 26), runa(2, 36), runa(3, 46),
      { faz(G) { say(G, [Z('As três runas acendem juntas. O ar do lado do deserto fica pesado, como uma porta que fecha.'),
        ELY('O selo segurou.'), ELY('Não sei por que um Fozag ajuda sem pedir nada. Mas os Onsep pagam o que devem.'),
        Z('Ela tira do pescoço um amuleto gasto e põe na mão de Zero.'), ELY('Na arena eu não vou pegar leve. Nem você.')], () => { G.S.flags.mc_ely_estrada = true; MS().conclui(G, 'MC1'); }); } },
    ],
  });

  // =================== MC2 — Liam Vanires: Código de Prata ===================
  const l1 = R.mc_liam_patio = sala('mc_liam_patio', 'Pátio do Estábulo (noite)', 46, 80, 'dusk', 'estalagem', 'grass', { bg: 'estrada_floresta', audio: 'estrada_verde', dark: 0.45, wind: 0.12 });
  l1.spawns = { de_estalagem: { tx: 3, ty: 10, face: 1 }, de_estabulo: { tx: 70, ty: 10, face: -1 } };
  l1.entities.push(movel('celeiro_estabulo_01', 66, { h: 210 }), movel('mobilia_barril_02', 30, { h: 52 }),
    saida(0, 'ef_estalagem', 'de_patio_mc'), ctrl('mc_liam_patio'),
    porta('pc_palheiro', 70, 'mc_liam_estabulo', 'de_palheiro', 'Janela do palheiro', { se: { flag: 'mc_liam_janela' }, texto: 'A janela do palheiro, alta e estreita. Um menino passa. Agora, com os bichos no pátio, não dá.' }),
    aliado('al_liam', 'liam', 6, ativa('MC2', { semFlag: 'mc_liam_portao' })));
  const l2 = R.mc_liam_estabulo = sala('mc_liam_estabulo', 'Estábulo da Estalagem', 46, 64, 'interior', 'abrigo', 'stone', { bg: 'masmorra', audio: 'interiores', dark: 0.5 });
  l2.spawns = { de_palheiro: { tx: 4, ty: 10, face: 1 } };
  l2.entities.push(saida(0, 'mc_liam_patio', 'de_estabulo', { label: 'Janela do palheiro' }), ctrl('mc_liam_estabulo'),
    { type: 'sign', tx: 8, ty: 10, text: 'Feno espalhado, cavalos batendo nas baias. No chão, rastro de garra e de sangue de cavalo.' },
    ponto('pt_tranca', 54, 'Tirar a tranca da porta', { se: { flag: 'mc_liam_pode', semFlag: 'mc_liam_portao' }, faz: { evento: 'mc_liam_tranca' }, linhas: ['A tranca é uma viga inteira. Zero empurra com o ombro, depois com as costas.'] }),
    { type: 'mc_grade', id: 'porta_estabulo', tx: 58, ty: 10, flag: 'mc_liam_portao' },
    saida(63, 'ef_estalagem', 'de_patio_mc', { requires: 'mis_MC2', label: 'Pátio da estalagem' }),
    aliado('al_liam2', 'liam', 61, ativa('MC2'), { modo: 'fora' }));
  EV.mc_liam_tranca = function (G) {
    G.S.flags.mc_liam_portao = true; avanca('MC2', 'tranca')(G); if (V.audio) V.audio.play('door'); G.shake(0.3);
    const a = AL().aliado(G); if (a) { surge(G, a, 61, 'segue'); fala(G, a, 'Bom trabalho. Agora, juntos.', 2); }
  };
  Object.assign(V.MC_ROTEIRO, {
    mc_liam_patio: [
      { quando: passou(14), faz(G, c) { fala(G, c.ally, 'Comigo! Não deixe que cerquem você!', 2); }, onda: [['fera_deserto', 42], ['carniceiro', 48], ['fera_deserto', 54], ['carniceiro', 36]], fim: avanca('MC2', 'patio') },
      { faz(G) { say(G, [LIAM('A porta grande emperrou: travaram por dentro, e alguma coisa caiu em cima.'), LIAM('A janela do palheiro é do tamanho de um menino. Entre, tire a tranca. Eu seguro o pátio.')], () => { G.S.flags.mc_liam_janela = true; const a = AL().aliado(G); if (a) { a.modo = 'vai'; a.alvoX = 60 * T; a.depois = 'parado'; } }); }, ate: flag('mc_liam_janela') },
    ],
    mc_liam_estabulo: [
      { quando: passou(10), faz(G) { G.toast('Sozinho no estábulo. Liam segura o pátio do outro lado da porta.'); }, onda: [['descarnado', 30], ['gestante', 40], ['descarnado', 46]], fim: marca('mc_liam_pode') },
      { faz(G) { G.toast('A tranca da porta, ao fundo.'); }, ate: flag('mc_liam_portao') },
      { faz(G) { say(G, [Z('Pelo alçapão do feno, mais deles, atraídos pelo cheiro dos cavalos.')]); }, onda: [['fera_deserto', 20], ['carniceiro', 12], ['fera_deserto', 34], ['ceifador', 26]], fim: avanca('MC2', 'estabulo') },
      { faz(G) { say(G, [Z('Atrás das baias, o carroceiro da caravana sai engatinhando, abraçado a um balde.'), LIAM('De pé. Acabou.'),
        LIAM('Fozag, não é? Na arena, se cruzarmos, não espere piedade. Espere justiça.'),
        Z('Liam solta do cinto um katar de prata e o entrega a Zero.'), LIAM('De uma missão que deu certo. Esta também deu.')], () => MS().conclui(G, 'MC2')); } },
    ],
  });

  // =================== MC3 — Gareth Aron: Fornalha Fria ===================
  const g1 = R.mc_gar_porao = sala('mc_gar_porao', 'Porão da Fornalha Aron', 49, 80, 'interior', 'ferraria', 'stone', { bg: 'masmorra_arcos', audio: 'forja', dark: 0.42 });
  g1.spawns = { de_forjas: { tx: 3, ty: 10, face: 1 } };
  g1.entities.push(saida(0, 'vf_forjas', 'de_porao'), ctrl('mc_gar_porao'), movel('mobilia_bigorna_01', 12, { h: 50 }),
    { type: 'sign', tx: 8, ty: 10, text: 'O porão do Olho de Ferro: carvão espalhado, ferramentas no chão, marcas de dentes num cabo de martelo.' },
    { type: 'mc_grade', id: 'entulho', tx: 56, ty: 10, flag: 'mc_gar_rompeu' },
    porta('pc_duto', 50, 'mc_gar_fornalha', 'de_duto', 'Duto de ar (só passa um menino)', { forma: 'alcapao', se: { flag: 'mc_gar_duto' }, texto: 'Um duto estreito de ar quente, cheio de fuligem.' }),
    aliado('al_gar', 'gareth', 6, ativa('MC3', { semFlag: 'mc_gar_rompeu' })));
  const g2 = R.mc_gar_fornalha = sala('mc_gar_fornalha', 'Boca da Fornalha', 49, 70, 'interior', 'ferraria', 'stone', { bg: 'masmorra_arcos', audio: 'forja', dark: 0.5 });
  g2.spawns = { de_duto: { tx: 6, ty: 10, face: 1 } };
  g2.entities.push(ctrl('mc_gar_fornalha'), movel('fachada_parede_lareira_01', 50, { h: 260 }),
    ponto('pt_fornalha', 50, 'Acender a fornalha', { se: { flag: 'mc_gar_pronto', semFlag: 'mc_gar_aceso' }, faz: { evento: 'mc_gar_fornalha' }, linhas: ['Zero puxa a corrente do fole com o corpo inteiro. O carvão estala, fica vermelho, depois branco.'] }),
    saida(69, 'vf_forjas', 'de_porao', { requires: 'mis_MC3', label: 'Escada para a Rua das Forjas' }),
    aliado('al_gar2', 'gareth', 4, ativa('MC3'), { modo: 'fora' }));
  EV.mc_gar_fornalha = function (G) { G.S.flags.mc_gar_aceso = true; avanca('MC3', 'fornalha')(G); if (V.fx && V.fx.emit) V.fx.emit('spark', 50 * T, 8 * T, { n: 30, c: '255,160,60' }); G.shake(0.2); };
  Object.assign(V.MC_ROTEIRO, {
    mc_gar_porao: [
      { quando: passou(14), faz(G, c) { fala(G, c.ally, 'Olha o tamanho disso! Comeram meu carvão!', 2.2); }, onda: [['demonio_umido', 30], ['aranha_umida', 36], ['demonio_umido', 42]], fim: avanca('MC3', 'porao') },
      { quando: passou(44), faz(G) { say(G, [GAR('Entulho. O teto do corredor cedeu.'), GAR('Eu abro na marra: Forja Rápida e pancada até ceder. Faz barulho e demora.'), GAR('O duto passa por cima. Você cabe. Chegue na fornalha antes deles e segure lá.')], () => { G.S.flags.mc_gar_duto = true; const a = AL().aliado(G); if (a) { a.modo = 'vai'; a.alvoX = 53 * T; a.depois = 'parado'; } }); }, ate: flag('mc_gar_duto') },
    ],
    mc_gar_fornalha: [
      { quando: passou(10), faz(G) { G.toast('Sozinho, na boca da fornalha. Do outro lado da parede, as pancadas de Gareth.'); }, onda: [['aranha_umida', 30], ['demonio_umido', 40], ['inseto_umido', 46], ['aranha_umida', 54]], fim: avanca('MC3', 'duto') },
      { faz(G, c) { G.shake(0.8); if (V.audio) V.audio.play('land'); G.S.flags.mc_gar_rompeu = true; const a = c.ally; if (a) { surge(G, a, 5, 'segue'); if (V.fx && V.fx.emit) V.fx.emit('dust', 3 * T, 9 * T, { n: 30, spread: 60 }); }
        say(G, [Z('A parede da esquerda estoura em pó e brasa.'), GAR('Forja Rápida! Falei que abria.'), GAR('Lá no fundo: a mãe deles.')]); }, onda: [['tecelao_gore', 60], ['demonio_umido', 64], ['aranha_umida', 22]] },
      { faz(G) { G.S.flags.mc_gar_pronto = true; say(G, [GAR('Agora a fornalha. A corrente do fole, ali. Puxa com o corpo.')]); }, ate: flag('mc_gar_aceso') },
      { faz(G) { say(G, [GAR('Ouve isso? Fornalha viva.'), Z('Gareth bate três plaquetas de competidor em sequência, rápido demais para quem não nasceu numa forja.'),
        GAR('Uma é sua. E isto também.'), Z('Uma wakizashi de lâmina escura, ainda morna.'),
        GAR('Coração de Brasa. Não é presente: é para você chegar inteiro até a minha luta. Quero te derrubar direito.')], () => MS().conclui(G, 'MC3')); } },
    ],
  });

  // =================== MC4 — Isis Boamek: O Que Sobe da Grade ===================
  const i1 = R.mc_isis_becos = sala('mc_isis_becos', 'Becos do Curtume', 52, 100, 'dusk', 'cidade_baixa', 'stone', { bg: 'valfendra_noite', audio: 'valfendra', dark: 0.45 });
  i1.spawns = { de_baixo: { tx: 3, ty: 10, face: 1 }, de_ninho: { tx: 40, ty: 10, face: 1 } };
  i1.entities.push(saida(0, 'vf_baixo', 'de_curtume'), ctrl('mc_isis_becos'),
    { type: 'sign', tx: 8, ty: 10, text: 'Curtume. Couro pendurado para secar, tinas de cal, cheiro de bicho morto. Uma grade velha no chão, solta.' },
    porta('pc_porao_curtume', 40, 'mc_isis_ninho', 'de_becos', 'Porão do Curtume', { forma: 'alcapao', se: { flag: 'mc_isis_grade' }, texto: 'Um alçapão de tábua. Lá embaixo, um cheiro adocicado. Ainda não.' }),
    ponto('pt_grade', 70, 'Baixar a grade do curtume', { se: { flag: 'mc_isis_isca', semFlag: 'mc_isis_grade' }, faz: { evento: 'mc_isis_grade' }, linhas: ['Zero solta a corrente. A grade desce rangendo e trava no chão.'] }),
    { type: 'mc_grade', id: 'grade_curtume', tx: 74, ty: 10, flag: 'mc_isis_grade' },
    aliado('al_isis', 'isis', 6, ativa('MC4')));
  const i2 = R.mc_isis_ninho = sala('mc_isis_ninho', 'Porão do Curtume', 52, 60, 'interior', 'esgoto_cidade', 'stone', { bg: 'esgoto_arcos', audio: 'galerias_esgoto', dark: 0.6 });
  i2.spawns = { de_becos: { tx: 3, ty: 10, face: 1 } };
  i2.entities.push(saida(0, 'mc_isis_becos', 'de_ninho'), ctrl('mc_isis_ninho'), saida(59, 'vf_baixo', 'de_curtume', { requires: 'mis_MC4', label: 'Escada do Curtume' }),
    aliado('al_isis2', 'isis', 5, ativa('MC4')));
  EV.mc_isis_grade = function (G) {
    G.S.flags.mc_isis_grade = true; avanca('MC4', 'grade')(G); if (V.audio) V.audio.play('door'); G.shake(0.25);
  };
  Object.assign(V.MC_ROTEIRO, {
    mc_isis_becos: [
      { quando: passou(14), faz(G, c) { fala(G, c.ally, 'Ah, que nojo. Corta!', 1.8); }, onda: [['aranha_umida', 28], ['aranha_umida', 32], ['demonio_umido', 38]], fim: avanca('MC4', 'becos') },
      { quando: passou(52), faz(G) { say(G, [ISI('Caçam pelo cheiro. Então eu viro cheiro.'), ISI('Quando eles passarem da grade, você baixa. Não importa onde eu estiver.')], () => {
          const a = AL().aliado(G); some(a); G.S.flags.mc_isis_sumiu = true;
        }); }, ate: (G, c) => c.etT > 1.2 && G.S.flags.mc_isis_sumiu },
      { faz(G, c) { const a = c.ally; if (a) { surge(G, a, 90, 'parado'); a.ilusao = true; } G.S.flags.mc_isis_isca = true; AL().onda(G, [['demonio_umido', 80], ['aranha_umida', 84], ['demonio_umido', 86]], 'isca'); for (const e of G.ents) if (e._mcOnda === 'isca') e.lastSeenX = 90 * T;
        G.toast('Isis aparece no fim do beco, depois da grade. Os bichos sobem da grade velha e correm para ela.'); }, ate: flag('mc_isis_grade') },
      { faz(G, c) { const a = c.ally; if (a) { some(a); a.ilusao = false; const px = Math.round(pcx(G) / T) - 2; surge(G, a, Math.max(3, px), 'segue'); }
        say(G, [Z('A Isis do fim do beco se desfaz como fumaça. Os bichos ficam presos atrás da grade, mordendo o ferro.'), ISI('Eu disse que virava cheiro.'), ISI('O ninho é embaixo. O porão do curtume, ali atrás.')]); } },
    ],
    mc_isis_ninho: [
      { quando: passou(12), faz(G) { say(G, [Z('Teia, ossos pequenos, um sapato de criança. O cheiro chega antes da luz.'), ISI('Não olha para o sapato. Olha para cima.')]); },
        onda: [['tecela', 40], ['aranha_umida', 30], ['aranha_umida', 46], ['dama_aranha', 50]], fim: avanca('MC4', 'ninho') },
      { faz(G) { say(G, [ISI('Acabou. Ninguém mais some do Curtume.'), ISI('Não conta para o Draven. ...Tá, conta. Ele vai fingir que não liga.'),
        Z('Isis joga para Zero um par de luvas com garras costuradas nos dedos.'), ISI('Estavam no ninho. Do último que tentou. Combinam com você.')], () => MS().conclui(G, 'MC4')); } },
    ],
  });

  // =================== MC5 — Draven Boamek: As Jaulas ===================
  const d1 = R.mc_dra_jaulas = sala('mc_dra_jaulas', 'Jaulas sob o Coliseu', 54, 100, 'interior', 'masmorra', 'stone', { bg: 'masmorra_arcos', audio: 'coliseu_duelo', dark: 0.45 });
  d1.spawns = { de_treino: { tx: 3, ty: 10, face: 1 }, de_fosso: { tx: 96, ty: 10, face: -1 } };
  d1.entities.push(saida(0, 'vf_treino', 'de_jaulas'), ctrl('mc_dra_jaulas'), movel('mobilia_grade_01', 20, { h: 110, sobe: 0 }), movel('mobilia_grade_01', 80, { h: 110 }),
    { type: 'sign', tx: 8, ty: 10, text: 'Jaulas de exibição do torneio. Portas arrancadas das dobradiças por dentro.' },
    ponto('pt_jaulas', 48, 'Erguer a grade', { se: { flag: 'mc_dra_lado', semFlag: 'mc_dra_grade' }, faz: { evento: 'mc_dra_grade' }, linhas: ['A manivela é pesada para um menino. Zero gira com as duas mãos.'] }),
    { type: 'mc_grade', id: 'grade_jaulas', tx: 52, ty: 10, flag: 'mc_dra_grade' },
    saida(99, 'mc_dra_fosso', 'de_jaulas'),
    aliado('al_dra', 'draven', 6, ativa('MC5')));
  const d2 = R.mc_dra_fosso = sala('mc_dra_fosso', 'Fosso de Exibição', 54, 64, 'dusk', 'coliseu', 'stone', { bg: 'coliseu_ruinas', audio: 'coliseu_duelo', dark: 0.3 });
  d2.spawns = { de_jaulas: { tx: 3, ty: 10, face: 1 } };
  d2.entities.push(saida(0, 'mc_dra_jaulas', 'de_fosso'), ctrl('mc_dra_fosso'), saida(63, 'vf_treino', 'de_jaulas', { requires: 'mis_MC5', label: 'Campo dos Gatunos' }),
    aliado('al_dra2', 'draven', 5, ativa('MC5')));
  EV.mc_dra_grade = function (G) {
    G.S.flags.mc_dra_grade = true; avanca('MC5', 'grade')(G); if (V.audio) V.audio.play('door');
    const a = AL().aliado(G); if (a) { a.modo = 'segue'; fala(G, a, 'Demorou. Do meu lado sobrou trabalho.', 2); }
  };
  Object.assign(V.MC_ROTEIRO, {
    mc_dra_jaulas: [
      { quando: passou(18), faz(G) { say(G, [DRA('Grade baixada no meio do corredor. A manivela é deste lado, mas tem fera dos dois.'), DRA('Você limpa aqui. Eu passo pela sombra.')], () => {
          const a = AL().aliado(G); some(a); G.S.flags.mc_dra_sombra = true;
          AL().onda(G, [['fera_deserto', 32], ['carniceiro', 38], ['fera_deserto', 26]], 'lado_z'); AL().onda(G, [['fera_deserto', 64], ['fera_deserto', 70], ['carniceiro', 74]], 'lado_d');
        }); }, ate: (G, c) => c.etT > 1.0 && G.S.flags.mc_dra_sombra },
      { faz(G, c) { const a = c.ally; if (a) surge(G, a, 58, 'parado'); G.toast('Draven sai da sombra do outro lado da grade. Cada um com o seu bando.'); },
        ate: (G) => AL().vivos(G, 'lado_z') === 0, fim(G) { G.S.flags.mc_dra_lado = true; avanca('MC5', 'lados')(G); G.toast('O seu lado está limpo. A manivela da grade, ao lado dela.'); } },
      { ate: flag('mc_dra_grade') },
      { ate: (G) => AL().vivos(G, 'lado_d') === 0, fim(G) { G.toast('Mais fundo: o fosso de exibição.'); } },
    ],
    mc_dra_fosso: [
      { quando: passou(14), faz(G) { say(G, [Z('O fosso de exibição. Areia velha, correntes partidas. O que estava acorrentado aqui está acordado.')]); },
        onda: [['aranha_braco', 40], ['fera_deserto', 46], ['tecela', 52], ['fera_deserto', 26]], fim: avanca('MC5', 'fosso') },
      { faz(G) { say(G, [DRA('Nada mal. Você luta como quem não tem para onde voltar.'), DRA('Na arena, sombra contra sombra. Não segure nada.'),
        Z('Draven joga na areia, aos pés de Zero, uma adaga de lâmina escura.'), DRA('Adaga Noturna. É dos Gatunos que se formam. Você não é Gatuno. Leva assim mesmo.')], () => MS().conclui(G, 'MC5')); } },
    ],
  });

  // =================== MC6 — Kael Koani: Sem Palavras (Kael não fala) ===================
  const k1 = R.mc_kael_arcos = sala('mc_kael_arcos', 'Arcos sob a Ponte do Coliseu', 15, 112, 'dusk', 'cidade_baixa', 'stone', { bg: 'valfendra_noite', audio: 'valfendra', dark: 0.55, wind: 0.2 });
  k1.spawns = { de_terraco: { tx: 3, ty: 10, face: 1 } };
  fill(k1.grid, 46, 7, 52, 7, 2);
  k1.entities.push(saida(0, 'val_d', 'de_arcos'), ctrl('mc_kael_arcos'), saida(111, 'val_d', 'de_arcos', { requires: 'mis_MC6', label: 'Escada para o Terraço' }),
    { type: 'sign', tx: 8, ty: 10, text: 'Os arcos sob a ponte do Coliseu. Lá em cima, a cidade dorme. Aqui embaixo, alguma coisa come.' },
    aliado('al_kael', 'kael', 6, ativa('MC6')));
  Object.assign(V.MC_ROTEIRO, {
    mc_kael_arcos: [
      { quando: passou(16), onda: [['descarnado', 30], ['rastejador_osso', 34], ['descarnado', 26]], fim: avanca('MC6', 'arcos') },
      { quando: passou(40), faz(G) { say(G, [Z('Kael para. Aponta com o queixo a passarela de baixo, para Zero. Depois aponta para si mesmo e para o alto do arco.'), Z('E some na própria sombra.')], () => {
          const a = AL().aliado(G); some(a); G.S.flags.mc_kael_sumiu = true; }); }, ate: (G, c) => c.etT > 0.6 && G.S.flags.mc_kael_sumiu },
      { faz(G) { G.toast('Sozinho na passarela de baixo.'); }, onda: [['ceifador', 58], ['descarnado', 62], ['rastejador_osso', 66]], fim: avanca('MC6', 'sozinho') },
      { quando: passou(72), faz(G, c) { const a = c.ally; if (a) surge(G, a, 84, 'segue'); say(G, [Z('Kael sai da sombra de uma coluna, já no meio de um bando. Não olha para Zero. Abre espaço para ele.')]); },
        onda: [['ceifador', 90], ['rastejador', 94], ['descarnado', 86], ['ceifador', 98]] },
      { faz(G) { say(G, [Z('No arco maior, o ninho: ossos de quem atravessou a ponte de noite.')]); }, onda: [['aranha_braco', 100], ['tecelao_gore', 96], ['ceifador', 104]], fim: avanca('MC6', 'ninho') },
      { faz(G) { say(G, [Z('Kael limpa a lâmina num pano escuro. Olha para Zero um tempo longo.'), Z('Depois aponta o ninho: entre os ossos, uma katar de lâmina roxa, de algum viajante que não chegou ao outro lado.'),
        Z('Quando Zero levanta os olhos, Kael já está subindo a escada. Nenhuma palavra.'), Z('Os Koani observam o adversário antes de lutar. Ele acabou de observar.')], () => { const a = AL().aliado(G); if (a) { a.modo = 'vai'; a.alvoX = 110 * T; a.depois = 'fora'; } MS().conclui(G, 'MC6'); }); } },
    ],
  });

  // ---------- céu e conjunto pintado das salas novas ----------
  const SALAS = ['mc_ely_ravina', 'mc_ely_circulo', 'mc_liam_patio', 'mc_liam_estabulo', 'mc_gar_porao', 'mc_gar_fornalha', 'mc_isis_becos', 'mc_isis_ninho', 'mc_dra_jaulas', 'mc_dra_fosso', 'mc_kael_arcos'];
  V.SALAS_COLISEU = SALAS;
  for (const id of SALAS) if (R[id].tiles && V.TILESET_POR_SALA && !V.TILESET_POR_SALA[id]) V.TILESET_POR_SALA[id] = R[id].tiles;

  // ---------- travas do roteiro ----------
  const cadeia = (f) => Function.prototype.toString.call(f) + (f && f.original ? '\n' + cadeia(f.original) : '');
  const embrulha = (tab, k, fn) => {
    const orig = tab[k]; if (!orig || orig._mc6) return;
    const w = tab[k] = function (G, ent) { return fn(G, ent, orig); };
    w.original = orig; w._mc6 = true; w.toString = () => Function.prototype.toString.call(w) + '\n' + String(fn) + '\n' + cadeia(orig);   // auditorias leem a corrente inteira
  };
  const recua = (G, z) => { const p = P(G); p.x = z.x - p.w - 10; p.vx = 0; };
  // 135 -> 136: a caravana só segue depois da noite do estábulo (MC2)
  embrulha(EV, 'ef_trava_portao', (G, z, orig) => {
    if (G.S.step >= 135 && feita(G, 'N60') && !feita(G, 'MC2') && !G.S.flags.leu_lista_chegada) {
      recua(G, z);
      say(G, [{ who: 'Oram', text: 'Ninguém sai antes de os bichos do estábulo morrerem. O cavaleiro de armadura clara está no pátio da estalagem. Vá ajudar.' }]);
      return;
    }
    return orig(G, z);
  });
  // 138 -> 139: a inscrição pede a plaqueta de competidor da forja Aron (MC3)
  embrulha(TK, 'vl_escriba', (G, ent, orig) => {
    const f = G.S.flags;
    if (!f.inscrito && G.S.step >= 138 && !feita(G, 'MC3')) {
      say(G, [{ who: 'Escriba', text: 'Inscrição? Primeiro a plaqueta de competidor. Toda inscrição leva uma, e quem forja é o Olho de Ferro, na Rua das Forjas.' }, { who: 'Escriba', text: 'Hoje nenhuma plaqueta saiu. Dizem que a fornalha deles apagou.' }]);
      return;
    }
    return orig(G, ent);
  });
  // 145 -> 146: Kael desce aos arcos; Zero vai atrás (MC6 começa na conversa muda do terraço)
  embrulha(TK, 'kael_obs', (G, ent, orig) => {
    const f = G.S.flags;
    if (f.kael_silencio && G.S.step >= 145 && est(G, 'MC6') !== 'feita') {
      if (est(G, 'MC6') === 'ativa') { G.changeRoom('mc_kael_arcos', 'de_terraco'); return; }
      say(G, [{ text: 'Lá embaixo, sob os arcos da ponte, um grito curto. Depois nada.' }, { text: 'Kael se levanta. Olha para Zero. Olha para a escada que desce aos arcos.' },
        { text: 'Não diz nada. Começa a descer, sem esperar para ver se Zero vem.' }], () => { if (MS().inicia(G, 'MC6')) G.changeRoom('mc_kael_arcos', 'de_terraco'); });
      return;
    }
    return orig(G, ent);
  });
  // 146 -> 147: o Arauto só chama quem já conhece os seis
  const NOMES = { MC3: 'Gareth Aron, na Rua das Forjas', MC4: 'Isis Boamek, no Bairro Baixo', MC5: 'Draven Boamek, no Campo dos Gatunos', MC6: 'Kael Koani, no Terraço do Coliseu' };
  embrulha(TK, 'vl_arauto', (G, ent, orig) => {
    const f = G.S.flags;
    if (!f.c15_fim && f.noite_ok) {
      const falta = ['MC3', 'MC4', 'MC5', 'MC6'].filter((id) => !feita(G, id));
      if (falta.length) {
        say(G, [{ who: 'Arauto', text: 'Antes dos portões, o costume: todo competidor conhece os outros fora da arena. Falta você cruzar com ' + falta.map((id) => NOMES[id] || V.MISSOES[id].titulo).join('; ') + '.' }]);
        return;
      }
    }
    return orig(G, ent);
  });
  // a noite da N60: gritos no estábulo
  const instala = () => {
    for (const id in MISS) V.aliados.MISSOES[id] = MISS[id];
    // saves antigos já depois da estrada: a passagem da Estrada Verde não fica trancada para quem volta
    if (V.estado) V.estado.on('entrou', (G, d) => { if (d.id === 'est_b' && G.S.step >= 137) G.S.flags.mc_ely_estrada = true; });
    if (V.estado) V.estado.on('missao_feita', (G, d) => {
      if (d.id === 'N60' && !feita(G, 'MC2')) G.toast('Lá fora, no pátio da estalagem, cavalos relincham. Alguém grita por ajuda.');
    });
  };
  if (V.aliados && V.aliados.registra) V.aliados.registra(instala);
})(window.V);
