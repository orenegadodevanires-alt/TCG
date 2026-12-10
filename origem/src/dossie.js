(function (V) {
  'use strict';
  // Motor do Dossiê das Fendas (data/dossie_fendas.js). Peças novas, todas dentro do sistema de missões que já existe:
  //   - condições: omPronto (todos os objetivos menos a entrega), objs (lista de objetivos), ausente (pessoa fora da sala),
  //     omDocs (quantos documentos do Dossiê Zero tem);
  //   - objetivos: 'chegar' (entrar numa sala) e 'evitar' (sair da sala sem tocar na fenda / sem romper o selo);
  //   - entidades: fenda (ruptura que empurra e esfria), onda (ondas de criaturas com gatilho), runa (pedestais em ordem),
  //     protegido (aliado que segue ou fica e precisa ser protegido; caído, Zero o levanta), alvo_defesa (estrutura com
  //     vida) e cena_om (reuniões no Conselho);
  //   - Corrupção Vital: perto das criaturas do Lord das Trevas, Zero perde força e um pouco de vida;
  //   - menu de escolha (Carruagem da Ordem e a avaliação tática da OM20);
  //   - trava do Coliseu: o Arauto só chama com o mandato da OM20.
  const DS = (V.dossie = {});
  const T = V.TILE, E = () => V.estado, MS = () => V.missoes;
  const ok = (G, c) => !c || V.cond(G, c);
  DS.ids = () => (V.DOSSIE ? V.DOSSIE.ids : []);
  DS.feitas = (S) => DS.ids().filter((id) => MS().estado(S, id) === 'feita').length;
  DS.docs = (S) => (S.docs || []).filter((d) => /^om_doc_/.test(d)).length;
  DS.completo = (S) => DS.ids().length === 20 && DS.ids().every((id) => MS().estado(S, id) === 'feita');
  DS.atual = (S) => DS.ids().find((id) => MS().estado(S, id) !== 'feita') || null;

  // ---------- condições novas ----------
  function instalaCond() {
    const cond = V.cond;
    V.cond = function (G, c) {
      if (c && !Array.isArray(c) && (c.omPronto || c.objs || c.ausente || c.omDocs != null)) {
        const S = G.S;
        if (c.omPronto) { const m = S.missoes && S.missoes[c.omPronto], d = V.MISSOES[c.omPronto]; if (!m || m.estado !== 'ativa' || !d.objetivos.every((o) => o.id === 'entrega' || (m.prog[o.id] || 0) >= (o.n || 1))) return false; }
        if (c.objs) { const [mid, L] = c.objs, m = S.missoes && S.missoes[mid], d = V.MISSOES[mid]; if (!m || !d || !L.every((oid) => { const o = d.objetivos.find((x) => x.id === oid); return o && (m.prog[oid] || 0) >= (o.n || 1); })) return false; }
        if (c.ausente && G.ents && G.ents.some((e) => (e.id === c.ausente || e.npc === c.ausente) && !e.gone && e.kind === 'pessoa')) return false;
        if (c.omDocs != null && DS.docs(S) < c.omDocs) return false;
        const resto = Object.assign({}, c); delete resto.omPronto; delete resto.objs; delete resto.ausente; delete resto.omDocs;
        return cond.call(this, G, resto);
      }
      return cond.apply(this, arguments);
    };
  }

  // ---------- objetivos 'chegar' e 'evitar' ----------
  DS.salaAnterior = null;
  function aoEntrar(G, d) {
    const S = G.S, sala = d && d.id; if (!S.missoes) return;
    MS().ouve(G, 'chegar', sala);
    const antes = DS.salaAnterior; DS.salaAnterior = sala;
    for (const id of DS.ids()) {
      const m = S.missoes[id]; if (!m || m.estado !== 'ativa') continue;
      for (const o of V.MISSOES[id].objetivos) {
        if (o.tipo !== 'evitar' || o.sala !== antes || (m.prog[o.id] || 0) >= 1) continue;
        const falhou = o.fenda ? S.flags['tocou_' + o.fenda] : o.flagFalha ? S.flags[o.flagFalha] : false;
        const cumpriu = o.fenda ? MS().prog(S, id, 'amostra') >= 1 : true;
        if (falhou) { delete S.flags['tocou_' + o.fenda]; if (o.flagFalha) delete S.flags[o.flagFalha]; G.toast('Você tocou no que não devia. Volte e faça de novo, sem tocar.'); }
        else if (cumpriu) MS().avanca(G, id, o.id, 1);
      }
    }
    // OM13: sair da Biblioteca com a pasta e os invasores vivos também resolve ("enfrentar ou evitar")
    if (S.missoes.OM13 && S.missoes.OM13.estado === 'ativa' && antes === 'fort_biblioteca' && S.flags.om13_pasta && !S.flags.om13_inf_mortos) S.flags.om13_evitou = true;
    if (antes === 'or_arquivo' && S.flags.om11_tocou) delete S.flags.om11_tocou;
    MS().confere && DS.ids().forEach((id) => MS().confere(G, id));
    DS.preparaSala(G);
  }

  // ---------- desenho ----------
  const vis = (e, cam) => e.x > cam.x - 300 && e.x < cam.x + V.W + 300;
  const barra = (ctx, x, y, w, f, cor) => { ctx.fillStyle = 'rgba(10,8,6,0.8)'; ctx.fillRect(x - w / 2, y, w, 6); ctx.fillStyle = cor; ctx.fillRect(x - w / 2 + 1, y + 1, (w - 2) * Math.max(0, f), 4); };
  const K = V.KINDS;

  // fenda: abertura vertical no ar. Empurra quem encosta (não se atravessa), esfria em volta
  K.fenda = {
    make(d) { return { id: d.id, x: (d.tx + 0.5) * T, y: d.ty * T, nivel: d.nivel || 1, respira: !!d.respira, t: Math.random() * 9, w: 2, h: 2, toque: 0 }; },
    rect() { const hh = 90 + this.nivel * 45; return { x: this.x - 16, y: this.y - hh, w: 32, h: hh }; },
    update(dt, G) {
      this.t += dt; this.toque = Math.max(0, this.toque - dt);
      const P = G.player; if (!P || P.dead) return;
      const px = P.x + P.w / 2, dx = px - this.x;
      if (Math.abs(dx) < 220 && Math.abs(P.y + P.h - this.y) < 140) { G.S.hp = Math.max(1, G.S.hp - dt * 0.6 * this.nivel); if (Math.random() < dt * 6 && V.fx) V.fx.emit('mote', this.x + (Math.random() - 0.5) * 60, this.y - 40 - Math.random() * 120, { c: '150,110,230' }); }
      if (V.overlap(P.rect(), this.rect()) && this.toque <= 0) {
        this.toque = 1.2; const dir = dx >= 0 ? 1 : -1; P.vx = dir * 520; P.vy = -260; P.x += dir * 24;
        G.S.hp = Math.max(1, G.S.hp - 6 * this.nivel); G.shake && G.shake(0.4); G.S.flags['tocou_' + this.id] = true;
        G.toast('A fenda empurra Zero para trás. Não se atravessa isso.'); if (V.audio) V.audio.play('growl');
      }
    },
    draw(ctx, cam) {
      if (!vis(this, cam)) return;
      const x = this.x - cam.x, y = this.y - cam.y, base = 90 + this.nivel * 45;
      const r = this.respira ? 0.72 + 0.28 * Math.sin(this.t * 2 * Math.PI / 10) : 1, hh = base * (0.92 + Math.sin(this.t * 7) * 0.03), ww = (10 + this.nivel * 6) * r;
      ctx.save();
      const g = ctx.createRadialGradient(x, y - hh / 2, 2, x, y - hh / 2, hh * 0.75); g.addColorStop(0, 'rgba(120,70,200,0.32)'); g.addColorStop(1, 'rgba(60,20,90,0)');
      ctx.fillStyle = g; ctx.fillRect(x - hh, y - hh * 1.3, hh * 2, hh * 1.4);
      ctx.beginPath(); for (let i = 0; i <= 20; i++) { const k = i / 20, yy = y - hh + k * hh, j = Math.sin(this.t * 9 + k * 13) * 2.5; ctx.lineTo(x - ww * Math.sin(Math.PI * k) - j, yy); }
      for (let i = 20; i >= 0; i--) { const k = i / 20, yy = y - hh + k * hh, j = Math.sin(this.t * 8 + k * 11) * 2.5; ctx.lineTo(x + ww * Math.sin(Math.PI * k) + j, yy); }
      ctx.closePath(); ctx.fillStyle = '#06030a'; ctx.fill(); ctx.strokeStyle = 'rgba(190,140,255,' + (0.55 + Math.sin(this.t * 5) * 0.2) + ')'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    },
  };

  // onda: grupos de criaturas que chegam um depois do outro; gatilho por flag ou condição, ou por proximidade
  K.onda = {
    make(d) { return { id: d.id, d, x: (d.tx + 0.5) * T, y: d.ty * T, w: 2, h: 2, i: -1, vivos: [], t: 0, pausa: 0, fim: false, n: 0 }; },
    draw() {},
    reset(G) { for (const e of this.vivos) if (!e.dead) { e.gone = true; e.dead = true; } G.ents = G.ents.filter((e) => !this.vivos.includes(e)); this.vivos = []; this.i = -1; this.pausa = 0; },
    disparou(G) {
      const d = this.d, S = G.S;
      if (d.gatilho) return typeof d.gatilho === 'string' ? !!S.flags[d.gatilho] : ok(G, d.gatilho);
      if (d.perto) { const P = G.player; return P && Math.abs(P.x + P.w / 2 - this.x) < d.perto * T; }
      return true;
    },
    spawn(G) {
      const d = this.d, grupo = d.ondas[this.i] || [], P = G.player, W = (G.room.w || 60) * T; let k = 0;
      for (const [kind, n] of grupo) for (let j = 0; j < n; j++) {
        if (!V.ENEMIES[kind]) continue;
        let tx;
        if (d.pos && d.pos.length) tx = d.pos[(this.n + k) % d.pos.length];
        else { const lado = k % 2 ? -1 : 1, px = P.x + P.w / 2; let x = px + lado * (300 + 60 * Math.floor(k / 2)); if (x < 80 || x > W - 80) x = px - lado * (300 + 60 * Math.floor(k / 2)); tx = Math.max(2, Math.min(G.room.w - 3, Math.round(x / T))); }
        { const g = G.room.grid, livre = (x) => g && g[9] && g[9][x] === 0 && g[8][x] === 0 && g[10][x] === 1;   // nunca dentro de um morro ou bloco
          if (!livre(tx)) for (let dd = 1; dd < 30; dd++) { if (livre(tx + dd)) { tx += dd; break; } if (livre(tx - dd)) { tx -= dd; break; } } }
        const e = new V.Enemy({ id: d.prefixo + (this.n++), kind, tx, ty: 10 }, G); e.go('chase'); G.ents.push(e); this.vivos.push(e); k++;
      }
      if (k && this.i === 0 && G.toast) G.toast(d.ondas.length > 1 ? 'Criaturas chegando: onda 1 de ' + d.ondas.length + '.' : 'Algo se aproxima.');
      else if (k && G.toast) G.toast('Onda ' + (this.i + 1) + ' de ' + d.ondas.length + '.');
    },
    update(dt, G) {
      const d = this.d, S = G.S;
      if (this.fim || (d.fim && S.flags[d.fim])) { this.fim = true; return; }
      if (this.i < 0) { if (!this.disparou(G)) return; this.i = 0; this.spawn(G); return; }
      this.vivos = this.vivos.filter((e) => !e.dead && !e.gone);
      // criatura grande que saltou por cima do teto (ou caiu do mapa) volta ao chão, longe de Zero mas no alcance
      for (const e of this.vivos) if (e.y + e.h < 3 * T || e.y > 12 * T) { const px = G.player ? G.player.x : this.x, x = Math.max(2 * T, Math.min((G.room.w - 3) * T, px + (e.x < px ? -360 : 360))); e.x = x; e.y = 10 * T - e.h; e.vy = 0; if (e.go) e.go('chase'); }
      // abandono (OM20): longe do estandarte durante a simulação, tudo recomeça
      if (d.area && d.abandono) { const P = G.player; if (P && Math.abs(P.x + P.w / 2 - this.x) > d.area * T) { this.reset(G); if (d.gatilho && typeof d.gatilho === 'string') delete S.flags[d.gatilho]; G.toast('Você abandonou o estandarte. A simulação recomeça.'); return; } }
      if (this.vivos.length) return;
      this.pausa += dt; if (this.pausa < 1.6) return; this.pausa = 0;
      if (this.i + 1 < d.ondas.length) { this.i++; this.spawn(G); return; }
      this.fim = true; if (d.fim) S.flags[d.fim] = true; E().emite(G, 'zona', { id: d.fim });
      G.toast(d.ondas.length > 1 ? 'Última onda vencida.' : 'A ameaça caiu.');
      if (d.fim === 'om20_sim_fim' && !S.flags.om20_estandarte_caiu) { S.flags.om20_sim_ok = true; E().emite(G, 'zona', { id: 'om20_sim_ok' }); G.say([{ who: 'Instrutor-Chefe Harlan', text: 'Estandarte de pé. Ninguém saiu do lugar. Os Generais viram. Volte ao Conselho.' }]); }
    },
  };

  // runa: pedestais que precisam ser tocados na ordem certa (traços crescentes, ou a sequência dada)
  K.runa = {
    make(d) { const n = d.ordem.length; return { id: d.id, d, x: (d.tx + 0.5) * T, y: d.ty * T, w: (n - 1) * (d.passo || 3) * T + 60, h: 2, feitos: [], t: 0, n }; },
    rect() { return { x: this.x - 40, y: this.y - 90, w: this.w + 20, h: 92 }; },
    px(i) { return this.x + i * (this.d.passo || 3) * T; },
    certa() { const d = this.d; if (d.certa) return d.certa; return d.ordem.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]); },
    perto(G) { const P = G.player, px = P.x + P.w / 2; let b = -1, bd = 1e9; for (let i = 0; i < this.n; i++) { const dd = Math.abs(this.px(i) - px); if (dd < bd) { bd = dd; b = i; } } return bd < 50 ? b : -1; },
    feito(G) { return !!G.S.flags[this.d.ok]; },
    // as pedras contam pelo objetivo da missão (achadas) ou, sem ele, pela bolsa
    temPedras(G) { const d = this.d; if (d.pedrasObj && V.cond(G, { objs: d.pedrasObj })) return true; return MS().tem(G.S, d.pedras[0], d.pedras[1]); },
    prompt(G) {
      if (this.feito(G)) return null; const i = this.perto(G); if (i < 0) return null;
      if (this.d.pedras && !this.temPedras(G)) return 'Pedestal vazio (faltam pedras rúnicas)';
      return this.d.rotulos ? 'Romper: ' + this.d.rotulos[i] : 'Tocar a runa (' + this.d.ordem[i] + ' traço' + (this.d.ordem[i] > 1 ? 's' : '') + ')';
    },
    interact(G) {
      if (this.feito(G)) return; const i = this.perto(G); if (i < 0) return;
      if (this.d.pedras && !this.temPedras(G)) { G.say([{ text: 'Faltam pedras rúnicas nos pedestais. Sem elas, nenhuma runa acende.' }]); return; }
      if (this.feitos.includes(i)) return;
      const certa = this.certa(), prox = certa[this.feitos.length];
      if (i === prox) { this.feitos.push(i); if (V.audio) V.audio.play('ui'); if (V.fx) V.fx.emit('spark', this.px(i), this.y - 60, { n: 10, c: '140,230,170' });
        if (this.feitos.length === this.n) { G.S.flags[this.d.ok] = true; if (this.d.pedras) for (let k = 0; k < this.d.pedras[1]; k++) { const it = G.S.inv.find((q) => q.id === this.d.pedras[0]); if (it) G.removeItem(it.uid); } E().emite(G, 'zona', { id: this.d.ok }); G.toast(this.d.rotulos ? 'O mecanismo cede.' : 'As runas acendem juntas.'); if (G.shake) G.shake(0.3); } }
      else { this.feitos = []; G.S.hp = Math.max(1, G.S.hp - 8); if (G.shake) G.shake(0.3); G.toast('Ordem errada. Um choque sobe pelo braço. Recomece.'); if (V.audio) V.audio.play('punch'); }
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) {
      for (let i = 0; i < this.n; i++) {
        const x = this.px(i) - cam.x, y = this.y - cam.y, on = this.feito(G) || this.feitos.includes(i);
        const cor = this.d.cores ? this.d.cores[i] : '#5a5650';
        ctx.fillStyle = '#2a2622'; ctx.fillRect(x - 16, y - 46, 32, 46); ctx.fillStyle = cor; ctx.fillRect(x - 13, y - 64, 26, 20);
        ctx.strokeStyle = on ? '#9ff0b8' : '#c8bfa8'; ctx.lineWidth = 2;
        if (!this.d.cores) for (let k = 0; k < this.d.ordem[i]; k++) { ctx.beginPath(); ctx.moveTo(x - 10 + k * 3.4, y - 61); ctx.lineTo(x - 10 + k * 3.4, y - 47); ctx.stroke(); }
        if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,240,160,' + (0.25 + Math.sin(this.t * 4 + i) * 0.1) + ')'; ctx.beginPath(); ctx.arc(x, y - 54, 22, 0, 7); ctx.fill(); ctx.restore(); }
      }
    },
  };

  // protegido: segue Zero (pelo rastro) ou fica parado; as criaturas perto o ferem; caído, Zero o levanta
  K.protegido = {
    make(d) { return { id: d.id, npc: d.npc, nome: (V.NPCS[d.npc] || {}).name, d, x: (d.tx + 0.5) * T, y: d.ty * T, x0: (d.tx + 0.5) * T, hp: d.hp || 200, maxHp: d.hp || 200, face: -1, t: 0, moving: false, caido: false, falou: false, flash: 0 }; },
    rect() { return { x: this.x - 24, y: this.y - 100, w: 48, h: 102 }; },
    segue(G) { const d = this.d; if (d.fixo || this.caido) return false; if (d.chegou && G.S.flags[d.chegou]) return false; return d.segue ? !!G.S.flags[d.segue] : this.falou; },
    prompt(G) { const n = V.NPCS[this.npc] || {}; return this.caido ? 'Levantar ' + (n.name || '') : 'Falar com ' + (n.name || ''); },
    interact(G) {
      if (this.caido) { this.caido = false; this.hp = Math.round(this.maxHp * 0.5); G.toast('Zero levanta ' + ((V.NPCS[this.npc] || {}).name || '') + '. Nunca abandonar um companheiro.'); return; }
      this.falou = true; E().emite(G, 'falar', { id: this.id });
      if (this.d.falas && V.vida && V.vida.conversa) V.vida.conversa(G, this, this.d.falas);
    },
    update(dt, G) {
      this.t += dt; this.flash = Math.max(0, this.flash - dt * 2);
      const d = this.d, P = G.player; if (!P) return;
      // dano das criaturas por perto
      if (!this.caido) {
        let dano = 0; for (const e of G.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - this.x) < 64 && e.state !== 'dormant') dano += 7;
        if (dano) { this.hp -= dano * dt; this.flash = 0.4; if (this.hp <= 0) { this.hp = 0; this.caido = true; G.toast(((V.NPCS[this.npc] || {}).name || 'O aliado') + ' caiu! Vá até lá e levante.'); } }
        else if (this.hp < this.maxHp && !G.ents.some((e) => e.type === 'enemy' && !e.dead)) this.hp = Math.min(this.maxHp, this.hp + 6 * dt);
      }
      if (this.segue(G)) {
        const tr = G.trail, lag = d.lenta ? 70 : 45;
        if (tr && tr.length >= lag) { const q = tr[tr.length - lag]; this.moving = Math.abs(q.x - this.x) > 0.6; if (this.moving) this.face = q.x > this.x ? 1 : -1; this.x = q.x; }
        else this.moving = false;
      } else { this.moving = false; if (!this.caido) this.face = P.x + P.w / 2 < this.x ? -1 : 1; }
      if (d.ate != null && d.chegou && !G.S.flags[d.chegou] && !this.caido && Math.abs(this.x - (d.ate + 0.5) * T) < 70 && (this.segue(G) || this.falou)) {
        G.S.flags[d.chegou] = true; E().emite(G, 'zona', { id: d.chegou }); G.toast('Chegaram.');
      }
    },
    draw(ctx, cam, G) {
      const n = V.NPCS[this.npc] || {}, x = this.x - cam.x, y = this.y - cam.y;
      ctx.save();
      if (this.caido) { ctx.translate(x, y); ctx.rotate(-1.35); ctx.translate(-x, -y); ctx.globalAlpha = 0.85; }
      if (!(n.spr && V.art.drawStatic && V.art.drawStatic(n.spr, ctx, x, y, this.face, this.moving ? 'patrol' : 'idle', this.t, 0, 0, 0, n.filtro || null, 1))) V.art.drawPuppet(ctx, n, x, y, this.face, this.moving, this.t);
      ctx.restore();
      if (this.flash > 0) { ctx.fillStyle = 'rgba(200,30,30,' + this.flash * 0.4 + ')'; ctx.fillRect(x - 20, y - 96, 40, 96); }
      barra(ctx, x, y - 118, 44, this.hp / this.maxHp, this.caido ? '#7a2a2a' : '#7aa84a');
    },
  };

  // alvo de defesa: estrutura com vida; se cair, a defesa recomeça
  K.alvo_defesa = {
    make(d) { return { id: d.id, d, x: (d.tx + 0.5) * T, y: d.ty * T, hp: d.hp || 600, maxHp: d.hp || 600, t: 0, w: 2, h: 2 }; },
    rect() { return { x: this.x - 20, y: this.y - 120, w: 40, h: 120 }; },
    update(dt, G) {
      this.t += dt; let dano = 0;
      for (const e of G.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - this.x) < 80) dano += ((e.def && e.def.attack && e.def.attack.dmg) || 20) * 0.25;
      if (!dano) return; this.hp -= dano * dt;
      if (this.hp <= 0) {
        this.hp = this.maxHp; G.toast((this.d.nome || 'O alvo') + ' caiu. A defesa recomeça.');
        if (this.d.caiu) G.S.flags[this.d.caiu] = true;
        for (const o of G.ents) if (o.kind === 'onda' && o.d.alvo === this.id) { o.reset(G); if (typeof o.d.gatilho === 'string') delete G.S.flags[o.d.gatilho]; }
        if (this.d.caiu) delete G.S.flags[this.d.caiu];
      }
    },
    draw(ctx, cam) {
      if (!vis(this, cam)) return;
      const x = this.x - cam.x, y = this.y - cam.y;
      if (this.d.estandarte) { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 3, y - 150, 6, 150); ctx.fillStyle = '#2b2452'; ctx.fillRect(x + 3, y - 146, 46, 60); const im = V.emblemas && V.emblemas.img('vanires'); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x + 9, y - 140, 34, 34); }
      else { ctx.fillStyle = '#2c2a28'; ctx.fillRect(x - 18, y - 110, 36, 110); ctx.fillStyle = 'rgba(120,230,160,' + (0.5 + Math.sin(this.t * 3) * 0.2) + ')'; ctx.fillRect(x - 10, y - 96, 20, 6); ctx.fillRect(x - 10, y - 70, 20, 6); ctx.fillRect(x - 10, y - 44, 20, 6); }
      barra(ctx, x, y - (this.d.estandarte ? 166 : 126), 64, this.hp / this.maxHp, '#c0a040');
    },
  };

  // cena_om: reuniões no Salão do Conselho (OM19, OM20) — começam ao chegar perto
  DS.CENAS = {};
  K.cena_om = {
    make(d) { return { id: d.id, d, x: (d.tx + 0.5) * T, y: d.ty * T, w: 2, h: 2, t: 0 }; },
    draw() {},
    rect() { return { x: this.x - 200, y: this.y - 120, w: 400, h: 122 }; },
    update(dt, G) {
      const S = G.S; if (G.dialog || G.menu || G.scene !== 'play') return;
      const P = G.player; if (!P || Math.abs(P.x + P.w / 2 - this.x) > 6 * T) return;
      const c = DS.CENAS[this.d.cena]; if (!c) return; const passo = c(G); if (passo) passo();
    },
  };
  const Lw = (who) => (text) => ({ who, text });
  const LU = Lw('General Ludo Fozag'), RK = Lw('General Rokan Koani'), DK = Lw('General Drakar Onsep'), VX = Lw('General Vex Boamek'), JV = Lw('John Vanberk'), Nn = (text) => ({ text }), Zz = Lw('Zero');
  const zona = (G, id) => { G.S.flags[id] = true; E().emite(G, 'zona', { id }); };
  DS.CENAS.om19 = (G) => {
    if (G.S.flags.om19_reuniao) return null;
    return () => G.say([Nn('Os quatro Generais em volta da mesa tática. O Executor John de pé, junto à parede. Ninguém senta.'),
      LU('Dezenove relatórios. A Fenda que Respira é a maior. É lá.'), RK('A âncora segura o ponto. Os Seladores amarram. Mas a ruptura vai reagir.'),
      DK('...Os especialistas ficam no centro. O garoto fica na frente deles.'), VX('Ondas. Quatro, talvez cinco. Ninguém recua sem ordem.'), JV('O Véu Branco reza daqui. Rezar não segura criatura, garoto. Você segura.'),
      LU('Combatente de campo, Zero. Não herói. Leve a âncora ao Subsolo Queimado.')], () => zona(G, 'om19_reuniao'));
  };
  const PERGUNTAS = [
    { p: 'RK: Uma ruptura pequena, uma criatura saindo, e o seu aliado ferido atrás de você. O que vem primeiro?', o: ['Atacar a ruptura', 'Tirar o aliado do alcance e só depois lutar', 'Esperar a criatura cansar'], c: 1, quem: RK,
      ok: 'Primeiro quem respira. Bom.', erro: 'A ruptura não sangra. O seu aliado sim.' },
    { p: 'VX: Três ondas contra uma posição. Na segunda, a linha está cedendo. Você é o único que vê. O que faz?', o: ['Avança sozinho para ganhar tempo', 'Manda a linha recuar dois passos e fechar', 'Sai para buscar reforço'], c: 1, quem: VX,
      ok: 'Foi o que você fez nos Portões. Eu lembro.', erro: 'Um garoto sozinho na frente é um buraco a mais na linha.' },
    { p: 'DK: ...Uma relíquia selada no meio dos papéis que você foi buscar.', o: ['Leva junto, é prova', 'Marca o lugar e não toca', 'Quebra para não cair em mãos erradas'], c: 1, quem: DK,
      ok: '...Regra de Ouro.', erro: '...Não.' },
  ];
  DS.CENAS.om20 = (G) => {
    const S = G.S;
    if (!S.flags.om20_reuniao) return () => G.say([Nn('O Salão do Conselho está fechado para todo mundo, menos para os quatro Generais e um Mercenário de dez anos.'),
      LU('Os registros, Mercenário.'), Nn('Zero coloca sobre a mesa os papéis do Dossiê, um por um, na ordem em que vieram.'), RK('Vinte operações. Faltou alguma folha?'),
      LU('Agora a avaliação. Responda ao que cada um perguntar.')], () => { zona(G, 'om20_reuniao'); MS().confere(G, 'OM20'); });
    if (S.flags.om20_reuniao && !S.flags.om20_avaliacao_ok) return () => DS.avaliacao(G);
    if (S.flags.om20_sim_ok && !S.flags.om20_decisao) return () => G.say([Nn('De volta ao Conselho. Ninguém fala por um tempo.'),
      VX('Combate e disciplina: aprovado. Ele não saiu do lugar quando devia ficar e saiu quando devia sair.'), DK('...Cumpre objetivo. Não larga aliado. Aprovado.'),
      RK('Percepção, aprovada. Mas registro uma ressalva: dez anos. O Coliseu não é a Ordem. Lá não há General para mandar recuar.'),
      LU('Adaptação: aprovado. A ressalva do General Koani fica escrita.'), RK('Fica escrita.'), LU('Três a favor. Um com ressalva. O Conselho decide: o Mercenário Zero vai ao Coliseu.'),
      Nn('O selo do Fundador desce sobre o papel. Fora da sala, um sino que ninguém puxou toca uma vez.')], () => zona(G, 'om20_decisao'));
    return null;
  };
  DS.avaliacao = function (G) {
    let i = 0, acertos = 0;
    const prox = () => {
      if (i >= PERGUNTAS.length) {
        if (acertos >= 2) G.say([LU(acertos === 3 ? 'Três de três.' : 'Duas de três. Basta.'), LU('Agora o Pátio de Treino. Proteja o estandarte. Os quatro vão olhar da varanda.')], () => zona(G, 'om20_avaliacao_ok'));
        else G.say([LU('Não. Volte quando tiver pensado.'), Nn('A avaliação pode ser refeita: fale de novo no Conselho.')], () => { G.S.flags.om20_tentou = true; });
        return;
      }
      const q = PERGUNTAS[i];
      DS.escolha(G, q.p.replace(/^[A-Z]{2}: /, ''), q.o.map((t, k) => ({ t, cb: () => { const certo = k === q.c; if (certo) acertos++; i++; G.say([q.quem(certo ? q.ok : q.erro)], prox); } })));
    };
    prox();
  };

  // ---------- menu de escolha ----------
  DS.escolha = function (G, titulo, opcoes) { G.menu = { type: 'om_escolha', titulo, opcoes, idx: 0 }; if (V.audio) V.audio.play('ui'); };
  function instalaMenu() {
    const U = V.ui, I = V.input; if (!U || !U.MENUS) return;
    U.MENUS.om_escolha = {
      update(G, m) {
        U.kit.nav(m, m.opcoes.length);
        if (I.pressed('pause') && m.cancela) { I.consume('pause'); G.menu = null; return; }
        if (I.pressed('interact') || I.pressed('jump')) { I.consume('interact'); I.consume('jump'); const o = m.opcoes[m.idx]; G.menu = null; if (o && o.cb) o.cb(); }
      },
      draw(ctx, G, m, k) {
        const W = V.W, H = V.H, w = Math.min(640, W - 80), h = 90 + m.opcoes.length * 36, x = (W - w) / 2, y = (H - h) / 2;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, x, y, w, h);
        ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(16, 'bold'); let yy = y + 32;
        for (const l of k.wrap(ctx, m.titulo, w - 40)) { ctx.fillText(l, x + 20, yy); yy += 20; }
        yy += 8;
        m.opcoes.forEach((o, i) => { const sel = i === m.idx; ctx.fillStyle = sel ? 'rgba(176,138,58,0.3)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 16, yy, w - 32, 28); k.linha(m, 'idx', i, x + 16, yy - 2, w - 32, 32); ctx.fillStyle = sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(o.t, x + 28, yy + 19); yy += 34; });
        if (k.toque()) { ctx.fillStyle = '#7a6a50'; ctx.font = k.font(11); ctx.fillText('Toque na opção e de novo para escolher' + (m.cancela ? ' · ☰ cancela' : ''), x + 20, y + h - 6); }
      },
    };
  }

  // ---------- Corrupção Vital: a força some perto dos demônios do Lord das Trevas ----------
  let avisoCV = 0;
  DS.corrupcao = function (dt, G) {
    const P = G.player; if (!P || P.dead || G.scene !== 'play') return;
    const px = P.x + P.w / 2; let perto = 0;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || !e.def || !e.def.corrompido) continue;
      if (V.fx && Math.random() < dt * 4) V.fx.emit('mote', e.cx() + (Math.random() - 0.5) * e.w, e.y + Math.random() * e.h, { c: '150,90,220' });
      if (Math.abs(e.cx() - px) < 130 && Math.abs((e.y + e.h) - (P.y + P.h)) < 120) perto++;
    }
    if (!perto) return;
    const S = G.S; S.hp = Math.max(1, S.hp - dt * 0.9 * perto); if (S.energia != null) S.energia = Math.max(0, S.energia - dt * 5 * perto);
    if ((S.playtime || 0) - avisoCV > 40) { avisoCV = S.playtime || 0; G.toast('Corrupção Vital: perto da criatura, a força se esvai.'); }
  };

  // ---------- salas: carruagem, quadro do Dossiê ----------
  DS.preparaSala = function (G) {
    for (const e of G.ents) {
      if (e.id === 'or_cocheiro' && !e._carruagem) { e._carruagem = true; e.interact = function (G2) { DS.carruagem(G2); }; e.prompt = () => 'Carruagem da Ordem'; }
      if (e.id === 'om_quadro_dossie' && !e._quadro) { e._quadro = true; const it = e.interact; e.interact = function (G2) { e.linhas = DS.quadro(G2.S); return it.call(this, G2); }; }
    }
  };
  DS.quadro = function (S) {
    const L = ['O DOSSIÊ DAS FENDAS — ' + DS.feitas(S) + ' de 20 operações concluídas.'];
    const OPS = V.DOSSIE.OPS, atos = ['', 'Ato I — Primeiros Rastros', 'Ato II — A Geografia das Fendas', 'Ato III — Os Ecos da Guerra do Milênio', 'Ato IV — A Ruptura Maior'];
    for (let a = 1; a <= 4; a++) {
      const linha = OPS.filter((o) => o.ato === a).map((o) => { const st = MS().estado(S, o.id); return (st === 'feita' ? '☑ ' : st === 'ativa' ? '▶ ' : '☐ ') + String(o.n).padStart(2, '0') + ' ' + (st === 'nova' && o.n > DS.feitas(S) + 1 ? '(lacrada)' : o.titulo) + ' · ' + o.rank; });
      L.push(atos[a] + ': ' + linha.join('   '));
    }
    L.push(S.flags.mandato_coliseu ? 'Mandato do Coliseu: EMITIDO.' : 'O Coliseu só abre com as vinte concluídas.');
    return L;
  };
  DS.carruagem = function (G) {
    const S = G.S, foi = (k) => (S.visitas && S.visitas[k]) || (S.visited && S.visited[k]), list = (V.CARRUAGEM || []).filter((c) => c.sala !== G.room.id && V.ROOMS[c.sala] && (foi(c.sala) || c.sala === 'or_colina') && ok(G, c.se));
    if (!S.flags.ordem_registro) { G.say([{ who: 'Cocheiro da Ordem', text: 'Sem registro na Ordem, sem carruagem. Fale com o Oficial de Operações.' }]); return; }
    if (!list.length) { G.say([{ who: 'Cocheiro da Ordem', text: 'Para onde? Você ainda não conhece lugar nenhum que a Ordem precise.' }]); return; }
    const op = list.map((c) => ({ t: c.nome, cb: () => { const sp = c.spawn || Object.keys(V.ROOMS[c.sala].spawns || {})[0]; G.say([{ text: 'A carruagem da Ordem corre pela estrada. Horas depois, as rodas param.' }], () => { if (V.acao) V.acao(G, { esperar: 3 }); G.changeRoom(c.sala, sp); }); } }));
    op.push({ t: 'Ficar aqui', cb: () => {} });
    DS.escolha(G, 'Carruagem da Ordem: para onde?', op);
  };
  // pontos de volta: a carruagem deixa um cocheiro nos destinos, para voltar ao Palácio
  function cocheirosDeVolta() {
    const R = V.ROOMS; for (const c of V.CARRUAGEM || []) { const r = R[c.sala]; if (!r || c.sala === 'or_colina' || r.entities.some((e) => e.id === 'or_cocheiro')) continue;
      const sp = r.spawns && Object.values(r.spawns)[0]; const tx = Math.max(4, Math.min((r.w || 40) - 5, ((sp && sp.tx) || 4) + 4));
      r.entities.push({ type: 'pessoa', id: 'or_cocheiro', npc: 'or_cocheiro', tx, ty: 10, face: 1, falas: 'or_cocheiro', se: { flag: 'ordem_registro' } }); }
  }

  // ---------- trava do Coliseu ----------
  function travaColiseu() {
    const ar = V.TALK && V.TALK.vl_arauto; if (!ar || ar._dossie) return;
    V.TALK.vl_arauto = function (G) {
      const f = G.S.flags, mcOk = ['MC3', 'MC4', 'MC5', 'MC6'].every((id) => !V.MISSOES[id] || MS().estado(G.S, id) === 'feita');
      if (!f.c15_fim && f.noite_ok && mcOk && !f.mandato_coliseu) {
        const falta = 20 - DS.feitas(G.S);
        G.say([{ who: 'Arauto', text: 'Representante Fozag. Sem o mandato da Ordem dos Sicários, Mercenário nenhum passa por estes portões.' },
          { who: 'Arauto', text: (falta === 1 ? 'Falta ' : 'Faltam ') + falta + ' operaç' + (falta === 1 ? 'ão' : 'ões') + ' do Dossiê das Fendas. Volte ao Palácio da Ordem.' }]);
        G.toast('Operações obrigatórias da Ordem: ' + DS.feitas(G.S) + ' de 20.'); return;
      }
      return ar.apply(this, arguments);
    };
    V.TALK.vl_arauto._dossie = true; V.TALK.vl_arauto.original = ar;
  }

  DS.instala = function () {
    const G = V.game; if (!G || DS._ok) return; DS._ok = true;
    // objetivos por condição (ex.: 'enfrentar ou evitar') contam assim que o mundo muda, sem esperar outro avanço
    { let acc = 0; const up = G.update; G.update = function (dt) { const r = up.apply(this, arguments); acc += dt || 0; if (acc > 0.5) { acc = 0; try { const S = G.S; if (S && S.missoes && V.missoes) for (const id of V.DOSSIE.ids) if (S.missoes[id] && S.missoes[id].estado === 'ativa') V.missoes.confere(G, id); } catch (e) { console.error(e); } } return r; }; }
    const acao = V.acao; V.acao = function (G2, a) { if (a && a.tira_item) { const it = G2.S.inv.find((q) => q.id === a.tira_item); if (it) G2.removeItem(it.uid); return; } return acao.apply(this, arguments); };
    instalaCond(); instalaMenu(); travaColiseu(); cocheirosDeVolta();
    if (E()) E().on('entrou', aoEntrar);
    if (E()) E().on('matou', (G2, d) => { const id = d.id || (d.e && d.e.id); if (/^om13_inf/.test(id || '')) { const n = (G2.S.flags.om13_inf_n || 0) + 1; G2.S.flags.om13_inf_n = n; } });
    const up = G.update;
    G.update = function (dt) { const r = up.apply(this, arguments); try { if (G.room && G.S) DS.corrupcao(dt, G); } catch (e) { console.error(e); } return r; };
  };
})((window.V = window.V || {}));
