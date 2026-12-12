(function (V) {
  'use strict';
  // Fendas das áreas de caça (pedidos do autor, 14/11). O portal roxo é uma Fenda: a passagem por onde os demônios
  // atravessam para o nosso mundo, e é dela que vêm as criaturas da área de caça (é ali que Zero sobe de nível).
  //  - A Fenda solta criaturas O TEMPO TODO, com Zero perto ou fora da tela, até a área voltar à população dela: dá para
  //    chegar e ver uma saindo, ou chegar e encontrar as que já saíram, matar e esperar a próxima.
  //  - Cada Fenda abre com uma LEVA (6 a 8 criaturas). Quando Zero mata a leva inteira, ela se fecha e, pouco depois,
  //    abre noutro ponto bom do mapa, com leva nova.
  //  - A criatura sai pequena e translúcida no meio do oval, cresce e desce até o chão; nesse tempo não ataca nem apanha.
  //  - Chefes não saem de Fenda: atravessaram há muito tempo, têm lugar fixo e hibernam (gigantes.js), por isso
  //    pegam Zero de surpresa.
  //  - Toda a reposição da área (caça contínua de mapas_grandes) passa pelas Fendas.
  const F = (V.fendas = {});
  const T = V.TILE || 48;
  const FW = 89, FH = 128, COLS = 4, N = 12, FMS = 83, ESC = 2, BASE = 116;   // folha 4x3 (PixelLab, visão de frente); BASE = pé do oval no quadro
  F.EMERGE = 1.15;          // segundos saindo do portal
  F.RITMO = [4, 7];         // segundos entre uma criatura e a próxima, enquanto a área estiver abaixo da população
  F.LEVA = [6, 8];          // criaturas por abertura
  F.REABRE = [12, 22];      // segundos fechada antes de abrir noutro lugar
  F.ABRE = 1.1; F.FECHA = 1.2;
  let img = null;
  const folha = () => { if (!img) { img = new Image(); img.decoding = 'async'; img.src = 'assets/fx/fenda_portal.png'; } return img; };
  const caca = (R) => !!(V.mapasGrandes && V.mapasGrandes.ehCaca(R));
  const comum = (k, e) => !!(V.mapasGrandes && V.mapasGrandes.comum(V.ENEMIES[k], e || { kind: k }));
  const CHAO = 10 * T;
  const entre = (a) => a[0] + Math.random() * (a[1] - a[0]);
  const ondaAtiva = (G) => G.ents.some((e) => e.kind === 'onda' && e.i >= 0 && !e.fim);   // durante uma defesa do Dossiê, só as ondas dela

  // ---------- onde pode ficar ----------
  const livre = (R, tx) => R.grid[10] && R.grid[10][tx] === 1 && [9, 8, 7, 6, 5, 4].every((y) => R.grid[y] && R.grid[y][tx] === 0);
  const serve = (R, tx) => {
    if (!(tx > 6 && tx < R.w - 7) || ![-4, -3, -2, -1, 0, 1, 2, 3, 4].every((k) => livre(R, tx + k))) return false;
    for (const k in R.spawns || {}) if (Math.abs(R.spawns[k].tx - tx) < 16) return false;
    for (const d of R.entities) {
      if (d.tx == null) continue;
      const dist = Math.abs(d.tx - tx);
      if (d.type === 'enemy' && V.ehChefe && V.ehChefe(V.ENEMIES[d.kind]) && dist < 22) return false;
      if (dist < 9 && (d.to || /door|exit|fogueira|water|sign|onda|fenda|runa|npc|chest|bau|item|cooking|altar|ponto|quadro/.test(d.type || ''))) return false;
      if (d.type === 'enemy' && (d.se || !comum(d.kind, d)) && dist < 9) return false;
    }
    return true;
  };
  // todos os pontos bons do mapa (separados por 20 colunas): onde a Fenda pode abrir
  F.pontos = function (R) {
    if (R._fendaPts) return R._fendaPts;
    const out = []; if (!R.grid || !caca(R)) return (R._fendaPts = out);
    for (let tx = 7; tx < R.w - 7; tx++) if (serve(R, tx) && (!out.length || tx - out[out.length - 1] >= 20)) out.push(tx);
    return (R._fendaPts = out);
  };
  // onde as Fendas abrem ao entrar: no miolo (duas nos mapas compridos)
  F.lugares = function (R) {
    if (R._fendas) return R._fendas;
    const pts = F.pontos(R), out = [];
    for (const a of R.w > 230 ? [0.36, 0.7] : [0.52]) {
      const c = R.w * a, p = pts.filter((x) => !out.some((y) => Math.abs(x - y) < 40)).sort((x, y) => Math.abs(x - c) - Math.abs(y - c))[0];
      if (p != null && Math.abs(p - c) < R.w * 0.22) out.push(p);
    }
    return (R._fendas = out);
  };

  // ---------- o portal ----------
  // fase: 'abrindo' -> 'aberta' (soltando a leva) -> 'fechando' -> 'fechada' (esperando para abrir noutro lugar)
  V.KINDS.portal_fenda = {
    make(d) { return { id: d.id, x: (d.tx + 0.5) * T, y: d.ty * T, tx: d.tx, t: (d.tx * 0.37) % 1, carga: 0, espera: [], cd: d.cd != null ? d.cd : 1.5, w: 2, h: 2, soltou: 0, mortos: 0, leva: Math.round(entre(F.LEVA)), fase: d.fase || 'aberta', ft: 0, k: d.fase === 'abrindo' ? 0 : 1 }; },
    update(dt, G) {
      this.t += dt; this.ft += dt; this.carga = Math.max(0, this.carga - dt);
      if (this.fase === 'abrindo') { this.k = Math.min(1, this.ft / F.ABRE); if (this.k >= 1) { this.fase = 'aberta'; this.ft = 0; } return; }
      if (this.fase === 'fechando') { this.k = Math.max(0, 1 - this.ft / F.FECHA); if (this.k <= 0) { this.fase = 'fechada'; this.ft = 0; this.reabre = entre(F.REABRE); } return; }
      if (this.fase === 'fechada') { if (this.ft >= this.reabre) F.muda(G, this); return; }
      // aberta: a leva toda morta -> fecha
      if (this.soltou >= this.leva && this.mortos >= this.leva) { this.fase = 'fechando'; this.ft = 0; F.stats.fechou++; if (F.visivel(this)) { V.audio && V.audio.play('growl'); G.shake && G.shake(0.2); } return; }
      this.cd -= dt; if (this.cd > 0 || this.soltou >= this.leva || ondaAtiva(G)) return;
      const P = G.player; if (P && Math.abs(P.x + P.w / 2 - this.x) < T * 1.6) { this.cd = 1; return; }   // não nasce dentro de Zero
      if (!this.espera.length && F.vivos(G) >= F.pop(G)) {                                                // a área está cheia
        if (this.soltou >= 3 && this.mortos >= this.soltou) this.leva = this.soltou;                       // e o que saiu dela já morreu: a leva acaba aqui
        this.cd = 2; return;
      }
      const f = this.espera.shift() || F.sorteia(G, this);
      if (f && F.solta(G, this, f.kind, f.home)) this.cd = entre(F.RITMO); else this.cd = 3;
    },
    draw(ctx, cam) {
      if (this.k <= 0) return;
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); if (x < -240 || x > V.W + 240) return;
      const im = folha(), kk = (this.fase === 'aberta' ? 1 : 1 - Math.pow(1 - this.k, 2)), ky = 1 + this.carga * 0.09;
      const w = FW * ESC * kk * ky, h = FH * ESC * ky * (0.15 + 0.85 * kk), top = y - 6 - BASE * ESC * ky * (0.15 + 0.85 * kk) - (1 - kk) * 70;
      ctx.save();
      const pul = (0.75 + Math.sin(this.t * 2.6) * 0.12 + this.carga * 0.5) * kk;
      let g = ctx.createRadialGradient(x, y - 2, 4, x, y - 2, 120); g.addColorStop(0, 'rgba(176,90,255,' + (0.42 * pul).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,30,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 2, 120, 16, 0, 0, 7); ctx.fill();
      g = ctx.createRadialGradient(x, top + h * 0.46, 10, x, top + h * 0.46, 170); g.addColorStop(0, 'rgba(150,70,240,' + (0.3 * pul).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,10,110,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 170, top + h * 0.46 - 170, 340, 340);
      if (im.complete && im.naturalWidth) {
        const f = Math.floor(this.t * 1000 / FMS) % N; ctx.imageSmoothingEnabled = false;
        ctx.drawImage(im, (f % COLS) * FW, Math.floor(f / COLS) * FH, FW, FH, Math.round(x - w / 2), Math.round(top), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
      } else {                                                                         // a folha ainda carregando: um oval roxo no lugar
        ctx.strokeStyle = 'rgba(220,170,255,0.9)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(x, top + h / 2, Math.max(1, w * 0.36), Math.max(1, h * 0.45), 0, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(120,50,200,0.55)'; ctx.fill();
      }
      ctx.restore();
    },
  };
  F.visivel = (f) => { const c = V.game && V.game.cam; return !c || (f.x > c.x - 160 && f.x < c.x + V.W + 160); };

  // ---------- contas da área ----------
  F.pop = (G) => G.room.entities.filter((d) => d.type === 'enemy' && comum(d.kind, d)).length;
  F.vivos = (G) => G.ents.filter((e) => e.type === 'enemy' && !e.dead && comum(e.kind, e)).length;
  F.daSala = (G) => G.ents.filter((e) => e.kind === 'portal_fenda');
  F.sorteia = function (G, fenda) {
    const MG = V.mapasGrandes, R = G.room;
    const i = MG ? MG.fila.findIndex((f) => f.sala === R.id) : -1;          // primeiro, as que morreram (mesmo tipo, mesmo trecho)
    if (i >= 0) { const f = MG.fila.splice(i, 1)[0]; return { kind: f.kind, home: f.x }; }
    const kinds = R.entities.filter((d) => d.type === 'enemy' && comum(d.kind, d)).map((d) => d.kind);
    if (!kinds.length) return null;
    return { kind: kinds[Math.floor(Math.random() * kinds.length)], home: fenda.x + (Math.random() < 0.5 ? -1 : 1) * T * (4 + Math.random() * 16) };
  };

  // ---------- uma criatura atravessa ----------
  F.n = 0; F.stats = { saiu: 0, foraDaTela: 0, fechou: 0, abriu: 0 };
  F.solta = function (G, fenda, kind, home) {
    if (!comum(kind)) return null;                                                     // chefe não sai de Fenda: ele já está aqui, dormindo
    const R = G.room, e = new V.Enemy({ id: R.id + '_fd' + (F.n++), kind, tx: Math.floor(fenda.x / T), ty: 10 }, G);
    e.x = fenda.x - e.w / 2; e.y = CHAO - e.h; e.vx = 0; e.vy = 0;
    e.daFenda = F.EMERGE; e.fendaX = fenda.x; e.fendaDe = fenda.id;
    e.fendaDir = (home != null ? home : fenda.x + 1) >= fenda.x ? 1 : -1; e.face = e.fendaDir;
    if (home != null) e.home = home;
    G.ents.push(e); fenda.carga = 0.9; fenda.soltou++; F.stats.saiu++;
    if (F.visivel(fenda)) {
      if (V.fx) for (let i = 0; i < 14; i++) V.fx.emit('mote', fenda.x + (Math.random() - 0.5) * 90, CHAO - 60 - Math.random() * 150, { c: '200,140,255' });
      if (V.audio) V.audio.play('growl', { ent: e });
    } else F.stats.foraDaTela++;
    return e;
  };
  // a leva morreu: a Fenda fecha e abre noutro ponto bom, longe de onde estava e da outra Fenda
  F.muda = function (G, fenda) {
    const R = G.room, pts = F.pontos(R), outras = F.daSala(G).filter((f) => f !== fenda).map((f) => f.tx);
    const cand = pts.filter((tx) => Math.abs(tx - fenda.tx) >= 30 && outras.every((o) => Math.abs(tx - o) >= 40));
    const tx = cand.length ? cand[Math.floor(Math.random() * cand.length)] : fenda.tx;
    Object.assign(fenda, { tx, x: (tx + 0.5) * T, fase: 'abrindo', ft: 0, k: 0, soltou: 0, mortos: 0, leva: Math.round(entre(F.LEVA)), cd: F.ABRE + 1, espera: [] });
    F.stats.abriu++;
  };

  // ---------- montar a sala ----------
  F.povoa = function (G) {
    const R = G.room; if (!R || !caca(R)) return;
    const lugares = F.lugares(R); if (!lugares.length) return;
    const P = G.player, px = P ? P.x + P.w / 2 : -1e9;
    const fs = lugares.map((tx, i) => { const e = V.makeEntity({ type: 'portal_fenda', id: 'fenda_' + R.id + '_' + i, tx, ty: 10, cd: 1.5 + i * 2 }, G); G.ents.unshift(e); return e; });   // atrás das criaturas
    // as primeiras criaturas perto da Fenda ainda não atravessaram: são as primeiras a sair
    for (const f of fs) {
      const perto = G.ents.filter((e) => e.type === 'enemy' && !e.dead && !e.se && !e.emboscada && comum(e.kind, e) && Math.abs(e.cx() - f.x) < 30 * T && Math.abs(e.cx() - px) > 14 * T)
        .sort((a, b) => Math.abs(a.cx() - f.x) - Math.abs(b.cx() - f.x)).slice(0, 2);
      for (const e of perto) { f.espera.push({ kind: e.kind, home: e.home != null ? e.home : e.cx() }); G.ents.splice(G.ents.indexOf(e), 1); }
    }
  };

  F.instala = function () {
    const G = V.game; if (!G || F._ok) return; F._ok = true;
    const lr = G.loadRoom; G.loadRoom = function () { const r = lr.apply(this, arguments); try { F.povoa(G); } catch (e) { console.error(e); } return r; };
    if (V.estado) V.estado.on('matou', (G2, d) => {
      const e = d.e || G2.ents.find((x) => x.id === d.id); if (!e || !e.fendaDe) return;
      const f = G2.ents.find((x) => x.kind === 'portal_fenda' && x.id === e.fendaDe); if (f) f.mortos++;
    });
    const EP = V.Enemy.prototype;
    // saindo do portal: sem IA, sem golpe e sem tomar golpe; anda do centro do portal para o lado de casa
    const up = EP.update; EP.update = function (dt, G2) {
      if (this.daFenda > 0 && !this.dead) {
        this.daFenda -= dt; this.t += dt; this.st = 0; this.state = 'notice'; this.vx = 0; this.vy = 0;
        const p = 1 - Math.max(0, this.daFenda) / F.EMERGE;
        this.x = this.fendaX - this.w / 2 + this.fendaDir * p * 46; this.y = CHAO - this.h;
        if (Math.random() < dt * 20 && V.fx && F.visivel(this)) V.fx.emit('mote', this.cx() + (Math.random() - 0.5) * this.w, this.y + Math.random() * this.h, { c: '190,120,255' });
        if (this.daFenda <= 0) { this.daFenda = 0; this.state = 'patrol'; this.st = 0; }
        return;
      }
      return up.apply(this, arguments);
    };
    const tk = EP.take; EP.take = function () { if (this.daFenda > 0) return false; return tk.apply(this, arguments); };
    const db = EP.drawBase; EP.drawBase = function (ctx, cam) {
      if (!(this.daFenda > 0)) return db.apply(this, arguments);
      const p = 1 - this.daFenda / F.EMERGE, s = 0.22 + 0.78 * (1 - Math.pow(1 - p, 2.2));
      const fx = this.cx() - cam.x, fy = this.y + this.h - cam.y, sobe = (1 - p) * 96;   // nasce no meio do oval e desce até o chão
      ctx.save(); ctx.translate(fx, fy - sobe); ctx.scale(s, s); ctx.translate(-fx, -fy);
      ctx.globalAlpha *= Math.min(1, 0.25 + p * 1.4);
      try { db.apply(this, arguments); } finally { ctx.restore(); }
    };
    // com Fenda na sala, a reposição é toda dela (F.sorteia consome a fila de mortas); sem Fenda, segue como antes
    const MG = V.mapasGrandes;
    if (MG && MG.renasce) { const rn = MG.renasce; MG.renasce = function (G2) { if (G2.room && F.daSala(G2).length) return; return rn.apply(this, arguments); }; }
    // a luz roxa entra no sistema de luz
    const ga = V.fx.gatherLights; V.fx.gatherLights = function (G2, cam) {
      const L = ga.apply(this, arguments);
      for (const e of G2.ents) if (e.kind === 'portal_fenda' && e.k > 0 && e.x > cam.x - 420 && e.x < cam.x + V.W + 420) L.push({ x: e.x, y: e.y - 120, r: 380 * e.k * (1 + e.carga * 0.4), s: e.k, c: '170,90,255', fl: 0 });
      return L;
    };
  };
})((window.V = window.V || {}));
