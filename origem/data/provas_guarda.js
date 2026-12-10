window.V = window.V || {};
// Provas de classe com a Guarda Fozag (Operação 03; docs/AUDITORIA_CLASSES.md). Núcleo em src/classes.js.
//
// O NPC oficial é o mesmo Oficial Fozag (npc 'oficial') que o roteiro já usa como a voz da Guarda que dá as
// ordens a Zero: no Quartel da Aldeia (etapa 30), no Desfiladeiro (94), na Fortaleza e na Praça dos Duelos
// (125–127). Não existe no cânone um "instrutor de classes"; a função é dada a ele (DECISÃO registrada).
//
// Três provas, cada uma com desafio próprio, coerente com o que Zero sabe fazer na idade:
//   Ingresso (Aprendiz, 6 anos, Cap. I)   Quartel da Aldeia   luta básica: derrubar duas feras sem cair
//   Gatuno (8 anos, Cap. III, nível 10)  Campo de Descarte   furtividade: pegar dois selos sem ser visto
//   Mercenário (10 anos, Cap. V, nív. 20) Praça dos Duelos   contrato: dois veteranos em tempo, com técnica
// Travas do roteiro (trava_guarda): a ordem do Quartel (Cap. I), a escada do Campo para o Desfiladeiro
// (fim do Cap. III) e a saída da Praça para o Sem Descanso (Cap. V). Antes de cada trava há caça: a Torre de
// Caça da Equipe E (Capitão da Guarda; as falas a apontam) e, como reserva local que não depende dela, o
// Oficial solta feras do nível de Zero (Caçada da Guarda, repetível); os monstros do mundo voltam com o tempo.
(function (V) {
  'use strict';
  const T = 48;

  // ---------- dados das provas ----------
  V.PROVAS_GUARDA = {
    aprendiz: {
      missao: 'PG1', sala: 'quartel', npc: 'oficial1', titulo: 'Prova de Ingresso',
      req: { se: { passoMin: 21 }, texto: 'Chegar à Aldeia dos Exilados.' },
      apresenta: [
        'Todo exilado que come na aldeia passa pelo Livro da Guarda. Nome, idade, o que sabe fazer.',
        'Aprendiz é quem ainda está vivo para aprender. Não é título. É prazo.',
        'Prova de Ingresso: duas feras soltas no pátio. Derrube as duas sem cair. Caiu, a Guarda não registra.',
      ],
      falha: 'Chega. Para a Guarda, isso é cair. Quando tiver fôlego, fale comigo e a prova recomeça.',
      promocao: ['De pé. Registrado no Livro da Guarda: Sujeito 0, seis anos, Aprendiz.', 'Agora uma ordem pode ser dada a você.'],
      inimigos: [['rastejador', -6], ['rastejador', -12]], hpMul: 0.8, falhaHp: 0.2,
    },
    gatuno: {
      missao: 'PG2', sala: 'campo', npc: 'pg_oficial_campo', titulo: 'Prova da Sombra',
      req: { se: { flag: 'simbolo_pego' }, texto: 'Voltar das Ruínas do Sul com o símbolo que faltava.' },
      apresenta: [
        'Dois anos olhando você deste campo, Sujeito. Os vigias anotaram cada passo.',
        'Gatuno é quem entra, pega e sai sem que ninguém saiba que esteve lá. A Guarda usa gatunos onde soldado faz barulho.',
        'Prova da Sombra: dois selos da Guarda ali adiante, um no chão e outro na sombra. Um vigia de ronda. Pegue os dois e volte sem ser visto.',
        'Se ele te vir, a prova recomeça. Na sombra, parado, ninguém te vê. Espere ele dar as costas.',
      ],
      falha: 'Visto. Um gatuno visto é um gatuno morto. Volte aqui e recomece.',
      promocao: ['Dois selos e nenhum alarme. Registrado: Sujeito 0, oito anos, Gatuno.', 'Tome. Gatuno não mostra a cara.'],
      cena: 'O Oficial joga uma máscara de pano escuro. Zero a amarra sob o cachecol vermelho de Rayden.',
      vigia: { de: 66, ate: 72, tx: 70, alcance: 200 }, selos: [['pg2_selo1', 61.5, 'Selo da Guarda (no chão)'], ['pg2_selo2', 64.5, 'Selo da Guarda (na sombra)']], sombra: [64, 2],
      caca: ['fera_deserto', 'dama_aranha', 'rastejador_osso'],
    },
    mercenario: {
      missao: 'PG3', sala: 'prov_d', npc: 'instrutor_prov', titulo: 'Prova do Contrato',
      req: { se: { flag: 'maos_ok' }, texto: 'Passar nos duelos da Lâmina e de Mãos Vazias.' },
      apresenta: [
        'Lâmina e Mãos Vazias: aprovado. Mas o clã não manda Gatuno a Valfendra. Manda Mercenário.',
        'Mercenário cumpre contrato: o alvo cai, no tempo dado, com tudo o que ele sabe usar.',
        'Prova do Contrato: dois veteranos da Guarda ao mesmo tempo, em dois minutos e meio. Use ao menos uma técnica. Caiu ou acabou o tempo, o contrato se desfaz.',
      ],
      falha: 'Contrato desfeito. Respire, coma, e fale comigo de novo.',
      promocao: ['Contrato cumprido. Registrado: Zero, dez anos, Mercenário do clã Fozag.', 'O Sem Descanso é seu. Depois dele, Valfendra.'],
      cena: 'Cabelo branco solto ao vento, a máscara negra, o cachecol vermelho. O menino do Campo de Descarte já não parece um menino.',
      inimigos: [['escudeiro_fozag', 8], ['lamina_fozag', 12]], hpMul: 3, tempo: 150, falhaHp: 0.15,
      caca: ['bruto_fozag', 'aranha_braco', 'fera_deserto', 'criatura_voadora'],
    },
  };
  const PG = V.PROVAS_GUARDA;
  V.PROVAS_GUARDA_TRAVAS = {
    quartel: { classe: 'aprendiz', msg: 'Sem a Prova de Ingresso, a Guarda não dá ordem a ninguém. Fale com o Oficial.' },
    campo_oculto: { classe: 'gatuno', msg: 'A escada sobe para o território Fozag. A Guarda barra quem não é Gatuno: Prova da Sombra com o Oficial, no Campo (nível 10).' },
    prov_d: { classe: 'mercenario', msg: 'O Sem Descanso é só para Mercenário. Prova do Contrato com o Oficial (nível 20). Para caçar, fale com ele.' },
  };

  // ---------- missões (sistema de src/missoes.js; obrigatórias: aparecem no canto da tela) ----------
  V.MISSOES = V.MISSOES || {};
  const ap = (c) => ({ id: 'apresentar', tipo: 'entregar', alvo: 'pg_ap_' + c, texto: 'Apresentar-se ao Oficial da Guarda' });
  Object.assign(V.MISSOES, {
    PG1: { id: 'PG1', titulo: 'Prova de Ingresso (Guarda Fozag)', obrig: true, entre: [21, 31], prova: 'aprendiz',
      desc: 'O Oficial do Quartel da Aldeia registra os exilados no Livro da Guarda. Derrubar as duas feras do pátio sem cair e se apresentar. Sem o ingresso, nenhuma ordem é dada a Zero.',
      objetivos: [{ id: 'derrubar', tipo: 'matou', alvo: /^pg1_/, n: 2, texto: 'Derrubar as duas feras de treino sem cair' }, ap('aprendiz')], recompensa: [] },
    PG2: { id: 'PG2', titulo: 'Prova da Sombra (Gatuno)', obrig: true, entre: [71, 91], prova: 'gatuno',
      desc: 'O Oficial da Guarda espera no Campo de Descarte. Gatuno: nível 10 e Capítulo III. Pegar os dois selos sem ser visto pelo vigia e voltar. A escada para o Desfiladeiro fica barrada até a promoção.',
      objetivos: [{ id: 'nivel', tipo: 'nivel', texto: 'Chegar ao nível 10 (caçar na Torre de Caça ou com o Oficial)', se: { nivelMin: 10 } },
        { id: 'selo1', tipo: 'examinar', alvo: 'pg2_selo1', texto: 'Pegar o selo do chão sem ser visto' },
        { id: 'selo2', tipo: 'examinar', alvo: 'pg2_selo2', texto: 'Pegar o selo da sombra sem ser visto' }, ap('gatuno')], recompensa: [] },
    PG3: { id: 'PG3', titulo: 'Prova do Contrato (Mercenário)', obrig: true, entre: [121, 128], prova: 'mercenario',
      desc: 'Na Praça dos Duelos, depois da Lâmina e de Mãos Vazias. Mercenário: nível 20 e Capítulo V. Dois veteranos da Guarda ao mesmo tempo, em 2 min 30 s, usando ao menos uma técnica. O Sem Descanso fica barrado até a promoção.',
      objetivos: [{ id: 'nivel', tipo: 'nivel', texto: 'Chegar ao nível 20 (caçar na Torre de Caça ou com o Oficial)', se: { nivelMin: 20 } },
        { id: 'tecnica', tipo: 'tecnica', texto: 'Usar uma técnica durante o contrato' },
        { id: 'veteranos', tipo: 'matou', alvo: /^pg3_/, n: 2, texto: 'Derrubar os dois veteranos no tempo' }, ap('mercenario')], recompensa: [] },
  });

  // ---------- o Oficial e as travas nas salas ----------
  const R = V.ROOMS || {};
  const poe = (sala, ent) => { const r = R[sala]; if (r && !r.entities.some((e) => e.id === ent.id)) r.entities.push(ent); };
  // Campo de Descarte: o Oficial desce quando Zero volta das Ruínas (etapa 89) e fica até a promoção
  poe('campo', { type: 'conversa', id: 'pg_oficial_campo', npc: 'oficial', talk: 'pg_oficial_campo', tx: 53, ty: 10, face: 1,
    se: [{ passoMin: 89, semFlag: 'c09_fim' }, { passoMin: 89, semFlag: 'promo_gatuno' }] });
  poe('quartel', { type: 'trava_guarda', id: 'pg_trava_quartel', tx: 32.2, w: 1.8, classe: 'aprendiz', se: { semFlag: 'promo_aprendiz' } });
  poe('campo_oculto', { type: 'trava_guarda', id: 'pg_trava_oculto', tx: 26, w: 1, classe: 'gatuno', se: { semFlag: 'promo_gatuno' } });
  poe('prov_d', { type: 'trava_guarda', id: 'pg_trava_prov', tx: 86, w: 1, classe: 'mercenario', se: { semFlag: 'promo_mercenario' } });
  // a saída da Praça para o Sem Descanso passa a exigir a promoção (que por sua vez exige os dois duelos)
  if (R.prov_d) for (const e of R.prov_d.entities) if (e.type === 'exit' && e.to === 'prov_e' && e.requires === 'maos_ok') e.requires = 'promo_mercenario';
  poe('prov_d', { type: 'sign', tx: 20, ty: 10, text: 'Livro da Guarda: depois dos duelos, a Prova do Contrato. O Sem Descanso só para Mercenário (nível 20).' });
})(window.V);

