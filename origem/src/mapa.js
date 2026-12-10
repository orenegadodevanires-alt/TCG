(function (V) {
  'use strict';
  // Mapa do mundo (pedido do autor): Rayden entrega o mapa no primeiro encontro, na fogueira, no fim do
  // Campo de Descarte (etapa 10). Tecla N, botão "Mapa" no toque.
  //  - cada cenário é um ponto, em colunas pelos capítulos (idade de Zero); as linhas são as passagens reais
  //    entre as salas; só aparece o que Zero já visitou, e os vizinhos como "?";
  //  - Zero pisca onde está; a estrela marca o objetivo da história; "!" marca missões ativas;
  //  - à direita, o check-in de missões: ☐/☑ de cada objetivo das missões do lugar escolhido, ou de todas
  //    (Chute alterna), com o progresso.
  const MP = (V.mapa = {});
  const U = V.ui, I = V.input;

  // ---------- grafo dos cenários ----------
  let cache = null;
  MP.grafo = function () {
    if (cache) return cache;
    const R = V.ROOMS, salas = {}, lig = new Set(), nomes = {};
    for (const c of V.CENARIOS || []) nomes[c.n] = c.title;
    for (const id in R) { const s = R[id].scenario; if (s == null) continue; (salas[s] = salas[s] || []).push(id); }
    for (const id in R) for (const e of R[id].entities) {
      const to = e.to && R[e.to]; if (!to || to.scenario == null || R[id].scenario == null || to.scenario === R[id].scenario) continue;
      const a = Math.min(to.scenario, R[id].scenario), b = Math.max(to.scenario, R[id].scenario); lig.add(a + '-' + b);
    }
    // capítulo de cada cenário: o do roteiro (1–16) ou o da etapa em que ele abre (17–64)
    const cap = {}, ordem = ['I', 'II', 'III', 'IV', 'V', 'FINAL'];
    for (const s of (V.ROTEIRO.scenarios || [])) cap[s.n] = s.chapter;
    for (const c of V.CENARIOS || []) if (!cap[c.n]) { const st = V.ROTEIRO.steps.find((x) => x.n === c.passo) || V.ROTEIRO.steps[0]; cap[c.n] = st.chapter; }
    const nos = Object.keys(salas).map(Number).filter((n) => nomes[n] || n <= 16).sort((a, b) => a - b);
    // posição: coluna por capítulo; capítulo cheio vira duas subcolunas
    const col = {}; for (const n of nos) (col[cap[n] || 'I'] = col[cap[n] || 'I'] || []).push(n);
    const pos = {}; let cx = 0; const colunas = [];
    for (const c of ordem) {
      const L = (col[c] || []).sort((a, b) => ((V.CENARIOS.find((x) => x.n === a) || {}).passo || a) - ((V.CENARIOS.find((x) => x.n === b) || {}).passo || b));
      if (!L.length) continue;
      const sub = L.length > 11 ? 2 : 1, porSub = Math.ceil(L.length / sub);
      L.forEach((n, i) => { pos[n] = { c: cx + Math.floor(i / porSub), r: i % porSub, linhas: porSub }; });
      colunas.push({ cap: c, de: cx, ate: cx + sub - 1 }); cx += sub;
    }
    cache = { salas, nomes, lig: [...lig].map((k) => k.split('-').map(Number)), cap, pos, colunas, ncol: cx, nos };
    return cache;
  };
  MP.visitado = (S, n) => (MP.grafo().salas[n] || []).some((id) => S.visitas && S.visitas[id]);
  MP.visivel = function (S, n) {
    if (MP.visitado(S, n)) return 2;
    return MP.grafo().lig.some(([a, b]) => (a === n && MP.visitado(S, b)) || (b === n && MP.visitado(S, a))) ? 1 : 0;
  };
  // onde fica cada missão
  MP.cenarioDaMissao = function (id) {
    const d = V.MISSOES[id]; if (!d) return null; const R = V.ROOMS;
    if (d.sala && R[d.sala]) return R[d.sala].scenario;
    // objetivo preso a uma sala (caça: o alvo é a espécie, não um id de entidade) vale antes do alvo e da etapa
    for (const o of d.objetivos || []) if (o.sala && R[o.sala]) return R[o.sala].scenario;
    for (const o of d.objetivos || []) if (o.alvo) for (const sid in R) if (R[sid].entities.some((e) => e.id === o.alvo)) return R[sid].scenario;
    if (d.ferreiro) { for (const sid in R) if (R[sid].entities.some((e) => e.loja === d.ferreiro || (e.faz && e.faz.encomendas === d.ferreiro))) return R[sid].scenario; }
    if (d.entre) { const st = V.ROTEIRO.steps.find((x) => x.n === d.entre[0]); if (st) return st.scenario; }
    return null;
  };
  MP.missoes = function (S, n) {
    return (V.missoes ? V.missoes.lista(S) : []).filter((x) => n == null || MP.cenarioDaMissao(x.id) === n);
  };
  MP.objetivoHistoria = (S) => { const st = V.ROTEIRO.steps.find((x) => x.n === S.step); return st ? st.scenario : null; };

  // ---------- dar o mapa ----------
  MP.tem = (S) => !!(S && S.flags && (S.flags.mapa || ((S.step || 0) >= 11 && S.flags.rayden) || (S.step || 0) >= 41));
  MP.da = function (G) { const f = G.S.flags; if (f.mapa) return; f.mapa = true; G.toast('Mapa de Rayden: tecla N (ou botão Mapa).'); };

  // ---------- tela ----------
  const AREA = { x: 40, y: 78, w: 560, h: 384 };
  const xy = (p, g) => ({ x: AREA.x + 30 + p.c * ((AREA.w - 60) / Math.max(1, g.ncol - 1)) + (p.r % 2 ? 12 : -12) * (g.ncol > 1 ? 1 : 0), y: AREA.y + 34 + (p.r + 0.5) * ((AREA.h - 50) / p.linhas) });
  // toque: tocar num ponto escolhe o lugar (o mesmo m.sel que as setas mudam)
  MP.toqueNo = function (k, m, n, p) { k.zona(p.x - 16, p.y - 16, 32, 32, () => { if (m.sel !== n) { m.sel = n; m.idx = 0; } }, 'no:' + n); };
  MP.abre = function (G) {
    if (!MP.tem(G.S)) { G.toast('Zero ainda não tem um mapa.'); return; }
    const g = MP.grafo(), aqui = G.room && G.room.scenario;
    G.menu = { type: 'mapa', sel: g.nos.includes(aqui) ? aqui : g.nos[0], todas: false, idx: 0 }; if (V.audio) V.audio.play('ui');
  };
  U.MENUS.mapa = {
    update(G, m) {
      const S = G.S, g = MP.grafo();
      if (I.pressed('pause') || I.pressed('mapa')) { I.consume('pause'); I.consume('mapa'); G.menu = null; return; }
      if (I.pressed('kick')) { I.consume('kick'); m.todas = !m.todas; m.idx = 0; V.audio.play('ui'); }
      const dir = I.pressed('left') ? [-1, 0] : I.pressed('right') ? [1, 0] : I.pressed('up') ? [0, -1] : I.pressed('down') ? [0, 1] : null;
      if (dir) {
        const a = xy(g.pos[m.sel], g); let best = m.sel, bs = 1e9;
        for (const n of g.nos) {
          if (n === m.sel || !MP.visivel(S, n)) continue;
          const b = xy(g.pos[n], g), vx = b.x - a.x, vy = b.y - a.y, p = vx * dir[0] + vy * dir[1]; if (p <= 2) continue;
          const sc = p + 2.2 * Math.abs(dir[0] ? vy : vx); if (sc < bs) { bs = sc; best = n; }
        }
        if (best !== m.sel) { m.sel = best; m.idx = 0; V.audio.play('ui'); }
      }
    },
    draw(ctx, G, m, k) {
      const S = G.S, g = MP.grafo(), W = V.W, H = V.H, t = G.time || 0, aqui = G.room && G.room.scenario, hist = MP.objetivoHistoria(S);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 20, 20, W - 40, H - 40, 0.96);
      ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Mapa de Rayden', 40, 54);
      ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12); ctx.fillText('rabiscado a carvão; Zero vai completando por onde passa', 220, 53);
      // papel
      ctx.fillStyle = 'rgba(70,52,32,0.35)'; ctx.fillRect(AREA.x, AREA.y, AREA.w, AREA.h); ctx.strokeStyle = 'rgba(176,138,58,0.35)'; ctx.strokeRect(AREA.x + 0.5, AREA.y + 0.5, AREA.w - 1, AREA.h - 1);
      for (const c of g.colunas) {
        const x0 = xy({ c: c.de, r: 0, linhas: 1 }, g).x, x1 = xy({ c: c.ate, r: 0, linhas: 1 }, g).x;
        ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(11, 'bold'); ctx.textAlign = 'center';
        const CAP = { I: '6 anos', II: '7 anos', III: '8 anos', IV: '9 anos', V: '10 anos', FINAL: 'Coliseu' };
        if (V.ROTEIRO.chapters.some((ch) => ch.id === c.cap)) ctx.fillText(CAP[c.cap] || c.cap, (x0 + x1) / 2, AREA.y + 16);
      }
      // ligações
      ctx.lineWidth = 1.5;
      for (const [a, b] of g.lig) {
        const va = MP.visivel(S, a), vb = MP.visivel(S, b); if (!va || !vb || (va < 2 && vb < 2)) continue;
        const pa = xy(g.pos[a], g), pb = xy(g.pos[b], g); ctx.strokeStyle = va === 2 && vb === 2 ? 'rgba(201,184,138,0.55)' : 'rgba(201,184,138,0.2)';
        ctx.setLineDash(va === 2 && vb === 2 ? [] : [4, 4]); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
      ctx.setLineDash([]);
      // pontos
      const rot = [];
      for (const n of g.nos) {
        const v = MP.visivel(S, n); if (!v) continue;
        const p = xy(g.pos[n], g), sel = n === m.sel, at = MP.missoes(S, n), ativas = at.filter((x) => x.st === 'ativa').length;
        ctx.fillStyle = v === 2 ? (n === aqui ? '#e8c040' : '#c9b88a') : 'rgba(150,130,100,0.5)';
        ctx.beginPath(); ctx.arc(p.x, p.y, sel ? 7 : 5, 0, 7); ctx.fill();
        if (n === aqui) { ctx.strokeStyle = 'rgba(232,192,64,' + (0.5 + 0.5 * Math.sin(t * 5)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, 7); ctx.stroke(); }
        if (sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.stroke(); }
        if (v === 1) { ctx.fillStyle = '#c9b88a'; ctx.font = k.font(10, 'bold'); ctx.textAlign = 'center'; ctx.fillText('?', p.x, p.y + 3.5); }
        if (n === hist && v) { ctx.fillStyle = '#ffd860'; ctx.font = k.font(14, 'bold'); ctx.textAlign = 'center'; ctx.fillText('★', p.x + 11, p.y - 6); }
        if (ativas && v === 2) { ctx.fillStyle = '#e0584a'; ctx.font = k.font(11, 'bold'); ctx.textAlign = 'center'; ctx.fillText('!', p.x - 10, p.y - 6); }
        if (v === 2 && (sel || n === aqui)) rot.push([n, p, sel]);
        MP.toqueNo(k, m, n, p);
      }
      for (const [n, p, sel] of rot) { ctx.fillStyle = '#efe4c8'; ctx.font = k.font(11, sel ? 'bold' : ''); const nm = g.nomes[n] || ('Cenário ' + n), lw = ctx.measureText(nm).width; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(20,14,8,0.75)'; const lx = Math.max(AREA.x + 2, Math.min(AREA.x + AREA.w - lw - 6, p.x - lw / 2)); ctx.fillRect(lx - 3, p.y + 10, lw + 6, 14); ctx.fillStyle = '#efe4c8'; ctx.fillText(nm, lx, p.y + 21); }
      // legenda
      ctx.textAlign = 'left'; ctx.font = k.font(11); ctx.fillStyle = '#8a7a5a';
      ctx.fillText('●  Zero está aqui    ★ objetivo da história    ! missão ativa    ? ainda não explorado', AREA.x, AREA.y + AREA.h + 18);
      // check-in de missões
      const px = AREA.x + AREA.w + 20, pw = W - 60 - px; let y = AREA.y + 4;
      const vis = MP.visivel(S, m.sel) === 2, nome = vis ? g.nomes[m.sel] || 'Cenário ' + m.sel : '?';
      ctx.fillStyle = '#efe4c8'; ctx.font = k.font(15, 'bold');
      for (const l of k.wrap(ctx, m.todas ? 'Todas as missões' : nome, pw).slice(0, 2)) { ctx.fillText(l, px, y + 12); y += 18; }
      const L = m.todas ? MP.missoes(S, null) : vis ? MP.missoes(S, m.sel) : [];
      const feitas = MP.missoes(S, null).filter((x) => x.st === 'feita').length, total = V.missoes ? V.missoes.total() : 0;
      ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(11); ctx.fillText('Missões feitas: ' + feitas + '/' + total + (m.todas ? '' : ' · aqui: ' + L.length), px, y + 10); y += 22;
      if (!L.length) { ctx.fillStyle = '#6a5a40'; ctx.font = k.font(12); ctx.fillText(vis ? 'Nenhuma missão conhecida aqui.' : 'Lugar ainda não explorado.', px, y + 10); }
      for (const it of L) {
        if (y > AREA.y + AREA.h - 20) { ctx.fillStyle = '#6a5a40'; ctx.font = k.font(11); ctx.fillText('…', px, y + 8); break; }
        const feita = it.st === 'feita';
        ctx.fillStyle = feita ? '#7fa06a' : it.d.obrig ? '#e8c070' : '#d9c9a3'; ctx.font = k.font(12, 'bold');
        ctx.fillText((feita ? '☑ ' : '☐ ') + it.d.titulo + (it.d.obrig ? '  (obrigatória)' : ''), px, y + 10); y += 16;
        if (!feita) for (const o of it.d.objetivos || []) {
          const ok = ((it.m.prog || {})[o.id] || 0) >= (o.n || 1); ctx.fillStyle = ok ? '#7fa06a' : '#b8a98a'; ctx.font = k.font(11);
          const tx = (ok ? '  ✓ ' : '  · ') + (o.texto || o.id) + ((o.n || 1) > 1 ? ' ' + ((it.m.prog || {})[o.id] || 0) + '/' + o.n : '');
          for (const l of k.wrap(ctx, tx, pw - 6).slice(0, 2)) { ctx.fillText(l, px, y + 9); y += 14; }
          if (y > AREA.y + AREA.h - 20) break;
        }
        y += 4;
      }
      ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12); ctx.fillText(k.toque() ? 'Toque num lugar para escolher · Todas/Daqui troca as missões · ☰ fecha' : '← → ↑ ↓ escolher lugar · Chute: missões daqui / todas · N ou Esc fechar', 40, H - 38);
      // o Chute (missões daqui / todas) some com o menu aberto no toque: botões que dão o mesmo aperto
      if (k.toque()) { k.botao(ctx, W - 300, H - 60, 110, 30, m.todas ? 'Daqui' : 'Todas', () => k.pulso('kick'), { fonte: 13 }); k.botao(ctx, W - 180, H - 60, 110, 30, 'Fechar', () => k.pulso('pause'), { fonte: 13 }); }
    },
  };

  MP.instala = function () {
    if (MP._ok) return; MP._ok = true;
    if (!I.map.mapa) I.map.mapa = ['KeyN']; if (!I.actions.includes('mapa')) I.actions.push('mapa');
    // Rayden entrega o mapa no primeiro encontro (fim do Campo de Descarte)
    const ev = V.EVENTS.rayden_encontro;
    if (ev) V.EVENTS.rayden_encontro = function (G2) {
      ev(G2); const d = G2.dialog;
      if (d && d.lines) { d.lines.push({ who: 'Rayden', text: 'E leva isto. Um mapa velho, de carvão. Marquei a fogueira, a Garganta e a aldeia. O resto você risca sozinho.' }); const cb = d.cb; d.cb = () => { if (cb) cb(); MP.da(G2); }; }
      else MP.da(G2);
    };
    // salvamentos de depois do encontro: o mapa já é dele
    // salvamentos de depois do encontro: o mapa já é dele (calculado, sem mudar o estado ao carregar)
  };
})((window.V = window.V || {}));
