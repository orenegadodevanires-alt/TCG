(function (V) {
  'use strict';
  // Conforto visual (pedido do autor):
  //  1) Aviso de saúde sobre epilepsia fotossensível, a cada abertura do jogo (como nos jogos atuais);
  //  2) Ajuste de imagem: brilho e contraste, na primeira abertura e depois pela pausa ou pelo título
  //     ("Imagem"), com a calibração clássica (o símbolo da esquerda quase invisível);
  //  3) Clarões: normal ou reduzidos (raio, clarão dos sustos e lampejos de tela ficam bem mais fracos).
  // O ajuste é aplicado no elemento canvas por filtro CSS (feito pela placa de vídeo); com os valores padrão
  // não há filtro nenhum. Guardado no aparelho (localStorage), vale para todos os salvamentos.
  const IM = (V.imagem = {});
  const I = V.input;
  const PADRAO = { brilho: 1, contraste: 1, claroes: 'normal' };
  IM.p = Object.assign({}, PADRAO);
  let salvo = false;
  try { const t = localStorage.getItem('vanires_imagem'); if (t) { Object.assign(IM.p, JSON.parse(t)); salvo = true; } } catch (e) { /* sem armazenamento: usa o padrão */ }
  const LIM = { brilho: [0.6, 1.6], contraste: [0.7, 1.5] };
  const clamp = (k, v) => Math.round(Math.max(LIM[k][0], Math.min(LIM[k][1], v)) * 100) / 100;
  IM.p.brilho = clamp('brilho', +IM.p.brilho || 1); IM.p.contraste = clamp('contraste', +IM.p.contraste || 1);

  IM.aplica = function () {
    const c = document.getElementById('game'); if (!c) return;
    const b = IM.p.brilho, k = IM.p.contraste;
    c.style.filter = (Math.abs(b - 1) < 0.005 && Math.abs(k - 1) < 0.005) ? '' : 'brightness(' + b + ') contrast(' + k + ')';
  };
  IM.guarda = function () { salvo = true; try { localStorage.setItem('vanires_imagem', JSON.stringify(IM.p)); } catch (e) { /* */ } };
  IM.flashMul = () => (IM.p.claroes === 'reduzidos' ? 0.22 : 1);   // usado pelo raio, pelos sustos e pelos lampejos

  // ---------- fluxo de abertura: aviso → (primeira vez) ajuste → título ----------
  IM.inicio = function () {
    IM.aplica();
    const G = V.game; G.scene = 'aviso'; IM.t = 0; IM.depois = salvo ? null : 'ajuste';
  };
  IM.abreAjuste = function (volta) {
    const G = V.game; G.menu = { type: 'imagem', idx: 0, volta: volta || null, antes: Object.assign({}, IM.p) };
    if (V.audio) V.audio.play('ui');
  };

  // atualização das cenas próprias; devolve true quando tratou o quadro
  IM.update = function (G, dt) {
    if (G.scene !== 'aviso') return false;
    IM.t += dt;
    const passa = IM.t > 1.5 && (I.pressed('interact') || I.pressed('jump') || I.pressed('pause') || I.pressed('attack'));
    if (passa || IM.t > 12) {
      for (const a of ['interact', 'jump', 'pause', 'attack']) I.consume(a);
      if (IM.depois === 'ajuste') { G.scene = 'title'; V.ui.openTitle(); IM.abreAjuste('primeira'); }
      else { G.scene = 'title'; V.ui.openTitle(); }
    }
    return true;
  };
  IM.draw = function (ctx, G) {
    if (G.scene !== 'aviso') return false;
    const W = V.W, H = V.H, a = Math.min(1, IM.t / 0.6), K = V.ui && V.ui.kit;
    // fora de U.draw: limpa as áreas de toque e, passado o tempo mínimo, um toque em qualquer lugar continua
    // (o mesmo E; antes só o ☰ passava daqui no celular)
    if (K) { K.limpaToque(); if (IM.t > 1.5) K.zona(0, 0, W, H, () => K.pulso('interact'), 'aviso'); }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('AVISO DE SAÚDE', W / 2, 92);
    ctx.fillStyle = '#b08a3a'; ctx.font = 'bold 15px Georgia, serif'; ctx.fillText('Epilepsia fotossensível', W / 2, 120);
    const L = [
      'Uma pequena parte das pessoas pode ter crises ao ver certas imagens, como luzes piscando,',
      'clarões e padrões que mudam rápido. Isso pode acontecer mesmo com quem nunca teve',
      'convulsão nem diagnóstico de epilepsia.',
      '',
      'Este jogo tem relâmpagos, clarões, tremores de tela e cenas de violência intensa.',
      '',
      'Pare de jogar imediatamente e procure um médico se sentir tontura, visão alterada,',
      'espasmos nos olhos ou no rosto, movimentos involuntários, desorientação ou perda da consciência.',
      '',
      'Para diminuir o risco: jogue num ambiente iluminado, a uma boa distância da tela,',
      'descanse pelo menos 10 minutos a cada hora e não jogue cansado.',
      'Em Pausa → Imagem você pode reduzir os clarões e ajustar o brilho e o contraste.',
    ];
    ctx.fillStyle = '#c9bc9a'; ctx.font = '15px Georgia, serif';
    L.forEach((l, i) => ctx.fillText(l, W / 2, 162 + i * 22));
    ctx.fillStyle = '#8a7a5a'; ctx.font = '12px sans-serif'; ctx.fillText('Classificação indicativa: 16 anos', W / 2, H - 62);
    if (IM.t > 1.5) { ctx.fillStyle = 'rgba(240,217,160,' + (0.55 + 0.45 * Math.sin(IM.t * 3)) + ')'; ctx.font = 'bold 14px sans-serif'; ctx.fillText(V.toque && V.toque.ativo ? 'Toque para continuar' : 'Aperte E ou Espaço para continuar', W / 2, H - 34); }
    ctx.globalAlpha = 1; return true;
  };

  // ---------- menu de ajuste ----------
  const LINHAS = ['brilho', 'contraste', 'claroes', 'padrao', 'pronto'];
  IM.menuUpdate = function (G, m) {
    const nav = (d) => { m.idx = (m.idx + d + LINHAS.length) % LINHAS.length; V.audio.play('ui'); };
    if (I.pressed('up')) { I.consume('up'); nav(-1); }
    if (I.pressed('down')) { I.consume('down'); nav(1); }
    const lin = LINHAS[m.idx], dx = I.pressed('left') ? -1 : I.pressed('right') ? 1 : 0;
    if (dx) {
      I.consume('left'); I.consume('right');
      if (lin === 'brilho' || lin === 'contraste') { IM.p[lin] = clamp(lin, IM.p[lin] + dx * 0.05); IM.aplica(); V.audio.play('ui'); }
      if (lin === 'claroes') { IM.p.claroes = IM.p.claroes === 'normal' ? 'reduzidos' : 'normal'; V.audio.play('ui'); }
    }
    const ok = I.pressed('interact') || I.pressed('jump');
    if (ok) {
      I.consume('interact'); I.consume('jump');
      if (lin === 'claroes') { IM.p.claroes = IM.p.claroes === 'normal' ? 'reduzidos' : 'normal'; V.audio.play('ui'); }
      else if (lin === 'padrao') { Object.assign(IM.p, PADRAO); IM.aplica(); V.audio.play('ui'); }
      else if (lin === 'pronto') { IM.guarda(); IM.fecha(G, m); }
      else nav(1);
    }
    if (I.pressed('pause')) {   // Esc: desfaz o que mudou (na primeira vez, aceita o que está)
      I.consume('pause');
      if (m.volta !== 'primeira') { Object.assign(IM.p, m.antes); IM.aplica(); } else IM.guarda();
      IM.fecha(G, m);
    }
  };
  IM.fecha = function (G, m) {
    if (m.volta === 'pausa') V.ui.openPause();
    else if (m.volta === 'titulo' || m.volta === 'primeira') V.ui.openTitle();
    else G.menu = null;
  };
  IM.menuDraw = function (ctx, G, m) {
    const W = V.W, H = V.H;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);   // preto puro: a calibração precisa de fundo neutro
    ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('AJUSTE DE IMAGEM', W / 2, 56);
    ctx.fillStyle = '#9a8a6a'; ctx.font = '14px Georgia, serif';
    ctx.fillText('Ajuste o brilho até o símbolo da esquerda ficar quase invisível,', W / 2, 84);
    ctx.fillText('o do meio pouco visível e o da direita bem claro.', W / 2, 104);
    // três símbolos de calibração (presas de Vaníres) sobre preto puro
    const sy = 172, cores = ['#0a0a0a', '#262626', '#8c8c8c'];
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 270, sy - 52, 540, 104);
    cores.forEach((c, i) => {
      const x = W / 2 - 180 + i * 180; ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(x, sy - 40); ctx.lineTo(x + 22, sy + 8); ctx.lineTo(x + 8, sy + 4); ctx.lineTo(x, sy + 40); ctx.lineTo(x - 8, sy + 4); ctx.lineTo(x - 22, sy + 8); ctx.closePath(); ctx.fill();
    });
    // escala de cinza (para o contraste: os extremos devem continuar separados)
    const gy = 236; for (let i = 0; i < 16; i++) { const v = Math.round(i * 17); ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; ctx.fillRect(W / 2 - 256 + i * 32, gy, 32, 22); }
    ctx.strokeStyle = 'rgba(176,138,58,0.5)'; ctx.strokeRect(W / 2 - 256.5, gy - 0.5, 513, 23);
    // linhas
    const barra = (y, k, sel) => {
      const [a, b] = LIM[k], v = IM.p[k], x0 = W / 2 - 60, w = 240, f = (v - a) / (b - a);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0, y - 7, w, 6);
      ctx.fillStyle = sel ? '#f0d9a0' : '#b08a3a'; ctx.fillRect(x0, y - 7, w * f, 6);
      const p1 = (1 - a) / (b - a); ctx.fillStyle = '#6a5a40'; ctx.fillRect(x0 + w * p1 - 1, y - 11, 2, 14);   // marca do padrão
      ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#f0d9a0' : '#c9bc9a'; ctx.font = (sel ? 'bold ' : '') + '15px sans-serif'; ctx.fillText(Math.round(v * 100) + '%', x0 + w + 14, y);
    };
    const nomes = { brilho: 'Brilho', contraste: 'Contraste', claroes: 'Clarões', padrao: 'Voltar ao padrão', pronto: 'Pronto' };
    const K = V.ui.kit, toque = K.toque();
    LINHAS.forEach((k, i) => {
      const y = 310 + i * 38, sel = m.idx === i;
      // toque: a linha escolhe (de novo = o mesmo E); brilho, contraste e clarões ganham − e +, que são o mesmo ← →
      K.linha(m, 'idx', i, W / 2 - 250, y - 26, 500, 36);
      if (k === 'brilho' || k === 'contraste' || k === 'claroes') {
        const lado = (dx) => () => { m.idx = i; K.pulso(dx < 0 ? 'left' : 'right'); };
        K.botao(ctx, W / 2 - 300, y - 24, 40, 32, '−', lado(-1), { fonte: 20 });
        K.botao(ctx, W / 2 + 260, y - 24, 40, 32, '+', lado(1), { fonte: 20 });
      }
      ctx.textAlign = 'right'; ctx.fillStyle = sel ? '#f0d9a0' : '#8a7a5c'; ctx.font = (sel ? 'bold ' : '') + '18px Georgia, serif';
      if (k === 'padrao' || k === 'pronto') { ctx.textAlign = 'center'; ctx.fillText((sel ? '▸ ' : '') + nomes[k], W / 2, y); return; }
      ctx.fillText((sel ? '▸ ' : '') + nomes[k], W / 2 - 80, y);
      if (k === 'claroes') { ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#f0d9a0' : '#c9bc9a'; ctx.font = (sel ? 'bold ' : '') + '16px sans-serif'; ctx.fillText('◂ ' + (IM.p.claroes === 'normal' ? 'normais' : 'reduzidos') + ' ▸', W / 2 - 60, y); }
      else barra(y, k, sel);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#6a5a40'; ctx.font = '12px sans-serif';
    ctx.fillText(toque ? 'Toque na linha para escolher · − e + ajustam · Pronto confirma · ☰ ' + (m.volta === 'primeira' ? 'aceita' : 'desfaz e volta') : '↑ ↓ escolher · ← → ajustar · E confirmar · Esc ' + (m.volta === 'primeira' ? 'aceitar' : 'desfazer e voltar'), W / 2, H - 20);
  };
})((window.V = window.V || {}));
// menu "imagem" no sistema de menus da interface
(function (V) { if (V.ui && V.ui.MENUS) V.ui.MENUS.imagem = { update: (G, m) => V.imagem.menuUpdate(G, m), draw: (ctx, G, m) => V.imagem.menuDraw(ctx, G, m) }; })(window.V);
