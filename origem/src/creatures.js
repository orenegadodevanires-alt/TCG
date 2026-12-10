(function (V) {
  'use strict';
  // Bestiário visual: demônios deformados, pesadelos do inferno (diretriz do criador, 19/10).
  // Inspirações (assets/ref_cenarios/ref_monstro_*): 1 criatura longilínea de muitos membros e cabeça de pústulas;
  // 2 aranha de dois rostos pálidos gritando; 3 músculo exposto com cérebro-cabeça e boca de presas, língua em cauda;
  // 4 centopeia-mulher com boca vertical no tronco e caudas em tentáculo. Arte procedural provisória.
  const A = V.art, PI = Math.PI;
  const P = { flesh: '#6b1d1a', musc: '#a33a2c', pale: '#b9b0a2', paleD: '#7d756a', bone: '#d5c8a8', dark: '#1a0b0a', wet: '#8c2218', brain: '#b5806f', fang: '#e8dcc0' };
  A.creatures = {};

  function stroke(c, w, col, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
  function claws(c, x, y, n, len, ang, col) { c.strokeStyle = col; c.lineWidth = 1.6; for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * 0.35; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke(); } }
  function fangs(c, x0, y0, x1, y1, n, len, col) { c.fillStyle = col; for (let i = 0; i < n; i++) { const u = i / (n - 1), px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u, l = len * (0.6 + 0.4 * ((i * 7) % 3) / 2); c.beginPath(); c.moveTo(px - 1.5, py); c.lineTo(px, py + l); c.lineTo(px + 1.5, py); c.fill(); } }
  function eye(c, x, y, r, dead) {
    if (dead) { stroke(c, 1.3, '#777', [x - r, y - r, x + r, y + r]); stroke(c, 1.3, '#777', [x + r, y - r, x - r, y + r]); return; }
    const g = c.createRadialGradient(x, y, 0, x, y, r * 4); g.addColorStop(0, 'rgba(255,210,60,0.9)'); g.addColorStop(1, 'rgba(255,60,10,0)');
    c.fillStyle = g; c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    c.fillStyle = '#ffe14a'; c.beginPath(); c.ellipse(x, y, r, r * 0.65, 0, 0, PI * 2); c.fill();
    c.fillStyle = '#200'; c.fillRect(x - 0.5, y - r * 0.65, 1, r * 1.3);
  }
  function drips(c, x, y, t, n) { c.strokeStyle = 'rgba(200,60,40,0.75)'; c.lineWidth = 1.5; for (let k = 0; k < n; k++) { const l = 4 + ((t * 9 + k * 5) % 13); c.beginPath(); c.moveTo(x + k * 5, y); c.lineTo(x + k * 5, y + l); c.stroke(); } }

  // Carniceiro: humanoide sem pele, cérebro à mostra no lugar da cabeça, boca vertical de presas, cauda-língua.
  function carniceiro(c, e) {
    const { ph, atk, t, hurt, dead } = e, m = hurt ? '#d0553b' : P.musc, f = hurt ? '#9b3a2c' : P.flesh;
    const sw = Math.sin(ph) * (e.fast ? 9 : 4), lean = 6 + atk * 10;
    // pernas digitígradas, magras
    for (const s of [1, -1]) {
      const k = Math.sin(ph + (s > 0 ? 0 : PI)) * (e.fast ? 12 : 5);
      stroke(c, 7, f, [-2 + s * 3, -64, 8 + k * 0.6, -36, -4 + k, -12]); stroke(c, 5, f, [-4 + k, -12, 6 + k, -2]);
      claws(c, 6 + k, -2, 3, 7, 0.4, P.bone);
    }
    // cauda-língua que chicoteia atrás
    c.strokeStyle = f; c.lineWidth = 5; const tw = Math.sin(t * 4) * 8 - atk * 10;
    c.beginPath(); c.moveTo(-6, -66); c.bezierCurveTo(-30, -60, -44, -90 + tw, -34, -112 + tw); c.stroke();
    c.strokeStyle = P.bone; c.lineWidth = 2; c.beginPath(); c.moveTo(-34, -112 + tw); c.lineTo(-26, -122 + tw); c.stroke();
    // torso: fibras musculares e costelas
    c.fillStyle = m; c.beginPath(); c.moveTo(-10, -62); c.lineTo(10, -62); c.lineTo(12 + lean, -98); c.lineTo(-2 + lean, -104); c.closePath(); c.fill();
    c.strokeStyle = f; c.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-6 + i * 2, -64 - i * 5); c.lineTo(10 + lean * 0.7 - i, -68 - i * 5); c.stroke(); }
    c.strokeStyle = P.bone; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0 + lean * 0.4, -72 - i * 6); c.quadraticCurveTo(8 + lean * 0.5, -70 - i * 6, 10 + lean * 0.6, -76 - i * 6); c.stroke(); }
    // braços longos até os joelhos; no ataque, varrem para frente
    for (const s of [0, 1]) {
      const sx = 4 + lean * 0.8 - s * 4, sy = -96, reach = atk > 0 ? atk * 34 : atk * 10;
      const ex = sx + 8 + reach * 0.5, ey = sy + 26 - atk * 14, hx = sx + 6 + reach + sw * (s ? -0.5 : 0.5), hy = sy + 50 - atk * 26;
      stroke(c, 5, s ? f : m, [sx, sy, ex, ey, hx, hy]); claws(c, hx, hy, 4, 13, 1.2 - atk * 0.9, P.bone);
    }
    // cabeça: cérebro sobre mandíbula escancarada
    const hx = 8 + lean, hy = -108, open = 7 + atk * 6 + Math.sin(t * 5) * 1.5;
    c.fillStyle = '#2a0707'; c.beginPath(); c.ellipse(hx + 4, hy + 6, 10, 9 + open * 0.3, 0.2, 0, PI * 2); c.fill();
    fangs(c, hx - 2, hy + 1, hx + 12, hy - 1, 6, 6, P.fang); fangs(c, hx - 2, hy + 12 + open * 0.4, hx + 12, hy + 11 + open * 0.4, 6, -6, P.fang);
    c.fillStyle = hurt ? '#e0a090' : P.brain; c.beginPath(); c.ellipse(hx + 2, hy - 6, 12, 8, 0.1, 0, PI * 2); c.fill();
    c.strokeStyle = '#7a4a40'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(hx - 4 + i * 4, hy - 6, 3, PI, 0); c.stroke(); }
    drips(c, hx, hy + 14 + open * 0.4, t, 3); eye(c, hx + 8, hy - 3, 1.8, dead);
  }

  // Chorador: aranha rasteira de seis patas finas e dois rostos pálidos que gritam.
  function chorador(c, e) {
    const { ph, atk, t, hurt, dead } = e, pale = hurt ? '#e0b0a0' : P.pale;
    const low = atk < 0 ? -atk * 8 : 0;
    for (let i = 0; i < 6; i++) {
      const x0 = -26 + i * 10, k = Math.sin(ph + i * 1.3) * (e.fast ? 10 : 4), up = Math.max(0, Math.cos(ph + i * 1.3)) * (e.fast ? 7 : 2);
      const dir = i < 3 ? -1 : 1, kx = x0 + dir * 16, fx = x0 + dir * 30 + k + (atk > 0 && i > 2 ? atk * 14 : 0);
      stroke(c, 4, pale, [x0, -26, kx, -50 + low, fx, -2 - up]); stroke(c, 2.5, '#0d0808', [fx - dir * 3, -6 - up, fx + dir * 2, -1 - up]);
      claws(c, fx, -2 - up, 3, 6, 1.6, '#0d0808');
    }
    c.fillStyle = hurt ? '#c08070' : P.paleD; c.beginPath(); c.ellipse(0, -30 + low, 34, 12, 0, 0, PI * 2); c.fill();
    c.strokeStyle = '#4a443c'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-24 + i * 9, -36 + low); c.lineTo(-22 + i * 9, -24 + low); c.stroke(); }
    // dois rostos em pescoços longos, gritando
    [[-12, -1.2, 0], [14, 0.4, 1.7]].forEach(([nx, tilt, ph2], j) => {
      const sway = Math.sin(t * 3 + ph2) * 4, reach = atk > 0 ? atk * 22 * (j + 1) / 2 : 0;
      const hx = nx + 14 + sway + reach, hy = -54 - 14 * (j ? 0 : 1) + low + (atk > 0 ? atk * 8 : 0);
      stroke(c, 7, pale, [nx, -34 + low, nx + 4, -46 + low, hx, hy + 8]);
      c.fillStyle = pale; c.beginPath(); c.ellipse(hx, hy, 8, 11, tilt * 0.3, 0, PI * 2); c.fill();
      c.fillStyle = '#0a0505'; c.beginPath(); c.ellipse(hx - 3, hy - 3, 2.2, 3.2, 0, 0, PI * 2); c.ellipse(hx + 3.5, hy - 3, 2.2, 3.2, 0, 0, PI * 2); c.fill();
      const mo = 4 + (atk > 0 ? 4 : 0) + Math.sin(t * 6 + j) * 1.5; c.beginPath(); c.ellipse(hx, hy + 5, 3.6, mo, 0, 0, PI * 2); c.fill();
      if (!dead) { c.fillStyle = 'rgba(255,60,40,0.5)'; c.beginPath(); c.arc(hx - 3, hy - 3, 1.1, 0, PI * 2); c.arc(hx + 3.5, hy - 3, 1.1, 0, PI * 2); c.fill(); }
    });
  }

  // Tecelã: corpo de centopeia, tronco humano de cabelo longo, boca vertical aberta no ventre, caudas em tentáculo.
  function tecela(c, e) {
    const { ph, atk, t, hurt, dead } = e, sk = hurt ? '#a08070' : '#6e6558', dk = '#15100d';
    const seg = 7;
    for (let i = 0; i < seg; i++) {
      const x = -50 + i * 14, y = -16 - Math.sin(i * 0.7 + t * 2) * 1.5 - i * 0.6;
      c.fillStyle = i % 2 ? sk : '#5a5246'; c.beginPath(); c.ellipse(x, y - 8, 11, 12 - i * 0.4, 0, 0, PI * 2); c.fill();
      const k = Math.sin(ph + i * 0.9) * (e.fast ? 8 : 3);
      stroke(c, 3, dk, [x - 2, y, x - 8 + k, y + 8, x - 6 + k, 0]); stroke(c, 3, dk, [x + 3, y, x + 9 - k, y + 8, x + 8 - k, 0]);
    }
    // caudas-tentáculo que se enrolam atrás
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(t * 2.5 + i * 1.4) * 8;
      c.strokeStyle = i % 2 ? '#7a7064' : '#5d564b'; c.lineWidth = 6 - i; c.beginPath(); c.moveTo(-54, -18 - i * 3);
      c.bezierCurveTo(-76, -22 - i * 14 + w, -84, -58 - i * 8, -66 + i * 6, -74 - i * 4 + w); c.stroke();
      stroke(c, 2, P.bone, [-66 + i * 6, -74 - i * 4 + w, -60 + i * 6, -80 - i * 4 + w]);
    }
    // tronco erguido; no ataque, avança
    const rx = 36 + atk * 26, ry = -34 - (atk < 0 ? -atk * 6 : 0);
    c.fillStyle = hurt ? '#d0a890' : '#b8a88c'; c.beginPath(); c.moveTo(34, -22); c.lineTo(rx - 8, ry - 40); c.lineTo(rx + 8, ry - 40); c.lineTo(46, -22); c.closePath(); c.fill();
    // boca vertical no tronco, cheia de dentes
    const mw = 3 + (atk > 0 ? 4 : 0) + Math.sin(t * 4) * 1;
    c.fillStyle = '#3a0808'; c.beginPath(); c.ellipse(41 + atk * 12, -44, mw, 17, 0, 0, PI * 2); c.fill();
    c.fillStyle = P.fang; for (let i = 0; i < 6; i++) { const yy = -58 + i * 5.4; c.beginPath(); c.moveTo(41 + atk * 12 - mw, yy); c.lineTo(41 + atk * 12 - mw + 4, yy + 2.5); c.lineTo(41 + atk * 12 - mw, yy + 5); c.fill(); c.beginPath(); c.moveTo(41 + atk * 12 + mw, yy + 2); c.lineTo(41 + atk * 12 + mw - 4, yy + 4.5); c.lineTo(41 + atk * 12 + mw, yy + 7); c.fill(); }
    // braços finos e longos, de garras
    for (const s of [0, 1]) {
      const sx = rx + (s ? 2 : -3), sy = ry - 34, sw2 = Math.sin(t * 2 + s) * 3, hx = sx + 28 + atk * 26, hy = sy + 28 - atk * 12 + sw2;
      stroke(c, 4, dk, [sx, sy, sx + 14 + atk * 12, sy + 20 + sw2, hx, hy]); claws(c, hx, hy, 4, 10, 0.9 - atk * 0.6, dk);
    }
    // cabeça com cabelo caído sobre o rosto e boca vermelha
    const hx2 = rx + 2, hy2 = ry - 52;
    c.fillStyle = hurt ? '#e0b8a8' : '#cdb8a0'; c.beginPath(); c.ellipse(hx2, hy2, 8, 10, 0, 0, PI * 2); c.fill();
    c.strokeStyle = '#0b0807'; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const o = -8 + i * 2; c.beginPath(); c.moveTo(hx2 + o * 0.6, hy2 - 10); c.quadraticCurveTo(hx2 + o, hy2 + 8, hx2 + o * 1.2 + Math.sin(t * 2 + i) * 2, hy2 + 22 + (i % 3) * 4); c.stroke(); }
    c.fillStyle = '#9a1410'; c.beginPath(); c.ellipse(hx2, hy2 + 4, 4.5, 2.6 + (atk > 0 ? 3 : 0), 0, 0, PI * 2); c.fill();
    fangs(c, hx2 - 4, hy2 + 3, hx2 + 4, hy2 + 3, 5, 3, P.fang); eye(c, hx2 - 3, hy2 - 3, 1.3, dead); eye(c, hx2 + 3, hy2 - 3, 1.3, dead);
  }

  // Gestante: giganta curvada de muitos braços, cabeça em tubo terminada num cacho de pústulas que escorre.
  function gestante(c, e) {
    const { ph, atk, t, hurt, dead } = e, sk = hurt ? '#c89a90' : '#8a6f68', sh = hurt ? '#a06a60' : '#5e4640';
    const lean = 10 + atk * 12;
    // uma perna fina e uma grossa de dedos longos
    const k = Math.sin(ph) * (e.fast ? 8 : 3);
    stroke(c, 5, sh, [-4, -66, -14 + k, -36, -6 + k, -4]); claws(c, -6 + k, -3, 4, 8, 1.3, P.bone);
    stroke(c, 9, sk, [6, -64, 16 - k, -40, 4 - k, -4]);
    for (let i = -2; i <= 2; i++) stroke(c, 2.5, sk, [4 - k, -4, 4 - k + i * 5, 2]);
    // torso esquelético e curvo, costelas visíveis
    c.fillStyle = sk; c.beginPath(); c.moveTo(-8, -64); c.quadraticCurveTo(-6 + lean * 0.3, -100, 14 + lean, -118); c.lineTo(28 + lean, -112); c.quadraticCurveTo(20, -84, 10, -62); c.closePath(); c.fill();
    c.strokeStyle = P.bone; c.lineWidth = 1.4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-2 + i * 0.6 + lean * 0.12 * i / 5, -70 - i * 7); c.quadraticCurveTo(10 + lean * 0.3, -66 - i * 7, 16 + lean * 0.4, -74 - i * 7); c.stroke(); }
    // quatro braços: dois finos e dobrados, dois pendurados com mãos grandes
    const arms = [[10, -104, 3], [14, -98, 1.6], [4, -96, 4.2], [18, -108, 0.4]];
    arms.forEach(([sx, sy, o], i) => {
      sx += lean * 0.7; const sw2 = Math.sin(t * 2 + o) * 3, rc = atk > 0 ? atk * 30 : atk * 8;
      const hx = sx + (i % 2 ? 22 : 10) + rc, hy = sy + (i < 2 ? 40 : 58) - atk * 18 + sw2, ex = sx + (i % 2 ? 6 : -8), ey = sy + 22;
      stroke(c, i < 2 ? 3 : 5, i % 2 ? sh : sk, [sx, sy, ex, ey, hx, hy]); claws(c, hx, hy, i < 2 ? 3 : 6, i < 2 ? 8 : 13, 1.1 - atk * 0.7, P.bone);
    });
    // cabeça em tubo com cacho de pústulas
    const hx = 26 + lean, hy = -118;
    c.fillStyle = hurt ? '#a06860' : '#4a2c2a'; c.beginPath(); c.moveTo(hx - 30, hy - 12); c.quadraticCurveTo(hx - 6, hy - 22, hx + 8, hy - 6); c.lineTo(hx + 8, hy + 8); c.quadraticCurveTo(hx - 8, hy + 2, hx - 34, hy + 2); c.closePath(); c.fill();
    c.strokeStyle = '#7a5a52'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(hx - 26 + i * 5, hy - 12 + i * 0.3); c.lineTo(hx - 26 + i * 5, hy + 1); c.stroke(); }
    c.fillStyle = '#7a1a18'; for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 2.2 + (i % 3) * 0.6; c.beginPath(); c.arc(hx + 4 + Math.cos(a) * 3.5, hy + Math.sin(a) * 4, rr, 0, PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,190,170,0.5)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(hx + 2 + i * 1.6, hy - 3 + i, 0.9, 0, PI * 2); c.fill(); }
    drips(c, hx + 2, hy + 8, t, 2); eye(c, hx - 2, hy - 8, 1.6, dead);
  }

  const DRAW = { carniceiro, chorador, tecela, gestante };
  for (const k in DRAW) A.creatures[k] = DRAW[k];

  // Desenha criatura por tipo. state/st/t em segundos; a = ataque da definição.
  A.drawCreature = function (kind, ctx, x, y, facing, state, t, st, flash, deadT, a, scale) {
    const fn = DRAW[kind]; if (!fn) return false;
    let atk = 0;
    if (state === 'windup') atk = -Math.min(1, st / Math.max(0.01, a.windup));
    else if (state === 'strike') atk = 1;
    else if (state === 'recover') atk = Math.max(0, 1 - st / Math.max(0.01, a.recover)) * 0.5;
    const dead = state === 'dead', fast = state === 'chase' || state === 'flee' || state === 'strike';
    const e = { ph: t * (fast ? 14 : state === 'patrol' || state === 'search' ? 6 : 2), atk, t, hurt: flash > 0, dead, fast };
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(facing * scale, scale);
    if (dead) { const p = Math.min(1, (deadT || 0) * 2.2); ctx.rotate(-p * PI / 2.3); ctx.translate(p * 22, p * 6); ctx.globalAlpha = 0.95; }
    fn(ctx, e); ctx.restore(); return true;
  };
})((window.V = window.V || {}));
