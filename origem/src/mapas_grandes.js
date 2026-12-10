(function (V) {
  'use strict';
  // Mapas grandes (pedido do autor, 13/11; docs/PEDIDO_MAPAS_GRANDES.txt).
  //  - ÁREAS DE CAÇA (os 8 andares das Rotas e os 7 andares da Torre de Caça): cada andar ganha uma extensão
  //    gerada entre o trecho do começo e o trecho do fim (onde ficam o portal, o chefe e a saída), com relevo próprio,
  //    fogueiras de descanso no meio e a mesma densidade de criaturas: ~3,6 vezes mais comprido. Tudo o que já existia
  //    continua no mesmo lugar (o que ficava no fim anda junto com o fim).
  //  - CAÇA CONTÍNUA: criatura morta volta depois de alguns minutos, longe da tela de Zero e no trecho dela; o total
  //    vivo nunca passa da população do andar. Criaturas longe de Zero (fora de ~1,5 tela) dormem: sem IA, sem custo.
  //  - VILAREJOS, CENTROS E PÁTIOS DAS FORTALEZAS (salas planas ao ar livre): mais largos (×1,35), com mais espaço entre
  //    as construções. Salas da história (cenários 1–16) não mudam de tamanho: os eventos e testes dependem delas.
  const MG = (V.mapasGrandes = {});
  const T = V.TILE || 48;
  MG.FATOR_CACA = 3.6; MG.FATOR_VILA = 1.35;
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (seed) => { let s = seed || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  // criatura comum (a que se multiplica na extensão e volta depois de morta): nunca chefe, elite, rara, gigante ou de missão
  MG.comum = (d, e) => !!d && !d.chefe && !d.gigante && !d.dossie && !d.unico && !['chefe', 'elite', 'raro'].includes(d.tcCat) && !/chefe/.test((e && (e.id || e.kind)) || '') && !/chefe/.test((e && e.kind) || '');
  MG.ehCaca = (R) => !!R && ((R.rota && R.rota.tipo === 'caca') || /^tc_r\d$/.test(R.id));
  // ---------- estender um andar de caça ----------
  MG.estende = function (R, fator) {
    const w0 = R.w, cauda = 12, novo = Math.round(w0 * fator), add = novo - w0; if (add <= 0 || !R.grid) return;
    // o trecho do fim (chefe, saída, portal) anda junto com o fim: o corte fica antes do primeiro deles
    const fins = R.entities.filter((e) => e.tx != null && e.tx > w0 * 0.6 && !e.se && e.type === 'enemy' && V.ehChefe && V.ehChefe(V.ENEMIES[e.kind])).map((e) => e.tx - 4);   // só o chefe puxa o corte
    let c0 = Math.min.apply(null, [w0 - cauda].concat(fins)); const plano = (x) => { for (let k = x - 3; k <= x + 3; k++) { if (!R.grid[10] || R.grid[10][k] !== 1) return false; for (let y = 3; y <= 9; y++) if (R.grid[y][k] === 1) return false; } return true; };
    { let c = c0; while (c > c0 - 10 && !plano(c)) c--; if (plano(c)) c0 = c; }   // corta em chão plano (3 colunas livres de cada lado), sem recuar mais de 10
    const corte = c0, g0 = R.grid, teto = g0[0] && g0[0][corte - 2] === 1, rand = rnd(h32(R.id));
    const ext = []; for (let y = 0; y < 12; y++) { const row = new Array(add).fill(0); if (y >= 10) row.fill(1); if (teto && y <= 2) row.fill(1); ext.push(row); }
    // relevo: plataformas com degraus, a cada 24–34 colunas, alturas variadas
    const fill = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && x < add) ext[y][x] = 1; };
    let x = 10;
    while (x < add - 18) {
      const alto = rand() < 0.5 ? 8 : 7, n = 10 - alto, larg = 5 + Math.floor(rand() * 7);
      for (let i = 0; i < n; i++) fill(x + i, alto + (n - 1 - i), x + i, 9);
      fill(x + n, alto, x + n + larg, 9);
      for (let i = 0; i < n; i++) fill(x + n + larg + 1 + i, alto + i, x + n + larg + 1 + i, 9);
      x += n * 2 + larg + 14 + Math.floor(rand() * 10);
    }
    R.grid = g0.map((row, y) => row.slice(0, corte).concat(ext[y], row.slice(corte)));
    R.w = novo;
    const mexe = (o) => { if (o && o.tx != null && o.tx >= (o.se ? w0 - cauda : corte)) o.tx += add; };   // o que é de missão (Dossiê) segue a regra de sempre (só a cauda anda)
    for (const e of R.entities) mexe(e);
    for (const k in R.spawns || {}) mexe(R.spawns[k]);
    // população: a mesma densidade do andar original, só no chão plano da extensão
    const base = R.entities.filter((e) => e.type === 'enemy' && !e.se && MG.comum(V.ENEMIES[e.kind], e));   // criaturas de missão não se multiplicam
    const kinds = [...new Set(base.map((e) => e.kind))];
    const chao = (cx) => ext[9][cx] === 0 && ext[10][cx] === 1;
    if (kinds.length) {
      const n = Math.round(add * base.length / w0 * 1.15); let k = 0;   // +15%: os degraus e plataformas tiram lugar do chão
      for (let i = 0; i < n; i++) {
        let cx = Math.round(6 + (add - 12) * (i + 0.5) / n); for (let d = 0; d < 8 && !chao(cx); d++) cx += 1;
        if (!chao(cx)) continue;
        R.entities.push({ type: 'enemy', id: R.id + '_x' + i, kind: kinds[(k++ + i) % kinds.length], tx: corte + cx, ty: 10, extensao: true });
      }
    }
    // descanso: uma fogueira (e água, se o andar tinha) a cada ~120 colunas da extensão
    const tem = (t) => R.entities.some((e) => e.type === t);
    for (let j = 1; j * 120 < add; j++) {
      let cx = j * 120; for (let d = 0; d < 10 && !chao(cx); d++) cx++;
      if (!chao(cx)) continue;
      if (tem('fogueira')) R.entities.push({ type: 'fogueira', id: 'fg_' + R.id + '_x' + j, tx: corte + cx, ty: 10 });
      const ag = R.entities.find((e) => e.type === 'water'); if (ag) R.entities.push({ type: 'water', id: (ag.id || 'ag') + '_x' + j, tx: corte + cx + 4, ty: 10, label: ag.label });
      R.entities.push({ type: 'sign', tx: corte + cx - 3, ty: 10, text: (R.rota ? R.rota.nome : R.name.replace(/^.*: /, '')) + ' · trecho ' + (j + 1) + '. Fogueira para descansar.' });
    }
    R.extensao = { corte, add, w0, dens0: base.length / w0 };
  };
  // ---------- alargar uma sala plana (vilarejos, centros, pátios) ----------
  MG.plana = (R) => { if (!R.grid) return false; for (let x = 1; x < R.w - 1; x++) { for (let y = 3; y < 10; y++) if (R.grid[y][x] === 1) return false; if (R.grid[10][x] !== 1) return false; } return true; };
  MG.alarga = function (R, f) {
    if (!MG.plana(R)) return false;
    const w0 = R.w, novo = Math.round(w0 * f), teto = R.grid[0][Math.floor(w0 / 2)] === 1;
    const g = []; for (let y = 0; y < 12; y++) { const row = new Array(novo).fill(0); if (y >= 10) row.fill(1); if (teto && y <= 2) row.fill(1); row[0] = 1; row[novo - 1] = 1; g.push(row); }
    R.grid = g; R.w = novo;
    const mapa = (tx) => (tx <= 0 ? tx : tx >= w0 - 1 ? novo - 1 - (w0 - 1 - tx) : Math.round(tx * f));
    for (const e of R.entities) { if (e.tx != null) e.tx = mapa(e.tx); if (e.de != null) e.de = mapa(e.de); if (e.ate != null && e.type !== 'protegido') e.ate = mapa(e.ate); }
    for (const k in R.spawns || {}) R.spawns[k].tx = mapa(R.spawns[k].tx);
    R.alargada = f; return true;
  };
  // portas noutras salas que levam a um spawn desta sala continuam certas (o spawn foi movido); as saídas da
  // borda direita das salas alargadas foram para a nova borda (mapa acima)
  MG.aplica = function () {
    if (MG._feito) return; MG._feito = true;
    const R = V.ROOMS; MG.estendidas = []; MG.alargadas = [];
    for (const id in R) { const r = R[id]; if (MG.ehCaca(r)) { MG.estende(r, MG.FATOR_CACA); MG.estendidas.push(id); } }
    const vilas = Object.keys(R).filter((id) => /^(rw|re)_(v\d|centro)$/.test(id) || /^(bm_patio|cv_esplanada|vb_adro|on_bosque|ko_jardim|or_colina)$/.test(id));
    for (const id of vilas) if (MG.alarga(R[id], MG.FATOR_VILA)) MG.alargadas.push(id);
  };

  // ---------- caça contínua ----------
  MG.fila = []; MG.stats = { renasceu: 0, dormindo: 0 };
  MG.DEMORA = [100, 200];      // segundos de jogo até a criatura voltar
  MG.morreu = function (G, e) {
    if (!G.room || !MG.ehCaca(G.room) || !e || !e.kind || !MG.comum(e.def || V.ENEMIES[e.kind], e)) return;
    const [a, b] = MG.DEMORA; MG.fila.push({ sala: G.room.id, kind: e.kind, x: e.cx ? e.cx() : e.x, quando: (G.time || 0) + a + Math.random() * (b - a) });
  };
  MG.renasce = function (G) {
    if (!G.room || !MG.ehCaca(G.room) || !MG.fila.length) return;
    if (G.ents.some((e) => e.kind === 'onda' && e.i >= 0 && !e.fim)) return;   // durante uma defesa do Dossiê, só as ondas dela
    const agora = G.time || 0, R = G.room, P = G.player; if (!P) return;
    const pop = R.entities.filter((d) => d.type === 'enemy' && MG.comum(V.ENEMIES[d.kind], d)).length;
    const vivos = G.ents.filter((e) => e.type === 'enemy' && !e.dead).length;
    for (let i = 0; i < MG.fila.length; i++) {
      const f = MG.fila[i]; if (f.sala !== R.id || f.quando > agora) continue;
      if (vivos >= pop) { f.quando = agora + 30; continue; }
      // longe da tela de Zero, no trecho onde a criatura vivia (ou no trecho mais perto dele que estiver livre)
      const px = P.x + P.w / 2, min = V.W * 0.75, W = R.w * T;
      const cand = [f.x, f.x + 600, f.x - 600, f.x + 1200, f.x - 1200].map((x) => Math.max(3 * T, Math.min(W - 3 * T, x))).filter((x) => Math.abs(x - px) > min);
      const chao = (x) => { const tx = Math.floor(x / T); return R.grid[9] && R.grid[9][tx] === 0 && R.grid[10][tx] === 1; };
      const x = cand.find(chao); if (x == null) { f.quando = agora + 20; continue; }
      const e = new V.Enemy({ id: R.id + '_r' + (MG.stats.renasceu++), kind: f.kind, tx: Math.floor(x / T), ty: 10 }, G); G.ents.push(e);
      MG.fila.splice(i, 1); i--; break;    // uma por vez: nada de grupo nascendo junto
    }
  };
  MG.sonoDe = (G, e) => { const P = G.player; return !!(P && G.room && MG.ehCaca(G.room) && !/^tc_r/.test(G.room.id) && e.state !== 'chase' && e.state !== 'attack' && !e.dead && Math.abs(e.cx() - (P.x + P.w / 2)) > V.W * 1.5); };

  MG.instala = function () {
    const G = V.game; if (!G || MG._ok) return; MG._ok = true;
    if (V.estado) {
      V.estado.on('matou', (G2, d) => { const e = d.e || G2.ents.find((x) => x.id === d.id); MG.morreu(G2, e); });
      V.estado.on('entrou', (G2) => { MG.fila = MG.fila.filter((f) => f.sala === (G2.room && G2.room.id)); });
    }
    const EP = V.Enemy && V.Enemy.prototype;
    if (EP && EP.update && !EP._sono) {
      const up = EP.update; EP._sono = true;
      EP.update = function (dt, G2) { if (MG.sonoDe(G2 || V.game, this)) { MG.stats.dormindo++; return; } return up.apply(this, arguments); };
    }
    let acc = 0; const up = G.update;
    G.update = function (dt) { const r = up.apply(this, arguments); try { acc += dt; if (acc > 1) { acc = 0; MG.renasce(G); } } catch (e) { console.error(e); } return r; };
  };
  // as salas mudam de tamanho já no carregamento dos dados (antes de qualquer sala ser montada)
  MG.aplica();
})((window.V = window.V || {}));
