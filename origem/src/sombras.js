(function (V) {
  'use strict';
  // Sombras de verdade e acabamento de luz nos atores (monstros, Zero, NPCs, duelistas).
  //
  // Como funciona (docs/PADRAO_VISUAL.md, seções 5 e 6):
  // 1. Enquanto uma entidade se desenha, o drawImage da tela principal anota o quadro do sprite que
  //    saiu (imagem, recorte, posição local e a matriz do contexto). Só as funções de corpo de V.art
  //    (folhas de monstro, lobo, atores, ilustrações, Zero) abrem a anotação; o desenho não muda.
  // 2. No quadro seguinte, antes dos corpos, a sombra é desenhada a partir desse quadro anotado:
  //    - contato: mancha escura e macia da largura real dos pés (medida uma vez por quadro de sprite);
  //    - projetada: a SILHUETA do quadro, preta translúcida, achatada e inclinada no chão, oposta à
  //      luz dominante (o sol pela hora do dia; à noite e em interiores, a luz mais próxima).
  // 3. Logo depois do corpo, uma luz de borda sutil do lado da luz e um leve escurecimento do lado oposto.
  //
  // Desempenho: nada de getImageData por quadro (só uma vez, ao montar a silhueta de um quadro de
  // sprite), nada de gradiente por ator por quadro. Silhuetas, bordas e sombreados ficam em cache
  // (canvas por quadro de sprite, com teto de memória) e o desenho é drawImage + transformação.
  const SB = (V.sombras = { ativo: true, aro: true, construidos: 0, kv: -0.2 });
  const W = V.W, H = V.H, T = V.TILE;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  let quadro = 0, ctxPrincipal = null, gravando = false, cur = null, sessao = null, orcamento = 0;
  const ORC = 14;                         // caches novos por quadro (o resto espera o quadro seguinte)

  // ---------- anotação do quadro desenhado ----------
  function anota(ctx, A) {
    const n = A.length, src = A[0]; if (!src) return;
    if (ctx.globalCompositeOperation !== 'source-over') return;    // rastro de luz aditivo não é corpo
    let sx = 0, sy = 0, sw, sh, dx, dy, dw, dh;
    if (n >= 9) { sx = A[1]; sy = A[2]; sw = A[3]; sh = A[4]; dx = A[5]; dy = A[6]; dw = A[7]; dh = A[8]; }
    else {
      const iw = src.naturalWidth || src.width || 0, ih = src.naturalHeight || src.height || 0;
      sw = iw; sh = ih; dx = A[1]; dy = A[2];
      if (n >= 5) { dw = A[3]; dh = A[4]; } else { dw = iw; dh = ih; }
    }
    if (!(sw > 0 && sh > 0 && dw > 0 && dh > 0)) return;
    const c = cur;
    if (c) {
      // faixas seguidas do mesmo quadro (atores e ilustrações são desenhados em tiras): junta numa só
      if (c.src === src && Math.abs(c.sx - sx) < 0.5 && Math.abs(c.sw - sw) < 0.5 && Math.abs(sy - (c.sy + c.sh)) < 2) {
        if (!c.faixas) c.faixas = [[c.sy, c.sh, c.dx, c.dy, c.dh]];
        c.faixas.push([sy, sh, dx, dy, dh]);
        c.sh = sy + sh - c.sy; c.dh = c.sh * (dh / sh); return;
      }
      if (dw * dh <= c.dw * c.dh * 1.15) return;                   // tinta de dano, brilho, arma: o corpo é o maior
    }
    cur = { src, sx, sy, sw, sh, dx, dy, dw, dh, m: ctx.getTransform(), alpha: ctx.globalAlpha, faixas: null };
  }
  function instalaCtx(ctx) {
    if (ctx._sombras) return; ctx._sombras = true; ctxPrincipal = ctx;
    const prev = ctx.drawImage;                // pode ser o do cache de filtros (src/filtro.js)
    ctx.drawImage = function () {
      if (gravando && this === ctxPrincipal) anota(this, arguments);
      return prev.apply(this, arguments);
    };
  }
  // funções de corpo: só elas abrem a anotação (aura, sangue e efeitos ficam de fora)
  const CORPO = ['drawSheetSprite', 'drawLoboSprite', 'drawActor', 'drawStatic', 'drawZero', 'drawZero2', 'drawZero3'];
  function embrulhaArte() {
    const A = V.art; if (!A || A._sombras) return; A._sombras = true;
    for (const k of CORPO) {
      const o = A[k]; if (typeof o !== 'function') continue;
      A[k] = function () {
        if (!sessao) return o.apply(this, arguments);
        const g0 = gravando, c0 = cur; gravando = true; cur = null;
        try { return o.apply(this, arguments); }
        finally { if (cur && sessao) sessao.rec = cur; gravando = g0; cur = g0 ? c0 : null; }   // a última chamada vence (rastro do Passo Sombrio vem antes do corpo)
      };
    }
  }
  // o draw de cada entidade abre uma sessão; o quadro anotado fica em e._sv
  const MARCA = '_sombW';
  function donoDoDraw(e) {
    let o = e; while (o && !Object.prototype.hasOwnProperty.call(o, 'draw')) o = Object.getPrototypeOf(o);
    return o;
  }
  function embrulha(e) {
    if (e._sombE === quadro) return; e._sombE = quadro;
    const dono = donoDoDraw(e); if (!dono || Object.prototype.hasOwnProperty.call(dono, MARCA)) return;
    const o = dono.draw; if (typeof o !== 'function') return;
    dono.draw = function (ctx, cam) {
      if (sessao || ctx !== ctxPrincipal || !SB.ativo) return o.apply(this, arguments);
      const s = (sessao = { rec: null });
      try { return o.apply(this, arguments); }
      finally {
        sessao = null;
        const r = s.rec;
        if (r && cam) { fecha(r, cam, this); this._sv = r; if (SB.aro && luz.ok) acabamento(ctx, r); }
        else this._sv = null;
      }
    };
    Object.defineProperty(dono, MARCA, { value: true });
  }
  function pe(e) {
    const G = V.game;
    if (e === G.player) return { x: e.x + e.w / 2, y: e.y + e.h };
    if (typeof e.feetY === 'function') return { x: e.cx(), y: e.feetY() };
    return { x: e.x, y: e.y };
  }
  function fecha(r, cam, e) {
    const m = r.m; r.a = m.a; r.b = m.b; r.c = m.c; r.d = m.d; r.e = m.e; r.f = m.f; r.m = null;
    r.wx = m.e + cam.x; r.wy = m.f + cam.y; r.q = quadro;
    const p = pe(e); r.px = p.x; r.py = p.y;
  }

  // ---------- caches por quadro de sprite ----------
  const porSrc = new WeakMap();
  const lru = new Set(); let bytes = 0;
  const TETO = (/Android|VaniresAPK/.test(navigator.userAgent) ? 24 : 64) * 1024 * 1024;
  function mapa(src) { let m = porSrc.get(src); if (!m) porSrc.set(src, (m = new Map())); return m; }
  function guarda(src, k, ent) {
    ent.src = src; ent.k = k; mapa(src).set(k, ent); lru.add(ent); bytes += ent.bytes;
    for (const v of lru) { if (bytes <= TETO) break; if (v === ent) continue; lru.delete(v); bytes -= v.bytes; const mm = porSrc.get(v.src); if (mm) mm.delete(v.k); }
  }
  function pega(src, k) { const e = porSrc.has(src) ? porSrc.get(src).get(k) : null; if (e) { lru.delete(e); lru.add(e); } return e; }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')]; };
  // silhueta preta, em resolução baixa (ampliada com suavização ela já sai macia, sem filtro de blur),
  // mais clara para o alto (a ponta da sombra some) + medida dos pés e do corpo
  function silhueta(r) {
    const k = 's' + r.sx + ',' + r.sy + ',' + r.sw + ',' + r.sh;
    let s = pega(r.src, k); if (s) return s;
    if (orcamento <= 0) return null; orcamento--; SB.construidos++;
    const RS = Math.min(0.5, 72 / Math.max(r.sw, r.sh)), P = 2;
    const iw = Math.ceil(r.sw * RS), ih = Math.ceil(r.sh * RS);
    const [cv, g] = mk(iw + 2 * P, ih + 2 * P);
    g.imageSmoothingEnabled = true;
    g.drawImage(r.src, r.sx, r.sy, r.sw, r.sh, P, P, iw, ih);
    // pés e corpo (uma vez por quadro de sprite)
    let fL = 0.3, fR = 0.7, bL = 0.15, bR = 0.85, base = 1, mw = 0.35;
    try {
      const d = g.getImageData(P, P, iw, ih).data;
      let yb = -1, x0 = iw, x1 = -1;
      for (let y = ih - 1; y >= 0 && yb < 0; y--) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 60) { yb = y; break; }
      if (yb >= 0) {
        let top = ih; for (let y = 0; y < ih && top === ih; y++) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 60) { top = y; break; }
        const banda = Math.max(1, Math.round((yb - top) * 0.1));
        for (let y = Math.max(0, yb - banda); y <= yb; y++) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
        let b0 = iw, b1 = -1;
        for (let y = top; y <= yb; y += 2) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 60) { if (x < b0) b0 = x; break; }
        for (let y = top; y <= yb; y += 2) for (let x = iw - 1; x >= 0; x--) if (d[(y * iw + x) * 4 + 3] > 60) { if (x > b1) b1 = x; break; }
        if (x1 >= x0) { fL = x0 / iw; fR = (x1 + 1) / iw; }
        if (b1 >= b0) { bL = b0 / iw; bR = (b1 + 1) / iw; }
        let sw = 0, nr = 0;                 // largura média das linhas (o tronco, não a soma de cabelo e braço)
        for (let y = top; y <= yb; y++) { let l = -1, r = -1; for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 60) { if (l < 0) l = x; r = x; } if (l >= 0) { sw += r - l + 1; nr++; } }
        if (nr) mw = sw / nr / iw;
        base = (yb + 1) / ih;
      }
    } catch (e) { /* imagem sem permissão de leitura: medidas padrão */ }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(0, P + ih * base, 0, P);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
    s = { cv, RS, P, iw, ih, fL, fR, bL, bR, base, mw, bytes: cv.width * cv.height * 4 };
    guarda(r.src, k, s); return s;
  }
  // borda de luz: o que é corpo e deixa de ser ao andar o (px) em direção à luz (lado e um pouco de cima)
  // cores por classe de luz (poucas, para o cache não crescer): q = sol baixo, f = fogo, l = lua
  const COR_ARO = { q: 'rgb(255,214,170)', f: 'rgb(255,186,110)', l: 'rgb(180,200,255)' };
  const COR_LADO = { q: '18,8,26', f: '20,8,4', l: '6,10,34' };   // o lado oposto pega o tom do ambiente (roxo do poente, breu quente, azul da lua)
  function borda(r, lado, o, cls) {
    const k = 'b' + cls + lado + o + ':' + r.sx + ',' + r.sy + ',' + r.sw + ',' + r.sh;
    let s = pega(r.src, k); if (s) return s;
    if (orcamento <= 0) return null; orcamento--; SB.construidos++;
    const w = Math.ceil(r.sw), h = Math.ceil(r.sh), [cv, g] = mk(w, h);
    g.drawImage(r.src, r.sx, r.sy, r.sw, r.sh, 0, 0, r.sw, r.sh);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(r.src, r.sx, r.sy, r.sw, r.sh, -o * lado, o * 0.8, r.sw, r.sh);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = COR_ARO[cls] || COR_ARO.q; g.fillRect(0, 0, w, h);
    s = { cv, bytes: w * h * 4 }; guarda(r.src, k, s); return s;
  }
  // lado escuro: a silhueta em degradê, escura no lado oposto à luz e sumindo antes do meio do corpo
  function lado(r, ld, sil, cls) {
    const k = 'l' + cls + ld + ':' + r.sx + ',' + r.sy + ',' + r.sw + ',' + r.sh;
    let s = pega(r.src, k); if (s) return s;
    if (orcamento <= 0) return null; orcamento--; SB.construidos++;
    const RS = Math.min(1, 160 / Math.max(r.sw, r.sh)), w = Math.ceil(r.sw * RS), h = Math.ceil(r.sh * RS), [cv, g] = mk(w, h);
    g.drawImage(r.src, r.sx, r.sy, r.sw, r.sh, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    const L = sil.bL * w, R = sil.bR * w, esc = ld > 0 ? L : R, meio = ld > 0 ? L + (R - L) * 0.62 : R - (R - L) * 0.62;   // ld: lado da luz
    const gr = g.createLinearGradient(esc, 0, meio, 0);
    const cc = COR_LADO[cls] || COR_LADO.q;
    gr.addColorStop(0, 'rgba(' + cc + ',1)'); gr.addColorStop(1, 'rgba(' + cc + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    s = { cv, RS, bytes: w * h * 4 }; guarda(r.src, k, s); return s;
  }
  // mancha de contato pronta (uma vez): elipse com queda macia
  let blob = null;
  function mancha() {
    if (blob) return blob;
    const [cv, g] = mk(128, 32), gr = g.createRadialGradient(64, 16, 0, 64, 16, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, 0.25, 0, 12); g.fillStyle = gr; g.fillRect(0, -64, 128, 128);
    return (blob = cv);
  }

  // ---------- a luz do quadro ----------
  // sol/lua: { lean (inclinação da sombra: + = para a direita), a (força) }; locais: luzes próximas
  const luz = { ok: false, ceu: null, dia: 0, locais: [], teto: null, aroCeu: 0, ladoCeu: 0, escuro: 0 };
  function nublado() {
    const k = V.climaVisual ? V.climaVisual.k : null; if (!k) return 0;
    return clamp(Math.max(k.nuvem || 0, k.chuva || 0, (k.neblina || 0) * 0.8, (k.areia || 0) * 0.7), 0, 1);
  }
  function preparaLuz(G, cam) {
    const C = V.ciclo, room = G.room, nub = nublado();
    luz.ceu = null; luz.dia = 0; luz.teto = null; luz.aroCeu = 0; luz.locais.length = 0;
    const ext = C ? C.externa(G) : room.theme !== 'interior';
    const veu = (room.torchMode ? 0.93 : (room.dark || 0) + (V.mundo && V.mundo.escuro ? V.mundo.escuro(G) : 0));
    luz.escuro = clamp(veu, 0, 1);
    if (ext && C && G.S) {
      const e = C.estado(G.S);
      if (e.dia) {
        // ângulo do sol a partir do zênite: o sol nasce à esquerda e se põe à direita (como no céu)
        const th = (e.sol - 0.5) * Math.PI * 0.9, el = Math.sin(Math.PI * e.sol);
        const claro = clamp(1 - e.escuro / 0.3, 0, 1) * clamp(el * 6, 0.45, 1);
        luz.dia = claro;
        // o brilho do sol (src/ciclo.js, 'screen' por cima de tudo) lava os escuros: a sombra compensa
        luz.ceu = { lean: clamp(-Math.tan(th), -3, 3), a: Math.min(0.86, 0.72 * claro * (1 + 1.3 * e.forca)) * (1 - 0.85 * nub), sol: true };
        luz.aroCeu = 0.45 * Math.pow(1 - el, 1.4) * claro * (1 - nub);
        luz.ladoCeu = (0.22 * Math.pow(1 - el, 1.2)) * claro * (1 - 0.8 * nub);
      } else {
        const th = (e.lua - 0.5) * Math.PI * 0.8;
        luz.ceu = { lean: clamp(-Math.tan(th), -2.4, 2.4), a: 0.26 * (1 - nub), sol: false };
        luz.aroCeu = 0.18 * (1 - nub); luz.ladoCeu = 0.1 * (1 - nub);
      }
    } else if (!room.torchMode) luz.teto = { lean: 0.28, a: 0.34 * (1 - luz.escuro * 0.6) };   // interior claro: luz de cima, um pouco da esquerda
    const L = V.fx.lights || [];
    for (const l of L) {
      if (l.c === '0,0,0' || l.s <= 0.05 || l.r < 60) continue;
      if (l.x < cam.x - 500 || l.x > cam.x + W + 500 || l.y < cam.y - 400 || l.y > cam.y + H + 400) continue;
      luz.locais.push(l);
    }
    luz.ok = true;
  }
  // luz local que mais pesa sobre um ponto (fora as que nascem no próprio corpo: tocha na mão, aura)
  function melhorLocal(x, yp, alto, larg) {
    let best = null, bi = 0;
    for (const l of luz.locais) {
      if (Math.abs(l.x - x) < larg * 0.5 + 6 && l.y > yp - alto - 10 && l.y < yp + 10) continue;
      const d = Math.hypot(l.x - x, l.y - (yp - alto * 0.5)), R = l.r * 1.15; if (d >= R) continue;
      const inf = l.s * Math.pow(1 - d / R, 0.7); if (inf > bi) { bi = inf; best = l; }
    }
    return best ? { l: best, inf: bi } : null;
  }

  // ---------- chão ----------
  function solido(room, tx, ty) {
    const t = V.World.tileAt(room, tx, ty); if (t !== 1 && t !== 2) return false;
    const sem = room._semColisao; return !(sem && sem.size && sem.has(tx * 1000 + ty));
  }
  function chaoAbaixo(room, x, y) {
    const tx = Math.floor(x / T); let ty = Math.floor((y + 1) / T);
    for (let i = 0; i < 9; i++, ty++) if (solido(room, tx, ty) && !solido(room, tx, ty - 1)) return ty * T;
    return null;
  }
  // até onde o piso segue na mesma altura (a sombra não fica pendurada no abismo nem sobe a parede)
  function trecho(room, x, gy, dist, hw) {
    const ty = Math.floor((gy + 2) / T), piso = (i) => solido(room, i, ty) && !solido(room, i, ty - 1);
    let tx = Math.floor(x / T);
    if (!piso(tx)) {           // corpo largo na beira: o piso mais perto dentro da largura do corpo
      const k = Math.ceil(hw / T); let achou = null;
      for (let d = 1; d <= k && achou == null; d++) { if (piso(tx - d)) achou = tx - d; else if (piso(tx + d)) achou = tx + d; }
      if (achou == null) return [x - hw - 12, x + hw + 12];      // sem piso de azulejo (sobre um sólido): só em volta do corpo
      tx = achou;
    }
    const n = Math.ceil(dist / T) + 1; let a = tx, b = tx;
    while (a - 1 >= 0 && tx - a < n && piso(a - 1)) a--;
    while (b + 1 < room.w && b - tx < n && piso(b + 1)) b++;
    return [a * T, (b + 1) * T];
  }

  // ---------- sombra de uma entidade a partir do quadro anotado ----------
  function sombraDe(ctx, cam, G, e, r) {
    const sil = silhueta(r); if (!sil) return false;
    const p = pe(e), ax = r.wx + (p.x - r.px), ay = r.wy + (p.y - r.py);    // onde o corpo está agora
    const sxv = ax - cam.x; if (sxv < -700 || sxv > W + 700) return true;
    let gy;
    if (e.onGround === false) gy = chaoAbaixo(G.room, ax, ay);              // no ar: o chão de baixo
    else gy = (e === G.player || typeof e.feetY === 'function') ? Math.max(ay, p.y) : ay;
    if (gy == null) return true;
    const hA = Math.max(0, gy - ay), alt = Math.abs(r.d) * r.dh * sil.base;    // altura no ar; altura do corpo na tela
    const ar = clamp(1 - hA / 240, 0, 1); if (ar <= 0.02) return true;
    let fa = r.alpha < 0.35 ? r.alpha / 0.35 : 1;                            // corpo quase invisível: sombra some junto
    if (e.dead) fa *= 0.8;
    if (fa <= 0.02) return true;
    const kx = r.dw / r.sw, ky = r.dh / r.sh;
    const gx = ax - cam.x, gyS = gy - cam.y;
    // contato: largura real dos pés; no ar encolhe e clareia
    {
      const u0 = r.dx + sil.fL * r.dw, u1 = r.dx + sil.fR * r.dw, b0 = r.dx + sil.bL * r.dw, b1 = r.dx + sil.bR * r.dw;
      const cx = gx + r.a * (u0 + u1) / 2, fw = Math.abs(r.a) * (u1 - u0), bw = Math.abs(r.a) * (b1 - b0);
      const cbx = gx + r.a * (b0 + b1) / 2;
      const enc = 0.45 + 0.55 * ar, B = mancha();
      let w = (fw * 1.45 + 14) * enc, h = clamp(w * 0.22, 6, 18);
      ctx.globalAlpha = 0.9 * fa * ar * ar; ctx.drawImage(B, cx - w / 2, gyS - h / 2 - 1, w, h);
      w = Math.max(w * 1.3, bw * 1.1 * enc); h = clamp(w * 0.17, 8, 30);
      ctx.globalAlpha = 0.36 * fa * ar; ctx.drawImage(B, (cx + cbx) / 2 - w / 2, gyS - h / 2, w, h);
    }
    // projetadas: céu (sol/lua), teto (interior claro) e a luz local mais forte
    const proj = [];
    if (luz.ceu && luz.ceu.a > 0.02) proj.push([luz.ceu.lean, luz.ceu.a]);
    else if (luz.teto) proj.push([luz.teto.lean, luz.teto.a]);
    const ml = melhorLocal(ax, ay, alt, Math.abs(r.a) * (sil.bR - sil.bL) * r.dw);
    if (ml) {
      const l = ml.l, hL = Math.max(26, gy - l.y);
      const lean = clamp((ax - l.x) / hL, -2.6, 2.6);
      const a = 0.72 * ml.inf * (1 - 0.85 * luz.dia);
      if (a > 0.03) proj.push([lean, a]);
    }
    if (!proj.length) return true;
    const hw = Math.abs(r.a) * (sil.bR - sil.bL) * r.dw * 0.5;
    const run = trecho(G.room, ax, gy, 3.2 * Math.max(alt, 40), hw);
    const corpo = Math.abs(r.a) * sil.mw * r.dw;
    for (const [lean0, a0] of proj) {
      let lean = clamp(lean0, -420 / Math.max(40, alt), 420 / Math.max(40, alt));
      // o piso acaba antes da ponta (degrau, beira, parede): a sombra encurta para caber em vez de ser cortada a prumo
      if (run) {
        const dist = (lean > 0 ? run[1] - ax : ax - run[0]) - 4, comp = Math.abs(lean) * Math.max(alt, 1);
        if (comp > dist) lean = Math.sign(lean) * Math.max(Math.abs(lean) * 0.3, Math.max(0, dist) / Math.max(alt, 1));
      }
      const al = Math.abs(lean);
      const a = a0 * fa * (0.4 + 0.6 * ar) / (1 + 0.05 * al);
      if (a <= 0.02) continue;
      ctx.save();
      if (run) { ctx.beginPath(); ctx.rect(run[0] - cam.x, gyS - 400, run[1] - run[0], 400 + T * 0.75); ctx.clip(); }
      // ponto (u,v) local -> tela (X,Y) pela matriz do sprite; deitado no chão:
      //   x = X - lean*Y            (a altura vira comprimento, para longe da luz)
      //   y = s*t*X + kv*Y          (a largura do corpo vira espessura; kv: um pouco para perto da câmera)
      // Com o sol a pino a sombra é a silhueta achatada sob os pés; com o sol baixo ela deita e se alonga.
      //   espessura: tirada da largura do corpo, com piso e teto (um corpo fino não vira um fio, uma aranha larga não vira um tapete)
      const esp = clamp(corpo * 0.5, 8, 18) * Math.min(1, al), t = esp / Math.max(8, corpo) * (lean < 0 ? -1 : 1);
      // quanto a sombra desce para perto da câmera: proporcional à altura, com teto (um chefe de 300 px não vira um tapete)
      const kv = Math.sign(SB.kv) * Math.min(Math.abs(SB.kv), 18 / Math.max(40, alt)) / (1 + 0.9 * al);
      const A1 = r.a - lean * r.b, B1 = t * r.a + kv * r.b, C1 = r.c - lean * r.d, D1 = t * r.c + kv * r.d;
      ctx.transform(A1, B1, C1, D1, gx + lean * hA, gyS - kv * hA + esp * 0.3);
      ctx.globalAlpha = a;
      const pu = sil.P / sil.RS * kx, pv = sil.P / sil.RS * ky;
      ctx.drawImage(sil.cv, r.dx - pu, r.dy - pv, r.dw + 2 * pu, r.dh + 2 * pv);
      ctx.restore();
    }
    return true;
  }
  // entidades sem sprite anotado (bonecos vetoriais, criaturas desenhadas por código): só contato
  function contatoSimples(ctx, cam, x, y, w) {
    const sx = x - cam.x, sy = y - cam.y; if (sx < -150 || sx > W + 150) return;
    const B = mancha(), ww = w * 1.15 + 10, h = clamp(ww * 0.2, 5, 14);
    ctx.globalAlpha = 0.5; ctx.drawImage(B, sx - ww / 2, sy - h / 2 - 1, ww, h);
    ctx.globalAlpha = 0.22; ctx.drawImage(B, sx - ww * 0.7, sy - h * 0.8, ww * 1.4, h * 1.6);
  }
  const GENTE = { npc: 1, conversa: 1, companion: 1, iniciado: 1, pessoa: 1, vigia: 1 };

  // desenhado no lugar das sombras antigas (src/game.js), antes dos corpos
  // camA/ator (src/game.js): corpos que pisam são desenhados com a câmera deslocada; a sombra vai junto
  SB.desenha = function (ctx, cam0, G, camA, ator) {
    instalaCtx(ctx); embrulhaArte();
    quadro++; orcamento = ORC;
    preparaLuz(G, cam0);
    ctx.save();
    for (const e of G.ents) {
      if (e.draw) embrulha(e);
      const r = e._sv, cam = camA && ator && ator(e) ? camA : cam0;
      if (r && r.q >= quadro - 3 && !e.removed && !e.gone) { if (sombraDe(ctx, cam, G, e, r)) continue; }
      if (e.type === 'enemy') { if (!e.dead || e.deadT < 0.4) contatoSimples(ctx, cam, e.cx(), e.feetY(), e.w); }
      else if (GENTE[e.kind] && !(r && r.q >= quadro - 3)) contatoSimples(ctx, cam, e.x, e.y, 36);
    }
    const P = G.player; embrulha(P);
    if (!P.dead) {
      const r = P._sv, cam = camA || cam0;
      if (!(r && r.q >= quadro - 3 && sombraDe(ctx, cam, G, P, r))) contatoSimples(ctx, cam, P.x + P.w / 2, P.y + P.h, P.w);
    }
    ctx.restore();
  };

  // ---------- acabamento: luz de borda do lado da luz e o lado oposto mais escuro ----------
  function acabamento(ctx, r) {
    const G = V.game; if (!G || !G.room) return;
    if (r.alpha < 0.2) return;
    const sil = silhueta(r); if (!sil) return;
    const ax = r.wx, ay = r.wy, alt = Math.abs(r.d) * r.dh * sil.base;
    // direção e força da luz: céu (sol baixo, lua) ou luz local
    let dir = 0, aro = 0, esc = 0, cls = luz.ceu && !luz.ceu.sol ? 'l' : 'q';
    if (luz.ceu) { dir = luz.ceu.lean > 0 ? -1 : 1; aro = luz.aroCeu; esc = luz.ladoCeu; if (Math.abs(luz.ceu.lean) < 0.25) { aro *= Math.abs(luz.ceu.lean) / 0.25; esc *= Math.abs(luz.ceu.lean) / 0.25; } }
    const ml = melhorLocal(ax, ay, alt, Math.abs(r.a) * (sil.bR - sil.bL) * r.dw);
    if (ml) {
      const k = ml.inf * (1 - 0.8 * luz.dia), aL = 0.6 * k;
      if (aL > aro) { dir = ml.l.x > ax ? 1 : -1; aro = aL; cls = 'f'; esc = Math.max(esc * (1 - k), 0.42 * k * (0.5 + 0.5 * luz.escuro)); }
    }
    if (!dir || (aro < 0.03 && esc < 0.03)) return;
    const ld = dir * (r.a < 0 ? -1 : 1);            // lado da luz no espaço do quadro (o sprite pode estar espelhado)
    const kx = r.dw / r.sw, esc1 = Math.abs(r.a) * kx;
    const o = clamp(Math.round(1.8 / Math.max(0.05, esc1)), 1, 4);
    ctx.save();
    ctx.setTransform(r.a, r.b, r.c, r.d, r.e, r.f);
    if (esc > 0.03) {
      const L = lado(r, ld, sil, cls);
      if (L) { ctx.globalAlpha = Math.min(0.5, esc) * r.alpha; desenhaCamada(ctx, r, L.cv, L.RS); }
    }
    if (aro > 0.03) {
      const B = borda(r, ld, o, cls);
      if (B) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.5, aro) * r.alpha; desenhaCamada(ctx, r, B.cv, 1); }   // sutil: em patas finas a borda cobre a peça inteira
    }
    ctx.restore();
  }
  // desenha uma camada do mesmo recorte do quadro; atores em tiras seguem as tiras (balanço da capa, passada)
  function desenhaCamada(ctx, r, cv, RS) {
    if (!r.faixas) { ctx.drawImage(cv, r.dx, r.dy, r.dw, r.dh); return; }
    for (const [sy, sh, dx, dy, dh] of r.faixas) {
      const y0 = (sy - r.sy) * RS, hh = Math.min(cv.height - y0, sh * RS); if (hh <= 0) continue;
      ctx.drawImage(cv, 0, y0, cv.width, hh, dx, dy, r.dw, dh * (hh / (sh * RS)));
    }
  }

  SB.stats = () => ({ construidos: SB.construidos, entradas: lru.size, mb: +(bytes / 1048576).toFixed(1) });
  SB.instala = function () { embrulhaArte(); };
})((window.V = window.V || {}));
