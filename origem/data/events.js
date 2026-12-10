window.V = window.V || {};
// Eventos encenados no jogo. Texto de produção: só afirma o que o roteiro e os dossiês estabelecem.
// Falas de Rayden são decisão de produção (o roteiro só define que ele oferece comida e orientação).
// Coluna de nascimento de quem um evento traz para a luta, a dx colunas do jogador. Vale a conta de sempre
// quando ela cai dentro da sala e com caminho livre até Zero. Se cair fora da sala (ou dentro da parede da
// borda), ou atrás de parede ou de porta (porta é passagem só para Zero: ninguém mais a atravessa), nasce
// encostado na borda do mesmo lado ou, se ali não couber, do outro lado à mesma distância. Antes, o segundo
// adversário da Prova de Combate nascia dentro da parede direita quando o primeiro caía perto dela, e na
// Sobrevivência dois da onda nasciam fora da sala e um atrás da porta das alavancas: a prova não fechava.
V.txNaSala = function (G, px, dx) {
  const w = G.room.w, lim = (t) => Math.max(2, Math.min(w - 3, t)), t0 = px + dx;
  const livre = (t) => {
    const a = Math.min(px, t), b = Math.max(px, t);
    for (let x = a; x <= b; x++) if (V.World.tileAt(G.room, x, 8) === 1 || V.World.tileAt(G.room, x, 9) === 1) return false;
    return !G.ents.some((e) => e.kind === 'door' && e.x / V.TILE + 0.5 > a && e.x / V.TILE + 0.5 < b + 1);
  };
  for (const t of [t0, lim(t0), px - dx, lim(px - dx)]) if (t === lim(t) && Math.abs(t - px) >= 4 && livre(t)) return t;
  return lim(t0);
};
V.EVENTS = {
  inicio(G) {
    G.card('CAPÍTULO I — ZERO, 6 ANOS', 'Campo de Descarte Fozag');
    G.advance(1);
  },
  pegadas(G) {
    G.say([{ text: 'Pegadas largas na areia. Algo grande passou por aqui, e voltou.' }]);
    G.advance(5);
    G.wakeEnemies('lobo1');
  },
  posto_entrada(G) {
    G.say([{ text: 'O Posto Fozag. Selo gravado no batente, ar parado.' }]);
    if (G.S.step >= 6) G.advance(7);     // só conta como 'entrar no posto' depois do lobo (etapa 6)
  },
  abrigo_entrada(G) {
    G.say([{ text: 'Paredes. Sem vento. A areia ainda raspa a porta lá fora.' }]);
    G.advance(9);
  },
  rayden_encontro(G) {
    G.say([
      { who: 'Rayden', text: 'Senta aí perto do fogo. Você está com cara de quem não come há dias.' },
      { who: 'Rayden', text: 'Toma. É pão duro, mas é pão.' },
      { who: 'Rayden', text: 'Lá fora a areia não perdoa. Aqui dentro, eu cuido da fogueira.' },
    ], () => {
      G.giveItem('pao');
      G.S.flags.rayden = true;
      G.toast('Rayden entregou um Pão Duro.');
      G.advance(11);
    });
  },

  // ---------- Cenário 02: Garganta do Sino (etapas 11 a 20). Falas de Rayden: decisão de produção. ----------
  rayden_c02_start(G) {
    G.say([
      { who: 'Rayden', text: 'Dá para andar? A Garganta do Sino tem pegada fresca. Hoje você aprende a comer o que mata.' },
      { who: 'Rayden', text: 'Fica no meu passo. Eu abro o caminho.' },
    ], () => { G.S.flags.c02_start = true; G.advance(11); });
  },
  rayden_dica(G) {
    const S = G.S, f = S.flags;
    let t;
    if (f.ordem_recebida) {
      if (f.rayden_ferido) t = 'Não para. Leva-me ao posto. Eu aguento.';
      else if (!f.ev_vigias) t = 'Segue a trilha. Tem coisa à frente, e não é por acaso.';
      else t = 'Cuida das costas. Eu cuido das minhas.';
      G.say([{ who: 'Rayden', text: t }]); return;
    }
    if (!f.presa_morta) t = 'Pegada fresca nas rochas. Anda devagar e escuta.';
    else if (!f.cozinhou) t = 'Carne crua adoece e pesa. Assa na fogueira. Não desperdice carne.';
    else if (!f.katana_feita) t = 'Ossos servem para tudo. Tem três deles espalhados por aqui. Traz para a bancada.';
    else if (!f.seen_ponte) t = 'Segue pela garganta. Tem uma ponte que nunca ninguém desceu.';
    else if (!f.treino_fim) t = 'A ponte não desce. Pela rota de baixo dá para passar. Eles deixam bicho lá de propósito.';
    else if (!f.leu_registro) t = 'O que você viu ali em cima não é assunto seu. Pega o que está escrito e some.';
    else if (!f.mec_torre) t = 'A torre quase funciona. Falta uma engrenagem. Você viu uma pelo caminho.';
    else if (f.c02_fim) t = 'Voltou vivo. Eu sabia que voltava. Agora é a aldeia, a oeste do Campo: lá tem gente, e gente cobra.';
    else if (f.rayden_sozinho) t = 'Eu fico aqui. A trilha leva de volta ao Campo de Descarte. Usa o que aprendeu. Volta vivo.';
    else t = 'Daqui você volta sozinho.';
    G.say([{ who: 'Rayden', text: t }]);
  },
  garganta_entrada(G) {
    G.say([{ who: 'Rayden', text: 'Pedra, sombra e vento. Aqui nada é inofensivo.' }]);
  },
  pegadas_g(G) {
    G.say([
      { who: 'Rayden', text: 'Ali. Entre as rochas. Está ouvindo?' },
      { who: 'Rayden', text: 'Mantém o golpe curto. Quando ela encolher, recua.' },
    ], () => { G.wakeEnemies('presa'); G.advance(11); });
  },
  presa_morta(G) {
    G.S.flags.presa_morta = true;
    G.say([{ who: 'Rayden', text: 'Boa. Agora a parte que ninguém ensina: pega a carne e leva para a fogueira.' }]);
  },
  assar(G) {
    const S = G.S, raw = S.inv.filter((i) => i.id === 'carne');
    if (!raw.length) { G.say([{ who: 'Rayden', text: 'Sem carne, sem fogo. Caça primeiro.' }]); return; }
    for (const r of raw) r.id = 'carne_assada';
    V.audio.play('pickup');
    if (!S.flags.cozinhou) {
      S.flags.cozinhou = true; G.giveXp(V.BALANCE.xp.solvePuzzle, 'Preparo');
      G.say([{ who: 'Rayden', text: 'Assada dura mais e alimenta mais. Quem joga carne fora, passa fome depois.' }], () => G.advance(13));
    } else G.toast('Carne assada.');
  },
  forjar(G) {
    const S = G.S;
    if (S.flags.katana_feita) return;
    if ((S.mats.osso || 0) < 3) { G.say([{ who: 'Rayden', text: 'Faltam ossos. Três, grandes, inteiros. Procura pelas rochas e pelo chão.' }]); return; }
    S.mats.osso -= 3;
    if (!G.giveItem('katana_ossos', false, true)) { S.mats.osso += 3; return; }     // a katana da história nunca fica na bancada por falta de espaço (18/11, jornada)
    S.flags.katana_feita = true; G.giveXp(15, 'Katana de Ossos');
    const need = V.WEAPONS.katana_ossos.minLevel;
    G.say([
      { who: 'Rayden', text: 'Osso de bicho grande dá lâmina leve e comprida. Quebra se você abusar.' },
      { who: 'Rayden', text: S.level >= need ? 'Já pode usar. Equipa no inventário.' : 'Ainda pesa para o seu corpo. Quando ficar mais forte, ela serve.' },
    ], () => G.advance(14));
  },
  ponte_intro(G) {
    G.say([{ text: 'A ponte levadiça está erguida, presa nas correntes. Do outro lado do abismo, só o coto de tábuas onde ela devia encostar.' }]);
  },
  ponte_mec(G) {
    G.S.flags.mec_ponte_vista = true;
  },
  treino_inicio(G) {
    G.say([{ who: 'Rayden', text: 'A ponte não desce. A rota de baixo é a do treinamento. Eles soltam bicho de propósito.' }, { who: 'Rayden', text: 'Eu te espero do outro lado.' }]);
    G.advance(15);
  },
  treino_fim(G) { if (!G.S.flags.treino_fim) { G.S.flags.treino_fim = true; G.advance(16); G.giveXp(20, 'Treinamento Fozag'); } },
  blade_vista(G) {
    G.say([
      { text: 'Lá embaixo, uma patrulha marcha em fila. No meio, um menino de cabelo preto comprido segura duas lâminas curtas demais para ele.' },
      { text: 'Não deve ter mais que oito anos. Anda como quem nunca teve de procurar comida.' },
    ], () => { G.S.flags.viu_blade = true; G.advance(17); });
  },
  torre_rayden(G) {
    G.say([
      { who: 'Rayden', text: 'A rota nova está aberta. Eu não passo daqui.' },
      { who: 'Rayden', text: 'Volta sozinho ao Campo de Descarte. Usa tudo o que viu. Volta vivo.' },
    ], () => { G.S.flags.rayden_sozinho = true; for (const e of G.ents) if (e.kind === 'companion') e.parado = true; G.advance(20); });
  },
  volte_vivo(G) {
    G.S.flags.c02_fim = true; G.giveXp(40, 'Volte Vivo');
    G.say([{ text: 'Campo de Descarte. O mesmo vento, outro corpo.' }, { text: 'Zero voltou sozinho.' }, { text: 'A oeste, do outro lado do Campo, sobe fumaça de fogueira. Gente.' }], () => { G.advance(21); G.card('FIM DO CENÁRIO 02', 'Garganta do Sino'); });
  },
};

// ---------- Cenário 03: Aldeia dos Exilados (etapas 21 a 30). Nomes de NPCs e falas: decisão de produção. ----------
V.EVENTS.aldeia_entrada = function (G) {
  G.card('CENÁRIO 03', 'Aldeia dos Exilados');
  G.advance(21);
  G.say([{ who: 'Rayden', text: 'Aqui tem gente de verdade. Ninguém vai te perguntar de onde veio.' }, { who: 'Rayden', text: 'Mas o que eles dão, cobram. Fala com o Oram, o das barracas.' }]);
};
V.EVENTS.celeiro_aranha = function (G) {
  const k = G.S.killed;
  if (k.cel_a1 && k.cel_a2 && k.cel_a3 && !G.S.flags.servico_feito) {
    G.S.flags.servico_feito = true; G.toast('O celeiro está limpo. Volte a falar com Oram.');
  }
};
V.EVENTS.fim_c03 = function (G) {
  G.S.flags.c03_fim = true; G.advance(31);
  G.say([{ who: 'Rayden', text: 'Dois exilados e nenhuma ordem de volta. Eu conheço esse tipo de missão.' }], () => { G.card('CENÁRIO 04', 'Complexo Fozag de Observação'); G.changeRoom('trilha_leste', 'de_quartel'); });
};

