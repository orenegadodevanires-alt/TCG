(function (V) {
  'use strict';
  // Arte: sprites de Zero (recortados das sheets fornecidas) + arte procedural original
  // para cenários, criaturas, objetos e NPCs (substitutos de produção, marcados como tais).
  const A = (V.art = { zero: {}, ready: false });
  const T = V.TILE;

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }

  // ---------- Zero ----------
  A.load = function () {
    const jobs = [];
    for (const name in V.ATLAS) {
      A.zero[name] = V.ATLAS[name].frames.map((f) => {
        const img = new Image();
        jobs.push(new Promise((res) => { img.onload = res; img.onerror = res; }));
        img.src = 'assets/zero/' + f.file;
        return { img, ax: f.ax, ay: f.ay, w: f.w, h: f.h };
      });
    }
    jobs.push(A.loadMenu()); jobs.push(A.loadLobo()); jobs.push(A.loadBestiario()); jobs.push(A.loadSoldados()); jobs.push(A.loadZero2()); jobs.push(A.loadActors()); jobs.push(A.loadProps()); jobs.push(A.loadBgs()); jobs.push(A.loadTiles());
    return Promise.all(jobs).then(() => { A.ready = true; });
  };

  // ---------- menu principal: fundo novo, logo do jogo e da Alien Gang. Games ----------
  A.menu = {};
  A.loadMenu = function () {
    const jobs = [];
    for (const [k, f] of [['fundo', 'fundo.jpg'], ['logo', 'logo.png'], ['ag', 'aliengang.png']]) {
      const img = new Image(); jobs.push(new Promise((r) => { img.onload = r; img.onerror = r; })); img.src = 'assets/menu/' + f; A.menu[k] = img;
    }
    return Promise.all(jobs);
  };

  // ---------- Lobo Demônio (sprites fornecidos) ----------
  A.lobo = {};
  A.loadLobo = function () {
    const jobs = [];
    for (const name in (V.LOBO || {})) {
      A.lobo[name] = V.LOBO[name].frames.map((f) => {
        const img = new Image();
        jobs.push(new Promise((res) => { img.onload = res; img.onerror = res; }));
        img.src = 'assets/lobo/' + f.file;
        return { img, ax: f.ax, ay: f.ay, w: f.w, h: f.h };
      });
    }
    return Promise.all(jobs);
  };
  // ---------- Bestiário (sheets fornecidas) ----------
  A.bes = {};
  A.loadBestiario = function () {
    const jobs = [];
    const all = Object.assign({}, V.BESTIARY || {}, V.BESTIARY2 || {});
    // animações fluidas (tools/interpola.py): o dobro de quadros, com o quadro do meio feito por fluxo óptico.
    // Os índices de golpe (windup, strike, recover, hurt) dobram junto; os originais continuam nas pastas antigas.
    const FL = V.BESTIARY_FLUIDO || {};
    // folhas v2 (AutoSprite, 09/12/2026): quadros reais, sem interpolação; índices de golpe já no número certo
    for (const k in FL) if (FL[k] && FL[k].v2 && !all[k]) all[k] = {};
    for (const kind in all) {
      const fl = FL[kind] && FL[kind].walk ? FL[kind] : null, d = fl ? Object.assign({}, all[kind], fl) : all[kind];
      let cfg = d.cfg;
      if (fl && !fl.v2 && cfg) { const na = (d.attack || []).length, dob = (L) => { const o = []; for (const i of L) for (const j of [2 * i, 2 * i + 1]) if (j < na && !o.includes(j)) o.push(j); return o; }; cfg = Object.assign({}, cfg); for (const k of ['windup', 'strike', 'recover']) if (cfg[k]) cfg[k] = dob(cfg[k]); if (cfg.hurt != null) cfg.hurt = 2 * cfg.hurt; }
      // fluidez (09/12): nas folhas v2 a volta do golpe usa todos os quadros que sobram depois do impacto. Nas
      // antigas, não: alguns quadros finais foram pulados de propósito (ex.: o respingo do Ceifador)
      if (fl && fl.v2 && cfg && cfg.strike && cfg.strike.length && (d.attack || []).length) {
        const na = d.attack.length, ini = Math.max(...cfg.strike) + 1;
        if (ini < na) { cfg = Object.assign({}, cfg); cfg.recover = []; for (let i = ini; i < na; i++) cfg.recover.push(i); }
      }
      A.bes[kind] = { cfg, mul: fl ? (fl.v2 ? (fl.mul || 1) : 2) : 1, v2: !!(fl && fl.v2), scfg: d.scfg || null };
      const dir = fl ? 'assets/bestiario_fluido/' : (V.BESTIARY2 && V.BESTIARY2[kind]) ? 'assets/bestiario2/' : 'assets/bestiario/';
      // 'special': clipe próprio do golpe especial (10/12), tocado por src/especiais.js no lugar das poses do ataque
      for (const an of ['idle', 'walk', 'attack', 'hurt', 'die', 'special']) {
        if (!d[an]) continue;
        A.bes[kind][an] = d[an].map((f) => {
          const img = new Image(), url = dir + f.file;
          // no celular, com mil e tantos pedidos de uma vez, algum falha: tenta de novo (até 3 vezes) em vez de
          // deixar a criatura sem folha (ela caía no desenho provisório de código, 18/11)
          jobs.push(new Promise((res) => { let n = 0; img.onload = res; img.onerror = () => { if (n++ < 3) setTimeout(() => { img.src = url + '?r=' + n; }, 300 * n); else res(); }; }));
          img.src = url;
          return { img, ax: f.ax, ay: f.ay, w: f.w, h: f.h };
        });
      }
    }
    return Promise.all(jobs);
  };
  // ---------- Personagens, soldados e NPCs (Equipe 3, 11/11/2026) ----------
  // Folhas novas (tools/build_actors_novos.py): cada personagem tem animações quadro a quadro
  // (idle, walk, run, talk, wave, block, hit, death, golpes e especiais) em assets/{actors,soldados,npcs}/<chave>/.
  // As APIs antigas continuam: drawActor (V.ACTORS) e drawStatic (V.SOLDADOS, V.NPCSPR). Quem não tem 'anims'
  // (zero10, da Equipe 1) segue pelo caminho antigo de tira única animada por faixas.
  // Escala (prompt 8): cada chave tem 'alt' (altura de desenho em px; Zero aos 6 = 96, aos 10 = 103).
  A.act = {};
  A.stat = {};
  A._ent = null;          // entidade sendo desenhada (os draw das entidades são embrulhados em A.instalaElenco)
  // Memória (Android): as ~200 folhas novas somam ~250 MB decodificadas. Só o idle de cada personagem carrega no
  // início; as outras animações daquele personagem são pedidas na primeira vez que ele aparece na tela (e ficam).
  // Enquanto a folha pedida não chegou, desenhaNovo usa o idle no lugar (sem buraco, sem travar).
  const IDLE = /^(idle|idle_right)$/;
  function carregaAnims(dir, d, jobs) {
    const an = {}; let pedido = false;
    const pedeTudo = () => { if (pedido) return; pedido = true; for (const k in an) void an[k].img; };
    Object.defineProperty(an, '_pede', { value: pedeTudo, enumerable: false });
    for (const nome in d.anims) {
      const e = d.anims[nome], ent = { e, tint: null, _img: null };
      const cria = () => { if (!ent._img) { ent._img = new Image(); ent._img.src = dir + e.file; } return ent._img; };
      Object.defineProperty(ent, 'img', { get() { pedeTudo(); return cria(); }, enumerable: true });
      if (IDLE.test(nome) || Object.keys(d.anims).length === 1) { const im = cria(); jobs.push(new Promise((r) => { im.onload = r; im.onerror = r; })); }
      an[nome] = ent;
    }
    return an;
  }
  function carregaPose(dir, d, jobs, alvo) {
    const img = new Image();
    jobs.push(new Promise((r) => {
      img.onload = () => {     // compatibilidade: quem lê a ilustração inteira (silhuetas das vistas) recebe o quadro parado
        if (alvo && !d.frames) { d.frames = [{ x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight, ax: img.naturalWidth / 2, ay: img.naturalHeight }]; d.poses = { idle: [0] }; }
        r();
      };
      img.onerror = r;
    }));
    img.src = dir + d.pose; return img;
  }
  A.loadActors = function () {
    const jobs = [];
    for (const k in (V.ACTORS || {})) {
      const d = V.ACTORS[k], por = new Image();
      if (d.portrait) por.src = 'assets/actors/' + d.portrait;
      if (d.anims) { A.act[k] = { d, img: carregaPose('assets/actors/', d, jobs, true), por, an: carregaAnims('assets/actors/', d, jobs), novo: true }; continue; }
      const img = new Image();
      jobs.push(new Promise((r) => { img.onload = r; img.onerror = r; })); img.src = 'assets/actors/' + d.file;
      A.act[k] = { d, img, por, tint: null };
    }
    A.instalaElenco();
    return Promise.all(jobs);
  };
  A.hasActor = (k) => !!(A.act[k] && A.act[k].img.naturalWidth);
  A.portrait = (k) => { const a = A.act[k]; return a && a.por.naturalWidth ? a.por : null; };
  function actTint(a) {
    if (!a.tint) { const c = document.createElement('canvas'); c.width = a.img.naturalWidth; c.height = a.img.naturalHeight; const g = c.getContext('2d'); g.drawImage(a.img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff3a22'; g.fillRect(0, 0, c.width, c.height); a.tint = c; }
    return a.tint;
  }
  function warpFrame(ctx, img, f, k, w) {   // desenha o quadro f em faixas; w: {sway, breath, stride, t}
    const SL = 6, n = Math.ceil(f.h / SL);
    for (let i = 0; i < n; i++) {
      const sy = f.y + i * SL, sh = Math.min(SL, f.y + f.h - sy); if (sh <= 0) break;
      const u = Math.max(0, (f.ay - (i * SL + sh / 2)) / Math.max(1, f.ay));     // 0 nos pés, 1 no topo
      let dx = w.sway * u * u + (u < 0.46 ? w.stride * (0.46 - u) / 0.46 : 0);
      let dy = -w.breath * Math.max(0, u - 0.35);
      ctx.drawImage(img, f.x, sy, f.w, sh + 0.6, (-f.ax + dx) * k, (i * SL - f.ay + dy) * k, f.w * k, (sh + 0.6) * k);
    }
  }

  // ---- escolha da animação e do quadro ----
  const ES = () => V.especiais;
  const MOVE = { patrol: 1, chase: 1, search: 1, flee: 1, espreita: 1 };
  function memDe(ent, st) { const m = st && st.mem ? st.mem : ent ? (ent._el = ent._el || {}) : {}; if (m.ph == null) m.ph = Math.random() * 3; return m; }
  // quem fala na caixa de diálogo agora é esta entidade?
  function falando(ent) {
    const G = V.game; if (!G || !G.dialog || !ent) return false;
    const L = G.dialog.lines && G.dialog.lines[G.dialog.i], who = L && L.who; if (!who) return false;
    const n = (V.NPCS && V.NPCS[ent.npc]) || {}, nm = ent.nome || n.name || (ent.def && ent.def.name); if (!nm) return false;
    if (!(who === nm || nm.indexOf(who + ',') === 0 || nm.indexOf(who + ' ') === 0 || who.indexOf(nm) === 0)) return false;
    const P = G.player; return !P || Math.abs(P.x + P.w / 2 - ent.x) < 420;
  }
  // um só quadro de uma animação; i em [0, n)
  const quadro = (an, i) => { const fr = an.e.frames; return fr[Math.max(0, Math.min(fr.length - 1, i | 0))]; };
  const laco = (an, t, vel) => Math.floor(t * an.e.fps * (vel || 1)) % an.e.n;
  const umaVez = (an, dt, vel) => Math.min(an.e.n - 1, Math.floor(Math.max(0, dt) * an.e.fps * (vel || 1)));
  // golpe por progresso: preparo até o quadro de impacto, golpe logo depois dele, recuperação até o fim
  function golpe(an, fase, p) {
    const n = an.e.n, imp = an.e.imp != null ? an.e.imp : Math.floor(n * 0.45), p1 = V.clamp(p, 0, 0.999);
    if (fase === 'windup') return Math.floor(p1 * imp);
    const fim = Math.min(n - 1, imp + Math.max(1, Math.round((n - imp) * 0.3)));
    if (fase === 'strike') return imp + Math.floor(p1 * (fim - imp + 1));
    return Math.min(n - 1, fim + Math.floor(p1 * (n - fim)));
  }
  // marca o início de uma fase (golpes, dano, aceno) para animações que tocam uma vez
  function marca(mem, chave, t) { if (mem.fase !== chave) { mem.fase = chave; mem.t0 = t; if (chave === 'windup' || chave === 'sp_wind') mem.atk = (mem.atk || 0) + 1; } return t - mem.t0; }
  function animEsp(an, pap, ent, s) {   // técnica em curso (V.ESPECIAIS) ou especial antigo (def.sp, só em sp_wind/sp_act)
    const es = ES(), inst = es && ent && ent.espInst && !ent.espInst.fim && es.folha(ent.espInst);
    if (inst) { const id = inst.id || (inst.def && inst.def.id); const m = pap.esp && pap.esp[id]; if (inst.post || m === 'block') return an.block ? 'block' : null; if (m && an[m]) return m; }
    if (!inst && s !== 'sp_wind' && s !== 'special') return null;     // curSp fica gravado depois do especial: não vale para golpes comuns
    const sp = ent && ent.curSp; const m = sp && pap.sp && (pap.sp[sp.type] || pap.sp['*']);
    if (m && an[m]) return m;
    if (inst && pap.sp && an[pap.sp['*']]) return pap.sp['*'];
    return null;
  }
  // ---- caminhada e fuga dos NPCs (Equipe D, Operação 08, 12/11/2026) ----
  // Velocidade e distância reais pelo deslocamento da entidade entre um desenho e o seguinte (ent.x no mundo =
  // px de tela, sem zoom). Saltos grandes (porta, troca de sala, voltar à tela) não contam. null = sem entidade.
  function deslocamento(ent, mem, t) {
    if (!ent || typeof ent.x !== 'number') return null;
    const dx = mem.lx == null ? 0 : ent.x - mem.lx, dt = mem.lt == null ? 0 : t - mem.lt;
    mem.lx = ent.x; mem.lt = t;
    if (Math.abs(dx) > 60 || dt < 0 || dt > 0.5) return mem.v || 0;
    mem.dist = (mem.dist || 0) + Math.abs(dx);
    if (dt > 0) mem.v = mem.v == null ? Math.abs(dx) / dt : mem.v * 0.5 + 0.5 * Math.abs(dx) / dt;
    return mem.v || 0;
  }
  // fugindo de monstro: figurante com medo (src/rotinas.js), personagem da história recuando, estado 'flee'
  function temMedo(ent, s) { return s === 'flee' || !!(ent && (ent.medo || (ent._rtSusto && !ent._rtSusto.volta))); }
  // pressa sem medo: a caminhada acompanha até ~1,1 altura do corpo por segundo (onde gente de verdade passa a
  // correr); acima disso a passada vira corrida (a folha de fuga, a única corrida dos NPCs)
  const PASSO_MAX = 1.1;
  A.temMedo = temMedo;
  // devolve { an: nome da animação, i: quadro } ou null; s: estado lógico (idle, walk, windup, strike, recover, hurt, dead, special...)
  function escolhe(d, an, s, ent, mem, o) {
    const pap = d.papeis || {}, t = o.t || 0, atk = (ent && ent.def && ent.def.attack) || o.atk || null;
    // só as folhas medidas (walk com 'passo': NPCs) usam o deslocamento real; inimigos seguem por vx como antes
    const mov = an.walk && an.walk.e.passo ? deslocamento(ent, mem, t) : null;
    const ataques = (pap.ataques || []).filter((x) => an[x]);
    if (s === 'dead') {
      if (ent && ent.def && ent.def.rende && an.hit) return { an: 'hit', i: umaVez(an.hit, marca(mem, 'rende', t), 1.2) };
      if (an.death) { const dt = ent && ent.deadT != null ? ent.deadT : (o.dead || 0) / 2.2; return { an: 'death', i: umaVez(an.death, dt, 1.25) }; }
    }
    // no ar (Rayden e companheiros seguindo o salto de Zero): a folha de pulo pelo progresso do salto (subida -> queda)
    if (s === 'jump' && an.jump) return { an: 'jump', i: Math.min(an.jump.e.n - 1, Math.floor(V.clamp(o.prog || 0, 0, 0.999) * an.jump.e.n)) };
    // aparo de Kael e posturas: defesa
    if (ent && ent.def && ent.def.parry && ent.parryCd > ent.def.parry - 0.45 && an.block) return { an: 'block', i: golpe(an.block, 'strike', 1 - (ent.parryCd - (ent.def.parry - 0.45)) / 0.45) };
    const espN = (s === 'windup' || s === 'strike' || s === 'recover' || s === 'special' || s === 'sp_wind') && ent ? animEsp(an, pap, ent, s) : null;
    if (espN) {
      const es = ES(), inst = ent.espInst && !ent.espInst.fim && es && es.folha(ent.espInst);
      let p;
      if (inst && inst.def) { const D = inst.def, tot = (D.prep || 0.4) + (D.exec || 0.3) + (D.rec || 0.4); p = (inst.t || 0) / Math.max(0.05, tot); }
      else if (s === 'sp_wind') p = 0.45 * V.clamp((ent.st || 0) / Math.max(0.05, (ent.curSp && ent.curSp.windup) || 0.5), 0, 1);
      else p = 0.45 + 0.55 * V.clamp((ent.st || 0) / 0.5, 0, 1);
      if (espN === 'block') return { an: 'block', i: Math.min(an.block.e.n - 1, Math.floor(V.clamp(p, 0, 1) * an.block.e.n)) };
      return { an: espN, i: Math.min(an[espN].e.n - 1, Math.floor(V.clamp(p, 0, 0.999) * an[espN].e.n)) };
    }
    if ((s === 'windup' || s === 'strike' || s === 'recover' || s === 'sp_wind') && ataques.length) {
      if (s === 'windup' || s === 'sp_wind') marca(mem, 'windup', t); else mem.fase = s;
      const nome = ataques[(mem.atk || 0) % ataques.length], A1 = an[nome];
      const dur = s === 'strike' ? (atk ? atk.active : 0.2) : s === 'recover' ? (atk ? atk.recover : 0.6) : (atk ? atk.windup : 0.5);
      const p = ent ? (ent.st || 0) / Math.max(0.01, dur) : (o.prog || 0);
      return { an: nome, i: golpe(A1, s === 'sp_wind' ? 'windup' : s, p) };
    }
    if (s === 'special') { const m = pap.sp && pap.sp['*']; if (m && an[m]) return { an: m, i: laco(an[m], t) }; }
    if (s === 'hurt' && an.hit) { const dt = marca(mem, 'hurt', t); return { an: 'hit', i: Math.min(Math.floor(an.hit.e.n * 0.55), umaVez(an.hit, dt, 2.6)) }; }
    if (s === 'walk' || MOVE[s]) {
      mem.fase = 'walk';
      const vr = mov, v = vr != null ? vr : Math.abs(o.speed || (ent && ent.vx) || 0);
      // NPCs com walk/fuga medidos (tools/build_npcs_movimento.py): o quadro anda com a distância real (sem deslizar)
      const kk = (o.H || d.alt * (d.res || 1)) / (d.alt * (d.res || 1));
      const pelaDist = (A1) => (vr != null && A1.e.passo ? Math.floor((mem.dist || 0) / (A1.e.passo * kk)) % A1.e.n : laco(A1, t, V.clamp((v || 80) / (A1.e.passo ? A1.e.passo * kk * A1.e.fps : 95), 0.7, 1.8)));
      if (an.fuga && (temMedo(ent, s) || (an.walk && an.walk.e.passo && v > d.alt * kk * PASSO_MAX))) return { an: 'fuga', i: pelaDist(an.fuga) };
      const corre = an.run && (v > 165 || s === 'chase' && !ent);
      if (corre) return { an: 'run', i: laco(an.run, t, V.clamp(v / 230, 0.8, 1.5)) };
      if (an.walk) return { an: 'walk', i: an.walk.e.passo ? pelaDist(an.walk) : laco(an.walk, t, V.clamp((v || 80) / 95, 0.7, 1.6)) };
      return { an: 'idle', i: laco(an.idle, t), passo: true };     // NPC sem animação de andar: passada por faixas
    }
    // sentado à mesa (líderes, src/lideres.js): a folha 'sit' do autor vai de pé até sentado; segura os quadros
    // finais (já sentado) num vai e volta lento, inclusive enquanto fala
    if (ent && ent.sentado && an.sit) { const n = an.sit.e.n, a0 = Math.max(0, n - 10), m = n - a0, k = Math.floor((t + (mem.ph || 0)) * an.sit.e.fps * 0.3) % (2 * m - 2 || 1); mem.fase = 'sit'; return { an: 'sit', i: a0 + (k < m ? k : 2 * m - 2 - k) }; }
    // parado: fala (caixa de diálogo, ou balão de conversa dos figurantes), aceno ao ver Zero chegar, ou respira
    if (ent && an.talk && (falando(ent) || ent.falando > 0)) { mem.fase = 'talk'; return { an: 'talk', i: laco(an.talk, t) }; }
    if (ent && an.wave && !ent.dead && ent.type !== 'enemy' && ent.type !== 'figurante') {
      const G = V.game, P = G && G.player;
      if (P && !G.dialog) {
        const dist = Math.abs(P.x + P.w / 2 - ent.x), perto = dist < 150 && Math.abs(P.y + P.h - ent.y) < 90;
        if (perto && !mem.perto && t > (mem.waveAte || 0)) { mem.waveT0 = t; mem.waveAte = t + 30; }
        mem.perto = perto;
      }
      if (mem.waveT0 != null && t - mem.waveT0 < an.wave.e.n / an.wave.e.fps) return { an: 'wave', i: umaVez(an.wave, t - mem.waveT0) };
    }
    mem.fase = 'idle';
    return { an: 'idle', i: laco(an.idle, t + (mem.ph || 0)) };
  }
  function tintAnim(a) {
    if (!a.tint) { const c = document.createElement('canvas'); c.width = a.img.naturalWidth; c.height = a.img.naturalHeight; const g = c.getContext('2d'); g.drawImage(a.img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff3a22'; g.fillRect(0, 0, c.width, c.height); a.tint = c; }
    return a.tint;
  }
  // desenha o quadro escolhido com os pés em (x, y) e altura de tela H
  function desenhaNovo(ctx, d, an, esc, x, y, face, H, flash, t) {
    let a = an[esc.an], i = esc.i, passo = esc.passo;
    if (a && !a.img.naturalWidth) {        // folha ainda chegando: idle no lugar (andando: com a passada simulada, sem deslizar parado)
      const id = an.idle || an.idle_right; if (id && id._img && id._img.naturalWidth) { a = id; i = Math.floor((t || 0) * (id.e.fps || 8)) % id.e.frames.length; if (esc.an === 'walk' || esc.an === 'fuga') passo = true; }
    }
    if (!a || !a.img.naturalWidth) return false;
    const q = quadro(a, i), k = H / (d.alt * d.res);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(face, 1);
    if (passo) {     // NPC andando sem animação própria: o idle ganha passada e balanço (como as ilustrações antigas)
      const ph = t * 7, f = { x: q[0], y: q[1], w: q[2], h: q[3], ax: q[4], ay: q[5] };
      ctx.translate(0, -Math.abs(Math.sin(ph)) * 3);
      warpFrame(ctx, a.img, f, k, { sway: -3 / k, breath: 0, stride: Math.sin(ph) * 7 / k });
    } else {
      ctx.drawImage(a.img, q[0], q[1], q[2], q[3], -q[4] * k, -q[5] * k, q[2] * k, q[3] * k);
      if (flash > 0) { const A0 = ctx.globalAlpha; ctx.globalAlpha = A0 * Math.min(0.65, flash * 1.6); ctx.drawImage(tintAnim(a), q[0], q[1], q[2], q[3], -q[4] * k, -q[5] * k, q[2] * k, q[3] * k); ctx.globalAlpha = A0; }
    }
    ctx.restore();
    return true;
  }
  // estado lógico a partir da pose pedida pelos chamadores de drawActor
  const POSE = { idle: 'idle', walk: 'walk', windup: 'windup', strike: 'strike', special: 'special', hurt: 'hurt', dead: 'dead', jump: 'jump' };

  // st: { pose, t, prog, speed, flash, dead (0..1 queda), alpha, mem (objeto por entidade, guarda a fusão), h (altura em px) }
  A.drawActor = function (key, ctx, x, y, face, st) {
    const a = A.act[key]; if (!a || !a.img.naturalWidth) return false;
    if (a.novo) {
      const ent = A._ent, mem = memDe(ent, st), d = a.d;
      let s = POSE[st.pose] || 'idle';
      if (ent && ent.type === 'enemy' && ent.def && ent.def.actor === key) s = ent.state === 'sp_act' ? 'special' : ent.state === 'sp_wind' ? 'sp_wind' : (MOVE[ent.state] && st.pose !== 'walk') ? 'idle' : ent.state === 'recover' ? 'recover' : s;
      const esc = escolhe(d, a.an, s, ent, mem, { t: st.t || 0, prog: st.prog, speed: st.speed, dead: st.dead });
      if (ent) ent._anim = esc.an;
      // st.h vem na escala antiga (ah/h dos dados, que o combate também usa): vira altura nova pela proporção
      return desenhaNovo(ctx, d, a.an, esc, x, y, face, st.h ? d.alt * st.h / d.h : d.alt, st.flash, st.t || 0);
    }
    const d = a.d, P = d.poses, t = st.t || 0, mem = st.mem || {};
    let idx, sway = Math.sin(t * 1.6 + (mem.ph || 0)) * 2.2, breath = (Math.sin(t * 2.3) + 1) * 1.6, stride = 0, rot = 0, ox = 0, oy = 0;
    const pose = st.pose || 'idle';
    if (pose === 'walk') {
      const L = P.walk, rate = 4 + Math.min(10, (st.speed || 60) / 26), ph = t * rate;
      idx = L[Math.floor(ph) % L.length]; stride = Math.sin(ph * Math.PI) * 5; oy = -Math.abs(Math.sin(ph * Math.PI)) * 3; sway = Math.sin(ph * Math.PI) * 2.5 - (st.speed || 0) / 70; rot = 0.025;
    } else if (pose === 'windup') { idx = P.windup[0]; const p = V.clamp(st.prog || 0, 0, 1); rot = -0.07 * p; ox = -6 * p; breath *= 0.4; }
    else if (pose === 'strike') { idx = P.strike[0]; const p = V.clamp(st.prog || 0, 0, 1); ox = 10 * (1 - (1 - p) * (1 - p)); rot = 0.05; sway = -3; }
    else if (pose === 'special') { idx = P.special[0]; sway = Math.sin(t * 9) * 2; }
    else if (pose === 'hurt') { idx = P.idle[0]; rot = -0.13; ox = -8; sway = 4; }
    else idx = P.idle[0];
    if (mem.idx !== idx) { mem.prev = mem.idx; mem.idx = idx; mem.ft = 0; }
    mem.ft = (mem.ft || 0) + (st.dt || 1 / 60);
    const k = (st.h || d.h) / d.h / d.res, f = d.frames[idx];
    ctx.save(); ctx.translate(Math.round(x + ox * face), Math.round(y + oy));
    if (pose === 'dead') { const p = V.clamp(st.dead || 0, 0, 1); ctx.rotate(-p * 1.42 * face); }
    else ctx.rotate(rot * face);
    ctx.scale(face, 1);
    const w = { sway, breath, stride };
    const blend = mem.prev != null && mem.ft < 0.09 ? 1 - mem.ft / 0.09 : 0, A0 = ctx.globalAlpha;
    if (blend > 0) { ctx.globalAlpha = A0 * blend; warpFrame(ctx, a.img, d.frames[mem.prev], k, w); ctx.globalAlpha = A0 * (1 - blend * 0.5); }
    warpFrame(ctx, a.img, f, k, w);
    if (st.flash > 0) { ctx.globalAlpha = A0 * Math.min(0.65, st.flash * 1.6); warpFrame(ctx, actTint(a), f, k, w); }
    ctx.globalAlpha = A0; ctx.restore();
    return true;
  };
  A.actorHeight = (key, h) => { const a = A.act[key]; if (!a) return 0; const d = a.d; return d.alt ? (h ? d.alt * h / d.h : d.alt) : (h || d.h); };
  // animações disponíveis de uma chave (actors, soldados ou NPCs): para testes e para a Equipe 5
  A.animsDe = (key) => { const a = A.act[key] || A.stat[key]; return a && a.an ? Object.keys(a.an) : []; };

  // ---------- Soldados Fozag e NPCs ----------
  A.loadSoldados = function () {
    const jobs = [];
    for (const [set, dir] of [['SOLDADOS', 'assets/soldados/'], ['NPCSPR', 'assets/npcs/']]) {
      for (const k in (V[set] || {})) {
        const d = V[set][k];
        if (d.anims) { A.stat[k] = { img: carregaPose(dir, d, jobs, false), d, an: carregaAnims(dir, d, jobs), gh: d.alt, novo: true }; continue; }
        const img = new Image();
        jobs.push(new Promise((res) => { img.onload = res; img.onerror = res; }));
        img.src = dir + d.file; A.stat[k] = { img, w: d.w, h: d.h, gh: d.gh };
      }
    }
    return Promise.all(jobs);
  };
  // desenha a figura 'k' com pés em (x,y); state é o estado da IA (ou idle/patrol dos NPCs)
  A.drawStatic = function (k, ctx, x, y, face, state, t, st, flash, deadT, atk, scale) {
    const s = A.stat[k]; if (!s || !s.img.complete || !s.img.naturalWidth) return false;
    scale = scale || 1;
    if (s.novo) {
      const ent = A._ent, mem = memDe(ent, null);
      let est = state;
      if (state === 'dormant' || state === 'notice') est = 'idle';
      if (ent && ent.type === 'enemy' && ent.state === 'hurt') est = 'hurt';
      const esc = escolhe(s.d, s.an, est, ent, mem, { t: t || 0, atk, speed: ent ? ent.vx : (state === 'chase' ? 200 : 80), H: s.gh * scale });
      if (ent) { ent._anim = esc.an; ent._animI = esc.i; }
      return desenhaNovo(ctx, s.d, s.an, esc, x, y, face, s.gh * scale, flash, t || 0);
    }
    const nw = s.img.naturalWidth, nh = s.img.naturalHeight, hh = s.gh * scale, kk = hh / nh;
    const ph = (s.ph = s.ph || (k.length * 1.7) % 6);
    let dx = 0, dy = 0, rot = 0, sway = Math.sin(t * 1.5 + ph) * 2.4, breath = (Math.sin(t * 2.2 + ph) + 1) * 2.2, stride = 0;
    const moving = state === 'chase' || state === 'patrol' || state === 'flee' || state === 'search';
    if (moving) { const sp = state === 'chase' ? 11 : 7, q = t * sp; stride = Math.sin(q) * 9; dy = -Math.abs(Math.sin(q)) * 4; rot = 0.03 + Math.sin(q) * 0.012; sway = -4 + Math.sin(q) * 2; breath *= 0.5; }
    if (state === 'notice') rot = -0.06;
    if (state === 'windup') { const p = Math.min(1, st / Math.max(0.01, atk ? atk.windup : 0.5)); rot = -0.15 * p; dx = -8 * p; sway = 6 * p; }
    if (state === 'strike') { rot = 0.18; dx = 22; sway = -8; stride = -6; }
    if (state === 'recover') { rot = 0.06; dx = 6; }
    if (state === 'hurt') { rot = -0.14; dx = -10; sway = 7; }
    ctx.save(); ctx.translate(x + dx * face, y + dy);
    if (state === 'dead') { const p = Math.min(1, deadT * 2.2); ctx.rotate(-p * 1.5 * face); ctx.globalAlpha *= 1 - p * 0.15; }
    else ctx.rotate(rot * face);
    ctx.scale(face, 1);
    const img = tintedStat(k, s, flash), f = { x: 0, y: 0, w: nw, h: nh, ax: nw / 2, ay: nh };
    warpFrame(ctx, img, f, kk, { sway: sway / kk * 0.5, breath: breath / kk * 0.5, stride: stride / kk * 0.5 });
    ctx.restore();
    return true;
  };
  const statTint = new Map();
  function tintedStat(k, s, flash) {
    if (!(flash > 0)) return s.img;
    let c = statTint.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = s.img.naturalWidth; c.height = s.img.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(s.img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,60,40,0.55)'; g.fillRect(0, 0, c.width, c.height);
      statTint.set(k, c);
    }
    return c;
  }

  // ---------- instalação: entidade em desenho e escala por idade ----------
  // Ajustes por id de NPC (idade): Blade aos 8 (Zero 6) é um pouco maior que Zero; aprendizes e noviços são adolescentes.
  A.ESCALA_ID = { blade_jovem: { ah: 102 }, aprendiz: { esc: 1.08 }, aprendiz_lab: { esc: 1.08 }, novico: { esc: 1.06 }, ef_cavalarico: { esc: 1.08 }, menino_rua: { esc: 0.96 } };
  A.instalaElenco = function () {
    if (A._elencoOk) return; A._elencoOk = true;
    const ACT = V.ACTORS || {}, ST = Object.assign({}, V.SOLDADOS || {}, V.NPCSPR || {});
    // inimigos: ah/h ficam como estão (o combate e os especiais usam essas medidas); o desenho converte pela proporção
    // NPCs: a altura (balão de fala, boneco) acompanha o desenho
    for (const id in (V.NPCS || {})) {
      const n = V.NPCS[id], o = A.ESCALA_ID[id] || {};
      if (o.esc) n.esc = o.esc;
      if (n.actor && ACT[n.actor] && ACT[n.actor].alt) { const a = ACT[n.actor], alvo = o.ah || a.alt; n.ah = Math.round(a.h * alvo / a.alt * 100) / 100; n.h = alvo; }
      else if (n.spr && ST[n.spr] && ST[n.spr].alt) n.h = Math.round(ST[n.spr].alt * (n.esc || 1));
    }
    // embrulha o draw das entidades para o desenho saber quem está sendo desenhado (fala, aceno, golpe, especial)
    const embrulha = (o) => { if (!o || typeof o.draw !== 'function' || o.draw._el) return; const d0 = o.draw; o.draw = function () { const p = A._ent; A._ent = this; try { return d0.apply(this, arguments); } finally { A._ent = p; } }; o.draw._el = true; };
    if (V.Enemy) embrulha(V.Enemy.prototype);
    for (const k in (V.KINDS || {})) embrulha(V.KINDS[k]);
  };
  const tintCache = new Map();
  function tinted(f) {
    let c = tintCache.get(f);
    if (!c) {
      const [cv, cx] = mk(f.w, f.h); cx.drawImage(f.img, 0, 0);
      cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = 'rgba(255,70,50,0.65)'; cx.fillRect(0, 0, f.w, f.h);
      tintCache.set(f, c = cv);
    }
    return c;
  }
  // state: estado da IA; st: tempo no estado (s); t: tempo geral (s); a: {windup, active, recover} do ataque
  A.drawLoboSprite = function (ctx, x, y, facing, state, t, st, flash, deadT, a, scale) {
    const L = A.lobo; if (!L.walk || !L.walk.length || !L.walk[0].img.naturalWidth) return false;
    let list, i;
    if (state === 'dead') { list = L.death; i = Math.min(list.length - 1, Math.floor((deadT || 0) * 7)); }
    else if (state === 'windup') { list = L.attack; i = Math.min(1, Math.floor(st / Math.max(0.01, a.windup) * 2)); }
    else if (state === 'strike') { list = L.attack; i = 2 + Math.min(1, Math.floor(st / Math.max(0.01, a.active) * 2)); }
    else if (state === 'recover' || state === 'hurt') { list = L.attack; i = state === 'hurt' ? 4 : 4 + Math.min(1, Math.floor(st / Math.max(0.01, a.recover) * 2)); }
    else { list = L.walk; const fast = state === 'chase' || state === 'flee'; const moving = fast || state === 'patrol' || state === 'search';
      i = moving ? Math.floor(t * (fast ? 14 : 8)) % list.length : 0; }
    const f = list[i]; if (!f) return false;
    const bob = (state === 'dormant' || state === 'notice' || state === 'recover') ? Math.sin(t * 2.4) * 1.2 : 0;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y + bob)); ctx.scale(facing * scale, scale);
    ctx.drawImage(f.img, -f.ax, -f.ay);
    if (flash > 0) { ctx.globalAlpha = Math.min(1, flash * 2); ctx.drawImage(tinted(f), -f.ax, -f.ay); }
    ctx.restore(); return true;
  };

  A.drawSheetSprite = function (kind, ctx, x, y, facing, state, t, st, flash, deadT, a, scale, hover) {
    const B = A.bes[kind]; if (!B || !B.walk || !B.walk[0] || !B.walk[0].img.naturalWidth) return false;
    const c = B.cfg, mu = B.mul || 1, pick = (list, idx, p) => list[Math.min(list.length - 1, idx[Math.min(idx.length - 1, Math.floor(p * idx.length))])] || list[0];
    let f;
    const prog = (v, tot) => Math.max(0, Math.min(0.999, v / Math.max(0.01, tot)));
    if (state === 'dead' && B.die && B.die.length) f = B.die[Math.min(B.die.length - 1, Math.floor((deadT || 0) * 7 * mu))];
    else if (state === 'dead') f = B.hurt[Math.min(B.hurt.length - 1, c.hurt)];
    else if (state === 'hurt') f = B.hurt[Math.min(B.hurt.length - 1, (c.hurt || 0) + Math.floor((st || 0) * 16 * mu))];   // o tranco anda (antes: um quadro parado)
    else if (state === 'windup') f = pick(B.attack, c.windup, prog(st, a.windup));
    else if (state === 'strike') f = pick(B.attack, c.strike, prog(st, a.active));
    else if (state === 'recover') f = pick(B.attack, c.recover, prog(st, a.recover));
    else if (state === 'sp_clip' && B.special && B.special.length) f = B.special[Math.min(B.special.length - 1, Math.floor(Math.max(0, st || 0) * B.special.length))];
    // um só fator: o ritmo da corrida já vem no passo acumulado (src/enemy.js), sem salto de quadro na troca de estado
    else if (state === 'chase' || state === 'flee' || state === 'patrol' || state === 'search') f = B.walk[Math.floor(t * 8 * mu) % B.walk.length];
    else f = B.idle ? B.idle[Math.floor(t * 6 * mu) % B.idle.length] : B.walk[0];
    if (!f || !f.img.naturalWidth) return false;
    let lift = 0;
    if (hover) { const fly = (state === 'chase' || state === 'patrol' || state === 'search' || state === 'flee' || state === 'idle' || state === 'dormant' || state === 'notice' || state === 'recover' || state === 'sp_clip'); lift = state === 'dead' ? 0 : (fly ? hover + Math.sin(t * 6) * 4 : state === 'windup' ? hover * 0.8 : 0); }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y - lift)); ctx.scale(facing * scale, scale);
    if (state === 'dead' && B.die && B.die.length) { /* animação de morte própria */ }
    else if (state === 'dead') {
      // folha sem morte: o corpo tomba com peso (sai rápido e assenta, com um quique pequeno no chão)
      const q = Math.min(1, (deadT || 0) * 2.2), p = 1 - Math.pow(1 - q, 3);
      const assenta = (deadT || 0) > 0.45 && (deadT || 0) < 0.7 ? Math.sin(((deadT || 0) - 0.45) / 0.25 * Math.PI) * 0.06 : 0;
      ctx.translate(-p * f.w * 0.15, 0); ctx.rotate(-p * 1.35 + assenta); ctx.translate(0, p * f.h * 0.12); ctx.globalAlpha = 1 - p * 0.2;
    }
    else if (state === 'dormant' || state === 'notice') ctx.translate(0, Math.sin(t * 2.4) * 1.2);
    else if (!B.idle && !hover && state !== 'chase' && state !== 'flee' && state !== 'patrol' && state !== 'search' && state !== 'windup' && state !== 'strike' && state !== 'recover' && state !== 'hurt' && state !== 'sp_clip') {
      // folha sem idle: parado, respira (escala vertical presa aos pés) em vez de ficar congelado no passo
      ctx.scale(1, 1 + Math.sin(t * 2.2) * 0.014);
    }
    ctx.drawImage(f.img, -f.ax, -f.ay);
    if (flash > 0) { ctx.globalAlpha = Math.min(1, flash * 2); ctx.drawImage(tinted(f), -f.ax, -f.ay); }
    ctx.restore(); return true;
  };

  A.zeroFrames = (anim) => (A.zero[anim] || []).length;

  // ---------- Zero aos 10 anos (sheets do autor recortadas em tiras: assets/zero2, V.ATLAS2) ----------
  // Cada animação é uma tira horizontal; 'fx' é uma tira de luz (rastro da lâmina) desenhada em modo aditivo;
  // 'aco' é a mesma tira com a lâmina rubra trocada por aço (espadas que não são a Katana Rubi).
  A.z2 = {};
  A.loadZero2 = function () {
    const jobs = [], img = (src) => { const i = new Image(); jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = 'assets/zero2/' + src; return i; };
    for (const k in (V.ATLAS2 || {})) {
      const e = V.ATLAS2[k];
      A.z2[k] = { e, img: img(e.file), fx: e.fx ? img(e.fx) : null, aco: e.aco ? img(e.aco) : null, fxa: e.fx_aco ? img(e.fx_aco) : null,
        m: e.mfile ? img(e.mfile) : null, ma: e.maco ? img(e.maco) : null };
    }
    return Promise.all(jobs);
  };
  A.z2Frames = (anim) => (A.z2[anim] ? A.z2[anim].e.frames.length : 0);
  A.z2Frame = (anim, i) => { const Z = A.z2[anim]; if (!Z) return null; const fl = Z.e.frames; return fl[Math.max(0, Math.min(fl.length - 1, i | 0))]; };
  const z2Tint = new Map();
  function z2Tinted(Z, img, i, f) {
    const key = img.src + ':' + i; let c = z2Tint.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d');
      g.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff2a1a'; g.fillRect(0, 0, f.w, f.h);
      z2Tint.set(key, c);
    }
    return c;
  }
  // opts: { aco: lâmina de aço, glow: intensidade da tira de luz }
  A.drawZero2 = function (ctx, anim, frame, x, y, facing, scale, flash, opts) {
    const Z = A.z2[anim]; if (!Z || !Z.img.naturalWidth) return false;
    const fl = Z.e.frames, i = Math.max(0, Math.min(fl.length - 1, frame | 0)), f = fl[i];
    const useAco = opts && opts.aco && Z.aco && Z.aco.naturalWidth, mk = opts && opts.mask;
    let img = useAco ? Z.aco : Z.img;
    if (mk) { const mi = useAco ? Z.ma : Z.m; if (mi && mi.naturalWidth) img = mi; }   // Zero aos 10: máscara e cachecol no rosto
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(facing * scale, scale);
    ctx.drawImage(img, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    const fx = useAco ? Z.fxa : Z.fx;
    if (fx && fx.naturalWidth) { const k = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * ((opts && opts.glow) || 1); ctx.drawImage(fx, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h); ctx.globalAlpha = k; ctx.globalCompositeOperation = 'source-over'; }
    // o vermelho do dano não pode apagar o personagem: marca sem virar um borrão
    if (flash > 0) { const k = ctx.globalAlpha; ctx.globalAlpha = k * Math.min(0.42, flash * 0.75); ctx.drawImage(z2Tinted(Z, img, i, f), -f.ax, -f.ay); ctx.globalAlpha = k; }
    ctx.restore(); return true;
  };

  // Skin provisória de Zero aos 10 anos (cabelo branco, olhos escuros): recoloração por pixel do mesmo sprite, em cache. Polimento final troca por arte própria.
  const skin10Cache = new Map();
  function skin10(f) {
    let c = skin10Cache.get(f); if (c) return c;
    const w = f.img.naturalWidth, h = f.img.naturalHeight; c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(f.img, 0, 0);
    try {
      const d = g.getImageData(0, 0, w, h), p = d.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (p[i + 3] < 10) continue;
        const r = p[i], gg = p[i + 1], b = p[i + 2];
        if (r > 170 && gg > 140 && b < 110 && r - b > 90) { p[i] = 34; p[i + 1] = 24; p[i + 2] = 18; }              // olhos amarelos -> escuros
        else if (y < h * 0.42 && Math.abs(r - gg) < 20 && Math.abs(gg - b) < 26 && r > 80 && r < 200) { const k = 62; p[i] = Math.min(255, r + k); p[i + 1] = Math.min(255, gg + k); p[i + 2] = Math.min(255, b + k); }   // cabelo acinzentado -> branco
      }
      g.putImageData(d, 0, 0);
    } catch (e) { return f.img; }
    skin10Cache.set(f, c); return c;
  }

  A.drawZero = function (ctx, anim, frame, x, y, facing, scale, flash) {
    const list = A.zero[anim];
    if (!list) return;
    const f = list[Math.max(0, Math.min(list.length - 1, frame | 0))];
    if (!f || !f.img.complete || !f.img.naturalWidth) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing * scale, scale);
    ctx.drawImage(A.skin10 ? skin10(f) : f.img, -f.ax, -f.ay);
    if (flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = Math.min(0.7, flash);
      ctx.fillStyle = '#ff2a1a';
      ctx.fillRect(-f.ax, -f.ay, f.w, f.h);
    }
    ctx.restore();
  };

  // ---------- Cenário pintado (assets/tiles): carga e desenho ficam em src/cenario.js ----------
  A.loadTiles = () => (V.cenario ? V.cenario.carregar() : Promise.resolve());
  A.hasTileset = (k) => !!(V.cenario && V.cenario.tem(k));

  // ---------- Tiles ----------
  const tileCache = {};
  A.tile = function (kind, variant) {
    const key = kind + (variant || '');
    if (tileCache[key]) return tileCache[key];
    const [c, g] = mk(T, T);
    const r = V.rng(kind.length * 977 + (variant ? 31 : 7));
    const pal = {
      sand: ['#6b4a2b', '#5a3d23', '#7a5733', '#4a3119'],
      stone: ['#3a3836', '#2e2c2a', '#47443f', '#232120'],
      plank: ['#4b3320', '#3d2a1a', '#5a3f27', '#2b1d12'],
      dark: ['#1b1917', '#151311', '#221f1c', '#0e0d0c'],
      grass: ['#4a3a24', '#3a2c1a', '#5a4630', '#2a2014'],
    }[kind] || ['#444', '#333', '#555', '#222'];
    g.fillStyle = pal[0]; g.fillRect(0, 0, T, T);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = pal[1 + Math.floor(r() * 3)];
      g.globalAlpha = 0.5;
      g.fillRect(Math.floor(r() * T), Math.floor(r() * T), 2 + Math.floor(r() * 4), 1 + Math.floor(r() * 3));
    }
    g.globalAlpha = 1;
    if (kind === 'stone') {
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2;
      g.strokeRect(1, 1, T - 2, T - 2);
      g.beginPath(); g.moveTo(0, T / 2); g.lineTo(T, T / 2); g.moveTo(T / 2, 0); g.lineTo(T / 2, T / 2); g.stroke();
    }
    if (kind === 'plank') {
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2;
      for (let y = 0; y <= T; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(T, y); g.stroke(); }
    }
    if (variant === 'top') {
      const grad = g.createLinearGradient(0, 0, 0, 12);
      grad.addColorStop(0, kind === 'sand' ? '#a07a48' : kind === 'grass' ? '#4f7a36' : '#6d6862');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, T, 12);
      if (kind === 'grass') { g.fillStyle = '#3e6a2c'; g.fillRect(0, 0, T, 5); for (let i = 0; i < 14; i++) { g.fillStyle = r() < 0.5 ? '#5f9140' : '#3a6428'; g.fillRect(Math.floor(r() * T), -1 + Math.floor(r() * 3), 2, 5 + Math.floor(r() * 5)); } }
    }
    return (tileCache[key] = c);
  };

  // ---------- Fundos pintados pelo autor (assets/bg, V.BGS): camadas recortadas dos cenários enviados ----------
  A.bgImg = {};
  A.loadBgs = function () {
    const jobs = [];
    for (const k in (V.BGS || {})) A.bgImg[k] = V.BGS[k].map((d) => { const i = new Image(); jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = 'assets/bg/' + d.file; return { d, img: i }; });
    return Promise.all(jobs);
  };
  // Interiores: escolhe o fundo pelo tipo de cômodo (nome/id). Masmorras, celas e ruínas continuam na masmorra de pedra.
  const INTERIOR = [
    ['int_laboratorio', /laborat|bancada|conten|cela aberta|observa|sem luz|n[uú]cleo|lab_/i],
    ['int_templo', /catedral|templo|claustro|orat[oó]rio|sil[eê]ncio|rel[ií]quia|selos|cura|v[eé]u branco|lit[uú]rg/i],
    ['int_biblioteca', /arquivo|biblioteca|registros|sussurros|gabinete|inscri|c[aâ]mara do fundador/i],
    ['int_celeiro', /celeiro|est[aá]bulo|armaz[eé]m|moinho|toras|estufa|barrac[aã]o/i],
    ['int_taverna', /taverna|estalagem|quarto/i],
    ['int_salao', /sal[aã]o|trono|galeria|audi[eê]ncia|hall|c[aâ]mara real|juramento|comando|sombras|espera/i],
    ['int_oficina', /forja|armaria|arsenal|selaria|balan[cç]a|loja|botica|padaria|forno|armas|cordoeiro|tecel|ferreira|tintureira|armeiro/i],
    ['int_mansao', /mans[aã]o|solar|pal[aá]cio|palacete|casar[aã]o|resid[eê]ncia|casa-torre|sobrado|nobre/i],
    ['int_casa', /casa|casebre|cabana|casinha|abrigo|quartel|posto|ala |doentes|torreta/i],
  ];
  A.interiorSet = function (room) {
    const s = (room.name || '') + ' ' + room.id;
    if (/porta de sangue|arena do guardi|lacrada|cofre|masmorra|cripta/i.test(s)) return 'masmorra';
    for (const [k, re] of INTERIOR) if (re.test(s) && V.BGS && V.BGS[k]) return k;
    return 'masmorra';
  };
  A.bgSet = function (room) {
    if (!room) return null;
    if (room.bg !== undefined) return (room.bg === 'masmorra' && room.theme === 'interior') ? A.interiorSet(room) : room.bg;
    const id = room.id;
    if (/^caverna_|^campo_oculto/.test(id)) return 'caverna';
    if (/^galerias|^cisterna/.test(id)) return 'esgoto';
    if (/^sub_/.test(id)) return 'subsolo';
    if (/^(val_a|val_c|val_d|col_a|col_b|col_d)$/.test(id)) return 'cidade';
    if (/^(fort_a|fort_b|prov_d|posto_leste|desf_d|desf_b)$/.test(id)) return 'fortaleza';
    if (room.theme === 'interior') return A.interiorSet(room);
    if (room.theme === 'verde') return 'floresta';
    return room.tileset === 'sand' ? 'deserto' : 'rochas';
  };
  function imageLayers(set, roomW) {
    const out = [], L = A.bgImg[set]; if (!L || !L.every((q) => q.img.naturalWidth)) return null;
    const w = V.W, h = V.H;
    for (const { d, img } of L) {
      const cw = Math.ceil(roomW * T * d.f) + w + 40, [c, g] = mk(cw, h);
      const th = h * d.hf, tw = d.w * th / d.h, base = h * d.yf;
      // 'unico': a pintura cobre a sala inteira sem repetir (sem emenda nem espelho); se faltar largura, estica
      if (d.unico) g.drawImage(img, 0, base - th, Math.max(tw, cw), th);
      else for (let x = -((roomW * 13) % tw); x < cw; x += tw) g.drawImage(img, x, base - th, tw + 0.5, th);
      if (d.solid) { g.fillStyle = '#060505'; g.fillRect(0, base, cw, h - base); g.fillRect(0, 0, cw, Math.max(0, base - th)); }
      else {      // o topo do recorte se dissolve: sem isto aparece a emenda da arte contra o céu do jogo
        // topo dissolvido num degradê longo: a pintura nasce de dentro da bruma, sem linha reta
        const topo = base - th, alt = Math.max(40, th * 0.5);
        g.save(); g.globalCompositeOperation = 'destination-out';
        const fade = g.createLinearGradient(0, topo, 0, topo + alt);
        fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.35, 'rgba(0,0,0,0.72)'); fade.addColorStop(0.7, 'rgba(0,0,0,0.3)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = fade; g.fillRect(0, topo, cw, alt); g.restore();
      }
      out.push({ canvas: c, f: d.f, fixed: false, nitido: !!d.nitido, pintada: true, solid: !!d.solid, d });
    }
    // marcas para o cenário vivo (src/graficos.js): ordem de profundidade e qual é a camada da frente
    out.forEach((L, i) => { L.ordem = i; L.perto = i === out.length - 1 && out.length > 1; });
    return out;
  }

  // ---------- Fundos em parallax ----------
  A.background = function (theme, roomW, roomH, room) {
    const layers = [];
    const w = V.W, h = V.H;
    const set = A.bgSet(room), img = set ? imageLayers(set, roomW) : null;
    if (img && theme === 'interior') { const [c, g] = mk(w, h); g.fillStyle = '#070606'; g.fillRect(0, 0, w, h); layers.push({ canvas: c, f: 0, fixed: true }); return layers.concat(img); }
    if (theme === 'interior') {
      const [c, g] = mk(w, h);
      g.fillStyle = '#0d0c0b'; g.fillRect(0, 0, w, h);
      const r = V.rng(5);
      for (let y = 0; y < h; y += 36) for (let x = (y / 36) % 2 ? 0 : -36; x < w; x += 72) {
        g.fillStyle = `rgba(${40 + r() * 20},${34 + r() * 14},${30 + r() * 10},0.55)`;
        g.fillRect(x + 2, y + 2, 68, 32);
      }
      layers.push({ canvas: c, f: 0, fixed: true });
      return layers;
    }
    const storm = theme === 'storm', verde = theme === 'verde';
    // paleta do céu por clima: topo, meio, horizonte, cor da bruma
    const CL = room && V.CLIMA && V.CLIMA[room.scenario];       // céu do cenário (data/clima.js)
    const P = storm ? ['#0e0906', '#2e1b0e', '#6a4420', '120,80,40'] : (CL && CL.ceu) ? CL.ceu : verde ? ['#0b0f1a', '#2a2a3c', '#7a5a50', '70,80,90'] : ['#090605', '#24150d', '#7a3e1a', '150,80,40'];
    const SOL = (CL && CL.sol) || (verde ? '220,160,120' : '255,140,60');
    // céu: degradê, brilho do sol baixo e nuvens de poeira em duas alturas
    {
      const [c, g] = mk(w, h);
      const gr = g.createLinearGradient(0, 0, 0, h);
      // room.horizonte: altura do brilho do horizonte (0..1). O Campo põe o brilho atrás das mesas pintadas
      // (0,56); no padrão (0,8) as silhuetas altas tapavam o brilho e o céu acima delas ficava escuro
      const hz = (room && room.horizonte) || 0.8;
      gr.addColorStop(0, P[0]); gr.addColorStop(hz * 0.62, P[1]); gr.addColorStop(hz, P[2]); gr.addColorStop(1, hz < 0.8 ? P[2] : P[1]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (!storm) {
        const sx = w * 0.7, sy = h * (hz - 0.2);
        for (const [r0, a] of [[420, 0.22], [200, 0.35], [70, 0.5]]) { const sun = g.createRadialGradient(sx, sy, 2, sx, sy, r0); sun.addColorStop(0, 'rgba(' + SOL + ',' + a + ')'); sun.addColorStop(1, 'rgba(' + SOL + ',0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h); }
      }
      layers.push({ canvas: c, f: 0, fixed: true });
    }
    layers.push(A.nuvens(roomW, 0.02, h * 0.12, h * 0.26, P[3], storm ? 0.5 : 0.34, 3));
    layers.push(A.nuvens(roomW, 0.05, h * 0.3, h * 0.2, P[3], storm ? 0.6 : 0.4, 7));
    // vista distante da sala (ponte do vale...): entre as nuvens e as camadas pintadas
    if (room && room.vista && V.vistas && V.vistas[room.vista.tipo]) layers.push(V.vistas[room.vista.tipo](room, room.vista));
    if (img) {
      // as camadas pintadas, cada uma com a bruma subindo do pé: o horizonte some no ar, sem linha
      // a camada distante leva a cor do ar por igual (a distância apaga tudo junto); só um pouco mais
      // no pé. Bruma só embaixo deixava o topo escuro das construções solto sobre uma faixa clara:
      // pareciam pendurados no céu.
      img.forEach((L0, i) => {
        const g = L0.canvas.getContext('2d');
        // camadas da repaginada (d.nitido): pintura com luz e silhueta próprias; a bruma só assenta o pé,
        // sem lavar a camada inteira (a lavagem chapava tudo num laranja só)
        if (L0.nitido) { A.bruma(g, L0.canvas.width, h * 0.7, h, P[3], 0.16 + 0.06 * (img.length - 1 - i)); return; }
        if (!i) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(' + P[3] + ',0.3)'; g.fillRect(0, 0, L0.canvas.width, h); g.restore(); A.bruma(g, L0.canvas.width, h * 0.62, h, P[3], 0.28); }
        else A.bruma(g, L0.canvas.width, h * 0.62, h, P[3], 0.42);
      });
      layers.push(...img);
      return layers;
    }
    // sem pintura: dunas procedurais
    (verde ? [[0.15, 0.62, '#1a2a22'], [0.35, 0.74, '#122018']] : [[0.15, 0.62, '#1b100a'], [0.35, 0.74, '#150c07']]).forEach(([f, base, col], li) => {
      const cw = Math.ceil(roomW * T * f) + w + 40;
      const [c, g] = mk(cw, h);
      const r = V.rng(11 + li * 5);
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      let y = h * base;
      for (let x = 0; x <= cw; x += 8) {
        y += (r() - 0.5) * 6;
        const ridge = Math.sin(x * 0.011 + li) * 22 + Math.sin(x * 0.027) * 9;
        g.lineTo(x, h * base + ridge + (y - h * base) * 0.2);
      }
      g.lineTo(cw, h); g.closePath(); g.fill();
      layers.push({ canvas: c, f, fixed: false });
    });
    return layers;
  };

  // bruma: degradê da cor do ar, subindo do pé da camada (perspectiva atmosférica)
  A.bruma = function (g, cw, y0, y1, cor, a) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, 'rgba(' + cor + ',0)'); gr.addColorStop(0.55, 'rgba(' + cor + ',' + a * 0.6 + ')'); gr.addColorStop(1, 'rgba(' + cor + ',' + a + ')');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, y0, cw, y1 - y0); g.restore();
  };
  // nuvens de poeira: faixas alongadas e macias, em parallax lento
  A.nuvens = function (roomW, f, y, alt, cor, a, seed) {
    const w = V.W, h = V.H, cw = Math.ceil(roomW * T * f) + w + 60, [c, g] = mk(cw, h), r = V.rng(seed);
    g.save(); g.filter = 'blur(10px)';
    for (let i = 0; i < Math.ceil(cw / 60); i++) {
      const x = r() * cw, yy = y + r() * alt, rw = 90 + r() * 220, rh = 10 + r() * 26;
      const gr = g.createRadialGradient(x, yy, 2, x, yy, rw);
      gr.addColorStop(0, 'rgba(' + cor + ',' + a * (0.4 + r() * 0.6) + ')'); gr.addColorStop(1, 'rgba(' + cor + ',0)');
      g.fillStyle = gr; g.save(); g.translate(x, yy); g.scale(1, rh / rw); g.translate(-x, -yy); g.fillRect(x - rw, yy - rw, rw * 2, rw * 2); g.restore();
      // ventre escuro da nuvem
      const gd = g.createRadialGradient(x, yy + rh * 0.6, 2, x, yy + rh * 0.6, rw * 0.8);
      gd.addColorStop(0, 'rgba(0,0,0,' + a * 0.5 + ')'); gd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gd; g.save(); g.translate(x, yy + rh * 0.6); g.scale(1, rh / rw * 0.7); g.translate(-x, -yy - rh * 0.6); g.fillRect(x - rw, yy - rw, rw * 2, rw * 2); g.restore();
    }
    g.restore();
    return { canvas: c, f, fixed: false, nuvem: true };     // nuvem: deriva com o tempo no modo gráfico (src/graficos.js)
  };

  // ---------- Criaturas ----------
  // Lobo Demônio: criatura deformada, pesadelo do inferno (diretriz do criador, 19/10).
  // Pele esfolada, costelas à mostra, membros longos e desiguais, braço extra, mandíbula aberta em duas, olhos demais.
  A.drawWolf = function (ctx, x, y, facing, state, t, flash, scale) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * scale, scale);
    const dead = state === 'dead';
    const fast = state === 'chase' || state === 'flee' || state === 'attack';
    const ph = t * (fast ? 16 : state === 'patrol' ? 6 : 2);
    if (dead) ctx.rotate(-Math.PI / 2.4), ctx.translate(26, -4);
    const hurt = flash > 0;
    const flesh = hurt ? '#c4452e' : '#5c1a16', dark = hurt ? '#7a2a22' : '#1a0b0a', bone = hurt ? '#f0d8c8' : '#c9b99a', wet = '#8c2218';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const tw = (k) => Math.sin(t * 5 + k) * (dead ? 0 : 1);
    // patas: finas, longas demais, articuladas ao contrário
    const legs = [[-30, 0, 1.15], [-16, Math.PI, 0.9], [20, Math.PI * 0.5, 1.25], [34, Math.PI * 1.5, 1]];
    for (const [lx, off, len] of legs) {
      const sw = dead ? 0.2 : Math.sin(ph + off) * (fast ? 18 : 8);
      const lift = dead ? 0 : Math.max(0, Math.cos(ph + off)) * (fast ? 9 : 3);
      ctx.strokeStyle = dark; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx - 10 * len + sw * 0.4, -22 - lift); ctx.lineTo(lx + sw, -3 - lift); ctx.stroke();
      ctx.strokeStyle = bone; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(lx - 10 * len + sw * 0.4, -22 - lift); ctx.lineTo(lx + sw, -3 - lift); ctx.stroke();
      ctx.strokeStyle = bone; ctx.lineWidth = 2;
      for (const c of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(lx + sw, -3 - lift); ctx.lineTo(lx + sw + 5 + c * 0.3, 2 - lift); ctx.stroke(); }
    }
    // braço extra dobrado saindo das costelas
    ctx.strokeStyle = flesh; ctx.lineWidth = 5;
    const ar = Math.sin(ph * 0.5) * 6;
    ctx.beginPath(); ctx.moveTo(8, -34); ctx.lineTo(18, -16 + ar); ctx.lineTo(34, -8 + ar * 0.4); ctx.stroke();
    ctx.strokeStyle = bone; ctx.lineWidth = 1.5;
    for (const k of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(34, -8 + ar * 0.4); ctx.lineTo(42, -6 + k + ar * 0.4); ctx.stroke(); }
    // corpo magro, de pele esfolada
    const breathe = Math.sin(t * 3 + 1) * 1.6;
    ctx.fillStyle = flesh;
    ctx.beginPath(); ctx.ellipse(2, -40, 42, 17 + breathe * 0.5, -0.06, 0, Math.PI * 2); ctx.fill();
    // costelas à mostra
    ctx.strokeStyle = bone; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const rx = -22 + i * 9; ctx.beginPath(); ctx.moveTo(rx, -50); ctx.quadraticCurveTo(rx + 4, -38, rx + 1, -27 + breathe * 0.3); ctx.stroke(); }
    // coluna com espinhos
    ctx.fillStyle = bone;
    for (let i = 0; i < 9; i++) { const px = -34 + i * 8.5; ctx.beginPath(); ctx.moveTo(px - 2, -55); ctx.lineTo(px + 1, -64 - (i % 3) * 3 + tw(i) * 0.6); ctx.lineTo(px + 4, -55); ctx.fill(); }
    // feridas abertas e fluido
    ctx.fillStyle = wet;
    ctx.beginPath(); ctx.ellipse(-20, -40, 6, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -45, 5, 3, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = wet; ctx.lineWidth = 2;
    const dripL = 4 + ((t * 14) % 14);
    ctx.beginPath(); ctx.moveTo(-20, -37); ctx.lineTo(-20, -37 + dripL); ctx.stroke();
    // rabo: coluna nua terminando em ferrão
    ctx.strokeStyle = flesh; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-42, -42); ctx.quadraticCurveTo(-66, -52 + tw(0) * 5, -72, -30 + tw(2) * 4); ctx.stroke();
    ctx.fillStyle = bone; ctx.beginPath(); ctx.moveTo(-72, -30); ctx.lineTo(-80, -22); ctx.lineTo(-68, -26); ctx.fill();
    // cabeça: crânio inchado, mandíbula aberta ao meio
    const atk = state === 'attack';
    const hx = 46, hy = atk ? -42 : -50;
    const open = atk ? 15 : 5 + Math.sin(t * 4) * 1.5;
    ctx.fillStyle = flesh;
    ctx.beginPath(); ctx.ellipse(hx, hy, 18, 14, 0.1, 0, Math.PI * 2); ctx.fill();
    // focinho de cima e de baixo, boca escancarada
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(hx + 8, hy - 8); ctx.lineTo(hx + 38, hy - 3 - open * 0.2); ctx.lineTo(hx + 10, hy + 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 8, hy + 2); ctx.lineTo(hx + 36, hy + 6 + open); ctx.lineTo(hx + 6, hy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a0707';
    ctx.beginPath(); ctx.moveTo(hx + 10, hy + 1); ctx.lineTo(hx + 34, hy - 1); ctx.lineTo(hx + 33, hy + 5 + open); ctx.lineTo(hx + 8, hy + 3); ctx.fill();
    // dentes irregulares, longos demais
    ctx.fillStyle = bone;
    for (let i = 0; i < 6; i++) {
      const dxp = hx + 12 + i * 4, l = 5 + (i * 7 % 5);
      ctx.beginPath(); ctx.moveTo(dxp, hy); ctx.lineTo(dxp + 1.5, hy + l); ctx.lineTo(dxp + 3, hy); ctx.fill();
      ctx.beginPath(); ctx.moveTo(dxp, hy + 4 + open); ctx.lineTo(dxp + 1.5, hy + 4 + open - l + 1); ctx.lineTo(dxp + 3, hy + 4 + open); ctx.fill();
    }
    // baba escorrendo
    ctx.strokeStyle = 'rgba(200,60,40,0.7)'; ctx.lineWidth = 1.5;
    for (const k of [0, 1, 2]) { const bx = hx + 16 + k * 7, bl = 4 + ((t * 9 + k * 5) % 12); ctx.beginPath(); ctx.moveTo(bx, hy + 6 + open); ctx.lineTo(bx, hy + 6 + open + bl); ctx.stroke(); }
    // chifres tortos e assimétricos
    ctx.strokeStyle = bone; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx - 6, hy - 10); ctx.quadraticCurveTo(hx - 18, hy - 22, hx - 8, hy - 36); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx + 2, hy - 12); ctx.quadraticCurveTo(hx + 10, hy - 22, hx + 2, hy - 28); ctx.stroke();
    // olhos: quatro, de tamanhos diferentes, brilho doentio
    const eyes = [[hx + 6, hy - 4, 3.4], [hx + 14, hy - 7, 2.4], [hx - 2, hy - 7, 2], [hx + 2, hy + 2, 1.6]];
    for (const [ex, ey, r] of eyes) {
      if (dead) {
        ctx.strokeStyle = '#777'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2); ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2); ctx.stroke();
      } else {
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 4);
        g.addColorStop(0, 'rgba(255,200,40,0.9)'); g.addColorStop(1, 'rgba(255,60,10,0)');
        ctx.fillStyle = g; ctx.fillRect(ex - r * 4, ey - r * 4, r * 8, r * 8);
        ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#200'; ctx.fillRect(ex - 0.5, ey - r * 0.6, 1, r * 1.2);
      }
    }
    ctx.restore();
  };

  // ---------- NPCs (marionete vetorial) ----------
  A.drawPuppet = function (ctx, def, x, y, facing, moving, t, salto) {   // salto: progresso 0..1 do pulo (no ar) ou null
    // quem tem sprite do autor nunca vira boneco desenhado por código
    if (def && def.spr && A.stat && A.stat[def.spr]) {
      if (def.filtro) { ctx.save(); ctx.filter = def.filtro; }
      const ok = A.drawStatic(def.spr, ctx, x, y, facing, moving ? 'patrol' : 'idle', t, 0, 0, 0, null, def.esc || 1);
      if (def.filtro) ctx.restore();
      if (ok) return;
    }
    if (def && def.actor && A.hasActor(def.actor)) {   // personagem com arte do autor: usa as poses
      def._mem = def._mem || { ph: Math.random() * 6 };
      if (A.drawActor(def.actor, ctx, x, y, facing, { pose: salto != null ? 'jump' : moving ? 'walk' : 'idle', prog: salto, t, speed: 110, h: def.ah || def.h, mem: def._mem })) return;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing, 1);
    const h = def.h || 100;
    const ph = moving ? t * 9 : t * 2;
    const swing = moving ? 14 : 2;
    const bob = moving ? Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2) * 1;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const legTop = -h * 0.42;
    // pernas
    for (const s of [1, -1]) {
      ctx.strokeStyle = def.pants; ctx.lineWidth = 11;
      const a = Math.sin(ph) * swing * s;
      ctx.beginPath(); ctx.moveTo(0, legTop - bob); ctx.lineTo(a, -4); ctx.stroke();
      ctx.strokeStyle = def.boots || '#1a1410'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(a, -6); ctx.lineTo(a + 6, -3); ctx.stroke();
    }
    // braço de trás
    const shoulderY = -h * 0.76 - bob;
    ctx.strokeStyle = def.skin; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-2, shoulderY + 6); ctx.lineTo(-Math.sin(ph) * swing * 0.8, shoulderY + 34); ctx.stroke();
    // torso
    ctx.fillStyle = def.tunic;
    ctx.beginPath(); ctx.roundRect(-14, shoulderY, 28, h * 0.36, 6); ctx.fill();
    if (def.belt) { ctx.fillStyle = def.belt; ctx.fillRect(-14, shoulderY + h * 0.26, 28, 5); }
    if (def.scarf) {
      ctx.fillStyle = def.scarf;
      ctx.beginPath(); ctx.roundRect(-12, shoulderY - 3, 24, 9, 4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, shoulderY + 4); ctx.lineTo(-24 - Math.sin(t * 5) * 3, shoulderY + 14); ctx.lineTo(-10, shoulderY + 10); ctx.fill();
    }
    // braço da frente
    ctx.strokeStyle = def.skin; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(2, shoulderY + 6); ctx.lineTo(Math.sin(ph) * swing * 0.8 + 4, shoulderY + 34); ctx.stroke();
    // cabeça
    const hy = shoulderY - 15;
    ctx.fillStyle = def.skin; ctx.beginPath(); ctx.arc(2, hy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(1, hy - 3, 14, Math.PI * 0.95, Math.PI * 2.1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-12, hy - 2); ctx.lineTo(-22 - Math.sin(t * 3) * 2, hy + 10); ctx.lineTo(-8, hy + 6); ctx.fill();
    ctx.fillStyle = '#1a1410'; ctx.fillRect(7, hy - 2, 3, 4);
    ctx.restore();
  };

  // arquibancadas do Coliseu: muro, bandeiras e fileiras de espectadores (camada de fundo com paralaxe leve)
  A.arenaStands = function (roomW) {
    const w = V.W, h = V.H, f = 0.12, cw = Math.ceil(roomW * T * f) + w + 40;
    const [c, g] = mk(cw, h), r = V.rng(77);
    const wall = g.createLinearGradient(0, 70, 0, 450); wall.addColorStop(0, '#2a1e15'); wall.addColorStop(1, '#17110c');
    g.fillStyle = wall; g.fillRect(0, 70, cw, 380);
    g.fillStyle = '#3a2b1e'; g.fillRect(0, 62, cw, 12); g.fillStyle = '#1a120c'; g.fillRect(0, 74, cw, 4);    // beiral
    // multidão sombria: tons apagados, quase silhueta; o que se lê é a massa de gente, não as cores
    const skins = ['#5a4636', '#4e3c2e', '#44342a', '#5e4a3a', '#3a2c22'], cloth = ['#2a1a18', '#1c2026', '#22261c', '#2e2818', '#261a24', '#18181a', '#34200f'];
    for (let row = 0; row < 5; row++) {
      const y = 150 + row * 56;
      g.fillStyle = '#4a382a'; g.fillRect(0, y + 22, cw, 10); g.fillStyle = '#241912'; g.fillRect(0, y + 32, cw, 6);   // degrau
      for (let x = -10 + (row % 2) * 11; x < cw; x += 15 + r() * 6) {
        const s = 0.85 + row * 0.07, sy = y + 22;
        g.fillStyle = cloth[(r() * cloth.length) | 0]; g.fillRect(x - 8 * s, sy - 18 * s, 16 * s, 18 * s);           // ombros
        g.fillStyle = skins[(r() * skins.length) | 0]; g.beginPath(); g.arc(x, sy - 24 * s, 6.5 * s, 0, 6.28); g.fill();   // cabeça
        if (r() < 0.22) { g.strokeStyle = g.fillStyle; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x + 7 * s, sy - 14 * s); g.lineTo(x + 12 * s, sy - 32 * s); g.stroke(); }   // braço erguido
      }
    }
    const COL = V.TILESETS && V.TILESETS.cidade && V.TILESETS.cidade.props && (V.TILESETS.cidade.props.colunas || []).filter((q) => q.img && q.img.naturalWidth && q.h > q.w * 3);
    for (let x = 40; x < cw; x += 210) {    // pilares (as colunas pintadas do autor, quando há) e bandeiras Boamek
      const tl = g.createRadialGradient(x + 105, 200, 10, x + 105, 200, 130); tl.addColorStop(0, 'rgba(255,140,60,0.16)'); tl.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = tl; g.fillRect(x, 60, 210, 300);       // luz de tocha entre os pilares
      const q = COL && COL.length ? COL[Math.floor(x / 210) % COL.length] : null;
      if (q) { const pw = Math.round(q.w * 390 / q.h); g.drawImage(q.img, x - pw / 2, 64, pw, 390); }
      else { g.fillStyle = '#120c08'; g.fillRect(x - 9, 70, 18, 380); }
      g.fillStyle = '#4e1414'; g.beginPath(); g.moveTo(x - 22, 90); g.lineTo(x + 22, 90); g.lineTo(x + 22, 170); g.lineTo(x, 150); g.lineTo(x - 22, 170); g.closePath(); g.fill();
      g.fillStyle = '#8a6a2a'; g.fillRect(x - 3, 100, 6, 36); g.fillRect(x - 10, 114, 20, 5);
    }
    // a multidão vira massa: um pouco fora de foco, escura em cima, com a luz das tochas por baixo
    const tmp = mk(cw, h); tmp[1].filter = 'blur(2.6px) saturate(0.6)'; tmp[1].drawImage(c, 0, 0); g.clearRect(0, 0, cw, h); g.drawImage(tmp[0], 0, 0);
    const esc = g.createLinearGradient(0, 70, 0, 450); esc.addColorStop(0, 'rgba(2,1,1,0.9)'); esc.addColorStop(0.55, 'rgba(2,1,1,0.68)'); esc.addColorStop(1, 'rgba(2,1,1,0.5)');
    g.fillStyle = esc; g.fillRect(0, 70, cw, 380);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let x = 105; x < cw; x += 210) { const tl = g.createRadialGradient(x, 330, 6, x, 330, 150); tl.addColorStop(0, 'rgba(255,120,40,0.16)'); tl.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = tl; g.fillRect(x - 150, 180, 300, 300); }
    g.restore();
    return { canvas: c, f, fixed: false };
  };

  // ---------- Auras de Origami (só aparecem com a habilidade ativa) ----------
  // kinds: sombra (Zero, Draven), dragao (Frenesi de Zero), trevas (Kael), runas (Elysia), raio (Gareth), veneno (Isis), terra (Liam)
  const AURA = {
    sombra: { halo: 'rgba(20,10,30,0.45)', smoke: 'rgba(8,6,12,0.55)' },
    dragao: { halo: 'rgba(255,130,30,0.45)', smoke: null },
    trevas: { halo: 'rgba(130,60,200,0.5)', smoke: 'rgba(8,6,12,0.55)' },
    runas: { halo: 'rgba(70,200,90,0.45)', smoke: null },
    raio: { halo: 'rgba(255,225,60,0.5)', smoke: null },
    veneno: { halo: 'rgba(130,16,48,0.5)', smoke: null },
    terra: { halo: 'rgba(216,184,120,0.4)', smoke: null },
  };
  A.AURAS = AURA;
  A.AURA_RGB = { sombra: '90,50,140', dragao: '255,130,30', trevas: '150,70,220', runas: '80,220,100', raio: '255,230,70', veneno: '170,20,60', terra: '220,190,130' };
  function hz(i, n) { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }
  A.drawAura = function (ctx, x, y, h, kind, t, k) {
    const a = AURA[kind]; if (!a) return;
    k = k == null ? 1 : k;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.max(0, Math.min(1, k));
    const g = ctx.createRadialGradient(0, -h * 0.5, 6, 0, -h * 0.5, h * 0.9);
    g.addColorStop(0, a.halo); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-h, -h * 1.5, h * 2, h * 2);
    if (a.smoke) {    // fumaça negra que sobe e gira em volta do corpo
      for (let i = 0; i < 14; i++) {
        const ph = (t * (0.5 + hz(i, 1) * 0.5) + hz(i, 2) * 3) % 1, ang = hz(i, 3) * 6.28 + t * 1.3;
        const px = Math.cos(ang) * (16 + hz(i, 4) * 14), py = -ph * h * 1.05 + 4, r = 7 + hz(i, 5) * 9 + ph * 8;
        ctx.fillStyle = a.smoke.replace('0.55', String(0.5 * (1 - ph)));
        ctx.beginPath(); ctx.arc(px, py, r, 0, 6.28); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    if (kind === 'dragao') {   // dragão de chamas laranja serpenteando em volta de Zero
      const N = 26;
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? 'rgba(255,215,110,0.85)' : 'rgba(255,110,20,0.75)'; ctx.lineWidth = pass ? 5 : 12; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const u = i / N, yy = -u * h * 1.25 + 8, xx = Math.sin(u * 7 - t * 4) * (26 - u * 10) + Math.sin(t * 2) * 4;
          if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
        }
        ctx.stroke();
      }
      const hx = Math.sin(7 - t * 4) * 16, hy = -h * 1.25 + 8;     // cabeça: focinho, chifres, olho
      ctx.fillStyle = 'rgba(255,170,50,0.95)';
      ctx.beginPath(); ctx.moveTo(hx - 12, hy + 6); ctx.lineTo(hx + 4, hy - 8); ctx.lineTo(hx + 22, hy - 2); ctx.lineTo(hx + 8, hy + 10); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - 6, hy - 4); ctx.lineTo(hx - 16, hy - 20); ctx.lineTo(hx + 2, hy - 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,220,1)'; ctx.fillRect(hx + 6, hy - 3, 4, 3);
      for (let i = 0; i < 9; i++) { const ph = (t * 1.1 + hz(i, 7)) % 1; ctx.fillStyle = 'rgba(255,150,40,' + (0.8 * (1 - ph)) + ')'; ctx.beginPath(); ctx.arc((hz(i, 8) - 0.5) * 50, -ph * h * 1.2, 3 + hz(i, 9) * 3, 0, 6.28); ctx.fill(); }
    } else if (kind === 'raio') {
      ctx.strokeStyle = 'rgba(255,240,120,0.95)'; ctx.lineWidth = 2.5;
      for (let b = 0; b < 4; b++) {
        if (Math.floor(t * 14 + b * 3) % 3 === 0) continue;
        let px = (hz(b, Math.floor(t * 14)) - 0.5) * 50, py = -h * 0.1; ctx.beginPath(); ctx.moveTo(px, py);
        for (let i = 1; i < 6; i++) { px += (hz(b + i, Math.floor(t * 14)) - 0.5) * 26; py -= h * 0.18; ctx.lineTo(px, py); }
        ctx.stroke();
      }
    } else if (kind === 'runas') {
      ctx.strokeStyle = 'rgba(120,255,140,0.95)'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const ang = t * 1.6 + i * 1.256, rx = Math.cos(ang) * 38, ry = -h * 0.5 + Math.sin(ang) * 18 - Math.sin(t + i) * 10;
        ctx.beginPath(); ctx.moveTo(rx - 5, ry - 6); ctx.lineTo(rx, ry + 6); ctx.lineTo(rx + 5, ry - 4); ctx.moveTo(rx - 4, ry); ctx.lineTo(rx + 4, ry + 1); ctx.stroke();
      }
    } else if (kind === 'terra') {
      for (let i = 0; i < 28; i++) {
        const ang = t * (0.8 + hz(i, 1)) + hz(i, 2) * 6.28, r = 20 + hz(i, 3) * 26, py = -h * 0.5 + Math.sin(ang * 1.3) * h * 0.45;
        ctx.fillStyle = 'rgba(226,196,130,0.85)'; ctx.fillRect(Math.cos(ang) * r, py, 3, 3);
      }
    } else if (kind === 'veneno') {
      for (let i = 0; i < 10; i++) {
        const ph = (t * 0.7 + hz(i, 1)) % 1; ctx.fillStyle = 'rgba(170,20,60,' + (0.7 * (1 - ph)) + ')';
        ctx.beginPath(); ctx.arc((hz(i, 2) - 0.5) * 44, -ph * h, 3 + hz(i, 3) * 4, 0, 6.28); ctx.fill();
      }
    }
    ctx.restore();
  };

  // ---------- tochas ----------
  // parede: suporte de ferro com cabo e chama; held: tocha empunhada por Zero
  A.drawTorch = function (ctx, x, y, t, kind) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'wall') {
      ctx.fillStyle = '#1a1512'; ctx.fillRect(-9, 4, 18, 5); ctx.fillRect(-3, 4, 6, 14);       // suporte na parede
      ctx.fillStyle = '#2a2018'; ctx.fillRect(-2.5, -26, 5, 32);
    } else if (kind === 'ground') {
      ctx.rotate(-1.15); ctx.fillStyle = '#2a2018'; ctx.fillRect(-2.5, -4, 5, 34); ctx.rotate(1.15); ctx.translate(-14, 4);
    } else { ctx.fillStyle = '#2a2018'; ctx.fillRect(-2, -8, 4, 22); }
    const top = kind === 'wall' ? -26 : (kind === 'ground' ? -16 : -10);
    ctx.fillStyle = '#120d09'; ctx.fillRect(-4, top - 2, 8, 6);
    if (A.drawFlame(ctx, 0, top + 4, kind === 'held' ? 30 : 38, t, x * 0.01)) { ctx.restore(); return; }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.2, fl = Math.sin(t * (11 + i * 3) + i * 2) * 2.5;
      ctx.fillStyle = i < 1 ? 'rgba(255,100,20,0.85)' : i < 3 ? 'rgba(255,170,60,0.85)' : 'rgba(255,240,170,0.9)';
      ctx.beginPath(); ctx.moveTo(-6 * k, top); ctx.quadraticCurveTo(-5 * k + fl, top - 16 * k, fl * 0.6, top - 30 * k - Math.sin(t * 13 + i) * 3); ctx.quadraticCurveTo(5 * k + fl, top - 16 * k, 6 * k, top); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  // ---------- Objetos do autor (assets/props, V.PROPS): fogo animado, brilho de item, quebráveis, cenário ----------
  A.pr = {};
  A.loadProps = function () {
    const jobs = [], ld = (f) => { const i = new Image(); jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = 'assets/props/' + f; return i; };
    for (const k in (V.PROPS || {})) {
      const d = V.PROPS[k];
      if (d.frames) { A.pr[k] = d.frames.map((f) => f && f.file ? { img: ld(f.file), w: f.w, h: f.h, name: f.name } : null); A.pr[k].add = !!d.add; }
      else if (d.file) A.pr[k] = { img: ld(d.file), w: d.w, h: d.h };
    }
    return Promise.all(jobs);
  };
  const okImg = (o) => o && o.img && o.img.naturalWidth;
  A.hasProp = (k, i) => { const p = A.pr[k]; return !!(p && (Array.isArray(p) ? okImg(p[i || 0]) : okImg(p))); };
  // objeto com a base em (x, y), altura h; opts: { i (quadro), face, alpha }
  A.drawProp = function (ctx, k, x, y, h, o) {
    o = o || {}; let p = A.pr[k]; if (Array.isArray(p)) p = p[o.i || 0]; if (!okImg(p)) return false;
    const w = p.w * h / p.h; ctx.save(); ctx.translate(x, y); if (o.face < 0) ctx.scale(-1, 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.drawImage(p.img, -w / 2, -h, w, h); ctx.restore(); return true;
  };
  A.propIcon = function (ctx, k, name, x, y, s) {   // ícone de um conjunto (comida, chaves, ervas...) centrado em (x, y)
    const L = A.pr[k]; if (!Array.isArray(L)) return false; const p = L.find((q) => q && q.name === name); if (!okImg(p)) return false;
    const sc = s / Math.max(p.w, p.h); ctx.drawImage(p.img, x - p.w * sc / 2, y - p.h * sc / 2, p.w * sc, p.h * sc); return true;
  };
  // chama dos sprites de fogo (6 quadros, luz aditiva); seed desencontra chamas vizinhas
  A.drawFlame = function (ctx, x, y, h, t, seed) {
    const L = A.pr.fogo; if (!L || !okImg(L[0])) return false;
    const n = L.length, f = (t * 11 + (seed || 0) * 2.3), i = Math.floor(f) % n, j = (i + 1) % n, q = f - Math.floor(f);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [p, a] of [[L[i], 1 - q], [L[j], q]]) { if (!okImg(p)) continue; const w = p.w * h / p.h; ctx.globalAlpha = a; ctx.drawImage(p.img, x - w / 2, y - h, w, h); }
    ctx.restore(); return true;
  };
  // brilho dourado pulsante de quem tem algo para pegar
  A.drawGlow = function (ctx, x, y, size, t) {
    const L = A.pr.brilho; if (!L || !okImg(L[0])) return false;
    const n = L.length, f = t * 2.2, i = Math.floor(f) % n, j = (i + 1) % n, q = f - Math.floor(f), pul = 0.85 + Math.sin(t * 3.2) * 0.15;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [p, a] of [[L[i], 1 - q], [L[j], q]]) { if (!okImg(p)) continue; const s = size * pul; ctx.globalAlpha = a * 0.55; ctx.drawImage(p.img, x - s / 2, y - s / 2, s, s); }
    ctx.restore(); return true;
  };

  // ---------- Objetos ----------
  A.drawFire = function (ctx, x, y, t, lit) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(18, -14); ctx.moveTo(22, -4); ctx.lineTo(-18, -14); ctx.stroke();
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, -22, 4, 0, -22, 150);
      g.addColorStop(0, 'rgba(255,150,50,0.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = g; ctx.fillRect(-160, -180, 320, 320);
      if (A.drawFlame(ctx, -9, -4, 62, t, 1) && A.drawFlame(ctx, 8, -6, 70, t * 1.07, 3.7) && A.drawFlame(ctx, 0, -8, 82, t * 0.93, 7.1)) { ctx.restore(); return; }
      for (let i = 0; i < 5; i++) {
        const k = 1 - i * 0.16, fl = Math.sin(t * (9 + i * 2) + i) * 4;
        ctx.fillStyle = i < 2 ? 'rgba(255,120,30,0.85)' : i < 4 ? 'rgba(255,190,70,0.85)' : 'rgba(255,240,170,0.9)';
        ctx.beginPath(); ctx.moveTo(-14 * k, -12);
        ctx.quadraticCurveTo(-10 * k + fl, -34 * k - 10, fl * 0.5, -54 * k - 8 - Math.sin(t * 11 + i) * 4);
        ctx.quadraticCurveTo(10 * k + fl, -34 * k - 10, 14 * k, -12); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  };

  A.drawSpikes = function (ctx, x, y, w) {
    // estacas de madeira pintadas pelo autor, lado a lado na largura da armadilha
    const K = V.TILESETS && V.TILESETS._comum && (V.TILESETS._comum.kit_estacas || []).filter((q) => q.img && q.img.naturalWidth);
    if (K && K.length) {
      const q = K[0], h = 56, pw = Math.round(q.w * h / q.h);
      const n = Math.max(2, Math.round(w / (pw * 0.6)));
      // fosso escuro embaixo: separa a armadilha do chão claro (sem isso ela some entre os ossos)
      ctx.save(); ctx.fillStyle = 'rgba(8,4,2,0.75)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 2, w * 0.62, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,10,6,0.55)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x + w * (0.2 + i * 0.2), y + 1, 7 + (i % 2) * 5, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      const t = performance.now() / 1000;
      for (let i = 0; i < n; i++) {
        const cx = x + (i + 0.5) * w / n, hh = h * (i % 2 ? 0.82 : 1);
        ctx.save(); ctx.translate(Math.round(cx), Math.round(y + 4)); if (i % 2) ctx.scale(-1, 1); ctx.rotate((i % 3 - 1) * 0.08);
        ctx.filter = 'brightness(1.55) contrast(1.3)';      // perigo tem que se ler: as pontas mais claras que o chão
        ctx.drawImage(q.img, -pw / 2, -hh, pw, hh); ctx.restore();
        // ponta de ferro com brilho frio e sangue seco: lê como "machuca"
        ctx.save(); ctx.fillStyle = '#d9d4cc'; ctx.fillRect(Math.round(cx - 1), Math.round(y + 4 - hh), 2, 7);
        ctx.fillStyle = '#7a120c'; ctx.fillRect(Math.round(cx - 2), Math.round(y + 11 - hh), 4, 5);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + i * 1.7);
        ctx.fillStyle = '#fff2d8'; ctx.fillRect(Math.round(cx - 1), Math.round(y + 3 - hh), 2, 2); ctx.restore();
      }
      return;
    }
    ctx.save(); ctx.translate(x, y);
    const n = Math.max(1, Math.round(w / 16));
    for (let i = 0; i < n; i++) {
      const bx = i * (w / n), bw = w / n;
      ctx.fillStyle = '#cfc6b0';
      ctx.beginPath(); ctx.moveTo(bx + 1, 0); ctx.lineTo(bx + bw / 2, -30 - (i % 2) * 8); ctx.lineTo(bx + bw - 1, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(bx + bw / 2, -30 - (i % 2) * 8); ctx.lineTo(bx + bw - 1, 0); ctx.lineTo(bx + bw / 2, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  // Pontos de interesse (entidade 'sign'): cada um desenhado como o objeto que é na história.
  A.drawPonto = function (ctx, e, x, y, G, cam) {
    const f = e.forma, C = (V.TILESETS && V.TILESETS._comum) || {}, ok = (q) => q && q.img && q.img.naturalWidth;
    const pedra = (wx, wy, w, h) => (V.cenario && V.cenario.bloco ? V.cenario.bloco(ctx, wx, wy, w, h, cam) : (ctx.fillStyle = '#2a2420', ctx.fillRect(wx - cam.x, wy - cam.y, w, h), true));
    const sombraChao = (w) => { const g = ctx.createRadialGradient(x, y, 2, x, y, w); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.18); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - w, y - w, w * 2, w * 2); ctx.restore(); };
    const risco = (x0, y0, x1, y1) => { ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = 'rgba(200,180,150,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 1, y0 + 1); ctx.lineTo(x1 + 1, y1 + 1); ctx.stroke(); };
    if (f === 'nada' || f === 'observar') return;
    if (f === 'alavanca') {
      // painel de ferro chumbado num pedestal de pedra; a alavanca desce quando puxada
      const feita = G && (G.S.flags.av_t3_ok || (G.S.flags.alav || '').includes(e.letra));
      pedra(e.x - 30, e.y - 58, 60, 58);
      const px = Math.round(x - 20), py = Math.round(y - 112);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px + 4, py + 4, 40, 58);
      const g = ctx.createLinearGradient(0, py, 0, py + 58); g.addColorStop(0, '#4a4640'); g.addColorStop(1, '#23201c'); ctx.fillStyle = g; ctx.fillRect(px, py, 40, 58);
      ctx.strokeStyle = '#121010'; ctx.lineWidth = 2; ctx.strokeRect(px, py, 40, 58);
      ctx.fillStyle = '#0c0a09'; ctx.fillRect(Math.round(x - 3), py + 8, 6, 42);          // trilho
      const ly = feita ? py + 46 : py + 12;
      ctx.fillStyle = '#3a3530'; ctx.fillRect(Math.round(x - 3), ly - 2, 30, 6);           // haste
      ctx.fillStyle = '#6a2a1a'; ctx.fillRect(Math.round(x + 24), ly - 6, 10, 14);         // punho
      ctx.fillStyle = '#c9b08a'; ctx.font = 'bold 15px serif'; ctx.textAlign = 'center'; ctx.fillText(e.letra || '', x - 10, py + 22);
      if (feita) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,80,0.25)'; ctx.beginPath(); ctx.arc(x - 10, py + 36, 6, 0, 7); ctx.fill(); ctx.restore(); }
      return;
    }
    if (f === 'incubadora') {
      // cilindro de vidro grosso, líquido turvo, uma forma pequena encolhida lá dentro; o vidro deixa a parede aparecer
      const w = 62, h = 190, x0 = Math.round(x - w / 2), y0 = Math.round(y - h);
      sombraChao(w);
      ctx.fillStyle = 'rgba(14,22,18,0.35)'; ctx.fillRect(x0, y0 + 22, w, h - 46);
      const liq = ctx.createLinearGradient(0, y0 + 40, 0, y - 24); liq.addColorStop(0, 'rgba(50,74,56,0.3)'); liq.addColorStop(0.6, 'rgba(26,40,30,0.55)'); liq.addColorStop(1, 'rgba(12,18,14,0.8)');
      ctx.fillStyle = liq; ctx.fillRect(x0 + 2, y0 + 44, w - 4, h - 68);
      ctx.fillStyle = 'rgba(140,190,150,0.35)'; ctx.fillRect(x0 + 2, y0 + 44, w - 4, 2);                       // nível do líquido
      for (let i = 0; i < 5; i++) { const by = y - 30 - ((e.t * 18 + i * 29) % (h - 80)); ctx.fillStyle = 'rgba(180,220,180,0.3)'; ctx.beginPath(); ctx.arc(x0 + 10 + i * 10, by, 1.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(6,10,8,0.7)'; ctx.beginPath(); ctx.ellipse(x + 2, y - 80, 13, 22, 0.15, 0, 7); ctx.fill();      // forma encolhida
      ctx.beginPath(); ctx.arc(x - 4, y - 104, 8, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x0 + 7, y0 + 26, 6, h - 54);                        // reflexo no vidro
      ctx.strokeStyle = 'rgba(10,14,12,0.9)'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0 + 22, w, h - 46);
      for (const yy of [y0, y - 24]) { const gm = ctx.createLinearGradient(0, yy, 0, yy + 24); gm.addColorStop(0, '#3a3632'); gm.addColorStop(1, '#161412'); ctx.fillStyle = gm; ctx.fillRect(x0 - 8, yy, w + 16, 24); ctx.fillStyle = '#5a544c'; for (let k = 0; k < 5; k++) ctx.fillRect(x0 - 4 + k * (w + 8) / 4, yy + 10, 3, 3); }
      ctx.strokeStyle = '#1c1a18'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0 + 14, y0); ctx.lineTo(x0 + 14, y0 - 70); ctx.moveTo(x0 + w - 14, y0); ctx.quadraticCurveTo(x0 + w - 14, y0 - 40, x0 + w + 30, y0 - 50); ctx.stroke();
      return;
    }
    if (f === 'inscricao') {
      const voz = e.ev && /^voz_/.test(e.ev), y0 = y - 110;
      if (voz) {      // marcas antigas na pedra; respiram uma luz fraca, como brasa
        const a = 0.25 + 0.2 * Math.sin(e.t * 1.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,60,30,' + a * 0.4 + ')'; ctx.beginPath(); ctx.ellipse(x, y0 + 20, 46, 30, 0, 0, 7); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(210,90,50,' + (a + 0.3) + ')'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const xx = x - 30 + i * 15; ctx.beginPath(); ctx.moveTo(xx, y0 + 6); ctx.lineTo(xx + 5, y0 + 22); ctx.lineTo(xx - 2, y0 + 34); if (i % 2) { ctx.moveTo(xx - 4, y0 + 16); ctx.lineTo(xx + 7, y0 + 14); } ctx.stroke(); }
      } else if (/^Riscos/.test(e.text || '')) {     // contagem de dias riscada na rocha
        for (let i = 0; i < 18; i++) { const xx = x - 40 + (i % 9) * 9 + (i % 5 === 4 ? 0 : 0), yy = y0 + 10 + Math.floor(i / 9) * 30; if (i % 5 === 4) risco(xx - 34, yy + 18, xx + 2, yy + 2); else risco(xx, yy, xx, yy + 22); }
      } else {      // frase arranhada na parede
        for (let l = 0; l < 3; l++) for (let i = 0; i < 9; i++) { const xx = x - 44 + i * 10, yy = y0 + 8 + l * 16; risco(xx, yy + 8, xx + 5, yy); if (i % 3 === 0) risco(xx + 2, yy + 4, xx + 8, yy + 4); }
      }
      return;
    }
    if (f === 'simbolo') {
      const A = V.TILESETS && (V.TILESETS.ruinas || V.TILESETS.rochas), L = A && A.props && (A.props.colunas || []).filter((q) => ok(q) && q.w > q.h * 0.55);
      if (L && L.length) { const q = L[0], w = 170, h = Math.round(w * q.h / q.w); sombraChao(w * 0.6); ctx.save(); ctx.filter = 'sepia(0.3) brightness(0.8)'; ctx.drawImage(q.img, Math.round(x - w / 2), Math.round(y - h + 8), w, h); ctx.restore(); }
      const sy = y - 150, a = 0.55 + 0.25 * Math.sin(e.t * 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, sy, 2, x, sy, 34); g.addColorStop(0, 'rgba(255,200,90,' + a * 0.5 + ')'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - 34, sy - 34, 68, 68); ctx.restore();
      ctx.strokeStyle = 'rgba(220,180,80,' + (a + 0.2) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, sy, 11, 0.5, Math.PI * 2 - 0.5); ctx.stroke();
      for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x + dx, sy + 4); ctx.lineTo(x + dx, sy + 20); ctx.stroke(); }
      return;
    }
    if (f === 'porta_sangue' || f === 'porta_dupla') {
      const P = C.porta_tranca; if (!ok(P)) return;
      const ph = 160, pw = Math.round(ph * P.w / P.h), n = f === 'porta_dupla' ? 2 : 1, tot = pw * n;
      pedra(e.x - tot / 2 - 20, e.y - ph - 26, tot + 40, ph + 26);
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(Math.round(x - tot / 2 - 4), Math.round(y - ph - 4), tot + 8, ph + 4);
      for (let i = 0; i < n; i++) { ctx.save(); if (i) { ctx.translate(Math.round(x + tot / 2), 0); ctx.scale(-1, 1); ctx.drawImage(P.img, 0, Math.round(y - ph), pw, ph); } else ctx.drawImage(P.img, Math.round(x - tot / 2), Math.round(y - ph), pw, ph); ctx.restore(); }
      if (f === 'porta_sangue') {     // as frestas sangram uma luz vermelha que pulsa
        const a = 0.3 + 0.25 * Math.sin(e.t * 1.3);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,20,20,' + a + ')';
        ctx.fillRect(Math.round(x - 1), Math.round(y - ph + 6), 2, ph - 10); ctx.fillRect(Math.round(x - tot / 2 + 4), Math.round(y - 3), tot - 8, 2); ctx.restore();
        ctx.fillStyle = '#3a0e0c'; ctx.beginPath(); ctx.arc(x, y - ph * 0.55, 9, 0, 7); ctx.fill();
      } else for (const dx of [-tot / 4, tot / 4]) { ctx.fillStyle = '#7a1612'; ctx.beginPath(); ctx.arc(x + dx, y - ph * 0.5, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#c9a24a'; ctx.fillRect(x + dx - 1, y - ph * 0.5 - 4, 2, 8); }
      return;
    }
    if (f === 'selo' || f === 'placa_parede') {
      const w = f === 'selo' ? 34 : 70, h = f === 'selo' ? 40 : 34, x0 = Math.round(x - w / 2), y0 = Math.round(y - 120);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + 4, y0 + 4, w, h);
      const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#4a443c'); g.addColorStop(1, '#25211d'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = '#151210'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, w, h);
      for (const [px, py] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4]]) { ctx.fillStyle = '#7a6a52'; ctx.fillRect(x0 + px - 1, y0 + py - 1, 3, 3); }
      if (f === 'selo') { ctx.fillStyle = '#6e1410'; ctx.beginPath(); ctx.arc(x, y0 + h / 2, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a0806'; ctx.stroke(); }
      else for (let l = 0; l < 3; l++) { ctx.fillStyle = 'rgba(170,150,120,0.55)'; ctx.fillRect(x0 + 8, y0 + 8 + l * 8, w - 16 - (l === 2 ? 20 : 0), 2); }
      return;
    }
    if (f === 'quadro') {
      sombraChao(40);
      ctx.fillStyle = '#241a12'; ctx.fillRect(Math.round(x - 34), Math.round(y - 96), 6, 96); ctx.fillRect(Math.round(x + 28), Math.round(y - 96), 6, 96);
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(Math.round(x - 40), Math.round(y - 100), 80, 56); ctx.strokeStyle = '#140e09'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(x - 40), Math.round(y - 100), 80, 56);
      const papeis = [[-32, -94, 22, 26, -0.08], [-6, -96, 20, 30, 0.05], [16, -92, 20, 22, -0.04], [-24, -66, 18, 18, 0.1]];
      for (const [px, py, w, h, r] of papeis) { ctx.save(); ctx.translate(x + px + w / 2, y + py + h / 2); ctx.rotate(r); ctx.fillStyle = '#8a7a5c'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = 'rgba(40,30,20,0.6)'; for (let l = 0; l < 3; l++) ctx.fillRect(-w / 2 + 3, -h / 2 + 4 + l * 5, w - 6, 1.5); ctx.fillStyle = '#5a1a14'; ctx.fillRect(-1.5, -h / 2 - 1, 3, 3); ctx.restore(); }
      return;
    }
    if (f === 'marco') {
      pedra(e.x - 18, e.y - 78, 36, 78);
      for (let l = 0; l < 4; l++) risco(x - 9, y - 62 + l * 10, x + 9, y - 62 + l * 10);
      return;
    }
    // tábua: placa de madeira num poste, gasta e escura
    sombraChao(22);
    ctx.fillStyle = '#2e2116'; ctx.fillRect(Math.round(x - 3), Math.round(y - 50), 6, 50);
    ctx.fillStyle = '#4a3622'; ctx.fillRect(Math.round(x - 22), Math.round(y - 62), 44, 22);
    ctx.strokeStyle = '#160f09'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(x - 22), Math.round(y - 62), 44, 22);
    ctx.fillStyle = 'rgba(160,140,110,0.5)'; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(x - 15), Math.round(y - 57 + i * 5), 30 - i * 6, 2);
  };

  // barril de água: aduelas de madeira, aros de ferro, tampa entreaberta
  A.drawBarril = function (ctx, x, y, t) {
    const w = 40, h = 54, x0 = Math.round(x - w / 2), y0 = Math.round(y - h);
    const g0 = ctx.createRadialGradient(x, y, 2, x, y, 34); g0.addColorStop(0, 'rgba(0,0,0,0.5)'); g0.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.2); ctx.translate(-x, -y); ctx.fillStyle = g0; ctx.fillRect(x - 34, y - 34, 68, 68); ctx.restore();
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#2a1c12'); g.addColorStop(0.4, '#5a3e26'); g.addColorStop(1, '#22160e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 + 3, y0); ctx.quadraticCurveTo(x0 - 3, y0 + h / 2, x0 + 3, y0 + h); ctx.lineTo(x0 + w - 3, y0 + h); ctx.quadraticCurveTo(x0 + w + 3, y0 + h / 2, x0 + w - 3, y0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * w / 5, y0 + 1); ctx.lineTo(x0 + i * w / 5, y0 + h - 1); ctx.stroke(); }
    ctx.fillStyle = '#26231f'; for (const yy of [0.18, 0.78]) ctx.fillRect(x0 - 1, Math.round(y0 + h * yy), w + 2, 4);
    ctx.fillStyle = '#1a120c'; ctx.fillRect(x0 + 2, y0 - 3, w - 4, 4);
    ctx.fillStyle = 'rgba(70,100,110,0.6)'; ctx.fillRect(x0 + 6, y0 - 1, w - 18, 2);
  };

  A.drawDoor = function (ctx, x, y, w, h, open, locked) {
    const vis = h * (1 - open);
    if (vis < 2) return;
    // porta pintada pelo autor: um pouco mais larga que a colisão, para ter proporção de porta;
    // ao abrir ela afunda no chão, então some a parte de baixo da arte
    const C = V.TILESETS && V.TILESETS._comum, P = C && (locked ? C.porta_tranca : C.porta);
    if (P && P.img && P.img.naturalWidth) {
      const dw = Math.round(h * P.w / P.h), dx = x + w / 2 - dw / 2, sh = P.h * (vis / h);
      ctx.drawImage(P.img, 0, 0, P.w, sh, Math.round(dx), Math.round(y + h - vis), dw, vis);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(Math.round(dx), Math.round(y + h - vis), dw, 4);
      return;
    }
    ctx.save(); ctx.translate(x, y + (h - vis));
    ctx.fillStyle = '#2d2118'; ctx.fillRect(0, 0, w, vis);
    ctx.fillStyle = '#3d2c1e';
    for (let i = 0; i < w; i += 16) ctx.fillRect(i + 1, 0, 14, vis);
    ctx.fillStyle = '#6b5b45';
    for (const by of [0.15, 0.5, 0.82]) ctx.fillRect(0, vis * by, w, 7);
    if (locked) { ctx.fillStyle = '#b08a3a'; ctx.fillRect(w / 2 - 8, vis * 0.5 - 4, 16, 18); ctx.fillStyle = '#1a1208'; ctx.fillRect(w / 2 - 2, vis * 0.5 + 2, 4, 8); }
    ctx.strokeStyle = '#120d09'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, w, vis);
    ctx.restore();
  };

  A.drawStake = function (ctx, x, y, pressed, t) {
    ctx.save(); ctx.translate(x, y);
    const drop = pressed ? 26 : 0;
    ctx.fillStyle = '#4e3822';
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-9, -62 + drop); ctx.lineTo(0, -76 + drop); ctx.lineTo(9, -62 + drop); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = pressed ? '#c98a2e' : '#7a6a58';
    ctx.fillRect(-9, -40 + drop, 18, 5);
    if (pressed) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, -38 + drop, 0, 0, -38 + drop, 40);
      g.addColorStop(0, 'rgba(255,170,60,0.45)'); g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g; ctx.fillRect(-40, -80, 80, 80);
    }
    ctx.restore();
  };

  A.drawBell = function (ctx, x, y, t, ring) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-34, -120); ctx.lineTo(34, -120); ctx.lineTo(34, 0); ctx.stroke();
    ctx.translate(0, -118); ctx.rotate(ring > 0 ? Math.sin(t * 14) * 0.35 * Math.min(1, ring) : 0);
    ctx.fillStyle = '#7d5c2e';
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-26, 30, -30, 54); ctx.lineTo(30, 54); ctx.quadraticCurveTo(26, 30, 6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a14'; ctx.fillRect(-32, 52, 64, 6);
    ctx.restore();
  };

  A.drawIcon = function (ctx, id, x, y, s) {
    s = s || 28;
    ctx.save(); ctx.translate(x, y);
    switch (id) {
      case 'bag':
        ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.roundRect(-s * 0.4, -s * 0.5, s * 0.8, s * 0.9, 5); ctx.fill();
        ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-s * 0.4, -s * 0.5, s * 0.8, s * 0.22);
        ctx.fillStyle = '#c9a85a'; ctx.fillRect(-3, -s * 0.34, 6, 8); break;
      case 'meat':
        ctx.fillStyle = '#a3322a'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.3, -0.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8dcc4'; ctx.beginPath(); ctx.arc(s * 0.36, -s * 0.2, 5, 0, 7); ctx.fill(); break;
      case 'water':
        ctx.fillStyle = '#3d6c8c'; ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.quadraticCurveTo(s * 0.45, s * 0.1, 0, s * 0.45); ctx.quadraticCurveTo(-s * 0.45, s * 0.1, 0, -s * 0.45); ctx.fill(); break;
      case 'doc':
        ctx.fillStyle = '#d8c9a3'; ctx.fillRect(-s * 0.32, -s * 0.42, s * 0.64, s * 0.84);
        ctx.fillStyle = '#5a4630'; for (let i = 0; i < 4; i++) ctx.fillRect(-s * 0.22, -s * 0.28 + i * 8, s * 0.44, 2); break;
      case 'key':
        ctx.strokeStyle = '#b08a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.18, 0, 7); ctx.moveTo(-s * 0.02, 0); ctx.lineTo(s * 0.4, 0); ctx.moveTo(s * 0.28, 0); ctx.lineTo(s * 0.28, s * 0.14); ctx.stroke(); break;
      case 'bone':
        ctx.strokeStyle = '#d8d0bc'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 0.35, s * 0.2); ctx.lineTo(s * 0.35, -s * 0.2); ctx.stroke(); break;
      default:
        ctx.fillStyle = '#888'; ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
    }
    ctx.restore();
  };
})((window.V = window.V || {}));
