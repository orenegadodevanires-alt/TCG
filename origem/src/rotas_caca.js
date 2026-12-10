// Rotas de Caça do Oeste e do Leste (1.6.0, data/regioes_vizinhas.js):
//   - ao entrar num andar, uma faixa grande "ÁREA DE CAÇA DO OESTE — Andar N" (ou o nome do vilarejo) e um rótulo
//     pequeno fixo no canto enquanto Zero estiver na rota;
//   - os materiais da rota que caem dos monstros vão para os materiais (S.mats), não para a bolsa, e são recolhidos
//     só de encostar: numa rota de muitos monstros, parar para apertar [E] em cada um seria castigo.
(function (V) {
  'use strict';
  const RC = (V.rotasCaca = {});
  RC.MATS = () => Object.keys(V.MATS || {}).filter((k) => (V.ITEMS[k] || {}).mat && (V.ITEMS[k] || {}).valor === 6);
  RC.info = (G) => (G && G.room && G.room.rota) || null;
  RC.titulo = (r) => (r.tipo === 'caca' ? r.titulo.toUpperCase() : r.titulo.toUpperCase());
  RC.sub = (r) => (r.tipo === 'centro' ? 'Centro comercial · ' + r.nome : r.tipo === 'caca' ? 'Andar ' + r.andar + ' · ' + r.nome.replace(/^Andar \d+ — /, '') : r.tipo === 'vila' ? 'Andar ' + r.andar + ' do vilarejo · ' + r.nome : r.nome);
  RC.ultimo = null;

  const TITULO_CLA = { boamek: 'CLÃ BOAMEK', onsep: 'CLÃ ONSEP', vanires: 'CASA REAL DE VANIRES', koani: 'CLÃ KOANI', vanberk: 'CLÃ VANBERK', fozag: 'CLÃ FOZAG', ordem: 'ORDEM DOS SICÁRIOS' };
  RC.entra = function (G) {
    const fz = G.room && G.room.fortaleza;
    if (fz && fz.hub && RC.ultimo !== G.room.id) { RC.ultimo = G.room.id; G.card(TITULO_CLA[fz.cla] || fz.nome, fz.nome, G.room.id); G.S.flags['visitou_' + fz.cla] = true; return; }
    const r = RC.info(G); if (!r || r.tipo === 'casa' || r.tipo === 'loja') { if (!r) RC.ultimo = null; return; }
    const k = G.room.id; if (RC.ultimo === k) return; RC.ultimo = k;
    G.card(RC.titulo(r), RC.sub(r), G.room.id);
    const S = G.S; S.flags['rota_' + k] = true;
  };

  // material da rota: vai para S.mats (pegar com [E] ou só encostar)
  const ehMat = (id) => { const d = V.itemDef(id); return !!(d && d.mat && V.MATS && V.MATS[id]); };
  RC.recolhe = function (G, ent) {
    const S = G.S; S.mats = S.mats || {}; S.mats[ent.item] = (S.mats[ent.item] || 0) + 1; ent.gone = true;
    if (!ent.drop) S.picked[ent.id] = true;
    G.toast(V.MATS[ent.item].name + ' (' + S.mats[ent.item] + ')'); if (V.audio) V.audio.play('pickup');
  };
  RC.update = function (G) {
    if (!RC.info(G) || !G.player || !G.ents) return;
    const P = G.player, px = P.x + P.w / 2, py = P.y + P.h;
    for (const e of G.ents) if (e.kind === 'item' && !e.gone && e.drop && ehMat(e.item) && Math.abs(e.x - px) < 34 && Math.abs(e.y - py) < 70) RC.recolhe(G, e);
  };

  RC.desenha = function (ctx, G) {
    const r = RC.info(G), fz = G.room && G.room.fortaleza; if ((!r && !fz) || G.scene !== 'play' || G.menu) return;
    const txt = !r ? G.room.name : r.tipo === 'caca' ? r.titulo + ' · Andar ' + r.andar : r.tipo === 'vila' ? r.titulo + ' · ' + r.nome : r.titulo + ' · ' + r.nome;
    ctx.save(); ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'right';
    const W = V.W, w = ctx.measureText(txt).width + 22;
    ctx.fillStyle = 'rgba(16,12,8,0.62)'; ctx.fillRect(W - w - 14, 74, w, 26);
    ctx.fillStyle = !r ? '#d8c8f0' : r.tipo === 'caca' ? '#e0b070' : '#cfd9b0'; ctx.fillText(txt, W - 25, 92); ctx.restore();
  };

  // easter eggs (V.OVOS, data/regioes_vizinhas.js): achar um conta no contador de segredos, sem explicar nada
  RC.ovos = (S) => (V.OVOS || []).filter((k) => S.flags[k]).length;
  RC.achou = function (G, id) { const n = RC.ovos(G.S), t = (V.OVOS || []).length; G.toast('Segredo encontrado · ' + n + ' de ' + t); if (V.audio) V.audio.play('save'); };

  // opiniões dos moradores das rotas (V.OPINIOES): heróis ou vilões? Cada um com a sua, por papel na família
  const h32 = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // ---------- moradores (data/moradores_rotas.js): gente com nome, casa e vida própria ----------
  // De dia (9h às 17h) parte da vila vai ao centro comercial; à noite (19h à 1h) parte vai à taverna. Quem saiu
  // não está em casa. A escolha muda a cada dia (sorteio fixo pelo dia e pelo nome), então a vila nunca é igual.
  const EL = { pai: ['fazendeiro', 'ajudante_fazenda', 'jovem_aldeao', 'senhor_aldeia'], mae: ['mulher_aldea'], filho: ['garoto'], filha: ['garota'], avo: ['velho_aldeao'], avo_f: ['mercadora_pocoes'] };
  RC.hora = (S) => (V.mundo && S ? V.mundo.hora(S).h : 12);
  RC.fora = function (S, cid, p) {   // onde a pessoa está agora: 'centro', 'taverna' ou null (em casa)
    const h = RC.hora(S), dia = (S && S.dia) || 1, sorte = h32(cid + ':' + p.nome + ':' + dia);
    if (/c/.test(p.vai) && h >= 9 && h < 17 && sorte % 3 === 0) return 'centro';
    if (/t/.test(p.vai) && (h >= 19 || h < 1) && sorte % 2 === 0) return 'taverna';
    return null;
  };
  const famDe = (cid) => { const R = V.ROOMS[cid]; return (R && R.familia) || (R && R.name) || cid; };
  const sobre = (f) => (/^d[aoe]s? /.test(f) ? ' ' + f : ' dos ' + f);
  const cfgDe = (cid, p, j, emCasa) => ({ o: p.o, papel: p.papel, familia: famDe(cid), nome: p.nome, casa: cid, vida: p.vida, emCasa, elenco: EL[p.papel][(h32(cid) + j) % EL[p.papel].length] });
  RC.genteDaCasa = function (S, cid) { return (V.MORADORES[cid] || []).map((p, j) => [p, j]).filter(([p]) => !RC.fora(S, cid, p)).map(([p, j]) => cfgDe(cid, p, j, true)); };
  RC.genteFora = function (S, lado, onde) {
    const pre = lado === 'oeste' ? 'rw_' : 're_', out = [];
    for (const cid in V.MORADORES) if (cid.startsWith(pre)) V.MORADORES[cid].forEach((p, j) => { if (RC.fora(S, cid, p) === onde) out.push(cfgDe(cid, p, j, false)); });
    return out;
  };
  RC.ligaMoradores = function () {
    const F = V.FIGURANTES, R = V.ROOMS; if (!F || !V.MORADORES || RC._mor) return; RC._mor = true;
    const S = () => V.game && V.game.S;
    for (const cid in V.MORADORES) if (R[cid]) Object.defineProperty(F.salas, cid, { configurable: true, enumerable: true, get: () => ({ gente: RC.genteDaCasa(S(), cid) }) });
    for (const id in R) {
      const rr = R[id].rota; if (!rr) continue;
      if (rr.tipo === 'centro') { const base = (F.salas[id] && F.salas[id].gente) || []; Object.defineProperty(F.salas, id, { configurable: true, enumerable: true, get: () => ({ gente: base.concat(RC.genteFora(S(), rr.lado, 'centro')) }) }); }
      if (R[id].taverna) Object.defineProperty(F.salas, id, { configurable: true, enumerable: true, get: () => ({ gente: [{ o: 'viajante' }, { o: 'mascate' }].concat(RC.genteFora(S(), rr.lado, 'taverna')) }) });
    }
  };
  // nome próprio, identidade estável (a memória de Zero vale em qualquer sala) e "mora em..."
  RC.batiza = function (G, figs) {
    for (const e of figs) {
      const c = e.cfg; if (!c || !c.nome || !e.idv) continue;
      e.idv.nome = c.nome; e.idv.id = 'mor:' + c.casa + ':' + c.nome;
      e.nomeCompleto = c.nome + (e.fam ? sobre(e.fam.sobrenome) : ''); e.def = { name: e.nomeCompleto };
    }
  };
  RC.rotulo = function (e, base) {
    const c = e.cfg; if (!c || !c.nome) return base;
    if (c.oficio) return c.nome + ' · ' + c.oficio;
    const PAP = { pai: 'pai', mae: 'mãe', filho: 'filho', filha: 'filha', avo: 'avô', avo_f: 'avó' };
    const G = V.game, longe = G && G.room && G.room.id !== c.casa, casa = V.ROOMS[c.casa];
    return c.nome + ' · ' + (PAP[c.papel] || '') + (longe && casa ? ' · mora na ' + casa.name : ' · família' + sobre(c.familia).replace(/^ dos /, ' '));
  };
  // o que a pessoa conta: a vida dela e a opinião da casa sobre os Fozag; cada visita, uma coisa diferente
  RC.opiniaoDe = function (G, e) {
    if (!G || !G.room) return null;
    const c = e.cfg || {}, chave = c.casa || G.room.id, op = (V.OPINIOES && V.OPINIOES[chave]) || null;
    const L = [].concat(c.vida || [], (op && ((e.papel && op[e.papel]) || op.todos)) || []);
    if (!L.length) return null;
    const id = (e.idv && e.idv.id) || e.id || String(V.rotinas.figurantes().indexOf(e));
    const n = V.vidaUrbana && V.vidaUrbana.conhecidos ? (V.vidaUrbana.conhecidos(G.S)[id] || 0) : 0;
    return L[(h32(chave + ':' + id) + n) % L.length];
  };
  RC.debate = function (G, a, b) {
    if (!G || !G.room || !(G.room.rota || G.room.conversas)) return null;
    const ca = (a.cfg && a.cfg.casa) || G.room.id, op = V.OPINIOES && V.OPINIOES[ca];
    if (a.fam && a.fam === b.fam) return op && op.debate && Math.random() < 0.65 ? op.debate[Math.floor(Math.random() * op.debate.length)] : null;
    const L = V.CONVERSAS_RUA && V.CONVERSAS_RUA[G.room.rota ? G.room.rota.lado : G.room.conversas];          // vizinhos de casas diferentes: fofoca, lenda, dúvida
    return L && Math.random() < 0.8 ? L[Math.floor(Math.random() * L.length)] : null;
  };

  RC.instala = function () {
    const VU = V.vidaUrbana, RT = V.rotinas;
    if (VU && VU.historia) { const hi = VU.historia; VU.historia = function (e) { return RC.opiniaoDe(V.game, e) || hi.apply(this, arguments); }; }
    if (RT && RT.linhasDe) { const ld = RT.linhasDe; RT.linhasDe = function (a, b, G2) { return RC.debate(G2, a, b) || ld.apply(this, arguments); }; }
    if (RT && RT.aoEntrar) { const ae = RT.aoEntrar; RT.aoEntrar = function (G2, figs) { const r = ae.apply(this, arguments); try { RC.batiza(G2, figs); } catch (err) { console.error(err); } return r; }; }
    if (VU && VU.rotulo) { const ro = VU.rotulo; VU.rotulo = function (e) { return RC.rotulo(e, ro.apply(this, arguments)); }; }
    RC.ligaMoradores();
    if (V.acao && !V.acao._ovos) { const ac = V.acao; V.acao = function (G2, a) { const novos = []; const ve = (x) => { if (!x) return; if (Array.isArray(x)) return x.forEach(ve); if (x.flag) for (const k of [].concat(x.flag)) if ((V.OVOS || []).includes(k) && !G2.S.flags[k]) novos.push(k); };
      ve(a); const r = ac.apply(this, arguments); for (const k of novos) RC.achou(G2, k); return r; }; V.acao._ovos = true; }
    const G = V.game; if (!G || RC._ok) return; RC._ok = true;
    const K = V.KINDS && V.KINDS.item;
    if (K) { const it = K.interact; K.interact = function (G2) { if (ehMat(this.item) && RC.info(G2)) return RC.recolhe(G2, this); return it.apply(this, arguments); }; }
    const lr = G.loadRoom; G.loadRoom = function () { const r = lr.apply(this, arguments); try { RC.entra(G); } catch (e) { console.error(e); } return r; };
    const upd = G.update; G.update = function (dt) { const r = upd.apply(this, arguments); try { RC.update(G); } catch (e) { console.error(e); } return r; };
    if (V.ui && V.ui.draw) { const ud = V.ui.draw; V.ui.draw = function (ctx, G2) { ud.apply(this, arguments); try { RC.desenha(ctx, G2); } catch (e) { /* */ } }; }
  };
})((window.V = window.V || {}));
