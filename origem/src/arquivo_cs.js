(function (V) {
  'use strict';
  // Arquivo de Cutscenes (menu principal) e a cena "A Guerra e as Áreas de Caça" na primeira chegada a uma Área
  // de Caça. Usa o sistema de cutscenes existente (src/cutscene.js) e o save existente:
  //  - S.flags.cs_guerra_ok: a cena automática já foi concluída NESTE save (só é gravada quando a cena chega
  //    ao fim ou é pulada de propósito; se o jogo fechar no meio, ela volta na próxima chegada segura).
  //  - S.csVistas: cenas vistas neste save; o Arquivo une isso a uma lista global ('cutscenes_vistas' no
  //    armazenamento), para valer no menu principal antes de carregar qualquer save.
  //  As duas coisas são independentes: rever no Arquivo não marca a flag da cena automática, e vice-versa.
  const AQ = (V.arquivoCS = {});
  AQ.LISTA = ['nascimento', 'guerra'];
  const CHAVE = 'cutscenes_vistas';

  AQ.vistasGlobais = function () {
    const l = (V.storage && V.storage.get(CHAVE)) || [];
    const out = new Set(Array.isArray(l) ? l : []);
    if (V.storage && V.storage.get('meta')) out.add('nascimento');   // quem já tem jogo salvo passou pela abertura
    return out;
  };
  AQ.marca = function (nome, S) {
    if (!AQ.LISTA.includes(nome)) return;
    const g = AQ.vistasGlobais(); if (!g.has(nome)) { g.add(nome); if (V.storage) V.storage.set(CHAVE, [...g]); }
    if (S) { S.csVistas = Array.isArray(S.csVistas) ? S.csVistas : []; if (!S.csVistas.includes(nome)) S.csVistas.push(nome); }
  };
  AQ.desbloqueada = (nome) => AQ.vistasGlobais().has(nome);

  // ---------- a cena da Área de Caça ----------
  AQ.ehAreaDeCaca = (id) => !!(V.ROOMS && V.ROOMS[id] && V.ROOMS[id].torre && !V.ROOMS[id].atrio);
  AQ.pendente = false;
  AQ.tocaGuerra = function (G, depois) {
    if (!V.cutscene || !V.cutscene.existe('guerra')) { if (depois) depois(false); return; }
    AQ.tocando = true;
    if (G.player) { G.player.vx = 0; G.player.atk = null; }
    V.cutscene.toca('guerra', (ok) => {
      AQ.tocando = false;
      if (ok && G.S) G.S.flags.cs_guerra_ok = true;           // concluída (fim ou pulo de propósito)
      G.scene = 'play'; G.fade = { a: 1, dir: -1, cb: null };
      if (V.input) for (const a of ['interact', 'jump', 'punch', 'kick', 'attack']) V.input.consume && V.input.consume(a);
      if (ok) G.toast('Boa caçada. A Trompa chama o Capitão quando quiser voltar.');
      if (depois) depois(ok);
    });
  };
  AQ.confere = function (G) {      // chamada a cada quadro de jogo: toca a cena pendente no primeiro momento seguro
    if (V.cutscene && V.cutscene.desligada) { AQ.pendente = false; return; }   // testes de fluxo (tests/lib.js) desligam as cenas
    if (!AQ.pendente || G.scene !== 'play' || G.menu || G.dialog || !G.S || G.S.flags.cs_guerra_ok) { if (G.S && G.S.flags.cs_guerra_ok) AQ.pendente = false; return; }
    if (!G.room || !AQ.ehAreaDeCaca(G.room.id) || !G.player || G.player.dead) { AQ.pendente = false; return; }
    AQ.pendente = false; AQ.tocaGuerra(G);
  };

  // ---------- menu do Arquivo ----------
  AQ.abre = function (prev) { V.game.menu = { type: 'arquivo_cs', idx: 0, prev: prev || 'title' }; if (V.audio) V.audio.play('ui'); };
  AQ.titulo = (nome) => (V.CUTSCENES && V.CUTSCENES[nome] && V.CUTSCENES[nome].titulo) || nome;
  AQ.instala = function () {
    if (AQ._ok) return; AQ._ok = true;
    const G = V.game, U = V.ui, I = V.input;
    // marca no fim de qualquer cena do Arquivo (abertura, Área de Caça, revisões)
    if (V.cutscene) V.cutscene.aoConcluir.push((nome) => AQ.marca(nome, G.scene !== 'title' && G.S ? G.S : null));
    // chegada à Área de Caça (pelo Capitão ou carregando um save lá dentro): a cena fica pendente
    const lr = G.loadRoom;
    G.loadRoom = function (id) {
      const r = lr.apply(this, arguments);
      try { if (G.S && !G.S.flags.cs_guerra_ok && AQ.ehAreaDeCaca(G.room && G.room.id)) AQ.pendente = true; } catch (e) { console.error(e); }
      return r;
    };
    // save carregado: as cenas que ele já viu entram no Arquivo
    { const ap = G.loadSlot; G.loadSlot = function () { const r = ap.apply(this, arguments); try { for (const n of (G.S && G.S.csVistas) || []) AQ.marca(n, null); } catch (e) {} return r; }; }
    const up = G.update;
    G.update = function (dt) { try { AQ.confere(G); } catch (e) { console.error(e); } return up.apply(this, arguments); };

    U.MENUS.arquivo_cs = {
      update(G2, m, dt, k) {
        const L = AQ.LISTA; k.nav(m, L.length);
        if (k.back()) { I.consume('pause'); U.openTitle(); return; }
        if (k.confirm()) {
          I.consume('interact'); I.consume('jump');
          const nome = L[m.idx];
          if (!AQ.desbloqueada(nome)) { if (V.audio) V.audio.play('ui'); return; }
          G2.menu = null;
          V.cutscene.toca(nome, () => { G2.scene = 'title'; G2.menu = { type: 'arquivo_cs', idx: m.idx, prev: 'title' }; });
        }
      },
      draw(ctx, G2, m, k) {
        const W = V.W, H = V.H;
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 160, 70, W - 320, H - 140, 0.96);
        ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Arquivo de Cutscenes', W / 2, 110);
        ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12); ctx.fillText('as cenas que você já descobriu na campanha', W / 2, 130);
        AQ.LISTA.forEach((nome, i) => {
          const y = 175 + i * 44, ok = AQ.desbloqueada(nome), sel = i === m.idx;
          if (sel) { ctx.fillStyle = 'rgba(176,138,58,0.18)'; ctx.fillRect(190, y - 24, W - 380, 36); }
          k.linha(m, 'idx', i, 190, y - 26, W - 380, 40);
          ctx.fillStyle = ok ? (sel ? '#f0e2b8' : '#c9b88a') : '#5c5444'; ctx.font = k.font(17, sel ? 'bold' : '');
          ctx.fillText(ok ? AQ.titulo(nome) : '— ainda não descoberta —', W / 2, y);
        });
        ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12);
        ctx.fillText(k.toque() ? 'Toque na cena e de novo para assistir · ☰ volta · segure o dedo durante a cena para pular' : 'E: assistir · Esc: voltar · segure E durante a cena para pular', W / 2, H - 92);
      },
    };
  };
})((window.V = window.V || {}));
