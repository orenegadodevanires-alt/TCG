(function (V) {
  'use strict';
  // Tipos de entidade do mundo vivo e da expansão, todos por dados:
  //   pessoa   NPC com falas (V.FALAS), horário (V.HORARIOS), rotina (V.ROTINAS), loja
  //   ponto    algo para examinar (pista, documento, objetivo de missão)
  //   escuta   ficar perto, sem ser visto, e ouvir uma conversa até o fim
  //   roda     conversa ambiente: os moradores falam entre si, com rumores que levam a segredos reais
  //   vigia    guarda com campo de visão (furtividade)
  //   sombra   esconderijo: dentro dele, parado ou agachado, os vigias não veem
  //   obra     construção progressiva (estágios pelo relógio do jogo)
  //   balcao   balcão de loja (abre a loja se o estabelecimento estiver aberto)
  //   bau      baú do armazém (o mesmo armazém em todos os pontos)
  const T = V.TILE, K = V.KINDS, VD = () => V.vida, E = () => V.estado;
  const cx = (d) => (d.tx + 0.5) * T;
  if (V.NPCS && V.NPCS_EXTRA) Object.assign(V.NPCS, V.NPCS_EXTRA);      // personagens da expansão (data/expansao_*.js)
  const perto = (G, x, y, rx, ry) => { const P = G.player; return Math.abs(P.x + P.w / 2 - x) < rx && Math.abs(P.y + P.h - y) < (ry || 70); };

  // desenho de um NPC pelo nome em V.NPCS (sprite do autor, ator animado ou boneco)
  function desenhaNpc(ctx, e, cam) {
    const n = V.NPCS[e.npc] || V.NPCS.soldado; if (!n) return;
    if (n.filtro && !e._semFiltro) { ctx.save(); ctx.filter = n.filtro; e._semFiltro = true; desenhaNpc(ctx, e, cam); e._semFiltro = false; ctx.restore(); return; }   // tom próprio sobre o sprite (cache de filtros)
    const x = e.x - cam.x, y = e.y - cam.y, k = n.esc || 1;
    if (n.spr && e.moving && V.art.drawStatic(n.spr, ctx, x, y, e.face, 'patrol', e.t, 0, 0, 0, null, k)) return;
    if (n.actor && V.art.hasActor(n.actor)) { e.mem = e.mem || { ph: e.x % 7 }; if (V.art.drawActor(n.actor, ctx, x, y, e.face, { pose: e.moving ? 'walk' : 'idle', t: e.t, h: n.ah || n.h, mem: e.mem, speed: 90 })) return; }
    if (n.spr && V.art.drawStatic(n.spr, ctx, x, y, e.face, 'idle', e.t, 0, 0, 0, null, k)) return;
    V.art.drawPuppet(ctx, n, x, y, e.face, e.moving, e.t);
  }
  V.desenhaNpc = desenhaNpc;

  // ---------- pessoa ----------
  K.pessoa = {
    make(d, G) {
      const n = V.NPCS[d.npc] || {};
      return { id: d.id, npc: d.npc, nome: d.nome || n.name || 'Morador', falas: d.falas || d.id, horario: d.horario, rotina: d.rotina, loja: d.loja, abriga: !!d.abriga,
        x: cx(d), y: d.ty * T, face: d.face || -1, t: Math.random() * 5, altura: (n.h || 96) + 18, olha: d.olha !== false };
    },
    rect() { return { x: this.x - 36, y: this.y - 100, w: 72, h: 104 }; },
    prompt(G) { return this.saindo ? null : 'Falar com ' + this.nome; },
    interact(G) {
      if (this.saindo) { G.say([{ text: this.nome + ' está de saída e não para.' }]); return; }
      if (this.loja && this.horario && !VD().aberto(G, this.horario)) { G.say([{ who: this.nome, text: VD().textoFechado(G, this.horario) }]); return; }
      if (VD().conversa(G, this, this.falas)) return;
      if (this.loja && V.economia) { E().emite(G, 'falar', { id: this.id }); V.economia.abreLoja(G, this.loja); return; }
      G.say([{ who: this.nome, text: '...' }]);
    },
    update(dt, G) {
      this.t += dt;
      if (G.frozen()) return;
      if (this.alvo != null) {        // seguindo a rotina (ou indo embora)
        const dx = this.alvo - this.x, v = 55 * (this.pressa || 1) * dt;
        if (Math.abs(dx) <= v) { this.x = this.alvo; this.alvo = null; this.moving = false; if (this.somir) this.gone = true; }
        else { this.face = dx > 0 ? 1 : -1; this.x += Math.sign(dx) * v; this.moving = true; }
        return;
      }
      this.moving = false;
      if (this.olha && perto(G, this.x, this.y, 160)) { const P = G.player; this.face = P.x + P.w / 2 < this.x ? -1 : 1; }
    },
    draw(ctx, cam) { desenhaNpc(ctx, this, cam); },
  };

  // ---------- ponto de exame ----------
  K.ponto = {
    make(d) { return { id: d.id, label: d.label || 'Examinar', linhas: d.linhas || (d.texto ? [d.texto] : []), falas: d.falas, se: d.se, faz: d.faz, uma: d.uma,
      x: cx(d), y: d.ty * T, w: (d.w || 1) * T, t: Math.random() * 5, forma: d.forma, prop: d.prop, h: d.h }; },
    rect() { return { x: this.x - Math.max(26, this.w / 2), y: this.y - 80, w: Math.max(52, this.w), h: 82 }; },
    prompt(G) { if (this.se && !V.cond(G, this.se)) return null; if (this.uma && E().feito(G.S, 'ponto_' + this.id)) return null; return this.label; },
    interact(G) {
      const id = this.id; E().marca(G.S, 'visto_' + id);
      if (this.uma) E().marca(G.S, 'ponto_' + id);
      E().emite(G, 'examinar', { id });
      if (this.falas && VD().conversa(G, this, this.falas)) return;
      G.say(this.linhas.map((t) => (typeof t === 'string' ? { text: t } : t)), () => V.acao(G, this.faz, this));
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) {
      if (this.prop && V.art.hasProp && V.art.hasProp(this.prop)) { V.art.drawProp(ctx, this.prop, this.x - cam.x, this.y - cam.y, this.h || 60); }
      if (this.prompt(G) && !E().feito(G.S, 'visto_' + this.id)) {      // brilho discreto no que ainda não foi visto
        const a = 0.22 + Math.sin(this.t * 3) * 0.1; ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,220,150,' + a + ')'; ctx.beginPath(); ctx.arc(this.x - cam.x, this.y - cam.y - 34, 3, 0, 7); ctx.fill(); ctx.restore();
      }
    },
  };

  // ---------- esconderijo ----------
  K.sombra = {
    make(d) { return { x: d.tx * T, y: d.ty * T, w: (d.w || 2) * T, h: (d.h || 3) * T }; },
    update() {},
    draw(ctx, cam) {
      const g = ctx.createLinearGradient(this.x - cam.x, 0, this.x + this.w - cam.x, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,0.5)'); g.addColorStop(0.7, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(this.x - cam.x, this.y - cam.y, this.w, this.h);
    },
  };
  // Zero está escondido? (numa sombra, parado ou agachado)
  V.escondido = function (G) {
    const P = G.player, r = P.rect();
    return G.ents.some((e) => e.kind === 'sombra' && V.overlap(r, e.rect())) && (Math.abs(P.vx) < 30 || V.input.down('down'));
  };

  // ---------- vigia (guarda com campo de visão) ----------
  K.vigia = {
    make(d) {
      return { id: d.id, npc: d.npc || 'soldado', nome: d.nome || 'Guarda', x: cx(d), y: d.ty * T, x0: (d.de != null ? d.de : d.tx - 3) * T, x1: (d.ate != null ? d.ate : d.tx + 3) * T,
        face: d.face || 1, t: 0, pausa: 0, alcance: d.alcance || 250, pego: d.pego, falas: d.falas, rotina: d.rotina, altura: 118, alerta: 0, se: d.se };
    },
    rect() { return { x: this.x - 30, y: this.y - 100, w: 60, h: 104 }; },
    prompt(G) { return this.falas && this.ativo(G) ? 'Falar com ' + this.nome : null; },
    interact(G) { if (this.falas && this.ativo(G)) VD().conversa(G, this, this.falas); },
    ativo(G) { return !this.se || V.cond(G, this.se); },       // fora da condição: o guarda não está ali
    vê(G) {
      if (!this.ativo(G)) return false;
      const P = G.player, px = P.x + P.w / 2, dx = px - this.x;
      if (Math.sign(dx) !== this.face && Math.abs(dx) > 18) return false;
      if (Math.abs(dx) > this.alcance || Math.abs(P.y + P.h - this.y) > 80) return false;
      return !V.escondido(G);
    },
    update(dt, G) {
      this.t += dt; if (G.frozen() || !this.ativo(G)) { this.alerta = 0; return; }
      if (this.pausa > 0) { this.pausa -= dt; this.moving = false; }
      else {
        const alvo = this.face > 0 ? this.x1 : this.x0, dx = alvo - this.x;
        if (Math.abs(dx) < 3) { this.face = -this.face; this.pausa = 1.6; } else { this.x += Math.sign(dx) * 42 * dt; this.moving = true; }
      }
      const G2 = G; G2.detec = G2.detec || 0;
      if (this.vê(G)) { const P = G.player; G2.detec = Math.min(1, G2.detec + dt * (Math.abs(P.vx) > 150 ? 1.6 : 0.85)); this.alerta = 1; this.moving = false; this.pausa = Math.max(this.pausa, 0.2); }
      else this.alerta = Math.max(0, this.alerta - dt);
      if (G2.detec >= 1) { G2.detec = 0; E().emite(G, 'visto', { id: this.id }); VD().fala(G, this, 'Ei! Você aí!', 2); if (this.pego) V.acao(G, this.pego, this); }
    },
    draw(ctx, cam, G) {
      if (!this.ativo(G)) return;
      desenhaNpc(ctx, this, cam);
      const x = this.x - cam.x, y = this.y - cam.y;
      // cone de visão discreto (o jogador precisa ler o perigo)
      ctx.save(); ctx.globalAlpha = 0.07 + this.alerta * 0.1; ctx.fillStyle = this.alerta > 0.5 ? '#c04030' : '#e0c080';
      ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x + this.face * this.alcance, y - 110); ctx.lineTo(x + this.face * this.alcance, y - 10); ctx.closePath(); ctx.fill(); ctx.restore();
      if ((G.detec || 0) > 0.02 && this.alerta > 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 16, y - 124, 32, 5); ctx.fillStyle = '#e0b040'; ctx.fillRect(x - 16, y - 124, 32 * G.detec, 5); }
    },
  };

  // ---------- escuta: ficar perto e ouvir a conversa inteira ----------
  // d.linhas = [[quem (id de entidade na sala), texto], ...]; d.furtivo: ser visto recomeça
  K.escuta = {
    make(d) { return { id: d.id, x: d.tx * T, y: d.ty * T, w: (d.w || 3) * T, h: (d.h || 3) * T, linhas: d.linhas || [], se: d.se, furtivo: !!d.furtivo, faz: d.faz, rumor: d.rumor, i: 0, t: 0 }; },
    update(dt, G) {
      if (G.frozen() || E().feito(G.S, 'escuta_' + this.id)) return;
      if (this.se && !V.cond(G, this.se)) return;
      if (!V.overlap(G.player.rect(), this.rect())) { this.t = Math.max(0, this.t - dt * 0.5); return; }
      if (this.furtivo && G.ents.some((e) => e.kind === 'vigia' && e.alerta > 0.6)) { this.i = 0; this.t = 0; return; }   // visto: a conversa para
      this.t += dt;
      const [quem, texto] = this.linhas[this.i] || [];
      const fal = G.ents.find((e) => e.id === quem) || this;
      if (this.t > 0.2 && !this.falando) { VD().fala(G, fal.x != null ? fal : this, texto, 3.2); this.falando = true; }
      if (this.t > 3.4) { this.i++; this.t = 0; this.falando = false;
        if (this.i >= this.linhas.length) {
          E().marca(G.S, 'escuta_' + this.id); G.S.mundo.rumores[this.rumor || this.id] = E().agora(G.S);
          E().emite(G, 'escuta', { id: this.id }); V.acao(G, this.faz, this);
        }
      }
    },
    draw() {},
  };

  // ---------- roda de conversa ambiente (rumores) ----------
  // V.CONVERSAS[id] = [{ se, linhas: [[quem, texto]], rumor, faz, repete }] — a primeira válida ainda
  // não ouvida toca quando Zero chega perto; as cotidianas (repete) voltam depois de um tempo
  K.roda = {
    make(d) { return { id: d.id, conv: d.conv || d.id, x: cx(d), y: d.ty != null ? d.ty * T : null, raio: (d.raio || 4) * T, atual: null, i: 0, t: 0, espera: 0 }; },
    update(dt, G) {
      if (G.frozen()) return;
      // roda sem 'ty' nos dados (todas as de Valfendra): a altura é o chão sob ela. Antes ficava NaN e a
      // conversa nunca começava (achado da varredura de fluidez, 18/11)
      if (this.y == null || !isFinite(this.y)) {
        const tx = Math.floor(this.x / T); let ty = 10;
        for (let y = 2; y < G.room.h; y++) if (V.World.tileAt(G.room, tx, y) === 1) { ty = y; break; }
        this.y = ty * T;
      }
      this.espera = Math.max(0, this.espera - dt);
      const L = (V.CONVERSAS || {})[this.conv]; if (!L) return;
      if (!this.atual) {
        if (this.espera > 0 || !perto(G, this.x, this.y, this.raio, 90)) return;
        const S = G.S;
        this.atual = L.find((c) => V.cond(G, c.se) && !(c.rumor && S.mundo.rumores[c.rumor]) && !(c.uma && E().feito(S, 'conv_' + this.conv + '_' + L.indexOf(c))))
          || L.filter((c) => c.repete && V.cond(G, c.se))[Math.floor((E().agora(S) / 7) % Math.max(1, L.filter((c) => c.repete && V.cond(G, c.se)).length))];
        if (!this.atual) return;
        this.i = 0; this.t = 3.3;        // a primeira fala sai já
      }
      this.t += dt;
      if (this.t >= 3.3) {
        const ln = this.atual.linhas[this.i];
        if (!ln) {
          const c = this.atual, S = G.S;
          if (c.rumor) { S.mundo.rumores[c.rumor] = E().agora(S); E().emite(G, 'rumor', { id: c.rumor }); }
          if (c.uma) E().marca(S, 'conv_' + this.conv + '_' + L.indexOf(c));
          V.acao(G, c.faz, this); this.atual = null; this.espera = c.repete ? 25 : 6; return;
        }
        const fal = G.ents.find((e) => e.id === ln[0]) || this;
        VD().fala(G, fal, ln[1], 3.2); this.i++; this.t = 0;
      }
    },
    draw() {},
  };

  // ---------- obra progressiva ----------
  K.obra = {
    make(d) { return { id: d.id, obra: d.obra, x: cx(d), y: d.ty * T, w: (d.w || 6) * T, t: 0, label: d.label }; },
    rect() { return { x: this.x - this.w / 2, y: this.y - 160, w: this.w, h: 162 }; },
    prompt(G) { return 'Olhar a obra'; },
    interact(G) {
      const O = V.OBRAS[this.obra], i = VD().estagio(G, this.obra), g = O && O.estagios[Math.max(0, i)];
      E().emite(G, 'examinar', { id: 'obra_' + this.obra });
      const fala = g && (g.fala || g.nome);
      G.say([{ text: i < 0 ? (O.antes || 'Um terreno vazio, marcado com estacas.') : fala }]);
    },
    update(dt, G) {
      this.t += dt;
      const i = VD().estagio(G, this.obra), O = V.OBRAS[this.obra], g = O && O.estagios[i];
      this.est = i;
      if (g && g.trabalhadores && !G.frozen() && Math.floor(this.t * 1.3) !== this._b) { this._b = Math.floor(this.t * 1.3);
        if (Math.random() < 0.5 && perto(G, this.x, this.y, 520, 200)) { V.fx.emit && V.fx.emit('dust', this.x + (Math.random() - 0.5) * this.w * 0.6, this.y - 4, { n: 2, spread: 10 }); if (V.audio && Math.random() < 0.35) V.audio.play('land'); }
      }
    },
    draw(ctx, cam, G) { if (V.art.drawObra) V.art.drawObra(ctx, this, cam, G); },
  };

  // ---------- balcão de loja ----------
  K.balcao = {
    make(d) { return { id: d.id, loja: d.loja, horario: d.horario, x: cx(d), y: d.ty * T, label: d.label, peca: d.peca, h: d.h }; },
    rect() { return { x: this.x - 40, y: this.y - 70, w: 80, h: 72 }; },
    prompt(G) { return this.label || 'Balcão'; },
    interact(G) {
      if (this.horario && !VD().aberto(G, this.horario)) { G.say([{ text: VD().textoFechado(G, this.horario) }]); return; }
      const dono = G.ents.find((e) => e.kind === 'pessoa' && e.loja === this.loja && !e.saindo);
      if (!dono && this.horario) { G.say([{ text: 'Ninguém atrás do balcão agora.' }]); return; }
      if (V.economia) V.economia.abreLoja(G, this.loja);
    },
    update() {},
    draw(ctx, cam) { if (this.peca && V.art.desenhaPeca) V.art.desenhaPeca(ctx, this.peca, this.x - cam.x, this.y - cam.y, this.h); },
  };

  // ---------- prédio com entrada (fachada do autor + porta com condição, horário ou obra) ----------
  // d.fachada: id em V.CONSTRUCOES (sem isso, a fachada de casa do jogo); d.se: condição para entrar;
  // d.horario: estabelecimento (fechado = porta trancada com o texto da hora de volta); d.obra: só abre pronta
  // Porta solta não faz sentido: entre duas áreas abertas a passagem é um PORTAL; numa área aberta, uma porta de
  // móvel (mobilia_porta_*) ou o fragmento de sacada (ruina_fragmento_03) para dentro de um lugar vira a entrada
  // de pedra de um prédio; para baixo da terra (esgoto, catacumba, ninho, mina...), um arco com grade.
  // (pedido do autor, 18/11: "porta flutuando no meio do mapa sem construção")
  const PORTAIS = ['n_arco_pedra', 'fachada_portal_05'];
  const ENTRADAS = ['fachada_portal_03', 'n_portal_gotico', 'fachada_portal_04', 'n_portal_gotico_grade'];
  const SOLTA = /^(mobilia_porta|ruina_fragmento_03$)/, SUBTERRA = /esgoto|catacumb|porao|ninho|mina|caverna|cripta|galeria|nucleo|fornalha|duto|acampamento/;
  const aberta = (R) => !!R && R.theme !== 'interior';
  const hashId = (s) => { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const fachadaLogica = function (d, sala) {
    const R0 = sala, R1 = d.to && V.ROOMS[d.to];
    if (!R0 || !R1 || d.forma) return null;
    const solta = !d.fachada || SOLTA.test(d.fachada), h = hashId(d.id);
    if (aberta(R0) && aberta(R1) && solta) return [PORTAIS[h % PORTAIS.length], 250];
    if (!solta) return null;
    if (SUBTERRA.test(d.to)) return ['fachada_portal_02', 200];
    if (aberta(R0) && d.fachada) return [/catedral/.test(d.to) ? 'n_portal_catedral_negra' : ENTRADAS[h % ENTRADAS.length], 300];
    if (!aberta(R0) && d.fachada === 'ruina_fragmento_03') return ['fachada_portal_02', 200];
    return null;
  };
  V.fachadaLogica = fachadaLogica;
  K.predio = {
    make(d) { const f = V.game && V.game.room ? fachadaLogica(d, V.game.room) : null; if (f) d = Object.assign({}, d, { fachada: f[0], alt: f[1] });
      return { id: d.id, to: d.to, spawn: d.spawn, label: d.label, se: d.se, horario: d.horario, obra: d.obra, fachada: d.fachada, alt: d.alt || 300,
      texto: d.texto, w: (d.w || 5) * T, x: cx(d), y: d.ty * T, t: 0, style: d.style || 0, saida: d.saida, forma: d.forma }; },
    rect() { return { x: this.x - 34, y: this.y - 100, w: 68, h: 104 }; },
    prompt(G) { return (this.to ? 'Entrar: ' : '') + (this.label || 'Porta'); },
    interact(G) {
      E().emite(G, 'examinar', { id: this.id });
      if (this.obra && !VD().concluida(G, this.obra)) { G.say([{ text: (V.OBRAS[this.obra] && V.OBRAS[this.obra].fechadoTexto) || 'Ainda em obra. A porta é só um vão com tábuas.' }]); return; }
      if (this.horario && !VD().aberto(G, this.horario)) { G.say([{ text: VD().textoFechado(G, this.horario) }]); return; }
      if (this.se && !V.cond(G, this.se)) { G.say([{ text: this.texto || 'Fechado.' }]); return; }
      if (this.to) { if (V.audio) V.audio.play('door'); G.changeRoom(this.to, this.spawn); }
      else if (this.texto) G.say([{ text: this.texto }]);
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) {
      const C = V.CONSTRUCOES && this.fachada && V.CONSTRUCOES[this.fachada];
      if (C && V.art.desenhaConstrucao && V.art.desenhaConstrucao(ctx, this.fachada, this.x - cam.x, this.y - cam.y, this.alt)) return;
      if (K.casa && K.casa.draw) K.casa.draw.call(this, ctx, cam, G);
    },
  };

  // ---------- boneco de treino: conta golpes (missões de treino e Mimetismo) ----------
  // d.peca: peça de mobília (manequim/alvo); cada golpe emite 'tocar' { id, golpe: 'soco'|'chute'|'arma' }
  K.boneco = {
    make(d) { const pc = d.peca || 'mobilia_manequim_01'; return { id: d.id, peca: pc, x: cx(d), y: d.ty * T, h: V.construcoes && V.construcoes.alturaMovel ? V.construcoes.alturaMovel(pc, d.h || 110) : d.h || 110, t: 0, tremor: 0 }; },
    rect() { return { x: this.x - 22, y: this.y - this.h, w: 44, h: this.h }; },
    hit(G, hb) {
      const a = (hb && hb.def && hb.def.anim) || '', golpe = hb && hb.def && hb.def.weapon ? 'arma' : /kick/.test(a) || (hb && hb.atk && hb.atk.kind === 'kick') ? 'chute' : 'soco';
      this.tremor = 0.35; if (V.audio) V.audio.play('hit'); if (V.fx && V.fx.emit) V.fx.emit('dust', this.x, this.y - this.h * 0.5, { n: 4, spread: 10 });
      E().emite(G, 'tocar', { id: this.id, golpe });
      if (this.onHit) this.onHit(G, golpe);
    },
    update(dt) { this.t += dt; this.tremor = Math.max(0, this.tremor - dt); },
    draw(ctx, cam) {
      const x = this.x - cam.x + Math.sin(this.t * 60) * this.tremor * 6, y = this.y - cam.y;
      if (V.art.desenhaPeca && V.art.desenhaPeca(ctx, this.peca, x, y, this.h)) return;
      ctx.fillStyle = '#5a4630'; ctx.fillRect(x - 4, y - this.h, 8, this.h); ctx.fillStyle = '#8a7048'; ctx.fillRect(x - 16, y - this.h, 32, this.h * 0.45);
    },
  };

  // ---------- baú do armazém ----------
  K.bau = {
    make(d) { return { id: d.id, se: d.se, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 30, y: this.y - 50, w: 60, h: 52 }; },
    prompt(G) { return this.se && !V.cond(G, this.se) ? null : 'Armazém'; },
    interact(G) { if (V.economia) V.economia.abreArmazem(G); },
    update() {},
    draw(ctx, cam) { if (V.art.hasProp && V.art.hasProp('bau')) V.art.drawProp(ctx, 'bau', this.x - cam.x, this.y - cam.y, 40); else { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(this.x - cam.x - 20, this.y - cam.y - 26, 40, 26); ctx.fillStyle = '#6a5030'; ctx.fillRect(this.x - cam.x - 20, this.y - cam.y - 26, 40, 5); } },
  };
})((window.V = window.V || {}));
