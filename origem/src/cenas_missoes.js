(function (V) {
  'use strict';
  // Cutscenes das missões (pedido do autor, 11/12/2026: "criar as Cut Cenes de todas as missões do jogo, todo lugar
  // que tiver oportunidade e for interessante para a história").
  //  - Dados em data/cutscenes_missoes.js: V.CS_MISSOES[idMissão] = { ini: [planos], fim: [planos], titulo }.
  //    Cada plano: { img, texto, fx?, de?, ate? }. A câmera, a duração e as transições saem daqui quando faltam.
  //  - 'ini' toca quando a missão começa; 'fim' quando ela é concluída. Toca uma vez por save (flag cs_<nome>) e
  //    entra no Arquivo de Cutscenes do menu principal.
  //  - Só toca num momento seguro: jogo rodando, sem menu, diálogo, tela de carregamento ou criatura caçando Zero
  //    por perto. Enquanto não houver momento seguro, a cena espera na fila (não se perde).
  //  - Sem a ilustração (arquivo ainda não gerado), o plano é pulado; sem nenhum plano, a cena não existe.
  const CM = (V.cenasMissoes = {});
  const PASTA = 'assets/cutscenes/missoes/';
  const CAMS = [
    [{ x: 0.5, y: 0.55, z: 1.22 }, { x: 0.5, y: 0.45, z: 1.04 }],
    [{ x: 0.32, y: 0.5, z: 1.3 }, { x: 0.66, y: 0.5, z: 1.3 }],
    [{ x: 0.5, y: 0.45, z: 1.02 }, { x: 0.52, y: 0.5, z: 1.28 }],
    [{ x: 0.68, y: 0.5, z: 1.3 }, { x: 0.36, y: 0.52, z: 1.3 }],
  ];
  const TRILHA = { ini: 'musica/tensao_2', fim: 'musica/exploracao_1' };
  CM.nome = (id, quando) => 'mis_' + id + (quando === 'fim' ? '_fim' : '');
  // monta V.CUTSCENES a partir de V.CS_MISSOES
  CM.monta = function () {
    const D = V.CS_MISSOES || {}; V.CUTSCENES = V.CUTSCENES || {};
    const lista = [];
    for (const id in D) {
      const d = D[id], M = (V.MISSOES || {})[id];
      for (const quando of ['ini', 'fim']) {
        // arquivo de cada plano: <missão>_<ini|fim>_<n>.webp; plano sem ilustração ainda (fora de V.CS_PRONTAS) fica de fora
        const prontas = new Set(V.CS_PRONTAS || []);
        const L = (d[quando] || []).map((p, i) => Object.assign({}, p, { img: p.img || id + '_' + quando + '_' + (i + 1) + '.webp' })).filter((p) => prontas.has(p.img));
        if (!L.length) continue;
        const nome = CM.nome(id, quando);
        V.CUTSCENES[nome] = {
          titulo: (d.titulo || (M && M.titulo) || id) + (quando === 'fim' ? ' — desfecho' : ''),
          planos: L.map((p, i) => {
            const cam = CAMS[(i + (quando === 'fim' ? 1 : 0)) % CAMS.length];
            const dur = p.dur || Math.max(6, Math.min(12, 4 + (p.texto || '').length / 18));
            return Object.assign({ img: PASTA + p.img, dur, entra: i === 0 ? 'fade' : p.corte ? 'corte' : 'fade', fx: p.fx || 'poeira', de: p.de || cam[0], ate: p.ate || cam[1] },
              i === 0 ? { musica: p.musica || d.musica || TRILHA[quando], volMusica: 0.45 } : {}, p.texto ? { texto: p.texto } : {}, p.som ? { som: p.som } : {}, p.tremor ? { tremor: p.tremor } : {});
          }),
        };
        lista.push(nome);
      }
    }
    CM.lista = lista;
    if (V.arquivoCS) for (const n of lista) if (!V.arquivoCS.LISTA.includes(n)) V.arquivoCS.LISTA.push(n);
    return lista.length;
  };

  // ---------- fila e momento seguro ----------
  CM.fila = [];
  CM.pede = function (G, nome) {
    if (!V.cutscene || !V.cutscene.existe(nome) || V.cutscene.desligada) return;
    if (G.S && G.S.flags['cs_' + nome]) return;
    if (!CM.fila.includes(nome)) CM.fila.push(nome);
  };
  function seguro(G) {
    if (G.scene !== 'play' || G.menu || G.dialog || !G.S || !G.player || G.player.dead) return false;
    if (V.carregando && V.carregando.visivel()) return false;
    if (V.cutscene.ativa() || (V.arquivoCS && V.arquivoCS.tocando)) return false;
    const px = G.player.x;
    for (const e of G.ents) if (e.type === 'enemy' && !e.dead && (e.state === 'chase' || e.state === 'attack') && Math.abs(e.x - px) < 520) return false;
    return true;
  }
  CM.confere = function (G) {
    if (!CM.fila.length) return;
    if (V.cutscene && V.cutscene.desligada) { CM.fila.length = 0; return; }
    if (!seguro(G)) return;
    const nome = CM.fila.shift();
    if (G.S.flags['cs_' + nome]) return;
    if (G.player) { G.player.vx = 0; G.player.atk = null; }
    CM.tocando = true;
    V.cutscene.toca(nome, (ok) => {
      CM.tocando = false;
      if (G.S) G.S.flags['cs_' + nome] = true;
      G.scene = 'play'; G.fade = { a: 1, dir: -1, cb: null };
      if (V.input) for (const a of ['interact', 'jump', 'punch', 'kick', 'attack']) V.input.consume && V.input.consume(a);
    });
  };

  CM.instala = function () {
    if (CM._ok) return true;
    if (!V.game || !V.estado || !V.game.update || (V.arquivoCS && !(V.ui && V.ui.MENUS && V.ui.MENUS.arquivo_cs))) return false;
    CM._ok = true;
    CM.monta();
    V.estado.on('missao_inicia', (G, d) => CM.pede(G, CM.nome(d.id, 'ini')));
    V.estado.on('missao_feita', (G, d) => CM.pede(G, CM.nome(d.id, 'fim')));
    const G = V.game, up = G.update;
    G.update = function (dt) { try { CM.confere(G); } catch (e) { console.error(e); } return up.apply(this, arguments); };
    // Arquivo de Cutscenes com muitas cenas: a lista rola (10 por vez) em vez de sair da tela
    const MN = V.ui && V.ui.MENUS && V.ui.MENUS.arquivo_cs;
    if (MN) {
      const AQ = V.arquivoCS;
      MN.draw = function (ctx, G2, m, k) {
        const W = V.W, H = V.H, L = AQ.LISTA, POR = 9;
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 160, 60, W - 320, H - 120, 0.96);
        ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Arquivo de Cutscenes', W / 2, 100);
        const vistas = L.filter((n) => AQ.desbloqueada(n)).length;
        ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12); ctx.fillText('as cenas que você já descobriu na campanha · ' + vistas + ' de ' + L.length, W / 2, 120);
        const ini = Math.max(0, Math.min(L.length - POR, m.idx - Math.floor(POR / 2)));
        for (let j = 0; j < Math.min(POR, L.length); j++) {
          const i = ini + j, nome = L[i], y = 160 + j * 38, ok = AQ.desbloqueada(nome), sel = i === m.idx;
          if (sel) { ctx.fillStyle = 'rgba(176,138,58,0.18)'; ctx.fillRect(190, y - 22, W - 380, 32); }
          k.linha(m, 'idx', i, 190, y - 24, W - 380, 36);
          ctx.fillStyle = ok ? (sel ? '#f0e2b8' : '#c9b88a') : '#5c5444'; ctx.font = k.font(16, sel ? 'bold' : '');
          ctx.fillText(ok ? AQ.titulo(nome) : '— ainda não descoberta —', W / 2, y);
        }
        if (ini > 0) { ctx.fillStyle = '#8a7a5a'; ctx.fillText('▲', W / 2, 140); }
        if (ini + POR < L.length) { ctx.fillStyle = '#8a7a5a'; ctx.fillText('▼', W / 2, 160 + POR * 38 - 10); }
        ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12);
        ctx.fillText(k.toque() ? 'Toque na cena e de novo para assistir · ☰ volta · segure o dedo durante a cena para pular' : 'E: assistir · Esc: voltar · segure E durante a cena para pular', W / 2, H - 80);
      };
    }
    // a lista do Arquivo marca as cenas de missão também (AQ.marca só aceita nomes da LISTA, que agora as inclui)
    return true;
  };
  // o jogo (V.game), os eventos e o menu do Arquivo nascem no main.js: tenta até estarem prontos
  if (typeof window !== 'undefined') { let n = 0; const tenta = () => { if (CM.instala() || ++n > 120) return; setTimeout(tenta, 250); }; window.addEventListener('load', () => setTimeout(tenta, 0)); }
})((window.V = window.V || {}));
