(function (V) {
  'use strict';
  // Telas de carregamento.
  // Pedido do autor de 13/11 (substitui a regra antiga de "tela preta rápida, wallpaper só depois de 1 s"):
  // "nunca deixe uma tela preta, sempre uma tela de Loading, e garanta que o cenário e os elementos foram
  // totalmente renderizados".
  //  - O wallpaper da próxima tela já fica carregado na memória (um só, sorteado, nunca o mesmo da vez anterior).
  //    A tela entra direto com ele, o logotipo, a barra de progresso real e as brasas. O emblema girando sobre
  //    fundo escuro só aparece se o wallpaper ainda não chegou (primeiro instante da abertura).
  //  - Troca de mapa (G.changeRoom): em vez do escurecer, a tela de carregamento entra por cima do mapa velho
  //    (0,2 s). Debaixo dela:
  //      1. o mapa novo é montado;
  //      2. o mapa é desenhado fora da tela por alguns quadros, para pedir e decodificar todas as imagens
  //         (fundo, peças, NPCs, efeitos) e montar sombras e caches;
  //      3. as variantes de cor dos moradores são pintadas;
  //      4. tudo é decodificado.
  //    Só então a tela sai (0,4 s) com o mapa pronto. A tela fica no mínimo CR.MINIMO segundos, para não piscar.
  //  - Carregar jogo salvo e outras entradas diretas em mapa também passam pela preparação.
  //  - Abertura: progresso real (imagens prontas / pedidas).
  //  - Testes de fluxo (tests/lib.js, sem __testaCarregando) mantêm a troca antiga com escurecer: o relógio deles
  //    é simulado.
  const CR = (V.carregando = {});
  CR.LIMITE = 0;                                // o wallpaper entra assim que estiver pronto (sem tela preta)
  CR.ENTRADA = 0.2;                             // segundos da tela entrando por cima do mapa velho
  CR.MINIMO = 0.7;                              // segundos mínimos da tela numa troca de mapa
  CR.TETO = 15;                                 // segurança: nunca prende o jogo mais que isso
  CR.SAIDA = 0.4;                               // segundos da transição de saída
  CR.PAPEIS = ['assets/loading/papel_1.webp', 'assets/loading/papel_2.webp', 'assets/loading/papel_3.webp', 'assets/loading/papel_4.webp', 'assets/loading/papel_5.webp',
    // repaginada 11/12/2026: telas novas com os personagens e monstros do jogo
    'assets/loading/papel_6.webp', 'assets/loading/papel_7.webp', 'assets/loading/papel_8.webp', 'assets/loading/papel_9.webp',
    'assets/loading/papel_10.webp', 'assets/loading/papel_11.webp', 'assets/loading/papel_12.webp', 'assets/loading/papel_13.webp'];
  CR.relogio = () => performance.now() / 1000; // os testes trocam por um relógio próprio
  const Orig = window.Image;                    // as imagens da própria tela não entram na conta do progresso
  let st = null;                                // carregamento atual: { tipo, t0, prog, fim, papel, papelOk, idx, brasas }
  let ultimo = -1; try { const u = localStorage.getItem('vanires_papel'); if (u != null) ultimo = +u; } catch (e) { /* */ }
  const emblema = new Orig(); emblema.src = 'assets/loading/emblema.png';
  const logo = new Orig(); logo.src = 'assets/loading/logo_p.png';
  CR.historico = [];                            // índices dos wallpapers mostrados (para teste)

  // ---------- rastrear imagens criadas ----------
  let coletor = null;
  function ImagemRastreada(w, h) { const i = new Orig(w, h); if (coletor) coletor.push(i); return i; }
  ImagemRastreada.prototype = Orig.prototype;
  window.Image = ImagemRastreada;
  CR.coleta = (lista) => { coletor = lista; };
  const pronta = (i) => i.complete || !i.src;   // sem src ou com erro também conta como resolvida (complete = true)

  // ---------- ciclo de vida ----------
  CR.comeca = function (tipo, prog) {
    st = { tipo, t0: CR.relogio(), prog: prog || null, fim: null, papel: null, papelOk: false, idx: -1, brasas: [], entra: null };
    return st;
  };
  CR.termina = function () { if (st && st.fim == null) st.fim = CR.relogio(); };
  CR.ativo = () => !!st && st.fim == null;
  CR.visivel = () => !!st;
  CR.bloqueia = () => CR.ativo() && st.tipo !== 'boot';   // troca de sala: o jogo espera só enquanto falta imagem
  CR.estado = () => st;
  CR.progresso = function () {
    if (!st || !st.prog) return null;
    const p = st.prog(); if (!p || !p.total) return null;
    return Math.max(0, Math.min(1, p.feito / p.total));
  };
  // o próximo wallpaper fica pronto na memória
  let reserva = null;
  function sorteia() {
    let i = Math.floor(Math.random() * CR.PAPEIS.length);
    if (CR.PAPEIS.length > 1 && i === ultimo) i = (i + 1 + Math.floor(Math.random() * (CR.PAPEIS.length - 1))) % CR.PAPEIS.length;
    return i;
  }
  CR.reserva = function () {
    if (reserva) return reserva;
    const i = sorteia(), img = new Orig(); reserva = { i, img, ok: false };
    img.onload = () => { reserva && reserva.img === img && (reserva.ok = true); if (img.decode) img.decode().catch(() => {}); };
    img.decoding = 'async'; img.src = CR.PAPEIS[i];
    return reserva;
  };
  function pedePapel() {
    const r = CR.reserva(); reserva = null;
    ultimo = r.i; try { localStorage.setItem('vanires_papel', String(r.i)); } catch (e) { /* */ }
    st.idx = r.i; CR.historico.push(r.i);
    st.papel = r.img; st.papelOk = r.ok; st.tp = CR.relogio() - (r.ok ? 0.6 : 0);
    if (!r.ok) r.img.onload = () => { if (st && st.papel === r.img) { st.papelOk = true; st.tp = CR.relogio(); } };
  }
  // chamado a cada quadro de desenho
  CR.passo = function () {
    if (!st) return;
    const t = CR.relogio();
    if (st.fim == null && st.prog) { const p = st.prog(); if (p && p.total && p.feito >= p.total) CR.termina(); }
    if (st.fim == null && !st.papel && t - st.t0 >= CR.LIMITE) pedePapel();       // demorou: wallpaper
    if (CR.troca) passoTroca(t);
    if (st && st.fim != null && t - st.fim >= CR.SAIDA) { if (st.papel) { st.papel.onload = null; st.papel.src = ''; } st = null; CR.reserva(); }   // solta a imagem e já prepara a próxima
  };

  // ---------- desenho ----------
  CR.draw = function (ctx) {
    CR.passo(); if (!st) return;
    const W = V.W, H = V.H, t = CR.relogio(), vivo = t - st.t0;
    const saida = (st.fim == null ? 1 : Math.max(0, 1 - (t - st.fim) / CR.SAIDA)) * (st.entra != null ? Math.min(1, (t - st.entra) / CR.ENTRADA) : 1);
    ctx.save(); ctx.globalAlpha = saida;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const comPapel = st.papel && st.papelOk && st.papel.naturalWidth;
    if (comPapel) {
      const a = Math.min(1, (t - st.tp) / 0.6) * saida;   // entra devagar
      const im = st.papel, esc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.0 + Math.min(0.05, (t - st.tp) * 0.004));   // cobre a tela sem distorcer; zoom lento
      const dw = im.naturalWidth * esc, dh = im.naturalHeight * esc;
      ctx.globalAlpha = a; ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
      // só a faixa de baixo escurece (a arte fica inteira à mostra)
      const g = ctx.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = g; ctx.fillRect(0, H - 90, W, 90);
      // brasas subindo, discretas
      if (st.brasas.length < 26 && Math.random() < 0.35) st.brasas.push({ x: Math.random() * W, y: H + 4, v: 14 + Math.random() * 26, f: Math.random() * 6, r: 0.8 + Math.random() * 1.4, n: t });
      for (let k = st.brasas.length - 1; k >= 0; k--) {
        const b = st.brasas[k], dt = t - b.n; const y = b.y - dt * b.v; if (y < H * 0.35) { st.brasas.splice(k, 1); continue; }
        ctx.globalAlpha = a * 0.5 * Math.min(1, (y - H * 0.35) / 120); ctx.fillStyle = '#f0b060';
        ctx.beginPath(); ctx.arc(b.x + Math.sin(dt * 1.3 + b.f) * 8, y, b.r, 0, 6.28); ctx.fill();
      }
      // logotipo oficial, pequeno, no canto de baixo à direita
      if (logo.naturalWidth) { ctx.globalAlpha = a * 0.92; const lw = 118, lh = lw * logo.naturalHeight / logo.naturalWidth; ctx.drawImage(logo, W - lw - 22, H - lh - 22, lw, lh); }
      // barra de progresso real (ou um traço que corre, quando não há como medir)
      const p = CR.progresso(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(28, H - 26, W - 200, 3);
      ctx.fillStyle = '#c9a24a';
      if (p != null) ctx.fillRect(28, H - 26, (W - 200) * p, 3);
      else { const x = ((t * 0.5) % 1) * (W - 260); ctx.fillRect(28 + x, H - 26, 60, 3); }
      ctx.fillStyle = 'rgba(232,214,170,0.85)'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText('Carregando' + '.'.repeat(1 + Math.floor(t * 2) % 3) + (p != null ? '  ' + Math.round(p * 100) + '%' : ''), 28, H - 36);
    } else {
      // tela preta minimalista: emblema girando devagar (como uma moeda) e "Carregando"
      const a = saida; ctx.globalAlpha = a;
      if (emblema.naturalWidth) {
        const ew = 44, eh = ew * emblema.naturalHeight / emblema.naturalWidth, sx = Math.cos(t * 1.6);
        ctx.save(); ctx.translate(W - 46, H - 52); ctx.scale(Math.abs(sx) < 0.08 ? 0.08 * Math.sign(sx || 1) : sx, 1);
        ctx.drawImage(emblema, -ew / 2, -eh / 2, ew, eh); ctx.restore();
      }
      ctx.fillStyle = 'rgba(201,184,138,0.75)'; ctx.font = '12px Georgia, serif'; ctx.textAlign = 'right';
      ctx.fillText('Carregando' + '.'.repeat(1 + Math.floor(t * 2) % 3), W - 76, H - 48);
    }
    ctx.restore();
  };

  // ---------- abertura ----------
  // Chamado por src/main.js antes de V.art.load(): conta as imagens pedidas e desenha a tela até o fim.
  CR.abertura = function (ctx) {
    const imgs = []; CR.coleta(imgs);
    CR.comeca('boot', () => ({ feito: imgs.filter(pronta).length, total: imgs.length }));
    const div = document.getElementById('loading'); if (div) div.style.display = 'none';
    const quadro = () => { if (!st || st.tipo !== 'boot' || V.ready) return; ctx.setTransform(1, 0, 0, 1, 0, 0); CR.draw(ctx); requestAnimationFrame(quadro); };
    requestAnimationFrame(quadro);
    return () => { CR.coleta(null); CR.termina(); };   // fim da abertura
  };

  // ---------- troca de sala ----------
  const modoTeste = () => !!(V.test && !window.__testaCarregando);
  let fora = null;      // tela fora da vista, para desenhar o mapa novo antes de mostrar
  function preparaDesenho(G) {
    if (!fora) { fora = document.createElement('canvas'); fora.width = V.W; fora.height = V.H; }
    const c = fora.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
    try { G.draw(c); } catch (e) { console.error(e); }
  }
  // moradores com variante de cor: todas as folhas pintadas?
  function variantesProntas(G) {
    let falta = 0;
    for (const e of G.ents) {
      if (!e.vis || !e.vis.variante) continue;
      const st2 = V.art.stat[e.vis.spr]; if (!st2) continue;
      if (st2.an._pede) st2.an._pede();
      for (const nome in st2.an) { const im = st2.an[nome].img; if (!im || !im.naturalWidth) falta++; }
    }
    return falta;
  }
  function passoTroca(t) {
    const T = CR.troca, G = V.game;
    if (T.fase === 'entra') {
      if (t - T.t0 < CR.ENTRADA) return;
      T.fase = 'monta'; T.imgs = [];
      CR.coleta(T.imgs);
      try { if (T.antes) T.antes(); G.loadRoom(T.to, T.spawn, T.at); } catch (e) { console.error(e); }
      return;
    }
    if (T.fase === 'monta') {
      // alguns quadros desenhados fora da tela: pedem as imagens que só são criadas no desenho
      if (!T.quadros && V.rotinas && V.rotinas.prepara) try { V.rotinas.prepara(G); } catch (e) { console.error(e); }   // moradores já na sala
      if ((T.quadros = (T.quadros || 0) + 1) <= 3) { preparaDesenho(G); return; }
      CR.coleta(null); T.fase = 'espera';
      T.decod = 0; for (const i of T.imgs) if (i.decode) { T.decod++; const fim = () => { T.decod--; }; i.decode().then(fim, fim); }
    }
    if (T.fase === 'espera') {
      const falta = T.imgs.filter((i) => !pronta(i)).length, fv = variantesProntas(G);
      const tudo = !falta && !fv && T.decod <= 0;
      if ((tudo && t - T.t0 >= CR.MINIMO) || t - T.t0 > CR.TETO) {
        preparaDesenho(G); preparaDesenho(G);      // sombras, caches e variantes já no quadro final
        T.fase = 'fim'; CR.troca = null; CR.termina();
        if (T.depois) T.depois();
      }
    }
  }
  CR.progressoTroca = function () {
    const T = CR.troca; if (!T || !T.imgs) return { feito: 0, total: 1 };
    const tot = T.imgs.length + 1, feito = T.imgs.filter(pronta).length + (T.fase === 'fim' ? 1 : 0);
    return { feito: Math.min(feito, tot - 1), total: tot };
  };
  // troca de mapa com a tela de carregamento (ou direto, sob uma tela já ativa)
  CR.trocaSala = function (to, spawn, opts) {
    opts = opts || {};
    if (CR.troca) return false;
    const t = CR.relogio();
    CR.troca = { to, spawn, at: opts.at, fase: opts.direto ? 'monta' : 'entra', t0: t, antes: opts.antes, depois: opts.depois };
    if (opts.direto) { CR.troca.imgs = []; CR.coleta(CR.troca.imgs); }
    CR.comeca('sala');
    st.prog = () => (CR.troca ? CR.progressoTroca() : null);
    st.entra = opts.direto ? null : t;
    pedePapel();
    return true;
  };
  CR.instala = function () {
    if (CR._ok) return; CR._ok = true;
    const G = V.game, lr = G.loadRoom, cr = G.changeRoom;
    G.loadRoom = function () {
      if (CR.troca || modoTeste()) {        // dentro da troca (coletor ligado) ou nos testes: como antes
        if (CR.troca) return lr.apply(this, arguments);
        const imgs = []; CR.coleta(imgs);
        const r = lr.apply(this, arguments);
        CR._vigia = { imgs, quadros: 2 };
        return r;
      }
      // entrada direta num mapa (carregar jogo, evento, renascer): o mapa é montado agora e preparado sob a tela
      const imgs = []; CR.coleta(imgs);
      const r = lr.apply(this, arguments);
      if (G.scene === 'play' && !(V.cutscene && V.cutscene.ativa && V.cutscene.ativa())) {
        CR.troca = { fase: 'monta', t0: CR.relogio(), imgs, quadros: 0 };
        CR.comeca('sala'); st.prog = () => (CR.troca ? CR.progressoTroca() : null); pedePapel();
        if (G.fade && G.fade.a > 0) G.fade = { a: 0, dir: 0, cb: null };      // a tela de carregamento faz o papel do escurecer
      } else CR.coleta(null);
      return r;
    };
    { const ls = G.loadSlot; G.loadSlot = function () { const r = ls.apply(this, arguments); if (CR.troca && G.fade) G.fade = { a: 0, dir: 0, cb: null }; return r; }; }
    G.changeRoom = function (to, spawn) {
      if (modoTeste()) return cr.apply(this, arguments);
      if (G.fade.dir || CR.troca) return;
      CR.trocaSala(to, spawn, { antes: () => G.saindo() });
    };
  };
  // chamado no fim de cada quadro de desenho do jogo (modo antigo, dos testes de fluxo)
  CR.fimDoQuadro = function () {
    const vg = CR._vigia; if (!vg) return;
    if (--vg.quadros > 0) return;
    CR._vigia = null; CR.coleta(null);
    const falta = vg.imgs.filter((i) => !pronta(i));
    if (falta.length && !CR.ativo()) CR.comeca('sala', () => ({ feito: falta.filter(pronta).length, total: falta.length }));
  };
})((window.V = window.V || {}));
