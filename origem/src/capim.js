window.V = window.V || {};
// Capim alto para se esconder (pedido do autor, 18/11: "nem existe esse mato... precisa deixar esse mato mais alto
// pro Zero se esconder e aparecer uma opção (se esconder) pra ficar furtivo").
//  - Zona 'sombra' com capim: true (Lago Seco, missão Paciência de Caçador) vira uma moita de capim seco alto,
//    feita dos tufos pintados do kit (_comum/kit_mato), em duas camadas: atrás e NA FRENTE de Zero.
//  - Dentro de qualquer esconderijo aparece [E] Esconder; escondido, Zero fica agachado e meio apagado, com o
//    aviso "ESCONDIDO" acima dele. Andar devagar não denuncia; correr ou pular sai do esconderijo.
(function (V) {
  'use strict';
  const CP = (V.capim = {});
  const T = () => V.TILE;
  const tufos = () => { const L = V.TILESETS && V.TILESETS._comum && V.TILESETS._comum.kit_mato; return (L || []).filter((q) => q.img && q.img.naturalWidth); };
  // moita: tufos lado a lado com sobreposição, alturas e espelhos variando (determinístico pela posição)
  function moita(ctx, x0, w, chao, alt, cam, tom, frente) {
    const L = tufos(); if (!L.length) return false;
    const passo = 26; let i = Math.floor(x0 / 7);
    ctx.save(); if (tom) ctx.filter = tom;
    for (let x = x0 - 14; x < x0 + w + 6; x += passo, i++) {
      const q = L[i % L.length], h = alt * (0.82 + ((i * 37) % 23) / 100), ww = q.w * h / q.h, dx = ((i * 13) % 9) - 4 + (frente ? 11 : 0);
      ctx.save(); ctx.translate(Math.round(x + dx - cam.x), Math.round(chao - cam.y + 3)); if ((i + (frente ? 1 : 0)) % 2) ctx.scale(-1, 1);
      ctx.drawImage(q.img, -ww / 2, -h, ww, h); ctx.restore();
    }
    ctx.restore(); return true;
  }
  const dentro = (G, e) => { const P = G.player; return P && V.overlap(P.rect(), e.rect ? e.rect() : { x: e.x, y: e.y, w: e.w, h: e.h }); };

  CP.instala = function () {
    if (CP._ok) return; CP._ok = true;
    const K = V.KINDS.sombra; if (!K) return;
    const mk = K.make, dr = K.draw;
    K.make = function (d) { const o = mk.call(this, d); o.capim = !!d.capim; return o; };
    K.rect = function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; };
    K.draw = function (ctx, cam, G) {
      if (this.capim && moita(ctx, this.x, this.w, this.y + this.h, 96, cam, 'brightness(0.62) saturate(0.9)', false)) return;
      return dr.apply(this, arguments);
    };
    // [E] Esconder: dentro do esconderijo, ainda não escondido
    K.prompt = function (G) { const P = G.player; return dentro(G, this) && !P.noCapim ? (this.capim ? 'Esconder no capim' : 'Esconder na sombra') : null; };
    K.interact = function (G) {
      const P = G.player; P.noCapim = true; P.vx = 0;
      G.toast(this.capim ? 'Zero se abaixa no capim. Parado, ninguém o vê.' : 'Zero se encosta na sombra.');
      if (V.audio) V.audio.play('ui');
    };
    // escondido: dentro e agachado (pelo [E] ou segurando ↓), sem correr
    const esc = V.escondido;
    V.escondido = function (G) {
      const P = G.player; if (!P) return false;
      const zona = G.ents.some((e) => e.kind === 'sombra' && dentro(G, e));
      if (!zona) { P.noCapim = false; return false; }
      if (P.noCapim && (Math.abs(P.vx) > 140 || !P.onGround)) P.noCapim = false;    // correu ou pulou: saiu
      return (P.noCapim && Math.abs(P.vx) < 140) || esc(G);
    };
    // camada da frente do capim e o aviso "ESCONDIDO"
    const FX = V.fx, fr = FX.frente;
    FX.frente = function (ctx, cam, G) {
      const r = fr.apply(this, arguments);
      try {
        if (G && G.ents && G.scene === 'play') {
          for (const e of G.ents) if (e.kind === 'sombra' && e.capim) moita(ctx, e.x, e.w, e.y + e.h, 70, cam, 'brightness(0.85)', true);
          const P = G.player;
          if (P && !P.dead && V.escondido(G)) {
            const x = P.x + P.w / 2 - cam.x, y = P.y - cam.y - 18;
            ctx.save(); ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 40, y - 12, 80, 17);
            ctx.fillStyle = '#b8e0a0'; ctx.fillText('ESCONDIDO', x, y + 1); ctx.restore();
          }
        }
      } catch (e) { /* enfeite nunca derruba o quadro */ }
      return r;
    };
    // escondido, Zero aparece agachado e mais apagado
    const Pp = V.Player && V.Player.prototype, pd = Pp && Pp.draw;
    if (pd) Pp.draw = function (ctx, cam) {
      const G = V.game, h = G && G.player === this && V.escondido(G);
      if (!h) return pd.apply(this, arguments);
      ctx.save(); ctx.globalAlpha *= 0.62;
      const fy = this.y + this.h - cam.y; ctx.translate(0, fy); ctx.scale(1, 0.86); ctx.translate(0, -fy);
      const r = pd.apply(this, arguments); ctx.restore(); return r;
    };
  };
})(window.V);
