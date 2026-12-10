(function (V) {
  'use strict';
  // Classes e técnicas no estilo Ragnarok (dados em data/progressao.js; docs/PROPOSTA_RAGNAROK.md, etapa 2;
  // refeitas na Operação 02, docs/AUDITORIA_CLASSES.md).
  //  - S.classe (aprendiz, gatuno, mercenario) muda SÓ pela prova com o Oficial da Guarda (src/classes.js,
  //    data/provas_guarda.js), nunca pela etapa do roteiro. Trocar de classe zera o nível de classe e mantém
  //    atributos e técnicas (regra do Ragnarok). Pontos de técnica não gastos passam para a classe nova.
  //  - títulos (S.titulos: 'sicario') liberam técnicas próprias e somam um bônus fixo; não são classe.
  //  - técnicas de história (missao) entram pela etapa, qualquer que seja a classe (nada se perde com a fusão).
  //  - salvamentos antigos (classes gatuno/mercenario/algoz/sicario da configuração anterior): TC.migra.
  //  - nível de classe com XP própria (a mesma XP que o nível de base recebe); 1 ponto por nível.
  //  - bônus de atributo da classe em degraus, só enquanto Zero estiver nela.
  //  - técnicas ativas em três atalhos (teclas 1, 2, 3; H usa o atalho escolhido, Q troca o escolhido;
  //    no toque, o botão "Técnica").
  const TC = (V.tecnicas = {});
  const CL = () => V.CLASSES, TE = () => V.TECNICAS;
  // chefe de verdade, inclusive os da Torre e das Rotas (tcCat/rotaCat), que não têm def.chefe
  const ehChefe = (e) => !!(e && e.def && (V.ehChefe ? V.ehChefe(e.def) : e.def.chefe));

  TC.init = function (S) {
    if (!S) return S;
    if (S.tec == null) S.tec = {};
    if (!S.atalhos) S.atalhos = [null, null, null];
    if (S.atalhoSel == null) S.atalhoSel = 0;
    // Origami (superprompt de 18/11): seis espaços de técnicas equipadas e a técnica preparada para o botão Técnica.
    // Salvamentos de antes trazem os três atalhos antigos para os três primeiros espaços, na mesma ordem.
    if (!Array.isArray(S.origami)) {
      S.origami = [null, null, null, null, null, null];
      (S.atalhos || []).forEach((id, i) => { if (id && i < 6 && !S.origami.includes(id)) S.origami[i] = id; });
      if (S.tecPreparada === undefined) S.tecPreparada = S.atalhos[S.atalhoSel] || S.origami.find(Boolean) || null;
    }
    while (S.origami.length < 6) S.origami.push(null);
    if (S.origami.length > 6) S.origami.length = 6;
    if (S.tecPreparada === undefined) S.tecPreparada = null;
    if (S.classeV !== 2 || !CL()[S.classe]) TC.migra(S);   // partida nova, salvamento de antes das classes ou da configuração antiga
    if (S.pontosTec == null) S.pontosTec = 0;
    if (!S.provas) S.provas = {};
    if (!Array.isArray(S.titulos)) S.titulos = [];
    return S;
  };
  // classe equivalente à idade de Zero na etapa (o teto que o capítulo permite; a classe real vem da prova)
  TC.classeDoPasso = function (step) { let c = 'aprendiz'; for (const k of V.ORDEM_CLASSES) if (step >= CL()[k].passo) c = k; return c; };
  const antigaDoPasso = (step) => { let c = 'aprendiz'; for (const k of V.ORDEM_ANTIGA) if (step >= V.CLASSES_ANTIGAS[k].desde) c = k; return c; };
  // ---------- migração (configuração anterior -> três classes + título) ----------
  // Converte para a classe nova equivalente à idade; dá como feita a prova cujo ponto de trava o salvamento
  // já passou (ou que a classe convertida já pressupõe); nunca mexe em pontos gastos, técnicas ou atributos.
  // Os níveis de classe já ganhos no sistema antigo são somados e repartidos pelas classes novas.
  TC.PASSA_TRAVA = { aprendiz: (S) => !!(S.flags && S.flags.ordem_recebida) || (S.step || 1) > 30,
    gatuno: (S) => !!(S.flags && S.flags.c09_fim), mercenario: (S) => !!(S.flags && (S.flags.semdesc_ini || S.flags.representante)) || (S.step || 1) > 127 };
  TC.migra = function (S) {
    const OA = V.CLASSES_ANTIGAS, OO = V.ORDEM_ANTIGA, step = S.step || 1, flags = S.flags || {};
    const somaAntes = (lista, cfg, i) => { let p = 0; for (let k = 0; k < i; k++) p += cfg[lista[k]].max - 1; return p; };
    let niveis = 0; const velha = S.classe;
    if (!velha) {             // salvamento de antes das classes (ou partida nova): os pontos das classes anteriores vêm juntos
      const p = somaAntes(OO, OA, OO.indexOf(antigaDoPasso(step)));
      S.pontosTec = (S.pontosTec || 0) + p; niveis = p;
    } else if (OA[velha]) niveis = somaAntes(OO, OA, OO.indexOf(velha)) + Math.max(0, (S.nivelClasse || 1) - 1);
    const nova = TC.classeDoPasso(step), i = V.ORDEM_CLASSES.indexOf(nova), c = CL()[nova];
    const antes = somaAntes(V.ORDEM_CLASSES, CL(), i);
    const nv = 1 + Math.max(0, Math.min(c.max - 1, niveis - antes));
    const mudou = S.nivelClasse !== nv;
    S.classe = nova; S.nivelClasse = nv; S.xpClasse = nv >= c.max || mudou ? 0 : Math.min(S.xpClasse || 0, TC.xpPara(S, nv) - 1);
    S.provas = S.provas || {}; S.titulos = Array.isArray(S.titulos) ? S.titulos : []; S.flags = S.flags || {};
    for (let k = 0; k <= i; k++) {        // a classe convertida pressupõe as provas até ela; a de ingresso, só depois da trava
      const id = V.ORDEM_CLASSES[k];
      if (S.provas[id] || (id === nova && id === 'aprendiz' && !TC.PASSA_TRAVA.aprendiz(S))) continue;
      if (!velha && step <= 1) continue;    // partida nova: Zero começa Aprendiz provisório
      S.provas[id] = { feita: true, migrada: true, passo: step, nivel: S.level || 1 }; S.flags['promo_' + id] = true;
    }
    if ((velha === 'sicario' || flags.kael_derrotado || flags.sicario_ok) && !S.titulos.includes('sicario')) { S.titulos.push('sicario'); S.flags.titulo_sicario = true; }
    S.classeV = 2;
    return { de: velha || null, para: nova, nivel: nv };
  };
  // acima do nível de classe 29 (só o Mercenário chega lá; teto 70, pedido do autor para a Loja de Habilidades)
  // cada nível pesa cada vez mais, como a curva de base depois do 30
  TC.xpPara = (S, n) => Math.round(CL()[S.classe].xpBase * Math.pow(n, 1.3) * (n > 29 ? 1 + Math.pow((n - 29) / 15, 2) : 1));
  TC.nivel = (S, id) => (S.tec && S.tec[id]) || 0;
  // a classe atual herda a árvore das anteriores
  TC.temTitulo = (S, t) => !!(S && Array.isArray(S.titulos) && S.titulos.includes(t));
  TC.acessa = (S, id) => { const t = TE()[id]; return !!t && V.ORDEM_CLASSES.indexOf(t.classe) <= V.ORDEM_CLASSES.indexOf(S.classe) && (!t.titulo || TC.temTitulo(S, t.titulo)); };
  TC.bonus = function (S, k) {
    let b = 0;
    for (const t of (S && Array.isArray(S.titulos) ? S.titulos : [])) b += (V.TITULOS && V.TITULOS[t] && V.TITULOS[t].bonus[k]) || 0;   // bônus fixo dos títulos
    const c = S && S.classe && CL()[S.classe]; if (!c || !c.bonus[k]) return b;
    const n = c.bonus[k], L = S.nivelClasse || 1;
    for (let i = 1; i <= n; i++) if (L >= Math.ceil(i * (c.maxBonus || c.max) / (n + 1)) + 1) b++;   // degraus espalhados pelos níveis de classe
    return b;
  };

  // ---------- troca de classe (só pela prova) e técnicas de missão ----------
  // A classe nunca muda aqui: a troca é TC.trocaClasse, chamada pela promoção (src/classes.js).
  TC.trocaClasse = function (G, alvo) {
    const S = TC.init(G.S); if (!CL()[alvo] || S.classe === alvo) return false;
    S.classe = alvo; S.nivelClasse = 1; S.xpClasse = 0;
    if (V.economia) V.economia.recalcVit(S);
    if (V.estado) V.estado.emite(G, 'classe', { classe: alvo });
    TC.confere(G);
    return true;
  };
  // técnicas de história: entram pela etapa, qualquer que seja a classe; as de título, só com o título
  TC.confere = function (G) {
    const S = TC.init(G.S);
    for (const id in TE()) { const t = TE()[id]; if (t.missao && (S.step || 0) >= t.missao && !S.tec[id] && (!t.titulo || TC.temTitulo(S, t.titulo))) { S.tec[id] = 1; G.toast('Técnica aprendida: ' + t.nome); } }
  };
  TC.ganhaXp = function (G, n) {
    const S = TC.init(G.S), c = CL()[S.classe]; if (!(n > 0) || S.nivelClasse >= c.max) return;
    S.xpClasse += n;
    while (S.nivelClasse < c.max && S.xpClasse >= TC.xpPara(S, S.nivelClasse)) {
      S.xpClasse -= TC.xpPara(S, S.nivelClasse); S.nivelClasse++; S.pontosTec++;
      G.toast(c.nome + ' nível ' + S.nivelClasse + ': +1 ponto de técnica');
    }
    if (S.nivelClasse >= c.max) S.xpClasse = 0;
    if (V.economia) V.economia.recalcVit(S);
  };
  TC.podeAprender = function (S, id) {
    const t = TE()[id]; if (!t) return 'Técnica desconhecida.';
    if (t.missao) return 'Aprende-se pela história.';
    if (t.titulo && !TC.temTitulo(S, t.titulo)) return 'Libera com o título ' + ((V.TITULOS && V.TITULOS[t.titulo] && V.TITULOS[t.titulo].nome) || t.titulo) + '.';
    if (!TC.acessa(S, id)) return 'É de ' + CL()[t.classe].nome + ' (prova com o Oficial da Guarda).';
    if (TC.nivel(S, id) >= t.max) return 'Já no máximo.';
    for (const r in t.req || {}) if (TC.nivel(S, r) < t.req[r]) return 'Precisa de ' + TE()[r].nome + ' ' + t.req[r] + '.';
    if ((S.pontosTec || 0) < 1) return 'Sem pontos de técnica (vêm com o nível de classe).';
    return null;
  };
  TC.aprende = function (G, id) {
    const S = TC.init(G.S), p = TC.podeAprender(S, id); if (p) return p;
    S.pontosTec--; S.tec[id] = TC.nivel(S, id) + 1;
    // (aprender não equipa sozinho: o jogador escolhe o que vai para os seis espaços do Origami, na Bolsa > Habilidades)
    if (id === 'instinto') TC.recalcInstinto(S);
    return null;
  };
  // Instinto do Deserto: +1 de vida máxima por nível (S.instHp lembra quanto já entrou)
  TC.recalcInstinto = function (S) { const v = TC.nivel(S, 'instinto'), d = v - (S.instHp || 0); if (d) { S.maxHp += d; S.hp = Math.min(S.maxHp, S.hp + Math.max(0, d)); S.instHp = v; } };

  // ---------- usar técnicas ----------
  const cdDe = (S) => (S.tecCd || (S.tecCd = {}));     // recargas pelo relógio da partida
  TC.recarga = (id) => Math.max(0, (cdDe(V.game.S)[id] || 0) - (V.game.S.playtime || 0));
  // parede (ou porta fechada) entre Zero e o alvo: pedra, faca e corte de longe não a atravessam
  const paredeEntre = (G, x0, x1, y) => { const V2 = V.Player.cortaParede; if (!V2 || Math.abs(x1 - x0) < 2) return false; const a = Math.min(x0, x1), w = Math.abs(x1 - x0), r = V2(G, { x: a, y: y - 1, w, h: 2 }, x0); return !r || r.w < w - 0.5; };
  TC.paredeEntre = paredeEntre;
  const frente = (G, alc, alt) => {
    const P = G.player, cx = P.x + P.w / 2; let best = null, bd = 1e9;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.surgindo > 0) continue;
      const dx = (e.cx() - cx) * P.face, dy = Math.abs(e.feetY() - (P.y + P.h));
      if (dx > -20 && dx < alc && dy < (alt || 110) && dx < bd && !paredeEntre(G, cx, e.cx(), P.y + P.h - 40)) { bd = dx; best = e; }
    }
    return best;
  };
  const golpe = (G, extra) => {      // golpe comum de Zero com algo a mais (Ferrão, Areia nos Olhos)
    const P = G.player; if (P.atk || P.dead) return false;
    const d = Object.assign({}, G.attackDef('punch', P), extra);
    P.startAttack('punch', d); return true;
  };
  TC.cat = (G) => { const w = G.weapon && G.weapon(), d = w && V.WEAPONS[w.id]; return d ? d.cat || d.kind : null; };
  TC.base = (G) => G.attackDef('punch', G.player).dmg;       // dano do golpe comum agora (arma, +N), antes do multiplicador
  TC.buff = (S, k) => (S.buffs && S.buffs[k] && S.buffs[k].ate > (S.playtime || 0)) ? S.buffs[k] : null;
  TC.poeBuff = (S, k, seg, extra) => { (S.buffs = S.buffs || {})[k] = Object.assign({ ate: (S.playtime || 0) + seg }, extra || {}); };
  // estados nos monstros (chefes resistem: veneno pela metade, nada de cegueira, atordoar ou lentidão)
  TC.status = function (G, e, tipo, seg) {
    if (!e || e.dead) return false; const chefe = ehChefe(e);
    if (tipo === 'veneno') { e.venenoT = Math.max(e.venenoT || 0, chefe ? seg / 2 : seg); return true; }
    if (chefe) return false;
    if (tipo === 'cego') e.cegoT = seg;
    else if (tipo === 'lento') e.lentoT = seg;
    else if (tipo === 'sangra') e.sangraT = seg;
    else if (tipo === 'atordoa') { e.go('hurt'); e.stunT = seg; }
    return true;
  };
  TC.fere = function (G, e, mult, fixo) {     // dano de técnica que não passa pelo golpe (distância, área, explosão)
    if (e && e.surgindo > 0) return 0;          // emergindo do portal: ainda não é atacável
    const P = G.player, d = Math.max(1, Math.round(TC.base(G) * mult * G.dmgMul() + (fixo || 0)));
    e.take(G, d, P.x + P.w / 2, { tecnica: true }); if (V.fx) V.fx.emit('hit', e.cx(), e.y + e.h * 0.4, { n: 6 });
    return d;
  };
  TC.nuvens = []; TC.sementes = [];
  TC.usa = function (G, id) {
    const S = TC.init(G.S), P = G.player, t = TE()[id], n = TC.nivel(S, id);
    if (!t || !n || t.tipo === 'passiva' || P.dead || G.menu || G.dialog) return 'Não agora.';
    if (G.room && G.room.selo) return 'O Selo da Ordem apaga a técnica antes de ela começar.';
    if ((id === 'sumir_areia' || id === 'veu_sombra') && P.escondido) { TC.aparece(G); return null; }
    if (t.arma && t.tipo !== 'passiva' && !t.arma.includes(TC.cat(G))) return t.nome + ' pede katares na mão.';
    if (id === 'dente_areia' && !P.escondido) return 'Dente da Areia só sai do esconderijo.';
    if (P.escondido && id !== 'dente_areia') TC.aparece(G);
    if (TC.recarga(id) > 0) return t.nome + ': espere ' + TC.recarga(id).toFixed(1) + ' s.';
    const custo = t.energia ? t.energia(n) : 0, en = S.energia == null ? 100 : S.energia;
    if (en < custo) return 'SP insuficiente para ' + t.nome + ' (' + Math.floor(en) + '/' + custo + ').';
    let r = null;
    switch (id) {
      case 'atadura': { const c = Math.round(S.maxHp * 0.12); S.hp = Math.min(S.maxHp, S.hp + c); G.toast('Atadura: +' + c + ' de vida'); break; }
      case 'raiz_limpa': if (!(S.poison > 0)) r = 'Zero não está envenenado.'; else { S.poison = 0; G.toast('O veneno passou.'); } break;
      case 'recuo': P.recuoFace = P.face; P.face = -P.face; P.dashT = 0.13; P.invuln = Math.max(P.invuln, 0.3); if (V.audio) V.audio.play('jump'); break;
      case 'ferrao': if (!golpe(G, { dmg: G.attackDef('punch', P).dmg + Math.round(1.5 * n), veneno: 10 + 4 * n, tec: 'ferrao' })) r = 'Termine o golpe antes.'; break;
      case 'areia_olhos': if (!golpe(G, { dmg: Math.round(G.attackDef('punch', P).dmg * 1.3), cegar: 30, tec: 'areia_olhos' })) r = 'Termine o golpe antes.';
        else if (V.fx) V.fx.emit('dust', P.x + P.w / 2 + P.face * 40, P.y + 40, { n: 10, spread: 30, c: '196,160,100' }); break;
      case 'pedra': {
        const e = frente(G, 340, 140); if (!e) { r = 'Nenhum alvo à frente.'; break; }
        e.take(G, 12, P.x + P.w / 2, { pedra: true }); if (!ehChefe(e) && Math.random() < 0.05) { e.go('hurt'); e.stunT = 1.2; }
        if (V.fx) V.fx.emit('dust', e.cx(), e.y + e.h * 0.4, { n: 6 }); if (V.audio) V.audio.play('hit'); break;
      }
      case 'mao_leve': {
        const e = frente(G, 90); if (!e) { r = 'Ninguém ao alcance da mão.'; break; }
        if (ehChefe(e)) { r = 'Um chefe não se deixa furtar.'; break; }
        if (e.lacaio) { r = 'Lacaio não carrega nada.'; break; }
        if (e.roubado) { r = 'Já não tem nada para furtar.'; break; }
        const ch = (4 + 6 * n + V.economia.a(S, 'destreza') / 2) / 100, lista = e.dropsOv || e.def.drops || [];
        let pego = null; for (const dr of lista) if (Math.random() < Math.min(1, ch * Math.max(dr.chance, 0.05) * 3)) { pego = dr.item; break; }
        if (pego && V.itemDef(pego)) { e.roubado = true; V.acao(G, { da: pego }); }   // um furto bem-sucedido por monstro
        else r = 'Escapou entre os dedos.';
        break;
      }
      case 'sumir_areia': P.escondido = true; P.escT = 0; G.toast('Zero some na areia.');
        for (const e of G.ents) if (e.type === 'enemy' && !e.dead && !TC.fareja(e) && /^(chase|windup|strike|recover|search|notice)$/.test(e.state)) e.go('patrol');
        if (V.fx) V.fx.emit('dust', P.x + P.w / 2, P.y + P.h - 6, { n: 14, spread: 26, c: '186,150,100' }); break;
      case 'veu_sombra': P.escondido = true; P.veu = true; G.toast('Zero se cobre de sombra.');
        for (const e of G.ents) if (e.type === 'enemy' && !e.dead && !TC.fareja(e) && /^(chase|windup|strike|recover|search|notice)$/.test(e.state)) e.go('patrol');
        break;
      case 'oito_cortes': {
        if (!golpe(G, { dmg: Math.round(TC.base(G) * (1.6 + 0.2 * n)), atordoa: 10 + 2 * n, tec: 'oito_cortes', reach: G.attackDef('punch', P).reach + 10 })) { r = 'Termine o golpe antes.'; break; }
        if (V.fx) for (let i = 0; i < 8; i++) V.fx.emit('spark', P.x + P.w / 2 + P.face * (30 + i * 6), P.y + 30 + (i % 2 ? -12 : 12), { n: 2 }); break;
      }
      case 'dente_areia': {
        const e = frente(G, 140 + 40 * n, 120); if (!e) { r = 'Nada no alcance do chão.'; break; }
        TC.fere(G, e, 1 + 0.2 * n); TC.status(G, e, 'lento', 4);
        if (V.fx) for (let x = 0; x < 6; x++) V.fx.emit('dust', P.x + P.w / 2 + P.face * (30 + x * (e.cx() - P.x) * P.face / 6), P.y + P.h - 4, { n: 2, c: '186,150,100' }); break;
      }
      case 'lamina_venenosa': TC.poeBuff(S, 'veneno', 15 * n, { chance: 5 + n }); G.toast('Lâmina Venenosa: ' + 15 * n + ' s'); break;
      case 'resposta_venenosa': TC.poeBuff(S, 'resposta', 20, { vezes: Math.ceil(n / 2) }); G.toast('Resposta Venenosa pronta'); break;
      case 'nevoa_toxica': TC.nuvens.push({ x: P.x + P.w / 2 + P.face * 70, y: P.y + P.h, t: 2 + 0.5 * n, sala: G.room.id }); break;
      case 'semente_veneno': {
        const e = frente(G, 120); if (!e) { r = 'Ninguém ao alcance.'; break; }
        if (e.hp > e.maxHp * 0.75) { r = 'Ainda forte demais: a semente só pega com até 75% da vida.'; break; }
        TC.sementes.push({ e, t: 3.5 - 0.15 * n, mult: 2.5 + 0.25 * n + 0.1 * TC.nivel(S, 'resposta_venenosa'), sala: G.room.id }); G.toast('Semente plantada.'); break;
      }
      case 'faca_arremessada': {
        const e = frente(G, 300, 130); if (!e) { r = 'Nenhum alvo à frente.'; break; }
        TC.fere(G, e, 0.8); if (Math.random() < 0.3) TC.status(G, e, 'veneno', 6); break;
      }
      case 'veneno_mortal': {
        if (!((S.mats.raiz_amarga || 0) >= 1)) { r = 'Falta uma Raiz Amarga (material).'; break; }
        S.mats.raiz_amarga--; V.acao(G, { da: t.produz }); break;
      }
      case 'lamina_mortal': {
        const f = S.inv.find((i) => i.id === 'frasco_mortal'); if (!f) { r = 'Falta um Frasco de Veneno Mortal (técnica Veneno Mortal).'; break; }
        G.consomeUm ? G.consomeUm(f.uid) : G.removeItem(f.uid);
        TC.poeBuff(S, 'mortal', 20 + 8 * n, { dano: (25 + 15 * n) / 100, chance: (n + 1) / 2 + 2 }); G.toast('Lâmina Mortal: +' + (25 + 15 * n) + '% de dano'); break;
      }
      case 'corte_fantasma': {
        const e = frente(G, 400, 140); if (!e) { r = 'Nenhum alvo à frente.'; break; }
        TC.fere(G, e, 0.5 + 0.1 * n, 10 + Math.floor(Math.random() * 10) + 0.4 * n * V.economia.a(S, 'inteligencia')); break;
      }
      case 'tempestade_laminas': {
        let alg = 0;
        for (const e of G.ents) {
          if (e.type !== 'enemy' || e.dead || e.surgindo > 0 || Math.abs(e.cx() - (P.x + P.w / 2)) > 140 || Math.abs(e.feetY() - (P.y + P.h)) > 120) continue;
          alg++; TC.fere(G, e, 0.6 + 0.1 * n);
          if (Math.random() * 100 < 5 + 5 * n) TC.status(G, e, ['cego', 'atordoa', 'sangra'][Math.floor(Math.random() * 3)], 4);
        }
        if (V.fx) for (let i = 0; i < 14; i++) V.fx.emit('spark', P.x + P.w / 2 + Math.cos(i) * 90, P.y + 40 + Math.sin(i) * 40, { n: 2 });
        if (!alg) G.toast('As lâminas cortam o ar.'); G.shake(0.25); break;
      }
      case 'venenos_lamina': {
        const L = ['lento', 'cego', 'sangra'], b = TC.buff(S, 'lamina'), prox = b ? L[(L.indexOf(b.tipo) + 1) % 3] : L[0];
        TC.poeBuff(S, 'lamina', 20 + 8 * n, { tipo: prox, chance: 10 + 4 * n }); G.toast('Veneno na lâmina: ' + prox); break;
      }
      case 'passo_fantasma': TC.poeBuff(S, 'fantasma', 6, { esq: (20 + 5 * n) / 100 }); G.toast('Passo Fantasma'); break;
      case 'cruz_rubra': {
        const w = G.weapon && G.weapon(), mult = w && w.id === 'katana_rubi' ? 5 : 4; let alg = 0;
        for (const e of G.ents) { if (e.type !== 'enemy' || e.dead || e.surgindo > 0) continue; const dx = (e.cx() - (P.x + P.w / 2)) * P.face; if (dx > -20 && dx < 160 && Math.abs(e.feetY() - (P.y + P.h)) < 130) { TC.fere(G, e, mult); alg++; } }
        if (V.fx) for (let i = -4; i <= 4; i++) { V.fx.emit('spark', P.x + P.w / 2 + P.face * (80 + i * 10), P.y + 40 + i * 10, { n: 2, c: '220,40,60' }); V.fx.emit('spark', P.x + P.w / 2 + P.face * (80 + i * 10), P.y + 40 - i * 10, { n: 2, c: '220,40,60' }); }
        G.shake(0.4); if (!alg) G.toast('A cruz corta o vazio.'); break;
      }
      default: r = 'Não agora.';
    }
    if (r) return r;
    S.energia = en - custo; cdDe(S)[id] = (S.playtime || 0) + (t.recarga ? t.recarga(n) : 0);
    if (V.estado) V.estado.emite(G, 'tecnica', { id, n });
    return null;
  };
  TC.aparece = function (G) { const P = G.player; if (!P.escondido) return; P.escondido = false; G.toast(P.veu ? 'O véu de sombra se desfaz.' : 'Zero sai da areia.'); P.veu = false; };
  TC.fareja = (e) => !!(e.def && (ehChefe(e) || e.def.farejador || e.def.classe === 'subchefe'));

  // ---------- ligações ----------
  TC.instala = function () {
    if (TC._ok) return; TC._ok = true;
    TC.instalaTela();
    const G = V.game, EC = V.economia, I = V.input, P0 = V.Player.prototype, E0 = V.Enemy.prototype;
    // atalhos
    Object.assign(I.map, { tec1: ['Digit1'], tec2: ['Digit2'], tec3: ['Digit3'], tec4: ['Digit4'], tec5: ['Digit5'], tec6: ['Digit6'], tecnica: ['KeyH'], trocaTec: ['KeyQ'] });
    for (const a of ['tec1', 'tec2', 'tec3', 'tec4', 'tec5', 'tec6', 'tecnica', 'trocaTec']) if (!I.actions.includes(a)) I.actions.push(a);
    // atributos: bônus de classe conta como atributo nas fórmulas (não no custo)
    EC.a = (S, k) => EC.base(S, k) + TC.bonus(S, k);
    const efO = EC.efeito; EC.efeito = function (S) { const e = efO(S), f = TC.buff(S, 'fantasma'); e.esquiva = Math.min(f ? 0.6 : 0.35, e.esquiva + 0.01 * TC.nivel(S, 'passo_areia') + (f ? f.esq : 0)); return e; };
    // XP de classe junto com a de base; técnicas de história quando a história avança (a classe muda só pela prova)
    const xpO = G.giveXp; G.giveXp = function (n, why) { xpO(n, why); TC.ganhaXp(G, n); };
    const advO = G.advance; G.advance = function (n) { advO(n); TC.confere(G); };
    V.estado.on('entrou', (G2) => { TC.init(G2.S); TC.confere(G2); TC.recalcInstinto(G2.S); if (G2.player) { G2.player.escondido = false; G2.player.veu = false; } });
    // Golpe Gêmeo (com adaga)
    const golO = EC.golpe; EC.golpe = function (G2, dmg) {
      const r = golO(G2, dmg), n = TC.nivel(G2.S, 'golpe_gemeo'), w = G2.weapon && G2.weapon(), d = w && V.WEAPONS[w.id];
      if (n && d && (d.cat || d.kind) === 'adaga' && Math.random() < 0.05 * n) { r.d *= 2; r.duplo = true; if (V.fx) V.fx.hitStop = Math.max(V.fx.hitStop || 0, 0.04); }
      // katar dobra a chance de golpe certeiro: uma segunda chance com a mesma probabilidade
      if (!r.certeiro && d && d.cat === 'katar' && Math.random() < EC.efeito(G2.S).certeiro) { r.d = Math.round(r.d * 1.5); r.certeiro = true; }
      return r;
    };
    // veneno e cegueira dos golpes de técnica
    V.estado.on('acertou', (G2, d) => {
      const a = G2.player && G2.player.atk, def = a && a.def, e = d.e; if (!def || !e || e.dead) return;
      if (def.veneno && Math.random() * 100 < def.veneno * (ehChefe(e) ? 0.5 : 1)) { e.venenoT = 6; G2.toast('Envenenado!'); }
      if (def.cegar && !ehChefe(e) && Math.random() * 100 < def.cegar) { e.cegoT = 6; G2.toast('Cego!'); }
      if (def.atordoa && Math.random() * 100 < def.atordoa && TC.status(G2, e, 'atordoa', 1.2)) G2.toast('Atordoado!');
      const S = G2.S, bv = TC.buff(S, 'veneno'), bm = TC.buff(S, 'mortal'), bl = TC.buff(S, 'lamina');
      if (bv && Math.random() * 100 < bv.chance) TC.status(G2, e, 'veneno', 6);
      if (bm && Math.random() * 100 < bm.chance) TC.status(G2, e, 'veneno', 12);
      if (bl && Math.random() * 100 < bl.chance) TC.status(G2, e, bl.tipo, 5);
    });
    // dano das passivas e dos reforços no golpe: katares, duas lâminas, Lâmina Mortal
    const atkT = G.attackDef; G.attackDef = function (kind, P) {
      const o = atkT.apply(this, arguments); if (!o || !o.weapon || kind === 'kick') return o;
      const S = G.S, w = G.find(o.weapon), d = w && V.WEAPONS[w.id], cat = d && (d.cat || d.kind);
      if (cat === 'katar') { o.dmg += TC.nivel(S, 'mestria_katares'); o.dmg = Math.round(o.dmg * (1 + (TC.nivel(S, 'katares_avancadas') ? (10 + 2 * TC.nivel(S, 'katares_avancadas')) / 100 : 0))); }
      const w2 = S.equip2 != null && G.find(S.equip2), d2 = w2 && V.WEAPONS[w2.id], ne = TC.nivel(S, 'mao_esquerda');
      const leve = (x) => x && !['katar', 'lanca', 'machado'].includes(x.cat || x.kind) && x.kind !== 'spear';
      if (ne && w.uid === S.equip && leve(d) && leve(d2) && G.canEquip(w2.id)) {
        const md = (50 + 10 * TC.nivel(S, 'mao_direita')) / 100, me = (30 + 10 * ne) / 100;
        o.dmg = Math.max(1, Math.round(o.dmg * md)) + Math.max(1, Math.round(V.equipamento.danoArma(w2.id, w2.apr) * me)); o.duas = true;
      }
      const bm = TC.buff(S, 'mortal'); if (bm) o.dmg = Math.round(o.dmg * (1 + bm.dano));
      return o;
    };
    // Mercenário (técnicas do antigo Algoz): a raiz amarga do Veneno Mortal aparece nos monstros comuns
    V.estado.on('matou', (G2, d) => { const S = G2.S; if (S.classe === 'mercenario' && d.e && d.e.def && !ehChefe(d.e) && Math.random() < 0.08) { S.mats.raiz_amarga = (S.mats.raiz_amarga || 0) + 1; G2.toast('Raiz Amarga (' + S.mats.raiz_amarga + ')'); } });
    // monstros: veneno tira vida (nunca mata), cegueira e Zero escondido tiram a visão
    const upO = E0.update; E0.update = function (dt, G2) {
      if (this.venenoT > 0 && !this.dead) { this.venenoT -= dt; this.hp = Math.max(1, this.hp - Math.max(1, this.maxHp * 0.015) * dt); if (Math.random() < dt * 6 && V.fx) V.fx.emit('smoke', this.cx(), this.y + 10, { n: 1, c: '60,140,60' }); }
      if (this.cegoT > 0) this.cegoT -= dt;
      if (this.sangraT > 0 && !this.dead) { this.sangraT -= dt; this.hp = Math.max(1, this.hp - Math.max(1, this.maxHp * 0.01) * dt); if (Math.random() < dt * 5 && V.fx) V.fx.emit('blood', this.cx(), this.y + this.h * 0.5, { n: 1 }); }
      for (const nv of TC.nuvens) if (nv.sala === G2.room.id && Math.abs(this.cx() - nv.x) < 60 && Math.abs(this.feetY() - nv.y) < 90) this.venenoT = Math.max(this.venenoT || 0, 3);
      const P = G2.player, esc = P && P.escondido && !TC.fareja(this), s0 = this.state;
      upO.call(this, dt, G2);
      if (this.lentoT > 0) { this.lentoT -= dt; this.vx *= 0.5; }
      if (esc) {
        if ((s0 === 'dormant' || s0 === 'patrol') && this.state === 'notice') this.go(s0);
        else if (/^(chase|windup|search|notice)$/.test(this.state)) this.go('patrol');
      }
    };
    const seeO = E0.canSee; E0.canSee = function (P) {
      if (P && P.escondido && !TC.fareja(this)) return false;
      if (this.cegoT > 0) return Math.abs(P.x + P.w / 2 - this.cx()) < 60 && seeO.call(this, P);
      return seeO.call(this, P);
    };
    // Zero: atalhos, escondido (não anda nem ataca; energia escoa), recuo
    const pupO = P0.update; P0.update = function (dt, G2) {
      const S = G2.S;
      if (!G2.frozen() && !this.dead && S) {      // menus, diálogos, transição e susto congelam também os atalhos
        TC.init(S);
        // Técnica executa SÓ a técnica preparada no Origami (1–6 no teclado usam direto o espaço); Q troca a preparada
        // pelas equipadas. Uma trava curta impede o mesmo aperto de gastar duas vezes.
        let id = null, pediu = false;
        for (let k = 0; k < 6; k++) if (I.pressed('tec' + (k + 1))) { pediu = true; id = S.origami[k]; if (!id) G2.toast('Espaço ' + (k + 1) + ' do Origami está vazio.'); }
        if (!pediu && I.pressed('tecnica')) { pediu = true; id = S.tecPreparada && S.origami.includes(S.tecPreparada) ? S.tecPreparada : null; if (!id) G2.toast(S.origami.some(Boolean) ? 'Nenhuma técnica preparada: abra o Origami e escolha uma.' : 'Nenhuma técnica equipada: Bolsa > Habilidades.'); }
        if (I.pressed('trocaTec')) {
          const eq = S.origami.filter(Boolean);
          if (eq.length) { const i = eq.indexOf(S.tecPreparada); S.tecPreparada = eq[(i + 1) % eq.length]; G2.toast('Técnica preparada: ' + TE()[S.tecPreparada].nome); }
        }
        // apertada no meio de um golpe ou do tranco: guarda por 0,3 s e sai assim que Zero fica livre
        // (antes o aperto se perdia; só o último trecho do golpe vira técnica, para não sair sem querer)
        const ocupado = (this.atk && !(this.atk.def && this.atk.def.especial)) || this.hurtT > 0;
        if (id && ocupado) { TC.buf = { id, ate: (G2.time || 0) + 0.3 }; id = null; }
        else if (!id && TC.buf && !ocupado) { if ((G2.time || 0) <= TC.buf.ate) id = TC.buf.id; TC.buf = null; }
        if (id && (TC.trava || 0) <= (G2.time || 0)) { const r = TC.usa(G2, id); if (r) G2.toast(r); else TC.trava = (G2.time || 0) + 0.25; }
        if (this.escondido) {
          const veu = this.veu, n = TC.nivel(S, veu ? 'veu_sombra' : 'sumir_areia');
          S.energia = Math.max(0, (S.energia == null ? 100 : S.energia) - (veu ? 3 - 0.2 * n : 4 - 0.3 * n) * dt);
          const sai = ['punch', 'kick', 'origami'];       // como no Ragnarok: escondido na areia, Zero não anda; atacar, a técnica de novo ou um golpe desfazem
          if (S.energia <= 0 || sai.some((k) => I.pressed(k))) { TC.aparece(G2); ['jump', 'punch', 'kick', 'origami'].forEach((k) => I.consume(k)); }
        }
        // névoas e sementes da Névoa Tóxica e da Semente de Veneno
        for (const nv of TC.nuvens) nv.t -= dt;
        TC.nuvens = TC.nuvens.filter((nv) => nv.t > 0 && nv.sala === G2.room.id);
        for (const sm of TC.sementes) {
          sm.t -= dt; if (sm.t > 0 || sm.feito) continue; sm.feito = true; if (sm.sala !== G2.room.id || sm.e.dead) continue;
          const x = sm.e.cx(), y = sm.e.feetY();
          for (const e of G2.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - x) < 120 && Math.abs(e.feetY() - y) < 120) TC.fere(G2, e, sm.mult);
          if (V.fx) { V.fx.emit('smoke', x, y - 30, { n: 18, c: '70,150,60' }); V.fx.emit('splash', x, y - 30, { n: 10 }); } G2.shake(0.3);
        }
        TC.sementes = TC.sementes.filter((sm) => !sm.feito);
      }
      if (this.escondido && !this.veu && I.cur) { I.cur.left = false; I.cur.right = false; I.cur.jump = false; I.cur.run = false; }   // na areia, Zero não anda
      pupO.call(this, dt, G2);
      if (this.escondido && this.atk) TC.aparece(G2);     // começou um golpe (por qualquer caminho): o esconderijo se desfaz
      if (this.escondido) { if (this.veu) this.vx *= 0.6 + 0.04 * TC.nivel(G2.S, 'veu_sombra'); else this.vx = 0; }
      if (this.recuoFace != null && !(this.dashT > 0)) { this.face = this.recuoFace; this.recuoFace = null; }
    };
    const tkO = P0.take; P0.take = function (G2, dmg, fromX) {
      const r = tkO.apply(this, arguments); if (r === false) return r;
      if (this.escondido) TC.aparece(G2);
      const b = TC.buff(G2.S, 'resposta');           // Resposta Venenosa: revida com veneno
      if (b && b.vezes > 0 && fromX != null && Math.random() < 0.5) {
        let alvo = null, bd = 160; for (const e of G2.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - fromX) < bd) { bd = Math.abs(e.cx() - fromX); alvo = e; }
        if (alvo) { b.vezes--; TC.fere(G2, alvo, 1.5); TC.status(G2, alvo, 'veneno', 6); G2.toast('Resposta Venenosa!'); }
      }
      return r;
    };
    const drO = P0.draw; P0.draw = function (ctx, cam) {
      const G2 = V.game;
      for (const nv of TC.nuvens) { const g = ctx.createRadialGradient(nv.x - cam.x, nv.y - 40 - cam.y, 4, nv.x - cam.x, nv.y - 40 - cam.y, 70); g.addColorStop(0, 'rgba(90,170,70,' + Math.min(0.45, nv.t * 0.3) + ')'); g.addColorStop(1, 'rgba(90,170,70,0)'); ctx.fillStyle = g; ctx.fillRect(nv.x - 70 - cam.x, nv.y - 110 - cam.y, 140, 120); }
      for (const sm of TC.sementes) if (!sm.e.dead) { ctx.strokeStyle = 'rgba(120,220,90,' + (0.5 + 0.5 * Math.sin((G2.time || 0) * 12)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sm.e.cx() - cam.x, sm.e.y - 14 - cam.y, 8, 0, 7); ctx.stroke(); }
      if (!this.escondido) return drO.call(this, ctx, cam);
      const a = ctx.globalAlpha; ctx.globalAlpha = a * (this.veu ? 0.4 : 0.3); drO.call(this, ctx, cam); ctx.globalAlpha = a;
    };
    // Instinto do Deserto: fome e sede caem mais devagar
    const B = V.BALANCE.player, hd = B.hungerDecay, td = B.thirstDecay;
    Object.defineProperty(B, 'hungerDecay', { configurable: true, get: () => hd * (1 - 0.03 * TC.nivel(G.S || {}, 'instinto')) });
    Object.defineProperty(B, 'thirstDecay', { configurable: true, get: () => td * (1 - 0.03 * TC.nivel(G.S || {}, 'instinto')) });
    // HUD: os três atalhos, embaixo à esquerda
    // HUD: a técnica preparada, a barra de SP e o botão LEVEL UP ficam em src/origami.js
  };

  // ---------- tela: aba Técnicas dentro de Atributos (← → troca a aba) ----------
  TC.lista = (S) => Object.keys(TE()).filter((id) => TC.acessa(S, id) || TC.nivel(S, id) > 0);   // as de história aprendidas antes da classe também aparecem
  TC.instalaTela = function () {
    const U = V.ui, M = U.MENUS.atributos, I = V.input; if (!M || M._tec) return; M._tec = true;
    const up0 = M.update, dr0 = M.draw;
    M.update = function (G, m) {
      if (I.pressed('ficha')) { I.consume('ficha'); if (m.prev === 'inv') U.openInv(); else G.menu = null; return; }
      if (m.aba == null) { const S = G.S; m.aba = !(S.pontos > 0) && (S.pontosTec || 0) > 0 ? 1 : 0; }   // abre onde há ponto para gastar
      if (I.pressed('left') || I.pressed('right')) { m.aba = m.aba ? 0 : 1; m.idx = 0; m.msg = null; V.audio.play('ui'); return; }
      if (!m.aba) return up0.call(this, G, m);
      const S = TC.init(G.S), L = TC.lista(S);
      if (I.pressed('pause')) { I.consume('pause'); if (m.prev === 'inv') U.openInv(); else if (m.prev === 'fogueira' && U.MENUS.fogueira) U.MENUS.fogueira.abre(G, m.fogo); else G.menu = null; return; }
      U.kit.nav(m, Math.max(1, L.length));
      const id = L[m.idx]; if (!id) return;
      if (I.pressed('interact') || I.pressed('jump')) { I.consume('interact'); I.consume('jump'); const r = TC.aprende(G, id); m.msg = r || (TE()[id].nome + ' ' + TC.nivel(S, id) + '/' + TE()[id].max); if (!r) V.audio.play('ui'); }
      ['tec1', 'tec2', 'tec3', 'tec4', 'tec5', 'tec6'].forEach((a, i) => {
        if (!I.pressed(a)) return; I.consume(a);
        const r = V.origami ? V.origami.equipa(S, id, i) : 'Origami indisponível.'; m.msg = r || TE()[id].nome + ' no espaço ' + (i + 1) + ' do Origami.';
      });
    };
    M.draw = function (ctx, G, m, k) {
      const W = V.W, H = V.H;
      if (!m.aba) { dr0.call(this, ctx, G, m, k); }
      else {
        const S = TC.init(G.S), c = CL()[S.classe], L = TC.lista(S);
        k.panel(ctx, 90, 50, W - 180, H - 100);
        const rot = V.classes && V.classes.rotulo ? V.classes.rotulo(S) : c.nome;
        ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText(rot + ' · nível de classe ' + S.nivelClasse + '/' + c.max, 120, 92);
        const nx = S.nivelClasse < c.max ? TC.xpPara(S, S.nivelClasse) : 0;
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText((nx ? 'XP de classe ' + S.xpClasse + '/' + nx : 'nível de classe máximo') + ' · pontos de técnica: ' + (S.pontosTec || 0), 120, 112);
        const vis = 9, ini = Math.max(0, Math.min(m.idx - 4, L.length - vis));
        for (let i = ini; i < Math.min(L.length, ini + vis); i++) {
          const id = L[i], t = TE()[id], n = TC.nivel(S, id), y = 128 + (i - ini) * 30, sel = i === m.idx, bloq = TC.podeAprender(S, id);
          ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(120, y, 360, 26);
          k.linha(m, 'idx', i, 120, y - 2, 360, 30);       // toque: escolhe; de novo, aprende +1 (o mesmo E)
          ctx.fillStyle = n ? (sel ? '#f0d9a0' : '#cbbd9c') : '#7a6a50'; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(t.nome, 130, y + 18);
          ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(11); ctx.fillText((t.titulo && V.TITULOS && V.TITULOS[t.titulo] ? V.TITULOS[t.titulo].nome : CL()[t.classe].nome) + ' · ' + (t.missao ? 'história' : t.tipo), 290, y + 18);
          ctx.textAlign = 'right'; ctx.fillStyle = n >= t.max ? '#e8c040' : !bloq ? '#7fcf7a' : '#cbbd9c'; ctx.font = k.font(13, 'bold'); ctx.fillText(n + '/' + t.max, 472, y + 18); ctx.textAlign = 'left';
          const at = (S.origami || []).indexOf(id); if (at >= 0) { ctx.fillStyle = '#e8c040'; ctx.font = k.font(10, 'bold'); ctx.fillText('[' + (at + 1) + ']', 456 - 50, y + 18); }
        }
        const id = L[m.idx], t = id && TE()[id];
        if (t) {
          const n = TC.nivel(S, id), x = 500; let y = 140;
          ctx.fillStyle = '#efe4c8'; ctx.font = k.font(17, 'bold'); ctx.fillText(t.nome, x, y); y += 22;
          ctx.font = k.font(13); ctx.fillStyle = '#b8a98a';
          for (const l of k.wrap(ctx, t.desc(Math.max(1, n)), W - x - 120)) { ctx.fillText(l, x, y); y += 18; }
          if (n && n < t.max) { y += 6; ctx.fillStyle = '#8a7a5a'; ctx.fillText('Próximo nível:', x, y); y += 18; ctx.fillStyle = '#9fc08a'; for (const l of k.wrap(ctx, t.desc(n + 1), W - x - 120)) { ctx.fillText(l, x, y); y += 18; } }
          y += 8; ctx.fillStyle = '#c9b88a';
          if (t.energia) { ctx.fillText('SP ' + t.energia(Math.max(1, n)) + ' · recarga ' + t.recarga(Math.max(1, n)) + ' s', x, y); y += 18; }
          for (const r in t.req || {}) { const okr = TC.nivel(S, r) >= t.req[r]; ctx.fillStyle = okr ? '#7fcf7a' : '#e0584a'; ctx.fillText('Precisa: ' + TE()[r].nome + ' ' + t.req[r], x, y); y += 18; }
          const b = TC.podeAprender(S, id); if (b && !(n >= t.max)) { ctx.fillStyle = '#e0a070'; for (const l of k.wrap(ctx, b, W - x - 120)) { ctx.fillText(l, x, y); y += 18; } }
        }
        // pôr no Origami: no teclado são as teclas 1 a 6; aqui, seis botões que dão o mesmo aperto (tec1..tec6)
        if (t) {
          const at = (S.origami || []).indexOf(id);
          ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('Pôr no Origami:', 120, 432);
          for (let j = 0; j < 6; j++) k.botao(ctx, 220 + j * 42, 412, 36, 30, String(j + 1), () => k.pulso('tec' + (j + 1)), { escolhido: at === j, fonte: 14 });
        }
        if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.fillText(m.msg, 120, H - 84); }
        ctx.fillStyle = '#7a6a50'; ctx.font = k.font(12); ctx.fillText(k.toque() ? 'Toque na técnica e de novo para aprender +1 · 1 a 6 põem no Origami · aba Atributos no alto · ☰ fecha' : '↑↓ escolher · E aprender +1 · 1 a 6 pôr no Origami · ← → Atributos · C ou Esc fechar', 120, H - 64);
      }
      ctx.textAlign = 'left'; ctx.font = k.font(13, 'bold');
      ['Atributos', 'Técnicas'].forEach((t, i) => {
        const ty = m.aba ? 70 : 80; ctx.fillStyle = (m.aba ? 1 : 0) === i ? '#f0d9a0' : '#6a5a40'; ctx.fillText(t + (i === 1 && (G.S.pontosTec || 0) > 0 ? ' (' + G.S.pontosTec + ')' : ''), W - 330 + i * 110, ty);
        k.aba(m, 'aba', i, W - 336 + i * 110, ty - 16, 104, 26, () => { m.idx = 0; m.msg = null; });     // o mesmo que ← →
      });
    };
  };
})((window.V = window.V || {}));
