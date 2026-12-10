(function (V) {
  'use strict';
  // Tela da bolsa (personagem) e bancada da forja.
  //
  // Bolsa (disposição a partir da estrutura estudada em Rusty Axe; desenho nosso):
  //   à esquerda, o retrato de Zero cercado pelos 11 espaços de equipamento (cada espaço com a moldura
  //   do grau da peça e o "+N"), arma e segunda arma embaixo do retrato; abaixo, a grade da bolsa;
  //   à direita, o resumo de atributos, que dá lugar ao detalhe do item escolhido (os dois nunca juntos).
  //   Chute compara lado a lado com a peça vestida (sem setas nem cores de melhor/pior, como no estudo).
  // Vestir não muda a aparência de Zero: o retrato é o mesmo desenho do jogo.
  const U = V.ui, I = V.input, EQ = () => V.equipamento, W = V.W, H = V.H;
  const ok = () => { const c = I.pressed('interact') || I.pressed('jump'); if (c) { I.consume('interact'); I.consume('jump'); } return c; };
  const def = (id) => V.itemDef(id) || {};
  const nomeCom = (o) => def(o.id).name + (o.apr ? ' +' + o.apr : '');

  // ---------- disposição ----------
  const CEL = 48, ESQ = ['cabeca', 'torso', 'maos', 'pernas', 'botas'], DIR = ['amuleto', 'anel', 'anel2', 'cinto'];
  const RET = { x: 116, y: 70, w: 252, h: 208 };
  const BOLSA = { x: 56, y: 352, gap: 54, cols: 6 };
  const PAINEL = { x: 446, y: 70, w: 474, h: 386 };
  // 2.7.0: a grade da bolsa mostra 12 espaços por página (6×2, o mesmo desenho de antes); bolsas maiores
  // ganham páginas (◀ ▶). O índice de cada espaço é o real (página não muda a posição dos itens). O círculo
  // da bolsa equipada fica ao lado do título e também é uma célula (mostra a bolsa no detalhe).
  const POR_PAG = 12;
  const paginas = (G) => Math.max(1, Math.ceil(Math.max(V.economia.slots(G.S), EQ().naBolsa(G.S).length) / POR_PAG));
  function celulas(G, m) {
    const L = [], pag = m ? Math.min(m.pag || 0, paginas(G) - 1) : 0;
    if (G.S.hasBag) L.push({ k: 'bolsa', x: 300, y: 26 });
    ESQ.forEach((s, i) => L.push({ k: 'slot', s, x: 56, y: 72 + i * 54 }));
    DIR.forEach((s, i) => L.push({ k: 'slot', s, x: 380, y: 72 + i * 54 }));
    L.push({ k: 'slot', s: 'arma', x: 186, y: 288 }, { k: 'slot', s: 'arma2', x: 250, y: 288 });
    const cap = Math.max(V.economia.slots(G.S), EQ().naBolsa(G.S).length);   // nunca esconde o que já está na bolsa
    for (let i = pag * POR_PAG; i < Math.min(Math.max(cap, 1), (pag + 1) * POR_PAG); i++) { const j = i - pag * POR_PAG; L.push({ k: 'bag', i, x: BOLSA.x + (j % BOLSA.cols) * BOLSA.gap, y: BOLSA.y + Math.floor(j / BOLSA.cols) * BOLSA.gap }); }
    return L;
  }
  // anda para a célula mais próxima na direção (serve para teclado, controle e toque)
  function anda(L, i, dx, dy) {
    const a = L[i]; let best = i, bs = 1e9;
    L.forEach((b, j) => {
      if (j === i) return;
      const vx = b.x - a.x, vy = b.y - a.y, p = vx * dx + vy * dy; if (p <= 4) return;
      const sc = p + 2.5 * Math.abs(dx ? vy : vx); if (sc < bs) { bs = sc; best = j; }
    });
    return best;
  }
  // o segundo espaço de arma mostra a arma de duas mãos da mão principal (um item só, ocupando os dois)
  const duas = (G, c) => c.k === 'slot' && c.s === 'arma2' && EQ().maosOcupadas(G);
  const itemDa = (G, c) => (c.k === 'bolsa' ? (V.bolsas && V.bolsas.equipada(G.S)) || null : c.k === 'bag' ? EQ().naBolsa(G.S)[c.i] || null : duas(G, c) ? EQ().noEspaco(G, 'arma') : EQ().noEspaco(G, c.s));
  const nomeSlot = (s) => (V.EQUIP_SLOTS.find((x) => x.id === s) || {}).nome || s;

  // ---------- desenho de um espaço ----------
  function espaco(ctx, G, k, x, y, o, sel, vazioSlot, luz) {
    const g = o ? V.GRAUS[EQ().grau(o.id)] : null;
    ctx.fillStyle = g ? g.fundo : 'rgba(0,0,0,0.38)'; ctx.fillRect(x, y, CEL, CEL);
    ctx.strokeStyle = g ? g.cor : 'rgba(176,138,58,0.28)'; ctx.lineWidth = g ? 2 : 1; ctx.strokeRect(x + 1, y + 1, CEL - 2, CEL - 2);
    if (o && luz === 'duas') {       // segundo espaço tomado pela arma de duas mãos: mesmo ícone, apagado, com o aviso
      ctx.globalAlpha = 0.35; V.drawItem(ctx, o.id, x + CEL / 2, y + CEL / 2, 30); ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8c070'; ctx.font = k.font(10, 'bold'); ctx.textAlign = 'center'; ctx.fillText('2 mãos', x + CEL / 2, y + CEL - 5); ctx.textAlign = 'left';
      ctx.fillStyle = g.cor; ctx.fillRect(x - 16, y + CEL / 2 - 1, 16, 3);      // elo com o primeiro espaço
      luz = false;
    } else if (o) {
      V.drawItem(ctx, o.id, x + CEL / 2, y + CEL / 2, 30);
      if (o.apr) { ctx.fillStyle = '#ffe08a'; ctx.font = k.font(12, 'bold'); ctx.textAlign = 'right'; ctx.fillText('+' + o.apr, x + CEL - 4, y + 14); ctx.textAlign = 'left'; }
      if ((o.n || 1) > 1) { ctx.fillStyle = '#efe4c8'; ctx.font = k.font(11, 'bold'); ctx.textAlign = 'right'; ctx.fillText('×' + o.n, x + CEL - 4, y + CEL - 5); ctx.textAlign = 'left'; }
      if (o.novo) { ctx.fillStyle = '#e8c040'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 4, 0, 7); ctx.fill(); }
      if (EQ().ehEquipavel(o.id) && G.S.level < EQ().nivel(o.id)) { ctx.fillStyle = 'rgba(120,20,16,0.45)'; ctx.fillRect(x + 2, y + 2, CEL - 4, CEL - 4); ctx.fillStyle = '#ff9a8a'; ctx.font = k.font(10, 'bold'); ctx.fillText('nv ' + EQ().nivel(o.id), x + 4, y + CEL - 5); }
    } else if (vazioSlot) {
      ctx.globalAlpha = 0.22; EQ().provisorio(ctx, vazioSlot === 'arma2' ? 'arma' : vazioSlot, x + CEL / 2, y + CEL / 2, 26, '#c9b88a'); ctx.globalAlpha = 1;
      if (vazioSlot === 'arma' || vazioSlot === 'arma2') { ctx.fillStyle = 'rgba(201,184,138,0.3)'; ctx.font = k.font(10); ctx.textAlign = 'center'; ctx.fillText(vazioSlot === 'arma' ? 'arma' : '2ª arma', x + CEL / 2, y + CEL / 2 + 4); ctx.textAlign = 'left'; }
    }
    if (luz) { ctx.strokeStyle = 'rgba(240,200,90,' + (0.55 + 0.45 * Math.sin((G.time || 0) * 8)) + ')'; ctx.lineWidth = 3; ctx.strokeRect(x - 3, y - 3, CEL + 6, CEL + 6); }
    if (sel) { ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = 2.5; ctx.strokeRect(x - 2, y - 2, CEL + 4, CEL + 4); }
  }

  // ---------- detalhe (tooltip) ----------
  function detalhe(ctx, G, k, o, x, y, w, rotulo) {
    const S = G.S, d = def(o.id), g = V.GRAUS[EQ().grau(o.id)];
    if (rotulo) { ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(11, 'bold'); ctx.fillText(rotulo, x, y - 6); }
    ctx.fillStyle = g.fundo; ctx.fillRect(x, y, 44, 44); ctx.strokeStyle = g.cor; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 42, 42);
    V.drawItem(ctx, o.id, x + 22, y + 22, 28);
    ctx.fillStyle = g.cor; ctx.font = k.font(w > 300 ? 18 : 15, 'bold');
    const nl = k.wrap(ctx, nomeCom(o) + ((o.n || 1) > 1 ? ' ×' + o.n : ''), w - 56); nl.slice(0, 2).forEach((l, i) => ctx.fillText(l, x + 54, y + 16 + i * 18));
    ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText(g.nome + (EQ().ehPeca(o.id) ? ' · ' + nomeSlot(d.slot) : V.isWeapon(o.id) ? ' · ' + (d.cat || d.kind) : ''), x + 54, y + 16 + Math.min(2, nl.length) * 18);
    let yy = y + 64; ctx.font = k.font(14);
    const linha = (a, b, c) => { ctx.fillStyle = '#b08a3a'; ctx.fillText(a, x, yy); ctx.fillStyle = c || '#e8dcc0'; ctx.fillText(String(b), x + (w > 300 ? 150 : 110), yy); yy += 20; };
    if (V.isWeapon(o.id)) {
      const base = d.dmg, cd = EQ().danoArma(o.id, o.apr);
      linha('Dano', cd + (o.apr ? '  (' + base + ' +' + (cd - base) + ')' : ''));
      linha('Empunhadura', EQ().duasMaos(o.id) ? 'duas mãos' : 'uma mão', EQ().duasMaos(o.id) ? '#e8c070' : null);
      linha(d.cat === 'arco' ? 'Alcance do tiro' : 'Alcance', d.reach); linha('Velocidade', d.fps);
      if (d.municao) { const t = (V.arco && V.arco.proxima ? V.arco.proxima(G) : null) || d.municao, n = V.inventario.conta(G, t); linha('Munição', V.itemDef(t).name + ' ×' + n, n ? (n <= 5 ? '#e0a070' : null) : '#e0584a'); }
      if (V.chefes && V.TAMANHO) { const t = ['pequeno', 'medio', 'grande'].map((z) => Math.round(V.chefes.modTamanho(o.id, z) * 100)); linha('Contra P/M/G', t.join('% / ') + '%'); }
      if (o.dur != null) linha('Durabilidade', Math.max(0, Math.round(o.dur)) + '/' + d.dur);
    } else if (EQ().ehPeca(o.id)) {
      const a = EQ().atribDe(o.id, o.apr);
      for (const kk in a) { const A = V.EQUIP_ATRIB[kk]; linha(A.nome, '+' + a[kk] + A.suf + (o.apr ? '  (' + d.at[kk] + ')' : '')); }
    }
    if (V.BOLSAS && V.BOLSAS[o.id]) { const b = V.BOLSAS[o.id]; linha('Espaços', V.bolsas.capDe(o.id, o.apr)); linha('Costura', (o.apr || 0) + ' de ' + b.niveis.length + ' (até ' + b.max + ')'); linha('Onde', ''); yy -= 20; ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); for (const l of k.wrap(ctx, b.onde, w - (w > 300 ? 150 : 110)).slice(0, 2)) { ctx.fillText(l, x + (w > 300 ? 150 : 110), yy); yy += 16; } ctx.font = k.font(14); yy += 4; }
    if (EQ().ehEquipavel(o.id)) { const nv = EQ().nivel(o.id); linha('Requisito', 'nível ' + nv, S.level >= nv ? '#7fcf7a' : '#e0584a'); }
    else if (d.type === 'food') linha('Fome', '+' + d.food);
    else if (d.type === 'water') linha('Sede', '+' + d.water);
    yy += 4; ctx.fillStyle = '#b8a98a'; ctx.font = k.font(13);
    for (const l of k.wrap(ctx, d.desc || '', w).slice(0, 4)) { ctx.fillText(l, x, yy); yy += 17; }
    const v = V.economia.valor(o.id); if (v > 0 && !V.economia.protegido(G, o)) { yy += 4; ctx.fillStyle = '#c9a84a'; ctx.font = k.font(12); ctx.fillText('Vale ' + v + ' de ouro', x, yy); }
  }
  function resumo(ctx, G, k, x, y, w) {
    const S = G.S, t = EQ().total(S), defesa = Math.round(100 - G.scaleDamage(1000) / 10);
    ctx.fillStyle = '#efe4c8'; ctx.font = k.font(18, 'bold'); ctx.fillText('Zero · nível ' + S.level, x, y + 18);
    ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('XP ' + S.xp + ' · ouro ' + (S.gold || 0) + ((S.pontos || 0) > 0 ? ' · ' + S.pontos + ' pontos livres (Chute)' : ''), x, y + 38);
    let yy = y + 60; ctx.font = k.font(14);
    const L = [['Vida máxima', S.maxHp + (t.vida ? '  (peças +' + t.vida + ')' : '')], ['Dano', '×' + G.dmgMul().toFixed(2) + (t.dano ? '  (peças +' + t.dano + '%)' : '')],
      ['Defesa', defesa + '%' + (t.def ? '  (peças ' + t.def + '%)' : '')], ['Velocidade', '+' + Math.round((V.economia.velocidade(S) - 1) * 100) + '%'],
      ['Golpe certeiro', (Math.round((100 * V.economia.efeito(S).certeiro + (t.certeiro || 0)) * 10) / 10) + '%'], ['Esquiva', Math.round(100 * V.economia.efeito(S).esquiva) + '%']];
    for (const [a, b] of L) { ctx.fillStyle = '#b08a3a'; ctx.fillText(a, x, yy); ctx.fillStyle = '#e8dcc0'; ctx.fillText(b, x + 150, yy); yy += 22; }
    yy += 10; ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12, 'bold'); ctx.fillText('MATERIAIS DA FORJA', x, yy); yy += 20; ctx.font = k.font(13);
    ['fragmento', 'liga', 'brasa', 'nucleo_fera'].forEach((m, i) => { ctx.fillStyle = '#cbbd9c'; ctx.fillText(V.MATS[m].name + '  ' + (S.mats[m] || 0), x + (i % 2) * 220, yy + Math.floor(i / 2) * 20); });
    yy += 52; ctx.fillStyle = '#6a5a40'; ctx.font = k.font(12);
    for (const l of k.wrap(ctx, 'As peças não mudam a aparência de Zero: o que ele veste e o grau de cada peça ficam aqui.', w)) { ctx.fillText(l, x, yy); yy += 16; }
  }

  // ---------- API de inventário (contrato com o combate da Equipe 1) ----------
  // conta/consome somam e tiram de todas as pilhas do mesmo item (a flecha empilha até 99 por espaço).
  V.inventario = {
    conta: (G, id) => G.S.inv.reduce((a, i) => a + (i.id === id ? i.n || 1 : 0), 0),
    consome: (G, id, n) => { n = n || 1; if (V.inventario.conta(G, id) < n) return false; return V.missoes.toma(G, id, n); },
    flechas: (G) => V.inventario.conta(G, 'flecha'),           // só a comum (contrato da Equipe 2)
    flechasTodas: (G) => (V.arco ? V.arco.conta(G) : V.inventario.conta(G, 'flecha')),   // todos os tipos
    consomeFlecha: (G) => V.inventario.consome(G, 'flecha', 1),
    duasMaos: (id) => EQ().duasMaos(id),
    regraArma: (G) => { const w = G.weapon && G.weapon(); return w ? EQ().regraArma(G.S, w.id) : null; },
  };

  // troca de página da grade (o espaço escolhido vai junto)
  function BL_pagina(G, m, d) {
    const np = paginas(G), p = Math.max(0, Math.min(np - 1, (m.pag || 0) + d)); if (p === (m.pag || 0)) return;
    const L0 = celulas(G, m), c0 = L0[m.cur], j = c0 && c0.k === 'bag' ? (c0.i % POR_PAG) : 0;
    m.pag = p; const L1 = celulas(G, m), alvo = L1.filter((c) => c.k === 'bag');
    m.cur = L1.indexOf(alvo[Math.min(j, alvo.length - 1)] || alvo[0]); m.comp = 0; m.msg = null;
  }
  // ---------- bolsa ----------
  U.openInv = function () { const G = V.game; G.menu = { type: 'inv', cur: null, msg: null, comp: 0 }; V.audio.play('ui'); };
  const fechaBolsa = (G) => { for (const it of G.S.inv) delete it.novo; G.menu = null; };   // a marca de novo aparece uma vez
  U.MENUS.inv = {
    update(G, m) {
      const S = G.S;
      if (m.abreNo != null) { m.pag = Math.floor(m.abreNo / POR_PAG); const L0 = celulas(G, m); m.cur = L0.findIndex((c) => c.k === 'bag' && c.i === m.abreNo); m.abreNo = null; }
      m.pag = Math.min(m.pag || 0, paginas(G) - 1);
      const L = celulas(G, m);
      if (m.cur == null || m.cur < 0 || m.cur >= L.length) m.cur = L.findIndex((c) => c.k === 'bag');
      if (m.escolha) {      // anel ou arma com os dois espaços ocupados: qual trocar?
        if (I.pressed('left') || I.pressed('right') || I.pressed('up') || I.pressed('down')) { m.escolha.i = 1 - m.escolha.i; V.audio.play('ui'); }
        if (I.pressed('pause') || I.pressed('inv')) { I.consume('pause'); I.consume('inv'); m.escolha = null; m.msg = null; return; }
        if (ok()) { const e = m.escolha; m.escolha = null; const r = EQ().equipa(G, e.uid, e.op[e.i]); m.msg = typeof r === 'string' ? r : null; }
        return;
      }
      if (I.pressed('pause') || I.pressed('inv')) { I.consume('pause'); I.consume('inv'); fechaBolsa(G); return; }
      const dir = I.pressed('left') ? [-1, 0] : I.pressed('right') ? [1, 0] : I.pressed('up') ? [0, -1] : I.pressed('down') ? [0, 1] : null;
      if (dir) {
        const n = anda(L, m.cur, dir[0], dir[1]), c0 = L[m.cur];
        // na beira da grade, ← → vira a página (o espaço escolhido vai junto para a outra página)
        if (n === m.cur && c0 && c0.k === 'bag' && dir[0] && paginas(G) > 1) { BL_pagina(G, m, dir[0]); V.audio.play('ui'); }
        else if (n !== m.cur) { m.cur = n; m.comp = 0; m.msg = null; V.audio.play('ui'); }
      }
      const c = L[m.cur], o = itemDa(G, c);
      if (o && ok()) {
        if (c.k === 'bolsa') m.msg = 'Esta é a bolsa equipada. Escolha outra bolsa na grade e aperte E para trocar.';
        else if (c.k === 'bag' && V.BOLSAS && V.BOLSAS[o.id]) m.msg = V.bolsas.equipa(G, o.uid);
        else if (c.k === 'slot') m.msg = EQ().tira(G, c.s);
        else if (EQ().ehEquipavel(o.id)) { const r = EQ().equipa(G, o.uid); if (r && r.escolha) { m.escolha = { uid: o.uid, op: r.escolha, i: 0 }; m.msg = 'Os dois espaços estão ocupados: escolha qual trocar (← →, E).'; } else m.msg = r; m.comp = 0; }
        else { const d = def(o.id); if (d.municao) m.msg = V.arco && V.arco.escolhe ? V.arco.escolhe(G, o.id) : 'Munição: o arco gasta uma por disparo.'; else if (d.type === 'consumivel' && !d.usa) m.msg = 'Usado pela técnica, não pela bolsa.'; else if (['food', 'water', 'consumivel'].includes(d.type)) { G.useItem(o.uid); m.msg = null; } else m.msg = 'Isso não se usa agora.'; }
      }
      if (o && c.k === 'bag' && I.pressed('punch')) { I.consume('punch'); G.dropItem(o.uid); }
      if (I.pressed('guard')) { I.consume('guard'); V.bolsas.organiza(G); m.msg = 'Bolsa organizada.'; }
      if (I.pressed('kick')) {
        I.consume('kick');
        const cmp = o && c.k === 'bag' && EQ().ehEquipavel(o.id) ? EQ().comparaCom(G, o.id) : [];
        if (cmp.length) m.comp = (m.comp + 1) % (cmp.length + 1);
        else if (V.economia) V.economia.abreAtributos(G, 'inv');
      }
    },
    draw(ctx, G, m, k) {
      const S = G.S, L = celulas(G, m), TM = V.toqueMenus;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 20, 20, W - 40, H - 40, 0.96);
      ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Bolsa', 56, 54);
      const nb = EQ().naBolsa(S).length, cap = V.economia.slots(S), be = V.bolsas.equipada(S);
      ctx.fillStyle = nb >= cap ? '#e0a070' : '#9a8a6c'; ctx.font = k.font(13); ctx.fillText(nb + '/' + cap + ' espaços' + (S.hasBag ? '' : ' (sem bolsa)'), 130, 53);
      if (be) { ctx.fillStyle = '#c9b88a'; ctx.font = k.font(13, 'bold'); ctx.fillText('Bolsa equipada: ' + def(be.id).name + (be.apr ? ' +' + be.apr : ''), 358, 53); }
      ctx.fillStyle = '#e0b84a'; ctx.font = k.font(14, 'bold'); ctx.textAlign = 'right'; ctx.fillText('OURO ' + (S.gold || 0), W - 56, 53); ctx.textAlign = 'left';
      // retrato: o desenho de Zero de sempre (as peças não aparecem nele)
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(RET.x, RET.y, RET.w, RET.h); ctx.strokeStyle = 'rgba(176,138,58,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(RET.x + 0.5, RET.y + 0.5, RET.w - 1, RET.h - 1);
      const P = G.player;
      if (P && P.drawBody) {
        ctx.save(); ctx.beginPath(); ctx.rect(RET.x, RET.y, RET.w, RET.h); ctx.clip();
        ctx.translate(RET.x + RET.w / 2, RET.y + RET.h - 22); ctx.scale(1.35, 1.35);
        try { P.drawBody(ctx, G, 'idle', Math.floor((G.time || 0) * 6) % 8, 0, 0, 1, 0); } catch (e) { /* retrato é só enfeite */ }
        ctx.restore();
      }
      ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(13, 'bold'); ctx.textAlign = 'center'; ctx.fillText('Zero', RET.x + RET.w / 2, RET.y + RET.h - 6); ctx.textAlign = 'left';
      const luz = m.escolha ? m.escolha.op : [], escolhido = m.escolha ? m.escolha.op[m.escolha.i] : null;
      L.forEach((c, i) => {
        const o = itemDa(G, c);
        espaco(ctx, G, k, c.x, c.y, o, i === m.cur && !m.escolha, c.k === 'slot' ? c.s : null, duas(G, c) && o ? 'duas' : c.k === 'slot' && luz.includes(c.s));
        if (c.k === 'slot' && escolhido === c.s) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(c.x - 5, c.y - 5, CEL + 10, CEL + 10); }
      });
      ctx.fillStyle = '#6a5a40'; ctx.font = k.font(11); ctx.fillText('BOLSA', BOLSA.x, BOLSA.y - 6);
      // círculo da bolsa equipada (ao lado do título) e páginas da grade
      const cb = L.find((x) => x.k === 'bolsa');
      if (cb) {
        const r = 24, cx = cb.x + r, cy = cb.y + r, sel = L[m.cur] === cb;
        ctx.fillStyle = 'rgba(8,6,5,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
        ctx.strokeStyle = sel ? '#f0d9a0' : '#c9a85a'; ctx.lineWidth = sel ? 3 : 2; ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 7); ctx.stroke();
        V.bolsas.desenhaIcone(ctx, be.id, cx, cy, 34);
      }
      const np = paginas(G), pg = m.pag || 0;
      if (np > 1) {
        ctx.fillStyle = '#c9b88a'; ctx.font = k.font(12, 'bold'); ctx.textAlign = 'center';
        ctx.fillText((pg + 1) + '/' + np, 412, BOLSA.y + 56); ctx.textAlign = 'left';
        ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(10); ctx.fillText('espaços ' + (pg * POR_PAG + 1) + '–' + Math.min(cap, (pg + 1) * POR_PAG), 186, BOLSA.y - 6);
        if (TM) { TM.botao(ctx, 390, BOLSA.y, 44, 40, '◀', () => BL_pagina(G, m, -1), { desligado: pg <= 0 }); TM.botao(ctx, 390, BOLSA.y + 66, 44, 40, '▶', () => BL_pagina(G, m, 1), { desligado: pg >= np - 1 }); }
        else { ctx.fillText('◀ ▶ na beira da grade', 390, BOLSA.y + 40); }
      }
      // toque e mouse: cada espaço escolhe; tocar de novo faz o mesmo que o E
      if (TM && !m.escolha) L.forEach((c, i) => TM.linha(m, 'cur', i, c.x, c.y, c.k === 'bolsa' ? 48 : CEL, c.k === 'bolsa' ? 48 : CEL));
      // painel à direita: resumo OU detalhe (+ comparação lado a lado)
      const c = L[m.cur], o = itemDa(G, c);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(PAINEL.x, PAINEL.y, PAINEL.w, PAINEL.h);
      const px = PAINEL.x + 16, py = PAINEL.y + 14;
      if (!o) { if (c.k === 'slot') { ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12, 'bold'); ctx.fillText(nomeSlot(c.s).toUpperCase() + ' · vazio', px, py + 2); } resumo(ctx, G, k, px, py + (c.k === 'slot' ? 10 : 0), PAINEL.w - 32); }
      else {
        const cmp = c.k === 'bag' && EQ().ehEquipavel(o.id) ? EQ().comparaCom(G, o.id) : [];
        if (m.comp && cmp[m.comp - 1]) {
          const hw = (PAINEL.w - 48) / 2, s2 = cmp[m.comp - 1];
          detalhe(ctx, G, k, o, px, py + 16, hw, 'NA BOLSA');
          ctx.strokeStyle = 'rgba(176,138,58,0.3)'; ctx.beginPath(); ctx.moveTo(px + hw + 8, py); ctx.lineTo(px + hw + 8, PAINEL.y + PAINEL.h - 14); ctx.stroke();
          detalhe(ctx, G, k, EQ().noEspaco(G, s2), px + hw + 16, py + 16, hw, 'VESTIDO · ' + nomeSlot(s2).toUpperCase());
        } else {
          detalhe(ctx, G, k, o, px, py + (c.k === 'slot' ? 16 : 4), PAINEL.w - 32, c.k === 'slot' ? nomeSlot(c.s).toUpperCase() : null);
        }
      }
      // mensagens e teclas do momento
      if (TM && !m.escolha) {      // ações que no teclado são Soco/Chute/Defesa: botões (os de luta somem com o menu aberto)
        const cc = L[m.cur], oo = cc && itemDa(G, cc), by = PAINEL.y + PAINEL.h + 6, bw = 88;
        const usar = !oo ? null : cc.k === 'slot' ? 'Tirar' : cc.k === 'bolsa' ? null : V.BOLSAS && V.BOLSAS[oo.id] ? 'Equipar' : EQ().ehEquipavel(oo.id) ? 'Vestir' : 'Usar';
        let bx = PAINEL.x;
        if (usar) { TM.botao(ctx, bx, by, bw, 32, usar, () => TM.pulso('interact')); bx += bw + 6; }
        if (oo && cc.k === 'bag') { TM.botao(ctx, bx, by, bw, 32, 'Largar', () => TM.pulso('punch')); bx += bw + 6; }
        const cmpOk = oo && cc.k === 'bag' && EQ().ehEquipavel(oo.id) && EQ().comparaCom(G, oo.id).length;
        TM.botao(ctx, bx, by, bw, 32, cmpOk ? 'Comparar' : 'Atributos', () => TM.pulso('kick')); bx += bw + 6;
        TM.botao(ctx, bx, by, bw, 32, 'Organizar', () => { V.bolsas.organiza(G); m.msg = 'Bolsa organizada.'; }); bx += bw + 6;
        TM.botao(ctx, PAINEL.x + PAINEL.w - 80, by, 80, 32, 'Fechar', () => TM.pulso('pause'));
      }
      if (m.escolha && TM) { TM.botao(ctx, PAINEL.x, PAINEL.y + PAINEL.h + 6, 120, 32, 'Trocar este', () => TM.pulso('interact')); TM.botao(ctx, PAINEL.x + 126, PAINEL.y + PAINEL.h + 6, 120, 32, 'Outro', () => TM.pulso('right')); TM.botao(ctx, PAINEL.x + PAINEL.w - 90, PAINEL.y + PAINEL.h + 6, 90, 32, 'Cancelar', () => TM.pulso('pause')); }
      if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.fillText(m.msg, 56, H - 44, W - 112); }
      if (V.toque && V.toque.ativo) { ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12); ctx.fillText(m.escolha ? 'Toque no espaço para trocar · Cancelar volta' : 'Toque no espaço para escolher, de novo para usar/vestir · círculo: bolsa equipada', 56, H - 28); return; }
      let dica = '← → ↑ ↓ escolher · ';
      if (m.escolha) dica = '← → qual espaço trocar · E confirmar · Esc voltar';
      else if (o && c.k === 'slot') dica += 'E tirar · Esc fechar';
      else if (o) {
        const cmp = EQ().ehEquipavel(o.id) ? EQ().comparaCom(G, o.id) : [];
        dica += (EQ().ehEquipavel(o.id) ? 'E vestir' : 'E usar') + ' · Soco largar · ' + (cmp.length ? 'Chute comparar' : 'Chute atributos') + ' · Esc fechar';
      } else dica += 'Chute atributos' + ((S.pontos || 0) > 0 ? ' (' + S.pontos + ')' : '') + ' · Esc fechar';
      dica += ' · L organizar';
      ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12); ctx.fillText(dica, 56, H - 28);
    },
  };

  // ---------- bancada da forja: aprimorar e desmanchar ----------
  function alvos(G, aba) {
    const S = G.S, L = [];
    if (aba === 0) {
      for (const s of V.EQUIP_SLOTS) { const o = EQ().noEspaco(G, s.id); if (o) L.push({ alvo: { onde: 'slot', slot: s.id }, o, onde: nomeSlot(s.id) }); }
    }
    for (const it of EQ().naBolsa(S)) if (EQ().ehEquipavel(it.id)) L.push({ alvo: { onde: 'bolsa', uid: it.uid }, o: it, onde: 'bolsa' });
    return L;
  }
  U.MENUS.forja = {
    update(G, m) {
      if (I.pressed('pause')) { I.consume('pause'); G.menu = null; return; }
      if (I.pressed('left') || I.pressed('right')) { m.aba = 1 - m.aba; m.idx = 0; m.msg = null; V.audio.play('ui'); }
      const L = alvos(G, m.aba); U.kit.nav(m, Math.max(1, L.length)); m.idx = Math.min(m.idx, Math.max(0, L.length - 1));
      const a = L[m.idx]; if (!a || !ok()) return;
      if (m.aba === 0) m.msg = EQ().aprimora(G, a.alvo, m.ferreiro) || 'Pronto: ' + nomeCom(a.o) + '.';
      else { const nm = nomeCom(a.o); m.msg = EQ().desmancha(G, a.alvo.uid) || 'Desmanchou: ' + nm + '.'; }
    },
    draw(ctx, G, m, k) {
      const S = G.S, fz = V.FORJA.ferreiros[m.ferreiro] || { nome: 'Bancada', max: 5 }, L = alvos(G, m.aba);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 60, 40, W - 120, H - 80, 0.96); ctx.textAlign = 'left';
      ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText(fz.nome, 86, 76);
      ctx.fillStyle = '#e0b84a'; ctx.font = k.font(14, 'bold'); ctx.textAlign = 'right'; ctx.fillText('OURO ' + (S.gold || 0), W - 86, 74); ctx.textAlign = 'left';
      ['Aprimorar', 'Desmanchar'].forEach((t, i) => { ctx.fillStyle = m.aba === i ? '#f0d9a0' : '#6a5a40'; ctx.font = k.font(16, m.aba === i ? 'bold' : ''); ctx.fillText(t, 86 + i * 130, 106); });
      ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12); ctx.fillText(m.aba === 0 ? 'Sem chance de falha · esta bancada vai até +' + fz.max : 'O que sai é exatamente o que aparece ao lado', 350, 105);
      const vis = 10, ini = Math.max(0, Math.min(m.idx - 4, L.length - vis));
      for (let i = ini; i < Math.min(L.length, ini + vis); i++) {
        const a = L[i], y = 120 + (i - ini) * 30, sel = i === m.idx, g = V.GRAUS[EQ().grau(a.o.id)];
        const trava = m.aba === 1 && EQ().desmanchavel(G, a.o);
        ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(86, y, 400, 26);
        ctx.fillStyle = g.fundo; ctx.fillRect(88, y + 1, 24, 24); V.drawItem(ctx, a.o.id, 100, y + 13, 18);
        ctx.fillStyle = trava ? '#6a5a44' : g.cor; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(nomeCom(a.o), 120, y + 18);
        ctx.fillStyle = '#7a6a50'; ctx.font = k.font(11); ctx.textAlign = 'right'; ctx.fillText(a.onde, 480, y + 18); ctx.textAlign = 'left';
      }
      if (!L.length) { ctx.fillStyle = '#6a5a40'; ctx.font = k.font(14); ctx.fillText(m.aba === 0 ? 'Nada vestido nem na bolsa para aprimorar.' : 'Nenhuma arma ou peça na bolsa.', 96, 140); }
      // prévia
      const a = L[m.idx], x = 510; let y = 132;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 10, 116, W - x - 76, 300);
      if (a) {
        const o = a.o, g = V.GRAUS[EQ().grau(o.id)]; ctx.fillStyle = g.cor; ctx.font = k.font(17, 'bold'); ctx.fillText(nomeCom(o), x, y); y += 26; ctx.font = k.font(14);
        const cor = (t) => (t ? '#7fcf7a' : '#e0584a');
        if (m.aba === 0) {
          const n = (o.apr || 0) + 1;
          if (n > EQ().APR_MAX) { ctx.fillStyle = '#e8dcc0'; ctx.fillText('No máximo: +' + EQ().APR_MAX + '.', x, y); }
          else {
            ctx.fillStyle = '#b08a3a'; ctx.fillText('+' + (o.apr || 0) + '  →  +' + n, x, y); y += 24;
            if (V.isWeapon(o.id)) { ctx.fillStyle = '#e8dcc0'; ctx.fillText('Dano ' + EQ().danoArma(o.id, o.apr) + '  →  ' + EQ().danoArma(o.id, n), x, y); y += 20; }
            else { const a0 = EQ().atribDe(o.id, o.apr), a1 = EQ().atribDe(o.id, n); for (const kk in a1) { ctx.fillStyle = '#e8dcc0'; ctx.fillText(V.EQUIP_ATRIB[kk].nome + ' ' + a0[kk] + '  →  ' + a1[kk] + V.EQUIP_ATRIB[kk].suf, x, y); y += 20; } }
            y += 10; ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12, 'bold'); ctx.fillText('CUSTO', x, y); y += 20; ctx.font = k.font(14);
            const c = EQ().custo(o.id, n);
            for (const mt in c.mats) { const t = S.mats[mt] || 0; ctx.fillStyle = cor(t >= c.mats[mt]); ctx.fillText(V.MATS[mt].name + '  ' + t + '/' + c.mats[mt], x, y); y += 20; }
            ctx.fillStyle = cor((S.gold || 0) >= c.ouro); ctx.fillText('Ouro  ' + (S.gold || 0) + '/' + c.ouro, x, y); y += 24;
            if (n > fz.max) { ctx.fillStyle = '#e0a070'; ctx.font = k.font(13); for (const l of k.wrap(ctx, 'Esta bancada só chega a +' + fz.max + '. ' + (fz.max < 4 ? 'A Forja da Fortaleza vai até +4; a Guilda Boamek, até +5.' : 'A Guilda Boamek vai até +5.'), W - x - 100)) { ctx.fillText(l, x, y); y += 18; } }
          }
        } else {
          const tr = EQ().desmanchavel(G, o);
          if (tr) { ctx.fillStyle = '#e0a070'; ctx.fillText(tr, x, y); }
          else { ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12, 'bold'); ctx.fillText('SAI', x, y); y += 20; ctx.font = k.font(14); const r = EQ().rende(o.id, o.apr); for (const mt in r) { ctx.fillStyle = '#7fcf7a'; ctx.fillText(V.MATS[mt].name + '  ×' + r[mt], x, y); y += 20; }
            y += 8; ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('A peça some. Não tem volta.', x, y); }
        }
      }
      if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.fillText(m.msg, 86, H - 66); }
      ctx.fillStyle = '#7a6a50'; ctx.font = k.font(12); ctx.fillText('← → aprimorar/desmanchar · ↑↓ escolher · E confirmar · Esc sair', 86, H - 50);
    },
  };
})((window.V = window.V || {}));