V.TALK = {
  comerciante(G) {
    const S = G.S, f = S.flags;
    if (!f.servico_aceito) {
      f.servico_aceito = true; G.advance(22);
      G.say([
        { who: 'Oram', text: 'Exilado, hein? Aqui ninguém pergunta. Comida custa moeda, e você não tem moeda.' },
        { who: 'Oram', text: 'Proposta: o celeiro dos fundos está cheio de aranha de osso. Limpa, e eu pago em mantimentos.' },
        { who: 'Oram', text: 'A porta do celeiro fica à direita da fogueira.' },
      ]);
    } else if (!f.servico_feito) {
      G.say([{ who: 'Oram', text: 'Celeiro, à direita da fogueira. São pelo menos três. Não entra de mãos moles.' }]);
    } else if (!f.servico_pago) {
      f.servico_pago = true; G.giveItem('pao'); G.giveItem('carne_assada'); G.giveItem('agua'); G.giveXp(30, 'Serviço cumprido'); G.advance(23);
      G.say([{ who: 'Oram', text: 'Combinado é combinado. Pão, carne assada e água. Sem gastar uma moeda.' }]);
    } else G.say([{ who: 'Oram', text: 'Volta sempre. E não leva nada que não seja teu. A gente não esquece.' }]);
  },
  civil(G) {
    G.S.flags.ouviu_filhos = true; G.advance(26);
    G.say([
      { who: 'Ivo', text: 'O general tem um filho que treina no quartel, todo dia, com os soldados. Mais cuidado que ele, só a espada dele.' },
      { who: 'Ivo', text: 'E dizem que existe outro filho. Que o clã não nomeia. Ninguém pergunta onde ele está.' },
    ]);
  },
  cacadora(G) {
    G.S.flags.ouviu_arena = true; G.advance(27);
    G.say([
      { who: 'Marga', text: 'Lá longe, em Valfendra, tem uma arena. Os Boamek mantêm. Quem sai vivo de lá ganha nome.' },
      { who: 'Marga', text: 'Ninguém do deserto chega a Valfendra. Mas eu já vi gente tentar.' },
    ]);
  },
  soldado(G) {
    G.S.flags.ouviu_koani = true; G.advance(28);
    G.say([
      { who: 'Soldado', text: 'O clã Koani manda um jovem espadachim. Já derrotou capitães mais velhos. Kael, dizem.' },
      { who: 'Soldado', text: 'Não repete isso por aí. Eu não disse nada.' },
    ]);
  },
  rayden_aldeia(G) {
    const f = G.S.flags;
    if (f.servico_pago && !f.cachecol) {
      f.cachecol = true; G.advance(30); G.toast('Rayden entregou um cachecol vermelho.');
      G.say([
        { who: 'Rayden', text: 'Toma. Foi meu. O vento daqui corta, e cachecol serve para esconder cara.' },
        { who: 'Rayden', text: 'Não perde. É a única coisa minha que eu sei que vai ficar com alguém.' },
      ]);
    } else if (f.cachecol && !f.ordem_recebida) G.say([{ who: 'Rayden', text: 'O oficial do quartel quer a gente. Quando o Fozag chama, não é convite.' }]);
    else if (f.ordem_recebida) G.say([{ who: 'Rayden', text: 'Vamos. Juntos. E se der errado, você corre e eu fico.' }]);
    else G.say([{ who: 'Rayden', text: 'Faz o trabalho do Oram primeiro. Aprende a trabalhar para comer.' }]);
  },
  oficial(G) {
    const f = G.S.flags;
    if (!f.cachecol) { G.say([{ who: 'Oficial', text: 'Sem recado hoje. Volta quando tiver terminado o que veio fazer na aldeia.' }]); return; }
    if (!f.ordem_recebida) {
      f.ordem_recebida = true; G.advance(31);
      if (!G.S.docs.includes('ordem_missao')) G.S.docs.push('ordem_missao');
      G.say([
        { who: 'Oficial', text: 'Dois exilados, patrulha no setor leste. Simples. Vão, olham e voltam.' },
        { who: 'Oficial', text: 'Suprimentos? Vocês se viram. Sempre se viraram.' },
      ], () => V.ui.openDoc('ordem_missao'));
    } else G.say([{ who: 'Oficial', text: 'A ordem está dada. Vão.' }]);
  },
};

// ---------- Cenário 04: Complexo Fozag de Observação (etapas 31 a 40) ----------
// A punição de Rayden fica fora de cena e sem detalhes gráficos. Texto de produção.
V.EVENTS.trilha_inicio = function (G) {
  G.advance(31);
  G.say([{ who: 'Rayden', text: 'Setor leste. A trilha é longa e tem cheiro de bicho. Fica no meu passo.' }]);
};
V.EVENTS.isca_vista = function (G) {
  G.advance(32);
  G.say([
    { text: 'Uma carcaça amarrada a uma estaca, cercada de sininhos e sangue fresco. Alguém a colocou aqui.' },
    { who: 'Rayden', text: 'Isso é isca. Esses bichos não vieram sozinhos. Alguém os trouxe para cá.' },
  ]);
};
V.EVENTS.vigias = function (G) {
  G.advance(33);
  G.say([
    { text: 'Um brilho de lente na encosta. Depois outro. Há alguém na rocha, imóvel, anotando.' },
    { who: 'Rayden', text: 'A gente não está caçando. A gente está sendo olhado.' },
  ]);
};
V.EVENTS.emboscada = function (G) {
  G.advance(34);
  G.say([{ who: 'Rayden', text: 'Agora! Atrás de você!' }], () => { for (const id of ['amb_ceifador', 'amb_d1', 'amb_c1']) G.wakeEnemies(id); });
};
V.EVENTS.rayden_ferido_ev = function (G) {
  if (G.S.flags.rayden_ferido) return;
  G.S.flags.rayden_ferido = true; G.advance(35);
  G.say([
    { text: 'Antes de cair, o Ceifador lança a garra. Rayden se joga na frente de Zero.' },
    { who: 'Rayden', text: 'Foi só... de raspão. Anda. Ajuda a me levar de volta ao posto.' },
  ]);
};
V.EVENTS.chegada_posto = function (G) {
  G.advance(35);
  G.say([{ who: 'Rayden', text: 'Fala você. Eu mal consigo ficar de pé.' }]);
};
V.TALK.mestre_posto = function (G) {
  const f = G.S.flags;
  if (!f.punicao) {
    f.punicao = true; G.advance(36);
    G.say([
      { who: 'Zero', text: 'Ele está ferido. Precisa de ajuda.' },
      { who: 'Mestre Fozag', text: 'Fraqueza não é permitida. Quem se fere por outro, falhou duas vezes.' },
      { who: 'Mestre Fozag', text: 'Tratamento negado. O exilado será corrigido.' },
      { text: 'Levam Rayden para o pátio dos fundos. O som que vem de lá é seco e repetido. Ninguém na fileira desvia o olhar. Zero também não.' },
      { text: 'Quando o pátio silencia, Rayden não volta. Sobre o banco da entrada, ficaram as katares dele.' },
    ], () => {
      G.ents.push(V.makeEntity({ type: 'item', id: 'katares', item: 'katares_rayden', tx: 8, ty: 10, step: 37, story: true, onPick: 'centelha', label: 'Katares de Rayden' }, G));
    });
  } else G.say([{ who: 'Mestre Fozag', text: 'Volta para a fila, Sujeito.' }]);
};
V.TALK.guarda_posto = function (G) { G.say([{ who: 'Soldado', text: 'Não fala com a fila. Olha para frente.' }]); };
V.EVENTS.centelha = function (G) {
  G.advance(38); G.S.flags.centelha_ini = true;
  const find = (id) => G.ents.find((e) => e.id === id);
  const swap = (id, kind, eid) => { const c = find(id); if (!c) return; const tx = Math.floor(c.x / V.TILE); c.removed = true; const e = new V.Enemy({ id: eid, kind, tx, ty: 10, onKill: 'centelha_fim' }, G); G.ents.push(e); e.state = 'notice'; e.st = 0; };
  swap('mestre1', 'mestre_fozag', 'pl_m'); swap('guarda1', 'soldado_fozag', 'pl_s1'); swap('guarda2', 'soldado_fozag', 'pl_s2');
  G.say([{ text: 'As lâminas de Rayden estão frias nas mãos de Zero. Algo se abre por dentro, quente e sem nome.' }], () => G.startFrenzy(30));
};
// Voltar ao posto no meio da Centelha (ou depois de largar a sala antes da flecha): os responsáveis
// que ainda estão de pé voltam a atacar; se já caíram todos, a flecha vem.
V.EVENTS.ao_entrar = function (G, id) {
  const f = G.S.flags, k = G.S.killed;
  if (f.centelha_ini && !f.flecha_vindo && G.ents.some((e) => e.id === 'mestre1')) {
    const par = [['mestre1', 'mestre_fozag', 'pl_m'], ['guarda1', 'soldado_fozag', 'pl_s1'], ['guarda2', 'soldado_fozag', 'pl_s2']];
    for (const [nid, kind, eid] of par) {
      const c = G.ents.find((e) => e.id === nid); if (!c) continue; c.removed = true; c.gone = true;
      if (k[eid]) continue;
      const e = new V.Enemy({ id: eid, kind, tx: Math.floor(c.x / V.TILE), ty: 10, onKill: 'centelha_fim' }, G); G.ents.push(e); e.state = 'notice'; e.st = 0;
    }
    if (k.pl_m && k.pl_s1 && k.pl_s2) V.EVENTS.centelha_fim(G);
  }
};
V.EVENTS.centelha_fim = function (G) {
  const k = G.S.killed;
  if (!(k.pl_m && k.pl_s1 && k.pl_s2) || G.S.flags.flecha_vindo) return;
  G.S.flags.flecha_vindo = true; G.frenzy = 0;
  G.say([{ text: 'O calor se apaga de repente. As mãos tremem. Do alto do muro, um estalo de corda.' }], () => {
    const P = G.player;
    G.ents.push(V.makeEntity({ type: 'projetil', x: P.x + P.w / 2 + 560, y: P.y + P.h * 0.45, vx: -760, event: 'veneno', force: true }, G));
  });
};
V.EVENTS.veneno = function (G) {
  if (G.S.flags.veneno) return;
  G.S.flags.veneno = true; G.S.poison = 40; G.advance(39);
  G.say([{ text: 'A ponta queima, depois esfria. Os joelhos cedem. O deserto gira e se apaga.' }], () => { G.advance(40); G.changeRoom('acampamento', 'de_posto'); });
};
V.EVENTS.acordar = function (G) {
  G.S.poison = 0; G.S.hp = Math.max(G.S.hp, Math.round(G.S.maxHp * 0.45)); G.S.flags.rayden_ausente = true; G.advance(41);
  G.say([
    { text: 'Zero acorda no frio. A fogueira ao lado ainda guarda brasa.' },
    { text: 'Rayden não está mais lá. O cachecol vermelho continua no pescoço de Zero.' },
    { text: 'Daqui em diante, o fogo é dele.' },
  ], () => G.card('FIM DO CENÁRIO 04', 'Complexo Fozag de Observação'));
};

// ---------- Cenário 05: Dunas das Areias Cortantes (etapas 41 a 50). Texto de produção. ----------
V.EVENTS.um_ano = function (G) {
  G.card('CAPÍTULO II — ZERO, 7 ANOS', 'Dunas das Areias Cortantes'); G.advance(41);
  G.S.hunger = Math.min(G.S.hunger, 60);
  G.say([
    { text: 'Um ano. Sozinho, Zero aprendeu a achar sombra antes de achar água, e água antes de achar caminho.' },
    { text: 'O fogo era dele. A fome também.' },
  ], () => G.advance(42));
};
V.EVENTS.cacto_colhido = function (G) {
  const f = G.S.flags; f.cactos = (f.cactos || 0) + 1;
  if (f.cactos >= 3 && !f.coleta_feita) { f.coleta_feita = true; G.advance(43); G.giveXp(20, 'Coleta'); G.toast('O deserto não deu muito. Mas deu o bastante.'); }
};
V.EVENTS.fim_tempestade = function (G) {
  if (G.S.flags.tempestade2_ok) return;
  G.S.flags.tempestade2_ok = true; G.advance(44); G.giveXp(25, 'Tempestade Negra'); G.toast(V.TEXT.tempestade_fim);
};
V.EVENTS.caca_inicio = function (G) {
  G.say([{ text: 'Quadro de caça Fozag, riscado a faca: três espécies marcadas (Chorador, Descarnado, Aranha de Ossos). Trazer três garras como prova.' }]);
};
V.EVENTS.caca_morte = function (G, e) {
  const f = G.S.flags; f['caca_' + e.kind] = true; G.S.mats.garra = (G.S.mats.garra || 0) + 1;
  if (f.caca_chorador && f.caca_descarnado && f.caca_aranha_ossos && !f.caca_feita) { f.caca_feita = true; G.toast('As três espécies caíram. Volte ao quadro.'); }
};
V.EVENTS.quadro_caca = function (G) {
  const f = G.S.flags;
  if (f.caca_paga) G.say([{ text: 'O quadro está riscado de ponta a ponta.' }]);
  else if (f.caca_feita && (G.S.mats.garra || 0) >= 3) { f.caca_paga = true; G.S.mats.garra -= 3; G.giveXp(60, 'O Caçador'); G.advance(45); G.say([{ text: 'Três garras presas ao quadro. Alguém, em algum lugar, vai anotar isso.' }]); }
  else G.say([{ text: 'Chorador, Descarnado e Aranha de Ossos. Três garras como prova.' + (f.caca_feita ? '' : ' Ainda falta caçar.') }]);
};
V.EVENTS.caravana_chegada = function (G) {
  G.advance(45);
  G.say([{ text: 'Carroças viradas, caixas abertas. A caravana não chegou a lugar nenhum.' }]);
};
V.EVENTS.peca_pega = function (G) { G.S.flags.peca_portao_pega = true; G.advance(47); };
V.EVENTS.volta_campo = function (G) {
  G.advance(48);
  G.say([{ text: 'O Campo de Descarte. Tudo parece menor do que na primeira vez. O portão de pedra no fundo do campo agora tem um encaixe vazio.' }]);
};
V.EVENTS.artefato_pego = function (G) {
  G.S.flags.artefato = true; G.advance(51);
  G.say([{ text: 'Metal escuro, frio demais para o deserto. O selo Fozag está gravado do lado de dentro, onde ninguém deveria ver.' }]);
};

