(function (V) {
  'use strict';
  // Vida urbana: identidade, família, histórias e memória dos figurantes (dados em data/vida_urbana.js).
  // Liga-se aos ganchos de src/rotinas.js:
  //  - aoEntrar: forma as famílias da sala;
  //  - decideExtra: a criança segue o pai ou a mãe, e a casa se reúne no descanso;
  //  - parPreferido e linhasDe: parentes conversam entre si, com falas próprias.
  // Os figurantes nunca têm [E] (não roubam a fala dos NPCs da história). Falam em balão quando Zero passa perto:
  //  - reconhecem Zero, conforme o progresso dele e quantas vezes já o viram;
  //  - contam a própria história (uma por visita).
  // Com Zero perto, aparece o nome do morador, o papel na família e a casa.
  const D = () => V.VIDA_URBANA;
  const VU = (V.vidaUrbana = {});
  const T = V.TILE || 48;
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pega = (L, k) => L[k % L.length];

  // ---------- casas novas (dados → salas) ----------
  VU.montaCasas = function () {
    const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche, F = V.FIGURANTES; if (!R || !grid || !F) return;
    for (const c of D().casas) {
      const fora = R[c.sala]; if (!fora || R[c.id]) continue;
      const w = 30, g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1);
      R[c.id] = { id: c.id, name: c.nome, scenario: fora.scenario, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', tiles: 'residencia', wind: 0, dark: 0.32,
        audio: 'interiores', safe: true, casaDe: c.familia, spawns: { de_fora: { tx: 3, ty: 10, face: 1 } },
        entities: [
          { type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: c.sala, spawn: 'de_' + c.id, label: 'Sair' },
          { type: 'movel', peca: 'fachada_parede_lareira_01', tx: 16, ty: 10, h: 250 },
          { type: 'movel', peca: 'mobilia_mesa_01', tx: 13, ty: 10, h: 50 }, { type: 'movel', peca: 'mobilia_cadeira_01', tx: 10, ty: 10, h: 58 },
          { type: 'movel', peca: 'mobilia_banco_01', tx: 21, ty: 10, h: 40 },
          { type: 'fogueira', id: 'lareira_' + c.id, tx: 16, ty: 10 },
        ] };
      // a porta na rua: a casa que era só fachada passa a abrir
      // a porta na rua: uma casa que era só fachada passa a abrir; se não houver, uma casa nova num trecho livre
      let porta = fora.entities.find((e) => e.type === 'casa' && e.tx === c.tx && !e.to && !e.locked);
      if (porta) Object.assign(porta, { id: 'porta_' + c.id, to: c.id, spawn: 'de_fora', label: c.nome });
      else {
        const livre = (tx) => tx > 4 && tx < fora.w - 6 && !fora.entities.some((e) => e.tx != null && e.type !== 'exit' && Math.abs(e.tx - tx) < (/casa|predio|movel/.test(e.type) ? 6.5 : 3))
          && !Object.values(fora.spawns || {}).some((sp) => Math.abs(sp.tx - tx) < 3);
        let tx = c.tx; for (let d2 = 0; d2 < 2 * fora.w && !livre(tx); d2++) tx = c.tx + (d2 % 2 ? -1 : 1) * Math.ceil((d2 + 1) / 2);
        if (!livre(tx)) continue;
        porta = { type: 'casa', id: 'porta_' + c.id, tx, ty: 10, w: 4, style: h32(c.id) % 2, to: c.id, spawn: 'de_fora', label: c.nome };
        fora.entities.push(porta);
      }
      fora.spawns['de_' + c.id] = { tx: porta.tx, ty: 10, face: 1 };
      const EL = { pai: ['fazendeiro', 'ajudante_fazenda', 'jovem_aldeao', 'senhor_aldeia'], mae: ['mulher_aldea'], filho: ['garoto'], filha: ['garota'], avo: ['velho_aldeao'], avo_f: ['mercadora_pocoes'] };
      F.salas[c.id] = { gente: c.gente.map((g2, j) => { const l = EL[g2.papel] || EL.pai; return Object.assign({ emCasa: true, familia: c.familia, elenco: l[(h32(c.id) + j) % l.length] }, g2); }) };
    }
  };

  // ---------- identidade e família ----------
  function spriteDe(e) { const E = V.ELENCO || {}; return (e.vis && e.vis.elenco0 && E[e.vis.elenco0] && E[e.vis.elenco0].sprite) || (e.vis && (e.vis.elenco ? (E[e.vis.elenco] || {}).sprite : (e.vis.spr || '').split('~')[0])) || ''; }
  VU.identidade = function (G, e, i) {
    const d = D(), sp = spriteDe(e), sala = G.room.id, hh = h32(sala + ':' + i + ':' + e.ocup);
    const crianca = d.crianca.test(sp), fem = d.fem.test(sp), idoso = d.idoso.test(sp);
    const nome = crianca ? pega(fem ? d.nomes.menina : d.nomes.menino, hh) : pega(fem ? d.nomes.m : d.nomes.h, hh);
    return { nome, fem, crianca, idoso, sp, id: sala + ':' + i };
  };
  // forma as casas da sala: casas explícitas (cfg.familia) e, na rua, casais e filhos pelo vizinho mais perto
  VU.formaFamilias = function (G, figs) {
    const d = D(), civis = figs.filter((e) => !e.soldado);
    for (const e of civis) { e.idv = VU.identidade(G, e, figs.indexOf(e)); e.fam = null; }
    const casas = {};
    const nova = (sob) => ({ sobrenome: sob, membros: [] });
    for (const e of civis) if (e.cfg && e.cfg.familia) {
      const f = (casas[e.cfg.familia] = casas[e.cfg.familia] || nova(e.cfg.familia)); f.membros.push(e); e.fam = f; e.papel = e.cfg.papel;
      const fem = /mae|filha|avo_f/.test(e.papel), cr = /filh/.test(e.papel), hh = h32(G.room.id + ':' + figs.indexOf(e));
      e.idv.fem = fem; e.idv.crianca = cr; e.idv.nome = cr ? pega(fem ? d.nomes.menina : d.nomes.menino, hh) : pega(fem ? d.nomes.m : d.nomes.h, hh);
    }
    const soltos = civis.filter((e) => !e.fam), adultos = soltos.filter((e) => !e.idv.crianca), kids = soltos.filter((e) => e.idv.crianca);
    let k = h32(G.room.id);
    // casais: um homem e uma mulher adultos (até acabar); quem sobrar mora sozinho
    const H = adultos.filter((e) => !e.idv.fem), M = adultos.filter((e) => e.idv.fem), fams = [];
    while (H.length && M.length) { const f = nova(pega(d.sobrenomes, k++)); const a = H.shift(), b = M.shift(); f.membros.push(a, b); a.papel = 'pai'; b.papel = 'mae'; a.fam = b.fam = f; fams.push(f); }
    for (const e of [...H, ...M]) { const f = nova(pega(d.sobrenomes, k++)); f.membros.push(e); e.fam = f; e.papel = e.idv.idoso ? (e.idv.fem ? 'avo_f' : 'avo') : e.idv.fem ? 'mae' : 'pai'; fams.push(f); }
    kids.forEach((c, j) => { const f = fams.length ? fams[j % fams.length] : nova(pega(d.sobrenomes, k++)); f.membros.push(c); c.fam = f; c.papel = c.idv.fem ? 'filha' : 'filho'; });
    for (const e of civis) {
      if (!e.papel) e.papel = e.idv.crianca ? (e.idv.fem ? 'filha' : 'filho') : e.idv.idoso ? (e.idv.fem ? 'avo_f' : 'avo') : e.idv.fem ? 'mae' : 'pai';
      e.nomeCompleto = e.idv.nome + ' ' + (e.fam ? 'dos ' + e.fam.sobrenome : '');
      e.def = { name: e.nomeCompleto };
    }
    // âncora da casa na sala (onde a família se reúne)
    for (const f of new Set(civis.map((e) => e.fam))) if (f) f.ancora = null;
  };
  const PAPEL = { pai: 'pai', mae: 'mãe', filho: 'filho', filha: 'filha', avo: 'avô', avo_f: 'avó' };
  VU.rotulo = (e) => e.nomeCompleto ? e.idv.nome + ' · ' + (PAPEL[e.papel] || '') + (e.fam ? ' · família ' + e.fam.sobrenome : '') : null;
  const adultoDe = (e) => e.fam && e.fam.membros.find((o) => o !== e && !o.idv.crianca && !o.dentro && !o.medo);

  // ---------- ganchos de src/rotinas.js ----------
  VU.decideExtra = function (e, G, at) {
    if (e.soldado || !e.fam || e.medo || e.conv) return false;
    // criança na rua: anda perto do pai ou da mãe (e entra com eles)
    if (e.idv.crianca && (at === 'rua' || at === 'trabalho' || at === 'descanso')) {
      const p = adultoDe(e);
      if (p) {
        if (p.dentro && e.pts.portas.length) { e.act = 'entrar'; e.alvo = p.portaDe ? p.portaDe.x : p.x; e.portaAlvo = p.portaDe || null; return true; }
        const lado = (h32(e.idv.id) % 2 ? 1 : -1) * (40 + (h32(e.idv.id) % 30));
        const alvo = V.clamp(p.x + lado + (p.alvo != null ? Math.sign(p.alvo - p.x) * 30 : 0), e.tr.x0, e.tr.x1);
        if (Math.abs(alvo - e.x) > 26) { e.act = 'segue'; e.alvo = alvo; e.fazT = 0; return true; }
        if (Math.random() < 0.2) { e.act = 'segue'; e.pausa = 1 + Math.random(); return true; }
        return true;
      }
    }
    // descanso (fim do dia) e casa: a família se junta no mesmo lugar
    if (at === 'descanso' && e.fam.membros.length > 1) {
      const f = e.fam;
      if (f.ancora == null) { const fx = (e.pts.trab.fogueira || e.pts.trab.cooking || [e.x])[0]; f.ancora = V.clamp(fx + ((h32(f.sobrenome) % 200) - 100), e.tr.x0 + 30, e.tr.x1 - 30); }
      const j = f.membros.indexOf(e), x = V.clamp(f.ancora + (j - (f.membros.length - 1) / 2) * 46, e.tr.x0, e.tr.x1);
      if (Math.abs(e.x - x) > 12) { e.act = 'descanso'; e.alvo = x; e.fazT = 20; return true; }
      e.act = 'descanso'; e.face = f.ancora > e.x ? 1 : -1; e.fazT = 12;
      if (Math.random() < 0.18) { const c = f.membros.find((o) => o !== e && !o.conv && !o.dentro && Math.abs(o.x - e.x) < 200); if (c) return false; }   // deixa a conversa acontecer
      return true;
    }
    return false;
  };
  VU.parPreferido = function (e, livres) {
    if (!e.fam) return null;
    const parente = livres.find((o) => o.fam === e.fam);
    if (parente && Math.random() < 0.7) return parente;
    return null;
  };
  VU.linhasDe = function (a, b, G) {
    const d = D(); if (!a.fam || a.fam !== b.fam) return null;
    const pa = a.papel, pb = b.papel, k = Math.floor(Math.random() * 1000);
    const pais = (p) => p === 'pai' || p === 'mae', filhos = (p) => p === 'filho' || p === 'filha', avos = (p) => p === 'avo' || p === 'avo_f';
    if (G.room.casaDe && Math.random() < 0.35) return [pega(d.reuniao, k), pega(d.reuniao, k + 1)];
    if (pais(pa) && pais(pb)) return pega(d.casal, k);
    if (pais(pa) && filhos(pb)) return pega(d.paisFilhos, k);
    if (filhos(pa) && pais(pb)) return pega(d.paisFilhos, k).slice().reverse();
    if (filhos(pa) && filhos(pb)) return pega(d.irmaos, k);
    if (avos(pb) && filhos(pa)) return pega(d.avos, k);
    if (avos(pa) && filhos(pb)) return pega(d.avos, k).slice().reverse();
    return pega(d.casal, k);
  };

  // ---------- memória e falas com Zero ----------
  VU.conhecidos = (S) => ((S.mundo = S.mundo || {}).conhecidos = S.mundo.conhecidos || {});
  VU.saudacao = function (G, e) {
    const d = D().reconhece, S = G.S, mem = VU.conhecidos(S), n = mem[e.idv.id] || 0, k = h32(e.idv.id) + n;
    if (e.idv.crianca && n % 2 === 0) return pega(d.crianca, k);
    const cl = V.classeZero ? V.classeZero(G) : S.classe;
    if (n >= 1 && d.classe[cl] && k % 3 === 0) return d.classe[cl];
    const niv = d.nivel.filter(([l]) => (S.level || 1) >= l).pop();
    if (niv && k % 2 === 0) return niv[1];
    return pega(n === 0 ? d.primeira : n < 3 ? d.deNovo : d.amigo, k);
  };
  VU.historia = (e) => { const L = D().historias[e.ocup] || D().historias.viajante; return pega(L, h32(e.idv.id + ':h')); };
  let acum = 0;
  VU.update = function (dt, G) {
    if (!G || G.scene !== 'play' || G.dialog || G.menu || !V.rotinas || !V.vida) return;
    acum += dt; if (acum < 0.4) return; acum = 0;
    const P = G.player; if (!P) return; const px = P.x + P.w / 2, mem = VU.conhecidos(G.S);
    for (const e of V.rotinas.figurantes()) {
      if (!e.idv || e.dentro || e.medo || e.conv || e.luta || e.porta > 0) continue;
      const dist = Math.abs(e.x - px);
      if (dist < 150 && Math.abs(e.y - (P.y + P.h)) < 120) {
        if (!e._viu) {        // primeira vez nesta visita: cumprimenta e lembra
          e._viu = true; e._falaZ = G.time;
          V.vida.fala(G, e, VU.saudacao(G, e), 3.2); e.falando = 3; e.face = px > e.x ? 1 : -1; e.pausa = Math.max(e.pausa || 0, 1.2);
          mem[e.idv.id] = (mem[e.idv.id] || 0) + 1;
        } else if (!e._contou && G.time - e._falaZ > 6) {     // mais um tempo perto: conta a própria história
          e._contou = true; e._falaZ = G.time;
          V.vida.fala(G, e, VU.historia(e), 4.2); e.falando = 4; e.face = px > e.x ? 1 : -1; e.pausa = Math.max(e.pausa || 0, 2);
        }
      }
    }
  };
  // nome sobre a cabeça quando Zero está perto
  VU.desenhaNomes = function (ctx, cam, G) {
    if (!G || G.scene !== 'play' || G.menu || G.dialog || !V.rotinas) return;
    const P = G.player; if (!P) return; const px = P.x + P.w / 2;
    ctx.save(); ctx.font = '11px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center';
    for (const e of V.rotinas.figurantes()) {
      if (!(e.idv || e.nomeSoldado) || e.dentro || e.porta > 0) continue;
      const dist = Math.abs(e.x - px); if (dist > 130) continue;
      const tx = VU.rotulo(e); if (!tx) continue;
      if (V.vida.baloes.some((b) => b.ent === e)) continue;          // o balão já está ali
      const x = Math.round(e.x - cam.x), y = Math.round(e.y - cam.y - (e.altura || 112) + 6);
      ctx.globalAlpha = Math.min(1, (130 - dist) / 40) * 0.9;
      const w = ctx.measureText(tx).width + 10;
      ctx.fillStyle = 'rgba(10,8,6,0.55)'; ctx.fillRect(x - w / 2, y - 13, w, 16);
      ctx.fillStyle = '#d8c79c'; ctx.fillText(tx, x, y);
    }
    ctx.restore();
  };

  // lâmina cravada no chão (Cemitério das Lâminas, data/regioes_vizinhas.js): ícone da arma (assets/armas, cabo à
  // esquerda e ponta à direita) girado 90° para a ponta entrar na terra, com um montinho em volta
  const imgsArma = {};
  if (V.KINDS) V.KINDS.lamina_cravada = {
    make(d) { return { id: d.id, arma: d.arma, x: (d.tx + 0.5) * T, y: d.ty * T, inc: ((h32(d.id) % 15) - 7) * 0.02, h: 64 + (h32(d.id + 'h') % 26) }; },
    update() {},
    draw(ctx, cam) {
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); if (x < -80 || x > V.W + 80) return;
      let im = imgsArma[this.arma]; if (!im) { im = imgsArma[this.arma] = new Image(); im.src = 'assets/armas/' + this.arma + '.png'; }
      if (im.naturalWidth) {
        const L = this.h, k = L / im.naturalWidth, a = im.naturalHeight * k;
        ctx.save(); ctx.translate(x, y + 8); ctx.rotate(Math.PI / 2 + this.inc); ctx.filter = 'brightness(0.8) sepia(0.25)';
        ctx.drawImage(im, -L, -a / 2, L, a); ctx.restore();
      }
      ctx.fillStyle = 'rgba(60,46,32,0.9)'; ctx.beginPath(); ctx.ellipse(x, y, 13, 4, 0, Math.PI, 0); ctx.fill();
    },
  };
  VU.montaCasas();
  VU.instala = function () {
    if (VU._ok) return; VU._ok = true;
    const RT = V.rotinas; if (!RT) return;
    RT.aoEntrar = (G, figs) => VU.formaFamilias(G, figs);
    RT.decideExtra = VU.decideExtra; RT.parPreferido = VU.parPreferido; RT.linhasDe = VU.linhasDe;
    const G = V.game, up = G.update;
    G.update = function (dt) { const r = up.apply(this, arguments); try { if (!(V.carregando && V.carregando.bloqueia())) VU.update(dt, G); } catch (e) { console.error(e); } return r; };
    if (V.vida && V.vida.drawBaloes) { const db = V.vida.drawBaloes; V.vida.drawBaloes = function (ctx, cam, G2) { try { VU.desenhaNomes(ctx, cam, G2 || V.game); } catch (e) { /* */ } return db.apply(this, arguments); }; }
  };
})((window.V = window.V || {}));
