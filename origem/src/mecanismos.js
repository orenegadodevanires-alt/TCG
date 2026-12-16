(function (V) {
  'use strict';
  // Mecanismos, puzzles e atmosfera por ambiente (Equipe 4, prompts 4, 5 e 8 — 11/11/2026).
  //
  // Peças: assets/mecanismos (tools/slice_mecanismos.py, catálogo V.MEC_PECAS em assets/mecanismos/atlas.js,
  // que este módulo carrega sozinho se o index.html ainda não o trouxer). Carga sob demanda, por sala.
  //
  // O que já existia ganha a peça nova e movimento, sem mudar a regra:
  //   door        a porta vira grade levadiça de ferro (ou de bronze, nos lugares nobres) que SOBE ao abrir,
  //               com a engrenagem do guincho girando enquanto se move e poeira no fim do curso
  //   mecanismo   engrenagens de bronze de verdade girando em sincronia (uma maior, outra menor, ao contrário);
  //               parado e com o encaixe vazio enquanto falta a peça; trepida no instante em que pega
  //   sign/alavanca  a alavanca de ferro do autor, que desce quando puxada e volta com a mola
  //   alçapão     a tampa de madeira que abre em três quadros
  // Tipos novos (dados em data/mecanismos.js):
  //   engrenagens, maquina, alavanca2, portao2, guincho, elevador, estatua, gema, bau2, castical, estandarte, peca
  // Estado: só em G.S.flags (chaves mz_*): o save antigo continua valendo (sem flag = estado inicial).
  const T = V.TILE, MZ = (V.mecanismos = V.mecanismos || {});
  const imgs = {};
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  const E = () => V.estado;
  const flag = (G, k) => G.S.flags[k];

  // ---------- catálogo e carga ----------
  function catalogo() { return V.MEC_PECAS || null; }
  MZ.carregaCatalogo = function () {
    if (catalogo() || MZ._pedindo || typeof document === 'undefined') return;
    MZ._pedindo = true;
    const s = document.createElement('script'); s.src = 'assets/mecanismos/atlas.js?v=202612161200'; s.onload = () => { MZ._pedindo = false; if (V.game && V.game.room) MZ.preparaSala(V.game.room); };
    document.head.appendChild(s);
  };
  MZ.pede = function (id) {
    const C = catalogo(); if (!C || !C[id]) return null;
    let i = imgs[id]; if (!i) { i = imgs[id] = new Image(); i.decoding = 'async'; i.src = 'assets/mecanismos/' + C[id].file; }
    return i;
  };
  MZ.pronta = (id) => ok(imgs[id]) || ok(MZ.pede(id));
  // peças que cada tipo usa (para pedir antes de desenhar)
  const USA = {
    door: ['grade_ferro_folha', 'grade_bronze_folha', 'eng_ferro_a', 'eng_bronze_a', 'corrente_reta'],
    mecanismo: ['eng_bronze_a', 'eng_bronze_b', 'eng_planeta_a', 'eng_ferro_b', 'painel_engrenagens'],
    sign: ['alav_grande_0', 'alav_grande_1', 'alav_grande_2'],
    casa: ['alcapao_0', 'alcapao_1', 'alcapao_2'], predio: ['alcapao_0', 'alcapao_1', 'alcapao_2'],
    alavanca2: ['alav_ferro_0', 'alav_ferro_1', 'alav_ferro_2', 'alav_grande_0', 'alav_grande_1', 'alav_grande_2'],
    portao2: ['grade_bronze_arco', 'grade_bronze_folha', 'grade_ferro_folha', 'grade_ferro_verga', 'eng_ferro_a', 'guincho_a'],
    guincho: ['guincho_a', 'guincho_b', 'eng_ferro_a'], elevador: ['corrente_reta', 'polia_a', 'eng_ferro_b'],
    estatua: ['estatua_dama', 'estatua_cavaleiro', 'estatua_rei', 'gema_rubi', 'gema_safira', 'gema_esmeralda'],
    gema: ['gema_rubi', 'gema_safira', 'gema_esmeralda', 'pedestal_ferro'], bau2: ['bau_nobre', 'baus'],
    castical: ['castical_duplo', 'castical_simples', 'castical_tres'], estandarte: ['estandarte_leao', 'estandarte_caveira', 'estandarte_torre'],
  };
  MZ.preparaSala = function (room) {
    if (!room) return 0;
    if (!catalogo()) { MZ.carregaCatalogo(); return 0; }
    let n = 0;
    for (const d of room.entities || []) {
      for (const id of USA[d.type] || []) if (!imgs[id]) { MZ.pede(id); n++; }
      for (const k of ['peca', 'img', 'pecaLigada']) if (d[k] && catalogo()[d[k]] && !imgs[d[k]]) { MZ.pede(d[k]); n++; }
      for (const id of d.pecas || []) if (!imgs[id]) { MZ.pede(id); n++; }
    }
    return n;
  };
  MZ.espera = function (room, ms) {
    MZ.preparaSala(room);
    const L = Object.values(imgs).filter((i) => !ok(i));
    return Promise.race([Promise.all(L.map((i) => new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); }))), new Promise((r) => setTimeout(r, ms || 3000))]);
  };

  // ---------- desenho ----------
  // peça com a base em (x, y) e altura h (largura pela proporção); o: { face, alpha, ax (âncora x 0..1), dy, clip }
  function peca(ctx, id, x, y, h, o) {
    const i = MZ.pede(id); if (!ok(i)) return 0;
    o = o || {};
    const w = h * i.naturalWidth / i.naturalHeight, ax = o.ax == null ? 0.5 : o.ax;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y + (o.dy || 0)));
    if (o.face < 0) ctx.scale(-1, 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.drawImage(i, -w * ax, -h, w, h);
    ctx.restore();
    return w;
  }
  // peça centrada em (cx, cy), girada (engrenagens, volantes, ponteiros)
  function gira(ctx, id, cx, cy, d, ang) {
    const i = MZ.pede(id); if (!ok(i)) return false;
    const k = d / Math.max(i.naturalWidth, i.naturalHeight);
    ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); ctx.rotate(ang || 0);
    ctx.drawImage(i, -i.naturalWidth * k / 2, -i.naturalHeight * k / 2, i.naturalWidth * k, i.naturalHeight * k);
    ctx.restore(); return true;
  }
  MZ.peca = peca; MZ.gira = gira;
  function contato(ctx, cx, y, w, a) {
    const r = Math.max(10, w / 2);
    ctx.save(); ctx.translate(cx, y); ctx.scale(1, 0.2);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  function brilho(ctx, x, y, r, cor, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(' + cor + ',' + a + ')'); g.addColorStop(1, 'rgba(' + cor + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  const poeira = (x, y, n) => { if (V.fx && V.fx.emit) V.fx.emit('dust', x, y, { n: n || 6, spread: 26 }); };
  const som = (s) => { if (V.audio && V.audio.play) V.audio.play(s); };
  const visivel = (e, cam, m) => e.x > cam.x - (m || 300) && e.x < cam.x + V.W + (m || 300);

  // ---------- perfil do lugar: nobre, militar, popular, laboratório, caverna, ruína, deserto, cidade ----------
  const NOBRES = /^(fort_ala|fort_galeria|fort_biblioteca|vf_hall|vf_residencia|vf_gabinete|vf_corredor|vf_ordem|vf_catedral)$/;
  const MILITARES = /^(posto|quartel|posto_leste|fort_a|fort_b|fort_c|fort_d|fort_caserna|fort_forja|fort_torre|desf_b|desf_d|desf_treino|c2_torre|c1_enfermaria|prov_d|est_guarita|tp_acampamento)$/;
  MZ.perfil = function (room) {
    if (!room) return 'deserto';
    if (room.perfil) return room.perfil;
    const id = room.id, ts = (V.World && V.World.tilesetOf(room)) || (V.cenario && V.cenario.querido ? V.cenario.querido(room) : '') || '';
    if (NOBRES.test(id) || /nobre|mansao|catedral|biblioteca|sede_ordem/.test(ts)) return 'nobre';
    if (MILITARES.test(id) || /fortaleza|coliseu/.test(ts)) return 'militar';
    if (/lab|subsolo|laboratorio/.test(ts)) return 'lab';
    if (/caverna|esgoto/.test(ts)) return 'caverna';
    if (/ruinas|masmorra/.test(ts)) return 'ruina';
    if (/cidade|taverna|loja|residencia|casa_cura|armazem|estalagem|ferraria|fazenda|estrada/.test(ts) || room.theme === 'verde') return room.theme === 'interior' ? 'popular' : 'cidade';
    if (room.theme === 'interior') return 'popular';
    return 'deserto';
  };
  // luz e ar de cada perfil (só ajusta o que a sala não definiu à mão)
  //   tom: véu de cor por cima de tudo (multiply leve), névoa, densidade das luzes da parede, cor da luz
  const ATMOS = {
    nobre:   { tom: 'rgba(255,214,160,0.07)', nevoa: { d: 0.06, c: '150,120,90' }, luz: 'castical', cor: '255,190,110', dark: -0.08 },
    militar: { tom: 'rgba(120,130,150,0.06)', nevoa: { d: 0.1, c: '110,110,120' }, luz: 'tocha', cor: '255,160,70', estandarte: true },
    popular: { tom: 'rgba(200,140,80,0.07)', nevoa: { d: 0.12, c: '120,100,80' }, luz: 'tocha', cor: '255,150,60', menos: true, dark: 0.05 },
    lab:     { tom: 'rgba(80,160,140,0.06)', nevoa: { d: 0.12, c: '110,140,130' } },
    caverna: { tom: 'rgba(60,40,30,0.08)', nevoa: { d: 0.18, c: '90,80,70' } },
    ruina:   { tom: 'rgba(120,90,60,0.06)', nevoa: { d: 0.16, c: '130,110,90' } },
    cidade:  { tom: 'rgba(255,200,140,0.04)' }, deserto: null,
  };
  MZ.ATMOS = ATMOS;
  function ajustaSala(room) {
    if (!room || room._mzAtmos) return;
    room._mzAtmos = true;
    const p = MZ.perfil(room), A = ATMOS[p]; room._perfil = p;
    if (!A) return;
    if (room.theme === 'interior' && A.nevoa && room.fog && room.fog.d <= 0.1 && !room.torchMode) room.fog = Object.assign({}, A.nevoa);
    if (A.dark && room.theme === 'interior' && !room.darkFlag && !room.torchMode) room.dark = Math.max(0.12, Math.min(0.7, (room.dark || 0) + A.dark));
  }
  MZ.ajustaSala = ajustaSala;

  // ======================================================================
  // 1. Atualização visual dos mecanismos que já existiam
  // ======================================================================
  function instalaKinds() {
    const K = V.KINDS; if (!K || K._mz) return; K._mz = true;

    // ---- porta → grade levadiça que sobe ----
    if (K.door) {
      const upd = K.door.update, drw = K.door.draw;
      K.door.update = function (dt, G) {
        const antes = this.open; upd.call(this, dt, G);
        this.mov = Math.abs(this.open - antes) > 1e-4 ? 1 : Math.max(0, (this.mov || 0) - dt * 3);
        this.ang = (this.ang || 0) + (this.open - antes) * 14;
        if (antes < 0.98 && this.open >= 0.98 && G.time > 0.5) { poeira(this.x + this.w / 2, this.y - 4, 5); if (G.shake) G.shake(0.15); }
        if (antes > 0.02 && this.open <= 0.02) { poeira(this.x + this.w / 2, this.y + this.h, 8); if (G.shake) G.shake(0.25); }
      };
      K.door.draw = function (ctx, cam, G) {
        const nobre = G && G.room && MZ.perfil(G.room) === 'nobre';
        const folha = nobre ? 'grade_bronze_folha' : 'grade_ferro_folha';
        if (!MZ.pronta(folha)) return drw.call(this, ctx, cam, G);
        const x = this.x - cam.x, y = this.y - cam.y, w = this.w, h = this.h;
        const i = MZ.pede(folha), dw = Math.max(w + 30, Math.round(h * 0.62)), cx = x + w / 2, sobe = this.open * (h - 10);
        // a grade corre dentro do vão: o que sobe some na verga
        ctx.save(); ctx.beginPath(); ctx.rect(Math.round(cx - dw / 2 - 2), Math.round(y - 2), dw + 4, h + 4); ctx.clip();
        const tremor = this.mov > 0.2 ? Math.sin(G.time * 70) * 0.8 : 0;
        ctx.drawImage(i, Math.round(cx - dw / 2 + tremor), Math.round(y - sobe), dw, h + 6);
        ctx.restore();
        // correntes subindo até a verga e a engrenagem do guincho no canto
        ctx.strokeStyle = 'rgba(30,28,26,0.9)'; ctx.lineWidth = 2;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * dw * 0.32, y - 26); ctx.lineTo(cx + s * dw * 0.32, y - sobe + 4); ctx.stroke(); }
        gira(ctx, nobre ? 'eng_bronze_a' : 'eng_ferro_a', cx + dw / 2 + 4, y - 18, 30, this.ang || 0);
        if (!this.isOpen(G) && this.open < 0.02) brilho(ctx, cx, y + h * 0.55, 12, '200,60,40', 0.08 + 0.04 * Math.sin(G.time * 2));
      };
    }

    // ---- mecanismo: engrenagens de bronze ----
    if (K.mecanismo) {
      const upd = K.mecanismo.update, drw = K.mecanismo.draw, it = K.mecanismo.interact;
      K.mecanismo.interact = function (G) { const antes = this.isDone(G); it.call(this, G); if (!antes && this.isDone(G)) { this.pegou = 1.2; som('stake'); } else if (!this.isDone(G)) this.tranco = 0.4; };
      K.mecanismo.update = function (dt, G) {
        upd.call(this, dt, G);
        this.pegou = Math.max(0, (this.pegou || 0) - dt); this.tranco = Math.max(0, (this.tranco || 0) - dt);
        // gira suave: acelera ao pegar, desacelera parado
        const alvo = this.isDone(G) ? 1.6 : 0; this.vel = (this.vel || 0) + (alvo - (this.vel || 0)) * Math.min(1, dt * 1.5);
        this.ang = (this.ang || 0) + this.vel * dt;
      };
      K.mecanismo.draw = function (ctx, cam, G) {
        if (!MZ.pronta('eng_bronze_a') || !MZ.pronta('eng_bronze_b')) return drw.call(this, ctx, cam, G);
        const done = this.isDone(G), x = this.x - cam.x, y = this.y - cam.y;
        const vib = this.pegou > 0 ? Math.sin(G.time * 80) * 1.5 * this.pegou : this.tranco > 0 ? Math.sin(G.time * 60) * 2 * this.tranco : 0;
        if (!(V.cenario && V.cenario.bloco(ctx, this.x - 40, this.y - 104, 80, 104, cam))) { ctx.fillStyle = '#2f2a24'; ctx.fillRect(x - 40, y - 104, 80, 104); }
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(Math.round(x - 30), Math.round(y - 94), 60, 84);
        // trem de engrenagens: a de 46 px gira devagar, a de 30 px ao contrário e mais depressa (dentes casando)
        const a = this.ang || 0;
        gira(ctx, 'eng_bronze_a', x - 8 + vib, y - 66, 46, a);
        gira(ctx, 'eng_bronze_b', x + 15 + vib, y - 38, 30, -a * 46 / 30 + 0.2);
        if (done) gira(ctx, 'eng_planeta_a', x - 10 + vib, y - 24, 26, a * 46 / 26);
        else { ctx.strokeStyle = 'rgba(200,160,90,0.55)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x - 10, y - 24, 12, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          brilho(ctx, x - 10, y - 24, 16, '255,200,120', 0.12 + 0.08 * Math.sin(G.time * 3)); }
        if (this.pegou > 0) brilho(ctx, x, y - 50, 50, '255,190,90', 0.25 * this.pegou);
      };
    }

    // ---- alavanca de placa (alavanca_A/B/C): desce ao puxar e volta ----
    if (K.sign) {
      const it = K.sign.interact;
      K.sign.interact = function (G) { if (this.forma === 'alavanca') { this.puxT = 0.9; som('stake'); } it.call(this, G); };
      const upd = K.sign.update;
      K.sign.update = function (dt, G) { upd.call(this, dt, G); if (this.puxT > 0) this.puxT = Math.max(0, this.puxT - dt); };
    }
    // ---- alçapão (forma de 'casa' e 'predio'): a tampa abre em três quadros ----
    // (o desenho é trocado no V.cenario.passagem — ver instalaArte)

    // ---- grade com item atrás: a grade de mármore do autor ----
    if (K.grade) {
      const drw = K.grade.draw;
      K.grade.draw = function (ctx, cam, G) {
        if (!MZ.pronta('grade_marmore_a')) return drw.call(this, ctx, cam, G);
        const x = this.x - cam.x, y = this.y - cam.y;
        ctx.fillStyle = '#0c0907'; ctx.fillRect(x - 34, y - 104, 68, 104);
        brilho(ctx, x, y - 36, 34, '255,190,90', 0.45 + Math.sin(this.t * 2) * 0.12);
        ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 9, y - 36); ctx.lineTo(x, y - 20); ctx.lineTo(x - 9, y - 36); ctx.closePath(); ctx.fill();
        peca(ctx, 'grade_marmore_a', x, y + 2, 132);
      };
    }

    // ---- casa da aldeia (fachada de painéis do deserto): a porta pintada tinha ~82 px, menor que um adulto
    // (Equipe 3: adultos 120–138 px). A fachada inteira cresce a partir da base da porta até a porta ter 142 px;
    // o ponto de interação e o desenho continuam os mesmos.
    if (K.casa) {
      const drw = K.casa.draw, ESC = 142 / 82;
      K.casa.draw = function (ctx, cam, G) {
        if (this.forma) return drw.call(this, ctx, cam, G);
        const sx = this.x - cam.x, sy = this.y - cam.y;
        ctx.save(); ctx.translate(sx, sy); ctx.scale(ESC, ESC); ctx.translate(-sx, -sy);
        drw.call(this, ctx, cam, G);
        ctx.restore();
      };
    }

    // ---- boneco de treino e movel: escala com Zero (ver src/construcoes.js) ----

    // ======================================================================
    // 2. Tipos novos
    // ======================================================================
    const cx = (d) => (d.tx + 0.5) * T;
    const perto = (G, e, r) => { const P = G.player; return Math.abs(P.x + P.w / 2 - e.x) < (r || 60) && Math.abs(P.y + P.h - e.y) < 90; };

    // peça decorativa do pacote de mecanismos (estática, com oscilação opcional)
    K.peca = {
      make(d) { return { id: d.id, peca: d.peca, x: cx(d) + (d.dx || 0), y: d.ty * T - (d.sobe || 0) * T, h: d.h || 60, face: d.face || 1, balanca: d.balanca, t: Math.random() * 5 }; },
      update(dt) { this.t += dt; },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const ang = this.balanca ? Math.sin(this.t * 1.3) * this.balanca : 0, x = this.x - cam.x, y = this.y - cam.y;
        if (ang) { ctx.save(); ctx.translate(x, y - this.h); ctx.rotate(ang); peca(ctx, this.peca, 0, this.h, this.h, { face: this.face }); ctx.restore(); }
        else peca(ctx, this.peca, x, y, this.h, { face: this.face });
      },
    };

    // estandarte (militar): pano que balança devagar
    K.estandarte = {
      make(d) { return { id: d.id, peca: d.peca || 'estandarte_torre', x: cx(d), y: d.ty * T - (d.sobe || 0) * T, h: d.h || 110, t: Math.random() * 6 }; },
      update(dt) { this.t += dt; },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, i = MZ.pede(this.peca); if (!ok(i)) return;
        const w = this.h * i.naturalWidth / i.naturalHeight, n = 6, ph = this.h / n;
        for (let k = 0; k < n; k++) {      // tiras horizontais deslocadas: o pano ondula, a haste fica parada
          const off = k < 1 ? 0 : Math.sin(this.t * 1.6 + k * 0.7) * k * 0.55;
          ctx.drawImage(i, 0, k * i.naturalHeight / n, i.naturalWidth, i.naturalHeight / n + 1, Math.round(x - w / 2 + off), Math.round(y - this.h + k * ph), w, ph + 1);
        }
      },
    };

    // castiçal de parede (nobre): velas que tremulam e iluminam (src/fx.js gatherLights)
    K.castical = {
      make(d) { return { id: d.id, peca: d.peca || 'castical_duplo', x: cx(d), y: d.ty * T - (d.sobe == null ? 2.2 : d.sobe) * T, h: d.h || 46, t: Math.random() * 9, face: d.face || 1 }; },
      update(dt) { this.t += dt; },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y;
        peca(ctx, this.peca, x, y, this.h, { face: this.face });
        const f = 0.75 + Math.sin(this.t * 9) * 0.12 + Math.sin(this.t * 23) * 0.06;
        brilho(ctx, x, y - this.h * 0.86, 26, '255,200,120', 0.35 * f);
      },
    };

    // engrenagens decorativas que giram (casas de máquinas): lista de [peça, dx, dy, diâmetro, sentido]
    // d.se: só giram com a condição (máquina ligada); senão param devagar
    K.engrenagens = {
      make(d) { return { id: d.id, se: d.se, x: cx(d), y: d.ty * T - (d.sobe || 0) * T, L: d.lista || [['eng_ferro_a', 0, -60, 60, 1], ['eng_bronze_b', 38, -38, 34, -1]], vel: 0, ang: 0, rpm: d.rpm || 0.8 }; },
      update(dt, G) {
        const liga = !this.se || V.cond(G, this.se);
        this.vel += ((liga ? this.rpm : 0) - this.vel) * Math.min(1, dt * 1.2); this.ang += this.vel * dt;
      },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, ref = this.L[0][3];
        const vib = this.vel > 0.3 ? Math.sin(this.ang * 40) * 0.6 : 0;
        for (const [id, dx, dy, d, s] of this.L) gira(ctx, id, x + dx + vib, y + dy, d, this.ang * s * ref / d);
      },
    };

    // máquina com estados (desligada / em funcionamento): trepida, solta vapor, ponteiro e luz
    K.maquina = {
      make(d) { return { id: d.id, peca: d.peca, se: d.se, x: cx(d), y: d.ty * T, h: d.h || 120, t: Math.random() * 4, k: 0, vapor: d.vapor != null ? d.vapor : 0.5, luz: d.luz || '120,220,190',
        label: d.label, linhas: d.linhas, face: d.face || 1, faisca: d.faisca }; },
      ligada(G) { return !this.se || V.cond(G, this.se); },
      rect() { return { x: this.x - 50, y: this.y - this.h, w: 100, h: this.h }; },
      prompt() { return this.label || null; },
      interact(G) { if (this.linhas) G.say(this.linhas.map((t) => ({ text: t }))); },
      update(dt, G) {
        this.t += dt; this.k += ((this.ligada(G) ? 1 : 0) - this.k) * Math.min(1, dt * 0.8);
        if (this.k > 0.5 && this.vapor && Math.random() < dt * 2.5 * this.vapor && perto(G, this, 600)) poeira(this.x + (Math.random() - 0.5) * 40, this.y - this.h * 0.95, 1);
      },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, tr = this.k > 0.05 ? Math.sin(this.t * 55) * 0.9 * this.k : 0;
        contato(ctx, x, y - 2, 140, 0.55);
        const w = peca(ctx, this.peca, x + tr, y, this.h, { face: this.face });
        if (this.k > 0.05) {
          const pulso = 0.5 + 0.5 * Math.sin(this.t * 4);
          brilho(ctx, x, y - this.h * 0.55, Math.max(40, w * 0.5), this.luz, 0.12 * this.k * (0.7 + 0.3 * pulso));
          if (this.faisca && Math.sin(this.t * 7.3) > 0.97) brilho(ctx, x + (Math.random() - 0.5) * w * 0.4, y - this.h * 0.85, 18, '200,230,255', 0.9);
        }
      },
    };

    // alavanca (nova): puxa e fica (ou volta, com mola); dispara o puzzle da sala
    //   d.flag: marca quando puxada; d.grupo/d.ordem: sequência; d.faz: ação; d.mola: volta sozinha
    K.alavanca2 = {
      make(d, G) { return { id: d.id, x: cx(d), y: d.ty * T, t: 0, p: G && G.S.flags[d.flag] ? 1 : 0, flag: d.flag, grupo: d.grupo, ordem: d.ordem, mola: !!d.mola, faz: d.faz, label: d.label || 'Puxar a alavanca',
        texto: d.texto, se: d.se, feita: d.feita, estilo: d.estilo || 'ferro', h: d.h || 64, icone: d.icone }; },
      rect() { return { x: this.x - 28, y: this.y - 90, w: 56, h: 92 }; },
      baixa(G) { return !!(this.flag && G.S.flags[this.flag]); },
      prompt(G) { if (this.se && !V.cond(G, this.se)) return null; if (this.feita && V.cond(G, this.feita)) return null; return this.baixa(G) && !this.mola ? null : this.label; },
      interact(G) {
        if (this.texto && !this.grupo && this.se && !V.cond(G, this.se)) { G.say([{ text: this.texto }]); return; }
        som('stake'); this.anima = 0.5;
        if (this.grupo) { MZ.sequencia(G, this); return; }
        if (this.flag) G.S.flags[this.flag] = true;
        if (this.faz) V.acao(G, this.faz, this);
      },
      update(dt, G) {
        this.t += dt; this.anima = Math.max(0, (this.anima || 0) - dt);
        const alvo = this.baixa(G) || (this.mola && this.anima > 0) ? 1 : 0;
        this.p += (alvo - this.p) * Math.min(1, dt * (alvo ? 9 : 4));
      },
      draw(ctx, cam, G) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, pre = this.estilo === 'grande' ? 'alav_grande_' : 'alav_ferro_';
        if (V.cenario && V.cenario.bloco) V.cenario.bloco(ctx, this.x - 20, this.y - 26, 40, 26, cam);
        const q = Math.min(2, Math.round(this.p * 2));
        peca(ctx, pre + q, x, y - 20, this.h);
        if (this.icone) { ctx.save(); ctx.font = 'bold 12px serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(230,200,140,0.85)'; ctx.fillText(this.icone, x, y - 6); ctx.restore(); }
        if (this.prompt(G) && !this.baixa(G)) brilho(ctx, x, y - 20 - this.h * 0.8, 10, '255,210,140', 0.18 + 0.1 * Math.sin(this.t * 3));
      },
    };
    // sequência de alavancas: na ordem certa ficam baixadas; fora de ordem, todas sobem de volta
    MZ.sequencia = function (G, e) {
      const S = G.S, L = G.ents.filter((q) => q.kind === 'alavanca2' && q.grupo === e.grupo).sort((a, b) => a.ordem - b.ordem);
      if (e.baixa(G)) return;
      const feitas = L.filter((q) => q.baixa(G)).length;
      if (e.ordem === feitas) {
        S.flags[e.flag] = true; G.toast('A alavanca trava embaixo. Clique.');
        if (feitas + 1 === L.length) { S.flags[e.grupo + '_ok'] = true; som('door'); if (G.shake) G.shake(0.4); const fim = L.find((q) => q.faz); if (fim) V.acao(G, fim.faz, fim); }
      } else {
        for (const q of L) { delete S.flags[q.flag]; q.anima = 0; }
        if (G.shake) G.shake(0.3); som('land');
        G.say([{ text: e.texto || 'Um tranco seco. A corrente desce de novo e todas as alavancas voltam para cima.' }]);
      }
    };

    // portão levadiço novo: arco + folha que sobe quando a condição vale (d.abre); sólido enquanto fechado
    K.portao2 = {
      make(d, G) { const aberto = G && V.cond(G, d.abre); return { id: d.id, x: cx(d), y: d.ty * T, h: (d.h || 3.4) * T, w: T, abre: d.abre, open: aberto ? 1 : 0, ang: 0, nobre: !!d.nobre, texto: d.texto, t: 0 }; },
      aberto(G) { return V.cond(G, this.abre); },
      solid() { return this.open > 0.92 ? null : { x: this.x - T / 2, y: this.y - this.h, w: T, h: this.h }; },
      rect() { return { x: this.x - 40, y: this.y - this.h, w: 80, h: this.h }; },
      prompt(G) { return this.aberto(G) ? null : 'Examinar o portão'; },
      interact(G) { G.say([{ text: this.texto || 'Uma grade de ferro, presa por correntes que somem no teto. Daqui ela não sobe.' }]); },
      update(dt, G) {
        this.t += dt;
        const alvo = this.aberto(G) ? 1 : 0, antes = this.open;
        this.open += Math.sign(alvo - this.open) * Math.min(Math.abs(alvo - this.open), dt * 0.45);
        this.ang += (this.open - antes) * 16; this.mov = this.open !== antes;
        if (this.mov && Math.random() < dt * 6) poeira(this.x, this.y - this.h + 10, 1);
        if (antes < 1 && this.open >= 1) { poeira(this.x, this.y - this.h, 6); if (G.shake) G.shake(0.3); som('door'); }
      },
      draw(ctx, cam, G) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, h = this.h, arco = this.nobre ? 'grade_bronze_arco' : null;
        const folha = this.nobre ? 'grade_bronze_folha' : 'grade_ferro_folha', fw = Math.round(h * 0.78);
        ctx.fillStyle = 'rgba(4,3,3,0.9)'; ctx.fillRect(Math.round(x - fw / 2), Math.round(y - h), fw, h);
        ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x - fw / 2 - 4), Math.round(y - h), fw + 8, h + 4); ctx.clip();
        const sobe = this.open * (h - 12), tr = this.mov ? Math.sin(this.t * 70) : 0;
        const i = MZ.pede(folha); if (ok(i)) ctx.drawImage(i, Math.round(x - fw / 2 + tr), Math.round(y - h - sobe), fw, h + 4);
        ctx.restore();
        if (arco) peca(ctx, arco, x, y + 4, h + 34);
        else { peca(ctx, 'grade_ferro_verga', x, y - h + 18, 26); }
        gira(ctx, 'eng_ferro_a', x + fw / 2 + 14, y - h + 6, 34, this.ang);
        gira(ctx, 'eng_ferro_a', x - fw / 2 - 14, y - h + 6, 34, -this.ang);
      },
    };

    // guincho: gira a manivela (e a engrenagem) para mover o elevador ligado (d.elevador); exige d.se (trava solta)
    K.guincho = {
      make(d) { return { id: d.id, x: cx(d), y: d.ty * T, elev: d.elevador, se: d.se, texto: d.texto, ang: 0, t: 0, label: d.label || 'Girar a manivela do guincho' }; },
      rect() { return { x: this.x - 40, y: this.y - 80, w: 80, h: 82 }; },
      prompt() { return this.label; },
      interact(G) {
        if (this.se && !V.cond(G, this.se)) { this.tranco = 0.4; som('land'); G.say([{ text: this.texto || 'A manivela não cede. Alguma coisa prende o tambor.' }]); return; }
        const el = G.ents.find((e) => e.kind === 'elevador' && e.id === this.elev); if (el) el.chama(G);
      },
      update(dt, G) {
        this.t += dt; this.tranco = Math.max(0, (this.tranco || 0) - dt);
        const el = G.ents.find((e) => e.kind === 'elevador' && e.id === this.elev);
        if (el && el.mov) this.ang += dt * 4 * el.dir;
      },
      draw(ctx, cam) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x + (this.tranco > 0 ? Math.sin(this.t * 80) * 2 : 0), y = this.y - cam.y;
        contato(ctx, x, y - 2, 100, 0.5);
        peca(ctx, 'guincho_a', x, y + 2, 64);
        gira(ctx, 'eng_ferro_a', x - 22, y - 40, 34, this.ang);
      },
    };

    // elevador: plataforma de tábuas presa por correntes; sobe e desce entre d.de (linha de baixo) e d.ate (de cima)
    //   d.flag guarda a posição (em cima = flag ligada). Zero em cima é carregado junto.
    K.elevador = {
      make(d, G) {
        const cima = !!(G && G.S.flags[d.flag]), y0 = d.de * T, y1 = d.ate * T;
        return { id: d.id, x: d.tx * T, w: (d.w || 3) * T, yBaixo: y0, yCima: y1, y: cima ? y1 : y0, flag: d.flag, dir: 0, mov: false, teto: (d.teto || 3) * T, ang: 0, t: 0 };
      },
      rect() { return { x: this.x, y: this.y - 4, w: this.w, h: 20 }; },
      solid() { return { x: this.x, y: this.y, w: this.w, h: 16 }; },
      chama(G) {
        if (this.mov) return;
        const cima = !!G.S.flags[this.flag];
        if (cima) delete G.S.flags[this.flag]; else G.S.flags[this.flag] = true;
        this.dir = cima ? 1 : -1; this.mov = true; som('door');
      },
      update(dt, G) {
        this.t += dt; if (!this.mov || G.frozen()) return;
        const alvo = G.S.flags[this.flag] ? this.yCima : this.yBaixo, P = G.player;
        let dy = Math.sign(alvo - this.y) * Math.min(Math.abs(alvo - this.y), 70 * dt);
        const pe = P.y + P.h, sobre = P.x + P.w > this.x + 2 && P.x < this.x + this.w - 2 && Math.abs(pe - this.y) < 6 && P.vy >= -1;
        // descendo sobre alguém que está embaixo: espera (nunca esmaga nem prende Zero)
        if (dy > 0 && !sobre && P.x + P.w > this.x && P.x < this.x + this.w && P.y < this.y + 16 + dy && pe > this.y + 16) dy = 0;
        if (sobre) { P.y += dy; P.onGround = true; }
        this.y += dy; this.ang += dy * 0.05;
        if (Math.abs(alvo - this.y) < 0.5) { this.y = alvo; this.mov = false; poeira(this.x + this.w / 2, this.y, 4); if (G.shake) G.shake(0.12); }
      },
      draw(ctx, cam, G) {
        const x = this.x - cam.x, y = this.y - cam.y, w = this.w, top = this.teto - cam.y;
        // correntes do teto até as pontas da plataforma
        const ci = MZ.pede('corrente_reta');
        for (const cxx of [x + 10, x + w - 10]) {
          ctx.save(); ctx.translate(Math.round(cxx), Math.round(top)); ctx.rotate(Math.PI / 2);
          if (ok(ci)) { const ch = 10, cw = ci.naturalWidth * ch / ci.naturalHeight; for (let s = 0; s < y - top; s += cw - 2) ctx.drawImage(ci, s, -ch / 2, Math.min(cw, y - top - s), ch); }
          else { ctx.fillStyle = '#222'; ctx.fillRect(0, -2, y - top, 4); }
          ctx.restore();
        }
        gira(ctx, 'polia_a', x + 10, top + 8, 26, this.ang); gira(ctx, 'polia_a', x + w - 10, top + 8, 26, this.ang);
        const tr = this.mov ? Math.sin(this.t * 50) * 0.7 : 0;
        // tábuas
        ctx.fillStyle = '#3b2a1b'; ctx.fillRect(Math.round(x), Math.round(y + tr), w, 14);
        ctx.fillStyle = '#5a412a'; for (let i = 0; i < w; i += 24) ctx.fillRect(Math.round(x + i + 1), Math.round(y + 1 + tr), 22, 9);
        ctx.fillStyle = '#1c140d'; ctx.fillRect(Math.round(x), Math.round(y + 12 + tr), w, 4);
        ctx.fillStyle = '#6a6460'; ctx.fillRect(Math.round(x + 4), Math.round(y + 3 + tr), 4, 8); ctx.fillRect(Math.round(x + w - 8), Math.round(y + 3 + tr), 4, 8);
        if (!this.mov) contato(ctx, x + w / 2, y + 18, w, 0.25);
      },
    };

    // estátua com encaixe de gema (puzzle das gemas): cada toque troca a gema no nicho
    //   d.quer: gema certa ('r'|'s'|'e'); d.chave: flag do nicho; d.grupo: flag do puzzle resolvido
    const GEMAS = { r: ['gema_rubi', '200,40,50', 'rubi'], s: ['gema_safira', '60,110,230', 'safira'], e: ['gema_esmeralda', '40,190,90', 'esmeralda'] };
    MZ.GEMAS = GEMAS;
    K.estatua = {
      make(d) { return { id: d.id, peca: d.peca, x: cx(d), y: d.ty * T, h: d.h || 128, quer: d.quer, chave: d.chave, grupo: d.grupo, faz: d.faz, nome: d.nome || 'a estátua', t: Math.random() * 3 }; },
      rect() { return { x: this.x - 30, y: this.y - this.h, w: 60, h: this.h }; },
      prompt(G) { if (G.S.flags[this.grupo]) return null; const g = G.S.flags[this.chave]; return g ? 'Trocar a gema de ' + this.nome : 'Encaixar uma gema em ' + this.nome; },
      interact(G) {
        const S = G.S, f = S.flags;
        if (f[this.grupo]) return;
        const tem = ['r', 's', 'e'].filter((k) => f['mz_gema_' + k]);
        if (!tem.length) { G.say([{ text: 'O pedestal tem um nicho em losango, vazio. Do tamanho de uma pedra lapidada.' }]); return; }
        const outras = G.ents.filter((q) => q.kind === 'estatua' && q.grupo === this.grupo && q !== this).map((q) => f[q.chave]);
        const livres = tem.filter((k) => !outras.includes(k));
        const atual = f[this.chave] || '', ciclo = [''].concat(livres), prox = ciclo[(ciclo.indexOf(atual) + 1) % ciclo.length] || '';
        if (prox) f[this.chave] = prox; else delete f[this.chave];
        som(prox ? 'pickup' : 'step'); this.anima = 0.6;
        G.toast(prox ? 'A gema ' + GEMAS[prox][2] + ' encaixa em ' + this.nome + '.' : 'Zero tira a gema de ' + this.nome + '.');
        MZ.confereGemas(G, this.grupo);
      },
      update(dt) { this.t += dt; this.anima = Math.max(0, (this.anima || 0) - dt); },
      draw(ctx, cam, G) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, g = G.S.flags[this.chave], res = G.S.flags[this.grupo];
        contato(ctx, x, y - 2, 70, 0.55);
        peca(ctx, this.peca, x, y + 2, this.h);
        // nicho do pedestal: ~30% da altura, centro
        const ny = y - this.h * 0.24;
        if (g) { peca(ctx, GEMAS[g][0], x, ny + 9, 18); brilho(ctx, x, ny, res ? 30 : 16, GEMAS[g][1], res ? 0.55 + 0.15 * Math.sin(this.t * 2) : 0.25); }
        if (this.anima > 0) brilho(ctx, x, ny, 24, '255,230,180', this.anima * 0.6);
        if (this.erro > 0) brilho(ctx, x, ny, 26, '255,60,30', this.erro);
      },
    };
    MZ.confereGemas = function (G, grupo) {
      const S = G.S, L = G.ents.filter((q) => q.kind === 'estatua' && q.grupo === grupo);
      if (!L.length || !L.every((q) => S.flags[q.chave])) return;
      if (L.every((q) => S.flags[q.chave] === q.quer)) {
        S.flags[grupo] = true; som('door'); if (G.shake) G.shake(0.5);
        G.giveXp((V.BALANCE && V.BALANCE.xp && V.BALANCE.xp.solvePuzzle) || 25, 'Enigma das gemas');
        const f = L.find((q) => q.faz); if (f) V.acao(G, f.faz, f);
      } else {
        for (const q of L) q.erro = 0.5;
        som('land'); G.toast('Os três nichos estalam juntos... e nada se abre.');
        setTimeout(() => { for (const q of L) q.erro = 0; }, 600);
      }
    };

    // gema solta para pegar (vira flag mz_gema_<k>; não ocupa a bolsa)
    K.gema = {
      make(d) { return { id: d.id, k: d.gema, x: cx(d), y: d.ty * T - (d.sobe || 0) * T, linhas: d.linhas, pedestal: d.pedestal, t: Math.random() * 6 }; },
      rect() { return { x: this.x - 24, y: this.y - 80, w: 48, h: 82 }; },
      prompt(G) { return G.S.flags['mz_gema_' + this.k] ? null : 'Pegar a pedra lapidada'; },
      interact(G) {
        if (G.S.flags['mz_gema_' + this.k]) return;
        G.S.flags['mz_gema_' + this.k] = true; som('pickup');
        G.say((this.linhas || ['Uma pedra lapidada, ' + GEMAS[this.k][2] + '. Pesada para o tamanho.']).map((t) => ({ text: t })));
      },
      update(dt) { this.t += dt; },
      draw(ctx, cam, G) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y;
        if (this.pedestal) { contato(ctx, x, y - 2, 40, 0.5); peca(ctx, 'pedestal_ferro', x, y + 2, 62); }
        if (G.S.flags['mz_gema_' + this.k]) return;
        const yy = y - (this.pedestal ? 62 : 4);
        peca(ctx, GEMAS[this.k][0], x, yy, 16);
        brilho(ctx, x, yy - 8, 18, GEMAS[this.k][1], 0.3 + 0.15 * Math.sin(this.t * 3));
      },
    };

    // baú com recompensa: abre quando d.se vale (ou sempre); d.faz ao abrir; d.flag guarda que já foi aberto
    K.bau2 = {
      make(d) { return { id: d.id, x: cx(d), y: d.ty * T, se: d.se, faz: d.faz, flag: d.flag, peca: d.peca || 'bau_nobre', h: d.h || 46, texto: d.texto, linhas: d.linhas, t: 0 }; },
      rect() { return { x: this.x - 40, y: this.y - 60, w: 80, h: 62 }; },
      aberto(G) { return !!G.S.flags[this.flag]; },
      prompt(G) { return this.aberto(G) ? null : 'Abrir o baú'; },
      interact(G) {
        if (this.aberto(G)) return;
        if (this.se && !V.cond(G, this.se)) { som('land'); G.say([{ text: this.texto || 'Trancado. A fechadura não tem buraco de chave.' }]); return; }
        G.S.flags[this.flag] = true; som('pickup'); this.abre = 1;
        if (this.linhas) G.say(this.linhas.map((t) => ({ text: t })), () => V.acao(G, this.faz, this)); else V.acao(G, this.faz, this);
      },
      update(dt) { this.t += dt; this.abre = Math.max(0, (this.abre || 0) - dt); },
      draw(ctx, cam, G) {
        if (!visivel(this, cam)) return;
        const x = this.x - cam.x, y = this.y - cam.y, ab = this.aberto(G);
        contato(ctx, x, y - 2, 80, 0.55);
        if (!peca(ctx, this.peca, x, y + 2, this.h, { alpha: ab ? 0.85 : 1 }) && this.peca !== 'bau_nobre') peca(ctx, 'bau_nobre', x, y + 2, this.h, { alpha: ab ? 0.85 : 1 });   // arte por ambiente ainda não chegou: o baú nobre
        if (ab) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(Math.round(x - this.h * 0.75), Math.round(y - this.h * 0.98), Math.round(this.h * 1.5), 6); }
        else if (!this.se || V.cond(G, this.se)) brilho(ctx, x, y - this.h * 0.6, 26, '255,210,120', 0.12 + 0.06 * Math.sin(this.t * 3));
        if (this.abre > 0) brilho(ctx, x, y - this.h, 40, '255,220,150', this.abre * 0.5);
      },
    };
  }

  // ======================================================================
  // 3. Arte: alavanca de placa, alçapão, luzes
  // ======================================================================
  function instalaArte() {
    const A = V.art; if (!A || A._mz) return; A._mz = true;
    const dp = A.drawPonto;
    A.drawPonto = function (ctx, e, x, y, G, cam) {
      if (e.forma === 'alavanca' && MZ.pronta('alav_grande_0')) {
        if (V.cenario && V.cenario.bloco) V.cenario.bloco(ctx, e.x - 26, e.y - 34, 52, 34, cam);
        const p = e.puxT > 0 ? Math.sin(Math.min(1, (0.9 - e.puxT) / 0.9) * Math.PI) : 0;    // desce e volta (mola)
        peca(ctx, 'alav_grande_' + Math.min(2, Math.round(p * 2)), x, y - 30, 76);
        if (e.letra) { ctx.save(); ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(230,200,140,0.9)'; ctx.fillText(e.letra, x, y - 12); ctx.restore(); }
        return;
      }
      return dp.call(this, ctx, e, x, y, G, cam);
    };
  }
  function instalaCenario() {
    const C = V.cenario; if (!C || C._mz) return; C._mz = true;
    const pas = C.passagem;
    C.passagem = function (ctx, e, x, y, G) {
      if (e.forma === 'alcapao' && MZ.pronta('alcapao_0')) {
        const aberta = !e.requires && !e.se ? true : (!e.requires || (G && G.S.flags[e.requires])) && (!e.se || (G && V.cond(G, e.se)));
        e._ab = (e._ab == null ? (aberta ? 1 : 0) : e._ab) + ((aberta ? 1 : 0) - (e._ab || 0)) * 0.08;
        const q = e._ab > 0.66 ? 2 : e._ab > 0.2 ? 1 : 0, i = MZ.pede('alcapao_' + q); if (!ok(i)) return pas.call(this, ctx, e, x, y, G);
        // a tampa vista de cima, achatada no chão (perspectiva lateral: 30% da altura)
        const w = 104, h = Math.round(w * i.naturalHeight / i.naturalWidth * 0.32);
        contato(ctx, x, y + 2, w * 1.2, 0.5);
        ctx.drawImage(i, Math.round(x - w / 2), Math.round(y - h + 6), w, h);
        if (q === 2 && e.to) brilho(ctx, x, y - 4, 30, '120,140,150', 0.08 + Math.sin((G && G.time) || 0) * 0.03);
        return true;
      }
      return pas.call(this, ctx, e, x, y, G);
    };
  }
  function instalaLuz() {
    const FX = V.fx; if (!FX || FX._mz) return; FX._mz = true;
    const ga = FX.gatherLights;
    FX.gatherLights = function (G, cam) {
      const L = ga.call(this, G, cam), t = FX.t || 0;
      for (const e of G.ents) {
        if (e.x < cam.x - 420 || e.x > cam.x + V.W + 420) continue;
        if (e.kind === 'castical') L.push({ x: e.x, y: e.y - e.h * 0.8, r: 230, s: 0.85, c: '255,190,110', fl: 1 });
        else if (e.kind === 'maquina' && e.k > 0.1) L.push({ x: e.x, y: e.y - e.h * 0.5, r: 200 * e.k, s: 0.55 * e.k, c: e.luz, fl: 0 });
        else if (e.kind === 'estatua' && G.S.flags[e.grupo]) L.push({ x: e.x, y: e.y - e.h * 0.3, r: 120, s: 0.5, c: MZ.GEMAS[e.quer][1], fl: 0 });
      }
      // perfil nobre: as tochas viram luz de vela, mais quente e mais calma
      if (G.room && G.room._perfil === 'nobre') for (const l of L) if (l.c === '255,165,70') { l.c = '255,195,120'; l.fl = 0; }
      return L;
    };
    // véu de cor do ambiente, antes da escuridão (um retângulo por quadro, sem filtro)
    const dl = FX.drawLighting;
    FX.drawLighting = function (ctx, cam, G) {
      const A = G.room && ATMOS[G.room._perfil];
      if (A && A.tom) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = A.tom.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 4).toFixed(2) + ')'); ctx.fillRect(0, 0, V.W, V.H); ctx.restore(); }
      return dl.call(this, ctx, cam, G);
    };
  }

  // ---------- jogo: sólidos novos, luzes por perfil, preparação da sala ----------
  function instalaJogo() {
    const G = V.game; if (!G || G._mz) return !!(G && G._mz); G._mz = true;
    const so = G.solids;
    G.solids = function () {
      const out = so.call(this);
      for (const e of G.ents) if (e.kind === 'portao2' || e.kind === 'elevador') { const s = e.solid(); if (s) out.push(s); }
      return out;
    };
    const al = G.addLuzes;
    G.addLuzes = function (room) {
      ajustaSala(room);
      const A = ATMOS[room._perfil];
      if (room.theme !== 'interior' || room.torchMode || !A || !A.luz) return al.call(this, room);
      al.call(this, room);
      // nobre: castiçais de parede no lugar das tochas; popular: metade das tochas (luz pobre); militar: estandartes entre as tochas
      const tochas = G.ents.filter((e) => e.kind === 'tocha' && /^tc_/.test(e.id || ''));
      if (A.luz === 'castical') for (const t of tochas) { t.gone = true; const c = V.makeEntity({ type: 'castical', id: 'cs_' + t.id, tx: t.x / T - 0.5, ty: 10, sobe: 2.4, peca: (Math.round(t.x) % 3) ? 'castical_duplo' : 'castical_tres' }, G); if (c) G.ents.push(c); }
      if (A.menos) tochas.forEach((t, i) => { if (i % 2) t.gone = true; });
      if (A.estandarte && !room.entities.some((d) => d.type === 'estandarte')) {
        for (let i = 0; i + 1 < tochas.length; i++) {
          const mx = (tochas[i].x + tochas[i + 1].x) / 2 / T;
          if (room.entities.some((d) => d.tx != null && Math.abs(d.tx - mx) < 3)) continue;
          const e = V.makeEntity({ type: 'estandarte', id: 'es_' + room.id + '_' + i, tx: mx - 0.5, ty: 10, sobe: 2.2, h: 96, peca: ['estandarte_torre', 'estandarte_leao'][i % 2] }, G); if (e) G.ents.push(e);
        }
      }
      G.ents = G.ents.filter((e) => !e.gone);
    };
    // ação de dados { mzElev: id }: chama o elevador da sala (corda do mezanino)
    if (V.acao && !V.acao._mz) {
      const ac = V.acao;
      V.acao = function (G2, a, ctx) {
        if (a && !Array.isArray(a) && a.mzElev) { const el = G2.ents.find((e) => e.kind === 'elevador' && e.id === a.mzElev); if (el) el.chama(G2); }
        return ac(G2, a, ctx);
      };
      V.acao._mz = true;
    }
    if (E() && !MZ._ev) { MZ._ev = true; E().on('entrou', (G2) => { ajustaSala(G2.room); MZ.preparaSala(G2.room); }); }
    return true;
  }

  MZ.instala = function () {
    MZ.carregaCatalogo();
    instalaKinds(); instalaArte(); instalaCenario(); instalaLuz(); instalaJogo();
    if (V.game && V.game.room) { ajustaSala(V.game.room); MZ.preparaSala(V.game.room); }
  };
  // instala sozinho assim que o resto existir (o main.js também pode chamar V.mecanismos.instala)
  if (V.KINDS) instalaKinds();
  if (V.art) instalaArte();
  if (V.cenario) instalaCenario();
  if (V.fx) instalaLuz();
  if (typeof window !== 'undefined') {
    let n = 0; const poll = () => { if (V.game && V.game.solids) MZ.instala(); else if (n++ < 400) setTimeout(poll, 25); };
    poll();
  }
})((window.V = window.V || {}));
