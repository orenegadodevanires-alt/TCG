window.V = window.V || {};
// Bolsas e cintos (versão 2.7.0). Amplia o que já existe, sem inventário paralelo:
//  - capacidade: a bolsa equipada (S.bolsa = { id, apr }) define V.economia.slots; armas equipadas continuam
//    fora da conta (src/equipamento.js). Teto absoluto 99.
//  - troca: uma bolsa da bolsa entra no lugar da equipada (a antiga ocupa o mesmo espaço); se a nova não
//    comporta o que já está guardado, a troca é recusada com o número de espaços a liberar. Nada se perde.
//  - migração: save antigo com bolsa recebe a Bolsa Improvisada no nível equivalente aos espaços comprados
//    (+2 por nível, como a antiga "Bolsa Maior"); sem bolsa, nada muda. Idempotente.
//  - HUD: círculo com a bolsa equipada antes de 12 espaços (os 12 primeiros da bolsa) e "ocupados/total";
//    tocar/clicar no círculo abre a Bolsa; tocar num espaço abre a Bolsa com ele escolhido.
//  - Costureira (Lúcia, Aldeia): Aprimorar bolsa (materiais + ouro, prévia completa, confirmação, operação
//    atômica com trava contra toque duplo, salva no último espaço usado) e venda do Alforje do Viajante.
//  - origem dos cintos e bolsas novos (data/cintos.js, data/bolsas.js) nos sistemas de sempre.
(function (V) {
  'use strict';
  const BL = (V.bolsas = {});
  const TETO = () => V.BOLSA_TETO || 99;
  const def = (id) => V.itemDef(id) || {};
  const tm = () => V.toqueMenus;

  // ---------- capacidade ----------
  BL.capDe = (id, apr) => { const b = V.BOLSAS[id]; return b ? Math.min(TETO(), b.base + b.por * Math.min(apr || 0, b.niveis.length)) : 0; };
  BL.garante = function (S) {
    if (!S || !S.hasBag || S.bolsa) return;
    const nv = Math.min(3, Math.floor((S.bolsaExtra || 0) / 2));       // "Bolsa Maior" comprada antes: +2 por nível
    S.bolsa = { id: 'bg_improvisada', apr: nv };
  };
  BL.cap = function (S) {
    if (!S || !S.hasBag) return V.BALANCE.player.slotsNoBag;
    BL.garante(S); return BL.capDe(S.bolsa.id, S.bolsa.apr);
  };
  BL.equipada = (S) => (S && S.hasBag ? (BL.garante(S), S.bolsa) : null);
  BL.ocupados = (G) => (V.equipamento ? V.equipamento.naBolsa(G.S).length : G.S.inv.length);

  // ---------- troca de bolsa ----------
  BL.equipa = function (G, uid) {
    const S = G.S, i = S.inv.findIndex((x) => x.uid === uid), it = S.inv[i];
    if (!it || !V.BOLSAS[it.id]) return 'Isso não é uma bolsa.';
    const nova = BL.capDe(it.id, it.apr), antes = S.hasBag ? BL.equipada(S) : null;
    const ocup = BL.ocupados(G) - (antes ? 0 : 1);              // sem bolsa antes, a nova sai da bolsa e não volta outra
    if (nova < ocup) return def(it.id).name + ' leva ' + nova + ' espaços. Libere ' + (ocup - nova) + ' antes de trocar.';
    if (antes) S.inv[i] = { id: antes.id, uid: it.uid, apr: antes.apr || 0 };   // a antiga fica no mesmo espaço
    else S.inv.splice(i, 1);
    S.bolsa = { id: it.id, apr: it.apr || 0 }; S.hasBag = true;
    if (V.audio) V.audio.play('pickup');
    G.toast('Bolsa: ' + def(it.id).name + ' (' + BL.cap(S) + ' espaços).');
    return null;
  };

  // ---------- organizar (ordem real da bolsa; nada some, nada duplica) ----------
  const ORDEM = { weapon: 0, equip: 1, bolsa: 2, consumivel: 3, food: 4, water: 5, material: 6, tool: 7, doc: 8, quest: 9, key: 10 };
  BL.organiza = function (G) {
    const S = G.S, grau = (id) => ((V.GRAUS || {})[def(id).grau] || { i: 0 }).i;
    const chave = (x) => [V.isWeapon(x.id) ? 0 : (ORDEM[def(x.id).type] != null ? ORDEM[def(x.id).type] : 11), -grau(x.id), def(x.id).name || x.id];
    const n0 = S.inv.length;
    S.inv.sort((a, b) => { const A = chave(a), B = chave(b); for (let k = 0; k < 3; k++) { if (A[k] < B[k]) return -1; if (A[k] > B[k]) return 1; } return 0; });
    if (S.inv.length !== n0) throw new Error('organizar mudou a bolsa');
  };

  // ---------- ícone ----------
  const imgs = {};
  const img = (src) => { let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.decoding = 'async'; i.src = src; } return i.complete && i.naturalWidth ? i : null; };
  BL.icone = (id) => (V.BOLSAS[id] ? img(V.BOLSAS[id].icone) : null);
  BL.desenhaIcone = function (ctx, id, x, y, s) {
    const i = BL.icone(id); if (!i) return false;
    const q = s * 1.15 / Math.max(i.naturalWidth, i.naturalHeight);
    ctx.drawImage(i, x - i.naturalWidth * q / 2, y - i.naturalHeight * q / 2, i.naturalWidth * q, i.naturalHeight * q); return true;
  };

  // ---------- HUD: bolsa em destaque + 12 espaços ----------
  const toque = () => !!(V.toque && V.toque.ativo);
  BL.hud = function (ctx, G, S) {
    if (!G || !S || G.scene !== 'play') return false;
    const W = V.W, H = V.H, cap = BL.cap(S), L = V.equipamento ? V.equipamento.naBolsa(S) : S.inv;
    const n = Math.min(12, Math.max(cap, 1));
    let sw = 46, gap = 4, cx = W / 2;
    const circ = () => sw + 12;
    if (toque() && V.toque.zonas) {        // no toque, cabe entre a alavanca e os botões (como antes)
      const Z = V.toque.zonas().filter((b) => b.y < H - 14 && b.y + b.h > H - 70);
      const esq = Z.filter((b) => b.x + b.w / 2 < W / 2).reduce((a, b) => Math.max(a, b.x + b.w), 0) + 6;
      const dir = Z.filter((b) => b.x + b.w / 2 >= W / 2).reduce((a, b) => Math.min(a, b.x), W) - 6;
      const larg = (s) => circ() + 8 + n * (s + gap);
      while (sw > 26 && larg(sw) > dir - esq) sw -= 2;
      cx = (esq + dir) / 2;
    }
    const tot = circ() + 8 + n * (sw + gap), x0 = cx - tot / 2, y = H - 16 - sw;
    // círculo da bolsa
    const r = circ() / 2, ccx = x0 + r, ccy = y + sw / 2 - 4;
    ctx.save();
    ctx.fillStyle = 'rgba(8,6,5,0.82)'; ctx.beginPath(); ctx.arc(ccx, ccy, r, 0, 7); ctx.fill();
    const cheia = L.length >= cap;
    ctx.strokeStyle = cheia ? '#e0905a' : '#c9a85a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ccx, ccy, r - 1, 0, 7); ctx.stroke();
    const b = BL.equipada(S);
    if (b) BL.desenhaIcone(ctx, b.id, ccx, ccy - 2, r * 1.35);
    else { ctx.fillStyle = '#7a6a4c'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('sem', ccx, ccy - 2); ctx.fillText('bolsa', ccx, ccy + 10); }
    // ocupados/total
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    const txt = L.length + '/' + cap; const tw = ctx.measureText(txt).width + 10;
    ctx.fillStyle = 'rgba(8,6,5,0.9)'; ctx.fillRect(ccx - tw / 2, ccy + r - 9, tw, 14);
    ctx.fillStyle = cheia ? '#ffb080' : '#efe2c0'; ctx.fillText(txt, ccx, ccy + r + 2);
    ctx.restore();
    const livre = !G.menu && !G.dialog;          // com menu aberto o HUD não recebe toque
    if (livre && tm()) tm().zona(ccx - r, ccy - r, r * 2, r * 2, () => { if (!G.menu && !G.dialog && V.ui.openInv) V.ui.openInv(); }, 'hud:bolsa');
    // os 12 espaços (os primeiros da bolsa)
    for (let i = 0; i < n; i++) {
      const x = x0 + circ() + 8 + i * (sw + gap), it = L[i];
      ctx.fillStyle = 'rgba(8,6,5,0.7)'; ctx.fillRect(x, y, sw, sw);
      const eq = it && S.equip === it.uid;
      ctx.strokeStyle = eq ? '#f0d9a0' : 'rgba(176,138,58,0.5)'; ctx.lineWidth = eq ? 3 : 1.5; ctx.strokeRect(x + 0.5, y + 0.5, sw - 1, sw - 1);
      if (it) {
        V.drawItem(ctx, it.id, x + sw / 2, y + sw / 2, Math.round(sw * 0.6));
        const d = def(it.id);
        if (it.dur != null && d.dur) { ctx.fillStyle = '#000'; ctx.fillRect(x + 4, y + sw - 7, sw - 8, 3); ctx.fillStyle = it.dur / d.dur < 0.25 ? '#c0281c' : '#c9a85a'; ctx.fillRect(x + 4, y + sw - 7, (sw - 8) * it.dur / d.dur, 3); }
        if ((it.n || 1) > 1) { ctx.fillStyle = '#efe4c8'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'right'; ctx.fillText('×' + it.n, x + sw - 3, y + 11); ctx.textAlign = 'left'; }
        if (V.isWeapon(it.id) && G.canEquip && !G.canEquip(it.id)) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, sw, sw); ctx.fillStyle = '#e0584a'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('Nv' + V.WEAPONS[it.id].minLevel, x + sw / 2, y + 14); ctx.textAlign = 'left'; }
      }
      if (livre && tm()) tm().zona(x, y, sw, sw, () => { if (!G.menu && !G.dialog && V.ui.openInv) { V.ui.openInv(); if (G.menu) G.menu.abreNo = i; } }, 'hud:esp:' + i);
    }
    // mais de 12: um aviso discreto de que há mais páginas na Bolsa
    if (cap > 12) { ctx.fillStyle = '#9a8a6c'; ctx.font = '10px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText('+' + (cap - 12), x0 + tot + 2, y + sw - 2); }
    return true;
  };

  // ---------- Costureira ----------
  BL.alvosCostura = function (G) {     // bolsas que podem ser escolhidas: a equipada e as que estão na bolsa
    const S = G.S, L = [];
    const e = BL.equipada(S); if (e) L.push({ onde: 'equipada', id: e.id, ref: e });
    for (const it of S.inv) if (V.BOLSAS[it.id]) L.push({ onde: 'bolsa', id: it.id, ref: it });
    return L;
  };
  BL.requisito = function (G, alvo) {
    const b = V.BOLSAS[alvo.id], nv = alvo.ref.apr || 0, S = G.S;
    if (!b) return { erro: 'Bolsa desconhecida.' };
    const capAgora = BL.capDe(alvo.id, nv);
    if (nv >= b.niveis.length || capAgora >= TETO()) return { max: true, capAgora, b, nv };
    const [mats, ouro] = b.niveis[nv], capDepois = BL.capDe(alvo.id, nv + 1);
    const falta = []; for (const k in mats) if ((S.mats[k] || 0) < mats[k]) falta.push(k);
    return { b, nv, mats, ouro, capAgora, capDepois, falta, semOuro: (S.gold || 0) < ouro };
  };
  // operação atômica: confere tudo de novo, só então desconta e aplica; qualquer falha não mexe em nada
  BL.aprimora = function (G, alvo) {
    const S = G.S, r = BL.requisito(G, alvo);
    if (r.erro) return r.erro;
    if (r.max) return 'Essa bolsa já está no limite (' + r.capAgora + ' espaços).';
    if (r.semOuro) return 'Falta ouro: ' + r.ouro + ' (você tem ' + (S.gold || 0) + ').';
    if (r.falta.length) return 'Falta material: ' + r.falta.map((k) => (V.MATS[k] ? V.MATS[k].name : k) + ' ' + (S.mats[k] || 0) + '/' + r.mats[k]).join(', ') + '.';
    const ainda = alvo.onde === 'equipada' ? S.bolsa === alvo.ref : S.inv.includes(alvo.ref);
    if (!ainda) return 'Essa bolsa não está mais com Zero.';
    if (r.capDepois > TETO()) return 'Nenhuma bolsa passa de ' + TETO() + ' espaços.';
    S.gold -= r.ouro; for (const k in r.mats) S.mats[k] -= r.mats[k];
    alvo.ref.apr = (alvo.ref.apr || 0) + 1;
    if (V.estado) V.estado.emite(G, 'costura', { id: alvo.id, nv: alvo.ref.apr });
    // presente da primeira costura (cinto da Costureira)
    if (V.estado && V.estado.marca(S, 'costureira_presente')) V.acao(G, { da: 'cinto_batedor' });
    // salva o progresso no último espaço usado (o mesmo que o jogador escolheu na fogueira)
    BL.salva(G);
    return null;
  };
  BL.salva = function (G) {
    const slot = G.S.teste ? G.lastSlotTeste : G.lastSlot;
    if (slot && G.saveSlot) { try { const t = G.toast; G.toast = () => {}; G.saveSlot(slot); G.toast = t; } catch (e) { /* sem armazenamento: fica na memória */ } }
  };

  // menu da Costureira: [Aprimorar bolsa, Comprar bolsa, Conversar, Sair]
  const U = () => V.ui;
  BL.abreCostureira = function (G) { G.menu = { type: 'costureira', idx: 0, msg: null }; if (V.audio) V.audio.play('ui'); };
  const OPC = ['Aprimorar bolsa', 'Comprar bolsa', 'Conversar', 'Sair'];
  function faz(G, m, i) {
    if (i === 0) { G.menu = { type: 'costureira_apr', idx: 0, conf: false, msg: null, t: 0 }; }
    else if (i === 1) { if (V.economia) V.economia.abreLoja(G, 'costureira'); }
    else if (i === 2) { G.menu = null; G.say(FALA_CONVERSA(G)); }
    else G.menu = null;
  }
  const FALA_CONVERSA = (G) => [
    { who: 'Lúcia', text: 'Bolsa não é luxo, menino. É o que separa quem volta de quem fica pelo caminho.' },
    { who: 'Lúcia', text: 'Traz couro, escama, seda de toca, o que os bichos deixarem. E ouro: linha boa custa caro.' },
    { who: 'Lúcia', text: 'Cada bolsa tem o seu limite. Nenhuma costura passa de noventa e nove bolsos; já tentei.' },
  ];
  function costureiraMenus() {
    const UI = U(); if (!UI || !UI.MENUS) return;
    UI.MENUS.costureira = {
      update(G, m, dt, k) {
        k.nav(m, OPC.length);
        if (k.back()) { V.input.consume('pause'); G.menu = null; return; }
        if (k.confirm()) { V.input.consume('interact'); V.input.consume('jump'); faz(G, m, m.idx); }
      },
      draw(ctx, G, m, k) {
        const W = V.W, H = V.H, x = W / 2 - 230, y = 120, w = 460, h = 300;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, x, y, w, h, 0.95);
        ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Lúcia, a Costureira', x + 24, y + 38);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText('Agulha, linha encerada e couro de todo tipo.', x + 24, y + 60);
        OPC.forEach((o, i) => {
          const ly = y + 86 + i * 44, sel = i === m.idx;
          ctx.fillStyle = sel ? 'rgba(176,138,58,0.28)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 20, ly, w - 40, 36);
          if (sel) { ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 20.5, ly + 0.5, w - 41, 35); }
          ctx.fillStyle = sel ? '#fff2cf' : '#d9c9a3'; ctx.font = k.font(17, sel ? 'bold' : ''); ctx.fillText(o, x + 36, ly + 24);
          if (tm()) tm().linha(m, 'idx', i, x + 20, ly, w - 40, 36, () => faz(G, m, i));
        });
        ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12);
        ctx.fillText(toque() ? 'Toque na opção para escolher, de novo para confirmar · ☰ sai' : '↑ ↓ escolher · E confirmar · Esc sair', x + 24, y + h - 14);
      },
    };
    UI.MENUS.costureira_apr = {
      update(G, m, dt, k) {
        m.t = (m.t || 0) + dt;
        const L = BL.alvosCostura(G);
        if (m.conf) {
          if (k.back()) { V.input.consume('pause'); m.conf = false; m.msg = 'Cancelado. Nada foi gasto.'; return; }
          if (k.confirm()) { V.input.consume('interact'); V.input.consume('jump'); confirma(G, m); }
          return;
        }
        if (L.length) k.nav(m, L.length);
        if (k.back()) { V.input.consume('pause'); BL.abreCostureira(G); return; }
        if (k.confirm() && L.length) { V.input.consume('interact'); V.input.consume('jump'); pede(G, m); }
      },
      draw(ctx, G, m, k) { desenhaApr(ctx, G, m, k); },
    };
  }
  function pede(G, m) {
    const L = BL.alvosCostura(G), alvo = L[m.idx]; if (!alvo) return;
    const r = BL.requisito(G, alvo);
    if (r.max) { m.msg = 'Essa bolsa já está no limite (' + r.capAgora + ' espaços).'; return; }
    if (r.semOuro || r.falta.length) { m.msg = BL.aprimora.motivo ? null : (r.semOuro ? 'Falta ouro.' : 'Falta material.'); m.msg = r.semOuro ? 'Falta ouro: ' + r.ouro + ' (você tem ' + (G.S.gold || 0) + ').' : 'Faltam materiais (em vermelho).'; return; }
    m.conf = true; m.msg = null;
  }
  function confirma(G, m) {
    if (m.trava && performance.now() < m.trava) return;        // toque duplo / clique repetido: uma cobrança só
    m.trava = performance.now() + 600;
    const L = BL.alvosCostura(G), alvo = L[m.idx]; m.conf = false;
    if (!alvo) { m.msg = 'Nenhuma bolsa escolhida.'; return; }
    const antes = BL.capDe(alvo.id, alvo.ref.apr), err = BL.aprimora(G, alvo);
    if (err) { m.msg = err; return; }
    m.msg = def(alvo.id).name + ': ' + antes + ' → ' + BL.capDe(alvo.id, alvo.ref.apr) + ' espaços. Costura feita.';
    m.brilho = 1.2; if (V.audio) V.audio.play('pickup');
  }
  function desenhaApr(ctx, G, m, k) {
    const W = V.W, H = V.H, S = G.S, L = BL.alvosCostura(G);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 20, 20, W - 40, H - 40, 0.96);
    ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Aprimorar bolsa', 50, 56);
    ctx.fillStyle = '#e0b84a'; ctx.font = k.font(14, 'bold'); ctx.textAlign = 'right'; ctx.fillText('OURO ' + (S.gold || 0), W - 50, 55); ctx.textAlign = 'left';
    if (!L.length) { ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(15); ctx.fillText('Zero não tem bolsa para costurar.', 50, 110); }
    if (m.idx >= L.length) m.idx = Math.max(0, L.length - 1);
    // lista das bolsas (esquerda)
    L.forEach((a, i) => {
      const ly = 80 + i * 52; if (ly > H - 120) return;
      const sel = i === m.idx, g = V.GRAUS[def(a.id).grau] || V.GRAUS.comum;
      ctx.fillStyle = sel ? 'rgba(176,138,58,0.26)' : 'rgba(0,0,0,0.28)'; ctx.fillRect(44, ly, 330, 46);
      ctx.strokeStyle = sel ? '#f0d9a0' : g.cor; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(44.5, ly + 0.5, 329, 45);
      BL.desenhaIcone(ctx, a.id, 70, ly + 23, 36);
      ctx.fillStyle = g.cor; ctx.font = k.font(14, 'bold'); ctx.fillText(def(a.id).name, 98, ly + 20, 260);
      ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText((a.onde === 'equipada' ? 'equipada' : 'na bolsa') + ' · ' + BL.capDe(a.id, a.ref.apr) + ' espaços · nível ' + (a.ref.apr || 0) + '/' + V.BOLSAS[a.id].niveis.length, 98, ly + 37);
      if (tm() && !m.conf) tm().linha(m, 'idx', i, 44, ly, 330, 46, () => pede(G, m));
    });
    // detalhe (direita)
    const a = L[m.idx]; const px = 400, py = 80, pw = W - 40 - 20 - px;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px, py, pw, 330);
    if (a) {
      const r = BL.requisito(G, a), g = V.GRAUS[def(a.id).grau] || V.GRAUS.comum;
      if (m.brilho > 0) { m.brilho -= 1 / 60; ctx.fillStyle = 'rgba(240,210,120,' + (0.25 * m.brilho).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(px + 70, py + 74, 60, 0, 7); ctx.fill(); }
      BL.desenhaIcone(ctx, a.id, px + 70, py + 74, 104);
      ctx.fillStyle = g.cor; ctx.font = k.font(18, 'bold'); ctx.fillText(def(a.id).name, px + 140, py + 34, pw - 150);
      ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText(g.nome + ' · nível ' + (a.ref.apr || 0) + ' de ' + V.BOLSAS[a.id].niveis.length, px + 140, py + 56);
      if (r.max) {
        ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(16, 'bold'); ctx.fillText(r.capAgora + ' espaços · no limite', px + 140, py + 90);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText('Esta bolsa não aceita mais costura.', px + 140, py + 114);
      } else {
        ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(17, 'bold'); ctx.fillText(r.capAgora + '  →  ' + r.capDepois + ' espaços', px + 140, py + 92);
        ctx.fillStyle = '#8ad08a'; ctx.font = k.font(13, 'bold'); ctx.fillText('+' + (r.capDepois - r.capAgora) + ' espaços', px + 140, py + 112);
        ctx.fillStyle = '#b08a3a'; ctx.font = k.font(12, 'bold'); ctx.fillText('SERÁ CONSUMIDO', px + 20, py + 156);
        let ly = py + 180;
        for (const mk in r.mats) {
          const tem = S.mats[mk] || 0, ok = tem >= r.mats[mk];
          ctx.fillStyle = ok ? '#d9c9a3' : '#ff8a7a'; ctx.font = k.font(14);
          ctx.fillText((V.MATS[mk] ? V.MATS[mk].name : mk) + '  ×' + r.mats[mk], px + 24, ly);
          ctx.textAlign = 'right'; ctx.fillText('você tem ' + tem, px + pw - 20, ly); ctx.textAlign = 'left'; ly += 24;
        }
        ctx.fillStyle = r.semOuro ? '#ff8a7a' : '#e0b84a'; ctx.font = k.font(14, 'bold'); ctx.fillText('Ouro  ' + r.ouro, px + 24, ly);
        ctx.textAlign = 'right'; ctx.fillText('você tem ' + (S.gold || 0), px + pw - 20, ly); ctx.textAlign = 'left';
        // fontes dos materiais (para o jogador saber onde caçar)
        const onde = Object.keys(r.mats).sort((x, y) => ((S.mats[x] || 0) >= r.mats[x]) - ((S.mats[y] || 0) >= r.mats[y])).map((mk) => BL.ondeMat(mk)).filter(Boolean);
        if (onde.length) { ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(11); ctx.fillText(('Onde achar: ' + onde.join(' · ')).slice(0, 110), px + 20, py + 318, pw - 40); }
      }
    }
    // confirmação
    if (m.conf && a) {
      const r = BL.requisito(G, a);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
      k.panel(ctx, W / 2 - 230, 170, 460, 200, 0.98);
      ctx.textAlign = 'center'; ctx.fillStyle = '#f0d9a0'; ctx.font = k.font(19, 'bold'); ctx.fillText('Costurar ' + def(a.id).name + '?', W / 2, 210, 420);
      ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(14);
      if (!r.max) {
        ctx.fillText(r.capAgora + ' → ' + r.capDepois + ' espaços', W / 2, 238);
        ctx.fillText('Gasta: ' + Object.keys(r.mats).map((mk) => (V.MATS[mk] ? V.MATS[mk].name : mk) + ' ×' + r.mats[mk]).join(', ') + ' e ' + r.ouro + ' de ouro', W / 2, 262, 420);
      }
      ctx.textAlign = 'left';
      if (tm()) {
        tm().botao(ctx, W / 2 - 200, 300, 180, 48, 'Confirmar', () => confirma(G, m));
        tm().botao(ctx, W / 2 + 20, 300, 180, 48, 'Cancelar', () => { m.conf = false; m.msg = 'Cancelado. Nada foi gasto.'; });
      }
      ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12); ctx.textAlign = 'center'; ctx.fillText(toque() ? '' : 'E confirmar · Esc cancelar', W / 2, 362); ctx.textAlign = 'left';
      return;
    }
    if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(14); ctx.fillText(m.msg, 50, H - 74, W - 100); }
    if (tm() && a) {
      const r = BL.requisito(G, a), pode = !r.max && !r.semOuro && !r.falta.length;
      tm().botao(ctx, px + pw - 190, 420, 180, 44, 'Aprimorar', () => pede(G, m), { desligado: !pode, motivo: r.max ? 'Essa bolsa já está no limite.' : r.semOuro ? 'Falta ouro.' : 'Faltam materiais.' });
      tm().botao(ctx, 44, 420, 140, 44, 'Voltar', () => BL.abreCostureira(G));
    }
    ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12);
    ctx.fillText(toque() ? 'Toque na bolsa para escolher, de novo (ou em Aprimorar) para costurar · ☰ volta' : '↑ ↓ escolher a bolsa · E aprimorar · Esc voltar', 50, H - 40);
  }
  // onde cada material cai (dados reais dos monstros)
  const ondeCache = {};
  BL.ondeMat = function (mk) {
    if (ondeCache[mk] !== undefined) return ondeCache[mk];
    let r = null;
    const nm = V.MATS[mk] ? V.MATS[mk].name : mk;
    const FG = { fragmento: 'qualquer monstro (às vezes) ou desmanchar peças no Ferreiro', liga: 'subchefes ou desmanchar peças raras', brasa: 'chefes', nucleo_fera: 'chefes' };
    if (FG[mk]) return (ondeCache[mk] = nm + ': ' + FG[mk]);
    for (const k in V.ENEMIES) { const d = V.ENEMIES[k]; if ((d.drops || []).some((x) => x.item === mk)) { r = (V.MATS[mk] ? V.MATS[mk].name : mk) + ': ' + d.name; break; } }
    return (ondeCache[mk] = r);
  };

  // ---------- origem dos cintos e das bolsas ----------
  BL.TROFEUS = {};   // monstro -> [itens] (na primeira vitória)
  function fontes() {
    const vende = (loja, id, estoque) => { const L = V.LOJAS && V.LOJAS[loja]; if (!L) return false; if (!L.vende.some((v) => v.id === id)) L.vende.push({ id, estoque: estoque || 1 }); if (Array.isArray(L.compra) && !L.compra.includes('equip')) L.compra.push('equip'); return true; };
    const drop = (mon, id, chance) => { const d = V.ENEMIES[mon]; if (!d) return false; d.drops = d.drops || []; if (!d.drops.some((x) => x.item === id)) d.drops.push({ item: id, chance }); return true; };
    const trofeu = (mon, id) => { if (!V.ENEMIES[mon]) return false; (BL.TROFEUS[mon] = BL.TROFEUS[mon] || []).includes(id) || BL.TROFEUS[mon].push(id); return true; };
    const missao = (mid, id) => { const d = V.MISSOES && V.MISSOES[mid]; if (!d) return false; const r = [].concat(d.recompensa || []); if (!r.some((a) => a && a.da === id)) r.push({ da: id }); d.recompensa = r; return true; };
    const bau = (sala, tx0, ids, nome) => {
      const R = V.ROOMS[sala]; if (!R || !R.grid) return false;
      const id = 'bau_eq_' + nome; if (R.entities.some((e) => e.id === id)) return true;
      const g = R.grid, livre = (tx) => !R.entities.some((e) => e.tx != null && Math.abs(e.tx - tx) < 3);
      for (let d = 0; d < R.w; d++) for (const tx of [tx0 + d, tx0 - d]) {
        if (tx < 3 || tx > R.w - 4 || !livre(tx)) continue;
        for (let ty = g.length - 2; ty > 3; ty--) {
          if (g[ty][tx] === 1 && g[ty][tx - 1] === 1 && g[ty][tx + 1] === 1 && g[ty - 1][tx] === 0 && g[ty - 2][tx] === 0 && g[ty - 1][tx - 1] === 0 && g[ty - 1][tx + 1] === 0) {
            R.entities.push({ type: 'bau2', id, tx, ty, flag: 'aberto_' + id, faz: ids.map((x) => ({ da: x })), linhas: ['Um baú esquecido. Dentro, embrulhado em pano velho, alguém guardou algo bom.'] });
            BL.baus.push({ sala, tx, ty, ids }); return true;
          }
        }
      }
      return false;
    };
    BL.baus = [];
    const falhas = [];
    for (const [, , id, , , , , o] of V.CINTOS_NOVOS) {
      const ok = o[0] === 'loja' ? vende(o[1], id, 1) : o[0] === 'drop' ? drop(o[1], id, o[2]) : o[0] === 'chefe' ? trofeu(o[1], id)
        : o[0] === 'missao' ? missao(o[1], id) : o[0] === 'bau' ? bau(o[1], o[2], [id], id) : o[0] === 'costureira';
      if (!ok) falhas.push(id + ' (' + o.join(' ') + ')');
    }
    // bolsas
    const B = [
      drop('soldado_fozag', 'bg_militar', 0.04), drop('lamina_fozag', 'bg_militar', 0.04),
      vende('costureira', 'bg_viajante', 2), vende('selaria', 'bg_viajante', 1),
      missao('N37', 'bg_mercenario'), vende('rw_botica', 'bg_alquimista', 1),
      bau('ruinas_d', 30, ['bg_explorador'], 'explorador'), trofeu('fera_marcada', 'bg_deserto'),
      missao('N95', 'bg_expedicao'), trofeu('re_a4_chefe', 'bg_couro_fera'),
      bau('vf_esgoto', 60, ['bg_encantada'], 'encantada'), trofeu('tc7_chefe', 'bg_umbral'),
    ];
    if (B.some((x) => !x)) falhas.push('bolsas: ' + B.map((x, i) => (x ? '' : i)).filter(String).join(','));
    BL.falhas = falhas;
    if (falhas.length) console.warn('origem não ligada:', falhas.join('; '));
  }

  // ---------- instalação ----------
  BL.instala = function () {
    if (BL._ok) return; BL._ok = true;
    const EC = V.economia, G = V.game;
    // loja da Costureira (o mesmo sistema de lojas)
    V.LOJAS.costureira = V.LOJAS.costureira || { nome: 'Costuras da Lúcia', vende: [], compra: [], repoeHoras: 72 };
    // a Selaria não vende mais a "Bolsa Maior": costura agora é com a Costureira
    if (V.LOJAS.selaria) V.LOJAS.selaria.vende = V.LOJAS.selaria.vende.filter((v) => v.id !== 'bolsa_maior');
    fontes();
    // capacidade
    EC.slots = (S) => BL.cap(S);
    // migração (save antigo) e jogo novo
    const mg = V.estado.migra; V.estado.migra = function (S) { const r = mg.apply(this, arguments); BL.garante(S); return r; };
    // troféus de chefe (primeira vitória)
    V.estado.on('matou', (G2, d) => {
      const L = BL.TROFEUS[d.kind]; if (!L || (d.e && d.e.emboscada)) return;
      for (const id of L) if (V.estado.marca(G2.S, 'trofeu_' + d.kind + '_' + id)) V.acao(G2, { da: id });
    });
    // ícone das bolsas em todo lugar (bolsa, loja, armazém, chão)
    const dr = V.drawItem; V.drawItem = function (ctx, id, x, y, s) { if (V.BOLSAS[id] && BL.desenhaIcone(ctx, id, x, y, s || 30)) return; return dr.apply(this, arguments); };
    // a Costureira (Aldeia)
    const R = V.ROOMS.aldeia;
    if (R && !R.entities.some((e) => e.id === 'costureira')) R.entities.push({ type: 'conversa', id: 'costureira', npc: 'costureira', talk: 'costureira', tx: 47, ty: 10 });
    V.NPCS.costureira = V.NPCS.costureira || { spr: 'mulher_jarra', filtro: 'hue-rotate(150deg) saturate(0.55) brightness(0.9)', name: 'Lúcia, a Costureira', h: 96 };
    V.TALK.costureira = function (G2) {
      if (V.estado.marca(G2.S, 'costureira_apresentou')) {
        G2.say([{ who: 'Lúcia', text: 'Você é o menino que anda com o Rayden. Essa bolsa sua está pedindo socorro.' },
          { who: 'Lúcia', text: 'Eu costuro bolsa. Aumento, reforço, troco alça. Traga material e ouro, e eu faço caber mais.' }], () => BL.abreCostureira(G2));
      } else BL.abreCostureira(G2);
    };
    // Marga, a caçadora: costura a Mochila-Aljava para quem traz couro e garras (encomenda de NPC)
    const tk = V.TALK.cacadora;
    V.TALK.cacadora = function (G2, e) {
      const S = G2.S, f = S.flags;
      if (f.marga_aljava || S.level < 8) return tk.apply(this, arguments);
      const precisa = { couro_duna: 5, garra: 6 }, falta = Object.keys(precisa).filter((k) => (S.mats[k] || 0) < precisa[k]);
      if (falta.length) {
        if (V.estado.marca(S, 'marga_aljava_pedido')) {
          G2.say([{ who: 'Marga', text: 'Você já caça direito. Merece uma bolsa de caçador, com lugar para faca e flecha.' },
            { who: 'Marga', text: 'Me traga cinco couros de duna e seis garras de criatura. Eu costuro o resto.' }]);
          return;
        }
        return tk.apply(this, arguments);
      }
      for (const k in precisa) S.mats[k] -= precisa[k];
      f.marga_aljava = true;
      G2.say([{ who: 'Marga', text: 'Couro bom. Garra boa. Fica aqui que eu costuro.' }, { who: 'Marga', text: 'Pronto. Cuida dela, que ela cuida de você.' }], () => V.acao(G2, { da: 'bg_cacador' }));
    };
    costureiraMenus();
    if (G && G.S) BL.garante(G.S);
  };
})(window.V);
