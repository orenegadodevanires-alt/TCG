(function (V) {
  'use strict';
  const T = V.TILE;
  const Wd = (V.World = {});

  Wd.tileAt = function (room, tx, ty) {
    if (tx < 0 || tx >= room.w) return 1;           // bordas laterais são paredes
    if (ty < 0) return 0;
    if (ty >= room.h) return 0;                     // abismo abaixo (mata ao cair)
    return room.grid[ty][tx];
  };

  // Move o corpo em X e depois em Y, resolvendo colisão com tiles e retângulos sólidos (portas).
  // Sem teletransporte: a posição só é corrigida contra a geometria real.
  Wd.move = function (b, dx, dy, room, solids) {
    b.hitWall = false; b.hitCeil = false;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 12));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) {
        b.x += sx;
        const hit = Wd.collide(b, room, solids, 'x', sx);
        if (hit) { b.vx = 0; b.hitWall = true; }
      }
      if (sy) {
        const prevBottom = b.y + b.h - sy;
        b.y += sy;
        const hit = Wd.collide(b, room, solids, 'y', sy, prevBottom);
        if (hit) {
          if (sy > 0) b.onGround = true; else b.hitCeil = true;
          b.vy = 0;
        }
      }
    }
    // escadaria: o pé acompanha a rampa (sobe e desce sem pular)
    const rx = b.x + b.w / 2, ry = Wd.rampaY(room, rx);
    if (ry != null && b.vy >= 0) {
      const fy = b.y + b.h;
      if ((fy >= ry - 3 || (b.naRampa && ry - fy < 24)) && fy <= ry + 34) { b.y = ry - b.h; b.vy = 0; b.onGround = true; b.naRampa = true; }
      else b.naRampa = false;
    } else b.naRampa = false;
    // limites do mundo
    if (b.x < 0) { b.x = 0; b.vx = 0; }
    if (b.x + b.w > room.w * T) { b.x = room.w * T - b.w; b.vx = 0; }
  };

  // ---------- escadarias ----------
  // Degraus de um tile em sequência (2 ou mais) viram escadaria andável: os blocos dos degraus
  // deixam de ser parede e o pé segue a rampa. O desenho é a escada pintada do autor (cenario.js).
  Wd.rampas = function (room) {
    if (room._rampas) return room._rampas;
    const R = [], sem = new Set(), w = room.w, h = room.h;
    let lid = 0; for (let ty = 0; ty < h; ty++) { if (room.grid[ty].filter((t) => t === 1).length >= w * 0.9) lid = ty + 1; else break; }
    const s = [];
    for (let tx = 0; tx < w; tx++) { let y = -1; for (let ty = Math.max(1, lid); ty < h; ty++) if (room.grid[ty][tx] === 1) { y = ty; break; } s.push(y); }
    const tira = (c0, c1, base) => { for (let c = c0; c <= c1; c++) for (let y = s[c]; y < base; y++) sem.add(c * 1000 + y); };
    const plano = (c, base) => c >= 0 && c < w && s[c] === base;
    for (const dir of [-1, 1]) {        // -1: sobe para a direita; +1: desce para a direita
      for (let a = 1; a < w - 2; a++) {
        let n = 0; while (a + n + 1 < w && s[a + n] > 0 && s[a + n + 1] > 0 && s[a + n + 1] - s[a + n] === dir) n++;
        if (n < 2) continue;
        // a rampa avança sobre o chão plano antes (subida) ou depois (descida) do lance
        if (dir < 0) {
          const base = s[a], top = s[a + n]; let extra = 0; while (extra < Math.ceil(n * 0.6) && plano(a - extra - 1, base)) extra++;
          R.push({ x0: (a + 1 - extra) * T, y0: base * T, x1: (a + n) * T, y1: top * T, dir, n, m0: 0, m1: 26 });
          tira(a + 1, a + n - 1, base);
        } else {
          const top = s[a], base = s[a + n]; let extra = 0; while (extra < Math.ceil(n * 0.6) && plano(a + n + extra + 1, base)) extra++;
          R.push({ x0: (a + 1) * T, y0: top * T, x1: (a + n + 1 + extra) * T, y1: base * T, dir, n, m0: 26, m1: 0 });
          tira(a + 1, a + n - 1, base); for (let y = s[a + n]; y < base; y++) sem.add((a + n) * 1000 + y);
        }
        a += n;
      }
    }
    room._rampas = R; room._semColisao = sem;
    return R;
  };
  Wd.rampaY = function (room, x) {
    // m0/m1: trecho plano nas pontas (o corpo tem largura: chega ao alto antes de encostar na parede)
    for (const r of Wd.rampas(room)) if (x >= r.x0 && x <= r.x1) { const a = r.x0 + r.m0, b = r.x1 - r.m1; return r.y0 + (r.y1 - r.y0) * V.clamp((x - a) / (b - a), 0, 1); }
    return null;
  };

  Wd.collide = function (b, room, solids, axis, d, prevBottom) {
    let hit = false;
    const sem = room._semColisao || (Wd.rampas(room), room._semColisao);
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.001) / T);
    const y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.001) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = Wd.tileAt(room, tx, ty);
        if (!t || t === 3) continue;                  // 3 = decoração sem colisão
        if (sem.size && sem.has(tx * 1000 + ty)) continue;   // degrau que virou escadaria
        const left = tx * T, top = ty * T;
        if (t === 2) { // plataforma de mão única: só ao descer, vindo de cima
          if (axis === 'y' && d > 0 && prevBottom <= top + 0.5 && !b.dropThrough) { b.y = top - b.h; hit = true; }
          continue;
        }
        if (axis === 'x') { b.x = d > 0 ? left - b.w : left + T; hit = true; }
        else { b.y = d > 0 ? top - b.h : top + T; hit = true; }
      }
    }
    if (solids) {
      for (const s of solids) {
        if (!(b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y)) continue;
        if (axis === 'x') { b.x = d > 0 ? s.x - b.w : s.x + s.w; hit = true; }
        else { b.y = d > 0 ? s.y - b.h : s.y + s.h; hit = true; }
      }
    }
    return hit;
  };

  // Há chão sólido logo abaixo do ponto? (usado pela IA para não cair em abismos)
  Wd.groundAt = function (room, px, py) {
    const tx = Math.floor(px / T), ty = Math.floor(py / T);
    for (let y = ty; y < ty + 3; y++) { const t = Wd.tileAt(room, tx, y); if (t === 1 || t === 2) return true; }
    return false;
  };

  // Conjunto de peças pintadas usado pela sala (room.tiles manda; senão, pelo ambiente)
  Wd.tilesetOf = function (room) {
    const k = room.tiles || V.TILESET_POR_SALA[room.id] || V.TILESET_POR_AMBIENTE[V.art.bgSet(room)] || null;
    return k && V.art.hasTileset(k) ? k : null;
  };

  // Desenha os tiles visíveis. Com o cenário pintado do autor (src/cenario.js) a sala é montada como
  // lugar; sem ele, cai na arte procedural de sempre.
  Wd.drawTiles = function (ctx, room, cam) {
    if (V.cenario && V.cenario.tiles(ctx, room, cam)) return;
    const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(room.w - 1, Math.floor((cam.x + V.W) / T));
    const y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(room.h - 1, Math.floor((cam.y + V.H) / T));
    const kind = room.tileset || 'sand';
    const at = (tx, ty) => (ty < 0 || ty >= room.h || tx < 0 || tx >= room.w ? 0 : room.grid[ty][tx]);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = room.grid[ty][tx];
        if (!t) continue;
        const px = Math.round(tx * T - cam.x), py = Math.round(ty * T - cam.y);
        if (t === 2) {
          ctx.drawImage(V.art.tile('plank', 'top'), 0, 0, T, 14, px, py, T, 14);
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, py + 14, T, 3);
          continue;
        }
        if (t === 3) { ctx.globalAlpha = 0.9; ctx.drawImage(V.art.tile('stone', ''), px, py); ctx.globalAlpha = 1; continue; }
        const above = at(tx, ty - 1);
        const deep = above === 1 && at(tx, ty - 2) === 1;
        ctx.drawImage(V.art.tile(deep && kind === 'sand' ? 'dark' : kind, above ? '' : 'top'), px, py);
      }
    }
  };
})((window.V = window.V || {}));
