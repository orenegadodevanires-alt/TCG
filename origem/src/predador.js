(function (V) {
  'use strict';
  // Comportamento predatório (Operação 11/11, Superprompt 10, §3.4 e §6).
  //
  // Os monstros deixam de ser objetos parados que acordam quando Zero chega perto. Toda criatura que
  // mora numa sala nasce caçando: anda, fareja, escuta, segue o rastro de Zero e procura qualquer humano.
  // É um envoltório da IA de src/enemy.js (não a substitui): os estados continuam os mesmos (patrol,
  // chase, search, windup...), este módulo só decide PARA ONDE a criatura vai e QUANDO ela sabe de Zero.
  //
  //   sentidos   por espécie (V.SENTIDOS em data/enemies.js): olfato (pontos do rastro), audição (barulho
  //              que Zero faz: andar, correr, golpear, cair), vibração (passos no chão), visão (a de sempre)
  //              e território (sabe que há presa por perto e puxa a ronda para lá, sem atacar às cegas)
  //   intervalo  os sentidos rodam em intervalos (0,25 s perto, 0,7 s longe, 1,5 s muito longe), nunca por
  //              quadro; o andar de cada quadro é o da IA antiga (barato)
  //   paredes    a criatura só anda com V.World.move (colide com tudo); quem segue o olfato vai pelos pontos
  //              por onde Zero andou, que por definição são chão percorrível. Travou numa parede: muda de
  //              caminho; travou várias vezes no mesmo lugar: cerca a área por uns segundos (sem laço)
  //   fora da sala  ao sair, cada criatura guarda posição e ronda; ao voltar, ela andou um pouco pelo
  //              trecho de chão em que estava (nunca atravessa parede, nunca nasce a menos de 480 px de Zero)
  //   humanos    monstros atacam pessoas, figurantes e soldados (src/rotinas.js); gente comum foge e escapa,
  //              soldados lutam e recuam feridos; ninguém do povo morre na simulação do dia a dia
  //   roteiro    chefes, duelos, soldados Fozag, criaturas passivas, de passo de história, acordadas por
  //              evento e as das salas de silêncio (enigmas de furtividade) mantêm o comportamento antigo
  const T = V.TILE;
  if (V.predador) return;
  const PR = (V.predador = {
    ligado: true, rastro: [], sala: null, memoria: {}, ruido: 0, ruidoT: 0, humanos: [], stats: { sentidos: 0, quadros: 0 },
    INTERVALO: { perto: 0.25, longe: 0.7, muitoLonge: 1.5 },
  });

  // ---------- quem segue o roteiro ----------
  let ROTEIRO_IDS = null;
  function idsDeRoteiro() {
    if (ROTEIRO_IDS) return ROTEIRO_IDS;
    ROTEIRO_IDS = new Set();
    const ids = new Set();
    for (const r in (V.ROOMS || {})) for (const e of V.ROOMS[r].entities || []) if (e.type === 'enemy' && e.id) ids.add(e.id);
    for (const k in (V.EVENTS || {})) {
      let src = ''; try { src = String(V.EVENTS[k]); } catch (err) { continue; }
      if (src.indexOf('wakeEnemies') < 0 && src.indexOf("'dormant'") < 0) continue;
      for (const id of ids) if (src.indexOf("'" + id + "'") >= 0) ROTEIRO_IDS.add(id);
    }
    return ROTEIRO_IDS;
  }
  PR.idsDeRoteiro = idsDeRoteiro;
  const SILENCIO = /^(prov_c|lab_c|camara_campo|ruinas_d|sub_b|cofre_sino|ponte|torre|mirante|c1_lago)$/;   // c1_lago: caça de espreita da N05
  // o monstro é de roteiro? (fica com o comportamento antigo)
  PR.roteiro = function (e, G) {
    const d = e.def || {};
    if (d.chefe || d.duelo || d.gigante || d.actor || d.soldado || d.puppet || d.sp || d.esp || e.phase || d.phase) return true;
    if (e.passive || e.defeatStep || e.cacador || e.espreitar || e.presaLago) return true;
    if (e.roteiro) return true;
    if (e.id && idsDeRoteiro().has(e.id)) return true;
    const r = G && G.room;
    if (r && (r.arena || r.semEmboscada || SILENCIO.test(r.id))) return true;
    // a Trilha Leste durante a missão do C04 (etapas 31–35): as criaturas foram atraídas pela isca e esperam a
    // emboscada do roteiro; fora desse trecho da campanha elas caçam normalmente
    if (r && r.id === 'trilha_leste' && G.S && G.S.flags && G.S.flags.c03_fim && G.S.step >= 31 && G.S.step <= 35) return true;
    if (e.id && /^pc_/.test(e.id)) return true;
    return false;
  };

  // ---------- perfil de sentidos ----------
  const BASE = { via: ['audicao'], faro: 0, memoria: 25, ouvido: 1, vibra: 0, territorio: 1000, persiste: 4, passada: 0, estilo: 'patrulha' };
  PR.perfil = function (e) {
    if (e._perfil && e._perfilDe === e.kind) return e._perfil;
    const s = Object.assign({}, BASE, (V.SENTIDOS || {})[e.kind] || {});
    if (!s.passada && !(e.def && e.def.hover)) s.passada = Math.max(60, Math.round(Math.max(e.def.h, e.def.w) * 1.05));
    e._perfil = s; e._perfilDe = e.kind; return s;
  };

  // ---------- trecho de chão onde a criatura está (para mexer nela fora da tela sem atravessar parede) ----------
  function livre(room, tx, ty) { const t = V.World.tileAt(room, tx, ty); return !t || t === 3 || t === 2; }
  PR.trecho = function (room, x, feetY, alt) {
    const ty = Math.floor((feetY - 2) / T), tx0 = Math.floor(x / T), n = Math.max(2, Math.ceil((alt || 96) / T));
    const ok = (tx) => { if (tx < 1 || tx >= room.w - 1 || !V.World.groundAt(room, (tx + 0.5) * T, feetY + 2)) return false; for (let k = 0; k < n; k++) if (!livre(room, tx, ty - k)) return false; return true; };
    if (!ok(tx0)) return null;
    let a = tx0, b = tx0;
    while (a - 1 >= 1 && ok(a - 1)) a--;
    while (b + 1 < room.w - 1 && ok(b + 1)) b++;
    return { x0: (a + 0.5) * T, x1: (b + 0.5) * T };
  };

  // ---------- estímulos de Zero (uma vez por quadro, barato) ----------
  function barulhoDeZero(G) {
    const P = G.player; if (!P || P.dead) return 0;
    const v = Math.abs(P.vx);
    let r = v > 150 ? 430 : v > 40 ? 240 : 70;
    if (P.atk) r = Math.max(r, 520);
    if (P.landT > 0) r = Math.max(r, 470);
    if (P.dashT > 0) r = Math.max(r, 320);
    if (V.input && V.input.down && V.input.down('down') && v < 40) r = 0;          // agachado e parado: silêncio
    if (V.escondido && V.escondido(G)) r *= 0.3;
    return r;
  }
  function rastrear(G) {
    const P = G.player; if (!P || P.dead) return;
    const R = PR.rastro, x = P.x + P.w / 2, y = P.y + P.h, ult = R[R.length - 1];
    if (ult && G.time - ult.t < 0.35) return;
    if (ult && Math.abs(ult.x - x) < 26 && Math.abs(ult.y - y) < 26) { ult.t = G.time; return; }   // parado: o cheiro fica mais forte ali
    if (!P.onGround && ult && G.time - ult.t < 0.8) return;                                     // no ar não deixa marca no chão
    R.push({ x, y, t: G.time }); if (R.length > 110) R.shift();
  }

  // ---------- sentidos de uma criatura (em intervalos) ----------
  // devolve { x, forca, via } ou null. forca: 1 vê, 0,8 ouve, 0,7 sente o chão, 0,6 fareja, 0,3 território
  PR.sentir = function (e, G) {
    const P = G.player; PR.stats.sentidos++;
    if (!P || P.dead) return null;
    const pr = PR.perfil(e), px = P.x + P.w / 2, py = P.y + P.h, dx = px - e.cx(), dist = Math.abs(dx), dy = Math.abs(py - e.feetY());
    const sangra = G.S && G.S.hp / Math.max(1, G.S.maxHp) < 0.35 ? (pr.sangue || 1.3) : 1;
    if (e.canSee(P)) return { x: px, forca: 1, via: 'visao' };
    for (const via of pr.via) {
      if (via === 'audicao') {
        const r = PR.ruido * (pr.ouvido || 1);
        if (r > 0 && dist < r && dy < 260) return { x: px + (Math.random() - 0.5) * dist * 0.12, forca: 0.8, via };
      } else if (via === 'vibracao') {
        const v = Math.abs(P.vx), r = (pr.vibra || 0) * (v > 150 ? 1.35 : 1);
        if (P.onGround && v > 40 && dist < r && dy < 120) return { x: px, forca: 0.7, via };
      } else if (via === 'olfato' && pr.faro) {
        const R = PR.rastro, faro = pr.faro * sangra, mem = (pr.memoria || 25) * sangra;
        // o ponto mais novo do rastro que ela alcança com o faro; daí segue alguns pontos adiante (mais frescos)
        for (let i = R.length - 1; i >= 0; i--) {
          const p = R[i]; if (G.time - p.t > mem) break;
          if (Math.abs(p.x - e.cx()) < faro && Math.abs(p.y - e.feetY()) < 150) {
            let j = i; while (j + 1 < R.length && Math.abs(R[j + 1].x - e.cx()) < faro * 1.4 && Math.abs(R[j + 1].y - e.feetY()) < 150 && j - i < 5) j++;
            return { x: R[j].x, forca: 0.6, via, ponto: j };
          }
        }
      }
    }
    if (dist < (pr.territorio || 1000) * sangra && dy < 400) return { x: px + (Math.random() - 0.5) * 320, forca: 0.3, via: 'territorio' };
    return null;
  };

  // ---------- aplicar o que sentiu ----------
  function rugir(e, G, perto) {
    if (G.time - (e._rugiu || -99) < 4) return;
    e._rugiu = G.time; if (V.audio) V.audio.play(perto ? 'growl' : 'growl_far');
  }
  // fichas de ataque: no máximo PR.MAX_ATACANTES criaturas avançam sobre Zero ao mesmo tempo; as outras
  // rondam por perto, a uma distância de espreita, e entram quando uma vaga abre (cai, perde o rastro, recua).
  // Sem isso, todas as que sentem Zero convergem juntas e o deserto vira um moedor (C05: três caçadoras de uma vez).
  PR.MAX_ATACANTES = 2;
  const ATACA = { chase: 1, notice: 1, windup: 1, strike: 1, recover: 1, esp: 1 };
  function vagaDeAtaque(e, G) {
    if (!e._daSala) return true;                      // trazida por evento, horda ou cena: luta como o roteiro manda
    const P = G.player; if (Math.abs(P.x + P.w / 2 - e.cx()) < 180) return true;   // Zero veio até ela: ela responde
    let n = 0;
    for (const o of G.ents) if (o !== e && o.type === 'enemy' && o._caca && o._daSala && !o.dead && ATACA[o.state]) n++;
    return n < PR.MAX_ATACANTES;
  }
  function espreita(e, G) {
    const P = G.player, px = P.x + P.w / 2, lado = V.sign(e.cx() - px) || 1, tr = e._trecho;
    const alvo = px + lado * (300 + Math.random() * 120);
    e.home = tr ? V.clamp(alvo, tr.x0, tr.x1) : alvo; e.face = -lado;
    if (e.state !== 'patrol') e.go('patrol');
    e._espreitaT = G.time;
  }
  PR.vagaDeAtaque = vagaDeAtaque;
  function aplicar(e, G, s) {
    e._sinal = s;
    if (!s) return;
    const P = G.player, dist = Math.abs(P.x + P.w / 2 - e.cx());
    if (s.forca >= 0.5) {
      e._sentiuT = G.time; e._via = s.via;
      if (e.state === 'chase') { if (s.via !== 'visao') { e.lastSeenX = s.x; } e.lost = 0; return; }
      if (e.state === 'patrol' || e.state === 'search') {
        if (e.cercoT > G.time) return;                // cercando: não insiste na mesma parede
        if (!vagaDeAtaque(e, G)) { espreita(e, G); return; }
        e.lastSeenX = s.x; e.lost = 0; e.face = V.sign(s.x - e.cx()) || e.face;
        if (s.via === 'visao' && dist < 600) { e.go('notice'); rugir(e, G, true); }   // vê de perto: a pausa curta do bote
        else { e.go('chase'); rugir(e, G, dist < 420); }
        e._cacando = true;
      }
    } else if (e.state === 'patrol' && s.forca > 0) {
      // território: a presa está por aí. A ronda anda para o lado dela (sem atacar às cegas)
      const tr = e._trecho, alvo = tr ? V.clamp(s.x, tr.x0, tr.x1) : s.x;
      e.home = e.home + V.clamp(alvo - e.home, -260, 260);
    }
  }

  // ---------- presas humanas ----------
  // h: entidade humana (figurante, pessoa, soldado...). Gente comum não tem vida: o golpe assusta e derruba,
  // ela foge mais rápido; soldado perde vida e recua quando ferido (src/rotinas.js decide).
  PR.humanoValido = function (h) {
    if (!h || h.gone || h.removed || h.abrigado || h.dentro) return false;
    if (h.kind === 'vigia' && h.ativo && V.game && !h.ativo(V.game)) return false;
    return true;
  };
  function presaHumana(e, G) {
    if (!PR.humanos.length) return null;
    const d = e.defAtual || e.def, pr = PR.perfil(e);
    let best = null, bd = 1e9;
    for (const h of PR.humanos) {
      if (!PR.humanoValido(h)) continue;
      if (e._presaCd && e._presaCd[h.id] > G.time) continue;
      const dist = Math.abs(h.x - e.cx()), dy = Math.abs(h.y - e.feetY());
      if (dy > 120) continue;
      // personagens da história só viram presa quando muito perto (a criatura passa e dá o bote); figurantes
      // e soldados são presa de verdade
      const historia = h.kind === 'pessoa' || h.kind === 'conversa' || h.kind === 'npc' || h.kind === 'vigia';
      const alcance = historia ? 200 : Math.max(d.sight * 0.8, (h.gritando ? 420 : 0) * (pr.ouvido || 1), h.soldado ? 300 : 0);
      if (dist < alcance && dist < bd) { bd = dist; best = h; }
    }
    return best;
  }
  PR.golpeHumano = function (e, h, G) {
    const at = (e.defAtual || e.def).attack;
    if (V.rotinas && V.rotinas.golpeado) V.rotinas.golpeado(G, h, e, at.dmg);
    else { h.medoT = 6; }
    if (V.fx) V.fx.emit('hit', h.x, h.y - 50, { n: 4, dir: e.face });
    if (V.audio) V.audio.play('bite', { ent: e });
  };
  // estados próprios da caça a humano (o resto da IA não sabe de humanos): h_caca, h_windup, h_strike, h_recover
  function cacaHumano(e, dt, G) {
    const d = e.defAtual || e.def, at = d.attack, h = e.presa;
    e.t += dt; e.st += dt; e.flash = Math.max(0, e.flash - dt * 1.5); e.cool = Math.max(0, e.cool - dt); e.showHp = Math.max(0, e.showHp - dt);
    const valido = PR.humanoValido(h);
    const largar = () => { if (h && h.id) (e._presaCd = e._presaCd || {})[h.id] = G.time + 14; e.presa = null; e.go('patrol'); e.home = e.cx(); };
    if (!valido && e.state !== 'h_recover') { largar(); e.physics(dt, G); return; }
    const dx = (h ? h.x : e.cx()) - e.cx(), dir = V.sign(dx) || e.face, adx = Math.abs(dx);
    switch (e.state) {
      case 'h_caca':
        if (e.st > 7 || adx > 1100) { largar(); break; }             // não fica preso atrás de gente sem propósito
        if (adx < at.range && Math.abs(h.y - e.feetY()) < 90 && e.cool <= 0 && e.onGround) { e.vx = 0; e.go('h_windup'); if (V.audio) V.audio.play('growl', { ent: e }); break; }
        if (!e.walk(G, dir, d.chaseSpeed * 0.92)) { largar(); }
        break;
      case 'h_windup':
        e.vx = 0; e.face = dir;
        if (e.st >= at.windup) { e.go('h_strike'); e.hitDone = false; e.vx = e.face * at.lunge * 0.7; e.vy = -160; e.onGround = false; }
        break;
      case 'h_strike':
        if (!e.hitDone && valido) {
          const hb = { x: e.face > 0 ? e.cx() : e.cx() - at.hitW, y: e.feetY() - at.hitH, w: at.hitW, h: at.hitH };
          const hr = h.rect ? h.rect() : { x: h.x - 20, y: h.y - 90, w: 40, h: 90 };
          if (V.overlap(hb, hr)) { e.hitDone = true; PR.golpeHumano(e, h, G); }
        }
        if (e.st >= at.active) { e.cool = at.cooldown; e.go('h_recover'); }
        break;
      case 'h_recover':
        e.vx *= Math.pow(0.003, dt);
        if (e.st >= at.recover) { if (valido) e.go('h_caca'); else largar(); }
        break;
    }
    e.physics(dt, G);
  }

  // ---------- passada: a animação anda com o chão ----------
  // fase em quadros de andar: avança n quadros a cada 'passada' px percorridos (o pé não desliza)
  function passada(e, dt) {
    const pr = PR.perfil(e); if (!pr.passada) return;
    const B = V.art && V.art.bes && e.def.sprite && V.art.bes[e.def.sprite];
    const n = B && B.walk ? B.walk.length : 8;
    e._fase = ((e._fase || 0) + dt * n * Math.abs(e.vx) / pr.passada) % 1e6;
  }

  // ---------- memória fora da sala ----------
  function guardaSala(G, salaId) {
    const mem = (PR.memoria[salaId] = { t: G.time, quem: {} });
    for (const e of G.ents) if (e.type === 'enemy' && e._caca && !e.dead && !e.removed && e.id && !e.emboscada) mem.quem[e.id] = { x: e.x, home: e.home, face: e.face, hp: e.hp };
    // limpa memórias muito velhas (o mundo não guarda cem salas)
    const ks = Object.keys(PR.memoria); if (ks.length > 12) delete PR.memoria[ks.sort((a, b) => PR.memoria[a].t - PR.memoria[b].t)[0]];
  }
  // primeira vez que a criatura é vista nesta entrada da sala: ela já estava caçando antes de Zero chegar
  function chegou(e, G) {
    const P = G.player, px = P.x + P.w / 2, mem = PR.memoria[G.room.id], m = mem && mem.quem[e.id];
    const tr = e._trecho; if (!tr) return;
    if (m && m.hp > 0 && m.hp < e.maxHp) e.hp = m.hp;
    let x;
    if (m) {
      // andou enquanto Zero estava fora: um pedaço do caminho, no mesmo trecho de chão (sem atravessar nada)
      const gasto = Math.min(60, G.time - mem.t), andou = Math.min(600, gasto * e.def.speed * 0.5);
      x = m.x + e.w / 2 + (Math.random() < 0.5 ? -1 : 1) * andou;
    } else if (Math.abs(e.cx() - px) >= 480) x = e.cx() + (Math.random() - 0.5) * 2 * Math.min(e.def.patrol || 120, 240);
    else x = px + (e.cx() < px ? -1 : 1) * 500;      // nasceu no caminho de quem acabou de entrar: começa a ronda um pouco adiante
    if (x != null) {
      x = V.clamp(x, tr.x0, tr.x1);
      if (Math.abs(x - px) < 480) {          // não coube desse lado: tenta o outro lado do trecho; senão, a ponta mais longe
        const alt = V.clamp(px + (x < px ? 1 : -1) * 500, tr.x0, tr.x1), longe = Math.abs(tr.x0 - px) > Math.abs(tr.x1 - px) ? tr.x0 : tr.x1;
        x = Math.abs(alt - px) >= 480 ? alt : longe;
      }
      if (Math.abs(x - px) > Math.abs(e.cx() - px)) e.x = x - e.w / 2;   // nunca no colo de Zero (só se afasta)
    }
    e.home = e.cx(); e.face = Math.random() < 0.5 ? -1 : 1; e.patrolDir = e.face; e._fase = Math.random() * 8;
  }

  // ---------- envoltório da IA ----------
  function instalaEnemy() {
    const EP = V.Enemy && V.Enemy.prototype; if (!EP || EP._predador) return;
    EP._predador = true;
    const upd = EP.update, draw = EP.draw;
    EP.update = function (dt, G) {
      if (!PR.ligado || this.dead) return upd.call(this, dt, G);
      // decisão (uma vez): caça ou roteiro?
      if (this._caca === undefined) {
        this._caca = !PR.roteiro(this, G);
        if (this._caca) {
          this._trecho = PR.trecho(G.room, this.cx(), this.feetY(), this.h);
          if (this.state === 'dormant') { this.state = 'patrol'; this.st = Math.random() * 2; this.pause = 0; }
          if (this.state === 'patrol' && !this.emboscada && this._daSala) chegou(this, G);   // só quem já estava na sala ao entrar (não as criaturas trazidas por evento, horda ou técnica)
          this._sentir = Math.random() * PR.INTERVALO.perto;      // espalha os sentidos entre os quadros
        }
      }
      if (!this._caca) { const r = upd.call(this, dt, G); passada(this, dt); return r; }   // chefes e criaturas de roteiro também: o pé acompanha o chão
      if (this.state && this.state.charCodeAt(0) === 104 && this.state[1] === '_') {      // 'h_': caçando gente
        this._sentir = (this._sentir || 0) - dt;
        if (this._sentir <= 0) {          // Zero continua tendo prioridade: se ele aparece, a criatura larga a pessoa
          this._sentir = PR.INTERVALO.perto; const s = PR.sentir(this, G);
          if (s && s.forca >= 0.5 && this.state === 'h_caca') { this.presa = null; this.go('chase'); aplicar(this, G, s); }
        }
        if (this.state[1] === '_') { cacaHumano(this, dt, G); passada(this, dt); return; }
      }
      // sentidos em intervalos
      this._sentir = (this._sentir || 0) - dt;
      if (this._sentir <= 0 && !this.surgindo) {
        const P = G.player, dist = Math.abs(P.x + P.w / 2 - this.cx());
        this._sentir = dist < 900 ? PR.INTERVALO.perto : dist < 2000 ? PR.INTERVALO.longe : PR.INTERVALO.muitoLonge;
        const s = PR.sentir(this, G);
        aplicar(this, G, s);
        // ninguém de Zero por perto: procura gente (soldados, moradores) — Zero sempre tem prioridade
        if ((!s || s.forca < 0.5) && (this.state === 'patrol' || this.state === 'search')) {
          const h = presaHumana(this, G);
          if (h) { this.presa = h; this.go('h_caca'); rugir(this, G, dist < 500); }
        }
        vigiaTravado(this, G);
      }
      // persistência: depois de perder o sinal, ainda insiste um pouco (por espécie)
      if (this.state === 'chase' && this._sentiuT != null && G.time - this._sentiuT < PR.perfil(this).persiste) this.lost = Math.min(this.lost, 0.5);
      const antes = this.state;
      upd.call(this, dt, G);
      if (this.removed || this.dead) return;
      // a IA antiga também parte para cima quando vê Zero: respeita as fichas de ataque
      if ((this.state === 'chase' || this.state === 'notice') && !ATACA[antes] && !vagaDeAtaque(this, G)) espreita(this, G);
      // ronda de caça: sem o descanso longo da ronda antiga; uma farejada curta e segue
      if (this.state === 'patrol') {
        if (this.pause > 0.45) this.pause = 0.3 + Math.random() * 0.25;
        if (this.st > 4.5 && Math.abs(this.vx) < 1 && !(this.pause > 0)) { this.patrolDir *= -1; this.st = 0; }
      }
      if (this.state === 'search' && Math.abs(this.vx) < 1 && this.st > 0.8) { this.home = this.cx(); this.go('patrol'); }
      if (this.state === 'flee' && this._via) this._sentiuT = G.time;
      passada(this, dt);
    };
    // desenho: estados próprios usam as poses que já existem; parado no meio da ronda usa o idle (sem
    // andar no lugar); o quadro de andar vem da fase da passada
    const VIS = { h_caca: 'chase', h_windup: 'windup', h_strike: 'strike', h_recover: 'recover' };
    EP.draw = function (ctx, cam) {
      const sv = this.state, pv = this.passo;
      let vis = VIS[sv] || sv;
      if (this._caca && !this.dead) {
        const anda = vis === 'patrol' || vis === 'search' || vis === 'chase' || vis === 'flee' || vis === 'espreita';
        if (anda && Math.abs(this.vx) < 8 && this.onGround && !(this.def.hover)) vis = 'notice';
        else if (vis === 'espreita') vis = 'patrol';
        if (this._fase != null && PR.perfil(this).passada) {
          const mu = (V.art && V.art.bes && this.def.sprite && V.art.bes[this.def.sprite] && V.art.bes[this.def.sprite].mul) || 1;
          if (vis === 'notice') this.passo = null;
          else if (vis === 'chase' || vis === 'flee') this.passo = this._fase / (14 * mu);
          else if (vis === 'patrol' || vis === 'search') this.passo = this._fase / (8 * mu);
        }
      } else if (!this.dead && this._fase != null && PR.perfil(this).passada && Math.abs(this.vx) >= 8) {
        // criaturas de roteiro (chefes, especiais, missão): cadência pela passada do autor, não fixa por estado
        // (antes om_casca andava com os pés 5x mais rápidos que o corpo)
        const mu = (V.art && V.art.bes && this.def.sprite && V.art.bes[this.def.sprite] && V.art.bes[this.def.sprite].mul) || 1;
        if (vis === 'chase' || vis === 'flee') this.passo = this._fase / (14 * mu);
        else if (vis === 'patrol' || vis === 'search') this.passo = this._fase / (8 * mu);
      }
      this.state = vis;
      try { draw.call(this, ctx, cam); } finally { this.state = sv; this.passo = pv; }
    };
  }

  // travado: quer andar e não sai do lugar → muda de caminho; várias vezes no mesmo ponto → cerca a área
  function vigiaTravado(e, G) {
    const quer = e.state === 'chase' || e.state === 'patrol' || e.state === 'search' || e.state === 'h_caca';
    const x = e.cx();
    if (!quer || e.folego > 0 || e.pause > 0) { e._tx = x; e._trav = 0; return; }
    if (e._tx != null && Math.abs(x - e._tx) < 4 && (e.hitWall || Math.abs(e.vx) < 1)) e._trav = (e._trav || 0) + 1; else e._trav = 0;
    e._tx = x;
    if (e._trav >= 3) {
      e._trav = 0; PR.stats.travou = (PR.stats.travou || 0) + 1;
      e._travas = (e._travas || []).filter((t) => G.time - t.t < 15 && Math.abs(t.x - x) < 120); e._travas.push({ t: G.time, x });
      if (e._travas.length >= 3) { e.cercoT = G.time + 5; e._travas.length = 0; }       // não insiste na mesma parede (sem laço)
      if (e.state === 'chase' || e.state === 'h_caca') { e.presa = null; e.go('patrol'); }
      e.patrolDir = -(V.sign(e.vx) || e.face); e.home = x + e.patrolDir * 200; e.face = e.patrolDir; e.st = 0; e.pause = 0;
    }
  }

  // ---------- laço global (chamado pelo diretor a cada quadro de jogo) ----------
  PR.tick = function (dt, G) {
    if (!PR._ok || !(V.game && V.game._predSala)) PR.instala();
    if (!G || !G.room) return;
    PR.stats.quadros++;
    if (PR.sala !== G.room.id) {
      if (PR.sala && PR._ents) guardaSala({ ents: PR._ents, time: G.time }, PR.sala);
      PR.sala = G.room.id; PR.rastro.length = 0;
    }
    PR._ents = G.ents;
    PR.ruido = barulhoDeZero(G);
    rastrear(G);
    // humanos da sala (lista curta, refeita a cada 0,5 s)
    PR._hT = (PR._hT || 0) - dt;
    if (PR._hT <= 0) {
      PR._hT = 0.5;
      PR.humanos = G.ents.filter((h) => h.humano || h.kind === 'pessoa' || h.kind === 'conversa' || h.kind === 'vigia' || h.kind === 'figurante');
    }
  };

  // quem embosca (diretor) desiste quando Zero escapa — mas não enquanto ainda o sente
  PR.aindaSente = function (e, G) { return e._sentiuT != null && G.time - e._sentiuT < 2; };

  PR.instala = function () {
    const G = V.game, lr = G && G.loadRoom;
    if (lr && !G._predSala) { G._predSala = true; G.loadRoom = function () { const r = lr.apply(this, arguments); for (const e of G.ents) if (e.type === 'enemy') e._daSala = true; return r; }; }
    if (PR._ok) return; if (!V.Enemy) return; PR._ok = true; instalaEnemy();
  };
  PR.reset = function () { PR.rastro.length = 0; PR.memoria = {}; PR.sala = null; PR.humanos = []; ROTEIRO_IDS = null; };
  if (V.Enemy) PR.instala();
})((window.V = window.V || {}));
