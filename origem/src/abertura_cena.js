/* Abertura Alien Gang Games: a cena animada, a mesma no TCG e no Origin.
   Tudo é calculado a partir do tempo da música (t, em segundos), então a imagem nunca sai do compasso.
   Pontos medidos em intro_logo.mp3:
     0,00-0,81 a música cresce   -> a energia é puxada para o centro
     0,81 batida grave           -> nasce o planeta
     1,67 primeiro sino          -> o anel se fecha e o controle encaixa
     1,96 toque leve             -> acendem os botões e surge a lua
     2,53 segundo sino           -> ALIEN GANG crava no lugar
     2,87 toque leve             -> GAMES completa
     4,23 brilho agudo           -> a luz varre o logo e as estrelas cintilam
     4,40-7,79 eco               -> tudo segue em órbita e se apaga com o som */
(function () {
  'use strict';
  const T = { bate: 0.81, sino: 1.67, toque: 1.96, nome: 2.53, games: 2.87, brilho: 4.23 }, APAGA = 1.4;
  const VERDE = [53, 240, 106], ROXO = [168, 85, 255], PI2 = Math.PI * 2;
  // recortes em aliengang_pecas.webp: x, y, largura, altura, e o lugar no logo original (1024 x 1024)
  const FRENTE = [818, 0, 520, 575, 250, 140], ANEL = [0, 0, 814, 508, 104, 226], CIRC = [0, 512, 647, 646, 190, 180];
  const PAD = [352, 144, 320, 206];
  const NOME = [[255, 364, 119, 111], [378, 364, 97, 111], [480, 364, 53, 111], [544, 364, 97, 111], [648, 364, 117, 111], [270, 497, 117, 114], [390, 499, 121, 111], [514, 499, 124, 111], [641, 497, 119, 114]];
  const GAMES = [[343, 638, 58, 74], [410, 638, 65, 73], [485, 640, 77, 71], [570, 640, 55, 71], [637, 638, 47, 74]];
  const BOTOES = [[595, 191, 13, 0], [620, 216, 13, 1], [595, 241, 13, 0], [570, 216, 13, 1], [493, 234, 9, 0], [529, 234, 9, 1], [470, 278, 20, 1], [554, 278, 20, 0]];
  const PX = 513.5, PY = 502.5, PR = 311;                                  // planeta
  const EX = 513, EY = 480, EA = 452, EB = 140, EG = -27.8 * Math.PI / 180, EC = Math.cos(EG), ES = Math.sin(EG), F0 = 2.5;   // órbita
  const lim = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), eco = (t, em, k) => (t < em ? 0 : Math.exp(-(t - em) * k));
  const salta = (x) => { x = lim(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; }, suave = (x) => { x = lim(x); return x * x * (3 - 2 * x); };
  const cor = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  let semente = 7; const R = (a, b) => { semente = (semente * 16807) % 2147483647; return a + (b - a) * semente / 2147483647; };
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const estrelas = Array.from({ length: 170 }, () => ({ a: R(0, PI2), r: Math.sqrt(R(0.004, 1)), s: R(0.5, 1.7), f: R(0, PI2), v: R(1, 3.2), c: R(0, 1) }));
  const puxadas = Array.from({ length: 120 }, () => { const fim = R(0.42, T.bate); return { a: R(0, PI2), r: R(420, 1100), i: Math.max(0, fim - R(0.35, 0.7)), f: fim, g: R(1.2, 2.6), c: R(0, 1) < 0.5, s: R(2, 5) }; });
  const fagulhas = Array.from({ length: 84 }, () => ({ a: R(0, PI2), v: R(330, 1050), d: R(0.7, 1.7), s: R(2.5, 7), c: R(0, 1) < 0.5 }));
  const poeira = Array.from({ length: 230 }, () => ({ f: R(0, PI2), r: R(0.8, 1.07), s: R(1.3, 3.6), v: R(0.5, 0.8), c: R(0, 1) < 0.55, a: R(0.35, 0.95) }));
  const cadentes = Array.from({ length: 5 }, (_, i) => ({ em: T.brilho + i * 0.16 + R(0, 0.06), x: R(-0.45, 0.3), y: R(-0.5, -0.15), l: R(0.22, 0.42) }));
  const pontas = [[272, 372, 1], [757, 372, 0.8], [650, 176, 0.9], [905, 262, 1.1], [122, 700, 0.9], [748, 606, 0.7]];

  let pecas = null, chao = null, luzes = null, camadas = null, nota = null;
  const imagem = (u) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = u; });
  function brilho(c) { const k = tela(128, 128), g = k.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, cor(c, 1)); d.addColorStop(0.22, cor(c, 0.55)); d.addColorStop(0.55, cor(c, 0.13)); d.addColorStop(1, cor(c, 0)); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return k; }
  function pinta(p, faz) { const k = tela(p[2], p[3]), g = k.getContext('2d'); g.drawImage(pecas, p[0], p[1], p[2], p[3], 0, 0, p[2], p[3]); if (faz) { g.globalCompositeOperation = 'source-in'; faz(g, p[2], p[3]); } return k; }
  function prepara() {
    luzes = { v: brilho(VERDE), r: brilho(ROXO), b: brilho([240, 235, 255]) };
    const liso = (c) => (g, w, h) => { g.fillStyle = cor(c, 1); g.fillRect(0, 0, w, h); };
    const anel = (g, w, h) => { const d = g.createLinearGradient(0, h, w, 0); d.addColorStop(0, '#b06bff'); d.addColorStop(0.3, '#e9dcff'); d.addColorStop(0.5, '#ffffff'); d.addColorStop(0.72, '#d8ffe4'); d.addColorStop(1, '#35f06a'); g.fillStyle = d; g.fillRect(0, 0, w, h); };
    camadas = { frente: pinta(FRENTE), verde: pinta(FRENTE, liso(VERDE)), roxo: pinta(FRENTE, liso(ROXO)), anel: pinta(ANEL, anel), circ: pinta(CIRC, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#ffffff'); d.addColorStop(0.55, '#d9ffe5'); d.addColorStop(1, '#5dff8e'); g.fillStyle = d; g.fillRect(0, 0, w, h); }), faixa: tela(FRENTE[2], FRENTE[3]) };
    // sombra macia atrás das letras (desenhada pequena e ampliada: sai desfocada sem filtro)
    const s = camadas.sombra = tela(40, 44), g = s.getContext('2d'); g.drawImage(camadas.frente, 0, 224, 520, 351, 2, 14, 36, 27); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#05020c'; g.fillRect(0, 0, 40, 44);
    // luz e sombra do planeta
    const p = camadas.planeta = tela(640, 640), q = p.getContext('2d'); q.beginPath(); q.arc(320, 320, 319, 0, PI2); q.clip();
    let d = q.createRadialGradient(215, 190, 30, 330, 330, 400); d.addColorStop(0, 'rgba(10,4,24,.12)'); d.addColorStop(0.5, 'rgba(8,3,20,.46)'); d.addColorStop(1, 'rgba(3,1,10,.93)'); q.fillStyle = d; q.fillRect(0, 0, 640, 640);
    d = q.createRadialGradient(320, 320, 225, 320, 320, 320); d.addColorStop(0, 'rgba(45,255,110,0)'); d.addColorStop(0.65, 'rgba(45,255,110,.12)'); d.addColorStop(1, 'rgba(70,255,130,.72)'); q.fillStyle = d; q.fillRect(0, 0, 640, 640);
  }
  function carrega(pasta) {
    if (!nota) nota = Promise.all([imagem(pasta + 'aliengang_pecas.webp'), imagem(pasta + 'aliengang_planeta.webp')]).then((i) => { pecas = i[0]; chao = i[1]; prepara(); return true; }).catch(() => { pecas = null; return false; });
    return nota;
  }

  const luz = (g, k, x, y, r, a) => { if (a > 0.004 && r > 0) { g.globalAlpha = Math.min(1, a); g.drawImage(luzes[k], x - r, y - r, r * 2, r * 2); } };
  const ponto = (f, r) => { const u = Math.cos(f) * EA * r, v = Math.sin(f) * EB * r; return [EX + u * EC - v * ES, EY + u * ES + v * EC, Math.sin(f)]; };
  const volta = (t) => F0 + (t < T.sino ? PI2 * (1 - Math.pow(1 - lim((t - 0.9) / (T.sino - 0.9)), 1.7)) : PI2 + (t - T.sino) * 1.05);
  function peca(g, c, b, x, y) { g.drawImage(c, b[0] - FRENTE[4], b[1] - FRENTE[5], b[2], b[3], x, y, b[2], b[3]); }

  function anelEmVolta(g, t, frente) {                                     // poeira, cometa, lua e nave: metade de trás ou da frente
    const feito = volta(Math.min(t, T.sino)) - F0, abre = lim((t - 0.9) / 0.4); if (t < 0.9) return;
    const pulsa = 1 + 0.9 * eco(t, T.sino, 4) + 0.7 * eco(t, T.brilho, 2.5);
    for (const p of poeira) {
      let f = p.f + (t - 0.9) * p.v * 0.5; const s = Math.sin(f); if ((s > 0) !== frente) continue;
      const falta = ((f - F0) % PI2 + PI2) % PI2; if (t < T.sino && falta > feito) continue;
      const q = ponto(f, p.r), tam = p.s * (0.75 + 0.35 * s) * 3.2; luz(g, p.c ? 'v' : 'r', q[0], q[1], tam, p.a * (0.72 + 0.28 * s) * abre * pulsa);
    }
    const f0 = volta(t), forca = t < T.sino ? 1 : 0.62 + 0.38 * eco(t, T.brilho, 2);
    for (let i = 26; i >= 0; i--) { const f = f0 - i * 0.034, s = Math.sin(f); if ((s > 0) !== frente || f < F0) continue; const q = ponto(f, 0.985), k = 1 - i / 27; luz(g, i % 5 > 2 ? 'r' : 'v', q[0], q[1], (9 + 26 * k) * (0.8 + 0.25 * s), 0.75 * k * k * forca); if (!i) luz(g, 'b', q[0], q[1], 26 * (0.8 + 0.25 * s), forca); }
    if (t > T.toque) {
      const n = salta((t - T.toque) / 0.4), f = 0.35 + (t - T.toque) * 0.8, s = Math.sin(f);
      if ((s > 0) === frente) {
        const q = ponto(f, 1.05), r = 17 * n * (0.85 + 0.2 * s); luz(g, 'r', q[0], q[1], r * 3.4, 0.6 + 0.4 * eco(t, T.toque, 4));
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const d = g.createRadialGradient(q[0] - r * 0.35, q[1] - r * 0.4, r * 0.1, q[0], q[1], r); d.addColorStop(0, '#ffffff'); d.addColorStop(0.45, '#c79bff'); d.addColorStop(1, '#3a1a78'); g.fillStyle = d; g.beginPath(); g.arc(q[0], q[1], Math.max(0.1, r), 0, PI2); g.fill(); g.globalCompositeOperation = 'lighter';
      }
    }
    if (t > T.games) {                                                    // disco voador
      const n = salta((t - T.games) / 0.4), f = 3.5 + (t - T.games) * 0.62, s = Math.sin(f);
      if ((s > 0) === frente) {
        const q = ponto(f, 0.93), r = 27 * n * (0.85 + 0.2 * s); luz(g, 'v', q[0], q[1] + r * 0.2, r * 2, 0.5); g.save(); g.translate(q[0], q[1]); g.scale(r, r); g.rotate(-0.14 + 0.1 * Math.sin(t * 3)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        const e = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, PI2); g.fill(); };
        e(0, -0.22, 0.42, 0.38, '#c6ffd8'); e(0, 0.08, 1, 0.3, '#5b2a99'); e(0, -0.02, 1, 0.25, '#cdaeff'); for (let i = -2; i < 3; i++) e(i * 0.36, 0.04 + 0.05 * (2 - Math.abs(i)) / 2, 0.085, 0.07, (Math.floor(t * 6) + i) % 3 ? '#1f8f45' : '#5dff8e'); g.restore();
      }
    }
  }

  function desenha(g, W, H, t, dur) {
    if (!pecas) return false;
    const fim = dur || 7.79, L = Math.min(W, H) * 0.96, esc = L / 1024 * (0.965 + 0.05 * lim(t / fim)), m = Math.max(W, H);
    g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    const carga = Math.pow(lim(t / T.bate), 3), nasceu = t >= T.bate, x0 = t - T.bate;
    const treme = 8 * eco(t, T.bate, 7) + 5 * eco(t, T.sino, 9) + 7 * eco(t, T.nome, 9), tx = Math.sin(t * 71) * treme, ty = Math.cos(t * 83) * treme;
    // ---- espaço: as estrelas são puxadas e depois arremessadas pela batida ----
    g.translate(W / 2, H / 2); g.globalCompositeOperation = 'lighter';
    luz(g, 'r', -W * 0.18, H * 0.1, m * 0.62, 0.2 * lim(t / 0.6) + 0.12 * eco(t, T.bate, 1.6)); luz(g, 'v', W * 0.24, -H * 0.14, m * 0.5, 0.08 * lim(t / 0.6) + 0.1 * eco(t, T.nome, 1.8));
    const campo = nasceu ? 0.86 + 0.34 * (1 - Math.exp(-x0 * 2.4)) + 0.012 * x0 : 1 - 0.14 * carga, rastro = nasceu ? 0.09 * eco(t, T.bate, 3) : 0.03 * carga, un = m / 960;
    for (const e of estrelas) {
      const r = e.r * m * 0.62 * campo, c = Math.cos(e.a), s = Math.sin(e.a), a = lim(t / 0.5) * (0.45 + 0.4 * Math.sin(e.f + t * e.v)) + 0.5 * eco(t, T.brilho, 2) * e.c;
      g.globalAlpha = lim(a); g.strokeStyle = e.c < 0.2 ? '#9dffbd' : e.c < 0.42 ? '#cfaaff' : '#ffffff'; g.lineWidth = e.s * un; g.lineCap = 'round'; g.beginPath(); g.moveTo(c * r, s * r); g.lineTo(c * r * (1 + rastro) + 0.1, s * r * (1 + rastro)); g.stroke();
    }
    for (const c of cadentes) { const p = (t - c.em) / 0.55; if (p <= 0 || p >= 1) continue; const x = (c.x + c.l * p) * W, y = (c.y + c.l * 0.55 * p) * H, k = Math.sin(p * Math.PI), dx = W * 0.07 * k, dy = H * 0.0385 * k * (W / H) * (H / W); const l = g.createLinearGradient(x, y, x - dx, y - dy); l.addColorStop(0, 'rgba(255,255,255,' + 0.9 * k + ')'); l.addColorStop(1, 'rgba(140,255,180,0)'); g.globalAlpha = 1; g.strokeStyle = l; g.lineWidth = 2 * un; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx, y - dy); g.stroke(); }
    // ---- daqui em diante, nas medidas do logo ----
    g.scale(esc, esc); g.translate(tx - PX, ty - 485);
    if (!nasceu) {                                                         // energia indo para o centro
      for (const p of puxadas) {
        const u = (t - p.i) / (p.f - p.i); if (u <= 0 || u >= 1) continue;
        for (let i = 0; i < 5; i++) { const w = Math.max(0, u - i * 0.035), r = p.r * (1 - w * w * w), a = p.a + p.g * w * w; luz(g, p.c ? 'v' : 'r', PX + Math.cos(a) * r, PY + Math.sin(a) * r, p.s * (4 - i * 0.55), (1 - i / 5) * lim(u * 3)); }
      }
      luz(g, 'r', PX, PY, 90 + 330 * carga, 0.75 * carga); luz(g, 'v', PX, PY, 50 + 190 * carga, 0.8 * carga); luz(g, 'b', PX, PY, 16 + 90 * carga, carga);
    } else {
      const n = salta(x0 / 0.55), bafo = 1 + 0.05 * Math.sin(t * 1.7), viva = 0.62 + 0.38 * eco(t, T.bate, 2) + 0.3 * eco(t, T.nome, 3) + 0.35 * eco(t, T.brilho, 1.8);
      luz(g, 'v', PX, PY, PR * 1.72 * n * bafo, 0.85 * viva); luz(g, 'r', PX + 60, PY + 50, PR * 2.1 * n, 0.5 * viva);
      anelEmVolta(g, t, false);
      // planeta
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.save(); g.translate(PX, PY); g.scale(n, n); g.rotate(-0.16); g.beginPath(); g.arc(0, 0, PR, 0, PI2); g.clip();
      const lg = PR * 4.2, an = ((t * 0.055) % 1) * lg; g.drawImage(chao, -PR - an, -PR * 1.05, lg + 1, PR * 2.1); g.drawImage(chao, -PR - an + lg, -PR * 1.05, lg + 1, PR * 2.1); g.rotate(0.16); g.drawImage(camadas.planeta, -PR - 1, -PR - 1, PR * 2 + 2, PR * 2 + 2); g.restore();
      g.save(); g.translate(PX, PY); g.scale(n, n); g.drawImage(camadas.circ, CIRC[4] - PX, CIRC[5] - PY); g.restore();
      // clarão macio, ondas e fagulhas da batida
      g.globalCompositeOperation = 'lighter'; luz(g, 'b', PX, PY, 330 + 420 * (1 - Math.exp(-x0 * 5)), 0.8 * eco(t, T.bate, 5.5));
      for (let i = 0; i < 2; i++) { const v = x0 - i * 0.1; if (v > 0 && v < 1.3) { const k = 1 - v / 1.3; g.globalAlpha = 0.85 * k * k; g.strokeStyle = cor(i ? ROXO : VERDE, 1); g.lineWidth = 3 + 26 * k * k; g.beginPath(); g.arc(PX, PY, 120 + 1050 * (1 - Math.exp(-v * 2.3)), 0, PI2); g.stroke(); } }
      for (const p of fagulhas) { const v = x0 / p.d; if (v >= 1) continue; const r = 120 + p.v * (1 - Math.exp(-x0 * 3)); luz(g, p.c ? 'v' : 'r', PX + Math.cos(p.a) * r, PY + Math.sin(p.a) * r, p.s * 4 * (1 - v * 0.6), (1 - v) * 1.1); }
      const onda = (em, forca) => { const v = t - em; if (v <= 0 || v > 1.1) return; const k = 1 - v / 1.1, z = 0.9 + 1.25 * (1 - Math.exp(-v * 2.4)); g.save(); g.translate(EX, EY); g.rotate(EG); g.globalAlpha = forca * k * k; g.lineWidth = 2 + 16 * k * k; g.strokeStyle = cor(VERDE, 1); g.beginPath(); g.ellipse(0, 0, EA * z, EB * z, 0, 0, PI2); g.stroke(); g.strokeStyle = cor(ROXO, 1); g.beginPath(); g.ellipse(0, 0, EA * z * 0.94, EB * z * 0.94, 0, 0, PI2); g.stroke(); g.restore(); };
      onda(T.sino, 0.7); onda(T.nome, 0.9); onda(T.brilho, 0.55);
      // anel do logo: o cometa vai abrindo e termina no sino
      if (t > 0.9) {
        g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        if (t < T.sino) { g.save(); g.translate(EX, EY); g.rotate(EG); g.scale(EA, EB); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 3.4, F0, volta(t)); g.closePath(); g.restore(); g.clip(); }
        g.drawImage(camadas.anel, ANEL[4], ANEL[5]); g.restore();
      }
      g.globalCompositeOperation = 'lighter'; anelEmVolta(g, t, true);
      // controle: desce girando e encaixa no sino
      const p = (t - 1.3) / (T.sino - 1.3);
      if (p > 0) {
        const c = Math.min(1, p), q = 1 - c * c, bat = eco(t, T.sino, 7) * Math.cos((t - T.sino) * 24) * 0.13, sx = 1 + bat, sy = 1 - bat;
        g.save(); g.translate(512, 247 - 620 * q); g.rotate(-0.5 * q); g.scale((1 + 0.7 * q) * sx, (1 + 0.7 * q) * sy); g.translate(-512, -247);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = lim(p * 2.5); g.fillStyle = '#0a0418';
        for (const b of BOTOES) { g.beginPath(); g.arc(b[0], b[1], b[2] + 2, 0, PI2); g.fill(); } g.fillRect(417, 180, 22, 72); g.fillRect(392, 205, 72, 22);
        peca(g, camadas.frente, PAD, PAD[0], PAD[1]); g.globalCompositeOperation = 'lighter';
        const base = t < T.sino ? 0 : 0.34 + 0.12 * Math.sin(t * 2.2);
        BOTOES.forEach((b, i) => luz(g, b[3] ? 'r' : 'v', b[0], b[1], b[2] * 2.5, base + 1.1 * eco(t, T.toque + i * 0.02, 3) + 1.3 * eco(t, T.brilho + i * 0.055, 3.2)));
        luz(g, 'v', 428, 216, 58, base * 0.8 + 0.9 * eco(t, T.toque, 3) + eco(t, T.brilho, 3)); g.restore();
        luz(g, 'b', 512, 300, 330, 0.5 * eco(t, T.sino, 7));
      }
      // letras: vêm de perto da câmera, com a sombra colorida fechando no sino
      const chega = (b, em, lev, dist) => {
        const u = (t - em + lev) / lev; if (u <= 0) return; const c = Math.min(1, u), q = Math.pow(1 - c, 2), z = 1 + dist * q + (dist > 1 ? 0.07 : 0.12) * eco(t, em, 8), x = b[0] + b[2] / 2, y = b[1] + b[3] / 2;
        g.save(); g.translate(PX + (x - PX) * (1 + dist * 0.75 * q), y + (dist > 1 ? (y - 485) * q : 46 * q)); g.scale(z, z); const f = 70 * q + 9 * eco(t, em, 5);
        if (f > 0.4) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 * lim(u * 1.6); peca(g, camadas.verde, b, -b[2] / 2 - f, -b[3] / 2); peca(g, camadas.roxo, b, -b[2] / 2 + f, -b[3] / 2); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = lim(u * 1.5); peca(g, camadas.frente, b, -b[2] / 2, -b[3] / 2); g.restore();
      };
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.85 * suave((t - 2.1) / 0.5); if (g.globalAlpha > 0) g.drawImage(camadas.sombra, 221, 182, 578, 572);
      NOME.forEach((b, i) => chega(b, T.nome - (8 - i) * 0.03, 0.36, 2.1)); GAMES.forEach((b, i) => chega(b, T.games - (4 - i) * 0.05, 0.22, 0.6));
      g.globalCompositeOperation = 'lighter'; luz(g, 'v', 420, 490, 420, 0.32 * eco(t, T.nome, 5)); luz(g, 'r', 610, 490, 420, 0.42 * eco(t, T.nome, 5));
      // o brilho agudo: faixa de luz verde e roxa passando pelo logo
      const v = (t - T.brilho + 0.12) / 0.75;
      if (v > 0 && v < 1) {
        const k = camadas.faixa, q = k.getContext('2d'), w = k.width, h = k.height, x = -260 + (w + 520) * v; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.drawImage(camadas.frente, 0, 0); q.globalCompositeOperation = 'source-in';
        const d = q.createLinearGradient(x - 150, 0, x + 150, 90); d.addColorStop(0, cor(VERDE, 0)); d.addColorStop(0.3, cor(VERDE, 1)); d.addColorStop(0.5, 'rgba(255,255,255,1)'); d.addColorStop(0.7, cor(ROXO, 1)); d.addColorStop(1, cor(ROXO, 0)); q.fillStyle = d; q.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(k, FRENTE[4], FRENTE[5]); g.globalCompositeOperation = 'lighter'; luz(g, 'b', FRENTE[4] + x, 470, 300, 0.32 * Math.sin(v * Math.PI));
      }
      pontas.forEach((e, i) => {                                          // cintilações em cruz
        const u = (t - T.brilho - i * 0.07) / 0.75; if (u <= 0 || u >= 1) return; const k = Math.sin(Math.pow(u, 0.55) * Math.PI) * e[2]; luz(g, 'b', e[0], e[1], 46 * k, 0.9); g.globalAlpha = k > 1 ? 1 : k; g.fillStyle = '#ffffff'; g.save(); g.translate(e[0], e[1]); g.rotate(0.25 * u);
        for (let j = 0; j < 4; j++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-3.2 * k, 0); g.lineTo(0, (j % 2 ? 52 : 82) * k); g.lineTo(3.2 * k, 0); g.fill(); } g.restore();
      });
    }
    g.restore();
    const a = t > fim - APAGA ? lim((fim - t) / APAGA) : 1; if (a < 1) { g.save(); g.globalAlpha = 1 - a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore(); }
    return true;
  }
  // o relógio do áudio anda em degraus em alguns celulares: aqui ele fica liso, sem nunca se afastar da música
  function relogio(ler) { let t = 0, ant = 0; return function () { const real = ler() || 0, ag = performance.now() / 1000, dt = ant ? Math.min(0.1, ag - ant) : 0; ant = ag; if (real <= 0) { t = 0; return 0; } t += dt; const dif = real - t; if (Math.abs(dif) > 0.12) t = real; else t += dif * 0.12; return t; }; }
  window.AGCena = { carrega, desenha, relogio, pronta: () => !!pecas, T };
})();
