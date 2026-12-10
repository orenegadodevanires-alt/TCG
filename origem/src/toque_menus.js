window.V = window.V || {};
// Toque (e mouse) em TODOS os menus — versão 2.7.0.
// Antes, os menus só liam ações (alavanca ↑↓, E, ☰): tocar numa linha desenhada não fazia nada. Agora cada
// menu, ao se desenhar, registra as suas áreas tocáveis; o toque (src/toque.js) e o clique do mouse consultam
// essa lista antes de tudo. As áreas não criam outra lógica: escolher uma linha é mudar o mesmo índice que a
// alavanca muda, e confirmar é o mesmo "E" (um aperto de um quadro em I.pend), então teclado, controle, mouse
// e toque passam pelas mesmas regras.
//   TM.zona(x, y, w, h, fn)               área genérica (fn recebe G)
//   TM.linha(m, campo, i, x, y, w, h)     linha de lista: 1º toque escolhe (m[campo] = i), 2º toque na mesma confirma
//   TM.aba(m, campo, i, x, y, w, h)       aba: um toque troca (m[campo] = i)
//   TM.botao(ctx, x, y, w, h, txt, fn, o) botão desenhado (normal, apertado, escolhido, desligado)
//   TM.pulso(acao)                        aperto de um quadro da ação ('interact', 'pause', 'punch', 'kick'...)
// Proteção: o mesmo dedo não dispara a mesma área duas vezes em 220 ms (toque duplo acidental), e a
// confirmação exige que a linha já esteja escolhida (o 1º toque nunca compra, vende ou equipa).
(function (V) {
  'use strict';
  const TM = (V.toqueMenus = { lista: [], aperto: null });
  const I = () => V.input;
  let ultimo = { k: null, t: 0 };

  TM.pulso = function (a) { const In = I(); if (In) In.pend[a] = true; };
  TM.zona = function (x, y, w, h, fn, chave) { TM.lista.push({ x, y, w, h, fn, k: chave || (x + ',' + y + ',' + w + ',' + h) }); };
  TM.linha = function (m, campo, i, x, y, w, h, confirma) {
    // o 1º toque numa linha sempre só escolhe (mesmo que ela já venha escolhida): um toque nunca compra, começa
    // jogo novo ou costura sozinho; o 2º toque na mesma linha confirma
    TM.zona(x, y, w, h, () => {
      if (m[campo] === i && m._toque === campo + ':' + i) { if (confirma) confirma(); else TM.pulso('interact'); }
      else { m[campo] = i; m._toque = campo + ':' + i; }
    }, 'linha:' + campo + ':' + i);
  };
  TM.aba = function (m, campo, i, x, y, w, h, depois) { TM.zona(x, y, w, h, () => { m[campo] = i; if (depois) depois(); }, 'aba:' + campo + ':' + i); };

  // botão no estilo do jogo: placa escura, filete dourado; apertado clareia; desligado apaga
  TM.botao = function (ctx, x, y, w, h, txt, fn, o) {
    o = o || {};
    const k = 'bt:' + txt + ':' + x + ',' + y, ap = TM.aperto && TM.aperto.k === k && performance.now() - TM.aperto.t < 160;
    ctx.save();
    ctx.fillStyle = o.desligado ? 'rgba(20,16,12,0.55)' : ap ? 'rgba(176,138,58,0.55)' : o.escolhido ? 'rgba(90,64,24,0.85)' : 'rgba(18,13,9,0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = o.desligado ? 'rgba(120,100,70,0.35)' : o.escolhido || ap ? '#f0d9a0' : 'rgba(176,138,58,0.75)';
    ctx.lineWidth = o.escolhido ? 2 : 1.4; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = o.desligado ? '#6e6250' : '#efe2c0'; ctx.font = 'bold ' + (o.fonte || 14) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, y + h / 2 + 1, w - 8);
    ctx.restore();
    if (!o.desligado) TM.zona(x, y, w, h, fn, k);
    else TM.zona(x, y, w, h, () => { if (o.motivo && V.game) V.game.toast(o.motivo); }, k);
  };

  // procura a área no ponto (a última registrada é a de cima)
  TM.acha = function (x, y) {
    for (let i = TM.lista.length - 1; i >= 0; i--) { const z = TM.lista[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; }
    return null;
  };
  TM.toca = function (x, y) {
    const z = TM.acha(x, y); if (!z) return false;
    const agora = performance.now();
    if (ultimo.k === z.k && agora - ultimo.t < 220) return true;     // repique do mesmo toque: ignora, mas consome
    ultimo = { k: z.k, t: agora }; TM.aperto = { k: z.k, t: agora };
    try { z.fn(V.game); } catch (e) { console.error(e); }
    if (V.audio && V.audio.play) V.audio.play('ui');
    return true;
  };
  // coordenadas da tela -> jogo (960x540)
  TM.doCliente = function (cx, cy) {
    const cv = document.getElementById('game'), r = cv && cv.getBoundingClientRect(); if (!r || !r.width) return null;
    return { x: (cx - r.left) * V.W / r.width, y: (cy - r.top) * V.H / r.height };
  };

  // destaque do aperto: a área tocada clareia por um instante (feedback visual do toque)
  function brilho(ctx) {
    const a = TM.aperto; if (!a) return; const dt = performance.now() - a.t; if (dt > 160) return;
    const z = TM.lista.find((q) => q.k === a.k); if (!z || /^bt:/.test(z.k)) return;
    ctx.save(); ctx.fillStyle = 'rgba(240,217,160,' + (0.22 * (1 - dt / 160)).toFixed(3) + ')'; ctx.fillRect(z.x, z.y, z.w, z.h); ctx.restore();
  }

  TM.instala = function () {
    if (TM._ok) return; TM._ok = true;
    const U = V.ui; if (!U || !U.draw) return;
    const dr = U.draw;
    U.draw = function (ctx, G) {
      const r = dr.apply(this, arguments);
      try { brilho(ctx); } catch (e) { /* enfeite */ }
      return r;
    };
    // a lista recomeça a cada quadro inteiro (inclusive cenas e avisos desenhados fora do U.draw)
    const G = V.game, gd = G.draw;
    G.draw = function () { TM.lista = []; return gd.apply(this, arguments); };
    // mouse: o clique usa as mesmas áreas (o Origami tem o seu próprio para o mouse)
    const cv = document.getElementById('game');
    if (cv) cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      const p = TM.doCliente(e.clientX, e.clientY); if (!p) return;
      if (TM.acha(p.x, p.y)) { TM.toca(p.x, p.y); e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  };
})(window.V);
