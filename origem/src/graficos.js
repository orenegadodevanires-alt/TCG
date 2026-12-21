(function (V) {
  'use strict';
  // Modo gráfico e cenário vivo (pedido do autor, 11/12/2026): "nada estático no cenário do jogo".
  //  - Quatro níveis: Básico, Médio, Alto, Ultra. Escolhido na primeira abertura (depois do aviso de saúde)
  //    e depois pelo título ou pela pausa ("Gráficos"). Guardado no aparelho (localStorage).
  //  - Cenário vivo, por cima das camadas pintadas de V.BGS:
  //      céu: as nuvens derivam devagar;
  //      vegetação (salas verdes): copas e mato das camadas balançam com rajadas de vento (só o alto mexe;
  //        o pé fica preso no chão);
  //      calor: o ar treme perto do horizonte nas salas abertas do deserto e da garganta;
  //      água pintada (canal do esgoto, lago da caverna): a faixa da água ondula e pisca reflexos;
  //      partículas de ambiente por região: areia correndo rente ao chão, poeira e pólen, folhas,
  //        brasas subindo nas masmorras e na fortaleza, gotas pingando nas cavernas e no esgoto,
  //        cristais cintilando, morcegos e corvos cruzando o fundo, fumaça de chaminé na cidade,
  //        feixes de luz (Ultra) — tudo preso à paralaxe da sua camada.
  //  - Cada nível regula quantidade e custo: Básico desliga o que é caro (ondulação, feixes, sombras de
  //    verdade) e reduz as partículas; Ultra liga tudo e aumenta a densidade.
  // Tudo é calculado a partir do tempo (sem estado por partícula): custo fixo e nada para atualizar.
  const GR = (V.graficos = {});
  const NIVEIS = ['basico', 'medio', 'alto', 'ultra'];
  const NOME = { basico: 'Básico', medio: 'Médio', alto: 'Alto', ultra: 'Ultra' };
  const DESC = {
    basico: ['Para aparelhos mais fracos.', 'Cenário com pouco movimento, poucas partículas, sombras simples.'],
    medio: ['Equilíbrio entre beleza e desempenho.', 'Nuvens, água e partículas de ambiente; sem ondulação nas camadas.'],
    alto: ['Recomendado para computadores.', 'Vegetação balançando, calor no horizonte, água viva, ambiente completo.'],
    ultra: ['Tudo ligado, com mais densidade.', 'Feixes de luz, mais partículas e as duas camadas do fundo vivas.'],
  };
  const CFG = {
    basico: { parts: 0.35, ceu: false, agua: false, ondula: 0, calor: false, amb: 0.35, bichos: false, raios: false, sombras: false },
    medio: { parts: 0.7, ceu: true, agua: true, ondula: 0, calor: false, amb: 0.7, bichos: true, raios: false, sombras: true },
    alto: { parts: 1, ceu: true, agua: true, ondula: 1, calor: true, amb: 1, bichos: true, raios: false, sombras: true },
    ultra: { parts: 1.4, ceu: true, agua: true, ondula: 2, calor: true, amb: 1.5, bichos: true, raios: true, sombras: true },
  };
  // faixa da água em cada pintura (fração da altura da camada): onde o canal / o lago aparecem no desenho
  const AGUA = { 'esgoto_longe.webp': [0.66, 0.94], 'caverna_longe.webp': [0.6, 0.82] };

  const movel = () => (V.toque && V.toque.ativo) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  GR.salvo = false;
  GR.nivel = movel() ? 'medio' : 'alto';
  try { const n = localStorage.getItem('vanires_graficos'); if (n && CFG[n]) { GR.nivel = n; GR.salvo = true; } } catch (e) { /* sem armazenamento */ }
  GR.cfg = () => CFG[GR.nivel] || CFG.alto;
  GR.mult = () => GR.cfg().parts;              // multiplicador das partículas dos outros sistemas (clima, areia, poeira)
  GR.nome = () => NOME[GR.nivel];
  GR.define = function (n) { if (!CFG[n]) return; GR.nivel = n; GR.aplica(); };
  GR.guarda = function () { GR.salvo = true; try { localStorage.setItem('vanires_graficos', GR.nivel); } catch (e) { /* */ } };
  GR.aplica = function () {
    if (V.sombras && 'ativo' in V.sombras) V.sombras.ativo = GR.cfg().sombras;
    if (V.cenario && V.cenario.sala) V.cenario.sala.poeira = null;     // a poeira da sala é refeita na densidade nova
  };

  const hash = (i) => { let h = (i * 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % 10000 / 10000; };
  const tempo = (G) => G.time || performance.now() / 1000;
  const wrap = (v, m) => ((v % m) + m) % m;

  // ---------- leitura da sala: que tipo de vida o cenário tem ----------
  let salaRef = null, perfil = null;
  function perfilSala(G) {
    if (salaRef === G.room && perfil) return perfil;
    salaRef = G.room;
    const r = G.room || {}, set = V.art && V.art.bgSet ? V.art.bgSet(r) : null, interno = r.theme === 'interior';
    const P = { set, interno, verde: r.theme === 'verde' || (!interno && /floresta|fazenda/.test(set || '')), areia: !interno && (r.tileset === 'sand' || /^deserto/.test(set || '')), quente: !interno && r.theme !== 'verde' };
    P.cidade = /^(cidade|catedral|valfendra)/.test(set || '');
    P.forte = /^fortaleza|acampamento/.test(set || '');
    P.caverna = /^caverna|cavernas_/.test(set || '');
    P.esgoto = /^esgoto/.test(set || '');
    P.masmorra = /^masmorra|^subsolo/.test(set || '');
    P.lar = /^int_/.test(set || '');                   // interiores pintados (casa, taverna, salão...): poeira na luz e chama tremendo
    P.forja = set === 'int_oficina';
    P.seed = (String(r.id || '').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0) % 100000;
    perfil = P; return P;
  }

  // ---------- camadas do fundo ----------
  // desenha uma camada em faixas horizontais deslocadas por amp(y) (0 = faixa parada, desenhada inteira)
  function ondulada(ctx, c, ox, ampFn, passo) {
    const W = V.W, H = c.height, sx0 = Math.max(0, Math.floor(-ox) - 6), sw = Math.min(c.width - sx0, W + 12);
    if (sw <= 0) return;
    let y = 0;
    while (y < H) {
      const a = ampFn(y);
      if (!a) {        // trecho parado: junta as faixas seguidas sem deslocamento num desenho só
        let y2 = y + passo; while (y2 < H && !ampFn(y2)) y2 += passo;
        const hh = Math.min(y2, H) - y; ctx.drawImage(c, sx0, y, sw, hh, Math.round(ox + sx0), y, sw, hh); y = y2; continue;
      }
      const hh = Math.min(passo, H - y);
      ctx.drawImage(c, sx0, y, sw, hh, ox + sx0 + a, y, sw, hh);
      y += passo;
    }
  }
  // devolve true quando desenhou a camada (senão o jogo desenha do jeito normal)
  GR.camada = function (ctx, L, cam, G) {
    const C = GR.cfg(), t = tempo(G), P = perfilSala(G), H = V.H;
    let ox = -cam.x * L.f;
    if (L.nuvem) {
      if (!C.ceu) return false;
      ox += Math.sin(t * 0.045 + L.f * 90) * 34 + Math.sin(t * 0.017) * 18;   // deriva lenta, sem emenda
      ctx.drawImage(L.canvas, Math.round(ox), 0); return true;
    }
    if (!L.pintada) return false;
    const idx = L.ordem || 0, perto = L.perto;
    // vegetação: o alto balança com rajadas; Alto mexe a camada da frente, Ultra as duas
    if (P.verde && C.ondula && (perto || C.ondula > 1)) {
      const raj = 0.55 + 0.45 * Math.sin(t * 0.37 + idx) * Math.sin(t * 0.13), A = (perto ? 2.6 : 1.3) * raj;
      ondulada(ctx, L.canvas, ox, (y) => { const k = Math.pow(Math.max(0, 1 - y / (H * 0.92)), 1.3); return k < 0.04 ? 0 : A * k * Math.sin(t * 1.7 + y * 0.021 + idx); }, 4);
      return true;
    }
    // calor: o ar treme perto do horizonte (camada distante das salas abertas e quentes)
    if (P.quente && C.calor && !perto && !L.solid) {
      const y0 = H * 0.42, y1 = H * 0.86;
      ondulada(ctx, L.canvas, ox, (y) => (y < y0 || y > y1) ? 0 : 0.9 * Math.sin((y1 - y) / (y1 - y0) * Math.PI) * Math.sin(t * 3.6 + y * 0.55), 3);   // faixas de 3 px (eram 2): mesmo efeito, 1/3 a menos de desenhos
      return true;
    }
    // água pintada: a faixa do canal / do lago ondula e pisca reflexos
    const ag = L.d && AGUA[L.d.file];
    if (ag && C.agua) {
      ctx.drawImage(L.canvas, Math.round(ox), 0);
      const th = H * L.d.hf, topo = H * L.d.yf - th, y0 = Math.floor(topo + ag[0] * th), y1 = Math.floor(topo + ag[1] * th);
      const sx0 = Math.max(0, Math.floor(-ox) - 6), sw = Math.min(L.canvas.width - sx0, V.W + 12);
      for (let y = y0; y < y1; y += 2) {
        const k = (y - y0) / (y1 - y0), a = (0.6 + k * 1.4) * Math.sin(t * 2.4 + y * 0.8) + 0.5 * Math.sin(t * 1.1 - y * 0.23);
        ctx.drawImage(L.canvas, sx0, y, sw, 2, ox + sx0 + a, y, sw, 2);
      }
      // reflexos: traços claros que acendem e somem
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const n = Math.round(26 * C.amb);
      for (let i = 0; i < n; i++) {
        const per = 2.2 + hash(i * 3 + 1) * 2.8, f = wrap(t / per + hash(i * 7), 1), a = Math.sin(f * Math.PI);
        const x = wrap(hash(i * 11) * 2400 + ox * 1, V.W + 80) - 40 + Math.sin(t * 0.7 + i) * 6, y = y0 + hash(i * 13) * (y1 - y0);
        ctx.fillStyle = 'rgba(170,215,200,' + (0.18 * a).toFixed(3) + ')'; ctx.fillRect(Math.round(x), Math.round(y), 6 + hash(i * 17) * 16, 1);
      }
      ctx.restore();
      return true;
    }
    return false;
  };

  // ---------- partículas de ambiente (entre o fundo e o chão) ----------
  function poeira(ctx, t, cam, n, cor, par, sobe) {
    const W = V.W, H = V.H; ctx.fillStyle = cor;
    for (let i = 0; i < n; i++) {
      const f = 0.4 + hash(i * 5) * 0.8;
      const x = wrap(hash(i) * (W + 60) * 3 - cam.x * par * f + Math.sin(t * 0.3 * f + i) * 30 + t * 9 * f, W + 60) - 30;
      const y = wrap(hash(i * 3) * H - t * sobe * f + Math.sin(t * 0.5 + i * 2) * 12, H);
      const r = 0.7 + hash(i * 9) * 1.5, a = 0.25 + 0.35 * Math.sin(t * (0.6 + f) + i);
      if (a <= 0) continue; ctx.globalAlpha = a; ctx.fillRect(x, y, r, r);
    }
    ctx.globalAlpha = 1;
  }
  function areiaRente(ctx, t, cam, n) {       // fitas de areia correndo junto ao chão
    const W = V.W, H = V.H; ctx.save(); ctx.lineWidth = 1.2;
    for (let i = 0; i < n; i++) {
      const v = 160 + hash(i * 3) * 220, y = H * (0.7 + hash(i * 5) * 0.24), len = 60 + hash(i * 7) * 140;
      const x = wrap(hash(i) * (W + 400) - t * v - cam.x * 0.95, W + 400) - 200;
      const a = 0.08 + 0.1 * hash(i * 11);
      ctx.strokeStyle = 'rgba(214,172,112,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 1; s <= 6; s++) ctx.lineTo(x + len * s / 6, y + Math.sin(t * 3 + i + s * 0.9) * 2.5 - s * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }
  function folhas(ctx, t, cam, n, perto) {
    const W = V.W, H = V.H;
    for (let i = 0; i < n; i++) {
      const v = 30 + hash(i * 3) * 40, per = H / v + 2, f = wrap(t / per + hash(i * 5), 1), y = -20 + f * (H + 40);
      const x = wrap(hash(i) * (W + 200) * 2 - cam.x * (perto ? 1.1 : 0.6) - f * 160 + Math.sin(t * 1.4 + i) * 26, W + 120) - 60;
      const ang = t * (1.5 + hash(i * 7) * 2) + i, s = perto ? 1.8 : 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(Math.cos(ang * 1.3) * s, s);
      ctx.fillStyle = hash(i * 9) < 0.5 ? 'rgba(92,110,52,0.8)' : 'rgba(120,84,40,0.75)'; ctx.fillRect(-3, -1.5, 6, 3); ctx.restore();
    }
  }
  function brasas(ctx, t, cam, n, par) {
    const W = V.W, H = V.H; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const v = 22 + hash(i * 3) * 40, per = H * 0.7 / v + 1, f = wrap(t / per + hash(i * 5), 1);
      const y = H * (0.95 - f * 0.75), x = wrap(hash(i) * (W + 100) * 3 - cam.x * par + Math.sin(t * 2 + i) * 14 + f * 30, W + 100) - 50;
      const a = Math.sin(f * Math.PI) * (0.5 + 0.5 * Math.sin(t * 9 + i * 3));
      if (a <= 0.02) continue;
      ctx.fillStyle = 'rgba(255,' + (120 + Math.round(hash(i * 7) * 80)) + ',40,' + a.toFixed(3) + ')'; ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = 'rgba(255,90,20,' + (a * 0.18).toFixed(3) + ')'; ctx.fillRect(x - 2, y - 2, 6, 6);
    }
    ctx.restore();
  }
  function gotas(ctx, t, cam, n) {          // pingos do teto: caem, batem e abrem um anel
    const W = V.W, H = V.H, chao = H * 0.9; ctx.save();
    for (let i = 0; i < n; i++) {
      const per = 1.6 + hash(i * 3) * 2.6, f = wrap(t / per + hash(i * 5), 1), x = wrap(hash(i) * (W + 100) * 3 - cam.x * (0.55 + hash(i * 7) * 0.4), W + 100) - 50;
      const yTopo = H * (0.08 + hash(i * 9) * 0.2), queda = 0.55;
      if (f < queda) { const k = f / queda, y = yTopo + (chao - yTopo) * k * k; ctx.fillStyle = 'rgba(170,200,210,0.55)'; ctx.fillRect(x, y, 1.5, 4 + k * 4); }
      else { const k = (f - queda) / (1 - queda); if (k < 0.5) { ctx.strokeStyle = 'rgba(170,200,210,' + (0.45 * (1 - k * 2)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, chao, 2 + k * 18, 1 + k * 3, 0, 0, Math.PI * 2); ctx.stroke(); } }
    }
    ctx.restore();
  }
  function cristais(ctx, t, cam, n) {
    const W = V.W, H = V.H; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = wrap(hash(i) * 3000 - cam.x * 0.3, W + 40) - 20, y = H * (0.18 + hash(i * 3) * 0.55), a = Math.pow(Math.max(0, Math.sin(t * (0.8 + hash(i * 5)) + i * 4)), 6);
      if (a < 0.03) continue;
      const r = 2 + hash(i * 7) * 3; ctx.fillStyle = 'rgba(110,235,225,' + (0.8 * a).toFixed(3) + ')';
      ctx.fillRect(x - r * 2, y, r * 4, 1); ctx.fillRect(x, y - r * 2, 1, r * 4);
      ctx.fillStyle = 'rgba(80,200,200,' + (0.15 * a).toFixed(3) + ')'; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.restore();
  }
  function bichos(ctx, t, cam, P) {          // morcegos na caverna, corvos lá fora: cruzam o fundo de vez em quando
    const W = V.W, H = V.H, n = 3, morcego = P.caverna || P.esgoto || P.masmorra;
    ctx.save(); ctx.fillStyle = morcego ? 'rgba(12,8,8,0.85)' : 'rgba(14,10,10,0.7)';
    for (let i = 0; i < n; i++) {
      const per = 14 + hash(P.seed + i * 3) * 18, f = wrap(t / per + hash(P.seed + i * 5), 1); if (f > 0.45) continue;
      const k = f / 0.45, dir = hash(P.seed + i * 7) < 0.5 ? 1 : -1, x = dir > 0 ? -40 + k * (W + 80) : W + 40 - k * (W + 80);
      const y = H * (0.12 + hash(P.seed + i * 9) * 0.25) + Math.sin(k * 9 + i) * (morcego ? 18 : 6), bat = Math.sin(t * (morcego ? 22 : 9) + i);
      for (let j = 0; j < (morcego ? 1 : 3); j++) {
        const bx = x - dir * j * 16, by = y + j * 7, s = morcego ? 4 : 5;
        ctx.beginPath(); ctx.moveTo(bx - s * 1.6, by - bat * s); ctx.lineTo(bx, by + 1); ctx.lineTo(bx + s * 1.6, by - bat * s); ctx.lineTo(bx, by - 1.5); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
  function fumaca(ctx, t, cam, n) {         // fumaça de chaminé subindo da cidade distante
    const W = V.W, H = V.H; ctx.save();
    for (let i = 0; i < n; i++) {
      const bx = wrap(hash(i) * 2600 - cam.x * 0.07, W + 200) - 100, by = H * (0.36 + hash(i * 3) * 0.12);
      for (let j = 0; j < 6; j++) {
        const f = wrap(t * 0.09 + j / 6 + hash(i * 5), 1), y = by - f * 90, x = bx + f * 36 + Math.sin(t * 0.6 + j + i) * 5, r = 5 + f * 18;
        const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(60,52,50,' + (0.22 * (1 - f)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,52,50,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }
  function chama(ctx, t, P) {              // Alto/Ultra: a luz quente das tochas e lareiras pintadas respira (nunca pisca forte)
    const W = V.W, H = V.H, a = 0.035 + 0.02 * Math.sin(t * 7.3 + P.seed) * Math.sin(t * 3.1) + 0.012 * Math.sin(t * 17 + 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, H * 0.25, 0, H); g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(0.6, 'rgba(255,150,60,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,120,40,' + (a * 0.6).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.25, W, H * 0.75); ctx.restore();
  }
  function feixes(ctx, t, cam, P) {          // Ultra: feixes de luz (sol lá fora, bueiros e janelas lá dentro)
    const W = V.W, H = V.H, n = P.interno ? 3 : 4, cor = P.interno ? (P.esgoto || P.caverna ? '150,190,170' : '255,190,120') : '255,200,140';
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = wrap(hash(P.seed + i * 13) * 2400 - cam.x * 0.35, W + 300) - 150, inc = P.interno ? 0.12 : 0.45, larg = 40 + hash(i * 5) * 60;
      const a = (P.interno ? 0.07 : 0.055) * (0.6 + 0.4 * Math.sin(t * 0.4 + i * 2));
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.9); g.addColorStop(0, 'rgba(' + cor + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + cor + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + larg, 0); ctx.lineTo(x + larg + H * inc, H * 0.9); ctx.lineTo(x + H * inc - larg * 0.6, H * 0.9); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // depois das camadas do fundo, antes da névoa e do chão
  GR.fundo = function (ctx, cam, G) {
    if (!G.room || G.scene !== 'play' && G.scene !== 'pause') { if (!G.room) return; }
    const C = GR.cfg(), P = perfilSala(G), t = tempo(G), k = C.amb;
    if (C.bichos && (P.caverna || P.esgoto || P.cidade || P.forte || (!P.interno && !P.verde))) bichos(ctx, t, cam, P);
    if (P.cidade && !P.interno) fumaca(ctx, t, cam, Math.round(5 * Math.min(1, k + 0.3)));
    if (P.caverna) cristais(ctx, t, cam, Math.round(26 * k));
    if (P.caverna || P.esgoto) gotas(ctx, t, cam, Math.round(9 * k));
    if (P.masmorra || P.forte) brasas(ctx, t, cam, Math.round((P.interno ? 26 : 14) * k), 0.5);
    if (!P.interno) poeira(ctx, t, cam, Math.round(40 * k), P.verde ? 'rgb(225,230,170)' : 'rgb(230,190,140)', 0.5, P.verde ? 4 : 2);
    if (P.lar) { poeira(ctx, t, cam, Math.round(30 * k), 'rgb(255,214,160)', 0.4, 1.2); if (P.forja) brasas(ctx, t, cam, Math.round(18 * k), 0.4); if (C.ondula) chama(ctx, t, P); }
    if (C.raios) feixes(ctx, t, cam, P);
  };
  // na frente de tudo (antes do clima): areia rente ao chão e folhas passando perto da câmera
  GR.frente = function (ctx, cam, G) {
    if (!G.room) return;
    const C = GR.cfg(), P = perfilSala(G), t = tempo(G), k = C.amb;
    if (P.areia) areiaRente(ctx, t, cam, Math.round(14 * k));
    if (P.verde) { folhas(ctx, t, cam, Math.round(10 * k), false); if (k >= 1) folhas(ctx, t + 37, cam, Math.round(4 * k), true); }
  };

  // ---------- menu "Gráficos" ----------
  const I = V.input;
  GR.abre = function (volta, depois) {
    const G = V.game; G.menu = { type: 'graficos', idx: NIVEIS.indexOf(GR.nivel), volta: volta || null, antes: GR.nivel, depois: depois || null };
    if (V.audio) V.audio.play('ui');
  };
  function fecha(G, m) {
    if (m.depois) { G.menu = m.depois; return; }
    if (m.volta === 'pausa') V.ui.openPause();
    else if (m.volta === 'titulo' || m.volta === 'primeira') V.ui.openTitle();
    else G.menu = null;
  }
  const LIN = NIVEIS.concat(['pronto']);
  GR.menuUpdate = function (G, m) {
    if (m.idx < 4 && NIVEIS[m.idx] !== GR.nivel) GR.define(NIVEIS[m.idx]);     // toque na linha também troca na hora
    const nav = (d) => { m.idx = (m.idx + d + LIN.length) % LIN.length; if (V.audio) V.audio.play('ui'); if (m.idx < 4) GR.define(NIVEIS[m.idx]); };
    if (I.pressed('up') || I.pressed('left')) { I.consume('up'); I.consume('left'); nav(-1); }
    if (I.pressed('down') || I.pressed('right')) { I.consume('down'); I.consume('right'); nav(1); }
    if (I.pressed('interact') || I.pressed('jump')) {
      I.consume('interact'); I.consume('jump');
      if (m.idx < 4) GR.define(NIVEIS[m.idx]);
      GR.guarda(); fecha(G, m); if (V.audio) V.audio.play('ui');
    }
    if (I.pressed('pause')) {
      I.consume('pause');
      if (m.volta !== 'primeira') GR.define(m.antes); else GR.guarda();
      fecha(G, m);
    }
  };
  GR.menuDraw = function (ctx, G, m) {
    const W = V.W, H = V.H, K = V.ui.kit, toque = K && K.toque && K.toque();
    ctx.fillStyle = 'rgba(0,0,0,' + (G.scene === 'title' ? 0.86 : 0.7) + ')'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('MODO GRÁFICO', W / 2, 64);
    ctx.fillStyle = '#9a8a6a'; ctx.font = '14px Georgia, serif';
    ctx.fillText(m.volta === 'primeira' ? 'Escolha a qualidade do cenário. Dá para mudar depois em Gráficos, no título ou na pausa.' : 'Cenário vivo, partículas e efeitos de luz conforme o nível.', W / 2, 92);
    const x0 = W / 2 - 280, y0 = 128, alt = 74;
    NIVEIS.forEach((n, i) => {
      const y = y0 + i * (alt + 8), sel = m.idx === i, atual = GR.nivel === n;
      if (K && K.linha) K.linha(m, 'idx', i, x0, y, 560, alt);
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.22)' : 'rgba(255,255,255,0.04)'; ctx.fillRect(x0, y, 560, alt);
      ctx.strokeStyle = sel ? '#f0d9a0' : 'rgba(176,138,58,0.35)'; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(x0 + 0.5, y + 0.5, 559, alt - 1);
      // barrinhas de intensidade
      for (let b = 0; b < 4; b++) { ctx.fillStyle = b <= i ? (sel ? '#f0d9a0' : '#b08a3a') : 'rgba(255,255,255,0.12)'; ctx.fillRect(x0 + 18 + b * 9, y + alt - 20 - b * 7, 6, 8 + b * 7); }
      ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#f0d9a0' : '#c9bc9a'; ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText(NOME[n] + (atual ? '  ✓' : ''), x0 + 70, y + 28);
      ctx.fillStyle = sel ? '#d9c9a3' : '#8a7a5c'; ctx.font = '13px sans-serif';
      ctx.fillText(DESC[n][0], x0 + 70, y + 48); ctx.fillText(DESC[n][1], x0 + 70, y + 64);
      if (n === (movel() ? 'medio' : 'alto')) { ctx.textAlign = 'right'; ctx.fillStyle = '#b08a3a'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('sugerido para este aparelho', x0 + 548, y + 24); }
    });
    const yp = y0 + 4 * (alt + 8) + 26, selP = m.idx === 4;
    if (K && K.linha) K.linha(m, 'idx', 4, W / 2 - 120, yp - 26, 240, 36);
    ctx.textAlign = 'center'; ctx.fillStyle = selP ? '#f0d9a0' : '#8a7a5c'; ctx.font = (selP ? 'bold ' : '') + '19px Georgia, serif';
    ctx.fillText((selP ? '▸ ' : '') + 'Pronto', W / 2, yp);
    ctx.fillStyle = '#6a5a40'; ctx.font = '12px sans-serif';
    ctx.fillText(toque ? 'Toque no nível e de novo para confirmar · ☰ ' + (m.volta === 'primeira' ? 'aceita' : 'desfaz e volta') : '↑ ↓ escolher (muda na hora) · E confirmar · Esc ' + (m.volta === 'primeira' ? 'aceitar' : 'desfazer e voltar'), W / 2, H - 20);
  };

  // ---------- instalação ----------
  GR.instala = function () {
    if (GR._ok) return true;
    if (!V.ui || !V.ui.MENUS || !V.game) return false;
    GR._ok = true;
    V.ui.MENUS.graficos = { update: (G, m) => GR.menuUpdate(G, m), draw: (ctx, G, m) => GR.menuDraw(ctx, G, m) };
    GR.aplica();
    // primeira abertura: depois do aviso de saúde, a escolha do modo gráfico (e então o ajuste de imagem, se for o caso)
    const IM = V.imagem;
    if (IM && IM.update) {
      const up = IM.update;
      IM.update = function (G, dt) {
        const antes = G.scene, r = up.apply(this, arguments);
        if (antes === 'aviso' && G.scene === 'title' && !GR.salvo) {
          const depois = G.menu && G.menu.type === 'imagem' ? G.menu : null;
          GR.abre('primeira', depois);
        }
        return r;
      };
    }
    return true;
  };
  (function tenta(n) { if (!GR.instala() && n < 200) setTimeout(() => tenta(n + 1), 100); })(0);
})((window.V = window.V || {}));
