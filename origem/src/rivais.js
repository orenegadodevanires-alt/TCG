(function (V) {
  'use strict';
  // Regras próprias das técnicas novas dos rivais do Coliseu (dados em data/rivais.js), chamadas pela ação
  // 'efeito' dos especiais (src/especiais.js).
  const RV = (V.rivais = {});
  const agora = (G) => (G.S && G.S.playtime) || 0;
  const ESQ_DIST = ['pedra', 'faca_arremessada', 'corte_fantasma', 'dente_areia'];
  const ESQ_AREA = ['tempestade_laminas', 'nevoa_toxica', 'semente_veneno', 'cruz_rubra'];
  RV.copiaDe = (id) => (!id ? null : ESQ_DIST.includes(id) ? 'plagio_distancia' : ESQ_AREA.includes(id) ? 'plagio_area' : 'plagio_golpe');

  V.EFEITOS_ESP = Object.assign(V.EFEITOS_ESP || {}, {
    // Elysia: as runas dela apagam os reforços de técnica de Zero (venenos na lâmina, Lâmina Mortal, Passo Fantasma) e o esconderijo
    apagar_runa(G, inst) {
      const S = G.S, tinha = S.buffs && Object.keys(S.buffs).some((k) => S.buffs[k].ate > agora(G));
      S.buffs = {}; if (G.player.escondido && V.tecnicas) V.tecnicas.aparece(G);
      if (V.fx) V.fx.emit('spark', G.player.x + G.player.w / 2, G.player.y + 30, { n: 12, c: '120,230,140' });
      G.toast(tinha ? 'Elysia apaga as runas: os reforços das técnicas se desfazem.' : 'As runas de Elysia passam por Zero sem achar nada.');
    },
    // Liam: a Cruz de Prata fere quem a invoca
    fere_a_si(G, inst, a) { const e = inst.ator; e.hp = Math.max(1, Math.round(e.hp - e.maxHp * (a.pct || 0.05))); e.flash = 0.4; },
    guarda_distancia(G, inst, a) { inst.ator.guardaDistAte = agora(G) + (a.dur || 6); G.toast('Guarda de Prata: golpes de longe quase não passam.'); },
    // Gareth: Forja Rápida (cânone) acelera tudo o que ele faz; Golpe de Moeda solta moedas
    ritmo(G, inst, a) { const e = inst.ator; e.ritmoAte = agora(G) + (a.dur || 6); e.ritmoMul = a.mul || 1.3; if (a.texto) G.toast(a.texto); },
    moedas(G, inst) { const e = inst.ator; if (V.fx) V.fx.emit('spark', e.cx() + e.face * 70, e.feetY() - 30, { n: 16, c: '240,200,70' }); },
    // Isis: tira a arma da mão de Zero por alguns segundos (a guarda pela frente segura)
    desarmar(G, inst, a) {
      const e = inst.ator, P = G.player, S = G.S, dx = (P.x + P.w / 2 - e.cx()) * e.face;
      if (dx < -10 || dx > (a.dist || 130) || P.dead || P.invuln > 0 || !S.equip) return;
      if (P.guarding && P.face === -e.face) { G.toast('A guarda segura a arma.'); return; }
      S.desarmado = { uid: S.equip, ate: agora(G) + (a.dur || 5) }; S.equip = null;
      G.toast('Isis arranca a arma da mão de Zero! (volta em ' + (a.dur || 5) + ' s)'); if (V.audio) V.audio.play('land');
    },
    // Isis: copia a última técnica que Zero usou
    plagio(G, inst) {
      const e = inst.ator, id = RV.copiaDe(G.S.ultimaTec);
      if (!id) { G.toast('Isis observa. Ainda não viu nenhuma técnica para copiar.'); return; }
      const t = V.TECNICAS && V.TECNICAS[G.S.ultimaTec];
      G.toast('Plágio! Isis copia ' + (t ? t.nome : 'a técnica') + '.');
      if (V.especiais) V.especiais.inicia(G, e, id, { pai: inst });
    },
    // Kael: Lâmina Negra, mais dano por um tempo
    furia(G, inst, a) { const e = inst.ator; e.furiaAte = agora(G) + (a.dur || 8); e.furiaMul = a.mul || 1.4; if (a.texto) G.toast(a.texto); },
  });

  RV.instala = function () {
    if (RV._ok) return; RV._ok = true;
    const G = V.game, E0 = V.Enemy.prototype, P0 = V.Player.prototype;
    V.estado.on('tecnica', (G2, d) => { G2.S.ultimaTec = d.id; });
    // Lâmina Negra no dano do chefe
    if (V.chefes) { const dm = V.chefes.danoMul; V.chefes.danoMul = (e) => dm(e) * (e && e.furiaAte > agora(G) ? e.furiaMul : 1); }
    const sc = G.scaleDamage; G.scaleDamage = (b) => { const f = G._fonte; return f && !f._mvp && f.furiaAte > agora(G) ? Math.round(sc(b) * f.furiaMul) : sc(b); };
    // Forja Rápida: o tempo dele corre mais rápido
    const up = E0.update; E0.update = function (dt, G2) { return up.call(this, this.ritmoAte > agora(G2) ? dt * this.ritmoMul : dt, G2); };
    // Guarda de Prata: técnica de longe quase não passa
    const tk = E0.take; E0.take = function (G2, dmg, fromX, atk) {
      if (this.guardaDistAte > agora(G2) && atk && (atk.tecnica || atk.pedra) && Math.abs(fromX - this.cx()) > 120) { dmg = Math.max(1, Math.round(dmg * 0.3)); if (V.fx) V.fx.emit('spark', this.cx(), this.y + this.h * 0.4, { n: 6, c: '235,235,245' }); }
      return tk.call(this, G2, dmg, fromX, atk);
    };
    // a arma tirada pela Isis volta
    const pu = P0.update; P0.update = function (dt, G2) {
      const S = G2.S, d = S && S.desarmado;
      if (d && agora(G2) >= d.ate) { S.desarmado = null; if (!S.equip && G2.find(d.uid)) { S.equip = d.uid; G2.toast('Zero recupera a arma.'); } }
      return pu.call(this, dt, G2);
    };
  };
})((window.V = window.V || {}));
