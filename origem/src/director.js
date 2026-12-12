(function (V) {
  'use strict';
  // Diretor de tensão: o deserto não é um cenário parado, é um lugar que caça.
  //
  // Enquanto Zero anda sem ser incomodado, a pressão sobe. Quando passa do limite, o diretor arma
  // uma emboscada: primeiro o AVISO (um som, a areia tremendo, a luz falhando) e, pouco depois, a
  // criatura — saindo do chão, caindo do teto ou emergindo do escuro atrás dele.
  // Nada aparece em cima do jogador, nada aparece sem aviso, e nada acontece durante fala, menu,
  // arena ou tempestade. Quem embosca também desiste: correr é sempre uma saída.
  const T = V.TILE;
  const D = (V.director = {
    calma: 0, cool: 20, aviso: null, medo: 0, cacador: null, ativos: 0, ultima: '', hist: [], pendente: 0,
    ligado: true,
  });

  // criaturas que podem emboscar, por ambiente e por faixa de nível do jogador
  const POOL = {
    deserto: [['inseto_deserto', 1], ['aranha_ossos', 1], ['chorador', 2], ['carniceiro', 3], ['fera_deserto', 5], ['rastejador_osso', 6], ['besta_voadora', 9]],   // a Fera Marcada saiu daqui: agora é chefe gigante de caçada (data/gigantes.js)
    caverna: [['inseto_umido', 1], ['aranha_umida', 3], ['morcego_fungo', 3], ['demonio_umido', 5], ['tecela', 6], ['aracnideo_fungo', 7], ['tecelao_gore', 9], ['aranha_braco', 11]],
    masmorra: [['descarnado', 2], ['rastejador', 3], ['esqueleto_carne', 4], ['mutante_lab', 5], ['ceifador', 6], ['construto_lab', 9], ['casca_roxa', 12]],
    ruinas: [['descarnado', 2], ['chorador', 3], ['ceifador', 5], ['gestante', 6], ['criatura_voadora', 9], ['coletivo', 12]],
    fozag: [['soldado_fozag', 4], ['lamina_fozag', 5], ['escudeiro_fozag', 6], ['bruto_fozag', 9], ['cavaleiro_fozag', 12]],
  };
  // de onde vem a criatura, por tipo de sala
  const MODOS = { chao: 'sai da areia', teto: 'cai do teto', escuro: 'vem do escuro' };

  function ambiente(room) {
    const id = room.id;
    if (/^(caverna_|campo_oculto)/.test(id)) return 'caverna';
    if (/^(galerias|cisterna|sub_|lab_)/.test(id)) return 'masmorra';
    if (/^ruinas_/.test(id)) return 'ruinas';
    if (/^(fort_|desf_b|prov_d)/.test(id)) return 'fozag';
    if (room.theme === 'interior') return 'masmorra';
    return 'deserto';
  }

  // Salas em que o jogo pede silêncio e paciência (passar sem acordar nada, resolver um caminho):
  // uma emboscada ali estragaria o enigma, então o diretor fica fora.
  const SEM_EMBOSCADA = /^(prov_c|lab_c|camara_campo|ruinas_d|sub_b|cofre_sino|ponte|torre|mirante)$/;

  // Sala que o jogo pede em silêncio (enigma, cena, lugar seguro): nada de criatura nova aqui.
  // Vale para o diretor e também para os sustos que soltam bicho.
  D.salaDeSilencio = function (G) { const r = (G || V.game).room; return !!(r && (r.arena || r.semEmboscada || (V.instalacao && V.instalacao(r)) || SEM_EMBOSCADA.test(r.id) || /^(val_|col_|est_|aldeia|acampamento|abrigo|forja|celeiro|quartel)/.test(r.id))); };

  // sala onde o diretor pode agir: fora de arenas, cidades, abrigos e salas de história
  function salaSelvagem(G) {
    const r = G.room;
    if (!r || r.arena || r.semEmboscada || SEM_EMBOSCADA.test(r.id)) return false;
    // casa, castelo, fortaleza, palácio da Ordem, vila ou cidade: nada de monstro surgindo (só porão escuro, esgoto,
    // caverna, ruína, laboratório e áreas de caça). Antes um Guardião das Ruínas podia sair no corredor da Ordem.
    if (V.instalacao && V.instalacao(r)) return false;
    if (/^(val_|col_|est_|aldeia|acampamento|abrigo|forja|celeiro|quartel|posto_leste|observatorio)/.test(r.id)) return false;
    if (G.ents.some((e) => e.kind === 'fogueira' || e.kind === 'cooking' || e.kind === 'conversa')) return false;  // perto de gente ou de fogo, não
    return r.w >= 40;
  }

  function podeAgir(G) {
    const P = G.player;
    return D.ligado && G.scene === 'play' && !G.dialog && !G.menu && !P.dead && !(G.fade && G.fade.dir)
      && !V.scare.def && !G.arenaFight && !(G.room.stormRoom && G.stormActive) && salaSelvagem(G);
  }

  // escolhe a criatura: do ambiente, perto do nível do jogador, sem repetir a anterior
  function escolhe(G) {
    const lista = POOL[ambiente(G.room)] || POOL.deserto, lvl = G.S.level;
    const aptas = lista.filter(([k, min]) => min <= lvl + 1 && V.ENEMIES[k]);
    if (!aptas.length) return lista[0][0];
    const perto = aptas.slice(-3);                       // as mais duras que ele já aguenta
    const esc = perto[Math.floor(Math.random() * perto.length)][0];
    return esc === D.ultima && perto.length > 1 ? perto[(perto.indexOf(perto.find((p) => p[0] === esc)) + 1) % perto.length][0] : esc;
  }

  // posição livre: chão sólido, sem parede em cima, longe do jogador e dentro da sala
  function posicao(G, pref) {
    const room = G.room, P = G.player, px = P.x + P.w / 2;
    const chao = (tx) => { for (let ty = 3; ty < room.h; ty++) if (V.World.tileAt(room, tx, ty) === 1) return (V.World.tileAt(room, tx, ty - 1) || V.World.tileAt(room, tx, ty - 2)) ? -1 : ty; return -1; };
    const ordem = pref < 0 ? [-1, 1] : [1, -1];
    for (const lado of ordem) {
      // dentro do campo de visão (mas nunca no colo): o jogador precisa VER a coisa chegar
      for (let d = 7; d <= 15; d++) {
        const tx = Math.round(px / T) + lado * d;
        if (tx < 3 || tx > room.w - 4) continue;
        const ty = chao(tx); if (ty < 0) continue;
        if (G.ents.some((e) => e.type === 'enemy' && !e.dead && Math.abs(e.cx() / T - tx) < 4)) continue;
        return { tx, ty, lado };
      }
    }
    return null;
  }

  // ---------- o aviso: o jogador sente antes de ver ----------
  function avisar(G, modo, pos, kind) {
    const x = (pos.tx + 0.5) * T, y = pos.ty * T;
    D.aviso = { t: 0, dur: modo === 'escuro' ? 1.5 : 1.0, modo, pos, kind, x, y };
    if (V.medo && V.medo.avisarLado) V.medo.avisarLado(x < G.player.x ? -1 : 1, modo === 'escuro' ? 1.2 : 1);
    if (modo === 'chao') { V.audio.play('stake'); G.shake(0.12); }
    else if (modo === 'teto') { V.audio.play('creak'); }
    else { V.audio.play('growl_far'); V.fx.flick += 0.5; }
    G.scareDark = Math.max(G.scareDark || 0, 0.18);
  }

  function nascer(G) {
    const a = D.aviso; D.aviso = null;
    // Zero andou durante o aviso: se chegou perto demais do ponto marcado, a criatura nasce
    // em outro lugar (de preferência atrás dele). Nunca estoura no colo do jogador.
    const px = G.player.x + G.player.w / 2;
    if (Math.abs((a.pos.tx + 0.5) * T - px) < 300) {
      const novo = posicao(G, -G.player.face);
      if (!novo || Math.abs((novo.tx + 0.5) * T - px) < 300) { D.calma = 10; D.cool = Math.min(D.cool, 12); return null; }
      a.pos = novo; a.x = (novo.tx + 0.5) * T; a.y = novo.ty * T;
    }
    const altura = a.modo === 'teto' ? Math.max(2, a.pos.ty - 7) : a.pos.ty;
    const e = new V.Enemy({ id: 'amb_' + Math.round(G.time * 10) + '_' + Math.round(a.pos.tx), kind: a.kind, tx: a.pos.tx, ty: altura }, G);
    e.emboscada = true; e.nasceu = G.time; e.go('chase'); e.face = a.pos.lado > 0 ? -1 : 1;
    e.surgindo = a.modo === 'chao' ? 0.55 : (a.modo === 'escuro' ? 0.4 : 0);   // o golpe só vem depois de emergir
    if (a.modo === 'teto') { e.vy = 120; e.onGround = false; }
    G.ents.push(e);
    D.ultima = a.kind; D.ativos++; D.hist.push(a.modo + ':' + a.kind); if (D.hist.length > 40) D.hist.shift();
    const x = e.cx(), y = e.feetY();
    if (a.modo === 'chao') { V.fx.emit('dust', x, y, { n: 22, spread: 40, c: G.room.tileset === 'stone' ? '120,116,110' : '186,150,100' }); G.shake(0.4); V.audio.play('stake'); }
    else if (a.modo === 'teto') { V.fx.emit('dust', x, y - 40, { n: 10, spread: 30 }); V.audio.play('bite', { ent: e }); }
    else { V.fx.emit('smoke', x, y - 20, { n: 8, c: '20,16,20' }); V.audio.play('growl', { ent: e }); }
    V.audio.play('growl', { ent: e });
    G.toast(V.ENEMIES[a.kind].name + ': ' + MODOS[a.modo]);
    if (V.sustoCena) V.sustoCena.emboscada(G, e, a.modo);      // às vezes a tela corta seco para o close da criatura
    // criatura pequena raramente vem sozinha: a matilha chega pelos dois lados
    const fraca = (POOL[ambiente(G.room)] || POOL.deserto).find(([k]) => k === a.kind);
    if (fraca && fraca[1] <= Math.max(1, G.S.level - 3) && Math.random() < 0.5) soltarMatilha(G, a.kind, e);
    return e;
  }

  // ---------- o espreitador: aparece longe, acompanha e não ataca; até atacar ----------
  // É o medo de estar sendo observado virado mecânica: ele some se Zero o encara, volta quando
  // ele vira as costas, e cobra caro se Zero deixar a tocha apagar.
  function soltarEspreitador(G) {
    const pos = posicao(G, -G.player.face); if (!pos) return null;
    const kind = escolhe(G);
    const e = new V.Enemy({ id: 'esp_' + Math.round(G.time * 10), kind, tx: pos.tx, ty: pos.ty }, G);
    e.emboscada = true; e.espreitar = true; e.espDist = 280 + Math.random() * 90; e.espT = 10 + Math.random() * 8;
    e.nasceu = G.time; e.noGold = true; e.go('espreita'); e.face = pos.lado > 0 ? -1 : 1;
    G.ents.push(e); D.ativos++; D.hist.push('espreita:' + kind); if (D.hist.length > 40) D.hist.shift();
    V.audio.play('growl_far'); V.fx.flick += 0.4;
    return e;
  }

  // ---------- a matilha: bichos fracos, mas vários e de lados diferentes ----------
  function soltarMatilha(G, kind, base) {
    const n = 1 + (Math.random() < 0.6 ? 1 : 2);
    for (let i = 0; i < n; i++) {
      const pos = posicao(G, i % 2 ? 1 : -1); if (!pos) break;
      const e = new V.Enemy({ id: 'amb_m' + Math.round(G.time * 10) + '_' + i, kind, tx: pos.tx, ty: pos.ty }, G);
      e.emboscada = true; e.nasceu = G.time + i * 0.45; e.noGold = true; e.go('chase'); e.face = pos.lado > 0 ? -1 : 1;
      e.surgindo = 0.45 + i * 0.35;        // entram escalonados: o segundo chega quando o primeiro já encostou
      G.ents.push(e); D.ativos++;
      V.fx.emit('dust', e.cx(), e.feetY(), { n: 12, spread: 30, c: G.room.tileset === 'stone' ? '120,116,110' : '186,150,100' });
    }
    if (n > 1) G.toast('Mais de um. Eles caçam juntos.');
    return n;
  }

  // ---------- o caçador: forte demais para o nível, obriga a fugir ----------
  function soltarCacador(G) {
    const pos = posicao(G, -G.player.face); if (!pos) return;
    const lista = POOL[ambiente(G.room)] || POOL.deserto;
    const kind = (lista.filter(([k, min]) => min <= G.S.level + 6 && V.ENEMIES[k]).pop() || lista[lista.length - 1])[0];
    const e = new V.Enemy({ id: 'cacador_' + Math.round(G.time), kind, tx: pos.tx, ty: pos.ty }, G);
    e.emboscada = true; e.cacador = true; e.nasceu = G.time; e.noGold = true;
    e.hp = e.maxHp = Math.round(e.maxHp * 2.2);     // não é para ser morto agora: é para ser sobrevivido
    e.go('chase'); G.ents.push(e); D.cacador = e; D.ativos++;
    if (V.medo && V.medo.avisarLado) V.medo.avisarLado(e.cx() < G.player.x ? -1 : 1, 1.4);
    V.audio.play('growl_far'); V.audio.play('growl', { ent: e }); G.shake(0.5); V.fx.flick += 0.8;
    G.scareDark = Math.max(G.scareDark || 0, 0.3);
    G.card('ALGO ACORDOU', 'Correr também é lutar');
    V.fx.emit('smoke', e.cx(), e.feetY() - 20, { n: 14, c: '16,14,16' });
  }

  // ---------- laço ----------
  D.update = function (dt, G) {
    if (!G || G.scene !== 'play') return;
    if (V.predador && !G.frozen()) V.predador.tick(dt, G);      // sentidos e rastro dos predadores (src/predador.js)
    const P = G.player, S = G.S;
    D.cool = Math.max(0, D.cool - dt);
    D.ativos = G.ents.filter((e) => e.emboscada && !e.dead).length;

    // medo: escuro, tocha acabando, pouca vida, perseguidor por perto
    const escuro = G.room.torchMode ? (S.tocha > 0 ? 0.35 : 0.8) : (G.room.dark || 0) * 0.5;
    const ferido = 1 - V.clamp(S.hp / Math.max(1, S.maxHp), 0, 1);
    const perto = D.cacador && !D.cacador.dead ? V.clamp(1 - Math.abs(D.cacador.cx() - (P.x + P.w / 2)) / 600, 0, 1) : 0;
    // Este medo é só o da caçada (quem está atrás de Zero agora). O estado geral — vida, escuro,
    // solidão — é de V.medo; somar duas vezes deixava o jogo apavorado até na aldeia.
    const alvo = V.clamp(perto * 0.75 + (D.aviso ? 0.55 : 0) + (D.ativos > 0 ? 0.3 : 0), 0, 1);
    D.medo = V.lerp(D.medo, alvo, 1 - Math.pow(0.2, dt));

    // o caçador se anuncia: quanto mais perto, mais seguido
    if (D.cacador && !D.cacador.dead && !D.cacador.removed) {
      const dist = Math.abs(D.cacador.cx() - (P.x + P.w / 2));
      D.rugir = (D.rugir || 3) - dt;
      if (D.rugir <= 0) { D.rugir = V.clamp(dist / 160, 1.4, 7); V.audio.play(dist < 420 ? 'growl' : 'growl_far'); if (dist < 520 && V.medo) V.medo.avisarLado(D.cacador.cx() < P.x ? -1 : 1, 0.7); }
    } else if (D.cacador && (D.cacador.dead || D.cacador.removed)) D.cacador = null;

    if (!podeAgir(G)) { D.calma = Math.max(0, D.calma - dt * 2); D.aviso = null; D.pendente = 0; return; }
    if (D.pendente > 0) { D.pendente -= dt; if (D.pendente <= 0 && !D.cacador) soltarCacador(G); }

    // pressão sobe quando ele está andando e nada o incomoda; cai quando há luta por perto
    const briga = G.ents.some((e) => e.type === 'enemy' && !e.dead && (e.state === 'chase' || e.state === 'windup' || e.state === 'strike') && Math.abs(e.cx() - (P.x + P.w / 2)) < 620);
    if (briga) { D.calma = Math.max(0, D.calma - dt * 3); D.pazT = 0; return; }
    D.pazT = (D.pazT || 0) + dt;
    if (D.pazT > 70) { D.seguidas = 0; D.pazT = 0; }      // muito tempo em paz: a conta zera
    D.calma += dt * (Math.abs(P.vx) > 40 ? 1 : 0.45);

    if (D.aviso) {      // avisou: agora cumpre
      const a = D.aviso; a.t += dt;
      if (a.modo === 'chao' && Math.random() < dt * 30) V.fx.emit('dust', a.x + (Math.random() - 0.5) * 34, a.y, { n: 1, c: '186,150,100' });
      if (a.modo === 'teto' && Math.random() < dt * 20) V.fx.emit('dust', a.x + (Math.random() - 0.5) * 24, a.y - 7 * T, { n: 1 });
      if (a.t >= a.dur) nascer(G);
      return;
    }

    const limite = 26 + (G.S.flags.idade10 ? 0 : 8);
    if (D.cool <= 0 && D.ativos === 0 && D.calma > limite) {
      // No escuro, sem tocha e com o peito apertado, o deserto às vezes não embosca: ele grita.
      // E o que gritou vem atrás. Uma vez por sala, para o susto nunca virar rotina.
      const medoAlto = V.medo && V.medo.nivel > 0.7;
      if (medoAlto && G.room.torchMode && (S.tocha || 0) <= 0 && !D.gritouNaSala && V.scare.cool <= 0 && Math.random() < 0.5) {
        const kind = escolhe(G);
        if (V.scare.run({ id: 'dir_' + G.room.id, creature: kind, spawn: { kind, dx: -8 }, text: 'Não era só impressão.' })) {
          D.gritouNaSala = true; D.calma = 0; D.cool = 70 + Math.random() * 40; return;
        }
      }
      // às vezes o deserto não ataca: só manda alguém olhar de longe
      if (S.level >= 3 && Math.random() < 0.3 && soltarEspreitador(G)) {
        D.calma = 0; D.cool = 40 + Math.random() * 30; return;
      }
      const pos = posicao(G, P.face);           // de preferência à frente: ele vê a ameaça a tempo
      if (!pos) { D.calma = limite * 0.6; return; }
      const interior = G.room.theme === 'interior';
      const modo = interior ? (Math.random() < 0.45 ? 'teto' : 'escuro') : (Math.random() < 0.65 ? 'chao' : 'escuro');
      avisar(G, modo, pos, escolhe(G));
      D.seguidas = (D.seguidas || 0) + 1;
      D.calma = 0; D.cool = (50 + Math.random() * 40) * (1 + Math.min(1.2, D.seguidas * 0.35));   // cada uma empurra a próxima
      // de vez em quando, e só com Zero inteiro, algo grande demais acorda logo depois
      if (!D.cacador && S.hp / S.maxHp > 0.65 && S.level >= 4 && Math.random() < 0.18) D.pendente = 2.6;
    }
  };

  // quem embosca desiste se Zero escapar: perseguir para sempre tiraria a fuga como saída
  D.desistir = function (e, G) {
    if (!e.emboscada || e.dead) return false;
    if (G.time - (e.nasceu || 0) < 6) return false;      // acabou de nascer longe: deixa chegar
    // longe e sem sinal: enquanto ainda ouve, fareja ou sente o chão, ela não larga (src/predador.js)
    const longe = Math.abs(e.cx() - (G.player.x + G.player.w / 2)) > 760 && !(V.predador && V.predador.aindaSente(e, G));
    const velho = G.time - (e.nasceu || 0) > (e.cacador ? 42 : 70);
    if (!longe && !velho) return false;
    if (e.cacador) { D.cacador = null; G.toast('O que te caçava perdeu o rastro.'); V.audio.play('growl_far'); }
    e.removed = true; return true;
  };

  // ganchos para o roteiro e para os testes: forçar um espreitador, uma matilha ou o caçador
  D.espreitador = (G) => soltarEspreitador(G || V.game);
  D.matilha = (G, kind) => soltarMatilha(G || V.game, kind || escolhe(G || V.game));
  D.cacadorAgora = (G) => soltarCacador(G || V.game);

  D.reset = function () { D.calma = 0; D.cool = 22; D.aviso = null; D.cacador = null; D.medo = 0; D.ativos = 0; D.pendente = 0; D.gritouNaSala = false; D.rugir = 3; D.seguidas = 0; D.pazT = 0; };
})((window.V = window.V || {}));
