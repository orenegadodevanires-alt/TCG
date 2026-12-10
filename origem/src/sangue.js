(function (V) {
  'use strict';
  // Sangue (pedido do autor, jogo 16+): o combate fica mais violento e sangrento.
  //  - cada golpe que fere solta um jato na direção do corte (gotas que caem com peso e deixam rastro) e uma
  //    névoa fina; quanto mais forte o golpe, maior o jato;
  //  - o sangue que cai no chão vira mancha, o que bate na parede escorre; as manchas ficam na sala
  //    (até um limite) enquanto o jogo estiver aberto;
  //  - na morte: jorro grande, pedaços que quicam e grudam no chão, e uma poça que se espalha sob o corpo;
  //  - golpe forte em Zero, ou uma morte colada nele, respinga na tela;
  //  - cada criatura sangra a sua cor: gente e feras vermelho, insetos e aranhas um líquido verde-amarelado,
  //    fungos roxo, construtos óleo escuro;
  //  - opção na pausa: Sangue alto (padrão), normal ou desligado.
  // Só visual: não muda dano, tempo de golpe nem IA.
  const SG = (V.sangue = { gotas: [], pedacos: [], salas: {}, tela: [], talhos: [], nivel: 2 });
  const T = V.TILE, rnd = Math.random;
  const NIVEIS = ['desligado', 'normal', 'alto'];
  try { const n = localStorage.getItem('vanires_sangue'); if (n != null && NIVEIS[+n]) SG.nivel = +n; } catch (e) { /* sem armazenamento */ }
  SG.nome = () => NIVEIS[SG.nivel];
  SG.troca = function () { SG.nivel = (SG.nivel + 2) % 3; try { localStorage.setItem('vanires_sangue', String(SG.nivel)); } catch (e) { /* */ } if (!SG.nivel) SG.limpa(); };
  SG.limpa = function () { SG.gotas.length = 0; SG.pedacos.length = 0; SG.tela.length = 0; SG.talhos.length = 0; for (const k in SG.salas) SG.salas[k].length = 0; };

  // ---------- cor de cada criatura ----------
  const COR = { vermelho: [132, 6, 12], icor: [128, 150, 34], fungo: [104, 52, 120], oleo: [34, 28, 26], palido: [120, 30, 40] };
  SG.corDe = function (e) {
    if (!e || !e.kind) return COR.vermelho;
    const k = e.kind, d = e.def || {};
    if (d.sangue && COR[d.sangue]) return COR[d.sangue];
    if (/construto/.test(k)) return COR.oleo;
    if (/fungo/.test(k)) return COR.fungo;
    if (/inseto|aranha|aracnideo|tecela/.test(k)) return COR.icor;
    if (/chorador|gestante|coisa_agua|leviata/.test(k)) return COR.palido;
    return COR.vermelho;
  };
  const rgb = (c, k) => Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k);

  // ---------- manchas prontas (borrões irregulares pintados uma vez por cor) ----------
  const cache = new Map();
  function borrao(cor, forma) {
    const ch = cor.join(',') + '|' + forma; let c = cache.get(ch); if (c) return c;
    c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d');
    let s = forma * 7919 + 13; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = 'rgba(' + rgb(cor, 0.62) + ',0.95)';
    x.beginPath(); x.ellipse(32, 16, 18 + r() * 8, 6 + r() * 4, 0, 0, 6.28); x.fill();
    for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(32 + (r() - 0.5) * 44, 16 + (r() - 0.5) * 14, 2 + r() * 6, 1 + r() * 3, r() * 3, 0, 6.28); x.fill(); }
    x.fillStyle = 'rgba(' + rgb(cor, 0.9) + ',0.55)'; x.beginPath(); x.ellipse(30, 14, 9, 3, 0, 0, 6.28); x.fill();   // centro mais vivo
    x.fillStyle = 'rgba(255,220,220,0.10)'; x.beginPath(); x.ellipse(27, 12, 5, 1.4, 0, 0, 6.28); x.fill();        // brilho molhado
    cache.set(ch, c); return c;
  }

  // ---------- emitir ----------
  const salaAtual = (G) => { const id = G.room && G.room.id; if (!id) return null; return (SG.salas[id] = SG.salas[id] || []); };
  const LIM_MANCHAS = 240, LIM_GOTAS = 520;
  SG.jato = function (G, x, y, dir, forca, cor) {
    if (!SG.nivel || !G.room) return;
    const mul = SG.nivel === 2 ? 1 : 0.5, n = Math.round((8 + forca * 20) * mul);
    for (let i = 0; i < n && SG.gotas.length < LIM_GOTAS; i++) {
      const cone = dir ? (dir > 0 ? -0.35 : Math.PI + 0.35) + (rnd() - 0.5) * 1.1 * (dir > 0 ? 1 : -1) : rnd() * 6.28;
      const sp = 90 + rnd() * (150 + forca * 220);
      SG.gotas.push({ x: x + (rnd() - 0.5) * 6, y: y + (rnd() - 0.5) * 10, vx: Math.cos(cone) * sp, vy: Math.sin(cone) * sp - 60 - rnd() * 120, s: 1.4 + rnd() * (2 + forca * 2.5), c: cor, t: 0, nevoa: false });
    }
    // névoa fina que fica no ar um instante
    const nn = Math.round((4 + forca * 8) * mul);
    for (let i = 0; i < nn && SG.gotas.length < LIM_GOTAS; i++) SG.gotas.push({ x, y, vx: (dir || (rnd() - 0.5) * 2) * (40 + rnd() * 120), vy: -30 - rnd() * 60, s: 5 + rnd() * 7, c: cor, t: 0, nevoa: true, vida: 0.35 + rnd() * 0.3 });
  };
  SG.pedacosDe = function (G, x, y, n, cor, w) {
    if (!SG.nivel) return;
    n = Math.round(n * (SG.nivel === 2 ? 1 : 0.4));
    for (let i = 0; i < n && SG.pedacos.length < 400; i++) SG.pedacos.push({   // teto: 200 mortes seguidas chegavam a 1.300 pedaços vivos
      x: x + (rnd() - 0.5) * (w || 20), y: y - rnd() * 20, vx: (rnd() - 0.5) * 380, vy: -220 - rnd() * 260, rot: rnd() * 6, vr: (rnd() - 0.5) * 18, s: 2.5 + rnd() * 4, c: cor, quica: 1, parado: 0 });
  };
  SG.mancha = function (G, x, y, tam, cor, parede) {
    const L = salaAtual(G); if (!L) return;
    if (!parede) for (let i = L.length - 1; i >= Math.max(0, L.length - 60); i--) {   // gota perto de outra mancha: a mancha cresce
      const m = L[i]; if (m.parede || m.poca || Math.abs(m.y - y) > 4 || Math.abs(m.x - x) > m.tam * 3.2) continue;
      m.tam = Math.min(9, Math.sqrt(m.tam * m.tam + tam * tam * 0.6)); m.t = Math.min(m.t, 2); return;
    }
    if (L.length >= LIM_MANCHAS) L.splice(0, 20);
    L.push({ x, y, tam, cor, f: (Math.random() * 6) | 0, parede: !!parede, esc: parede ? 0 : 0, t: 0 });
  };
  SG.poca = function (G, x, y, tam, cor) { const L = salaAtual(G); if (!L) return; L.push({ x, y, tam: 0.2, alvo: tam, cor, f: (Math.random() * 6) | 0, poca: true, t: 0 }); };
  SG.respingaTela = function (forca) {
    if (SG.nivel < 2) return;
    const n = 2 + Math.round(forca * 4);
    for (let i = 0; i < n; i++) { const lado = rnd() < 0.5; SG.tela.push({ x: lado ? rnd() * 180 : V.W - rnd() * 180, y: rnd() < 0.5 ? rnd() * 140 : V.H - rnd() * 140, r: 10 + rnd() * 28 * (0.6 + forca), t: 0, vida: 1.1 + rnd() * 0.8, f: (rnd() * 6) | 0 }); }
  };

  // ---------- atualizar ----------
  SG.update = function (dt, G) {
    const R = G.room; if (!R) return; const Wd = V.World;
    if (SG._sala !== R.id) { SG._sala = R.id; SG.gotas.length = 0; SG.pedacos.length = 0; SG.talhos.length = 0; }   // trocou de sala: o que estava no ar some
    for (let i = SG.gotas.length - 1; i >= 0; i--) {
      const g = SG.gotas[i]; g.t += dt;
      if (g.nevoa) { g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 0.92; g.vy *= 0.92; if (g.t > g.vida) SG.gotas.splice(i, 1); continue; }
      const ox = g.x, oy = g.y; g.vy += 1150 * dt; g.vx *= 0.995; g.x += g.vx * dt; g.y += g.vy * dt;
      const tx = Math.floor(g.x / T), ty = Math.floor(g.y / T), t = Wd.tileAt(R, tx, ty);
      const ry = Wd.rampaY ? Wd.rampaY(R, g.x) : null;
      if (ry != null && g.y >= ry && oy < ry + 4) { SG.mancha(G, g.x, ry, g.s * 0.55, g.c); SG.gotas.splice(i, 1); continue; }
      if (t === 1 || (t === 2 && g.vy > 0 && oy <= ty * T + 1)) {
        const oty = Math.floor(oy / T), otx = Math.floor(ox / T);
        if (oty < ty && g.vy > 0) SG.mancha(G, g.x, ty * T, g.s * 0.6, g.c);                                  // caiu no chão
        else if (t === 1 && otx !== tx && Wd.tileAt(R, tx, ty - 1) === 1) SG.mancha(G, g.vx > 0 ? tx * T : (tx + 1) * T, g.y, g.s * 0.5, g.c, true);   // bateu numa parede de verdade: escorre
        else if (t === 1 || t === 2) { let yy = ty; while (yy > 0 && Wd.tileAt(R, tx, yy - 1) === 1) yy--; SG.mancha(G, g.x, yy * T, g.s * 0.6, g.c); }   // quina do chão: mancha em cima
        SG.gotas.splice(i, 1); continue;
      }
      if (g.t > 3 || g.y > R.h * T + 100) SG.gotas.splice(i, 1);
    }
    for (let i = SG.pedacos.length - 1; i >= 0; i--) {
      const p = SG.pedacos[i]; if (p.parado) { p.parado += dt; if (p.parado > 0.4) { SG.mancha(G, p.x, p.y, p.s * 0.9, p.c); SG.pedacos.splice(i, 1); } continue; }
      p.vy += 1200 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (rnd() < dt * 18 && SG.gotas.length < LIM_GOTAS) SG.gotas.push({ x: p.x, y: p.y, vx: p.vx * 0.1, vy: 0, s: 1.3, c: p.c, t: 0, nevoa: false });   // pinga enquanto voa
      const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), t = V.World.tileAt(G.room, tx, ty);
      if (t === 1 || t === 2) {
        if (p.vy > 0) { p.y = ty * T; if (p.quica-- > 0 && Math.abs(p.vy) > 160) { p.vy = -p.vy * 0.3; p.vx *= 0.5; SG.mancha(G, p.x, p.y, p.s * 0.7, p.c); } else { p.vy = 0; p.vx = 0; p.parado = 0.001; } }
        else { p.vx = -p.vx * 0.4; p.x += p.vx * dt * 2; }
      }
      if (p.y > G.room.h * T + 100) SG.pedacos.splice(i, 1);
    }
    for (const e of G.ents) {      // o corte jorra aos borbotões no primeiro segundo e meio
      if (!e.corte || !e.dead || e.deadT > 1.6) continue;
      if (Math.random() < dt * 9) { const c = e.corte; SG.jato(G, e.cx(), e.feetY() - c.alt, Math.random() < 0.5 ? -1 : 1, 0.25 * (1.6 - e.deadT), c.cor); }
    }
    const L = salaAtual(G);
    if (L) for (const m of L) { m.t += dt; if (m.poca && m.tam < m.alvo) m.tam = Math.min(m.alvo, m.tam + dt * m.alvo * 0.45); if (m.parede && m.esc < 1) m.esc = Math.min(1, m.esc + dt * 0.35); }
    for (let i = SG.tela.length - 1; i >= 0; i--) { const s = SG.tela[i]; s.t += dt; if (s.t > s.vida) SG.tela.splice(i, 1); }
    for (let i = SG.talhos.length - 1; i >= 0; i--) { const k = SG.talhos[i]; k.t += dt; if (k.t > k.vida) SG.talhos.splice(i, 1); }
  };

  // ---------- desenhar ----------
  // manchas no chão e nas paredes: depois do cenário, antes dos atores
  SG.drawChao = function (ctx, cam, G) {
    const L = salaAtual(G); if (!L || !SG.nivel) return;
    const W = V.W, H = V.H;
    for (const m of L) {
      const x = m.x - cam.x, y = m.y - cam.y; if (x < -80 || x > W + 80 || y < -60 || y > H + 60) continue;
      const b = borrao(m.cor, m.f), sec = Math.min(1, m.t / 25), a = 0.95 - sec * 0.25;   // seca devagar
      ctx.globalAlpha = a;
      if (m.parede) {
        const w = m.tam * 2.2, h = m.tam * 2.2; ctx.drawImage(b, x - w / 2, y - h / 2, w, h);
        const esc = 3 + Math.min(18, m.tam * 4) * m.esc; ctx.fillStyle = 'rgba(' + rgb(m.cor, 0.55) + ',0.85)'; ctx.fillRect(x - 0.8, y, 1.6, esc);   // escorre
        ctx.beginPath(); ctx.arc(x, y + esc, 1.4, 0, 6.28); ctx.fill();
      } else {
        const w = m.tam * (m.poca ? 15 : 8), h = w * (m.poca ? 0.3 : 0.4); ctx.drawImage(b, x - w / 2, y - h * 0.62, w, h);
      }
    }
    ctx.globalAlpha = 1;
  };
  // gotas e pedaços: por cima dos atores
  SG.drawAr = function (ctx, cam) {
    if (!SG.nivel) return;
    for (const g of SG.gotas) {
      const x = g.x - cam.x, y = g.y - cam.y; if (x < -20 || x > V.W + 20 || y < -20 || y > V.H + 20) continue;
      if (g.nevoa) { const a = Math.max(0, 1 - g.t / g.vida) * 0.28; ctx.fillStyle = 'rgba(' + rgb(g.c, 0.8) + ',' + a + ')'; ctx.beginPath(); ctx.arc(x, y, g.s * (1 + g.t * 2), 0, 6.28); ctx.fill(); continue; }
      const k = 0.022; ctx.strokeStyle = 'rgba(' + rgb(g.c, g.s > 3 ? 0.8 : 1) + ',0.95)'; ctx.lineWidth = g.s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - g.vx * k, y - g.vy * k); ctx.lineTo(x, y); ctx.stroke();
    }
    for (const p of SG.pedacos) {
      const x = p.x - cam.x, y = p.y - cam.y; if (x < -20 || x > V.W + 20 || y < -20 || y > V.H + 20) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot);
      ctx.fillStyle = 'rgb(' + rgb(p.c, 0.55) + ')'; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.65, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = 'rgba(' + rgb(p.c, 1.1) + ',0.9)'; ctx.beginPath(); ctx.ellipse(-p.s * 0.25, -p.s * 0.15, p.s * 0.45, p.s * 0.3, 0, 0, 6.28); ctx.fill();
      ctx.restore();
    }
    // talhos: crescente branco-avermelhado (lâmina) ou anel de baque (golpe sem corte)
    for (const k of SG.talhos) {
      const x = k.x - cam.x, y = k.y - cam.y, p = k.t / k.vida, a = 1 - p;
      ctx.save(); ctx.translate(x, y); ctx.rotate(k.ang); ctx.scale(k.dir, 1); ctx.lineCap = 'round';
      if (k.lam) {
        ctx.strokeStyle = 'rgba(255,235,225,' + (a * 0.95) + ')'; ctx.lineWidth = 2 + k.f * 4 * a;
        ctx.beginPath(); ctx.arc(-k.r * 0.6, 0, k.r, -0.75 + p * 0.3, 0.75 + p * 0.3); ctx.stroke();
        ctx.strokeStyle = 'rgba(190,20,24,' + (a * 0.8) + ')'; ctx.lineWidth = 1 + k.f * 2;
        ctx.beginPath(); ctx.arc(-k.r * 0.6 - 3, 0, k.r, -0.7 + p * 0.3, 0.7 + p * 0.3); ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255,230,200,' + (a * 0.7) + ')'; ctx.lineWidth = 1.5 + k.f * 3;
        ctx.beginPath(); ctx.arc(0, 0, k.r * (0.35 + p * 0.6), 0, 6.28); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineCap = 'butt';
  };
  // respingos na tela: por cima de tudo, menos da interface
  SG.drawTela = function (ctx) {
    if (!SG.tela.length) return;
    for (const s of SG.tela) {
      const a = Math.max(0, 1 - s.t / s.vida); const b = borrao(COR.vermelho, s.f);
      ctx.globalAlpha = a * 0.75; ctx.drawImage(b, s.x - s.r, s.y - s.r * 0.6 + s.t * 18, s.r * 2, s.r * 1.3);   // escorre um pouco
    }
    ctx.globalAlpha = 1;
  };

  // ---------- corte ----------
  // Golpe de lâmina que mata pode partir o corpo ao meio (cintura): mais provável no golpe pesado e no Frenesi.
  // Não vale para chefes gigantes, duelistas do Coliseu (eles se rendem), bonecos nem golpe de mão ou chute.
  const LAMINA = ['sword', 'dagger', 'axe', 'spear', 'improvised'];
  SG.talvezCorte = function (G, e, dir) {
    const d = e.def, g = e._golpe || {};
    if (d.gigante || d.chefe || d.duelo || d.rende || d.puppet || d.actor || SG.nivel < 1) return;
    const w = G.weapon && G.weapon(), wk = w && V.WEAPONS[w.id] ? V.WEAPONS[w.id].kind : null;
    const chute = g.atk && g.atk.def && g.atk.def.anim === 'kick';
    if (!wk || !LAMINA.includes(wk) || chute) return;
    const forca = Math.min(1, (g.dmg || 0) / Math.max(20, e.maxHp * 0.35));
    const chance = G.frenzy > 0 ? 1 : 0.3 + forca * 0.5;
    if (Math.random() > chance) return;
    const cor = SG.corDe(e), alt = e.h * (0.42 + Math.random() * 0.14);
    e.corte = { dir, alt, cor, larg: Math.max(14, e.w * 0.9), alcance: 30 + Math.random() * 40 };
    SG.jato(G, e.cx(), e.feetY() - alt, dir, 1, cor); SG.jato(G, e.cx(), e.feetY() - alt, -dir, 0.6, cor);
    SG.pedacosDe(G, e.cx(), e.feetY() - alt, 6, cor, e.w * 0.6);
    if (V.fx) V.fx.hitStop = Math.max(V.fx.hitStop || 0, 0.07);
  };
  SG.instala = function () {
    if (SG._ok) return; SG._ok = true;
    const E0 = V.Enemy.prototype, P0 = V.Player.prototype;
    // golpe que fere: jato na direção do corte
    const tk = E0.take; E0.take = function (G2, dmg, fromX, atk) {
      const hp0 = this.hp; this._golpe = { atk, fromX, dmg, hp0 }; const r = tk.apply(this, arguments);
      if (SG.nivel && this.hp < hp0 && !this.def.puppet) {
        const perdeu = hp0 - this.hp, forca = Math.min(1, perdeu / Math.max(30, this.maxHp * 0.12)), dir = this.cx() < (fromX == null ? this.cx() + 1 : fromX) ? -1 : 1;
        SG.jato(G2, this.cx() - dir * Math.min(10, this.w * 0.2), this.y + this.h * 0.38, dir, forca, SG.corDe(this));
        // talho: o rastro do corte no corpo (lâmina) ou o baque (mão, chute), do tamanho do golpe
        const chute = atk && atk.def && atk.def.anim === 'kick', w = G2.weapon && G2.weapon(), lam = !chute && w && V.WEAPONS[w.id] && V.WEAPONS[w.id].kind !== 'improvised';
        if (SG.talhos.length < 12) SG.talhos.push({ x: this.cx(), y: this.y + this.h * (0.3 + Math.random() * 0.25), dir, r: 18 + forca * 34 + this.h * 0.12, lam: !!lam, t: 0, vida: 0.16 + forca * 0.08, ang: (Math.random() - 0.5) * 0.9, f: forca });
        if (forca > 0.6 && rnd() < 0.5) SG.mancha(G2, this.cx() + dir * 20, this.feetY(), 2.5 + forca * 2, SG.corDe(this));
      }
      return r;
    };
    // morte: jorro, pedaços e poça
    const di = E0.die; E0.die = function (G2) {
      const r = di.apply(this, arguments);
      if (SG.nivel && !this.def.puppet) {
        const cor = SG.corDe(this), gig = this.def.gigante || this.def.chefe, P = G2.player;
        const dir = this.cx() < P.x + P.w / 2 ? -1 : 1;
        SG.jato(G2, this.cx(), this.y + this.h * 0.4, dir, 1, cor); SG.jato(G2, this.cx(), this.y + this.h * 0.55, 0, gig ? 1 : 0.5, cor);
        SG.pedacosDe(G2, this.cx(), this.y + this.h * 0.5, gig ? 16 : 5 + ((rnd() * 4) | 0), cor, this.w);
        SG.poca(G2, this.cx(), this.feetY(), gig ? 9 : Math.max(3.5, Math.min(6.5, this.w / 14)), cor);
        if (Math.abs(this.cx() - (P.x + P.w / 2)) < 70) SG.respingaTela(gig ? 1 : 0.4);
        SG.talvezCorte(G2, this, dir);
      }
      return r;
    };
    // corpo cortado: desenha duas metades (a de cima voa e cai, a de baixo amolece)
    const dc = E0.drawCorpo; E0.drawCorpo = function (ctx, cam) {
      const c = this.corte; if (!c || !this.dead || !SG.nivel) return dc.call(this, ctx, cam);
      const t = this.deadT || 0, x = this.cx() - cam.x, yc = this.feetY() - cam.y - c.alt, st0 = this.state, dt0 = this.deadT;
      const ux = c.dir * Math.min(c.alcance, 150 * t), cai = Math.min(c.alt * 0.82, -90 * t + 420 * t * t), uy = Math.max(-40, cai);
      const rot = c.dir * Math.min(1.5, 2.6 * t), queda = Math.min(1, Math.max(0, t - 0.25) * 1.6);
      const desenha = (clipY0, clipY1, tx, ty, ang, px) => {
        ctx.save(); ctx.beginPath(); ctx.rect(0, clipY0, V.W, clipY1 - clipY0);
        ctx.translate(px + tx, yc + ty); ctx.rotate(ang); ctx.translate(-px, -yc);
        ctx.clip(); this.state = 'hurt'; this.deadT = 0; try { dc.call(this, ctx, cam); } finally { this.state = st0; this.deadT = dt0; }
        ctx.restore();
      };
      // metade de baixo: fica e tomba devagar
      desenha(yc, V.H + 400, 0, 0, -c.dir * 0.35 * queda, x);
      // metade de cima: voa para o lado do golpe e cai
      desenha(-400, yc, ux, uy, rot, x);
      // carne aberta no corte (as duas faces)
      const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (this.deadT > 6 ? Math.max(0, 1 - (this.deadT - 6) / 2) : 1);
      ctx.fillStyle = 'rgb(' + rgb(c.cor, 0.75) + ')';
      ctx.save(); ctx.translate(x, yc); ctx.rotate(-c.dir * 0.35 * queda); ctx.fillRect(-c.larg / 2, -2, c.larg, 4); ctx.restore();
      ctx.save(); ctx.translate(x + ux, yc + uy); ctx.rotate(rot); ctx.fillRect(-c.larg / 2, -2, c.larg, 4); ctx.restore();
      ctx.globalAlpha = a0;
    };
    // Zero ferido
    const pt = P0.take; P0.take = function (G2, dmg, fromX, opts) {
      const S = G2.S, hp0 = S.hp, r = pt.apply(this, arguments);
      if (SG.nivel && S.hp < hp0) {
        const perdeu = hp0 - S.hp, forca = Math.min(1, perdeu / Math.max(10, (S.maxHp || 100) * 0.18)), dir = fromX == null ? 0 : (this.x + this.w / 2 < fromX ? -1 : 1);
        SG.jato(G2, this.x + this.w / 2, this.y + this.h * 0.42, dir, forca * 0.8, COR.vermelho);
        if (forca > 0.5) SG.respingaTela(forca);
      }
      return r;
    };
    // sangramento (técnicas) e pegadas de sangue já existiam; aqui só o novo
    const up = V.fx.update; V.fx.update = function (dt, G2) { up(dt, G2); if (G2 && G2.room) SG.update(dt, G2); };
  };
})((window.V = window.V || {}));
