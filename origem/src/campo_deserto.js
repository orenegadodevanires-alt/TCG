window.V = window.V || {};
// Campo de Descarte repaginado (18/11/2026). Só aparência: a grade, as entidades e os puzzles da sala
// continuam os mesmos (data/rooms.js e expansões). Aqui:
//  - fachadas do deserto para os prédios do Campo (lona de sucateiro, portão de arenito da rota);
//  - primeiro plano: silhuetas de ossadas e restos passando na frente, embaixo da tela (profundidade).
// A arte do chão, das dunas, dos restos e do fundo é o conjunto 'campo' (data/campo_deserto.js).
(function (V) {
  'use strict';
  const CD = (V.campoDeserto = {});
  const SALA = 'campo';
  // id da entidade -> [fachada, altura]: a porta continua no mesmo tx (a fachada se ancora pela porta)
  CD.FACHADAS = {
    // Sucata do Descarte: arco de pedra solto (o outro lado é ao ar livre). 19/11: a tenda virou portal; 19/11 (2ª
    // rodada): o portal de canto (fachada_portal_01) ficava estranho no meio do campo, então é o arco de pé sozinho
    pv_sucata: ['n_arco_pedra', 236],
    portal_rota_oeste: ['muralha_portao_01', 236],  // saída para a Rota do Oeste: portão de arenito
  };
  // construções afastadas do monte de areia (74–78, rampas 73–79): em cima do monte, a Torre e o portão ficavam
  // colados atrás de Zero (pedido do autor, 19/11). Só muda o tx; a lógica de cada uma continua igual.
  CD.AFASTA = { tc_porta_campo: 68, portao_campo: 84, porta_tres_anos: 88 };
  CD.AFASTA_SPAWN = { de_torre_caca: 67, de_camara: 88 };
  // silhuetas do primeiro plano: peça do conjunto, x no mundo (px), escala, paralaxe
  CD.FRENTE = [
    ['ossada', 260, 1.5, 1.3], ['costelas', 1460, 1.7, 1.32], ['cranios', 2080, 1.4, 1.28],
    ['ossos_cranio', 2700, 1.6, 1.3], ['armas_largadas', 3350, 1.25, 1.33], ['ossada', 4050, 1.4, 1.3], ['costelas', 4700, 1.6, 1.32],
  ];

  CD.aplica = function () {
    const R = V.ROOMS && V.ROOMS[SALA]; if (!R) return;
    for (const d of R.entities) { const f = CD.FACHADAS[d.id]; if (f) { d.fachada = f[0]; d.alt = f[1]; } if (CD.AFASTA[d.id] != null) d.tx = CD.AFASTA[d.id]; }
    for (const k in CD.AFASTA_SPAWN) if (R.spawns[k]) R.spawns[k].tx = CD.AFASTA_SPAWN[k];
  };

  const peca = (nome) => { const S = V.TILESETS && V.TILESETS.campo; const L = (S && S.props && S.props.deco) || []; return L.find((p) => p.nome === nome); };
  const tinta = new Map();
  function sombra(p) {               // a peça em silhueta quente-escura (contra a luz do poente)
    if (tinta.has(p)) return tinta.get(p);
    if (!p.img || !p.img.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = p.img.naturalWidth; c.height = p.img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(p.img, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(22,11,6,0.9)'; g.fillRect(0, 0, c.width, c.height);
    tinta.set(p, c); return c;
  }
  CD.frente = function (ctx, cam, G) {
    if (!G.room || G.room.id !== SALA) return;
    const H = V.H;
    for (const [nome, x, k, par] of CD.FRENTE) {
      const p = peca(nome); if (!p) continue;
      const c = sombra(p); if (!c) continue;
      const w = p.w * k, h = p.h * k, sx = x - cam.x * par;
      if (sx + w < -20 || sx > V.W + 20) continue;
      ctx.drawImage(c, Math.round(sx), Math.round(H - h * 0.62 + 8), w, h);     // só o topo aparece, pé fora da tela
    }
  };

  // "Volte Vivo" (etapa 20) não podia travar (relato de 19/11: o guia mandava ir e voltar e a etapa não fechava).
  // A zona do fim é de uma vez só: se o jogo fechou no meio da fala (ou o save chegou à etapa 20 sem a fala do
  // Rayden), ela nunca mais disparava. Agora: a etapa 20 garante a ordem do Rayden; a zona volta a valer enquanto a
  // etapa não fechou; e quem já tem o fim marcado segue para a 21.
  CD.reparaVolteVivo = function (S) {
    if (!S || !S.flags) return false;
    const f = S.flags; let mudou = false;
    if (S.step === 20 && !f.rayden_sozinho) { f.rayden_sozinho = true; mudou = true; }
    if (S.step === 20 && f.c02_fim) { S.step = 21; mudou = true; }
    else if (S.step === 20 && f.ev_volte_vivo && !f.c02_fim) { delete f.ev_volte_vivo; mudou = true; }
    return mudou;
  };

  CD.instala = function () {
    if (CD._ok) return; CD._ok = true;
    CD.aplica();
    if (V.estado && V.estado.migra) { const mg = V.estado.migra; V.estado.migra = function (S) { const r = mg.apply(this, arguments); CD.reparaVolteVivo(S); return r; }; }
    const G = V.game;
    if (G && G.loadRoom) { const lr = G.loadRoom; G.loadRoom = function (id) { if (id === SALA) CD.reparaVolteVivo(G.S); return lr.apply(this, arguments); }; }
    const FX = V.fx, fr = FX.frente;
    FX.frente = function (ctx, cam, G) { const r = fr.apply(this, arguments); try { CD.frente(ctx, cam, G); } catch (e) { /* enfeite nunca derruba o quadro */ } return r; };
  };
})(window.V);
