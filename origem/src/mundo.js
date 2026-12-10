(function (V) {
  'use strict';
  // O mundo segue a vida sem Zero.
  //
  // Relógio: o dia corre (1 hora do jogo = 90 s). À noite o deserto escurece, os aldeões entram em
  // casa e a patrulha recolhe. Descansar na fogueira à noite leva até o amanhecer.
  // Presença: quem está em cada lugar depende da história (Rayden não volta depois que foi embora)
  // e da hora (cada aldeão tem a sua rotina). Quem muda de lugar com Zero na sala, anda até lá.
  const T = V.TILE;
  const M = (V.mundo = {});
  const SEG_POR_HORA = 90;

  M.init = function (S) {
    if (S.min == null) S.min = 16 * 60 + 30;      // o jogo começa no fim da tarde
    if (S.dia == null) S.dia = 1;
    if (!S.visitas) S.visitas = {};
  };
  M.hora = function (S) { const m = S.min || 0; return { h: Math.floor(m / 60), m: Math.floor(m % 60), total: m }; };
  M.texto = function (S) { const { h, m } = M.hora(S); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  M.noite = function (S) { const h = M.hora(S).h; return h >= 20 || h < 5; };
  // escuridão extra ao ar livre: anoitece entre 18 e 20h, amanhece entre 5 e 7h
  M.escuro = function (G) {
    if (!G.room || G.room.theme === 'interior') return 0;
    const t = (G.S.min || 0) / 60;
    if (t >= 20 || t < 5) return 0.42;
    if (t >= 18) return (t - 18) / 2 * 0.42;
    if (t < 7) return (7 - t) / 2 * 0.42;
    return 0;
  };

  M.update = function (dt, G) {
    const S = G.S; M.init(S);
    const antes = Math.floor(S.min / 60);
    S.min += dt * 60 / SEG_POR_HORA;
    if (S.min >= 24 * 60) { S.min -= 24 * 60; S.dia++; }
    const agora = Math.floor(S.min / 60);
    if (agora !== antes) {
      M.reposiciona(G);
      if (V.estado) V.estado.emite(G, 'hora', { h: agora, dia: S.dia });
    }
  };
  // descansar: à noite, dorme até o amanhecer; de dia, passa duas horas
  M.descansa = function (G) {
    const S = G.S; M.init(S);
    if (M.noite(S) || M.hora(S).h >= 18) {
      if (M.hora(S).h >= 5) S.dia++;
      S.min = 6 * 60; G.toast('Zero dorme até o amanhecer. Dia ' + S.dia + '.');
    } else { S.min += 120; G.toast('Duas horas de descanso.'); }
    M.reposiciona(G, true);
  };

  // ---------- presença por história ----------
  // Pelo que aconteceu (marcos), nunca pelo número do objetivo: o número é só o que a tela mostra.
  const RAYDEN_CENARIO = (d, f, S, room) => {
    if (f.rayden_ausente) return false;                              // "Sem Ele" (etapa 40): Rayden não está mais lá
    if (room.scenario === 4) return !!f.ordem_recebida;
    if (d.type === 'companion' && f.rayden_sozinho) return false;    // depois do desafio da Torre ele não acompanha mais
    return true;
  };
  // prédio (condição para entrar), ponto, baú, escuta e vigia ficam na sala e conferem a condição a cada quadro
  const SE_PROPRIO = { exit: 1, predio: 1, ponto: 1, bau: 1, escuta: 1, vigia: 1, bau2: 1, guincho: 1, alavanca2: 1, engrenagens: 1, maquina: 1 };   // Equipe 4: mecanismos conferem 'se' sozinhos (trancado, desligado), não somem
  M.presente = function (d, room, G) {
    const S = G.S, f = S.flags;
    if (d.npc === 'rayden' && !RAYDEN_CENARIO(d, f, S, room)) return false;
    if (d.ate && f[d.ate]) return false;
    if (d.type === 'enemy' && !d.defeatStep && !d.onKill && !d.dormant && !d.boss && V.ENEMIES[d.kind] && V.ENEMIES[d.kind].noturno && !M.noite(S)) return false;   // ecologia: bicho noturno de dia está na toca
    if (d.desde && !f[d.desde]) return false;
    if (d.se && !SE_PROPRIO[d.type] && !V.cond(G, d.se)) return false;   // condição por dados (missões, obras); os tipos de SE_PROPRIO conferem sozinhos, a cada quadro
    if (d.rotina && V.vida && !V.vida.presente(d, room, G)) return false;   // rotina entre salas (quem está aqui a esta hora)
    const r = ROTINA[d.id];
    if (r) { const p = ponto(r, S); if (p === 'casa') return false; }
    return true;
  };

  // ---------- rotinas: [hora inicial, hora final, posição (tx) ou 'casa'] ----------
  // Só para quem não tem papel na história do momento: o roteiro nunca depende de onde eles estão.
  const ROTINA = {      // posições longe de placas, símbolos, poço e portas (nunca roubam o [E] de algo da história)
    v_fazendeiro: [[5, 11, 59], [11, 13, 'casa'], [13, 19, 48], [19, 24, 'casa'], [0, 5, 'casa']],
    v_carroceiro: [[6, 10, 28.5], [10, 15, 53], [15, 19, 10], [19, 24, 'casa'], [0, 6, 'casa']],
    v_jarra:      [[5, 8, 28.5], [8, 12, 64], [12, 14, 28.5], [14, 19, 59], [19, 24, 'casa'], [0, 5, 'casa']],
    v_menino:     [[7, 12, 69], [12, 14, 'casa'], [14, 19, 36], [19, 24, 'casa'], [0, 7, 'casa']],
    v_menina:     [[7, 12, 71], [12, 14, 'casa'], [14, 19, 37], [19, 24, 'casa'], [0, 7, 'casa']],
    v_herbalista: [[6, 9, 10], [9, 17, 72], [17, 21, 10], [21, 24, 'casa'], [0, 6, 'casa']],
  };
  M.ROTINA = ROTINA;
  function ponto(r, S) {
    const h = M.hora(S).h;
    for (const [a, b, p] of r) if (h >= a && h < b) return p;
    return r[0][2];
  }
  M.ponto = ponto;
  // posição inicial ao entrar na sala
  M.posiciona = function (e, G) {
    const r = ROTINA[e.id]; if (!r) return;
    const p = ponto(r, G.S); if (typeof p === 'number') { e.x = (p + 0.5) * T; e.alvo = null; }
  };
  // a hora virou com Zero na sala: cada um vai para o próximo lugar andando (ou some numa casa)
  M.reposiciona = function (G, instantaneo) {
    for (const e of G.ents) {
      const r = ROTINA[e.id]; if (!r) continue;
      const p = ponto(r, G.S);
      if (p === 'casa') {
        const casas = G.ents.filter((c) => c.kind === 'casa' && !c.forma);
        const c = casas.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
        if (instantaneo || !c) e.gone = true; else { e.alvo = c.x; e.somir = true; }
      } else if (instantaneo) e.x = (p + 0.5) * T; else e.alvo = (p + 0.5) * T;
    }
  };
  // passo de quem está indo a algum lugar (chamado pelo update dos NPCs)
  M.anda = function (e, dt) {
    if (e.alvo == null) { e.moving = false; return false; }
    const dx = e.alvo - e.x;
    if (Math.abs(dx) < 3) { e.x = e.alvo; e.alvo = null; e.moving = false; if (e.somir) e.gone = true; return false; }
    e.face = dx > 0 ? 1 : -1; e.x += Math.sign(dx) * Math.min(Math.abs(dx), 55 * dt); e.moving = true;
    return true;
  };

  // ---------- conserto de salvamento ----------
  // Salvamentos feitos com o portão do Campo examinado cedo ficaram com o objetivo no 49 ainda no
  // Cenário 01. O objetivo volta ao que os marcos da história mostram.
  const MARCOS = [['bebeu', 4], ['rayden', 10], ['c02_start', 11], ['presa_morta', 12], ['cozinhou', 13], ['katana_feita', 13],
    ['seen_ponte', 14], ['treino_fim', 16], ['viu_blade', 17], ['mec_torre', 19], ['rayden_sozinho', 20], ['c02_fim', 21],
    ['ev_aldeia_entrada', 21], ['servico_feito', 22], ['servico_pago', 23], ['cachecol', 30], ['ordem_recebida', 31], ['rayden_ferido', 34]];
  M.repara = function (S) {
    const f = S.flags || {};
    // só a assinatura do bug antigo do portão do Campo: etapa > 40 sem nunca ter passado pelo veneno (o caminho
    // normal marca veneno e depois rayden_ausente). Saves de teste (Fogueiras) ficam como estão.
    if (S.step > 40 && !f.rayden_ausente && !f.veneno && !S.teste) {
      let n = 1; if (S.hasBag) n = 2;
      for (const [k, v] of MARCOS) if (f[k]) n = Math.max(n, v);
      S.step = n; return true;
    }
    return false;
  };

  // ---------- visitas: o que muda quando Zero volta a um lugar ----------
  M.visita = function (G, id) {
    const S = G.S; M.init(S);
    S.visitas[id] = (S.visitas[id] || 0) + 1;
  };
  // semente que muda a cada visita e a cada hora: variações do lugar (patrulhas, restos, vultos)
  M.sorte = function (G, id) {
    const S = G.S; let h = (S.visitas[id] || 0) * 131 + Math.floor((S.min || 0) / 60) * 17 + (S.dia || 1) * 977;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return (h % 1000) / 1000;
  };
})((window.V = window.V || {}));
