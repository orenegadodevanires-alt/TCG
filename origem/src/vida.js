(function (V) {
  'use strict';
  // Mundo vivo (SUPERPROMPTS 04 e 05), em cima do relógio de V.mundo e do estado de V.estado.
  //
  //  - balões de fala no mundo (conversas ouvidas sem diálogo formal);
  //  - 'pessoa': NPC por dados (V.FALAS), com horário de estabelecimento e rotina entre salas;
  //  - horários (V.HORARIOS): aberto/fechado, texto de ausência com a hora real de volta;
  //  - rotinas (V.ROTINAS): onde cada um está em cada hora, em qualquer sala; quem sai com Zero
  //    presente anda até a saída e some (não dá para segui-lo para sempre); quem está longe é só
  //    estado lógico, recalculado pela hora ao entrar na sala;
  //  - 'ponto' (examinar), 'escuta' (ficar perto sem ser visto e ouvir), 'roda' (conversa ambiente
  //    com rumores), 'vigia' (guarda com campo de visão);
  //  - obras progressivas (V.OBRAS) com estágios que avançam pelo relógio mesmo longe e consequência
  //    real ao terminar; acontecimentos do mundo (V.EVENTOS_MUNDO); clima (chuva, neblina, vento).
  const T = V.TILE;
  const VD = (V.vida = {});
  const E = () => V.estado;

  // ---------- balões ----------
  VD.baloes = [];
  VD.fala = function (G, ent, texto, dur) {
    VD.baloes = VD.baloes.filter((b) => b.ent !== ent);
    VD.baloes.push({ ent, texto, t: dur || Math.max(2.2, texto.length * 0.06), sala: G.room && G.room.id });
  };
  VD.updateBaloes = function (dt, G) {
    for (const b of VD.baloes) b.t -= dt;
    VD.baloes = VD.baloes.filter((b) => b.t > 0 && b.sala === (G.room && G.room.id) && !b.ent.gone && !b.ent.removed);
  };
  VD.drawBaloes = function (ctx, cam, G) {
    if (!VD.baloes.length) return;
    ctx.save(); ctx.font = '13px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center';
    for (const b of VD.baloes) {
      const e = b.ent, x = Math.round(e.x - cam.x), y = Math.round(e.y - cam.y - (e.altura || 112));
      if (x < -120 || x > V.W + 120) continue;
      const linhas = quebra(ctx, b.texto, 230), w = Math.min(250, Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 18), h = linhas.length * 16 + 10;
      const a = Math.min(1, b.t * 3);
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,9,7,0.82)'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = 'rgba(176,138,58,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2 + 0.5, y - h + 0.5, w - 1, h - 1);
      ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x + 5, y); ctx.fill();
      ctx.fillStyle = '#ecdcb4'; linhas.forEach((l, i) => ctx.fillText(l, x, y - h + 18 + i * 16));
    }
    ctx.restore();
  };
  function quebra(ctx, t, max) {
    const ws = String(t).split(' '), out = []; let c = '';
    for (const w of ws) { const s = c ? c + ' ' + w : w; if (ctx.measureText(s).width > max && c) { out.push(c); c = w; } else c = s; }
    if (c) out.push(c); return out;
  }

  // ---------- horários de estabelecimentos ----------
  const hh = (h) => String(Math.floor(h)).padStart(2, '0') + 'h' + (h % 1 ? String(Math.round((h % 1) * 60)).padStart(2, '0') : '');
  VD.aberto = function (G, id) {
    const H = (V.HORARIOS || {})[id]; if (!H) return true;
    if (H.desde && !V.cond(G, H.desde)) return false;          // ainda não existe (obra, missão)
    if (H.fechado && V.cond(G, H.fechado)) return false;       // fechado por acontecimento
    const h = V.mundo.hora(G.S).h + V.mundo.hora(G.S).m / 60;
    return (H.turnos || [[H.abre, H.fecha]]).some(([a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b));
  };
  // próxima abertura, em texto ("amanhã às 08h", "hoje às 18h")
  VD.proxima = function (G, id) {
    const H = (V.HORARIOS || {})[id]; if (!H) return '';
    const h = V.mundo.hora(G.S).h + V.mundo.hora(G.S).m / 60, ab = (H.turnos || [[H.abre, H.fecha]]).map((t) => t[0]).sort((a, b) => a - b);
    const hoje = ab.find((a) => a > h);
    return hoje != null ? 'hoje às ' + hh(hoje) : 'amanhã às ' + hh(ab[0]);
  };
  VD.textoFechado = function (G, id) {
    const H = (V.HORARIOS || {})[id]; if (!H) return '';
    if (H.desde && !V.cond(G, H.desde)) return H.textoAntes || 'Ainda não abriu.';
    if (H.fechado && V.cond(G, H.fechado)) return H.textoEvento || (H.nome + ' está fechado hoje.');
    return (H.textoFechado || (H.nome + ' está fechado.')) + ' ' + (H.quem ? H.quem + ' volta ' : 'Abre ') + VD.proxima(G, id) + '.';
  };

  // ---------- rotinas entre salas ----------
  // V.ROTINAS[id] = [[h0, h1, sala, tx], ...]; sala 'casa' = fora de cena (vida pessoal, estado lógico)
  VD.ponto = function (G, rid) {
    const R = (V.ROTINAS || {})[rid]; if (!R) return null;
    const h = V.mundo.hora(G.S).h;
    for (const p of R) { const [a, b] = p; if (a <= b ? (h >= a && h < b) : (h >= a || h < b)) return { sala: p[2], tx: p[3], faz: p[4] }; }
    return null;
  };
  VD.presente = function (d, room, G) {
    if (!d.rotina) return true;
    const p = VD.ponto(G, d.rotina); return !!(p && p.sala === room.id);
  };
  // hora virou com Zero na sala: quem tem de ir embora anda até a saída mais próxima e some
  VD.reposiciona = function (G) {
    for (const e of G.ents) {
      if (!e.rotina || e.saindo) continue;
      const p = VD.ponto(G, e.rotina);
      if (p && p.sala === G.room.id) { e.alvo = (p.tx + 0.5) * T; e.faz = p.faz; continue; }
      const saidas = G.ents.filter((s) => s.kind === 'exit' || s.kind === 'door' || (s.kind === 'casa' && s.to));
      const s = saidas.sort((a, b) => Math.abs((a.x || 0) - e.x) - Math.abs((b.x || 0) - e.x))[0];
      e.saindo = true; e.alvo = s ? s.x + (s.w ? s.w / 2 : 0) : (e.x < G.room.w * T / 2 ? -40 : G.room.w * T + 40); e.somir = true; e.pressa = 1.6;
      const H = e.horario && (V.HORARIOS || {})[e.horario];
      if (H && H.despedida) VD.fala(G, e, H.despedida, 3);
    }
  };

  // ---------- falas por dados: V.FALAS[id] = [{ se, linhas: [{who?, text}], faz, uma }] ----------
  VD.conversa = function (G, ent, chave) {
    const L = (V.FALAS || {})[chave]; if (!L) return false;
    for (let i = 0; i < L.length; i++) {
      const r = L[i];
      if (r.uma && E().feito(G.S, 'fala_' + chave + '_' + i)) continue;
      if (!V.cond(G, r.se)) continue;
      if (r.uma) E().marca(G.S, 'fala_' + chave + '_' + i);
      const nome = ent && ent.nome;
      const linhas = (r.linhas || []).map((l) => (typeof l === 'string' ? { who: nome, text: l } : Object.assign({ who: l.zero ? null : nome }, l)));
      E().emite(G, 'falar', { id: ent && ent.id });
      G.say(linhas, () => { V.acao(G, r.faz, ent); if (r.depois) VD.conversa(G, ent, r.depois); });
      return true;
    }
    return false;
  };

  // ---------- obras progressivas ----------
  // V.OBRAS[id] = { nome, sala, estagios: [{ nome, horas, ... }], comeca: cond, ao_concluir: ação }
  // Estado: S.mundo.obras[id] = { inicio: minuto do jogo }. O estágio é calculado pelo tempo do jogo
  // desde o início (horas acumuladas de cada estágio), nunca por quadro: avança igual longe ou perto,
  // não volta atrás, e salvar/carregar só guarda o minuto de início.
  VD.iniciaObra = function (G, id) {
    const S = G.S; E().init(S);
    if (!S.mundo.obras[id]) { S.mundo.obras[id] = { inicio: E().agora(S) }; E().emite(G, 'obra_inicia', { id }); }
  };
  VD.estagio = function (G, id) {
    const O = (V.OBRAS || {})[id], st = G.S.mundo && G.S.mundo.obras[id];
    if (!O) return -1;
    if (!st) { if (O.comeca && V.cond(G, O.comeca)) VD.iniciaObra(G, id); else return -1; }
    const s = G.S.mundo.obras[id], horas = (E().agora(G.S) - s.inicio) / 60;
    let acc = 0, i = 0;
    for (; i < O.estagios.length - 1; i++) {
      const g = O.estagios[i];
      if (g.espera && !V.cond(G, g.espera)) return i;            // parada por condição (material, missão)
      acc += g.horas || 0; if (horas < acc) return i;
    }
    return O.estagios.length - 1;
  };
  VD.concluida = (G, id) => { const O = (V.OBRAS || {})[id]; return !!O && VD.estagio(G, id) === O.estagios.length - 1; };
  // confere as obras: a que acabou dispara a consequência uma única vez
  VD.revisaObras = function (G) {
    for (const id in (V.OBRAS || {})) {
      if (VD.concluida(G, id)) E().uma(G, 'obra_feita_' + id, () => { G.S.flags['obra_' + id] = true; V.acao(G, V.OBRAS[id].ao_concluir); E().emite(G, 'obra_concluida', { id }); });
    }
  };

  // ---------- acontecimentos do mundo ----------
  // V.EVENTOS_MUNDO[id] = { se, hora: [h0, h1], dura: horas, chance, intervaloDias, inicio: ação, fim: ação }
  VD.revisaEventos = function (G) {
    const S = G.S, agora = E().agora(S), Ev = S.mundo.eventos;
    for (const id in (V.EVENTOS_MUNDO || {})) {
      const d = V.EVENTOS_MUNDO[id], st = Ev[id] || (Ev[id] = { n: 0 });
      if (st.ate != null && agora >= st.ate) { st.ate = null; st.ultimo = agora; V.acao(G, d.fim); E().emite(G, 'evento_fim', { id }); }
      if (st.ate != null) continue;
      if (st.ultimo != null && agora - st.ultimo < (d.intervaloDias || 1) * 1440) continue;
      if (!V.cond(G, d.se)) continue;
      if (d.hora && !V.cond(G, { hora: d.hora })) continue;
      // sorte determinística por dia: recarregar não muda o resultado
      let h = Math.floor(agora / 1440) * 977 + st.n * 131; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      if ((h % 1000) / 1000 > (d.chance == null ? 1 : d.chance)) { st.ultimo = agora; continue; }
      st.ate = agora + (d.dura || 3) * 60; st.n++; V.acao(G, d.inicio); E().emite(G, 'evento_inicia', { id });
    }
  };
  VD.ativo = (G, id) => !!(G.S.mundo && G.S.mundo.eventos[id] && G.S.mundo.eventos[id].ate != null);

  // ---------- clima ----------
  // por cenário: quais condições podem acontecer. Muda a cada poucas horas, decidido pelo dia e pela
  // hora (determinístico); só efeito visual e sonoro e comportamento dos habitantes (procuram abrigo).
  VD.CLIMA_POR_CENARIO = { 1: ['limpo', 'vento'], 2: ['limpo', 'vento'], 3: ['limpo', 'vento', 'neblina'], 5: ['limpo', 'vento'], 6: ['limpo', 'neblina'],
    9: ['limpo', 'neblina'], 10: ['limpo', 'vento'], 11: ['limpo', 'neblina', 'chuva'], 13: ['limpo', 'vento'], 14: ['limpo', 'chuva', 'neblina'], 15: ['limpo', 'chuva', 'neblina'], 16: ['limpo'] };
  VD.clima = function (G) {
    const S = G.S; if (!G.room || G.room.theme === 'interior') return 'limpo';
    const op = VD.CLIMA_POR_CENARIO[G.room.cenarioClima || G.room.scenario] || ['limpo'];
    const bloco = Math.floor(E().agora(S) / (60 * 5));            // blocos de 5 horas
    let h = bloco * 2654435761 >>> 0; h = (h ^ (h >>> 13)) >>> 0;
    const r = (h % 1000) / 1000;
    if (r < 0.55 || op.length === 1) return 'limpo';
    return op[1 + Math.floor((r - 0.55) / 0.45 * (op.length - 1)) % (op.length - 1)];
  };

  // ---------- ligações com o resto do jogo ----------
  VD.instala = function () {
    if (VD._ok || !V.estado) return; VD._ok = true;
    V.estado.on('hora', (G) => { VD.reposiciona(G); VD.revisaObras(G); VD.revisaEventos(G); });
    V.estado.on('entrou', (G) => { VD.baloes = []; VD.revisaObras(G); VD.revisaEventos(G); });
  };
  VD.update = function (dt, G) {
    VD.updateBaloes(dt, G);
    if (V.rotinas) V.rotinas.update(dt, G);      // figurantes: rotinas, portas, conversas e medo de monstros (src/rotinas.js)
    G.climaAgora = VD.clima(G);
  };
})((window.V = window.V || {}));
