(function (V) {
  'use strict';
  // Loja de Habilidades: tela, vitrine animada e os instrutores que a abrem.
  //  - Vitrine: a folha inteira do autor, COM o monstro levando o golpe (assets/habilidades/prev_<id>.webp, 25
  //    quadros de 240 px), carregada só quando a habilidade aparece na tela.
  //  - Comprar: exige classe, nível de classe, a idade certa e ouro (V.lojaHabilidades.comprar).
  //  - Equipar: o jogador escolhe a sequência de combo que a habilidade substitui; escolher de novo a mesma
  //    sequência desfaz. O golpe no jogo usa a folha SEM o monstro.
  //  - Treinador da Guarda (sprite do Bruto de roupa preta, tools/treinador.py): um por mapa em LH.MAPAS (loja
  //    'habilidades'); V.economia.abreLoja(G, 'habilidades') abre esta tela.
  const LH = (V.lojaHabUI = {});
  const LETRA = { P: 'Golpe', K: 'Chute' };
  const imgs = {};
  LH.img = function (id) {
    const p = V.HAB_PREVIEW && V.HAB_PREVIEW[id]; if (!p) return null;
    if (!imgs[id]) { const im = new Image(); im.src = 'assets/habilidades/' + p.file; imgs[id] = im; }
    return imgs[id];
  };
  const D = () => V.COMBOS_DATA || {};
  const curto = (id) => String(id).replace(/^hab_/, '');
  // nome do golpe que hoje sai numa sequência da família (com as trocas do save)
  LH.golpeAtual = function (G, h, seq) {
    const t = (G.S.combosTrocados || {})[h.familia + ':' + seq];
    if (t && D().golpes[t]) return { id: t, nome: D().golpes[t].nome || t, troca: true };
    const W = ((D().armas || {})[h.skin] || {})[h.familia] || {};
    let v = (W.arvore || {})[seq] || (W.hibrido || {})[seq];
    if (v && v[0] === '@') v = ((D().corpo || {})[h.skin] || {})[v.slice(1)];
    const nm = (W.combos || []).find((c) => c[0] === seq);
    if (!v) return { id: null, nome: '— sem golpe —' };
    return { id: v, nome: (nm && nm[1]) || (D().golpes[v] && D().golpes[v].nome) || v };
  };
  LH.seqTexto = (seq) => seq.split('').map((c) => LETRA[c] || c).join(' · ');
  LH.estado = function (G, h) {
    const S = G.S, L = V.lojaHabilidades;
    if (S.habilidades && S.habilidades[h.id]) {
      const eq = h.seqs.filter((q) => (S.combosTrocados || {})[h.familia + ':' + q] === h.golpe);
      return { tipo: 'comprada', eq, t: eq.length ? 'equipada' : 'comprada' };
    }
    const p = L.pode(G, h.id);
    if (!p.ok) return { tipo: 'trancada', t: p.motivo };
    if ((S.gold || 0) < h.preco) return { tipo: 'cara', t: 'faltam ' + (h.preco - (S.gold || 0)) + ' de ouro' };
    return { tipo: 'aberta', t: 'à venda' };
  };
  LH.NOME = 'Treinador da Guarda';
  // mapas do Treinador (sala, tile preferido): quartel e aldeia (Aprendiz), os acampamentos do caminho, a Fortaleza,
  // a Provação, o Torneio, a Vila e os dois portões da Torre de Caça
  LH.MAPAS = [['quartel', 8], ['aldeia', 26], ['desf_b', 10], ['desf_d', 10], ['fort_a', 14], ['prov_d', 10], ['est_c', 12],
    ['val_e', 44], ['col_a', 12], ['vf_praca', 34], ['tc_atrio_n', 19], ['tc_atrio_s', 19]];
  LH.abre = function (G) { G.menu = { type: 'loja_hab', idx: 0, modo: 'lista', sub: 0, msg: null, t: 0 }; if (V.audio) V.audio.play('ui'); };

  LH.instala = function () {
    if (LH._ok) return; LH._ok = true;
    const U = V.ui, I = V.input, W = V.W, H = V.H;
    const EC = V.economia;
    if (EC) { const ab = EC.abreLoja; EC.abreLoja = function (G, loja) { if (loja === 'habilidades') return LH.abre(G); return ab.apply(this, arguments); }; }
    // o Treinador da Guarda (o Bruto da Guarda de roupa preta, pedido do autor): um por mapa, perto da fogueira
    // ou da entrada dos lugares por onde Zero sempre passa
    V.NPCS = V.NPCS || {};
    V.NPCS.treinador = { spr: 'treinador', name: LH.NOME, h: 130, skin: '#9a7a62', hair: '#101010', tunic: '#121214', pants: '#0c0c0e', boots: '#0a0a0a', belt: '#3a3a3a' };
    const R = V.ROOMS || {};
    for (const [sala, tx0] of LH.MAPAS) {
      const r = R[sala]; if (!r || r.entities.some((e) => e.loja === 'habilidades')) continue;      // nunca dois no mesmo mapa
      const ocupado = (tx) => r.entities.some((e) => e.type !== 'exit' && e.tx != null && Math.abs(e.tx - tx) < 2.2) || tx < 3 || tx > r.w - 4;
      let tx = tx0; for (let d = 0; d < 2 * r.w && ocupado(tx); d++) tx = tx0 + (d % 2 ? -1 : 1) * Math.ceil((d + 1) / 2);
      tx = Math.max(3, Math.min(r.w - 4, tx));
      r.entities.push({ type: 'pessoa', id: 'lh_treinador_' + sala, npc: 'treinador', nome: LH.NOME, loja: 'habilidades', tx, ty: 10, face: -1 });
    }

    const ok = () => { const c = I.pressed('interact') || I.pressed('jump'); if (c) { I.consume('interact'); I.consume('jump'); } return c; };
    U.MENUS.loja_hab = {
      update(G, m, dt) {
        m.t += dt || 1 / 60;
        const L = V.LOJA_HABILIDADES, h = L[m.idx];
        if (m.modo === 'equipar') {
          U.kit.nav({ get idx() { return m.sub; }, set idx(v) { m.sub = v; } }, h.seqs.length);
          if (I.pressed('pause')) { I.consume('pause'); m.modo = 'lista'; m.msg = null; return; }
          if (!ok()) return;
          const seq = h.seqs[m.sub], chave = h.familia + ':' + seq;
          if ((G.S.combosTrocados || {})[chave] === h.golpe) { V.lojaHabilidades.desfazer(G, h.familia, seq); m.msg = LH.seqTexto(seq) + ' voltou ao golpe de antes.'; }
          else { const r = V.lojaHabilidades.equipar(G, h.id, seq); m.msg = r.ok ? h.nome + ' agora sai em ' + LH.seqTexto(seq) + '.' : r.motivo; }
          if (V.audio) V.audio.play('ui');
          return;
        }
        const n0 = m.idx; U.kit.nav(m, L.length); if (m.idx !== n0) { m.t = 0; m.msg = null; }
        if (I.pressed('pause')) { I.consume('pause'); G.menu = null; return; }
        if (!ok() || !h) return;
        const e = LH.estado(G, h);
        if (e.tipo === 'comprada') { m.modo = 'equipar'; m.sub = 0; m.msg = null; return; }
        const r = V.lojaHabilidades.comprar(G, h.id);
        if (r.ok) { m.msg = 'Aprendeu ' + h.nome + '. Escolha a sequência que ela substitui.'; m.modo = 'equipar'; m.sub = 0; if (V.audio) V.audio.play('pickup'); }
        else { m.msg = 'Não dá: ' + r.motivo + '.'; if (V.audio) V.audio.play('ui'); }
      },
      draw(ctx, G, m, k) {
        const S = G.S, L = V.LOJA_HABILIDADES, h = L[m.idx];
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
        k.panel(ctx, 70, 28, W - 140, H - 56);
        ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(24, 'bold'); ctx.fillText('Habilidades da Guarda', 92, 66);
        ctx.textAlign = 'right'; ctx.fillStyle = '#e0b84a'; ctx.font = k.font(15, 'bold'); ctx.fillText('OURO ' + (S.gold || 0), W - 92, 64);
        const cls = V.classeZero ? V.classeZero(G) : S.classe, cd = V.CLASSES && V.CLASSES[cls];
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText((cd ? cd.nome || cls : cls || '—') + ' · nível de classe ' + (S.nivelClasse || 1) + (V.respeito ? ' · respeito da Guarda: ' + V.respeito.nomeNivel(S) + ' (' + V.respeito.valor(S) + ')' : ''), W - 92, 82);
        // lista
        const x = 92, y0 = 98, wl = 360, vis = Math.floor((H - 210) / 30), ini = Math.max(0, Math.min(m.idx - Math.floor(vis / 2), L.length - vis));
        for (let i = ini; i < Math.min(L.length, ini + vis); i++) {
          const it = L[i], yy = y0 + (i - ini) * 30, sel = i === m.idx, e = LH.estado(G, it);
          ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(x, yy, wl, 26);
          // toque: escolhe (a vitrine recomeça, como na alavanca) e, de novo, compra/equipa pelo mesmo E; com a
          // troca de sequência aberta, tocar numa habilidade é o mesmo que Esc e escolher
          k.zona(x, yy - 2, wl, 30, () => {
            if (m.modo === 'lista' && m.idx === i && m._toque === 'idx:' + i) { k.pulso('interact'); return; }
            if (m.idx !== i || m.modo !== 'lista') { m.t = 0; m.msg = null; }
            m.modo = 'lista'; m.idx = i; m._toque = 'idx:' + i;
          }, 'linha:idx:' + i);
          const cor = e.tipo === 'trancada' ? '#6a5a44' : e.tipo === 'comprada' ? '#9fc08a' : sel ? '#f0d9a0' : '#cbbd9c';
          ctx.textAlign = 'left'; ctx.fillStyle = cor; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(it.nome, x + 10, yy + 18);
          ctx.textAlign = 'right'; ctx.font = k.font(12); ctx.fillStyle = sel ? '#f0d9a0' : '#9a8a6c';
          ctx.fillText(e.tipo === 'comprada' ? e.t : it.preco + ' ouro', x + wl - 8, yy + 18);
        }
        if (!h) return;
        // vitrine
        const px = x + wl + 24, pw = W - 92 - px, lado = Math.min(220, pw);
        const p = V.HAB_PREVIEW && V.HAB_PREVIEW[curto(h.id)], im = LH.img(curto(h.id));
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, y0, lado, lado);
        if (p && im && im.complete && im.naturalWidth) {
          const tot = p.n / p.fps + 0.6, f = Math.min(p.n - 1, Math.floor(((m.t % tot)) * p.fps));
          ctx.drawImage(im, f * p.w, 0, p.w, p.h, px, y0, lado, lado);
        } else { ctx.textAlign = 'center'; ctx.fillStyle = '#6a5a44'; ctx.font = k.font(12); ctx.fillText('carregando…', px + lado / 2, y0 + lado / 2); }
        const tx = px + lado + 16, tw = W - 92 - tx;
        ctx.textAlign = 'left'; ctx.fillStyle = '#efe4c8'; ctx.font = k.font(17, 'bold');
        let yy = y0 + 16; for (const l of k.wrap(ctx, h.nome, tw)) { ctx.fillText(l, tx, yy); yy += 20; }
        ctx.font = k.font(12); ctx.fillStyle = '#b8a98a';
        const arma = { katar: 'katares', katana: 'katana', adaga: 'adaga', espada: 'espada' }[h.familia] || h.familia;
        const linhas = [
          'Classe: ' + ((V.CLASSES && V.CLASSES[h.classe] && V.CLASSES[h.classe].nome) || h.classe) + ', nível de classe ' + h.nivelClasse,
          'Arma: ' + arma + (h.skin === 'dez' ? ' · aos 10 anos' : ' · na infância'),
          'Preço: ' + h.preco + ' ouro',
          'Golpes: ' + D().golpes[h.golpe].janelas.length + ' · força ×' + D().golpes[h.golpe].mult,
        ];
        for (const l of linhas) { ctx.fillText(l, tx, yy + 4); yy += 17; }
        const e = LH.estado(G, h);
        ctx.fillStyle = e.tipo === 'trancada' || e.tipo === 'cara' ? '#c08a6a' : '#9fc08a'; ctx.font = k.font(13, 'bold'); ctx.fillText(e.t, tx, yy + 8); yy += 22;
        ctx.fillStyle = '#b8a98a'; ctx.font = k.font(13); yy = Math.max(yy, y0 + lado + 18);
        for (const l of k.wrap(ctx, h.desc || '', W - 92 - px)) { ctx.fillText(l, px, yy); yy += 18; }
        // equipar
        if (m.modo === 'equipar') {
          yy += 8; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(14, 'bold'); ctx.fillText('Substituir a sequência (' + arma + '):', px, yy); yy += 8;
          h.seqs.forEach((q, i) => {
            const g = LH.golpeAtual(G, h, q), sel = i === m.sub, minha = g.id === h.golpe, y2 = yy + i * 24;
            ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(px, y2 + 4, W - 92 - px, 22);
            k.linha(m, 'sub', i, px, y2 + 3, W - 92 - px, 24);       // escolhe a sequência; de novo, troca/desfaz
            ctx.fillStyle = minha ? '#9fc08a' : sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = k.font(13, sel ? 'bold' : '');
            ctx.textAlign = 'left'; ctx.fillText(LH.seqTexto(q), px + 8, y2 + 20);
            ctx.textAlign = 'right'; ctx.fillText(minha ? h.nome + ' (E: desfazer)' : g.nome, W - 100, y2 + 20); ctx.textAlign = 'left';
          });
        }
        ctx.textAlign = 'left'; ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(12);
        if (k.toque()) ctx.fillText(m.modo === 'equipar' ? 'Toque na sequência e de novo para trocar / desfazer · Lista volta · ☰ sai' : 'Toque na habilidade e de novo para comprar / equipar · ☰ sai', 92, H - 40);
        else ctx.fillText(m.modo === 'equipar' ? '↑↓ sequência · E: trocar / desfazer · Esc: voltar à lista' : '↑↓ escolher · E: comprar / equipar · Esc: sair', 92, H - 40);
        if (m.modo === 'equipar' && k.toque()) k.botao(ctx, W - 92 - 110, H - 64, 100, 30, 'Lista', () => k.pulso('pause'), { fonte: 13 });
        if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(14); ctx.fillText(m.msg, 92, H - 58); }
      },
    };
  };
})((window.V = window.V || {}));
