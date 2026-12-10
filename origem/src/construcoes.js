(function (V) {
  'use strict';
  // Construções e mobília do autor (assets/construcoes, catálogo em V.CONSTRUCOES; docs/CATALOGO_CONSTRUCOES.md).
  //
  // São mais de mil peças (47 MB), então nada é carregado no início: cada sala pede as peças que usa
  // quando entra (V.construcoes.preparaSala) e a peça que ainda não chegou simplesmente não é desenhada
  // nesse quadro (o prédio cai na fachada procedural, a mobília some por um instante). As imagens são
  // estáticas, então o cache de filtros (src/filtro.js) cobre qualquer tom aplicado por cima.
  //
  //   V.art.desenhaConstrucao(ctx, id, x, yBase, h)   prédio ou móvel com a base em (x, yBase), centro em x
  //   V.art.drawObra(ctx, ent, cam, G)                obra progressiva (V.OBRAS) pelo estágio do relógio
  //   entidade 'movel' { peca, tx, ty, h, sobe (tiles acima do chão), face, alpha }   decoração
  const CO = (V.construcoes = {});
  const imgs = {};
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  CO.pede = function (id) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!d) return null;
    let i = imgs[id];
    if (!i) { i = imgs[id] = new Image(); i.decoding = 'async'; i.src = 'assets/construcoes/' + d.file; }
    return i;
  };
  CO.pronta = (id) => ok(imgs[id]);
  CO.carregadas = () => Object.keys(imgs).filter((k) => ok(imgs[k])).length;
  // pede tudo o que a sala usa (fachadas, móveis, estágios de obra)
  CO.preparaSala = function (room) {
    if (!room || !V.CONSTRUCOES) return 0;
    let n = 0;
    const quer = (id) => { if (id && V.CONSTRUCOES[id] && !imgs[id]) { CO.pede(id); n++; } };
    for (const d of room.entities || []) {
      quer(d.fachada); quer(d.peca);
      if (d.obra && V.OBRAS && V.OBRAS[d.obra]) for (const g of V.OBRAS[d.obra].estagios) { quer(g.peca); quer(g.andaime); }
    }
    for (const id of room.pecas || []) quer(id);
    return n;
  };
  // espera as peças da sala (testes e carregamento de sala com tela preta curta)
  CO.esperaSala = function (room, ms) {
    CO.preparaSala(room);
    const ids = new Set();
    for (const d of (room && room.entities) || []) { if (d.fachada) ids.add(d.fachada); if (d.peca) ids.add(d.peca); }
    const L = [...ids].map((k) => imgs[k]).filter(Boolean);
    return Promise.race([Promise.all(L.map((i) => (ok(i) ? 1 : new Promise((r) => { i.onload = r; i.onerror = r; })))), new Promise((r) => setTimeout(r, ms || 4000))]);
  };

  function desenha(ctx, id, x, y, h, o) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!d) return false;
    const i = CO.pede(id); if (!ok(i)) return false;
    o = o || {};
    h = h || d.hj; const k = h / d.h, w = d.w * k, base = d.ay * k;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (o.face < 0) ctx.scale(-1, 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.tom) ctx.filter = o.tom;
    ctx.drawImage(i, -w / 2, -base, w, h);
    ctx.restore();
    return true;
  }
  // x da porta (centro) de um prédio desenhado com centro em x e altura h
  CO.xPorta = function (id, x, h) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!d || !d.porta) return x;
    const w = d.w * (h || d.hj) / d.h; return x - w / 2 + d.porta.x * w;
  };
  CO.largura = (id, h) => { const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; return d ? d.w * (h || d.hj) / d.h : 0; };

  function instalaArte() {
    const A = V.art; if (!A || A._construcoes) return; A._construcoes = true;
    A.desenhaConstrucao = function (ctx, id, x, y, h, o) {
      // a fachada é ancorada pela porta: o prédio se desloca para a porta cair no ponto de entrada
      const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!d) return false;
      const hh = h && h > 60 ? h : d.hj;
      const dx = d.porta ? x - CO.xPorta(id, x, hh) : 0;
      return desenha(ctx, id, x + dx, y, hh, o);
    };
    A.desenhaPeca = desenha;
    // obra: estágio atual (peça do autor) + andaime na frente enquanto há trabalhadores; antes de começar, estacas
    A.drawObra = function (ctx, e, cam, G) {
      const O = V.OBRAS && V.OBRAS[e.obra]; if (!O) return;
      const x = e.x - cam.x, y = e.y - cam.y, i = e.est == null ? -1 : e.est;
      if (i < 0) {
        ctx.strokeStyle = '#6a5034'; ctx.lineWidth = 3;
        for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * e.w / 5, y); ctx.lineTo(x + k * e.w / 5 + 2, y - 26); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(200,190,160,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - e.w * 0.4, y - 20); ctx.lineTo(x + e.w * 0.4, y - 20); ctx.stroke();
        return;
      }
      const g = O.estagios[i] || {};
      if (g.peca) desenha(ctx, g.peca, x, y, g.h || O.h || null);
      if (g.andaime) desenha(ctx, g.andaime, x + (g.andaimeX || 0), y, g.andaimeH || 220, { alpha: 0.95 });
    };
  }

  // ---------- móvel / decoração ----------
  // Escala com Zero (prompt 8, Equipe 4): Zero tem ~95 px na tela, de 6 a 10 anos. Cabide e expositor de armas
  // não podem ter espadas maiores que ele (o cabide de 120 px deixava as lâminas acima da cabeça dele); armadura
  // e manequim têm tamanho de adulto, não de gigante. Vale para todas as salas que usam essas peças.
  const ALT_MAX = { cabide_armas: 78, expositor: 62, vitrine: 70, armadura: 118, manequim: 104, alvo: 96, bancada: 60, bigorna: 48 };
  CO.ALT_MAX = ALT_MAX;
  CO.alturaMovel = function (peca, h) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[peca]; if (!d || d.tipo !== 'mobilia') return h;
    const m = ALT_MAX[d.sub]; return m && (h || d.hj) > m ? m : h;
  };
  function instalaKind() {
    const K = V.KINDS; if (!K || K.movel) return;
    K.movel = {
      make(d) { return { id: d.id, peca: d.peca, x: (d.tx + 0.5) * V.TILE + (d.dx || 0), y: d.ty * V.TILE - (d.sobe || 0) * V.TILE, h: CO.alturaMovel(d.peca, d.h), face: d.face || 1, alpha: d.alpha, tom: d.tom }; },
      update() {},
      draw(ctx, cam) { desenha(ctx, this.peca, this.x - cam.x, this.y - cam.y, this.h, { face: this.face, alpha: this.alpha, tom: this.tom }); },
    };
  }
  CO.instala = function () {
    instalaArte(); instalaKind();
    if (V.estado && !CO._ev) { CO._ev = true; V.estado.on('entrou', (G) => CO.preparaSala(G.room)); }
  };
  if (V.art) instalaArte();
  if (V.KINDS) instalaKind();
})((window.V = window.V || {}));