// Aldeões (ambientação; falas curtas que mudam depois do poço limpo)
V.TALK.v_fazendeiro = function (G) { G.say([{ who: 'Teodor', text: G.S.flags.poco_limpo ? 'Trigo de novo. Pouco, mas trigo.' : 'A terra aqui só dá pedra. Eu insisto mesmo assim.' }]); };
V.TALK.v_carroceiro = function (G) { G.say([{ who: 'Bento', text: G.S.flags.poco_limpo ? 'Agora dá para carregar sem medo da água.' : 'Levo grão de um lado a outro. O mesmo grão, às vezes. Ninguém reclama.' }]); };
V.TALK.v_jarra = function (G) { G.say([{ who: 'Nahla', text: G.S.flags.poco_limpo ? 'Encho a jarra e não sinto o gosto de ferro. Obrigada, rapaz.' : 'Fervo duas vezes. Não adianta, mas me sinto melhor fazendo.' }]); };
V.TALK.v_menino = function (G) { G.say([{ who: 'Joren', text: 'Dizem que no deserto há monstros que cantam. Você já ouviu?' }]); };
V.TALK.v_menina = function (G) { G.say([{ who: 'Lia', text: 'Você é o que veio do Campo? Não parece tão assustador.' }]); };
V.TALK.v_herbalista = function (G) { G.say([{ who: 'Velho Haddad', text: G.S.flags.poco_limpo ? 'As ervas voltam a servir de remédio. A água era o veneno, não elas.' : 'Cacto, raiz amarga, casca de espinho. Tudo ajuda e nada cura.' }]); };

// ---------- Cenário 06: ÁGUA AMARGA (etapas 51 a 60) ----------
V.EVENTS.aldeia_doente = function (G) {
  G.card('CENÁRIO 06', 'Aldeia do Poço Morto'); G.advance(51);
  G.say([{ text: 'A aldeia está diferente. Gente deitada à sombra, vômito seco na areia. Ninguém pede nada.' }, { who: 'Ivo', text: 'Foi depois da última chuva negra. Começou nas crianças. A água do poço tem gosto de ferrugem.' }]);
};
V.EVENTS.poco_amargo = function (G) {
  const f = G.S.flags;
  if (f.poco_limpo) { G.say([{ text: 'A água do poço corre limpa.' }]); return; }
  // antes da água adoecer (Cenário 06), o poço é só o poço: nada bate lá embaixo ainda
  if (!f.ev_aldeia_doente) { G.say([{ text: 'O poço da aldeia. A água é pouca e vem fria do fundo. Todo mundo aqui bebe dela.' }]); return; }
  f.poco_visto = true; G.avancaMundo(52);
  G.say([{ text: 'A água é escura e tem um gosto que fica na língua. Algo bate, devagar, lá embaixo. Uma tampa de pedra cobre uma passagem lateral.' }]);
};
V.EVENTS.galerias_entrada = function (G) {
  G.advance(52); G.say([{ text: 'Galerias antigas sob as casas. Tijolo mais velho que a aldeia, mais velho que o clã. Três nichos vazios na parede, cada um com um símbolo diferente.' }]);
};
V.EVENTS.cisterna_entrada = function (G) {
  G.advance(54); G.say([{ text: 'A cisterna respira. A superfície sobe e desce, no compasso de algo que não é água.' }]);
};
V.EVENTS.coisa_acorda = function (G) {   // a criatura se revela: fecha "O Poço Respira"
  const f = G.S.flags; if (f.coisa_vista) return; f.coisa_vista = true; G.advance(55);
  G.say([{ text: 'A água estoura. O que sai dela não tem forma de bicho nenhum que Zero conheça.' }]);
};
V.EVENTS.coisa_morta = function (G) {
  const f = G.S.flags; f.poco_limpo = true; G.advance(56); G.giveXp(80, 'A Coisa na Água');
  G.toast('A água volta a correr clara.');
};
V.EVENTS.aldeia_pos_poco = function (G) {
  G.advance(57);
  G.say([
    { who: 'Ivo', text: 'Os doentes já levantam. Ouvi dizer que o garoto da espada, o Blade, treina todo dia ao amanhecer. Dizem que já derruba soldado com o dobro da idade.' },
    { who: 'Marga', text: 'E tem outro. Um Koani chamado Kael. Muito novo, e dizem que vê o golpe antes de ele acontecer.' },
  ], () => {
    G.advance(58);
    G.say([{ who: 'Oram', text: 'Isto estava no fundo da cisterna, preso no que sobrou da coisa. Selo Fozag. Não abre nada que eu conheça. Fique com ele.' }], () => {
      G.giveItem('chave_fozag'); G.S.flags.chave_fozag = true; G.advance(59);
      G.say([{ text: 'Uma chave sem porta. Zero lembra de uma grade na Torre do Sino, e do brilho dourado atrás dela.' }]);
    });
  });
};
V.EVENTS.cofre_entrada = function (G) {
  G.S.flags.cofre_visto = true; G.advance(60); G.giveXp(40, 'Memória'); G.say([{ text: 'Atrás da grade, um cofre pequeno e seco. O ouro que Zero viu era uma placa com o selo Fozag, e debaixo dela uma ordem de comando, ainda lacrada.' }]);
};

// ---------- Cenário 07: CAVERNAS DA CARNIÇA (etapas 61 a 70) ----------
V.EVENTS.cheiro_morte = function (G) {
  G.card('CENÁRIO 07', 'Cavernas da Carniça'); G.advance(61);
  G.say([{ text: 'O ar da caverna é doce e podre ao mesmo tempo. Caçadores entraram aqui e não voltaram.' }]);
};
V.EVENTS.ninho = function (G) {
  G.advance(62);
  G.say([{ text: 'Cascas, teias, carcaças penduradas. Não é um covil: é um ninho, e há mais de uma espécie morando nele.' }]);
};
V.EVENTS.ninho_fundo = function (G) {   // fundo do ninho: fecha "Ninho"
  const f = G.S.flags; if (f.ninho_fundo) return; f.ninho_fundo = true; G.advance(63);
  G.say([{ text: 'Mais fundo, o ninho se divide em galerias. Cada uma cheira a uma coisa diferente. Nenhuma cheira bem.' }]);
};
V.EVENTS.bolsa_cheia = function (G) {
  const f = G.S.flags; if (G.room.id !== 'caverna_b' || f.bolsa_cheia) return;
  f.bolsa_cheia = true; G.advance(64);
  G.say([{ text: 'Seis espaços não bastam. Para levar isto, algo precisa ficar. Largar um item libera a bolsa (inventário, J).' }]);
};
V.EVENTS.rubi_pega = function (G) {
  G.S.flags.rubi_pega = true; G.advance(65);
  G.say([{ text: 'A Katana Rubi. Exige corpo de nível 6 e pede outra postura: segure L para defender. Só a lâmina rubra permite isso.' }]);
};
V.EVENTS.defendeu = function (G) {
  G.advance(66); G.toast('Defesa feita: 85% menos dano pela frente.'); G.giveXp(30, 'Defesa');
};
V.EVENTS.alfa_inicio = function (G) {
  G.advance(66); G.S.doorsOpen.arena_alfa = false; V.audio.play('door');
  G.card('O ALFA', 'Colosso Infernal'); G.shake(1);
  const T = V.TILE;
  for (const [i, tx] of [30, 38, 62].entries()) {
    const e = new V.Enemy({ id: 'horda_' + i, kind: i === 1 ? 'rastejador_osso' : 'rastejador', tx, ty: 10 }, G);
    e.go('chase'); G.ents.push(e);
  }
  const al = G.ents.find((e) => e.id === 'alfa'); if (al && !al.dead) al.go('chase');
};
V.EVENTS.alfa_fase2 = function (G) {
  // a Katana Rubi quebra no Alfa (roteiro, etapa 67), esteja na mão ou na bolsa
  const f = G.S.flags, w = G.weapon() && G.weapon().id === 'katana_rubi' ? G.weapon() : G.S.inv.find((i) => i.id === 'katana_rubi');
  if (w) {
    G.removeItem(w.uid); G.giveItem('katana_rubi_quebrada', true); G.S.equip = null;
    f.katana_quebrou = true; G.advance(68);
    G.shake(1); G.toast('A Katana Rubi quebrou.');
  } else G.advance(68);
};
V.EVENTS.alfa_morto = function (G) {
  G.S.flags.alfa_morto = true; G.S.doorsOpen.arena_alfa = true; G.advance(67); G.giveXp(120, 'O Alfa'); G.addGold(120);
  for (const e of G.ents) if (e.type === 'enemy' && !e.dead && /^horda_/.test(e.id || '')) e.die(G);
  G.toast('O ninho cala. A arena se abre.');
};
V.TALK.ferreiro = function (G) {
  const S = G.S, f = S.flags, COST = 60;
  const broken = S.inv.find((i) => i.id === 'katana_rubi_quebrada');
  const w = G.weapon(), wmax = w && V.WEAPONS[w.id] ? V.WEAPONS[w.id].dur : 0;
  if (!f.viu_ferreiro) { f.viu_ferreiro = true; G.advance(69); }
  // a passagem para o norte fica atrás da forja: ela abre quando Zero conhece o preço do aço,
  // com ou sem ouro para pagar, e mesmo que a lâmina não tenha chegado a quebrar
  if (f.alfa_morto && !f.saida_norte && (!broken || (S.gold || 0) < COST)) {
    f.saida_norte = true; f.preco_visto = true; G.advance(70);
    G.say([{ who: 'Qadir', text: broken ? 'Aço rubro partido. Refazer custa ' + COST + ' de ouro. Reparo não é caridade, garoto. Volte com o ouro.' : 'Quem quebra a arma paga o conserto. Ouro, não promessa. Aqui tudo tem preço.' },
      { who: 'Qadir', text: 'O caminho para o norte, as instalações dos Fozag, passa pela passagem atrás da forja. Essa eu abro de graça.' }]);
    return;
  }
  if (broken) {
    f.preco_visto = true; G.advance(70);
    if ((S.gold || 0) < COST) { G.say([{ who: 'Qadir', text: 'Aço rubro partido. Refazer custa ' + COST + ' de ouro. Reparo não é caridade, garoto. Volte com o ouro.' }]); return; }
    S.gold -= COST; G.removeItem(broken.uid); G.giveItem('katana_rubi', true); f.katana_reparada = true; f.saida_norte = true; G.giveXp(40, 'O Preço do Aço');
    G.say([{ who: 'Qadir', text: 'Pronto. Mais forte na emenda do que antes. O caminho para o norte, as instalações dos Fozag, passa pela passagem atrás da forja.' }]);
    return;
  }
  if (w && w.dur != null && w.dur < wmax) {
    const cost = Math.ceil((wmax - w.dur) * 0.8);
    if ((S.gold || 0) >= cost) { S.gold -= cost; w.dur = wmax; G.say([{ who: 'Qadir', text: 'Afiada. ' + cost + ' de ouro.' }]); }
    else G.say([{ who: 'Qadir', text: 'Reparar isso custa ' + cost + ' de ouro. Você tem ' + (S.gold || 0) + '.' }]);
    return;
  }
  G.say([{ who: 'Qadir', text: f.saida_norte ? 'A passagem para o norte está aberta. Eu não iria sem a lâmina afiada.' : 'Forjo no deserto. Quem quebra a arma paga o conserto. Ouro, não promessa.' }]);
};
V.EVENTS.fim_c07 = function (G) {
  if (G.S.flags.c07_fim) return; G.S.flags.c07_fim = true; G.advance(71);
  // abertura do Capítulo III (como as dos Capítulos I, II, IV e V: um cartão com a idade de Zero)
  G.say([{ text: 'Uma passagem de rocha lisa, aberta pelo ferreiro, leva ao norte: as instalações dos Fozag, mais fundo no deserto.' }],
    () => G.card('CAPÍTULO III — ZERO, 8 ANOS', 'Laboratório Fozag: Setor de Contenção'));
};

