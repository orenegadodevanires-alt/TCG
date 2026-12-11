(function (V) {
  'use strict';
  // Repaginada 11/12 (pedido do autor: "substituir as máquinas que estão com imagens provisórias por imagens das
  // máquinas reais"). Os objetos que ainda eram retângulos desenhados no código passam a usar as peças do autor
  // (assets/mecanismos e mobília); o desenho antigo fica como reserva enquanto a imagem não carregou.
  //   runa         pedestais → estela de runa (painel_runa), traços / lacres acesos sobre a pedra
  //   alvo_defesa  mecanismo de contenção → coluna de latão com engrenagem girando e luzes
  //                estandarte → mastro de ferro com o pano do clã Vanires (o mesmo dos salões)
  //   elevador     tábuas → deck de tábuas do autor (ponte de tábuas), com as travas de ferro
  //   bau          caixa marrom → baú de mobília do autor
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  const MZ = () => V.mecanismos;
  function img(id) { const M = MZ(); if (!M) return null; if (!V.MEC_PECAS && M.carregaCatalogo) M.carregaCatalogo(); return M.pede(id); }
  function luz(ctx, x, y, r, cor, a) {
    if (a <= 0.01) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(' + cor + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + cor + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function sombra(ctx, x, y, w, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.2); const g = ctx.createRadialGradient(0, 0, 1, 0, 0, w * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -w / 2, w, w); ctx.restore();
  }
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); };

  function instala() {
    const K = V.KINDS; if (!K || instala.feito) return !!instala.feito;
    if (!K.runa || !K.alvo_defesa || !K.elevador || !K.bau) return false;
    instala.feito = true;

    // ---------- runa: estelas ----------
    const runaOld = K.runa.draw;
    K.runa.draw = function (ctx, cam, G) {
      const im = img('painel_runa'); if (!ok(im)) return runaOld.call(this, ctx, cam, G);
      const H = 84, k = H / im.naturalHeight, W = im.naturalWidth * k;
      for (let i = 0; i < this.n; i++) {
        const x = this.px(i) - cam.x, y = this.y - cam.y; if (x < -80 || x > V.W + 80) continue;
        const on = this.feito(G) || this.feitos.includes(i), bx = x - W / 2, by = y - H;
        const cx = bx + 71 * k, cy = by + 85 * k;
        sombra(ctx, x, y + 1, W * 1.3, 0.55);
        ctx.drawImage(im, Math.round(bx), Math.round(by), W, H);
        if (!on) { ctx.fillStyle = 'rgba(8,5,4,0.55)'; ctx.fillRect(bx + 18 * k, by + 18 * k, 106 * k, 133 * k); }
        if (this.d.cores) {
          // lacre de cera do clã no centro da estela
          const c = this.d.cores[i]; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 3, 0, 7); ctx.fill();
          luz(ctx, cx, cy, on ? 34 : 18, hex(c), on ? 0.55 : 0.12 + 0.06 * Math.sin(this.t * 3 + i));
        } else {
          const n = this.d.ordem[i], cor = on ? '150,250,190' : '230,200,140';
          ctx.save(); ctx.strokeStyle = 'rgba(' + cor + ',' + (on ? 0.95 : 0.75) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
          for (let q = 0; q < n; q++) { const lx = cx - (n - 1) * 2.2 + q * 4.4; ctx.beginPath(); ctx.moveTo(lx, cy - 8); ctx.lineTo(lx, cy + 8); ctx.stroke(); }
          ctx.restore();
          luz(ctx, cx, cy, on ? 36 : 16, on ? '120,240,160' : '255,200,130', on ? 0.4 + 0.1 * Math.sin(this.t * 4 + i) : 0.1 + 0.05 * Math.sin(this.t * 3 + i));
        }
      }
    };

    // ---------- alvo de defesa ----------
    const alvoOld = K.alvo_defesa.draw;
    K.alvo_defesa.draw = function (ctx, cam, G) {
      const x = this.x - cam.x, y = this.y - cam.y; if (x < -200 || x > V.W + 200) return;
      const barra = (yy) => { const w = 64, f = Math.max(0, this.hp / this.maxHp); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2 - 1, yy - 1, w + 2, 7); ctx.fillStyle = '#c0a040'; ctx.fillRect(x - w / 2, yy, w * f, 5); };
      if (this.d.estandarte) {
        const E = V.KINDS.emblema;
        if (!E || !(V.emblemas && ok(V.emblemas.img('vanires')))) { if (V.emblemas) V.emblemas.img('vanires'); return alvoOld.call(this, ctx, cam, G); }
        sombra(ctx, x, y + 1, 60, 0.5);
        // mastro de ferro com base de pedra e ponta dourada
        ctx.fillStyle = '#2a2622'; ctx.fillRect(Math.round(x - 12), Math.round(y - 12), 24, 12); ctx.fillStyle = '#3a3530'; ctx.fillRect(Math.round(x - 12), Math.round(y - 12), 24, 3);
        const g = ctx.createLinearGradient(x - 3, 0, x + 3, 0); g.addColorStop(0, '#1c1916'); g.addColorStop(0.5, '#5a534a'); g.addColorStop(1, '#1c1916');
        ctx.fillStyle = g; ctx.fillRect(Math.round(x - 3), Math.round(y - 168), 6, 158);
        ctx.fillStyle = '#c9a35a'; ctx.beginPath(); ctx.moveTo(x, y - 182); ctx.lineTo(x + 5, y - 168); ctx.lineTo(x - 5, y - 168); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3a2a1a'; ctx.fillRect(Math.round(x - 2), Math.round(y - 162), 58, 5);
        E.draw.call({ cla: 'vanires', modo: 'pano', x: this.x + 30, y: this.y - 52, h: 108, t: this.t, alfa: 1 }, ctx, cam);
        barra(y - 196); return;
      }
      const im = img('latao_coluna'); if (!ok(im)) return alvoOld.call(this, ctx, cam, G);
      const H = 132, k = H / im.naturalHeight, W = im.naturalWidth * k, f = this.hp / this.maxHp;
      sombra(ctx, x, y + 1, W * 1.4, 0.6);
      const tr = this.maxHp - this.hp > 1 && Math.sin(this.t * 40) > 0.6 ? 1 : 0;
      ctx.drawImage(im, Math.round(x - W / 2 + tr), Math.round(y - H), W, H);
      if (MZ() && MZ().gira) { MZ().gira(ctx, 'eng_bronze_a', x, y - H * 0.55, 40, this.t * 0.9); MZ().gira(ctx, 'eng_ferro_a', x + 18, y - H * 0.36, 24, -this.t * 1.5); }
      const cor = f > 0.5 ? '120,230,160' : f > 0.25 ? '255,200,90' : '255,80,60';
      for (const [dy, fase] of [[0.2, 0], [0.8, 2]]) luz(ctx, x, y - H * dy, 18, cor, 0.35 + 0.2 * Math.sin(this.t * 3 + fase));
      barra(y - H - 14);
    };

    // ---------- elevador: deck de tábuas do autor ----------
    const elevOld = K.elevador.draw;
    K.elevador.draw = function (ctx, cam, G) {
      const C = V.TILESETS && V.TILESETS._comum, P = C && C.pontes && C.pontes.find((p) => p.tipo === 'tabuas');
      if (!P || !ok(P.img)) return elevOld.call(this, ctx, cam, G);
      // correntes e polias do original, sem as tábuas: desenha tudo e cobre a plataforma com o deck
      elevOld.call(this, ctx, cam, G);
      const x = this.x - cam.x, y = this.y - cam.y, w = this.w, tr = this.mov ? Math.sin(this.t * 50) * 0.7 : 0;
      const dh = 30, sy = 0, shh = Math.round(P.h * 0.42);
      ctx.drawImage(P.img, 0, sy, P.w, shh, Math.round(x - 6), Math.round(y - 4 + tr), w + 12, dh);
      // travas de ferro nas pontas, onde a corrente prende
      ctx.fillStyle = '#4a4540'; for (const px of [x + 6, x + w - 14]) { ctx.fillRect(Math.round(px), Math.round(y - 6 + tr), 8, 12); ctx.fillStyle = '#7a746c'; ctx.fillRect(Math.round(px + 2), Math.round(y - 4 + tr), 4, 3); ctx.fillStyle = '#4a4540'; }
    };

    // ---------- baú do armazém ----------
    const bauOld = K.bau.draw;
    K.bau.draw = function (ctx, cam, G) {
      const x = this.x - cam.x, y = this.y - cam.y;
      if (V.art.desenhaPeca && V.CONSTRUCOES && V.CONSTRUCOES.mobilia_bau_03) { sombra(ctx, x, y + 1, 90, 0.5); if (V.art.desenhaPeca(ctx, 'mobilia_bau_03', x, y, 54)) return; }
      return bauOld.call(this, ctx, cam, G);
    };
    return true;
  }
  V.objetosReais = { instala };
  if (!instala() && typeof window !== 'undefined') window.addEventListener('load', instala);
})((window.V = window.V || {}));
