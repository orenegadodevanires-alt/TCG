(function (V) {
  'use strict';
  // Respeito da Guarda (pedido do autor, 13/11).
  //  - S.respeito vai de 0 a 100. Sobe com as missões concluídas, as promoções de classe e os chefes derrubados.
  //  - Os soldados da cidade (figurantes de farda) mudam a fala conforme o nível de respeito.
  //  - Respeito alto (Admirado ou mais): às vezes um soldado se oferece para acompanhar Zero. Aceitando
  //    ([E] enquanto a oferta dura), ele vira escolta (motor de aliados, src/aliados.js):
  //      - segue Zero de mapa em mapa e luta do lado dele;
  //      - a vida dele aparece na cabeça e no painel do HUD;
  //      - ele não recebe itens de Zero (regra do autor);
  //      - quando morre, morre: Zero segue sem ele, sem falha de missão, e aquele soldado não volta mais à cidade.
  //  - Estado no save: S.respeito, S.escolta {nome, spr, origem, ...}, S.caidosGuarda [origens],
  //    S.ofertaGuarda {id: dia}.
  const RS = (V.respeito = {});
  RS.NIVEIS = [[0, 'Desconfiança'], [15, 'Tolerado'], [35, 'Respeitado'], [60, 'Admirado'], [85, 'Lenda da Guarda']];
  RS.OFERTA_MIN = 60;
  // grupo (pedido do autor de 13/11): Zero e no máximo 2 soldados. O segundo só com respeito muito alto.
  RS.SEGUNDO_MIN = 95;
  RS.vaga = (S) => (!S.escolta ? 'escolta' : !S.escolta2 && RS.valor(S) >= RS.SEGUNDO_MIN ? 'escolta2' : null);
  RS.escoltas = (S) => [S.escolta, S.escolta2].filter(Boolean);
  RS.GANHO = { missao: 5, promocao: 12, chefe: 4, gigante: 7 };
  RS.FALAS = [
    ['Circulando, garoto.', 'Sem confusão por aqui.', 'Mãos onde eu possa ver.', 'Criança sozinha na rua... que beleza.'],
    ['Hum. Você de novo.', 'Cuidado lá fora.', 'Dizem que você trabalha direito. Vamos ver.', 'Não arrume briga perto da muralha.'],
    ['Bom trabalho na última missão.', 'A tropa comenta de você.', 'Se precisar, a Guarda está aqui.', 'Você segura a linha melhor que muito veterano.'],
    ['Às ordens, caçador.', 'É uma honra te ver por aqui.', 'Os recrutas querem ser como você.', 'Quando você passa, a tropa endireita as costas.'],
    ['Saudação ao caçador!', 'Lenda da Guarda. Passe.', 'Onde você for, a Guarda vai atrás.', 'Contam histórias suas no quartel. Algumas até verdadeiras.'],
  ];
  RS.OFERTA = ['Caçador! Deixa eu ir com você. Quero lutar do seu lado.', 'A próxima caçada... posso ir junto? Não vou te atrasar.', 'Me leva. Prefiro morrer lutando com você do que de tédio na muralha.'];
  RS.ACEITA = ['Às ordens. Até o fim.', 'Pode contar comigo.', 'Vamos. Eu cubro suas costas.'];
  RS.DICAS = ['Atrás de você!', 'Segura a linha!', 'Estou aqui.', 'Mais um!', 'Não para, caçador!'];
  RS.ULTIMAS = ['Foi uma honra...', 'Segue... sem mim...', 'Diz à tropa... que eu lutei...'];
  RS.NOMES = ['Breno', 'Caio', 'Dario', 'Edgar', 'Fabian', 'Heitor', 'Ivan', 'Jonas', 'Leon', 'Marcos', 'Nestor', 'Otto', 'Rui', 'Silas', 'Tadeu', 'Vítor',
    'Aurélio', 'Bastião', 'Cássio', 'Dimas', 'Emílio', 'Félix', 'Gaspar', 'Hugo', 'Isaque', 'Jairo', 'Lauro', 'Moisés', 'Noel', 'Osmar', 'Pável', 'Quirino', 'Rômulo', 'Sandro', 'Tomás', 'Ulisses', 'Valter', 'Zeno'];
  // Patentes da Guarda. O recruta novo começa como Recruta e sobe uma patente a cada 3 dias de serviço (até Sargento).
  RS.PATENTES = ['Recruta', 'Soldado', 'Cabo', 'Sargento', 'Tenente'];
  // Base da Guarda (pedido do autor de 13/11): a Caserna da Fortaleza Fozag forma soldados novos. De tempos em
  // tempos um recruta sai pela porta da Caserna, no Pátio da Fortaleza, e marcha para o posto vago.
  RS.BASE = { sala: 'fort_a', porta: 'pv_caserna' };
  RS.FORMA_MIN = 6 * 60;       // minutos de jogo entre um recruta formado e o próximo
  RS.VIAGEM_MIN = 120;         // minutos de jogo da Caserna até o posto

  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  RS.valor = (S) => Math.max(0, Math.min(100, (S && S.respeito) || 0));
  RS.nivel = (S) => { const v = RS.valor(S); let n = 0; RS.NIVEIS.forEach(([m], i) => { if (v >= m) n = i; }); return n; };
  RS.nomeNivel = (S) => RS.NIVEIS[RS.nivel(S)][1];
  RS.ganha = function (G, n, motivo) {
    const S = G.S, antes = RS.nivel(S);
    S.respeito = Math.max(0, Math.min(100, RS.valor(S) + n));
    if (n > 0 && G.toast) G.toast('Respeito da Guarda +' + n + (motivo ? ' (' + motivo + ')' : ''));
    if (RS.nivel(S) > antes && G.toast) G.toast('A Guarda agora te vê com ' + RS.nomeNivel(S).toLowerCase() + (RS.nivel(S) >= 3 ? '. Alguns soldados podem se oferecer para te acompanhar.' : '.'));
  };
  const dia = (G) => (G.S && G.S.dia) || 1;
  RS.agora = (S) => ((S && S.dia) || 1) * 1440 + ((S && S.min) || 0);      // minutos absolutos (S.min volta a 0 todo dia)

  // ---------- soldados da cidade ----------
  // nome e patente do soldado do posto: o original do posto, ou o substituto formado na Caserna
  RS.identidade = function (G, e) {
    const S = G.S, sub = (S.substitutos || {})[e.origemGuarda];
    if (sub && RS.agora(S) >= sub.chega && !(sub.caiu >= sub.formado)) { e.nomeProprio = sub.nome; e.patente = RS.patenteDe(S, sub); }
    else { e.nomeProprio = RS.NOMES[h32(e.origemGuarda + ':s') % 16]; e.patente = RS.PATENTES[1 + (h32(e.origemGuarda + ':p') % 3)]; }
    e.nomeSoldado = e.patente + ' ' + e.nomeProprio;
  };
  RS.patenteDe = (S, sub) => RS.PATENTES[Math.min(3, Math.floor(Math.max(0, RS.agora(S) - sub.formado) / (3 * 1440)))];
  RS.origem = (G, e) => G.room.id + ':' + V.rotinas.figurantes().indexOf(e);
  // quem caiu ou está com Zero não aparece na cidade
  RS.limpaSala = function (G, figs) {
    const S = G.S, fora = new Set([...(S.caidosGuarda || []), ...RS.escoltas(S).map((x) => x.origem)]);
    for (const o in S.substitutos || {}) { const sb = S.substitutos[o]; if (RS.agora(S) >= sb.chega && !(sb.caiu >= sb.formado) && !RS.escoltas(S).some((x) => x.origem === o)) fora.delete(o); }   // o posto já tem gente nova
    figs.forEach((e, i) => { if (e.soldado && !e.recruta) { e.origemGuarda = G.room.id + ':' + i; RS.identidade(G, e); } });
    const sai = figs.filter((e) => e.soldado && fora.has(e.origemGuarda));
    if (!sai.length) return;
    for (const e of sai) { e.removed = true; const k = figs.indexOf(e); if (k >= 0) figs.splice(k, 1); }
    G.ents = G.ents.filter((e) => !sai.includes(e));
  };
  // ---------- a Caserna forma soldados ----------
  RS.vagas = (S) => (S.caidosGuarda || []).filter((o) => !(S.substitutos && S.substitutos[o] && S.substitutos[o].formado > (S.substitutos[o].caiu || -1)));
  RS.novoNome = function (S) { const n = (S.guardaFormados = (S.guardaFormados || 0) + 1); return RS.NOMES[16 + ((n * 7) % (RS.NOMES.length - 16))] + (n > RS.NOMES.length - 16 ? ' ' + 'IVX'[n % 3] : ''); };
  RS.forma = function (G) {
    const S = G.S, agora = RS.agora(S);
    if (S.guardaUltima == null) S.guardaUltima = agora;
    if (agora - S.guardaUltima < RS.FORMA_MIN) return null;
    S.guardaUltima = agora;
    const vaga = RS.vagas(S)[0];
    const rec = { nome: RS.novoNome(S), formado: agora, chega: agora + RS.VIAGEM_MIN, posto: vaga || null };
    if (vaga) { S.substitutos = S.substitutos || {}; S.substitutos[vaga] = { nome: rec.nome, formado: agora, chega: rec.chega, caiu: (S.substitutos[vaga] || {}).caiu }; }
    (S.recrutas = S.recrutas || []).push(rec); if (S.recrutas.length > 12) S.recrutas.shift();
    RS._sair = (RS._sair || []).concat([rec]);           // se Zero estiver no Pátio, o recruta sai pela porta agora
    return rec;
  };
  // no Pátio: o recruta formado sai da Caserna e marcha para fora do mapa (rumo ao posto)
  RS.saiDaCaserna = function (G, rec) {
    if (!G.room || G.room.id !== RS.BASE.sala || !V.rotinas || !V.rotinas.criaExtra) return null;
    const porta = G.ents.find((e) => e.id === RS.BASE.porta); if (!porta) return null;
    const saidas = G.ents.filter((e) => e.kind === 'exit'), destino = saidas.length ? saidas.reduce((a, b) => (Math.abs(b.x - porta.x) < Math.abs(a.x - porta.x) ? b : a)).x : porta.x - 900;
    const e = V.rotinas.criaExtra(G, { o: 'soldado', marcha: destino }, porta.x, { porta: true }); if (!e) return null;
    e.recruta = rec; e.vel = 95; e.nomeProprio = rec.nome; e.patente = 'Recruta'; e.nomeSoldado = 'Recruta ' + rec.nome; e.origemGuarda = 'caserna:' + rec.nome;
    V.vida && V.vida.fala(G, e, rec.posto ? 'Formado hoje. Me mandaram para um posto vago.' : 'Formado hoje. Às ordens da Guarda.', 3); e.falando = 2.8;
    return e;
  };
  let acum = 0;
  RS.update = function (dt, G) {
    if (!G || G.scene !== 'play' || G.dialog || G.menu || !V.rotinas || !V.vida) return;
    acum += dt; if (acum < 0.4) return; acum = 0;
    const P = G.player; if (!P) return; const S = G.S, px = P.x + P.w / 2, nv = RS.nivel(S);
    // a Caserna forma um recruta de tempos em tempos (relógio do jogo); no Pátio ele aparece saindo pela porta
    RS.forma(G);
    if (RS._sair && RS._sair.length) { if (G.room && G.room.id === RS.BASE.sala) RS.saiDaCaserna(G, RS._sair.shift()); else RS._sair = []; }
    // recruta que chegou ao fim do Pátio some pela saída (foi para o posto)
    for (const e of V.rotinas.figurantes().slice()) if (e.recruta && e.cfg && e.cfg.marcha != null && Math.abs(e.x - V.clamp(e.cfg.marcha, e.tr.x0, e.tr.x1)) < 14) {
      e.removed = true; G.ents = G.ents.filter((x) => x !== e); const F = V.rotinas.figurantes(), k = F.indexOf(e); if (k >= 0) F.splice(k, 1);
    }
    // com escolta, os monstros também caçam o soldado (ele luta e pode morrer de verdade)
    if (S.escolta || S.escolta2) for (const m of G.ents) if (m.type === 'enemy' && !(m.def && m.def.soldado) && !m.huntAllies) m.huntAllies = true;
    for (const e of V.rotinas.figurantes()) {
      if (!e.soldado || e.dentro || e.medo || e.luta || e.removed) continue;
      if (e.oferta && G.time > e.oferta) { e.oferta = 0; e.prompt = null; e.interact = null; }
      if (Math.abs(e.x - px) > 150 || Math.abs(e.y - (P.y + P.h)) > 120 || e._viuR) continue;
      e._viuR = true;
      S.ofertaGuarda = S.ofertaGuarda || {};
      const pode = nv >= 3 && RS.vaga(S) && S.ofertaGuarda[e.origemGuarda] !== dia(G) && h32(e.origemGuarda + ':' + dia(G)) % 100 < 45;
      if (pode) RS.oferece(G, e);
      else { V.vida.fala(G, e, RS.FALAS[nv][h32(e.origemGuarda + ':' + Math.floor(G.time / 60)) % RS.FALAS[nv].length], 2.8); e.falando = 2.6; }
      e.face = px > e.x ? 1 : -1;
    }
  };
  RS.oferece = function (G, e) {
    G.S.ofertaGuarda[e.origemGuarda] = dia(G);
    e.oferta = G.time + 30; e.alvo = null; e.pausa = 30; e.conv = null;
    V.vida.fala(G, e, RS.OFERTA[h32(e.origemGuarda) % RS.OFERTA.length], 4); e.falando = 3.5;
    e.prompt = () => (e.oferta && RS.vaga(G.S) ? 'Aceitar ' + e.nomeSoldado + ' como escolta' : null);
    e.interact = (G2) => RS.alista(G2, e);
  };

  // ---------- escolta (aliado) ----------
  RS.perfil = function (G, esc, slot) {
    const lv = (G.S.level || 1);
    slot = slot || 'escolta';
    V.ALIADOS[slot] = {
      nome: esc.nome, spr: esc.spr, npc: 'soldado', h: 98, ah: 104, hp: esc.maxHp, sp: 100, dano: Math.round(10 + lv * 0.7), alcance: 74, cad: 1.05,
      vel: 165, def: 0.7, esp: [], custo: 999, cor: '200,180,120', escolta: true, semItens: true, dicas: RS.DICAS, slot,
    };
    return V.ALIADOS[slot];
  };
  RS.alista = function (G, e) {
    const S = G.S, slot = RS.vaga(S); if (!slot || !e.oferta) return;
    const lv = S.level || 1, maxHp = Math.round(240 + lv * 6);
    S[slot] = { nome: e.nomeSoldado, spr: e.vis && e.vis.spr ? e.vis.spr.split('~')[0] : 'recruta', origem: e.origemGuarda, maxHp, desde: dia(G) };
    RS.perfil(G, S[slot], slot);
    S.aliados = S.aliados || {}; S.aliados[slot] = { hp: maxHp, sp: 100 };
    V.vida.fala(G, e, RS.ACEITA[h32(e.origemGuarda) % RS.ACEITA.length], 2.5);
    // o soldado sai da rotina da cidade e entra como escolta no mesmo lugar
    e.removed = true; G.ents = G.ents.filter((x) => x !== e); const F = V.rotinas.figurantes(), k = F.indexOf(e); if (k >= 0) F.splice(k, 1);
    RS.poe(G, e.x, slot);
    if (V.audio) V.audio.play('pickup');
    G.toast(S[slot].nome + (slot === 'escolta2' ? ' entra no grupo. Agora são três: você e dois soldados.' : ' agora te acompanha. Ele vai até o fim do seu lado.'));
  };
  RS.poe = function (G, x, slot) {
    const S = G.S;
    if (!slot) { const r = RS.poe(G, x, 'escolta'); RS.poe(G, x != null ? x - 50 : null, 'escolta2'); return r; }
    if (!S[slot] || !V.KINDS.aliado || !V.makeEntity) return null;
    if (G.ents.some((a) => a.kind === 'aliado' && a.perfil === slot)) return null;
    RS.perfil(G, S[slot], slot);
    const P = G.player, px = x != null ? x : P.x - P.face * (slot === 'escolta2' ? 120 : 70);
    const a = V.makeEntity({ type: 'aliado', id: slot, perfil: slot, tx: Math.max(1, Math.floor(px / V.TILE)), ty: 10, modo: 'segue' }, G);
    if (!a) return null;
    a.x = px - a.w / 2; a.y = P.y + P.h - a.h; G.ents.push(a); return a;
  };
  RS.morreu = function (G, a) {
    const S = G.S, slot = a && a.perfil === 'escolta2' ? 'escolta2' : 'escolta', esc = S[slot]; if (!esc) return;
    S.caidosGuarda = S.caidosGuarda || []; if (!S.caidosGuarda.includes(esc.origem)) S.caidosGuarda.push(esc.origem);
    if (S.substitutos && S.substitutos[esc.origem]) S.substitutos[esc.origem].caiu = RS.agora(S);   // o substituto também caiu: o posto vagou de novo
    if (S.aliados) delete S.aliados[slot];
    S[slot] = null;
    V.vida && V.vida.fala(G, a, RS.ULTIMAS[h32(esc.origem) % RS.ULTIMAS.length], 3);
    // o corpo some aos poucos e fica o túmulo, para sempre
    a.someEm = (G.time || 0) + 4; RS.cova(G, a, esc);
    G.toast(esc.nome + ' caiu ao seu lado. Zero segue sem ele.');
    if (V.audio) V.audio.play('death');
  };
  // ---------- túmulos dos que caíram ao lado de Zero (pedido do autor, 13/11) ----------
  // Ficam para sempre onde o soldado caiu: monte de terra com o poste do escudo da Guarda (peça alvo_escudo do
  // pacote de mecanismos; o autor preferiu sem a estátua). Quando Zero passa em frente, aparece "Lembranças do <patente> <nome>" e uma frase.
  RS.EPITAFIOS = [
    'Aqui descansa {n}. Segurou a linha até o último fôlego.',
    '{n} não recuou. A Guarda lembra.',
    'Caiu ao lado do caçador. Nenhum passo para trás.',
    'Que a areia guarde {n} como ele guardou os nossos.',
    'Morreu de pé, com a lança na mão. Honra a {n}.',
    'Lutou por quem nem sabia o nome dele. Agora sabem: {n}.',
    'Escolheu ir junto. Ficou para que outros voltassem.',
    'O turno de {n} acabou. A vigília dele, nunca.',
  ];
  RS.cova = function (G, a, ref) {
    const S = G.S, esc = ref || S.escolta || {}, nome = (a.P && a.P.nome) || esc.nome || 'Soldado';
    const t = { sala: G.room.id, x: Math.round(a.x + a.w / 2), y: Math.round(a.y + a.h), nome, dia: S.dia || 1, frase: RS.EPITAFIOS[h32(nome + ':' + G.room.id) % RS.EPITAFIOS.length].replace(/\{n\}/g, nome) };
    (S.tumulos = S.tumulos || []).push(t);
    RS.poeCova(G, t); return t;
  };
  RS.poeCova = function (G, t) {
    if (!V.makeEntity || G.ents.some((e) => e.kind === 'tumulo' && e.ref === t)) return null;
    const e = V.makeEntity({ type: 'tumulo', tx: Math.floor(t.x / V.TILE), ty: 10, ref: t }, G); if (!e) return null;
    e.x = t.x; e.y = t.y; G.ents.push(e); return e;
  };
  V.KINDS.tumulo = {
    make(d) { return { id: 'tumulo_' + d.ref.sala + '_' + d.ref.x, ref: d.ref, x: d.ref.x, y: d.ref.y, t: 0, perto: false }; },
    update(dt, G) {
      this.t += dt; const P = G.player; if (!P) return;
      const perto = Math.abs(P.x + P.w / 2 - this.x) < 70 && Math.abs(P.y + P.h - this.y) < 90;
      if (perto && !this.perto) RS.lembranca = { t: G.time, ref: this.ref };      // passou em frente: a lembrança aparece
      this.perto = perto;
    },
    draw(ctx, cam) {
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
      if (x < -120 || x > V.W + 120) return;
      // monte de terra (escuro em baixo, com pedras)
      ctx.save();
      const g = ctx.createRadialGradient(x, y - 4, 4, x, y - 2, 52); g.addColorStop(0, '#6b5238'); g.addColorStop(0.7, '#4a3826'); g.addColorStop(1, 'rgba(40,30,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 2, 50, 13, 0, Math.PI, 0); ctx.lineTo(x + 50, y + 1); ctx.lineTo(x - 50, y + 1); ctx.fill();
      ctx.fillStyle = '#7d6a55'; for (const [dx, r] of [[-30, 4], [-14, 3], [8, 4.5], [27, 3.5]]) { ctx.beginPath(); ctx.ellipse(x + dx, y - 3, r * 1.3, r, 0, 0, 7); ctx.fill(); }
      ctx.restore();
      // o poste com o escudo da Guarda fincado na terra (escolha do autor: limpo, sem estátua)
      const MZ = V.mecanismos;
      if (!(MZ && MZ.peca && MZ.peca(ctx, 'alvo_escudo', x, y - 6, 104))) { ctx.fillStyle = '#5a4026'; ctx.fillRect(x - 3, y - 100, 6, 96); ctx.fillRect(x - 22, y - 80, 44, 6); }
    },
  };
  RS.desenhaLembranca = function (ctx, G) {
    const L = RS.lembranca; if (!L || G.scene !== 'play' || G.menu || G.dialog) return;
    const dt = G.time - L.t; if (dt > 6) { RS.lembranca = null; return; }
    const a = Math.min(1, dt / 0.6) * Math.min(1, (6 - dt) / 1), W = V.W;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
    const gr = ctx.createLinearGradient(0, 120, 0, 190); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(8,6,4,0.72)'); gr.addColorStop(0.7, 'rgba(8,6,4,0.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 118, W, 76);
    ctx.fillStyle = '#d9c39a'; ctx.font = 'italic 15px Georgia, serif'; ctx.fillText('Lembranças do ' + L.ref.nome, W / 2, 146);
    ctx.fillStyle = '#efe4c8'; ctx.font = '17px Georgia, serif'; ctx.fillText(L.ref.frase, W / 2, 172);
    ctx.restore();
  };
  // salas onde a escolta não entra: arenas, duelos e missões com aliado próprio
  RS.salaAceita = (G) => !!(G.room && !G.room.arena && !G.room.mcAliado && !G.room.duelo);

  RS.instala = function () {
    if (RS._ok) return; RS._ok = true;
    const G = V.game, AL = V.aliados, K = V.KINDS.aliado;
    if (V.estado) {
      V.estado.on('missao_feita', (G2) => RS.ganha(G2, RS.GANHO.missao, 'missão concluída'));
      V.estado.on('promocao', (G2) => RS.ganha(G2, RS.GANHO.promocao, 'promoção'));
      V.estado.on('matou', (G2, d) => { const e = d && d.e; if (!e || !e.def) return; if (e.gigante || (e.def && e.def.gigante)) RS.ganha(G2, RS.GANHO.gigante, 'chefe derrubado'); else if (e.def.chefe) RS.ganha(G2, RS.GANHO.chefe, 'chefe derrubado'); });
    }
    // rotinas: tirar da cidade quem caiu ou está com Zero
    const RT = V.rotinas;
    if (RT) { const ae = RT.aoEntrar; RT.aoEntrar = (G2, figs) => { if (ae) ae(G2, figs); RS.limpaSala(G2, figs); }; }
    // escolta: desenho do soldado, sem itens, morte sem falha de missão
    if (K) {
      const dr = K.draw, pr = K.prompt, it = K.interact;
      K.draw = function (ctx, cam, G2) {
        if (!this.P || !this.P.escolta) return dr.call(this, ctx, cam, G2);
        const x = this.x + this.w / 2 - cam.x, y = this.y + this.h - cam.y, a = this.atk;
        const st = this.caido ? 'dead' : a ? (a.feito ? 'strike' : 'windup') : this.moving ? 'patrol' : 'idle';
        const A = V.art, pe = A._ent; A._ent = this;
        try { A.drawStatic(this.P.spr, ctx, x, y, this.face, st, this.t, a ? a.t : 0, this.flash, this.caido ? (this.caidoT || 1) : 0, { windup: a ? a.wind : 0.3 }, 1); } finally { A._ent = pe; }
        if (!this.caido) AL.barra(ctx, x - 24, y - (this.P.ah || this.P.h) - 16, 48, this.hp / this.maxHp, this.sp / this.maxSp);
      };
      K.prompt = function (G2) { if (this.P && this.P.semItens) return null; return pr.call(this, G2); };
      K.interact = function (G2) { if (this.P && this.P.semItens) { AL.fala(G2, this, this.P.dicas[Math.floor(Math.random() * this.P.dicas.length)], 1.8); return; } return it.call(this, G2); };
      const up = K.update;
      K.update = function (dt, G2) {
        if (this.caido && this.P && this.P.escolta) { this.caidoT = Math.min(1, (this.caidoT || 0) + dt * 2); if (this.someEm && G2.time > this.someEm) this.gone = this.removed = true; }
        return up.call(this, dt, G2);
      };
    }
    if (AL) {
      const fa = AL.falha; AL.falha = function (G2, a) { if (a && a.P && a.P.escolta) return RS.morreu(G2, a); return fa.apply(this, arguments); };
      const ent = AL.entrega; AL.entrega = function (G2, a) { if (a && a.P && a.P.semItens) return false; return ent.apply(this, arguments); };
    }
    // a escolta acompanha Zero de mapa em mapa
    const lr = G.loadRoom;
    G.loadRoom = function () {
      const r = lr.apply(this, arguments);
      try { if (G.S && (G.S.escolta || G.S.escolta2) && RS.salaAceita(G)) RS.poe(G); } catch (e) { console.error(e); }
      try { for (const t of (G.S && G.S.tumulos) || []) if (G.room && t.sala === G.room.id) RS.poeCova(G, t); } catch (e) { console.error(e); }
      return r;
    };
    if (V.ui && V.ui.draw) { const ud = V.ui.draw; V.ui.draw = function (ctx, G2) { ud.apply(this, arguments); try { RS.desenhaLembranca(ctx, G2); } catch (e) { /* */ } }; }
    const upd = G.update;
    G.update = function (dt) { const r = upd.apply(this, arguments); try { if (!(V.carregando && V.carregando.bloqueia())) RS.update(dt, G); } catch (e) { console.error(e); } return r; };
    // nome do soldado sobre a cabeça, como os moradores
    if (V.vidaUrbana) { const rot = V.vidaUrbana.rotulo; V.vidaUrbana.rotulo = (e) => (e.soldado ? (e.nomeSoldado ? e.nomeSoldado + ' · Guarda' + (e.oferta ? ' · quer te acompanhar' : '') : null) : rot(e)); }
  };
})((window.V = window.V || {}));