// ---------- Cenário 08: Laboratório Fozag — Setor de Contenção ----------
V.EVENTS.celas = function (G) {
  G.advance(73);
  G.say([{ text: 'Celas em fila. Camas pequenas demais para adultos. Nas paredes, riscos contando dias, e algumas marcas de mãos que não eram humanas.' }]);
};
V.EVENTS.cela_aberta = function (G) {
  G.shake(1); V.audio.play('growl');
  G.say([{ text: 'Um estalo de metal ao fundo. Uma tranca cede na Cela 9 e algo enorme começa a se arrastar corredor adentro.' }, { text: 'O painel da cela ainda pede fusíveis. Zero precisa de tempo.' }], () => {
    G.wakeEnemies('coletivo_cela'); G.wakeEnemies('lb_m1');
  });
};
V.EVENTS.coletivo_morto = function (G) {
  G.S.flags.coletivo_morto = true; G.giveXp(160, 'O Coletivo'); G.toast('O Coletivo tomba. As bocas se calam, uma a uma.');
};
V.EVENTS.apagao = function (G) {
  G.S.flags.blackout = true; G.shake(0.8); G.room.dark = 0.9;
};
V.EVENTS.caca_escuro = function (G) {
  G.say([{ text: 'Escuro total. Só o som de unhas no piso e respirações que não são suas.' }], () => {
    for (const e of G.ents) if (e.type === 'enemy' && /^lc_/.test(e.id || '') && !e.dead) e.go('chase');
  });
};
V.EVENTS.luz_volta = function (G) {
  G.S.flags.luz_ok = true; G.room.dark = G.room.darkOff;
  for (const e of G.ents) if (e.type === 'enemy' && /^lc_/.test(e.id || '') && !e.dead) e.go('chase');
};
V.EVENTS.mimetismo = function (G) {
  const P = G.player;
  G.say([
    { text: 'Atrás do vidro, um instrutor Fozag treina contra um mutante preso. Um golpe curto, de baixo para cima, com o peso nos quadris.' },
    { text: 'Zero observa uma vez. O corpo guarda o resto.' },
  ], () => {
    P.face = 1; P.startAttack('punch', G.attackDef('punch')); G.shake(0.6); V.audio.play('growl');
    G.S.flags.mimetismo_ok = true; G.giveXp(60, 'Mimetismo');
    G.advance(80);
    G.say([{ text: 'Zero repete o golpe sem que ninguém o ensine. A mão sabia antes dele. Ele não entende como.' }]);
  });
};
V.EVENTS.queimar_inicio = function (G) {
  G.S.flags.queimar_ativo = true;
  G.say([{ text: 'Alto-falante: "ORDEM DO GENERAL. INCINERAR TODOS OS REGISTROS DO SETOR. NENHUMA PROVA SAI DAQUI."' }, { text: 'Fogo corre pelo corredor, vindo de trás. Há arquivos ainda de pé. E há uma saída ao fim da sala.' }], () => {
    G.ents.push(V.makeEntity({ type: 'incendio', id: 'fogo_lab', tx: 40, ty: 10, speed: 75, endX: 100 * V.TILE }, G));
  });
};
V.EVENTS.fim_c08 = function (G) {
  if (G.S.flags.c08_fim) return; G.S.flags.c08_fim = true; G.advance(81);
  G.say([{ text: 'A porta lateral se abre para a noite. O Setor de Contenção arde às costas de Zero. O que ele leu ficou com ele.' }]);
};

// ---------- Cenário 09: Ruínas do Sul / Ecos Minaga ----------
// REGRA DE ROTEIRO: Zero (8 a 9 anos) NÃO sabe nada de Dragões, Val'Zarunn, Nokarion ou Valquírias.
// Aqui só há insinuações: inscrições quebradas e vozes fragmentadas, sem explicação e sem Zero entender.
V.EVENTS.ruinas_entrada = function (G) {
  G.advance(82);
  G.say([{ text: 'Pedra clara, arcos altos demais, nenhuma marca dos Fozag. Quem construiu isto não temia o deserto e não esperava visitas.' }]);
};
V.EVENTS.simbolo_dourado = function (G) {
  const f = G.S.flags; f.simbolo_visto = true; G.advance(83);
  G.say([{ text: 'No arco, um símbolo dourado: um círculo aberto, cortado por três traços que descem. Zero passa o dedo e o dourado esquenta.' }, { text: 'Ele não sabe o que é. Sente só que já devia saber.' }]);
};
V.EVENTS.porta_reage = function (G) {
  G.shake(0.5); V.audio.play('door'); G.advance(84);
  G.say([{ text: 'Ao fundo, uma porta de pedra com um rosto em relevo e uma cavidade do tamanho de uma palma. Quando Zero chega perto, a pedra pulsa.' }, { text: 'O pulso da pedra segue o dele, batida por batida.' }]);
};
V.EVENTS.porta_fechada = function (G) {
  const f = G.S.flags; if (!f.porta_vista) { f.porta_vista = true; G.advance(85); }
  G.say([{ text: 'Zero apoia a mão na cavidade. A pedra esquenta... e não cede. Algo nela exige mais do que ele tem. Ainda.' }]);
};
const voz = (n, linhas) => function (G) {
  const f = G.S.flags; f['voz' + n] = true;
  G.say(linhas.concat([{ text: 'Zero não entende as palavras. Elas parecem entender a ele.' }]));
  if (f.voz1 && f.voz2 && f.voz3 && !f.vozes_ouvidas) { f.vozes_ouvidas = true; G.advance(86); G.giveXp(40, 'Vozes na Pedra'); }
};
V.EVENTS.voz_1 = voz(1, [{ text: '(da pedra, quase um suspiro) "...o véu ficou aberto sobre o tempo... e as asas de brasa ainda passam por ele..."' }]);
V.EVENTS.voz_2 = voz(2, [{ text: 'Letras quebradas na parede: "NOKAR..." O resto caiu. Da pedra: "...as filhas da lança cantaram até o céu calar..."' }]);
V.EVENTS.voz_3 = voz(3, [{ text: '(duas vozes, uma de mulher) "...sangue de Minaga... ainda não... ainda não..."' }]);
V.EVENTS.guardiao_inicio = function (G) {
  G.S.doorsOpen.arena_guardiao = false; V.audio.play('door'); G.shake(1);
  G.card('GUARDIÃO DAS RUÍNAS', 'Casca Roxa');
  for (const e of G.ents) if (e.type === 'enemy' && /^(guardiao|go_)/.test(e.id || '') && !e.dead) e.go('chase');
};
V.EVENTS.guardiao_morto = function (G) {
  G.S.flags.guardiao_morto = true; G.S.doorsOpen.arena_guardiao = true; G.advance(87); G.giveXp(180, 'Guardião das Ruínas'); G.addGold(100);
  for (const e of G.ents) if (e.type === 'enemy' && !e.dead && /^go_/.test(e.id || '')) e.die(G);
  G.toast('A essência roxa se apaga. A arena se abre.');
};
V.EVENTS.simbolo_pego = function (G) {
  G.S.flags.simbolo_pego = true; G.advance(90);
  G.say([{ text: 'Um fragmento de símbolo dourado, quebrado em uma borda. A borda lembra uma laje que Zero já pisou, muito longe daqui, no começo de tudo.' }]);
};
V.EVENTS.campo_oculto = function (G) {
  G.say([{ text: 'Uma câmara pequena sob o Campo de Descarte. Ninguém jamais olhou para baixo dos que foram jogados aqui.' }]);
  G.giveXp(60, 'Outra Vez ao Começo'); G.addGold(80);
};
V.EVENTS.fim_c09 = function (G) {
  if (G.S.flags.c09_fim) return; G.S.flags.c09_fim = true; G.advance(91);
  G.say([{ text: 'O símbolo dourado esquenta uma última vez e esfria. Zero sobe a escada. O campo continua o mesmo; ele não.' }]);
};

// ---------- Cenário 10: Desfiladeiro Rubro ----------
V.EVENTS.desf_entrada = function (G) {
  G.card('CAPÍTULO IV — ZERO, 9 ANOS', 'Desfiladeiro Rubro'); G.advance(91);
  G.say([{ text: 'Paredões vermelhos dos dois lados. Os bichos do Campo de Descarte também vivem por aqui. Zero já não é a presa que eles lembram.' }]);
};
V.EVENTS.presa_morta = function (G) {
  // conta pelo registro de mortes, não pelo corpo no chão (o corpo some depois de um tempo)
  const all = ['dp_l', 'dp_c', 'dp_k'].every((id) => G.S.killed[id] || G.ents.some((e) => e.id === id && e.dead));
  if (all && !G.S.flags.presa_facil) { G.S.flags.presa_facil = true; G.advance(92); G.giveXp(30, 'Não Sou Mais Presa'); G.toast('O que te caçava agora cai em poucos golpes.'); }
};
V.EVENTS.emboscada_desf = function (G) {
  G.shake(0.8); G.card('EMBOSCADA', 'Combatentes Fozag');
  const mk = (id, kind, tx) => { const e = new V.Enemy({ id, kind, tx, ty: 10, onKill: 'emboscada_baixa' }, G); e.go('chase'); G.ents.push(e); };
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  mk('emb_1', 'soldado_fozag', V.txNaSala(G, px, 9)); mk('emb_2', 'lamina_fozag', V.txNaSala(G, px, -9)); mk('emb_3', 'escudeiro_fozag', V.txNaSala(G, px, 13));
  G.say([{ text: 'Silvos e pés na areia. Soldados descem pelos dois lados. Não são bichos. São gente, e sabem o que fazem.' }]);
};
V.EVENTS.emboscada_baixa = function (G) {
  const vivos = G.ents.filter((e) => e.type === 'enemy' && /^emb_/.test(e.id || '') && !e.dead).length;
  if (vivos === 0 && !G.S.flags.emboscada_vencida) { G.S.flags.emboscada_vencida = true; G.advance(93); G.giveXp(80, 'Emboscada'); G.toast('Emboscada vencida.'); }
};
V.EVENTS.iniciados_fala = function (G) {
  G.say([{ who: 'Iniciado', text: 'Você é o garoto do Campo de Descarte. Disseram que você sobrevive a tudo.' }, { who: 'Iniciado', text: 'Somos mais velhos que você. Hoje não importa. O oficial manda.' }]);
};
V.TALK.oficial_desf = function (G) {
  const f = G.S.flags;
  if (!f.grupo_formado) {
    f.grupo_formado = true; G.advance(94);
    G.say([{ who: 'Oficial', text: 'Três iniciados. Uma travessia de feras e de gente que não nos quer. Você conduz.' }, { who: 'Oficial', text: 'Eu sei a sua idade. Também sei o que você fez na emboscada. Ordens são ordens.' }, { who: 'Oficial', text: 'Traga os três de volta inteiros. Esse é o teste. Não é matar: é não perder ninguém.' }]);
    return;
  }
  G.say([{ who: 'Oficial', text: 'Eles estão atrás de você. A travessia começa ao fim do posto.' }]);
};
V.EVENTS.tatica_inicio = function (G) {
  G.S.flags.tatica_ativa = true; G.advance(95);
  G.say([{ text: 'Os iniciados vêm atrás, em fila. Se uma fera os alcançar, eles caem. Zero precisa ficar entre eles e o que vier.' }]);
};
const onda = (id, lista) => function (G) {
  G.shake(0.5); V.audio.play('growl');
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  lista.forEach(([kind, dx], i) => { const e = new V.Enemy({ id: 'tat_' + id + '_' + i, kind, tx: V.txNaSala(G, px, dx), ty: 10 }, G); e.huntAllies = true; e.go('chase'); G.ents.push(e); });
};
V.EVENTS.onda_1 = onda(1, [['rastejador', 12], ['rastejador', 15], ['rastejador_osso', 18]]);
V.EVENTS.onda_2 = onda(2, [['soldado_fozag', 12], ['lamina_fozag', 15], ['rastejador_osso', -14]]);
V.EVENTS.onda_3 = onda(3, [['aranha_braco', 14], ['rastejador', 10]]);
V.EVENTS.iniciado_morreu = function (G) {
  if (!G.S.flags.tatica_ativa || G.S.flags.travessia_ok) return;
  G.S.flags.tatica_ativa = false;
  G.say([{ text: 'Um iniciado cai. Esse era o teste: não perder ninguém. O grupo recua ao posto.' }], () => {
    for (const k of Object.keys(G.S.flags)) if (/^ini_morto_/.test(k) || /^ev_tat_/.test(k)) delete G.S.flags[k];
    G.changeRoom('desf_b', 'de_c');
  });
};
V.EVENTS.tatica_fim = function (G) {
  const f = G.S.flags; if (!f.tatica_ativa || f.travessia_ok) return;
  const vivos = G.ents.filter((e) => e.kind === 'iniciado' && !e.gone && e.hp > 0).length;
  if (vivos < 3) return;
  f.travessia_ok = true; f.tatica_ativa = false; G.advance(96); G.giveXp(160, 'Sem Perder Ninguém'); G.addGold(60);
  G.say([{ text: 'Os três iniciados chegam inteiros ao fim do desfiladeiro. Um deles evita o olhar de Zero, outro ri nervoso.' }]);
};
V.TALK.blade_desf = function (G) {
  const f = G.S.flags;
  if (!f.viu_blade_desf) {
    f.viu_blade_desf = true; G.advance(99);
    G.say([{ who: 'Blade', text: 'Você. Então é verdade, existe mesmo outro. Me disseram que a gente não devia se cruzar.' }, { text: 'Blade carrega uma espada nova, limpa demais. Os olhos dele são os de Zero, em um rosto que nunca dormiu no chão.' }, { who: 'Blade', text: 'Eu vou para a Fortaleza. Tenho um lugar lá. Um nome inteiro.' }], () => {
      G.say([{ who: 'Zero', text: '...Eu só tenho um número.' }, { who: 'Blade', text: 'Então eles ainda não te deram nada. Quando der, aceita. É melhor do que o campo.' }, { text: 'Blade vê o clã como uma casa. Zero o vê como o campo que ele conhece. Os dois são produtos dos Fozag, e nenhum dos dois sabe disso do mesmo jeito.' }]);
      G.advance(100);
    });
    return;
  }
  G.say([{ who: 'Blade', text: 'Vai. Antes que alguém note que a gente conversou.' }]);
};
V.TALK.oficial_portao = function (G) {
  const f = G.S.flags;
  if (!f.travessia_ok) { G.say([{ who: 'Oficial', text: 'Primeiro a travessia.' }]); return; }
  if (!f.acesso_fortaleza) {
    f.acesso_fortaleza = true; G.giveXp(60, 'Caminho da Fortaleza');
    G.say([{ who: 'Oficial', text: 'O relatório subiu. Pediram você na Fortaleza. Não como soldado: como alguém para ver de perto.' }, { who: 'Oficial', text: 'O portão do desfiladeiro é seu. Passe antes que mudem de ideia.' }]);
    return;
  }
  G.say([{ who: 'Oficial', text: 'O portão está aberto. Vá.' }]);
};
V.EVENTS.fim_c10 = function (G) {
  if (G.S.flags.c10_fim) return; G.S.flags.c10_fim = true; G.advance(101);
  G.say([{ text: 'Ao longe, no fim do desfiladeiro, as muralhas da Fortaleza. Pela primeira vez, Zero vai entrar por uma porta aberta.' }]);
};

