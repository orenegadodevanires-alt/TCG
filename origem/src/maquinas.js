window.V = window.V || {};
// Máquinas do autor nos mecanismos (versão 2.8.3; pedido de 19/11: "tá vendo essas máquinas de engrenagem? Mandei
// diversas outras para substituir, cada uma com propósito diferente; substitua pela que mais combina e crie movimento").
// Cada mecanismo da história ganha a máquina que combina com o que ele faz; as engrenagens que faltam aparecem como
// encaixe vazio (com brilho de dica) e, consertada, a máquina inteira se mexe: engrenagens nos furos, ponteiros,
// correntes, luzes e o tranco quando Zero tenta sem a peça. A lógica (peças, flags, portas) continua a de sempre.
// Coordenadas em pixels da arte (assets/mecanismos), medidas sobre a folha.
(function (V) {
  'use strict';
  const MQ = (V.maquinas = {});
  const MZ = () => V.mecanismos;
  // furo: [x, y, raio, engrenagem, sentido, falta?]  (falta: é a peça que o jogador traz)
  MQ.CONF = {
    // Campo: o portão de pedra da Câmara Lacrada — abridor de passagem (parede com três furos de engrenagem e a trava)
    portao_campo: { peca: 'maq_abridor_passagem', h: 176, furos: [[105, 64, 14, 'eng_ferro_a', 1], [66, 86, 15, 'eng_bronze_b', -1], [87, 130, 21, 'eng_bronze_a', 1, true]], luz: [176, 92, '255,180,90'] },
    // Campo: a laje do símbolo sobre a Passagem Sob o Campo — estela de runa (acende quando o símbolo encaixa)
    selo_campo: { peca: 'painel_runa', h: 104, runa: [71, 85, '255,70,60'] },
    // Ponte da Garganta: guincho da ponte levadiça (falta a engrenagem central)
    ponte: { peca: 'maq_ponte_levadica', h: 176, furos: [[185, 56, 48, 'eng_ferro_b', 1, true], [260, 121, 42, 'eng_ferro_a', -1], [186, 141, 15, 'eng_planeta_a', 1]], corrente: [[122, 18], [12, 180]] },
    // Torre do Sino: o mecanismo do relógio e do sino (falta uma engrenagem Fozag)
    torre: { peca: 'maq_relogio_gigante', h: 184, furos: [[198, 120, 24, 'eng_bronze_b', 1, true], [203, 56, 19, 'eng_planeta_b', -1], [118, 150, 18, 'eng_tripla', 1]], relogio: [[118, 58, 44], [35, 128, 22]] },
    // Galerias: três nichos, três símbolos de pedra (as três fechaduras de cor acendem)
    selo_galeria: { peca: 'painel_tres_chaves', h: 118, nichos: [[60, 100, '255,70,60'], [270, 100, '90,140,255'], [470, 100, '80,230,110']] },
    // Laboratório: porta da Contenção com placa de credencial (porta de latão de engrenagens)
    porta_cont: { peca: 'latao_porta', h: 196, furos: [[95, 64, 44, 'eng_bronze_a', 1], [166, 126, 30, 'eng_bronze_b', -1], [100, 190, 44, 'eng_bronze_a', -1], [181, 201, 22, 'eng_planeta_c', 1]], placa: [214, 150, '120,220,255'] },
    // Laboratório: painel da Cela 9 (três fusíveis)
    painel_cela: { peca: 'painel_maquina_a', h: 150, mostradores: [[40, 40, 18], [95, 35, 18], [135, 57, 11], [182, 50, 14]], fusiveis: [[150, 172], [172, 172], [194, 172]] },
    // Laboratório: o gerador do setor (um fusível)
    gerador: { peca: 'maq_gerador_antigo', h: 168, furos: [[108, 105, 12, 'eng_ferro_a', 1, true], [77, 136, 16, 'eng_bronze_b', -1]], volante: [231, 110, 56], pulso: [110, 70, '120,200,255'] },
  };

  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  function brilho(ctx, x, y, r, cor, a) {
    if (a <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(' + cor + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + cor + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function furoVazio(ctx, x, y, r, t) {
    ctx.save(); ctx.fillStyle = 'rgba(6,4,3,0.92)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(220,170,90,' + (0.45 + 0.25 * Math.sin(t * 3)).toFixed(3) + ')'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.stroke(); ctx.restore();
    brilho(ctx, x, y, r + 10, '255,200,120', 0.1 + 0.07 * Math.sin(t * 3));
  }

  MQ.desenha = function (ctx, e, cam, G) {
    const C = MQ.CONF[e.id]; if (!C) return false;
    const M = MZ(); if (!M || !M.pronta(C.peca)) { if (M) M.pede(C.peca); return false; }
    const img = M.pede(C.peca); if (!ok(img)) return false;
    const done = e.isDone(G), t = G.time || 0, k = C.h / img.naturalHeight, w = img.naturalWidth * k;
    const vib = e.pegou > 0 ? Math.sin(t * 80) * 1.5 * e.pegou : e.tranco > 0 ? Math.sin(t * 60) * 2.2 * e.tranco : 0;
    const bx = e.x - cam.x - w / 2 + vib, by = e.y - cam.y - C.h;      // canto superior esquerdo da arte na tela
    const P = (px, py) => [bx + px * k, by + py * k];
    // sombra de contato
    ctx.save(); ctx.translate(e.x - cam.x, e.y - cam.y + 2); ctx.scale(1, 0.18); const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.55);
    sg.addColorStop(0, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(-w * 0.6, -w * 0.6, w * 1.2, w * 1.2); ctx.restore();
    ctx.drawImage(img, Math.round(bx), Math.round(by), w, C.h);
    const a = e.ang || 0;      // ângulo (src/mecanismos.js: acelera quando consertada, desacelera parada)
    // corrente da ponte: elos correndo pela diagonal quando gira
    if (C.corrente) {
      const [p0, p1] = C.corrente.map((q) => P(q[0], q[1]));
      ctx.save(); ctx.strokeStyle = 'rgba(40,32,26,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -a * 18;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); ctx.restore();
    }
    // engrenagens nos furos (a que falta: encaixe vazio até Zero trazer a peça)
    for (const [fx, fy, r, gid, sent, falta] of C.furos || []) {
      const [cx, cy] = P(fx, fy), d = r * 2 * k * 1.08;
      if (falta && !done) { furoVazio(ctx, cx, cy, r * k, t); continue; }
      M.gira(ctx, gid, cx, cy, d, a * sent * (30 / Math.max(10, r)) + fx * 0.01);
    }
    if (C.volante) { const [cx, cy] = P(C.volante[0], C.volante[1]), R = C.volante[2] * k;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a * 0.9); ctx.strokeStyle = 'rgba(30,24,20,0.85)'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.86, 0); ctx.stroke(); } ctx.restore(); }
    // relógio: ponteiros andando (só com a máquina consertada; parada, marca a hora em que travou)
    for (const [rx, ry, rr] of C.relogio || []) {
      const [cx, cy] = P(rx, ry), R = rr * k, h = done ? t * 0.35 : 2.1, m = done ? t * 4.2 : 4.7;
      ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = '#1c140d'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, R * 0.09); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(h) * R * 0.5, -Math.cos(h) * R * 0.5); ctx.stroke();
      ctx.lineWidth = Math.max(1.5, R * 0.06); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(m) * R * 0.78, -Math.cos(m) * R * 0.78); ctx.stroke();
      ctx.fillStyle = '#b08a3a'; ctx.beginPath(); ctx.arc(0, 0, Math.max(2, R * 0.08), 0, 7); ctx.fill(); ctx.restore();
    }
    // mostradores do painel: agulhas tremendo (ligado) ou caídas no zero (sem fusíveis)
    for (const [mx, my, mr] of C.mostradores || []) {
      const [cx, cy] = P(mx, my), R = mr * k, ang = done ? -0.6 + 0.9 * Math.sin(t * 1.7 + mx) + 0.05 * Math.sin(t * 23 + mx) : -2.2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.strokeStyle = '#7a1a10'; ctx.lineWidth = Math.max(1.4, R * 0.12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R * 0.8); ctx.stroke(); ctx.restore();
    }
    if (C.fusiveis) {
      const tem = done ? C.fusiveis.length : Math.min(C.fusiveis.length, (G.S.mats && G.S.mats.fusivel) || 0);
      C.fusiveis.forEach(([fx, fy], i) => { const [cx, cy] = P(fx, fy), on = done || i < tem;
        ctx.fillStyle = on ? 'rgba(210,180,90,0.95)' : 'rgba(10,8,6,0.92)'; ctx.fillRect(cx - 4 * k * 2, cy - 10 * k * 2, 8 * k * 2, 20 * k * 2);
        if (done) brilho(ctx, cx, cy, 14, '255,210,120', 0.25 + 0.15 * Math.sin(t * 5 + i)); });
    }
    // luzes: placa de credencial, lâmpada da trava, pulso do gerador, runa, nichos
    if (C.luz) { const [cx, cy] = P(C.luz[0], C.luz[1]); brilho(ctx, cx, cy, 22, C.luz[2], done ? 0.35 + 0.15 * Math.sin(t * 2) : 0.06); }
    if (C.placa) { const [cx, cy] = P(C.placa[0], C.placa[1]); brilho(ctx, cx, cy, 26, C.placa[2], done ? 0.45 : 0.12 + 0.1 * Math.sin(t * 4)); }
    if (C.pulso) { const [cx, cy] = P(C.pulso[0], C.pulso[1]); brilho(ctx, cx, cy, 40, C.pulso[2], done ? 0.22 + 0.2 * Math.max(0, Math.sin(t * 6)) : 0); }
    if (C.runa) { const [cx, cy] = P(C.runa[0], C.runa[1]);
      if (!done) { ctx.save(); ctx.fillStyle = 'rgba(8,5,4,0.62)'; ctx.fillRect(bx + 18 * k, by + 18 * k, (142 - 36) * k, (169 - 36) * k); ctx.restore(); }
      brilho(ctx, cx, cy, 46, C.runa[2], done ? 0.35 + 0.2 * Math.sin(t * 2.5) : 0.05 + 0.04 * Math.sin(t * 3)); }
    if (C.nichos) for (const [nx, ny, cor] of C.nichos) { const [cx, cy] = P(nx, ny);
      if (!done) { ctx.save(); ctx.fillStyle = 'rgba(8,6,5,0.58)'; ctx.fillRect(cx - 52 * k, cy - 70 * k, 104 * k, 140 * k); ctx.restore(); }
      brilho(ctx, cx, cy, 40, cor, done ? 0.3 + 0.15 * Math.sin(t * 2 + nx) : 0.04); }
    if (e.pegou > 0) brilho(ctx, e.x - cam.x, e.y - cam.y - C.h * 0.5, w * 0.5, '255,190,90', 0.3 * e.pegou);
    return true;
  };

  MQ.instala = function () {
    if (MQ._ok) return; MQ._ok = true;
    const K = V.KINDS; if (!K || !K.mecanismo) return;
    const drw = K.mecanismo.draw, rc = K.mecanismo.rect;
    K.mecanismo.draw = function (ctx, cam, G) { if (MQ.desenha(ctx, this, cam, G)) return; return drw.call(this, ctx, cam, G); };
    // a área de examinar acompanha o tamanho da máquina
    K.mecanismo.rect = function () { const C = MQ.CONF[this.id]; if (!C) return rc.call(this); const w = Math.min(160, C.h * 0.9); return { x: this.x - w / 2, y: this.y - Math.min(140, C.h), w, h: Math.min(140, C.h) + 4 }; };
    // as peças entram na carga da sala (sem piscar ao entrar)
    const M = MZ(); if (M && M.preparaSala) { const ps = M.preparaSala; M.preparaSala = function (room) { const n = ps.apply(this, arguments); for (const d of (room && room.entities) || []) { const C = d.type === 'mecanismo' && MQ.CONF[d.id]; if (C) { M.pede(C.peca); for (const f of C.furos || []) M.pede(f[3]); } } return n; }; }
  };
})(window.V);
