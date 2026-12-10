(function (V) {
  'use strict';
  // Ciclo do dia nas áreas externas (pedido do autor): dia das 5:30 às 18:30, noite das 18:30 às 5:30,
  // com transição natural: madrugada azul, nascer do sol rosado e laranja, manhã quente, sol branco do
  // meio-dia, tarde dourada, pôr do sol laranja e vermelho, crepúsculo roxo e noite azul com estrelas e lua.
  //
  // Tudo sai de quadros-chave por hora, interpolados minuto a minuto (nada troca de um quadro para outro):
  //   mul   : cor que tinge a cena inteira (multiply; 255 = sem mudança)
  //   brilho: luz quente do lado do sol (screen), lado = posição do sol na tela
  //   escuro: véu de escuridão do sistema de luz (fogueiras, tochas e janelas furam o véu)
  //   ceu   : estrelas (0..1)
  // Interiores não mudam (têm a própria luz).
  const C = (V.ciclo = {});
  const W = () => V.W, H = () => V.H;
  // (19/11, relato do autor: "morri só porque está muito escuro, mesmo com o brilho no máximo"): a noite é de
  // lua, não de breu. O tom azul ficou mais claro (mul) e o véu da noite caiu de 0,30 para 0,20.
  const K = [   // [hora, mul rgb, brilho rgb, força do brilho, escuro, estrelas]
    [0.0, [150, 158, 204], [70, 90, 160], 0.0, 0.20, 1],
    [4.6, [150, 158, 204], [80, 90, 160], 0.0, 0.20, 1],
    [5.5, [168, 150, 184], [255, 130, 110], 0.14, 0.16, 0.5],    // fim da madrugada: o céu abre em violeta
    [6.2, [255, 178, 150], [255, 140, 80], 0.34, 0.08, 0.05],    // nascer do sol: rosa e laranja
    [7.2, [255, 222, 190], [255, 190, 130], 0.16, 0.0, 0],
    [9.5, [255, 244, 228], [255, 230, 190], 0.06, 0.0, 0],
    [12.0, [255, 255, 252], [255, 252, 235], 0.10, 0.0, 0],      // meio-dia: sol branco, quase sem cor
    [14.5, [255, 246, 226], [255, 235, 190], 0.06, 0.0, 0],
    [16.6, [255, 224, 170], [255, 195, 110], 0.15, 0.0, 0],      // tarde dourada
    [17.8, [255, 170, 115], [255, 125, 60], 0.32, 0.04, 0],      // pôr do sol
    [18.5, [205, 112, 118], [255, 85, 70], 0.26, 0.14, 0.1],     // o sol toca o horizonte: vermelho e magenta
    [19.0, [160, 132, 180], [170, 80, 130], 0.08, 0.17, 0.5],     // crepúsculo roxo
    [19.6, [150, 158, 204], [70, 90, 160], 0.0, 0.20, 1],         // noite: azul de lua
    [24.0, [150, 158, 204], [70, 90, 160], 0.0, 0.20, 1],
  ];
  const lerp = (a, b, k) => a + (b - a) * k;
  const suave = (k) => k * k * (3 - 2 * k);
  C.hora = (S) => (((S && S.min) || 0) / 60) % 24;
  C.estado = function (S) {
    const t = C.hora(S); let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], k = suave(V.clamp((t - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1));
    const cor = (x, y) => [0, 1, 2].map((j) => Math.round(lerp(x[j], y[j], k)));
    const dia = t >= 5.5 && t < 18.5;
    const fd = (t - 5.5) / 13, fn = ((t - 18.5 + 24) % 24) / 11;
    return { t, mul: cor(a[1], b[1]), brilho: cor(a[2], b[2]), forca: lerp(a[3], b[3], k), escuro: lerp(a[4], b[4], k), estrelas: lerp(a[5], b[5], k),
      dia, sol: V.clamp(fd, 0, 1), lua: V.clamp(fn, 0, 1) };
  };
  C.externa = (G) => !!(G && G.room && G.room.theme !== 'interior' && !G.room.semCeu);
  // véu de escuridão ao ar livre (o sistema de luz soma isto à escuridão própria da sala)
  // de dia, a escuridão fixa das salas externas (o tom de fim de tarde em que o jogo nasceu) quase some
  C.escuro = function (G) {
    if (!C.externa(G)) return 0;
    const e = C.estado(G.S), dia = V.clamp(1 - e.escuro / 0.3, 0, 1);
    return e.escuro - (G.room.dark || 0) * (0.5 + 0.3 * dia);     // de dia quase some; à noite, metade (a lua clareia)
  };

  // ---------- céu: estrelas, sol e lua (atrás das camadas da frente do fundo) ----------
  const hash = (i) => { let h = (i * 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return (h % 10000) / 10000; };
  const chuva = () => { const k = V.climaVisual ? V.climaVisual.k : {}; return Math.min(1, Math.max(k.chuva || 0, k.nuvem || 0, k.areia || 0) + (k.neblina || 0) * 0.5); };   // céu fechado esconde sol, lua e estrelas
  C.ceu = function (ctx, cam, G) {
    if (!C.externa(G)) return;
    const e = C.estado(G.S), w = W(), h = H(), tempo = (G.S && G.S.playtime) || 0, vel = Math.max(0, 1 - 1.5 * chuva());
    if (vel <= 0.02) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (C._depois && e.estrelas > 0.02) {   // estrelas: fixas no céu, piscando devagar (depois do véu da noite, só no alto)
      for (let i = 0; i < 110; i++) {
        const x = (hash(i * 3 + 1) * w * 1.3 - cam.x * 0.02 + w * 2) % w, y = hash(i * 7 + 2) * h * 0.32;
        const a = e.estrelas * vel * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tempo * (0.6 + hash(i) * 1.6) + i))) * (hash(i * 11) < 0.15 ? 1 : 0.55);
        ctx.fillStyle = 'rgba(220,228,255,' + a.toFixed(3) + ')'; const s = hash(i * 13) < 0.1 ? 2 : 1; ctx.fillRect(x, y, s, s);
      }
    }
    const horiz = h * 0.6;
    if (e.dia && !C._depois) {         // sol: nasce à esquerda, passa alto ao meio-dia e se põe à direita
      const x = w * (0.08 + 0.84 * e.sol), y = horiz - Math.sin(Math.PI * e.sol) * h * 0.46, baixo = 1 - Math.sin(Math.PI * e.sol);
      const c = [255, Math.round(lerp(250, 130, baixo)), Math.round(lerp(225, 60, baixo))].join(',');
      let g = ctx.createRadialGradient(x, y, 4, x, y, 230 + baixo * 120);
      g.addColorStop(0, 'rgba(' + c + ',' + (0.42 * vel).toFixed(3) + ')'); g.addColorStop(0.25, 'rgba(' + c + ',' + (0.16 * vel).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g; ctx.fillRect(x - 360, y - 360, 720, 720);
      ctx.fillStyle = 'rgba(' + c + ',' + (0.85 * vel).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 20 + baixo * 6, 0, 7); ctx.fill();
    } else if (!e.dia && C._depois) {   // lua: atravessa a noite do mesmo jeito (depois do véu, como as estrelas)
      const x = w * (0.08 + 0.84 * e.lua), y = h * 0.34 - Math.sin(Math.PI * e.lua) * h * 0.26, a = vel * V.clamp(1 - Math.abs(e.lua - 0.5) * 0.4, 0, 1);
      const g = ctx.createRadialGradient(x, y, 2, x, y, 150);
      g.addColorStop(0, 'rgba(190,205,240,' + (0.22 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(190,205,240,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 150, y - 150, 300, 300);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(226,232,246,' + (0.92 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(170,180,205,' + (0.5 * a).toFixed(3) + ')';
      for (const [dx, dy, r] of [[-4, -3, 3], [5, 2, 2.2], [-2, 6, 1.8]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  };

  C.ceuNoite = function (ctx, cam, G) { C._depois = true; try { C.ceu(ctx, cam, G); } finally { C._depois = false; } };
  // ---------- cor da cena: tinta da hora e luz do lado do sol ----------
  C.grade = function (ctx, cam, G) {
    if (!C.externa(G)) return;
    const e = C.estado(G.S), w = W(), h = H(), vel = 1 - Math.min(0.7, chuva());
    const [r, g, b] = e.mul;
    ctx.save();
    if (r < 254 || g < 254 || b < 254) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; ctx.fillRect(0, 0, w, h); }
    if (e.dia) {
      const alto = Math.sin(Math.PI * e.sol), k = V.clamp((alto - 0.25) / 0.75, 0, 1) * vel;
      if (k > 0.01) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(205,225,255,' + (0.42 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,250,240,' + (0.07 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }
    }
    if (e.forca > 0.01) {
      const lado = e.dia ? e.sol : 0.5, x = w * (0.08 + 0.84 * lado), y = e.dia ? h * 0.6 - Math.sin(Math.PI * e.sol) * h * 0.46 : h * 0.2;
      const gr = ctx.createRadialGradient(x, y, 10, x, y, w * 0.95);
      gr.addColorStop(0, 'rgba(' + e.brilho.join(',') + ',' + (e.forca * vel).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + e.brilho.join(',') + ',0)');
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  };

  // ---------- janelas acesas à noite ----------
  C.luzes = function (G, cam, L) {
    if (!C.externa(G)) return;
    const e = C.estado(G.S); if (e.escuro < 0.1) return;
    const k = Math.min(1, (e.escuro - 0.1) / 0.3);
    for (const p of G.ents) {
      if (p.kind !== 'predio' || p.escuro || p.x < cam.x - 300 || p.x > cam.x + W() + 300) continue;
      L.push({ x: p.x, y: p.y - Math.min(220, (p.alt || 300) * 0.42), r: 150, s: 0.55 * k, c: '255,185,110', fl: 0 });
    }
  };

  C.instala = function () {
    if (C._ok) return; C._ok = true;
    const M = V.mundo;
    // a noite do jogo (NPCs, monstros noturnos, missões) segue o céu: 18:30 às 5:30
    M.noite = (S) => { const t = C.hora(S); return t >= 18.5 || t < 5.5; };
    M.escuro = (G) => C.escuro(G);
    // avisos de nascer e pôr do sol (no lugar de "Anoitece" às 20h e "Amanhece" às 6h)
    const up = M.update; M.update = function (dt, G) {
      const t0 = C.hora(G.S); up(dt, G); const t1 = C.hora(G.S);
      if (C.externa(G)) {
        const passou = (x) => (t0 < x && t1 >= x) || (t0 > t1 && (t0 < x || t1 >= x));
        if (passou(18.5)) G.toast('O sol se põe.');
        if (passou(5.5)) G.toast('O sol nasce. Dia ' + G.S.dia + '.');
      }
    };
    // as janelas entram no sistema de luz
    const ga = V.fx.gatherLights; V.fx.gatherLights = function (G, cam) { const L = ga(G, cam); C.luzes(G, cam, L); return L; };
  };
})((window.V = window.V || {}));
