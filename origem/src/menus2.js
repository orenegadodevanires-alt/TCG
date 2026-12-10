(function (V) {
  'use strict';
  // Telas da economia e do acampamento: fogueira (menu do acampamento), loja, armazém, arsenal,
  // atributos e recordes. Navegação igual ao resto: ↑↓ escolher, ←→ trocar aba, E confirmar, Esc voltar.
  const U = V.ui, EC = () => V.economia, I = V.input;
  const W = V.W, H = V.H;
  const fecha = (G, m) => { I.consume('pause'); if (m.prev === 'fogueira') U.MENUS.fogueira.abre(G, m.fogo); else if (m.prev === 'inv') U.openInv(); else G.menu = null; };
  const ok = () => { const c = I.pressed('interact') || I.pressed('jump'); if (c) { I.consume('interact'); I.consume('jump'); } return c; };
  const titulo = (ctx, k, t, x, y) => { ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(24, 'bold'); ctx.textAlign = 'left'; ctx.fillText(t, x, y); };
  const msg = (ctx, k, m) => { if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(14); ctx.textAlign = 'left'; ctx.fillText(m.msg, 110, H - 66); } };
  // rodapé com as teclas; no toque, o equivalente (ex.: 'toque na aba' no lugar de '← →')
  const rodape = (ctx, k, tecl, toq, x, y) => { ctx.fillStyle = '#7a6a50'; ctx.font = k.font(12); ctx.textAlign = 'left'; ctx.fillText(k.toque() ? toq : tecl, x, y); };
  const lista = (ctx, k, itens, m, x, y, w, alt) => {
    const vis = Math.floor(alt / 30), ini = Math.max(0, Math.min(m.idx - Math.floor(vis / 2), itens.length - vis));
    for (let i = ini; i < Math.min(itens.length, ini + vis); i++) {
      const it = itens[i], yy = y + (i - ini) * 30, sel = i === m.idx;
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(x, yy, w, 26);
      k.linha(m, 'idx', i, x, yy - 2, w, 30);          // toque: escolhe a linha; de novo, confirma (o mesmo E)
      if (it.icon) V.drawItem(ctx, it.icon, x + 16, yy + 13, 18);
      ctx.fillStyle = it.off ? '#6a5a44' : sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.textAlign = 'left'; ctx.fillText(it.t, x + 34, yy + 18);
      if (it.d) { ctx.textAlign = 'right'; ctx.fillStyle = sel ? '#f0d9a0' : '#9a8a6c'; ctx.fillText(it.d, x + w - 10, yy + 18); }
    }
    if (!itens.length) { ctx.fillStyle = '#6a5a40'; ctx.font = k.font(14); ctx.textAlign = 'left'; ctx.fillText('— nada —', x + 12, y + 18); }
    ctx.textAlign = 'left';
  };

  // ---------- fogueira: menu do acampamento ----------
  U.MENUS.fogueira = {
    abre(G, fogo) { G.menu = { type: 'fogueira', idx: 0, fogo }; V.audio.play('ui'); },
    itens(G) {
      const f = G.S.flags, L = [['descansar', 'Descansar e salvar'], ['salvar', 'Salvar sem descansar'], ['esperar', 'Esperar uma hora (' + V.mundo.texto(G.S) + ')']];
      if (f.armazem) L.push(['armazem', 'Armazém']);
      if (f.arsenal) L.push(['arsenal', 'Arsenal']);
      L.push(['atributos', 'Atributos' + ((G.S.pontos || 0) > 0 ? ' (' + G.S.pontos + ')' : '')], ['ranking', 'Recordes'], ['sair', 'Levantar']);
      return L;
    },
    update(G, m) {
      const L = this.itens(G); U.kit.nav(m, L.length);
      if (I.pressed('pause')) { I.consume('pause'); G.menu = null; return; }
      if (!ok()) return;
      const k = L[m.idx][0];
      if (k === 'descansar') G.descansaFogueira(m.fogo);
      else if (k === 'salvar') { G.restAt = { x: G.player.x, y: G.player.y, face: G.player.face }; U.openSave('rest'); }
      else if (k === 'esperar') { V.acao(G, { esperar: 1 }); G.toast('Uma hora passa junto ao fogo. ' + V.mundo.texto(G.S) + '.'); }
      else if (k === 'armazem') { EC().abreArmazem(G); G.menu.prev = 'fogueira'; G.menu.fogo = m.fogo; }
      else if (k === 'arsenal') { EC().abreArsenal(G); G.menu.prev = 'fogueira'; G.menu.fogo = m.fogo; }
      else if (k === 'atributos') { EC().abreAtributos(G, 'fogueira'); G.menu.fogo = m.fogo; }
      else if (k === 'ranking') { EC().abreRanking(G, 'fogueira'); G.menu.fogo = m.fogo; }
      else G.menu = null;
    },
    draw(ctx, G, m, k) {
      const L = this.itens(G);
      k.panel(ctx, W / 2 - 200, H / 2 - 40 - L.length * 18, 400, 90 + L.length * 36);
      ctx.textAlign = 'center'; ctx.fillStyle = '#e8c070'; ctx.font = k.font(22, 'bold'); ctx.fillText('ACAMPAMENTO', W / 2, H / 2 - L.length * 18 - 4);
      L.forEach(([, t], i) => {
        const sel = i === m.idx, y = H / 2 - L.length * 18 + 34 + i * 36; ctx.fillStyle = sel ? '#f0d9a0' : '#a89470'; ctx.font = k.font(sel ? 19 : 17, sel ? 'bold' : ''); ctx.fillText(t, W / 2, y);
        k.linha(m, 'idx', i, W / 2 - 180, y - 24, 360, 34);
      });
      if (k.toque()) { ctx.fillStyle = '#7a6a50'; ctx.font = k.font(12); ctx.fillText('toque na opção e de novo para confirmar · ☰ levanta', W / 2, H / 2 + 38 + L.length * 18); }
      ctx.textAlign = 'left';
    },
  };

  // ---------- loja ----------
  U.MENUS.loja = {
    update(G, m) {
      const L = V.LOJAS[m.loja]; if (I.pressed('pause')) { fecha(G, m); return; }
      if (I.pressed('left') || I.pressed('right')) { m.aba = 1 - m.aba; m.idx = 0; m.msg = null; V.audio.play('ui'); }
      const itens = m.aba === 0 ? EC().oferta(G, m.loja) : G.S.inv;
      U.kit.nav(m, Math.max(1, itens.length)); m.idx = Math.min(m.idx, Math.max(0, itens.length - 1));
      if (ok() && itens[m.idx]) { m.msg = m.aba === 0 ? EC().compra(G, m.loja, itens[m.idx]) : EC().vende(G, m.loja, itens[m.idx]); }
    },
    draw(ctx, G, m, k) {
      const S = G.S, L = V.LOJAS[m.loja], st = EC().estoque(G, m.loja);
      k.panel(ctx, 90, 50, W - 180, H - 100);
      titulo(ctx, k, L.nome, 110, 88);
      ctx.fillStyle = '#e0b84a'; ctx.font = k.font(15, 'bold'); ctx.textAlign = 'right'; ctx.fillText('OURO ' + (S.gold || 0), W - 110, 86); ctx.textAlign = 'left';
      ['Comprar', 'Vender'].forEach((t, i) => {
        ctx.fillStyle = m.aba === i ? '#f0d9a0' : '#6a5a40'; ctx.font = k.font(16, m.aba === i ? 'bold' : ''); ctx.fillText(t, 110 + i * 110, 118);
        k.aba(m, 'aba', i, 104 + i * 110, 98, 100, 28, () => { m.idx = 0; m.msg = null; });    // o mesmo que ← →
      });
      if (!L.moeda) { const n = EC().fregues(G, m.loja), f = ((S.mundo.freguesia || {})[m.loja] || 0), tx = Math.round(EC().taxaFregues(n) * 100); ctx.fillStyle = n ? '#9fc08a' : '#8a7a5a'; ctx.font = k.font(12); ctx.fillText('Freguês nível ' + n + (n ? ': −' + tx + '% na compra, +' + tx + '% na venda' : '') + (n < EC().FREGUES_MAX ? ' · próximo nível: ' + (EC().FREGUES_PASSO * (n + 1) - f) + ' de ouro movimentado' : ''), 340, 118); }
      const itens = m.aba === 0
        ? EC().oferta(G, m.loja).map((v) => ({ t: V.itemDef(v.id).name + ((v.qtd || 1) > 1 ? ' ×' + v.qtd : '') + (v.estoque != null ? '  (' + (st[v.id] || 0) + ')' : ''), d: EC().precoLoja(G, m.loja, v) + ' ' + (L.moeda ? V.itemDef(L.moeda).name : 'ouro'), icon: v.id, off: v.estoque != null && !(st[v.id] > 0) }))
        : S.inv.map((it) => ({ t: V.itemDef(it.id).name + ((it.n || 1) > 1 ? ' ×' + it.n : ''), d: EC().protegido(G, it) ? 'não se vende' : EC().valorLoja(G, m.loja, it.id) + ' ouro', icon: it.id, off: EC().protegido(G, it) }));
      lista(ctx, k, itens, m, 110, 132, 420, H - 250);
      const sel = m.aba === 0 ? EC().oferta(G, m.loja)[m.idx] : S.inv[m.idx], d = sel && V.itemDef(sel.id);
      if (d) { ctx.fillStyle = '#efe4c8'; ctx.font = k.font(17, 'bold'); ctx.fillText(d.name, 560, 150); ctx.fillStyle = '#b8a98a'; ctx.font = k.font(13); let y = 172; for (const l of k.wrap(ctx, d.desc || '', W - 680)) { ctx.fillText(l, 560, y); y += 18; }
        if (d.type === 'weapon') { ctx.fillStyle = '#c9b88a'; ctx.fillText('Dano ' + d.dmg + ' · alcance ' + d.reach + ' · nível ' + d.minLevel + (V.equipamento && V.equipamento.duasMaos(sel.id) ? ' · duas mãos' : ''), 560, y + 10); } }
      msg(ctx, k, m);
      rodape(ctx, k, '← → comprar/vender · E confirmar · Esc sair · reposição ' + EC().quandoRepoe(G, m.loja), 'Toque na aba Comprar/Vender · no item para escolher, de novo para ' + (m.aba === 0 ? 'comprar' : 'vender') + ' · ☰ sai · reposição ' + EC().quandoRepoe(G, m.loja), 110, H - 46);
    },
  };

  // ---------- armazém ----------
  U.MENUS.armazem = {
    update(G, m) {
      if (I.pressed('pause')) { fecha(G, m); return; }
      if (I.pressed('left') || I.pressed('right')) { m.aba = 1 - m.aba; m.idx = 0; m.msg = null; V.audio.play('ui'); }
      const itens = m.aba === 0 ? G.S.inv : G.S.armazem; U.kit.nav(m, Math.max(1, itens.length)); m.idx = Math.min(m.idx, Math.max(0, itens.length - 1));
      if (ok() && itens[m.idx]) { m.msg = m.aba === 0 ? EC().guarda(G, itens[m.idx]) : EC().retira(G, m.idx); if (!m.msg) V.audio.play('pickup'); }
    },
    draw(ctx, G, m, k) {
      const S = G.S; k.panel(ctx, 90, 50, W - 180, H - 100); titulo(ctx, k, 'Armazém', 110, 88);
      ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText('O mesmo baú em todos os acampamentos e armazéns · ' + S.armazem.length + '/' + EC().cap(G), 240, 86);
      ['Guardar (bolsa)', 'Retirar (armazém)'].forEach((t, i) => {
        ctx.fillStyle = m.aba === i ? '#f0d9a0' : '#6a5a40'; ctx.font = k.font(16, m.aba === i ? 'bold' : ''); ctx.fillText(t, 110 + i * 190, 118);
        k.aba(m, 'aba', i, 104 + i * 190, 98, 180, 28, () => { m.idx = 0; m.msg = null; });
      });
      const itens = m.aba === 0 ? S.inv.map((it) => ({ t: V.itemDef(it.id).name + ((it.n || 1) > 1 ? ' ×' + it.n : '') + (V.isWeapon(it.id) ? '  → arsenal' : ''), icon: it.id, off: it.uid === S.equip || G.deHistoria(it.id) }))
        : S.armazem.map((x) => ({ t: V.itemDef(x.id).name + (x.n > 1 ? ' ×' + x.n : ''), icon: x.id }));
      lista(ctx, k, itens, m, 110, 132, W - 220, H - 250); msg(ctx, k, m);
      rodape(ctx, k, '← → trocar · E mover · Esc sair · armas guardadas vão para o Arsenal', 'Toque na aba · no item para escolher, de novo para mover · ☰ sai · armas vão para o Arsenal', 110, H - 46);
    },
  };

  // ---------- arsenal ----------
  U.MENUS.arsenal = {
    update(G, m) {
      if (I.pressed('pause')) { fecha(G, m); return; }
      const A = G.S.arsenal.armas; U.kit.nav(m, Math.max(1, A.length)); m.idx = Math.min(m.idx, Math.max(0, A.length - 1));
      if (ok() && A[m.idx]) { m.msg = EC().carrega(G, m.idx); if (!m.msg) V.audio.play('pickup'); }
      if (I.pressed('kick') && A[m.idx]) { I.consume('kick'); m.msg = 'Mercado entre jogadores: servidor indisponível nesta versão. Nada foi anunciado.'; }
    },
    draw(ctx, G, m, k) {
      const S = G.S, A = S.arsenal.armas; k.panel(ctx, 90, 50, W - 180, H - 100); titulo(ctx, k, 'Arsenal', 110, 88);
      ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText('Coleção: ' + EC().colecao(S) + ' armas-base · carregadas na bolsa: ' + EC().armasNaBolsa(S) + '/3', 230, 86);
      const itens = A.map((w) => { const d = V.WEAPONS[w.id]; return { t: d.name, d: (d.cat || d.kind) + (V.equipamento && V.equipamento.duasMaos(w.id) ? ' · 2 mãos' : '') + ' · nv ' + d.minLevel, icon: w.id }; });
      lista(ctx, k, itens, m, 110, 112, 430, H - 230);
      const w = A[m.idx], d = w && V.WEAPONS[w.id];
      if (d) {
        ctx.fillStyle = '#efe4c8'; ctx.font = k.font(17, 'bold'); ctx.fillText(d.name, 570, 132);
        ctx.fillStyle = '#b8a98a'; ctx.font = k.font(13); let y = 154; for (const l of k.wrap(ctx, d.desc || '', W - 690)) { ctx.fillText(l, 570, y); y += 18; }
        const ORIG = { mapa: 'escondida no mapa', drop: 'drop de monstro', ferreiro: 'vendida pelo ferreiro', fabricacao: 'fabricada pelo ferreiro' };
        for (const [a, b] of [['Dano', d.dmg], ['Alcance', d.reach], ['Durabilidade', (w.dur != null ? w.dur : d.dur) + '/' + d.dur], ['Origem', ORIG[d.origem] || 'história'], ['Raridade', d.rarity]]) { y += 20; ctx.fillStyle = '#b08a3a'; ctx.fillText(a, 570, y); ctx.fillStyle = '#e8dcc0'; ctx.fillText(String(b), 680, y); }
      }
      msg(ctx, k, m);
      // anunciar era só o Chute (e no toque o Chute some com o menu aberto): botão que faz o mesmo aperto
      if (w) k.botao(ctx, W - 270, H - 132, 160, 32, 'Anunciar', () => k.pulso('kick'), { fonte: 13 });
      rodape(ctx, k, 'E carregar na bolsa (até 3) · Chute: anunciar no mercado (requer servidor) · Esc sair', 'Toque na arma e de novo para carregar na bolsa (até 3) · Anunciar: mercado (requer servidor) · ☰ sai', 110, H - 46);
    },
  };

  // ---------- encomendas ao ferreiro ----------
  U.MENUS.encomendas = {
    update(G, m) {
      const L = EC().receitasDe(m.loja); if (I.pressed('pause')) { fecha(G, m); return; }
      U.kit.nav(m, Math.max(1, L.length)); const r = L[m.idx]; if (!r || !ok()) return;
      const st = V.missoes.estado(G.S, 'E_' + r.id);
      if (st === 'nova') { V.missoes.inicia(G, 'E_' + r.id); m.msg = 'Encomenda anotada. Traga o material e o ouro.'; }
      else if (st === 'ativa') m.msg = EC().entrega(G, r) || 'Pronta: ' + V.WEAPONS[r.id].name + '.';
      else m.msg = 'Essa já foi feita.';
    },
    draw(ctx, G, m, k) {
      const S = G.S, L = EC().receitasDe(m.loja); k.panel(ctx, 90, 50, W - 180, H - 100); titulo(ctx, k, 'Encomendas · ' + (V.LOJAS[m.loja] ? V.LOJAS[m.loja].nome : ''), 110, 88);
      const itens = L.map((r) => { const st = V.missoes.estado(S, 'E_' + r.id); return { t: V.WEAPONS[r.id].name, d: st === 'feita' ? 'entregue' : st === 'ativa' ? 'encomendada' : 'nível ' + V.WEAPONS[r.id].minLevel, icon: r.id, off: st === 'feita' }; });
      lista(ctx, k, itens, m, 110, 112, 430, H - 230);
      const r = L[m.idx];
      if (r) { let y = 132; ctx.fillStyle = '#efe4c8'; ctx.font = k.font(16, 'bold'); ctx.fillText('Precisa de:', 570, y);
        ctx.font = k.font(14);
        for (const mt in r.materiais) { y += 22; const tem = (S.mats[mt] || 0); ctx.fillStyle = tem >= r.materiais[mt] ? '#7fcf7a' : '#e0a070'; ctx.fillText((V.MATS[mt] ? V.MATS[mt].name : mt) + '  ' + tem + '/' + r.materiais[mt], 570, y); }
        y += 22; ctx.fillStyle = (S.gold || 0) >= r.ouro ? '#7fcf7a' : '#e0a070'; ctx.fillText('Ouro  ' + (S.gold || 0) + '/' + r.ouro, 570, y); }
      msg(ctx, k, m); rodape(ctx, k, 'E encomendar / entregar · nada é cobrado antes da entrega · Esc sair', 'Toque na arma e de novo para encomendar / entregar · nada é cobrado antes da entrega · ☰ sai', 110, H - 46);
    },
  };

  // ---------- atributos ----------
  U.MENUS.atributos = {
    update(G, m) {
      const ks = Object.keys(EC().ATTR); if (I.pressed('pause')) { fecha(G, m); return; }
      U.kit.nav(m, ks.length);
      if (ok()) { if (!EC().distribui(G, ks[m.idx])) m.msg = EC().base(G.S, ks[m.idx]) >= EC().ATTR_MAX ? 'Esse atributo já está no máximo.' : 'Pontos insuficientes: este atributo agora custa ' + EC().custo(EC().base(G.S, ks[m.idx])) + '. Mais pontos vêm ao subir de nível.'; else { m.msg = null; V.audio.play('ui'); } }
    },
    draw(ctx, G, m, k) {
      const S = G.S, ks = Object.keys(EC().ATTR); k.panel(ctx, 150, 60, W - 300, H - 120); titulo(ctx, k, 'Atributos', 180, 100);
      ctx.fillStyle = '#e0b84a'; ctx.font = k.font(15, 'bold'); ctx.fillText('Nível ' + S.level + ' · pontos livres: ' + (S.pontos || 0), 360, 98);
      ks.forEach((key, i) => {
        const a = EC().ATTR[key], y = 140 + i * 50, sel = i === m.idx;
        ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(180, y, W - 360, 42);
        k.linha(m, 'idx', i, 180, y, W - 360, 46);
        ctx.fillStyle = sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = k.font(17, 'bold'); ctx.fillText(a.nome, 196, y + 18);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText(a.desc, 196, y + 35);
        const v = EC().base(S, key), bo = EC().a(S, key) - v, c = EC().custo(v), pode = v < EC().ATTR_MAX && (S.pontos || 0) >= c;
        ctx.fillStyle = '#efe4c8'; ctx.font = k.font(20, 'bold'); ctx.textAlign = 'right'; ctx.fillText(String(v) + (bo ? ' +' + bo : ''), W - 200, y + 28);
        ctx.fillStyle = pode ? '#7fcf7a' : '#8a5a4a'; ctx.font = k.font(12); ctx.fillText(v >= EC().ATTR_MAX ? 'máximo' : 'próximo: ' + c + (c > 1 ? ' pontos' : ' ponto'), W - 250, y + 28); ctx.textAlign = 'left';
      });
      // aviso dentro do painel, entre a última linha e o rodapé (o msg() comum fica em H-66: aqui caía
      // em cima do rodapé e fora do painel, que é mais estreito que o das lojas)
      if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.textAlign = 'left'; ctx.fillText(k.wrap(ctx, m.msg, W - 380)[0], 180, H - 90); }
      rodape(ctx, k, 'E gastar um ponto · ← → Técnicas · C ou Esc fechar · os pontos gastos são salvos com o jogo', 'Toque no atributo e de novo para gastar um ponto · aba Técnicas no alto · ☰ fecha', 180, H - 70);
    },
  };

  // ---------- recordes ----------
  U.MENUS.ranking = {
    update(G, m) { if (I.pressed('pause') || ok()) fecha(G, m); },
    draw(ctx, G, m, k) {
      const S = G.S, R = S.recordes || {}; k.panel(ctx, 180, 90, W - 360, H - 180); titulo(ctx, k, 'Recordes', 210, 130);
      const L = [['Maior nível', Math.max(S.level, R.maiorNivel || 0)], ['Maior dano num golpe', R.maiorDano || 0], ['Coleção de armas-base', EC().colecao(S)]];
      L.forEach(([a, b], i) => { ctx.fillStyle = '#b08a3a'; ctx.font = k.font(17); ctx.fillText(a, 214, 180 + i * 40); ctx.fillStyle = '#efe4c8'; ctx.font = k.font(20, 'bold'); ctx.textAlign = 'right'; ctx.fillText(String(b), W - 214, 180 + i * 40); ctx.textAlign = 'left'; });
      ctx.fillStyle = '#c08a5a'; ctx.font = k.font(13);
      for (const [i, l] of k.wrap(ctx, 'Registro LOCAL desta partida. Os rankings oficiais entre jogadores dependem de um servidor que esta versão não tem: nada aqui é enviado nem comparado.', W - 440).entries()) ctx.fillText(l, 214, 320 + i * 18);
      rodape(ctx, k, 'E ou Esc voltar', 'Voltar ou ☰', 214, H - 110);
      if (k.toque()) k.botao(ctx, W - 334, H - 132, 120, 32, 'Voltar', () => k.pulso('pause'));
    },
  };
})((window.V = window.V || {}));
