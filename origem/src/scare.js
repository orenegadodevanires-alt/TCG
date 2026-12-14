(function (V) {
  'use strict';
  // Sustos: preparação (silêncio, luz tremendo, batimentos), escuridão total, o rosto da criatura sobre a tela, e o rescaldo.
  // Funciona sem arte nova: usa os sprites das criaturas, ampliados e deformados. Troque `creature` pelos sprites definitivos quando existirem.
  const W = V.W, H = V.H;
  const S = (V.scare = { ph: 0, t: 0, def: null, freeze: false, cool: 0, hist: [], SEM_JUMPSCARE: true });

  S.run = function (def) {
    const G = V.game;
    // um susto por vez, nunca logo depois de outro, nunca com o jogo parado (diálogo, menu, morte)
    if (S.def || S.cool > 0 || !G || G.scene !== 'play' || G.dialog || G.menu || G.player.dead || (G.fade && G.fade.dir)) return false;
    // 14/12/2026, pedido do autor: sem jump-scare (escuro + rosto + grito atrapalhavam a gameplay e não assustavam).
    // A criatura continua aparecendo de verdade e o pensamento de Zero continua; só some a encenação.
    if (S.SEM_JUMPSCARE) {
      S.hist.push((def && def.id) || (def && def.creature));
      if (def && def.spawn) { S.def = def; try { S.spawn(G); } catch (e) { /* */ } S.def = null; }
      if (def && def.text) { if (V.medo && V.medo.sussurrar) V.medo.sussurrar(def.text); else G.toast(def.text); }
      S.cool = 25; return true;
    }
    S.def = Object.assign({ prep: 2.4, black: 0.7, face: 0.85, after: 1.2, creature: 'ceifador' }, def); S.ph = 1; S.t = 0; S.heart = 0; S.fired = false;
    try { S.face = new V.Enemy({ id: 'scare_face', kind: S.def.creature, tx: 0, ty: 0 }, G); S.face.state = 'windup'; } catch (e) { S.face = null; }
    S.hist.push(S.def.id || S.def.creature);
    return true;
  };

  // Corta o susto pela raiz (troca de sala, carregar, morrer): a tela e o som voltam ao normal.
  // Sem isto, um susto interrompido deixava o jogo abafado e escuro para sempre.
  S.cancelar = function (G) {
    S.def = null; S.ph = 0; S.t = 0; S.freeze = false; S.face = null; S.crk = false;
    if (G) { G.scareDark = 0; G.scareBlack = false; }
    V.audio.duck(0); V.fx.bigShake = 0;
  };

  S.update = function (dt, G) {
    S.cool = Math.max(0, S.cool - dt);
    if (!S.def) { S.freeze = false; G.scareDark = Math.max(0, (G.scareDark || 0) - dt * 0.6); G.scareBlack = false; return; }
    const d = S.def; S.t += dt;
    if (S.ph === 1) {                       // preparação: o mundo "prende a respiração"
      const k = Math.min(1, S.t / d.prep);
      G.scareDark = 0.38 * k; V.audio.duck(k);
      V.fx.flick += (Math.random() - 0.5) * 0.5 * k;
      S.heart -= dt; if (S.heart <= 0) { S.heart = 0.95 - 0.6 * k; V.audio.play('heart'); }
      if (S.t > d.prep * 0.4 && !S.crk) { S.crk = true; V.audio.play('creak'); }
      if (S.t >= d.prep) { S.ph = 2; S.t = 0; S.crk = false; }
    } else if (S.ph === 2) {                // escuridão total e silêncio
      S.freeze = true; G.scareBlack = true; G.scareDark = 1;
      if (S.t >= d.black) { S.ph = 3; S.t = 0; V.audio.duck(0); V.audio.play('scream'); G.shake(1.2); V.fx.bigShake = 0.8; }
    } else if (S.ph === 3) {                // o rosto
      S.freeze = true; G.scareBlack = true;
      if (S.t >= d.face) { S.ph = 4; S.t = 0; G.scareBlack = false; G.scareDark = 0.6; S.freeze = false; V.audio.duck(0); if (d.spawn) S.spawn(G); }
    } else if (S.ph === 4) {                // rescaldo: a luz volta devagar; o coração ainda bate
      G.scareDark = Math.max(0, 0.6 * (1 - S.t / d.after));
      if (S.t < 0.5) { S.heart -= dt; if (S.heart <= 0) { S.heart = 0.4; V.audio.play('heart'); } }
      // fim do susto: a frase é um pensamento que passa, nunca uma caixa que congela o jogo.
      // Se a criatura nasceu de verdade, parar tudo para ler seria matar o jogador de graça.
      if (S.t >= d.after) {
        S.def = null; S.ph = 0; G.scareDark = 0; S.cool = 25;
        if (d.text) { if (V.medo && V.medo.sussurrar) V.medo.sussurrar(d.text); else G.toast(d.text); }
      }
    }
  };

  // O susto que não era só susto: a criatura do rosto aparece de verdade, logo atrás.
  // O chão é procurado de verdade, para ela não nascer dentro da parede nem no vazio.
  S.spawn = function (G) {
    if (V.director && V.director.salaDeSilencio && V.director.salaDeSilencio(G)) return;   // sala de enigma ou lugar seguro: o susto fica no susto
    const d = S.def.spawn, px = Math.floor((G.player.x + G.player.w / 2) / V.TILE);
    const chao = (tx) => { for (let ty = 3; ty < G.room.h; ty++) if (V.World.tileAt(G.room, tx, ty) === 1) return (V.World.tileAt(G.room, tx, ty - 1) || V.World.tileAt(G.room, tx, ty - 2)) ? -1 : ty; return -1; };
    let tx = -1, ty = -1;
    for (const dx of [d.dx || -8, 8, -11, 11, -14, 14]) {
      const t = px + dx;
      if (t < 2 || t > G.room.w - 3) continue;                 // fora da sala: tenta o outro lado
      if (Math.abs(t - px) * V.TILE < 260) continue;           // nunca estoura no colo do jogador
      const y = chao(t); if (y > 0) { tx = t; ty = y; break; }
    }
    if (tx < 0) return;
    const e = new V.Enemy({ id: 'scare_' + Math.round(G.time * 10), kind: d.kind, tx, ty, noGold: true }, G);
    e.emboscada = true; e.nasceu = G.time; e.surgindo = 0.4; e.face = tx < px ? 1 : -1;
    e.go('chase'); G.ents.push(e);
    V.fx.emit('smoke', e.cx(), e.feetY() - 20, { n: 10, c: '18,14,18' });
    if (V.medo && V.medo.avisarLado) V.medo.avisarLado(tx < px ? -1 : 1, 1.3);
  };

  // desenha por cima de tudo (inclusive o HUD): tela preta, rosto ampliado com aberração cromática, linhas e vinheta vermelha
  S.draw = function (ctx, G) {
    if (!S.def) return;
    if (S.ph === 2) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }
    if (S.ph === 1) { const k = Math.min(1, S.t / S.def.prep); ctx.fillStyle = 'rgba(0,0,0,' + (0.25 * k) + ')'; ctx.fillRect(0, 0, W, H); return; }
    if (S.ph !== 3) return;
    const t = S.t, k = Math.min(1, t / 0.08);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (S.face) {
      const sc = 5.4 + t * 1.8, jx = (Math.random() - 0.5) * 16, jy = (Math.random() - 0.5) * 12;
      const cam = { x: S.face.cx(), y: S.face.feetY() };
      const draw = (dx, tint) => { ctx.save(); ctx.translate(W / 2 + dx + jx, H * 1.28 + jy); ctx.scale(sc, sc); if (tint) ctx.filter = tint; S.face.t = t * 14; S.face.draw(ctx, cam); ctx.restore(); };
      ctx.globalAlpha = 0.9; draw(-9, 'sepia(1) saturate(6) hue-rotate(-50deg)');
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; draw(9, 'sepia(1) saturate(6) hue-rotate(150deg)'); ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1; draw(0, 'contrast(1.3) brightness(2.1) saturate(1.2)');
    }
    if (t < 0.07) { ctx.fillStyle = 'rgba(255,255,255,' + ((1 - t / 0.07) * (V.imagem ? V.imagem.flashMul() : 1)) + ')'; ctx.fillRect(0, 0, W, H); }   // clarão (reduzido na opção Clarões)
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);                     // linhas
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,0.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.14 + ')'; ctx.fillRect(0, Math.random() * H, W, 2 + Math.random() * 10); }   // falhas
  };

  // sustos pequenos e aleatórios em salas escuras: luz falha e algo ruge ao longe
  S.ambient = function (dt, G) {
    if (!G.room.torchMode || S.def) return;
    S.amb = (S.amb == null ? 40 + Math.random() * 40 : S.amb) - dt;
    if (S.amb <= 0) { S.amb = 45 + Math.random() * 60; V.audio.play(Math.random() < 0.5 ? 'growl_far' : 'whisper'); V.fx.flick += 0.6; G.scareDark = Math.max(G.scareDark || 0, 0.25); }
  };
})((window.V = window.V || {}));
