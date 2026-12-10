(function (V) {
  'use strict';
  // Torre de Caça (Equipe E, 12/11/2026). Dados em data/torre_caca.js; variantes em data/enemies.js; troféus em
  // data/items.js; auditoria e decisões em docs/AUDITORIA_TORRE.md.
  //
  //   Capitão da Guarda   NPC 'capitao_guarda' (sprite oficial do comandante). Fica PARADO no posto, na porta da
  //                       Torre. Menu: "Quero me candidatar a uma Área de Caça" (regiões, nível recomendado,
  //                       monstros, checagem de nível), contratos de caça e entrega de troféus.
  //   Retorno             de dentro das regiões Zero fala com o MESMO Capitão pela Trompa da Guarda (dada na licença):
  //                       o Capitão continua na porta e responde pelos tubos de sinal da torre ("Gostaria de voltar?"
  //                       SIM/NÃO). Nenhum NPC novo, nenhum posto duplicado (DECISÃO, auditoria §7).
  //   Combate             TC.emCombate(G) lê o estado REAL: criaturas em perseguição/bote/golpe/atordoadas perto,
  //                       caçadoras que sentiram Zero há pouco (src/predador.js), aviso de emboscada e caçador do
  //                       diretor (src/director.js), Zero ferido (hurtT) e arena. Exposto como V.director.emCombate.
  //                       O relógio de 5 s só anda com o jogo rodando (diálogo, menu, pausa e impacto não contam) e
  //                       zera a cada quadro de combate: abrir/fechar a conversa não libera nada.
  //   Viagem              S.torre.viagem = { regiao, posto, origem: { room, spawn, x, y, face }, t } registrada no
  //                       começo da ida e preservada até a volta. Trava de trânsito: uma viagem por vez.
  //   XP                  a regra existente (V.xpMul) vale; na Torre, criatura 8+ níveis abaixo de Zero não dá XP.
  //   Desempenho          criaturas longe (>1500 px) e sem caçar atualizam a cada 3 quadros; teto de criaturas por sala.
  const TC = (V.torre = { calma: 99, emCombateAgora: false, MAX_ATIVOS: 14, SEGURANCA: 5, stats: { pulados: 0 } });
  const T = () => V.TILE || 48;
  const MS = () => V.missoes, E = () => V.estado;
  const CAP = 'Capitão da Guarda';
  const fala = (t) => [].concat(t).map((x) => ({ who: CAP, text: x }));

  // ---------- estado salvo ----------
  TC.init = function (S) {
    if (!S) return null;
    if (!S.torre || typeof S.torre !== 'object') S.torre = {};
    const t = S.torre;
    if (t.viagem === undefined) t.viagem = null;
    if (!t.pe || typeof t.pe !== 'object') t.pe = {};
    if (t.licenca == null) t.licenca = false;
    return t;
  };
  const sala = (id) => V.ROOMS && V.ROOMS[id];
  TC.ehTorre = (id) => !!(sala(id) && sala(id).torre);
  TC.ehRegiao = (id) => !!(V.TORRE_REGIOES || []).find((r) => r.id === id);
  TC.regiao = (id) => (V.TORRE_REGIOES || []).find((r) => r.id === id) || null;
  // posto do Capitão agora: durante uma viagem, o posto de onde ela saiu; senão, o do capítulo
  TC.posto = function (S) {
    const t = TC.init(S), P = V.TORRE_POSTOS;
    if (t.viagem && P[t.viagem.posto]) return t.viagem.posto;
    const st = S.step || 1;
    if (st >= P.sul.de) return 'sul';
    if (st >= P.norte.de) return 'norte';
    return null;
  };
  // salvamento inválido não carrega quebrado: viagem sem origem válida some; flags de posto acompanham
  TC.repara = function (S) {
    const t = TC.init(S); if (!t) return S;
    const v = t.viagem, P = V.TORRE_POSTOS || {};
    const ok = v && typeof v === 'object' && P[v.posto] && v.origem && sala(v.origem.room) && sala(v.origem.room).atrio && TC.regiao(v.regiao);
    if (!ok) t.viagem = null;
    t.transito = false;
    S.flags = S.flags || {};
    if (!t.viagem) { delete S.flags.tc_viagem_norte; delete S.flags.tc_viagem_sul; }
    else { S.flags['tc_viagem_' + t.viagem.posto] = true; delete S.flags['tc_viagem_' + (t.viagem.posto === 'norte' ? 'sul' : 'norte')]; }
    return S;
  };

  // ---------- estado de combate (o real) ----------
  const ATACANDO = { notice: 1, chase: 1, windup: 1, strike: 1, recover: 1, hurt: 1, flee: 1, esp: 1, esp_fase: 1, sp_wind: 1, sp_act: 1, espreita: 1 };
  TC.emCombate = function (G) {
    G = G || V.game; const P = G.player; if (!P || P.dead || !G.ents) return false;
    if (P.hurtT > 0 || G.arenaFight) return true;
    const D = V.director;
    if (D && D.aviso) return true;
    const px = P.x + P.w / 2, py = P.y + P.h;
    if (D && D.cacador && !D.cacador.dead && !D.cacador.removed && Math.abs(D.cacador.cx() - px) < 900) return true;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.removed || e.passive || e.state === 'dormant') continue;
      const dist = Math.abs(e.cx() - px); if (dist > 1000 || Math.abs(e.feetY() - py) > 400) continue;
      if (ATACANDO[e.state]) return true;
      if (e._caca && e._sentiuT != null && G.time - e._sentiuT < 1.5 && (e._sinal && e._sinal.forca >= 0.5) && dist < 700) return true;   // caçadora que sente Zero agora (espreitando por ficha)
    }
    return false;
  };
  TC.liberado = () => TC.calma >= TC.SEGURANCA && !TC.emCombateAgora;
  TC.faltam = () => Math.max(0, Math.ceil(TC.SEGURANCA - TC.calma));
  TC.tick = function (dt, G) {
    if (G.scene !== 'play' || !G.player || G.frozen() || (V.fx && V.fx.hitStop > 0) || (G.fade && G.fade.dir)) return;
    const em = TC.emCombate(G);
    if (em) { TC.calma = 0; TC.emCombateAgora = true; TC._avisar = TC.ehTorre(G.room.id); return; }
    const antes = TC.calma; TC.emCombateAgora = false; TC.calma += dt;
    if (antes < TC.SEGURANCA && TC.calma >= TC.SEGURANCA && TC._avisar) {
      TC._avisar = false;
      const t = TC.init(G.S); if (t.trompa || sala(G.room.id).atrio) G.toast('Cinco segundos sem combate: o Capitão já pode ouvir você.');
    }
  };

  // ---------- viagem ----------
  TC.podeViajar = function (G) {
    const P = G.player, t = TC.init(G.S);
    if (!P || P.dead || G.dialog || (G.fade && G.fade.dir) || G.cena || t.transito) return { ok: false, motivo: 'agora não' };
    if (!TC.liberado()) return { ok: false, motivo: TC.emCombateAgora ? 'combate' : 'espera', faltam: TC.faltam() };
    return { ok: true };
  };
  const paraTudo = (G) => {   // interrompe o que não combina com o transporte, sem corromper o estado
    const P = G.player; P.vx = 0; P.vy = 0; P.atk = null; P.atkBuf = null; P.guarding = false; P.hurtT = 0; if (P.carga) P.carga = null;
    if (V.input) for (const a of ['interact', 'jump', 'punch', 'kick']) V.input.consume(a);
  };
  // Ida: Capitão -> entrada segura da região. A origem é registrada AQUI e fica até a volta.
  TC.vai = function (G, regId) {
    const S = G.S, t = TC.init(S), r = TC.regiao(regId), posto = TC.posto(S);
    if (!r || !posto) return false;
    const pode = TC.podeViajar(G); if (!pode.ok) return false;
    if ((S.level || 1) < r.min) return false;
    const P = G.player, room = G.room.id;
    const orig = { room, spawn: 'capitao', x: P.x, y: P.y, face: P.face };
    if (!sala(room).atrio) { const ps = V.TORRE_POSTOS[posto]; orig.room = ps.sala; orig.x = null; orig.y = null; }
    t.viagem = { regiao: regId, posto, origem: orig, t: E() ? E().agora(S) : 0 };
    t.transito = true; S.flags['tc_viagem_' + posto] = true;
    paraTudo(G); TC.stats.idas = (TC.stats.idas || 0) + 1;
    if (V.audio) V.audio.play('door');
    G.fade = { a: 0, dir: 1, cb: () => { G.saindo(); G.loadRoom(regId, 'seguro'); t.transito = false; TC.calma = TC.SEGURANCA; G.card(r.nome.toUpperCase(), 'Nível ' + r.faixa[0] + '–' + r.faixa[1] + ' · a Trompa chama o Capitão'); } };
    return true;
  };
  // Volta: para o ponto de origem registrado (ou o posto do Capitão, se Zero entrou a pé)
  TC.volta = function (G) {
    const S = G.S, t = TC.init(S); const pode = TC.podeViajar(G); if (!pode.ok) return false;
    let o = t.viagem && t.viagem.origem;
    if (!o || !sala(o.room)) { const ps = V.TORRE_POSTOS[TC.posto(S) || 'norte']; o = { room: ps.sala, spawn: 'capitao' }; }
    const R = sala(o.room); let at = null;
    if (o.x != null && o.y != null && o.x > T() && o.x < (R.w - 1) * T() && V.World.groundAt(R, o.x + 20, o.y + (G.player.h || 90) + 4)) at = { x: o.x, y: o.y, face: o.face || 1 };   // posição registrada, conferida contra o chão real
    t.transito = true; paraTudo(G); TC.stats.voltas = (TC.stats.voltas || 0) + 1;
    if (V.audio) V.audio.play('door');
    G.fade = { a: 0, dir: 1, cb: () => {
      G.saindo(); G.loadRoom(o.room, o.spawn || 'capitao', at);
      t.viagem = null; t.transito = false; delete S.flags.tc_viagem_norte; delete S.flags.tc_viagem_sul;
      G.toast('De volta ao ' + (R.atrio === 'sul' ? 'Portão da Provação' : 'Portão do Descarte') + '.');
    } };
    return true;
  };

  // ---------- falas e dica para as provas (Equipe A: PV.dicaTorre) ----------
  TC.dica = function (G, nivel) {
    const S = (G || V.game).S, p = TC.posto(S); if (!p) return null;
    const alvo = nivel || ((S.level || 1) < 10 ? 10 : 20);
    const regs = (V.TORRE_REGIOES || []).filter((r) => r.min <= Math.max(S.level || 1, 6) && r.faixa[1] >= Math.min(alvo, (S.level || 1) + 2)).map((r) => r.nome + ' (' + r.min + '+)');
    return 'Torre de Caça: fale com o Capitão da Guarda no ' + V.TORRE_POSTOS[p].nome + (p === 'norte' ? ', no Campo de Descarte' : ', aqui na Praça dos Duelos') + '. Áreas para o seu nível: ' + (regs.join(', ') || 'Dunas do Descarte (6+)') + '.';
  };
  const avisoClasse = function (G) {
    const S = G.S, C = V.classes; if (!C || !C.requisitos) return null;
    for (const c of ['gatuno', 'mercenario']) {
      if (C.promovido(S, c)) continue;
      const r = C.requisitos(G, c); const d = V.CLASSES && V.CLASSES[c];
      if (r.ok) return 'Você já tem o que a prova de ' + (d ? d.nome : c) + ' pede. Promoção não sai daqui: é com o Oficial, na prova da Guarda.';
      if (r.falta.length === 1 && /^Nível/.test(r.falta[0])) return 'Para a prova de ' + (d ? d.nome : c) + ' falta nível (' + d.nivel + '). Cace. A prova continua sendo com o Oficial.';
      return null;
    }
    return null;
  };

  V.TALK = V.TALK || {};
  V.TALK.tc_capitao = function (G) {
    if (!TC.liberado()) { TC.bloqueado(G); return; }
    const t = TC.init(G.S), linhas = [];
    if (!t.licenca) {
      t.licenca = true; t.trompa = true;
      linhas.push('Torre de Caça da Guarda. Eu cuido do transporte: as gaiolas descem pelo poço até a entrada segura de cada nível.',
        'Leva quem tem o nível. Quem não tem, desce a pé e responde por si.',
        'Tome a Trompa da Guarda. Lá embaixo, sopre e eu respondo pelos tubos de sinal. Se quiser voltar, eu puxo você.',
        'Mas não no meio de uma briga. Cinco segundos limpos depois da última luta, ou a corda não sobe.');
      if (MS() && MS().disponivel(G, 'TC1')) MS().inicia(G, 'TC1');
    }
    const ac = avisoClasse(G); if (ac) linhas.push(ac);
    const abre = () => { G.menu = { type: 'tc_capitao', idx: 0, t: 0, aba: 'menu' }; if (V.audio) V.audio.play('ui'); };
    if (linhas.length) G.say(fala(linhas), abre); else abre();
  };
  TC.bloqueado = function (G) {
    G.toast(CAP + ': "Ainda está em combate? Aguarde alguns instantes antes de retornar."' + (TC.emCombateAgora ? '' : ' (' + TC.faltam() + ' s)'));
    if (V.audio) V.audio.play('ui'); TC.stats.bloqueios = (TC.stats.bloqueios || 0) + 1;
  };
  // trompa: falar com o Capitão de qualquer ponto da Torre (ele continua na porta)
  TC.chamaCapitao = function (G) {
    const t = TC.init(G.S); if (!t.trompa) return;
    if (!TC.liberado()) { TC.bloqueado(G); return; }
    if (t.transito || G.menu || G.dialog) return;
    if (V.audio) V.audio.play('bell');
    G.menu = { type: 'tc_volta', idx: 1, t: 0 };
  };

  // ---------- contratos ----------
  TC.contratos = function (G) {
    const S = G.S, L = [];
    for (const id of V.TORRE_CONTRATOS || []) {
      const d = V.MISSOES[id]; if (!d) continue; const st = MS().estado(S, id);
      if (st === 'feita') continue;
      if (st === 'nova' && !MS().disponivel(G, id)) continue;
      const m = S.missoes && S.missoes[id];
      const entrega = st === 'ativa' && d.objetivos.some((o) => o.id === 'entrega') && d.objetivos.every((o) => o.id === 'entrega' || (m.prog[o.id] || 0) >= (o.n || 1));
      L.push({ id, d, st, entrega });
    }
    return L;
  };
  TC.entrega = function (G, id) {
    const d = V.MISSOES[id], S = G.S; if (!d || MS().estado(S, id) !== 'ativa') return false;
    MS().confere(G, id);
    const m = S.missoes[id]; if (!m || m.estado !== 'ativa') return true;
    if (!d.objetivos.every((o) => o.id === 'entrega' || (m.prog[o.id] || 0) >= (o.n || 1))) return false;
    if (d.tira) { for (const k in d.tira) if ((S.mats[k] || 0) < d.tira[k]) return false; V.acao(G, { tiraMat: d.tira }); }
    if (E()) E().emite(G, 'entregar', { id: 'tc_entrega_' + id });
    return true;
  };

  // ---------- menus (teclado: setas + E/Enter/Espaço, Esc volta; controle: direcional + botões) ----------
  const instalaMenus = function () {
    const U = V.ui; if (!U || !U.MENUS || U.MENUS.tc_capitao) return;
    const I = V.input;
    const ok = () => { const c = I.pressed('interact') || I.pressed('jump'); if (c) { I.consume('interact'); I.consume('jump'); } return c; };
    const voltar = () => { const b = I.pressed('pause'); if (b) I.consume('pause'); return b; };
    U.MENUS.tc_capitao = {
      itens(G, m) {
        if (m.aba === 'regioes') return V.TORRE_REGIOES.map((r) => ({ t: r.nome + '   Nv ' + r.faixa[0] + '–' + r.faixa[1], r, off: (G.S.level || 1) < r.min }));
        if (m.aba === 'contratos') return TC.contratos(G).map((c) => ({ t: (c.st === 'nova' ? 'Aceitar: ' : c.entrega ? 'Entregar: ' : 'Em andamento: ') + c.d.titulo, c }));
        return [{ t: 'Quero me candidatar a uma Área de Caça', k: 'regioes' }, { t: 'Contratos de caça', k: 'contratos' }, { t: 'Até logo', k: 'sair' }];
      },
      update(G, m, dt) {
        m.t += dt; const L = this.itens(G, m);
        if (voltar()) { if (m.aba === 'menu') G.menu = null; else { m.aba = 'menu'; m.idx = 0; } return; }
        U.kit.nav(m, Math.max(1, L.length)); m.idx = Math.min(m.idx, Math.max(0, L.length - 1));
        if (m.t < 0.2 || !ok()) return;            // anti-repetição: o aperto que abriu o menu não confirma nada
        const it = L[m.idx]; if (!it) return;
        if (m.aba === 'menu') {
          if (it.k === 'sair') { G.menu = null; return; }
          m.aba = it.k; m.idx = 0; m.msg = null; if (V.audio) V.audio.play('ui'); return;
        }
        if (m.aba === 'regioes') {
          const r = it.r;
          if ((G.S.level || 1) < r.min) { G.menu = null; G.say(fala(['Ainda não tem experiência suficiente para este transporte. ' + r.nome + ' pede nível ' + r.min + '; você está no ' + (G.S.level || 1) + '.', 'A pé ninguém te impede. Mas eu não mando gaiola para enterro.'])); return; }
          if (!TC.liberado()) { G.menu = null; TC.bloqueado(G); return; }
          G.menu = null;
          G.say(fala(['Gaiola para a entrada das ' + r.nome.replace(/^(Dunas|Ruínas)/, '$1') + '. Lá é seguro até você andar.', 'Boa caçada! Estarei esperando por você aqui quando quiser retornar.']), () => TC.vai(G, r.id));
          return;
        }
        if (m.aba === 'contratos') {
          const c = it.c;
          if (c.st === 'nova') { MS().inicia(G, c.id); m.msg = 'Contrato aceito: ' + c.d.titulo; }
          else if (c.entrega) { m.msg = TC.entrega(G, c.id) ? 'Entregue: ' + c.d.titulo : 'Ainda falta.'; }
          else m.msg = c.d.desc;
          if (V.audio) V.audio.play('ui');
        }
      },
      draw(ctx, G, m, k) {
        const W = k.W, L = this.itens(G, m), x0 = W / 2 - 330, y0 = 92;
        k.panel(ctx, x0, y0, 660, 360);
        ctx.textAlign = 'left'; ctx.fillStyle = '#e8c070'; ctx.font = k.font(21, 'bold');
        ctx.fillText(CAP + (m.aba === 'regioes' ? ' · Áreas de Caça' : m.aba === 'contratos' ? ' · Contratos' : ''), x0 + 22, y0 + 34);
        ctx.font = k.font(13); ctx.fillStyle = '#9a8a6c'; ctx.fillText('Nível de Zero: ' + (G.S.level || 1) + '   ·   Posto: ' + (V.TORRE_POSTOS[TC.posto(G.S)] || {}).nome, x0 + 22, y0 + 54);
        L.forEach((it, i) => {
          const sel = i === m.idx, y = y0 + 84 + i * 28;
          if (sel) { ctx.fillStyle = 'rgba(176,138,58,0.22)'; ctx.fillRect(x0 + 16, y - 18, 628, 25); }
          k.linha(m, 'idx', i, x0 + 16, y - 20, 628, 28);
          ctx.fillStyle = it.off ? '#7a6a52' : sel ? '#f0d9a0' : '#cbbd9c'; ctx.font = k.font(15, sel ? 'bold' : '');
          ctx.fillText((sel ? '▸ ' : '  ') + it.t + (it.off ? '   (nível insuficiente)' : ''), x0 + 22, y);
        });
        const it = L[m.idx]; ctx.font = k.font(13); ctx.fillStyle = '#d9c9a3';
        let det = null;
        if (m.aba === 'regioes' && it) det = [it.r.bioma + '.', 'Monstros: ' + it.r.monstros + '.', (G.S.level || 1) >= it.r.min ? 'Autorizado. Destino: entrada segura da região (fogueira da Guarda).' : 'Transporte só a partir do nível ' + it.r.min + '. A pé, por sua conta.'];
        else if (m.aba === 'contratos') det = m.msg ? [m.msg] : it ? [it.c.d.desc] : ['Nenhum contrato agora. Volte com mais nível.'];
        else det = ['Na região, a Trompa da Guarda chama o Capitão para a volta (5 s sem combate).'];
        let yy = y0 + 300 - (det.length - 1) * 4;
        for (const ln of det) for (const w of k.wrap(ctx, ln, 610)) { ctx.fillText(w, x0 + 22, yy); yy += 17; }
        ctx.fillStyle = '#7a6a4c'; ctx.fillText(k.toque() ? 'Toque na linha para escolher, de novo para confirmar · ☰ volta' : '↑↓ escolher · E/Enter confirmar · Esc voltar', x0 + 22, y0 + 350);
      },
    };
    // "Gostaria de voltar?" SIM / NÃO (NÃO fecha e deixa a volta disponível para depois)
    U.MENUS.tc_volta = {
      update(G, m, dt) {
        m.t += dt;
        if (voltar()) { G.menu = null; G.toast('Você fica na caçada. A Trompa continua com você.'); return; }
        U.kit.nav(m, 2); if (I.pressed('left') || I.pressed('right')) m.idx = 1 - m.idx;
        if (m.t < 0.25 || !ok()) return;
        G.menu = null;
        if (m.idx === 0) { if (!TC.volta(G)) TC.bloqueado(G); }
        else G.toast('Você fica na caçada. A Trompa continua com você.');
      },
      draw(ctx, G, m, k) {
        const W = k.W, H = k.H; k.panel(ctx, W / 2 - 220, H / 2 - 90, 440, 170);
        ctx.textAlign = 'center'; ctx.fillStyle = '#e8c070'; ctx.font = k.font(18, 'bold'); ctx.fillText(CAP + ' (pela Trompa)', W / 2, H / 2 - 56);
        ctx.fillStyle = '#f0e2c0'; ctx.font = k.font(20); ctx.fillText('"Gostaria de voltar?"', W / 2, H / 2 - 22);
        ['SIM', 'NÃO'].forEach((t, i) => { const sel = m.idx === i; ctx.fillStyle = sel ? '#f0d9a0' : '#8a7a5c'; ctx.font = k.font(22, sel ? 'bold' : ''); ctx.fillText((sel ? '▸ ' : '') + t, W / 2 - 70 + i * 140, H / 2 + 26); k.linha(m, 'idx', i, W / 2 - 130 + i * 140, H / 2 - 2, 120, 40); });
        ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12); ctx.fillText(k.toque() ? 'Toque em SIM ou NÃO e de novo para confirmar · ☰ = NÃO' : '←/↑ ↓/→ escolher · E confirmar · Esc = NÃO', W / 2, H / 2 + 64); ctx.textAlign = 'left';
      },
    };
  };

  // ---------- entidades ----------
  const instalaTipos = function () {
    const K = V.KINDS; if (!K || K.tc_porta) return;
    // portão da Torre (fora e dentro): aberto pela história (abre), explica quando fechado
    K.tc_porta = {
      make(d) { return { id: d.id, to: d.to, spawn: d.spawn, label: d.label, abre: d.abre, texto: d.texto, fachada: d.fachada, alt: d.alt || 260, interna: d.interna, x: (d.tx + 0.5) * T(), y: 10 * T(), w: 4 * T(), t: 0 }; },
      rect() { return { x: this.x - 40, y: this.y - 110, w: 80, h: 112 }; },
      prompt(G) { const ok = !this.abre || V.cond(G, this.abre); return (ok ? (this.interna ? '' : 'Entrar: ') : '') + this.label + (ok ? '' : ' (fechado)'); },
      interact(G) {
        if (E()) E().emite(G, 'examinar', { id: this.id });
        if (this.abre && !V.cond(G, this.abre)) { G.say([{ text: this.texto || 'Fechado.' }]); return; }
        if (V.audio) V.audio.play('door'); G.changeRoom(this.to, this.spawn);
      },
      update(dt) { this.t += dt; },
      draw(ctx, cam, G) {
        if (this.fachada && V.art.desenhaConstrucao && V.art.desenhaConstrucao(ctx, this.fachada, this.x - cam.x, this.y - cam.y, this.alt)) return;
        const x = this.x - cam.x, y = this.y - cam.y;      // porta interna: batente de pedra com a tranca da Guarda
        ctx.fillStyle = '#2a2420'; ctx.fillRect(x - 30, y - 120, 60, 120); ctx.fillStyle = '#4a3e34'; ctx.fillRect(x - 36, y - 128, 72, 10);
        if (!(V.desenhaPorta && V.desenhaPorta(ctx, V.portaDe(this.id, V.PORTAS_FERRO), x, y + 1, 110))) { ctx.fillStyle = '#3a2e24'; ctx.fillRect(x - 22, y - 108, 44, 104); }   // porta de ferro de verdade, no batente
        if (this.abre && !V.cond(G, this.abre)) { ctx.fillStyle = '#7a6a4a'; ctx.fillRect(x - 30, y - 64, 60, 8); }
      },
    };
    // Trompa da Guarda: sempre a última prioridade do [E] (qualquer objeto perto ganha dela); só com Zero parado
    K.tc_trompa = {
      make() { return { id: 'tc_trompa', x: 0, y: 0, w: 1, h: 1 }; },
      rect() { const G = V.game, R = G.room; return { x: 0, y: 0, w: R.w * T(), h: R.h * T() }; },
      prompt(G) {
        const t = TC.init(G.S), P = G.player; if (!t.trompa || Math.abs(P.vx) > 20 || !P.onGround) return null;
        if (TC.emCombateAgora) return 'Trompa da Guarda (em combate)';
        if (!TC.liberado()) return 'Trompa da Guarda (aguarde ' + TC.faltam() + ' s)';
        return 'Soprar a Trompa: chamar o Capitão';
      },
      interact(G) { TC.chamaCapitao(G); },
      update(dt, G) { const P = G.player; this.x = P.x + P.w / 2 + 5000; this.y = P.y; },
      draw() {},
    };
    // lodo do Oásis Podre: veneno a quem pisa (o veneno do jogo não desce de 25% da vida)
    K.tc_lodo = {
      make(d) { return { x: d.tx * T(), y: 10 * T() - 14, w: d.w * T(), h: 16, t: Math.random() * 6 }; },
      update(dt, G) {
        this.t += dt; const P = G.player; if (G.frozen() || P.dead) return;
        if (P.onGround && V.overlap(P.rect(), this.rect())) { G.S.poison = Math.max(G.S.poison || 0, 3); if (!this._av) { this._av = true; G.toast('Lodo venenoso: saia dele.'); } }
      },
      draw(ctx, cam) {
        const x = this.x - cam.x, y = this.y - cam.y; if (x > V.W || x + this.w < 0) return;
        ctx.save(); ctx.fillStyle = 'rgba(70,120,40,0.55)'; ctx.fillRect(x, y + 4, this.w, 12);
        ctx.fillStyle = 'rgba(150,200,80,0.35)'; for (let i = 0; i < this.w; i += 37) { const b = (Math.sin(this.t * 2 + i) + 1) * 2; ctx.beginPath(); ctx.ellipse(x + i + 12, y + 7, 7 + b, 2.5, 0, 0, 7); ctx.fill(); }
        ctx.restore();
      },
    };
    // rajada da Fenda dos Ventos: empurra quem está no alto dos blocos, com aviso de areia antes
    K.tc_rajada = {
      make(d) { return { x: d.tx * T(), y: 0, w: d.w * T(), h: 8 * T(), t: 2 + Math.random() * 4, sopro: 0, dir: 1 }; },
      update(dt, G) {
        if (G.frozen()) return; this.t -= dt; const P = G.player;
        if (this.t <= 0 && this.sopro <= 0) { this.sopro = 1.4; this.dir = Math.random() < 0.5 ? -1 : 1; }
        if (this.t <= 0.8 && this.t > 0 && V.fx && Math.random() < dt * 20) V.fx.emit('dust', this.x + Math.random() * this.w, 7 * T(), { n: 1 });
        if (this.sopro > 0) { this.sopro -= dt; if (V.overlap(P.rect(), this.rect()) && !P.dead && !P.guarding) P.vx += this.dir * 520 * dt; if (this.sopro <= 0) this.t = 4 + Math.random() * 4; }
      },
      draw(ctx, cam) {
        if (this.sopro <= 0) return; ctx.save(); ctx.strokeStyle = 'rgba(220,200,160,0.3)'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 9; i++) { const y = 3 * T() + ((i * 53) % (5 * T())) - cam.y, x = this.x - cam.x + ((i * 97 + (1.4 - this.sopro) * 600 * this.dir) % this.w + this.w) % this.w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 * this.dir, y); ctx.stroke(); }
        ctx.restore();
      },
    };
  };

  // ---------- drops, XP e presença das criaturas ----------
  TC.drops = function (G, e) {
    const d = e.def, reg = V.TORRE_REGIOES[d.tcReg - 1], S = G.S; if (!reg) return;
    const sorte = V.economia && V.economia.sorteDrop ? V.economia.sorteDrop(S) : 1;
    const ganhou = [];
    for (const [o, ch, n] of V.TORRE_DROPS[d.tcCat] || []) {
      if (Math.random() >= Math.min(1, ch * sorte)) continue;
      if (o === 'mat') { S.mats[reg.mat] = (S.mats[reg.mat] || 0) + (n || 1); ganhou.push(V.MATS[reg.mat].name + ((n || 1) > 1 ? ' ×' + n : '')); }
      else TC.soltaItem(G, o, e);
    }
    const pc = V.TORRE_PECAS[d.tcReg], par = pc && (d.tcCat === 'elite' ? pc[0] : d.tcCat === 'chefe' ? pc[1] : null);
    if (par && V.itemDef(par[0]) && Math.random() < par[1] * sorte) TC.soltaItem(G, par[0], e);
    if (ganhou.length) G.toast('Recolheu: ' + ganhou.join(', '));
    if (MS()) for (const id of V.TORRE_CONTRATOS) if (MS().estado(S, id) === 'ativa') MS().confere(G, id);
  };
  TC.soltaItem = function (G, item, e) {
    const it = V.makeEntity({ type: 'item', id: 'drop_' + Math.random().toString(36).slice(2, 7), item, tx: Math.floor(e.cx() / T()), ty: Math.floor(e.feetY() / T()) }, G);
    if (it) { it.x = e.cx() + (Math.random() - 0.5) * 30; it.y = e.feetY(); it.drop = true; G.ents.push(it); }
  };
  // XP: a regra do jogo (V.xpMul, já reduz o fraco e limita o forte a 1,5x). Só na Torre: 8+ níveis abaixo, nada.
  TC.DIF_ZERO = 8;
  TC.xpDe = function (S, e) {
    const base = Math.max(1, Math.round(e.def.xp * V.xpMul(S.level, e.level)));
    return e.def.tcCat && S.level - e.level >= TC.DIF_ZERO ? 0 : base;
  };

  // ---------- desenho do tom (elite, raro, chefe) ----------
  const instalaInimigo = function () {
    const EP = V.Enemy && V.Enemy.prototype; if (!EP || EP._torre) return;
    EP._torre = true;
    const dr = EP.draw, up = EP.update;
    EP.draw = function (ctx, cam) {
      const d = this.def;
      if (!d || !d.tcCat) return dr.call(this, ctx, cam);
      const x = this.cx() - cam.x; if (x < -400 || x > V.W + 400) return;      // fora da tela: não desenha
      if (d.tom && !this.dead) { ctx.save(); ctx.filter = d.tom; try { dr.call(this, ctx, cam); } finally { ctx.restore(); } }
      else dr.call(this, ctx, cam);
      if ((d.tcCat === 'elite' || d.tcCat === 'chefe' || d.tcCat === 'raro') && !this.dead) {   // marca de categoria sobre a cabeça (losango)
        const y = this.y - cam.y - 10, c = d.tcCat === 'chefe' ? '#e0483a' : d.tcCat === 'elite' ? '#e8b040' : '#7ac8e0';
        ctx.save(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    };
    // desempenho: longe e sem caçar, a criatura anda em passos de 3 quadros (continua andando, não congela)
    EP.update = function (dt, G) {
      if (this.def && this.def.tcCat && !this.dead && (this.state === 'patrol' || this.state === 'search')) {
        const P = G.player, dist = Math.abs(this.cx() - (P.x + P.w / 2));
        if (dist > 1500) { this._tcAcc = (this._tcAcc || 0) + dt; this._tcN = (this._tcN || 0) + 1; if (this._tcN % 3) { TC.stats.pulados++; return; } const a = this._tcAcc; this._tcAcc = 0; return up.call(this, Math.min(a, 0.1), G); }
      }
      this._tcN = 0; this._tcAcc = 0;
      return up.call(this, dt, G);
    };
  };

  // ---------- ligações (envolve funções existentes; não edita arquivos de outras equipes) ----------
  TC.instala = function () {
    if (TC._ok) return; const G = V.game; if (!G || !G.update) return; TC._ok = true;
    instalaTipos(); instalaMenus();
    if (V.predador) { V.predador.instala(); const r0 = V.predador.roteiro; V.predador.roteiro = function (e, G2) { return e && e.def && e.def.tcCat ? false : r0.call(this, e, G2); }; }   // criaturas da Torre caçam desde o nascimento (até chefe e especial)
    instalaInimigo();
    // especiais das espécies-base (esp de data/especiais.js) para especial, elite e chefe
    for (const k in V.ENEMIES) { const d = V.ENEMIES[k]; if (d.tcCat && /^(especial|elite|chefe|raro)$/.test(d.tcCat) && V.ESPECIAIS_DE && V.ESPECIAIS_DE[d.tcBase] && !d.esp) d.esp = V.ESPECIAIS_DE[d.tcBase]; }
    if (V.director && !V.director.emCombate) V.director.emCombate = TC.emCombate;
    // relógio de segurança
    const upd = G.update; G.update = function (dt) { const r = upd.apply(this, arguments); TC.tick(dt, G); return r; };
    // XP da Torre: zera o abate muito abaixo (só o XP do abate; recompensas de contrato seguem)
    const gx = G.giveXp; G.giveXp = function (n, why) {
      if (G._tcZera && why === G._tcZera) { G._tcZera = null; G.toast('Fraca demais para ensinar algo: sem XP.'); return; }
      return gx.apply(this, arguments);
    };
    const ok = G.onKill; G.onKill = function (e) {
      const d = e && e.def; if (!d || !d.tcCat) return ok.apply(this, arguments);
      if (TC.xpDe(G.S, e) === 0) G._tcZera = d.name;
      e.dropsOv = [];          // o drop da Torre é TC.drops (material em S.mats, tabela por categoria)
      try { return ok.apply(this, arguments); } finally { G._tcZera = null; TC.drops(G, e); }
    };
    // ao entrar: raras só às vezes, teto de população, passagens a pé, fim da viagem ao voltar a pé
    const lr = G.loadRoom; G.loadRoom = function (id) {
      const r = lr.apply(this, arguments);
      const R = sala(id), S = G.S, t = TC.init(S);
      if (R && R.torre) {
        let n = 0;
        for (const e of G.ents) if (e.type === 'enemy' && e.def && e.def.tcCat) {
          if (e.def.tcCat === 'raro' && Math.random() > 0.35) { e.removed = true; continue; }
          if (++n > TC.MAX_ATIVOS) e.removed = true;
        }
        G.ents = G.ents.filter((e) => !e.removed);
      }
      if (R && R.atrio && t.viagem && !t.transito) { t.viagem = null; delete S.flags.tc_viagem_norte; delete S.flags.tc_viagem_sul; }   // voltou a pé: a viagem acabou
      return r;
    };
    // conservação: passagens descobertas a pé (a chegada por exit/porta vinda de outra sala da Torre)
    if (E()) E().on('entrou', (G2, d) => {
      const t = TC.init(G2.S), reg = TC.regiao(d.id);
      const viz = TC._ultima && (sala(d.id).entities || []).some((x) => x.to === TC._ultima);
      if (reg && !t.transito && viz) { if (!G2.S.flags['tc_pe_r' + reg.n]) { G2.S.flags['tc_pe_r' + reg.n] = true; G2.toast('Caminho descoberto a pé: ' + reg.nome); } if (MS() && MS().estado(G2.S, 'TC7') === 'ativa') MS().confere(G2, 'TC7'); }
      TC._ultima = d.id;
    });
    // salvamento: repara a viagem ao carregar (e campo novo em saves antigos)
    if (V.mundo && V.mundo.repara) { const rp = V.mundo.repara; V.mundo.repara = function (S) { const r = rp.apply(this, arguments); TC.repara(S); return r; }; }
    const ng = G.newGame; G.newGame = function () { const r = ng.apply(this, arguments); TC.init(G.S); TC.calma = 99; return r; };
    const ls = G.loadSlot; G.loadSlot = function () { TC.calma = 99; TC._ultima = null; return ls.apply(this, arguments); };
  };
})((window.V = window.V || {}));
