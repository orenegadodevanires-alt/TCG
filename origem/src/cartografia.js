(function (V) {
  'use strict';
  // Cartografia (pedido do autor, 13/11; docs/PEDIDO_CARTOGRAFIA.txt).
  //  - descoberta progressiva: cada sala (andar) é dividida em setores de 4 colunas; os setores por onde Zero passa
  //    (e os que ele enxerga em volta) ficam registrados em S.carto, que vai no salvamento. Nada se revela sozinho;
  //  - percentual por andar (setores percorríveis descobertos) e por região (o cenário, juntando os andares);
  //  - minimapa fixo (canto direito, sob o objetivo): o relevo descoberto, a seta de Zero, passagens e portas
  //    conhecidas, nome da região e do andar; tecla B (ou toque no minimapa) amplia;
  //  - bolinha amarela piscante: só para missão PRINCIPAL (Dossiê das Fendas, missões obrigatórias e a etapa da
  //    história). Mostra o próximo objetivo; em outra sala, pisca na passagem que leva até lá (caminho pelas
  //    conexões reais entre as salas, nunca em linha reta). Missão secundária nunca ganha marcador;
  //  - lugar apresentado por missão principal e ainda não visitado: o mapa mostra o nome (revelado), não o relevo;
  //  - o mapa completo (tecla N) vira um mapa de giz: as regiões, os andares e o percentual, a bolinha amarela;
  //  - a morte não apaga o que foi explorado (a memória da sessão é somada ao save carregado do mesmo jogo).
  const CT = (V.cartografia = {});
  const T = V.TILE, SET = 4;
  const I = () => V.input, U = () => V.ui;

  // ---------- geometria das salas (cacheada) ----------
  const geo = {};
  CT.geo = function (id) {
    if (geo[id]) return geo[id];
    const R = V.ROOMS[id]; if (!R || !R.grid) return null;
    const w = R.w, g = R.grid, topo = new Array(w).fill(12), anda = new Array(w).fill(false);
    for (let x = 0; x < w; x++) for (let y = 1; y < 12; y++) { if (g[y] && g[y][x] === 1 && !(g[y - 1] && g[y - 1][x] === 1)) { topo[x] = y; anda[x] = true; break; } }
    const nS = Math.ceil(w / SET), percorre = []; for (let s = 0; s < nS; s++) { let ok = false; for (let x = s * SET; x < Math.min(w, (s + 1) * SET); x++) if (anda[x] && x > 0 && x < w - 1) ok = true; percorre.push(ok); }
    return (geo[id] = { w, topo, nS, percorre, total: percorre.filter(Boolean).length || 1 });
  };
  // ---------- estado ----------
  CT.init = function (S) {
    if (!S) return null;
    if (!S.carto) S.carto = { v: 1, id: Date.now().toString(36) + '_' + (CT._n = (CT._n || 0) + 1), salas: {}, revelado: {} };
    return S.carto;
  };
  const bit = (arr, i) => (arr[i >> 5] >>> (i & 31)) & 1;
  const liga = (arr, i) => { while (arr.length <= (i >> 5)) arr.push(0); arr[i >> 5] = (arr[i >> 5] | (1 << (i & 31))) >>> 0; };
  CT.visto = (S, id, s) => { const c = S && S.carto && S.carto.salas[id]; return !!(c && bit(c, s)); };
  CT.marca = function (G) {
    const S = G.S, P = G.player, R = G.room; if (!S || !P || !R) return false;
    const C = CT.init(S), g = CT.geo(R.id); if (!g) return false;
    const arr = C.salas[R.id] || (C.salas[R.id] = []); const cx = Math.floor((P.x + P.w / 2) / T); let mudou = false;
    const raio = Math.ceil(Math.min(V.W, 1200) / T / 2) - 2;     // o que cabe na tela em volta de Zero
    for (let x = Math.max(0, cx - raio); x <= Math.min(g.w - 1, cx + raio); x += 1) { const s = Math.floor(x / SET); if (!bit(arr, s)) { liga(arr, s); mudou = true; } }
    if (mudou) CT._sujo = true;
    return mudou;
  };
  CT.pct = function (S, id) {
    const g = CT.geo(id); if (!g) return 0; const c = S.carto && S.carto.salas[id]; if (!c) return 0;
    let n = 0; for (let s = 0; s < g.nS; s++) if (g.percorre[s] && bit(c, s)) n++;
    return Math.min(100, Math.round(100 * n / g.total));
  };
  CT.salasDe = (cen) => Object.keys(V.ROOMS).filter((id) => V.ROOMS[id].scenario === cen);
  CT.pctRegiao = function (S, cen) {
    let n = 0, t = 0; for (const id of CT.salasDe(cen)) { const g = CT.geo(id); if (!g) continue; t += g.total; n += CT.pct(S, id) * g.total / 100; }
    return t ? Math.round(100 * n / t) : 0;
  };
  CT.estadoTexto = (p) => (p >= 100 ? 'completamente descoberta' : p >= 60 ? 'amplamente explorada' : p > 0 ? 'parcialmente explorada' : 'desconhecida');
  CT.nomeRegiao = function (cen) {
    const c = (V.CENARIOS || []).find((x) => x.n === cen); if (c) return c.title;
    const s = (V.ROTEIRO && V.ROTEIRO.scenarios || []).find((x) => x.n === cen); return s ? s.title : 'Região ' + cen;
  };
  CT.nomeSala = (id) => { const R = V.ROOMS[id]; return R ? R.name : id; };

  // ---------- conexões reais entre as salas ----------
  let grafo = null;
  // saídas que só levam por evento (sem 'to'): para onde o evento troca a sala
  const LEVA = { fim_c03: 'trilha_leste' };
  CT.grafo = function () {
    if (grafo) return grafo; grafo = {};
    for (const id in V.ROOMS) for (const e of V.ROOMS[id].entities) {
      const to = e.to || (e.type === 'exit' && e.event && LEVA[e.event]);
      if (to && V.ROOMS[to] && (e.type === 'exit' || e.type === 'predio' || e.type === 'casa' || e.type === 'grade' || e.type === 'door' || e.type === 'tc_porta')) (grafo[id] = grafo[id] || []).push({ to, e });
    }
    return grafo;
  };
  // passagem aberta agora: a flag que ela exige e a condição de presença (o guia não manda por porta trancada)
  CT.aberta = (G, e) => !(e.requires && !G.S.flags[e.requires]) && !(e.se && V.cond && !V.cond(G, e.se)) && !(e.abre && V.cond && !V.cond(G, e.abre));   // 'abre': portões da Torre de Caça (18/11, jornada)
  CT.caminho = function (de, para, G, todas) {
    if (de === para) return [];
    const G0 = CT.grafo(), q = [[de, []]], vis = new Set([de]);
    while (q.length) { const [r, p] = q.shift(); for (const l of G0[r] || []) { if (vis.has(l.to) || (!todas && G && G.S && !CT.aberta(G, l.e))) continue; const np = p.concat([l]); if (l.to === para) return np; vis.add(l.to); q.push([l.to, np]); } }
    return null;
  };

  // ---------- onde fica o próximo objetivo principal ----------
  const locais = {};
  const acha = (id) => { if (locais[id] !== undefined) return locais[id]; for (const sid in V.ROOMS) for (const e of V.ROOMS[sid].entities) if (e.id === id || e.fim === id || e.ok === id || e.chegou === id) return (locais[id] = { sala: sid, tx: e.ate != null && e.chegou === id ? e.ate : e.tx }); return (locais[id] = null); };
  // quem faz algo: o 'faz' da própria entidade ou o das falas dela (V.FALAS[falas], pessoas e pontos por dados).
  // Os dados não mudam durante o jogo: com 'chave', o resultado fica guardado (o guia roda a cada quadro).
  const fazCache = {};
  const achaFaz = (pred, chave) => {
    if (chave && fazCache[chave] !== undefined) return fazCache[chave];
    const r = achaFaz0(pred); if (chave) fazCache[chave] = r; return r;
  };
  const achaFaz0 = (pred) => {
    const FL = V.FALAS || {};
    for (const sid in V.ROOMS) for (const e of V.ROOMS[sid].entities) {
      const f = [].concat(e.faz || []); for (const k of [e.falas, e.talk].filter((k) => typeof k === 'string')) for (const r of (FL[k] || [])) f.push(...[].concat((r && r.faz) || []));
      if (f.some((x) => x && pred(x))) return { sala: sid, tx: e.tx };
    }
    return null;
  };
  CT.localObjetivo = function (G, mid, o) {
    const S = G.S;
    if (o.local) return o.local;     // lugar dado pela própria missão (objetivo 'entregar' sem alvo na sala)
    if (o.id === 'entrega') { const d = V.MISSOES[mid]; return d && d.emissor ? { sala: 'vf_ordem', tx: 9 } : (d && d.sala ? { sala: [].concat(d.sala)[0], tx: null } : null); }
    if (o.tipo === 'chegar') return { sala: o.alvo, tx: null };
    if (o.tipo === 'evitar') return { sala: o.sala, tx: 0 };
    if (o.tipo === 'examinar' || o.tipo === 'falar' || o.tipo === 'zona' || o.tipo === 'escuta') {
      const L = [].concat(o.alvo || []); const m = S.missoes[mid];
      for (const a of L) { if (o.n > 1 && V.estado && V.estado.feito(S, 'visto_' + a) && L.length > 1) continue; const p = acha(a); if (p) return p; }
      if (o.tipo === 'zona' && /reuniao|avaliacao|decisao/.test(o.alvo)) return { sala: 'or_conselho', tx: 36 };
      if (o.tipo === 'zona' && /sim_ok/.test(o.alvo)) return { sala: 'or_patio', tx: 50 };
      void m;
    }
    // 18/11 (jornada): objetivos sem lugar ('entregar' etc.): a entidade com o id do alvo; nas missões do Coliseu,
    // a sala da missão onde Zero estiver (ou a primeira); senão a sala declarada da missão
    if (o.tipo === 'entregar' || o.tipo === 'nivel' || o.tipo === 'tecnica') {
      if (typeof o.alvo === 'string') { const p = acha(o.alvo); if (p) return p; }
      // quem avança este objetivo ({ obj: [missão, objetivo] }) ou liga a flag que o fecha
      const fl = o.se && o.se.flag, pf = achaFaz((x) => (x.obj && x.obj[0] === mid && x.obj[1] === o.id) || (fl && x.flag === fl), 'obj:' + mid + ':' + o.id); if (pf) return pf;
      const mc = V.MC_MISSOES && V.MC_MISSOES[mid];
      if (mc) {     // a sala mais adiante da missão que já dá para alcançar (o duto da MC3 abre no meio da luta)
        const aqui = G.room && mc.salas.includes(G.room.id) ? G.room.id : null;
        const alc = aqui ? mc.salas.filter((sid) => sid === aqui || CT.caminho(aqui, sid, G)) : [];
        return { sala: alc.length ? alc[alc.length - 1] : mc.salas[0], tx: null };
      }
      const d = V.MISSOES[mid]; if (d && d.sala) return { sala: [].concat(d.sala)[0], tx: null };
    }
    if (o.tipo === 'doc') {     // documento: um 'faz: { doc }' ou o próprio papel no chão (item doc: true; ex.: livro de turnos da Torre, N13)
      const ch = 'doc:' + o.alvo; if (fazCache[ch] !== undefined) return fazCache[ch];
      let r = achaFaz0((x) => x.doc === o.alvo);
      if (!r) for (const sid in V.ROOMS) { for (const e of V.ROOMS[sid].entities) if (e.doc && (e.item === o.alvo || e.id === o.alvo)) { r = { sala: sid, tx: e.tx }; break; } if (r) break; }
      if (!r) for (const sid in V.ROOMS) { for (const e of V.ROOMS[sid].entities) { const fn = e.event && V.EVENTS[e.event]; if (fn && String(fn).includes("'" + o.alvo + "'")) { r = { sala: sid, tx: e.tx }; break; } } if (r) break; }
      return (fazCache[ch] = r);
    }
    if (o.tipo === 'matou' && o.alvo) {
      const re = o.alvo instanceof RegExp ? o.alvo : null;
      const salas = o.sala ? [].concat(o.sala).concat(Object.keys(V.ROOMS)) : Object.keys(V.ROOMS);     // 18/11: a sala da missão primeiro (a fera da ravina não é a de outra sala)
      if (o.sala && !re && ![].concat(o.sala).some((sid) => V.ROOMS[sid] && V.ROOMS[sid].entities.some((e) => e.type === 'enemy' && (e.id === o.alvo || e.kind === o.alvo)))) return { sala: [].concat(o.sala)[0], tx: null };
      for (const sid of salas) for (const e of (V.ROOMS[sid] || { entities: [] }).entities) { if ((e.type === 'enemy' && (re ? re.test(e.id || '') : e.id === o.alvo || e.kind === o.alvo)) || (e.type === 'onda' && re && re.test(e.prefixo + '0'))) return { sala: sid, tx: e.tx }; }
      if (o.sala) return { sala: o.sala, tx: null };
    }
    if (o.sala) return { sala: o.sala, tx: null };
    const d = V.MISSOES[mid]; if (d && d.sala) return { sala: [].concat(d.sala)[0], tx: null };
    return null;
  };
  // missões principais: Dossiê (principal), obrigatórias do roteiro; nunca as secundárias
  CT.principal = (d) => !!(d && (d.principal || d.obrig));
  CT.alvo = function (G) {
    const S = G.S; if (!S || !V.missoes) return null;
    // missão principal cuja janela da história já passou (ex.: N01, das etapas 3–4, ainda aberta na etapa 14) não
    // sequestra o guia: a história vem antes, e a missão continua no diário e no quadro do objetivo (relato de 14/11)
    // Dossiês e provas (entre[1] >= 900) guiam sempre; as do roteiro só dentro da janela (antes a margem +1
    // deixava a N05, etapas 12–13, sequestrar o guia na etapa 14)
    const naJanela = (d) => !d.entre || d.entre[1] == null || d.entre[1] >= 900 || S.step <= d.entre[1];
    const L = V.missoes.lista(S).filter((x) => x.st === 'ativa' && CT.principal(x.d) && naJanela(x.d));
    L.sort((a, b) => (b.d.principal ? 1 : 0) - (a.d.principal ? 1 : 0));
    for (const it of L) {
      const o = it.d.objetivos.find((q) => (it.m.prog[q.id] || 0) < (q.n || 1) && (q.id !== 'entrega' || it.d.objetivos.every((z) => z.id === 'entrega' || (it.m.prog[z.id] || 0) >= (z.n || 1))));
      if (!o) continue;
      const p = CT.localObjetivo(G, it.id, o);
      // só guia para onde dá para chegar agora (por passagens abertas)
      if (p && V.ROOMS[p.sala] && (!G.room || p.sala === G.room.id || CT.caminho(G.room.id, p.sala, G))) return Object.assign({ missao: it.id, texto: o.texto, titulo: it.d.titulo }, p);
    }
    // a etapa da história pela tabela dos gatilhos reais (data/guia_etapas.js)
    let ge = V.GUIA_ETAPAS && V.GUIA_ETAPAS[S.step];
    // entrada com pré-requisitos ('antes'): o primeiro que ainda falta vira o alvo (ex.: etapa 29 pede o serviço do Oram)
    if (ge && ge.antes) { const p = ge.antes.find((q) => V.cond(G, q.se)); if (p) ge = p; }
    if (ge && V.ROOMS[ge.sala]) {
      const st = V.ROTEIRO.steps.find((x) => x.n === S.step), falta = CT.pecaQueFalta(G, ge);
      if (falta) return { missao: null, texto: (st ? st.title : '') + ': falta ' + falta.nome, titulo: 'História', sala: falta.sala, tx: falta.tx, historia: true };
      return { missao: null, texto: st ? st.title : '', titulo: 'História', sala: ge.sala, tx: ge.tx, historia: true };
    }
    // a etapa da história: o cenário do objetivo; dentro dele, a primeira sala ainda não visitada (ou a de entrada)
    const cen = V.mapa && V.mapa.objetivoHistoria ? V.mapa.objetivoHistoria(S) : null;
    if (cen != null) {
      const salas = CT.salasDe(cen); if (!salas.length) return null;
      const vis = (id) => (S.visitas && S.visitas[id]) || (S.visited && S.visited[id]);
      const aqui = G.room && salas.includes(G.room.id);
      // 18/11 (jornada): nunca aponta uma sala do cenário que ainda não tem caminho; sem nenhuma alcançável, a resposta está nesta sala
      const alc = (id) => G.room && (id === G.room.id || CT.caminho(G.room.id, id, G));
      const sala = (aqui && salas.find((id) => !vis(id) && alc(id))) || (aqui ? G.room.id : null) || salas.find((id) => !vis(id) && alc(id)) || salas.find(alc) || salas.find((id) => !vis(id)) || salas[0];
      const st = V.ROTEIRO.steps.find((x) => x.n === S.step);
      return { missao: null, texto: st ? st.title : '', titulo: 'História', sala, tx: null, historia: true };
    }
    return null;
  };
  // 18/11 (jornada): o alvo da etapa é um mecanismo que pede uma peça (engrenagem...) que Zero ainda não pegou?
  // Então o guia aponta onde a peça ainda está (a engrenagem da Torre fica na plataforma da Ponte, fácil de passar reto).
  CT.pecaQueFalta = function (G, ge) {
    const S = G.S, R = V.ROOMS[ge.sala]; if (!R || ge.tx == null) return null;
    const m = R.entities.find((d) => d.type === 'mecanismo' && d.needs && !d.incomplete && Math.abs(d.tx - ge.tx) <= 2);
    if (!m || (S.mats[m.needs] || 0) >= (m.count || 1)) return null;
    if (m.adv != null && S.step > m.adv) return null;
    for (const id in V.ROOMS) for (const d of V.ROOMS[id].entities) {
      if (d.type === 'material' && d.mat === m.needs && !(S.picked && S.picked[d.id]) && (id === (G.room && G.room.id) || CT.caminho((G.room && G.room.id) || id, id, G)))
        return { sala: id, tx: d.tx, nome: (V.MATS[m.needs] && V.MATS[m.needs].name || m.needs).toLowerCase() };
    }
    return null;
  };
  // revela (nome, sem geografia) o destino de uma missão principal
  CT.revela = function (G, sala) { const C = CT.init(G.S); if (sala && !C.revelado[sala]) C.revelado[sala] = true; };
  // destino visto da sala atual: {x em px, rótulo} — o próprio alvo ou a passagem que leva a ele
  CT.destino = function (G) {
    const a = CT.alvo(G); if (!a || !G.room) return null;
    CT.revela(G, a.sala);
    if (a.sala === G.room.id) return { x: a.tx != null ? (a.tx + 0.5) * T : null, aqui: true, a };
    let p = CT.caminho(G.room.id, a.sala, G);
    if (!p || !p.length) {
      // 18/11 (jornada): sem caminho aberto, o guia leva até a primeira passagem ainda fechada no caminho (é lá que a
      // história destrava: a Rota Desviada da N15, a Sala dos Ecos da N31...), em vez de deixar o jogador sem rumo
      const t = CT.caminho(G.room.id, a.sala, G, true);
      const i = t ? t.findIndex((l) => !CT.aberta(G, l.e)) : -1;
      if (i < 0) return { x: null, aqui: false, a, semCaminho: true };
      const fech = t[i].e, sala = i === 0 ? G.room.id : t[i - 1].to, xf = fech.type === 'exit' ? (fech.tx + (fech.w || 1) / 2) * T : (fech.tx + 0.5) * T;
      if (i === 0) return { x: xf, aqui: true, a: Object.assign({}, a, { sala, tx: fech.tx }), fechada: true };
      p = t.slice(0, i); const e = p[0].e, x = e.type === 'exit' ? (e.tx + (e.w || 1) / 2) * T : (e.tx + 0.5) * T;
      return { x, aqui: false, a, passagem: e, prox: p[0].to, saltos: p.length, ateFechada: sala };
    }
    const e = p[0].e, x = e.type === 'exit' ? (e.tx + (e.w || 1) / 2) * T : (e.tx + 0.5) * T;
    return { x, aqui: false, a, passagem: e, prox: p[0].to, saltos: p.length };
  };

  // ---------- minimapa ----------
  CT.expandido = false;
  const caixa = (G) => {
    const Uu = U(), larga = CT.expandido, w = larga ? Math.min(720, V.W - 60) : 230, h = larga ? 200 : 74;
    if (larga) return { x: (V.W - w) / 2, y: 120, w, h };
    // embaixo da caixa do objetivo (52 px, ou 76 com missão obrigatória) e do rótulo de lugar do canto
    const S = G.S, ob = V.missoes && S && V.missoes.lista(S).some((x) => x.st === 'ativa' && x.d.obrig);
    const B = Uu && Uu.lugarObjetivo ? Uu.lugarObjetivo(346, ob ? 76 : 52) : { y: 14 };
    return { x: V.W - w - 14, y: (B.y || 14) + (ob ? 76 : 52) + 30, w, h };
  };
  CT.caixa = caixa;
  const giz = (ctx, a) => 'rgba(230,226,210,' + a + ')';
  CT.desenhaMini = function (ctx, G) {
    const S = G.S, R = G.room, P = G.player; if (!S || !R || !P || !CT.tem(S)) return;
    const g = CT.geo(R.id); if (!g) return;
    const b = caixa(G), pad = 8, iw = b.w - pad * 2, ih = b.h - (CT.expandido ? 46 : 28), ox = b.x + pad, oy = b.y + 20;
    ctx.save();
    ctx.fillStyle = 'rgba(18,24,20,0.78)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = giz(ctx, 0.35); ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    // a janela do minimapa: o andar inteiro quando cabe; senão, um trecho centrado em Zero
    const zx = (P.x + P.w / 2) / T, vis = CT.expandido ? Math.min(g.w, 160) : Math.min(g.w, 70);
    let x0 = Math.max(0, Math.min(g.w - vis, zx - vis / 2)); const esc = iw / vis, ey = ih / 9;
    const px = (tx) => ox + (tx - x0) * esc, py = (ty) => oy + (ty - 2.5) * ey;
    const c = S.carto && S.carto.salas[R.id] || [];
    // relevo descoberto (giz) e névoa no que ainda não foi visto
    ctx.beginPath(); let abriu = false;
    for (let x = Math.floor(x0); x < Math.min(g.w, x0 + vis + 1); x++) {
      const s = Math.floor(x / SET), y = py(g.topo[x]);
      if (!bit(c, s)) { abriu = false; ctx.fillStyle = 'rgba(120,130,120,0.12)'; ctx.fillRect(px(x), oy + 2, esc + 0.5, ih - 2); continue; }
      if (!abriu) { ctx.moveTo(px(x), y); abriu = true; } else ctx.lineTo(px(x), y); ctx.lineTo(px(x + 1), y);
    }
    ctx.strokeStyle = giz(ctx, 0.85); ctx.lineWidth = 1.6; ctx.stroke();
    // passagens e portas conhecidas
    for (const e of R.entities) {
      if (e.type === 'casa_venda' && CT.extraMini) { if (e.tx >= x0 - 1 && e.tx <= x0 + vis + 1 && bit(c, Math.floor(e.tx / SET))) CT.extraMini(ctx, G, e, px(e.tx + 0.5), py(e.ty != null ? e.ty : 10) - 3); continue; }   // casas (src/casas.js)
      if (!e.to || !(e.type === 'exit' || e.type === 'predio')) continue; if (e.tx < x0 - 1 || e.tx > x0 + vis + 1) continue; if (!bit(c, Math.floor(e.tx / SET))) continue;
      const xx = px(e.tx + 0.5), yy = py(e.ty != null ? e.ty : 10) - 3;
      ctx.fillStyle = e.type === 'exit' ? giz(ctx, 0.9) : 'rgba(200,170,110,0.9)';
      if (e.type === 'exit') { ctx.beginPath(); const d = e.tx < g.w / 2 ? -1 : 1; ctx.moveTo(xx + d * 5, yy); ctx.lineTo(xx - d * 2, yy - 4); ctx.lineTo(xx - d * 2, yy + 4); ctx.fill(); }
      else ctx.fillRect(xx - 2.5, yy - 6, 5, 7);
      if (CT.expandido) { ctx.font = '9px "Segoe UI", Arial'; ctx.textAlign = 'center'; ctx.fillStyle = giz(ctx, 0.75); const vi = (S.visitas && S.visitas[e.to]) || (S.visited && S.visited[e.to]); ctx.fillText(vi ? CT.nomeSala(e.to).replace(/^.*: /, '').slice(0, 22) : '?', xx, yy - 10); }
    }
    // bolinha amarela (missão principal)
    const t = G.time || 0; if (!CT._dc || t - CT._dc.t > 0.4 || CT._dc.sala !== R.id) CT._dc = { t, sala: R.id, d: CT.destino(G) }; const d = CT._dc.d;
    if (d && d.x != null) {
      const tx = d.x / T, fora = tx < x0 || tx > x0 + vis, xx = Math.max(ox + 3, Math.min(ox + iw - 3, px(tx))), yy = py(g.topo[Math.max(0, Math.min(g.w - 1, Math.round(tx)))] || 10) - 6;
      const a = 0.55 + 0.45 * Math.sin(t * 6);
      ctx.fillStyle = 'rgba(255,214,40,' + a + ')'; ctx.beginPath(); ctx.arc(xx, yy, fora ? 3 : 4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,40,' + a * 0.5 + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(xx, yy, 7 + 2 * Math.sin(t * 6), 0, 7); ctx.stroke();
      if (fora) { ctx.fillStyle = 'rgba(255,214,40,0.9)'; ctx.font = 'bold 10px "Segoe UI", Arial'; ctx.textAlign = tx < x0 ? 'left' : 'right'; ctx.fillText(tx < x0 ? '◀' : '▶', tx < x0 ? ox + 8 : ox + iw - 8, yy + 3); }
    }
    // Zero: a seta
    const zxp = px(zx), zyp = py((P.y + P.h) / T) - 5, f = P.face || 1;
    ctx.fillStyle = '#ff8a5a'; ctx.beginPath(); ctx.moveTo(zxp + f * 6, zyp); ctx.lineTo(zxp - f * 4, zyp - 4); ctx.lineTo(zxp - f * 2, zyp); ctx.lineTo(zxp - f * 4, zyp + 4); ctx.closePath(); ctx.fill();
    // nomes
    ctx.textAlign = 'left'; ctx.font = 'bold 10px "Segoe UI", Arial'; ctx.fillStyle = giz(ctx, 0.92);
    const reg = CT.nomeRegiao(R.scenario), sala = (R.name || '').replace(reg + ': ', '');
    ctx.fillText((reg && reg !== sala ? reg + ' · ' : '') + sala, b.x + 6, b.y + 13, b.w - 50);
    ctx.textAlign = 'right'; ctx.font = '10px "Segoe UI", Arial'; ctx.fillStyle = giz(ctx, 0.6); ctx.fillText(CT.pct(S, R.id) + '%', b.x + b.w - 6, b.y + 13);
    if (d && (CT.expandido || !d.aqui)) {
      ctx.textAlign = 'left'; ctx.font = '10px "Segoe UI", Arial'; ctx.fillStyle = 'rgba(255,214,40,0.95)';
      const txt = d.aqui ? '● ' + (d.a.texto || '') : d.semCaminho ? '● ' + CT.nomeSala(d.a.sala) : '● ' + CT.nomeSala(d.a.sala).replace(/^.*: /, '') + (d.passagem ? '  (siga: ' + CT.nomeSala(d.prox).replace(/^.*: /, '').slice(0, 26) + ')' : '');
      ctx.fillText(txt, b.x + 6, b.y + b.h - 6, b.w - 12);
    }
    if (CT.expandido) { ctx.textAlign = 'right'; ctx.fillStyle = giz(ctx, 0.5); ctx.font = '10px "Segoe UI", Arial'; ctx.fillText('B: reduzir', b.x + b.w - 6, b.y + b.h - 20); }
    ctx.restore();
  };
  CT.tem = (S) => !V.mapa || !V.mapa.tem || V.mapa.tem(S);

  // ---------- mapa completo de giz (substitui o desenho do Mapa de Rayden; a navegação continua a mesma) ----------
  function mapaGiz() {
    const Uu = U(), M = Uu && Uu.MENUS && Uu.MENUS.mapa, MP = V.mapa; if (!M || !MP || M._giz) return; M._giz = true;
    const draw0 = M.draw;
    M.draw = function (ctx, G, m, k) {
      const S = G.S, g = MP.grafo(), W = V.W, H = V.H, t = G.time || 0, aqui = G.room && G.room.scenario;
      const alvo = CT.alvo(G), cenAlvo = alvo && V.ROOMS[alvo.sala] ? V.ROOMS[alvo.sala].scenario : null;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, W, H);
      // a lousa: superfície escura com textura de giz apagado
      const X = 24, Y = 24, LW = W - 48, LH = H - 48;
      ctx.fillStyle = '#1d2621'; ctx.fillRect(X, Y, LW, LH);
      ctx.save(); ctx.globalAlpha = 0.07; for (let i = 0; i < 70; i++) { const yy = Y + ((i * 97) % LH), xx = X + ((i * 151) % LW); ctx.fillStyle = '#e8e4d0'; ctx.fillRect(xx, yy, 60 + (i * 37) % 160, 2); } ctx.restore();
      ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 8; ctx.strokeRect(X - 2, Y - 2, LW + 4, LH + 4);
      ctx.textAlign = 'left'; ctx.fillStyle = giz(ctx, 0.95); ctx.font = k.font(22, 'bold'); ctx.fillText('Mapa de Zero', X + 18, Y + 32);
      ctx.fillStyle = giz(ctx, 0.5); ctx.font = k.font(12); ctx.fillText('riscado a giz por onde ele passou · o que não foi andado fica em branco', X + 170, Y + 31);
      const area = { x: X + 18, y: Y + 50, w: Math.min(600, LW * 0.6), h: LH - 100 };
      const xy = (p) => ({ x: area.x + 30 + p.c * ((area.w - 60) / Math.max(1, g.ncol - 1)) + (p.r % 2 ? 12 : -12) * (g.ncol > 1 ? 1 : 0), y: area.y + 30 + (p.r + 0.5) * ((area.h - 46) / p.linhas) });
      // capítulos
      const CAP = { I: '6 anos', II: '7 anos', III: '8 anos', IV: '9 anos', V: '10 anos', FINAL: 'Coliseu' };
      for (const c of g.colunas) { const x0 = xy({ c: c.de, r: 0, linhas: 1 }).x, x1 = xy({ c: c.ate, r: 0, linhas: 1 }).x; ctx.fillStyle = giz(ctx, 0.45); ctx.font = k.font(11, 'bold'); ctx.textAlign = 'center'; ctx.fillText(CAP[c.cap] || c.cap, (x0 + x1) / 2, area.y + 12); }
      // caminhos (traço de giz tremido)
      for (const [a, b] of g.lig) {
        const va = MP.visivel(S, a), vb = MP.visivel(S, b); if (!va || !vb || (va < 2 && vb < 2)) continue;
        const pa = xy(g.pos[a]), pb = xy(g.pos[b]); ctx.strokeStyle = giz(ctx, va === 2 && vb === 2 ? 0.55 : 0.18); ctx.lineWidth = 2; ctx.setLineDash(va === 2 && vb === 2 ? [] : [3, 5]);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); const mx = (pa.x + pb.x) / 2 + ((a * 7) % 5 - 2), my = (pa.y + pb.y) / 2 + ((b * 5) % 5 - 2); ctx.quadraticCurveTo(mx, my, pb.x, pb.y); ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const n of g.nos) {
        const v = MP.visivel(S, n), rev = CT.salasDe(n).some((id) => S.carto && S.carto.revelado[id]); if (!v && !rev) continue;
        const p = xy(g.pos[n]), sel = n === m.sel, pc = CT.pctRegiao(S, n);
        if (v === 2) { ctx.strokeStyle = giz(ctx, 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, sel ? 8 : 6, 0, 7); ctx.stroke(); ctx.fillStyle = giz(ctx, 0.25 + 0.6 * pc / 100); ctx.beginPath(); ctx.arc(p.x, p.y, (sel ? 8 : 6) * Math.max(0.2, pc / 100), 0, 7); ctx.fill(); }
        else { ctx.strokeStyle = giz(ctx, 0.35); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = giz(ctx, 0.5); ctx.font = k.font(10, 'bold'); ctx.textAlign = 'center'; ctx.fillText('?', p.x, p.y + 3.5); }
        if (n === aqui) { ctx.fillStyle = '#ff8a5a'; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - 14); ctx.lineTo(p.x + 4, p.y - 14); ctx.lineTo(p.x, p.y - 8); ctx.fill(); }
        if (n === cenAlvo) { const a = 0.5 + 0.5 * Math.sin(t * 6); ctx.fillStyle = 'rgba(255,214,40,' + a + ')'; ctx.beginPath(); ctx.arc(p.x + 11, p.y - 7, 4, 0, 7); ctx.fill(); }
        if (sel || n === aqui || n === cenAlvo) { ctx.textAlign = 'left'; ctx.font = k.font(11, sel ? 'bold' : ''); ctx.fillStyle = giz(ctx, 0.9); ctx.fillText((v === 2 || rev ? CT.nomeRegiao(n) : '?'), p.x + 12, p.y + 4); }
        if (CT.extraNo && (v === 2 || rev)) CT.extraNo(ctx, G, n, p);     // casas à venda / suas (src/casas.js)
        if (v && MP.toqueNo) MP.toqueNo(k, m, n, p);     // toque no ponto escolhe a região (as mesmas que as setas alcançam)
      }
      // painel: região escolhida, andares e percentuais
      const px = area.x + area.w + 26, pw = X + LW - 18 - px; let y = area.y + 6;
      const v = MP.visivel(S, m.sel), rev = CT.salasDe(m.sel).some((id) => S.carto && S.carto.revelado[id]);
      ctx.textAlign = 'left'; ctx.fillStyle = giz(ctx, 0.95); ctx.font = k.font(16, 'bold');
      for (const l of k.wrap(ctx, v === 2 || rev ? CT.nomeRegiao(m.sel) : 'Região desconhecida', pw).slice(0, 2)) { ctx.fillText(l, px, y + 12); y += 20; }
      if (v === 2) { const pc = CT.pctRegiao(S, m.sel); ctx.font = k.font(12); ctx.fillStyle = giz(ctx, 0.7); ctx.fillText('Exploração: ' + pc + '% · ' + CT.estadoTexto(pc), px, y + 10); y += 22; }
      else if (rev) { ctx.font = k.font(12); ctx.fillStyle = 'rgba(255,214,40,0.85)'; ctx.fillText('Apresentada por uma missão. Ainda não explorada.', px, y + 10); y += 22; }
      const salas = CT.salasDe(m.sel).filter((id) => (S.visitas && S.visitas[id]) || (S.visited && S.visited[id]) || (S.carto && S.carto.revelado[id]));
      ctx.font = k.font(12);
      for (const id of salas) {
        if (y > area.y + area.h - 70) { ctx.fillText('…', px, y + 8); break; }
        const vi = (S.visitas && S.visitas[id]) || (S.visited && S.visited[id]), pc = vi ? CT.pct(S, id) : 0, nome = CT.nomeSala(id).replace(CT.nomeRegiao(m.sel) + ': ', '');
        ctx.fillStyle = alvo && alvo.sala === id ? 'rgba(255,214,40,0.95)' : G.room && G.room.id === id ? '#ffb08a' : giz(ctx, vi ? 0.8 : 0.45);
        ctx.fillText((vi ? '' : '? ') + nome.slice(0, 34), px, y + 10);
        ctx.textAlign = 'right'; ctx.fillText(vi ? pc + '%' : '—', px + pw, y + 10); ctx.textAlign = 'left';
        ctx.strokeStyle = giz(ctx, 0.25); ctx.beginPath(); ctx.moveTo(px, y + 14); ctx.lineTo(px + pw * pc / 100, y + 14); ctx.stroke(); y += 19;
      }
      if (CT.extraPainel && v === 2) y = CT.extraPainel(ctx, G, m.sel, px, y + 4, pw, k);     // casas da região (src/casas.js)
      // objetivo principal
      y = Math.max(y + 10, area.y + area.h - 52);
      if (alvo) { ctx.fillStyle = 'rgba(255,214,40,0.95)'; ctx.font = k.font(12, 'bold'); ctx.fillText('● ' + (alvo.titulo || '').slice(0, 48), px, y); ctx.font = k.font(11); ctx.fillStyle = giz(ctx, 0.75); for (const l of k.wrap(ctx, (alvo.texto || '') + ' — ' + CT.nomeSala(alvo.sala), pw).slice(0, 2)) { y += 15; ctx.fillText(l, px, y); } }
      ctx.textAlign = 'left'; ctx.font = k.font(11); ctx.fillStyle = giz(ctx, 0.5);
      ctx.fillText('▼ Zero    ● próximo objetivo principal    ○ região (o giz enche com a exploração)    ? desconhecida    casa vermelha: à venda · verde: sua', X + 18, Y + LH - 34, LW - 36);
      ctx.fillText(k.toque() ? 'Toque numa região para escolher · ☰ ou Fechar fecha' : '← → ↑ ↓ escolher região · B minimapa ampliado · N ou Esc fechar', X + 18, Y + LH - 16);
      if (k.toque()) k.botao(ctx, X + LW - 138, Y + LH - 50, 120, 34, 'Fechar', () => k.pulso('pause'), { fonte: 14 });
      void draw0;
    };
  }

  // ---------- memória contra a morte: o que foi explorado não volta ----------
  CT.memo = null;
  function guardaMemo(S) { if (S && S.carto) CT.memo = JSON.parse(JSON.stringify(S.carto)); }
  CT.junta = function (S) {
    const C = CT.init(S), M = CT.memo; if (!M || M.id !== C.id) return;
    for (const id in M.salas) { const a = C.salas[id] || (C.salas[id] = []), b = M.salas[id]; for (let i = 0; i < b.length; i++) { while (a.length <= i) a.push(0); a[i] = (a[i] | b[i]) >>> 0; } }
    for (const id in M.revelado) C.revelado[id] = true;
  };

  CT.instala = function () {
    const G = V.game; if (!G || CT._ok) return; CT._ok = true;
    const In = I(); if (In && In.map && !In.map.minimapa) { In.map.minimapa = ['KeyB']; if (!In.actions.includes('minimapa')) In.actions.push('minimapa'); }
    mapaGiz();
    const Uu = U(); if (Uu && Uu.draw) { const d0 = Uu.draw; Uu.draw = function (ctx, G2) { const r = d0.apply(this, arguments); try { if (G2.scene === 'play' && !G2.menu && G2.room) CT.desenhaMini(ctx, G2); } catch (e) { console.error(e); } return r; }; }
    let acc = 0;
    const up = G.update;
    G.update = function (dt) {
      const r = up.apply(this, arguments);
      try {
        if (G.scene === 'play' && G.S && G.room) {
          acc += dt; if (acc > 0.25) { acc = 0; CT.marca(G); if (CT._sujo) { CT._sujo = false; guardaMemo(G.S); } }
          const In2 = I(); if (In2 && In2.pressed && In2.pressed('minimapa') && !G.menu && !G.dialog) { In2.consume('minimapa'); CT.expandido = !CT.expandido; if (V.audio) V.audio.play('ui'); }
        }
      } catch (e) { console.error(e); }
      return r;
    };
    // toque: tocar no minimapa amplia/reduz
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pointerdown', (ev) => {
      try { const Gg = V.game; if (!Gg || Gg.scene !== 'play' || Gg.menu || Gg.dialog) return; const cv = document.querySelector('canvas'); if (!cv) return; const r = cv.getBoundingClientRect();
        const x = (ev.clientX - r.left) * V.W / r.width, y = (ev.clientY - r.top) * V.H / r.height, b = caixa(Gg);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { CT.expandido = !CT.expandido; ev.stopPropagation && ev.stopPropagation(); } } catch (e) { /* */ }
    }, true);
    // ao carregar (ou recarregar depois da morte) o mesmo jogo, soma o que a sessão já tinha explorado
    if (V.estado) V.estado.on('entrou', (G2) => { CT.init(G2.S); CT.junta(G2.S); });
    const ng = G.newGame; if (ng) G.newGame = function () { CT.memo = null; return ng.apply(this, arguments); };
  };
})((window.V = window.V || {}));