// ---------- lógica das provas ----------
(function (V) {
  'use strict';
  const T = 48, PG = V.PROVAS_GUARDA;
  const PV = (V.provas = {});
  const CLS = () => V.classes, MS = () => V.missoes;
  PV.estado = null;            // prova em andamento (não vai para o salvamento: sair da sala ou recarregar a desfaz)
  const fala = (txts) => [].concat(txts).map((t) => ({ who: 'Oficial', text: t }));
  const pxTile = (G) => Math.floor((G.player.x + G.player.w / 2) / T);
  const missao = (c) => PG[c].missao;
  const mst = (G, c) => MS().estado(G.S, missao(c));
  const prog = (G, c, o) => { const m = G.S.missoes && G.S.missoes[missao(c)]; return (m && m.prog[o]) || 0; };
  const objsFeitos = (G, c, menos) => { const d = V.MISSOES[missao(c)]; return d.objetivos.every((o) => o.id === menos || prog(G, c, o.id) >= (o.n || 1)); };
  const inicia = (G, c) => { if (mst(G, c) === 'nova') MS().inicia(G, missao(c)); return mst(G, c) === 'ativa'; };

  // inimigos da prova e da caçada: não entram no registro de mortes nem reaparecem (evento ao morrer limpa o
  // registro). Não usam a marca 'emboscada': o diretor de tensão desfaz emboscadas velhas (src/director.js).
  V.EVENTS.pg_morte = function (G, e) { if (e && e.id) delete G.S.killed[e.id]; };
  PV.solta = function (G, kind, dx, id, op) {
    op = op || {}; const d = V.ENEMIES[kind]; if (!d) return null;
    const e = new V.Enemy({ id, kind, tx: V.txNaSala(G, pxTile(G), dx), ty: 10, noGold: true, drops: [], onKill: 'pg_morte' }, G);
    e._pg = true;
    if (op.nivel) e.level = op.nivel;
    if (op.hpMul) { e.hp = e.maxHp = Math.max(1, Math.round(d.hp * op.hpMul)); }
    e.go('chase'); e.lastSeenX = G.player.x; G.ents.push(e); return e;
  };
  PV.limpa = function (G) { for (const e of G.ents) if (e._pg && e.type === 'enemy') { e.removed = true; } for (const e of G.ents) if (e._pgObj) e.removed = true; };
  PV.vivos = (G, re) => G.ents.filter((e) => e.type === 'enemy' && e._pg && re.test(e.id || '') && !e.dead && !e.removed).length;

  // ---------- conversa com o Oficial (as três provas passam por aqui) ----------
  PV.fala = function (G, c, orig) {
    const S = G.S, p = PG[c], C = CLS(), d = V.CLASSES[c];
    if (C.promovido(S, c)) { if (orig) return orig(); G.say(fala('Registrado no Livro da Guarda: ' + d.nome + '. Vá.')); return; }
    const r = C.requisitos(G, c);
    if (PV.estado && PV.estado.c === c) {               // prova em andamento
      if (objsFeitos(G, c, 'apresentar')) return PV.aprova(G, c);
      G.say(fala(c === 'gatuno' ? 'Os dois selos. Sem ser visto. Ainda falta.' : c === 'mercenario' ? 'O contrato corre. Os dois veteranos.' : 'As duas feras. De pé.'));
      return;
    }
    // recusa: diz o que falta (classe anterior, capítulo, história, nível)
    const soNivel = r.falta.length === 1 && /^Nível/.test(r.falta[0]);
    if (!r.ok) {
      const pula = r.falta.some((t) => /^Primeiro/.test(t)) || r.falta.some((t) => /^Idade/.test(t));
      if (!pula && (r.falta.length && !r.falta.some((t) => /^Zero já/.test(t)))) inicia(G, c);   // a missão aparece no canto: o jogador sabe o que fazer
      const linhas = [p.titulo + ' (' + d.nome + ', ' + d.idade + '). Ainda não. Falta:'].concat(r.falta);
      if (soNivel && p.caca) {
        linhas.push(PV.dicaTorre(G, d.nivel));
        linhas.push('Ou cace aqui: a Guarda solta feras do seu tamanho. Derrube-as e fale comigo de novo para outra leva.');
        G.say(fala(linhas), () => PV.cacada(G, c));
        return;
      }
      G.say(fala(linhas)); return;
    }
    // apresentação da classe e começo do desafio
    inicia(G, c);
    if (objsFeitos(G, c, 'apresentar')) return PV.aprova(G, c);
    G.say(fala(p.apresenta), () => PV.arma(G, c));
  };

  // começa o desafio (inimigos, vigia, selos, relógio)
  PV.arma = function (G, c) {
    const p = PG[c], S = G.S, m = S.missoes[missao(c)];
    PV.limpa(G);
    for (const o of V.MISSOES[missao(c)].objetivos) if (o.id !== 'nivel' && o.id !== 'apresentar' && m) m.prog[o.id] = 0;   // recomeça do zero
    PV.estado = { c, t: 0, sala: G.room.id };
    if (c === 'gatuno') {
      G.detec = 0;
      const v = V.makeEntity({ type: 'vigia', id: 'pg2_vigia', npc: 'soldado', nome: 'Vigia da Guarda', tx: p.vigia.tx, ty: 10, de: p.vigia.de, ate: p.vigia.ate, face: 1, alcance: p.vigia.alcance, pego: { evento: 'pg_visto' } }, G);
      const sb = V.makeEntity({ type: 'sombra', tx: p.sombra[0], ty: 7, w: p.sombra[1], h: 3 }, G);
      v._pgObj = true; sb._pgObj = true; G.ents.push(sb, v);
      for (const [id, tx, label] of p.selos) {
        const s = V.makeEntity({ type: 'ponto', id, tx, ty: 10, label: 'Pegar: ' + label, linhas: ['Um selo de cera com a marca da Guarda. Zero o guarda na faixa do cachecol.'], uma: false }, G);
        s._pgObj = true; s.prompt = function (G2) { return prog(G2, 'gatuno', this.id === 'pg2_selo1' ? 'selo1' : 'selo2') >= 1 ? null : this.label; };
        G.ents.push(s);
      }
      G.toast('Prova da Sombra: os dois selos, sem ser visto.');
    } else {
      p.inimigos.forEach(([kind, dx], i) => PV.solta(G, kind, dx, (c === 'aprendiz' ? 'pg1_' : 'pg3_') + i, { hpMul: p.hpMul }));
      if (p.tempo) PV.estado.limite = p.tempo;
      G.card(p.titulo.toUpperCase(), c === 'aprendiz' ? 'Derrube as duas feras sem cair' : 'Dois veteranos · ' + p.tempo + ' s · use uma técnica');
    }
    const j = V.makeEntity({ type: 'pg_juiz', c }, G); if (j) G.ents.push(j);
  };
  PV.falha = function (G, motivo) {
    const st = PV.estado; if (!st) return; const p = PG[st.c];
    PV.estado = null; PV.limpa(G);
    const m = G.S.missoes[missao(st.c)];
    if (m) for (const o of V.MISSOES[missao(st.c)].objetivos) if (o.id !== 'nivel' && o.id !== 'apresentar') m.prog[o.id] = 0;
    G.toast((motivo ? motivo + ' ' : '') + p.titulo + ': recomeça com o Oficial.');
    G.say(fala(p.falha));
  };
  V.EVENTS.pg_visto = function (G) { if (PV.estado && PV.estado.c === 'gatuno') PV.falha(G, 'Visto pelo vigia.'); };

  // aprovação: apresentação da promoção e troca de classe
  PV.aprova = function (G, c) {
    const p = PG[c];
    PV.estado = null; PV.limpa(G);
    MS().avanca(G, missao(c), 'apresentar', 1);
    if (mst(G, c) !== 'feita') MS().conclui(G, missao(c));
    CLS().promove(G, c, { quem: 'Oficial', zeroFala: null });
    if (p.cena && G.cena) G.cena.beats.splice(G.cena.beats.length - 1, 0, { d: 3.2, camX: () => G.player.x + G.player.w / 2, txt: p.cena });
  };

  // Torre de Caça (Equipe E, src/torre.js): o lugar oficial para caçar até os níveis 10 e 20, com o Capitão
  // da Guarda. Se a Torre expuser V.torre.dica(G, nivelAlvo), a fala dela vale; senão, o texto padrão.
  PV.dicaTorre = function (G, nivel) {
    const T2 = V.torre; if (T2 && typeof T2.dica === 'function') { const t = T2.dica(G, nivel); if (t) return t; }
    return 'Procure o Capitão da Guarda na Torre de Caça: ele leva você às áreas de caça do seu nível.';
  };
  // ---------- Caçada da Guarda (repetível, reserva local à Torre): feras do nível de Zero, XP inteira, sem ouro nem saque ----------
  PV.cacada = function (G, c) {
    const p = PG[c]; if (!p.caca || G.ents.some((e) => e._pgCaca && !e.dead && !e.removed)) { G.toast('As feras da caçada ainda estão de pé.'); return; }
    const S = G.S, n = 3;
    for (let i = 0; i < n; i++) {
      const kind = p.caca[(PV._k = ((PV._k || 0) + 1)) % p.caca.length], d = V.ENEMIES[kind]; if (!d) continue;
      const e = PV.solta(G, kind, (i % 2 ? -1 : 1) * (7 + 3 * i), 'pgc_' + i, { nivel: S.level, hpMul: 1 + 0.06 * Math.max(0, S.level - d.level) });
      if (e) e._pgCaca = true;
    }
    G.card('CAÇADA DA GUARDA', 'Feras do seu tamanho. Fale com o Oficial para outra leva.');
  };

  // ---------- entidades: juiz invisível (relógio e falhas) e trava do roteiro ----------
  PV.registraTipos = function () {
    const K = V.KINDS; if (!K || K.pg_juiz) return;
    K.pg_juiz = {
      make(d) { return { c: d.c, st: PV.estado, x: 0, y: 0, w: 0, h: 0 }; },
      update(dt, G) {
        const st = PV.estado; if (!st || st !== this.st || st.sala !== G.room.id) { this.removed = true; return; }   // um juiz por prova armada
        if (G.frozen() || G.cena) return;
        st.t += dt; const p = PG[st.c], S = G.S;
        if (p.falhaHp && S.hp < S.maxHp * p.falhaHp) { PV.falha(G, 'Zero caiu.'); return; }
        if (st.limite && st.t > st.limite) { PV.falha(G, 'O tempo acabou.'); return; }
        if (st.c !== 'gatuno' && objsFeitos(G, st.c, 'apresentar') && !st.avisou) { st.avisou = true; G.toast('Prova cumprida. Apresente-se ao Oficial.'); }
      },
      draw(ctx, cam, G) {
        const st = PV.estado; if (!st || !st.limite || G.cena) return;
        const r = Math.max(0, Math.ceil(st.limite - st.t)), txt = 'CONTRATO ' + Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(V.W / 2 - 80, 62, 160, 24);
        ctx.fillStyle = r < 30 ? '#e0584a' : '#f0d9a0'; ctx.fillText(txt, V.W / 2, 80); ctx.restore();
      },
    };
    // trava: barra a passagem até a promoção, empurra de volta e diz claramente o que falta
    K.trava_guarda = {
      make(d) { return { id: d.id, classe: d.classe, x: d.tx * T, y: 0, w: (d.w || 1) * T, h: 12 * T, avisoT: 0 }; },
      update(dt, G) {
        this.avisoT = Math.max(0, this.avisoT - dt);
        if (G.frozen() || G.player.dead || CLS().promovido(G.S, this.classe)) return;
        const P = G.player; if (!V.overlap(P.rect(), this.rect())) return;
        P.x = this.x - P.w - 2; if (P.vx > 0) P.vx = 0;
        if (this.avisoT <= 0) {
          this.avisoT = 4; const tv = V.PROVAS_GUARDA_TRAVAS[G.room.id], r = CLS().requisitos(G, this.classe);
          const nv = r.falta.some((t) => /^Nível/.test(t));
          G.toast((tv ? tv.msg : 'A Guarda barra a passagem.') + (r.falta.length ? ' Falta: ' + r.falta.join(' ') : '') + (nv ? ' ' + PV.dicaTorre(G, V.CLASSES[this.classe].nivel) : ''));
          if (this.classe !== 'aprendiz' || G.S.step >= 21) inicia(G, this.classe);
        }
      },
      draw() {},
    };
  };

  // ---------- ligações ----------
  PV.instala = function () {
    if (PV._ok) return; PV._ok = true;
    PV.registraTipos();
    const TK = V.TALK, EM = () => V.estado;
    // Cap. I: a ordem do Quartel exige o ingresso
    const ofO = TK.oficial; TK.oficial = function (G, ent) { return PV.fala(G, 'aprendiz', ofO ? () => ofO(G, ent) : null); };
    // Cap. III: o Oficial no Campo de Descarte
    TK.pg_oficial_campo = function (G) {
      if (CLS().promovido(G.S, 'gatuno')) { G.say(fala('Registrado. A escada sob o Campo sobe para o Desfiladeiro. Vá.')); return; }
      PV.fala(G, 'gatuno', null);
    };
    // Cap. V: depois dos dois duelos, o mesmo Oficial da Praça aplica a Prova do Contrato
    const prO = TK.prov_instrutor; TK.prov_instrutor = function (G, ent) {
      const f = G.S.flags;
      if (f.maos_ok && !CLS().promovido(G.S, 'mercenario')) return PV.fala(G, 'mercenario', null);
      if (f.maos_ok && CLS().promovido(G.S, 'mercenario')) { G.say(fala('Mercenário. Passou nos duelos e no contrato. A próxima prova é sem descanso. Vá.')); return; }
      return prO ? prO(G, ent) : undefined;
    };
    // objetivos: técnica durante o contrato; nível ao subir de nível
    EM().on('tecnica', (G) => { if (PV.estado && PV.estado.c === 'mercenario') MS().avanca(G, 'PG3', 'tecnica', 1); });
    const xpO = V.game.giveXp; V.game.giveXp = function () {
      const l0 = V.game.S.level; const r = xpO.apply(this, arguments);
      if (V.game.S.level !== l0) for (const id of ['PG2', 'PG3']) if (MS().estado(V.game.S, id) === 'ativa') MS().confere(V.game, id);
      return r;
    };
    // sair da sala desfaz a prova em andamento (recomeça com o Oficial)
    EM().on('entrou', (G) => { if (PV.estado && PV.estado.sala !== G.room.id) PV.estado = null; });
  };
})(window.V);
