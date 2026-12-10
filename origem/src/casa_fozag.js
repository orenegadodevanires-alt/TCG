(function (V) {
  'use strict';
  // A Casa Fozag: o segredo e o reconhecimento (pedido do autor, 13/11; cronologia escolhida pelo autor: fim do
  // Cap. IV, logo depois da Decisão, antes do "Mais Um Ano").
  //  - ANTES (flag fz_reconhecido ausente): Zero é "o da Contenção". O Salão Nobre é fechado para ele, Ludo e Blade
  //    não aparecem nas salas da Casa, e os guardas negam que Blade tenha irmão;
  //  - A CENA: depois das quatro provas, Ludo entra na sala da Avaliação com Blade. Os três juntos. Blade pergunta
  //    pelo Sol e pela máscara (Exército do Deserto × Clã), Zero pergunta pela armadura. Ludo responde e manda o
  //    mordomo anotar no registro da Casa;
  //  - DEPOIS: permanente (flag salva). Salão aberto, guardas e criados reconhecem o filho do General e o irmão de
  //    Blade; ninguém pergunta o que ele faz ali.
  // A Bandeira do Sol continua sendo do Exército (soldados, academia, pátio); o emblema da máscara é do Clã.
  const CF = (V.casaFozag = {});
  const F = 'fz_reconhecido';
  CF.reconhecido = (S) => !!(S && S.flags && S.flags[F]);
  const L = (...t) => t, Z = (text) => ({ who: 'Zero', text }), B = (text) => ({ who: 'Blade', text }), LU = (text) => ({ who: 'Ludo Fozag', text }), N = (text) => ({ text });

  CF.CENA = [
    N('A porta da sala da Avaliação se abre sem ninguém bater. Os oficiais endireitam as costas. O Mestre abaixa a cabeça.'),
    N('Ludo Fozag entra devagar, sem guarda. Um passo atrás dele, de armadura, Blade.'),
    LU('Saiam.'),
    N('A sala esvazia em silêncio. Ficam os três.'),
    B('Pai. O Zero quer perguntar uma coisa e não pergunta.'),
    Z('Eu não falei nada.'),
    B('Falou com a cara. Desde a prova.'),
    LU('Então pergunte com a boca.'),
    Z('A ordem que caiu do Comandante tinha uma máscara partida no lacre. A armadura do Blade tem um sol. Os soldados do pátio também.'),
    LU('...Bom olho.'),
    LU('O Sol é do Exército do Deserto. Dos soldados. Quem sai da academia veste o Sol, porque o deserto foi a primeira coisa que eles aprenderam a vencer.'),
    LU('A máscara é a Casa. O Clã Fozag: o nome, o sangue, a autoridade. Não se veste a máscara. Se carrega.'),
    B('Então eu sou só soldado?'),
    LU('Você é um Fozag que serve no Exército. O Sol diz onde você luta. A máscara diz de onde você vem. São duas coisas. Não confunda, e não deixe ninguém confundir.'),
    Z('E eu?'),
    LU('Você o quê.'),
    Z('O Blade tem armadura. Eu tenho isto.'),
    N('Zero puxa a ponta do pano gasto que cobre o ombro. Está costurado em três lugares, por ele mesmo.'),
    LU('Você acha que é castigo.'),
    Z('Não sei o que é.'),
    LU('O Blade está sendo preparado para um lugar dentro do Exército. Ele vai comandar homens que vestem o Sol. A armadura é a função dele.'),
    LU('Você não vai comandar soldados. Você vai entrar onde soldado nenhum entra. Mercenário, primeiro. Um dia, Sicário.'),
    LU('Por isso o seu treino pesa o dobro. Por isso o frio é mais, a comida é menos e a roupa é essa. Armadura ensina o corpo a confiar no ferro. Eu preciso que o seu confie em você.'),
    B('Ele não é pior que eu, pai.'),
    LU('Não. E você não é melhor que ele. São duas lâminas: uma longa, uma curta. Ninguém pergunta qual das duas é a melhor. Pergunta para que serve cada uma.'),
    LU('A sua armadura existe, Zero. Quando você for forte o bastante para merecê-la, vai entender o que ela pesa. Para o reino. Para esta Casa. Para mim.'),
    LU('Antes disso, não.'),
    Z('...Sim, pai.'),
    N('Blade olha para o pai. É a primeira vez que a palavra é dita em voz alta, com testemunha. Ludo não corrige.'),
    LU('Cassius.'),
    { who: 'Mordomo Cassius', text: 'General.' },
    N('O mordomo da Casa estava na porta. Sempre esteve.'),
    LU('Anote no registro da Casa: o filho do General circula livre nestas salas. Quem perguntar o que ele faz aqui responde a mim.'),
    { who: 'Mordomo Cassius', text: 'Anotado, General. ...Jovem senhor.' },
    B('Viu, irmão? Eu disse que um dia ia apagar aquela regra. Ele apagou primeiro.'),
    LU('Coma alguma coisa antes do próximo ciclo. Os dois.'),
    N('Na Fortaleza Fozag, ninguém mais vai fingir que não sabe quem é Zero.'),
  ];

  CF.instala = function () {
    const G = V.game; if (!G || CF._ok) return; CF._ok = true;
    // portas das fachadas novas (fortalezas, Casa Fozag, Palácio): a porta desenhada nunca fica menor que o mínimo
    // da classe (comum 140, militar 150, mansão 160, gótico/monumental/portal 190), como em src/mecanismos.js
    const CO = V.CONSTRUCOES; if (CO) for (const id in V.ROOMS) for (const d of V.ROOMS[id].entities) {
      if (d.type !== 'predio' || !d.fachada || !/^n_/.test(d.fachada)) continue; const C = CO[d.fachada]; if (!C || !C.porta) continue;
      const min = C.sub === 'portal' ? 190 : { popular: 140, militar: 150, nobre: 160, gotico: 190, monumental: 190 }[C.classe]; if (!min) continue;
      const alt = d.alt || C.hj; if (alt * C.porta.h < min) d.alt = Math.ceil(min / C.porta.h) + 1;
    }
    // a cena entra entre a Decisão e o "Mais Um Ano"
    const mua = V.EVENTS.mais_um_ano;
    V.EVENTS.mais_um_ano = function (G2) {
      const S = G2.S;
      if (S.flags.c12_fim || S.flags[F]) return mua.apply(this, arguments);
      CF.cena(G2, () => mua.call(V.EVENTS, G2));
    };
    // tests/integridade lê o código dos eventos (e o .original dos embrulhos) para achar os avanços de etapa
    V.EVENTS.mais_um_ano.original = { toString: () => mua.toString() + (mua.original ? mua.original.toString() : '') };
    // antes do reconhecimento: as salas da Casa não têm Ludo nem Blade (o Conselho da Ordem segue normal)
    if (V.lideres && V.lideres.onde) {
      const on = V.lideres.onde;
      V.lideres.onde = function (G2, k) { const p = on.apply(this, arguments); if (p && k === 'ludo' && p[0] !== 'or_conselho' && !CF.reconhecido(G2.S)) return null; return p; };
    }
    if (V.BLADE_CASA) { const B0 = V.BLADE_CASA; Object.defineProperty(V, 'BLADE_CASA', { configurable: true, get: () => (CF.reconhecido(V.game && V.game.S) ? B0 : null) }); }
  };
  CF.cena = function (G, fim) {
    const P = G.player, T = V.TILE, px = P.x + P.w / 2, W = (G.room.w || 60) * T;
    const lado = px + 200 < W - 40 ? 1 : -1;
    const poe = (id, npc, dx) => { const e = V.makeEntity({ type: 'pessoa', id, npc, tx: Math.round((px + lado * dx) / T), ty: 10, face: -lado }, G); if (e) { e.interact = null; e.prompt = () => null; G.ents.push(e); } return e; };
    const ludo = poe('cena_ludo', 'lider_ludo', 190), blade = poe('cena_blade', 'fz_blade', 120);
    P.face = lado;
    G.say(CF.CENA.map((l) => Object.assign({}, l)), () => {
      G.S.flags[F] = true;
      if (V.estado && V.estado.emite) V.estado.emite(G, 'fz_reconhecido', {});
      for (const e of [ludo, blade]) if (e) { e.gone = true; e.removed = true; }
      G.ents = G.ents.filter((e) => e !== ludo && e !== blade);
      if (G.toast) G.toast('Casa Fozag: Zero agora é reconhecido como filho do General.');
      fim && fim();
    });
  };

  // ---------- dados: falas antes/depois ----------
  const R = V.ROOMS, FL = V.FALAS;
  // a porta do Salão Nobre (no Pátio da Fortaleza): fechada antes, aberta depois
  if (R.fort_a) for (const e of R.fort_a.entities) if (e.to === 'fz_salao') { e.se = { flag: F }; e.texto = 'Um guarda Fozag atravessa a lança na porta: "O Salão Nobre é da família. Volte para a caserna, menino."'; }
  const antes = { semFlag: F }, depois = { flag: F };
  const pre = (id, entradas) => { if (FL[id]) FL[id].unshift(...entradas); };
  // ordem final em cada lista: [depois (uma)…, depois (sempre)], [antes…], [as falas antigas]
  pre('fz_guarda1', [
    { se: depois, uma: true, linhas: L('Jovem senhor Zero. O General deixou ordem: as salas da Casa estão abertas para o senhor.', 'O registro diz "filho do General". Em vinte anos de serviço, é a primeira vez que vejo ele escrever essa palavra num papel.') },
    { se: depois, uma: true, linhas: L('O jovem senhor Blade pediu para avisar: se o irmão dele passar, é para dizer que ele está treinando. De novo. Para compensar o senhor.') },
    { se: antes, linhas: L('O General tem um filho. O jovem senhor Blade. Está no registro.', 'Se tivesse outro, estaria no registro também. Não está.') },
  ]);
  pre('fz_guarda2', [
    { se: depois, uma: true, linhas: L('Ouvi a anotação de ontem. Filho do General, irmão do jovem senhor Blade.', 'Para ser honesta, a criadagem já sabia. Só não podia saber.') },
    { se: depois, uma: true, linhas: L('Ninguém aqui vai perguntar o que o senhor faz na Casa. Ordem do General. E, se quer saber, já era hora.') },
    { se: antes, linhas: L('Visitante? Não... não me diga quem é. É melhor para nós dois eu não saber.') },
  ]);
  pre('fz_mordomo', [
    { se: depois, uma: true, linhas: L('Jovem senhor. Sua cadeira à mesa fica à esquerda do jovem senhor Blade.', 'Foi o General quem escolheu o lugar. Ele não escolhe lugar para ninguém.') },
  ]);
  // depois do reconhecimento, as falas antigas que guardavam o segredo não voltam
  for (const id of ['fz_guarda1', 'fz_guarda2']) (FL[id] || []).forEach((r) => { if (r.se === depois || r.se === antes) return; r.se = Object.assign({}, r.se || {}, { semFlag: [F].concat((r.se && r.se.semFlag) || []) }); });
  // a última fala de cada guarda é a "sempre": depois do reconhecimento ganha a sua versão
  FL.fz_guarda1 && FL.fz_guarda1.push({ se: depois, linhas: L('Jovem senhor.', 'O General está no gabinete à tarde e na ceia à noite. O senhor sabe. Mas é o meu trabalho dizer.') });
  FL.fz_guarda2 && FL.fz_guarda2.push({ se: depois, linhas: L('Boa noite, jovem senhor. A Casa é sua.') });
  if (FL.fz_blade) FL.fz_blade = FL.fz_blade.filter((r) => !/Aqui dentro pode|Os guardas anotam quando/.test(JSON.stringify(r.linhas)));
  pre('fz_blade', [{ se: depois, uma: true, linhas: L('Irmão! Em voz alta agora. IRMÃO.', 'O Cassius quase derrubou a bandeja. Valeu a pena.', Z('Os guardas não anotam mais?'), 'Anotam. Só que agora anotam "os dois jovens senhores". Eu li.') }]);
  // Ludo ensina a ler os estandartes (depois do reconhecimento, quando não há missão para tratar)
  if (FL.ludo_casa) {
    const fimSempre = FL.ludo_casa.length - 1;
    FL.ludo_casa.splice(fimSempre, 0,
      { se: depois, uma: true, linhas: L('Sente. Já que você lê lacres, aprenda os outros.', 'A coroa sobre a espada em chamas: o Rei, os Vanires. O martelo sobre a montanha rachada: os Boamek, a forja e a arena. O olho entre duas luas: os Onsep, os selos.', 'O encapuzado sem rosto: os Koani. A cruz rachada na fumaça: os Vanberk, a fé.', 'Aprenda a ler um estandarte antes de ler um rosto. O estandarte não mente. O rosto, quase sempre.') },
      { se: depois, uma: true, linhas: L(Z('Na armaria da cidade tem uma bigorna com duas lâminas.'), 'Aron. A Guilda O Olho de Ferro. Não é casa de General.', 'Eles não mandam no reino. Só vendem o que o reino usa para mandar. Às vezes é a mesma coisa.') },
      { se: { flag: [F, 'ovo_emblema_minaga'] }, uma: true, linhas: L(Z('No Arquivo Koani tem uma placa virada para a parede. Um dragão com uma lança.'), '...', 'Os Koani guardam lixo como se fosse ouro.', 'Um clã que acabou. Coma a sua ceia.') },
      { se: depois, uma: true, linhas: L(Z('O Sol do Blade. Eu vou usar um dia?'), 'Você vai usar o que for preciso. O Sol, a máscara ou nenhum dos dois.', 'Um Sicário não leva bandeira para dentro da casa do inimigo, filho.') });
  }
  if (V.CONVERSAS && V.CONVERSAS.fz_familia) V.CONVERSAS.fz_familia.push(
    { se: { presente: ['lider_ludo', 'fz_blade'], flag: F }, linhas: [['fz_blade', 'Pai, o Zero come pouco.'], ['lider_ludo', 'É treino.'], ['fz_blade', 'Ele diz isso de tudo.'], ['lider_ludo', 'Porque tudo é treino. Mas hoje ele come.']] },
    { se: { presente: ['lider_ludo', 'fz_blade'], flag: F }, repete: true, linhas: [['fz_blade', 'A esquerda está mais rápida, pai.'], ['lider_ludo', 'Eu vi. Meio passo a menos.'], ['fz_blade', 'O Zero me cronometrou.'], ['lider_ludo', 'Então agradeça ao seu irmão.']] });
  if (V.CONVERSAS && V.CONVERSAS.fz_roda) V.CONVERSAS.fz_roda.push(
    { se: depois, repete: true, linhas: [['fz_guarda1', 'Mudou o registro.'], ['fz_guarda2', 'Eu vi. "O filho do General circula livre."'], ['fz_guarda1', 'Então ninguém pergunta.'], ['fz_guarda2', 'Ninguém pergunta.']] });
  if (V.LORE_BONUS) V.LORE_BONUS.FALAS = (V.LORE_BONUS.FALAS || []).concat(['fz_guarda1', 'fz_guarda2', 'fz_mordomo']);
})((window.V = window.V || {}));
