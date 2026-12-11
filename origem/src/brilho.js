(function (V) {
  'use strict';
  // Brilho do que dá para usar.
  //
  // O cenário tem muita coisa só de enfeite; o jogador precisa saber, sem apertar E em tudo, o que é
  // pegável, bebível, examinável ou mecanismo. Cada objeto interativo ganha um halo quente pulsando no
  // pé e brasas subindo; o que está ao alcance (o que o [E] vai usar) acende mais forte.
  // Pessoas e saídas ficam de fora: elas já se leem pela figura e pela seta.
  //
  // O halo é um sprite pré-desenhado (um drawImage por objeto), barato até no celular.
  const COR = {
    item: [255, 214, 120], material: [255, 214, 120], arma: [255, 214, 120],
    water: [120, 200, 255], poco: [120, 200, 255],
    mecanismo: [255, 150, 70], alavanca: [255, 150, 70], tc_porta: [255, 150, 70],
    sign: [235, 220, 190], ponto: [255, 214, 120],
    fogueira: [255, 170, 80], cooking: [255, 170, 80], bancada: [255, 200, 140], bau: [255, 214, 120],
  };
  const FORA = new Set(['conversa', 'pessoa', 'npc', 'companion', 'iniciado', 'aliado', 'exit', 'door', 'casa', 'predio', 'grade']);
  const sprites = {};
  function halo(rgb) {
    const k = rgb.join(',');
    if (sprites[k]) return sprites[k];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(' + k + ',0.9)'); gr.addColorStop(0.25, 'rgba(' + k + ',0.45)');
    gr.addColorStop(0.6, 'rgba(' + k + ',0.12)'); gr.addColorStop(1, 'rgba(' + k + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); c._estatico = true;
    return (sprites[k] = c);
  }
  function corDe(e) {
    if (!e || !e.interact || e.gone || e.removed || e.semBrilho) return null;
    if (FORA.has(e.kind) || e.type === 'enemy') return null;
    return COR[e.kind] || [255, 214, 120];
  }
  const B = (V.brilho = { ligado: true });

  // Estaca de pressão (o enigma do Posto Fozag): estaca de ferro Boamek num soquete de pedra, com runa.
  // Solta: alta, a runa pulsa âmbar (chama o olho). Pressionada: afunda no soquete e a runa acende firme.
  B.estaca = function (ctx, x, y, pressed, t) {
    x = Math.round(x); y = Math.round(y);
    const h = pressed ? 30 : 74, top = y - h;
    ctx.save();
    // soquete de pedra
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d3630'; ctx.fillRect(x - 22, y - 12, 44, 12);
    ctx.fillStyle = '#5c534a'; ctx.fillRect(x - 22, y - 12, 44, 3);
    ctx.fillStyle = '#1c1814'; ctx.fillRect(x - 11, y - 11, 22, 4);
    ctx.fillStyle = '#7a6f62'; ctx.fillRect(x - 20, y - 12, 6, 2); ctx.fillRect(x + 9, y - 12, 8, 2);
    // haste de ferro (escura com fio de luz à esquerda)
    ctx.beginPath(); ctx.moveTo(x - 8, y - 10); ctx.lineTo(x - 8, top + 14); ctx.lineTo(x, top); ctx.lineTo(x + 8, top + 14); ctx.lineTo(x + 8, y - 10); ctx.closePath();
    const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
    g.addColorStop(0, '#8d8a86'); g.addColorStop(0.3, '#55524f'); g.addColorStop(1, '#24221f');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#121110'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c9c4bb'; ctx.fillRect(x - 7, top + 13, 2, Math.max(4, h - 26));       // fio de luz
    // anéis de amarração e a runa
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 10, top + 18, 20, 4); ctx.fillRect(x - 10, top + h - 22, 20, 3);
    const pulso = pressed ? 1 : 0.55 + 0.45 * Math.sin(t * 3.2);
    const ry = top + Math.min(40, h * 0.5);
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(x, ry, 0, x, ry, pressed ? 34 : 26);
    rg.addColorStop(0, 'rgba(255,170,60,' + (0.55 * pulso) + ')'); rg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - 36, ry - 36, 72, 72);
    ctx.fillStyle = 'rgba(255,205,120,' + (0.6 + 0.4 * pulso) + ')';
    ctx.fillRect(x - 1, ry - 6, 2, 12); ctx.fillRect(x - 4, ry - 3, 8, 2); ctx.fillRect(x - 3, ry + 2, 2, 2); ctx.fillRect(x + 1, ry + 2, 2, 2);
    if (pressed) {           // o soquete acende: a estaca travou
      const sg = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 40);
      sg.addColorStop(0, 'rgba(255,160,60,0.4)'); sg.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = sg; ctx.fillRect(x - 40, y - 48, 80, 50);
    }
    ctx.restore();
  };
  B.desenha = function (ctx, cam, G) {
    if (!B.ligado || !G.ents || G.player.dead) return;
    const t = G.time || 0; const alvo = G.alvoE;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const e of G.ents) {
      const rgb = corDe(e); if (!rgb) continue;
      let pr = null; try { pr = e.prompt ? e.prompt(G) : true; } catch (x) { pr = null; }
      if (!pr) continue;                                 // já usado / indisponível agora: apaga
      const r = e.rect ? e.rect() : { x: e.x - 16, y: e.y - 32, w: 32, h: 32 };
      const cx = r.x + r.w / 2 - cam.x, base = r.y + r.h - cam.y;
      if (cx < -120 || cx > V.W + 120) continue;
      const foco = e === alvo;
      const fase = (e._fase = e._fase || Math.random() * 6.28);
      const pulso = 0.55 + 0.45 * Math.sin(t * 2.6 + fase);
      const tam = Math.max(56, Math.min(150, Math.max(r.w, r.h) * 1.7)) * (foco ? 1.3 : 1);
      ctx.globalAlpha = (foco ? 0.7 : 0.42) * (0.7 + 0.3 * pulso);
      ctx.drawImage(halo(rgb), cx - tam / 2, base - r.h / 2 - tam / 2, tam, tam);          // halo no corpo
      ctx.globalAlpha = (foco ? 0.6 : 0.36) * pulso;
      ctx.drawImage(halo(rgb), cx - tam * 0.6, base - tam * 0.12, tam * 1.2, tam * 0.24);  // luz no chão
      // brasas subindo
      const n = foco ? 5 : 3;
      ctx.fillStyle = 'rgb(' + rgb.join(',') + ')';
      for (let i = 0; i < n; i++) {
        const ciclo = ((t * 0.45 + i / n + fase) % 1);
        const px = cx + Math.sin((ciclo * 6 + i * 2.1 + fase)) * r.w * 0.45;
        const py = base - 4 - ciclo * (r.h + 26);
        ctx.globalAlpha = (1 - ciclo) * (foco ? 1 : 0.8);
        const sz = i % 2 ? 2 : 3; ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
      }
      // cintilar: estrelinha de quatro pontas no alto, piscando a cada ~2,5 s (lê até em cenário claro)
      const pis = Math.max(0, Math.sin(t * 2.5 + fase * 3)); const k = pis * pis * pis;
      if (k > 0.05) {
        const sx = Math.round(cx + Math.sin(fase) * r.w * 0.25), sy = Math.round(base - r.h - 4), L = 3 + 7 * k;
        ctx.globalAlpha = 0.95 * k; ctx.fillStyle = '#fff6e0';
        ctx.fillRect(sx - 1, Math.round(sy - L), 2, Math.round(L * 2)); ctx.fillRect(Math.round(sx - L), sy - 1, Math.round(L * 2), 2);
        ctx.globalAlpha = 0.5 * k; ctx.drawImage(halo(rgb), sx - 12, sy - 12, 24, 24);
      }
    }
    ctx.restore();
  };
})(window.V = window.V || {});
