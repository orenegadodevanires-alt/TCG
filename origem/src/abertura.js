(function (V) {
  'use strict';
  // Abertura Alien Gang Games (pedido do autor): logo oficial centralizado sobre preto, com o áudio original
  // (assets/audio/musica/intro_logo.mp3). Ordem: inicialização → abertura → aviso de saúde → título.
  //  - A linha do tempo visual é o próprio relógio do áudio (audio.currentTime): o fade in acontece no
  //    começo do áudio, o fade out no trecho final, e a abertura acaba no evento 'ended'. A duração usada é
  //    a real do arquivo (audio.duration), nunca um número fixo; fade in + permanência + fade out = duração.
  //  - O áudio toca uma única vez por inicialização; não há pulo (não se corta o áudio).
  //  - Se o navegador não deixar tocar som sem um toque (navegador comum; o .exe e o .apk deixam), aparece
  //    só "Aperte qualquer tecla" e a abertura começa, sincronizada, a partir desse toque.
  //  - Se o arquivo de áudio não puder ser lido, a abertura usa a duração registrada em V.SONS (reserva).
  const AB = (V.abertura = {});
  AB.LOGO = 'assets/menu/aliengang_intro.webp';
  AB.AUDIO = 'assets/audio/musica/intro_logo.mp3';
  AB.FADE_IN = 1.2;      // segundos no começo do áudio
  AB.FADE_OUT = 1.4;     // segundos no fim do áudio
  const I = V.input, CENA = window.AGCena;   // cena animada no compasso do áudio (src/abertura_cena.js); sem ela, fica o logo parado
  if (CENA) CENA.carrega('assets/menu/');
  let st = null;
  AB.tocou = 0;          // quantas vezes o áudio foi iniciado nesta inicialização (teste)

  AB.inicio = function (depois) {
    const G = V.game; G.scene = 'abertura';
    const logo = new Image(); logo.src = AB.LOGO;
    const au = new Audio(); au.preload = 'auto'; au.src = AB.AUDIO; au.volume = 0.9;
    st = { depois, logo, au, fase: 'espera', dur: null, t0: null, relogioReserva: null, fim: false };
    au.addEventListener('loadedmetadata', () => { if (isFinite(au.duration) && au.duration > 0) st.dur = au.duration; });
    au.addEventListener('ended', () => AB.termina());
    const toque = () => { if (st && st.fase === 'gesto') st.toque = true; };
    window.addEventListener('pointerdown', toque); window.addEventListener('keydown', toque); st.solta = () => { window.removeEventListener('pointerdown', toque); window.removeEventListener('keydown', toque); };
    au.addEventListener('error', () => { if (st && st.fase !== 'fim') { st.semAudio = true; } });
    // o áudio só começa com a cena pronta (no máximo 2,5 s de espera), para nascerem juntos
    const este = st, vai = () => { if (st === este && st.fase === 'espera' && !st.comecou) { st.comecou = true; AB.tenta(); } };
    if (CENA) { st.relogio = CENA.relogio(() => AB.tempo()); CENA.carrega('assets/menu/').then(vai); setTimeout(vai, 2500); } else vai();
  };
  // começa o áudio; se o navegador recusar, espera um toque
  AB.tenta = function () {
    if (!st || st.fase === 'tocando' || st.fase === 'fim') return;
    const au = st.au;
    if (V.audio && V.audio.muted) { st.semAudio = true; }   // som desligado: a abertura segue pela duração do arquivo, em silêncio
    if (st.semAudio) { AB.semSom(); return; }
    let p; try { p = au.play(); } catch (e) { p = null; }
    AB.tocou++;
    st.fase = 'tocando';
    if (p && p.catch) p.catch(() => { if (!st || st.fase === 'fim') return; AB.tocou--; st.fase = 'gesto'; });
  };
  AB.semSom = function () {
    const S = V.SONS && V.SONS.musica && V.SONS.musica.intro_logo;
    st.dur = st.dur || (S && S.dur) || 7.8; st.relogioReserva = performance.now() / 1000; st.fase = 'tocando';
  };
  AB.tempo = function () {          // segundos desde o começo do áudio
    if (!st) return 0;
    if (st.relogioReserva != null) return performance.now() / 1000 - st.relogioReserva;
    return st.au.currentTime || 0;
  };
  AB.duracao = () => (st && st.dur) || null;
  AB.alfa = function () {
    const d = AB.duracao(); if (!d) return 0;
    const t = AB.tempo(), fi = Math.min(AB.FADE_IN, d / 3), fo = Math.min(AB.FADE_OUT, d / 3);
    if (t <= 0) return 0;
    if (t < fi) return t / fi;
    if (t > d - fo) return Math.max(0, (d - t) / fo);
    return 1;
  };
  AB.termina = function () {
    if (!st || st.fase === 'fim') return;
    st.fase = 'fim'; const depois = st.depois; if (st.solta) st.solta();
    try { st.au.pause(); } catch (e) { /* */ }
    st.au.removeAttribute('src'); try { st.au.load(); } catch (e) { /* solta o áudio */ }
    st = null;
    if (depois) depois();
  };
  AB.ativo = () => !!st;
  AB.fase = () => (st ? st.fase : 'fim');

  AB.update = function (G) {
    if (G.scene !== 'abertura' || !st) return false;
    if (st.fase === 'gesto') {
      const algum = ['interact', 'jump', 'attack', 'pause', 'left', 'right', 'up', 'down'].some((a) => I.pressed(a));
      if (algum || st.toque) { st.toque = false; for (const a of ['interact', 'jump', 'attack', 'pause']) I.consume(a); st.fase = 'espera'; AB.tenta(); }
    }
    if (st && st.relogioReserva != null && AB.tempo() >= st.dur) AB.termina();   // reserva sem áudio
    return true;
  };
  AB.draw = function (ctx, G) {
    if (G.scene !== 'abertura') return false;
    const W = V.W, H = V.H;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (!st) return true;
    if (st.fase === 'gesto') {
      ctx.fillStyle = 'rgba(201,184,138,' + (0.5 + 0.4 * Math.sin(performance.now() / 400)) + ')'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(V.toque && V.toque.ativo ? 'Toque para começar' : 'Aperte qualquer tecla para começar', W / 2, H / 2);
      return true;
    }
    if (CENA && CENA.pronta()) { const t = st.relogio(); if (t > 0) CENA.desenha(ctx, W, H, t, AB.duracao() || 7.8); return true; }
    const a = AB.alfa(), im = st.logo;
    if (a > 0 && im.naturalWidth) {
      const d = AB.duracao() || 1, t = AB.tempo(), lado = Math.min(W, H) * 0.78;
      const esc = 0.96 + 0.04 * Math.min(1, t / d);   // aproxima bem de leve durante a abertura
      const w = lado * esc, h = w * im.naturalHeight / im.naturalWidth;
      ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); ctx.restore();
    }
    return true;
  };
})((window.V = window.V || {}));
