(function (V) {
  'use strict';
  // Chefes gigantes novos (data/gigantes.js, V.GIGANTES_ATLAS): desenho por animação nomeada, carregamento
  // sob demanda (só o chefe da sala), recompensas de toda vitória e o horário fixo de renascer.
  //
  // Desenho: cada animação é uma tira horizontal. O quadro sai do estado:
  //   especial (V.especiais) -> animação do especial; preparo, execução e recuperação ocupam as frações 'q'
  //   golpe básico (windup/strike/recover) -> def.gigGolpe com as mesmas frações
  //   chase -> run (ou walk); patrol/search -> walk; hurt/esp_fase -> hurt; dead -> die (segura o último)
  const GG = (V.gigantes = {});
  const AT = () => V.GIGANTES_ATLAS || {};
  const IMGS = {};             // chefe -> { anim: Image }

  GG.carrega = function (chefe) {
    if (IMGS[chefe]) return IMGS[chefe];
    const a = AT()[chefe]; if (!a) return null;
    const o = (IMGS[chefe] = {});
    for (const n in a.anims) { const im = new Image(); im.decoding = 'async'; im.src = 'assets/gigantes/' + a.anims[n].file; o[n] = im; }
    return o;
  };
  GG.solta = function (manter) { for (const k in IMGS) if (!manter.has(k)) { for (const n in IMGS[k]) IMGS[k][n].src = ''; delete IMGS[k]; } };
  GG.chefeDe = (d) => (d && typeof d.sprite === 'string' && d.sprite.indexOf('gig:') === 0 ? d.sprite.slice(4) : null);
  // pede as folhas dos gigantes presentes na sala (na troca de sala e quando um aparece)
  GG.prepara = function (G) {
    const tem = new Set();
    for (const e of G.ents || []) if (e.type === 'enemy') { const c = GG.chefeDe(e.def); if (c) { tem.add(c); GG.carrega(c); } }
    // e os das salas vizinhas: o chefe da sala seguinte já chega desenhado (antes aparecia por um instante com a
    // forma da criatura base, pequena e de outra cor, até a folha carregar)
    const R = G.room; if (R) for (const d of R.entities) if (d.to && V.ROOMS[d.to]) for (const x of V.ROOMS[d.to].entities) if (x.type === 'enemy') { const c = GG.chefeDe(V.ENEMIES[x.kind]); if (c) { tem.add(c); GG.carrega(c); } }
    GG.solta(tem);
  };

  // ---------- quadro da vez ----------
  const prog = (v, tot) => Math.max(0, Math.min(0.999, v / Math.max(0.01, tot)));
  function faixa(n, q, fase, p) {      // fase 0 preparo, 1 execução, 2 recuperação; p em [0,1)
    const a = Math.round(q[0] * n), b = Math.max(a + 1, Math.round(q[1] * n));
    const ini = [0, a, b][fase], fim = [a, b, n][fase];
    return Math.min(n - 1, ini + Math.floor(p * Math.max(1, fim - ini)));
  }
  GG.quadro = function (e) {
    const a = AT()[GG.chefeDe(e.def)]; if (!a) return null;
    const A = a.anims, d = e.def, st = e.state, t = e.t || 0;
    const ciclo = (nome, k) => { const s = A[nome]; return s ? [nome, Math.floor(t * s.fps * (k || 1)) % s.n] : null; };
    if (e.dead || st === 'dead') { const s = A.die; return ['die', Math.min(s.n - 1, Math.floor((e.deadT || 0) * s.fps))]; }
    if (st === 'esp' && V.especiais) {
      const i = V.especiais.folha(e.espInst), df = i && i.def;
      if (df && df.anim && A[df.anim]) {
        const s = A[df.anim], q = df.q || [0.33, 0.66], pr = df.prep || 0.01, ex = df.exec || 0.01, rc = df.rec || 0.5;
        const tt = i.t || 0, fase = tt < pr ? 0 : tt < pr + ex || i.mov ? 1 : 2;
        const p = fase === 0 ? prog(tt, pr) : fase === 1 ? prog(tt - pr, ex) : prog(tt - pr - ex, rc);
        return [df.anim, faixa(s.n, q, fase, p)];
      }
      return ciclo('idle');
    }
    if (st === 'esp_fase') return ciclo(A.dor ? 'dor' : 'hurt', 1.2);
    const gb = d.gigGolpe;
    if (gb && A[gb.anim] && (st === 'windup' || st === 'strike' || st === 'recover')) {
      const at = d.attack, s = A[gb.anim];
      if (st === 'windup') return [gb.anim, faixa(s.n, gb.q, 0, prog(e.st, at.windup))];
      if (st === 'strike') return [gb.anim, faixa(s.n, gb.q, 1, prog(e.st, at.active))];
      return [gb.anim, faixa(s.n, gb.q, 2, prog(e.st, at.recover || 0.6))];
    }
    if (st === 'hurt') { const s = A.hurt; return ['hurt', Math.min(s.n - 1, Math.floor((e.st || 0) * s.fps * 1.6))]; }
    if (st === 'chase' || st === 'flee') return ciclo(A.run ? 'run' : 'walk');
    if (st === 'patrol' || st === 'search' || st === 'espreita') return Math.abs(e.vx) > 6 ? ciclo('walk') : ciclo('idle');
    return ciclo('idle');
  };

  const tinta = new Map();
  function vermelho(im, s, i) {
    const k = im.src + ':' + i; let c = tinta.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d');
      g.drawImage(im, i * s.w, 0, s.w, s.h, 0, 0, s.w, s.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,70,50,0.65)'; g.fillRect(0, 0, s.w, s.h);
      if (tinta.size > 120) tinta.clear();
      tinta.set(k, c);
    }
    return c;
  }
  // desenha o corpo; devolve false se a folha ainda não chegou (quem chamou desenha o corpo antigo)
  GG.desenha = function (ctx, e, cam) {
    const chefe = GG.chefeDe(e.def), a = AT()[chefe]; if (!a) return false;
    const imgs = GG.carrega(chefe), q = GG.quadro(e); if (!q) return false;
    let [nome, i] = q; let s = a.anims[nome], im = imgs[nome];
    if (!im || !im.complete || !im.naturalWidth) { nome = 'idle'; s = a.anims.idle; im = imgs.idle; i = 0; if (!im || !im.complete || !im.naturalWidth) return false; }
    const x = e.cx() - cam.x, y = e.feetY() - cam.y;
    if (x < -s.w - 100 || x > V.W + s.w + 100) return true;
    ctx.save();
    if (e.dead && e.deadT > 6) ctx.globalAlpha *= Math.max(0, 1 - (e.deadT - 6) / 2);
    // sombra de contato
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(x, y - 2, e.w * 0.55, 10, 0, 0, 7); ctx.fill();
    ctx.translate(Math.round(x), Math.round(y)); ctx.scale(e.face || 1, 1);
    ctx.drawImage(im, i * s.w, 0, s.w, s.h, -s.ax, -s.ay, s.w, s.h);
    if (e.flash > 0) { ctx.globalAlpha *= Math.min(0.8, e.flash * 1.6); ctx.drawImage(vermelho(im, s, i), -s.ax, -s.ay); }
    ctx.restore();
    if (e.showHp > 0 && !e.dead && !V.ehChefe(e.def)) {       // variantes da Torre (sem barra de chefe): barra pequena
      const bw = 90, bx = x - bw / 2, by = y - e.h - 18;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#b3261e'; ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), 5);
    }
    return true;
  };

  // o desenho do corpo do inimigo passa por aqui quando ele é gigante novo (instalado no carregamento do
  // script, antes dos módulos que envolvem o draw, como o tom das variantes da Torre)
  if (V.Enemy && !V.Enemy.prototype._gig) {
    const dc = V.Enemy.prototype.drawCorpo;
    V.Enemy.prototype.drawCorpo = function (ctx, cam) {
      if (GG.chefeDe(this.def) && GG.desenha(ctx, this, cam)) { ctx.globalAlpha = 1; return; }
      const sp = this.def.sprite;
      if (GG.chefeDe(this.def)) {   // folha a caminho: uma sombra do tamanho do gigante, em vez da criatura base pequena
        const x = this.x + this.w / 2 - cam.x, y = this.y + this.h - cam.y; ctx.save(); ctx.fillStyle = 'rgba(10,6,8,0.55)'; ctx.beginPath(); ctx.ellipse(x, y - this.h * 0.45, this.w * 0.45, this.h * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); return;
      }
      return dc.call(this, ctx, cam);
    };
    // durante o especial o draw troca o estado pela pose antiga; o gigante quer o estado real
    const dr = V.Enemy.prototype.draw;
    V.Enemy.prototype.draw = function (ctx, cam) {
      if (!GG.chefeDe(this.def)) return dr.call(this, ctx, cam);
      const A0 = ctx.globalAlpha; if (this.oculto) ctx.globalAlpha = 0.1;
      try { this.drawBase(ctx, cam); } finally { ctx.globalAlpha = A0; }
      if (V.especiais) V.especiais.desenhaAtor(ctx, this, cam);
    };
    V.Enemy.prototype._gig = true;
  }

  // ---------- recompensas ----------
  function solta(G, e, id, n) {
    for (let k = 0; k < n; k++) {
      const it = V.makeEntity({ type: 'item', id: 'drop_' + Math.random().toString(36).slice(2, 7), item: id, tx: Math.floor(e.cx() / V.TILE), ty: Math.floor(e.feetY() / V.TILE) }, G);
      if (!it) continue; it.x = e.cx() + (k - n / 2) * 26 + (Math.random() - 0.5) * 30; it.y = e.feetY(); it.drop = true; G.ents.push(it);
    }
  }
  GG.recompensa = function (G, e) {
    const R = (V.GIGANTES_RECOMPENSA || {})[e.kind]; if (!R || e.lacaio) return null;
    const S = G.S, sorte = V.economia && V.economia.sorteDrop ? V.economia.sorteDrop(S) : 1, out = { ouro: R.ouro, arma: null };
    if (R.ouro && G.addGold) G.addGold(R.ouro);
    for (const [id, n] of R.itens || []) if (V.itemDef && V.itemDef(id)) solta(G, e, id, n);
    if (R.mats) { S.mats = S.mats || {}; for (const k in R.mats) S.mats[k] = (S.mats[k] || 0) + R.mats[k]; }
    if (R.arma && V.itemDef && V.itemDef(R.arma[0]) && Math.random() < R.arma[1] * sorte) { solta(G, e, R.arma[0], 1); out.arma = R.arma[0]; }
    G.toast('Recompensa: ' + R.ouro + ' de ouro' + (R.itens && R.itens.length ? ', bálsamos' : '') + (R.mats ? ' e materiais' : '') + (out.arma ? '. Uma arma rara caiu!' : '.'));
    return out;
  };

  // ---------- renascer em horário fixo ----------
  // Depois da primeira vitória, o chefe volta à própria sala todo dia na hora marcada (V.GIGANTES_RENASCE).
  // Só reaparece quando Zero entra na sala depois dessa hora (no mínimo 12 h de jogo depois da última
  // vitória). A revanche não refaz a história: não dispara eventos nem avança etapas; só dá recompensas.
  const agora = (S) => (S.dia || 1) * 1440 + (S.min || 0);
  GG.proxima = function (S, hora, desde) {
    const min = desde + 12 * 60; let d = Math.floor(min / 1440), t = d * 1440 + hora * 60;
    if (t < min) t += 1440;
    return t;
  };
  GG.estado = (S) => (S.gig = S.gig || {});
  GG.horaTexto = (h) => (h < 10 ? '0' : '') + h + 'h';
  GG.registra = function (G, e) {
    const kind = e.revancheDe || e.kind, R = (V.GIGANTES_RENASCE || {})[kind]; if (!R) return;
    const S = G.S, st = GG.estado(S);
    st[kind] = { prox: GG.proxima(S, R.hora, agora(S)), vitorias: ((st[kind] && st[kind].vitorias) || 0) + 1 };
    G.toast((V.ENEMIES[kind] ? V.ENEMIES[kind].name : 'O chefe') + ' volta a rondar este lugar todo dia às ' + GG.horaTexto(R.hora) + '.');
  };
  GG.renasce = function (G) {
    const S = G.S, room = G.room; if (!S || !room) return null;
    for (const kind in (V.GIGANTES_RENASCE || {})) {
      const R = V.GIGANTES_RENASCE[kind]; if (R.sala !== room.id || !S.killed || !S.killed[R.id]) continue;
      const st = GG.estado(S)[kind]; if (!st || agora(S) < st.prox) continue;
      if (G.ents.some((x) => x.type === 'enemy' && x.revancheDe === kind && !x.dead)) continue;
      const ent = room.entities.find((x) => x.id === R.id); if (!ent || !V.ENEMIES[kind]) continue;
      const e = new V.Enemy({ id: 'rev_' + kind, kind, tx: ent.tx, ty: ent.ty, dormant: true }, G);
      e.revancheDe = kind; e.emboscada = true; e.noGold = true;       // não entra no registro de mortos; o ouro vem da recompensa
      G.ents.push(e); st.prox = Infinity;                               // até a próxima vitória
      GG.prepara(G);
      G.toast((V.ENEMIES[kind].name || 'Algo') + ' voltou.');
      return e;
    }
    return null;
  };

  GG.instala = function () {
    if (GG._ok) return; GG._ok = true;
    const G = V.game;
    // o Ninho: o Tecelão de Carne agora é o chefe gigante (o id cb_t1 continua, saves antigos valem)
    const nin = V.ROOMS && V.ROOMS.caverna_b && V.ROOMS.caverna_b.entities.find((x) => x.id === 'cb_t1');
    if (nin && V.ENEMIES.tecelao_carne) { nin.kind = 'tecelao_carne'; nin.noGold = true; }
    const lr = G.loadRoom;
    G.loadRoom = function () { const r = lr.apply(this, arguments); try { GG.renasce(G); GG.prepara(G); } catch (err) { console.error(err); } return r; };
    V.estado.on('matou', (G2, d) => {
      const e = d.e; if (!e || !e.def || e.lacaio) return;
      const k = e.revancheDe || e.kind;
      if ((V.GIGANTES_RECOMPENSA || {})[e.kind]) GG.recompensa(G2, e);
      if ((V.GIGANTES_RENASCE || {})[k]) GG.registra(G2, e);
    });
  };
})((window.V = window.V || {}));
