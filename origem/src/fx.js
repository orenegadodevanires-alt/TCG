(function (V) {
  'use strict';
  // Atmosfera: iluminação dinâmica (luz e sombra de verdade), partículas, névoa, sombras projetadas e efeitos de impacto.
  // Tudo é desenhado por código (sem arquivos): quando houver arte própria, estas camadas continuam por cima dela.
  const W = V.W, H = V.H, T = V.TILE;
  const FX = (V.fx = { parts: [], cap: 700, lights: [], flick: 0, t: 0, hitStop: 0, bigShake: 0 });
  const rnd = Math.random;

  // ---------- partículas ----------
  // tipos: dust (poeira de passos/pouso), sand (areia soprada), spark (brasa que sobe), drip (gota), mote (poeira no ar), hit (faísca de golpe), blood (gotas escuras), smoke (fumaça), splash
  FX.emit = function (kind, x, y, o) {
    o = o || {}; const n = o.n || 1, P = FX.parts;
    for (let i = 0; i < n; i++) {
      if (P.length >= FX.cap) return;
      const p = { k: kind, x: x + (rnd() - 0.5) * (o.spread || 0), y, vx: 0, vy: 0, life: 1, max: 1, s: 3, c: o.c || null, g: 0, add: false };
      if (kind === 'dust') { p.vx = (rnd() - 0.5) * 90 + (o.vx || 0); p.vy = -10 - rnd() * 40; p.life = p.max = 0.45 + rnd() * 0.35; p.s = 4 + rnd() * 5; p.g = 20; p.c = o.c || '176,142,98'; }
      else if (kind === 'sand') { p.vx = -(60 + rnd() * 120) * (o.dir || 1); p.vy = -5 + rnd() * 20; p.life = p.max = 1.2 + rnd() * 1.2; p.s = 1.5 + rnd() * 2; p.c = o.c || '190,150,96'; }
      else if (kind === 'spark') { p.vx = (rnd() - 0.5) * 30; p.vy = -30 - rnd() * 60; p.life = p.max = 0.8 + rnd() * 1.1; p.s = 1 + rnd() * 1.8; p.add = true; p.c = o.c || '255,170,70'; p.g = -4; }
      else if (kind === 'drip') { p.vy = 40; p.life = p.max = 2; p.s = 2; p.g = 900; p.c = o.c || '150,170,190'; p.vx = 0; }
      else if (kind === 'splash') { p.vx = (rnd() - 0.5) * 80; p.vy = -60 - rnd() * 60; p.life = p.max = 0.35; p.s = 1.6; p.g = 700; p.c = o.c || '150,170,190'; }
      else if (kind === 'mote') { p.vx = (rnd() - 0.5) * 12; p.vy = (rnd() - 0.5) * 10; p.life = p.max = 3 + rnd() * 3; p.s = 1 + rnd() * 1.4; p.add = true; p.c = o.c || '230,200,150'; }
      else if (kind === 'hit') { const a = (o.dir ? (o.dir > 0 ? 0 : Math.PI) : rnd() * 6.28) + (rnd() - 0.5) * 1.6; const sp = 120 + rnd() * 220; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 60; p.life = p.max = 0.22 + rnd() * 0.18; p.s = 2 + rnd() * 2; p.add = true; p.c = o.c || '255,230,170'; p.g = 500; }
      else if (kind === 'blood') { const a = (o.dir ? (o.dir > 0 ? 0.2 : Math.PI - 0.2) : rnd() * 6.28) + (rnd() - 0.5) * 1.2; const sp = 80 + rnd() * 200; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 120; p.life = p.max = 0.5 + rnd() * 0.5; p.s = 1.5 + rnd() * 2; p.g = 900; p.c = o.c || '120,14,18'; }
      else if (kind === 'pegada') { p.vx = 0; p.vy = 0; p.life = p.max = 5 + rnd() * 3; p.s = o.s || 7; p.c = o.c || '60,42,26'; p.g = 0; p.face = o.face || 1; }
      else if (kind === 'smoke') { p.vx = (rnd() - 0.5) * 14; p.vy = -22 - rnd() * 24; p.life = p.max = 1.2 + rnd() * 1.2; p.s = 8 + rnd() * 8; p.c = o.c || '40,34,34'; }
      P.push(p);
    }
  };

  FX.update = function (dt, G) {
    FX.t += dt;
    FX.hitStop = Math.max(0, FX.hitStop - dt); FX.bigShake = Math.max(0, FX.bigShake - dt);
    const room = G.room, P = G.player, cam = G.cam;
    // lampejos de luz (chama): ruído suave
    FX.flick = Math.sin(FX.t * 13) * 0.04 + Math.sin(FX.t * 7.3 + 1.7) * 0.05 + (rnd() - 0.5) * 0.05;
    // partículas ambientais perto da câmera
    if (room && cam) {
      const sx = cam.x, sy = cam.y;
      if (room.torchMode || room.dust) { if (rnd() < dt * 5) FX.emit('mote', sx + rnd() * W, sy + 60 + rnd() * (H - 140)); }
      if (room.torchMode && rnd() < dt * 0.9) FX.emit('drip', sx + rnd() * W, sy + 100 + rnd() * 120);
      for (const e of G.ents) {
        if (e.x == null || e.x < sx - 100 || e.x > sx + W + 100) continue;
        if (e.kind === 'fogueira' && rnd() < dt * 14) FX.emit('spark', e.x + (rnd() - 0.5) * 22, e.y - 24);
        else if (e.kind === 'tocha' && rnd() < dt * 7) FX.emit('spark', e.x + (rnd() - 0.5) * 6, e.y - 4, { c: '255,190,90' });
        else if (e.kind === 'fogueira' && rnd() < dt * 3) FX.emit('smoke', e.x, e.y - 50);
      }
      // areia soprada pelo vento (por cima do desenho antigo de linhas)
      const wind = room.wind || 0;
      if (wind > 0.15 && room.theme !== 'interior' && rnd() < dt * (10 + wind * 40)) FX.emit('sand', sx + W + 20, sy + rnd() * H, { dir: 1 });
    }
    // gotas e demais
    for (let i = FX.parts.length - 1; i >= 0; i--) {
      const p = FX.parts[i];
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'mote') { p.vx += (rnd() - 0.5) * 20 * dt; p.vy += (rnd() - 0.5) * 20 * dt; }
      if (p.k === 'drip' && room && V.World.groundAt(room, p.x, p.y + 2)) { p.life = 0; FX.emit('splash', p.x, p.y, { n: 3 }); if (rnd() < 0.4 && Math.abs(p.x - (G.cam ? G.cam.x + W / 2 : 0)) < W) V.audio.play('drip'); }
      if (p.life <= 0) FX.parts.splice(i, 1);
    }
  };

  FX.drawParts = function (ctx, cam, add) {
    for (const p of FX.parts) {
      if (p.add !== add) continue;
      const x = p.x - cam.x, y = p.y - cam.y; if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      const a = Math.max(0, p.life / p.max);
      if (p.k === 'dust' || p.k === 'smoke') {
        const s = p.s * (p.k === 'smoke' ? 1 + (1 - a) * 1.6 : 1 + (1 - a) * 1.3);
        ctx.fillStyle = 'rgba(' + p.c + ',' + (a * (p.k === 'smoke' ? 0.22 : 0.4)) + ')'; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.28); ctx.fill();
      } else if (p.k === 'sand') {
        ctx.strokeStyle = 'rgba(' + p.c + ',' + (Math.min(1, a * 2) * 0.35) + ')'; ctx.lineWidth = p.s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 0.04, y - p.vy * 0.04); ctx.stroke();
      } else if (p.k === 'drip') {
        ctx.fillStyle = 'rgba(' + p.c + ',0.6)'; ctx.fillRect(x - 1, y - 4, 2, 6);
      } else if (p.k === 'pegada') {
        const a2 = Math.min(0.5, (p.life / p.max) * 0.5);
        ctx.fillStyle = 'rgba(' + p.c + ',' + a2 + ')';
        ctx.beginPath(); ctx.ellipse(x, y - 1, p.s * 0.5, p.s * 0.24, 0, 0, 6.28); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + p.face * p.s * 0.42, y - 2, p.s * 0.2, p.s * 0.16, 0, 0, 6.28); ctx.fill();
      } else if (p.k === 'blood') {
        ctx.fillStyle = 'rgba(' + p.c + ',' + (0.4 + a * 0.6) + ')'; ctx.fillRect(x, y, p.s, p.s);
      } else {   // spark, mote, hit, splash (brilho)
        const al = p.k === 'mote' ? 0.25 + 0.25 * Math.sin(FX.t * 3 + p.x) : a;
        ctx.fillStyle = 'rgba(' + p.c + ',' + Math.max(0, al) + ')'; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
    }
  };

  // ---------- fontes de luz ----------
  // { x, y (mundo), r, s (força 0..1), c: 'r,g,b', fl: 0..1 (oscilação) }
  FX.gatherLights = function (G, cam) {
    const L = FX.lights; L.length = 0;
    const room = G.room, P = G.player, S = G.S, f = FX.flick;
    const torch = room.torchMode ? (S.tocha || 0) : 0;
    const px = P.x + P.w / 2, py = P.y + 40;
    if (room.torchMode) {
      if (torch > 0) { const fade = Math.min(1, torch / 20), r = (230 + 110 * fade) * (1 + f * 0.6); L.push({ x: px, y: py - 10, r, s: 0.95, c: '255,170,80', fl: 1 }); }
      else L.push({ x: px, y: py, r: 64, s: 0.75, c: '120,110,100', fl: 0 });
    } else if (room.theme !== 'interior' && (S.tocha || 0) > 0 && V.ciclo && V.ciclo.externa(G) && V.ciclo.estado(G.S).escuro > 0.06) {
      // à noite ao ar livre, a lanterna (ou a tocha) acesa ilumina de verdade (19/11)
      L.push({ x: px, y: py - 10, r: 430 * (1 + f * 0.4), s: 0.97, c: '255,178,96', fl: 1 });
    } else L.push({ x: px, y: py - 10, r: room.theme === 'interior' ? 210 : 340, s: 0.92, c: '0,0,0', fl: 0 });
    for (const e of G.ents) {
      if (e.x == null) continue;
      if (e.x < cam.x - 420 || e.x > cam.x + W + 420) continue;
      if (e.kind === 'fogueira') L.push({ x: e.x, y: e.y - 30, r: 300 * (1 + f), s: 0.95, c: '255,150,60', fl: 1 });
      // chefe gigante acordado: uma luz baixa e fria sobre o corpo, para a silhueta inteira se ler no escuro
      if (e.type === 'enemy' && e.def.gigante && !e.dead && e.state !== 'dormant') L.push({ x: e.cx(), y: e.y + e.h * 0.45, r: Math.max(220, e.h * 1.05), s: 0.6, c: '150,120,170', fl: 0 });
      else if (e.kind === 'cooking') L.push({ x: e.x, y: e.y - 30, r: 230, s: 0.9, c: '255,160,70', fl: 1 });
      else if (e.kind === 'tocha') L.push({ x: e.x, y: e.y - 16, r: 270 * (1 + f * 1.2), s: 0.95, c: '255,165,70', fl: 1 });
      else if (e.kind === 'lampada') { L.push({ x: e.x, y: e.y + 10, r: 320 * e.k, s: 0.95 * e.k, c: '150,230,180', fl: 0 }); L.push({ x: e.x, y: e.y, r: 90 * e.k, s: 0.9 * e.k, c: '200,255,220', fl: 0 }); }
      else if (e.kind === 'sign' && e.forma === 'incubadora') L.push({ x: e.x, y: e.y - 150, r: 110, s: 0.35, c: '90,160,110', fl: 0 });
      else if (e.kind === 'sign' && e.forma === 'porta_sangue') L.push({ x: e.x, y: e.y - 70, r: 150, s: 0.5, c: '200,30,20', fl: 0 });
      else if (e.kind === 'tocha_item') L.push({ x: e.x, y: e.y - 20, r: 120, s: 0.8, c: '255,170,80', fl: 1 });
      else if (e.kind === 'bolt' && !e.gone) L.push({ x: e.x, y: e.y, r: 130, s: 0.7, c: (V.art.AURA_RGB[e.aura] || '200,200,255'), fl: 0 });
      else if ((e.kind === 'esp_proj' || e.kind === 'esp_area') && !e.gone && e.o && e.o.cor) L.push({ x: e.x, y: e.y - 20, r: 120, s: 0.6, c: e.o.cor, fl: 0 });   // especiais (src/especiais.js)
    }
    // auras emitem luz colorida (Origami)
    for (const e of G.ents) if (e.type === 'enemy' && e.auraT > 0 && e.def.aura && !e.dead) L.push({ x: e.cx(), y: e.feetY() - e.h / 2, r: 200, s: 0.7 * Math.min(1, e.auraT / 0.4), c: V.art.AURA_RGB[e.def.aura] || '200,200,255', fl: 0 });
    if (G.frenzy > 0) L.push({ x: px, y: py - 30, r: 280, s: 0.8, c: '255,130,40', fl: 1 });
    else if (P.shadowT > 0) L.push({ x: px, y: py - 30, r: 90, s: 0.0, c: '40,20,70', fl: 0 });
    return L;
  };

  // ---------- iluminação: escuridão com furos de luz + brilho colorido ----------
  // As luzes são desenhadas a partir de sprites prontos (um disco com a queda de brilho já pintada).
  // Criar um gradiente por luz e por quadro custava quase todo o tempo do quadro; o sprite resolve.
  // Os gradientes são criados uma vez por (cor, raio, força) e reaproveitados movendo o contexto:
  // criar um gradiente por luz a cada quadro custava quase todo o tempo do quadro.
  const gradCaches = new WeakMap();
  function gradiente(ctxAlvo, cor, r, s, stops) {
    let gradCache = gradCaches.get(ctxAlvo);
    if (!gradCache) { gradCache = new Map(); gradCaches.set(ctxAlvo, gradCache); }
    const rq = Math.round(r / 8) * 8, sq = Math.round(s * 20) / 20;
    const chave = cor + '|' + rq + '|' + sq + '|' + stops.length;
    let g = gradCache.get(chave);
    if (!g) {
      g = ctxAlvo.createRadialGradient(0, 0, 2, 0, 0, Math.max(4, rq));
      for (const [p, k] of stops) g.addColorStop(p, 'rgba(' + cor + ',' + (k * sq).toFixed(3) + ')');
      if (gradCache.size > 400) gradCache.clear();
      gradCache.set(chave, g);
    }
    return { g, r: Math.max(4, rq) };
  }
  let darkCv = null;
  FX.drawLighting = function (ctx, cam, G) {
    const room = G.room;
    const strict = !!room.torchMode;
    let base = (room.dark || 0) + (V.mundo ? V.mundo.escuro(G) : 0);        // a noite ao ar livre
    if (strict) base = Math.max(base, 0.93);
    if (room.flicker) { const k = Math.sin(FX.t * 3.1) * Math.sin(FX.t * 5.3 + 1) * Math.sin(FX.t * 0.7); if (k > 0.55) base += room.flicker * Math.min(1, (k - 0.55) * 4); }   // lâmpadas defeituosas
    base += (G.scareDark || 0);                       // sustos: escuridão repentina
    const lights = FX.gatherLights(G, cam);
    if (G.scareBlack) base = 1;
    // brilho colorido (aditivo) das luzes quentes/coloridas, mesmo em salas claras
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (l.c === '0,0,0' || l.s <= 0.01) continue;
      const x = l.x - cam.x, y = l.y - cam.y, r = l.r * 0.9;
      if (x < -r || x > W + r || y < -r || y > H + r) continue;
      const k = l.fl ? 1 + (rnd() - 0.5) * 0.06 : 1;
      const gg = gradiente(ctx, l.c, r * k, l.s, [[0, 0.2], [0.5, 0.07], [1, 0]]);
      ctx.save(); ctx.translate(x, y);
      ctx.beginPath(); ctx.rect(Math.max(-x, -gg.r), Math.max(-y, -gg.r), Math.min(gg.r * 2, W - x + gg.r), Math.min(gg.r * 2, H - y + gg.r)); ctx.clip();
      ctx.fillStyle = gg.g; ctx.fillRect(-gg.r, -gg.r, gg.r * 2, gg.r * 2); ctx.restore();
    }
    ctx.restore();
    if (base <= 0.02) return;
    // A escuridão é pintada em meia resolução: é um véu sem detalhe, e assim custa um quarto do trabalho.
    const DW = W >> 1, DH = H >> 1, K = 0.5;
    if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = DW; darkCv.height = DH; }
    const g = darkCv.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, DW, DH);
    g.fillStyle = 'rgba(1,1,3,' + Math.min(0.97, base + (strict ? 0 : room.theme === 'interior' ? 0.12 : 0.04)) + ')'; g.fillRect(0, 0, DW, DH);   // ao ar livre, sem o véu extra (19/11)
    g.globalCompositeOperation = 'destination-out';
    if (!G.scareBlack) for (const l of lights) {
      const x = (l.x - cam.x) * K, y = (l.y - cam.y) * K, r = l.r * K;
      if (x < -r || x > DW + r || y < -r || y > DH + r) continue;
      const gg = gradiente(g, '0,0,0', r, l.s, [[0, 1], [0.55, 0.55], [1, 0]]);
      g.save(); g.translate(x, y);
      g.beginPath(); g.rect(Math.max(-x, -gg.r), Math.max(-y, -gg.r), Math.min(gg.r * 2, DW - x + gg.r), Math.min(gg.r * 2, DH - y + gg.r)); g.clip();
      g.fillStyle = gg.g; g.fillRect(-gg.r, -gg.r, gg.r * 2, gg.r * 2); g.restore();
    }
    ctx.drawImage(darkCv, 0, 0, W, H);
    if (strict && !G.scareBlack) {     // na escuridão, só os olhos das criaturas brilham
      for (const e of G.ents) {
        if (e.type !== 'enemy' || e.dead || e.def.puppet || e.def.soldado) continue;
        const x = e.cx() - cam.x + e.face * e.w * 0.22, y = e.y - cam.y + e.h * 0.2; if (x < -20 || x > W + 20) continue;
        const near = Math.min(...lights.map((l) => Math.hypot(l.x - e.cx(), l.y - (e.y + e.h * 0.2)) / Math.max(1, l.r)));
        if (near < 0.6) continue;
        const a = (e.state === 'dormant' ? 0.35 : 0.9) * (0.75 + Math.sin(FX.t * 2 + e.x) * 0.25);
        ctx.fillStyle = 'rgba(255,60,30,' + a + ')'; ctx.fillRect(x - 5, y, 3, 2); ctx.fillRect(x + 3, y, 3, 2);
      }
    }
  };

  // ---------- sombras projetadas ----------
  // sombra de contato + sombra alongada para longe da luz mais forte próxima (fogueira, tocha, aura)
  FX.shadow = function (ctx, cx, fy, w, cam, G) {
    const x = cx - cam.x, y = fy - cam.y; if (x < -150 || x > W + 150) return;
    ctx.save();
    let best = null, bs = 0;
    for (const l of FX.lights) {
      if (l.c === '0,0,0' || l.r < 100) continue;
      const d = Math.hypot(l.x - cx, l.y - fy); if (d > l.r * 1.3) continue;
      const s = l.s * (1 - d / (l.r * 1.3)); if (s > bs) { bs = s; best = l; }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x, y - 1, w * 0.55, 5, 0, 0, 6.28); ctx.fill();
    if (best) {
      const dx = cx - best.x, dir = dx >= 0 ? 1 : -1, len = Math.min(1.8, Math.abs(dx) / 140 + 0.35), a = 0.38 * bs;
      ctx.fillStyle = 'rgba(0,0,0,' + a + ')'; ctx.beginPath(); ctx.ellipse(x + dir * w * 0.45 * len, y - 1, w * 0.45 + w * 0.7 * len, 4 + 2 * len, 0, 0, 6.28); ctx.fill();
    }
    ctx.restore();
  };

  // ---------- névoa ----------
  let fogCv = null;
  function makeFog() {
    const cw = 640, ch = 260; fogCv = document.createElement('canvas'); fogCv.width = cw; fogCv.height = ch;
    const g = fogCv.getContext('2d'), r = V.rng(31);
    for (let i = 0; i < 46; i++) {
      const x = r() * cw, y = ch * 0.25 + r() * ch * 0.6, rad = 40 + r() * 80;
      for (const ox of [-cw, 0, cw]) { const gr = g.createRadialGradient(x + ox, y, 4, x + ox, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2); }
    }
  }
  // ---------- tratamento de cor: cada lugar tem a sua temperatura ----------
  // Aplicado depois do mundo e antes da luz. Pouca opacidade: dá unidade sem apagar a arte.
  const GRADE = {
    deserto:   { mul: '#ffd2a0', a: 0.2,  top: 'rgba(255,150,60,0.10)' },
    rochas:    { mul: '#ffc69a', a: 0.22, top: 'rgba(255,120,50,0.10)' },
    fortaleza: { mul: '#e8c0a0', a: 0.2,  top: 'rgba(220,90,50,0.08)' },
    cidade:    { mul: '#ffd8b0', a: 0.16, top: 'rgba(255,170,90,0.08)' },
    masmorra:  { mul: '#9fb4c8', a: 0.26, top: 'rgba(30,60,90,0.12)' },
    esgoto:    { mul: '#a8c4a0', a: 0.28, top: 'rgba(40,90,50,0.14)' },
    caverna:   { mul: '#c0a890', a: 0.24, top: 'rgba(90,40,30,0.12)' },
    subsolo:   { mul: '#c89a9a', a: 0.26, top: 'rgba(120,20,20,0.14)' },
  };
  FX.grade = function (ctx, G) {
    const CL = V.CLIMA && V.CLIMA[G.room.scenario];
    const g = (CL && CL.grade) || GRADE[V.art.bgSet(G.room)]; if (!g) return;
    const medo = (V.medo && V.medo.nivel) || 0;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = g.a + medo * 0.12;                 // com medo, a cor do lugar pesa mais
    ctx.fillStyle = g.mul; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const gr = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    gr.addColorStop(0, g.top); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H * 0.55);
    // vinheta de cinema: as bordas escurecem e o olho vai para o centro da cena (mais fechada dentro,
    // e aperta com o medo). Desenhada uma vez, só reaproveitada.
    if (!vinheta) {
      vinheta = document.createElement('canvas'); vinheta.width = W; vinheta.height = H;
      const v = vinheta.getContext('2d'), rg = v.createRadialGradient(W / 2, H * 0.52, H * 0.42, W / 2, H * 0.52, W * 0.72);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0.85)');
      v.fillStyle = rg; v.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = Math.min(1, (G.room.theme === 'interior' ? 0.62 : 0.46) + medo * 0.3);
    ctx.drawImage(vinheta, 0, 0);
    ctx.restore();
  };
  let vinheta = null;

  const tintCv = document.createElement('canvas'); tintCv.width = 640; tintCv.height = 260;
  let tintKey = '';
  FX.drawFog = function (ctx, cam, G, front) {
    const fog = G.room.fog; if (!fog || fog.d <= 0) return;
    if (!fogCv) makeFog();
    const key = fog.c; if (key !== tintKey) { const t = tintCv.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, 640, 260); t.drawImage(fogCv, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgb(' + fog.c + ')'; t.fillRect(0, 0, 640, 260); tintKey = key; }
    const f = front ? 1.35 : 0.55, sp = front ? 22 : 9, a = fog.d * (front ? 0.7 : 1);
    const ox = -((cam.x * f + FX.t * sp) % 640);
    ctx.save(); ctx.globalAlpha = Math.min(1, a);
    const y = front ? H - 250 + Math.sin(FX.t * 0.3) * 8 : H - 330;
    for (let x = ox - 640; x < W + 640; x += 640) ctx.drawImage(tintCv, Math.round(x), Math.round(y), 640, front ? 260 : 300);
    ctx.restore();
  };

  // ---------- impacto: congela quadros e treme a tela ----------
  FX.impact = function (G, power) { FX.hitStop = Math.max(FX.hitStop, 0.03 + power * 0.04); G.shake(0.15 + power * 0.3); };

  // ---------- configuração por sala (chamado em loadRoom) ----------
  // ---------- primeiro plano: vultos escuros que passam na frente da câmera ----------
  // Dá profundidade e deixa o mundo maior que a tela. São formas, não objetos: nunca atrapalham a leitura.
  FX.frente = function (ctx, cam, G) {
    if (V.cenario && V.cenario.frente(ctx, cam, G)) return;     // silhuetas pintadas do conjunto da sala
    const room = G.room; if (!room.frente || !room.frente.length) return;
    const base = H + 26;                       // nasce fora da tela: é um pedaço de mundo, não um objeto
    ctx.save(); ctx.filter = 'blur(7px)';      // fora de foco: o olho entende que está perto demais
    for (const f of room.frente) {
      const x = f.x - cam.x * f.p;
      if (x < -340 || x > W + 340) continue;
      ctx.globalAlpha = f.a; ctx.fillStyle = '#06050b';
      if (f.k === 0) {                          // massa de pedra subindo do rodapé
        ctx.beginPath(); ctx.moveTo(x - f.w, base);
        ctx.quadraticCurveTo(x - f.w * 0.45, base - f.h * 0.75, x - f.w * 0.1, base - f.h);
        ctx.quadraticCurveTo(x + f.w * 0.5, base - f.h * 0.6, x + f.w, base);
        ctx.closePath(); ctx.fill();
      } else if (f.k === 1) {                   // coluna cortada pelas bordas
        ctx.fillRect(x - f.w * 0.5, base - f.h, f.w, f.h);
        ctx.beginPath(); ctx.ellipse(x, base - f.h, f.w * 0.75, f.h * 0.06, 0, 0, 6.28); ctx.fill();
      } else {                                  // vegetação ou entulho rente ao chão
        ctx.beginPath(); ctx.ellipse(x, base, f.w, f.h * 0.42, 0, 0, 6.28); ctx.fill();
      }
    }
    ctx.restore();
  };

  FX.setupRoom = function (G, room) {
    FX.parts.length = 0;
    if (room.torchMode == null) room.torchMode = room.theme === 'interior' && (room.dark || 0) >= 0.45 && !room.darkFlag;
    if (room.fog === undefined) {
      if (room.torchMode) room.fog = { d: 0.3, c: '120,130,150' };
      else if (room.theme === 'interior') room.fog = { d: 0.1, c: '110,110,120' };
      else if ((room.wind || 0) >= 0.3 && room.theme !== 'storm' && room.theme !== 'verde') room.fog = { d: 0.16, c: '170,130,90' };
      else if (room.theme === 'verde') room.fog = { d: 0.14, c: '150,170,170' };
      else room.fog = null;
    }
    room.dust = room.dust != null ? room.dust : room.theme !== 'interior';
    if (room.frente === undefined) {      // silhuetas de primeiro plano, sorteadas uma vez por sala
      let h = 17; for (const ch of room.id) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
      const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
      const dentro = room.theme === 'interior';
      const n = room.w < 50 ? 2 : 3 + Math.floor(rnd() * 3);
      const L = [];
      for (let i = 0; i < n; i++) {
        const k = dentro ? (rnd() < 0.6 ? 1 : 2) : (rnd() < 0.7 ? 0 : 2);
        L.push({ x: rnd() * room.w * T, p: 1.3 + rnd() * 0.5, k,
          w: dentro ? 30 + rnd() * 46 : 70 + rnd() * 150, h: (dentro ? 150 : 70) + rnd() * 190, y: 0, a: 0.42 + rnd() * 0.28 });
      }
      room.frente = L;
    }
  };
})((window.V = window.V || {}));