// ---------- Cenário 11: Fortaleza das Sombras Esquecidas — Exterior ----------
V.EVENTS.fort_entrada = function (G) {
  G.card('FORTALEZA DAS SOMBRAS ESQUECIDAS', 'Território Fozag'); G.advance(102);
  G.say([{ text: 'Pela primeira vez Zero atravessa uma porta aberta, dentro de uma instalação Fozag ativa. Soldados passam por ele sem levantar a mão. Ninguém o chama de nada.' }]);
};
V.TALK.fort_soldado = function (G) { G.say([{ who: 'Soldado', text: 'Disseram que viria um da Contenção. Não achei que fosse tão pequeno. Siga a trilha e não faça perguntas.' }]); };
V.TALK.fort_oficial = function (G) { G.say([{ who: 'Oficial', text: 'O Campo de Provas é ao fundo. Hoje há exercício. Quem passa na prova, o comando nota.' }]); };
V.EVENTS.campo_blade = function (G) {
  G.advance(103);
  G.say([{ text: 'No pátio, Blade treina com soldados e outros jovens. Os golpes são limpos, ensinados, repetidos por anos. Cada vez que ele acerta, os instrutores anotam.' }, { text: 'Ninguém aqui o chama de número.' }]);
};
V.TALK.blade_fort = function (G) {
  G.say([{ who: 'Blade', text: 'Agora não. Meu instrutor está olhando.' }, { who: 'Blade', text: 'Mas fico feliz que tenha passado pelo portão. Vá para a prova. Eles vão gostar de te ver cair.' }]);
};
V.EVENTS.prova_inicio = function (G) {
  G.S.doorsOpen.arena_prova = false; V.audio.play('door'); G.advance(106); G.S.flags.prova_n = 0;
  G.card('PROVA DE COMBATE', 'Adversários mais velhos');
  G.say([{ who: 'Oficial', text: 'Três adversários. Um por vez. Sem armas de fio. Quem cair, perde.' }], () => V.EVENTS.prova_proximo(G));
};
V.EVENTS.prova_proximo = function (G) {
  const f = G.S.flags, ordem = ['escudeiro_fozag', 'lamina_fozag', 'bruto_fozag'];
  if (f.prova_n >= ordem.length) return;
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  const e = new V.Enemy({ id: 'prova_' + f.prova_n, kind: ordem[f.prova_n], tx: V.txNaSala(G, px, 12), ty: 10, onKill: 'prova_baixa', noGold: true }, G); e.go('chase'); G.ents.push(e);
  f.prova_n++;
};
V.EVENTS.prova_baixa = function (G) {
  const f = G.S.flags;
  if (f.prova_n >= 3) {
    f.prova_vencida = true; G.S.doorsOpen.arena_prova = true; G.advance(107); G.giveXp(150, 'Acima da Idade'); G.addGold(40);
    G.say([{ who: 'Oficial', text: 'Três mais velhos no chão, e ele de pé. Anotem isso.' }]);
  } else { G.toast('Próximo adversário.'); V.EVENTS.prova_proximo(G); }
};
V.EVENTS.sala_ludo = function (G) {
  G.advance(108);
  G.say([{ text: 'Uma porta dupla, guardada por selos vermelhos: a Sala de Ludo, o centro de comando. Nenhum soldado a encara.' }, { text: 'Sem uma ordem assinada, não passa nem um rato. Quem guarda as ordens deste corredor é o Comandante.' }]);
};
V.EVENTS.comandante_inicio = function (G) {
  G.S.doorsOpen.arena_comando = false; V.audio.play('door'); G.shake(1);
  G.card('COMANDANTE FOZAG', 'General de Turbante');
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  [['escudeiro_fozag', 18], ['lamina_fozag', 24], ['bruto_fozag', 32]].forEach(([k, dx], i) => { const e = new V.Enemy({ id: 'cmd_' + i, kind: k, tx: V.txNaSala(G, px, dx), ty: 10 }, G); e.go('chase'); G.ents.push(e); });
  const c = G.ents.find((e) => e.id === 'comandante'); if (c && !c.dead) c.go('chase');
};
V.EVENTS.comandante_morto = function (G) {
  const f = G.S.flags; f.comandante_morto = true; G.S.doorsOpen.arena_comando = true; G.giveXp(300, 'Comandante Fozag'); G.addGold(90);
  for (const e of G.ents) if (e.type === 'enemy' && !e.dead && /^cmd_/.test(e.id || '')) e.die(G);
  const c = G.ents.find((e) => e.id === 'comandante');
  G.ents.push(V.makeEntity({ type: 'item', id: 'ordem_ludo', item: 'ordem_ludo', doc: true, tx: Math.floor(((c ? c.x : 58 * V.TILE)) / V.TILE), ty: 10, step: 108, label: 'Autorização do General' }, G));
  G.toast('O Comandante tomba. Uma ordem selada cai de seu cinto.');
};
V.EVENTS.subsolo_porta = function (G) {
  const f = G.S.flags;
  if (!f.leu_ordem_ludo) { G.say([{ text: 'Uma porta de ferro leva ao subsolo da Fortaleza. Sem autorização, ela não cede.' }]); return; }
  if (!f.subsolo_aberto) { f.subsolo_aberto = true; G.S.doorsOpen.porta_subsolo = true; V.audio.play('door'); G.advance(111); G.giveXp(60, 'Subsolo'); }
  G.say([{ text: 'Zero mostra a Autorização do General ao selo. O ferro cede. Um ar frio sobe de baixo, com cheiro de coisas muito antigas.' }]);
};
V.EVENTS.fim_c11 = function (G) {
  if (G.S.flags.c11_fim) return; G.S.flags.c11_fim = true;
  G.say([{ text: 'Degraus descem para os laboratórios inferiores. Zero ainda está em cima, e já sente o frio.' }]);
};

// ---------- Cenário 12: Fortaleza Fozag — Subsolo ----------
V.EVENTS.berco_entrada = function (G) {
  G.card('O BERÇO', 'Subsolo da Fortaleza'); G.advance(112);
  G.say([{ text: 'Degraus de pedra e um ar de laboratório antigo. Aqui embaixo ficam as áreas dos experimentos feitos antes. Algumas luzes ainda piscam, sem ninguém para acendê-las.' }]);
};
V.EVENTS.incubadora_1 = function (G) {
  const f = G.S.flags; f.viu_incubadora = true; G.advance(113);
  G.say([{ text: 'Cilindros de vidro em fila, cheios de um líquido turvo e vazio. Tubos, correias, marcas de pequenas mãos por dentro.' }, { text: 'Zero conhece o formato sem nunca tê-lo visto. Algo nele diz: foi aqui.' }]);
};
V.EVENTS.incubadora_2 = function (G) {
  G.say([{ text: 'A última incubadora tem uma plaqueta, quase apagada: "Nº 0". Dentro, o vidro está limpo. Alguém o limpou, e há pouco tempo.' }]);
};
V.EVENTS.apague_inicio = function (G) {
  G.shake(0.6); G.advance(116);
  G.card('APAGUE ISSO', 'Soldados enviados para remover evidências');
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  [['soldado_fozag', 14], ['lamina_fozag', 18], ['escudeiro_fozag', 22]].forEach(([k, dx], i) => { const e = new V.Enemy({ id: 'apg_' + i, kind: k, tx: V.txNaSala(G, px, dx), ty: 10, onKill: 'apague_baixa' }, G); e.go('chase'); G.ents.push(e); });
  G.say([{ who: 'Soldado', text: 'Ele não devia estar aqui embaixo. Queimem o que ele leu.' }]);
};
V.EVENTS.apague_baixa = function (G) {
  const vivos = G.ents.filter((e) => e.type === 'enemy' && /^apg_/.test(e.id || '') && !e.dead).length;
  if (vivos === 0 && !G.S.flags.apague_vencido) { G.S.flags.apague_vencido = true; G.advance(117); G.giveXp(120, 'Apague Isso'); G.toast('Os soldados caem. O alarme do subsolo já tocou.'); }
};
V.EVENTS.contencao_falha = function (G) {
  G.S.flags.contencao_falhou = true; G.shake(1); V.audio.play('growl');
  G.card('FALHA DE CONTENÇÃO', 'Corra para a saída de emergência');
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  G.ents.push(V.makeEntity({ type: 'incendio', id: 'gas_sub', tx: Math.max(36, px - 4), ty: 10, speed: 70, gas: true, dps: 30, offFlag: 'fuga_ok', endX: 100 * V.TILE }, G));
  for (const [i, dx] of [14, 30].entries()) { const e = new V.Enemy({ id: 'fug_' + i, kind: 'construto_lab', tx: V.txNaSala(G, px, dx), ty: 10 }, G); e.go('chase'); G.ents.push(e); }
  G.say([{ text: 'Sirenes. Células abrindo em série. Um gás verde se espalha pelo corredor, vindo de trás.' }]);
};
V.EVENTS.fuga_ok = function (G) {
  G.S.flags.fuga_ok = true; G.advance(118); G.giveXp(100, 'Saída de Emergência');
  G.say([{ text: 'A porta de emergência fecha atrás de Zero. O gás fica do outro lado. Ele está inteiro, e alguém já o espera.' }]);
};
V.EVENTS.avaliacao_inicio = function (G) {
  G.S.flags.av_ativa = true; G.card('AVALIAÇÃO FINAL', 'Combate · Resistência · Estratégia · Sobrevivência');
  G.say([{ who: 'Mestre', text: 'Vocês voltaram em segurança. Ótimo. Agora o que viemos fazer: a Avaliação Final. Quatro provas.' }, { who: 'Mestre', text: 'Combate. Resistência. Estratégia. Sobrevivência. Quem passa, representa o clã.' }]);
};
V.EVENTS.prova_combate2 = function (G) {
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  [['bruto_fozag', 12], ['lamina_fozag', 16]].forEach(([k, dx], i) => { const e = new V.Enemy({ id: 'av1_' + i, kind: k, tx: V.txNaSala(G, px, dx), ty: 10, onKill: 'av1_baixa', noGold: true }, G); e.go('chase'); G.ents.push(e); });
  G.toast('Prova de Combate.');
};
V.EVENTS.av1_baixa = function (G) {
  const vivos = G.ents.filter((e) => e.type === 'enemy' && /^av1_/.test(e.id || '') && !e.dead).length;
  if (vivos === 0 && !G.S.flags.av_t1_ok) { G.S.flags.av_t1_ok = true; G.toast('Combate: aprovado.'); G.giveXp(80, 'Combate'); }
};
V.EVENTS.prova_resistencia = function (G) {
  const f = G.S.flags; f.av_t2_ini = true; G.S.poison = Math.max(G.S.poison || 0, 28); G.toast('Prova de Resistência: atravesse o corredor envenenado.');
};
V.EVENTS.prova_resistencia_fim = function (G) {
  const f = G.S.flags; if (f.av_t2_ok) return; f.av_t2_ok = true; G.toast('Resistência: aprovado.'); G.giveXp(80, 'Resistência');
};
const alavanca = (letra) => function (G) {
  const f = G.S.flags; if (f.av_t3_ok) { G.say([{ text: 'As alavancas já estão no lugar.' }]); return; }
  if (!f.av_t2_ok) { G.say([{ text: 'As alavancas ainda estão travadas. Falta terminar a prova anterior.' }]); return; }
  f.alav = (f.alav || '') + letra; V.audio.play('door');
  if (f.alav === 'AC') { G.toast('Alavanca ' + letra + ' (certo).'); }
  else if (f.alav === 'ACB') { f.av_t3_ok = true; G.S.doorsOpen.porta_av = true; G.toast('Estratégia: aprovado. A porta se abre.'); G.giveXp(80, 'Estratégia'); }
  else if ('ACB'.startsWith(f.alav)) { G.toast('Alavanca ' + letra + ' (certo).'); }
  else { f.alav = ''; G.S.hp = Math.max(1, G.S.hp - 12); G.shake(0.5); G.toast('Ordem errada. Um choque percorre o painel. Recomece.'); }
};
V.EVENTS.alavanca_A = alavanca('A'); V.EVENTS.alavanca_B = alavanca('B'); V.EVENTS.alavanca_C = alavanca('C');
V.EVENTS.prova_sobrevivencia = function (G) {
  G.card('SOBREVIVÊNCIA', 'Duas ondas');
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  [['rastejador', 14], ['rastejador', 18], ['rastejador_osso', 22], ['lamina_fozag', 26], ['soldado_fozag', 30], ['rastejador', -10]].forEach(([k, dx], i) => { const e = new V.Enemy({ id: 'av4_' + i, kind: k, tx: V.txNaSala(G, px, dx), ty: 10, onKill: 'av4_baixa', noGold: true }, G); e.go('chase'); G.ents.push(e); });
};
V.EVENTS.av4_baixa = function (G) {
  const vivos = G.ents.filter((e) => e.type === 'enemy' && /^av4_/.test(e.id || '') && !e.dead).length;
  if (vivos === 0 && !G.S.flags.av_t4_ok) { G.S.flags.av_t4_ok = true; G.toast('Sobrevivência: aprovado.'); G.giveXp(100, 'Sobrevivência'); G.advance(119); }
};
V.EVENTS.decisao = function (G) {
  const f = G.S.flags; G.advance(120);
  if (!G.S.docs.includes('parecer_decisao')) G.S.docs.push('parecer_decisao');
  G.say([{ who: 'Mestre', text: 'Quatro provas, quatro aprovações. O sujeito está perto de estar preparado para representar o clã.' }, { who: 'Oficial', text: 'Falta um ciclo. Um último teste, antes do Coliseu.' }, { text: 'Ninguém olha para Zero ao falar dele. Eles falam como quem fala de uma arma que passou na prova.' }], () => V.EVENTS.mais_um_ano(G));
};
V.EVENTS.mais_um_ano = function (G) {
  const f = G.S.flags; if (f.c12_fim) return; f.c12_fim = true; f.idade10 = true; G.advance(121);
  G.card('CAPÍTULO V — ZERO, 10 ANOS', 'Mais Um Ano'); G.giveXp(100, 'Mais Um Ano');
};

