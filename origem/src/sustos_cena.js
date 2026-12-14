(function (V) {
  'use strict';
  // Sustos encenados (pedido do autor, 12/12/2026: "a tela fecha, vem uma pequena cutscene e você assume dali").
  // Mini-cutscenes feitas no próprio motor (V.aliados.cena: faixas de cinema, câmera, corte seco), sem arte nova:
  //  - REVELAÇÃO: a primeira vez que Zero dá de cara com uma espécie (por save). Corte para o preto, a câmera vai
  //    até a criatura, ela se vira e rosna com a voz dela, close no rosto com o grito, e a câmera volta para Zero.
  //    O jogador ouve a voz da espécie junto da imagem: é assim que aprende a reconhecer o som depois.
  //  - EMBOSCADA: quando o Diretor solta uma criatura do chão, do teto ou do escuro, às vezes (não sempre: o susto
  //    que sempre vem deixa de assustar) a tela corta seco para o close dela antes de devolver o controle.
  // Nunca durante fala, menu, arena, chefe ou outra cena; nunca duas seguidas; segure E para pular, como as outras.
  // O combate não muda: a criatura fica parada enquanto a cena roda e a luta começa do ponto em que estava.
  const W = V.W, H = V.H;
  const SC = (V.sustoCena = { cool: 0, pendente: null, stats: { revelacao: 0, emboscada: 0 } });
  const PENSA = ['Isso não é um animal.', 'Não respira... e está olhando para mim.', 'Corre ou luta. Agora.', 'Nunca vi nada assim.',
    'Fica calmo. Ele sente o medo.', 'Tem mais disso por aqui. Eu sei que tem.'];

  function especie(e) { const d = e.def || {}; return d.sprite || d.draw || e.kind; }
  function humano(e) { const d = e.def || {}; return d.draw === 'carniceiro' && !d.sprite || d.soldado || d.duelo || /fozag|duelista|ladra|bandido/.test(e.kind); }
  function livre(G) {
    return G && G.scene === 'play' && !G.cena && !G.dialog && !G.menu && !G.arenaFight && !(G.fade && G.fade.dir) && G.player && !G.player.dead
      && !(V.cutscene && V.cutscene.ativa && V.cutscene.ativa()) && !(V.scare && V.scare.def) && V.aliados && V.aliados.cena
      && !(G.ents || []).some((x) => x.type === 'enemy' && !x.dead && x.def && (x.def.gigante || x.def.boss || /_chefe$/.test(x.kind)));
  }
  function naTela(G, e) { return Math.abs(e.cx() - (G.player.x + G.player.w / 2)) < W * 0.62; }

  // close da criatura: o próprio sprite do jogo, ampliado, com luz de baixo, aberração e vinheta vermelha
  function close(ctx, G, e, t, forte) {
    ctx.fillStyle = '#050304'; ctx.fillRect(0, 0, W, H);
    const sc = Math.min(8, (H * 1.6) / Math.max(40, e.h)) * (1 + t * 0.12), jit = forte ? 7 : 3;   // corta as pernas: tronco e rosto
    const jx = (Math.random() - 0.5) * jit, jy = (Math.random() - 0.5) * jit;
    const cam = { x: e.cx(), y: e.feetY() };
    const pinta = (dx, f, a, op) => { ctx.save(); ctx.globalAlpha = a; if (op) ctx.globalCompositeOperation = op; ctx.translate(W / 2 + dx + jx, H * 0.42 + e.h * sc * 0.5 + jy); ctx.scale(sc, sc); if (f) ctx.filter = f; e.draw(ctx, cam); ctx.restore(); };
    pinta(-6, 'sepia(1) saturate(5) hue-rotate(-50deg) brightness(0.8)', 0.6);
    pinta(6, 'sepia(1) saturate(5) hue-rotate(160deg) brightness(0.7)', 0.45, 'lighter');
    pinta(0, 'contrast(1.25) brightness(1.15)', 1);
    const fl = V.imagem && V.imagem.flashMul ? V.imagem.flashMul() : 1;
    if (t < 0.08) { ctx.fillStyle = 'rgba(255,240,230,' + (1 - t / 0.08) * 0.85 * fl + ')'; ctx.fillRect(0, 0, W, H); }
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.8); g.addColorStop(0, 'rgba(90,0,0,0)'); g.addColorStop(1, 'rgba(110,0,0,0.85)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  }
  SC._close = close;       // testes
  const anima = (e) => (G, c, dt) => { e.t = (e.t || 0) + dt; e.vx = 0; };
  const px = (G) => G.player.x + G.player.w / 2;

  function devolve(G, e, pensamento) {
    SC.cool = 70;
    if (e && !e.dead) { e.face = V.sign(px(G) - e.cx()) || e.face; if (e.state === 'notice' || e.state === 'windup' || e.state === 'dormant') e.go('chase'); }
    if (V.medo) { if (pensamento && V.medo.sussurrar) V.medo.sussurrar(pensamento); if (V.medo.avisarLado && e) V.medo.avisarLado(e.cx() < px(G) ? -1 : 1, 1.2); }
    if (V.audio) V.audio.play('heart');
  }

  // 14/12/2026, pedido do autor: sem jump-scares de monstro ("não assustam e atrapalham a gameplay").
  // Revelação e emboscada ficam desligadas; o monstro aparece e luta normalmente, sem cortar a tela.
  SC.DESLIGADO = true;
  SC.revelacao = function (G, e) {
    if (SC.DESLIGADO) return false;
    if (!livre(G) || SC.cool > 0 || !naTela(G, e) || humano(e)) return false;
    const f = G.S.flags, vistos = f.especiesVistas = f.especiesVistas || {}, sp = especie(e);
    if (vistos[sp]) return false;
    vistos[sp] = 1; SC.stats.revelacao++;
    const nome = (e.def && e.def.name) || '';
    const fala = (papel) => V.vozes && V.vozes.fala ? V.vozes.fala(e, papel, 1) : V.audio.play('growl', { ent: e });
    V.aliados.cena(G, [
      { d: 0.35, preto: true, som: 'heart' },                                                                      // a tela fecha
      { d: 1.6, camX: () => e.cx(), vermelho: true, txt: nome, upd: anima(e),
        ini: (g) => { e.face = V.sign(px(g) - e.cx()) || e.face; e.go('windup'); fala('rosnado'); g.shake(0.25); V.fx.flick += 0.6; } },
      { d: 0.85, desenha: (ctx, g, c, t) => close(ctx, g, e, t, true), upd: anima(e),
        ini: (g) => { fala('ataque'); g.shake(0.9); V.fx.bigShake = 0.5; } },
      { d: 0.55, camX: (g) => (e.cx() + px(g)) / 2, som: 'heart' },
    ], (g) => devolve(g, e, PENSA[Math.floor(Math.random() * PENSA.length)]));
    return true;
  };

  SC.emboscada = function (G, e, modo) {
    if (SC.DESLIGADO) return false;
    if (!livre(G) || SC.cool > 0 || humano(e) || Math.random() > 0.45) return false;
    SC.stats.emboscada++;
    const vistos = (G.S.flags.especiesVistas = G.S.flags.especiesVistas || {}); vistos[especie(e)] = 1;   // a emboscada já é a apresentação
    const fala = (papel) => V.vozes && V.vozes.fala ? V.vozes.fala(e, papel, 1) : V.audio.play('growl', { ent: e });
    V.aliados.cena(G, [
      { d: 0.22, preto: true },
      { d: 0.7, desenha: (ctx, g, c, t) => close(ctx, g, e, t, true), upd: anima(e), ini: (g) => { fala('ataque'); g.shake(1); V.fx.bigShake = 0.6; } },
      { d: 0.8, camX: () => e.cx(), vermelho: true, upd: anima(e), ini: () => fala('rosnado'), txt: modo === 'teto' ? 'Veio de cima.' : modo === 'chao' ? 'Saiu da areia.' : 'Estava no escuro o tempo todo.' },
    ], (g) => devolve(g, e, null), { semPular: false });
    return true;
  };

  // a criatura notou Zero: guarda para o próximo quadro (o rosnado do 'notice' já tocou; a cena entra em seguida)
  const go0 = V.Enemy && V.Enemy.prototype.go;
  if (go0) V.Enemy.prototype.go = function (s, st) {
    const antes = this.state; go0.call(this, s, st);
    if (s === 'notice' && antes !== 'notice' && !this.emboscada && !SC.pendente) SC.pendente = this;
  };
  function instala() {
    const G = V.game; if (!G || !G.update || G._sustoCena) return !!(G && G._sustoCena);
    const up = G.update; G._sustoCena = true;
    G.update = function (dt) {
      SC.cool = Math.max(0, SC.cool - dt);
      const e = SC.pendente; SC.pendente = null;
      if (e && !e.dead && G.ents.indexOf(e) >= 0) SC.revelacao(G, e);
      return up.call(this, dt);
    };
    return true;
  }
  if (!instala()) { const t = setInterval(() => { if (instala()) clearInterval(t); }, 200); }
})((window.V = window.V || {}));
