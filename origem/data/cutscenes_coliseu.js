window.V = window.V || {};
// Cenas da Equipe 6 (SUPERPROMPT 10, §8 e §9). Nenhuma delas é ilustração: não há arte do autor para estes
// momentos (o motor V.CUTSCENES só toca ilustrações), então elas acontecem DENTRO do jogo, com os atores e
// soldados que já existem, câmera dirigida, faixas de cinema e corte seco (src/aliados.js, AL.cena).
// V.CUTSCENES não ganha entradas aqui: quando o autor desenhar as pranchas, elas podem entrar como planos.
//
//  §9.1 Garganta do Sino (etapa 11): Rayden ensina mostrando. Golpe curto, chute, golpe e recuo; Zero
//       repete cada um antes da caçada. Gameplay, não cena: o jogador aprende fazendo.
//  §9.2 Setor Leste (etapas 34 a 36): Rayden encurralado e ferido (cena curta), a caminhada lenta (gameplay),
//       Rayden caído no caminho, Zero vai sozinho pedir ajuda, os soldados o buscam, quebram as pernas dele
//       como castigo por fraqueza e o levam para a enfermaria gritando (cena com corte no golpe). A fúria de
//       Zero fica acesa até a Primeira Centelha (etapa 38), que continua sendo o Frenesi do roteiro.
//  §8   Pátio da Fortaleza (etapa 102): Blade treina de verdade com dois soldados; para quando Zero chega,
//       conversa, e retoma depois.
// Público 16+: o peso vem do ritmo, do som e das reações. A tela fica preta no instante do golpe.
(function (V) {
  'use strict';
  const T = V.TILE, K = V.KINDS, EV = V.EVENTS, TK = V.TALK;
  const AL = () => V.aliados;
  // o texto de um envoltório inclui o de toda a corrente que ele envolve (auditorias que leem o código dos eventos)
  const cadeia = (f) => Function.prototype.toString.call(f) + (f && f.original ? '\n' + cadeia(f.original) : '');
  const marcaEnv = (w, orig) => { w.original = orig; w._mc = true; w.toString = () => Function.prototype.toString.call(w) + '\n' + cadeia(orig); return w; };

  // ---------- poses de cena para quem já existe (Rayden, Blade, soldados, mestre) ----------
  const ESTADO = { idle: 'idle', walk: 'patrol', windup: 'windup', strike: 'strike', special: 'strike', hurt: 'hurt', dead: 'dead' };
  V.desenhaPose = function (ctx, cam, e, npc) {
    if (e.cenaOculto) return true;
    const p = e.cenaPose; if (!p) return false;
    const n = V.NPCS[npc || e.npc]; if (!n) return false;
    const x = e.x - cam.x, y = e.y - cam.y, face = p.face || e.face || 1;
    if (p.tilt) { ctx.save(); ctx.translate(x, y); ctx.rotate(p.tilt * face); ctx.translate(-x, -y); }
    let ok = false;
    if (n.actor && V.art.hasActor && V.art.hasActor(n.actor)) { e.mem = e.mem || {}; ok = V.art.drawActor(n.actor, ctx, x, y, face, { pose: p.pose, t: e.t || 0, prog: p.prog || 0, dead: p.dead || 0, speed: p.speed || 40, h: n.ah || n.h, mem: e.mem, flash: p.flash || 0 }); }
    else if (n.spr) ok = V.art.drawStatic(n.spr, ctx, x, y, face, ESTADO[p.pose] || 'idle', e.t || 0, (p.prog || 0) * 0.5, p.flash || 0, p.dead || 0, { windup: 0.5 }, n.esc || 1);
    if (!ok) V.art.drawPuppet(ctx, n, x, y, face, p.pose === 'walk', e.t || 0);
    if (p.sangue) { ctx.fillStyle = 'rgba(130,16,16,0.85)'; ctx.fillRect(Math.round(x - 7), Math.round(y - 50), 12, 9); }
    if (p.tilt) ctx.restore();
    return true;
  };
  for (const k of ['companion', 'conversa', 'npc']) {
    const KK = K[k]; if (!KK || KK._pose) continue; KK._pose = true;
    const d0 = KK.draw;
    KK.draw = function (ctx, cam, G) { if (V.desenhaPose(ctx, cam, this)) return; return d0.call(this, ctx, cam, G); };
  }
  // figura de cena: alguém que só existe enquanto a cena dura (Rayden carregado, por exemplo)
  K.mc_figura = {
    make(d) { return { id: d.id, npc: d.npc, x: d.x, y: d.y, face: d.face || 1, t: 0, cenaPose: d.pose || { pose: 'idle' } }; },
    update(dt) { this.t += dt; },
    draw(ctx, cam) { V.desenhaPose(ctx, cam, this); },
  };
  const figura = (G, npc, x, y, face, pose) => { const e = V.makeEntity({ type: 'mc_figura', id: 'fig_' + npc + '_' + Math.random().toString(36).slice(2, 6), npc, x, y, face, pose }, G); G.ents.push(e); return e; };
  const ache = (G, id) => G.ents.find((e) => e.id === id);
  const comp = (G) => G.ents.find((e) => e.kind === 'companion' && e.npc === 'rayden');
  const somArq = (ref, v) => { if (V.audio && V.audio.som) V.audio.som(ref, v); };

  // =====================================================================================
  // §9.1 — Rayden ensina mostrando (Garganta do Sino, etapa 11, antes da primeira caçada)
  // =====================================================================================
  const LICOES = [
    { id: 'soco', fala: 'Golpe curto. Bate e não fica lá esperando.', pede: 'Agora você: dois socos curtos.', demo: ['windup', 'strike', 'idle', 'windup', 'strike', 'idle'] },
    { id: 'chute', fala: 'O chute empurra. É para quando ela chega perto demais.', pede: 'Um chute. Com força.', demo: ['idle', 'windup', 'special', 'special', 'idle', 'idle'] },
    { id: 'recua', fala: 'Bateu? Recua. Quando ela encolher, é o bote que vem.', pede: 'Golpeie e recue logo em seguida.', demo: ['windup', 'strike', 'recua', 'recua', 'idle', 'idle'] },
  ];
  K.licao_rayden = {
    make(d) { return { id: 'licao_rayden', x: 0, y: 0, i: 0, fase: 'demo', t: 0, socos: 0, chutes: 0, ultimo: null, golpeX: null, golpeT: -9, fim: d.fim, z: d.z, ok: false, x0: null }; },
    update(dt, G) {
      if (G.frozen() || this.ok) return;
      const R = comp(G), P = G.player, L = LICOES[this.i]; if (!R || !L) return;
      R.parado = true; this.t += dt;
      if (this.x0 == null) this.x0 = R.x;
      // ataque novo de Zero (soco ou chute)
      if (P.atk && P.atk !== this.ultimo) {
        this.ultimo = P.atk;
        if (this.fase === 'vez') { if (P.atk.kind === 'kick') this.chutes++; else this.socos++; this.golpeX = P.x; this.golpeT = this.t; this.golpeFace = P.face; }
      }
      if (this.fase === 'demo') {
        const passo = Math.min(L.demo.length - 1, Math.floor(this.t / 0.45)), pose = L.demo[passo];
        if (this.t < 0.05) { V.vida.fala(G, R, L.fala, 3.2); }
        const pz = this.t / 0.45 - passo;
        if (pose === 'recua') { R.cenaPose = { pose: 'walk', face: 1, speed: 120 }; R.x = this.x0 - Math.min(1, (this.t - 0.9) / 0.9) * 70; }
        else { R.cenaPose = { pose, face: 1, prog: pz }; if (pose === 'strike' && pz < 0.12 && V.audio) V.audio.play(L.id === 'chute' ? 'kick' : 'punch'); }
        if (this.t > L.demo.length * 0.45 + 0.4) { this.fase = 'vez'; this.t = 0; this.socos = 0; this.chutes = 0; this.golpeT = -9; R.cenaPose = null; R.x = this.x0; V.vida.fala(G, R, L.pede, 3); G.toast('Rayden: ' + L.pede); }
        return;
      }
      if (this.fase === 'vez') {
        R.face = P.x + P.w / 2 < R.x ? -1 : 1;
        let feito = false;
        if (L.id === 'soco') feito = this.socos >= 2;
        else if (L.id === 'chute') feito = this.chutes >= 1;
        else if (L.id === 'recua') feito = this.golpeX != null && this.t - this.golpeT < 1.8 && (this.golpeX - P.x) * (this.golpeFace || 1) >= 40;
        if (feito) { this.fase = 'bom'; this.t = 0; V.vida.fala(G, R, ['Isso.', 'Boa. Sem pensar demais.', 'Assim. Você aprende rápido.'][this.i], 1.8); if (V.audio) V.audio.play('ui'); G.S.flags['licao_' + L.id] = true; return; }
        if (this.t > 12) { this.fase = 'demo'; this.t = 0; V.vida.fala(G, R, 'De novo. Olha primeiro.', 1.6); }
        return;
      }
      if (this.fase === 'bom' && this.t > 1.4) {
        this.i++; this.fase = 'demo'; this.t = 0;
        if (this.i >= LICOES.length) {
          this.ok = true; this.gone = true; R.parado = false; R.cenaPose = null;
          G.S.flags.rayden_licao = true; G.giveXp(25, 'Lições de Rayden');
          if (this.fim) this.fim(G, this.z);
        }
      }
    },
    draw() {},
  };
  if (EV.pegadas_g && !EV.pegadas_g._mc) {
    const orig = EV.pegadas_g;
    EV.pegadas_g = function (G, z) {
      const f = G.S.flags;
      if (f.rayden_licao || f.presa_morta || !comp(G)) return orig(G, z);
      if (G.ents.some((e) => e.kind === 'licao_rayden')) return;
      G.say([{ who: 'Rayden', text: 'Espera. Antes de caçar, você vai ver. Depois vai fazer.' }, { who: 'Rayden', text: 'Fica aí. Olha as minhas mãos, não a minha cara.' }],
        () => G.ents.push(V.makeEntity({ type: 'licao_rayden', fim: (G2, z2) => orig(G2, z2), z }, G)));
    };
    marcaEnv(EV.pegadas_g, orig);
  }

  // =====================================================================================
  // §9.2 — Rayden encurralado, a caminhada, o pedido de ajuda e o castigo (etapas 34 a 36)
  // =====================================================================================
  const EMB = [['descarnado', -150], ['chorador', 120], ['descarnado', 230]];
  if (EV.rayden_ferido_ev && !EV.rayden_ferido_ev._mc) {
    const orig = EV.rayden_ferido_ev;
    EV.rayden_ferido_ev = function (G, e) {
      const f = G.S.flags; if (f.rayden_ferido) return;
      const R = comp(G); if (!R || !AL() || !AL().cena) return orig(G, e);
      f.rayden_ferido = true;
      R.parado = true;
      const rx = R.x, cria = [];
      AL().cena(G, [
        { d: 1.6, camX: () => rx, txt: 'O Ceifador cai. Das pedras atrás de Rayden saem mais três. Não vieram atrás de Zero.', som: 'growl',
          ini(G2) { for (const [kind, dx] of EMB) { const en = new V.Enemy({ kind, tx: Math.max(2, Math.min(G2.room.w - 3, Math.round((rx + dx) / T))), ty: 10, noGold: true }, G2); en.id = undefined; en.passive = true; en.state = 'notice'; en.surgindo = 0.5; en.face = en.cx() < rx ? 1 : -1; en.mcCerco = true; G2.ents.push(en); cria.push(en); } R.cenaPose = { pose: 'idle', face: -1 }; } },
        { d: 1.1, camX: () => rx, quem: 'Rayden', txt: 'Fica longe, Zero!',
          upd(G2, c, dt, k) { R.cenaPose = { pose: k < 0.5 ? 'windup' : 'strike', face: -1, prog: (k % 0.5) * 2 }; const a = cria[0]; if (a) { a.surgindo = 0; a.state = k > 0.55 ? 'hurt' : 'notice'; a.st = 0; if (k > 0.55 && !c.b2) { c.b2 = true; if (V.audio) V.audio.play('punch'); a.x -= 30; } } } },
        { d: 1.0, camX: () => rx,
          upd(G2, c, dt, k) { const a = cria[1]; if (a) { a.surgindo = 0; a.state = k < 0.6 ? 'windup' : 'strike'; a.st = k < 0.6 ? k * 0.7 : 0; }
            if (k > 0.65 && !c.b3) { c.b3 = true; R.cenaPose = { pose: 'hurt', face: -1, flash: 0.6, sangue: true }; G2.shake(0.4); if (V.audio) V.audio.play('hurt'); if (V.fx) V.fx.emit('blood', rx, R.y - 50, { n: 6 }); } } },
        { d: 1.1, camX: () => rx, txt: 'Ele resiste. Bate de volta. Outro golpe entra pelas costas.',
          upd(G2, c, dt, k) { R.cenaPose = { pose: k < 0.4 ? 'windup' : k < 0.7 ? 'strike' : 'hurt', face: 1, prog: k, sangue: true, flash: k > 0.7 ? 0.5 : 0 }; const a = cria[2]; if (a) { a.surgindo = 0; a.state = k > 0.5 ? 'strike' : 'windup'; a.st = 0.2; }
            if (k > 0.7 && !c.b4) { c.b4 = true; if (V.audio) V.audio.play('bite'); if (V.fx) V.fx.emit('blood', rx, R.y - 40, { n: 5 }); } } },
        { d: 0.7, preto: true, som: 'hurt', ini(G2) { G2.shake(0.6); } },
        { d: 1.8, txt: 'Rayden resiste até o braço não subir mais. Fica de joelhos na areia.', camX: () => rx,
          ini() { R.cenaPose = { pose: 'dead', dead: 0.3, face: 1, sangue: true }; } },
        { d: 1.2, camX: (G2) => G2.player.x, txt: 'Agora eles querem Zero.', ini() { for (const a of cria) { a.face = a.cx() < (V.game.player.x) ? 1 : -1; a.state = 'notice'; } } },
      ], (G2) => {
        for (const a of cria) { a.passive = false; a.surgindo = 0; a.go('chase'); a.lastSeenX = G2.player.x; }
        G2.S.flags.rayden_cercado = true;
        R.cenaPose = { pose: 'dead', dead: 0.3, face: 1, sangue: true };
        if (!G2.ents.some((x) => x.kind === 'mc_rayden_ctrl')) G2.ents.push(V.makeEntity({ type: 'mc_rayden_ctrl' }, G2));
      });
    };
    marcaEnv(EV.rayden_ferido_ev, orig);
  }
  // depois do cerco: matar os três, a caminhada lenta e o ponto onde Rayden não aguenta mais
  const QUEDA_TX = 55;
  K.mc_rayden_ctrl = {
    make() { return { id: 'mc_rayden_ctrl', x: 0, y: 0, t: 0, pausa: 0, andaT: 0 }; },
    update(dt, G) {
      const f = G.S.flags, R = comp(G), P = G.player;
      if (!R) return;
      if (f.punicao) { this.gone = true; return; }
      if (f.rayden_caiu) { if (!G.cena) { R.parado = true; R.x = QUEDA_TX * T; R.cenaPose = { pose: 'dead', dead: 0.45, face: -1, sangue: true }; } return; }
      if (G.frozen() || G.cena) return;
      if (!f.rayden_anda) {
        if (G.ents.some((e) => e.type === 'enemy' && e.mcCerco && !e.dead)) return;
        if (G.ents.some((e) => e.type === 'enemy' && !e.dead && e.state !== 'dormant' && Math.abs(e.cx() - P.x) < 500)) return;
        f.rayden_anda = true; G.advance(35);
        G.say([{ who: 'Rayden', text: 'Não é nada... Não olha assim.' }, { who: 'Rayden', text: 'Me leva de volta ao posto. Devagar. Se eu parar, você espera.' }], () => { R.cenaPose = null; });
        return;
      }
      // a caminhada: Rayden manca, para para respirar; Zero não vai mais rápido que ele nem o deixa para trás
      R.parado = true; this.t += dt;
      if (this.pausa > 0) { this.pausa -= dt; R.cenaPose = { pose: 'hurt', face: 1, sangue: true, tilt: 0.12 }; }
      else {
        this.andaT += dt; R.x += 44 * dt; R.face = 1; R.cenaPose = { pose: 'walk', face: 1, speed: 30, sangue: true, tilt: 0.14 };
        if (this.andaT > 4.2) { this.andaT = 0; this.pausa = 1.6; if (Math.random() < 0.6) V.vida.fala(G, R, ['Espera... só um pouco.', 'Tá tudo girando.', 'Não solta o meu braço.'][Math.floor(Math.random() * 3)], 1.6); }
      }
      if (V.fx && Math.random() < dt * 2) V.fx.emit('blood', R.x, R.y - 30, { n: 1 });
      const pc = P.x + P.w / 2;
      if (P.vx > 0 && pc > R.x + 20) P.x -= P.vx * dt * 0.55;            // passo de quem acompanha um ferido
      if (pc > R.x + 130) { P.x = R.x + 130 - P.w / 2; P.vx = 0; if (!this.avisou) { this.avisou = true; G.toast('Zero não deixa Rayden para trás.'); } }
      if (R.x >= QUEDA_TX * T) {
        f.rayden_caiu = true;
        AL().cena(G, [
          { d: 1.2, camX: () => R.x, ini() { R.cenaPose = { pose: 'hurt', face: 1, sangue: true, tilt: 0.2 }; }, som: 'land' },
          { d: 2.2, camX: () => R.x, quem: 'Rayden', txt: 'Não dá mais. As pernas não obedecem.', ini() { R.cenaPose = { pose: 'dead', dead: 0.45, face: -1, sangue: true }; } },
          { d: 2.6, camX: () => R.x, quem: 'Rayden', txt: 'Vai. O posto é logo ali. Chama alguém. Eu espero aqui.' },
        ], () => G.toast('Peça ajuda no Posto Fozag do Leste.'));
      }
    },
    draw() {},
  };
  // voltar ao Observatório depois da queda: Rayden continua sentado na pedra
  const reposRayden = (G) => {
    const f = G.S.flags; if (!G.room || G.room.id !== 'observatorio') return;
    if ((f.rayden_cercado && !f.punicao) && !G.ents.some((x) => x.kind === 'mc_rayden_ctrl')) G.ents.push(V.makeEntity({ type: 'mc_rayden_ctrl' }, G));
  };

  // o pedido de ajuda: Zero chega sozinho
  const N11feita = (G) => !V.MISSOES || !V.MISSOES.N11 || (V.missoes && V.missoes.estado(G.S, 'N11') === 'feita');
  if (EV.chegada_posto && !EV.chegada_posto._mc) {
    const orig = EV.chegada_posto;
    EV.chegada_posto = function (G, z) {
      const f = G.S.flags;
      if (!f.rayden_caiu || f.punicao) return orig(G, z);
      G.advance(35);
      if (V.missoes && V.MISSOES && V.MISSOES.N11 && V.missoes.estado(G.S, 'N11') === 'nova') V.missoes.inicia(G, 'N11');
      G.say([{ text: 'Zero entra no posto sozinho. Atrás dele, na trilha, Rayden ficou sentado contra a pedra.' }, { text: 'Pano. Bandagem. Qualquer coisa. A porta da enfermaria fica no fundo do pátio.' }]);
    };
    marcaEnv(EV.chegada_posto, orig);
  }
  EV.mc_n11_fim = function (G) {
    if (G.S.flags.rayden_caiu) G.say([{ text: 'Tudo lacrado. Nada para ele.' }, { text: 'Resta pedir. O Mestre está no pátio.' }]);
    else G.say([{ text: 'Tudo lacrado. Nada para ele.' }, { who: 'Rayden', text: 'Fala com o mestre. Eu aguento.' }]);
  };
  if (TK.mestre_posto && !TK.mestre_posto._mc) {
    const orig = TK.mestre_posto;
    TK.mestre_posto = function (G, ent) {
      const f = G.S.flags;
      if (!f.rayden_caiu || f.punicao) return orig(G, ent);
      if (!N11feita(G)) {
        if (V.missoes && V.missoes.estado(G.S, 'N11') === 'nova') V.missoes.inicia(G, 'N11');
        G.say([{ who: 'Mestre Fozag', text: 'Fila. Ninguém fala comigo de mãos vazias.' }, { text: 'A enfermaria. Zero procura lá primeiro.' }]);
        return;
      }
      V.mcCenaCastigo(G);
    };
    marcaEnv(TK.mestre_posto, orig);
  }
  // a cena do castigo: corte seco no golpe; o som e as reações carregam o resto
  V.mcCenaCastigo = EV.mc_castigo_rayden = function (G) {
    const g1 = ache(G, 'guarda1'), g2 = ache(G, 'guarda2'), m = ache(G, 'mestre1'), P = G.player;
    if (!g1 || !g2 || !m || !AL()) return;
    const casa1 = g1.x, casa2 = g2.x, portaX = 40 * T, mx = m.x;
    let ray = null;
    const anda = (e, x0, x1, k, face) => { e.x = x0 + (x1 - x0) * k; e.cenaPose = { pose: 'walk', face, speed: 60 }; };
    let gritoT = 0;
    AL().cena(G, [
      { d: 2.4, camX: () => mx - 60, quem: 'Zero', txt: 'Rayden caiu na trilha. Está sangrando. Precisa de ajuda.' },
      { d: 2.2, camX: () => mx - 60, quem: 'Mestre Fozag', txt: 'Um exilado caído no caminho. Tragam.' },
      { d: 2.4, camX: () => (g1.x + g2.x) / 2, txt: 'Dois soldados saem pelo portão, sem pressa.',
        upd(G2, c, dt, k) { anda(g1, casa1, 30, k, -1); anda(g2, casa2, 50, k, -1); }, },
      { d: 1.4, preto: true, txt: 'Pouco depois.', ini() { g1.cenaOculto = true; g2.cenaOculto = true; } },
      { d: 3.4, camX: () => g1.x, txt: 'Voltam arrastando Rayden pelos braços. Os pés dele riscam a areia.',
        ini(G2) { g1.cenaOculto = false; g2.cenaOculto = false; ray = figura(G2, 'rayden', 60, g1.y, 1, { pose: 'hurt', face: 1, sangue: true, tilt: 0.35 }); },
        upd(G2, c, dt, k) { const x = 60 + (mx - 110 - 60) * k; g1.x = x - 34; g2.x = x + 34; g1.cenaPose = { pose: 'walk', face: 1, speed: 40 }; g2.cenaPose = { pose: 'walk', face: 1, speed: 40 }; if (ray) ray.x = x; } },
      { d: 2.6, camX: () => mx - 60, quem: 'Mestre Fozag', txt: 'Fraqueza não é permitida. Quem se fere por outro falhou duas vezes.',
        ini() { g1.cenaPose = { pose: 'idle', face: 1 }; g2.cenaPose = { pose: 'idle', face: -1 }; if (ray) ray.cenaPose = { pose: 'dead', dead: 0.5, face: 1, sangue: true }; } },
      { d: 2.4, camX: () => mx - 60, quem: 'Mestre Fozag', txt: 'Exilado que não para de pé não precisa das pernas. As duas.' },
      { d: 1.8, vermelho: true, camX: () => (ray ? ray.x : mx), quem: 'Rayden', txt: 'Zero... não olha.', som: 'heart',
        upd(G2, c, dt, k) { g1.cenaPose = { pose: 'windup', face: 1, prog: k }; } },
      { d: 0.45, preto: true, som: 'sfx/ossos', vol: 1, ini(G2) { G2.shake(0.7); } },
      { d: 0.9, preto: true, som: 'sfx/grito_npc', vol: 1, txt: 'Um grito.' },
      { d: 0.45, preto: true, som: 'sfx/ossos', vol: 1, ini(G2) { G2.shake(0.7); } },
      { d: 1.3, preto: true, som: 'sfx/grito_npc', vol: 1, txt: 'O grito não para.' },
      { d: 3.6, vermelho: true, camX: () => (ray ? ray.x : mx), txt: 'Levam Rayden para a enfermaria. Ele grita o caminho inteiro.',
        ini() { if (ray) ray.cenaPose = { pose: 'hurt', face: 1, sangue: true, tilt: 0.45 }; g1.cenaPose = { pose: 'walk', face: 1 }; g2.cenaPose = { pose: 'walk', face: 1 }; gritoT = 0; },
        upd(G2, c, dt, k) { const x0 = mx - 110, x = x0 + (portaX - x0) * k; g1.x = x - 34; g2.x = x + 34; if (ray) ray.x = x; gritoT -= dt; if (gritoT <= 0) { gritoT = 1.1; somArq('sfx/grito_npc', 0.9 - k * 0.5); } } },
      { d: 0.9, camX: () => portaX, som: 'door', ini() { g1.cenaOculto = true; g2.cenaOculto = true; if (ray) ray.gone = true; } },
      { d: 3.0, vermelho: true, camX: (G2) => G2.player.x, txt: 'Zero não desvia o olhar. As mãos fecham sozinhas. Uma coisa quente sobe pelo peito, e não tem nome.', som: 'heart' },
      { d: 2.0, vermelho: true, camX: (G2) => G2.player.x, quem: 'Mestre Fozag', txt: 'Volta para a fila, Sujeito.' },
    ], (G2) => {
      for (const [e, x] of [[g1, casa1], [g2, casa2]]) { e.x = x; e.cenaPose = null; e.cenaOculto = false; }
      if (ray) ray.gone = true;
      const f = G2.S.flags; f.punicao = true; f.furia_zero = true; f.rayden_castigo_visto = true; G2.advance(36);
      if (!G2.ents.some((e) => e.id === 'katares') && !G2.S.picked.katares) G2.ents.push(V.makeEntity({ type: 'item', id: 'katares', item: 'katares_rayden', tx: Math.round((mx - 110) / T), ty: 10, step: 37, story: true, onPick: 'centelha', label: 'Katares de Rayden' }, G2));
      G2.toast('No chão, onde arrastaram Rayden, ficaram as katares dele.');
    });
  };

  // =====================================================================================
  // §8 — Blade treinando de verdade no Pátio da Fortaleza (etapa 102)
  // =====================================================================================
  // ciclo de trocas: quem ataca, quem defende, quanto anda. Blade mostra as técnicas da idade dele
  // (golpe duplo das lâminas curtas, a Brincadeira Mortal: finge o erro e entra por baixo).
  const CICLO = [
    { d: 1.3, b: 'windup', s3: 'idle', s4: 'idle', bdx: 0 },
    { d: 0.5, b: 'strike', s3: 'hurt', s4: 'idle', bdx: 14, alvo: 's3', som: 'hit' },
    { d: 0.9, b: 'idle', s3: 'windup', s4: 'idle', bdx: 0 },
    { d: 0.5, b: 'walk', s3: 'strike', s4: 'idle', bdx: -26, som: 'swing' },          // esquiva para trás
    { d: 1.0, b: 'windup', s3: 'idle', s4: 'windup', bdx: 0, vira: 1 },
    { d: 0.6, b: 'special', s3: 'idle', s4: 'hurt', bdx: 22, alvo: 's4', som: 'hit', fala: 'Brincadeira Mortal.' },   // finge o erro e entra
    { d: 0.9, b: 'idle', s3: 'idle', s4: 'strike', bdx: -10, som: 'parry' },
    { d: 0.8, b: 'walk', s3: 'walk', s4: 'idle', bdx: 0, volta: true },
  ];
  K.treino_blade = {
    make() { return { id: 'treino_blade', x: 0, y: 0, estado: 'treina', i: 0, t: 0, retomado: false, conversou: false, ok: false }; },
    update(dt, G) {
      const b = ache(G, 'blade_fort'), s3 = ache(G, 'sold_f3'), s4 = ache(G, 'sold_f4'), P = G.player;
      if (!b || !s3 || !s4) return;
      if (!this.ok) { this.ok = true; this.casaB = b.x; this.casa3 = s3.x; this.casa4 = s4.x; }
      if (G.frozen() || G.cena) return;
      const dist = Math.abs(P.x + P.w / 2 - b.x);
      if (this.estado === 'treina' && dist < 230 && !this.retomado) { this.estado = 'pausa'; this.t = 0; V.vida.fala(G, s3, 'Alto. Visita.', 1.4); }
      if (this.estado === 'pausa' && this.conversou) { this.estado = 'treina'; this.retomado = true; this.i = 0; this.t = 0; V.vida.fala(G, b, 'De novo. Do começo.', 1.6); }
      if (this.retomado && dist > 380) { this.retomado = false; this.conversou = false; }
      this.trocas = this.trocas || 0;
      if (this.estado === 'pausa') {
        // param naturalmente: voltam para o lugar, baixam as armas, Blade olha para Zero
        for (const [e, x] of [[b, this.casaB], [s3, this.casa3], [s4, this.casa4]]) { e.x += V.clamp(x - e.x, -80 * dt, 80 * dt); }
        b.cenaPose = { pose: Math.abs(b.x - this.casaB) > 2 ? 'walk' : 'idle', face: P.x < b.x ? -1 : 1 };
        s3.cenaPose = { pose: 'idle', face: 1 }; s4.cenaPose = { pose: 'idle', face: -1 };
        return;
      }
      this.t += dt;
      const c = CICLO[this.i], k = Math.min(1, this.t / c.d), viraB = c.vira ? 1 : -1;
      const faceB = this.i >= 4 && this.i <= 6 ? 1 : -1;    // primeiro contra o soldado da esquerda, depois contra o da direita
      if (c.volta) { b.x += V.clamp(this.casaB - b.x, -60 * dt, 60 * dt); s3.x += V.clamp(this.casa3 - s3.x, -40 * dt, 40 * dt); }
      else b.x = V.clamp(b.x + c.bdx * faceB * dt / c.d, this.casaB - 60, this.casaB + 60);
      b.cenaPose = { pose: c.b, face: faceB, prog: k, speed: 90 };
      s3.cenaPose = { pose: c.s3, face: 1, prog: k, speed: 60 }; s4.cenaPose = { pose: c.s4, face: -1, prog: k, speed: 60 };
      if (c.alvo === 's3' && c.s3 === 'hurt') s3.x = this.casa3 - 10 * Math.sin(k * Math.PI);
      if (c.alvo === 's4' && c.s4 === 'hurt') s4.x = this.casa4 + 10 * Math.sin(k * Math.PI);
      if (this.t >= c.d) {
        this.t = 0; this.i = (this.i + 1) % CICLO.length; this.trocas++;
        const n = CICLO[this.i];
        const perto = dist < 700;
        if (n.som && perto && V.audio) V.audio.play(n.som);
        if (n.fala && perto && Math.random() < 0.5) V.vida.fala(G, b, n.fala, 1.3);
        void viraB;
      }
    },
    draw() {},
  };
  if (TK.blade_fort && !TK.blade_fort._mc) {
    const orig = TK.blade_fort;
    TK.blade_fort = function (G, ent) {
      const r = orig(G, ent), tr = G.ents.find((e) => e.kind === 'treino_blade');
      if (tr) {
        tr.estado = 'pausa';
        const marca = () => { tr.conversou = true; };
        if (G.dialog) { const cb = G.dialog.cb; G.dialog.cb = () => { if (cb) cb(); marca(); }; } else marca();
      }
      return r;
    };
    marcaEnv(TK.blade_fort, orig);
  }
  // Blade não fica de cara para Zero durante o treino (a conversa genérica vira o rosto para o jogador)
  const R = V.ROOMS;
  if (R && R.fort_a && !R.fort_a.entities.some((e) => e.type === 'treino_blade')) R.fort_a.entities.push({ type: 'treino_blade', id: 'treino_blade', tx: 44, ty: 10 });
  // Rayden do posto: depois de cair na trilha, ele não entra com Zero (vem trazido pelos soldados)
  if (R && R.posto_leste) { const c = R.posto_leste.entities.find((e) => e.type === 'companion'); if (c && !c.ate) c.ate = 'rayden_caiu'; }
  if (R && R.c1_enfermaria) { const r = R.c1_enfermaria.entities.find((e) => e.id === 'c1_rayden_enf'); if (r && r.se && !r.se.semFlag2) { r.se = { flag: 'rayden_ferido', semFlag: ['punicao', 'rayden_caiu'] }; } }

  const instala = () => {
    if (V.MISSOES && V.MISSOES.N11) V.MISSOES.N11.recompensa = [{ xp: 20 }, { evento: 'mc_n11_fim' }];
    if (V.estado) V.estado.on('entrou', (G) => reposRayden(G));
  };
  if (V.aliados && V.aliados.registra) V.aliados.registra(instala); else instala();
})(window.V);