// ---------- Cenário 13: Terras de Provação Fozag (Zero, 10 anos) ----------
V.EVENTS.prov_inicio = function (G) {
  G.advance(122);
  G.say([{ who: 'Mestre', text: 'Último Teste. A seleção final para o Coliseu começa agora. Quem passa em tudo vai a Valfendra.' }, { who: 'Mestre', text: 'Primeira prova: Resistência. Atravesse as Terras Ressecadas. Não há fogueira nem cura até o fim.' }]);
};
V.EVENTS.resistencia_ok = function (G) {
  const f = G.S.flags; f.prov_a_ok = true; G.advance(123); G.giveXp(120, 'Resistência'); G.toast(V.TEXT.tempestade_fim);
};
V.EVENTS.marcada_morta = function (G) {
  G.S.flags.marcada_morta = true; G.advance(124); G.giveXp(200, 'Caçada'); G.addGold(60);
  G.say([{ text: 'A fera marcada cai. Na pele rasgada, a cicatriz vermelha é um número Fozag. Também a caçaram como a ele.' }]);
};
V.EVENTS.estrategia_ok = function (G) {
  const f = G.S.flags, acordou = G.ents.filter((e) => e.type === 'enemy' && /^pc_/.test(e.id || '') && e.state !== 'dormant' && !e.dead).length;
  f.estrategia_ok = true; G.advance(125); G.giveXp(acordou ? 60 : 160, 'Estratégia');
  G.say([{ text: acordou ? 'Zero chega ao fim do corredor, mas deixou criaturas acordadas atrás de si. Lutar contra todas foi um erro que ele evitou por pouco.' : 'Nenhuma criatura acordou. Quem pensa acima do chão chega ao fim sem lutar contra o corredor inteiro.' }]);
};
V.TALK.prov_instrutor = function (G) {
  const f = G.S.flags, S = G.S, w = G.weapon();
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  const duelo = (id, kind, ev, nome) => { const e = new V.Enemy({ id, kind, tx: V.txNaSala(G, px, 10), ty: 10, onKill: ev, noGold: true }, G); e.go('chase'); G.ents.push(e); G.card(nome, 'Duelo formal'); };
  if (f.maos_ok) { G.say([{ who: 'Oficial', text: 'Passou nos duelos. A próxima prova é sem descanso. Vá.' }]); return; }
  if (!f.lamina_ok) {
    if (!S.inv.some((i) => i.id === 'katana_rubi')) { G.giveItem('katana_rubi', true); G.say([{ who: 'Oficial', text: 'Sem a Katana Rubi? O clã empresta. Empunhe-a no inventário (I).' }]); return; }
    if (!w || w.id !== 'katana_rubi') { G.say([{ who: 'Oficial', text: 'Prova da Lâmina: só vale com a Katana Rubi empunhada. Abra o inventário (I) e equipe-a.' }]); return; }
    if (!G.ents.some((e) => e.id === 'pd_1' && !e.dead)) {   // o oponente da Lâmina é Blade (pedido do autor)
      G.advance(125);
      G.say([{ who: 'Oficial', text: 'Prova da Lâmina. O clã escolheu o oponente.' }, { text: 'Do outro lado da praça, Blade desembainha duas lâminas curtas. Não olha para o Oficial. Olha para Zero.' },
        { who: 'Blade', text: 'Me mandaram testar a tua lâmina. Não vou segurar a mão. Se eu segurar, eles reprovam nós dois.' }],
        () => { duelo('pd_1', 'blade_fozag', 'lamina_baixa', 'A LÂMINA'); const b = G.ents.find((e) => e.id === 'pd_1'); if (b) b.x = Math.min(b.x, G.player.x + 380); G.card('BLADE FOZAG', 'Prova da Lâmina'); });
    }
    return;
  }
  if (w) { G.say([{ who: 'Oficial', text: 'Mãos Vazias: sem arma alguma. Guarde a lâmina (equipar de novo a arma a desfaz).' }]); return; }
  if (!G.ents.some((e) => e.id === 'pd_2' && !e.dead)) { duelo('pd_2', 'lamina_fozag', 'maos_baixa', 'MÃOS VAZIAS'); }
};
V.EVENTS.lamina_baixa = function (G) {
  const f = G.S.flags; f.lamina_ok = true; f.duelo_blade = true; G.advance(126); G.giveXp(120, 'Lâmina');
  G.say([{ who: 'Blade', text: '...Tá bom. Você passou.' }, { text: 'Blade se levanta sozinho, sem aceitar a mão de ninguém. Guarda as lâminas e sai da praça antes que o Oficial anote o nome dele.' }, { who: 'Oficial', text: 'Lâmina: aprovado. Agora, mãos vazias.' }]);
};
V.EVENTS.maos_baixa = function (G) { const f = G.S.flags; f.maos_ok = true; G.advance(127); G.giveXp(140, 'Mãos Vazias'); G.toast('Mãos Vazias: aprovado.'); };
V.EVENTS.sem_descanso = function (G) {
  G.S.flags.semdesc_ini = true;
  G.say([{ who: 'Mestre', text: 'Última prova: Sem Descanso. Entre esta fogueira e a próxima, não há outra. Se cair, recomeça do último salvamento.' }]);
};
V.EVENTS.sem_descanso_fim = function (G) { G.S.flags.semdesc_ok = true; G.advance(128); G.toast('Fim da prova: a fogueira é segura.'); };
V.EVENTS.representante = function (G) {
  const f = G.S.flags; if (f.representante) return; f.representante = true; f.c13_fim = true; G.advance(129);
  if (!G.S.docs.includes('selecao_valfendra')) G.S.docs.push('selecao_valfendra');
  G.giveXp(300, 'Representante Fozag'); G.addGold(100);
  G.card('REPRESENTANTE FOZAG', 'Zero irá a Valfendra');
  G.say([{ who: 'Mestre', text: 'Zero. Representante do clã Fozag no Torneio de Valfendra. Parte com a caravana ao amanhecer.' }, { text: 'Não houve aplausos. Só nomes anotados em um livro. O deserto onde ele passou quatro anos ficou para trás, antes mesmo de ele sair dele.' }]);
};

// ---------- Cenário 14: Estrada de Valfendra ----------
V.EVENTS.adeus_deserto = function (G) {
  const f = G.S.flags; if (f.adeus_ok) return; f.adeus_ok = true; G.advance(130); G.giveXp(40, 'Adeus ao Deserto');
  G.card('ADEUS AO DESERTO', 'Primeira saída em quatro anos');
  G.say([{ text: 'O vento muda de cheiro. Atrás, só areia e a muralha baixa de onde ele veio. À frente, uma estrada de terra batida que não termina no horizonte.' }]);
};
V.EVENTS.outro_mundo = function (G) {
  const f = G.S.flags; if (f.outro_ok) return; f.outro_ok = true; G.advance(131);
  G.card('OUTRO MUNDO', 'Vanires é maior do que o Campo');
  G.say([{ text: 'Capim. Árvores com folhas. Casas com telhado e gente que passa sem olhar para o chão em busca de espinhos.' }, { text: 'Ninguém aqui sabe o que é um Fozag. Zero não sabe se isso é alívio ou outra forma de solidão.' }]);
};
V.TALK.cv_chefe = function (G) {
  const f = G.S.flags;
  if (f.caravana) { G.say([{ who: 'Oram', text: 'Fique por perto. A estrada é longa e a capital está à frente. Fale com o povo, a viagem passa mais rápido.' }]); return; }
  if (!f.outro_ok) { G.say([{ who: 'Oram', text: 'Primeiro olhe a estrada, rapaz. Depois conversamos.' }]); return; }
  f.caravana = true; G.advance(132); G.giveXp(60, 'A Caravana do Torneio');
  G.card('A CARAVANA DO TORNEIO', 'Competidores, mercadores e espectadores');
  G.say([{ who: 'Oram', text: 'O representante dos Fozag é o garoto do celeiro de aranhas? Cresceu pouco, mas cresceu. Venha, a caravana leva meio continente a Valfendra: competidores, mercadores, curiosos.' }, { who: 'Oram', text: 'Sente à vontade. Todo mundo aqui só fala de uma coisa.' }]);
};
const kaelGossip = (flag, who, text) => function (G) {
  const f = G.S.flags;
  if (!f.caravana) { G.say([{ who, text: 'Fale com o chefe da caravana antes. Ele organiza tudo.' }]); return; }
  G.say([{ who, text }]);
  if (!f[flag]) { f[flag] = true; if (f.kael1 && f.kael2 && f.kael3 && !f.kael_ok) { f.kael_ok = true; G.advance(133); G.giveXp(80, 'Todo Mundo Fala Dele'); G.toast('Todos falam de Kael.'); } }
};
V.TALK.cv_kael1 = kaelGossip('kael1', 'Marga', 'Kael, do clã Koani? Dizem que não perdeu uma luta sequer. Que lê o golpe antes de ele sair. Eu só acredito vendo.');
V.TALK.cv_kael2 = kaelGossip('kael2', 'Ivo', 'Meu primo viu Kael treinar. Disse que o garoto não suou. Disse também que ele não sorri. Nunca.');
V.TALK.cv_kael3 = kaelGossip('kael3', 'Soldado', 'Apostei no Kael. Todo mundo apostou. Se ele perder, vou cobrar de quem inventou esse torneio.');
const koaniTalk = (flag, who, text) => function (G) {
  const f = G.S.flags;
  G.say([{ who, text }]);
  if (!f[flag]) { f[flag] = true; if (f.koani1 && f.koani2 && !f.koani_ok) { f.koani_ok = true; G.advance(134); G.giveXp(80, 'Koani'); G.toast('Você aprendeu algo sobre os Koani.'); } }
};
V.TALK.cv_koani1 = koaniTalk('koani1', 'Marga', 'O clã Koani vive nas montanhas do norte. Disciplina, silêncio e uma regra: ninguém luta sem antes observar o adversário por um dia inteiro.');
V.TALK.cv_koani2 = koaniTalk('koani2', 'Soldado', 'Os Koani e os Fozag nunca foram amigos. Fozag treina para ferir. Koani treina para nunca ser ferido. Quando se encontram, alguém sempre aprende.');
V.TALK.cv_apostador = function (G) {
  const f = G.S.flags;
  if (!f.koani_ok) { G.say([{ who: 'Apostador', text: 'Ainda não abri a mesa. Converse com o povo do acampamento e volte.' }]); return; }
  f.apostas1 = true;
  G.say([{ who: 'Apostador', text: 'Kael paga uma moeda por uma. Quem aposta em outro, paga cem. E o Fozag? Desconhecido. Ninguém aposta num desconhecido, rapaz.' }, { who: 'Apostador', text: 'Olhe o quadro. Está tudo ali.' }]);
};
V.EVENTS.quadro_apostas = function (G) {
  const f = G.S.flags;
  if (!f.apostas1) { G.say([{ text: 'Nomes, números, risco de giz. Zero não entende as contas. Fale com o apostador primeiro.' }]); return; }
  G.say([{ text: 'KAEL KOANI — 1:1.   BLADE FOZAG — 40:1.   REPRESENTANTE FOZAG — sem cotação.' }, { text: 'Um nome sem número. Zero fica olhando mais do que devia.' }]);
  if (!f.apostas_ok) { f.apostas_ok = true; G.advance(135); G.giveXp(80, 'Apostas'); }
};
V.TALK.cv_rumor = function (G) {
  G.say([{ who: 'Ivo', text: 'Dizem que o representante Fozag é uma criança que nunca saiu do deserto. Não acredito. Fozag não manda crianças.' }]);
};
V.TALK.blade_estrada = function (G) {
  const f = G.S.flags;
  if (!f.leu_lista_chegada) { G.say([{ who: 'Blade', text: 'Não era você que devia chegar depois? Leia a lista na mesa e volte.' }]); return; }
  G.say([{ who: 'Blade', text: 'Cheguei antes. Instrutor disse que o clã manda os dois, mas só um aparece na lista.' }, { who: 'Blade', text: 'Ainda bem que é você. Se for para perder para alguém, que seja para meu irmão.' }]);
};
V.TALK.guarda_capital = function (G) {
  const f = G.S.flags;
  if (f.c14_fim) { G.say([{ who: 'Guarda', text: 'Passe. A cidade é grande. Não se perca.' }]); return; }
  if (!f.leu_lista_chegada) { G.say([{ who: 'Guarda', text: 'Sem apresentação, sem passagem. Leia a lista de chegada na mesa para saber quem já entrou.' }]); return; }
  if (!G.S.docs.includes('selecao_valfendra')) { G.say([{ who: 'Guarda', text: 'Onde está sua ordem de seleção?' }]); return; }
  f.c14_fim = true; G.advance(137); G.giveXp(200, 'Os Portões da Capital'); G.addGold(50);
  G.card('OS PORTÕES DA CAPITAL', 'Permissão concedida');
  G.say([{ who: 'Guarda', text: 'Ordem de seleção Fozag. Representante: Zero. Dez anos?' }, { who: 'Guarda', text: 'Registrado. Entre, rapaz. O distrito do Coliseu é adiante.' }]);
};

