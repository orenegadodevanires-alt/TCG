(function (V) {
  'use strict';
  // IA genérica de criaturas, dirigida por V.ENEMIES[kind].
  // Estados: dormant, notice, patrol, chase, windup, strike, recover, hurt, flee, search, dead.
  // A criatura só "sabe" onde Zero está se o percebe (visão à frente, audição curta); ao perder
  // contato vai até a última posição vista e procura antes de voltar à patrulha.
  const GRAV = 1800, MAXFALL = 900;

  // chefe: o de tamanho de gigante já vem grande (src/gigantes.js); os chefes da Torre e das Rotas feitos de uma
  // criatura comum ficavam do tamanho dos lacaios. Crescem 45% (desenho, corpo e alcance) e ganham a barra longa.
  V.ehChefe = (d) => !!d && (d.chefe || d.tcCat === 'chefe' || d.rotaCat === 'chefe');
  V.ESCALA_CHEFE = 1.45;
  const cresce = (d) => {
    if (d._esc || !V.ehChefe(d) || d.gigante || d.actor || d.soldado || d.puppet || (typeof d.sprite === 'string' && d.sprite.indexOf('gig:') === 0) || d.h >= 150) return;
    const k = V.ESCALA_CHEFE; d._esc = true; d.escala = k; d.w = Math.round(d.w * k); d.h = Math.round(d.h * k);
    d.attack = Object.assign({}, d.attack, { range: Math.round((d.attack.range || 70) * 1.3), hitW: Math.round((d.attack.hitW || 70) * k), hitH: Math.round((d.attack.hitH || 50) * k) });
  };
  function Enemy(ent, G) {
    const d = V.ENEMIES[ent.kind]; cresce(d);
    this.type = 'enemy'; this.id = ent.id; this.kind = ent.kind; this.def = d;
    this.w = d.w; this.h = d.h;
    this.x = (ent.tx + 0.5) * V.TILE - d.w / 2; this.y = ent.ty * V.TILE - d.h;
    this.vx = 0; this.vy = 0; this.onGround = false;
    this.face = -1; this.hp = d.hp; this.maxHp = d.hp;
    this.state = ent.dormant ? 'dormant' : 'patrol'; this.st = 0; this.t = Math.random() * 3;
    this.home = this.x + d.w / 2; this.patrolDir = 1; this.flash = 0; this.fled = false;
    this.lastSeenX = null; this.lost = 0; this.cool = 0; this.hitDone = false; this.showHp = 0;
    this.phase = ent.phase || null; this.noGold = !!ent.noGold; this.passive = !!ent.passive; this.dropsOv = ent.drops || null; this.onKillEvent = ent.onKill || null; this.level = d.level; this.dead = false; this.deadT = 0; this.defeatStep = ent.defeatStep || null; this.fleeNext = false;
  }
  V.Enemy = Enemy;

  Enemy.prototype.cx = function () { return this.x + this.w / 2; };
  Enemy.prototype.feetY = function () { return this.y + this.h; };
  Enemy.prototype.rect = function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; };
  Enemy.prototype.go = function (s, st) { this.state = s; this.st = 0; if (st) st.call(this); };

  Enemy.prototype.canSee = function (P) {
    if (P.dead) return false;
    const d = this.defAtual || this.def, dx = P.x + P.w / 2 - this.cx(), ady = Math.abs(P.y + P.h - this.feetY());
    if (ady > 150) return false;
    const adx = Math.abs(dx);
    // sangue no chão: quem caça sente de mais longe
    const G = V.game, sangra = G && G.S && G.S.hp / Math.max(1, G.S.maxHp) < 0.35 ? 1.35 : 1;
    if (adx < d.hearing * sangra) return true;             // ouve/sente de perto
    return adx < d.sight * sangra && V.sign(dx) === this.face;       // vê à frente
  };

  Enemy.prototype.edgeAhead = function (G, dir) {
    return !V.World.groundAt(G.room, this.cx() + dir * (this.w / 2 + 14), this.feetY() + 2);
  };

  Enemy.prototype.walk = function (G, dir, speed) {
    if (dir && this.edgeAhead(G, dir) && !(this.descer > 0)) { this.vx = 0; return false; }
    this.vx = dir * speed; if (dir) this.face = dir; return true;
  };
  // Altura livre abaixo da beirada: serve para decidir se vale descer atrás de Zero.
  Enemy.prototype.quedaAdiante = function (G, dir) {
    const x = this.cx() + dir * (this.w / 2 + 16);
    for (let d = 1; d <= 7; d++) if (V.World.groundAt(G.room, x, this.feetY() + d * V.TILE)) return d * V.TILE;
    return 999;
  };

  Enemy.prototype.take = function (G, dmg, fromX, atk) {
    if (this.dead) return false;
    const d = this.def;
    if (this.oculto) return false;      // sumiu na fumaça (Bomba de Fumaça): não há o que acertar
    if (this.state === 'esp' && V.especiais && V.especiais.defende(G, this, dmg, fromX, atk)) return true;   // postura: o golpe bate na defesa
    const vuln = this.vulnT > 0;
    if (d.parry && !vuln && this.parryCd <= 0 && this.state !== 'hurt' && this.state !== 'sp_act' && this.face === (fromX > this.cx() ? 1 : -1)) {   // Kael lê o golpe: aparo e contra-ataque
      this.parryCd = d.parry; this.hp = Math.max(1, this.hp - Math.ceil(dmg * 0.15)); this.flash = 0.3; this.showHp = 3; this.auraT = 0.9; V.audio.play('land');
      this.go('windup'); this.st = d.attack.windup * 0.55; this.vx = 0; return true;
    }
    if (d.armaFases) {   // Isis: as ilusões só cedem à arma da fase (katana, adaga, mãos vazias)
      const fr = this.hp / this.maxHp, ph = d.armaFases.find((p) => fr > p.above) || d.armaFases[d.armaFases.length - 1], w = G.weapon();
      const wk = w && V.WEAPONS[w.id] ? V.WEAPONS[w.id].kind : null;
      if (wk !== ph.req) { dmg = Math.max(1, Math.ceil(dmg * 0.2)); if (!this.warnT || G.S.playtime - this.warnT > 3) { this.warnT = G.S.playtime; G.toast('A ilusão desvia o golpe. Use: ' + ph.nome + '.'); } }
    }
    if (vuln) dmg = Math.ceil(dmg * ((d.esp && d.esp.vulnMul) || 1.5));    // janela de vulnerabilidade depois de um especial pesado
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 0.5; this.showHp = 3;
    { const hd = this.cx() < fromX ? -1 : 1; V.fx.emit('hit', this.cx() - hd * 6, this.y + this.h * 0.4, { n: 5, dir: -hd }); if (!d.puppet && !d.soldado) V.fx.emit('blood', this.cx(), this.y + this.h * 0.4, { n: 3, dir: -hd, c: '90,20,30' }); else V.fx.emit('blood', this.cx(), this.y + this.h * 0.4, { n: 3, dir: -hd }); V.fx.impact(G, Math.min(1, dmg / 70)); }
    V.audio.play(atk && atk.def && atk.def.anim === 'kick' ? 'kick' : 'punch');
    const dir = this.cx() < fromX ? -1 : 1;
    if (this.hp <= 0) { this.die(G); return true; }
    // voz de dor da espécie (src/vozes_monstros.js): não a cada golpe de um combo, para não virar ruído
    { const t = G.time || 0; if (t - (this.dorT || -9) > 0.9 && Math.random() < 0.65) { this.dorT = t; V.audio.play('hurt_monstro', { ent: this, vol: 0.85 }); } }
    const phs = this.phase || d.phase; if (phs && !this.phased && this.hp / this.maxHp <= phs.at) { this.phased = true; if (V.EVENTS[phs.event]) V.EVENTS[phs.event](G, this); }
    if (this.state === 'esp' && this.espInst && !this.espInst.fim && V.especiais) {
      // durante um especial: chefes e duelistas aguentam o golpe sem parar (o dano entra); monstros comuns
      // são interrompidos se apanham no preparo. Na recuperação qualquer um pode ser atordoado.
      const fol = V.especiais.folha(this.espInst), armado = d.chefe || d.duelo || d.gigante || (fol && fol.def.armadura);
      if (fol && (fol.fase === 'rec' || (fol.fase === 'prep' && !armado))) V.especiais.para(G, this.espInst);
      else return true;
    }
    if (this.poiseT > 0 && !vuln) return true;     // duelistas não ficam presos em sequência de golpes: após um atordoamento, aguentam golpes por um tempo
    this.vx = -dir * (atk && atk.def ? atk.def.push : 140); this.vy = -150; this.onGround = false;
    const stun = (atk && atk.def ? atk.def.stun : 0.25) * (vuln ? Math.max(0.8, d.stunMul || 1) : (d.stunMul || 1));
    this.go('hurt'); this.stunT = stun; this.face = -dir; if (d.poise && !vuln) this.poiseT = stun + d.poise;
    if (d.flee && !this.fled && this.hp / this.maxHp <= d.flee.at) { this.fled = true; this.fleeNext = true; if (this.defeatStep) G.advance(this.defeatStep); }
    return true;
  };

  Enemy.prototype.die = function (G) {
    this.dead = true; this.state = 'dead'; this.deadT = 0; this.vx *= 0.3;
    if (V.especiais) V.especiais.paraDoAtor(G, this);     // nada que ele lançou continua ferindo
    const gig = this.def.gigante;
    V.audio.play('death_monstro', { ent: this });          // grito de morte da espécie
    V.fx.emit('dust', this.cx(), this.feetY(), { n: gig ? 30 : 9, spread: gig ? this.w : 30 }); V.fx.emit('blood', this.cx(), this.y + this.h * 0.5, { n: gig ? 26 : 8 });
    G.shake(gig ? 1.1 : 0.25); V.fx.hitStop = Math.max(V.fx.hitStop, gig ? 0.32 : 0.09);   // o gigante cai com peso: a tela para e treme
    G.onKill(this);
  };

  Enemy.prototype.update = function (dt, G) {
    const P = G.player, d0 = this.def;
    // passada: a animação de andar avança com o chão percorrido (o pé não desliza quando ele freia ou
    // acelera); o gigante pisa mais devagar e cada passo treme a tela e levanta poeira
    const vel = Math.abs(this.vx), anda = /^(chase|patrol|search|flee)$/.test(this.state);
    const ref = anda ? Math.max(50, this.state === 'chase' || this.state === 'flee' ? d0.chaseSpeed : d0.speed) : 1;
    // (09/12) o ritmo da corrida (14 contra 8 quadros/s da patrulha) entra aqui, no acumulado, e não na hora de
    // desenhar: antes, ao passar de patrulha para perseguição, o índice era multiplicado por outro fator e a
    // perna saltava para um quadro qualquer
    const corre = this.state === 'chase' || this.state === 'flee' ? 14 / 8 : 1;
    this.passo = (this.passo == null ? this.t : this.passo) + dt * (anda ? V.clamp(0.25 + 0.75 * vel / ref, 0.25, 1.4) * corre : 1) * (d0.ritmo || 1);
    if (d0.gigante && !this.dead && this.onGround && anda && vel > 25) {
      this.pisada = (this.pisada || 0) - dt * vel / ref;
      if (this.pisada <= 0) {
        this.pisada = 0.62 / (d0.ritmo || 1) * 0.5;
        const perto = Math.abs(this.cx() - (P.x + P.w / 2)) < 720;
        if (perto) { G.shake(0.12); V.fx.emit('dust', this.cx() + this.face * this.w * 0.3, this.feetY(), { n: 4, spread: this.w * 0.4 }); }
      }
    }
    // No escuro total (sala de tocha e tocha apagada) as criaturas ficam ousadas: chegam mais
    // rápido e botam o golpe mais cedo. A escuridão não é só visual.
    const ousado = G.room.torchMode && (G.S.tocha || 0) <= 0 && !this.dead;
    // a cópia do escuro é refeita quando a definição muda (fase nova de chefe troca this.def): senão o chefe
    // no escuro voltava ao ritmo da fase 1
    if (this.defEscuroDe !== d0) { this.defEscuro = null; this.defEscuroDe = d0; }
    const d = ousado ? (this.defEscuro || (this.defEscuro = Object.assign({}, d0, {
      // no escuro elas são mais ousadas em sentir e em se comprometer, não mais rápidas:
      // passar de 1,1x na corrida tiraria do jogador sem tocha a opção de fugir (Zero corre a 215)
      speed: d0.speed * 1.15, chaseSpeed: d0.chaseSpeed * 1.08, sight: d0.sight * 1.3, hearing: d0.hearing * 1.4, wakeRange: d0.wakeRange * 1.35,
      attack: Object.assign({}, d0.attack, { windup: d0.attack.windup * 0.8, cooldown: d0.attack.cooldown * 0.8 }),
    }))) : d0;
    this.defAtual = d;
    const at = d.attack;
    if (this.spI === undefined) { if (this.spCool === undefined) this.spCool = d.sp ? (d.sp[0].first || 2) : 0; this.spI = 0; this.auraT = 0; this.parryCd = 0; this.kiteT = 0; this.kiteOff = 0; this.spMul = 1; }
    this.poiseT = Math.max(0, (this.poiseT || 0) - dt);
    if (this.espCd === undefined) { this.espCd = {}; this.espGap = d0.esp ? (d0.esp.primeiro || 3.2) : 0; this.espFase = 0; this.vulnT = 0; this.espInst = null; }
    if (this.state !== 'esp' && this.state !== 'esp_fase') this.espGap -= dt;
    for (const k in this.espCd) this.espCd[k] -= dt;
    this.vulnT = Math.max(0, (this.vulnT || 0) - dt);
    this.spCool -= dt; this.auraT = Math.max(0, this.auraT - dt); this.parryCd = Math.max(0, this.parryCd - dt); this.kiteOff = Math.max(0, this.kiteOff - dt);
    this.t += dt; this.st += dt; this.flash = Math.max(0, this.flash - dt * 1.5);
    this.cool = Math.max(0, this.cool - dt); this.showHp = Math.max(0, this.showHp - dt);
    // o corpo some depois de desaparecer na tela: numa sequência longa de lutas os restos não se acumulam
    if (this.dead) { this.deadT += dt; if (this.deadT > 10) { this.removed = true; return; } this.vx *= Math.pow(0.001, dt); this.physics(dt, G); return; }

    if (this.emboscada && V.director.desistir(this, G)) return;   // quem embosca desiste: fugir funciona
    if (this.surgindo > 0) {      // emergindo do chão ou do escuro: não ataca e não é atacável de imediato
      this.surgindo -= dt; this.vx = 0; this.state = 'notice'; this.st = 0;
      if (Math.random() < dt * 24) V.fx.emit('dust', this.cx() + (Math.random() - 0.5) * this.w, this.feetY(), { n: 1, c: G.room.tileset === 'stone' ? '120,116,110' : '186,150,100' });
      this.physics(dt, G); return;
    }
    let tcx = P.x + P.w / 2;
    if (this.huntAllies) { let best = Math.abs(tcx - this.cx()); for (const a of G.ents) if (a.ally && !a.gone && a.hp > 0 && Math.abs(a.x - this.cx()) < best) { best = Math.abs(a.x - this.cx()); tcx = a.x; } }   // ataca quem estiver mais perto: Zero ou o grupo
    const dx = tcx - this.cx(), adx = Math.abs(dx), dir = V.sign(dx) || this.face;
    const sees = this.canSee(P);
    if (sees && this.state !== 'flee') { this.lastSeenX = P.x + P.w / 2; this.lost = 0; } else this.lost += dt;

    switch (this.state) {
      case 'dormant':
        this.vx = 0;
        if (!this.passive && adx < d.wakeRange && Math.abs(P.y + P.h - this.feetY()) < 150 && !P.dead) { this.face = dir; this.go('notice'); V.audio.play('growl', { ent: this }); }
        break;
      case 'notice':
        this.vx = 0; this.face = dir;
        if (this.st > 0.7) this.go('chase');
        break;
      case 'patrol': {
        this.perseguiu = 0; this.folego = null;
        if (sees) { this.face = dir; this.go('notice'); V.audio.play('growl', { ent: this }); break; }
        const target = this.home + this.patrolDir * d.patrol;
        if (this.st > 6 || Math.abs(this.cx() - target) < 8) { this.patrolDir *= -1; this.st = 0; this.vx = 0; this.pause = 1.2; }
        if (this.pause > 0) { this.pause -= dt; this.vx = 0; }
        else if (!this.walk(G, V.sign(target - this.cx()), d.speed)) { this.patrolDir *= -1; this.pause = 0.8; }
        break;
      }
      // Espreita: não ataca. Mantém distância, acompanha Zero, recua se ele avançar e some se ele
      // encarar por muito tempo. Quando a paciência acaba (ou Zero vira as costas no escuro), ataca.
      case 'espreita': {
        const alvo = this.espDist || 300;
        this.espT = (this.espT || 0) - dt;
        this.face = dir;
        const encarando = P.face === -dir && adx < 260 && !P.dead;
        if (encarando) this.espRecuo = 1.2;
        this.espRecuo = Math.max(0, (this.espRecuo || 0) - dt);
        if (adx < alvo - 70 || this.espRecuo > 0) this.walk(G, -dir, d.speed * 1.1);        // recua
        else if (adx > alvo + 90) this.walk(G, dir, d.chaseSpeed * 0.7);                     // acompanha
        else { this.vx *= Math.pow(0.1, dt); if (Math.random() < dt * 0.5) V.audio.play('growl_far'); }
        const escuro = G.room.torchMode && (G.S.tocha || 0) <= 0;
        if (this.espT <= 0 || (escuro && P.face === dir && adx < 300)) {    // a paciência acabou
          this.espreitar = false; this.go('chase'); V.audio.play('growl', { ent: this }); G.shake(0.25);
          if (V.medo) V.medo.sinal = Math.min(V.medo.sinal, 6);
        }
        break;
      }
      case 'chase':
        if (P.dead) { this.go('patrol'); break; }
        if (this.espreitar) { this.go('espreita'); this.espT = this.espT || 9 + Math.random() * 7; break; }
        if (this.fleeNext) { this.fleeNext = false; this.go('flee'); break; }
        if (this.lost > d.loseTime) { this.go('search'); break; }
        if (sees) this.face = dir;
        if (d.esp && V.especiais && !this.dead) {      // ataques especiais (src/especiais.js): troca de fase e escolha por distância e recarga
          if (V.especiais.fasePendente(G, this)) break;
          if (sees && V.especiais.tenta(G, this, adx, Math.abs(P.y + P.h - this.feetY()))) break;
        }
        if (d.sp && this.spCool <= 0 && this.onGround && Math.abs(P.y + P.h - this.feetY()) < 110) {    // habilidade de Origami
          const sp = d.sp[this.spI % d.sp.length];
          if (adx >= sp.min && adx <= sp.max) { this.espGap = Math.max(this.espGap || 0, 1.2); this.curSp = sp; this.spI++; this.vx = 0; this.face = dir; this.go('sp_wind'); this.auraT = sp.windup + 0.7; V.audio.play('growl', { ent: this }); break; }
        }
        if (d.kite && adx < d.kite && this.kiteOff <= 0 && !this.edgeAhead(G, -dir)) {   // mantém distância (conjuradora); se encurralada ou cansada de recuar, luta de perto
          this.kiteT += dt; if (this.kiteT > 2.2) { this.kiteT = 0; this.kiteOff = 3; }
          this.walk(G, -dir, d.chaseSpeed * 0.85); break;
        }
        if (adx < at.range && Math.abs(P.y + P.h - this.feetY()) < 90 && this.cool <= 0 && this.onGround) { this.vx = 0; this.go('windup'); V.audio.play('growl', { ent: this }); break; }
        {   // perseguir de verdade: se Zero está num nível abaixo, a criatura desce a beirada
          const rumo = this.lastSeenX == null ? dir : V.sign(this.lastSeenX - this.cx()) || dir;
          // o bicho cansa: depois de muito tempo correndo atrás, perde fôlego e para para respirar.
          // é o que mantém a fuga como saída mesmo contra quem corre mais que Zero.
          this.perseguiu = (this.perseguiu || 0) + dt;
          // duelo de arena é outra coisa: ali ninguém foge, e o oponente não para para respirar
          if (!d.duelo && this.perseguiu > 9 && this.folego == null) this.folego = 1.1 + Math.random() * 0.8;
          if (this.folego > 0) {
            this.folego -= dt; this.vx *= Math.pow(0.02, dt);
            if (Math.random() < dt * 6) V.fx.emit('smoke', this.cx(), this.feetY() - this.h * 0.5, { n: 1, c: '70,60,55' });
            if (this.folego <= 0) { this.folego = null; this.perseguiu = 4; }
            break;
          }
          const abaixo = (P.y + P.h) - this.feetY();
          this.descer = Math.max(0, (this.descer || 0) - dt);
          if (this.onGround && abaixo > 40 && this.edgeAhead(G, rumo) && this.quedaAdiante(G, rumo) <= 5 * V.TILE) this.descer = 0.3;
          this.walk(G, rumo, d.chaseSpeed * (!d.duelo && this.perseguiu > 6 ? 0.85 : 1));
        }
        break;
      case 'windup':
        this.vx = 0; this.face = dir;
        // o bote se anuncia: no fim da preparação a criatura se arma e levanta poeira
        if (!this.telado && this.st >= at.windup * 0.65) {
          this.telado = true;
          V.fx.emit('spark', this.cx() + this.face * this.w * 0.4, this.feetY() - this.h * 0.55, { n: 3, c: '255,120,60' });
          V.fx.emit('dust', this.cx(), this.feetY(), { n: 3, spread: 14 });
          if (adx < 260) G.shake(0.06);
        }
        if (this.st >= at.windup) {
          this.telado = false; this.go('strike'); this.hitDone = false; this.allyHit = false; this.vx = this.face * at.lunge; this.vy = -180; this.onGround = false; V.audio.play('bite', { ent: this }); }
        break;
      case 'strike':
        if (!this.hitDone && !P.dead) {
          // o bote não atravessa parede nem porta fechada (mesma regra do golpe de Zero)
          const hb = V.Player.cortaParede(G, { x: this.face > 0 ? this.cx() : this.cx() - at.hitW, y: this.feetY() - at.hitH, w: at.hitW, h: at.hitH }, this.cx());
          if (hb && V.overlap(hb, P.rect())) { this.hitDone = true; P.take(G, G.scaleDamage(at.dmg), this.cx(), { knock: 240 }); if (d.poison) G.S.poison = Math.max(G.S.poison, d.poison); }
        }
        if (!this.allyHit) for (const a of G.ents) if (a.ally && !a.gone && a.hp > 0) {   // golpes errados no jogador podem pegar quem anda com ele
          const hb2 = { x: this.face > 0 ? this.cx() : this.cx() - at.hitW, y: this.feetY() - at.hitH, w: at.hitW, h: at.hitH };
          if (V.overlap(hb2, a.rect())) { this.allyHit = true; a.hit(G, at.dmg); break; }
        }
        if (d.duelo && !P.dead && V.overlap(this.rect(), P.rect())) this.vx = 0;   // duelistas não atravessam o adversário
        if (this.st >= at.active) { this.cool = at.cooldown; this.go('recover'); }
        break;
      case 'sp_wind': {
        const sp = this.curSp; this.vx = 0; this.face = dir;
        if (this.st < sp.windup) break;
        this.spCool = sp.every * (this.spMul || 1);
        if (sp.type === 'proj' || sp.type === 'quake') {
          const low = sp.type === 'quake';
          const b = V.makeEntity({ type: 'bolt', x: this.cx() + this.face * 30, y: this.feetY() - (low ? 0 : this.h * 0.55), vx: this.face * sp.speed, dmg: sp.dmg, aura: d.aura, low, poison: sp.poison, dono: this }, G); G.ents.push(b);
          if (low) G.shake(0.4);
          V.audio.play('bite', { ent: this }); this.go('recover'); this.st = at.recover * 0.4;
        } else if (sp.type === 'dash') {
          this.go('sp_act'); this.hitDone = false; this.vx = this.face * sp.speed; this.vy = -60; this.onGround = false; V.audio.play('bite', { ent: this });
        } else if (sp.type === 'tele') {
          const nx = P.x + P.w / 2 - dir * 54;
          if (V.World.groundAt(G.room, nx, this.feetY() + 2)) { this.x = nx - this.w / 2; this.vy = 0; }
          this.face = dir; this.go('windup'); this.st = Math.max(0, at.windup - (sp.fast || 0.12)); this.auraT = 0.8;
        } else this.go('chase');
        break;
      }
      case 'sp_act': {
        const sp = this.curSp;
        if (!this.hitDone && !P.dead) {
          const hb = { x: this.cx() - 40, y: this.feetY() - 90, w: 80, h: 90 };
          if (V.overlap(hb, P.rect()) && V.Player.cortaParede(G, { x: this.cx(), y: hb.y, w: 1, h: hb.h }, P.x + P.w / 2)) { this.hitDone = true; P.take(G, G.scaleDamage(sp.dmg), this.cx(), { knock: 300 }); }
        }
        if (this.st >= sp.dur) { this.cool = at.cooldown; this.go('recover'); }
        break;
      }
      case 'esp':       // o especial (V.especiais) conduz o corpo; ao terminar devolve para 'chase'
        if (!this.espInst || this.espInst.fim) { this.espInst = null; this.go('chase'); }
        break;
      case 'esp_fase':  // troca de fase do chefe: para, ergue a aura e ruge (a vida não muda)
        this.vx = 0; this.face = dir; this.auraT = Math.max(this.auraT, 0.3);
        if (this.st >= 1.0) this.go('chase');
        break;
      case 'recover':
        this.vx *= Math.pow(0.003, dt);
        if (this.st >= at.recover) this.go('chase');
        break;
      case 'hurt':
        this.vx *= Math.pow(0.02, dt);
        if (this.st >= (this.stunT || 0.25)) this.go('chase');
        break;
      case 'flee':
        this.walk(G, -dir, d.chaseSpeed * 0.9);
        if (this.st >= d.flee.time) { this.go('chase'); this.lost = 0; }
        break;
      case 'search': {
        this.perseguiu = 0; this.folego = null;
        if (sees) { this.go('chase'); break; }
        const tx = this.lastSeenX == null ? this.cx() : this.lastSeenX;
        if (Math.abs(tx - this.cx()) > 12 && this.st < 5) this.walk(G, V.sign(tx - this.cx()), d.speed * 1.6);
        else { this.vx = 0; if (this.st > 2.2) { this.home = this.cx(); this.go('patrol'); } }
        break;
      }
    }
    this.physics(dt, G);
  };

  Enemy.prototype.physics = function (dt, G) {
    this.vy = Math.min(MAXFALL, this.vy + GRAV * dt);
    this.onGround = false;
    V.World.move(this, this.vx * dt, this.vy * dt, G.room, G.solids());
    // caiu no abismo (empurrado por golpe): conta como morte de verdade. Antes sumia sem G.onKill:
    // sem XP, sem o passo de história (defeatStep/onKill) e os lacaios do chefe ficavam vivos.
    if (this.y > G.room.h * V.TILE + 300 && !this.dead) {
      this.hp = 0; this.dead = true; this.state = 'dead'; this.deadT = 0; this.removed = true;
      if (V.especiais) V.especiais.paraDoAtor(G, this);
      G.onKill(this);
    }
  };

  Enemy.prototype.draw = function (ctx, cam) {
    const k = this.def.escala;
    if (k && !this._noEsc) {        // desenha a criatura base maior, ancorada nos pés
      const fx = this.x + this.w / 2 - cam.x, fy = this.y + this.h - cam.y;
      ctx.save(); ctx.translate(fx, fy); ctx.scale(k, k); ctx.translate(-fx, -fy);
      const w = this.w, h = this.h, x = this.x, y = this.y; this.w = w / k; this.h = h / k; this.x = x + (w - this.w) / 2; this.y = y + h - this.h;
      this._noEsc = true;
      try { this.draw(ctx, cam); } finally { this._noEsc = false; this.w = w; this.h = h; this.x = x; this.y = y; ctx.restore(); }
      return;
    }
    // durante um especial o corpo usa as poses que já existem (preparo, golpe, recuperação)
    const sv = this.state, sst = this.st, troca = V.especiais && (sv === 'esp' || sv === 'esp_fase');
    if (troca) { const p = V.especiais.pose(this); this.state = p.state; this.st = p.st; }
    const A0 = ctx.globalAlpha; if (this.oculto) ctx.globalAlpha = 0.1;
    try { this.drawBase(ctx, cam); } finally { if (troca) { this.state = sv; this.st = sst; } ctx.globalAlpha = A0; }
    if (V.especiais) V.especiais.desenhaAtor(ctx, this, cam);
  };
  Enemy.prototype.drawBase = function (ctx, cam) {
    if (this.surgindo > 0) {      // metade enterrada: só a parte de cima aparece, e vai subindo
      const k = V.clamp(this.surgindo / 0.55, 0, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, V.W, this.feetY() - cam.y + 2); ctx.clip();
      ctx.globalAlpha *= 1 - k * 0.35; ctx.translate(0, k * this.h * 0.75);
      this.drawCorpo(ctx, cam); ctx.restore(); return;
    }
    this.drawCorpo(ctx, cam);
  };
  Enemy.prototype.drawCorpo = function (ctx, cam) {
    const m = { dormant: 'idle', notice: 'idle', patrol: 'patrol', espreita: 'patrol', chase: 'chase', windup: 'attack', strike: 'attack', recover: 'idle', hurt: 'idle', flee: 'flee', search: 'patrol', dead: 'dead' };
    const x = this.cx() - cam.x, y = this.feetY() - cam.y;
    if (this.auraT > 0 && this.def.aura && !this.dead) V.art.drawAura(ctx, x, y, this.h, this.def.aura, this.t, Math.min(1, this.auraT / 0.35));
    if (this.state === 'sp_wind' && this.curSp && this.curSp.type === 'tele') ctx.globalAlpha = 0.35;
    if (this.dead && this.deadT > 6) ctx.globalAlpha = Math.max(0, 1 - (this.deadT - 6) / 2);
    if (this.def.actor && V.art.hasActor(this.def.actor)) {   // duelistas e personagens com arte do autor
      const st = this.state, d = this.def, A0 = ctx.globalAlpha;
      let pose = 'idle', prog = 0;
      if (st === 'patrol' || st === 'chase' || st === 'search' || st === 'flee' || st === 'espreita') pose = Math.abs(this.vx) > 8 ? 'walk' : 'idle';
      else if (st === 'windup') { pose = 'windup'; prog = this.st / Math.max(0.01, d.attack.windup); }
      else if (st === 'strike') { pose = 'strike'; prog = this.st / Math.max(0.01, d.attack.active); }
      else if (st === 'sp_wind') { pose = 'windup'; prog = this.st / Math.max(0.01, (this.curSp && this.curSp.windup) || 0.5); }
      else if (st === 'sp_act') { pose = 'special'; prog = 1; }
      else if (st === 'recover') pose = this.st < 0.18 ? 'strike' : 'idle', prog = 1;
      else if (st === 'hurt') pose = 'hurt';
      else if (st === 'dead') pose = d.rende ? 'hurt' : 'dead';
      if (st === 'dead' && d.rende) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, this.deadT - 1.6) / 0.8);
      this.amem = this.amem || { ph: (this.x % 5) };
      V.art.drawActor(d.actor, ctx, x, y, this.face, { pose, prog, t: this.t, speed: Math.abs(this.vx), flash: this.flash, dead: this.deadT * 2.2, h: d.ah || d.h, mem: this.amem });
      ctx.globalAlpha = A0 < 1 ? A0 : 1; ctx.globalAlpha = 1;
      if (this.showHp > 0 && !this.dead) { const bw = 56, bx = x - bw / 2, by = y - (d.ah || d.h) - 16; ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = '#b3261e'; ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), 5); }
      return;
    }
    if (this.def.soldado && V.art.stat[this.def.soldado] && V.art.drawStatic(this.def.soldado, ctx, x, y, this.face, this.state, this.t, this.st, this.flash, this.deadT, this.def.attack, this.def.sc || 1)) {
      ctx.globalAlpha = 1;
      if (this.showHp > 0 && !this.dead) { const bw = 56, bx = x - bw / 2, by = y - (V.art.stat[this.def.soldado].gh * (this.def.sc || 1)) - 14; ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = '#b3261e'; ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), 5); }
      return;
    }
    if (this.def.puppet) {
      const dead = this.dead, moving = this.state === 'chase' || this.state === 'patrol' || this.state === 'flee', atk = this.state === 'windup' || this.state === 'strike';
      ctx.save();
      if (dead) { const p = Math.min(1, this.deadT * 2.2); ctx.translate(x, y); ctx.rotate(-p * 1.45 * this.face); ctx.translate(-x, -y); ctx.globalAlpha = 1 - p * 0.2; if (this.deadT > 6) ctx.globalAlpha = Math.max(0, 1 - (this.deadT - 6) / 2); }
      if (this.flash > 0) ctx.filter = 'brightness(1.8) sepia(1) saturate(4) hue-rotate(-35deg)';
      V.art.drawPuppet(ctx, V.NPCS[this.def.puppet], x, y, this.face, moving, this.t);
      ctx.filter = 'none';
      if (atk && !dead) {   // lâmina: erguida na preparação, varrendo no golpe
        const p = this.state === 'strike' ? 1 : this.st / Math.max(0.01, this.def.attack.windup), hh = V.NPCS[this.def.puppet].h;
        ctx.translate(x + this.face * 14, y - hh * 0.62); ctx.scale(this.face, 1); ctx.rotate(this.state === 'strike' ? 0.5 : -1.2 + p * 0.3);
        ctx.fillStyle = '#b8b8c0'; ctx.fillRect(2, -2, 40, 4); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-6, -3, 9, 6);
        if (this.state === 'strike') { ctx.strokeStyle = 'rgba(220,220,230,0.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 44, -1.3, 0.3); ctx.stroke(); }
      }
      ctx.restore();
      if (this.showHp > 0 && !dead) { const bw = 50, bx = x - bw / 2, by = y - this.h - 14; ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = '#b3261e'; ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), 5); }
      return;
    }
    const ok = this.def.draw === 'wolf' && V.art.drawLoboSprite(ctx, x, y, this.face, this.state, this.t, this.st, this.flash, this.deadT, this.def.attack, 0.9);
    const okS = !ok && this.def.sprite && V.art.drawSheetSprite(this.def.sprite, ctx, x, y, this.face, this.state, this.passo != null ? this.passo : this.t, this.st, this.flash, this.deadT, this.def.attack, 1, this.def.hover || 0);
    // criatura com folha de arte que ainda não chegou: não desenha nada neste quadro (antes caía no desenho
    // provisório feito em código, que o autor viu no celular — 18/11). O desenho de código fica só para quem
    // não tem folha nenhuma.
    const temFolha = !ok && !okS && this.def.sprite && V.art.bes && V.art.bes[this.def.sprite];
    const ok2 = !ok && !okS && !temFolha && V.art.drawCreature(this.def.draw, ctx, x, y, this.face, this.state, this.t, this.st, this.flash, this.deadT, this.def.attack, 1);
    if (!ok && !okS && !ok2 && !temFolha) V.art.drawWolf(ctx, x, y, this.face, m[this.state] || 'idle', this.t, this.flash, 0.62);
    ctx.globalAlpha = 1;
    if (this.showHp > 0 && !this.dead && !V.ehChefe(this.def)) {
      const bw = 56, bx = x - bw / 2, by = y - this.h - 18;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#b3261e'; ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), 5);
    }
  };
})((window.V = window.V || {}));
