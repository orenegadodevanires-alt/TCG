window.V = window.V || {};
// Objetos que eram desenhados em código passam a usar a arte do autor (pedido de 18/11: "objetos que não foram
// substituídos por artes originais", "marcação de lápis numa parede que não existe"). Cada troca cai de volta no
// desenho antigo só enquanto a imagem ainda não chegou.
//   inscrições (riscos, frases arranhadas) -> pedaço de muro de tijolo partido, com as marcas NELE
//   tábua (placa no poste) -> tampa de tábuas dos mecanismos num poste da mesma madeira
//   placa na parede / selo -> placa de ferro / painel rúnico      quadro de avisos -> quadro de cavalete
//   marco -> fragmento de coluna       incubadora -> incubadora de vidro      sino -> sino de bronze
//   barril d'água -> barril com torneira   bica/cisterna -> cocho de pedra com água   bancada -> bancada de ferreiro
//   lâmpada de gaiola -> lanterna pendurada em corrente     pedra de luz -> monte de pedras com veios acesos
//   ossos de lobo no chão -> ossos e crânio da arte do Campo
(function (V) {
  'use strict';
  const AO = (V.arteObjetos = {});
  const imgs = {};
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  const obj = (n) => { let i = imgs[n]; if (!i) { i = imgs[n] = new Image(); i.src = 'assets/objetos/' + n + '.png'; } return ok(i) ? i : null; };
  const mec = (n) => { const MZ = V.mecanismos; if (!MZ || !MZ.pede) return null; const i = MZ.pede(n); return ok(i) ? i : null; };
  const kit = (k, j) => { const L = V.TILESETS && V.TILESETS._comum && V.TILESETS._comum[k]; const q = L && L[j || 0]; return q && ok(q.img) ? q : null; };
  const peca = (ctx, id, x, y, h, o) => !!(V.art && V.art.desenhaPeca && V.art.desenhaPeca(ctx, id, x, y, h, o));
  const sombra = (ctx, x, y, w) => { const g = ctx.createRadialGradient(x, y, 2, x, y, w); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.18); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - w, y - w, w * 2, w * 2); ctx.restore(); };
  const fit = (ctx, img, x, y, h, w) => { const ww = w || Math.round(img.naturalWidth * h / img.naturalHeight); ctx.drawImage(img, Math.round(x - ww / 2), Math.round(y - h), ww, h); return ww; };
  AO.pede = function () { for (const n of ['laje_tijolo', 'lousa', 'incubadora']) obj(n); for (const n of ['tampa_madeira', 'placa_quadrada', 'painel_runa']) mec(n); };

  // marcas arranhadas sobre a pedra (o desenho das marcas fica; o que muda é que agora há pedra embaixo)
  const risco = (ctx, x0, y0, x1, y1) => { ctx.strokeStyle = 'rgba(12,8,6,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = 'rgba(220,190,150,0.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 1, y0 + 1); ctx.lineTo(x1 + 1, y1 + 1); ctx.stroke(); };

  AO.ponto = function (ctx, e, x, y, G) {
    const f = e.forma;
    if (f === 'inscricao') {
      const L = obj('laje_tijolo'); if (!L) return false;
      sombra(ctx, x, y, 70); const h = 150, w = fit(ctx, L, x, y + 4, h); const y0 = y - h + 40;
      const voz = e.ev && /^voz_/.test(e.ev);
      if (voz) {
        const a = 0.25 + 0.2 * Math.sin((e.t || 0) * 1.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,60,30,' + a * 0.4 + ')'; ctx.beginPath(); ctx.ellipse(x, y0 + 26, 40, 26, 0, 0, 7); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(210,90,50,' + (a + 0.3) + ')'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const xx = x - 28 + i * 14; ctx.beginPath(); ctx.moveTo(xx, y0 + 10); ctx.lineTo(xx + 5, y0 + 26); ctx.lineTo(xx - 2, y0 + 38); if (i % 2) { ctx.moveTo(xx - 4, y0 + 20); ctx.lineTo(xx + 7, y0 + 18); } ctx.stroke(); }
      } else if (/^Riscos/.test(e.text || '')) {
        for (let i = 0; i < 18; i++) { const xx = x - 34 + (i % 9) * 8, yy = y0 + 8 + Math.floor(i / 9) * 30; if (i % 5 === 4) risco(ctx, xx - 30, yy + 18, xx + 2, yy + 2); else risco(ctx, xx, yy, xx, yy + 22); }
      } else {
        for (let l = 0; l < 3; l++) for (let i = 0; i < 8; i++) { const xx = x - 36 + i * 10, yy = y0 + 10 + l * 16; risco(ctx, xx, yy + 8, xx + 5, yy); if (i % 3 === 0) risco(ctx, xx + 2, yy + 4, xx + 8, yy + 4); }
      }
      void w; return true;
    }
    if (f === 'placa_parede' || f === 'selo') {
      const I = mec(f === 'selo' ? 'painel_runa' : 'placa_quadrada'); if (!I) return false;
      fit(ctx, I, x, y - 92, f === 'selo' ? 46 : 44); return true;
    }
    if (f === 'quadro') { const I = obj('lousa'); if (!I) return false; sombra(ctx, x, y, 40); fit(ctx, I, x, y + 2, 112); return true; }
    if (f === 'incubadora') {
      const I = obj('incubadora'); if (!I) return false; sombra(ctx, x, y, 60); fit(ctx, I, x, y + 2, 150);
      return true;
    }
    if (f === 'marco') {
      const S = V.TILESETS && V.TILESETS.rochas, q = S && S.props && S.props.colunas && S.props.colunas[9];
      if (!q || !ok(q.img)) return false; sombra(ctx, x, y, 40); fit(ctx, q.img, x, y + 4, 92);
      for (let l = 0; l < 3; l++) risco(ctx, x - 8, y - 56 + l * 9, x + 8, y - 56 + l * 9);
      return true;
    }
    if (f == null || f === 'tabua') {
      const I = mec('tampa_madeira'); if (!I) return false;
      sombra(ctx, x, y, 24);
      // poste: uma tábua da própria tampa, em pé; placa: a tampa deitada
      ctx.drawImage(I, 0, 0, 34, I.naturalHeight, Math.round(x - 4), Math.round(y - 52), 8, 52);
      ctx.save(); ctx.translate(Math.round(x), Math.round(y - 52)); ctx.rotate(-Math.PI / 2); ctx.drawImage(I, -14, -26, 28, 52); ctx.restore();
      return true;
    }
    return false;
  };

  // ossos de lobo largados (Toca): os ossos e o crânio da arte do Campo (chamado pelo desenho da expansão C1/C2)
  AO.osso = function (ctx, e, cam) {
    const S = V.TILESETS && V.TILESETS.campo, p = S && S.props && S.props.deco.find((q) => q.nome === 'ossos_cranio');
    if (!p || !ok(p.img)) return false;
    const x = e.x - cam.x, y = e.y - cam.y + Math.sin(e.bob || 0) * 1.5; ctx.drawImage(p.img, Math.round(x - 24), Math.round(y - 24), 48, 26); return true;
  };
  AO.instala = function () {
    if (AO._ok) return; AO._ok = true;
    const A = V.art, K = V.KINDS;
    if (A && A.drawPonto) { const o = A.drawPonto; A.drawPonto = function (ctx, e, x, y, G) { if (AO.ponto(ctx, e, x, y, G)) return; return o.apply(this, arguments); }; }
    if (A && A.drawBarril) { const o = A.drawBarril; A.drawBarril = function (ctx, x, y) { if (peca(ctx, 'mobilia_barril_04', x, y + 2, 56)) return; return o.apply(this, arguments); }; }
    if (A && A.drawBell) { const o = A.drawBell; A.drawBell = function (ctx, x, y, t, ring) { const r = Math.sin(t * 9) * ring * 0.25; ctx.save(); ctx.translate(x, y - 70); ctx.rotate(r); const f = peca(ctx, 'mobilia_sino_01', 0, 70, 70); ctx.restore(); if (f) return; return o.apply(this, arguments); }; }
    if (K.water) { const o = K.water.draw; K.water.draw = function (ctx, cam, G) { const L = this.label || ''; if (/^(Cisterna|Bica|Nascente|Fonte de pedra)/.test(L) && peca(ctx, 'mobilia_cocho_01', this.x - cam.x, this.y - cam.y + 2, 46)) return; if (/^(Cantil|Barril)/.test(L) && peca(ctx, 'mobilia_barril_04', this.x - cam.x, this.y - cam.y + 2, 56)) return; return o.apply(this, arguments); }; }
    if (K.bancada) { const o = K.bancada.draw; K.bancada.draw = function (ctx, cam) { if (peca(ctx, 'mobilia_bancada_06', this.x - cam.x, this.y - cam.y + 2, 70)) return; return o.apply(this, arguments); }; }
    if (K.lampada) {
      const o = K.lampada.draw;
      K.lampada.draw = function (ctx, cam) {
        const C = kit('kit_correntes', 0); const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), y0 = Math.round(this.top - cam.y), bal = Math.sin(this.t * 0.9) * 2;
        if (!C || !V.CONSTRUCOES || !V.CONSTRUCOES.mobilia_candelabro_06) return o.apply(this, arguments);
        ctx.drawImage(C.img, x - 3, y0, 6, Math.max(4, y - 36 - y0));
        ctx.save(); ctx.translate(x + bal, y); if (!peca(ctx, 'mobilia_candelabro_06', 0, 8, 46)) { ctx.restore(); return o.apply(this, arguments); } ctx.restore();
        const g = ctx.createRadialGradient(x + bal, y - 12, 1, x + bal, y - 12, 26); g.addColorStop(0, 'rgba(220,255,210,' + 0.45 * this.k + ')'); g.addColorStop(1, 'rgba(90,150,110,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x + bal - 26, y - 38, 52, 52); ctx.restore();
      };
    }
    if (K.pedra_luz) {
      const o = K.pedra_luz.draw;
      K.pedra_luz.draw = function (ctx, cam) {
        const q = kit('kit_pedras', (Math.round(this.x / 48)) % 2) || kit('kit_pedras', 0); if (!q) return o.apply(this, arguments);
        const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), w = this.larg * 2.2, h = w * q.h / q.w;
        ctx.drawImage(q.img, x - w / 2, y - h + 4, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = this.cor, k = this.k;    // veios acesos entre as pedras
        const g = ctx.createRadialGradient(x, y - h * 0.4, 1, x, y - h * 0.4, w * 0.6); g.addColorStop(0, 'rgba(' + c + ',' + (0.35 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g; ctx.fillRect(x - w, y - h * 1.4, w * 2, h * 1.6);
        ctx.strokeStyle = 'rgba(' + c + ',' + (0.8 * k).toFixed(3) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - w * 0.25, y - 3); ctx.lineTo(x - w * 0.1, y - h * 0.45); ctx.lineTo(x + w * 0.05, y - h * 0.3); ctx.lineTo(x + w * 0.2, y - h * 0.55); ctx.stroke();
        ctx.restore();
      };
    }
    // estacas do enigma do Posto: as estacas pintadas do kit; pressionada, afunda no chão
    if (A && A.drawStake) { const o = A.drawStake; A.drawStake = function (ctx, x, y, pressed, t) { const q = kit('kit_estacas', 0); if (!q) return o.apply(this, arguments); const h = pressed ? 30 : 70, w = Math.round(q.w * 70 / q.h * 0.55); sombra(ctx, x, y, 26); ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 90, 80, 90 + 2); ctx.clip(); ctx.drawImage(q.img, 0, 0, q.w * 0.55, q.h, Math.round(x - w / 2), Math.round(y - h), w, 70); ctx.restore(); if (!pressed) { const a = 0.25 + 0.15 * Math.sin(t * 3); ctx.fillStyle = 'rgba(255,220,150,' + a + ')'; ctx.fillRect(Math.round(x - 1), Math.round(y - h - 4), 2, 4); } }; }
    // obra ainda não começada: estacas do kit marcando o terreno, em vez de riscos
    if (A && A.drawObra) { const o = A.drawObra; A.drawObra = function (ctx, e, cam, G) { const q = kit('kit_estacas', 0); if (e.est == null || e.est < 0) { if (q) { const x = e.x - cam.x, y = e.y - cam.y; for (let k = -2; k <= 2; k++) ctx.drawImage(q.img, Math.round(x + k * e.w / 5 - 12), Math.round(y - 28), 24, 30); return; } } return o.apply(this, arguments); }; }
    AO.pede();
  };
})(window.V);