// ---------- Cenário 15: Valfendra / Distrito do Coliseu ----------
const cidadeVisita = (flag, texto) => function (G) {
  const f = G.S.flags; G.say([{ text: texto }]);
  if (!f[flag]) { f[flag] = true; if (f.vl_m && f.vl_f && f.vl_p && !f.cidade_ok) { f.cidade_ok = true; G.advance(138); G.giveXp(100, 'A Cidade Grande'); G.toast('Você conhece o caminho até o Coliseu.'); } }
};
V.EVENTS.vl_mercado = cidadeVisita('vl_m', 'Barracas de tecido, ferro, fruta, remédio. Mais cheiros do que Zero conseguiu separar em quatro anos de deserto.');
V.EVENTS.vl_fonte = cidadeVisita('vl_f', 'Água corrente, de graça, jorrando de uma pedra. Crianças brincam nela. Zero fica olhando, sem saber se pode chegar perto.');
V.EVENTS.vl_ponte = cidadeVisita('vl_p', 'Uma ponte larga de pedra leva ao Coliseu. Do outro lado, a muralha curva sobe mais alto que a Torre do Campo.');
V.TALK.vl_povo1 = function (G) { G.say([{ who: 'Ivo', text: 'Primeira vez na capital? Dá para ver. Você olha para o teto das casas como quem procura espinho.' }]); };
V.TALK.vl_povo2 = function (G) { G.say([{ who: 'Oram', text: 'Valfendra tem mais gente em uma rua do que o seu deserto tem em um ano. Compre pouco, que tudo aqui custa caro.' }]); };
V.TALK.vl_povo3 = function (G) { G.say([{ who: 'Marga', text: 'A mesa de inscrição fica depois da avenida. Leve a sua ordem. Sem papel, aqui, você não existe.' }]); };
V.TALK.vl_fila = function (G) { G.say([{ who: 'Soldado', text: 'A fila anda devagar. Todo mundo quer entrar no Coliseu e quase ninguém tem os documentos certos.' }]); };
V.TALK.vl_escriba = function (G) {
  const f = G.S.flags;
  if (!f.inscrito) {
    f.inscrito = true; G.advance(139); G.giveXp(60, 'Inscrição');
    G.card('INSCRIÇÃO', 'Zero, clã Fozag');
    G.say([{ who: 'Escriba', text: 'Nome? Zero. Só Zero? Clã Fozag, representante. Dez anos... Está escrito aqui. Sem sobrenome.' }, { who: 'Escriba', text: 'Agora a documentação. Ordem de seleção do clã. Entregue.' }]);
    return;
  }
  if (!f.docs_entregues) {
    if (!G.S.docs.includes('selecao_valfendra')) { G.say([{ who: 'Escriba', text: 'Sem a ordem de seleção Fozag não registro ninguém.' }]); return; }
    f.docs_entregues = true; G.advance(140); G.giveXp(80, 'Documentação Fozag');
    G.say([{ who: 'Escriba', text: 'Selo Fozag. Assinatura do Mestre. Confere. Falta a primeira eliminatória: um pequeno teste com o juiz, ali ao fundo.' }]);
    return;
  }
  G.say([{ who: 'Escriba', text: 'Você está registrado. O juiz aguarda ao fundo.' }]);
};
V.TALK.vl_juiz = function (G) {
  const f = G.S.flags;
  if (f.eliminatoria_ok) { G.say([{ who: 'Juiz', text: 'Está dentro do torneio. Boa sorte.' }]); return; }
  if (!f.docs_entregues) { G.say([{ who: 'Juiz', text: 'Primeiro a inscrição e a documentação. Depois eu avalio.' }]); return; }
  if (G.ents.some((e) => e.id === 'elim_1' && !e.dead)) return;
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  const e = new V.Enemy({ id: 'elim_1', kind: 'soldado_fozag', tx: V.txNaSala(G, px, -8), ty: 10, onKill: 'eliminatoria_baixa', noGold: true }, G); e.go('chase'); G.ents.push(e);
  G.card('PRIMEIRA ELIMINATÓRIA', 'Teste de participação');
  G.say([{ who: 'Juiz', text: 'Um combatente da casa. Derrube-o e está dentro. Sem matar de propósito.' }]);
};
V.EVENTS.eliminatoria_baixa = function (G) {
  const f = G.S.flags; f.eliminatoria_ok = true; G.advance(141); G.giveXp(150, 'Primeira Eliminatória'); G.addGold(30);
  G.say([{ who: 'Juiz', text: 'Confirmado. O representante Fozag está no torneio.' }]);
};
V.TALK.blade_valf = function (G) {
  const f = G.S.flags;
  if (f.blade_valf) { G.say([{ who: 'Blade', text: 'Descanse. Amanhã o Coliseu não vai ligar para quem é irmão de quem.' }]); return; }
  f.blade_valf = true; G.advance(142); G.giveXp(100, 'Blade Fozag');
  G.card('BLADE FOZAG', 'Os irmãos antes do torneio');
  G.say([{ who: 'Blade', text: 'Você chegou. Eu pensei que o Mestre ia te segurar no Campo até você crescer.' }, { who: 'Blade', text: 'Não vou te dizer que vai dar certo. Nós dois sabemos como o clã escolhe quem usa e quem sacrifica.' }, { who: 'Blade', text: 'Mas se um dos dois tem que cair amanhã, não quero que seja você sem ter lutado até o fim.' }, { text: 'Zero não responde. Mas dessa vez ele não desvia o olhar.' }]);
};
const lenda = (flag, who, text) => function (G) {
  const f = G.S.flags; G.say([{ who, text }]);
  if (f.blade_valf && !f[flag]) { f[flag] = true; if (f.lenda1 && f.lenda2 && !f.lenda_ok) { f.lenda_ok = true; G.advance(143); G.giveXp(80, 'O Nome Kael'); G.toast('Kael já é uma lenda antes de lutar.'); } }
};
V.TALK.vl_lenda1 = lenda('lenda1', 'Oram', 'Kael Koani? Dizem que ele não pisca. Que quando entra na arena, o silêncio chega antes dele.');
V.TALK.vl_lenda2 = lenda('lenda2', 'Ivo', 'Já fazem canções sobre o garoto. Não terminou nem uma luta aqui e já é lenda. Nenhum Fozag derrotou um Koani em dez anos.');
V.EVENTS.kael_aparece = function (G) {
  const f = G.S.flags; if (f.kael_visto) return; f.kael_visto = true; G.advance(144); G.giveXp(100, 'É Ele');
  G.card('É ELE', 'Kael Koani');
  G.say([{ text: 'No fim do terraço, um garoto de capa escura olha para a arena lá embaixo. Parado. Sem armas à vista. Uma fumaça roxa quase invisível parece escorrer dos ombros dele.' }, { text: 'Ninguém ao redor chega perto. Ele ainda não olhou para Zero.' }]);
};
V.TALK.kael_obs = function (G) {
  const f = G.S.flags;
  if (!f.kael_visto) return;
  if (f.kael_silencio) { G.say([{ text: 'Kael continua olhando a arena. Zero continua olhando Kael. Nenhum dos dois diz nada.' }]); return; }
  f.kael_silencio = true; G.advance(145); G.giveXp(120, 'Nenhuma Palavra');
  G.card('NENHUMA PALAVRA', 'Dois olhares');
  G.say([{ text: 'Kael vira a cabeça. Os olhos dele encontram os de Zero e ficam ali por um tempo longo demais.' }, { text: 'Nenhum dos dois fala. Nenhum dos dois sorri. Kael volta a olhar a arena como quem acabou de ler uma frase e entendeu o resto do livro.' }]);
};
V.TALK.vl_arauto = function (G) {
  const f = G.S.flags;
  if (f.c15_fim) { G.say([{ who: 'Arauto', text: 'Os portões abrem ao amanhecer.' }]); return; }
  if (!f.noite_ok) { G.say([{ who: 'Arauto', text: 'Ainda não. Descanse, arrume a bolsa e salve o jogo na fogueira. Volte depois.' }]); return; }
  f.c15_fim = true; G.advance(147); G.giveXp(200, 'Chamado Para a Arena');
  G.card('CHAMADO PARA A ARENA', 'O torneio começa');
  G.say([{ who: 'Arauto', text: 'Representante Fozag. Zero. O Coliseu de Valfendra o chama. Os portões abrem ao amanhecer.' }, { text: 'Zero olha a própria mão. Dez anos. Quatro de deserto. Agora, uma arena.' }]);
};

// ---------- Cenário 16: Coliseu Boamek ----------
V.EVENTS.abertura_portoes = function (G) {
  const f = G.S.flags; if (f.abertura_ok) return; f.abertura_ok = true; G.advance(148); f.origami_sombra = true; G.S.energia = 100;
  if (!G.S.inv.some((i) => i.id === 'adaga_garra')) G.giveItem('adaga_garra', true, true);   // a do chão do Clã já pode estar na bolsa
  { const ad = G.S.inv.find((i) => i.id === 'adaga_garra'); if (ad && G.S.equip !== ad.uid && G.S.equip2 == null) G.S.equip2 = ad.uid; }   // a adaga vai para a segunda arma (não ocupa a bolsa: a lâmina emprestada não a derruba)
  if (!G.S.inv.some((i) => V.WEAPONS[i.id] && V.WEAPONS[i.id].kind === 'sword' && G.canEquip(i.id))) { G.giveItem('katana_rubi', true, true); const k = G.S.inv.find((i) => i.id === 'katana_rubi'); if (k && !G.S.equip) G.S.equip = k.uid; }   // o clã empresta uma lâmina se a de Zero quebrou
  G.card('ABERTURA DOS PORTÕES', 'Torneio de Valfendra');
  G.say([{ text: 'Os portões se abrem. A arena inteira ruge. Zero nunca ouviu tanta gente no mesmo lugar.' }, { text: 'Uma fumaça escura, que ele sempre sentiu e nunca nomeou, responde ao barulho. Pressione U: ela o leva alguns passos à frente, rápido demais para ser acertado.' }, { who: 'Arauto', text: 'Representante Fozag, Zero. Aqui está uma adaga emprestada pelo clã. A arena tem suas regras. Boa sorte.' }]);
};
V.TALK.col_comp1 = function (G) { G.say([{ who: 'Soldado', text: 'Seis rodadas, uma por vez. O Coliseu não deixa ninguém voltar para casa curado.' }]); };
V.TALK.col_comp2 = function (G) { G.say([{ who: 'Marga', text: 'Eu vim torcer. Quem sobe lá em cima não é de brincadeira. Até as crianças.' }]); };

