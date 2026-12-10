(function (V) {
  'use strict';
  // A camada de medo: o que o jogador sente sem que ninguém explique.
  //
  // Zero é uma criança sozinha. O jogo diz isso sem texto: a respiração dele aparece quando a vida
  // cai, a tela se fecha quando está escuro, o som some quando ele fica tempo demais sem ninguém,
  // e às vezes algo passa no fundo, longe, sem explicação e sem virar luta.
  const W = V.W, H = V.H;
  const M = (V.medo = { nivel: 0, solidao: 0, bat: 0, resp: 0, sinal: 0, vulto: null, olhos: [], prox: 12, t: 0 });

  M.reset = function () { V.audio.setTension(0); M.sus = null; M.solidao = 0; M.sinal = 8 + Math.random() * 10; M.vulto = null; M.olhos.length = 0; M.nivel = 0; M.borda = null; };

  // Um pensamento de Zero, sem parar o jogo. Depois de um susto não cabe caixa de diálogo:
  // a criatura já está vindo e o jogador precisa decidir agora, não ler.
  M.sussurrar = function (texto) { M.sus = { text: texto, t: 0, dur: 4.2 }; };

  // Aviso de direção: a borda da tela escurece e pulsa do lado de onde a coisa vem.
  // É o canto do olho do jogador, sem marcador nem texto.
  M.avisarLado = function (lado, forca) { M.borda = { lado: lado < 0 ? -1 : 1, t: 0, dur: 1.4, f: forca || 1 }; };

  // 0..1: quanto o jogo está apertando o peito do jogador agora
  function calcula(G) {
    const S = G.S, P = G.player, room = G.room;
    if (P.dead) return 0.2;
    const ferido = 1 - V.clamp(S.hp / Math.max(1, S.maxHp), 0, 1);
    const fome = 1 - V.clamp(Math.min(S.hunger, S.thirst) / 40, 0, 1);
    const escuro = room.torchMode ? (S.tocha > 6 ? 0.3 : 0.9) : V.clamp((room.dark || 0) * 0.7, 0, 0.5);
    const cacado = V.director && V.director.medo ? V.director.medo : 0;
    const sozinho = V.clamp(M.solidao / 90, 0, 1) * 0.45;
    // perto de gente, de fogo ou dentro de um lugar seguro, o peito afrouxa: o alívio faz parte do medo
    const refugio = G.ents.some((e) => e.kind === 'fogueira' || e.kind === 'cooking' || e.kind === 'conversa' || e.kind === 'companion')
      || /^(aldeia|acampamento|abrigo|forja|celeiro|quartel|val_|est_c|col_c)/.test(room.id) ? 0.42 : 1;
    return V.clamp((ferido * 0.75 + escuro * 0.5 + cacado * 0.55 + sozinho + fome * 0.25) * refugio, 0, 1);
  }

  // Chamado quando o jogo não está correndo (menu, título, créditos): o grave de tensão cala.
  M.quieto = function () { if (!M.calado) { M.calado = true; M.somT = 0; V.audio.setTension(0); } };

  M.update = function (dt, G) {
    if (!G || G.scene !== 'play') { M.quieto(); return; }
    M.calado = false;
    M.t += dt;
    if (M.sus) { M.sus.t += dt; if (M.sus.t >= M.sus.dur) M.sus = null; }
    const P = G.player, S = G.S, room = G.room;
    // solidão: tempo sem falar com ninguém, sem fogueira e sem luta
    const acompanhado = G.ents.some((e) => e.kind === 'conversa' || e.kind === 'companion' || e.kind === 'iniciado' || e.kind === 'fogueira' || e.kind === 'cooking');
    M.solidao = acompanhado || G.dialog ? 0 : M.solidao + dt;
    M.nivel = V.lerp(M.nivel, calcula(G), 1 - Math.pow(0.25, dt));
    M.somT = (M.somT || 0) - dt;                    // o grave acompanha o medo, sem ficar trocando toda hora
    if (M.somT <= 0) { M.somT = 0.8; V.audio.setTension(M.nivel > 0.25 ? (M.nivel - 0.25) / 0.75 : 0); }

    if (G.frozen() || P.dead) return;

    // respiração curta e coração: quanto mais apertado, mais rápido
    const vivo = S.hp / Math.max(1, S.maxHp);
    if (vivo < 0.45 || M.nivel > 0.6) {
      M.bat -= dt;
      if (M.bat <= 0) { M.bat = V.lerp(1.5, 0.52, V.clamp((M.nivel - 0.35) / 0.65, 0, 1)); V.audio.play('heart'); }
    }
    if (vivo < 0.3 && !G.dialog) { M.resp -= dt; if (M.resp <= 0) { M.resp = 2.4 - vivo * 3; V.audio.play('whisper'); } }

    // sinais de que o deserto está ocupado: nada ataca, mas alguma coisa se mexe
    M.sinal -= dt * (0.6 + M.nivel);
    if (M.sinal <= 0 && !V.scare.def && !G.dialog) {
      M.sinal = 16 + Math.random() * 26;
      const longe = G.ents.filter((e) => e.type === 'enemy' && !e.dead).length === 0;
      const r = Math.random();
      if (room.torchMode) {
        if (r < 0.4) { M.olhos.push({ x: G.cam.x + (r < 0.2 ? -40 : W + 40) + (Math.random() - 0.5) * 60, y: G.cam.y + H * (0.45 + Math.random() * 0.3), t: 2.2 + Math.random() }); V.audio.play('growl_far'); }
        else if (r < 0.7) { V.fx.flick += 0.7; V.audio.play('creak'); }
        else { V.audio.play('whisper'); G.scareDark = Math.max(G.scareDark || 0, 0.2); }
      } else if (longe) {
        if (r < 0.45) { M.vulto = { x: G.cam.x + (Math.random() < 0.5 ? -60 : W + 60), y: G.cam.y + H * 0.62, vx: (Math.random() < 0.5 ? 1 : -1) * (70 + Math.random() * 60), t: 3.4, h: 46 + Math.random() * 40 }; V.audio.play('growl_far'); }
        else if (r < 0.75) { V.audio.play('whisper'); }
        else { V.fx.emit('dust', G.cam.x + Math.random() * W, G.cam.y + H * 0.8, { n: 5, spread: 40 }); V.audio.play('step'); }
      }
    }
    // o vulto cruza o fundo e some
    if (M.vulto) { M.vulto.x += M.vulto.vx * dt; M.vulto.t -= dt; if (M.vulto.t <= 0) M.vulto = null; }
    if (M.borda) { M.borda.t += dt; if (M.borda.t >= M.borda.dur) M.borda = null; }
    for (let i = M.olhos.length - 1; i >= 0; i--) { M.olhos[i].t -= dt; if (M.olhos[i].t <= 0) M.olhos.splice(i, 1); }

    // a tocha morrendo: a luz treme e o peito fecha
    if (room.torchMode && S.tocha > 0 && S.tocha < 18) V.fx.flick += dt * (18 - S.tocha) * 0.12;
  };

  // desenhado depois do mundo e antes da interface
  M.draw = function (ctx, G, cam) {
    if (G.scene !== 'play') return;
    // vulto no fundo: silhueta sem detalhe, só a forma de algo que anda
    if (M.vulto) {
      const v = M.vulto, x = v.x - cam.x * 0.55, y = v.y - cam.y * 0.35, a = Math.min(0.5, v.t * 0.25);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#05040a';
      ctx.beginPath(); ctx.ellipse(x, y, v.h * 0.26, v.h * 0.5, 0, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y - v.h * 0.45, v.h * 0.16, v.h * 0.18, 0, 0, 6.28); ctx.fill();
      const p = Math.sin(M.t * 7) * v.h * 0.1;
      ctx.fillRect(x - v.h * 0.16, y + v.h * 0.35, v.h * 0.12, v.h * 0.3 + p);
      ctx.fillRect(x + v.h * 0.05, y + v.h * 0.35, v.h * 0.12, v.h * 0.3 - p);
      ctx.restore();
    }
    // olhos no escuro, longe, sem dono
    for (const o of M.olhos) {
      const x = o.x - cam.x, y = o.y - cam.y, a = Math.min(1, o.t) * (0.6 + Math.sin(M.t * 3 + o.x) * 0.4);
      if (x < -30 || x > W + 30) continue;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(190,40,30,' + Math.max(0, a * 0.8) + ')';
      ctx.fillRect(x - 7, y, 4, 2); ctx.fillRect(x + 3, y, 4, 2);
      ctx.restore();
    }
    // a borda avisa de que lado vem a coisa: um escuro que respira no canto do olho
    if (M.borda) {
      const b = M.borda, p = 1 - b.t / b.dur, puls = 0.55 + 0.45 * Math.sin(b.t * 11);
      const lar = W * 0.3, a = p * puls * 0.5 * b.f;
      const g = ctx.createLinearGradient(b.lado < 0 ? 0 : W, 0, b.lado < 0 ? lar : W - lar, 0);
      g.addColorStop(0, 'rgba(80,6,6,' + a + ')'); g.addColorStop(1, 'rgba(80,6,6,0)');
      ctx.fillStyle = g; ctx.fillRect(b.lado < 0 ? 0 : W - lar, 0, lar, H);
    }
    // o pensamento de Zero: aparece e some sozinho, sem parar o jogo e sem pedir tecla
    if (M.sus) {
      const s = M.sus, a = Math.min(1, s.t * 3.5, (s.dur - s.t) * 0.9);
      ctx.save();
      ctx.font = 'italic 600 17px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const y = H * 0.8 - Math.min(10, s.t * 8);
      if (!s.linhas) {        // quebra em linhas que caibam na tela
        s.linhas = []; let lin = '';
        for (const p of s.text.split(' ')) { const t = lin ? lin + ' ' + p : p; if (ctx.measureText(t).width > W * 0.78 && lin) { s.linhas.push(lin); lin = p; } else lin = t; }
        if (lin) s.linhas.push(lin);
        s.dur = Math.max(s.dur, 2.2 + s.text.length * 0.055);
      }
      s.linhas.forEach((l, i) => {
        const yy = y + (i - s.linhas.length + 1) * 22;
        ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#05030a'; ctx.fillText(l, W / 2 + 1, yy + 2);
        ctx.globalAlpha = a; ctx.fillStyle = '#d8c6b4'; ctx.fillText(l, W / 2, yy);
      });
      ctx.restore();
    }
    // vinheta que fecha com o medo, e pulso de sangue quando a vida está no fim
    const S = G.S, vivo = S.hp / Math.max(1, S.maxHp);
    const n = M.nivel;
    if (n > 0.08) {
      const r0 = H * (0.72 - n * 0.3), r1 = H * (1.05 - n * 0.18);
      const g = ctx.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,1,4,' + Math.min(0.82, 0.25 + n * 0.6) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (vivo < 0.4 && !G.player.dead) {      // sangue na visão: pulsa no ritmo do coração
      const k = V.clamp((0.4 - vivo) / 0.4, 0, 1);
      const pulso = 0.5 + 0.5 * Math.sin(M.t * (5 + k * 7));
      const a = (0.16 + k * 0.4) * (0.5 + pulso * 0.5);
      const g = ctx.createRadialGradient(W / 2, H / 2, H * (0.42 - k * 0.14), W / 2, H / 2, H * 0.95);
      g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, 'rgba(140,6,6,' + Math.min(0.72, a) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (k > 0.6) { ctx.fillStyle = 'rgba(90,0,0,' + (k - 0.6) * 0.2 * pulso + ')'; ctx.fillRect(0, 0, W, H); }
    }
  };
})((window.V = window.V || {}));
