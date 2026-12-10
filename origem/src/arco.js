(function (V) {
  'use strict';
  // Arco em combate (prompt 6, seções 2.2, 3.3, 4.3, 6; Operação 07, Equipe C): flechas são projéteis de
  // verdade e munição do inventário.
  //
  //  - Munição: itens da bolsa com id 'flecha' (a comum; saves antigos e a Equipe 2 dependem do id) ou de um
  //    tipo de V.FLECHAS (data/equipamento.js: farpada, romba, perfurante, fogo, gelo, raio, peçonha, prata,
  //    sombra, arpão, celeste, demoníaca). Usa a API que já existe: G.S.inv (pilhas com .n), G.consomeUm(uid)
  //    (src/economia.js) e, sem ela, G.removeItem(uid). Nada de sistema paralelo.
  //  - Tipo escolhido: S.flechaTipo (save antigo: ausente = comum). Regra do disparo (AR.proxima): usa a
  //    especial escolhida enquanto houver; senão, a comum; sem a escolhida e sem comum, escolhe sozinho o
  //    primeiro tipo que ainda houver na bolsa (avisa). A troca é a ação 'guard' com o arco na mão (L no
  //    teclado, botão 7 do controle; no toque, o botão "Flecha", que aparece só com o arco: o arco não apara,
  //    então a Defesa não servia para nada com ele). Na bolsa, E sobre uma flecha também escolhe o tipo.
  //  - Sem arco não atira (o golpe é de outra arma); sem flecha: não atira (o golpe não começa) e avisa.
  //    Flecha não é arma (V.isWeapon('flecha') é falso) e não se empunha.
  //  - Disparo no quadro em que a corda solta na folha (rápido: 4; ajoelhado: 14), na altura da mão do arco;
  //    uma folha nova (skin dos 10 anos da Equipe B) pode trazer disparo/boca no próprio meta da tira
  //    (V.art.z4Meta(nome).disparo e .boca) e eles têm prioridade. A flecha voa com gravidade leve, para na
  //    parede e acerta o primeiro inimigo que tocar (a ajoelhada, mais forte, atravessa um; a perfurante e a
  //    celeste atravessam mais um).
  //  - Efeitos (V.FLECHAS[tipo].efeito): os estados de src/tecnicas.js (TC.status: veneno, lento, sangra,
  //    atordoa, cego; chefes resistem como já resistem às técnicas) e a queimadura daqui (mesmo molde do
  //    veneno: tira vida com o tempo, nunca dá o golpe final; chefe queima pela metade do tempo).
  //  - Desenho: o projétil é a arte da flecha certa (ícone do autor, ponta à direita), girando com a trajetória.
  //    A folha do Zero atirando já traz um arco de madeira desenhado: o arco equipado NÃO é sobreposto ali
  //    (duplicaria). Nas outras animações (andar, correr, pular, aos 10 anos), o arco equipado vai nas costas.
  //  - DES = precisão e AGI = cadência. A regra por estilo é da Equipe 2 (src/equipamento.js, EQ.regraArma):
  //    ela multiplica o fps do disparo pela cadência do arco (AGI) e põe no golpe precisao (chance de a
  //    flecha sair certa), dispersao (desvio máximo, rad), municao e alcanceTiro (DES). Aqui esses campos
  //    viram o tiro de verdade. Sem essa regra (módulo ausente), vale a reserva própria abaixo:
  //    desvio (graus) = max(DESV_MIN, DESV_BASE - DESV_DES * DES) e cadência 1 + min(CAD_MAX, CAD_AGI * AGI).
  //  - HUD: ícone do tipo que vai sair, nome curto e contagem, ao lado da barra de vida, só com o arco na mão.
  // Valores nossos (não vêm do Ragnarok nem do Rusty Axe).
  const AR = (V.arco = {});
  const BAL = (AR.BAL = {
    vel: 640, velForte: 860, grav: 260, vida: 1.6,
    desvBase: 7, desvDes: 0.12, desvMin: 0.6,        // graus
    cadAgi: 0.012, cadMax: 0.6,
    multForte: 1.6, poucas: 5, avisoCd: 1.2,
    disparo: { arco_rapido: 4, arco_ajoelhado: 14 },
    // boca do arco relativa à âncora, px da tira (x para a frente, y para cima negativo): a mão do arco no
    // quadro do disparo (conferido em tests/arco_flechas.js contra a folha)
    boca: { arco_rapido: [34, -86], arco_ajoelhado: [36, -66] },
    queima: 0.02, queimaChefe: 0.5,                   // fração da vida máxima por segundo; chefe queima metade do tempo
    afinidade: { dano: 1.15, chance: 0.2 },
    puxa: 260,                                        // velocidade do puxão da flecha-arpão (px/s)
    projetil: 30,                                     // comprimento do desenho da flecha em voo (px)
  });

  const FL = () => V.FLECHAS || {};
  AR.ehFlecha = (id) => id === 'flecha' || /^flecha_/.test(id || '') || !!(V.FLECHAS && V.FLECHAS[id]) || !!((V.itemDef(id) || {}).municao && (V.itemDef(id) || {}).type !== 'weapon');
  AR.pilhas = (G) => (G.S.inv || []).filter((i) => AR.ehFlecha(i.id));
  AR.conta = (G) => AR.pilhas(G).reduce((t, i) => t + (i.n || 1), 0);                 // todos os tipos
  AR.contaTipo = (G, id) => (G.S.inv || []).reduce((t, i) => t + (i.id === id ? i.n || 1 : 0), 0);
  // tipos que Zero tem agora, na ordem de V.FLECHAS (a comum primeiro)
  AR.tipos = function (G) {
    const tem = new Set(AR.pilhas(G).map((i) => i.id)), ordem = Object.keys(FL());
    return ordem.filter((k) => tem.has(k)).concat([...tem].filter((k) => !ordem.includes(k)));
  };
  AR.escolhido = (G) => (G.S && G.S.flechaTipo && AR.ehFlecha(G.S.flechaTipo) ? G.S.flechaTipo : 'flecha');
  // a flecha que sai no próximo disparo (ou null: sem munição)
  AR.proxima = function (G) {
    const esc = AR.escolhido(G);
    if (AR.contaTipo(G, esc) > 0) return esc;
    if (AR.contaTipo(G, 'flecha') > 0) return 'flecha';
    const t = AR.tipos(G); return t.length ? t[0] : null;
  };
  AR.nome = (id) => (FL()[id] && FL()[id].nome) || (V.itemDef(id) || {}).name || id;
  AR.curto = (id) => (FL()[id] && FL()[id].curto) || AR.nome(id);
  // escolher um tipo (bolsa: E sobre a flecha; troca no combate)
  AR.escolhe = function (G, id) {
    if (!AR.ehFlecha(id)) return 'Isso não é flecha.';
    G.S.flechaTipo = id;
    const msg = 'Flecha escolhida: ' + AR.nome(id) + ' (' + AR.contaTipo(G, id) + ').' + (id !== 'flecha' ? ' Acabando, o arco volta para a comum.' : '');
    if (V.estado) V.estado.emite(G, 'flecha_tipo', { id });
    return msg;
  };
  // ciclo pelos tipos que existem na bolsa (a ação 'guard' com o arco na mão)
  AR.troca = function (G) {
    const t = AR.tipos(G);
    if (!t.length) { AR.aviso(G, 'Sem flechas.', true); return null; }
    const atual = AR.proxima(G), i = t.indexOf(atual), prox = t[(i + 1) % t.length];
    if (prox === atual) { G.toast('Só há ' + AR.nome(atual).toLowerCase() + ' na bolsa.'); return atual; }
    G.S.flechaTipo = prox;
    G.toast('Flecha: ' + AR.nome(prox) + ' ×' + AR.contaTipo(G, prox));
    if (V.audio) V.audio.play('ui');
    if (V.estado) V.estado.emite(G, 'flecha_tipo', { id: prox });
    return prox;
  };
  AR.gasta = function (G) {
    const id = AR.proxima(G); if (!id) return null;
    const esc = AR.escolhido(G);
    if (id !== esc && esc !== 'flecha') { AR.aviso(G, 'Acabaram as ' + AR.nome(esc).toLowerCase().replace(/^flecha/, 'flechas') + ': ' + (id === 'flecha' ? 'volta a comum.' : AR.nome(id) + '.'), true); }
    if (id !== esc && esc === 'flecha') G.S.flechaTipo = id;           // sem a comum: o tipo que sobrou passa a ser o escolhido
    const it = (G.S.inv || []).find((i) => i.id === id);
    if (G.consomeUm) G.consomeUm(it.uid); else if ((it.n || 1) > 1) it.n--; else G.removeItem(it.uid);
    return id;
  };
  AR.eArco = (G) => !!(V.combate && V.combate.cat(G) === 'arco');
  const efeito = (G) => (V.economia && V.economia.efeito ? V.economia.efeito(G.S) : { ritmo: 1 });
  const attr = (G, k) => (V.economia && V.economia.a ? V.economia.a(G.S, k) : 0);
  const regraEq = () => !!(V.equipamento && V.equipamento.regraArma);
  AR.desvio = (G) => Math.max(BAL.desvMin, BAL.desvBase - BAL.desvDes * attr(G, 'destreza'));      // reserva (graus)
  AR.cadencia = (G) => (regraEq() ? 1 : 1 + Math.min(BAL.cadMax, BAL.cadAgi * attr(G, 'agilidade')));
  // ângulo de saída (rad): com a regra da Equipe 2, sai certa com chance 'precisao', senão desvia até 'dispersao'
  AR.angulo = function (G, def) {
    if (def.dispersao != null && def.precisao != null) return Math.random() < def.precisao ? 0 : (Math.random() * 2 - 1) * def.dispersao;
    return rng() * AR.desvio(G) * Math.PI / 180;
  };

  AR.aviso = function (G, txt, forca) {
    const t = G.time || 0; if (!forca && AR._av && t - AR._av < BAL.avisoCd) return; AR._av = t;
    G.toast(txt); if (V.audio) V.audio.play('ui');
  };
  // definição do disparo (chamada por src/zero4.js no lugar do golpe comum)
  AR.def = function (G, P, nome, seq, base) {
    if (AR.conta(G) <= 0) { AR.aviso(G, 'Sem flechas.'); return { bloqueado: true, motivo: 'sem_flecha' }; }
    const d = V.combate.armaDef(G), w = G.weapon && G.weapon(), m = V.art.z4Meta(nome);
    if (!m) return base;
    const ritmo = regraEq() ? 1 : (efeito(G).ritmo || 1);     // sem a regra da Equipe 2, desconta o ritmo geral da AGI
    return {
      anim: 'z4:' + nome, fps: (m.fps || 20) * V.clamp((d && d.fps ? d.fps : 20) / 20, 0.8, 1.25) * AR.cadencia(G) / ritmo,
      n: m.frames.length, from: 99, to: -1, dmg: d ? d.dmg : 12, reach: 0, hh: 0, oy: 0, push: d ? d.push || 120 : 120, stun: d ? d.stun || 0.25 : 0.25,
      weapon: d && w ? w.uid : undefined, cat: 'arco', seq, z4: true, janelaLonga: true, janela: 0.5,
      disparo: m.disparo != null ? m.disparo : BAL.disparo[nome], boca: m.boca || BAL.boca[nome], forte: nome === 'arco_ajoelhado', tiro: nome,
      // regra da Equipe 2 (src/equipamento.js), quando ela roda antes deste invólucro: DES/AGI e munição
      precisao: base && base.precisao, dispersao: base && base.dispersao, municao: (base && base.municao) || 'flecha', alcanceTiro: base && base.alcanceTiro,
    };
  };

  // ---------- projétil ----------
  function rng() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }   // ~normal em [-1,1]
  AR.atira = function (G, P, def) {
    const tipo = AR.gasta(G); if (!tipo) { AR.aviso(G, 'Sem flechas.'); return null; }
    const k = P.drawScale(G), b = def.boca || BAL.boca[def.tiro] || [34, -80], ft = P.feet();
    const x = ft.x + P.face * b[0] * k, y = ft.y + b[1] * k;
    const ang = AR.angulo(G, def), v = def.forte ? BAL.velForte : BAL.vel;
    const it = Object.assign({}, V.itemDef(tipo) || {}, FL()[tipo] || {});
    const w = G.weapon && G.weapon(), wd = w && V.WEAPONS[w.id], af = !!(wd && wd.afinidade && it.elemento && wd.afinidade === it.elemento);
    const mult = (it.mult || 1) * (def.forte ? BAL.multForte : 1) * (af ? BAL.afinidade.dano : 1);
    const f = {
      type: 'flecha_zero', kind: 'flecha_zero', x, y, vx: Math.cos(ang) * v * P.face, vy: Math.sin(ang) * v, t: 0,
      dmg: Math.round(((it.dano || 0) + def.dmg) * mult), fura: (def.forte ? 2 : 1) + (it.fura || 0), hit: new Set(), arma: def.weapon,
      push: def.push * (def.forte ? 1.3 : 0.7) * (it.empurra || 1), stun: def.stun, preso: 0, tipo, fromX: ft.x, afinidade: af,
      vida: def.alcanceTiro ? (def.alcanceTiro * (def.forte ? 1.25 : 1)) / v : BAL.vida,
      rect() { return { x: this.x - 8, y: this.y - 4, w: 16, h: 8 }; },
      update(dt, G2) { AR.passo(this, dt, G2); },
      draw(ctx, cam) { AR.desenha(ctx, this, cam); },
    };
    G.ents.push(f);
    if (V.audio) V.audio.play('swing', { arma: 'nenhuma' });
    if (V.estado) V.estado.emite(G, 'flecha', { tipo, resta: AR.conta(G) });
    const r = AR.conta(G);
    if (r === 0) AR.aviso(G, 'Última flecha.'); else if (r === BAL.poucas) AR.aviso(G, 'Restam ' + r + ' flechas.');
    return f;
  };
  // gente (soldado, duelista, personagem com ator): a prata benta não fere a mais
  AR.ehGente = (e) => { const d = e && e.def; return !!(d && (d.soldado || d.puppet || d.duelo || d.actor || d.humano)); };
  // efeitos da flecha no alvo (chamado no acerto; devolve a lista do que pegou, para os testes)
  AR.aplica = function (G, e, f) {
    const F = FL()[f.tipo]; if (!F || !e || e.dead) return [];
    const pegou = [], TC = V.tecnicas, lista = F.efeito ? (Array.isArray(F.efeito[0]) ? F.efeito : [F.efeito]) : [];
    for (const [tipo, seg, chance] of lista) {
      if (Math.random() >= Math.min(1, chance + (f.afinidade ? BAL.afinidade.chance : 0))) continue;
      let ok = false;
      if (tipo === 'queima') ok = AR.queima(e, seg);
      else if (TC && TC.status) ok = TC.status(G, e, tipo, seg);
      if (ok) pegou.push(tipo);
    }
    if (F.puxa && !e.dead && G.player) { const P = G.player, dx = P.x + P.w / 2 - e.cx(); if (Math.abs(dx) > 40 && !(e.def && (e.def.chefe || e.def.gigante))) { e.vx = Math.sign(dx) * BAL.puxa; pegou.push('puxa'); } }
    if (pegou.length && V.fx) V.fx.emit('smoke', e.cx(), e.y + e.h * 0.4, { n: 4, c: F.cor || '200,200,200' });
    return pegou;
  };
  AR.queima = function (e, seg) {
    if (!e || e.dead) return false;
    const chefe = e.def && e.def.chefe; e.queimaT = Math.max(e.queimaT || 0, chefe ? seg * BAL.queimaChefe : seg); return true;
  };
  AR.passo = function (f, dt, G) {
    f.t += dt;
    if (f.preso > 0) { f.preso -= dt; if (f.preso <= 0) f.gone = true; return; }
    if (f.t > (f.vida || BAL.vida)) { f.gone = true; return; }
    f.vy += BAL.grav * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    const T = V.TILE, tx = Math.floor((f.x + Math.sign(f.vx) * 8) / T), ty = Math.floor(f.y / T);
    if (V.World.tileAt(G.room, tx, ty) === 1 || (G.solids && G.solids().some((s) => V.overlap(f.rect(), s)))) { f.preso = 0.6; f.vx = f.vy = 0; if (V.audio) V.audio.play('land'); return; }
    const r = f.rect();
    for (const e of G.ents) {
      if (f.gone || f.preso > 0) break;
      if (e === f || f.hit.has(e)) continue;
      if ((e.kind === 'quebravel' && !e.st) || e.kind === 'boneco') { if (V.overlap(r, e.rect())) { f.hit.add(e); e.hit(G, { def: { anim: 'flecha', dmg: f.dmg, push: f.push, stun: f.stun }, atk: { kind: 'flecha', hit: f.hit } }); f.fura--; } continue; }
      if (e.type !== 'enemy' || e.dead || !V.overlap(r, e.rect())) continue;
      f.hit.add(e);
      const F = FL()[f.tipo] || {};
      let dmg = Math.max(1, Math.round(f.dmg * G.dmgMul() * (F.sagrada && !AR.ehGente(e) ? F.sagrada : 1)));
      if (V.economia && V.economia.golpe) { const g = V.economia.golpe(G, dmg); dmg = g.d; }
      e.take(G, dmg, f.x - Math.sign(f.vx) * 30, { def: { push: f.push, stun: f.stun, anim: 'flecha', weapon: f.arma }, kind: 'flecha', hit: f.hit });
      f.efeitos = AR.aplica(G, e, f);
      if (V.estado) V.estado.emite(G, 'acertou', { e, dmg, arma: f.arma, flecha: true, tipo: f.tipo });
      if (f.arma) { const w = G.find(f.arma); if (w && w.dur != null && w.uid === (G.weapon() || {}).uid) G.wearWeapon(1); }
      f.fura--;
    }
    if (f.fura <= 0) f.gone = true;
  };
  // imagem da flecha (o mesmo ícone da bolsa); sem ela (carregando), o traço antigo
  const imgs = {};
  AR.img = function (tipo) {
    const src = FL()[tipo] && FL()[tipo].icone; if (!src) return null;
    let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.src = src; }
    return i.naturalWidth ? i : null;
  };
  AR.desenha = function (ctx, f, cam) {
    const x = f.x - cam.x, y = f.y - cam.y, a = Math.atan2(f.vy || 0.0001, f.vx || (f.preso ? 1 : 1));
    ctx.save(); ctx.translate(x, y); ctx.rotate(f.preso > 0 ? (f._a || 0) : (f._a = a));
    if (f.preso > 0) ctx.globalAlpha = Math.min(1, f.preso / 0.3);
    const im = AR.img(f.tipo);
    if (im) {
      // ponta (lado direito do ícone) no ponto da colisão; o resto fica para trás
      const L = BAL.projetil, q = L / im.naturalWidth, h = im.naturalHeight * q;
      ctx.drawImage(im, -L + 8, -h / 2, L, h); f.desenhou = im.src;
    } else {
      ctx.strokeStyle = '#6a5034'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = '#b8b4aa'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(9, -2.5); ctx.lineTo(9, 2.5); ctx.fill();
      ctx.strokeStyle = '#d8d0bc'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-19, -3); ctx.moveTo(-13, 0); ctx.lineTo(-17, -3); ctx.moveTo(-15, 0); ctx.lineTo(-19, 3); ctx.stroke();
      f.desenhou = 'traco';
    }
    ctx.restore();
  };
  // arco nas costas: só nas animações que não trazem arco desenhado (a folha de tiro já tem o seu)
  AR.animTemArco = (anim) => /arco|bow/.test(anim || '');
  AR.desenhaCostas = function (ctx, G, P, anim, frame, x, y, face) {
    if (!G || !AR.eArco(G) || AR.animTemArco(anim) || !V.art || !V.art.zxFrame || !V.equipamento) return false;
    const w = G.weapon(), src = w && V.equipamento.srcArco(w.id); if (!src) return false;
    const i = V.equipamento.iconeArma(w.id), fr = V.art.zxFrame(anim, frame); if (!i || !fr || fr.nx == null) return false;
    const k = P.drawScale(G), L = 64, q = L / Math.max(i.naturalWidth, i.naturalHeight);
    ctx.save(); ctx.translate(x, y); ctx.scale(face * k, k); ctx.translate(fr.nx - 14, fr.ny + 34); ctx.rotate(-0.25);
    ctx.drawImage(i, -i.naturalWidth * q / 2, -i.naturalHeight * q / 2, i.naturalWidth * q, i.naturalHeight * q);
    ctx.restore(); AR.costasVisto = w.id; return true;
  };

  // ---------- disparo no quadro certo (passo do Zero), troca de tipo e queimadura ----------
  AR.instala = function () {
    if (AR._ok) return; AR._ok = true;
    const I = V.input;
    const up = V.Player.prototype.update;
    V.Player.prototype.update = function (dt, G) {
      // troca de flecha: 'guard' com o arco na mão (o arco não apara: a ação estava livre)
      if (G && G.S && !this.dead && !(G.frozen && G.frozen()) && !G.menu && !G.dialog && I && I.pressed('guard') && AR.eArco(G)) AR.troca(G);
      up.call(this, dt, G);
      const a = this.atk;
      if (a && a.def && a.def.disparo != null && !a.atirou && a.t * a.def.fps >= a.def.disparo) { a.atirou = true; if (!this.dead) AR.atira(G, this, a.def); }
    };
    // arco nas costas (antes do corpo: o corpo cobre o que fica atrás)
    const db = V.Player.prototype.drawBody;
    if (db) V.Player.prototype.drawBody = function (ctx, G, anim, frame, x, y, face) {
      try { AR.desenhaCostas(ctx, G, this, anim, frame, x, y, face); } catch (e) { /* desenho opcional */ }
      return db.apply(this, arguments);
    };
    // queimadura: tira vida com o tempo e nunca mata (o golpe final é de Zero), como o veneno de src/tecnicas.js
    const E0 = V.Enemy && V.Enemy.prototype, eu = E0 && E0.update;
    if (eu) E0.update = function (dt, G2) {
      if (this.queimaT > 0 && !this.dead) {
        this.queimaT -= dt; this.hp = Math.max(1, this.hp - Math.max(1, this.maxHp * BAL.queima) * dt);
        if (V.fx && Math.random() < dt * 8) V.fx.emit('smoke', this.cx() + (Math.random() - 0.5) * this.w * 0.6, this.y + this.h * 0.3, { n: 1, c: '255,140,40' });
      }
      return eu.apply(this, arguments);
    };
    // HUD: tipo e contagem (só com o arco na mão)
    if (V.ui && V.ui.draw) {
      const dr = V.ui.draw;
      V.ui.draw = function (ctx, G) { dr.apply(this, arguments); try { AR.hud(ctx, G); } catch (e) { /* HUD nunca derruba o quadro */ } };
    }
    if (V.estado) V.estado.on('entrou', (G2) => { if (G2.S && G2.S.flechaTipo === undefined) G2.S.flechaTipo = 'flecha'; });   // save antigo
  };
  // botão de toque "Flecha" (manda a mesma ação 'guard'): entra na camada de src/toque.js, que lê data-a
  AR.toque = function (G) {
    const raiz = document.getElementById('toque'); if (!raiz) return;
    let b = AR._btn;
    if (!b || !b.isConnected) {
      b = AR._btn = document.createElement('div'); b.className = 'b p fora'; b.textContent = 'Flecha'; b.dataset.a = 'guard'; b.id = 'toque_flecha';
      b.style.right = '30vh'; b.style.bottom = '50vh'; raiz.appendChild(b);
    }
    const ver = !!(G && G.scene === 'play' && !G.dialog && AR.eArco(G));
    if (ver !== AR._btnVer) { AR._btnVer = ver; b.classList.toggle('fora', !ver); }
  };
  AR.hud = function (ctx, G) {
    if (V.toque && V.toque.ativo) AR.toque(G); else if (AR._btnVer) AR.toque(G);
    if (!G || G.scene !== 'play' || G.menu || G.dialog || !G.S || !AR.eArco(G)) return;
    const tipo = AR.proxima(G), n = tipo ? AR.contaTipo(G, tipo) : 0, x = 250, y = 18, im = tipo && AR.img(tipo);
    const rot = n === 0 ? 'sem flechas' : AR.curto(tipo) + ' ' + n;
    ctx.save(); ctx.font = 'bold 12px "Segoe UI", Roboto, Arial, sans-serif';
    const larg = 30 + Math.ceil(ctx.measureText(rot).width) + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, larg, 16);
    if (im) { const q = 24 / im.naturalWidth; ctx.drawImage(im, x + 3, y + 8 - im.naturalHeight * q / 2, 24, im.naturalHeight * q); }
    else {      // imagem ainda carregando: o traço antigo
      ctx.save(); ctx.translate(x + 6, y + 8); ctx.strokeStyle = '#c9b88a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(14, -4); ctx.stroke();
      ctx.fillStyle = '#d8d0bc'; ctx.beginPath(); ctx.moveTo(16, -5); ctx.lineTo(11, -5); ctx.lineTo(14, -1); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.textAlign = 'left'; ctx.font = 'bold 12px "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillStyle = n === 0 ? '#e06050' : n <= BAL.poucas ? '#f0c060' : tipo !== 'flecha' ? '#f0d9a0' : '#e8dcc0';
    ctx.fillText(rot, x + 30, y + 12.5);
    ctx.restore();
    AR.hudVisto = n; AR.hudTipo = tipo; AR.hudTexto = rot;
  };
})((window.V = window.V || {}));