const COL = [   // ordem das lutas do torneio
  { kind: 'elysia_onsep', titulo: 'PRIMEIRO COMBATE', sub: 'Elysia Onsep, magia de runas' },
  { kind: 'liam_vanires', titulo: 'SEGUNDO COMBATE', sub: 'Liam Vanires, o cavaleiro' },
  { kind: 'gareth_aron', titulo: 'TERCEIRO COMBATE', sub: 'Gareth Aron, o machado de raio' },
  { kind: 'isis_boamek', titulo: 'QUARTA LUTA', sub: 'Isis Boamek, ilusões e veneno' },
  { kind: 'draven_boamek', titulo: 'SEMIFINAL', sub: 'Draven Boamek, a sombra' },
];
V.colSpawn = function (G, kind, ev, id, side) {
  const px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
  const tx = Math.min(G.room.w - 5, px + (side || 16));
  const e = new V.Enemy({ id, kind, tx, ty: 10, onKill: ev, noGold: true }, G); e.go('chase'); G.ents.push(e);
  G.arenaFoe = e; G.arenaFight = true; G.arenaFrenzyUsed = false; G.exaust = 0;
  return e;
};
V.colLamina = function (G) {   // a luta da Isis exige espada e adaga: o clã empresta se alguma quebrou
  const tem = (k) => G.S.inv.some((i) => V.WEAPONS[i.id] && V.WEAPONS[i.id].kind === k && G.canEquip(i.id));
  if (!tem('sword')) { const q = G.S.inv.find((i) => i.id === 'katana_rubi_quebrada'); if (q) G.removeItem(q.uid); G.giveItem('katana_rubi', true, true); G.toast(q ? 'O clã troca a lâmina partida por uma Katana Rubi.' : 'O clã empresta uma Katana Rubi.'); }
  if (!tem('dagger')) { G.giveItem('adaga_garra', true, true); G.toast('O clã empresta uma adaga.'); }
};
V.colInicio = function (G, n) {
  const c = COL[n], f = G.S.flags;
  G.card(c.titulo, c.sub);
  V.colSpawn(G, c.kind, 'col_baixa', 'colf_' + n);
};
V.TALK.col_juiz = function (G) {
  const f = G.S.flags; f.luta_n = f.luta_n || 0; const n = f.luta_n;
  if (G.arenaFight && G.ents.some((e) => /^colf_/.test(e.id || '') && !e.dead)) return;
  if (n >= 5) { G.say([{ who: 'Juiz', text: 'A semifinal acabou. A final é na outra arena. Vá.' }]); return; }
  if (n === 0) G.say([{ who: 'Juiz', text: 'Primeira rodada. Sem armas de longe, sem trapaça. Quem cair, perde. Pronto?' }], () => V.colInicio(G, 0));
  else if (n === 1) G.say([{ who: 'Juiz', text: 'Segunda rodada. O adversário é o filho do rei. Não se intimide.' }], () => V.colInicio(G, 1));
  else if (n === 2) G.say([{ who: 'Juiz', text: 'Terceira rodada. O martelo do ferreiro tem um filho que prefere o machado.' }], () => V.colInicio(G, 2));
  else if (n === 3) G.say([{ who: 'Juiz', text: 'Quarta luta. Ela esconde a verdade: katana, adaga, mãos vazias. A ilusão só cede à arma certa a cada fase.' }], () => V.colInicio(G, 3));
  else if (n === 4) G.say([{ who: 'Juiz', text: 'Semifinal. Um mercenário mais velho. Longa luta. Aguente.' }], () => V.colInicio(G, 4));
};
V.EVENTS.col_baixa = function (G, e) {
  const f = G.S.flags; f.luta_n = (f.luta_n || 0) + 1; const n = f.luta_n; G.arenaFight = false; G.arenaFoe = null; G.frenzy = 0;
  const cura = (frac) => { G.S.hp = Math.min(G.S.maxHp, G.S.hp + Math.round(G.S.maxHp * frac)); G.S.energia = 100; G.toast('Os médicos do Coliseu cuidam de você.'); };
  if (n === 1) { G.advance(149); cura(0.3); G.say([{ who: 'Juiz', text: 'Elysia está fora. Respire. A próxima já vem.' }]); }
  else if (n === 2) { G.advance(150); cura(0.3); G.say([{ who: 'Juiz', text: 'Liam Vanires caiu diante de um garoto do deserto. O público não sabe o que pensar.' }]); }
  else if (n === 3) {
    G.advance(151);
    G.say([{ who: 'Juiz', text: 'Gareth Aron está fora. Sem pausa: a próxima já está na arena. Sem tempo para curar.' }], () => { G.advance(152); V.colLamina(G); V.colInicio(G, 3); });
  } else if (n === 4) {
    G.advance(153);
    G.say([{ text: 'Silêncio nas arquibancadas, e depois um murmúrio. Ninguém esperava que o menino ainda estivesse de pé.' }, { who: 'Povo', text: 'É uma criança! Um Fozag! Quem é ele?' }, { who: 'Povo', text: 'O Prodígio Fozag!' }], () => { G.advance(154); G.giveXp(200, 'O Prodígio Fozag'); });
  } else if (n === 5) {
    G.advance(155); f.semi_ok = true; G.giveXp(250, 'Semifinal');
    G.say([{ text: 'Na outra arena, a multidão se levanta de uma vez. Kael Koani venceu a própria semifinal sem sofrer um único arranhão.' }, { text: 'O garoto de capa escura não comemora. Apenas guarda a katana longa e olha para a arquibancada, como se soubesse quem estava no outro lado.' }], () => { G.advance(156); G.toast('A final espera: Zero contra Kael.'); });
  }
};
V.TALK.col_arauto = function (G) {
  const f = G.S.flags;
  if (!f.prep_ok) { G.say([{ who: 'Arauto', text: 'A final começa quando você estiver pronto. Descanse na fogueira, coma, arrume a bolsa e salve. Depois fale comigo.' }]); return; }
  if (f.final_aberta) { G.say([{ who: 'Arauto', text: 'A arena da final é adiante.' }]); return; }
  f.final_aberta = true;
  G.say([{ who: 'Arauto', text: 'Zero Fozag contra Kael Koani. Os dois menores do torneio. Os dois que ninguém esperava ver aqui.' }, { who: 'Arauto', text: 'A arena é adiante.' }]);
};
V.TALK.col_juiz_final = function (G) {
  const f = G.S.flags;
  if (f.kael_derrotado) { G.say([{ who: 'Juiz', text: 'Acabou.' }]); return; }
  if (G.ents.some((e) => e.id === 'colf_final' && !e.dead)) return;
  G.say([{ who: 'Juiz', text: 'A final. Zero, do clã Fozag. Kael, do clã Koani. Ao meu sinal.' }, { text: 'Kael entra pelo lado oposto. Ele não olha para a multidão. Olha para Zero, como na noite do terraço.' }], () => {
    G.card('A FINAL', 'Zero contra Kael Koani'); V.colSpawn(G, 'kael_koani', 'kael_baixa', 'colf_final', 20);
  });
};
V.EVENTS.kael_fase = function (G, e) {
  e.spMul = 0.55; e.auraT = 1.5; G.shake(0.5); G.toast('Kael ergue a aura.');
  G.say([{ text: 'A fumaça roxa em torno de Kael engrossa até esconder os pés dele. A arena inteira fica em silêncio.' }]);
};
V.EVENTS.kael_baixa = function (G, e) {
  const f = G.S.flags; f.kael_derrotado = true; G.arenaFight = false; G.arenaFoe = null; G.frenzy = 0; G.advance(158); G.giveXp(600, 'Zero vs Kael');
  if (V.classes) V.classes.daTitulo(G, 'sicario');   // título Sicário (src/classes.js): gravado já na vitória, antes de qualquer cena
  G.say([{ text: 'Kael cai de joelhos. A katana longa escorre da mão dele e bate na areia.' }, { text: '...' }, { text: 'Ninguém comemora. Ninguém grita. Por alguns segundos, dez mil pessoas esquecem de respirar.' }], () => {
    G.advance(159); f.silencio_ok = true;
    // cerimônia da etapa 159: apresentação especial do título Sicário (src/classes.js); sem o módulo, o cartão de antes
    const juiz = () => G.say([{ who: 'Juiz', text: 'Vencedor do Torneio de Valfendra: Zero, do clã Fozag.' }, { text: 'Naquela noite, a Ordem dos Sicários recebe um novo capitão. Zero, aos dez anos, torna-se Capitão de Caça. Kael Koani permanece Capitão de Espionagem.' }], () => {
      G.advance(160); f.sicario_ok = true;
      G.say([{ text: 'Zero olha as mãos. Quatro anos de deserto. Uma arena. Nada daquilo parece uma vitória. Parece só o começo.' }], () => { f.c16_fim = true; f.fim_campanha = true; G.advance(161); G.scene = 'credits'; G.credT = 0; });
    });
    if (V.classes && V.classes.cerimoniaSicario) V.classes.cerimoniaSicario(G, juiz);
    else { G.card('O SICÁRIO MAIS NOVO DE VANIRES', 'Zero Fozag, Capitão de Caça'); juiz(); }
  });
};

// ---------- Sustos ----------
V.EVENTS.scare_cisterna = function (G, z) { if (!V.scare.run({ id: 'scare_cisterna', creature: 'coisa_agua' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_caverna_b = function (G, z) { if (!V.scare.run({ id: 'scare_caverna_b', creature: 'tecela', spawn: { kind: 'tecela', dx: -8, noGold: true }, text: 'Os fios tremeram. E não foi o vento.' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_lab_c = function (G, z) { if (!V.scare.run({ id: 'scare_lab_c', creature: 'descarnado' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_ruinas_b = function (G, z) { if (!V.scare.run({ id: 'scare_ruinas_b', creature: 'ceifador' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_campo_oculto = function (G, z) { if (!V.scare.run({ id: 'scare_campo_oculto', creature: 'chorador' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_fort_d = function (G, z) { if (!V.scare.run({ id: 'scare_fort_d', creature: 'carniceiro', spawn: { kind: 'carniceiro', dx: -8, noGold: true }, text: 'Alguma coisa arrasta ferro atrás de mim.' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_sub_a = function (G, z) { if (!V.scare.run({ id: 'scare_sub_a', creature: 'gestante' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_sub_c = function (G, z) { if (!V.scare.run({ id: 'scare_sub_c', creature: 'colosso' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_camara_campo = function (G, z) { if (!V.scare.run({ id: 'scare_camara_campo', creature: 'aranha_ossos' }) && z) G.S.flags['ev_' + z.id] = false; };
V.EVENTS.scare_galerias = function (G, z) { if (!V.scare.run({ id: 'scare_galerias', creature: 'chorador', spawn: { kind: 'chorador', dx: -8, noGold: true }, text: 'O choro não era a água. Está aqui.' }) && z) G.S.flags['ev_' + z.id] = false; };

// Texto das placas e do que Zero observa
V.TEXT = {
  tempestade: 'O sino toca. Uma parede de areia vem do horizonte.',
  tempestade_fim: 'A tempestade ficou para trás.',
  sem_espaco: 'Sem espaço na bolsa.',
  nivel: (n) => 'Requer nível ' + n,
};

// 18/11/2026 (jornada): a Autorização do General cai do Comandante só no quadro da morte dele. Quem saía do Corredor
// do Comando sem pegá-la perdia a ordem para sempre (o Comandante não volta) e ficava preso na etapa 110 diante do
// selo do subsolo. Ao voltar ao corredor, a ordem está no chão onde ele caiu.
V.estado && V.estado.on && V.estado.on('entrou', (G, d) => {
  const f = G.S.flags;
  if (d.id !== 'fort_c' || !f.comandante_morto || f.leu_ordem_ludo || (G.S.picked && G.S.picked.ordem_ludo)) return;
  if (G.ents.some((e) => e.id === 'ordem_ludo')) return;
  G.ents.push(V.makeEntity({ type: 'item', id: 'ordem_ludo', item: 'ordem_ludo', doc: true, tx: 58, ty: 10, step: 108, label: 'Autorização do General' }, G));
});
