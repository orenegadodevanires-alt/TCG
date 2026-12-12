(function (V) {
  'use strict';
  // Chefes no estilo MVP (dados em data/chefes.js) e modos dos monstros comuns.
  //  - vida e dano maiores por tipo de luta; o dano vale para tudo o que o chefe solta (golpe, projétil, especial);
  //  - postura: o chefe só se desequilibra quando leva muito dano em pouco tempo (ou na janela de
  //    vulnerabilidade depois de um especial pesado), como nos chefes do Blasphemous;
  //  - fases: rugido, um instante sem levar dano, golpes e especiais mais rápidos, fúria no fim, lacaios;
  //  - "ataque rude" (Ragnarok): Zero fora do alcance por um tempo -> o chefe salta até ele;
  //  - "sente técnica": técnica de Zero por perto encurta a espera do próximo golpe.
  const CH = (V.chefes = {});
  const M = () => V.MVP;
  CH.tipo = (e) => (e && e.def && !e.lacaio ? (e.def.chefe ? 'chefe' : e.def.duelo ? 'duelo' : null) : null);
  CH.init = function (e) {
    if (!e || e._mvp !== undefined) return e && e._mvp;
    const t = M().desligado ? null : CH.tipo(e);
    if (!t) {             // monstro comum (ou lacaio): mais vida (público 16+)
      e._mvp = null; const D = CH.comuns();
      if (D && !e._duro) { e._duro = true; const cheio = e.hp >= e.maxHp; e.maxHp = Math.round(e.maxHp * D.vida); e.hp = cheio ? e.maxHp : Math.round(e.hp * D.vida); }
      return null;
    }
    const c = M().tipos[t], cheio = e.hp >= e.maxHp;
    e.maxHp = Math.round(e.maxHp * c.vida); e.hp = cheio ? e.maxHp : Math.round(e.hp * c.vida);
    e._defBase = e.def;
    e._mvp = { tipo: t, dano: c.dano, postura: c.postura, fase: 0, golpes: [], rude: 0 };
    return e._mvp;
  };
  // monstros comuns mais duros (16+), a partir do Capítulo II: no Capítulo I (tutorial, Zero com 6 anos e
  // começando desarmado) eles ficam como estavam
  CH.comuns = () => { const D = V.DIFICULDADE && V.DIFICULDADE.comuns, G = V.game; if (!D || M().desligado || !G || !G.S || (G.S.step || 0) < (V.DIFICULDADE.comunsDesde || 41)) return null; return D; };
  CH.danoMul = (e) => { const m = e && e._mvp; if (!m) return 1; const f = M().fases[m.fase - 1]; return m.dano * (f ? f.dano : 1); };
  CH.recMul = (e) => { const m = e && e._mvp, f = m && M().fases[m.fase - 1]; return f ? f.recarga : 1; };

  // fase nova: o chefe ruge, fica um instante intocável, acelera e chama lacaios
  CH.entraFase = function (G, e, n) {
    const m = e._mvp, f = M().fases[n - 1]; m.fase = n;
    const b = e._defBase, at = b.attack;
    e.def = Object.assign({}, b, { attack: Object.assign({}, at, { windup: at.windup * f.ritmo, recover: (at.recover || 0.6) * f.ritmo, cooldown: (at.cooldown || 0.5) * f.ritmo }),
      chaseSpeed: (b.chaseSpeed || 100) * (1 + (1 - f.ritmo) * 0.6) });
    e.spMul = f.recarga; e.invMvp = 1.0; e.poiseT = 0;
    G.toast(f.texto); G.shake(0.6); if (V.audio) V.audio.play('growl', { ent: e });
    if (V.fx) { V.fx.emit('dust', e.cx(), e.feetY(), { n: 24, spread: e.w }); V.fx.emit('spark', e.cx(), e.y + e.h * 0.4, { n: 10, c: '255,90,60' }); }
    const P = G.player, dx = P.x + P.w / 2 - e.cx();
    if (Math.abs(dx) < 160 && !P.dead) { P.vx = Math.sign(dx || 1) * 420; P.vy = -220; P.onGround = false; }   // o rugido empurra
    CH.chamaLacaios(G, e);
    if (V.estado) V.estado.emite(G, 'mvp_fase', { e, fase: n });
  };
  CH.chamaLacaios = function (G, e) {
    const L = M().lacaios[e.kind]; if (!L || !V.ENEMIES[L.kind]) return 0;
    const vivos = G.ents.filter((x) => x.type === 'enemy' && !x.dead && x.lacaio === e).length;
    let n = 0;
    for (let i = 0; i < L.n && vivos + n < L.max; i++) {
      const lado = i % 2 ? 1 : -1, x = e.cx() + lado * (e.w / 2 + 60 + i * 30);
      if (!V.World.groundAt(G.room, x, e.feetY() + 2)) continue;
      const l = new V.Enemy({ id: 'lacaio_' + e.kind + '_' + Math.random().toString(36).slice(2, 7), kind: L.kind, tx: x / V.TILE - 0.5, ty: Math.round(e.feetY() / V.TILE) }, G);
      l.lacaio = e; l.noGold = true; l.dropsOv = []; l.emboscada = true; l.surgindo = 0.6; l.state = 'chase';
      G.ents.push(l); n++;
      if (V.fx) V.fx.emit('dust', x, e.feetY(), { n: 10, spread: 30 });
    }
    if (n) G.toast('Lacaios chegam!');
    return n;
  };
  // salto do chefe até Zero (fora do alcance por muito tempo)
  CH.salta = function (G, e) {
    const P = G.player, R = G.room, T = V.TILE, lado = e.cx() < P.x + P.w / 2 ? -1 : 1;
    for (const dist of [110, 170, 60]) {
      const x = P.x + P.w / 2 + lado * dist, pes = P.y + P.h;
      if (x - e.w / 2 < T || x + e.w / 2 > R.w * T - T) continue;
      if (!V.World.groundAt(R, x, pes + 2)) continue;
      let livre = true;
      for (let yy = pes - e.h + 4; yy < pes - 4 && livre; yy += T / 2) for (const xx of [x - e.w / 2 + 4, x, x + e.w / 2 - 4]) if (V.World.tileAt(R, Math.floor(xx / T), Math.floor(yy / T)) === 1) { livre = false; break; }
      if (!livre) continue;
      if (V.fx) V.fx.emit('dust', e.cx(), e.feetY(), { n: 16, spread: e.w });
      e.x = x - e.w / 2; e.y = pes - e.h; e.vx = 0; e.vy = 0; e.face = -lado; e.go('notice'); e.st = 0.3;
      if (V.fx) V.fx.emit('dust', x, pes, { n: 20, spread: e.w }); G.shake(0.5); if (V.audio) V.audio.play('land');
      G.toast('Não há onde se esconder dele.');
      return true;
    }
    return false;
  };

  // ---------- tamanho (Ragnarok) ----------
  CH.tamanho = function (e) {
    const d = (e && e.def) || {}; if (d.tamanho) return d.tamanho;
    if (d.gigante || d.h >= 140 || d.w >= 110) return 'grande';
    if (d.h <= 60) return 'pequeno';
    return 'medio';
  };
  CH.catArma = function (id) {
    const w = id && V.WEAPONS[id]; if (!w) return 'desarmado';
    const T = V.TAMANHO; return T.armas[w.cat] ? w.cat : T.kinds[w.kind] || 'espada';
  };
  CH.modTamanho = (id, tam) => V.TAMANHO.armas[CH.catArma(id)][['pequeno', 'medio', 'grande'].indexOf(tam)] / 100;
  CH.instala = function () {
    if (CH._ok) return; CH._ok = true;
    const G = V.game, E0 = V.Enemy.prototype, MM = V.MOB_MODOS || {}, tem = (lista, k) => (MM[lista] || []).includes(k);
    // vida de chefe/comum ajustada ao nascer (antes de qualquer outro código mexer na vida do monstro)
    const Orig = V.Enemy; function Enemy(ent, G2) { Orig.call(this, ent, G2); CH.init(this); }
    Enemy.prototype = Orig.prototype; Object.assign(Enemy, Orig); V.Enemy = Enemy;
    // de quem é o dano que Zero recebe agora (golpe, projétil ou especial do chefe)
    const fonte = (x) => (x.type === 'enemy' ? x : x.ator && x.ator.type === 'enemy' ? x.ator : x.dono && typeof x.dono === 'object' ? x.dono : x.pai && x.pai.ator ? x.pai.ator : null);
    for (const k of ['bolt', 'projetil', 'especial', 'esp_proj', 'esp_area', 'esp_fx']) {
      const K = V.KINDS[k]; if (!K || !K.update) continue;
      const up = K.update; K.update = function (dt, G2) { const p = G2._fonte; G2._fonte = fonte(this) || p; try { return up.apply(this, arguments); } finally { G2._fonte = p; } };
    }
    const sc = G.scaleDamage; G.scaleDamage = (b) => {
      const f = G._fonte; if (f && f._mvp) return Math.max(1, Math.round(sc(b) * CH.danoMul(f)));
      const D = CH.comuns();
      if (f && f.type === 'enemy' && D) return Math.max(1, Math.round(sc(b) * D.dano));     // comuns batem mais (16+)
      return sc(b);
    };
    // menos cura: comida e água devolvem menos fome e sede; itens de cura devolvem menos vida
    const DF = V.DIFICULDADE || {};
    if (DF.comida) for (const id in V.ITEMS) { const d = V.ITEMS[id]; if (d._duro) continue; d._duro = true;
      if (d.food) d.food = Math.max(1, Math.round(d.food * DF.comida)); if (d.water) d.water = Math.max(1, Math.round(d.water * DF.comida)); }
    if (DF.cura) { const ac = V.acao; V.acao = function (G2, a, ctx) { if (a && !Array.isArray(a) && a.cura) a = Object.assign({}, a, { cura: Math.max(1, Math.round(a.cura * DF.cura)) }); return ac(G2, a, ctx); }; }
    // especiais do chefe saem mais cedo nas fases
    if (V.especiais && V.especiais.comeca) {
      const co = V.especiais.comeca; V.especiais.comeca = function (G2, e, id) {
        const i = co.apply(this, arguments); if (i && e && e._mvp) { const r = CH.recMul(e); if (e.espCd && e.espCd[id]) e.espCd[id] *= r; if (e.espGap) e.espGap *= r; } return i;
      };
    }
    const up = E0.update; E0.update = function (dt, G2) {
      const m = CH.init(this), P = G2.player;
      if (m && !this.dead) {
        if (this.invMvp > 0) this.invMvp -= dt;
        const fr = this.hp / this.maxHp, F = M().fases;
        while (m.fase < F.length && fr < F[m.fase].abaixo) CH.entraFase(G2, this, m.fase + 1);
        // ataque rude: Zero fora do alcance (em cima, embaixo ou atrás de obstáculo) enquanto o chefe está acordado
        const acordado = !/^(dormant|patrol)$/.test(this.state), adx = Math.abs(P.x + P.w / 2 - this.cx()), ady = Math.abs(P.y + P.h - this.feetY());
        const longe = ady > 150 || (adx > Math.max(M().rude.distMin, ((this.def.attack || {}).range || 80) + 80) && Math.abs(this.vx) < 12 && this.state === 'chase');
        m.rude = acordado && longe && !P.dead && !P.escondido ? m.rude + dt : Math.max(0, m.rude - dt * 2);
        if (m.rude > M().rude.seg && this.onGround && this.state !== 'esp' && !this.oculto) { m.rude = 0; CH.salta(G2, this); }
      }
      const p = G2._fonte; G2._fonte = this;
      try { up.call(this, dt, G2); } finally { G2._fonte = p; }
      // coletor: pega item caído no chão por perto (devolve ao morrer)
      if (!this.dead && tem('coletor', this.kind) && /^(patrol|search)$/.test(this.state)) {
        for (const it of G2.ents) if (it.kind === 'item' && it.drop && !it.gone && Math.abs(it.x - this.cx()) < 50 && Math.abs(it.y - this.feetY()) < 60) { it.gone = true; (this.bolsa = this.bolsa || []).push(it.def.item); if (V.fx) V.fx.emit('dust', it.x, it.y, { n: 4 }); }
      }
    };
    const tk = E0.take; E0.take = function (G2, dmg, fromX, atk) {
      const m = CH.init(this);
      // tamanho: o golpe de Zero (arma, técnica) rende conforme a arma e o tamanho do alvo
      if (atk && V.TAMANHO && !atk.pedra && (atk.tecnica || (atk.def && G2.player && G2.player.atk === atk))) {
        const w = G2.weapon && G2.weapon(), arma = atk.tecnica ? w && w.id : atk.def.weapon != null ? (G2.find(atk.def.weapon) || {}).id : atk.kind === 'kick' || /kick/.test(atk.def.anim || '') ? null : w && w.id;   // chute é sempre desarmado
        const tam = CH.tamanho(this), mod = CH.modTamanho(arma, tam);
        if (mod !== 1) { dmg = Math.max(1, Math.round(dmg * mod)); if (mod <= 0.5 && G2.room && G2._avisoTam !== G2.room.id + this.kind) { G2._avisoTam = G2.room.id + this.kind; G2.toast('A arma rende pouco contra algo ' + V.TAMANHO.nomes[tam] + ' (' + Math.round(mod * 100) + '%).'); } }
      }
      if (m && !this.dead) {
        if (this.invMvp > 0) { this.flash = 0.2; return true; }        // rugido de fase: o golpe não entra
        const agora = G2.S.playtime || 0; m.golpes = m.golpes.filter((g) => agora - g.t < 3); m.golpes.push({ t: agora, d: dmg });
        const soma = m.golpes.reduce((s, g) => s + g.d, 0);
        if (soma >= m.postura * this.maxHp) { m.golpes = []; this.poiseT = 0; if (V.fx) V.fx.emit('spark', this.cx(), this.y + this.h * 0.3, { n: 8, c: '255,230,140' }); }
        else this.poiseT = Math.max(this.poiseT || 0, 0.02);      // aguenta o golpe sem parar
      }
      const r = tk.call(this, G2, dmg, fromX, atk);      // o dano já ajustado pelo tamanho
      // ajuda: os do mesmo tipo por perto acordam e vêm
      if (r && !this.dead && tem('ajuda', this.kind)) for (const o of G2.ents) if (o !== this && o.type === 'enemy' && !o.dead && o.kind === this.kind && /^(dormant|patrol|search)$/.test(o.state) && Math.abs(o.cx() - this.cx()) < (MM.raioAjuda || 360)) { o.face = Math.sign(G2.player.x - o.cx()) || 1; o.go('notice'); }
      return r;
    };
    V.estado.on('matou', (G2, d) => {
      const e = d.e; if (!e) return;
      if (e._mvp) for (const l of G2.ents) if (l.lacaio === e && !l.dead) { l.dead = true; l.state = 'dead'; l.deadT = 0; if (V.fx) V.fx.emit('smoke', l.cx(), l.y + l.h / 2, { n: 10 }); }   // os lacaios somem com o chefe
      if (e.bolsa && e.bolsa.length) for (const id of e.bolsa) { const it = V.makeEntity({ type: 'item', id: 'drop_' + Math.random().toString(36).slice(2, 7), item: id, tx: Math.floor(e.cx() / V.TILE), ty: Math.floor(e.feetY() / V.TILE) }, G2); if (it) { it.x = e.cx() + (Math.random() - 0.5) * 30; it.y = e.feetY(); it.drop = true; G2.ents.push(it); } }
    });
    // técnica de Zero: os chefes por perto apertam o passo; os monstros que "sentem" vêm atrás
    V.estado.on('tecnica', (G2) => {
      const P = G2.player, cx = P.x + P.w / 2;
      for (const e of G2.ents) {
        if (e.type !== 'enemy' || e.dead || Math.abs(e.cx() - cx) > M().sente.raio) continue;
        if (e._mvp) { e.cool = 0; e.espGap = Math.min(e.espGap || 0, 0.3); }
        else if (tem('sente', e.kind) && /^(dormant|patrol|search)$/.test(e.state)) { e.face = Math.sign(cx - e.cx()) || 1; e.go('chase'); }
      }
    });
  };
})((window.V = window.V || {}));
