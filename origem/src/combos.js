(function (V) {
  'use strict';
  // Motor de combos de Zero (Equipe B, Operações 05 e 06 — 12/11/2026). Tabela em data/combos.js.
  //
  // Instalado por src/zero4.js (Z4.instala, que roda dentro de V.combate.instala): este G.attackDef fica
  // POR CIMA do de zero4/zero3/zero2 e POR BAIXO das regras de equipamento (ritmo da AGI, aprimoramento) e
  // das técnicas (src/equipamento.js, src/tecnicas.js), que continuam valendo sobre o golpe.
  //
  //  - reconhece a skin (V.zero10p.skin) e a categoria da arma empunhada; só oferece golpes que existem para
  //    a skin ativa e para a arma na mão (nada de animação de arma que Zero não está usando);
  //  - cada golpe: tira própria, antecipação, quadros de contato (janelas), recuperação, alcance medido na
  //    tira, caixa (união com a do golpe antigo), janela de entrada (o golpe inteiro + 0,5 s);
  //  - encadeamento: o aperto guardado durante o golpe sai no quadro 'encadeia' (já na recuperação, depois do
  //    último contato): nunca no meio da antecipação ou do impacto;
  //  - golpe final: dano maior, empurrão, tremor curto e brilho (o brilho respeita V.imagem.flashMul());
  //  - ritmo (decisão de 11/11): golpe rápido ≤ 0,45 s, etapa de combo ≤ 0,6 s, só pela velocidade;
  //  - interrompe ao levar dano (Player.take), morrer, sair do chão ou entrar em diálogo/cena (src/player.js).
  const A = V.art; if (!A) return;
  const C = (V.combos = {});
  const D = () => V.COMBOS_DATA || {};
  const LETRA = { punch: 'P', kick: 'K' };
  C.BAL = { janela: 0.5, tetoRapido: 0.45, tetoEtapa: 0.6, tetoFinal: 0.95, encadeia: 0.45, multFinalPush: 1.35, multKickArma: 0.8 };

  // ---------- folhas novas da criança (assets/zero6golpes) dentro das tiras do zero4 ----------
  A.loadZero6G = function () {
    const jobs = []; if (!V.ATLAS6G || !A.z4) return Promise.resolve();
    for (const k in V.ATLAS6G) {
      if (k === '_meta') continue;
      const e = V.ATLAS6G[k], i = new Image();
      jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = 'assets/zero6golpes/' + e.file;
      A.z4['g6_' + k] = { e, img: i };
    }
    const VT = D().virt || {};
    for (const k in VT) {
      const [pre, src, qs] = VT[k]; if (pre !== 'z4') continue;
      const Z = A.z4[src]; if (!Z) continue;
      A.z4[k] = { e: Object.assign({}, Z.e, { frames: qs.map((q) => Z.e.frames[q]).filter(Boolean), loop: k === 'c_guarda', de: src, quadros: qs }), img: Z.img };
    }
    return Promise.all(jobs);
  };
  const loadAnt = A.load;
  A.load = function () { return Promise.all([loadAnt.apply(A, arguments), A.loadZero6G()]).then(() => { A.ready = true; }); };

  // ---------- skin, família e árvore ----------
  C.skin = (G) => (V.zero10p ? V.zero10p.skin(G) : G && G.S && G.S.flags.idade10 ? 'crianca_mascara' : 'crianca');
  C.grupo = (G) => (C.skin(G) === 'dez' ? 'dez' : 'crianca');
  C.cat = (G) => (V.combate ? V.combate.cat(G) : 'desarmado');
  C.familia = function (G) {
    const cat = C.cat(G); if (cat === 'desarmado' || cat === 'arco') return cat;
    // criança: as armas da história (Katana Rubi, adaga de garra...) continuam com as animações delas (zero2:
    // a lâmina certa, ex. a rubra); aos 10 só existe a folha oficial, por categoria
    const d = V.combate && V.combate.armaDef(G); if (d && !d.catalogo && C.grupo(G) !== 'dez') return null;
    const f = (D().familia || {})[C.grupo(G)] || {};
    return f[cat] || null;            // criança com arma da história: o combate de antes (zero2)
  };
  C.duasMaos = function (G) { const d = V.combate && V.combate.armaDef(G); return !!d && (d.maos === 2 || ['arco', 'espada2m', 'lanca'].includes(d.cat)); };
  // chutes no meio do combo com arma: só arma de uma mão e leve para a categoria (pernas livres, arma curta)
  C.leve = function (G, W) { return !!(W && W.leve && W.leve.includes(C.cat(G)) && !C.duasMaos(G)); };
  C.mapa = function (G) {
    const fam = C.familia(G), g = C.grupo(G), corpo = (D().corpo || {})[g] || {};
    if (!fam || fam === 'arco') return null;
    const res = (v) => (v && v[0] === '@' ? corpo[v.slice(1)] : v);
    const m = {};
    if (fam === 'desarmado') { const t = D().corpoArvore || {}; for (const k in t) m[k] = corpo[t[k]]; return C.trocas(G, fam, m); }
    const W = ((D().armas || {})[g] || {})[fam]; if (!W) return null;
    for (const k in W.arvore) m[k] = res(W.arvore[k]);
    if (W.hibrido && C.leve(G, W)) for (const k in W.hibrido) m[k] = res(W.hibrido[k]);
    return C.trocas(G, fam, m);
  };
  // Loja de Habilidades (data/loja_habilidades.js): uma habilidade comprada e equipada substitui o golpe de uma
  // sequência ("família:sequência" → id do golpe novo). Só vale se o golpe existir e tiver folha carregável.
  C.trocas = function (G, fam, m) {
    const t = G && G.S && G.S.combosTrocados; if (!t) return m;
    for (const k in t) { const [f, seq] = k.split(':'); const gg = (D().golpes || {})[t[k]]; if (f === fam && seq && gg && (gg.anim.indexOf('z10:') === 0) === (C.grupo(G) === 'dez')) m[seq] = t[k]; }
    return m;
  };
  C.temGolpe = (id) => { const g = (D().golpes || {})[id]; return !!(g && A.zxFrames && A.zxFrames(g.anim) > 0); };

  // próximo golpe da corrente: comandos desde o primeiro golpe (P.seq) enquanto a janela estiver aberta
  C.proximo = function (G, P, kind) {
    const m = C.mapa(G), c = LETRA[kind]; if (!m || !c) return null;
    const antes = P && P.comboT > 0 && Array.isArray(P.seq) && P.seq.length && (P.seq[0] === 'P' || P.seq[0] === 'K') ? P.seq : [];
    let seq = antes.concat([c]);
    if (!m[seq.join('')]) seq = [c];
    const id = m[seq.join('')];
    return id && C.temGolpe(id) ? { id, seq } : null;
  };

  // alcance a partir da tira: ponta mais longe à frente nos quadros de contato (px do jogo)
  function alcance(meta, janelas, k) {
    let ext = 0; for (const w of janelas) for (let i = w[0]; i <= w[1]; i++) { const f = meta.frames[i]; if (f) ext = Math.max(ext, f.w - f.ax); }
    return Math.max(30, ext * k - 15);
  }
  C.def = function (G, id, base, seq) {
    const g = (D().golpes || {})[id]; if (!g) return null;
    const meta = A.zxMeta(g.anim); if (!meta) return null;
    const CZ = V.combate, d = CZ ? CZ.armaDef(G) : null, w = G.weapon && G.weapon();
    const corpo = !!g.acao, P = G.player, k = P ? P.drawScale(G) : 0.744;
    const fam = C.familia(G), W = ((D().armas || {})[C.grupo(G)] || {})[fam];
    let vel = 1;
    if (!corpo) { vel = d && d.fps ? V.clamp(d.fps / 20, 0.75, 1.3) : 1; vel *= (W && W.vel) || 1; }
    const n = meta.frames.length;
    let fps = (meta.fps || 20) * vel;
    const teto = g.teto ? g.teto : g.final || g.area ? C.BAL.tetoFinal : (seq && seq.length > 1 ? C.BAL.tetoEtapa : C.BAL.tetoRapido);
    if (n / fps > teto) fps = n / teto;
    // dano: corpo = golpe base da mesma ação (ou 80% da arma, no chute com arma na mão); arma = dano da arma
    const kb = V.Player.ATTACKS[g.acao || 'punch'];
    let dmg0 = corpo ? (d ? Math.max(kb.dmg, Math.round(d.dmg * C.BAL.multKickArma)) : (base && base.dmg) || kb.dmg) : (d ? d.dmg : (base && base.dmg) || 10);
    const out = {
      anim: g.anim, fps, n, combo: id, nome: g.nome, seq: (seq || []).slice(), janelaLonga: true, janela: C.BAL.janela,
      dmg: Math.round(dmg0 * (g.mult || 1)), push: (corpo ? kb.push : (d && d.push) || (base && base.push) || 160) * (g.final ? C.BAL.multFinalPush : 1),
      stun: corpo ? kb.stun : (d && d.stun) || (base && base.stun) || 0.25, weapon: !corpo && d && w ? w.uid : undefined, cat: CZ ? CZ.cat(G) : 'desarmado',
      hh: g.hh || 40, oy: g.oy || 0, area: !!g.area, invulnQ: g.invuln || null, final: !!g.final, corpo, z4: g.anim.indexOf('z4:') === 0,
    };
    // caixa nunca menor que a do golpe antigo da mesma ação (decisão de 11/11: o lobo do C01, criaturas baixas)
    const bb = corpo ? kb : base;
    if (bb && bb.hh) { const t = Math.min(out.oy, bb.oy || 0), b = Math.max(out.oy + out.hh, (bb.oy || 0) + bb.hh); out.oy = t; out.hh = b - t; }
    out.janelas = g.janelas; out.from = g.janelas[0][0]; out.to = g.janelas[g.janelas.length - 1][1];
    const ext = alcance(meta, g.janelas, k);
    out.reach = g.area ? Math.max(70, ext * 0.8) : Math.max(ext, corpo ? kb.reach : d ? d.reach * 0.6 : (base && base.reach) || 0);
    // encadeia: depois do último contato, com parte da recuperação mostrada (nunca no meio do impacto)
    const fim = out.to + 1;
    out.encadeia = Math.min(n, fim + Math.ceil(Math.max(0, n - fim) * C.BAL.encadeia));
    return out;
  };

  // ---------- instalação ----------
  C.instala = function () {
    const G = V.game; if (!G || C._ok) return; C._ok = true;
    const orig = G.attackDef;
    G.attackDef = function (kind, P) {
      const out = orig.call(G, kind, P);
      if (!P) return out;
      const dez = C.grupo(G) === 'dez';
      if (kind === 'air') return dez ? null : out;          // aos 10 não há golpe aéreo oficial: o aperto sai ao pousar
      const fam = C.familia(G);
      if (fam === 'arco') {                                     // arco: lógica do tiro em src/arco.js (Equipe C)
        // aos 10 a folha oficial solta a flecha em outro quadro (medido: o projétil desenhado aparece no 6 e no 13)
        const T10 = (D().arco10 || {})[out && out.tiro];
        if (dez && T10 && out && !out.bloqueado) { out.disparo = T10.disparo; out.boca = T10.boca.slice(); }
        return out;
      }
      if (!fam && !dez) return out;                              // criança com arma da história: o de antes
      const r = C.proximo(G, P, kind);
      if (!r) return dez ? { bloqueado: true, motivo: 'sem_golpe' } : out;   // ex.: chute com lança aos 10 (as duas mãos na arma)
      const d = C.def(G, r.id, out, r.seq); if (!d) return out;
      if (out && out.kind) d.kind = out.kind;
      if (kind === 'kick' && out && out.dmg > 9 && d.corpo) d.dmg = Math.max(d.dmg, out.dmg);   // técnicas que reforçam o chute
      return d;
    };
    // golpe final: tremor curto, empurrão (def.push) e brilho no ponto do contato; uma vez por golpe
    if (V.estado) V.estado.on('acertou', (G2, ev) => {
      const P = G2.player, a = P && P.atk; if (!a || !a.def || !a.def.final || (ev && (ev.especial || ev.flecha))) return;
      if (a.fxFinal) return; a.fxFinal = true;
      const fm = V.imagem && V.imagem.flashMul ? V.imagem.flashMul() : 1;
      G2.shake(fm < 1 ? 0.14 : 0.28); V.fx.hitStop = Math.max(V.fx.hitStop || 0, 0.07);
      const e = ev && ev.e; C.brilho = { x: e && e.cx ? e.cx() : P.x + P.w / 2 + P.face * 40, y: e ? e.y + e.h * 0.45 : P.y + 40, t: 0, dur: 0.22, a: fm };
      C.finais = (C.finais || 0) + 1;
      if (V.estado) V.estado.emite(G2, 'combo_final', { combo: a.def.combo, seq: (a.def.seq || []).join('') });
    });
  };

  C.update = function (dt) { if (C.brilho) { C.brilho.t += dt; if (C.brilho.t >= C.brilho.dur) C.brilho = null; } };
  C.desenha = function (ctx, cam) {
    const b = C.brilho; if (!b) return;
    const q = 1 - b.t / b.dur, al = q * b.a; if (al <= 0.01) return;
    const x = b.x - cam.x, y = b.y - cam.y, r = 10 + (1 - q) * 30;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,244,214,' + (0.85 * al).toFixed(3) + ')'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.3; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.35, y + Math.sin(an) * r * 0.35); ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,250,235,' + (0.5 * al).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // arma curta na mão durante os chutes do combo híbrido (a folha de chute não tem arma): na guarda, à frente do peito
  const LEN = { adaga: 34, katar: 30, katana_curta: 52, espada_curta: 50, katana: 60, espada: 60, machado: 50, hist_dagger: 34 };
  C.armaNoCorpo = function (ctx, G, P, frame) {
    const a = P.atk; if (!a || !a.def || !a.def.corpo || !V.combate) return;
    const as = V.combate.asset(G); if (!as || !A.desenhaArmaNaMao) return;
    const f = A.zxFrame(P.anim, frame); if (!f || f.nx == null) return;
    A.desenhaArmaNaMao(ctx, as, f.nx + 7, f.ny + 18, -1.15, LEN[C.cat(G)] || 40);
  };

  // ---------- lista para a tela de controles e a ficha ----------
  const seta = (s) => s.split('').map((c) => (c === 'P' ? 'Soco' : c === 'K' ? 'Chute' : c)).join(' → ');
  C.lista = function (G) {
    const g = C.grupo(G), fam = C.familia(G), out = [];
    if (fam === 'arco') return [{ seq: 'Soco', nome: 'Tiro Rápido', golpes: ['Tiro Rápido'] }, { seq: 'Chute', nome: 'Tiro Ajoelhado', golpes: ['Tiro Ajoelhado'] }];
    const m = C.mapa(G);
    if (!m) return [{ seq: 'Soco → Soco → Soco', nome: 'Combo clássico da arma', golpes: [] }];
    const nomes = (s) => { const r = []; for (let i = 1; i <= s.length; i++) { const id = m[s.slice(0, i)]; const gg = id && D().golpes[id]; if (!gg) return null; r.push(gg.nome); } return r; };
    if (fam === 'desarmado') {
      for (const c of D().corpoCombos || []) { const gs = nomes(c.seq); if (gs) out.push({ seq: seta(c.seq), nome: c.nome, golpes: gs, final: true }); }
      return out;
    }
    const W = D().armas[g][fam];
    for (const c of W.combos) {
      if (c[2] && !C.leve(G, W)) continue;
      if (/^[PK]+$/.test(c[0])) { const gs = nomes(c[0]); if (gs) out.push({ seq: seta(c[0]), nome: c[1], golpes: gs, hibrido: !!c[2] }); }
      else out.push({ seq: c[0], nome: c[1], golpes: [c[1]] });
    }
    return out;
  };
  // quantos combos por categoria (relatório e testes): { grupo: { categoria: n } }
  C.contagem = function () {
    const r = {};
    for (const g of ['crianca', 'dez']) {
      r[g] = { desarmado: (D().corpoCombos || []).length };
      const W = (D().armas || {})[g] || {};
      for (const fam in W) r[g][fam] = W[fam].combos.length;
    }
    return r;
  };
})((window.V = window.V || {}));
