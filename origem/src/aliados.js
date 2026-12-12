(function (V) {
  'use strict';
  // Aliados de missão (SUPERPROMPT 10, §7) e cenas dirigidas no motor (§8, §9).
  //
  // Reaproveita o que já existe:
  //  - combate: o golpe básico do aliado usa Enemy.take; os especiais usam V.especiais.inicia com dono 'zero'
  //    (o mesmo caminho do Mimetismo: só fere inimigos e nunca o jogador);
  //  - os monstros já sabem ferir quem tem `ally` (src/enemy.js e src/especiais.js chamam a.hit);
  //  - inventário: a entrega gasta a unidade da bolsa de Zero (G.consomeUm, a mesma do "usar"),
  //    com o efeito `usa.cura` / `usa.energia` do próprio item (nenhum item novo, nenhum sistema paralelo);
  //  - falha: o mesmo desenho do menu de morte; "Recomeçar a missão" restaura o retrato do estado tirado
  //    no começo da missão, do mesmo jeito que carregar um salvamento (deepCopy + loadRoom).
  //
  // Regras:
  //  - HP visível enquanto o aliado está na tela (barra na cabeça e painel no HUD); ele recebe dano;
  //  - fora da tela (ou fora do caminho, modo 'fora') o aliado não recebe dano: não morre por conta invisível;
  //  - soldados (ENEMIES[k].soldado) não ferem aliados nem os caçam;
  //  - HP do aliado em 0: a missão falha e recomeça do início.
  // Estado salvo: S.aliados[perfil] = {hp, sp}; S.mc[sala] = etapa do roteiro da sala (campos novos; saves
  // antigos começam vazios).
  const T = V.TILE, GRAV = 1800;
  const AL = (V.aliados = { pontos: {}, MISSOES: {}, stats: { golpes: 0, especiais: 0 } });   // stats: só contagem (testes)
  const E = () => V.estado;
  const agora = (G) => (G.S && G.S.playtime) || 0;

  // ---------- perfis (estatísticas de missão; golpes e especiais são os que cada um já tem no jogo) ----------
  V.ALIADOS = Object.assign({
    elysia: { nome: 'Elysia Onsep', npc: 'elysia', actor: 'elysia', h: 92, ah: 96, hp: 240, sp: 100, dano: 14, alcance: 70, cad: 0.9, vel: 150, def: 0.75, esp: ['estacas_runicas', 'sopro_runico'], custo: 30, cor: '120,230,140' },
    liam: { nome: 'Liam Vanires', npc: 'liam', actor: 'liam', h: 108, ah: 108, hp: 380, sp: 100, dano: 20, alcance: 92, cad: 1.2, vel: 125, def: 0.55, esp: ['fenda_de_terra', 'linha_de_terra'], custo: 35, cor: '214,190,140' },
    gareth: { nome: 'Gareth Aron', npc: 'gareth', actor: 'gareth', h: 108, ah: 112, hp: 330, sp: 100, dano: 24, alcance: 86, cad: 1.1, vel: 135, def: 0.6, esp: ['machado_trovejante', 'nucleo_de_propulsao'], custo: 35, cor: '240,210,70' },
    isis: { nome: 'Isis Boamek', npc: 'isis', actor: 'isis', h: 92, ah: 96, hp: 230, sp: 100, dano: 13, alcance: 62, cad: 0.6, vel: 175, def: 0.8, esp: ['adagas_envenenadas', 'plagio_area'], custo: 25, cor: '170,20,60' },
    draven: { nome: 'Draven Boamek', npc: 'draven', actor: 'draven', h: 106, ah: 118, hp: 300, sp: 100, dano: 16, alcance: 64, cad: 0.55, vel: 185, def: 0.65, esp: ['tres_punhos', 'estocada_sombria'], custo: 30, cor: '60,50,80' },
    kael: { nome: 'Kael Koani', npc: 'kael', actor: 'kael', h: 98, ah: 104, hp: 360, sp: 100, dano: 22, alcance: 96, cad: 0.8, vel: 170, def: 0.55, esp: ['issen_kurayami', 'pantano_dos_mortos'], custo: 35, cor: '150,90,220', mudo: true },
  }, V.ALIADOS || {});

  AL.estado = function (S, perfil) {
    S.aliados = S.aliados || {};
    const P = V.ALIADOS[perfil];
    if (!S.aliados[perfil]) S.aliados[perfil] = { hp: P ? P.hp : 100, sp: P ? P.sp : 100 };
    return S.aliados[perfil];
  };
  AL.cheio = function (S, perfil) { const P = V.ALIADOS[perfil]; if (P) AL.estado(S, perfil); if (P) { S.aliados[perfil].hp = P.hp; S.aliados[perfil].sp = P.sp; } };
  AL.naTela = function (G, a) {
    const c = G.cam, x = a.x + a.w / 2;
    return x > c.x - 20 && x < c.x + V.W + 20 && a.y + a.h > c.y && a.y < c.y + V.H;
  };
  AL.lista = (G) => (G.ents || []).filter((e) => e.kind === 'aliado' && !e.gone);
  AL.aliado = (G, perfil) => AL.lista(G).find((e) => !perfil || e.perfil === perfil) || null;
  AL.fala = function (G, a, texto, dur) { if (!a || (a.P && a.P.mudo) || !V.vida || !V.vida.fala) return; V.vida.fala(G, a, texto, dur); };
  AL.atacante = null;      // quem está agindo neste quadro (inimigo ou dono do especial): para a regra dos soldados

  // ---------- o aliado ----------
  V.KINDS.aliado = {
    make(d, G) {
      const P = V.ALIADOS[d.perfil] || V.ALIADOS.elysia, st = AL.estado(G.S, d.perfil), h = P.h || 92;
      return { id: d.id, perfil: d.perfil, P, nome: P.nome, w: 34, h, x: (d.tx + 0.5) * T - 17, y: d.ty * T - h, vx: 0, vy: 0, onGround: false,
        face: d.face || 1, hp: st.hp, maxHp: P.hp, sp: st.sp, maxSp: P.sp, ally: d.modo !== 'fora', t: Math.random() * 3, modo: d.modo || 'segue',
        alvoX: null, depois: null, atk: null, cd: 1, espCd: 3 + Math.random() * 2, flash: 0, mem: { ph: Math.random() * 6 }, altura: (P.ah || h) + 26,
        fala: d.fala || null, cond: d.cond || null, conjT: 0, cheg: 0, avisoT: 0, moving: false, caido: false };
    },
    cx() { return this.x + this.w / 2; },
    feetY() { return this.y + this.h; },
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; },
    prompt(G) {
      if (this.cond && !V.cond(G, this.cond)) return null;
      if (this.modo === 'fora' || this.caido || G.cena) return null;
      const F = this.fala && V.MC_FALAS && V.MC_FALAS[this.fala];
      if (F && F.prompt(G, this)) return F.prompt(G, this);
      if (this.ilusao) return null;
      if (AL.temConsumivel(G) && (this.hp < this.maxHp || this.sp < this.maxSp)) return 'Entregar consumível a ' + this.P.nome.split(' ')[0];
      return this.P.mudo ? 'Olhar para ' + this.P.nome.split(' ')[0] : 'Falar com ' + this.P.nome.split(' ')[0];
    },
    interact(G) {
      const F = this.fala && V.MC_FALAS && V.MC_FALAS[this.fala];
      if (F && F.prompt(G, this)) { F.faz(G, this); return; }
      if (AL.temConsumivel(G) && (this.hp < this.maxHp || this.sp < this.maxSp)) { AL.abreEntrega(G, this); return; }
      if (this.P.mudo) { G.say([{ text: 'Kael não responde. Os olhos dele já estão no próximo vulto, no fim dos arcos.' }]); return; }
      const L = (this.P.dicas || ['Fique perto.', 'Atrás de você!', 'Segue.']);
      AL.fala(G, this, L[Math.floor(Math.random() * L.length)], 2);
    },
    hit(G, dmg) {
      if (this.modo === 'fora' || this.caido || this.hp <= 0 || this.ilusao) return;
      const at = AL.atacante;
      if (at && at.def && at.def.soldado) return;                     // soldados não atacam aliados
      if (!AL.naTela(G, this)) return;                                // fora da tela: lógica segura, sem dano invisível
      if (this.modo === 'conjura') dmg *= 1.15;
      const d = Math.max(1, Math.round(dmg * (this.P.def || 0.7)));
      this.hp = Math.max(0, this.hp - d); this.flash = 0.45;
      if (V.audio) V.audio.play('hurt');
      if (V.fx && V.fx.emit) V.fx.emit('blood', this.cx(), this.y + this.h * 0.45, { n: 3 });
      AL.salva(G, this);
      if (this.hp <= 0) { this.caido = true; this.ally = false; this.vx = 0; AL.falha(G, this); return; }
      if (this.hp < this.maxHp * 0.35 && agora(G) - this.avisoT > 9) {
        this.avisoT = agora(G);
        G.toast(this.P.nome.split(' ')[0] + ' precisa de ajuda: chegue perto e aperte E para entregar um consumível.');
      }
    },
    update(dt, G) {
      this.t += dt; this.flash = Math.max(0, this.flash - dt * 1.5);
      // quem chama Zero para a missão aparece quando a condição vale (conferida a cada meio segundo, na sala)
      if (this.cond) { if ((this.condT = (this.condT || 0) - dt) <= 0) { this.condT = 0.5; this.visivel = V.cond(G, this.cond); } if (!this.visivel) { this.ally = false; return; } }
      if (this.caido) { this.vx = 0; return; }
      if (this.sp < this.maxSp) this.sp = Math.min(this.maxSp, this.sp + 2.2 * dt);
      if (this.modo === 'fora') { this.ally = false; return; }
      this.ally = true;
      if (G.frozen() || G.cena) return;
      if (this.ilusao) { this.vx = 0; this.moving = false; this.face = G.player.x < this.x ? -1 : 1; this.fisica(dt, G); return; }
      const P = G.player, pcx = P.x + P.w / 2;
      this.cd -= dt; this.espCd -= dt; this.cheg = Math.max(0, this.cheg - dt);
      let dir = 0, vel = this.P.vel;
      // golpe em andamento
      if (this.atk) {
        const a = this.atk; a.t += dt; this.vx = 0;
        if (!a.feito && a.t >= a.wind) {
          a.feito = true; if (V.audio) V.audio.play('swing');
          const r = { x: this.face > 0 ? this.cx() : this.cx() - this.P.alcance - 16, y: this.y + 6, w: this.P.alcance + 16, h: this.h - 6 };
          for (const e of G.ents) if (e.type === 'enemy' && !e.dead && !(e.surgindo > 0) && V.overlap(r, e.rect())) {
            e.take(G, this.P.dano, this.cx(), { def: { push: 200, stun: 0.3, anim: 'punch' }, kind: 'punch' }); AL.stats.golpes++;
          }
        }
        if (a.t >= a.wind + 0.35) this.atk = null;
        this.fisica(dt, G); return;
      }
      const alvo = this.modo === 'conjura' ? null : AL.alvoDe(G, this);
      if (this.modo === 'conjura') { this.conjT = Math.max(0, this.conjT - dt); this.vx = 0; this.face = this.face || 1; this.fisica(dt, G); return; }
      if (alvo) {
        const dx = alvo.cx() - this.cx(), adx = Math.abs(dx);
        this.face = dx > 0 ? 1 : -1;
        if (this.espCd <= 0 && this.sp >= this.P.custo && adx < 420 && V.especiais) {
          const id = this.P.esp[Math.floor(Math.random() * this.P.esp.length)];
          const inst = V.especiais.inicia(G, this, id, { dono: 'zero' });
          if (inst) { AL.stats.especiais++; inst.face = this.face; this.sp -= this.P.custo; this.espCd = 6 + Math.random() * 3; this.especialT = 0.8; const def = V.ESPECIAIS[id]; if (def && !this.P.mudo) AL.fala(G, this, def.nome + '!', 1.4); }
          else this.espCd = 2;
        } else if (adx > this.P.alcance - 8) dir = this.face;
        else if (this.cd <= 0 && this.onGround) { this.atk = { t: 0, wind: 0.28, feito: false }; this.cd = this.P.cad; }
      } else if (this.modo === 'vai') {
        const dx = this.alvoX - this.cx();
        if (Math.abs(dx) < 10) {
          this.vx = 0;
          if (this.depois === 'fora') { this.modo = 'fora'; this.ally = false; if (V.fx && V.fx.emit) V.fx.emit('smoke', this.cx(), this.y + this.h / 2, { n: 10, c: '30,24,40' }); }
          else this.modo = this.depois || 'parado';
        } else dir = dx > 0 ? 1 : -1;
      } else if (this.modo === 'segue') {
        const dx = pcx - P.face * 50 - this.cx();
        if (Math.abs(dx) > 40) { dir = dx > 0 ? 1 : -1; if (Math.abs(dx) > 220) vel *= 1.5; }
        else this.face = pcx > this.cx() ? 1 : -1;
        // perdido (caiu longe, ficou preso atrás de parede): volta para trás de Zero sem ninguém ver
        if ((Math.abs(dx) > 1200 || this.y > G.room.h * T) && !AL.naTela(G, this)) { this.x = pcx - P.face * 90 - this.w / 2; this.y = P.y + P.h - this.h; this.vy = 0; }
      } else if (this.modo === 'parado') {
        this.face = pcx > this.cx() ? 1 : -1;
      }
      this.vx = dir * vel; if (dir) this.face = dir; this.moving = !!dir;
      if (dir && this.hitWall && this.onGround) { this.vy = -640; this.onGround = false; }
      this.especialT = Math.max(0, (this.especialT || 0) - dt);
      this.fisica(dt, G);
      if (agora(G) - (this._sv || 0) > 0.5) { this._sv = agora(G); AL.salva(G, this); }
    },
    fisica(dt, G) {
      this.vy = Math.min(900, this.vy + GRAV * dt); this.onGround = false;
      V.World.move(this, this.vx * dt, this.vy * dt, G.room, G.solids());
    },
    draw(ctx, cam, G) {
      if (this.modo === 'fora' || (this.cond && !this.visivel)) return;
      const x = this.x + this.w / 2 - cam.x, y = this.y + this.h - cam.y, P = this.P;
      const a = this.atk, pose = this.caido ? 'dead' : this.modo === 'conjura' ? 'special' : this.especialT > 0 ? 'special' : a ? (a.feito ? 'strike' : 'windup') : this.moving ? 'walk' : 'idle';
      const prog = a ? (a.feito ? Math.min(1, (a.t - a.wind) / 0.25) : a.t / a.wind) : 0;
      let ok = false; const A0 = ctx.globalAlpha;
      if (this.ilusao) ctx.globalAlpha = A0 * (0.62 + Math.sin(this.t * 9) * 0.12);
      if (P.actor && V.art.hasActor && V.art.hasActor(P.actor)) ok = V.art.drawActor(P.actor, ctx, x, y, this.face, { pose, t: this.t, prog, speed: Math.abs(this.vx), flash: this.flash, h: P.ah || P.h, mem: this.mem, dead: this.caido ? 1 : 0 });
      if (!ok && V.NPCS[P.npc]) V.art.drawPuppet(ctx, V.NPCS[P.npc], x, y, this.face, this.moving, this.t);
      ctx.globalAlpha = A0;
      if (this.ilusao) return;
      if (this.modo === 'conjura') {      // runas acesas em volta de quem conjura
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + P.cor + ',' + (0.4 + Math.sin(this.t * 6) * 0.2) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - 2, 46, 10, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
      if (!this.caido) AL.barra(ctx, x - 24, y - (P.ah || P.h) - 16, 48, this.hp / this.maxHp, this.sp / this.maxSp);
    },
  };
  AL.barra = function (ctx, x, y, w, fh, fs) {
    ctx.fillStyle = 'rgba(10,8,6,0.85)'; ctx.fillRect(Math.round(x), Math.round(y), w, 9);
    ctx.fillStyle = fh > 0.35 ? '#7aa84a' : '#c0402a'; ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, Math.max(0, (w - 2) * fh), 4);
    ctx.fillStyle = '#4a7ad0'; ctx.fillRect(Math.round(x) + 1, Math.round(y) + 6, Math.max(0, (w - 2) * fs), 2);
  };
  AL.salva = function (G, a) { const st = AL.estado(G.S, a.perfil); st.hp = Math.round(a.hp); st.sp = Math.round(a.sp); };
  // alvo: o monstro mais perto que esteja ao alcance do aliado (soldados não são alvo dele por conta própria)
  AL.alvoDe = function (G, a) {
    let best = null, bd = a.modo === 'parado' ? 160 : 420;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.state === 'dormant' || e.passive || e.oculto || (e.def && e.def.soldado && !e.hostilAliado)) continue;
      const d = Math.abs(e.cx() - a.cx()); if (d < bd && Math.abs(e.feetY() - a.feetY()) < 130) { bd = d; best = e; }
    }
    return best;
  };

  // ---------- entrega de consumíveis (do inventário de Zero) ----------
  AL.consumiveis = function (G) {
    return G.S.inv.filter((it) => { const d = V.itemDef(it.id); return d && d.type === 'consumivel' && d.usa && (d.usa.cura || d.usa.energia); });
  };
  AL.temConsumivel = (G) => AL.consumiveis(G).length > 0;
  AL.entrega = function (G, a, uid) {
    const it = G.find(uid); if (!it || !a || a.caido) return false;
    const d = V.itemDef(it.id); if (!d || !d.usa || !(d.usa.cura || d.usa.energia)) return false;
    let txt = '';
    if (d.usa.cura) { const h = Math.max(d.usa.cura, Math.round(d.usa.cura / Math.max(1, G.S.maxHp) * a.maxHp)); a.hp = Math.min(a.maxHp, a.hp + h); txt += ' +' + h + ' de vida'; }
    if (d.usa.energia) { const s = Math.round(d.usa.energia / 100 * a.maxSp); a.sp = Math.min(a.maxSp, a.sp + s); txt += ' +' + s + ' de fôlego'; }
    if (G.consomeUm) G.consomeUm(uid); else G.removeItem(uid);       // a mesma unidade da bolsa que o "usar" gastaria
    AL.salva(G, a);
    if (V.audio) V.audio.play('pickup');
    G.toast(a.P.nome.split(' ')[0] + ' recebeu ' + d.name + ':' + txt);
    if (E()) E().emite(G, 'entregar', { id: 'aliado_' + a.perfil });
    return true;
  };
  AL.abreEntrega = function (G, a) { G.menu = { type: 'mc_entrega', idx: 0, alvo: a }; if (V.audio) V.audio.play('ui'); };

  // ---------- falha e reinício ----------
  AL.falha = function (G, a) {
    const id = AL.missaoAtiva(G);
    G.toast(a.P.nome + ' caiu.');
    if (V.audio) V.audio.play('death');
    G.menu = { type: 'mc_falha', idx: 0, nome: a.P.nome, missao: id, t: 0 };
  };
  AL.missaoAtiva = function (G) {
    const S = G.S; if (!S.missoes) return null;
    for (const id in AL.MISSOES) if (S.missoes[id] && S.missoes[id].estado === 'ativa') return id;
    return null;
  };
  AL.recomeca = function (G, id) {
    const p = AL.pontos[id];
    if (V.sangue) V.sangue.limpa();
    if (p) {
      G.S = V.deepCopy(p.S); G.S.mats = G.S.mats || {}; if (E()) E().migra(G.S); V.mundo.repara(G.S);
      G.player = new V.Player(); G.menu = null; G.dialog = null; G.deathShown = false; G.scene = 'play';
      G.loadRoom(p.room, null, p.at); G.fade = { a: 1, dir: -1, cb: null };
      G.toast('A missão recomeça.');
      return true;
    }
    // sem retrato (o jogo foi recarregado no meio da missão): volta ao começo pelos dados da missão
    const M = AL.MISSOES[id]; if (!M) { G.menu = null; return false; }
    const S = G.S;
    if (S.missoes[id]) S.missoes[id].prog = {};
    for (const k of Object.keys(S.flags)) if (M.prefixo && k.indexOf(M.prefixo) === 0) delete S.flags[k];
    S.mc = S.mc || {}; for (const sala of M.salas || []) delete S.mc[sala];
    AL.cheio(S, M.perfil);
    if (G.player.dead) { G.player = new V.Player(); }
    G.menu = null; G.dialog = null; G.deathShown = false; G.scene = 'play';
    if (S.hp <= 0) S.hp = Math.round(S.maxHp * 0.5);
    G.loadRoom(M.inicio[0], M.inicio[1]); G.fade = { a: 1, dir: -1, cb: null };
    G.toast('A missão recomeça.');
    return true;
  };
  // a missão começa: retrato do estado (como um salvamento em memória) e o aliado com a vida cheia
  AL.marcaInicio = function (G, id) {
    const M = AL.MISSOES[id]; if (!M) return;
    AL.cheio(G.S, M.perfil);
    const P = G.player;
    AL.pontos[id] = { S: V.deepCopy(G.S), room: G.room.id, at: { x: P.x, y: P.y, face: P.face } };
  };

  // ---------- grade/portão que Zero abre para o aliado (sólido para todos enquanto fechado) ----------
  V.KINDS.mc_grade = {
    make(d, G) { const ab = !!G.S.flags[d.flag] !== !!d.inv; return { id: d.id, flag: d.flag, inv: !!d.inv, x: d.tx * T, y: (d.ty - (d.h || 3)) * T, w: T, h: (d.h || 3) * T, open: ab ? 1 : 0, label: d.label }; },
    solid() { return this.open >= 0.95 ? null : { x: this.x, y: this.y + this.h * this.open, w: this.w, h: this.h * (1 - this.open) }; },
    update(dt, G) { const alvo = (!!G.S.flags[this.flag] !== this.inv) ? 1 : 0; this.open += V.sign(alvo - this.open) * Math.min(Math.abs(alvo - this.open), dt * 0.8); },
    draw(ctx, cam) { V.art.drawDoor(ctx, this.x - cam.x, this.y - cam.y, this.w, this.h, this.open, this.open < 0.5); },
  };

  // ---------- roteiro de sala: etapas que a missão cumpre em ordem (S.mc[sala]) ----------
  // V.MC_ROTEIRO[sala] = [ { quando(G,c), faz(G,c), onda: [[kind, tx], ...], ate(G,c) } ]
  V.KINDS.mc_ctrl = {
    make(d) { return { id: d.id, sala: d.sala, c: { t: 0 }, ini: false, x: 0, y: 0 }; },
    update(dt, G) {
      const L = V.MC_ROTEIRO && V.MC_ROTEIRO[this.sala]; if (!L) return;
      const S = G.S; S.mc = S.mc || {};
      const c = this.c; c.t += dt; c.dt = dt; c.ally = AL.aliado(G);
      if (G.cena) return;
      let i = S.mc[this.sala] || 0; if (i >= L.length) return;
      const st = L[i];
      if (!this.ini) {
        if (st.quando && !st.quando(G, c)) return;
        this.ini = true; c.ondaN = 0; c.etT = 0;
        if (st.faz) st.faz(G, c);
        if (st.onda) AL.onda(G, st.onda, this.sala + '_' + i);
        return;
      }
      c.etT += dt;
      // os bichos da onda caçam sem desistir (rastro de Zero ou do aliado): nenhum fica perdido patrulhando
      if ((c.cacaT = (c.cacaT || 0) - dt) <= 0) {
        c.cacaT = 0.5;
        for (const e of G.ents) if (e.type === 'enemy' && e._mcOnda && !e.dead && (e.state === 'patrol' || e.state === 'search')) { e.lastSeenX = G.player.x + G.player.w / 2; e.lost = 0; e.go('chase'); }
      }
      if (st.onda && AL.vivos(G, this.sala + '_' + i) > 0) return;
      if (st.ate && !st.ate(G, c)) return;
      this.ini = false; S.mc[this.sala] = i + 1;
      if (st.fim) st.fim(G, c);
    },
    draw() {},
  };
  AL.onda = function (G, lista, tag) {
    for (const [kind, tx, op] of lista) {
      if (!V.ENEMIES[kind]) continue;
      const e = new V.Enemy({ kind, tx: Math.max(2, Math.min(G.room.w - 3, tx)), ty: 10, noGold: true }, G);
      e.id = undefined; e._mcOnda = tag; e.huntAllies = true; e.go(op && op.dorme ? 'dormant' : 'chase'); e.lastSeenX = G.player.x;
      if (op && op.surge) e.surgindo = 0.55;
      G.ents.push(e);
    }
  };
  AL.vivos = (G, tag) => G.ents.filter((e) => e.type === 'enemy' && e._mcOnda === tag && !e.dead && !e.removed).length;
  AL.etapa = (G, sala) => ((G.S.mc || {})[sala] || 0);

  // ---------- cenas dirigidas no motor (câmera, faixas de cinema, legendas, corte seco) ----------
  // AL.cena(G, beats, fim): beats = [{ d, ini(G,c), upd(G,c,dt,k), txt, quem, preto, camX(G,c) }]
  AL.cena = function (G, beats, fim, op) {
    G.cena = { beats, i: -1, t: 0, c: { ents: {} }, fim, segura: 0, op: op || {}, t0: performance.now() };
    AL.cenaProx(G);
  };
  AL.cenaProx = function (G) {
    const C = G.cena; if (!C) return;
    C.i++; C.t = 0;
    if (C.i >= C.beats.length) { AL.cenaFim(G); return; }
    const b = C.beats[C.i];
    if (b.ini) b.ini(G, C.c);
    if (b.som && V.audio) { if (/\//.test(b.som)) { if (V.audio.som) V.audio.som(b.som, b.vol); } else V.audio.play(b.som); }
  };
  AL.cenaFim = function (G) {
    const C = G.cena; if (!C) return;
    G.cena = null;
    if (C.fim) C.fim(G, C.c);
  };
  AL.pulaCena = function (G) {
    const C = G.cena; if (!C) return;
    for (let i = C.i; i < C.beats.length; i++) { const b = C.beats[i]; if (i > C.i && b.ini) b.ini(G, C.c); if (b.upd) b.upd(G, C.c, 0, 1); }
    AL.cenaFim(G);
  };
  function cenaUpdate(G, dt) {
    const C = G.cena, I = V.input, b = C.beats[C.i];
    G.time += dt; G.shakeT = Math.max(0, G.shakeT - dt); G.cardT = Math.max(0, G.cardT - dt);
    for (const t of G.toasts) t.t -= dt; G.toasts = G.toasts.filter((t) => t.t > 0);
    const F = G.fade; if (F.dir === -1) { F.a -= dt * 3.5; if (F.a <= 0) { F.a = 0; F.dir = 0; } }
    if (V.fx && V.fx.update) V.fx.update(dt, G);
    // segurar o dedo em qualquer lugar da tela também pula (só o dedo que encostou depois que a cena começou:
    // a alavanca que já estava apertada no jogo não conta)
    const segura = I.down('interact') || I.down('jump') || !!(V.cutscene && V.cutscene.dedoDesde && V.cutscene.dedoDesde(C.t0));
    C.segura = segura ? C.segura + dt : Math.max(0, C.segura - dt * 2);
    if (C.segura >= 1.2 && !C.op.semPular) { C.segura = 0; AL.pulaCena(G); return; }
    if (!b) { AL.cenaFim(G); return; }
    C.t += dt;
    const k = Math.min(1, C.t / Math.max(0.01, b.d));
    for (const e of G.ents) if (e.cenaT != null) e.cenaT += dt;
    if (b.upd) b.upd(G, C.c, dt, k);
    if (b.camX) { const tx = V.clamp(b.camX(G, C.c) - V.W / 2, 0, Math.max(0, G.room.w * T - V.W)); G.cam.x = V.lerp(G.cam.x, tx, 1 - Math.pow(0.05, dt)); }
    if (C.t >= b.d) AL.cenaProx(G);
  }
  function cenaDraw(ctx, G) {
    const C = G.cena; if (!C) return; const b = C.beats[C.i]; const W = V.W, H = V.H;
    if (b && b.preto) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    if (b && b.desenha) b.desenha(ctx, G, C.c, C.t);          // plano desenhado à mão (close dos sustos: src/sustos_cena.js)
    if (b && b.vermelho) { const a = 0.18 + Math.sin(G.time * 7) * 0.08; const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, 'rgba(160,10,10,' + a + ')'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 40); ctx.fillRect(0, H - 40, W, 40);
    if (b && b.txt) {
      const a = Math.max(0, Math.min(1, C.t / 0.4, (b.d - C.t) / 0.4));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = (b.quem ? 'bold ' : 'italic ') + '17px Georgia, serif';
      ctx.fillStyle = b.quem ? '#f0d9a0' : '#e8dcc0';
      ctx.fillText((b.quem ? b.quem + ': ' : '') + b.txt, W / 2, H - 14); ctx.restore();
    }
    if (!C.op.semPular) { ctx.fillStyle = 'rgba(200,190,160,0.45)'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(V.toque && V.toque.ativo ? 'Segure o dedo na tela para pular' : 'Segure E para pular', W - 14, 26); ctx.textAlign = 'left'; }
  }
  AL.cenaUpdate = cenaUpdate; AL.cenaDraw = cenaDraw;

  // ---------- HUD do aliado ----------
  AL.hud = function (ctx, G) {
    if (G.scene !== 'play' || G.cena || !G.ents) return;
    const vis = AL.lista(G).filter((a) => a.modo !== 'fora' && !a.ilusao && !(a.cond && !a.visivel) && AL.naTela(G, a));
    let y = 98;
    for (const a of vis) {
      ctx.fillStyle = 'rgba(8,6,4,0.7)'; ctx.fillRect(16, y, 196, 38);
      ctx.fillStyle = '#e8d8b0'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(a.P.nome + (a.modo === 'conjura' ? ' (conjurando)' : ''), 22, y + 13);
      ctx.fillStyle = '#2a1a14'; ctx.fillRect(22, y + 18, 182, 8); ctx.fillStyle = a.hp / a.maxHp > 0.35 ? '#7aa84a' : '#c0402a'; ctx.fillRect(22, y + 18, 182 * a.hp / a.maxHp, 8);
      ctx.fillStyle = '#141c2a'; ctx.fillRect(22, y + 29, 182, 4); ctx.fillStyle = '#4a7ad0'; ctx.fillRect(22, y + 29, 182 * a.sp / a.maxSp, 4);
      if (a.hp / a.maxHp < 0.35 && Math.sin(G.time * 6) > 0) { ctx.fillStyle = '#ff9a7a'; ctx.font = '11px sans-serif'; ctx.fillText(AL.temConsumivel(G) ? 'Precisa de ajuda: E perto dele(a) para entregar' : 'Precisa de ajuda!', 22, y + 50); y += 12; }
      y += 44;
    }
    // a fúria de Zero depois da punição de Rayden (até a Primeira Centelha, etapa 38)
    const f = G.S.flags;
    if (f.furia_zero && !f.centelha_ini && G.room && G.room.id === 'posto_leste') {
      const W = V.W, H = V.H, a = 0.12 + Math.max(0, Math.sin(G.time * 5.2)) * 0.12;
      const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, 'rgba(150,10,10,' + a + ')');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
  };

  // ---------- menus: entrega e falha ----------
  function instalaMenus() {
    const U = V.ui; if (!U || !U.MENUS || U.MENUS.mc_entrega) return;
    U.MENUS.mc_entrega = {
      update(G, m, dt, k) {
        const L = AL.consumiveis(G), I = V.input;
        if (k.back() || !L.length || !m.alvo || m.alvo.caido) { I.consume('pause'); G.menu = null; return; }
        k.nav(m, L.length); m.idx = Math.min(m.idx, L.length - 1);
        if (k.confirm()) { I.consume('interact'); I.consume('jump'); AL.entrega(G, m.alvo, L[m.idx].uid); if (!AL.consumiveis(G).length || (m.alvo.hp >= m.alvo.maxHp && m.alvo.sp >= m.alvo.maxSp)) G.menu = null; }
      },
      draw(ctx, G, m, kit) {
        const L = AL.consumiveis(G), a = m.alvo, W = kit.W;
        kit.panel(ctx, W / 2 - 250, 110, 500, 300);
        ctx.textAlign = 'center'; ctx.fillStyle = '#f0d9a0'; ctx.font = kit.font(22, 'bold'); ctx.fillText('Entregar a ' + (a ? a.P.nome : ''), W / 2, 146);
        if (a) { ctx.font = kit.font(14); ctx.fillStyle = '#cbbd9c'; ctx.fillText('Vida ' + Math.ceil(a.hp) + '/' + a.maxHp + '  ·  Fôlego ' + Math.ceil(a.sp) + '/' + a.maxSp, W / 2, 170); }
        ctx.textAlign = 'left';
        L.forEach((it, i) => {
          const d = V.itemDef(it.id), sel = i === m.idx, y = 200 + i * 30;
          ctx.fillStyle = sel ? '#f0d9a0' : '#a89a7c'; ctx.font = kit.font(16, sel ? 'bold' : '');
          ctx.fillText((sel ? '▸ ' : '  ') + d.name + ((it.n || 1) > 1 ? ' ×' + it.n : '') + '   (' + (d.usa.cura ? 'vida' : '') + (d.usa.cura && d.usa.energia ? ' e ' : '') + (d.usa.energia ? 'fôlego' : '') + ')', W / 2 - 220, y);
          kit.linha(m, 'idx', i, W / 2 - 230, y - 21, 460, 30);
        });
        ctx.textAlign = 'center'; ctx.fillStyle = '#7a6a4c'; ctx.font = kit.font(13); ctx.fillText(kit.toque() ? 'Toque no item e de novo para entregar (sai da bolsa de Zero) · ☰ volta' : 'E entregar (sai da bolsa de Zero) · Esc voltar', W / 2, 396); ctx.textAlign = 'left';
      },
    };
    U.MENUS.mc_falha = {
      update(G, m, dt, k) {
        m.t += dt; if (m.t < 0.8) return;
        k.nav(m, 3);
        if (k.confirm()) {
          const I = V.input; I.consume('interact'); I.consume('jump');
          if (m.idx === 0) AL.recomeca(G, m.missao);
          else if (m.idx === 1) { const tst = !!(G.S && G.S.teste), slot = tst ? G.lastSlotTeste : (G.lastSlot || (V.storage.get('meta') || {}).lastSlot); if (slot && G.readSlot(slot, tst)) G.loadSlot(slot, tst); else G.toast('Nenhum salvamento. Use a fogueira para salvar.'); }
          else { G.menu = null; G.scene = 'title'; U.openTitle(); }
        }
      },
      draw(ctx, G, m, kit) {
        const W = kit.W, H = kit.H;
        ctx.fillStyle = 'rgba(40,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.fillStyle = '#c0281c'; ctx.font = kit.font(46, 'bold'); ctx.fillText('MISSÃO FALHOU', W / 2, H / 2 - 92);
        ctx.fillStyle = '#e8d0b0'; ctx.font = kit.font(17); ctx.fillText(m.nome + ' caiu. Proteger o aliado faz parte da missão.', W / 2, H / 2 - 56);
        ['Recomeçar a missão', 'Carregar último salvamento', 'Menu principal'].forEach((t, i) => {
          ctx.fillStyle = m.idx === i ? '#f0d9a0' : '#8a7a5c'; ctx.font = kit.font(22, m.idx === i ? 'bold' : ''); ctx.fillText((m.idx === i ? '▸ ' : '') + t, W / 2, H / 2 - 4 + i * 42);
          if (m.t >= 0.8) kit.linha(m, 'idx', i, W / 2 - 200, H / 2 - 4 + i * 42 - 28, 400, 40);     // só depois da espera do update
        });
        if (kit.toque() && m.t >= 0.8) { ctx.fillStyle = '#9a7a6a'; ctx.font = kit.font(13); ctx.fillText('toque na opção e de novo para confirmar', W / 2, H / 2 + 134); }
        ctx.textAlign = 'left';
      },
    };
  }

  // ---------- instalação (envolve funções existentes, sem editar os arquivos de outras equipes) ----------
  AL.instala = function () {
    if (AL._ok) return; AL._ok = true;
    const G = V.game;
    instalaMenus();
    // quem age neste quadro: inimigos e o que eles lançam
    const EU = V.Enemy.prototype.update;
    V.Enemy.prototype.update = function (dt, G2) { const p = AL.atacante; AL.atacante = this; try { return EU.call(this, dt, G2); } finally { AL.atacante = p; } };
    for (const k of ['especial', 'esp_proj', 'esp_area']) {
      const K = V.KINDS[k]; if (!K || !K.update) continue;
      const up = K.update;
      K.update = function (dt, G2) { const p = AL.atacante; AL.atacante = this.dono === 'zero' ? null : this.ator; try { return up.call(this, dt, G2); } finally { AL.atacante = p; } };
    }
    // soldados não caçam aliados (a caça de aliados só vale para monstros)
    const sold = (e) => e.def && e.def.soldado;
    const lr = G.loadRoom;
    G.loadRoom = function (id, spawn, at) {
      const r = lr.apply(this, arguments);
      const room = G.room;
      if (room && room.mcAliado) for (const e of G.ents) if (e.type === 'enemy' && !sold(e)) e.huntAllies = true;
      for (const e of G.ents) if (e.type === 'enemy' && sold(e)) e.huntAllies = false;
      G.cena = null;
      return r;
    };
    // grades de missão entram nas colisões
    const so = G.solids;
    G.solids = function () { const out = so.call(this); for (const e of G.ents) if (e.kind === 'mc_grade') { const s = e.solid(); if (s) out.push(s); } return out; };
    // cena dirigida: o mundo para, só a cena anda
    const upd = G.update;
    G.update = function (dt) { if (G.cena && G.scene === 'play' && !G.menu && !G.dialog) { cenaUpdate(G, dt); return; } return upd.call(this, dt); };
    const dr = G.draw;
    G.draw = function (ctx) { dr.call(this, ctx); if (G.cena && G.scene === 'play') cenaDraw(ctx, G); };
    const ud = V.ui.draw;
    V.ui.draw = function (ctx, G2) { if (G2.cena && G2.scene === 'play') return; ud.call(this, ctx, G2); AL.hud(ctx, G2); };
    // missão de aliado começou: retrato para o reinício
    if (E()) E().on('missao_inicia', (G2, d) => { if (AL.MISSOES[d.id]) AL.marcaInicio(G2, d.id); });
    if (E()) E().on('missao_feita', (G2, d) => { if (AL.MISSOES[d.id]) delete AL.pontos[d.id]; });
    // os roteiros das cenas e das missões (data/cutscenes_coliseu.js, data/missoes_coliseu.js)
    for (const fn of AL.aoInstalar || []) try { fn(); } catch (err) { V.note && V.note('aliados: ' + err.message); }
  };
  AL.aoInstalar = AL.aoInstalar || [];
  // os arquivos de dados registram aqui o que precisa do jogo montado (roda na hora se já instalou)
  AL.registra = function (fn) { if (AL._ok) { try { fn(); } catch (err) { V.note && V.note('aliados: ' + err.message); } } else AL.aoInstalar.push(fn); };
})((window.V = window.V || {}));
