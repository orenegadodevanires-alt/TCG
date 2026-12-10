(function (V) {
  'use strict';
  // Cutscenes (pedido do autor): sequências cinematográficas feitas de ilustrações com câmera (pan e zoom),
  // cortes, clarões curtos, partículas (poeira, areia), legendas e som do próprio projeto.
  //  - V.CUTSCENES[nome] = { planos: [ { img, dur, de: {x, y, z}, ate: {x, y, z}, entra: 'corte'|'fade'|'clarao',
  //    fx: 'poeira'|'areia'|'luz', texto, musica, amb } ], fim: 'fade' }
  //    x, y = centro da câmera na imagem (0–1); z = zoom (1 = imagem cobrindo a tela).
  //  - Segure E (ou toque) por 1 s para pular. Clarões respeitam Pausa → Imagem → Clarões reduzidos.
  //  - As imagens são pedidas só quando a cutscene começa e soltas ao terminar; plano sem imagem é pulado.
  const CS = (V.cutscene = {});
  const I = V.input;
  let st = null;
  CS.ativa = () => !!st;
  CS.plano = () => (st ? st.i : null);
  CS.existe = (nome) => !!(V.CUTSCENES && V.CUTSCENES[nome]);
  // Dedos na tela (qualquer lugar, até em cima de um botão): "segure para pular" vale para o dedo inteiro, não só
  // para o botão E. Guarda quando cada dedo encostou, para a cena só contar o dedo posto depois que ela começou.
  const dedos = new Map();
  if (typeof addEventListener === 'function') {
    addEventListener('touchstart', (e) => { for (const t of e.changedTouches) dedos.set(t.identifier, performance.now()); }, { passive: true, capture: true });
    const solta = (e) => { for (const t of e.changedTouches) dedos.delete(t.identifier); if (!e.touches.length) dedos.clear(); };   // nenhum dedo: zera (evento perdido não prende)
    addEventListener('touchend', solta, { passive: true, capture: true }); addEventListener('touchcancel', solta, { passive: true, capture: true });
  }
  CS.dedoDesde = (t0) => { for (const t of dedos.values()) if (t >= (t0 || 0)) return true; return false; };
  CS._dedos = dedos;       // testes

  CS.toca = function (nome, depois) {
    const def = V.CUTSCENES && V.CUTSCENES[nome];
    if (!def || CS.desligada) { if (depois) depois(); return; }
    const imgs = def.planos.map((p) => { const im = new Image(); im.src = p.img; return im; });
    // vídeo opcional por plano (ex.: os vídeos do Runway quando chegarem): se carregar, toca no lugar da
    // ilustração; se faltar ou falhar, fica a ilustração com câmera e efeitos
    const vids = def.planos.map((p) => {
      if (!p.video || CS.semVideo) return null;
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = p.video;
      v.addEventListener('error', () => { v._falhou = true; });
      return v;
    });
    st = { nome, def, imgs, vids, i: -1, t: 0, total: 0, depois, segura: 0, parts: [], som: {}, fim: null, ok: false, t0: performance.now() };
    V.game.scene = 'cutscene';
    if (V.audio && V.audio.paraTudo) V.audio.paraTudo();
    CS.proximo();
  };
  function somFaixa(tipo, ref, vol) {
    const atual = st.som[tipo];
    if (atual && atual.ref === ref) return;
    if (atual) atual.sai = true;
    if (!ref || (V.audio && V.audio.muted)) return;
    const a = new Audio('assets/audio/' + ref + '.mp3'); a.loop = true; a.volume = 0; const p = a.play(); if (p && p.catch) p.catch(() => {});
    st.som[tipo] = { ref, a, alvo: vol == null ? 0.6 : vol, sai: false };
    (st.saindo = st.saindo || []).push(atual);
  }
  CS.proximo = function () {
    if (!st) return;
    st.i++;
    while (st.i < st.def.planos.length && st.imgs[st.i].complete && !st.imgs[st.i].naturalWidth) st.i++;   // imagem que falhou: pula o plano
    if (st.i >= st.def.planos.length) { st.ok = true; CS.termina(); return; }
    const p = st.def.planos[st.i]; st.t = 0; st.parts.length = 0;
    const vd = st.vids[st.i]; if (vd && !vd._falhou) { try { vd.currentTime = 0; const pr = vd.play(); if (pr && pr.catch) pr.catch(() => { vd._falhou = true; }); } catch (e) { vd._falhou = true; } }
    if (p.musica !== undefined) somFaixa('musica', p.musica, p.volMusica);
    if (p.amb !== undefined) somFaixa('amb', p.amb, p.volAmb);
    if (p.som && V.audio && V.audio.som) V.audio.som(p.som, p.volSom == null ? 0.8 : p.volSom);
  };
  CS.aoConcluir = [];       // (nome) => {}: chamados quando a cena chega ao fim ou é pulada de propósito
  CS.termina = function () {
    if (!st) return;
    const depois = st.depois, ok = st.ok, nome = st.nome;
    for (const v of st.vids || []) if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    for (const k in st.som) { const s = st.som[k]; if (s && s.a) { s.a.pause(); s.a.removeAttribute('src'); } }
    for (const s of st.saindo || []) if (s && s.a) { s.a.pause(); s.a.removeAttribute('src'); }
    for (const im of st.imgs) im.src = '';
    st = null;
    if (ok) for (const f of CS.aoConcluir) { try { f(nome); } catch (e) { console.error(e); } }
    if (depois) depois(ok);
    // a cena calou a música e o ambiente: de volta ao jogo, a sala volta a soar
    const G = V.game, A = V.audio;
    if (G && G.scene === 'play' && G.room && A && A.regiao && A.regiaoDaSala) A.regiao(A.regiaoDaSala(G.room, G));
  };

  CS.update = function (G, dt) {
    if (G.scene !== 'cutscene' || !st) return false;
    const p = st.def.planos[st.i]; if (!p) return true;
    // pular: segurar E / Espaço / toque por 1 s
    const segurando = I.down('interact') || I.down('jump') || I.down('attack') || CS.dedoDesde(st.t0);
    st.segura = segurando ? st.segura + dt : Math.max(0, st.segura - dt * 2);
    if (st.segura >= 1) { st.segura = 0; st.ok = true; CS.termina(); return true; }   // pular é escolha do jogador: conta como vista
    if (!st.imgs[st.i].complete) return true;          // espera a imagem do plano (sem contar o tempo)
    if (!st.imgs[st.i].naturalWidth) { CS.proximo(); return true; }   // imagem que falhou: pula o plano
    st.t += dt; st.total += dt;
    // som: entra e sai devagar
    for (const k in st.som) { const s = st.som[k]; if (!s) continue; s.a.volume = Math.max(0, Math.min(1, s.a.volume + (s.alvo - s.a.volume) * Math.min(1, dt * 1.5))); }
    if (st.saindo) st.saindo = st.saindo.filter((s) => { if (!s) return false; s.a.volume = Math.max(0, s.a.volume - dt * 0.6); if (s.a.volume <= 0.01) { s.a.pause(); return false; } return true; });
    // partículas
    if (p.fx === 'brasas' || p.fx === 'celeste' || p.fx === 'fenda') {
      const cel = p.fx === 'celeste', fen = p.fx === 'fenda';
      if (Math.random() < (cel ? 0.9 : 0.6)) st.parts.push(cel
        ? { x: Math.random() * V.W, y: V.H + 10, vx: (V.W * (p.foco || 0.5) - Math.random() * V.W) * 0.25, vy: -(90 + Math.random() * 140), v: 0, r: 1 + Math.random() * 2.5 }
        : fen ? { x: V.W * (p.foco || 0.5) + (Math.random() - 0.5) * 220, y: Math.random() * V.H, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, v: 0, r: 1 + Math.random() * 2 }
          : { x: Math.random() * V.W, y: V.H + 10, vx: (Math.random() - 0.5) * 40, vy: -(40 + Math.random() * 90), v: 0, r: 1 + Math.random() * 2 });
      for (let k = st.parts.length - 1; k >= 0; k--) { const q = st.parts[k]; q.x += q.vx * dt; q.y += q.vy * dt; q.v += dt; if (q.y < -20 || q.v > 6) st.parts.splice(k, 1); }
    }
    if (p.fx === 'poeira' || p.fx === 'areia') {
      const n = p.fx === 'areia' ? 3 : 1;
      for (let k = 0; k < n; k++) if (Math.random() < (p.fx === 'areia' ? 0.9 : 0.25)) st.parts.push({ x: p.fx === 'areia' ? -10 : Math.random() * V.W, y: Math.random() * V.H, vx: p.fx === 'areia' ? 260 + Math.random() * 260 : (Math.random() - 0.5) * 10, vy: p.fx === 'areia' ? 20 + Math.random() * 30 : -6 - Math.random() * 10, r: p.fx === 'areia' ? 0.7 + Math.random() : 0.6 + Math.random() * 1.2, v: 0 });
      for (let k = st.parts.length - 1; k >= 0; k--) { const q = st.parts[k]; q.x += q.vx * dt; q.y += q.vy * dt; q.v += dt; if (q.x > V.W + 20 || q.y < -20 || q.v > 8) st.parts.splice(k, 1); }
    }
    if (st.t >= p.dur) CS.proximo();
    return true;
  };

  const suave = (x) => x * x * (3 - 2 * x);
  const cacheQ = new Map();
  CS.quebra = function (ctx, txt, larg) {
    const k = txt + '|' + larg; if (cacheQ.has(k)) return cacheQ.get(k);
    const out = []; let l = '';
    for (const w of txt.split(' ')) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > larg && l) { out.push(l); l = w; } else l = t; }
    if (l) out.push(l); cacheQ.set(k, out); return out;
  };
  CS.draw = function (ctx, G) {
    if (G.scene !== 'cutscene') return false;
    const W = V.W, H = V.H;
    if (V.ui && V.ui.kit && V.ui.kit.limpaToque) V.ui.kit.limpaToque();     // fora de U.draw: nenhuma área do menu de antes fica valendo
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (!st) return true;
    const p = st.def.planos[st.i], im = st.imgs[st.i];
    if (!p || !im || !im.naturalWidth) return true;
    const k = suave(Math.min(1, st.t / p.dur)), de = p.de || { x: 0.5, y: 0.5, z: 1 }, ate = p.ate || de;
    const z = de.z + (ate.z - de.z) * k, cx = de.x + (ate.x - de.x) * k, cy = de.y + (ate.y - de.y) * k;
    const base = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, dw = im.naturalWidth * base, dh = im.naturalHeight * base;
    let x = W / 2 - cx * dw, y = H / 2 - cy * dh;
    x = Math.min(0, Math.max(W - dw, x)); y = Math.min(0, Math.max(H - dh, y));   // nunca mostra borda
    // tremor de câmera (golpes, rupturas, o selo cedendo)
    const tr = p.tremor ? p.tremor * (p.tremorPulso ? Math.max(0, Math.sin(st.total * p.tremorPulso)) : 1) : 0;
    const sx = tr ? (Math.random() - 0.5) * tr : 0, sy = tr ? (Math.random() - 0.5) * tr : 0;
    ctx.save(); ctx.imageSmoothingQuality = 'high';
    const vd = st.vids && st.vids[st.i];
    if (vd && !vd._falhou && vd.readyState >= 2 && vd.videoWidth) {
      const b = Math.max(W / vd.videoWidth, H / vd.videoHeight); ctx.drawImage(vd, (W - vd.videoWidth * b) / 2, (H - vd.videoHeight * b) / 2, vd.videoWidth * b, vd.videoHeight * b);
    } else ctx.drawImage(im, x + sx, y + sy, dw, dh);
    ctx.restore();
    // pulso de cor (energia celeste, o vazio das fendas)
    if (p.pulso) { const a = p.pulso[3] * (0.5 + 0.5 * Math.sin(st.total * (p.pulso[4] || 3))); ctx.fillStyle = 'rgba(' + p.pulso[0] + ',' + p.pulso[1] + ',' + p.pulso[2] + ',' + a + ')'; ctx.fillRect(0, 0, W, H); }
    if (p.fx === 'brasas' || p.fx === 'celeste' || p.fx === 'fenda') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const q of st.parts) { const a = Math.min(1, q.v * 2) * Math.max(0, 1 - q.v / 6); ctx.fillStyle = p.fx === 'celeste' ? 'rgba(255,230,160,' + a + ')' : p.fx === 'fenda' ? 'rgba(170,90,255,' + a + ')' : 'rgba(255,120,50,' + a + ')'; ctx.fillRect(q.x, q.y, q.r, q.r); }
      ctx.restore();
    }
    // luz pulsando (laboratório)
    if (p.fx === 'luz') { ctx.fillStyle = 'rgba(160,220,230,' + (0.04 + 0.04 * Math.sin(st.total * 7)) + ')'; ctx.fillRect(0, 0, W, H); }
    for (const q of st.parts) { ctx.fillStyle = p.fx === 'areia' ? 'rgba(225,200,150,0.55)' : 'rgba(220,230,235,' + (0.35 * Math.min(1, q.v) * Math.max(0, 1 - q.v / 8)) + ')'; ctx.fillRect(q.x, q.y, p.fx === 'areia' ? q.r * 6 : q.r, q.r); }
    // faixas de cinema
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
    // entrada do plano: corte seco, fade do preto ou clarão (reduzido na opção de clarões)
    const ent = p.entra || 'fade';
    if (ent === 'fade' && st.t < 0.8) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - st.t / 0.8) + ')'; ctx.fillRect(0, 0, W, H); }
    if (ent === 'clarao' && st.t < 0.25) { const fm = V.imagem ? V.imagem.flashMul() : 1; ctx.fillStyle = 'rgba(235,245,255,' + ((1 - st.t / 0.25) * 0.85 * fm) + ')'; ctx.fillRect(0, 0, W, H); }
    // saída do plano para o preto (quando o próximo entra por fade ou é o fim)
    const prox = st.def.planos[st.i + 1], sai = !prox || (prox.entra || 'fade') === 'fade';
    if (sai && p.dur - st.t < 0.8) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - (p.dur - st.t) / 0.8) + ')'; ctx.fillRect(0, 0, W, H); }
    // legenda
    if (p.texto) {
      const a = Math.max(0, Math.min(1, (st.t - 0.6) / 0.6, (p.dur - st.t - 0.3) / 0.6));
      ctx.font = 'italic 17px Georgia, serif'; ctx.textAlign = 'center';
      const linhas = CS.quebra(ctx, p.texto, W - 160);
      if (linhas.length === 1) { ctx.globalAlpha = a; ctx.fillStyle = '#e8dcc0'; ctx.fillText(p.texto, W / 2, H - 12); ctx.globalAlpha = 1; }
      else {   // narração longa: caixa escura acima da faixa de baixo
        const lh = 22, h = linhas.length * lh + 14, y0 = H - 34 - h - 6;
        ctx.globalAlpha = a * 0.62; ctx.fillStyle = '#000'; ctx.fillRect(60, y0, W - 120, h);
        ctx.globalAlpha = a; ctx.fillStyle = '#e8dcc0';
        linhas.forEach((l, k) => ctx.fillText(l, W / 2, y0 + 22 + k * lh)); ctx.globalAlpha = 1;
      }
    }
    // pular
    ctx.fillStyle = 'rgba(200,190,160,0.45)'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(V.toque && V.toque.ativo ? 'Segure para pular' : 'Segure E para pular', W - 14, 22);
    if (st.segura > 0) { ctx.fillStyle = 'rgba(232,192,64,0.8)'; ctx.fillRect(W - 134, 26, 120 * Math.min(1, st.segura), 2); }
    return true;
  };
})((window.V = window.V || {}));
