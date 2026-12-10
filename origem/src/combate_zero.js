(function (V) {
  'use strict';
  // Combate do Zero com os sprites novos (SUPERPROMPT 06): categoria da arma, combos por categoria,
  // arma visual = arma equipada, som no quadro do golpe, barra especial, Frenesi Absoluto e Mimetismo.
  //
  // Categorias (data/armas_catalogo.js -> V.WEAPONS[id].cat): adaga, katar, machado, lanca, katana,
  // katana_curta, espada, espada_curta; sem arma = desarmado. As armas da história (Katana Rubi,
  // katares de Rayden, adaga de garra...) continuam com as animações de antes (assets/zero2), que já
  // mostram a lâmina certa; as do catálogo usam as tiras novas (assets/zero3, src/zero3.js) com a arma
  // equipada desenhada na mão.
  //
  // Barra especial (S.especial, 0–100), compartilhada:
  //   enche ao acertar (uma vez por alvo por golpe; um pouco mais ao variar a arma) e ao levar dano em
  //   combate. Frenesi Absoluto (tecla O): exige 100 e gasta tudo na ativação, acerte ou erre.
  //   Mimetismo (tecla Y): copia na janela do especial de um adversário (V.especiais.janelaAberta) a
  //   única habilidade guardada; usar exige 50 no início e gasta aos poucos enquanto ela dura.
  const CZ = (V.combate = {});
  const A = () => V.art;
  const BAL = (CZ.BAL = {
    ganhoAcerto: 5, ganhoVariedade: 2, ganhoDano: 0.35, ganhoDanoMax: 12,
    frenesi: { explosao: 0.42, investidaVel: 860, investidaMax: 300, multInvestida: 2.0, multGolpe: 3.0, recupera: 0.3, alcanceMira: 420 },
    mimetismo: { minimo: 50, alcance: 560 },
  });

  // ---------- categorias e animações ----------
  const COMBO3 = {
    adaga: ['d_atk1', 'd_atk2', 'd_rise'],
    katar: ['t_atk1', 't_atk2', 't_atk3', 't_cross'],
    machado: ['a_atk1', 'a_atk2', 'a_heavy'],
    lanca: ['l_atk1'],
    katana: ['k_combo', 'k_spin', 'k_over'], katana_curta: ['k_combo', 'k_spin', 'k_over'],
    espada: ['k_combo', 'k_over', 'k_heavy'], espada_curta: ['k_combo', 'k_over', 'k_heavy'],
    soco: ['punch1', 'punch2', 'punch3', 'punch4'],
    chute: ['kick1', 'kick2', 'kick_high', 'kick_spin'],
  };
  const IDLE3 = { adaga: 'd_idle', katar: 't_idle', machado: 'a_idle', lanca: 'l_idle', katana: 'k_idle', katana_curta: 'k_idle', espada: 'k_idle', espada_curta: 'k_idle', desarmado: 'guard' };
  const AR3 = { adaga: 'd_air' };
  // golpe final do Frenesi Absoluto por categoria (tiras novas; as armas da história usam as antigas)
  const FINAL3 = { adaga: 'd_spin', katar: 't_special', machado: 'a_heavy', lanca: 'l_atk1', katana: 'k_iai', katana_curta: 'k_iai', espada: 'k_heavy', espada_curta: 'k_heavy', desarmado: 'kick_spin' };
  const FINAL2 = { sword: 's_combo', dagger: 'k_atk2', improvised: 'c_atk2' };
  // som do golpe por categoria (src/sons_arq.js: V.SONS.eventos.swing.por_arma)
  const SOM = { adaga: 'dagger', katar: 'katar', machado: 'sword', lanca: 'nenhuma', katana: 'sword', katana_curta: 'sword', espada: 'sword', espada_curta: 'sword', espada2m: 'sword', arco: 'nenhuma', desarmado: 'nenhuma' };
  CZ.COMBO3 = COMBO3; CZ.FINAL3 = FINAL3;

  CZ.armaDef = (G) => { const w = G.weapon && G.weapon(); return w && G.canEquip(w.id) ? V.WEAPONS[w.id] : null; };
  CZ.cat = function (G) { const d = CZ.armaDef(G); if (!d) return 'desarmado'; return d.cat || 'hist_' + d.kind; };
  CZ.asset = (G) => { const d = CZ.armaDef(G); return (d && d.asset) || null; };
  const tem = (n) => A() && A().z3Frames && A().z3Frames(n) > 0;
  // usa as tiras novas nesta categoria? (desarmado: só antes dos 10 anos, depois vale a máscara do zero2)
  CZ.usa3 = function (G, cat) {
    cat = cat || CZ.cat(G);
    if (cat === 'desarmado') return !(V.zero4 && V.zero4.dez && V.zero4.dez(G)) && tem('punch1');   // criança (Aprendiz/Gatuno)
    const d = CZ.armaDef(G); if (!d || !d.catalogo) return false;          // armas da história: animações de antes
    return !!COMBO3[cat] && tem(COMBO3[cat][0]);
  };
  const is3 = (a) => typeof a === 'string' && a.indexOf('z3:') === 0;
  CZ.is3 = is3;
  CZ.nome3 = (a) => a.slice(3);

  // definição de golpe a partir da tira nova (quadros de contato, alcance e altura medidos na folha)
  CZ.def3 = function (G, nome, base) {
    const m = A().z3Meta(nome); if (!m) return null;
    const d = CZ.armaDef(G), w = G.weapon && G.weapon();
    const vel = d && d.fps ? V.clamp(d.fps / 22, 0.8, 1.3) : 1;
    const hit = m.hit || [2, 3];
    return {
      anim: 'z3:' + nome, fps: (m.fps || 14) * vel, from: hit[0], to: hit[1], n: m.frames.length,
      dmg: d ? d.dmg : base.dmg, reach: Math.max(m.reach || 40, d ? d.reach * 0.75 : base.reach), hh: Math.max(m.hh || 40, 30), oy: m.oy || 0,
      push: d ? d.push || 160 : base.push, stun: d ? d.stun || 0.25 : base.stun, weapon: d && w ? w.uid : undefined, cat: CZ.cat(G),
    };
  };

  // ---------- golpes comuns: combos por categoria ----------
  CZ.instala = function () {
    const G = V.game; if (!G || CZ._ok) return; CZ._ok = true;
    const orig = G.attackDef;
    G.attackDef = function (kind, P) {
      const out = orig.call(G, kind, P);
      if (!P || !A().z3Meta) return out;
      const cat = CZ.cat(G); if (!CZ.usa3(G, cat)) return out;
      const n = P.comboT > 0 ? (P.combo || 0) + 1 : 0;
      let lista = null;
      if (kind === 'air') { if (AR3[cat] && tem(AR3[cat])) lista = [AR3[cat]]; else return out; }
      else if (cat === 'desarmado') lista = kind === 'kick' ? COMBO3.chute : COMBO3.soco;
      else if (kind === 'punch') lista = COMBO3[cat];
      else return out;                                   // chute com arma na mão: o chute de sempre
      const i = n % lista.length, d3 = CZ.def3(G, lista[i], out); if (!d3) return out;
      if (i === lista.length - 1 && lista.length > 1) { d3.dmg = Math.round(d3.dmg * 1.15); d3.push *= 1.2; }
      if (kind === 'air') d3.air = true;
      if (out.kind) d3.kind = out.kind;
      // o que outros sistemas somaram ao golpe (técnica copiada da Rasteira etc.) continua valendo
      if (kind === 'kick' && out.dmg > 9) d3.dmg = Math.max(d3.dmg, out.dmg);
      return d3;
    };
    // barra especial: acerto (uma vez por alvo e por golpe: o Set de alvos do golpe já garante)
    if (V.estado) V.estado.on('acertou', (G2, d) => {
      if (CZ.ativo(G2) || (d && d.especial)) return;
      // golpes de várias batidas (src/zero4.js: janelas) acertam o mesmo alvo mais de uma vez: a barra conta uma
      const a = !(d && d.flecha) && G2.player && G2.player.atk;
      if (a && d && d.e) { a.cargaBarra = a.cargaBarra || new Set(); if (a.cargaBarra.has(d.e)) return; a.cargaBarra.add(d.e); }
      const cat = CZ.cat(G2); let g = BAL.ganhoAcerto;
      if (CZ.ultimaCat && CZ.ultimaCat !== cat) g += BAL.ganhoVariedade;
      CZ.ultimaCat = cat; CZ.carrega(G2, g);
    });
    // e dano levado em combate (golpe com origem; fome, sede e veneno não contam)
    const take = V.Player.prototype.take;
    V.Player.prototype.take = function (G2, dmg, fromX, opts) {
      const S = G2.S, hp0 = S.hp, r = take.call(this, G2, dmg, fromX, opts);
      if (fromX != null && S.hp < hp0 && !this.dead) CZ.carrega(G2, Math.min(BAL.ganhoDanoMax, (hp0 - S.hp) * BAL.ganhoDano));
      return r;
    };
    // som no quadro do contato (não no aperto do botão)
    const SONS = V.SONS && V.SONS.eventos && V.SONS.eventos.swing && V.SONS.eventos.swing.por_arma;
    if (SONS) { if (!SONS.axe) SONS.axe = SONS.sword; if (!SONS.spear) SONS.spear = SONS.nenhuma; }
    // Zero 6–8 anos (src/zero4.js: Idle/Walk/Run, combos dos nomes das pastas, carga da lança) e arco
    // (src/arco.js): instalados aqui, por cima deste combate e por baixo do ritmo da AGI (src/equipamento.js)
    if (V.zero4 && V.zero4.instala) V.zero4.instala();
    if (V.arco && V.arco.instala) V.arco.instala();
  };
  CZ.somDoGolpe = function (G, P) {
    const a = P.atk; if (!a || a.somFeito || !a.def || a.def.especial) return;
    if (a.t * a.def.fps < Math.max(0, (a.def.from || 1) - 0.5)) return;
    a.somFeito = true;
    const k = a.kind === 'kick' && !a.def.weapon ? 'kick' : a.kind === 'punch' && !a.def.weapon ? 'punch' : 'swing';
    V.audio.play(k, { arma: SOM[a.def.cat] || (CZ.armaDef(G) || {}).kind || 'nenhuma' });
  };

  CZ.carrega = function (G, v) {
    const S = G.S; if (v <= 0 || !S) return;
    const antes = S.especial || 0; S.especial = Math.min(100, antes + v);
    if (antes < 100 && S.especial >= 100) { G.toast('FRENESI ABSOLUTO pronto [O]'); V.audio.play('frenesi'); CZ.pulso = 1; }
  };

  // ---------- Frenesi Absoluto ----------
  CZ.ativo = (G) => !!(G && G.player && G.player.atk && G.player.atk.def && G.player.atk.def.especial === FRENESI);
  CZ.podeAtivar = function (G) {
    const P = G.player, S = G.S;
    if (!P || P.dead || P.hurtT > 0 || G.frozen() || CZ.ativo(G) || CZ.mim) return 'agora não';
    if ((S.especial || 0) < 100) return 'barra incompleta';
    if (G.room && G.room.selo) return 'O Selo da Ordem apaga o Frenesi.';
    return null;
  };
  CZ.ativa = function (G) {
    const nao = CZ.podeAtivar(G); if (nao) { if (nao !== 'agora não' && nao !== 'barra incompleta') G.toast(nao); return false; }
    const P = G.player, S = G.S;
    S.especial = 0;                                       // gasta tudo na ativação, acerte ou erre
    // vira para o adversário mais perto à frente ou atrás, até o alcance da mira (não persegue depois)
    const px = P.x + P.w / 2, alvos = G.ents.filter((e) => e.type === 'enemy' && !e.dead && e.state !== 'dormant' && Math.abs(e.cx() - px) < BAL.frenesi.alcanceMira && Math.abs(e.feetY() - (P.y + P.h)) < 140);
    alvos.sort((a, b) => Math.abs(a.cx() - px) - Math.abs(b.cx() - px));
    if (alvos[0]) P.face = alvos[0].cx() > px ? 1 : -1;
    const cat = CZ.cat(G), usa3 = CZ.usa3(G, cat) || (cat === 'desarmado' && tem('kick_spin'));
    let fim = usa3 && FINAL3[cat] && tem(FINAL3[cat]) ? 'z3:' + FINAL3[cat] : (FINAL2[(CZ.armaDef(G) || {}).kind] || 'kick_alto');
    let anim = usa3 ? 'z3:' + (IDLE3[cat] || 'guard') : 'guarda', fps = 10;
    const z4 = V.zero4 && V.zero4.frenesi(G);         // 6–8 anos: ignição da folha FRENESI e golpe final da folha nova
    if (z4) { if (z4.ini) { anim = z4.ini; fps = 6 / BAL.frenesi.explosao; } if (z4.fim) fim = z4.fim; }
    P.atk = { kind: 'especial', t: 0, ft: 0, fase: 'explosao', hit: new Set(), def: { especial: FRENESI, anim, fps, from: 99, to: -1, dmg: 0, reach: 0, hh: 0, oy: 0, fim, cat }, x0: P.x, acertos: 0 };
    P.invuln = Math.max(P.invuln, BAL.frenesi.explosao + 0.05);
    CZ.efeito = { t: 0, x: px, y: P.y + P.h };
    if (V.audio.som) V.audio.som('sfx/especial_5', 1);
    G.shake(0.5); V.fx.hitStop = Math.max(V.fx.hitStop || 0, 0.06);
    if (V.estado) V.estado.emite(G, 'frenesi_absoluto', { cat });
    return true;
  };
  // passo do especial (chamado pelo Player.update no lugar da lógica de golpe comum)
  const FRENESI = {
    passo(dt, G, P, a) {
      const F = BAL.frenesi, d = a.def;
      a.ft += dt; a.t = a.ft;
      if (a.fase === 'explosao') {
        P.vx = 0;
        if (a.ft >= F.explosao) { a.fase = 'investida'; a.ft = 0; a.t = 0; a.hit = new Set(); d.anim = d.fim; d.fps = 3; V.audio.play('swing', { arma: SOM[d.cat] || 'nenhuma' }); }
        return;
      }
      if (a.fase === 'investida') {
        // deslocamento real: avança até o máximo ou até tocar alguém; quem saiu da linha não é atingido
        P.vx = P.face * F.investidaVel; P.vy = Math.min(P.vy, 60);
        const andou = Math.abs(P.x - a.x0);
        d.dmg = Math.round(base(G) * F.multInvestida); d.reach = 34; d.hh = 80; d.oy = 4;
        if (a.hit.size > 0 || andou >= F.investidaMax || P.hitWall || a.ft > 0.6) {
          a.fase = 'golpe'; a.ft = 0; a.t = 0; a.acertos += a.hit.size; a.hit = new Set(); P.vx *= 0.25;
          const meta = d.fim.indexOf('z10:') === 0 ? V.zero10p.metaGolpe(G, d.fim.slice(4)) : d.fim.indexOf('z4:') === 0 ? V.zero4.metaGolpe(G, d.fim.slice(3)) : is3(d.fim) ? A().z3Meta(d.fim.slice(3)) : V.ATLAS2 && V.ATLAS2[d.fim];
          d.anim = d.fim; d.fps = (meta && meta.fps) || 14; d.n = meta ? (meta.frames ? meta.frames.length : 8) : 8;
          const h = (meta && meta.hit) || [3, 5]; d.from = h[0]; d.to = h[1];
          d.reach = Math.max((meta && meta.reach) || 60, 70); d.hh = Math.max((meta && meta.hh) || 50, 60); d.oy = (meta && meta.oy) || 0;
          d.dmg = Math.round(base(G) * F.multGolpe);
        }
        return;
      }
      if (a.fase === 'golpe') {
        P.vx *= Math.pow(0.002, dt);
        if (!a.somGolpe && a.ft * d.fps >= d.from - 0.5) { a.somGolpe = true; V.audio.play('swing', { arma: SOM[d.cat] || 'nenhuma' }); }
        if (a.ft * d.fps >= d.n) { a.fase = 'recupera'; a.ft = 0; d.from = 99; d.to = -1; a.acertos += a.hit.size; }
        return;
      }
      if (a.fase === 'recupera') {
        P.vx *= Math.pow(0.002, dt);
        if (a.ft >= F.recupera) { P.atk = null; P.comboT = 0; CZ.efeito = null; if (V.estado) V.estado.emite(G, 'frenesi_fim', { acertos: a.acertos }); }
      }
    },
    // área de dano: só na investida (corpo à frente) e nos quadros de contato do golpe final
    hitbox(P, a) {
      const d = a.def;
      if (a.fase === 'investida') { const x = P.face > 0 ? P.x + P.w - 6 : P.x - d.reach + 6; return { x, y: P.y + P.h - d.oy - d.hh, w: d.reach, h: d.hh, def: d, atk: a }; }
      if (a.fase === 'golpe') {
        const f = Math.floor(a.ft * d.fps); if (f < d.from || f > d.to) return null;
        const x = P.face > 0 ? P.x + P.w : P.x - d.reach; return { x, y: P.y + P.h - d.oy - d.hh, w: d.reach, h: d.hh, def: d, atk: a };
      }
      return null;
    },
  };
  CZ.FRENESI = FRENESI;
  function base(G) { const d = CZ.armaDef(G); return d ? d.dmg : 10; }

  // ---------- Mimetismo ----------
  CZ.mim = null;
  CZ.copia = function (G) {
    const E = V.especiais, P = G.player; if (!E || !E.janelaAberta || P.dead) return false;
    const inst = E.janelaAberta(G); if (!inst || inst.copiadoPorZero) return false;
    const ator = inst.ator, px = P.x + P.w / 2, ax = ator && ator.cx ? ator.cx() : px;
    if (Math.abs(ax - px) > BAL.mimetismo.alcance) return false;
    if ((ax > px) !== (P.face > 0) && Math.abs(ax - px) > 40) return false;      // precisa estar olhando
    const S = G.S, antes = S.mimetismo && S.mimetismo.nome;
    inst.copiadoPorZero = true;
    S.mimetismo = { id: inst.id, nome: inst.def.nome || inst.id };
    G.toast('Mimetismo: ' + S.mimetismo.nome + (antes && antes !== S.mimetismo.nome ? ' (esqueceu ' + antes + ')' : ''));
    V.audio.play('ui_confirmar'); CZ.copiaFx = 0.8;
    if (V.zero4) V.zero4.gesto(G, P, 'mimetismo_copia');     // 6–8 anos: anel de cópia (folha MIMETISMO 15–24)
    if (V.estado) V.estado.emite(G, 'mimetismo_copia', { id: inst.id });
    return true;
  };
  CZ.usaCopia = function (G) {
    const S = G.S, P = G.player, E = V.especiais;
    if (!S.mimetismo) { G.toast('Nenhuma habilidade copiada.'); return false; }
    if ((S.especial || 0) < BAL.mimetismo.minimo) { G.toast('Mimetismo: precisa de metade da barra.'); return false; }
    if (P.dead || P.hurtT > 0 || (P.atk && !P.atk.def.gesto) || G.frozen() || CZ.mim) return false;
    if (G.room && G.room.selo) { G.toast('O Selo da Ordem: aqui dentro nenhum poder responde.'); return false; }
    const def = V.ESPECIAIS && V.ESPECIAIS[S.mimetismo.id];
    if (!E || !E.inicia || !def) { G.toast('Essa habilidade ainda não pode ser usada.'); return false; }
    const inst = E.inicia(G, P, S.mimetismo.id, { dono: 'zero' }); if (!inst) return false;
    CZ.mim = { inst, custo: def.custo || 20 };
    if (V.zero4) { if (P.atk && P.atk.def.gesto) P.atk = null; V.zero4.gesto(G, P, 'mimetismo_uso'); }   // 6–8 anos: gesto e disparo (MIMETISMO 5–14)
    if (V.estado) V.estado.emite(G, 'mimetismo_usa', { id: S.mimetismo.id });
    return true;
  };

  // ---------- quadro a quadro ----------
  CZ.update = function (dt, G) {
    if (!G || !G.S || G.scene !== 'play') return;
    const I = V.input, S = G.S, P = G.player; if (!P) return;
    CZ.pulso = Math.max(0, (CZ.pulso || 0) - dt); CZ.copiaFx = Math.max(0, (CZ.copiaFx || 0) - dt);
    if (CZ.efeito) CZ.efeito.t += dt;
    if (P.atk) CZ.somDoGolpe(G, P);
    if (!G.frozen()) {
      if (I.pressed('especial')) { I.consume && I.consume('especial'); CZ.ativa(G); }
      if (I.pressed('mimetismo')) { I.consume && I.consume('mimetismo'); if (!CZ.copia(G)) CZ.usaCopia(G); }
    }
    // consumo progressivo enquanto a cópia age; sem energia, ela para (nunca fica negativa)
    if (CZ.mim) {
      const E = V.especiais, ainda = E && E.ativos && E.ativos(G).includes(CZ.mim.inst);
      if (!ainda || P.dead) CZ.mim = null;
      else {
        S.especial = Math.max(0, (S.especial || 0) - CZ.mim.custo * dt);
        if (S.especial <= 0) { E.para(G, CZ.mim.inst); CZ.mim = null; G.toast('Mimetismo: a energia acabou.'); }
      }
    }
  };

  // ---------- aura do Frenesi Absoluto (efeitos do autor: assets/fx aura_ignicao, aura_dragao, aura_corpo) ----------
  const fxImgs = {};
  function fx(nome) {
    const d = V.FXATLAS && V.FXATLAS[nome]; if (!d) return null;
    let i = fxImgs[nome]; if (!i) { i = fxImgs[nome] = new Image(); i.src = d.file; }
    return i.naturalWidth ? { i, d } : null;
  }
  function quadro(ctx, nome, k, x, y, face, esc, alpha, add) {
    const f = fx(nome); if (!f) return false;
    const fl = f.d.frames, q = fl[Math.max(0, Math.min(fl.length - 1, k))];
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(face * esc, esc);
    if (alpha != null) ctx.globalAlpha *= alpha; if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(f.i, q.x, q.y, q.w, q.h, -q.ax, -q.ay, q.w, q.h); ctx.restore(); return true;
  }
  // atrás do corpo: explosão laranja na ativação, depois o dragão de energia em laço acompanhando Zero
  CZ.desenhaAuraAtras = function (ctx, G, x, y, esc) {
    const P = G.player, a = P && P.atk; if (!CZ.ativo(G)) return false;
    const t = (G.S.playtime || 0), face = P.face;
    if (a.fase === 'explosao') {
      const n = (V.FXATLAS && V.FXATLAS.aura_ignicao) ? V.FXATLAS.aura_ignicao.frames.length : 5;
      if (!quadro(ctx, 'aura_ignicao', Math.floor(a.ft / BAL.frenesi.explosao * n), x, y, face, esc * 1.15, 1, false)) V.art.drawAura(ctx, x, y, 110, 'dragao', t, 1);
      // anel de energia que se expande
      const r = 30 + a.ft / BAL.frenesi.explosao * 120;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,140,40,' + (0.6 * (1 - a.ft / BAL.frenesi.explosao)) + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(x, y - 50, r, r * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      return true;
    }
    if ((a.def.fim === 'z4:frenesi_golpe' || a.def.fim === 'z10:frenesi_golpe') && a.fase !== 'recupera') return true;     // o dragão já está desenhado na folha FRENESI
    const n = (V.FXATLAS && V.FXATLAS.aura_dragao) ? V.FXATLAS.aura_dragao.frames.length : 7;
    const fim = a.fase === 'recupera' ? 1 - a.ft / BAL.frenesi.recupera : 1;
    if (!quadro(ctx, 'aura_dragao', Math.floor(t * 10) % n, x, y, face, esc * 1.05, 0.95 * fim, false)) V.art.drawAura(ctx, x, y, 110, 'dragao', t, fim);
    return true;
  };
  CZ.desenhaAuraFrente = function (ctx, G, x, y, esc) {
    const P = G.player, a = P && P.atk; if (!CZ.ativo(G) || a.fase === 'explosao') return;
    const n = (V.FXATLAS && V.FXATLAS.aura_corpo) ? V.FXATLAS.aura_corpo.frames.length : 12;
    const fim = a.fase === 'recupera' ? 1 - a.ft / BAL.frenesi.recupera : 1;
    quadro(ctx, 'aura_corpo', 5 + Math.floor((G.S.playtime || 0) * 10) % Math.max(1, n - 5), x, y, P.face, esc, 0.3 * fim, true);
  };

  // ---------- interface ----------
  CZ.desenhaHud = function (ctx, G, x, y, font) {
    const S = G.S, v = (S.especial || 0) / 100, cheio = v >= 1;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, 150, 7);
    const g = ctx.createLinearGradient(x, 0, x + 150, 0); g.addColorStop(0, '#8a2a0a'); g.addColorStop(1, cheio ? '#ffb040' : '#e0702a');
    ctx.fillStyle = g; ctx.fillRect(x, y, 150 * v, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 75, y - 1, 1, 9);          // marca dos 50% (Mimetismo)
    if (cheio) { const p = 0.5 + Math.sin((G.time || 0) * 6) * 0.5; ctx.strokeStyle = 'rgba(255,190,90,' + (0.4 + p * 0.5) + ')'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 1.5, y - 1.5, 153, 10); }
    ctx.textAlign = 'left'; ctx.font = font(11, cheio ? 'bold' : ''); ctx.fillStyle = cheio ? '#ffc070' : '#c9b88a';
    ctx.fillText(CZ.ativo(G) ? 'FRENESI ABSOLUTO' : cheio ? 'Frenesi Absoluto [O]' : 'especial', x + 158, y + 7);
    if (S.mimetismo) {
      const pode = (S.especial || 0) >= BAL.mimetismo.minimo;
      ctx.font = font(11); ctx.fillStyle = CZ.copiaFx > 0 ? '#f0e0a0' : pode ? '#b8d0e8' : '#7a8088';
      ctx.fillText('Mimetismo: ' + S.mimetismo.nome + (CZ.mim ? ' (em uso)' : pode ? ' [Y]' : ' (precisa de 50%)'), x, y + 20);
    }
  };
})((window.V = window.V || {}));
