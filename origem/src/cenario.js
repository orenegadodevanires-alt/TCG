(function (V) {
  'use strict';
  // Cenário pintado pelo autor (assets/tiles, gerado por tools/montar_cenarios.py).
  //
  // Em vez de sortear uma peça por célula (o que deixava o chão picotado), cada sala é montada
  // como um lugar: o chão é uma faixa contínua que corre pela sala e termina em pontas naturais
  // nas beiradas; a massa é uma textura presa ao mundo; nas salas internas a parede do fundo é
  // uma fileira de painéis inteiros, com colunas, portas e janelas apoiadas nela, e o teto pinga
  // estalactites, raízes e correntes. Restos pequenos ficam espalhados pelo chão.
  //
  // Tudo isso é só imagem: a colisão continua nos tiles, intocada.
  const T = V.TILE;
  const C = (V.cenario = { img: {} });

  // ---------- carga ----------
  // Sob demanda (Operação Zero Defeitos, 18/11): a abertura pedia os 2.380 arquivos de todos os conjuntos de
  // todas as regiões (15 MB em disco, ~267 MB decodificados). Agora só o comum sai na abertura; cada conjunto
  // é pedido quando a primeira sala que o usa é montada (a tela de carregamento coleta e espera essas imagens).
  const pede = (o, jobs) => {
    const ld = (d) => {
      if (!d || !d.file || d.img) return;
      const i = new Image(); if (jobs) jobs.push(new Promise((r) => { i.onload = r; i.onerror = r; }));
      i.src = 'assets/tiles/' + d.file; d.img = i;
    };
    const anda = (x) => { if (Array.isArray(x)) x.forEach(anda); else if (x && typeof x === 'object') { if (x.file) ld(x); else for (const k in x) anda(x[k]); } };
    anda(o);
  };
  C.pedido = {};
  C.pede = function (k, jobs) {
    const T0 = V.TILESETS || {}; if (!k || !T0[k] || C.pedido[k]) return; C.pedido[k] = true;
    pede(T0[k], jobs); if (!C.pedido._comum) { C.pedido._comum = true; pede(T0._comum, jobs); }
  };
  C.carregar = function () {
    // Voltou a pedir TODOS os conjuntos na abertura (2.4.1): a carga por sala deixava salas sem peças no
    // celular — outros módulos (art.js, cenario.js) usam peças de conjuntos vizinhos (ruínas, rochas, cidade)
    // e o cozimento corria antes delas chegarem. C.pede/C.completo ficam como rede de segurança.
    const jobs = []; C.pede('_comum', jobs);
    for (const k in V.TILESETS || {}) C.pede(k, jobs);
    return Promise.all(jobs);
  };
  const ok = (d) => !!(d && d.img && d.img.naturalWidth);
  // TODAS as imagens do conjunto (e do comum) já chegaram (ou falharam de vez)? Com a carga sob demanda o
  // cozimento não pode começar só com chão e massa: no celular as outras peças chegavam depois e os pedaços
  // ficavam cozidos sem elas (o Campo aparecia sem o chão, 18/11)
  C.completo = function (k) {
    let tudo = true;
    const anda = (x) => { if (!tudo) return; if (Array.isArray(x)) x.forEach(anda); else if (x && typeof x === 'object') { if (x.file) { if (!x.img || !x.img.complete) tudo = false; } else for (const q in x) anda(x[q]); } };
    const T0 = V.TILESETS || {}; anda(T0[k]); anda(T0._comum);
    return tudo;
  };
  C.tem = (k) => { if (k === '_comum') return false; const s = (V.TILESETS || {})[k]; if (s && !C.pedido[k]) C.pede(k); return !!(s && ok(s.chao) && ok(s.massa)); };
  // o conjunto que a sala quer (sem exigir que já esteja carregado)
  C.querido = (room) => room.tiles || (V.TILESET_POR_SALA || {})[room.id] || (V.TILESET_POR_AMBIENTE || {})[V.art.bgSet(room)] || null;

  // ---------- leitura da sala ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const solido = (room, tx, ty) => { const t = V.World.tileAt(room, tx, ty); return t === 1; };

  // Linhas de cima que são tampa (quase toda a largura sólida). Em sala aberta elas não são
  // desenhadas: são só o limite do mundo, e o céu do fundo aparece.
  function tampa(room) {
    let n = 0;
    for (let ty = 0; ty < room.h; ty++) {
      let s = 0; for (let tx = 0; tx < room.w; tx++) if (room.grid[ty][tx] === 1) s++;
      if (s >= room.w * 0.9) n = ty + 1; else break;
    }
    return n;
  }
  // primeira linha de chão (a mais comum) abaixo da tampa
  function linhaChao(room, de) {
    const cont = {};
    for (let tx = 0; tx < room.w; tx++) for (let ty = de; ty < room.h; ty++) if (room.grid[ty][tx] === 1 && !solido(room, tx, ty - 1)) { cont[ty] = (cont[ty] || 0) + 1; break; }
    let best = room.h - 2, n = -1; for (const k in cont) if (cont[k] > n) { n = cont[k]; best = +k; }
    return best;
  }
  function chaoEm(room, tx, de) { for (let ty = Math.max(1, de); ty < room.h; ty++) if (room.grid[ty][tx] === 1 && !solido(room, tx, ty - 1)) return ty; return -1; }

  // ---------- montagem (uma vez por sala) ----------
  C.preparar = function (G) {
    const room = G.room;
    const k = V.World.tilesetOf(room);
    C.sala = null; C.pendente = null;
    if (!k) { const q = C.querido(room); if (q && V.TILESETS && V.TILESETS[q]) { C.pede(q); C.pendente = { room, G }; } return; }
    const S = V.TILESETS[k];
    const rng = V.rng(hash(room.id));
    const pick = (L) => L[Math.floor(rng() * L.length)];
    const interno = room.theme === 'interior';
    // interior com pintura nova (V.BGS.int_*): a parede do fundo é a própria pintura, sem painéis, pilastras nem janelas por cima
    const pintado = interno && !!(V.art && V.art.bgSet && /^int_/.test(V.art.bgSet(room) || ''));
    const lid = tampa(room);
    const base = linhaChao(room, Math.max(1, lid));
    const AR = {     // névoa da parede, cor da luz que entra, cor da fumaça do teto
      caverna: ['44,26,24', '190,120,90', '18,10,9'], esgoto: ['30,38,30', '150,170,130', '10,14,10'], lab: ['30,34,38', '150,170,170', '10,12,14'],
      subsolo: ['36,30,28', '170,140,110', '12,10,9'], masmorra: ['34,30,28', '160,140,110', '12,10,9'], ruinas: ['38,32,28', '170,150,120', '13,11,9'],
      abrigo: ['46,36,28', '210,160,100', '16,12,9'], fortaleza: ['40,30,26', '200,140,90', '14,10,8'], cidade: ['42,34,28', '210,170,120', '14,11,9'],
    }[k] || ['40,34,30', '200,180,150', '14,11,10'];
    const sala = { room, k, S, interno, lid, base, paineis: [], fundo: [], teto: [], restos: [], plats: [], suportes: [], off: (hash(room.id) % 97) * T, nevoa: AR[0], luz: AR[1], fumacaCor: AR[2] };

    // ocupado: o que o jogador precisa ler não fica escondido atrás de enfeite
    const marcos = room.entities.filter((d) => d.tx != null && d.type !== 'enemy' && d.type !== 'zone').map((d) => d.tx + (d.w || 1) / 2);
    for (const sp of Object.values(room.spawns)) marcos.push(sp.tx);
    const livre0 = (tx, r) => !marcos.some((m) => Math.abs(m - tx) < r);
    // nas dunas o desenho da superfície é suavizado: enfeite posto no topo do degrau ficaria flutuando ou
    // enterrado. Sobre o monte (e uma coluna em volta) não vai enfeite nenhum.
    const duna0 = !interno && DUNA_K.test(k || '');
    const sobreMonte = (tx) => { if (!duna0) return false; for (let d = -1; d <= 1; d++) { const t = Math.floor(tx) + d; if (t < 0 || t >= room.w) continue; const tm = topoMonte(room, { base }, t); if (tm < base && tm > 1) return true; } return false; };
    const livre = (tx, r) => livre0(tx, r) && !sobreMonte(tx);

    // parede do fundo: painéis lado a lado, na altura do vão
    const topoVao = Math.max(lid, 0), alturaVao = (base - topoVao) * T;
    if (interno && !pintado && S.parede && S.parede.length && lid > 0) {
      const y = topoVao * T - 24, h = alturaVao + 44;
      let ant = null;
      for (let x = -40; x < room.w * T + 40;) {
        let p = pick(S.parede); if (!ok(p)) break;
        if (p === ant && S.parede.length > 1) p = S.parede[(S.parede.indexOf(p) + 1) % S.parede.length];
        ant = p;
        const w = Math.round(p.w * h / p.h), fe = Math.round((p.feather || 0) * h / p.h);
        sala.paineis.push({ p, x, y, w, h }); x += w - Math.max(2, fe);       // vizinhos se sobrepõem pela borda em degradê
      }
      // colunas cobrindo parte das emendas: a parede vira arquitetura (pilastras), não colagem
      const retas = colunasRetas(S);
      if (retas.length) for (let i = 1; i < sala.paineis.length; i++) {
        if (rng() > 0.45) continue;
        const sx = sala.paineis[i].x + 10, stx = sx / T;
        if (!livre(stx, 2.2)) continue;
        const q = retas[Math.floor(rng() * Math.min(3, retas.length))], hh = alturaVao + 40, ww = Math.max(30, Math.min(70, Math.round(q.w * hh / q.h)));
        sala.fundo.push({ p: q, x: sx - ww / 2, y: base * T - hh + 8, w: ww, h: hh, pilastra: true });
      }
    }
    // colunas, portas, janelas e escadas no fundo; restos pequenos no chão
    const P = S.props || {};
    const fam = (n) => (P[n] || []).filter(ok);
    // Lógica de lugar: porta e janela só existem numa parede, e escada só leva a algum lugar se
    // há para onde subir. Ao ar livre ficam só ruínas (colunas, arcos quebrados); porta, janela e
    // escada de enfeite entram apenas nas salas internas, encostadas na parede do fundo.
    const pesos = interno ? [['colunas', 4], ['janelas', 3]] : [['colunas', 1]];     // porta que não abre e escada que não se sobe só enganam o jogador: não entram
    const disp = pesos.filter(([n]) => fam(n).length);
    const tot = disp.reduce((a, [, w]) => a + w, 0);
    let ultimo = null;
    for (let tx = 4 + Math.floor(rng() * 4); tx < room.w - 3; tx += 6 + Math.floor(rng() * (interno ? 6 : 12))) {
      if (!tot || pintado || !livre(tx, 2.5)) continue;
      const ty = chaoEm(room, tx, Math.max(1, lid)); if (ty < 0) continue;
      let r = rng() * tot, f = disp[0][0]; for (const [n, w] of disp) { r -= w; if (r <= 0) { f = n; break; } }
      if (f === ultimo && disp.length > 1) f = disp[(disp.findIndex(([n]) => n === f) + 1) % disp.length][0];
      ultimo = f;
      const p = pick(fam(f));
      let h = p.h, w = p.w;
      if (f === 'colunas' && interno) { const kk = (alturaVao + 30) / 360; h = Math.round(p.h * kk); w = Math.round(p.w * kk); }
      const x = tx * T + T / 2 - w / 2;
      const y = f === 'janelas' ? topoVao * T + alturaVao * 0.36 - h / 2 : ty * T - h + 8;
      if (f === 'janelas' && y < topoVao * T + 6) continue;
      if (sala.fundo.some((o) => Math.abs(o.x + o.w / 2 - (x + w / 2)) < Math.max(o.w, w) * 0.6 + 20)) continue;   // não empilha em cima de outra peça
      sala.fundo.push({ p, x, y, w, h, flip: rng() < 0.5 && f !== 'portas', janela: f === 'janelas' });
      // ruína ao ar livre nunca está limpa: pedras caídas no pé da coluna
      if (!interno && f === 'colunas') {
        const PD = ((COMUM().kit_pedras) || []).filter(ok);
        for (const lado of [-1, 1]) if (PD.length && rng() < 0.75) {
          const q = PD[Math.floor(rng() * PD.length)], k = 0.55 + rng() * 0.35;
          sala.restos.push({ p: q, x: x + w / 2 + lado * (w * 0.35 + 6) - q.w * k / 2, y: ty * T - q.h * k + 8, w: q.w * k, h: q.h * k, flip: lado < 0 });
        }
      }
    }
    const restos = fam('deco');
    if (restos.length) {
      for (let tx = 2 + Math.floor(rng() * 5); tx < room.w - 2; tx += 4 + Math.floor(rng() * 8)) {
        if (!livre(tx, 1.6)) continue;
        const ty = chaoEm(room, tx, Math.max(1, lid)); if (ty < 0) continue;
        const p = pick(restos), s = 0.75 + rng() * 0.35;
        const w = Math.round(p.w * s), h = Math.round(p.h * s);
        sala.restos.push({ p, x: tx * T + rng() * 30 - w / 2, y: ty * T - h + 6, w, h, flip: rng() < 0.5 });
      }
    }
    // teto: o que pende, com vãos entre um e outro
    if (interno && lid > 0 && S.teto && S.teto.length) {
      for (let tx = 1 + Math.floor(rng() * 2); tx < room.w - 1; tx += 1 + Math.floor(rng() * 3)) {
        if (solido(room, tx, lid)) continue;
        const p = pick(S.teto); if (!ok(p)) continue;
        const s = 0.8 + rng() * 0.3;
        sala.teto.push({ p, x: tx * T - p.w * s / 2 + rng() * 20, y: lid * T - 10 + rng() * 12, w: p.w * s, h: p.h * s, flip: rng() < 0.5 });
      }
    }
    sala.estruturas = estruturas(room, S, sala, rng);
    const KIT = (n) => ((COMUM()['kit_' + n]) || []).filter(ok);
    // pé de degrau: pedras caídas do paredão escondem o encontro do chão com a rocha
    const pedras = KIT('pedras'), mato = KIT('mato');
    for (let tx = 1; tx < room.w - 2; tx++) {
      const a = chaoEm(room, tx, Math.max(1, lid)), b = chaoEm(room, tx + 1, Math.max(1, lid));
      if (a < 0 || b < 0 || a === b || !pedras.length || sobreMonte(tx) || sobreMonte(tx + 1)) continue;
      const baixo = a > b ? tx : tx + 1, ty = Math.max(a, b), lado = a > b ? 1 : -1;     // lado: para onde fica o paredão
      if (!livre(baixo + 0.5, 1.2)) continue;
      const q = pedras[Math.floor(rng() * pedras.length)], k = 0.55 + rng() * 0.25, w = q.w * k, h = q.h * k;
      const xf = (tx + 1) * T;                                       // linha do paredão
      sala.restos.push({ p: q, x: xf - (lado > 0 ? w * 0.85 : w * 0.15), y: ty * T - h + 10, w, h, flip: lado < 0, pe: true });
    }
    // ao ar livre, mato seco nas beiradas de abismo e em alguns trechos do chão
    if (!interno && mato.length) for (let tx = 2; tx < room.w - 2; tx += 3 + Math.floor(rng() * 9)) {
      const ty = chaoEm(room, tx, 1); if (ty < 0 || !livre(tx, 1)) continue;
      const q = mato[Math.floor(rng() * mato.length)], k = 0.7 + rng() * 0.5;
      sala.restos.push({ p: q, x: tx * T + rng() * 30 - q.w * k / 2, y: ty * T - q.h * k + 6, w: q.w * k, h: q.h * k, flip: rng() < 0.5 });
    }
    // teias: nos cantos de cima das pilastras e aqui e ali sob o teto
    const teias = KIT('teias');
    if (interno && lid > 0 && teias.length) {
      for (const o of sala.fundo) if (o.pilastra && rng() < 0.55) {
        const q = teias[Math.floor(rng() * teias.length)], k = 0.7 + rng() * 0.4, dir = rng() < 0.5;
        sala.teto.push({ p: q, x: dir ? o.x + o.w - 6 : o.x + 6 - q.w * k, y: lid * T - 4, w: q.w * k, h: q.h * k, flip: !dir, teia: true });
      }
      for (let tx = 2; tx < room.w - 2; tx += 7 + Math.floor(rng() * 10)) {
        const q = teias[Math.floor(rng() * teias.length)], k = 0.6 + rng() * 0.4;
        sala.teto.push({ p: q, x: tx * T, y: lid * T - 6, w: q.w * k, h: q.h * k, flip: rng() < 0.5, teia: true });
      }
    }
    // plataformas: uma peça inteira por plataforma, escolhida pela proporção
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      if (room.grid[ty][tx] !== 2 || (tx > 0 && room.grid[ty][tx - 1] === 2)) continue;
      let n = 0; while (tx + n < room.w && room.grid[ty][tx + n] === 2) n++;
      const L = (S.plat || []).filter(ok); if (!L.length) continue;
      // plataforma comprida: várias peças encadeadas (uma só esticada virava uma linha fina)
      const w = n * T + 12, maxA = Math.max(...L.map((p) => p.w / p.h));
      const partes = Math.max(1, Math.ceil((w / 26) / (maxA * 1.15)));
      const pw = w / partes;
      for (let i = 0; i < partes; i++) {
        const alvo = pw / 26;
        const cand = L.map((p) => [p, Math.abs(Math.log((p.w / p.h) / alvo)) + rng() * 0.3]).sort((a, b) => a[1] - b[1]);
        sala.plats.push({ p: cand[0][0], x: tx * T - 6 + i * pw - (i ? 3 : 0), y: ty * T - 4, w: pw + (i ? 3 : 0), h: 26 });
      }
      // nada flutua: dentro, a plataforma pende de correntes presas no teto; fora, fica sobre escoras
      const ext = [tx * T + 10, (tx + n) * T - 10];
      if (interno && lid > 0) for (const x of ext) sala.suportes.push({ tipo: 'corrente', x, y0: lid * T - 6, y1: ty * T });
      else {
        for (const x of ext) {
          const ch = chaoEm(room, Math.floor(x / T), ty + 1);
          if (ch > 0 && ch - ty <= 5) sala.suportes.push({ tipo: 'escora', x, y0: ty * T + 18, y1: ch * T + 8 });
        }
      }
    }
    C.sala = sala;
  };

  // ---------- estruturas: nenhuma porta fica sozinha ----------
  // Toda porta e grade que funcionam no jogo ganham a construção onde estão: numa sala interna,
  // uma parede divisória descendo do teto, com colunas de batente e verga; ao ar livre, a
  // fachada do prédio (a Torre do Sino, a muralha da Fortaleza). Abrigos da tempestade viram
  // arcos em ruínas onde Zero se encolhe.
  const COMUM = () => (V.TILESETS && V.TILESETS._comum) || {};
  const comParede = (S) => (S.parede && S.parede.some(ok) ? S : ['ruinas', 'masmorra'].map((k) => V.TILESETS[k]).find((q) => q && q.parede && q.parede.some(ok)));
  const colunasRetas = (S) => ((S.props && S.props.colunas) || []).filter((q) => ok(q) && q.h > q.w * 3.2).sort((a, b) => b.h - a.h);
  const arcos = (S) => ((S.props && S.props.colunas) || []).filter((q) => ok(q) && q.w > q.h * 0.55);
  function estruturas(room, S, sala, rng) {
    const out = [];
    const P = COMUM().porta, dw = P && ok(P) ? Math.round(3 * T * P.w / P.h) : 72;
    const portas = room.entities.filter((d) => d.type === 'door' || d.type === 'grade');
    if (sala.interno) {
      for (const d of portas) {
        if (d.type !== 'door') continue;
        const cx = (d.tx + 0.5) * T, topo = (d.ty - (d.h || 3)) * T, chao = d.ty * T;
        const col = colunasRetas(S)[0] || colunasRetas(V.TILESETS.masmorra || {})[0];
        out.push({ tipo: 'divisoria', cx, topo, chao, teto: sala.lid * T, abre: dw + 8, col });
      }
    } else {
      const lista = portas.slice().sort((a, b) => a.tx - b.tx), grupos = [];
      for (const d of lista) { const g = grupos[grupos.length - 1]; if (g && d.tx - g[g.length - 1].tx < 10) g.push(d); else grupos.push([d]); }
      for (const g of grupos) {
        const a = g[0].tx - 2, b = g[g.length - 1].tx + 3;
        const SP = comParede(S); if (!SP) continue;
        out.push({ tipo: 'fachada', x0: a * T, x1: b * T, chao: g[0].ty * T, vaos: g.map((d) => ({ cx: (d.tx + 0.5) * T, w: d.type === 'door' ? dw + 8 : 84, h: d.type === 'door' ? (d.h || 3) * T : 112, porta: d.type === 'door' })),
          paineis: SP.parede.filter(ok), col: colunasRetas(SP)[0] || colunasRetas(S)[0], seed: Math.floor(rng() * 1000) });
      }
    }
    for (const d of room.entities) {
      if (d.type !== 'shelter') continue;
      const L = arcos(S).length ? arcos(S) : arcos(V.TILESETS.ruinas || {});
      if (!L.length) continue;
      const q = L[Math.floor(rng() * L.length)];
      const w = (d.w + 1.2) * T, h = Math.max((d.h + 0.8) * T, w * q.h / q.w);
      out.push({ tipo: 'abrigo', p: q, x: (d.tx + 0.5) * T - w / 2, y: d.ty * T + 6 - h, w, h });
    }
    return out;
  }

  // textura de pedra (a massa do conjunto) presa ao mundo, num retângulo qualquer
  const padroes = new WeakMap();
  function pedra(ctx, S, x, y, w, h, cam) {
    let m = padroes.get(ctx); if (!m) padroes.set(ctx, (m = new Map()));
    let pat = m.get(S.massa.img); if (!pat) { pat = ctx.createPattern(S.massa.img, 'repeat'); m.set(S.massa.img, pat); }
    ctx.save(); ctx.translate(-cam.x, -cam.y); ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); ctx.restore();
  }
  function coluna(ctx, q, cx, y0, y1, cam) {
    if (!q) return;
    const h = y1 - y0, w = Math.max(26, Math.min(64, Math.round(q.w * h / q.h)));
    ctx.drawImage(q.img, Math.round(cx - w / 2 - cam.x), Math.round(y0 - cam.y), w, h);
  }
  function verga(ctx, S, cx, w, y, cam) {
    const L = (S.plat || []).filter(ok); const q = L.find((p) => p.w / p.h > 4) || L[0];
    if (q) ctx.drawImage(q.img, Math.round(cx - w / 2 - cam.x), Math.round(y - cam.y), Math.round(w), 24);
  }
  function vao(ctx, cx, w, topo, chao, cam) {      // o escuro do outro lado: aparece quando a porta sobe
    const x = Math.round(cx - w / 2 - cam.x), y = Math.round(topo - cam.y), h = chao - topo;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(2,2,3,0.96)'); g.addColorStop(1, 'rgba(10,8,7,0.9)');
    ctx.fillStyle = g; ctx.fillRect(x, y, Math.round(w), h);
  }
  function estrutura(ctx, o, S, cam) {
    if (o.tipo === 'divisoria') {
      const jw = 40, larg = o.abre + jw * 1.6;
      vao(ctx, o.cx, o.abre, o.topo, o.chao, cam);
      pedra(ctx, S, o.cx - larg / 2, o.teto - 10, larg, o.topo - o.teto + 6, cam);          // a parede que desce do teto até a porta
      const sh = ctx.createLinearGradient(0, o.topo - 30 - cam.y, 0, o.topo - cam.y); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = sh; ctx.fillRect(Math.round(o.cx - larg / 2 - cam.x), Math.round(o.topo - 30 - cam.y), Math.round(larg), 30);
      coluna(ctx, o.col, o.cx - o.abre / 2 - jw * 0.35, o.teto - 14, o.chao + 8, cam);
      coluna(ctx, o.col, o.cx + o.abre / 2 + jw * 0.35, o.teto - 14, o.chao + 8, cam);
      verga(ctx, S, o.cx, o.abre + jw * 1.2, o.topo - 20, cam);
      return;
    }
    if (o.tipo === 'fachada') {
      // a fachada sobe para fora da tela: é a base de um prédio, não um cenário de papelão
      const topo = o.chao - 3 * 380, w = o.x1 - o.x0;
      ctx.save(); ctx.beginPath(); ctx.rect(Math.round(o.x0 - cam.x), Math.round(topo - cam.y), Math.round(w), o.chao - topo + 6); ctx.clip();
      ctx.filter = 'brightness(1.45) saturate(0.9)';
      let i = o.seed;
      for (let y = o.chao + 6 - 380; y > topo - 380; y -= 378) for (let x = o.x0 - 10; x < o.x1;) { const q = o.paineis[i++ % o.paineis.length]; const pw = Math.round(q.w * 380 / q.h); ctx.drawImage(q.img, Math.round(x - cam.x), Math.round(y - cam.y), pw, 380); x += pw - 2; }
      ctx.filter = 'none'; ctx.restore();
      for (const v of o.vaos) { vao(ctx, v.cx, v.w, o.chao - v.h, o.chao, cam); verga(ctx, S, v.cx, v.w + 34, o.chao - v.h - 20, cam); }
      coluna(ctx, o.col, o.x0 + 4, o.chao - 560, o.chao + 8, cam);
      coluna(ctx, o.col, o.x1 - 4, o.chao - 560, o.chao + 8, cam);
      const sb = ctx.createLinearGradient(0, o.chao - 40 - cam.y, 0, o.chao - cam.y); sb.addColorStop(0, 'rgba(0,0,0,0)'); sb.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = sb; ctx.fillRect(Math.round(o.x0 - cam.x), Math.round(o.chao - 40 - cam.y), Math.round(w), 40);
      return;
    }
    if (o.tipo === 'abrigo') { ctx.save(); ctx.filter = 'brightness(1.2)'; img(ctx, o, cam); ctx.restore(); }
  }

  // Passagens com forma própria (entidades 'casa' com forma): desenhadas com as peças do autor.
  //  poco      a tampa do poço da aldeia: mureta de pedra, dois postes, travessa, corda
  //  passagem  entrada de ruína afundada no chão do Campo: arco pequeno, escuro descendo; tábuas até abrir
  //  cripta    a Câmara Lacrada: bloco de pedra baixo, cornija, porta reforçada, selo
  C.passagem = function (ctx, e, x, y, G) {
    const S = V.TILESETS.deserto, R = V.TILESETS.ruinas, C0 = COMUM();
    if (!S || !ok(S.massa)) return false;
    const cam = { x: e.x - x, y: e.y - y };            // pedra presa ao mundo, não à tela
    const aberta = !e.requires || (G && G.S.flags[e.requires]);
    const tab = (S.plat || []).filter(ok);
    const prancha = (i) => tab[i % tab.length];
    const desenhaRot = (q, cx, cy, w, h, ang) => { ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); ctx.rotate(ang); ctx.drawImage(q.img, -w / 2, -h / 2, w, h); ctx.restore(); };
    if (e.forma === 'poco') {
      const w = 92, h = 46;
      if (tab.length) { desenhaRot(prancha(2), x - 38, y - h - 44, 96, 16, Math.PI / 2); desenhaRot(prancha(5), x + 38, y - h - 44, 96, 16, Math.PI / 2); ctx.drawImage(prancha(1).img, Math.round(x - 52), Math.round(y - h - 96), 104, 18); }
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - h - 80); ctx.lineTo(x, y - h - 26); ctx.stroke();
      ctx.fillStyle = '#2a1e14'; ctx.fillRect(Math.round(x - 7), Math.round(y - h - 28), 14, 12);
      pedra(ctx, S, e.x - w / 2, e.y - h, w, h, cam);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - h), w, 6);
      ctx.fillStyle = '#060404'; ctx.beginPath(); ctx.ellipse(x, y - h + 3, w / 2 - 8, 6, 0, 0, 7); ctx.fill();
      if (aberta && e.to) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,150,160,' + (0.08 + Math.sin(e.t * 2) * 0.03) + ')'; ctx.beginPath(); ctx.ellipse(x, y - h + 3, w / 2 - 12, 4, 0, 0, 7); ctx.fill(); ctx.restore(); }
      return true;
    }
    if (e.forma === 'alcapao') {
      // alçapão de pedra no chão, ao lado do poço: fechado é uma laje com argola; aberto, a laje encostada
      // de lado e a boca escura descendo
      const w = 84;
      if (!aberta) {
        pedra(ctx, S, e.x - w / 2, e.y - 10, w, 12, cam);
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - 10), w, 3);
        ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 6, 6, Math.PI, 0); ctx.stroke();
      } else {
        ctx.fillStyle = '#050303'; ctx.beginPath(); ctx.ellipse(x, y - 2, w / 2 - 6, 7, 0, 0, 7); ctx.fill();
        pedra(ctx, S, e.x + w / 2 - 6, e.y - 46, 14, 46, cam);
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(Math.round(x + w / 2 - 6), Math.round(y - 46), 4, 46);
      }
      return true;
    }
    if (e.forma === 'passagem') {
      const L = arcos(S).length ? arcos(S) : arcos(R || {});
      const q = L[0]; const w = 150, h = q ? Math.round(w * q.h / q.w) : 120;
      // o vão: escada de pedra descendo para o escuro, com o último resto de luz nos primeiros degraus
      const vx = Math.round(x - w * 0.32), vy = Math.round(y - h * 0.62), vw = Math.round(w * 0.64), vh = Math.round(h * 0.62);
      const fundo = ctx.createLinearGradient(0, vy, 0, vy + vh); fundo.addColorStop(0, '#0c0806'); fundo.addColorStop(1, '#020101');
      ctx.fillStyle = fundo; ctx.fillRect(vx, vy, vw, vh);
      for (let i = 0; i < 6; i++) {
        const sy = vy + vh - 6 - i * 9, k = 1 - i / 6, sw = vw * (0.95 - i * 0.1);
        ctx.fillStyle = 'rgba(' + Math.round(70 * k) + ',' + Math.round(52 * k) + ',' + Math.round(38 * k) + ',' + (0.75 * k) + ')';
        ctx.fillRect(Math.round(x - sw / 2), sy, Math.round(sw), 3);
        ctx.fillStyle = 'rgba(0,0,0,' + (0.5 + i * 0.08) + ')'; ctx.fillRect(Math.round(x - sw / 2), sy + 3, Math.round(sw), 6);
      }
      const bor = ctx.createLinearGradient(vx, 0, vx + vw, 0); bor.addColorStop(0, 'rgba(0,0,0,0.8)'); bor.addColorStop(0.25, 'rgba(0,0,0,0)'); bor.addColorStop(0.75, 'rgba(0,0,0,0)'); bor.addColorStop(1, 'rgba(0,0,0,0.8)');
      ctx.fillStyle = bor; ctx.fillRect(vx, vy, vw, vh);
      if (q) ctx.drawImage(q.img, Math.round(x - w / 2), Math.round(y - h + 14), w, h);     // o arco afunda um pouco no chão
      if (!aberta && tab.length) { desenhaRot(prancha(3), x, y - h * 0.32, w * 0.7, 20, -0.35); desenhaRot(prancha(6), x, y - h * 0.3, w * 0.7, 20, 0.3); }
      else if (e.to) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,140,60,' + (0.06 + Math.sin(e.t * 2.5) * 0.03) + ')'; ctx.fillRect(Math.round(x - w * 0.28), Math.round(y - h * 0.55), Math.round(w * 0.56), Math.round(h * 0.55)); ctx.restore(); }
      return true;
    }
    if (e.forma === 'cripta') {
      const w = e.w + 24, h = 158, P = C0.porta_tranca;
      // no Campo repaginado a câmara é de arenito (a pedra cinza das ruínas destoava do deserto)
      const deserto = G && G.room && G.room.tileset === 'sand';
      pedra(ctx, !deserto && R && ok(R.massa) ? R : S, e.x - w / 2, e.y - h, w, h, cam);
      const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.5, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g; ctx.fillRect(Math.round(x - w / 2), Math.round(y - h), w, h);
      const cor = ((R || S).plat || []).filter(ok).find((p) => p.w / p.h > 5);
      if (cor) ctx.drawImage(cor.img, Math.round(x - w / 2 - 12), Math.round(y - h - 16), w + 24, 26);
      if (P && ok(P)) { const ph = 132, pw = Math.round(ph * P.w / P.h); if (!aberta) ctx.drawImage(P.img, Math.round(x - pw / 2), Math.round(y - ph), pw, ph); else { ctx.fillStyle = '#050404'; ctx.fillRect(Math.round(x - pw / 2), Math.round(y - ph), pw, ph); } }
      if (deserto) {        // areia soprada acumulada nos dois pés da câmara
        for (const lado of [-1, 1]) {
          const cx = x + lado * (w / 2 - 6), gr = ctx.createRadialGradient(cx, y, 2, cx, y, 46);
          gr.addColorStop(0, 'rgba(150,104,62,0.95)'); gr.addColorStop(0.7, 'rgba(130,88,52,0.75)'); gr.addColorStop(1, 'rgba(120,80,48,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, y + 2, 46, 22, 0, Math.PI, 0); ctx.fill();
        }
      }
      return true;
    }
    return false;
  };

  // ---------- desenho ----------
  const mkCv = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); if (f) f(c.getContext('2d'), c.width, c.height); return c; };
  const lin = (x0, y0, x1, y1, stops) => (g, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [o, a] of stops) gr.addColorStop(o, 'rgba(0,0,0,' + a + ')'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  // sombras prontas (degradê por célula a cada quadro custava caro; aqui só no cozimento)
  const SOMBRA = {
    esq: mkCv(20, T, lin(0, 0, 20, 0, [[0, 0.7], [1, 0]])),
    dir: mkCv(20, T, lin(20, 0, 0, 0, [[0, 0.7], [1, 0]])),
    teto: mkCv(T, 46, lin(0, 0, 0, 46, [[0, 0.6], [1, 0]])),
    prof: mkCv(T, 220, lin(0, 0, 0, 220, [[0, 0], [0.55, 0.55], [1, 0.82]])),      // o chão escurece descendo, sem degraus
  };
  const visivel = (o, cam) => cam.tudo || (o.x + o.w > cam.x - 4 && o.x < cam.x + V.W + 4 && o.y + o.h > cam.y && o.y < cam.y + V.H);
  function img(ctx, o, cam) {
    if (!visivel(o, cam)) return;
    const x = Math.round(o.x - cam.x), y = Math.round(o.y - cam.y);
    if (o.flip) { ctx.save(); ctx.translate(x + o.w, y); ctx.scale(-1, 1); ctx.drawImage(o.p.img, 0, 0, o.w, o.h); ctx.restore(); }
    else ctx.drawImage(o.p.img, x, y, o.w, o.h);
  }
  // sombra projetada: a silhueta da peça, preta e borrada, deslocada para longe da luz
  function sombra(ctx, o, cam, dx, dy, a, blur) {
    ctx.save(); ctx.globalAlpha = a; ctx.filter = 'brightness(0) blur(' + blur + 'px)';
    img(ctx, Object.assign({}, o, { x: o.x + dx, y: o.y + dy }), cam);
    ctx.restore();
  }
  // sombra de contato: onde a coisa encosta no chão
  function contato(ctx, cx, y, w, a) {
    const r = Math.max(10, w / 2), g = ctx.createRadialGradient(cx, y, 2, cx, y, r);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(cx, y); ctx.scale(1, 0.22); ctx.translate(-cx, -y); ctx.fillStyle = g; ctx.fillRect(cx - r, y - r, r * 2, r * 2); ctx.restore();
  }

  // Cópia do recorte da câmera de um canvas do tamanho da sala
  function copia_(ctx, cv, cam) {
    const sx = Math.round(cam.x), sy = Math.round(cam.y);
    const x0 = Math.max(0, sx), y0 = Math.max(0, sy);
    const w = Math.min(cv.width, sx + V.W) - x0, h = Math.min(cv.height, sy + V.H) - y0;
    if (w > 0 && h > 0) ctx.drawImage(cv, x0, y0, w, h, x0 - sx, y0 - sy, w, h);
  }

  // atrás de tudo que é sólido: parede, colunas, portas e janelas de enfeite, com as sombras
  // O cenário estático (parede, peças do fundo, massa, chão, teto, restos) é cozido UMA vez, em pedaços
  // de 1024 px de largura; a cada quadro só os pedaços visíveis são copiados. Um canvas do tamanho da
  // sala inteira estourava a memória de textura nas salas grandes e o quadro ia de 0,6 para 10 ms.
  const PEDACO = 1024;
  C.fundo = function () {};
  // Salas muito compridas (andares de caça de ~480 colunas): cada pedaço é cozido só com o que encosta nele
  // (antes cada pedaço redesenhava a sala inteira: custo quadrático) e só quando entra perto da tela; no máximo
  // PEDACOS_VIVOS ficam na memória, os mais antigos são soltos e recozidos se Zero voltar.
  const PEDACOS_VIVOS = 8;
  function cozePedaco(s, room, p) {
    const H = room.h * T, x0 = p.x0, w = p.w, M = 260;
    const perto = (o) => o && (o.x + (o.w || 0) > x0 - M) && (o.x < x0 + w + M);
    const s2 = Object.assign({}, s, { paineis: s.paineis.filter(perto), fundo: s.fundo.filter(perto), teto: (s.teto || []).filter(perto), plats: (s.plats || []).filter(perto), restos: (s.restos || []).filter(perto) });
    const de = Math.max(0, Math.floor(x0 / T) - 2), ate = Math.min(room.w - 1, Math.ceil((x0 + w) / T) + 2);
    p.cv = mkCv(w, H, (g) => { g.translate(-x0, 0); fundoTudo(g, s2, room); desenha(g, room, { x: 0, y: 0, tudo: true, de, ate }, s2, true); });
    return p.cv;
  }
  function coze(s, room) {
    const W = room.w * T, L = [];
    for (let x0 = 0; x0 < W; x0 += PEDACO) L.push({ x0, w: Math.min(PEDACO, W - x0), cv: null, uso: 0 });
    return L;
  }

  function fundoTudo(ctx, s, room) {
    const cam = { x: 0, y: 0, tudo: true };
    const W = room.w * T;
    for (const o of s.paineis) img(ctx, o, cam);
    if (s.paineis.length) {
      const y0 = s.lid * T - 30, y1 = s.base * T + 10;
      // véu de poeira por cima da parede: une os painéis e empurra a parede para trás
      ctx.fillStyle = 'rgba(' + (s.nevoa || '40,34,30') + ',0.16)'; ctx.fillRect(0, y0, W, y1 - y0);
      // manchas grandes de umidade e fuligem quebram a repetição
      const r = V.rng(hash(room.id) + 7);
      for (let i = 0; i < Math.ceil(room.w / 5); i++) {
        const x = r() * W, y = y0 + r() * (y1 - y0), rad = 80 + r() * 160, g = ctx.createRadialGradient(x, y, 4, x, y, rad);
        g.addColorStop(0, 'rgba(0,0,0,' + (0.18 + r() * 0.22) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      // profundidade: escuro perto do teto e no rodapé
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, 'rgba(0,0,0,0.72)'); g.addColorStop(0.22, 'rgba(0,0,0,0.1)'); g.addColorStop(0.72, 'rgba(0,0,0,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
    }
    // sombras do que pende do teto e das plataformas, caindo na parede
    if (s.paineis.length) {
      for (const o of s.teto) sombra(ctx, o, cam, 10, 14, 0.42, 6);
      for (const o of s.plats) { ctx.save(); ctx.filter = 'blur(8px)'; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(o.x + 6, o.y + o.h + 4, o.w, 22); ctx.restore(); }
    }
    // colunas, portas, janelas e escadas: sombra na parede (interno) e a peça
    // ao ar livre as peças tomam a luz do lugar: um pouco mais escuras e quentes que o fundo pintado
    const tomExt = s.room.theme === 'verde' ? 'saturate(0.8) brightness(0.72) hue-rotate(-8deg)' : 'sepia(0.32) saturate(0.9) brightness(0.74)';
    for (const o of s.fundo) {
      if (s.interno && !o.janela) sombra(ctx, o, cam, 14, 6, 0.55, 8);
      if (!s.interno) { ctx.save(); ctx.filter = tomExt; img(ctx, o, cam); ctx.restore(); }
      else img(ctx, o, cam);
      if (o.janela && s.interno) feixe(ctx, o, s);
    }
  }
  // feixe de luz poeirenta saindo da janela e descendo em diagonal
  function feixe(ctx, o, s) {
    const x = o.x + o.w / 2, y = o.y + o.h * 0.55, chao = s.base * T;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, y, 0, chao);
    g.addColorStop(0, 'rgba(' + (s.luz || '150,130,100') + ',0.13)'); g.addColorStop(1, 'rgba(' + (s.luz || '150,130,100') + ',0)');
    ctx.fillStyle = g; ctx.filter = 'blur(6px)';
    ctx.beginPath(); ctx.moveTo(x - o.w * 0.32, y); ctx.lineTo(x + o.w * 0.32, y); ctx.lineTo(x + o.w * 1.6 + 70, chao); ctx.lineTo(x + o.w * 0.2 + 20, chao); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // os tiles: massa, faixa de chão, pontas, teto, plataformas e restos (cozidos num canvas da sala)
  C.tiles = function (ctx, room, cam) {
    // conjunto pedido na entrada da sala chegou: monta agora (até lá, o desenho simples dos tiles)
    if (C.pendente && C.pendente.room === room && C.tem(C.querido(room))) { const G = C.pendente.G; C.pendente = null; if (G.room === room) C.preparar(G); }
    const s = C.sala; if (!s || s.room !== room) return false;
    if (!s.pedacos) {
      const prontas = [s.S.chao, s.S.massa].every((d) => ok(d)) && s.paineis.every((o) => ok(o.p)) && s.fundo.every((o) => ok(o.p)) && C.completo(s.k);
      if (!prontas) { desenha(ctx, room, cam, s, false); return true; }
      s.pedacos = coze(s, room);
    }
    const sx = Math.round(cam.x), sy = Math.round(cam.y);
    s.relogio = (s.relogio || 0) + 1;
    for (const p of s.pedacos) {
      if (p.x0 + p.w < sx - PEDACO || p.x0 > sx + V.W + PEDACO) continue;       // o vizinho de cada lado já fica pronto
      if (!p.cv) { cozePedaco(s, room, p); const vivos = s.pedacos.filter((q) => q.cv); if (vivos.length > PEDACOS_VIVOS) { vivos.sort((a, b) => a.uso - b.uso); for (const q of vivos.slice(0, vivos.length - PEDACOS_VIVOS)) if (q !== p) { q.cv.width = 0; q.cv = null; } } }
      p.uso = s.relogio;
      const x0 = Math.max(p.x0, sx), x1 = Math.min(p.x0 + p.cv.width, sx + V.W);
      if (x1 <= x0) continue;
      const y0 = Math.max(0, sy), y1 = Math.min(p.cv.height, sy + V.H);
      if (y1 > y0) ctx.drawImage(p.cv, x0 - p.x0, y0, x1 - x0, y1 - y0, x0 - sx, y0 - sy, x1 - x0, y1 - y0);
    }
    return true;
  };

  // Montes do deserto (pedido do autor, 14/11: os blocos de pedra empilhados onde Zero sobe pareciam artificiais).
  // Ao ar livre no deserto, o terreno elevado que desce inteiro até o chão vira duna: um perfil suave com a areia da
  // faixa do chão, sem alvenaria nem escada pintada. A colisão continua a mesma (os cantos só são arredondados no
  // desenho, poucos pixels).
  const DUNA_K = /^(deserto|dunas|areia|desfiladeiro|campo)$/;
  const ehDuna = (s) => !s.interno && DUNA_K.test(s.k || '');
  function topoMonte(room, s, tx) {
    if (tx < 0 || tx >= room.w) return s.base;
    let y = s.base; while (y - 1 >= 0 && room.grid[y - 1][tx] === 1) y--;
    return y;
  }
  // coluna que sobe até o alto da sala é paredão (borda do mapa), não duna: antes virava uma torre listrada de areia
  const monte = (room, s, tx, ty) => ty < s.base && topoMonte(room, s, tx) <= ty && topoMonte(room, s, tx) > 1;
  function dunas(ctx, room, cam, s, x0, x1) {
    const band = s.S.chao, duna = s.S.duna, base = s.base * T;
    const y = (x) => { const r = V.World.rampaY(room, x); if (r != null) return r; return topoMonte(room, s, Math.floor(x / T)) * T; };
    const ehM = (tx) => { const t = topoMonte(room, s, tx); return t < s.base && t > 1; };
    // textura: a areia própria do conjunto (opaca, periódica); senão o miolo da faixa do chão.
    // O padrão fica preso ao MUNDO (setTransform): antes ficava preso à tela e, como a faixa tem o pé
    // transparente, o monte aparecia como uma caixa translúcida listrada (Campo, col. 74–78)
    let pat = null;
    let m = padroes.get(ctx); if (!m) padroes.set(ctx, (m = new Map()));
    if (ok(duna)) {
      const chave = duna.img.src + '|areia'; pat = m.get(chave);
      if (!pat) { pat = ctx.createPattern(duna.img, 'repeat'); m.set(chave, pat); }
      if (pat && pat.setTransform) pat.setTransform(new DOMMatrix([duna.w / duna.img.naturalWidth, 0, 0, duna.h / duna.img.naturalHeight, -cam.x, -cam.y]));
    } else if (ok(band)) {
      const chave = band.img.src + '|duna'; pat = m.get(chave);
      if (!pat) {
        const h = Math.max(24, Math.min(60, Math.round((band.h - band.topo) * 0.5))), c = mkCv(band.w, h, (g) => g.drawImage(band.img, 0, band.topo + 4, band.w, h, 0, 0, band.w, h));
        pat = ctx.createPattern(c, 'repeat'); m.set(chave, pat);
      }
      if (pat && pat.setTransform) pat.setTransform(new DOMMatrix([1, 0, 0, 1, -cam.x, -cam.y]));
    }
    for (let a = Math.max(0, x0 - 2); a <= Math.min(room.w - 1, x1 + 2); a++) {
      if (!ehM(a) || (a > 0 && ehM(a - 1) && a > x0 - 2)) continue;
      let b = a; while (b + 1 < room.w && ehM(b + 1)) b++;
      // pontos a cada 6 px, suavizados (média de 5) e com pé que se espalha meia coluna para cada lado
      // 19/11 (relato do autor): o desenho segue EXATAMENTE o chão da física — a rampa da escadaria onde ela existe
      // (src/world.js) e o topo dos blocos no resto —, só com as quinas arredondadas uns poucos pixels. Antes o perfil
      // era alisado três vezes e o pé se espalhava além da colisão: Zero e o soldado caído pareciam flutuar no monte.
      const chao = (x) => { const r = V.World.rampaY(room, x); if (r != null) return r; const tx = Math.floor(x / T); return ehM(tx) ? topoMonte(room, s, tx) * T : base; };
      let xa = a * T, xb = (b + 1) * T;
      while (xa - 6 > 0 && V.World.rampaY(room, xa - 6) != null && V.World.rampaY(room, xa - 6) < base - 0.5) xa -= 6;
      while (V.World.rampaY(room, xb + 6) != null && V.World.rampaY(room, xb + 6) < base - 0.5) xb += 6;
      xa -= 6; xb += 6;
      // 11/12: contorno de duna. Envelope de parábolas sobre o chão da física: nunca fica ABAIXO dele (Zero não flutua),
      // fica no máximo ~7 px acima (o pé afunda na areia); as quinas viram cristas arredondadas e o alto ganha montinhos
      // de areia soprada, em vez do trapézio de régua.
      xa -= 18; xb += 18;
      const P = []; for (let x = xa; x <= xb; x += 3) P.push([x, Math.min(base, chao(x))]);
      const cc = 1 / 60, rx = 14;
      const Q = P.map((p, i) => {
        if (i === 0 || i === P.length - 1) return [p[0], base];
        let y = p[1]; for (let j = Math.max(0, i - rx); j <= Math.min(P.length - 1, i + rx); j++) { const dx = P[j][0] - p[0]; y = Math.min(y, P[j][1] + cc * dx * dx); }
        if (base - y > 10) y -= 1.6 + 1.4 * Math.sin(p[0] * 0.071 + a) + 1.1 * Math.sin(p[0] * 0.23 + a * 3);
        return [p[0], Math.min(base, y)];
      });
      const topoMin = Math.min.apply(null, Q.map((q) => q[1]));
      ctx.save(); ctx.beginPath(); ctx.moveTo(Q[0][0] - cam.x, base + 10 - cam.y);
      for (const q of Q) ctx.lineTo(q[0] - cam.x, q[1] - cam.y);
      ctx.lineTo(Q[Q.length - 1][0] - cam.x, base + 10 - cam.y); ctx.closePath();
      ctx.fillStyle = pat || '#b98a52'; ctx.fill();
      // luz do poente de um lado, sombra do outro, e o pé escurecendo até o chão
      const gx = ctx.createLinearGradient(xa - cam.x, 0, xb - cam.x, 0);
      gx.addColorStop(0, 'rgba(255,214,150,0.16)'); gx.addColorStop(0.5, 'rgba(255,214,150,0)'); gx.addColorStop(0.5, 'rgba(70,32,12,0.05)'); gx.addColorStop(1, 'rgba(60,26,10,0.30)');
      ctx.fillStyle = gx; ctx.fill();
      const g = ctx.createLinearGradient(0, topoMin - cam.y, 0, base + 10 - cam.y);
      g.addColorStop(0, 'rgba(255,225,170,0.14)'); g.addColorStop(0.6, 'rgba(60,30,10,0.04)'); g.addColorStop(1, 'rgba(40,18,6,0.24)');
      ctx.fillStyle = g; ctx.fill();
      // repaginada 11/12 (o autor: "essa montanha de areia é muito mal feita"): mesma silhueta, mais vida dentro.
      // Tudo preso ao contorno (clip): faces por inclinação, ondas de vento e restos meio enterrados.
      ctx.save(); ctx.clip();
      // a areia do monte puxa para o ocre-avermelhado do deserto pintado (antes: bege pálido, recortado do fundo)
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(232,150,104)'; ctx.fillRect(xa - cam.x, topoMin - 4 - cam.y, xb - xa, base + 14 - topoMin);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < Q.length - 1; i++) {        // face voltada para a direita pega o poente; a da esquerda fica na sombra
        const d = (Q[i + 1][1] - Q[i][1]) / 3; if (Math.abs(d) < 0.15) continue;
        const a = Math.min(0.5, Math.abs(d) * 0.35);
        ctx.fillStyle = d > 0 ? 'rgba(255,190,110,' + a * 0.7 + ')' : 'rgba(40,14,4,' + a + ')';
        ctx.fillRect(Q[i][0] - cam.x, Math.min(Q[i][1], Q[i + 1][1]) - cam.y, 3.5, base + 10 - Math.min(Q[i][1], Q[i + 1][1]));
      }
      const rr = V.rng(a * 131 + 7);
      // ondas de vento: marcas curtas e curvas espalhadas, seguindo a inclinação do lugar (linhas contínuas viravam listras)
      ctx.lineCap = 'round';
      for (let i = 0, n = Math.round((xb - xa) * (base - topoMin) / 260); i < n; i++) {
        const mx = xa + 10 + rr() * (xb - xa - 20), top = Math.min(base, chao(mx)), prof = base - top; if (prof < 10) continue;
        const my = top + 6 + rr() * (prof - 4), L = 10 + rr() * 18, inc = (chao(mx + 6) - chao(mx - 6)) / 12 * 0.6, cv = 2 + rr() * 2;
        ctx.beginPath(); ctx.moveTo(mx - L / 2 - cam.x, my - inc * L / 2 - cam.y); ctx.quadraticCurveTo(mx - cam.x, my - cv - cam.y, mx + L / 2 - cam.x, my + inc * L / 2 - cam.y);
        ctx.strokeStyle = 'rgba(60,22,8,0.38)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.translate(0, -1.6); ctx.strokeStyle = 'rgba(255,214,150,0.32)'; ctx.lineWidth = 1; ctx.stroke(); ctx.translate(0, 1.6);
      }
      for (let i = 0; i < (xb - xa) * 0.6; i++) {      // grão: pontinhos claros e escuros
        const gx = xa + rr() * (xb - xa), gy = Math.min(base, chao(gx)) + 3 + rr() * (base - Math.min(base, chao(gx)) + 6);
        ctx.fillStyle = rr() < 0.5 ? 'rgba(255,220,170,0.35)' : 'rgba(50,18,6,0.35)'; ctx.fillRect(Math.round(gx - cam.x), Math.round(gy - cam.y), 1, 1);
      }
      const pe = ctx.createLinearGradient(0, base - 26 - cam.y, 0, base + 10 - cam.y);   // pé escuro: o monte pesa no chão
      pe.addColorStop(0, 'rgba(30,10,2,0)'); pe.addColorStop(1, 'rgba(30,10,2,0.55)');
      ctx.fillStyle = pe; ctx.fillRect(xa - cam.x, base - 26 - cam.y, xb - xa, 36);
      ctx.restore();
      const PD = ((COMUM().kit_pedras) || []).filter(ok), DC = ((s.S.props && s.S.props.deco) || []).filter((q) => ok(q) && q.h < 80);
      const nRest = Math.max(1, Math.round((xb - xa) / 170));
      for (let i = 0; i < nRest; i++) {                // pedras e ossadas pousadas na areia, o pé afundado alguns pixels
        const L = (DC.length && rr() < 0.5) ? DC : PD; if (!L.length) break;
        const q = L[Math.floor(rr() * L.length)], qx = xa + 40 + rr() * (xb - xa - 80), qy = Math.min(chao(qx - 12), chao(qx + 12));
        const h = Math.min(q.h, 22 + rr() * 16), w = q.w * h / q.h;
        contato(ctx, qx - cam.x, qy - 1 - cam.y, w * 1.1, 0.45);
        ctx.save(); ctx.filter = 'sepia(0.5) brightness(0.8)';
        ctx.drawImage(q.img, Math.round(qx - w / 2 - cam.x), Math.round(qy + 5 - h - cam.y), w, h); ctx.restore();
      }
      // crista: sombra fina por baixo e o fio claro da areia soprada
      ctx.beginPath(); for (let i = 1; i < Q.length - 1; i++) { const q = Q[i]; if (i === 1) ctx.moveTo(q[0] - cam.x, q[1] - cam.y); else ctx.lineTo(q[0] - cam.x, q[1] - cam.y); }
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(90,46,18,0.28)'; ctx.lineWidth = 6; ctx.translate(0, 4); ctx.stroke(); ctx.translate(0, -4);
      ctx.strokeStyle = 'rgba(255,228,176,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      a = b;
    }
  }

  function desenha(ctx, room, cam, s, tudo) {
    const S = s.S, band = S.chao, massa = S.massa.img, bw = band.w, bh = band.h, top = band.topo;
    const DU = ehDuna(s);
    const x0 = tudo ? (cam.de != null ? cam.de : 0) : Math.max(0, Math.floor(cam.x / T) - 1), x1 = tudo ? (cam.ate != null ? cam.ate : room.w - 1) : Math.min(room.w - 1, Math.floor((cam.x + V.W) / T) + 1);
    const y0 = tudo ? 0 : Math.max(0, Math.floor(cam.y / T)), y1 = tudo ? room.h - 1 : Math.min(room.h - 1, Math.floor((cam.y + V.H) / T) + 1);
    V.World.rampas(room);
    const sem = room._semColisao || new Set();
    // bordaInvisivel: a coluna de borda que sobe até o teto só segura o jogador; não se desenha (o Campo: era uma
    // fita de rocha cortada no alto da tela)
    const borda = (tx, ty) => room.bordaInvisivel && (tx === 0 || tx === room.w - 1) && ty < s.base && room.grid[0][tx] === 1;
    const at = (tx, ty) => (tx < 0 || tx >= room.w ? (room.bordaInvisivel ? 0 : 1) : ty < 0 || ty >= room.h ? 0 : sem.has(tx * 1000 + ty) || borda(tx, ty) ? 0 : room.grid[ty][tx]);
    const esconde = !s.interno ? s.lid : 0;          // tampa de sala aberta: não se desenha
    // 1. massa (presa ao mundo)
    for (let ty = Math.max(y0, esconde); ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = at(tx, ty); if (t !== 1 || (DU && monte(room, s, tx, ty))) continue;
      const px = Math.round(tx * T - cam.x), py = Math.round(ty * T - cam.y);
      ctx.drawImage(massa, (tx * T) % 384, (ty * T) % 384, T, T, px, py, T, T);
    }
    // 2. o teto da sala interna escurece de cima para baixo, num degradê só (sem degraus por bloco)
    if (s.interno && s.lid > 0) {
      const yl = s.lid * T - cam.y, g = ctx.createLinearGradient(0, -cam.y, 0, yl);
      g.addColorStop(0, 'rgba(3,2,2,0.9)'); g.addColorStop(1, 'rgba(3,2,2,0.38)');
      ctx.fillStyle = g; ctx.fillRect(-cam.x, -cam.y, room.w * T, s.lid * T);
    }
    // 3. profundidade do chão e quinas
    for (let ty = Math.max(y0, esconde); ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (at(tx, ty) !== 1 || (DU && monte(room, s, tx, ty))) continue;
      const px = Math.round(tx * T - cam.x), py = Math.round(ty * T - cam.y);
      const sup = at(tx, ty - 1) !== 1;
      if (sup && ty >= s.lid) ctx.drawImage(SOMBRA.prof, px, py + 30);
      if (ty >= s.lid && at(tx, ty - 1) === 1) {
        // bloco sem chão em cima nem tampa: miolo, escurecido
        if (ty < s.lid + 1 && s.interno) continue;
      }
      if (s.interno && at(tx, ty + 1) === 0 && ty < s.base && ty >= s.lid - 1) ctx.drawImage(SOMBRA.teto, px, py + T);
    }
    // borda do teto irregular: lábio de pedra recortado (some a linha reta entre teto e parede)
    if (s.interno && s.lid > 0) {
      const yl = s.lid * T - cam.y, r = V.rng(hash(room.id) + 19), W = room.w * T;
      ctx.save(); ctx.beginPath(); ctx.moveTo(-cam.x, yl - 4);
      for (let x = 0; x <= W; x += 14 + r() * 22) ctx.lineTo(x - cam.x, yl + 6 + r() * 26 + (r() < 0.12 ? 30 * r() : 0));
      ctx.lineTo(W - cam.x, yl - 4); ctx.closePath();
      let m = padroes.get(ctx); if (!m) padroes.set(ctx, (m = new Map()));
      let pat = m.get(massa); if (!pat) { pat = ctx.createPattern(massa, 'repeat'); m.set(massa, pat); }
      ctx.translate(-cam.x, -cam.y); ctx.fillStyle = pat; ctx.translate(cam.x, cam.y);
      ctx.fill(); ctx.fillStyle = 'rgba(3,2,2,0.5)'; ctx.fill();
      ctx.restore();
    }
    // borda do teto: sombra contínua caindo no vão
    if (s.interno && s.lid > 0) {
      const yl = s.lid * T + 18 - cam.y, g = ctx.createLinearGradient(0, yl, 0, yl + 80);
      g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(-cam.x, yl, room.w * T, 70);
    }
    // 4. faixa do chão: corre contínua; ponta natural só onde há abismo de verdade (não em degrau)
    const ini = S.chao_ini, fim = S.chao_fim;
    // as camadas de terra continuam por baixo de degraus e blocos: o chão ao lado não termina num corte reto
    const superficie = (tx, ty) => at(tx, ty) === 1 && at(tx, ty - 1) !== 1;
    // fatia de um bloco da faixa; se passar do fim da imagem, completa com o começo (faixas com largura que
    // não é múltipla de 48 deixavam uma coluna sem chão a cada volta)
    const fatia = (sy, sh, px, py) => {
      const sx = ((tx0 * T + s.off) % bw + bw) % bw, a = Math.min(T, bw - sx);
      ctx.drawImage(band.img, sx, sy, a, sh, px, py, a, sh);
      if (a < T) ctx.drawImage(band.img, 0, sy, T - a, sh, px + a, py, T - a, sh);
    };
    let tx0 = 0;
    for (let ty = Math.max(y0, esconde, 1); ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (at(tx, ty) !== 1 || at(tx, ty - 1) !== 1 || (DU && monte(room, s, tx, ty))) continue;
      let perto = ty === s.base; for (let d = 1; d <= 3 && !perto; d++) perto = superficie(tx - d, ty) || superficie(tx + d, ty);
      if (!perto) continue;
      const px = Math.round(tx * T - cam.x), py = Math.round(ty * T - cam.y);
      tx0 = tx; fatia(top, bh - top, px, py);
    }
    for (let ty = Math.max(y0, esconde); ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (at(tx, ty) !== 1 || at(tx, ty - 1) === 1 || (DU && monte(room, s, tx, ty))) continue;
      const px = Math.round(tx * T - cam.x), py = Math.round(ty * T - cam.y) - top;
      tx0 = tx; fatia(0, bh, px, py);
    }
    // bordas expostas (degrau, beira de abismo): roídas num perfil irregular, como rocha quebrada,
    // e com sombra para dentro. Uma borda só, do mesmo material da faixa, sem peça colada.
    for (let tx = x0; tx <= x1; tx++) for (let ty = Math.max(y0, esconde, 1); ty <= y1; ty++) {
      if (at(tx, ty) !== 1 || (DU && ty <= s.base && (monte(room, s, tx, ty) || topoMonte(room, s, tx + 1) < s.base || topoMonte(room, s, tx - 1) < s.base))) continue;
      for (const dx of [-1, 1]) {
        if (at(tx + dx, ty) === 1 || at(tx + dx, ty) === 2) continue;
        const sup = at(tx, ty - 1) !== 1;
        const ex = Math.round(tx * T - cam.x) + (dx > 0 ? T : 0), y0p = Math.round(ty * T - cam.y) - (sup ? top : 0), h = T + (sup ? top : 0);
        roi(ctx, ex, y0p, h, dx, tx * 131 + ty * 17, sup ? top : 0);
      }
    }
    // 4b. escadarias: a escada pintada do autor sobre cada lance andável
    if (DU) dunas(ctx, room, cam, s, x0, x1);
    const ESC = DU ? [] : ((COMUM().escadas) || []).filter(ok);
    if (ESC.length) {
      const tipo = /^(caverna|estrada|esgoto)$/.test(s.k) ? 'musgo' : /^(masmorra|cidade|abrigo|fortaleza|lab|subsolo|ruinas)$/.test(s.k) ? 'tijolo' : 'pedra';
      const L = ESC.filter((q) => q.tipo === tipo).length ? ESC.filter((q) => q.tipo === tipo) : ESC;
      for (const r of room._rampas || []) {
        const q = L[(Math.round(r.x0 / T) * 7) % L.length], sobe = r.dir < 0 ? 1 : -1;
        const topY = Math.min(r.y0, r.y1), baseY = Math.max(r.y0, r.y1);
        const x = r.x0 - 6, w = r.x1 - r.x0 + 12, y = topY - 8, h = baseY - topY + 16;
        contato(ctx, x + w / 2 - cam.x, baseY - 2 - cam.y, w * 1.05, 0.55);
        ctx.save(); if (!s.interno) ctx.filter = s.room.theme === 'verde' ? 'brightness(0.8)' : tipo === 'pedra' ? 'sepia(0.9) saturate(1.5) brightness(1.32) hue-rotate(-10deg)' : 'sepia(0.35) brightness(0.8)';
        if (q.sobe !== sobe) { ctx.translate(Math.round(x + w - cam.x), Math.round(y - cam.y)); ctx.scale(-1, 1); ctx.drawImage(q.img, 0, 0, w, h); }
        else ctx.drawImage(q.img, Math.round(x - cam.x), Math.round(y - cam.y), w, h);
        ctx.restore();
      }
    }
    // 5. sombras de contato no chão: colunas, portas, escadas, restos, abrigos
    for (const o of s.fundo) if (!o.janela) contato(ctx, o.x + o.w / 2 - cam.x, o.y + o.h - 8 - cam.y, o.w * 1.15, 0.6);
    for (const o of s.restos) contato(ctx, o.x + o.w / 2 - cam.x, o.y + o.h - 5 - cam.y, o.w * 1.3, 0.5);
    for (const o of s.estruturas || []) if (o.tipo === 'abrigo') contato(ctx, o.x + o.w / 2 - cam.x, o.y + o.h - 8 - cam.y, o.w * 1.1, 0.55);
    // 6. o que pende do teto
    for (const o of s.teto) img(ctx, o, cam);
    // 7. suportes e plataformas (sombra embaixo quando não há parede para receber)
    const correntes = ((COMUM().kit_correntes) || []).filter(ok), tabuas = (S.plat || []).filter((q) => ok(q) && q.w / q.h > 4);
    for (const u of s.suportes) {
      if (u.tipo === 'corrente' && correntes.length) {
        const q = correntes[Math.abs(Math.round(u.x)) % correntes.length], w = Math.max(8, Math.round(q.w * 0.8));
        ctx.save(); ctx.beginPath(); ctx.rect(u.x - w / 2 - cam.x, u.y0 - cam.y, w, u.y1 - u.y0); ctx.clip();
        for (let y = u.y0; y < u.y1; y += q.h - 4) ctx.drawImage(q.img, Math.round(u.x - w / 2 - cam.x), Math.round(y - cam.y), w, q.h);
        ctx.restore();
      } else if (u.tipo === 'escora' && tabuas.length) {
        const q = tabuas[Math.abs(Math.round(u.x)) % tabuas.length], h = u.y1 - u.y0;
        ctx.save(); ctx.translate(Math.round(u.x - cam.x), Math.round(u.y0 - cam.y)); ctx.rotate(Math.PI / 2);
        ctx.drawImage(q.img, 0, -9, h, 18); ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(Math.round(u.x - 9 - cam.x), Math.round(u.y0 - cam.y), 18, 10);
        contato(ctx, u.x - cam.x, u.y1 - 6 - cam.y, 34, 0.55);
      }
    }
    for (const o of s.plats) {
      if (!s.paineis.length) { ctx.save(); ctx.filter = 'blur(6px)'; ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(o.x + 4 - cam.x, o.y + o.h - cam.y, o.w - 8, 12); ctx.restore(); }
      img(ctx, o, cam);
    }
    // 8a. esconderijos (tile 3, sem colisão): monte de entulho com as pedras do autor, nunca um cubo
    const PD = ((COMUM().kit_pedras) || []).filter(ok);
    if (PD.length) for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      if (room.grid[ty][tx] !== 3 || (tx > 0 && room.grid[ty][tx - 1] === 3)) continue;
      let n = 0; while (tx + n < room.w && room.grid[ty][tx + n] === 3) n++;
      let top = ty; while (top > 0 && room.grid[top - 1][tx] === 3) top--;
      const chao = (ty + 1) * T, alt = (ty + 1 - top) * T + 14, larg = n * T + 30, r = V.rng(tx * 97 + ty);
      contato(ctx, tx * T + n * T / 2 - cam.x, chao - 4 - cam.y, larg * 1.1, 0.6);
      // três camadas de pedras: as de trás maiores e mais escuras
      for (const [k, esc, dy] of [[1.0, 0.55, 0], [0.8, 0.8, 8], [0.62, 1.0, 14]]) {
        let x = tx * T - 14;
        while (x < tx * T + n * T + 4) {
          const q = PD[Math.floor(r() * PD.length)], h = alt * k * (0.85 + r() * 0.3), w = q.w * h / q.h;
          ctx.save(); ctx.filter = 'brightness(' + esc + ')' + (s.interno ? '' : ' sepia(0.4)');
          if (r() < 0.5) { ctx.translate(Math.round(x + w - cam.x), Math.round(chao + 8 + dy - h - cam.y)); ctx.scale(-1, 1); ctx.drawImage(q.img, 0, 0, w, h); }
          else ctx.drawImage(q.img, Math.round(x - cam.x), Math.round(chao + 8 + dy - h - cam.y), w, h);
          ctx.restore();
          x += w * (0.55 + r() * 0.2);
        }
      }
    }
    // 8. restos no chão (ao ar livre, com a luz quente do lugar)
    if (!s.interno) { ctx.save(); ctx.filter = s.room.theme === 'verde' ? 'brightness(0.8) saturate(0.85)' : 'sepia(0.45) saturate(1.1) brightness(0.8)'; }
    for (const o of s.restos) img(ctx, o, cam);
    if (!s.interno) ctx.restore();
    // 9. construções em volta de portas, grades e abrigos
    for (const o of s.estruturas || []) estrutura(ctx, o, S, cam);
    // 10. ponte levadiça erguida e o coto do outro lado
    if (room.levadica) levadica(ctx, room.levadica, s, cam);
  }

  // ---------- primeiro plano pintado ----------
  // Peças do próprio conjunto, quase pretas e fora de foco, passando entre a câmera e Zero.
  // Dão a sensação de espiar o lugar de dentro de um canto escuro.
  const silhuetas = new Map();
  function silhueta(q, w, h) {
    const k = q.file + '|' + w + 'x' + h; let c = silhuetas.get(k); if (c) return c;
    const pad = 16;
    c = mkCv(w + pad * 2, h + pad * 2, (g) => {
      // o desenho do pilar continua legível (capitel, fuste, rachaduras), só sem luz e pouco fora de foco
      g.filter = 'blur(2.2px) brightness(0.2) saturate(0.5) contrast(1.15)'; g.drawImage(q.img, pad, pad, w, h);
      g.filter = 'none'; g.globalCompositeOperation = 'source-atop';      // luz de borda fria do lugar
      const lg = g.createLinearGradient(pad, 0, pad + w, 0); lg.addColorStop(0, 'rgba(120,130,150,0.10)'); lg.addColorStop(0.18, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.fillRect(0, 0, w + pad * 2, h + pad * 2);
    });
    silhuetas.set(k, c); return c;
  }
  function montaFrente(s) {
    const r = V.rng(hash(s.room.id) + 41), L = [], P = s.S.props || {}, W = s.room.w * T;
    const col = (P.colunas || []).filter((q) => ok(q) && q.h > q.w * 2.5);
    const deco = (P.deco || []).filter((q) => ok(q) && q.w > 50);
    const teto = (s.S.teto || []).filter(ok);
    const n = Math.max(2, Math.round(s.room.w / (s.interno ? 22 : 34)));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.3 + r() * 0.4) / n * W * 1.4;
      // coluna com a proporção do desenho (esticada, virava barra); pedaço de teto ampliado virava
      // bloco: no lugar dele, entulho no pé da tela
      const tipo = s.interno ? (r() < 0.5 && col.length ? 'col' : 'deco') : (col.length ? 'col' : 'deco');
      if (tipo === 'col') { const q = col[Math.floor(r() * col.length)], h = V.H * (1.15 + r() * 0.2), w = Math.round(q.w * h / q.h); if (w > 170 || w < 40) continue; L.push({ q, x, w, h, y: V.H + 24 - h, p: 1.45 + r() * 0.3 }); }
      else if (tipo === 'teto') { const q = teto[Math.floor(r() * teto.length)], k = 1.6 + r() * 0.8, w = q.w * k, h = q.h * k; L.push({ q, x, w, h, y: -30, p: 1.35 + r() * 0.3 }); }
      else if (deco.length) { const q = deco[Math.floor(r() * deco.length)], k = 2.6 + r() * 1.6, w = q.w * k, h = q.h * k; L.push({ q, x, w, h, y: V.H + 30 - h * 0.75, p: 1.5 + r() * 0.4 }); }
    }
    return L;
  }
  C.frente = function (ctx, cam, G) {
    if (G && G.room && G.room.semFrente) return true;      // salas com cena montada (líderes à mesa): sem vulto na frente
    const s = C.sala; if (!s || s.room !== G.room) return false;
    if (!s.interno || s.room.w * T < V.W * 1.6) return true;     // ao ar livre e em sala pequena: nada entre a câmera e Zero
    if (!s.frente) s.frente = montaFrente(s);
    // vulto de primeiro plano quase opaco: lê como um pilar fora de foco perto da câmera (translúcido,
    // parecia uma faixa escura com defeito atravessando a tela)
    ctx.save(); ctx.globalAlpha = 0.94;
    for (const f of s.frente) {
      const x = f.x - cam.x * f.p;
      if (x + f.w < -60 || x > V.W + 60) continue;
      ctx.drawImage(silhueta(f.q, Math.round(f.w), Math.round(f.h)), Math.round(x - 16), Math.round(f.y - 16));
    }
    ctx.restore();
    return true;
  };

  // borda roída: apaga um perfil irregular na beira do bloco (incluindo a borda pintada da superfície)
  // e escurece a face por dentro. 'acima' = quanto da altura pertence à faixa sobre a linha do chão.
  function roi(ctx, x, y, h, dx, seed, acima) {
    const r = V.rng(seed), fundo = 30;
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.moveTo(x + dx * 2, y);
    // no topo a quina é arredondada e mais funda; descendo, lascas menores
    for (let yy = 0; yy <= h; yy += 4 + r() * 7) {
      const k = yy < acima + 14 ? 1 - Math.min(1, Math.max(0, yy - acima + 6) / 22) : 0;
      const onda = Math.sin(yy * 0.09 + seed) * 5 + Math.sin(yy * 0.23 + seed * 1.7) * 3;
      const d = 7 + onda + r() * 6 + k * (12 + r() * 6);
      ctx.lineTo(x - dx * d, y + yy);
    }
    ctx.lineTo(x - dx * 2, y + h); ctx.lineTo(x + dx * 2, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
    // face em sombra, mais forte na beira
    ctx.save(); ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(x, 0, x - dx * fundo, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(Math.min(x, x - dx * fundo), y + acima + 4, fundo, h - acima - 4);
    ctx.restore();
  }

  function levadica(ctx, L, s, cam) {
    const P = ((COMUM().pontes) || []).filter(ok), tab = P.find((q) => q.tipo === 'tabuas') || P[0], coto = P.find((q) => q.tipo === 'quebrada') || tab;
    if (!tab) return;
    const yb = L.y * T, xb = L.de * T, comp = 4.6 * T, esp = 74;
    // a folha da ponte, de pé, presa pela dobradiça na beira do mirante
    ctx.save(); ctx.translate(Math.round(xb - cam.x + esp / 2), Math.round(yb - cam.y)); ctx.rotate(-Math.PI / 2 + 0.06);
    ctx.filter = 'sepia(0.3) brightness(0.72)'; ctx.drawImage(tab.img, -4, -esp / 2, comp, esp); ctx.restore();
    // poste e correntes que a seguram erguida
    const px = xb - 2.4 * T, topo = yb - comp - 30;
    const tb = (s.S.plat || []).filter((q) => ok(q) && q.w / q.h > 4)[0];
    if (tb) { ctx.save(); ctx.translate(Math.round(px - cam.x), Math.round(yb - cam.y)); ctx.rotate(-Math.PI / 2); ctx.filter = 'brightness(0.6)'; ctx.drawImage(tb.img, 0, -9, yb - topo + 10, 18); ctx.restore(); }
    ctx.strokeStyle = '#1e1a16'; ctx.lineWidth = 3;
    for (const dy of [0, 12]) { ctx.beginPath(); ctx.moveTo(px - cam.x, topo + 8 + dy - cam.y); ctx.quadraticCurveTo((px + xb) / 2 - cam.x, topo + 30 + dy - cam.y, xb + esp / 2 - cam.x, yb - comp + 14 + dy - cam.y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(120,100,80,0.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px - cam.x, topo + 8 - cam.y); ctx.quadraticCurveTo((px + xb) / 2 - cam.x, topo + 30 - cam.y, xb + esp / 2 - cam.x, yb - comp + 14 - cam.y); ctx.stroke(); ctx.setLineDash([]);
    contato(ctx, xb + esp / 2 - cam.x, yb - 2 - cam.y, 50, 0.5);
    // o coto do lado de lá: tábuas quebradas saindo da beira, uma pendurada
    const xr = L.ate * T, cw = 1.8 * T;
    ctx.save(); ctx.filter = 'sepia(0.3) brightness(0.72)';
    ctx.translate(Math.round(xr - cam.x), Math.round(yb - 6 - cam.y)); ctx.rotate(0.08); ctx.drawImage(coto.img, -cw, 0, cw, 26); ctx.restore();
    ctx.save(); ctx.filter = 'brightness(0.6)'; ctx.translate(Math.round(xr - cw * 0.8 - cam.x), Math.round(yb + 10 - cam.y)); ctx.rotate(1.35); ctx.drawImage(tab.img, 0, -7, 70, 14); ctx.restore();
  }

  // face de rocha: uma lasca irregular para fora do bloco, com a textura da massa, e sombra por dentro
  function face(ctx, massa, x, y, h, dx, seed, cam) {
    const r = V.rng(seed), out = 10;
    ctx.save(); ctx.beginPath(); ctx.moveTo(x, y);
    for (let yy = 0; yy <= h; yy += 6 + r() * 8) ctx.lineTo(x + dx * (2 + r() * out), y + yy);
    ctx.lineTo(x + dx * (2 + r() * 4), y + h); ctx.lineTo(x - dx * 4, y + h); ctx.lineTo(x - dx * 4, y); ctx.closePath();
    let m = padroes.get(ctx); if (!m) padroes.set(ctx, (m = new Map()));
    let pat = m.get(massa); if (!pat) { pat = ctx.createPattern(massa, 'repeat'); m.set(massa, pat); }
    ctx.translate(-cam.x, -cam.y); ctx.fillStyle = pat; ctx.translate(cam.x, cam.y); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
    ctx.restore();
    // a face recebe sombra: escurece para dentro do bloco
    const g = ctx.createLinearGradient(x, 0, x - dx * 26, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(Math.min(x, x - dx * 26), y, 26, h);
  }

  // Passagem de saída na borda da sala: um portal que pertence ao lugar.
  //  salas internas: porta no fim do corredor (fechada e trancada enquanto não se pode passar)
  //  cavernas e esgotos: boca de túnel escura entre pedras
  //  ao ar livre: arco de ruína marcando o caminho; barricada de tábuas enquanto não se pode passar
  // o piso de verdade debaixo da passagem: o primeiro tile sólido a partir do alto da saída.
  // (A área da saída desce abaixo do chão para pegar quem cai; usar a borda de baixo dela
  // afundava a porta e o arco dois tiles dentro do piso.)
  C.chaoPassagem = function (e, room) {
    const W = room.w * T, cx = Math.max(70, Math.min(W - 70, e.cx != null ? e.cx : e.x + e.w / 2));
    const tx = Math.floor(cx / T);
    for (let ty = Math.max(0, Math.floor(e.y / T)); ty < room.h; ty++) {
      if (V.World.tileAt(room, tx, ty) === 1) return ty * T;
    }
    return Math.floor((e.y + e.h) / T) * T;
  };
  C.passagemBorda = function (ctx, e, cam, G) {
    const s = C.sala; if (!s || s.room !== G.room) return;
    const W = s.room.w * T, aberta = !e.requires || G.S.flags[e.requires];
    const cx = Math.max(70, Math.min(W - 70, e.cx)), chao = C.chaoPassagem(e, s.room);
    const x = Math.round(cx - cam.x), y = Math.round(chao - cam.y), Cm = COMUM();
    const pd = ((Cm.kit_pedras) || []).filter(ok), tab = (s.S.plat || []).filter((q) => ok(q) && q.w / q.h > 4);
    const tunel = /^(caverna|esgoto)$/.test(s.k);
    const vao = (w, h, arco) => {
      const g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(1,1,1,0.95)'); g.addColorStop(1, 'rgba(6,5,4,0.92)');
      ctx.fillStyle = g; ctx.beginPath();
      if (arco) { ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + w / 2); ctx.arc(x, y - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); }
      else ctx.rect(x - w / 2, y - h, w, h);
      ctx.fill();
      // ar que sai da passagem: um sopro de névoa fria
      if (aberta) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const n = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, w * 0.8); n.addColorStop(0, 'rgba(120,120,130,' + (0.06 + Math.sin(e.t * 1.3) * 0.02) + ')'); n.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = n; ctx.fillRect(x - w, y - h, w * 2, h); ctx.restore(); }
    };
    if (s.interno && !tunel) {
      const h = 150, w = 84;
      if (s.paineis.length || true) { C.bloco(ctx, cx - w / 2 - 30, chao - h - 34, w + 60, h + 34, cam); }
      vao(w, h, false);
      const col = colunasRetas(s.S)[0] || colunasRetas(V.TILESETS.masmorra || {})[0];
      if (col) { coluna(ctx, col, cx - w / 2 - 10, chao - h - 30, chao + 6, cam); coluna(ctx, col, cx + w / 2 + 10, chao - h - 30, chao + 6, cam); }
      verga(ctx, s.S, cx, w + 50, chao - h - 22, cam);
      if (!aberta && ok(Cm.porta_tranca)) { const P = Cm.porta_tranca, ph = h, pw = Math.round(ph * P.w / P.h); ctx.drawImage(P.img, Math.round(x - pw / 2), y - ph, pw, ph); }
      return;
    }
    if (tunel) {
      const w = 120, h = 150;
      const g = ctx.createRadialGradient(x, y - h * 0.45, 10, x, y - h * 0.45, w * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0.97)'); g.addColorStop(0.7, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(x, y - h * 0.45); ctx.scale(1, 1.25); ctx.translate(-x, -(y - h * 0.45)); ctx.fillRect(x - w, y - h * 1.3, w * 2, h * 1.6); ctx.restore();
      if (pd.length) for (let i = 0; i < 5; i++) { const q = pd[i % pd.length], k = 0.6 + (i % 3) * 0.18, ww = q.w * k, hh = q.h * k, dx = (i < 3 ? -1 : 1) * (w * 0.42 + (i % 3) * 10); ctx.save(); ctx.filter = 'brightness(0.55)'; ctx.drawImage(q.img, Math.round(x + dx - ww / 2), Math.round(y - hh + 8 - (i % 3) * 28), ww, hh); ctx.restore(); }
      if (!aberta && tab.length) for (const r of [-0.25, 0.3]) { ctx.save(); ctx.translate(x, y - 60); ctx.rotate(r); ctx.drawImage(tab[0].img, -70, -10, 140, 20); ctx.restore(); }
      return;
    }
    // ao ar livre (Equipe 4, prompt 5): externo -> externo passa por um portal de alvenaria; externo -> interno
    // entra pela porta de um prédio da mesma natureza do interior (posto, abrigo, castelo, laboratório...)
    const pt = C.portalDe(e, s);
    if (pt && pt.id && V.art.desenhaConstrucao) {
      const d = V.CONSTRUCOES[pt.id], hh = d.hj;
      const vh = Math.round(hh * ((d.porta && d.porta.h) || 0.5)), vw = Math.round(d.w * hh / d.h * ((d.porta && d.porta.w) || 0.2));
      vao(vw * 0.9, vh * 0.95, true);           // o escuro do vão, por trás do portal vazado
      ctx.save(); if (!s.interno) ctx.filter = s.room.theme === 'verde' ? 'brightness(0.82) saturate(0.85)' : pt.tom || 'sepia(0.28) brightness(0.8)';
      const okp = V.art.desenhaConstrucao(ctx, pt.id, x, y + 6, hh);
      ctx.restore();
      if (okp) {
        contato(ctx, x, y - 2, Math.max(vw * 2, 160), 0.55);
        if (!aberta && tab.length) for (const [r, dy] of [[-0.3, vh * 0.3], [0.28, vh * 0.42], [-0.05, vh * 0.66]]) { ctx.save(); ctx.translate(x, y - dy); ctx.rotate(r); ctx.drawImage(tab[0].img, -vw * 0.62, -9, vw * 1.24, 18); ctx.restore(); }
        return;
      }
    }
    if (pt && pt.tunel) {       // boca de caverna ao ar livre
      const w = 120, h = 150;
      const g = ctx.createRadialGradient(x, y - h * 0.45, 10, x, y - h * 0.45, w * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0.97)'); g.addColorStop(0.7, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - w, y - h * 1.2, w * 2, h * 1.3);
      if (pd.length) for (let i = 0; i < 5; i++) { const q = pd[i % pd.length], k = 0.7 + (i % 3) * 0.2, ww = q.w * k, hh = q.h * k, dx = (i < 3 ? -1 : 1) * (w * 0.42 + (i % 3) * 10); ctx.save(); ctx.filter = 'sepia(0.4) brightness(0.6)'; ctx.drawImage(q.img, Math.round(x + dx - ww / 2), Math.round(y - hh + 8 - (i % 3) * 28), ww, hh); ctx.restore(); }
      return;
    }
    // reserva: arco de ruína sobre o caminho
    const L = arcos(s.S).length ? arcos(s.S) : arcos(V.TILESETS.ruinas || {});
    const q = L.length ? L[(e.to || '').length % L.length] : null;
    const w = 170, h = q ? Math.round(w * q.h / q.w) : 160;
    vao(w * 0.56, h * 0.82, true);
    if (q) { ctx.save(); ctx.filter = s.room.theme === 'verde' ? 'brightness(0.72) saturate(0.8)' : 'sepia(0.32) brightness(0.74)'; ctx.drawImage(q.img, Math.round(x - w / 2), Math.round(y - h + 8), w, h); ctx.restore(); }
    contato(ctx, x, y - 4, w * 1.1, 0.55);
    if (!aberta && tab.length) for (const [r, dy] of [[-0.3, 50], [0.28, 58], [-0.05, 92]]) { ctx.save(); ctx.translate(x, y - dy); ctx.rotate(r); ctx.drawImage(tab[0].img, -62, -9, 124, 18); ctx.restore(); }
  };

  // Que estrutura marca uma passagem ao ar livre (Equipe 4). Devolve { id } (peça de V.CONSTRUCOES, com porta
  // medida), { tunel: true } (boca de caverna) ou null (arco de ruína antigo). Interior de destino manda o prédio;
  // destino externo ganha um portal de alvenaria da região.
  const PORTAL_INTERIOR = { abrigo: 'n_porta_redonda', lab: 'n_portaria_militar', subsolo: 'n_portaria_militar', masmorra: 'n_portao_castelo',
    fortaleza: 'n_portao_castelo', fortaleza_casa: 'n_portao_castelo', ruinas: 'n_portal_runico', cidade: 'n_casarao_pedra', armazem_cidade: 'n_casa_celeiro_dupla' };
  const PORTAL_EXTERIOR = { fortaleza: 'n_portaria_militar', cidade: 'n_torre_portao', cidade_praca: 'n_portao_ponte', cidade_alta: 'n_portal_gotico_marrom',
    cidade_baixa: 'n_torre_portao', coliseu: 'n_arco_triunfal', ruinas: 'n_portal_gotico_marrom', estrada: 'n_arco_pedra', fazenda: 'n_arco_pedra' };
  C.PORTAL_INTERIOR = PORTAL_INTERIOR; C.PORTAL_EXTERIOR = PORTAL_EXTERIOR;
  C.portalDe = function (e, s) {
    const CO = V.CONSTRUCOES || {}, R = V.ROOMS && V.ROOMS[e.to];
    const tem = (id) => (id && CO[id] && CO[id].porta ? { id, tom: /posto|abrigo/.test(e.to) ? 'sepia(0.45) brightness(0.78)' : null } : null);
    if (R && R.theme === 'interior') {
      const k = (V.World.tilesetOf(R) || C.querido(R)) || '';   // o conjunto da sala vizinha pode ainda não ter carregado
      if (/^(caverna|esgoto|esgoto_cidade)$/.test(k)) return { tunel: true };
      if (/^(posto|quartel|c2_torre|c1_enfermaria)$/.test(e.to)) return tem('n_fortim');          // postos Fozag: fortim militar
      return tem(PORTAL_INTERIOR[k] || 'n_casarao_pedra');
    }
    return tem(PORTAL_EXTERIOR[s.k] || 'n_arco_pedra');
  };

  // bloco de pedra do ambiente (para mecanismos e pedestais): textura da massa presa ao mundo,
  // cantos quebrados, luz de cima e sombra de contato
  C.bloco = function (ctx, wx, wy, w, h, cam) {
    const s = C.sala; if (!s || !ok(s.S.massa)) return false;
    const x = Math.round(wx - cam.x), y = Math.round(wy - cam.y), r = V.rng(Math.round(wx) * 7 + 3);
    contato(ctx, x + w / 2, y + h - 2, w * 1.25, 0.6);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(x + 4, y + h); ctx.lineTo(x, y + 10 + r() * 6); ctx.lineTo(x + 6 + r() * 6, y + r() * 4);
    for (let xx = 14; xx < w - 10; xx += 10 + r() * 10) ctx.lineTo(x + xx, y + r() * 5);
    ctx.lineTo(x + w - 6 - r() * 6, y + r() * 4); ctx.lineTo(x + w, y + 12 + r() * 6); ctx.lineTo(x + w - 4, y + h); ctx.closePath();
    ctx.clip();
    let m = padroes.get(ctx); if (!m) padroes.set(ctx, (m = new Map()));
    let pat = m.get(s.S.massa.img); if (!pat) { pat = ctx.createPattern(s.S.massa.img, 'repeat'); m.set(s.S.massa.img, pat); }
    ctx.translate(-cam.x, -cam.y); ctx.fillStyle = pat; ctx.fillRect(wx - 4, wy - 4, w + 8, h + 8); ctx.translate(cam.x, cam.y);
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,220,170,0.12)'); g.addColorStop(0.25, 'rgba(0,0,0,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const gl = ctx.createLinearGradient(x, 0, x + w, 0); gl.addColorStop(0, 'rgba(0,0,0,0.45)'); gl.addColorStop(0.3, 'rgba(0,0,0,0)'); gl.addColorStop(0.75, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
    ctx.restore();
    return true;
  };

  // ---------- atmosfera (por quadro, barata) ----------
  // Fumaça escura correndo junto ao teto, poeira suspensa na luz. Esconde emendas e dá ar ao lugar.
  let fumaca = null;
  function fazFumaca() {
    fumaca = mkCv(512, 160, (g, w, h) => {
      const r = V.rng(911);
      for (let i = 0; i < 38; i++) {
        const x = r() * w, y = h * 0.2 + r() * h * 0.6, rad = 30 + r() * 70;
        for (const ox of [-w, 0, w]) { const gr = g.createRadialGradient(x + ox, y, 2, x + ox, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2); }
      }
    });
  }
  const tintas = new Map();
  function tinta(cor) {
    if (!fumaca) fazFumaca();
    let c = tintas.get(cor); if (c) return c;
    c = mkCv(512, 160, (g) => { g.drawImage(fumaca, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(' + cor + ')'; g.fillRect(0, 0, 512, 160); });
    tintas.set(cor, c); return c;
  }
  C.atmosfera = function (ctx, cam, G, t) {
    const s = C.sala; if (!s || s.room !== G.room) return;
    if (s.interno && s.lid > 0) {          // fumaça presa ao teto: corre devagar e cobre a borda
      const im = tinta(s.fumacaCor || '14,11,10'), y = Math.round(s.lid * T - 70 - cam.y);
      for (const [f, sp, a, dy] of [[0.9, 7, 0.75, 0], [1.1, -11, 0.5, 34]]) {
        const ox = -(((cam.x * f + t * sp) % 512) + 512) % 512;
        ctx.globalAlpha = a;
        for (let x = ox - 512; x < V.W + 512; x += 512) ctx.drawImage(im, Math.round(x), y + dy, 512, 150);
      }
      ctx.globalAlpha = 1;
    }
    // névoa rasteira: corre devagar junto ao chão, cobre o pé das coisas e a base das paredes
    {
      const im = tinta(s.nevoa ? s.nevoa.split(',').map((v) => Math.min(255, +v * 2.2 | 0)).join(',') : '120,100,90');
      const y = Math.round(s.base * T - 95 - cam.y), aBase = s.interno ? 0.34 : 0.22;
      for (const [f, sp, a, dy, hh] of [[1.0, 9, aBase, 0, 130], [1.15, -14, aBase * 0.7, 30, 110]]) {
        const ox = -(((cam.x * f + t * sp) % 512) + 512) % 512;
        ctx.globalAlpha = a;
        for (let x = ox - 512; x < V.W + 512; x += 512) ctx.drawImage(im, Math.round(x), y + dy, 512, hh);
      }
      ctx.globalAlpha = 1;
    }
    // poeira suspensa: grãos que flutuam e brilham pouco
    if (!s.poeira) {
      const r = V.rng(hash(s.room.id) + 3), n = Math.round(s.room.w * (s.interno ? 0.9 : 0.5) * (V.graficos ? V.graficos.mult() : 1)), y0 = (s.interno ? s.lid : 1) * T, y1 = s.base * T;
      s.poeira = Array.from({ length: n }, () => ({ x: r() * s.room.w * T, y: y0 + r() * (y1 - y0), f: 0.3 + r() * 0.8, p: r() * 6.28, r: 0.8 + r() * 1.6 }));
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgb(' + (s.luz || '200,180,150') + ')';
    for (const m of s.poeira) {
      const x = m.x + Math.sin(t * 0.21 * m.f + m.p) * 40 - cam.x, y = m.y + Math.sin(t * 0.33 * m.f + m.p * 2) * 18 - ((t * 6 * m.f) % 60) - cam.y;
      if (x < -4 || x > V.W + 4 || y < -4 || y > V.H + 4) continue;
      ctx.globalAlpha = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.7 * m.f + m.p));
      ctx.fillRect(x, y, m.r, m.r);
    }
    ctx.restore();
    particulas(ctx, cam, G, s, t);
  };

  // ---------- o que flutua no ar de cada cenário (data/clima.js) ----------
  // Partículas no espaço do mundo (andam com a câmera), pré-sorteadas por sala; o movimento é função
  // do tempo (não guarda estado por quadro): barato, determinístico e igual em 60 ou 120 Hz.
  function particulas(ctx, cam, G, s, t) {
    const CL = V.CLIMA && V.CLIMA[s.room.scenario]; if (!CL || !CL.part) return;
    if (!s.clima) {
      const r = V.rng(hash(s.room.id) + 77), y0 = (s.interno ? s.lid : 0) * T, y1 = s.base * T;
      s.clima = CL.part.map((p) => ({ p, L: Array.from({ length: Math.round(s.room.w * 0.9 * p.n) }, () => ({ x: r() * s.room.w * T, y: y0 + r() * (y1 - y0), k: 0.5 + r(), f: r() * 6.28, y0, y1 })) }));
    }
    const W = V.W, H = V.H;
    for (const { p, L } of s.clima) {
      const add = p.tipo === 'brasa' || p.tipo === 'esporo' || p.tipo === 'ouro' || p.tipo === 'vagalume' || p.tipo === 'faisca';
      ctx.save(); ctx.globalCompositeOperation = add ? 'lighter' : 'source-over';
      ctx.fillStyle = ctx.strokeStyle = 'rgb(' + p.cor + ')';
      for (const m of L) {
        const alt = m.y1 - m.y0;
        let x, y, a, r = 1.4 * m.k;
        if (p.tipo === 'areia') {        // vento rasteiro: risca rápida, mais junto ao chão
          x = ((m.x + t * 170 * m.k) % (s.room.w * T)); y = m.y1 - (m.y1 - m.y) * 0.45 + Math.sin(t * 2 + m.f) * 6; a = 0.18;
          x -= cam.x; y -= cam.y; if (x < -20 || x > W || y < -5 || y > H) continue;
          ctx.globalAlpha = a; ctx.fillRect(x, y, 9 + 8 * m.k, 1); continue;
        }
        if (p.tipo === 'cinza') { x = m.x + Math.sin(t * 0.6 * m.k + m.f) * 30 + t * 8; y = m.y0 + ((m.y - m.y0 + t * 22 * m.k) % alt); a = 0.45; r = 1.6 * m.k; }
        else if (p.tipo === 'brasa') { x = m.x + Math.sin(t * 1.3 * m.k + m.f) * 18; y = m.y1 - ((m.y1 - m.y + t * 34 * m.k) % alt); a = 0.35 + 0.45 * Math.max(0, Math.sin(t * 5 * m.k + m.f)); r = 1.3 * m.k; }
        else if (p.tipo === 'esporo') { x = m.x + Math.sin(t * 0.35 * m.k + m.f) * 26; y = m.y + Math.sin(t * 0.5 * m.k + m.f * 2) * 20; a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.6 + m.f)); r = 1.8 * m.k; }
        else if (p.tipo === 'ouro') { x = m.x + Math.sin(t * 0.4 * m.k + m.f) * 22; y = m.y1 - ((m.y1 - m.y + t * 9 * m.k) % alt); a = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.1 * m.k + m.f)); r = 1.5 * m.k; }
        else if (p.tipo === 'vagalume') { x = m.x + Math.sin(t * 0.7 * m.k + m.f) * 40; y = m.y1 - 30 - ((m.y * 0.13 + Math.sin(t * 0.9 + m.f) * 26) % 120); a = Math.max(0, Math.sin(t * 1.8 * m.k + m.f)) ** 3 * 0.8; r = 2 * m.k; }
        else if (p.tipo === 'gota') {    // cai do teto, rápida, com pausa entre uma e outra
          const ciclo = (t * 0.45 * m.k + m.f) % 3; if (ciclo > 1) continue;
          x = m.x; y = m.y0 + 10 + ciclo * alt; a = 0.4;
          x -= cam.x; y -= cam.y; if (x < -4 || x > W + 4 || y < -10 || y > H) continue;
          ctx.globalAlpha = a; ctx.fillRect(x, y, 1, 5); continue;
        } else if (p.tipo === 'faisca') { // estalo curto: aparece, cai um pouco e some
          const ciclo = (t * 0.6 * m.k + m.f * 3) % 4; if (ciclo > 0.35) continue;
          x = m.x + ciclo * 40 * (m.k - 1); y = m.y0 + (m.y - m.y0) * 0.4 + ciclo * ciclo * 140; a = 1 - ciclo / 0.35; r = 1.4;
        }
        x -= cam.x; y -= cam.y;
        if (x < -6 || x > W + 6 || y < -6 || y > H + 6) continue;
        ctx.globalAlpha = Math.min(1, a); ctx.fillRect(x, y, r, r);
      }
      ctx.restore();
    }
  }
})((window.V = window.V || {}));
