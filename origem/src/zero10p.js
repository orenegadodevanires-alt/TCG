(function (V) {
  'use strict';
  // Skin de Zero por classe (Equipe B, 12/11/2026) e a skin oficial de Zero aos 10 anos (Mercenário).
  //
  //   V.zero10p.skin(G) -> 'crianca' | 'crianca_mascara' | 'dez'
  //     Usa V.skinZero(G) da Equipe A (classe: Aprendiz, Gatuno, Mercenário). Enquanto ela não existir:
  //     sem a flag idade10 -> 'crianca'; com ela -> 'crianca_mascara' (a skin de 10 anos só vem da promoção).
  //   crianca          = Zero 6–8 anos de hoje (assets/zero4 + zero3/zero2 nas armas da história).
  //   crianca_mascara  = a mesma criança com máscara e cachecol desenhados por cima (antes: flag idade10).
  //   dez              = folhas oficiais "Zero com 10 Anos" (assets/zero10p, tools/slice_zero10.py) para TUDO:
  //                      parado, andar, correr, salto, defesa, dano, morte, pegar, fala, socos, chutes, armas,
  //                      Frenesi Absoluto e Mimetismo. Nada da criança aparece nela.
  //
  // Memória: nenhuma tira do zero10p carrega no início. Quando a skin 'dez' aparece, pedem-se as de base
  // (parado, andar, correr, salto, dano, defesa) e, por arma, as da categoria empunhada; as demais na primeira
  // vez que forem desenhadas (como carregaAnims em src/art.js). Até chegar, desenha-se a pose parada.
  const A = V.art; if (!A) return;
  const Z10 = (V.zero10p = {});
  const PASTA = 'assets/zero10p/';
  A.z10 = {};

  // ---------- skin ----------
  const SKINS = { crianca: 1, crianca_mascara: 1, dez: 1 };
  Z10.skin = function (G) {
    if (!G || !G.S) return 'crianca';
    if (typeof V.skinZero === 'function') { try { const s = V.skinZero(G); if (SKINS[s]) return s; } catch (e) { /* API da Equipe A em obra */ } }
    return G.S.flags && G.S.flags.idade10 ? 'crianca_mascara' : 'crianca';
  };
  Z10.ativo = (G) => Z10.skin(G) === 'dez';

  // ---------- carga sob demanda ----------
  const imgs = {};
  function img(fonte) {
    let i = imgs[fonte];
    if (!i) { i = imgs[fonte] = new Image(); i.src = PASTA + V.ATLAS10P[fonte].file; }
    return i;
  }
  Z10.carregadas = () => Object.keys(imgs).length;
  Z10.pendentes = () => Object.values(imgs).filter((i) => !i.complete).length;
  Z10.pede = function (lista) { for (const f of lista) if (V.ATLAS10P && V.ATLAS10P[f]) img(f); };
  Z10.BASE = ['idle', 'walk', 'run', 'jump', 'hit', 'block', 'socos'];
  Z10.POR_FAM = { espada: ['espada_rapido', 'espada_triplo', 'espada_crescente'], espada2m: ['espada_rapido', 'espada_triplo', 'espada_crescente'],
    adaga: ['adaga_dupla', 'adaga_bote'], machado: ['machado_rapido', 'machado_furia'], lanca: ['lanca_rapido', 'lanca_giro'],
    arco: ['arco_rapido', 'arco_ajoelhado'], desarmado: ['punch', 'kick', 'chutes'] };

  function registra() {
    if (!V.ATLAS10P) return;
    for (const k in V.ATLAS10P) {
      if (k === '_meta') continue;
      const e = V.ATLAS10P[k], fonte = k;
      A.z10[k] = { e, fonte, get img() { return img(fonte); } };
    }
    const VT = (V.COMBOS_DATA && V.COMBOS_DATA.virt) || {};
    for (const k in VT) {
      const [pre, src, qs] = VT[k]; if (pre !== 'z10') continue;
      const Z = A.z10[src]; if (!Z) continue;
      const fl = qs.map((q) => Z.e.frames[q]).filter(Boolean);
      A.z10[k] = { e: Object.assign({}, Z.e, { frames: fl, loop: k.indexOf('g_') === 0 || k === 'd_guarda', de: src, quadros: qs }), fonte: src, get img() { return img(src); } };
    }
  }
  registra();
  Z10.registra = registra;
  // a pose parada (pequena) vem com o jogo: é o que se desenha enquanto as outras tiras chegam
  const loadAnt = A.load;
  A.load = function () {
    const p = loadAnt.apply(A, arguments);
    if (!V.ATLAS10P || !V.ATLAS10P.idle) return p;
    const i = img('idle');
    return Promise.all([p, new Promise((r) => { if (i.complete && i.naturalWidth) r(); else { i.onload = r; i.onerror = r; } })]).then(() => { A.ready = true; });
  };

  A.z10Frames = (n) => (A.z10[n] ? A.z10[n].e.frames.length : 0);
  A.z10Meta = (n) => (A.z10[n] ? A.z10[n].e : null);
  A.z10Frame = (n, i) => { const Z = A.z10[n]; if (!Z) return null; const fl = Z.e.frames; return fl[Math.max(0, Math.min(fl.length - 1, i | 0))]; };
  A.z10Pronta = (n) => { const Z = A.z10[n]; return !!(Z && Z.img.naturalWidth); };
  // as três famílias de tiras (src/zero4.js) ganham a quarta: 'z10:nome'
  const zf = A.zxFrames, zm = A.zxMeta, zq = A.zxFrame;
  if (zf) {
    A.zxFrames = (a) => (a.indexOf('z10:') === 0 ? A.z10Frames(a.slice(4)) : zf(a));
    A.zxMeta = (a) => (a.indexOf('z10:') === 0 ? A.z10Meta(a.slice(4)) : zm(a));
    A.zxFrame = (a, i) => (a.indexOf('z10:') === 0 ? A.z10Frame(a.slice(4), i) : zq(a, i));
  }

  const tint = new Map();
  function tingido(im, f, key) {
    let c = tint.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d');
      g.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ff2a1a'; g.fillRect(0, 0, f.w, f.h);
      tint.set(key, c);
    }
    return c;
  }
  // desenho: âncora no pé do jogador (como drawZero4); sem a tira pronta, a pose parada
  A.drawZero10 = function (ctx, anim, frame, x, y, facing, scale, flash) {
    let Z = A.z10[anim]; if (!Z) return false;
    let im = Z.img, i = frame;
    if (!im.naturalWidth) { Z = A.z10.idle; if (!Z) return false; im = Z.img; i = 0; if (!im.naturalWidth) return false; }
    const fl = Z.e.frames, f = fl[Math.max(0, Math.min(fl.length - 1, i | 0))];
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(facing * scale, scale);
    ctx.drawImage(im, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    if (flash > 0) { const k = ctx.globalAlpha; ctx.globalAlpha = k * Math.min(0.42, flash * 0.75); ctx.drawImage(tingido(im, f, Z.fonte + ':' + f.x + ':' + f.y), -f.ax, -f.ay); ctx.globalAlpha = k; }
    ctx.restore(); return true;
  };

  // ---------- tradução: o que outros sistemas pedem (nomes do zero2/zero3/zero4) -> tira oficial ----------
  // arco (src/arco.js, Equipe C) continua pedindo 'z4:arco_*': o quadro é levado na mesma proporção
  const DO4 = { arco_rapido: 'arco_rapido', arco_ajoelhado: 'arco_ajoelhado', g_arco: 'g_arco', fala: 'fala', pegar: 'pegar', idle: 'idle', walk: 'walk', run: 'run',
    frenesi_ini: 'frenesi_ini', frenesi_golpe: 'frenesi_golpe', mimetismo_uso: 'mimetismo_uso', mimetismo_copia: 'mimetismo_copia' };
  const DO2 = { idle: 'idle', tired_idle: 'idle', guarda: 'g_desarmado', walk: 'walk', tired_walk: 'walk', run: 'run', tired_run: 'run', jump: 'jump', flip: 'jump',
    hurt: 'hit', s_hurt: 'hit', death: 'death', dead: 'death', kneel: 'pegar', s_defesa: 'block' };
  Z10.traduz = function (anim, frame) {
    if (anim.indexOf('z10:') === 0) return [anim.slice(4), frame];
    let nome = null, n0 = 0;
    if (anim.indexOf('z4:') === 0) { const b = anim.slice(3); nome = DO4[b] || null; n0 = A.z4Frames ? A.z4Frames(b) : 0; }
    else if (anim.indexOf('z3:') === 0) nome = null;
    else nome = DO2[anim] || null;
    if (!nome) nome = 'idle';
    const n1 = A.z10Frames(nome);
    if (n0 > 1 && n1 > 1) frame = Math.round(frame * (n1 - 1) / (n0 - 1));
    return [nome, frame];
  };

  // ---------- estados de Zero aos 10 -> tira ----------
  const FAMS = () => (V.COMBOS_DATA && V.COMBOS_DATA.familia && V.COMBOS_DATA.familia.dez) || {};
  Z10.familia = function (G) {
    const cat = V.combate ? V.combate.cat(G) : 'desarmado';
    if (cat === 'desarmado') return 'desarmado';
    if (cat === 'arco') return 'arco';
    return FAMS()[cat] || 'adaga';
  };
  const GUARDA = { espada: 'g_espada', espada2m: 'g_espada', adaga: 'g_adaga', machado: 'g_machado', lanca: 'g_lanca', arco: 'g_arco', desarmado: 'g_desarmado' };
  Z10.guarda = (G) => GUARDA[Z10.familia(G)] || 'g_desarmado';
  // salto do zero2 (quadros 0-7 por fase do voo) -> folha oficial: impulso 3, sobe 7, topo 9, cai 12, pouso 14/15
  const SALTO = [0, 1, 3, 7, 9, 12, 14, 15];

  Z10.antes = function (G, P) {          // pede as tiras de base e as da arma empunhada (uma vez por família)
    if (!Z10._base) { Z10._base = true; Z10.pede(Z10.BASE); }
    const f = Z10.familia(G); if (Z10._fam !== f) { Z10._fam = f; Z10.pede(Z10.POR_FAM[f] || []); }
    // o resto das tiras chega em segundo plano, uma de cada vez (antes, a primeira morte, o primeiro dano, a
    // primeira troca de arma e as habilidades mostravam Zero parado em pé até a tira chegar)
    if (!Z10.pendentes()) { const prox = Z10.ORDEM.find((k) => !imgs[k] && V.ATLAS10P[k]); if (prox) img(prox); }
  };
  Z10.ORDEM = ['death', 'hit', 'block', 'pegar', 'fala', 'punch', 'kick', 'chutes'].concat(Object.keys(V.ATLAS10P || {}).filter((k) => k !== '_meta'));

  Z10.pickAnim = function (G, P, tired) {
    Z10.antes(G, P);
    let a = 'idle', t = P.animT, fixo = -1;
    const Z4 = V.zero4;
    if (P.dead) a = 'death';
    else if (P.hurtT > 0) a = 'hit';
    else if (P.atk) { const tr = Z10.traduz(P.atk.def.anim, 0); a = tr[0]; t = P.atk.t; }
    else if (P.guarding || P.blockFx > 0) { a = 'block'; fixo = P.blockFx > 0 ? 8 : 12; }
    else if (!P.onGround || P.landT > 0) a = 'jump';
    else if (Math.abs(P.vx) > 150 && P.running) a = 'run';
    else if (Math.abs(P.vx) > 8) a = 'walk';
    else if (P.pegarT > 0) a = 'pegar';
    else if (Z4 && Z4.falando && Z4.falando(G)) a = 'fala';
    else a = (G.arenaFight || P.comboT > 0) ? Z10.guarda(G) : 'idle';
    const nome = 'z10:' + a;
    if (nome !== P.anim) { P.anim = nome; if (!P.atk && a !== 'hit') P.animT = 0; t = P.animT; }
    const n = A.z10Frames(a) || 1, meta = A.z10Meta(a) || {};
    const sp = Math.abs(P.vx);
    if (fixo >= 0) { P.frame = Math.min(n - 1, fixo); return; }
    if (P.atk) {
      // golpes de outros sistemas (arco) com outra contagem de quadros: mesma proporção
      const tr = Z10.traduz(P.atk.def.anim, Math.floor(t * P.atk.def.fps)); P.frame = Math.min(n - 1, tr[1]); return;
    }
    if (meta.px_quadro) {
      // passada presa ao chão: quadros por segundo = velocidade / deslocamento do pé por quadro (como no zero4)
      const q = meta.px_quadro * P.drawScale(G) * (tired ? 0.9 : 1);
      P.ciclo = ((P.ciclo || 0) + (P._dt || 0) * Math.max(sp, 25) / q) % n;
      P.frame = Math.floor(P.ciclo) % n; return;
    }
    if (a === 'jump') {
      // (09/12) o voo percorre todos os quadros da folha conforme a velocidade vertical (antes: 4 poses fixas
      // no ar, e o corpo "trocava de pose" de repente): sobe 3→9 com o impulso (640) gastando, topo 9→10, cai 10→12
      const vy = P.vy;
      if (P.landT > 0) { P.frame = Math.min(n - 1, SALTO[P.landT > 0.08 ? 6 : 7]); return; }
      if (P.prepT > 0) { P.frame = Math.min(n - 1, SALTO[2]); return; }
      const c01 = (v) => Math.max(0, Math.min(1, v));
      const q = vy < 0 ? 3 + 6 * (1 - c01(-vy / 640)) : vy < 120 ? 9 + vy / 120 : 10 + 2 * c01((vy - 120) / 480);
      P.frame = Math.min(n - 1, Math.round(q)); return;
    }
    if (a === 'hit') { P.frame = Math.min(n - 1, Math.floor(P.animT * 22)); return; }
    if (a === 'death') { P.frame = Math.min(n - 1, Math.floor(P.animT * 12)); return; }
    const fps = (meta.fps || 10) * (tired && a === 'idle' ? 0.8 : 1);
    P.frame = meta.loop === false ? Math.min(n - 1, Math.floor(t * fps)) : Math.floor(t * fps) % n;
  };

  // metadados de golpe para o Frenesi (src/combate_zero.js): fps, quadros, hit, alcance e caixa
  Z10.metaGolpe = function (G, nome) {
    const m = A.z10Meta(nome); if (!m) return null;
    const C = V.COMBOS_DATA && V.COMBOS_DATA.golpes, g = C && C[nome];
    const j = g ? g.janelas : nome === 'frenesi_golpe' ? [[7, 17]] : [[Math.floor(m.frames.length * 0.4), Math.floor(m.frames.length * 0.6)]];
    const k = G.player ? G.player.drawScale(G) : 0.8;
    let ext = 0; for (const w of j) for (let i = w[0]; i <= w[1]; i++) { const f = m.frames[i]; if (f) ext = Math.max(ext, f.w - f.ax); }
    return { fps: m.fps || 20, frames: m.frames, hit: [j[0][0], j[j.length - 1][1]], reach: nome === 'arco_ajoelhado' ? 320 : Math.max(60, ext * k - 15), hh: (g && g.hh) || 90, oy: (g && g.oy) || 0 };
  };
})((window.V = window.V || {}));
