(function (V) {
  'use strict';
  // Motor dos ataques especiais (SUPERPROMPT 08). Dados em data/especiais.js; desenho com as folhas de
  // assets/fx (V.FXATLAS). Também é a base do Mimetismo de Zero: uma instância com dono 'zero' fere
  // inimigos (e.take) e nunca o jogador.
  //
  // Contrato público (mantido igual para o Mimetismo):
  //   V.ESPECIAIS[id] = { nome, dono, copiavel, janela:[t0,t1], custo, ... }
  //   V.especiais.inicia(G, ator, id, opts)  -> instância { id, def, ator, t, dono }
  //   V.especiais.ativos(G)                  -> instâncias em andamento
  //   V.especiais.janelaAberta(G)            -> instância inimiga copiável dentro da janela, ou null
  //   V.especiais.para(G, inst)              -> encerra a instância (e o que ela lançou)
  //
  // Organização: a instância (kind 'especial') roda a linha do tempo `acoes` do especial. Ela lança filhos:
  //   esp_proj (projéteis e ondas rasteiras), esp_area (explosões e zonas com aviso no chão), esp_fx (só visual).
  // Todos vivem em G.ents: somem sozinhos ao trocar de sala, e o dano só acontece em colisão real,
  // uma vez por alvo por caixa (zonas ferem no máximo uma vez a cada `tick`).
  const T = V.TILE;
  const ES = (V.especiais = {});
  const DEF = () => V.ESPECIAIS || {};
  const GRAV_ARCO = 900;

  // ---------------- sons (eventos por arquivo, sem editar data/sons.js) ----------------
  function instalaSons() {
    if (!V.SONS || !V.SONS.eventos || !V.ESPECIAIS_SONS) return;
    for (const k in V.ESPECIAIS_SONS) if (!V.SONS.eventos[k]) V.SONS.eventos[k] = V.ESPECIAIS_SONS[k];
  }
  instalaSons();
  function som(nome) {
    if (!nome || !V.audio) return;
    const ok = V.audio.play(nome);
    if (ok === false && /^esp_/.test(nome)) V.audio.play(/lamina|vento/.test(nome) ? 'bite' : 'land');   // sem arquivo: síntese antiga
  }
  ES.som = som;

  // ---------------- folhas de efeitos ----------------
  const IM = {};
  function atlas(nome) { return V.FXATLAS && V.FXATLAS[nome]; }
  function img(nome) {
    const a = atlas(nome); if (!a) return null;
    let i = IM[a.file];
    if (!i) { i = IM[a.file] = new Image(); i.src = a.file; }
    return i.complete && i.naturalWidth ? i : null;
  }
  ES.img = img;
  // carrega uma vez só as folhas que algum especial usa (≈1,4 MB; a aura do Frenesi não entra)
  ES.preload = function () {
    const nomes = new Set(), pega = (o) => {
      if (!o || typeof o !== 'object') return;
      for (const k in o) { const v = o[k]; if (typeof v === 'string' && atlas(v) && /sprite|rastro|anel|impacto|extra/.test(k)) nomes.add(v); else if (typeof v === 'object') pega(v); }
    };
    pega(DEF()); for (const n of ['terra_onda', 'arcano_orbe', 'void_cometa']) nomes.add(n);
    for (const n of nomes) img(n);
    return nomes.size;
  };
  ES.quadro = function (nome, t, fixo) {
    const a = atlas(nome); if (!a) return 0; const n = a.frames.length;
    if (fixo != null) return Math.max(0, Math.min(n - 1, fixo));
    if (!a.fps || a.variantes || n === 1) return 0;
    let i = Math.floor(Math.max(0, t) * a.fps);
    if (a.loop) { const l0 = a.loop_de || 0; if (i >= n) i = l0 + ((i - l0) % (n - l0)); }
    else i = Math.min(n - 1, i);
    return i;
  };
  ES.duracao = (nome) => { const a = atlas(nome); return a && a.fps && !a.variantes ? a.frames.length / a.fps : 0; };
  ES.desenha = function (ctx, nome, q, x, y, o) {
    o = o || {}; const a = atlas(nome), im = img(nome); if (!a || !im) return false;
    const f = a.frames[q] || a.frames[0], esc = o.esc || 1;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.face || 1) * esc * (o.escX == null ? 1 : o.escX), esc * (o.escY == null ? 1 : o.escY));
    if (o.alfa != null) ctx.globalAlpha *= Math.max(0, Math.min(1, o.alfa));
    if (o.aditivo) ctx.globalCompositeOperation = 'lighter';
    if (o.filtro) ctx.filter = o.filtro;
    ctx.drawImage(im, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    ctx.restore(); return true;
  };
  // forma de dano do catálogo, relativa à âncora, na escala de uso
  function formaAtlas(nome, esc) {
    const a = atlas(nome), d = a && a.dano; if (!d) return null;
    if (d.tipo === 'circulo') return { r: d.r * esc, x: d.x * esc, y: d.y * esc };
    return { x: d.x * esc, y: d.y * esc, w: d.w * esc, h: d.h * esc };
  }
  // em que trecho da animação o efeito fere (quadros de dano do catálogo)
  function janelaAtlas(nome) {
    const a = atlas(nome), d = a && a.dano;
    if (!a || !d || !d.quadros || !a.fps || a.variantes || a.frames.length < 2) return null;
    return [d.quadros[0] / a.fps, (d.quadros[1] + 1) / a.fps];
  }
  ES.formaAtlas = formaAtlas; ES.janelaAtlas = janelaAtlas;

  // ---------------- geometria e alvos ----------------
  const cxA = (A) => (A.cx ? A.cx() : A.x + A.w / 2);
  const pesA = (A) => (A.feetY ? A.feetY() : A.y + A.h);
  const altA = (A) => (A.def && A.def.ah) || A.h;
  function toca(c, r) {
    if (c.r != null) {
      const nx = Math.max(r.x, Math.min(c.cx, r.x + r.w)), ny = Math.max(r.y, Math.min(c.cy, r.y + r.h));
      const dx = c.cx - nx, dy = c.cy - ny; return dx * dx + dy * dy <= c.r * c.r;
    }
    return V.overlap(c, r);
  }
  ES.toca = toca;
  // primeira linha de chão (sólido ou plataforma) em x, a partir de y0; null se for abismo
  function chao(G, x, y0) {
    const room = G.room, tx = Math.floor(x / T);
    if (tx < 0 || tx >= room.w) return null;
    for (let r = Math.max(0, Math.floor((y0 - 1) / T)); r < Math.min(room.h, Math.floor(y0 / T) + 8); r++) {
      const t = V.World.tileAt(room, tx, r); if (t === 1 || t === 2) return r * T;
    }
    return null;
  }
  ES.chao = chao;
  // linha livre (sem parede) entre dois pontos na mesma altura aproximada
  function livre(G, x0, x1, y) {
    const d = Math.sign(x1 - x0), n = Math.abs(x1 - x0) / 24;
    for (let i = 1; i < n; i++) { const x = x0 + d * i * 24; if (V.World.tileAt(G.room, Math.floor(x / T), Math.floor(y / T)) === 1) return false; }
    return true;
  }
  function alvo(G, inst) {
    const P = G.player;
    if (inst.dono === 'zero') {
      const cx = P.x + P.w / 2; let best = null, bd = 1e9;
      for (const e of G.ents) {
        if (e.type !== 'enemy' || e.dead) continue;
        const dx = e.cx() - cx; if (Math.abs(dx) > 40 && Math.sign(dx) !== inst.face) continue;
        if (Math.abs(dx) < bd && Math.abs(e.feetY() - (P.y + P.h)) < 160) { bd = Math.abs(dx); best = e; }
      }
      return best ? { x: best.cx(), y: best.feetY(), e: best } : { x: cx + inst.face * 220, y: P.y + P.h, e: null };
    }
    return { x: P.x + P.w / 2, y: P.y + P.h, e: P };
  }
  // aplica dano a quem a caixa tocar (uma vez por alvo por conjunto `hit`). Retorna quantos acertou.
  function fere(G, src, caixa, o, hit, fromX) {
    let n = 0;
    if (src.dono === 'zero') {
      for (const e of G.ents) {
        if (hit.has(e)) continue;
        if (e.type === 'enemy' && !e.dead && !(e.surgindo > 0)) {
          if (!toca(caixa, e.rect())) continue;
          hit.add(e);
          const dmg = Math.max(1, Math.round(o.dano * (G.dmgMul ? G.dmgMul() : 1) * (src.mul || 1)));
          e.take(G, dmg, fromX, { def: { push: o.knock || 220, stun: o.atordoa ? 0.6 : 0.3, anim: o.anim || 'especial', especial: src.id }, kind: o.anim === 'kick' ? 'kick' : 'especial' });
          if (V.estado) V.estado.emite(G, 'acertou', { e, dmg, especial: src.id });
          n++;
        } else if (e.kind === 'boneco' && e.hit && toca(caixa, e.rect())) {
          hit.add(e); e.hit(G, { def: { anim: o.anim || 'especial' }, atk: { kind: o.anim === 'kick' ? 'kick' : 'especial' } }); n++;
        }
      }
      return n;
    }
    const P = G.player;
    if (!P.dead && !hit.has(P) && toca(caixa, P.rect())) {
      const ok = P.take(G, G.scaleDamage(Math.max(1, Math.round(o.dano * (src.mul || 1)))), fromX, { knock: o.knock || 240, up: o.up });
      if (ok) {     // invulnerável (Passo Sombrio, piscando) não conta: a caixa pode pegar depois, se ainda tocar
        hit.add(P); n++;
        if (o.veneno && G.S) G.S.poison = Math.max(G.S.poison || 0, o.veneno);
        if ((o.atordoa || o.derruba) && P.hurtT > 0) P.hurtT = Math.max(P.hurtT, o.derruba ? 0.8 : 0.7);
      }
    }
    for (const a of G.ents) if (a.ally && !a.gone && a.hp > 0 && !hit.has(a) && toca(caixa, a.rect())) { hit.add(a); if (a.hit) a.hit(G, o.dano); n++; }
    return n;
  }
  ES.fere = fere;

  // ---------------- instâncias ----------------
  ES.ativos = (G) => (G && G.ents ? G.ents.filter((e) => e.kind === 'especial' && !e.fim) : []);
  ES.janelaAberta = function (G) {
    let best = null;
    for (const i of ES.ativos(G)) {
      if (i.dono === 'zero' || !i.def.copiavel) continue;
      const j = i.def.janela || [0, 0];
      if (i.t >= j[0] && i.t <= j[1] && (!best || i.t < best.t)) best = i;
    }
    return best;
  };
  // a instância folha (dentro de um combo, o golpe que está rodando)
  ES.folha = function (inst) { let i = inst; while (i && i.atual && !i.atual.fim) i = i.atual; return i; };

  ES.inicia = function (G, ator, id, opts) {
    opts = opts || {};
    const def = DEF()[id]; if (!def || !ator || !G) return null;
    const dono = opts.dono || (ator === G.player ? 'zero' : 'inimigo');
    if (dono !== 'zero' && ator.dead) return null;
    if (!opts.pai) for (const i of ES.ativos(G)) if (i.ator === ator && !i.pai) ES.para(G, i);   // um especial por vez por ator
    const inst = V.makeEntity({ type: 'especial', id, def, ator, dono, pai: opts.pai || null, mul: opts.mul || (dono !== 'zero' && ator.def && ator.def.espDano) || 1, ultimo: opts.ultimo !== false }, G);
    const a = alvo(G, inst);
    inst.face = dono === 'zero' ? (G.player.face || 1) : (V.sign(a.x - cxA(ator)) || ator.face || 1);
    inst.x = cxA(ator); inst.y = pesA(ator) - altA(ator) / 2;
    G.ents.push(inst);
    if (dono !== 'zero') {
      ator.face = inst.face;
      if (!opts.pai) { ator.go('esp'); ator.espInst = inst; }
      ator.vx = 0; ator.auraT = Math.max(ator.auraT || 0, (def.prep || 0.5) + 0.6);
      if (V.estado) V.estado.emite(G, 'especial_inimigo', { id, e: ator });
    }
    som(def.som && def.som.prep);
    return inst;
  };

  ES.para = function (G, inst) {
    if (!inst || inst.fim) return;
    inst.fim = true; inst.gone = true; inst.parado = true;
    if (inst.atual) ES.para(G, inst.atual);
    for (const f of inst.filhos) f.gone = true;     // nada do que ela lançou continua ferindo
    const A = inst.ator;
    if (inst.dono !== 'zero' && A && !inst.pai) {
      A.oculto = false;
      if (A.espInst === inst) A.espInst = null;
      if (A.state === 'esp' && !A.dead) A.go('chase');
    }
  };
  // morte do monstro: encerra o especial e tudo que ele lançou (projéteis, avisos e zonas)
  ES.paraDoAtor = function (G, A) {
    if (!G || !G.ents) return;
    for (const e of G.ents) {
      if (e.kind === 'especial' && e.ator === A) ES.para(G, e);
      else if ((e.kind === 'esp_proj' || e.kind === 'esp_area') && e.ator === A) e.gone = true;
    }
    A.oculto = false; A.espInst = null;
  };

  function termina(G, inst) {
    inst.fim = true; inst.gone = true;
    const A = inst.ator, d = inst.def;
    if (inst.dono === 'zero' || inst.pai) return;
    A.oculto = false;
    if (A.espInst === inst) A.espInst = null;
    if (A.state === 'esp' && !A.dead) { A.go('chase'); A.cool = Math.max(A.cool || 0, 0.25); }
    void d;
  }

  // ------- linha do tempo -------
  function filho(inst, e) { inst.filhos.push(e); if (inst.pai) inst.pai.filhos.push(e); return e; }
  function nasce(G, inst, tipo, dados) {
    const e = V.makeEntity(Object.assign({ type: tipo, inst, ator: inst.ator, dono: inst.dono, idEsp: inst.id, mul: inst.mul }, dados), G);
    if (e) { G.ents.push(e); filho(inst, e); }
    return e;
  }
  function boca(inst) {   // de onde sai o que é lançado (mão/peito do ator)
    const A = inst.ator;
    if (inst.dono === 'zero') return { x: A.x + A.w / 2 + inst.face * 22, y: A.y + A.h * 0.42 };
    return { x: cxA(A) + inst.face * (A.w / 2 + 8), y: pesA(A) - Math.min(altA(A) * 0.55, 60) };    // gigantes atiram na altura do peito de Zero
  }

  const ACOES = {
    proj(G, inst, a) {
      const b = boca(inst), al = alvo(G, inst), angs = a.angulos || [0];
      for (const ang of angs) {
        const p = { x: b.x, y: b.y, g: 0, alcance: a.alcance || 600, raio: a.raio || 12, o: a, face: inst.face };
        if (a.arco) {       // arremesso em arco até onde Zero está (marca no chão onde vai cair)
          const gy = chao(G, al.x, pesA(inst.ator)) || pesA(inst.ator), tf = a.arco;
          p.vx = (al.x - b.x) / tf; p.vy = (gy - b.y - 0.5 * GRAV_ARCO * tf * tf) / tf; p.g = GRAV_ARCO;
          p.marca = a.marca ? { x: al.x, y: gy, t0: 0, tf } : null;
        } else { p.vx = inst.face * a.vel * Math.cos(ang); p.vy = a.vel * Math.sin(ang); }
        nasce(G, inst, 'esp_proj', p);
      }
      som(a.som);
    },
    onda(G, inst, a) {
      const A = inst.ator, y = inst.dono === 'zero' ? A.y + A.h : pesA(A);
      for (const dir of a.ambos ? [1, -1] : [inst.face]) {
        nasce(G, inst, 'esp_proj', { x: cxA(A) + dir * (A.w / 2 + 4), y, vx: dir * a.vel, vy: 0, g: 0, alcance: a.alcance || 500, baixo: true, o: a, face: dir });
      }
      if (inst.dono !== 'zero') G.shake(0.35);
    },
    area(G, inst, a) {
      const A = inst.ator, cx = cxA(A), al = alvo(G, inst), y0 = inst.dono === 'zero' ? A.y + A.h : pesA(A);
      const pts = [];
      if (a.alvos === 'zero') pts.push({ x: al.x, d: 0, segue: a.segue || 0 });
      else if (a.alvos === 'frente') pts.push({ x: cx + inst.face * (a.dist || 70), d: 0 });
      else if (a.alvos === 'volta') { pts.push({ x: cx + (a.dist || 80), d: 0 }); pts.push({ x: cx - (a.dist || 80), d: 0 }); }
      else if (a.alvos === 'linha') for (let i = 0; i < (a.n || 3); i++) pts.push({ x: cx + inst.face * ((a.inicio || 80) + i * (a.passo || 80)), d: i * (a.cascata || 0) });
      else if (a.alvos === 'chuva') { const n = a.n || 3; for (let i = 0; i < n; i++) pts.push({ x: al.x + (i - (n - 1) / 2) * (a.passo || 80), d: i * (a.cascata || 0) }); }
      for (const p of pts) {
        const gy = chao(G, p.x, Math.max(y0, al.y - 2)); if (gy == null) continue;     // não marca no abismo
        const e = nasce(G, inst, 'esp_area', { x: p.x, y: gy, atraso: p.d, segue: p.segue || 0, o: a, zona: null });
        if (a.ref && e && !inst.refs[a.ref]) inst.refs[a.ref] = e;
      }
    },
    zona(G, inst, a) {
      const A = inst.ator, al = alvo(G, inst), x = a.alvos === 'zero' ? al.x : cxA(A) + inst.face * (a.dist || 120);
      const gy = chao(G, x, Math.max(inst.dono === 'zero' ? A.y + A.h : pesA(A), al.y - 2)); if (gy == null) return;
      nasce(G, inst, 'esp_area', { x, y: gy, atraso: 0, segue: a.segue || 0, o: a, zona: { dur: a.dur, tick: a.tick || 0.6, lento: a.lento || 0 } });
    },
    golpe(G, inst, a) {
      inst.golpes.push({ o: a, fim: inst.t + (a.ativo || 0.16), hit: new Set() });
      if (a.sprite) { const A = inst.ator, y = inst.dono === 'zero' ? A.y + A.h : pesA(A); nasce(G, inst, 'esp_fx', { sprite: a.sprite, x: cxA(A) + inst.face * (a.origem ? A.w / 2 - 10 : A.w / 2 + 26), y: y - (a.baixo ? 24 : altA(A) * 0.5), face: inst.face, esc: a.esc || 1, dur: 0.32, filtro: a.filtro }); }
      som(a.som || 'esp_lamina');
    },
    investida(G, inst, a) {
      inst.mov = { tipo: 'investida', o: a, fim: inst.t + a.dur, hit: new Set(), rastroT: 0 };
      if (a.anim === 'kick' && inst.dono === 'zero' && V.audio) V.audio.play('kick');
    },
    salto(G, inst, a) {
      const A = inst.ator, ref = inst.refs[a.para], tx = ref ? ref.x : alvo(G, inst).x, dur = a.dur || 0.6;
      const vx = (tx - cxA(A)) / dur, vy = -0.5 * 1800 * dur;
      inst.mov = { tipo: 'salto', o: a, fim: inst.t + dur, vx, hit: new Set() };
      A.vy = vy; A.onGround = false; A.face = V.sign(vx) || A.face;
      if (inst.dono !== 'zero') V.fx.emit('dust', cxA(A), pesA(A), { n: 10, spread: A.w });
    },
    postura(G, inst, a) { inst.post = { o: a, fim: inst.t + a.dur, absorveu: 0 }; if (inst.dono === 'zero') G.player.invuln = Math.max(G.player.invuln, a.dur); },
    some(G, inst, a) {
      const A = inst.ator; if (inst.dono === 'zero') return;
      A.oculto = true; A.vx = 0;
      nasce(G, inst, 'esp_fx', { sprite: a.sprite || 'nuvem_negra', x: cxA(A), y: pesA(A), esc: 1, dur: 0.7, fade: true });
      som('esp_sombra');
    },
    aparece(G, inst, a) {
      const A = inst.ator; if (inst.dono === 'zero') return;
      const d = destino(G, inst, a);
      A.x = d - A.w / 2; A.vy = 0; A.oculto = false;
      const P = G.player; inst.face = V.sign(P.x + P.w / 2 - cxA(A)) || inst.face; A.face = inst.face;
      V.fx.emit('smoke', cxA(A), pesA(A) - 40, { n: 8, c: '20,14,30' });
    },
    // efeito com regra própria (data/rivais.js -> V.EFEITOS_ESP[id]): desarmar, plágio, forja rápida...
    efeito(G, inst, a) { const f = V.EFEITOS_ESP && V.EFEITOS_ESP[a.id]; if (f && !(inst.dono !== 'zero' && inst.ator && inst.ator.dead)) f(G, inst, a); },
    fx(G, inst, a) {
      const A = inst.ator; let x = cxA(A), y = pesA(A);
      if (a.onde === 'atras') x = destino(G, inst, a);
      else if (a.onde === 'mao') { const b = boca(inst); x = b.x; y = b.y; }
      nasce(G, inst, 'esp_fx', { sprite: a.sprite, x, y, esc: a.esc || 1, dur: a.dur || 0.4, fade: true, face: inst.face, centro: a.onde === 'mao' });
    },
  };
  // ponto atrás de Zero (oposto ao lado para onde ele olha); se não houver chão, do outro lado
  function destino(G, inst, a) {
    if (inst.destino != null) return inst.destino;
    const P = G.player, cx = P.x + P.w / 2, dist = a.dist || 70, y = P.y + P.h;
    let x = cx - (P.face || 1) * dist;
    if (chao(G, x, y) == null || V.World.tileAt(G.room, Math.floor(x / T), Math.floor((y - 20) / T)) === 1) x = cx + (P.face || 1) * dist;
    if (chao(G, x, y) == null) x = cxA(inst.ator);
    inst.destino = x; return x;
  }

  // ------- a instância -------
  V.KINDS.especial = {
    make(d) { return { id: d.id, def: d.def, ator: d.ator, dono: d.dono, pai: d.pai, mul: d.mul, ultimo: d.ultimo, t: 0, fase: 'prep', feitas: 0, refs: {}, filhos: [], golpes: [], mov: null, post: null, fim: false, face: 1, x: 0, y: 0, vulnDada: false }; },
    rect() { return { x: this.x - 1, y: this.y - 1, w: 2, h: 2 }; },
    update(dt, G) {
      if (this.fim) { this.gone = true; return; }
      const A = this.ator, d = this.def, P = G.player, ini = this.dono !== 'zero';
      if (ini ? (A.dead || A.removed) : P.dead) { ES.para(G, this); return; }
      // alguém tirou o monstro do especial (aparo de Zero, atordoamento): encerra sem ferir
      if (ini && !this.pai && A.state !== 'esp') { ES.para(G, this); return; }
      if (ini && this.pai && (this.pai.fim || A.state !== 'esp')) { ES.para(G, this); return; }
      this.x = cxA(A); this.y = pesA(A) - altA(A) / 2;
      if (d.tipo === 'combo') { combo(G, this, dt); return; }
      this.t += dt;
      const prep = d.prep || 0, exe = d.exec || 0, rec = (d.rec || 0) * (this.pai && !this.ultimo ? 0.35 : 1);
      const ant = this.fase;
      this.fase = this.t < prep ? 'prep' : this.t < prep + exe ? 'exec' : 'rec';
      if (ant === 'prep' && this.fase !== 'prep') som(d.som && d.som.exec);
      // o monstro acompanha Zero com o olhar durante o preparo, e trava no fim (dá para ler a direção)
      if (ini && this.fase === 'prep' && this.t < prep - 0.25 && !this.mov) { const f = V.sign(P.x + P.w / 2 - cxA(A)); if (f) { this.face = f; A.face = f; } }
      const L = d.acoes || [];
      while (this.feitas < L.length && this.t >= L[this.feitas].em) { const a = L[this.feitas++]; if (ACOES[a.faz]) ACOES[a.faz](G, this, a); }
      if (this.mov) movimento(G, this, dt);
      else if (ini && !A.oculto) A.vx *= Math.pow(0.002, dt);
      if (this.post) { if (ini) A.vx = 0; if (this.t >= this.post.fim) this.post = null; }
      if (this.contra && this.t >= this.contra.t) { const c = this.contra; this.contra = null; this.golpes.push({ o: c.o, fim: this.t + 0.16, hit: new Set() }); som(c.o.som || 'esp_lamina'); }
      for (let i = this.golpes.length - 1; i >= 0; i--) {
        const g = this.golpes[i];
        if (this.t > g.fim) { this.golpes.splice(i, 1); continue; }
        fere(G, this, caixaFrente(this, g.o), g.o, g.hit, cxA(A));
      }
      if (ini && this.fase === 'rec' && !this.vulnDada) {      // janela de vulnerabilidade começa na recuperação
        this.vulnDada = true;
        const v = this.paredeBateu && d.vulnParede ? d.vulnParede : d.vuln;
        if (v && (!this.pai || this.ultimo) && !this.contraFeito) A.vulnT = Math.max(A.vulnT || 0, v);
      }
      if (this.t >= prep + exe + rec && !this.mov && !this.post && !this.golpes.length && this.feitas >= L.length) termina(G, this);
    },
    draw(ctx, cam, G) { if (this.dono === 'zero') desenhaInst(ctx, this, cam, G); },
  };
  function combo(G, inst, dt) {
    inst.t += dt; inst.fase = 'exec';
    const d = inst.def, A = inst.ator;
    if (inst.dono !== 'zero') A.vx *= Math.pow(0.002, dt);
    if (inst.atual && !inst.atual.fim) return;
    if (inst.atual) { inst.pausaT = (inst.pausaT || 0) + dt; if (inst.pausaT < (d.pausa || 0.3)) return; inst.pausaT = 0; }
    const i = inst.idx || 0;
    if (i >= d.seq.length) { termina(G, inst); return; }
    inst.idx = i + 1;
    inst.atual = ES.inicia(G, A, d.seq[i], { pai: inst, dono: inst.dono, mul: inst.mul, ultimo: i === d.seq.length - 1 });
    if (!inst.atual) termina(G, inst);
  }
  function caixaFrente(inst, o) {
    const A = inst.ator, cx = cxA(A), py = inst.dono === 'zero' ? A.y + A.h : pesA(A), w = o.w || 80, h = o.h || 80;
    return { x: inst.face > 0 ? cx - w * 0.25 : cx - w * 0.75, y: py - h, w, h };
  }
  function movimento(G, inst, dt) {
    const m = inst.mov, A = inst.ator, o = m.o, ini = inst.dono !== 'zero';
    if (m.tipo === 'investida') {
      if (ini) {
        A.vx = inst.face * o.vel; A.face = inst.face;
        if (A.hitWall) { inst.paredeBateu = true; m.fim = inst.t; G.shake(0.5); V.fx.emit('dust', cxA(A) + inst.face * A.w / 2, pesA(A) - A.h * 0.4, { n: 14, spread: 20 }); }
        else if (A.onGround && A.edgeAhead && A.edgeAhead(G, inst.face)) m.fim = inst.t;    // não se joga no abismo
      } else { V.World.move(A, inst.face * o.vel * dt, 0, G.room, G.solids()); A.face = inst.face; }
      fere(G, inst, caixaFrente(inst, o), o, m.hit, cxA(A) - inst.face * 20);
      m.rastroT -= dt;
      if (m.rastroT <= 0) {
        m.rastroT = 0.05;
        if (o.rastro && inst.filhos.filter((f) => f.kind === 'esp_fx' && !f.gone).length < 8) nasce(G, inst, 'esp_fx', { sprite: o.rastro, x: cxA(A) - inst.face * 10, y: (ini ? pesA(A) : A.y + A.h) - (o.baixo ? 18 : altA(A) * 0.5), face: inst.face, esc: o.esc || 1, dur: 0.22, fade: true, filtro: o.filtro, centro: true });
        if (o.poeira) V.fx.emit('dust', cxA(A), ini ? pesA(A) : A.y + A.h, { n: 2, spread: A.w * 0.5 });
        if (o.respingo) V.fx.emit('splash', cxA(A), ini ? pesA(A) : A.y + A.h, { n: 4 });
      }
    } else if (m.tipo === 'salto') {
      if (ini) A.vx = m.vx; else V.World.move(A, m.vx * dt, 0, G.room, G.solids());
    }
    if (inst.t >= m.fim) { inst.mov = null; if (ini) A.vx *= 0.25; }
  }

  // ---------------- filhos ----------------
  function vivoDono(e) { return e.dono === 'zero' || !(e.ator && e.ator.dead); }
  V.KINDS.esp_proj = {
    make(d) { const o = d.o || {}; return { inst: d.inst, ator: d.ator, dono: d.dono, idEsp: d.idEsp, mul: d.mul, o, x: d.x, y: d.y, vx: d.vx, vy: d.vy, g: d.g || 0, alcance: d.alcance, raio: d.raio || o.raio || 12, baixo: !!d.baixo, face: d.face || 1, marca: d.marca || null, t: 0, dist: 0, hit: new Set() }; },
    rect() { return this.baixo ? this.caixa() : { x: this.x - this.raio, y: this.y - this.raio, w: this.raio * 2, h: this.raio * 2 }; },
    caixa() {
      if (this.baixo) { const w = 46 * (this.o.esc || 1), h = 30 * (this.o.esc || 1); return { x: this.x - w / 2, y: this.y - h, w, h }; }
      return { cx: this.x, cy: this.y, r: this.raio };
    },
    update(dt, G) {
      if (!vivoDono(this)) { this.gone = true; V.fx.emit('smoke', this.x, this.y, { n: 2, c: '40,30,50' }); return; }
      this.t += dt; this.vy += this.g * dt;
      const sx = this.vx * dt, sy = this.vy * dt; this.x += sx; this.y += sy; this.dist += Math.hypot(sx, sy);
      const room = G.room;
      if (this.baixo) {   // onda rasteira: corre no chão; acaba na parede ou na beirada
        const dir = Math.sign(this.vx) || 1;
        if (V.World.tileAt(room, Math.floor((this.x + dir * 16) / T), Math.floor((this.y - 10) / T)) === 1 || !V.World.groundAt(room, this.x + dir * 16, this.y + 2)) { this.fim(G, false); return; }
        if (Math.random() < dt * 30) V.fx.emit('dust', this.x, this.y, { n: 1, c: '176,142,98' });
      } else {
        if (V.World.tileAt(room, Math.floor(this.x / T), Math.floor(this.y / T)) === 1) { this.fim(G, false); return; }
        const tt = V.World.tileAt(room, Math.floor(this.x / T), Math.floor((this.y + 2) / T));
        if (this.g && this.vy > 0 && (tt === 1 || tt === 2)) { this.fim(G, false); return; }      // o arremesso caiu no chão
      }
      if (fere(G, this, this.caixa(), this.o, this.hit, this.x - Math.sign(this.vx) * 20) > 0 && !this.o.atravessa) { this.fim(G, true); return; }
      if (this.dist > this.alcance || this.t > 6) this.fim(G, false);
    },
    fim(G, acertou) {
      if (this.gone) return; this.gone = true;
      const o = this.o, inst = this.inst;
      if (o.impacto && acertou) nascePor(G, this, 'esp_fx', { sprite: o.impacto, x: this.x, y: this.y, esc: 1, dur: 0.3, centro: true, filtro: o.filtro });
      if (o.explode) {
        const gy = chao(G, this.x, this.y - 4) || this.y;
        nascePor(G, this, 'esp_area', { x: this.x, y: Math.min(gy, this.y + 40), atraso: 0, o: Object.assign({ aviso: 0, cor: o.cor }, o.explode), zona: null });
        som(o.explode.som || 'esp_explosao'); G.shake(0.25);
      }
      if (o.poca) {
        const gy = chao(G, this.x, this.y - 4);
        if (gy != null) nascePor(G, this, 'esp_area', { x: this.x, y: gy, atraso: 0, o: Object.assign({ aviso: 0, cor: o.cor }, o.poca), zona: { dur: o.poca.dur, tick: o.poca.tick, lento: 0 } });
      }
      void inst;
    },
    draw(ctx, cam) {
      const o = this.o, x = this.x - cam.x, y = this.y - cam.y;
      if (x < -200 || x > V.W + 200) return;
      if (this.marca) {   // onde o arremesso vai cair
        const m = this.marca, k = Math.min(1, this.t / m.tf), mx = m.x - cam.x, my = m.y - cam.y;
        ctx.save(); ctx.globalAlpha = 0.25 + 0.35 * k; ctx.fillStyle = 'rgba(255,70,40,0.5)'; ctx.beginPath(); ctx.ellipse(mx, my - 2, 34, 8, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,200,120,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(mx, my - 2, 34 * (1 - k) + 6, 8 * (1 - k) + 2, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
      const sp = o.sprite, esc = o.esc || 1;
      if (this.baixo) {
        const a = atlas(sp), fh = a ? a.frames[0].h : 40;
        if (!ES.desenha(ctx, sp, 0, x, y - fh * esc * 0.45, { face: Math.sign(this.vx) || 1, esc, filtro: o.filtro, escY: 1 + Math.sin(this.t * 22) * 0.06 })) { ctx.fillStyle = 'rgba(214,180,118,0.9)'; ctx.fillRect(x - 22, y - 24, 44, 24); }
        return;
      }
      const rot = this.g ? Math.atan2(this.vy, this.vx) : Math.atan2(this.vy, this.vx);
      const esq = this.vx < 0, q = ES.quadro(sp, this.t, o.quadro);
      const ok = sp && ES.desenha(ctx, sp, q, x, y, { esc, rot, escY: esq ? -1 : 1, filtro: o.filtro });
      if (!ok) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(' + (o.cor || '200,200,255') + ',0.8)'; ctx.beginPath(); ctx.arc(x, y, this.raio, 0, 7); ctx.fill(); ctx.restore(); }
    },
  };
  function nascePor(G, pai, tipo, dados) {
    const e = V.makeEntity(Object.assign({ type: tipo, inst: pai.inst, ator: pai.ator, dono: pai.dono, idEsp: pai.idEsp, mul: pai.mul }, dados), G);
    if (e) { G.ents.push(e); if (pai.inst && !pai.inst.fim) filho(pai.inst, e); }
    return e;
  }

  // área com aviso: marca no chão (aviso) -> efeito e dano (ativo) -> some. Zona: fica `dur` s e fere a cada `tick`.
  V.KINDS.esp_area = {
    make(d) {
      const o = d.o || {}, esc = o.esc || 1, sp = o.sprite;
      let forma = o.forma ? { x: -o.forma.w / 2, y: -o.forma.h, w: o.forma.w, h: o.forma.h } : (sp && formaAtlas(sp, esc)) || { x: -40, y: -60, w: 80, h: 60 };
      const a = sp && atlas(sp), centro = a && a.anchor === 'centro', fh = a ? a.frames[0].h * esc : 60;
      const jw = (!o.ativo && sp && janelaAtlas(sp)) || [0, o.ativo || 0.2];
      const zona = d.zona;
      const vida = zona ? zona.dur : Math.max(ES.duracao(sp) || 0, jw[1] + 0.25, 0.45);
      return { inst: d.inst, ator: d.ator, dono: d.dono, idEsp: d.idEsp, mul: d.mul, o, x: d.x, y: d.y, atraso: d.atraso || 0, segue: d.segue || 0, aviso: o.aviso == null ? 0.8 : o.aviso,
        forma, centro, dy: centro ? -fh * 0.45 : 0, jw, vida, zona, tickT: 0, t: 0, hit: new Set(), disparou: false };
    },
    rect() { return this.caixa(); },
    caixa() {
      const f = this.forma;
      if (f.r != null) return { cx: this.x + f.x, cy: this.y + this.dy + f.y, r: f.r };
      return { x: this.x + f.x, y: this.y + this.dy + f.y, w: f.w, h: f.h };
    },
    update(dt, G) {
      this.t += dt;
      const tA = this.t - this.atraso;
      if (!vivoDono(this)) { this.gone = true; return; }       // monstro morto: aviso e zona somem, sem dano
      if (tA < 0) return;
      if (tA < this.segue && this.dono !== 'zero') {            // a marca persegue Zero devagar, depois trava
        const P = G.player, tx = P.x + P.w / 2, gy = chao(G, tx, P.y + P.h);
        if (gy != null && Math.abs(gy - this.y) < 4) this.x += V.clamp(tx - this.x, -240 * dt, 240 * dt);
      }
      if (tA < this.aviso) return;
      const tD = tA - this.aviso, o = this.o;
      if (!this.disparou) {
        this.disparou = true; som(o.som);
        if (o.tremor) G.shake(o.tremor);
        if (o.respingo) V.fx.emit('splash', this.x, this.y, { n: 24, spread: this.forma.w || 80 });
        if (!o.sprite && !o.respingo) V.fx.emit('dust', this.x, this.y, { n: 10, spread: this.forma.w || 60 });
        if (o.corte) V.fx.emit('hit', this.x, this.y - 40, { n: 8 });
      }
      if (this.zona) {
        const z = this.zona;
        this.tickT -= dt; if (this.tickT <= 0) { this.tickT = z.tick; this.hit = new Set(); }    // multiacerto explícito: 1 por alvo a cada tick
        const c = this.caixa();
        fere(G, this, c, o, this.hit, this.x);
        if (z.lento) {      // lama: segura quem está dentro (anda pela metade)
          if (this.dono !== 'zero') { const P = G.player; if (!P.dead && toca(c, P.rect()) && P.vx) V.World.move(P, -P.vx * dt * z.lento, 0, G.room, G.solids()); }
          else for (const e of G.ents) if (e.type === 'enemy' && !e.dead && e.vx && toca(c, e.rect())) V.World.move(e, -e.vx * dt * z.lento, 0, G.room, G.solids());
        }
        if (Math.random() < dt * 8) V.fx.emit('spark', this.x + (Math.random() - 0.5) * (this.forma.w || 60), this.y - 6, { c: o.cor || '150,70,220' });
      } else if (tD >= this.jw[0] && tD <= this.jw[1]) fere(G, this, this.caixa(), o, this.hit, this.x);
      if (tD > this.vida) this.gone = true;
    },
    draw(ctx, cam) {
      const tA = this.t - this.atraso; if (tA < 0) return;
      const o = this.o, x = this.x - cam.x, y = this.y - cam.y;
      if (x < -300 || x > V.W + 300) return;
      const f = this.forma, w = f.r != null ? f.r * 2 : f.w, cor = o.cor || '255,90,50';
      if (tA < this.aviso) {      // AVISO: a área exata que vai ferir, enchendo até a hora do golpe
        const k = tA / Math.max(0.01, this.aviso), pul = 0.5 + 0.5 * Math.sin(tA * 18);
        const cx = f.r != null ? x + f.x : x + f.x + f.w / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(' + cor + ',' + (0.12 + 0.18 * k) + ')'; ctx.beginPath(); ctx.ellipse(cx, y - 3, w / 2, 9, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,60,30,' + (0.18 + 0.22 * k) + ')'; ctx.beginPath(); ctx.ellipse(cx, y - 3, w / 2 * k, 9 * k, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,' + Math.round(120 + 100 * pul) + ',80,' + (0.55 + 0.4 * k) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, y - 3, w / 2, 9, 0, 0, 7); ctx.stroke();
        if (k > 0.55) { ctx.fillStyle = 'rgba(255,' + Math.round(80 + 120 * pul) + ',60,' + (k - 0.4) + ')'; for (let i = -1; i <= 1; i += 2) { ctx.fillRect(cx + i * w * 0.28 - 2, y - 14 - pul * 4, 4, 8); } }
        if (o.marca === 'runas') ES.desenha(ctx, 'runas_trilha', 0, cx - w * 0.55, y - 4, { esc: w * 1.1 / 188, alfa: 0.5 + 0.5 * k, filtro: V.FX_TINTA && V.FX_TINTA.verde });
        if (o.cai && tA > this.aviso - 0.2) {     // o punhal despenca na marca
          const p = 1 - (this.aviso - tA) / 0.2; ES.desenha(ctx, o.sprite, 0, cx, y - 230 * (1 - p) - 30, { esc: 1.2, filtro: o.filtro });
        }
        if (this.zona) { ctx.fillStyle = 'rgba(20,10,30,' + 0.35 * k + ')'; ctx.beginPath(); ctx.ellipse(cx, y - 3, w / 2 * k, 10 * k, 0, 0, 7); ctx.fill(); }
        ctx.restore(); return;
      }
      const tD = tA - this.aviso, sp = o.sprite, esc = o.esc || 1;
      if (o.respingo) return;
      if (o.corte) {       // corte das garras
        const k = Math.min(1, tD / 0.18), a = Math.max(0, 1 - tD / 0.4);
        ctx.save(); ctx.strokeStyle = 'rgba(240,220,220,' + a + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y - 44, 46, Math.PI * (1 - k), Math.PI * (1 + k * 0.2)); ctx.stroke(); ctx.restore(); return;
      }
      if (!sp) return;
      const a = atlas(sp); if (!a) return;
      let alfa = 1, escY = 1, escX = 1, q = ES.quadro(sp, tD, o.quadro);
      if (this.zona) {
        alfa = Math.min(1, tD / 0.25, (this.vida - tD) / 0.4); escY = 0.92 + Math.sin(tD * 9) * 0.08;
        q = a.frames.length > 1 && !a.fps ? Math.floor(tD * 6) % a.frames.length : ES.quadro(sp, tD);
        ES.desenha(ctx, sp, q, x, y, { esc, escY, alfa, filtro: o.filtro });
        if (o.extra) ES.desenha(ctx, o.extra, Math.floor(tD * 2) % 2, x + Math.sin(tD * 2) * 30, y, { esc: esc * 0.8, alfa: alfa * 0.9, escY: Math.min(1, tD / 0.3) });
        return;
      }
      const est = a.frames.length === 1 || a.variantes;
      if (est) {      // 1 quadro: anima por código (surge do chão; explosão cresce e some)
        if (a.funcao === 'explosao' || a.funcao === 'impacto' || this.centro) { const k = Math.min(1, tD / 0.15); escX = escY = 0.6 + 0.5 * k; alfa = Math.max(0, Math.min(1, (this.vida - tD) / 0.3)); }
        else { escY = Math.min(1, tD / 0.1); alfa = Math.max(0, Math.min(1, (this.vida - tD) / 0.3)); }
        if (a.variantes) q = (Math.floor(this.x) >> 4) % a.frames.length;
      } else alfa = Math.max(0, Math.min(1, (this.vida - tD) / 0.2));
      ES.desenha(ctx, sp, q, x, y + this.dy, { esc, escX, escY, alfa, filtro: o.filtro, face: (Math.floor(this.x) >> 5) % 2 ? 1 : -1 });
    },
  };

  // efeito só visual (rastro, fumaça, impacto)
  V.KINDS.esp_fx = {
    make(d) { return { ator: d.ator, dono: d.dono, sprite: d.sprite, x: d.x, y: d.y, face: d.face || 1, esc: d.esc || 1, dur: d.dur || 0.4, fade: d.fade !== false, filtro: d.filtro, centro: !!d.centro, t: 0 }; },
    update(dt) { this.t += dt; if (this.t > this.dur) this.gone = true; },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y; if (x < -300 || x > V.W + 300) return;
      const a = atlas(this.sprite); if (!a) return;
      const q = a.variantes ? 0 : ES.quadro(this.sprite, this.t), alfa = this.fade ? Math.max(0, 1 - this.t / this.dur) : 1;
      ES.desenha(ctx, this.sprite, q, x, y, { face: this.face, esc: this.esc, alfa, filtro: this.filtro });
    },
  };

  // ---------------- IA: escolha, fases, vulnerabilidade ----------------
  ES.faseDe = function (e) {
    const cfg = e.def.esp; if (!cfg || !cfg.fases) return 0;
    const fr = e.hp / Math.max(1, e.maxHp); let n = 0;
    cfg.fases.forEach((f, i) => { if (fr <= f.vida) n = i; });
    return n;
  };
  // troca de fase: só para frente, nunca cura nem reinicia a luta
  ES.fasePendente = function (G, e) {
    const cfg = e.def.esp; if (!cfg) return false;
    const n = ES.faseDe(e);
    if (n <= (e.espFase || 0)) return false;
    e.espFase = n; const f = cfg.fases[n];
    e.go('esp_fase'); e.vx = 0; e.auraT = Math.max(e.auraT || 0, 1.4); e.espGap = 0.5;
    G.shake(0.5); som('esp_fase'); V.audio && V.audio.play('growl', { ent: e });
    if (f.aviso && G.toast) G.toast(f.aviso);
    if (V.estado) V.estado.emite(G, 'fase_chefe', { e, fase: n + 1 });
    return true;
  };
  ES.tenta = function (G, e, adx, ady) {
    const cfg = e.def.esp; if (!cfg || !V.ESPECIAIS) return false;
    if ((e.espGap || 0) > 0 || !e.onGround || ady > 110 || e.oculto || G.player.dead) return false;
    const fase = cfg.fases[e.espFase || 0] || cfg.fases[0], P = G.player;
    const cand = [];
    for (const id of fase.esp) {
      const d = V.ESPECIAIS[id]; if (!d || (e.espCd[id] || 0) > 0) continue;
      const al = d.alcance || [0, 600]; if (adx < al[0] || adx > al[1]) continue;
      const a0 = d.tipo === 'combo' ? V.ESPECIAIS[d.seq[0]] : d, faz = a0 && a0.acoes && a0.acoes.find((x) => x.faz === 'proj' || x.faz === 'investida');
      if (faz && !livre(G, e.cx(), P.x + P.w / 2, e.feetY() - 40)) continue;      // parede no caminho: não tenta
      cand.push({ id, p: (d.peso || 1) * (id === e.espUlt ? 0.35 : 1) });
    }
    if (!cand.length) return false;
    let r = Math.random() * cand.reduce((s, c) => s + c.p, 0), esc = cand[0].id;
    for (const c of cand) { r -= c.p; if (r <= 0) { esc = c.id; break; } }
    return !!ES.comeca(G, e, esc);
  };
  // inicia pelo caminho da IA (aplica recarga e intervalo); os testes usam este também
  ES.comeca = function (G, e, id) {
    const cfg = e.def.esp || { fases: [{}] }, fase = cfg.fases[e.espFase || 0] || {}, d = V.ESPECIAIS[id];
    const inst = ES.inicia(G, e, id); if (!inst) return null;
    e.espUlt = id; e.espCd = e.espCd || {}; e.espCd[id] = (d.recarga || 6) * (fase.recargaMul || 1);
    e.espGap = fase.gap || cfg.gap || 1.6;
    e.spCool = Math.max(e.spCool || 0, 1.2);       // o especial antigo (sp) não sai colado neste
    return inst;
  };

  // pose do corpo enquanto o especial roda (o desenho usa os estados já existentes)
  ES.pose = function (e) {
    const at = e.def.attack;
    if (e.state === 'esp_fase') return { state: 'windup', st: at.windup * (0.6 + 0.3 * Math.sin(e.st * 12)) };
    const i = ES.folha(e.espInst);
    if (!i || i.def.tipo === 'combo') return { state: 'recover', st: at.recover * 0.9 };
    const d = i.def, prep = d.prep || 0.01;
    // clipe próprio do golpe (10/12): o quadro de impacto (scfg.hit) cai no fim do preparo
    const B = V.art && V.art.bes && V.art.bes[e.def.sprite];
    if (B && B.special && B.special.length && !d.finge && !e.def.actor) {
      const hit = (B.scfg && B.scfg.hit) || 0.45, resto = Math.max(0.05, (d.exec || 0) + (d.rec || 0.5));
      const p = i.t < prep ? (i.t / prep) * hit : hit + Math.min(1, (i.t - prep) / resto) * (1 - hit);
      return { state: 'sp_clip', st: Math.min(0.999, p) };
    }
    if (i.fase === 'prep') {
      if (d.finge && i.t < prep - 0.25) return { state: 'hurt', st: 0 };      // Brincadeira Mortal: o erro fingido
      return { state: 'windup', st: at.windup * Math.min(0.99, i.t / prep) };
    }
    if (i.post) return { state: 'windup', st: at.windup * 0.99 };
    if (i.fase === 'exec' || i.mov || i.golpes.length) return { state: e.def.actor && i.mov ? 'sp_act' : 'strike', st: Math.min(at.active * 0.9, i.t - prep) };
    return { state: 'recover', st: Math.min(at.recover * 0.99, at.recover * (i.t - prep - (d.exec || 0)) / Math.max(0.01, d.rec || 0.5)) };
  };

  // postura (Código de Prata, Cúpula da Herança, Kuroi Kekkai): o golpe de Zero bate na defesa
  ES.defende = function (G, e, dmg, fromX) {
    const inst = ES.folha(e.espInst); if (!inst || !inst.post) return false;
    const o = inst.post.o, deFrente = (fromX > e.cx()) === (e.face > 0);
    if (o.frente && !deFrente) return false;          // pelas costas a postura não protege
    if (o.reduz) e.hp = Math.max(1, e.hp - Math.ceil(dmg * o.reduz));
    e.flash = 0.2; e.showHp = 3; inst.post.absorveu++;
    V.fx.emit('hit', e.cx() + (fromX > e.cx() ? 1 : -1) * e.w * 0.6, e.feetY() - e.h * 0.55, { n: 7, c: '255,255,230' });
    som('esp_bloqueio'); G.shake(0.12);
    if (o.contra && !inst.contraFeito) {      // pune o erro: contra-ataque logo em seguida
      inst.contraFeito = true; inst.contra = { t: inst.t + 0.12, o: o.contra };
      inst.face = V.sign(fromX - e.cx()) || inst.face; e.face = inst.face;
      inst.post.fim = Math.min(inst.post.fim, inst.t + 0.3);
    }
    return true;
  };

  // desenho por cima do monstro: carga na mão, "!" de aviso, seta da investida, postura, vulnerabilidade
  ES.desenhaAtor = function (ctx, e, cam) {
    if (e.dead) return;
    const x = e.cx() - cam.x, py = e.feetY() - cam.y, h = altA(e);
    if (e.espInst && !e.espInst.fim) desenhaInst(ctx, ES.folha(e.espInst), cam, V.game);
    if (e.vulnT > 0) {         // tonto: estrelas girando e anel dourado nos pés (hora de bater)
      const t = e.t, a = Math.min(1, e.vulnT / 0.3);
      ctx.save(); ctx.globalAlpha = a;
      ctx.strokeStyle = 'rgba(255,225,90,' + (0.45 + 0.35 * Math.sin(t * 10)) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, py - 2, Math.max(30, e.w * 0.6), 9, 0, 0, 7); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const an = t * 5 + i * 2.094, sx = x + Math.cos(an) * 22, sy = Math.max(100, py - h - 18) + Math.sin(an) * 6;
        ctx.fillStyle = '#ffe14a'; ctx.beginPath();
        for (let k = 0; k < 8; k++) { const r = k % 2 ? 2.5 : 7, aa = k * Math.PI / 4 + t * 3; ctx.lineTo(sx + Math.cos(aa) * r, sy + Math.sin(aa) * r); }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  };
  function desenhaInst(ctx, i, cam, G) {
    if (!i || i.fim) return;
    const A = i.ator, d = i.def, ini = i.dono !== 'zero';
    const x = cxA(A) - cam.x, py = (ini ? pesA(A) : A.y + A.h) - cam.y, h = altA(A);
    if (i.fase === 'prep') {
      const k = Math.min(1, i.t / Math.max(0.01, d.prep));
      if (d.carga && img(d.carga.sprite)) {
        const c = d.carga, b = boca(i);
        const cx = c.onde === 'pe' ? x : c.onde === 'frente' ? x + i.face * (A.w / 2 + 34) : b.x - cam.x;
        const cy = c.onde === 'pe' ? py - 6 : c.onde === 'frente' ? py - h * 0.5 : b.y - cam.y;
        ES.desenha(ctx, c.sprite, c.quadro != null ? c.quadro : ES.quadro(c.sprite, i.t), cx, cy, { esc: (c.esc || 1) * (0.5 + 0.5 * k), rot: c.gira ? i.t * c.gira : 0, filtro: c.filtro, face: i.face });
      }
      if (ini) {
        const mostra = !d.finge || i.t > d.prep - 0.25;
        if (mostra) {     // "!" sobre a cabeça: o golpe especial vem aí
          const pul = 1 + Math.sin(i.t * 16) * 0.12, yy = Math.max(96, py - h - 30);     // gigantes: o aviso não sai da tela
          ctx.save(); ctx.translate(x, yy); ctx.scale(pul, pul);
          ctx.fillStyle = 'rgba(200,30,20,0.92)'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(13, 9); ctx.lineTo(-13, 9); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffe9a0'; ctx.fillRect(-1.8, -7, 3.6, 9); ctx.fillRect(-1.8, 4, 3.6, 3); ctx.restore();
        }
        const inv = (d.acoes || []).find((a) => a.faz === 'investida');
        if (inv && i.t > d.prep * 0.35) {      // seta no chão: o caminho da investida
          const L = Math.min(560, inv.vel * inv.dur), a = 0.2 + 0.3 * k;
          ctx.save(); ctx.fillStyle = 'rgba(255,60,30,' + a + ')'; const x0 = x + i.face * A.w * 0.4;
          ctx.fillRect(Math.min(x0, x0 + i.face * L), py - 5, L, 5);
          ctx.beginPath(); ctx.moveTo(x0 + i.face * (L + 16), py - 3); ctx.lineTo(x0 + i.face * L, py - 13); ctx.lineTo(x0 + i.face * L, py + 7); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
    }
    if (i.post) {          // postura: anel na cor do lutador; a Cúpula mostra as camadas que restam
      const o = i.post.o, c = o.cor || '230,230,240', n = o.camadas ? Math.max(1, 3 - (A.def && A.def.armaFases ? fasesArma(A) : 0)) : 1;
      ctx.save();
      for (let k = 0; k < n; k++) {
        const r = h * 0.62 + k * 9;
        ctx.strokeStyle = 'rgba(' + c + ',' + (0.55 - k * 0.12 + Math.sin(i.t * 9 + k) * 0.12) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); if (o.frente) ctx.arc(x + i.face * 6, py - h * 0.5, r, i.face > 0 ? -1.2 : Math.PI - 1.2 + 0, i.face > 0 ? 1.2 : Math.PI + 1.2); else ctx.ellipse(x, py - h * 0.5, r * 0.7, r, 0, 0, 7); ctx.stroke();
      }
      if (o.anel) ES.desenha(ctx, o.anel, 0, x + (o.frente ? i.face * 18 : 0), py - h * 0.5, { esc: h / 70, alfa: 0.55, filtro: o.filtro, face: i.face });
      ctx.restore();
    }
  }
  function fasesArma(A) { const fr = A.hp / A.maxHp, L = A.def.armaFases; const i = L.findIndex((p) => fr > p.above); return i < 0 ? L.length - 1 : i; }

  // as folhas carregam depois do 'load' da página: não atrasam a abertura do jogo
  if (document.readyState === 'complete') ES.preload(); else window.addEventListener('load', () => setTimeout(ES.preload, 0));
})((window.V = window.V || {}));
