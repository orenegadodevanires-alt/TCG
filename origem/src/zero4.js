(function (V) {
  'use strict';
  // Zero com 6–8 anos (assets/zero4, V.ATLAS4, tools/slice_zero4.py): Idle/Walk/Run novos e os combos
  // escritos nos nomes das pastas do autor.
  //
  // Qual Zero aparece (Equipe B, 12/11): pela skin da classe (src/zero10p.js, V.zero10p.skin):
  //   'crianca' (Aprendiz) e 'crianca_mascara' (Gatuno: máscara e cachecol por cima) usam este módulo;
  //   'dez' (Mercenário) usa só a folha oficial de 10 anos (assets/zero10p) — daqui só o arco (src/arco.js),
  //   cujas tiras são traduzidas para as oficiais no desenho.
  // Os combos de soco/chute e por arma ficam em data/combos.js + src/combos.js (instalado no fim de
  // Z4.instala); a árvore abaixo continua para o arco e para quem não tiver a tabela nova.
  //
  // Combos (nome da pasta = sequência de comandos). A sequência é contada desde o primeiro golpe da
  // corrente; cada aperto dentro da janela executa a etapa seguinte:
  //   adaga   soco -> "Adaga ataque rápido (soco)"; soco+soco+soco -> "Especial Adaga" (etapas 2 e 3)
  //   katana  soco -> "Ataque Rápido Katana"; soco+soco+soco -> "Ataque Triplo" (etapas 2 e 3);
  //           soco+chute -> "Ataque Crescente" (o autor pôs o Ataque Rápido como 1.png da pasta Crescente)
  //   machado soco -> "Ataque rápido Machado"; soco+soco -> "Ataque Duplo Machado"
  //   lança   soco -> "Ataque com Lança (soco)"; segurar soco 3 s -> "segura Soco 3 segundos"
  //   arco    soco -> "Ataque com Arco (soco)"; chute -> "Ataque com Arco (chute)" (src/arco.js)
  //   mãos    soco -> "Soco" (as etapas seguintes continuam as do zero3)
  // Janela de entrada: o golpe inteiro (o primeiro aperto fica guardado e sai no fim da etapa) e mais
  // JANELA s depois dele. Sem o aperto seguinte, a etapa termina e Zero volta à guarda.
  const A = V.art; if (!A) return;
  const Z4 = (V.zero4 = {});
  const PASTA = 'assets/zero4/';
  A.z4 = {};
  const BAL = (Z4.BAL = { janela: 0.5, cargaLanca: 3.0, cargaPose: 0.3 });

  // ---------- carga das tiras e animações virtuais (pedaços de uma tira) ----------
  // nome -> [tira, quadro inicial, quadro final (inclusive)]
  const VIRT = {
    soco_golpe: ['soco', 8, 24], g_desarmado: ['soco', 0, 9],
    g_adaga: ['adaga_rapido', 0, 0], adaga_rajada_a: ['adaga_rajada', 0, 9], adaga_rajada_b: ['adaga_rajada', 10, 24],
    g_katana: ['katana_rapido', 0, 0], katana_triplo_a: ['katana_triplo', 0, 11], katana_triplo_b: ['katana_triplo', 12, 24],
    g_machado: ['machado_rapido', 0, 0],
    g_lanca: ['lanca_rapido', 0, 0], lanca_carga: ['lanca_mergulho', 0, 3], lanca_salto: ['lanca_mergulho', 4, 24],
    g_arco: ['arco_rapido', 0, 0],
    frenesi_ini: ['frenesi', 0, 5], frenesi_golpe: ['frenesi', 6, 24],
    mimetismo_uso: ['mimetismo', 5, 14], mimetismo_copia: ['mimetismo', 15, 24],
  };
  A.loadZero4 = function () {
    const jobs = [];
    for (const k in (V.ATLAS4 || {})) {
      if (k === '_meta') continue;
      const e = V.ATLAS4[k], i = new Image();
      jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; })); i.src = PASTA + e.file;
      A.z4[k] = { e, img: i };
    }
    for (const k in VIRT) {
      const [src, a, b] = VIRT[k], Z = A.z4[src]; if (!Z) continue;
      A.z4[k] = { e: Object.assign({}, Z.e, { frames: Z.e.frames.slice(a, b + 1), loop: k.indexOf('g_') === 0, de: src, f0: a }), img: Z.img };
    }
    return Promise.all(jobs);
  };
  const loadOrig = A.load;
  A.load = function () { return Promise.all([loadOrig.apply(A, arguments), A.loadZero4()]).then(() => { A.ready = true; }); };

  A.z4Frames = (n) => (A.z4[n] && A.z4[n].img.naturalWidth ? A.z4[n].e.frames.length : 0);
  A.z4Meta = (n) => (A.z4[n] ? A.z4[n].e : null);
  A.z4Frame = (n, i) => { const Z = A.z4[n]; if (!Z) return null; const fl = Z.e.frames; return fl[Math.max(0, Math.min(fl.length - 1, i | 0))]; };
  // acesso único às três famílias de tiras: 'z4:nome', 'z3:nome' ou nome do zero2
  A.zxFrames = (a) => (a.indexOf('z4:') === 0 ? A.z4Frames(a.slice(3)) : a.indexOf('z3:') === 0 ? A.z3Frames(a.slice(3)) : A.z2Frames(a));
  A.zxMeta = (a) => (a.indexOf('z4:') === 0 ? A.z4Meta(a.slice(3)) : a.indexOf('z3:') === 0 ? A.z3Meta(a.slice(3)) : V.ATLAS2 && V.ATLAS2[a]);
  A.zxFrame = (a, i) => (a.indexOf('z4:') === 0 ? A.z4Frame(a.slice(3), i) : a.indexOf('z3:') === 0 ? A.z3Frame(a.slice(3), i) : A.z2Frame(a, i));

  const tint = new Map();
  function tingido(img, f, key) {
    let c = tint.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d');
      g.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff2a1a'; g.fillRect(0, 0, f.w, f.h);
      tint.set(key, c);
    }
    return c;
  }
  // tiras com máscara (Gatuno): carregadas na primeira vez que o Gatuno aparece
  const MASC = {};
  const tiraMasc = (pasta, lista, nome) => { const M = lista && lista[nome]; if (!M) return null; const p = M.pasta || pasta; let i = MASC[p + nome]; if (!i) { i = MASC[p + nome] = new Image(); i.src = p + M.file; } return i.naturalWidth ? i : null; };
  A.tiraMasc = tiraMasc;
  const quadroFonte = (Z, i) => (Z.e.quadros ? Z.e.quadros[i] : (Z.e.f0 || 0) + i);    // virtuais: pedaços ou quadros soltos da tira
  A.mascara4 = function (Z, anim, i) {
    const src = Z.e.de || anim, q = quadroFonte(Z, i), M = V.MASCARA_Z4 && V.MASCARA_Z4[src];
    if (!M || !M.no || !M.no[q]) return null;
    return tiraMasc(M.pasta || PASTA, V.MASCARA_Z4, src);
  };
  // onde a cauda do cachecol sai (atrás da faixa pintada); null = quadro sem máscara
  A.noCachecol = function (a, i) {
    let L = null, nome = a, q = i | 0;
    if (a.indexOf('z4:') === 0) { nome = a.slice(3); const Z = A.z4[nome]; if (Z) { q = quadroFonte(Z, q); nome = Z.e.de || nome; } L = V.MASCARA_Z4; }
    else if (a.indexOf('z3:') === 0) { nome = a.slice(3); L = V.MASCARA_Z3; }
    const M = L && L[nome]; return (M && M.no && M.no[q]) || null;
  };
  // opts: { mascara: Gatuno (máscara e faixa do cachecol pintadas na tira) }
  A.drawZero4 = function (ctx, anim, frame, x, y, facing, scale, flash, opts) {
    const Z = A.z4[anim]; if (!Z || !Z.img.naturalWidth) return false;
    opts = opts || {};
    const fl = Z.e.frames, i = Math.max(0, Math.min(fl.length - 1, frame | 0)), f = fl[i];
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(facing * scale, scale);
    // Gatuno: a máscara e a faixa do cachecol vêm pintadas na própria tira (tools/mascara_zero.py), presas ao rosto
    const im = (opts.mascara && A.mascara4(Z, anim, i)) || Z.img;
    ctx.drawImage(im, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    if (flash > 0) { const k = ctx.globalAlpha; ctx.globalAlpha = k * Math.min(0.42, flash * 0.75); ctx.drawImage(tingido(Z.img, f, (Z.e.de || anim) + ':' + f.x + ':' + f.y), -f.ax, -f.ay); ctx.globalAlpha = k; }
    ctx.restore(); return true;
  };

  // ---------- quando entra ----------
  const SO_Z4 = { arco: true, espada2m: true };       // categorias novas: só existem nestas tiras
  const FAMILIA = { katar: 'adaga', adaga: 'adaga', katana: 'katana', katana_curta: 'katana', espada: 'katana', espada_curta: 'katana', espada2m: 'katana', machado: 'machado', lanca: 'lanca', arco: 'arco', desarmado: 'desarmado' };
  Z4.FAMILIA = FAMILIA;
  Z4.tem = (n) => A.z4Frames(n) > 0;
  Z4.skin = (G) => (V.zero10p ? V.zero10p.skin(G) : G && G.S && G.S.flags.idade10 ? 'crianca_mascara' : 'crianca');
  Z4.dez = (G) => !!(G && G.S) && Z4.skin(G) === 'dez';
  Z4.idade68 = (G) => !!(G && G.S) && !Z4.dez(G);         // criança (com ou sem máscara)
  Z4.cat = (G) => (V.combate ? V.combate.cat(G) : 'desarmado');
  Z4.familia = (G, cat) => {
    cat = cat || Z4.cat(G); const f = FAMILIA[cat]; if (!f) return null;
    if (Z4.dez(G)) return cat === 'arco' ? 'arco' : null;      // 10 anos: folhas oficiais (src/combos.js); arco: src/arco.js
    // armas da história (Katana Rubi, adaga de garra...): continuam com as animações delas (lâmina certa)
    const d = V.combate && V.combate.armaDef(G); if (d && !d.catalogo && !SO_Z4[cat] && cat !== 'katar') return null;   // katares de Rayden: lâminas curtas da folha nova (19/11: a folha antiga não parecia o mesmo Zero)
    return (Z4.idade68(G) || SO_Z4[cat]) ? f : null;
  };
  // armas de duas mãos (acordo com a Equipe 2: campo maos:2 ou categoria de duas mãos)
  Z4.duasMaos = (d) => !!d && (d.maos === 2 || ['arco', 'espada2m', 'lanca'].includes(d.cat));

  // Idle/Walk/Run e guarda do período de 6–8 anos
  // folhas TALK e "Dropando Item" (6–8 anos): Zero gesticula quando a linha do diálogo é dele e se abaixa ao
  // pegar ou largar um item (some se ele andar)
  Z4.falando = (G) => { const d = G.dialog, l = d && d.lines && d.lines[d.i]; return !!(l && l.who === 'Zero'); };
  Z4.abaixa = function (G) {
    const P = G && G.player; if (!P) return;
    const m = Z4.dez(G) ? A.z10Meta && A.z10Meta('pegar') : Z4.tem('pegar') && A.z4Meta('pegar'); if (!m) return;
    P.pegarT = m.frames.length / (m.fps || 20);
  };
  Z4.resolve = function (G, P, a) {
    if (!Z4.idade68(G)) return null;
    if (a === 'idle' && P && P.pegarT > 0 && Z4.tem('pegar')) return 'z4:pegar';          // abaixa para pegar ou largar
    if (a === 'idle' && Z4.falando(G) && Z4.tem('fala')) return 'z4:fala';               // a fala da caixa é dele
    if ((a === 'idle' || a === 'walk' || a === 'run') && Z4.tem(a)) return 'z4:' + a;
    if (a === 'guarda') { const f = Z4.familia(G); if (f && Z4.tem('g_' + f)) return 'z4:g_' + f; }
    return null;
  };

  // ---------- definições dos golpes ----------
  // janelas = quadros de contato (relativos à etapa), medidos nas folhas (tests/out/zero4_conferencia.png)
  const GOLPES = {
    soco_golpe: { janelas: [[3, 5]], hh: 40, oy: 34 },
    adaga_rapido: { janelas: [[4, 4], [6, 9]], hh: 40, oy: 24 },
    adaga_rajada_a: { janelas: [[4, 5], [7, 9]], hh: 56, oy: 14 },
    adaga_rajada_b: { janelas: [[0, 1], [3, 5]], hh: 60, oy: 10, final: 1.25 },
    katana_rapido: { janelas: [[8, 11]], hh: 56, oy: 14 },
    katana_triplo_a: { janelas: [[5, 5], [8, 9]], hh: 60, oy: 8 },
    katana_triplo_b: { janelas: [[1, 3]], hh: 70, oy: 0, final: 1.3 },
    katana_crescente: { janelas: [[5, 6], [7, 8]], hh: 90, oy: 0, final: 1.2 },
    machado_rapido: { janelas: [[6, 8]], hh: 60, oy: 0 },
    machado_furia: { janelas: [[5, 6], [10, 12]], hh: 64, oy: 0, final: 1.2 },
    lanca_rapido: { janelas: [[6, 9]], hh: 24, oy: 46 },
    lanca_salto: { janelas: [[7, 10]], hh: 70, oy: 0, area: true, final: 2.2, invuln: [0, 6] },
    frenesi_golpe: { janelas: [[6, 15]], hh: 90, oy: 0 },
  };
  Z4.GOLPES = GOLPES;
  // árvore de sequências por família: chave = comandos em ordem ('soco', 'chute')
  const ARVORE = {
    adaga: { soco: 'adaga_rapido', 'soco+soco': 'adaga_rajada_a', 'soco+soco+soco': 'adaga_rajada_b' },
    katana: { soco: 'katana_rapido', 'soco+soco': 'katana_triplo_a', 'soco+soco+soco': 'katana_triplo_b', 'soco+chute': 'katana_crescente' },
    machado: { soco: 'machado_rapido', 'soco+soco': 'machado_furia' },
    lanca: { soco: 'lanca_rapido' },
    arco: { soco: 'arco_rapido', chute: 'arco_ajoelhado' },
    desarmado: { soco: 'soco_golpe' },
  };
  Z4.ARVORE = ARVORE;
  // pasta de origem de cada etapa (relatório e testes)
  Z4.PASTAS = {
    'adaga:soco': 'Adaga ataque rapido (soco)', 'adaga:soco+soco+soco': 'Especial Adaga (Soco+Soco+Soco)',
    'katana:soco': 'Ataque Rapido Katana (soco)', 'katana:soco+soco+soco': 'Ataque Triplo Katana (soco+soco+soco)', 'katana:soco+chute': 'Ataque Crescente Katana (soco+chute)',
    'machado:soco': 'Ataque rapido Machado (soco)', 'machado:soco+soco': 'Ataque Duplo Machado (soco+soco)',
    'lanca:soco': 'Ataque com Lança (Soco)', 'lanca:segura soco 3 s': 'Ataque com Lança (segura Soco 3 segundos)',
    'arco:soco': 'Ataque com Arco (Soco)', 'arco:chute': 'Ataque com Arco (chute)', 'desarmado:soco': 'Soco',
  };
  const NOME = { punch: 'soco', kick: 'chute' };

  // alcance a partir da tira: ponta mais longe à frente nos quadros de contato (px do jogo)
  function alcance(nome, janelas, k) {
    const m = A.z4Meta(nome); if (!m) return 40;
    let ext = 0; for (const w of janelas) for (let i = w[0]; i <= w[1]; i++) { const f = m.frames[i]; if (f) ext = Math.max(ext, f.w - f.ax); }
    return Math.max(30, ext * k - 15);
  }
  Z4.def = function (G, nome, base, seq) {
    const m = A.z4Meta(nome); if (!m) return null;
    const CZ = V.combate, d = CZ ? CZ.armaDef(G) : null, w = G.weapon && G.weapon(), g = GOLPES[nome] || {};
    const k = G.player ? G.player.drawScale(G) : 0.744;
    let vel = d && d.fps ? V.clamp(d.fps / 20, 0.75, 1.3) : 1;
    if (d && d.cat === 'espada2m') vel *= 0.85;                   // duas mãos: mais comprometido
    const out = {
      anim: 'z4:' + nome, fps: (m.fps || 20) * vel, n: m.frames.length, from: 99, to: -1, z4: true, seq, janelaLonga: true, janela: BAL.janela,
      dmg: Math.round((d ? d.dmg : base.dmg) * (g.final || 1)), push: (d ? d.push || 160 : base.push) * (g.final ? 1.2 : 1), stun: d ? d.stun || 0.25 : base.stun,
      weapon: d && w ? w.uid : undefined, cat: CZ ? CZ.cat(G) : 'desarmado', hh: g.hh || 40, oy: g.oy || 0, area: !!g.area, invulnQ: g.invuln || null,
    };
    // altura da caixa: nunca menor que a do golpe antigo da mesma arma (as caixas da folha nova são estreitas e
    // deixavam passar criaturas baixas, como o lobo); vale a união das duas faixas
    if (base && base.hh) { const t = Math.min(out.oy, base.oy || 0), b = Math.max(out.oy + out.hh, (base.oy || 0) + base.hh); out.oy = t; out.hh = b - t; }
    // ritmo de jogo: as folhas do autor têm muitos quadros por golpe; o golpe rápido não pode durar mais que o
    // soco antigo (~0,4 s) nem as etapas de combo mais de 0,6 s, senão o inimigo sempre bate primeiro. Os
    // golpes finais (g.final) mantêm o peso. Só a velocidade muda: a janela de contato é a mesma, em quadros.
    const teto = g.final || g.area ? 0 : /_rapido$|^soco_golpe$/.test(nome) ? 0.45 : 0.6;
    if (teto && out.n / out.fps > teto) out.fps = out.n / teto;
    if (g.janelas) {
      out.janelas = g.janelas; out.from = g.janelas[0][0]; out.to = g.janelas[g.janelas.length - 1][1];
      out.reach = g.area ? Math.max(70, alcance(nome, g.janelas, k) * 0.8) : Math.max(alcance(nome, g.janelas, k), d ? d.reach * 0.6 : (base && base.reach) || 0);   // desarmado: nunca menor que o soco antigo
    } else out.reach = 0;
    return out;
  };

  // reconhecimento da sequência: comandos desde o primeiro golpe da corrente (P.seq), enquanto a janela
  // estiver aberta (P.comboT) ou o aperto tiver sido guardado durante a etapa
  Z4.proximo = function (G, P, kind) {
    const fam = Z4.familia(G); if (!fam) return null;
    const arv = ARVORE[fam], c = NOME[kind]; if (!arv || !c) return null;
    const antes = P && P.comboT > 0 && P.seq && P.seq.length && P.seq[0] !== '_' ? P.seq : [];
    // desarmado: a pasta do autor tem só um soco; dentro da corrente segue a sequência antiga (soco 2, 3),
    // senão Zero desarmado perde o encadeamento e fica mais fraco que antes (o lobo do C01 vencia)
    if (fam === 'desarmado' && antes.length) return null;
    let seq = antes.concat([c]);
    if (!arv[seq.join('+')]) seq = [c];                        // sequência que não existe: recomeça
    const nome = arv[seq.join('+')];
    return nome && Z4.tem(nome) ? { nome, seq, fam } : null;
  };

  Z4.instala = function () {
    const G = V.game; if (!G || Z4._ok) return; Z4._ok = true;
    const orig = G.attackDef;
    G.attackDef = function (kind, P) {
      const out = orig.call(G, kind, P);
      if (!P || kind === 'air') return out;
      const r = Z4.proximo(G, P, kind); if (!r) return out;
      if (r.fam === 'arco') return V.arco ? V.arco.def(G, P, r.nome, r.seq, out) : out;
      const d = Z4.def(G, r.nome, out, r.seq); if (!d) return out;
      if (out && out.kind) d.kind = out.kind;
      if (kind === 'kick' && out && out.dmg > 9) d.dmg = Math.max(d.dmg, out.dmg);     // bônus de técnicas no chute
      return d;
    };
    if (V.combos && V.combos.instala) V.combos.instala();     // combos por skin e arma (por cima desta árvore)
    // no diálogo o jogo fica parado (V.ui.update consome o quadro): só a animação de Zero anda, para ele falar
    const uiUp = V.ui && V.ui.update;
    if (uiUp && !V.ui._z4fala) { V.ui._z4fala = true; V.ui.update = function (G2, dt) {
      const r = uiUp.apply(this, arguments);
      const P = G2 && G2.player;
      if (r && P && G2.dialog && !P.dead && !P.atk && P.onGround && (Z4.falando(G2) || P.anim === 'z4:fala')) { P._dt = dt; P.animT += dt; P.vx = 0; P.pickAnim(false); }
      return r;
    }; }
    for (const k of ['pickup', 'dropItem']) { const f = G[k]; if (typeof f === 'function') G[k] = function () { const r = f.apply(this, arguments); Z4.abaixa(G); return r; }; }
    // passo extra do Zero: carga da lança, invulnerabilidade no salto, gesto cancelável
    const up = V.Player.prototype.update;
    V.Player.prototype.update = function (dt, G2) {
      Z4.antes(dt, G2, this);
      up.call(this, dt, G2);
      Z4.depois(dt, G2, this);
    };
  };

  // ---------- segurar soco 3 s (lança) ----------
  // O aperto sai na hora (estocada rápida); segurando, depois da estocada Zero fica na pose de carga
  // (agachado, lança baixa) e o mergulho sai sozinho ao completar 3 s desde o aperto. Soltar antes cancela.
  // Teclado e toque: os dois chegam por V.input.down('punch') (src/toque.js liga o botão Soco na mesma ação).
  Z4.antes = function (dt, G, P) {
    const I = V.input, fr = G.frozen && G.frozen();
    const a = P.atk;
    // gesto (Mimetismo) cancela com movimento ou golpe
    if (a && a.def.gesto && !fr && (I.down('left') || I.down('right') || I.pressed('jump') || I.pressed('punch') || I.pressed('kick'))) P.atk = null;
    if (fr || P.dead || P.hurtT > 0) { P.carga = null; if (P.atk && P.atk.def.carga) P.atk = null; return; }
    const fam = Z4.dez(G) ? (V.combos && V.combos.familia(G)) : Z4.familia(G);
    if (fam !== 'lanca') { P.carga = null; return; }
    if (I.pressed('punch') && P.onGround) P.carga = { t: 0 };
    else if (P.carga) {
      if (!I.down('punch')) { P.carga = null; if (P.atk && P.atk.def.carga) P.atk = null; }
      else P.carga.t += dt;
    }
  };
  Z4.depois = function (dt, G, P) {
    if (P.pegarT > 0) { P.pegarT -= dt; if (Math.abs(P.vx) > 20 || P.atk || !P.onGround) P.pegarT = 0; }
    const c = P.carga, a = P.atk;
    if (a && a.def.invulnQ) { const f = a.t * a.def.fps; if (f >= a.def.invulnQ[0] && f <= a.def.invulnQ[1]) P.invuln = Math.max(P.invuln, 0.05); }
    if (!c || P.dead) return;
    const dez = Z4.dez(G);
    if (c.t >= BAL.cargaLanca && P.onGround && (!a || a.def.carga || a.def.anim === 'z4:lanca_rapido' || a.def.anim === 'z10:l_rapido')) {
      const d = dez ? (V.combos && V.combos.def(G, 'l_carregado', V.Player.ATTACKS.punch, ['segura'])) : Z4.def(G, 'lanca_salto', V.Player.ATTACKS.punch, ['segura']); P.carga = null;
      if (d) { P.atk = null; P.comboT = 0; P.atkBuf = null; P.startAttack('punch', d); V.audio.play('swing', { arma: 'spear' }); G.shake(0.15); if (V.estado) V.estado.emite(G, 'lanca_mergulho', {}); }
      return;
    }
    const pose = dez ? (A.z10Frames && A.z10Frames('l_carga') ? 'z10:l_carga' : null) : Z4.tem('lanca_carga') ? 'z4:lanca_carga' : null;
    if (!a && c.t >= BAL.cargaPose && P.onGround && pose) {
      P.atk = { kind: 'carga', t: 0, hit: new Set(), def: { anim: pose, fps: 10, n: 1e9, from: 99, to: -1, dmg: 0, reach: 0, hh: 0, oy: 0, carga: true, seq: ['_'] } };
    }
  };
  Z4.cargaFrac = (P) => (P && P.carga ? Math.min(1, P.carga.t / BAL.cargaLanca) : 0);

  // ---------- Frenesi Absoluto e Mimetismo (folhas FRENESI e MIMETISMO) ----------
  // Ignição (FRENESI 0–5) na explosão para todas as armas no período de 6–8 anos; o golpe final com a espada
  // de fogo e o dragão (FRENESI 6–24) fica com as espadas (é a arma do desenho); as outras usam o seu
  // golpe mais forte da folha nova. Desarmado: o giro do zero3.
  Z4.FINAL = { adaga: 'adaga_rajada', katana: 'frenesi_golpe', machado: 'machado_furia', lanca: 'lanca_salto', arco: 'arco_ajoelhado' };
  Z4.frenesi = function (G) {
    if (Z4.dez(G) && V.zero10p && V.combos) {        // 10 anos: folha oficial; a ignição (com a espada) só nas espadas
      const fam = V.zero10p.familia(G), F = (V.COMBOS_DATA && V.COMBOS_DATA.frenesi10) || {}, fim = F[fam];
      const g = V.COMBOS_DATA.golpes[fim], anim = g ? g.anim : fim ? 'z10:' + fim : null;
      const espada = fam === 'espada' || fam === 'espada2m';
      return { ini: espada ? 'z10:frenesi_ini' : 'z10:' + V.zero10p.guarda(G), fim: anim && A.zxFrames(anim) ? anim : null, ini10: true };
    }
    const fam = Z4.familia(G); if (!fam) return null;
    const fim = Z4.FINAL[fam];
    return { ini: Z4.tem('frenesi_ini') ? 'z4:frenesi_ini' : null, fim: fim && Z4.tem(fim) ? 'z4:' + fim : null };
  };
  // metadados de golpe para o FRENESI.passo (combate_zero.js): hit, reach, hh, oy
  Z4.metaGolpe = function (G, nome) {
    const m = A.z4Meta(nome); if (!m) return null;
    const g = GOLPES[nome] || { janelas: [[Math.floor(m.frames.length * 0.4), Math.floor(m.frames.length * 0.6)]], hh: 70, oy: 0 };
    const k = G.player ? G.player.drawScale(G) : 0.744;
    const j = g.janelas;
    return { fps: m.fps, frames: m.frames, hit: [j[0][0], j[j.length - 1][1]], reach: nome === 'arco_ajoelhado' ? 320 : alcance(nome, j, k), hh: g.hh || 70, oy: g.oy || 0 };
  };
  Z4.gesto = function (G, P, nome) {
    const dez = Z4.dez(G), tem = dez ? A.z10Frames && A.z10Frames(nome) > 0 : Z4.tem(nome);
    if (!tem || !P || P.dead || P.hurtT > 0 || !P.onGround || (P.atk && !P.atk.def.gesto)) return false;
    const m = dez ? A.z10Meta(nome) : A.z4Meta(nome);
    P.atk = { kind: 'gesto', t: 0, hit: new Set(), def: { anim: (dez ? 'z10:' : 'z4:') + nome, fps: m.fps || 16, n: m.frames.length, from: 99, to: -1, dmg: 0, reach: 0, hh: 0, oy: 0, gesto: true, seq: ['_'] } };
    P.animT = 0; return true;
  };
})((window.V = window.V || {}));
