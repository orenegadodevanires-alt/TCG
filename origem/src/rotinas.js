(function (V) {
  'use strict';
  // NPCs vivos (Operação 11/11, Superprompt 10 §5 e §6): rotinas por ocupação, portas de verdade, conversas
  // entre habitantes, trabalho, descanso, ciclo do dia, e reação a monstros.
  //
  //  - figurantes (V.FIGURANTES em data/rotinas.js) nascem ao entrar na sala, conforme a hora (V.mundo.hora):
  //    quem está "em casa" fica dentro de uma construção e sai por uma porta da sala quando a hora vira;
  //    quem trabalha anda até um ponto de trabalho que a sala já tem; quem está na rua anda, visita e conversa
  //  - portas: para entrar, a pessoa anda até a porta (prédio/casa com passagem), some nela aos poucos e passa
  //    a estar "dentro" (estado lógico, sem custo); para sair, aparece na porta e se afasta
  //  - chão: cada um anda só no trecho de chão contínuo em que está (V.predador.trecho): não atravessa parede
  //  - monstros: quem vê um monstro por perto grita, para o que faz, avisa os vizinhos e corre para a porta
  //    mais segura (ou para longe, se não houver porta); gente comum não tem vida e não morre: o golpe a
  //    derruba e ela foge mais rápido. Soldados gritam, enfrentam o monstro (lança/escudo), apanham e recuam
  //    feridos; ninguém do povo morre na simulação. Soldado não dá o golpe final: repele (o fim é de Zero)
  //  - personagens da história (pessoa, conversa, vigia) também se assustam: recuam, encolhem e, passado o
  //    perigo, voltam ao lugar de antes (nada da história muda de lugar para sempre)
  //  - custo: decisões a cada 0,3 a 2 s; o andar de cada quadro é uma soma; balões só perto de Zero
  const T = V.TILE;
  if (V.rotinas) return;
  const RT = (V.rotinas = { sala: null, figs: [], stats: { decisoes: 0, fugas: 0, abrigos: 0, golpes: 0, combates: 0, conversas: 0, portas: 0 } });
  const F = () => V.FIGURANTES || { ocupacoes: {}, salas: {}, falas: {} };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const VD = () => V.vida;
  function hora(G) { const m = V.mundo && V.mundo.hora ? V.mundo.hora(G.S) : { h: 12, m: 0 }; return ((m.h + (m.m || 0) / 60) % 24 + 24) % 24; }
  function faixa(h, L) { for (const [a, b, at] of L) if (a <= b ? h >= a && h < b : h >= a || h < b) return at; return L[0][2]; }
  function fala(G, e, txt, dur) {
    if (!txt || !VD() || !VD().fala) return;
    const P = G.player; if (Math.abs(P.x + P.w / 2 - e.x) > 900) return;           // longe de Zero: não gasta balão
    VD().fala(G, e, txt, dur || Math.max(2, txt.length * 0.06));
  }

  // ---------- elenco (Equipe 3) com recaída na ilustração do jogo ----------
  // variantes de cor (src/variantes.js, pedidos do autor de 13/11): cada figurante sai com famílias próprias de
  // pele, cabelo e roupa, sem repetir na sala e espalhadas pela região (V.variantes.atribui); fixo por sala e posição
  function escolheVisual(oc, i, sala) {
    const E = V.ELENCO, VR = V.variantes, A = V.art;
    const sp = VR && A.variante && sala ? VR.atribui(sala, i) : null;
    if (E && oc.elenco) {
      const ids = Object.keys(E).filter((k) => oc.elenco.test(k));
      if (ids.length) {
        const id = ids[(i + (sala ? VR.hash(sala) % 7 : 0)) % ids.length], d = E[id];
        if (sp && d && d.sprite && A.stat[d.sprite] && A.stat[d.sprite].novo) return { spr: A.variante(d.sprite, sp), elenco0: id, variante: sp };
        return { elenco: id };
      }
    }
    if (sp && A.stat[oc.spr] && A.stat[oc.spr].novo) return { spr: A.variante(oc.spr, sp), variante: sp };
    return { spr: oc.spr, filtro: oc.filtro };
  }
  // o desenho escolhe a animação pela entidade (Equipe D): walk andando, fuga com medo, talk no balão, idle parado;
  // o quadro de walk/fuga avança pela distância andada de verdade (V.art: deslocamento entre desenhos)
  function desenhaCorpo(ctx, e, cam, estado, st, atk) {
    const A = V.art, p = A._ent; A._ent = e;
    try { desenhaCorpo0(ctx, e, cam, estado, st, atk); } finally { A._ent = p; }
  }
  function desenhaCorpo0(ctx, e, cam, estado, st, atk) {
    const x = e.x - cam.x, y = e.y - cam.y;
    if (e.vis.elenco) {
      const d = V.ELENCO[e.vis.elenco], anims = (d && d.anims) || {};
      const anim = estado === 'patrol' || estado === 'chase' ? (e.medo && anims.fuga ? 'fuga' : anims.walk ? 'walk' : 'idle') : e.falando > 0 && anims.talk ? 'talk' : e.acena > 0 && anims.wave ? 'wave' : 'idle';
      try { if (V.art.drawElenco && V.art.drawElenco(e.vis.elenco, ctx, x, y, e.face, anim, e.t, { h: e.h, flash: e.flash })) return; } catch (err) { /* recai na ilustração */ }
      if (d && d.sprite && V.art.stat[d.sprite] && V.art.drawStatic(d.sprite, ctx, x, y, e.face, estado, e.t, st, e.flash, 0, atk, 1)) return;
    }
    const s = e.vis.spr;
    if (!s || !V.art.stat[s]) { if (V.art.drawPuppet && V.NPCS && V.NPCS.soldado) V.art.drawPuppet(ctx, V.NPCS.soldado, x, y, e.face, estado === 'patrol', e.t); return; }
    if (e.vis.filtro) { ctx.save(); ctx.filter = e.vis.filtro; }
    V.art.drawStatic(s, ctx, x, y, e.face, estado, e.t, st, e.flash, 0, atk, e.esc || 1);
    if (e.vis.filtro) ctx.restore();
  }

  // ---------- pontos da sala ----------
  function pontos(G, tr) {
    const dentro = (x) => !tr || (x >= tr.x0 && x <= tr.x1);
    const portas = G.ents.filter((p) => (p.kind === 'predio' || p.kind === 'casa') && p.to && dentro(p.x)).map((p) => ({ x: p.x, id: p.id }));
    const trab = {};
    for (const p of G.ents) if (/^(bancada|balcao|obra|water|cooking|fogueira|boneco)$/.test(p.kind) && dentro(p.x)) (trab[p.kind] = trab[p.kind] || []).push(p.x);
    return { portas, trab };
  }

  // ---------- figurante ----------
  const FIG = {
    rect() { return { x: this.x - 22, y: this.y - this.h, w: 44, h: this.h }; },
    update(dt, G) { atualizaFig(this, dt, G); },
    draw(ctx, cam, G) {
      if (this.dentro) return;
      const A0 = ctx.globalAlpha;
      if (this.porta > 0) ctx.globalAlpha = A0 * V.clamp(1 - this.porta, 0, 1);       // passando pela porta
      let est = this.moving ? (this.correndo ? 'chase' : 'patrol') : 'idle', st = 0, atk = null;
      if (this.act === 'trabalho' && !this.moving && this.fazT > 0) { const c = (this.t * 0.9) % 1; est = c < 0.55 ? 'windup' : c < 0.7 ? 'strike' : 'recover'; st = c < 0.55 ? c : 0.1; atk = { windup: 0.55, active: 0.15, recover: 0.3 }; }
      if (this.golpeT > 0) { est = 'windup'; st = 0.3; atk = { windup: 0.3 }; }
      if (this.atq > 0) { est = this.atq > 0.25 ? 'windup' : 'strike'; st = 0.4 - this.atq; atk = { windup: 0.4, active: 0.15 }; }
      if (this.queda > 0) est = 'hurt';
      if (this.encolhe) est = 'hurt';
      desenhaCorpo(ctx, this, cam, est, st, atk);
      ctx.globalAlpha = A0;
      if (this.soldado && this.hp < this.maxHp && this.hpT > 0) {
        const x = this.x - cam.x, y = this.y - cam.y - this.h - 12, bw = 40;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - bw / 2 - 1, y - 1, bw + 2, 6); ctx.fillStyle = '#c8a040'; ctx.fillRect(x - bw / 2, y, bw * this.hp / this.maxHp, 4);
      }
    },
  };
  function cria(G, def, i, tr, pts) {
    const oc = F().ocupacoes[def.o]; if (!oc) return null;
    const e = Object.create(FIG);
    Object.assign(e, { type: 'figurante', kind: 'figurante', humano: true, id: 'fig_' + G.room.id + '_' + i, ocup: def.o, oc, cfg: def, nome: oc.nome,
      soldado: !!oc.soldado, hp: oc.hp || 0, maxHp: oc.hp || 0, h: oc.h || 96, altura: (oc.h || 96) + 18, vis: escolheVisual(def.elenco ? Object.assign({}, oc, { elenco: new RegExp('^' + def.elenco + '$') }) : oc, i, G.room.id),
      x: 0, y: 0, face: Math.random() < 0.5 ? -1 : 1, t: Math.random() * 6, vel: 48 + Math.random() * 14, act: null, alvo: null, decide: 0,
      tr, pts, flash: 0, hpT: 0 });
    e.def = { name: oc.nome };
    return e;
  }
  // ponto livre no trecho, longe de Zero na entrada (não aparece em cima dele)
  function lugar(e, G, pref) {
    const tr = e.tr, P = G.player, px = P.x + P.w / 2;
    for (let k = 0; k < 12; k++) {
      const x = pref != null && k === 0 ? pref : tr.x0 + Math.random() * (tr.x1 - tr.x0);
      if (Math.abs(x - px) > 160) return V.clamp(x, tr.x0, tr.x1);
    }
    return V.clamp(pref != null ? pref : (tr.x0 + tr.x1) / 2, tr.x0, tr.x1);
  }
  function portaPerto(e, x, longeDe) {
    const ps = e.pts.portas; if (!ps.length) return null;
    let best = null, bd = 1e9;
    for (const p of ps) {
      if (longeDe != null) {
        const lado = Math.sign(longeDe - x);
        if (Math.sign(p.x - x) === lado && lado !== 0 && Math.abs(p.x - x) > 40) continue;         // a porta está do lado do monstro
        if (Math.abs(p.x - longeDe) < 260) continue;
      }
      const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function trabalhoX(e) {
    const T2 = e.pts.trab;
    for (const k of (e.oc.trabalha || [])) if (T2[k] && T2[k].length) return T2[k][Math.floor(Math.random() * T2[k].length)] + (Math.random() - 0.5) * 70;
    return null;
  }

  // ---------- decisão (em intervalos) ----------
  function decide(e, G) {
    RT.stats.decisoes++;
    if (e.medo) return;
    if (e.cfg && e.cfg.marcha != null) { e.act = 'marcha'; e.alvo = V.clamp(e.cfg.marcha, e.tr.x0, e.tr.x1); return; }   // recruta saindo da Caserna para o posto (src/respeito.js)
    const h = hora(G); let at = faixa(h, e.oc.horario);
    if (e.cfg && e.cfg.emCasa) at = 'descanso';   // morador dentro da própria casa: a família fica reunida (conversa, come, descansa)
    const tr = e.tr;
    if (at === 'casa') {
      if (e.dentro) return;
      const p = portaPerto(e, e.x);
      if (p) { e.act = 'entrar'; e.alvo = p.x; e.portaAlvo = p; return; }
      e.act = 'rua';                // sem porta nesta sala: fica pela rua mesmo
    } else if (e.dentro) { sai(e, G); return; }
    if (e.conv) return;
    if (at === 'ronda' && e.soldado) {
      const r = e.cfg.ronda ? [(e.cfg.ronda[0] + 0.5) * T, (e.cfg.ronda[1] + 0.5) * T] : [tr.x0, tr.x1];
      e.act = 'ronda'; e.ronda = [V.clamp(r[0], tr.x0, tr.x1), V.clamp(r[1], tr.x0, tr.x1)];
      if (e.alvo == null) { e.rondaLado = e.rondaLado ? -e.rondaLado : 1; e.alvo = e.rondaLado > 0 ? e.ronda[1] : e.ronda[0]; e.pausa = 0; }
      if (Math.random() < 0.15) conversa(e, G, true);
      return;
    }
    if (at === 'guarda' && e.soldado) {
      const p = e.cfg.posto != null ? { x: (e.cfg.posto + 0.5) * T } : portaPerto(e, e.x0 != null ? e.x0 : e.x) || { x: e.x };
      e.act = 'guarda'; const gx = V.clamp(p.x + 60, tr.x0, tr.x1);
      if (Math.abs(e.x - gx) > 10) e.alvo = gx; else { e.alvo = null; e.face = (e.x > (tr.x0 + tr.x1) / 2) ? -1 : 1; }
      return;
    }
    if (RT.decideExtra && RT.decideExtra(e, G, at)) return;   // família: criança segue o pai ou a mãe, a casa se reúne
    if (e.alvo != null) return;                         // ainda indo a algum lugar
    if (at === 'trabalho') {
      if (e.act === 'trabalho' && e.fazT > 0) return;
      const x = trabalhoX(e);
      if (x != null && Math.random() < 0.8) { e.act = 'trabalho'; e.alvo = V.clamp(x, tr.x0, tr.x1); e.fazT = 8 + Math.random() * 14; return; }
    }
    if (at === 'descanso') { e.act = 'descanso'; const fx = e.pts.trab.fogueira || e.pts.trab.cooking; e.alvo = fx ? V.clamp(fx[0] + (Math.random() - 0.5) * 120, tr.x0, tr.x1) : null; e.fazT = 15 + Math.random() * 20; return; }
    // rua: anda, visita uma porta (entra e sai), conversa
    const r = Math.random();
    if (r < 0.3 && conversa(e, G, false)) return;
    if (r < 0.45 && e.pts.portas.length && !e.soldado) { const p = rnd(e.pts.portas); e.act = 'visita'; e.alvo = p.x; e.portaAlvo = p; return; }
    e.act = 'rua'; e.alvo = V.clamp(e.x + (Math.random() - 0.5) * 900, tr.x0, tr.x1); e.fazT = 0;
  }
  function sai(e, G) {
    const p = e.portaDe || rnd(e.pts.portas.length ? e.pts.portas : [{ x: e.x }]);
    e.dentro = false; e.abrigado = false; e.x = p.x; e.porta = 1; e.saindoPorta = true; e.act = 'rua'; e.alvo = null; RT.stats.portas++;
    e.face = e.x > (e.tr.x0 + e.tr.x1) / 2 ? -1 : 1;
  }
  function entra(e, G) {
    e.porta = 0.0001; e.entrandoPorta = true; e.portaDe = e.portaAlvo; RT.stats.portas++;
  }
  // conversa: procura alguém parado ou andando à toa por perto; os dois se encontram no meio e trocam falas
  function conversa(e, G, soldado) {
    const livre = (o) => o !== e && !o.dentro && !o.medo && !o.conv && o.soldado === soldado && Math.abs(o.x - e.x) < 520 && (o.act === 'rua' || o.act === 'ronda' || o.act === 'descanso' || o.act === 'segue' || o.act == null);
    // vida urbana (src/vida_urbana.js): a família e os conhecidos conversam primeiro, com falas próprias
    const par = (RT.parPreferido && RT.parPreferido(e, RT.figs.filter(livre))) || RT.figs.find(livre);
    if (!par) return false;
    const L = (RT.linhasDe && RT.linhasDe(e, par, G)) || rnd(soldado ? F().encontrosSoldado : F().encontros); if (!L) return false;
    const meio = (e.x + par.x) / 2, c = { a: e, b: par, linhas: L, i: 0, t: 0 };
    e.conv = par.conv = c; e.alvo = V.clamp(meio - 38, e.tr.x0, e.tr.x1); par.alvo = V.clamp(meio + 38, par.tr.x0, par.tr.x1); e.act = par.act = 'conversa';
    RT.stats.conversas++;
    return true;
  }
  function andaConversa(c, dt, G) {
    const { a, b } = c;
    if (a.medo || b.medo || a.dentro || b.dentro) { encerraConversa(c, G); return; }
    if (a.alvo != null || b.alvo != null) { c.espera = (c.espera || 0) + dt; if (c.espera > 12) encerraConversa(c, G); return; }
    a.face = b.x > a.x ? 1 : -1; b.face = -a.face;
    c.t -= dt;
    if (c.t <= 0) {
      if (c.i >= c.linhas.length) { encerraConversa(c, G); return; }
      const quem = c.i % 2 ? b : a, txt = c.linhas[c.i]; fala(G, quem, txt, 2.6); quem.falando = 2.4; c.i++; c.t = 2.7;
    }
  }
  function encerraConversa(c) { for (const x of [c.a, c.b]) { if (x.conv === c) { x.conv = null; x.act = null; x.decide = 0.5 + Math.random(); } } }

  // ---------- passo de cada quadro ----------
  function atualizaFig(e, dt, G) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt * 2); e.hpT = Math.max(0, e.hpT - dt); e.falando = Math.max(0, (e.falando || 0) - dt);
    e.queda = Math.max(0, (e.queda || 0) - dt); e.atq = Math.max(0, (e.atq || 0) - dt); e.golpeT = Math.max(0, (e.golpeT || 0) - dt);
    if (G.frozen()) return;
    if (e.dentro) {                                // dentro de casa: só o relógio importa
      e.decide -= dt; if (e.decide <= 0) { e.decide = 2 + Math.random() * 2; if (e.abrigoAte && G.time < e.abrigoAte) return; if (e.abrigado && ameacaPerto(G, e.portaDe ? e.portaDe.x : e.x, 700)) return; e.abrigado = false; decide(e, G); }
      return;
    }
    if (e.porta > 0) {                             // atravessando a porta
      if (e.entrandoPorta) { e.porta += dt * 2.2; e.moving = false; if (e.porta >= 1) { e.porta = 0; e.entrandoPorta = false; e.dentro = true; e.alvo = null; e.decide = e.abrigado ? 3 : 6 + Math.random() * 10; e.conv = null; } return; }
      e.porta -= dt * 2.2; if (e.porta <= 0) { e.porta = 0; e.saindoPorta = false; e.alvo = V.clamp(e.x + e.face * (90 + Math.random() * 120), e.tr.x0, e.tr.x1); }
    }
    if (e.soldado && e.hp < e.maxHp && !e.luta && G.time - (e.feridoT || -99) > 8) e.hp = Math.min(e.maxHp, e.hp + dt * 4);   // se recompõe longe da luta
    if (e.medo) { foge(e, dt, G); return; }
    if (e.luta) { combate(e, dt, G); return; }
    if (e.conv && e.conv.a === e) andaConversa(e.conv, dt, G);
    e.decide -= dt; if (e.fazT > 0 && e.alvo == null) e.fazT -= dt;
    if (e.decide <= 0) { e.decide = 1.5 + Math.random() * 1.5; if (!(e.fazT > 0) || e.alvo != null) decide(e, G); }
    if (e.pausa > 0) { e.pausa -= dt; e.moving = false; return; }
    if (e.alvo != null) {
      const dx = e.alvo - e.x, v = e.vel * (e.correndo ? 2.6 : 1) * dt;
      if (Math.abs(dx) <= v) {
        e.x = e.alvo; e.alvo = null; e.moving = false;
        if (e.act === 'entrar' || e.act === 'visita') { if (e.act === 'visita') e.abrigoAte = G.time + 4 + Math.random() * 6; entra(e, G); }
        else if (e.act === 'ronda') { e.pausa = 1.2 + Math.random() * 1.5; e.decide = 0; }
        else if (e.act === 'rua' && Math.random() < 0.35) { e.pausa = 1 + Math.random() * 2; if (Math.random() < 0.25) fala(G, e, rnd(F().falas[e.oc.fala] || ['...'])); }
      } else { e.face = dx > 0 ? 1 : -1; e.x += Math.sign(dx) * v; e.moving = true; }
    } else e.moving = false;
  }

  // ---------- ameaças ----------
  function ameacas(G) {
    return G.ents.filter((m) => m.type === 'enemy' && !m.dead && !m.removed && m.state !== 'dormant' && !(m.def && (m.def.soldado || m.def.duelo || m.def.actor || m.def.puppet)) && !m.passive);
  }
  function ameacaPerto(G, x, r) { for (const m of RT._amea || []) if (Math.abs(m.cx() - x) < r) return m; return null; }
  RT.ameacaPerto = ameacaPerto;

  function assusta(e, m, G, alertado) {
    if (e.medo || e.dentro) return;
    e.medo = { m, t: 0 }; e.correndo = true; e.conv && encerraConversa(e.conv); e.act = 'fuga'; e.pausa = 0; e.fazT = 0;
    RT.stats.fugas++;
    fala(G, e, rnd(alertado ? F().alerta : F().medo), 2);
    e.gritando = true;
    const p = portaPerto(e, e.x, m.cx());
    if (p) { e.alvo = p.x; e.portaAlvo = p; e.fugaPorta = true; }
    else { e.fugaPorta = false; const lado = e.x < m.cx() ? -1 : 1; e.alvo = lado < 0 ? e.tr.x0 : e.tr.x1; }
    // o grito chama os soldados da sala
    for (const o of RT.figs) if (o.soldado && !o.luta && !o.dentro && !o.medo && o.hp > o.maxHp * 0.5 && Math.abs(o.x - m.cx()) < 1500) { o.luta = { m }; o.conv && encerraConversa(o.conv); fala(G, o, rnd(F().combate), 2); }
    // avisa quem está perto
    for (const o of RT.figs) if (o !== e && !o.medo && !o.soldado && !o.dentro && Math.abs(o.x - e.x) < 460) { o._avisoEm = G.time + 0.3 + Math.random() * 0.4; o._avisoDe = m; }
  }
  function foge(e, dt, G) {
    const f = e.medo; f.t += dt;
    const m = f.m, perigo = m && !m.dead && !m.removed;
    if (e.alvo != null) {
      const v = e.vel * (e.queda > 0 ? 0.4 : 3.1) * dt, dx = e.alvo - e.x;
      if (Math.abs(dx) <= v) {
        e.x = e.alvo; e.alvo = null;
        if (e.fugaPorta) { e.abrigado = true; e.abrigoAte = G.time + 10; e.medo = null; e.correndo = false; e.gritando = false; RT.stats.abrigos++; entra(e, G); return; }
      } else { e.face = dx > 0 ? 1 : -1; e.x += Math.sign(dx) * v; e.moving = true; }
    } else {
      e.moving = false; e.encolhe = true;
      // sem porta: encolhido no canto; se o monstro vem, tenta o outro lado
      if (perigo && Math.abs(m.cx() - e.x) < 180) { const lado = e.x < m.cx() ? -1 : 1; const alvo = lado < 0 ? e.tr.x0 : e.tr.x1; if (Math.abs(alvo - e.x) > 40) e.alvo = alvo; }
    }
    if (!perigo || (Math.abs(m.cx() - e.x) > 900 && f.t > 4) || f.t > 40) {
      e.medo = null; e.correndo = false; e.gritando = false; e.encolhe = false; e.alvo = null; e.decide = 1;
      fala(G, e, rnd(F().alivio), 2.4);
    }
  }

  // ---------- soldados ----------
  function combate(e, dt, G) {
    const m = e.luta.m;
    if (!m || m.dead || m.removed || m.state === 'dormant' || Math.abs(m.cx() - e.x) > 1600) { e.luta = null; e.correndo = false; e.alvo = null; fala(G, e, rnd(F().alivio), 2); return; }
    if (e.hp < e.maxHp * 0.35) { e.luta = null; recua(e, m, G); return; }
    const dx = m.cx() - e.x, dist = Math.abs(dx) - m.w / 2; e.face = dx > 0 ? 1 : -1;
    e.cd = (e.cd || 0) - dt;
    if (dist > 70) { const v = e.vel * 2.2 * dt; e.x = V.clamp(e.x + Math.sign(dx) * Math.min(v, dist - 60), e.tr.x0, e.tr.x1); e.moving = true; e.correndo = true; return; }
    e.moving = false;
    if (e.cd <= 0) {
      e.cd = 1.1 + Math.random() * 0.4; e.atq = 0.4;
      setTimeout0(e, 0.25, () => golpeSoldado(e, m, G));
    }
  }
  // atraso curto sem timers do navegador (o jogo roda quadro a quadro, inclusive nos testes)
  function setTimeout0(e, s, fn) { e._pend = { t: s, fn }; }
  function golpeSoldado(e, m, G) {
    if (!m || m.dead || m.removed || Math.abs(m.cx() - e.x) - m.w / 2 > 95) return;
    const dmg = e.oc.dano || 9, piso = Math.ceil(m.maxHp * 0.25);
    RT.stats.combates++;
    if (m.hp - dmg <= piso) {
      // o soldado repele, não mata: a criatura recua para longe da gente e larga essa presa por um tempo
      m.hp = Math.max(piso, Math.min(m.hp, piso)); m.flash = 0.5; m.showHp = 3;
      m._presaCd = m._presaCd || {}; for (const h of RT.figs) m._presaCd[h.id] = G.time + 25;
      if (m.state && m.state[0] === 'h') { m.presa = null; m.go('patrol'); }
      m.home = m.cx() + (m.cx() < e.x ? -600 : 600); m.patrolDir = m.cx() < e.x ? -1 : 1;
      if (V.fx) V.fx.emit('hit', m.cx(), m.y + m.h * 0.4, { n: 4 });
      fala(G, e, 'Recuou! Mantenham a linha!', 2);
      return;
    }
    m.take(G, dmg, e.x, null);
  }
  function recua(e, m, G) {
    fala(G, e, rnd(F().ferido), 2.4);
    e.medo = { m, t: 0 }; e.correndo = true;
    const p = portaPerto(e, e.x, m.cx());
    if (p) { e.alvo = p.x; e.portaAlvo = p; e.fugaPorta = true; } else { e.fugaPorta = false; e.alvo = e.x < m.cx() ? e.tr.x0 : e.tr.x1; }
  }

  // golpe de monstro num humano (chamado por src/predador.js)
  RT.golpeado = function (G, h, m, dmg) {
    RT.stats.golpes++;
    h.flash = 0.5;
    if (h.soldado || (h.kind === 'vigia' && /soldado|guarda/.test(h.npc || ''))) {
      if (h.maxHp) { h.hp = Math.max(1, h.hp - dmg); h.hpT = 4; h.feridoT = G.time; }      // nunca chega a zero: recua antes
      if (h.kind === 'figurante' && h.hp < h.maxHp * 0.35 && h.luta) { h.luta = null; recua(h, m, G); }
      return;
    }
    // gente comum: cai, grita e foge mais rápido (não morre)
    h.queda = 0.5; fala(G, h, rnd(F().golpe), 1.6);
    if (h.kind === 'figurante') { if (!h.medo) assusta(h, m, G, false); }
    else h._sustoAte = G.time + 8;
    // o monstro larga essa presa por um tempo: quem foge consegue escapar
    (m._presaCd = m._presaCd || {})[h.id] = G.time + 12;
  };

  // ---------- reação dos personagens da história (sem tirá-los do lugar para sempre) ----------
  function envolveHistoria(e) {
    if (e._rtOrig) return;
    const upd = e.update;
    e._rtOrig = upd; e._x0 = e.x;
    e.update = function (dt, G) {
      const s = this._rtSusto;
      if (s && !G.frozen()) {
        s.t += dt; this.t = (this.t || 0) + dt;
        const m = s.m, ok = m && !m.dead && !m.removed;
        const longe = !ok || Math.abs(m.cx() - this.x) > 700;
        s.volta = longe && s.t > 2;          // voltando ao lugar: anda (walk), não foge (fuga)
        if (s.volta) {
          // volta ao lugar de antes, andando
          const dx = s.x0 - this.x;
          if (Math.abs(dx) < 3) { this.x = s.x0; this._rtSusto = null; this.moving = false; this.encolhe = false; return; }
          this.face = Math.sign(dx); this.x += Math.sign(dx) * Math.min(Math.abs(dx), 60 * dt); this.moving = true; return;
        }
        if (ok) {
          const lado = this.x < m.cx() ? -1 : 1, dist = Math.abs(m.cx() - this.x);
          const tr = s.tr || { x0: 0, x1: G.room.w * T };
          if (dist < 420 && Math.abs(this.x - s.x0) < 320 && this.x > tr.x0 + 4 && this.x < tr.x1 - 4) { this.x = V.clamp(this.x + lado * 150 * dt, tr.x0, tr.x1); this.face = lado; this.moving = true; }
          else { this.moving = false; this.face = -lado; }
        }
        return;
      }
      return upd.call(this, dt, G);
    };
  }
  function sustaHistoria(e, m, G) {
    if (e._rtSusto) { e._rtSusto.m = m; e._rtSusto.t = Math.min(e._rtSusto.t, 1); return; }
    envolveHistoria(e);
    e._rtSusto = { m, t: 0, x0: e.x, tr: V.predador && V.predador.trecho ? V.predador.trecho(G.room, e.x, e.y, 96) : null };
    fala(G, e, rnd(F().medo), 2); RT.stats.fugas++;
  }

  // ---------- laço ----------
  function entrouNaSala(G) {
    RT.sala = G.room.id; RT.figs = [];
    const cfg = F().salas[G.room.id]; if (!cfg || !V.predador || !V.predador.trecho) return;
    if (G.room.arena) return;
    if (cfg.se && !V.cond(G, cfg.se)) return;
    const y = 10 * T;
    // trecho de chão principal: o da entrada de Zero (ou o maior perto do meio da sala)
    const P = G.player, tr = V.predador.trecho(G.room, P.x + P.w / 2, y, 100) || V.predador.trecho(G.room, G.room.w * T / 2, y, 100);
    if (!tr) return;
    const pts = pontos(G, tr), h = hora(G);
    cfg.gente.forEach((d, i) => {
      const e = cria(G, d, i, tr, pts); if (!e) return;
      if (e.vis.variante && V.variantes) { try { if (V.art.stat[e.vis.spr].an._pede) V.art.stat[e.vis.spr].an._pede(); V.variantes.aquece(e.vis.spr); } catch (err) { /* pinta depois, ao desenhar */ } }
      e.y = y;
      const at = faixa(h, e.oc.horario);
      if (at === 'casa' && pts.portas.length) { e.dentro = true; e.portaDe = rnd(pts.portas); e.x = e.portaDe.x; e.decide = 1 + Math.random() * 8; }
      else { e.x = lugar(e, G); e.decide = Math.random() * 1.5; }
      e.x0 = e.x;
      RT.figs.push(e); G.ents.push(e);
    });
    if (RT.aoEntrar) try { RT.aoEntrar(G, RT.figs); } catch (err) { console.error(err); }
  }
  // figurante extra criado na hora (recruta saindo da Caserna, reforço chegando ao posto): sai por uma porta ou
  // entra pela borda, e pode marchar até um ponto e sumir (cfg.marcha)
  RT.criaExtra = function (G, def, x, opts) {
    opts = opts || {};
    const y = 10 * T, P = G.player;
    const tr = V.predador && (V.predador.trecho(G.room, x, y, 100) || V.predador.trecho(G.room, P.x + P.w / 2, y, 100)); if (!tr) return null;
    const e = cria(G, def, 100 + (RT._extra = (RT._extra || 0) + 1), tr, pontos(G, tr)); if (!e) return null;
    e.y = y; e.x = V.clamp(x, tr.x0, tr.x1); e.x0 = e.x; e.decide = 0.2;
    if (opts.porta) { e.porta = 1; e.saindoPorta = true; }
    RT.figs.push(e); G.ents.push(e);
    return e;
  };
  // a tela de carregamento (src/carregando.js) monta os moradores antes de mostrar o mapa
  RT.prepara = function (G) { if (G && G.room && RT.sala !== G.room.id) entrouNaSala(G); };
  RT.aoEntrar = null; RT.decideExtra = null; RT.parPreferido = null; RT.linhasDe = null;   // ganchos (src/vida_urbana.js)
  RT.update = function (dt, G) {
    if (!G || !G.room || G.scene !== 'play') return;
    if (RT.sala !== G.room.id || (RT.figs.length && !G.ents.includes(RT.figs[0]))) entrouNaSala(G);
    if (G.frozen()) return;
    // golpes pendentes de soldados
    for (const e of RT.figs) if (e._pend) { e._pend.t -= dt; if (e._pend.t <= 0) { const f = e._pend.fn; e._pend = null; f(); } }
    // avisos atrasados (o grito corre de boca em boca)
    for (const e of RT.figs) if (e._avisoEm && G.time >= e._avisoEm) { const m = e._avisoDe; e._avisoEm = null; if (m && !m.dead) assusta(e, m, G, true); }
    RT._t = (RT._t || 0) - dt;
    if (RT._t > 0) return;
    RT._t = 0.3;
    const A = (RT._amea = ameacas(G)); if (!A.length) return;
    // gente da sala percebe monstros
    for (const e of RT.figs) {
      if (e.dentro || e.medo) continue;
      let m = null, md = 1e9; for (const a of A) { const d = Math.abs(a.cx() - e.x); if (d < md && Math.abs(a.feetY() - e.y) < 160) { md = d; m = a; } }
      if (!m) continue;
      if (e.soldado) {
        if (!e.luta && md < 560 && e.hp > e.maxHp * 0.5) { e.luta = { m }; e.conv && encerraConversa(e.conv); fala(G, e, rnd(F().combate), 2); for (const o of RT.figs) if (!o.soldado && !o.medo && !o.dentro && Math.abs(o.x - e.x) < 500) { o._avisoEm = G.time + 0.2; o._avisoDe = m; } }
      } else if (md < 520 || (m.presa === e)) assusta(e, m, G, false);
    }
    for (const e of G.ents) {
      if (e.kind !== 'pessoa' && e.kind !== 'conversa' && e.kind !== 'npc' && e.kind !== 'vigia') continue;
      if (e.kind === 'vigia' && e.ativo && !e.ativo(G)) continue;
      let m = null, md = 1e9; for (const a of A) { const d = Math.abs(a.cx() - e.x); if (d < md && Math.abs(a.feetY() - e.y) < 160) { md = d; m = a; } }
      if (m && (md < 460 || m.presa === e)) sustaHistoria(e, m, G);
    }
  };

  RT.instala = function () {
    if (RT._ok) return; RT._ok = true;
    if (V.predador && !V.predador._ok) V.predador.instala();
  };
  RT.figurantes = () => RT.figs;
})((window.V = window.V || {}));
