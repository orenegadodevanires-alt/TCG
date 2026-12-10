(function (V) {
  'use strict';
  const GRAV = 1800, MAXFALL = 900, JUMPV = 640, WALK = 130, RUN = 215, ACCEL = 1800;
  // Zero de 10 anos (pedido do autor, 14/11: andar rápido demais): a passada desenhada percorre ~105 px/s; a 130 o
  // corpo deslizava à frente dos pés. Andando a 0,82 do normal o pé fica plantado. Corrida não muda.
  const WALK10 = 0.82;
  const COYOTE = 0.1, BUFFER = 0.12, DRAW_SCALE = 0.8;
  // Janelas de dano (em quadros da sheet): o golpe só acerta quando a animação mostra o impacto.
  const ATTACKS = {
    punch: { anim: 'punch', fps: 20, from: 3, to: 5, dmg: 6, reach: 46, hh: 36, oy: 34, push: 140, stun: 0.25 },
    kick:  { anim: 'kick',  fps: 20, from: 4, to: 5, dmg: 9, reach: 64,   // a perna só estende no quadro 4
             hh: 40, oy: 22, push: 260, stun: 0.35 },
  };

  function Player() {
    this.w = 30; this.h = 88;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.face = 1; this.onGround = false;
    this.anim = 'idle'; this.animT = 0; this.frame = 0;
    this.coyote = 0; this.jumpBuf = 0; this.landT = 0; this.prepT = 0;
    this.atk = null; this.hurtT = 0; this.invuln = 0; this.flash = 0;
    this.dead = false; this.deadT = 0; this.dropThrough = 0;
    this.moveSpeed = 0;
  }
  V.Player = Player;
  Player.ATTACKS = ATTACKS;

  Player.prototype.place = function (tx, ty, face) {
    this.x = tx * V.TILE + (V.TILE - this.w) / 2;
    this.y = ty * V.TILE - this.h;
    this.vx = this.vy = 0; this.face = face || 1; this.onGround = false;
    this.atk = null; this.hurtT = 0;
  };
  Player.prototype.rect = function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; };
  Player.prototype.feet = function () { return { x: this.x + this.w / 2, y: this.y + this.h }; };
  Player.prototype.tired = function (S) { return S.hunger < 25 || S.thirst < 20 || S.hp / Math.max(1, S.maxHp) < 0.3; };
  // Ferido: abaixo de 35% de vida o passo fica mais lento, até 55% da velocidade perto de morrer (manca).
  Player.prototype.hurtSlow = function (S) {
    const f = S.hp / Math.max(1, S.maxHp); if (f >= 0.35) return 1;
    return V.lerp(0.55, 1, V.clamp((f - 0.05) / 0.3, 0, 1));
  };
  // Conjunto de sprites de Zero aos 10 anos (arte do autor) e prefixo pela arma empunhada
  // As sheets novas do autor valem para o jogo todo; aos 10 anos entram máscara e cachecol (sheet oficial)
  Player.prototype.uses10 = function (G) { return !!(G && G.S && V.art.z2Frames('idle')); };
  // Skin por classe (src/zero10p.js: V.zero10p.skin -> 'crianca' | 'crianca_mascara' | 'dez'). age10 = skin oficial
  // de 10 anos (Mercenário); mascara = criança com máscara e cachecol por cima (Gatuno). Antes os dois vinham
  // da flag idade10; agora vêm da classe (V.skinZero, Equipe A), com a flag só como reserva.
  Player.prototype.skin = function (G) { return V.zero10p ? V.zero10p.skin(G) : (G && G.S && G.S.flags.idade10 ? 'crianca_mascara' : 'crianca'); };
  Player.prototype.age10 = function (G) { return !!(G && G.S) && this.skin(G) === 'dez'; };
  Player.prototype.mascara = function (G) { return !!(G && G.S) && this.skin(G) === 'crianca_mascara'; };
  Player.prototype.wkind = function (G) {
    const w = G.weapon && G.weapon(); if (!w || !G.canEquip(w.id)) return null;
    const d = V.WEAPONS[w.id]; return d ? d.kind : null;
  };
  const PREFIX = { dagger: 'k_', sword: 's_', improvised: 'c_' };
  // acesso às tiras zero2/zero3 se src/zero4.js (que define V.art.zx*) não estiver carregado
  function zx() {
    const A = V.art; if (A.zxFrames) return;
    A.zxFrames = (a) => (a.indexOf('z3:') === 0 ? A.z3Frames(a.slice(3)) : a.indexOf('z4:') === 0 ? 0 : A.z2Frames(a));
    A.zxMeta = (a) => (a.indexOf('z3:') === 0 ? A.z3Meta(a.slice(3)) : a.indexOf('z4:') === 0 ? null : V.ATLAS2 && V.ATLAS2[a]);
    A.zxFrame = (a, i) => (a.indexOf('z3:') === 0 ? A.z3Frame(a.slice(3), i) : a.indexOf('z4:') === 0 ? null : A.z2Frame(a, i));
  }
  Player.prototype.resolve = function (G, a) {
    if (!this.uses10(G)) return a;
    if (this.age10(G)) return 'z10:' + V.zero10p.traduz(a, 0)[0];             // 10 anos: só a folha oficial
    const CZ = V.combate, Z4 = V.zero4;
    if (Z4) { const r4 = Z4.resolve(G, this, a); if (r4) return r4; }      // Zero 6–8 anos (assets/zero4)
    if (CZ && a === 'guarda') { const cat = CZ.cat(G); if (CZ.usa3(G, cat) && cat !== 'desarmado') { const nm = { adaga: 'd_idle', katar: 't_idle', machado: 'a_idle', lanca: 'l_idle' }[cat] || 'k_idle'; if (V.art.z3Frames(nm)) return 'z3:' + nm; } }
    const p = PREFIX[this.wkind(G)] || '', has = (n) => V.art.z2Frames(n) > 0;
    if (p && a === 'guarda') return has(p + 'idle') ? p + 'idle' : 'guarda';
    if (p && has(p + a)) return p + a;
    if (p && a.indexOf('tired_') === 0 && has(p + a.slice(6))) return p + a.slice(6);   // espada: cansado usa a pose armada, mais lenta
    if (p && a === 'flip' && has(p + 'jump')) return p + 'jump';
    return has(a) ? a : 'idle';
  };

  Player.prototype.take = function (G, dmg, fromX, opts) {
    opts = opts || {};
    if (this.dead || (this.invuln > 0 && !opts.ignoreInvuln)) return false;
    if (G.frenzy > 0) { dmg = Math.ceil(dmg * V.BALANCE.frenzy.takeMul); opts = Object.assign({}, opts, { noStun: true }); }
    else if (G.exaust > 0) dmg = Math.ceil(dmg * V.BALANCE.frenzy.exTake);
    const S = G.S;
    if (this.guarding && fromX != null && ((fromX > this.x + this.w / 2) === (this.face > 0))) {
      // Defesa da Katana Rubi, só pela frente. Aparo perfeito (no instante do bloqueio): anula o golpe
      // e desequilibra quem atacou. Guarda segurada: reduz menos, consome energia; sem energia, a guarda cede.
      const GD = V.BALANCE.guard, parry = (this.guardT || 0) <= GD.janela;
      const custo = parry ? GD.custoParry : GD.custoHit;
      if ((S.energia == null ? 100 : S.energia) >= custo) {
        S.energia -= custo;
        dmg = parry ? 0 : Math.max(1, Math.ceil(dmg * (1 - GD.redHold)));
        opts = Object.assign({}, opts, { noStun: true, silent: true, invuln: parry ? 0.45 : 0.3 });
        this.blockFx = parry ? 0.4 : 0.25; this.parryFx = parry ? 0.4 : 0; V.audio.play(parry ? 'bell' : 'land');
        G.wearWeapon && G.wearWeapon(GD.desgaste); G.shake(parry ? 0.3 : 0.1);
        const bd = this.x + this.w / 2 < fromX ? -1 : 1; this.vx = bd * (parry ? 60 : 120);
        if (parry) {    // quem atacou perde o equilíbrio e abre a guarda
          V.fx.hitStop = Math.max(V.fx.hitStop, 0.07);
          for (const e of G.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - (this.x + this.w / 2)) < 110 && Math.abs(e.feetY() - (this.y + this.h)) < 80) {
            e.flash = 0.35; e.showHp = 3;
            if (e.poiseT > 0) continue;     // duelistas de peso não caem em sequência: a firmeza vale também contra o aparo
            const st = 0.5 * (e.def.stunMul != null ? e.def.stunMul : 1);
            e.go('hurt'); e.stunT = st; e.vx = -bd * 150;
            if (e.def.poise) e.poiseT = st + e.def.poise;
          }
        }
        if (dmg <= 0) { this.invuln = Math.max(this.invuln || 0, 0.45);   // aparo perfeito: a janela de invulnerabilidade prevista
          if (!S.flags.defendeu) { S.flags.defendeu = true; if (V.EVENTS.defendeu) V.EVENTS.defendeu(G); } return true; }
      } else {          // energia no fim: a guarda cede e o golpe entra inteiro
        this.guardBreak = V.BALANCE.guard.quebra; this.guarding = false;
        G.toast('A guarda cedeu.'); V.audio.play('hurt');
      }
      if (!S.flags.defendeu) { S.flags.defendeu = true; if (V.EVENTS.defendeu) V.EVENTS.defendeu(G); }
    }
    S.hp = Math.max(0, S.hp - dmg);
    this.flash = 0.5; V.fx.emit('blood', this.x + this.w / 2, this.y + this.h * 0.45, { n: 4, dir: fromX == null ? 0 : (this.x + this.w / 2 < fromX ? -1 : 1) }); V.fx.impact(G, Math.min(1, dmg / 40));
    if (!opts.silent) V.audio.play('hurt');
    if (!opts.noInvuln) this.invuln = opts.invuln || 1.0;
    if (S.hp <= 0) { this.die(G); return true; }
    if (!opts.noStun) {
      this.hurtT = 0.45; this.atk = null; this.atkBuf = null; this.anim = 'hurt'; this.animT = 0;
      this.comboT = 0; this.combo = 0; this.seq = null; this.carga = null;     // o dano quebra a corrente do combo
      const dir = fromX == null ? -this.face : (this.x + this.w / 2 < fromX ? -1 : 1);
      this.vx = dir * (opts.knock || 220); this.vy = opts.up != null ? opts.up : -260; this.onGround = false;
    }
    return true;
  };

  Player.prototype.die = function (G) {
    this.dead = true; this.deadT = 0; this.anim = 'death'; this.animT = 0; this.atk = null;
    this.atkBuf = null; this.comboT = 0; this.combo = 0; this.seq = null; this.carga = null;
    G.S.hp = 0; V.audio.play('death');
  };

  Player.prototype.update = function (dt, G) {
    const I = V.input, S = G.S; this._dt = dt;
    this.comboT = Math.max(0, (this.comboT || 0) - dt); if (this.comboT <= 0 && !this.atk) this.combo = 0;
    if (this.atkBuf) { this.atkBuf.t -= dt; if (this.atkBuf.t <= 0) this.atkBuf = null; }
    if (!this.onGround) this.airT = (this.airT || 0) + dt;
    this.invuln = Math.max(0, this.invuln - dt); this.dashT = Math.max(0, (this.dashT || 0) - dt); this.shadowT = Math.max(0, (this.shadowT || 0) - dt);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    if (V.combos && V.combos.update) V.combos.update(dt);
    this.dropThrough = Math.max(0, this.dropThrough - dt);
    this.dropFlag = this.dropThrough > 0;
    this.animT += dt;

    const frozen = G.frozen();            // diálogos, menus e cenas assumem o controle
    // pulo apertado no fim de um golpe ou do tranco fica guardado (BUFFER) e sai no primeiro quadro livre
    if (!this.dead && (this.atk || this.hurtT > 0)) { if (!frozen && I.pressed('jump')) this.jumpBuf = BUFFER; else this.jumpBuf = Math.max(0, (this.jumpBuf || 0) - dt); }
    this.guarding = false; this.blockFx = Math.max(0, (this.blockFx || 0) - dt);
    this.parryFx = Math.max(0, (this.parryFx || 0) - dt); this.guardBreak = Math.max(0, (this.guardBreak || 0) - dt);
    let want = 0;
    const tired = this.tired(S);

    if (this.dead) {
      this.deadT += dt;
      this.vx *= Math.pow(0.001, dt);
    } else if (this.hurtT > 0) {
      this.hurtT -= dt;
      if (!frozen && (I.pressed('punch') || I.pressed('kick'))) this.atkBuf = { kind: I.pressed('punch') ? 'punch' : 'kick', t: Math.max(0.26, this.hurtT + 0.1) };   // vale até o fim do tranco
      if (this.hurtT <= 0) {
        this.anim = 'idle'; this.animT = 0;
        if (this.atkBuf && this.atkBuf.t > 0 && this.onGround) { const k = this.atkBuf.kind; this.atkBuf = null; this.startAttack(k, G.attackDef(k, this)); }
      }
    } else if (this.atk && this.atk.def.especial) {    // golpe especial (Frenesi Absoluto): fases próprias (src/combate_zero.js)
      if (!frozen) this.atk.def.especial.passo(dt, G, this, this.atk);
    } else if (this.atk && !def0Ok(this, frozen, dt)) {
      // golpe interrompido por mudança de estado (saiu do chão sem ser golpe aéreo; diálogo/cena): sem encadear
      this.atk = null; this.atkBuf = null; this.comboT = 0; this.seq = null;
    } else if (this.atk) {
      const a = this.atk, def = a.def;
      if (!frozen && (I.pressed('punch') || I.pressed('kick'))) {
        const k = I.pressed('punch') ? 'punch' : 'kick';
        // combos dos nomes das pastas (src/zero4.js): a janela de entrada é o golpe inteiro; vale o PRIMEIRO
        // aperto (apertar de novo no mesmo golpe não registra duas vezes)
        if (def.janelaLonga) { if (!this.atkBuf) this.atkBuf = { kind: k, t: 99 }; }
        else this.atkBuf = { kind: k, t: 0.26 };   // o golpe apertado no fim da animação não se perde
      }
      a.t += dt;
      this.vx *= Math.pow(def.air ? 0.4 : 0.0005, dt);
      if (def.lunge && a.t * def.fps >= 2 && a.t * def.fps < 5) this.vx = this.face * def.lunge;   // estocada avança
      // combo (src/combos.js): o aperto guardado sai já na recuperação, depois do último quadro de contato
      const corta = def.encadeia != null && this.atkBuf && this.atkBuf.t > 0 && !frozen && this.onGround && a.t * def.fps >= def.encadeia;
      if (a.t * def.fps >= (def.n || 8) || corta || (def.air && this.onGround && a.t > 0.12)) {
        this.atk = null; this.comboT = def.janela || 0.42;
        if (this.atkBuf && this.atkBuf.t > 0 && !frozen && this.onGround && !this.guarding) {   // encadeia na hora
          const k = this.atkBuf.kind; this.atkBuf = null; this.startAttack(k, G.attackDef(k, this));
        }
      }
    } else if (!frozen) {
      if (I.down('left')) want -= 1;
      if (I.down('right')) want += 1;
      const running = I.down('run') && !tired;
      const gw = G.weapon(), GD = V.BALANCE.guard;
      this.guarding = !!(I.down('guard') && gw && V.WEAPONS[gw.id] && V.WEAPONS[gw.id].guard && this.onGround && this.guardBreak <= 0 && S.energia > 0);
      if (this.guarding) {      // segurar a guarda cansa: a energia escoa e, no fim, ela cede
        this.guardT = (this.guardT || 0) + dt;
        if (this.guardT > GD.janela) S.energia = Math.max(0, S.energia - GD.custoSeg * dt);
        if (S.energia <= 0) { this.guarding = false; this.guardBreak = GD.quebra; G.toast('A guarda cedeu.'); }
      } else this.guardT = 0;
      let top = (running ? RUN : WALK * (V.zero10p && V.zero10p.ativo && V.zero10p.ativo(G) ? WALK10 : 1)) * Math.min(tired ? 0.8 : 1, this.hurtSlow(S)) * (G.speedMul || 1) * (V.economia ? V.economia.velocidade(S) : 1) * (this.guarding ? 0.35 : 1);
      const target = want * top;
      const acc = ACCEL * dt * (this.onGround ? 1 : 0.7);
      if (this.vx < target) this.vx = Math.min(target, this.vx + acc); else if (this.vx > target) this.vx = Math.max(target, this.vx - acc);
      if (want) this.face = want;
      this.running = running && want !== 0;
      const OR = V.BALANCE.origami;
      // (o botão Origami não dá mais o Passo Sombrio direto: abre a seleção de técnicas, src/origami.js; o Passo
      //  Sombrio virou uma técnica equipável, executada pelo botão Técnica)
      if (this.dashT > 0) this.vx = this.face * OR.dash;

      if (I.pressed('jump')) this.jumpBuf = BUFFER;
      this.jumpBuf = Math.max(0, this.jumpBuf - dt);
      if (this.jumpBuf > 0 && (this.onGround || this.coyote > 0)) {
        if (I.down('down') && this.onGround && this.standingOnOneWay(G)) { this.dropThrough = 0.25; this.y += 2; this.jumpBuf = 0; this.coyote = 0; }   // desce da plataforma; o aperto não vira pulo no quadro seguinte
        else {
          this.vy = -JUMPV * (tired ? 0.9 : 1); this.onGround = false; this.coyote = 0; this.jumpBuf = 0;
          this.prepT = 0.08; V.audio.play('jump'); this.airT = 0;
          this.flipJump = Math.abs(this.vx) > 180 && !tired;      // salto correndo vira mortal
        }
      }
      this.jumpHeld = I.down('jump');

      if (this.onGround && !this.guarding) {
        if (I.pressed('punch')) this.startAttack('punch', G.attackDef('punch', this));
        else if (I.pressed('kick')) this.startAttack('kick', G.attackDef('kick', this));
        else if (this.atkBuf && this.atkBuf.t > 0) { const k = this.atkBuf.kind; this.atkBuf = null; this.startAttack(k, G.attackDef(k, this)); }
      } else if (!this.onGround && (I.pressed('punch') || I.pressed('kick'))) {
        const d = this.uses10(G) ? G.attackDef('air', this) : null;
        if (d) this.startAttack('air', d);
        else this.atkBuf = { kind: I.pressed('punch') ? 'punch' : 'kick', t: 0.26 };     // sem golpe no ar: sai ao pousar
      }
    } else {
      this.vx *= Math.pow(0.0001, dt);
    }

    // física
    const wasGround = this.onGround, preVy = this.vy;
    // Gravidade com forma de arco (o alcance máximo do salto não muda, os vãos continuam iguais):
    //  - soltou o botão subindo: freia rápido, mas sem tranco (salto curto liso);
    //  - segurando, perto do topo: um respiro no ar, para mirar a aterrissagem.
    let g = GRAV;
    if (!this.onGround && !this.dead && !frozen) {
      if (this.vy < 0 && !this.jumpHeld && !this.atk) g *= 2.3;
      else if (this.jumpHeld && Math.abs(this.vy) < 95) g *= 0.62;
    }
    this.vy = Math.min(MAXFALL, this.vy + g * dt);
    this.onGround = false;
    this.dropThrough > 0 ? (this.dropThrough = this.dropThrough) : 0;
    const body = this;
    body.dropThrough = this.dropFlag;
    V.World.move(body, this.vx * dt, this.vy * dt, G.room, G.solids());
    body.dropThrough = this.dropFlag ? 0.1 : 0;
    if (this.onGround) this.coyote = COYOTE; else this.coyote = Math.max(0, this.coyote - dt);
    if (!wasGround && this.onGround && preVy > 330) { this.landT = Math.abs(this.vx) > 150 ? 0.07 : 0.16;   // correndo, a aterrissagem não trava a passada
      V.audio.play('land'); V.fx.emit('dust', this.x + this.w / 2, this.y + this.h, { n: preVy > 600 ? 10 : 5, spread: 26, c: G.room.tileset === 'stone' ? '120,116,110' : null }); if (preVy > 600) G.shake(0.2); }
    this.stepT = (this.stepT || 0) - dt;
    // pegadas: a marca pequena de um pé descalço de criança, que o vento apaga
    if (this.onGround && Math.abs(this.vx) > 25 && !this.dead && (this.pegT = (this.pegT || 0) - dt) <= 0) {
      this.pegT = Math.abs(this.vx) > 170 ? 0.17 : 0.3;
      const areia = G.room.tileset === 'sand' || G.room.tileset === 'grass';
      // ferido de verdade, a pegada sai de sangue: o rastro conta a história e chama o que caça
      const sangra = G.S.hp / Math.max(1, G.S.maxHp) < 0.35;
      if (areia || G.room.torchMode || sangra) V.fx.emit('pegada', this.x + this.w / 2 - Math.sign(this.vx) * 6, this.y + this.h, { s: sangra ? 9 : 8, face: this.face, c: sangra ? '110,12,14' : (areia ? '70,48,28' : '26,22,20') });
      if (sangra && Math.random() < 0.5) V.fx.emit('drip', this.x + this.w / 2, this.y + this.h - 12, { n: 1, c: '120,14,18' });
    }
    if (this.onGround && Math.abs(this.vx) > 170 && this.stepT <= 0 && !this.dead) { this.stepT = 0.13; V.fx.emit('dust', this.x + this.w / 2 - Math.sign(this.vx) * 10, this.y + this.h, { n: 1, spread: 8, vx: -this.vx * 0.15, c: G.room.tileset === 'stone' ? '120,116,110' : null }); }
    if (this.dashT > 0) { this.ghostT = (this.ghostT || 0) - dt; if (this.ghostT <= 0) { this.ghostT = 0.03; (this.ghosts = this.ghosts || []).push({ x: this.x, y: this.y, face: this.face, anim: this.anim, frame: this.frame, a: 0.5 }); V.fx.emit('smoke', this.x + this.w / 2, this.y + this.h * 0.6, { n: 1, c: '30,12,48' }); } }
    if (this.ghosts) { for (const gh of this.ghosts) gh.a -= dt * 2.2; this.ghosts = this.ghosts.filter((gh) => gh.a > 0); }
    this.landT = Math.max(0, this.landT - dt);
    this.prepT = Math.max(0, this.prepT - dt);
    this.moveSpeed = Math.abs(this.vx);

    if (this.y > G.room.h * V.TILE + 240 && !this.dead) this.take(G, 999, null, { silent: true, ignoreInvuln: true });   // o abismo mata mesmo piscando (Passo Sombrio, golpe recente)

    this.pickAnim(tired);
    this.stepScarf(G);
  };

  // o golpe em curso continua válido? (fora do chão por mais de 0,1 s sem ser golpe aéreo, ou jogo parado
  // por diálogo/cena: interrompe). O Frenesi tem as fases próprias.
  function def0Ok(P, frozen, dt) {
    const d = P.atk.def; if (d.especial || d.air || d.gesto || d.carga) return true;
    P.semChao = P.onGround ? 0 : (P.semChao || 0) + dt;
    if (P.semChao > 0.1) return false;
    if (frozen && d.combo) { P.atkBuf = null; }
    return true;
  }

  Player.prototype.standingOnOneWay = function (G) {
    const tx = Math.floor((this.x + this.w / 2) / V.TILE), ty = Math.floor((this.y + this.h + 2) / V.TILE);
    return V.World.tileAt(G.room, tx, ty) === 2;
  };

  Player.prototype.startAttack = function (kind, def) {
    if (def && def.bloqueado) return;                    // ex.: arco sem flecha (src/arco.js avisa)
    this.combo = (this.comboT > 0 ? (this.combo || 0) + 1 : 0); this.comboT = 0;
    this.seq = (def && def.seq) || [kind]; if (this.atkBuf && this.atkBuf.t > 1) this.atkBuf = null;
    this.atk = { kind, t: 0, hit: new Set(), def: def || ATTACKS[kind] };
    this.semChao = 0;
    this.animT = 0; if (!V.combate) V.audio.play('swing');
  };

  // Golpe não atravessa parede: corta a caixa de dano na primeira parede (tile sólido ou porta fechada)
  // entre quem golpeia (ox, o centro do corpo) e a ponta do golpe. Testa o meio e o alto da caixa e vale a
  // linha mais livre: um degrau baixo à frente não come o golpe em quem está em cima dele; parede inteira sim.
  // Vale para Zero, para os monstros (src/enemy.js) e para as técnicas de longe (src/tecnicas.js).
  // Devolve null se a parede cobre a caixa toda.
  Player.cortaParede = function (G, hb, ox) {
    if (!hb || !G || !G.room) return hb;
    const T = V.TILE, R = G.room;
    const dir = hb.x + hb.w / 2 >= ox ? 1 : -1, fim = dir > 0 ? hb.x + hb.w : hb.x;
    const sem = R._semColisao || (V.World.rampas(R), R._semColisao);
    const sol = G.solids ? G.solids() : null;
    const linha = (y) => {          // onde a parede começa nesta altura (null: caminho livre)
      const ty = Math.floor(y / T); let parede = null;
      const t0 = Math.floor(ox / T), t1 = Math.floor((fim - dir * 0.001) / T);
      for (let tx = t0; dir > 0 ? tx <= t1 : tx >= t1; tx += dir) {
        if (tx < 0 || tx >= R.w) { parede = dir > 0 ? R.w * T : 0; break; }
        if (V.World.tileAt(R, tx, ty) === 1 && !(sem && sem.has(tx * 1000 + ty))) { parede = dir > 0 ? tx * T : (tx + 1) * T; break; }
      }
      if (sol) for (const s of sol) {
        if (y < s.y || y > s.y + s.h) continue;
        const lim = parede == null ? fim : parede;
        if (dir > 0 ? (s.x + s.w > ox && s.x < lim) : (s.x < ox && s.x + s.w > lim)) parede = dir > 0 ? Math.max(ox, s.x) : Math.min(ox, s.x + s.w);
      }
      return parede;
    };
    let parede = null;
    for (const y of [hb.y + hb.h / 2, hb.y + hb.h * 0.2]) {
      const p = linha(y); if (p == null) return hb;
      parede = parede == null ? p : dir > 0 ? Math.max(parede, p) : Math.min(parede, p);
    }
    const out = Object.assign({}, hb);
    if (dir > 0) out.w = Math.min(hb.x + hb.w, parede) - hb.x;
    else { const x1 = hb.x + hb.w, x0 = Math.max(hb.x, parede); out.x = x0; out.w = x1 - x0; }
    return out.w > 0 ? out : null;
  };

  // Retorna o retângulo de dano ativo (ou null). Só existe nos quadros de impacto da animação.
  Player.prototype.hitbox = function () {
    if (!this.atk || this.dead) return null;
    const def = this.atk.def, G = V.game, ox = this.x + this.w / 2;
    if (def.especial) return Player.cortaParede(G, def.especial.hitbox(this, this.atk), ox);
    const f = Math.floor(this.atk.t * def.fps);
    if (def.janelas) {          // golpe com várias batidas: cada janela acerta de novo o mesmo alvo
      const j = def.janelas.findIndex((w) => f >= w[0] && f <= w[1]); if (j < 0) return null;
      if (this.atk.janela !== j) { this.atk.janela = j; this.atk.hit = new Set(); }
    } else if (f < def.from || f > def.to) return null;
    if (def.area) {             // impacto no chão (lança: mergulho): pega dos dois lados, sem corte de parede
      return { x: this.x + this.w / 2 - def.reach, y: this.y + this.h - def.oy - def.hh, w: def.reach * 2, h: def.hh, def, atk: this.atk };
    }
    const x = this.face > 0 ? this.x + this.w : this.x - def.reach;
    // golpe de chão alcança um pouco abaixo dos pés: a criatura baixa logo depois de um degrau (um bloco abaixo)
    // não fica intocável enquanto bate em Zero (com os predadores ela vem até a beira do degrau)
    const desce = this.onGround && !def.air ? def.oy + 26 : 0;
    return Player.cortaParede(G, { x, y: this.y + this.h - def.oy - def.hh, w: def.reach, h: def.hh + desce, def, atk: this.atk }, ox);
  };

  Player.prototype.pickAnim = function (tired) {
    const G = V.game;
    if (this.uses10(G)) return this.pickAnim10(G, tired);
    let a = 'idle', t = this.animT;
    if (this.dead) a = 'death';
    else if (this.hurtT > 0) a = 'hurt';
    else if (this.atk) { a = this.atk.def.anim; t = this.atk.t; }
    else if (!this.onGround) a = 'jump';
    else if (Math.abs(this.vx) > 150 && this.running) a = tired ? 'tired_run' : 'run';
    else if (Math.abs(this.vx) > 8) a = tired ? 'tired_walk' : 'walk';
    else a = tired ? 'tired_idle' : 'idle';
    if (a !== this.anim) { this.anim = a; if (!this.atk && a !== 'hurt') this.animT = 0; t = this.animT; }
    const n = V.art.zeroFrames(a) || 1, meta = V.ATLAS[a];
    let fps = meta ? meta.fps : 10;
    if (this.atk) fps = this.atk.def.fps;
    if (a === 'walk' || a === 'tired_walk') fps = 6 + Math.abs(this.vx) / 130 * 4;
    if (a === 'run' || a === 'tired_run') fps = 12;
    if (a === 'jump') {
      const vy = this.vy;
      this.frame = this.prepT > 0 ? 2 : vy < -180 ? 3 : vy < 120 ? 4 : 5;
      if (this.landT > 0) this.frame = this.landT > 0.08 ? 6 : 7;
    } else if (meta && !meta.loop) {
      this.frame = Math.min(n - 1, Math.floor(t * fps));
      if (a === 'hurt') this.frame = Math.min(n - 1, Math.floor(this.animT * 14));
      if (a === 'death') this.frame = Math.min(n - 1, Math.floor(this.animT * 7));
    } else this.frame = Math.floor(t * fps) % n;
  };

  // Zero aos 10 anos: animações por arma; salto por fase do voo; mortal ao saltar correndo; defesa com a katana
  Player.prototype.pickAnim10 = function (G, tired) {
    zx();
    if (V.zero10p && this.age10(G)) return V.zero10p.pickAnim(G, this, tired);   // skin oficial de 10 anos
    let a = 'idle', t = this.animT, fixed = -1;
    const ground = this.onGround;
    if (this.dead) a = 'death';
    else if (this.hurtT > 0) a = 'hurt';
    else if (this.atk) { a = this.atk.def.anim; t = this.atk.t; }
    else if (this.guarding || this.blockFx > 0) { a = 's_defesa'; fixed = this.blockFx > 0 ? 3 : 2; }
    else if (!ground || this.landT > 0) a = this.flipJump ? 'flip' : 'jump';
    else if (Math.abs(this.vx) > 150 && this.running) a = tired ? 'tired_run' : 'run';
    else if (Math.abs(this.vx) > 8) a = tired ? 'tired_walk' : 'walk';
    else a = tired ? 'tired_idle' : (G.arenaFight || this.comboT > 0 ? 'guarda' : 'idle');
    if (!this.atk && fixed < 0) a = this.resolve(G, a);
    if (a !== this.anim) { this.anim = a; if (!this.atk && a.indexOf('hurt') < 0) this.animT = 0; t = this.animT; }
    const n = V.art.zxFrames(a) || 1, meta = V.art.zxMeta(a) || {};
    let fps = meta.fps || 10;
    if (this.atk) fps = this.atk.def.fps;
    const sp = Math.abs(this.vx);
    if (meta.px_quadro && !this.atk && fixed < 0) {
      // Zero 6–8 anos: a passada acompanha o chão (pé de apoio parado): quadros por segundo = velocidade /
      // deslocamento do pé por quadro; a fase acumula (mudar a velocidade não pula quadro)
      const q = meta.px_quadro * this.drawScale(G);
      this.ciclo = ((this.ciclo || 0) + (this._dt || 0) * Math.max(sp, 25) / q) % n;
      this.frame = Math.floor(this.ciclo) % n; return;
    }
    if (/walk$/.test(a)) fps = (a.indexOf('tired') >= 0 ? 4.5 : 6) + sp / 130 * 4;
    if (/run$/.test(a)) fps = a.indexOf('tired') >= 0 ? 9 : 13;
    if (/idle$/.test(a) || a === 'guarda') fps = (meta.fps || 7) * (a.indexOf('tired') >= 0 ? 0.8 : 1);
    if (fixed >= 0) { this.frame = Math.min(n - 1, fixed); return; }
    if (/jump$/.test(a) && !this.atk) {
      const vy = this.vy;
      this.frame = this.prepT > 0 ? 2 : vy < -180 ? 3 : vy < 120 ? 4 : 5;
      if (this.landT > 0) this.frame = this.landT > 0.08 ? 6 : 7;
    } else if (/flip$/.test(a) && !this.atk) {
      const vy = this.vy;
      if (this.landT > 0) this.frame = 7;
      else if (this.prepT > 0) this.frame = 1;
      else if (vy < -330) this.frame = 2;
      else if (vy < -60) this.frame = 3;
      else if (vy < 150) this.frame = 4;
      else if (vy < 380) this.frame = 5;
      else this.frame = 6;
    } else if (a === 'hurt' || a === 's_hurt') this.frame = Math.min(n - 1, Math.floor(this.animT * 14));
    else if (a === 'death') this.frame = Math.min(n - 1, Math.floor(this.animT * 7));
    else if (this.atk || meta.loop === false) this.frame = Math.min(n - 1, Math.floor(t * fps));
    else this.frame = Math.floor(t * fps) % n;
  };
  Player.prototype.blade = function (G) {   // lâmina de aço quando a espada não é a Katana Rubi
    const w = G.weapon && G.weapon(); return !!(w && V.WEAPONS[w.id] && V.WEAPONS[w.id].kind === 'sword' && w.id !== 'katana_rubi');
  };
  // 10 anos = 103 px (assets/zero10p é recortado para 0.8); criança (6 anos) = 96 px; Gatuno (8 anos, a mesma
  // criança de máscara) um pouco maior, ~99 px
  Player.prototype.drawScale = function (G) { const s = this.skin(G); return DRAW_SCALE * (s === 'dez' ? 1 : s === 'crianca_mascara' ? 0.96 : 0.93); };
  // Cauda do cachecol vermelho (a partir da etapa 29): corrente com inércia presa ao pescoço do quadro atual
  Player.prototype.scarfAnchor = function (G) {
    zx();
    const f = V.art.zxFrame(this.anim, this.frame); if (!f || f.nx == null) return null;
    const k = this.drawScale(G), ft = this.feet();
    // Gatuno: a cauda sai do nó da faixa pintada no pescoço (antes saía do ponto do pescoço, solta do pano)
    const no = this.mascara(G) && V.art.noCachecol && V.art.noCachecol(this.anim, this.frame);
    if (no) return { x: ft.x + no[0] * k * this.face, y: ft.y + no[1] * k, k };
    return { x: ft.x + f.nx * k * this.face, y: ft.y + f.ny * k, k };
  };
  Player.prototype.stepScarf = function (G) {       // física no update (a 60 Hz), desenho só lê
    // cauda do cachecol: história (flag cachecol) ou Gatuno; aos 10 o cachecol já está desenhado na folha oficial
    if (!(G.S.flags.cachecol || this.mascara(G)) || this.age10(G) || !this.uses10(G) || this.dead) { this.scarf = null; return; }
    const an = this.scarfAnchor(G); if (!an) return;
    const N = 9, L = 3.4;
    if (!this.scarf || Math.hypot(this.scarf[0].x - an.x, this.scarf[0].y - an.y) > 60) { this.scarf = []; this.scA = { x: an.x, y: an.y }; for (let i = 0; i < N; i++) this.scarf.push({ x: an.x - this.face * i * L, y: an.y + i * 1.5, px: an.x - this.face * i * L, py: an.y + i * 1.5 }); }
    const S = this.scarf, t = G.time || 0, wind = -this.vx * 0.006 - this.face * 0.1 + Math.sin(t * 2.3) * 0.08 + (G.room.wind || 0) * 0.25;
    this.scA.x = V.lerp(this.scA.x, an.x, 0.45); this.scA.y = V.lerp(this.scA.y, an.y, 0.45);   // âncora suavizada (o pescoço muda de quadro a quadro)
    S[0].x = this.scA.x; S[0].y = this.scA.y; S[0].px = S[0].x; S[0].py = S[0].y;
    for (let i = 1; i < N; i++) { const p = S[i], vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86; p.px = p.x; p.py = p.y; p.x += vx + wind * (0.4 + i * 0.1) + Math.sin(t * 6 + i * 0.9) * 0.06 * i; p.y += vy + 0.5 - this.vy * 0.0012; }
    for (let it = 0; it < 4; it++) for (let i = 1; i < N; i++) { const a = S[i - 1], b = S[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, q = (d - L) / d; b.x -= dx * q; b.y -= dy * q; }
  };
  // Cauda do cachecol vermelho (a partir da etapa 29), atrás do corpo
  Player.prototype.drawScarf = function (ctx, G, cam) {
    const S = this.scarf; if (!S) return;
    const k = this.drawScale(G);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < S.length; i++) {      // tecido afinando para a ponta, com sombra embaixo
      const a = S[i - 1], b = S[i], w = (3.6 - i * 0.32) * k;
      ctx.strokeStyle = '#4a0a0e'; ctx.lineWidth = w + 1.2; ctx.beginPath(); ctx.moveTo(a.x - cam.x, a.y - cam.y + 0.6); ctx.lineTo(b.x - cam.x, b.y - cam.y + 0.6); ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#8e161c' : '#a01c22'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x - cam.x, a.y - cam.y); ctx.lineTo(b.x - cam.x, b.y - cam.y); ctx.stroke();
    }
    ctx.restore();
    if (!this.age10(G)) { const a = S[0]; ctx.fillStyle = '#8e161c'; ctx.beginPath(); ctx.ellipse(a.x - cam.x, a.y - cam.y + 1, 5 * k, 2.6 * k, 0, 0, Math.PI * 2); ctx.fill(); }
  };
  Player.prototype.drawBody = function (ctx, G, anim, frame, x, y, face, flash) {
    const CZ = V.combate;
    if (V.zero10p && this.age10(G)) {          // 10 anos: tudo pela folha oficial (o que vier com nome antigo é traduzido)
      const tr = V.zero10p.traduz(anim, frame);
      if (V.art.drawZero10(ctx, tr[0], tr[1], x, y, face, this.drawScale(G), flash)) { this.armaNoCorpo(ctx, G, x, y, face, tr[1]); return; }
      return;
    }
    if (anim.indexOf('z4:') === 0 && V.art.drawZero4 && V.art.drawZero4(ctx, anim.slice(3), frame, x, y, face, this.drawScale(G), flash, { mascara: this.mascara(G), glow: CZ && CZ.ativo(G) ? 1.4 : 1 })) { this.armaNoCorpo(ctx, G, x, y, face, frame); return; }
    if (CZ && anim.indexOf('z3:') === 0 && V.art.drawZero3(ctx, anim.slice(3), frame, x, y, face, this.drawScale(G), flash, { arma: CZ.asset(G), glow: CZ.ativo(G) ? 1.5 : 1, mascara: this.mascara(G) })) return;
    if (CZ && CZ.asset(G) && this.uses10(G) && anim.indexOf('z4:') !== 0) {         // arma do catálogo nas costas enquanto anda, pula ou espera
      const fr = V.art.z2Frame(anim, frame);
      if (fr && fr.nx != null) { const k = this.drawScale(G); ctx.save(); ctx.translate(x, y); ctx.scale(face * k, k); V.art.desenhaArmaNaMao(ctx, CZ.asset(G), fr.nx - 10, fr.ny + 6, 1.95, 62); ctx.restore(); }
    }
    if (this.uses10(G) && V.art.drawZero2(ctx, anim, frame, x, y, face, this.drawScale(G), flash, { aco: this.blade(G), glow: G.frenzy > 0 ? 1.4 : 1, mask: this.mascara(G) })) return;
    V.art.drawZero(ctx, V.ATLAS[anim] ? anim : 'idle', frame, x, y, face, DRAW_SCALE, flash);
  };

  // chute do combo híbrido com a arma curta na mão (src/combos.js)
  Player.prototype.armaNoCorpo = function (ctx, G, x, y, face, frame) {
    if (!this.atk || !this.atk.def || !this.atk.def.corpo || !V.combos || this._fantasma) return;
    const k = this.drawScale(G); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(face * k, k);
    V.combos.armaNoCorpo(ctx, G, this, frame); ctx.restore();
  };
  Player.prototype.draw = function (ctx, cam) {
    const f = this.feet(); V.art.skin10 = !!(V.game && V.game.S && this.age10(V.game));
    const blink = this.invuln > 0 && !this.dead && Math.floor(this.invuln * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.55;
    const G0 = V.game;
    const CZ = V.combate, fa = G0 && CZ && CZ.ativo(G0);
    if (fa) CZ.desenhaAuraAtras(ctx, G0, f.x - cam.x, f.y - cam.y, this.drawScale(G0));
    else if (G0 && G0.frenzy > 0) V.art.drawAura(ctx, f.x - cam.x, f.y - cam.y, 92, 'dragao', G0.S.playtime, 1);
    else if (this.shadowT > 0) V.art.drawAura(ctx, f.x - cam.x, f.y - cam.y, 92, 'sombra', G0 ? G0.S.playtime : 0, Math.min(1, this.shadowT / 0.35));
    if (this.ghosts && this.ghosts.length) {      // rastro do Passo Sombrio
      const keep = ctx.globalAlpha; ctx.filter = 'brightness(0.18) saturate(0)';
      this._fantasma = true;
      for (const gh of this.ghosts) { ctx.globalAlpha = Math.max(0, gh.a) * 0.7; this.drawBody(ctx, G0, gh.anim, gh.frame, gh.x + this.w / 2 - cam.x, gh.y + this.h - cam.y, gh.face, 0); }
      this._fantasma = false;
      ctx.filter = 'none'; ctx.globalAlpha = keep;
    }
    {   // movimento vivo: inclina ao correr, estica no salto, achata no pouso, respira parado
      const px = f.x - cam.x, py = f.y - cam.y; let lean = 0, sx = 1, sy = 1;
      if (!this.dead) {
        if (this.onGround && Math.abs(this.vx) > 150 && !this.uses10(G0)) lean = V.clamp(this.vx / 420, -1, 1) * 0.07;
        if (!this.onGround && this.vy < -250) { sx = 0.95; sy = 1.07; } else if (!this.onGround && this.vy > 380) { sx = 0.96; sy = 1.05; }
        if (this.landT > 0) { const q = this.landT / 0.16; sx = 1 + 0.12 * q; sy = 1 - 0.12 * q; }
        if (this.onGround && Math.abs(this.vx) < 8 && !this.atk) sy *= 1 + Math.sin(this.animT * 2.4) * 0.008;
      }
      if (G0) this.drawScarf(ctx, G0, cam);   // cauda atrás do corpo
      ctx.save(); ctx.translate(px, py); ctx.rotate(lean); ctx.scale(sx, sy); ctx.translate(-px, -py);
      this.drawBody(ctx, G0, this.anim, this.frame, px, py, this.face, this.flash);
      ctx.restore();
      if (fa) CZ.desenhaAuraFrente(ctx, G0, px, py, this.drawScale(G0));
      if (V.combos && V.combos.desenha) V.combos.desenha(ctx, cam);      // brilho do golpe final do combo
    }
    ctx.globalAlpha = 1;
    if (this.blockFx > 0 || this.guardBreak > 0) {      // faísca do bloqueio; anel branco no aparo perfeito; guarda quebrada pisca
      const x = f.x - cam.x + this.face * 22, y = f.y - cam.y - 44, par = this.parryFx > 0;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (this.blockFx > 0) {
        const a = this.blockFx * (par ? 3.2 : 2.4);
        ctx.strokeStyle = par ? 'rgba(255,248,220,' + a + ')' : 'rgba(255,214,150,' + a + ')'; ctx.lineWidth = par ? 3 : 2;
        for (let i = 0; i < (par ? 8 : 5); i++) { const an = i * 0.9 + this.blockFx * 7, L = par ? 30 : 20; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); ctx.stroke(); }
        if (par) { ctx.strokeStyle = 'rgba(255,255,235,' + a * 0.7 + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 36 * (1 - this.parryFx / 0.4) + 8, 0, 7); ctx.stroke(); }
      }
      ctx.restore();
      if (this.guardBreak > 0 && Math.floor(this.guardBreak * 10) % 2 === 0) { ctx.fillStyle = 'rgba(190,60,40,0.35)'; ctx.fillRect(f.x - cam.x - 18, f.y - cam.y - 80, 36, 80); }
    }
    if ((this.guarding || this.blockFx > 0) && !this.uses10(G0)) {      // lâmina erguida à frente (sprites antigos)
      const x = f.x - cam.x + this.face * 20, y = f.y - cam.y - 34;
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.face * 0.12);
      ctx.fillStyle = '#d6334a'; ctx.fillRect(-2, -38, 4, 60); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-5, 20, 10, 5);
      if (this.blockFx > 0) { ctx.strokeStyle = 'rgba(255,240,200,' + this.blockFx * 3 + ')'; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = i * 1.26 + this.blockFx * 9; ctx.beginPath(); ctx.moveTo(this.face * 4, -10); ctx.lineTo(this.face * 4 + Math.cos(a) * 22, -10 + Math.sin(a) * 22); ctx.stroke(); } }
      ctx.restore();
    }
  };
})((window.V = window.V || {}));
