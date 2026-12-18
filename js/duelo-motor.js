/* Motor do Duelo — Confronto dos Clãs (jogo digital do Databook).
   Sem DOM: estado em objetos simples, ações puras, IA e montagem de deck.
   Regras: híbridas (Bíblia + Manual), ver data/duelo-data.js e reports/EFEITOS_JOGO.md. */
(function () {
  'use strict';
  const G = window.DUELO, D = window.DATABOOK;
  if (!G || !D) return;
  const INFO = Object.fromEntries(D.cartas.map((c) => [c.id, c]));
  const CARTAS = G.cartas;
  const CFG = { ameacaMe: 0.3, ameacaOp: 0.3, passos: 8, faixaFacil: [0, 0.6], faixaNormal: [0.2, 0.85], facilAleatorio: 0.55, facilPassa: 0.2 };
  const MAX_ENERGIA = 10, MAX_MAO = 6, LIMITE_TURNOS = 90, SLOTS = 3;
  const UNICAS = { UL: 1, U: 1 };

  // ---------------------------------------------------------------- utilidades
  function rng(S) { // mulberry32 dentro do estado → simulações reproduzíveis
    let t = (S.seed = (S.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function embaralhar(S, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng(S) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const g = (id) => CARTAS[id];
  const info = (id) => INFO[id] || {};
  const nomeCarta = (id) => { const c = info(id); return c.categoria === 'personagem' && c.subtitulo ? `${c.nome} — ${c.subtitulo}` : (c.nome || id); };
  const clonar = (S) => { const { log, ...r } = S; const c = structuredClone(r); c.log = []; c.sim = true; return c; };
  const outro = (p) => 1 - p;

  function registrar(S, txt, tipo) { if (!S.sim) S.log.push({ t: S.turno, txt, tipo: tipo || '' }); }

  // ---------------------------------------------------------------- partida
  function criarPartida(cfg) {
    // cfg: { modo, seed, jogadores: [{nome, deck:[ids], ia:null|'facil'|'normal'|'expert', cla}], primeiro }
    const modo = G.modos[cfg.modo] || G.modos.classico;
    const S = { modo: cfg.modo || 'classico', M: modo, seed: (cfg.seed >>> 0) || ((Math.random() * 2 ** 32) >>> 0), turno: 0, vez: 0, fase: 'inicio', fim: null, uid: 1, log: [], primeiro: 0 };
    S.j = cfg.jogadores.map((jc) => ({
      nome: jc.nome, ia: jc.ia || null, cla: jc.cla || null, pe: modo.pe, peMax: modo.pe, energia: 0,
      deck: embaralhar(S, jc.deck.map((id) => ({ uid: S.uid++, id }))), mao: [], cemiterio: [], campo: [null, null, null], suporte: [null, null, null], zona: null,
      usados: {}, partida: { ritualRuna: 0, campos: 0 }, stats: { dano: 0, destruidos: 0, cartas: 0 },
    }));
    S.primeiro = cfg.primeiro != null ? cfg.primeiro : (rng(S) < 0.5 ? 0 : 1);
    S.vez = S.primeiro;
    S.j.forEach((J) => { for (let i = 0; i < modo.mao; i++) comprarCarta(S, J, true); });
    registrar(S, `${S.j[S.vez].nome} começa o duelo.`, 'sistema');
    iniciarTurno(S);
    return S;
  }

  function comprarCarta(S, J, silencioso) {
    const c = J.deck.shift();
    if (!c) return false;
    J.mao.push(c);
    if (!silencioso) registrar(S, `${J.nome} compra 1 carta.`);
    return true;
  }

  function iniciarTurno(S) {
    S.turno++;
    const J = S.j[S.vez];
    J.usados = {};
    J.campo.forEach((u) => { if (u) { u.ataques = 0; u.extra = 0; } });
    S.fase = 'compra';
    const primeiroTurno = S.turno === 1;
    if (!primeiroTurno) {
      if (!comprarCarta(S, J)) { encerrar(S, outro(S.vez), `${J.nome} não tem carta para comprar (Exaustão do Grimório).`); return; }
    }
    J.energia = Math.min(MAX_ENERGIA, J.energia + 1);
    const seloAtivo = J.suporte.some((s) => s && !s.virada && g(s.inst.id).seloDestino) && J.campo.some((u) => u && sagrado(u));
    J.selo = seloAtivo ? (J.selo || 0) + 1 : 0;
    if (seloAtivo) registrar(S, `Selo do Destino: ${J.nome} mantém um personagem Sagrado em campo (${J.selo}/3).`, 'reacao');
    if (J.selo >= 3) { encerrar(S, S.vez, `${J.nome} ativou o Selo do Destino!`); return; }
    S.fase = 'preparacao';
    registrar(S, `Turno ${S.turno} — ${J.nome}.`, 'turno');
  }

  function encerrar(S, vencedor, motivo) {
    if (S.fim) return;
    S.fim = { vencedor, motivo, turno: S.turno };
    S.fase = 'fim';
    registrar(S, motivo, 'fim');
  }

  function checarFim(S) {
    if (S.fim) return true;
    const [a, b] = S.j;
    if (a.pe <= 0 && b.pe <= 0) encerrar(S, S.vez, 'Os dois chegaram a 0 PE; vence quem atacou.');
    else if (a.pe <= 0) encerrar(S, 1, `${a.nome} chegou a 0 PE (Quebra da Alma).`);
    else if (b.pe <= 0) encerrar(S, 0, `${b.nome} chegou a 0 PE (Quebra da Alma).`);
    return !!S.fim;
  }

  // ---------------------------------------------------------------- atributos
  function unidades(S, p) { return S.j[p].campo.filter(Boolean); }
  function acharUnidade(S, uid) {
    for (let p = 0; p < 2; p++) { const u = S.j[p].campo.find((x) => x && x.uid === uid); if (u) return { u, p }; }
    return null;
  }
  function claDe(u) { return u.token ? u.cla || null : info(u.id).cla || null; }

  function fontesContinuas(S, p) { // [{op, n, alvo, cla, srcUid}]
    const J = S.j[p], out = [];
    const add = (inst, filtro) => {
      const c = g(inst.id); if (!c) return;
      c.efeitos.forEach((e) => { if (e.quando === 'continuo' && (!filtro || filtro(e))) out.push({ ...e, cla: info(inst.id).cla, srcUid: inst.uid }); });
    };
    J.campo.forEach((u) => u && !u.token && add(u));
    J.suporte.forEach((s) => s && !s.virada && add(s.inst));
    if (J.zona) add(J.zona);
    return out;
  }

  function atributo(S, u, attr, semTemp) {
    const pos = acharUnidade(S, u.uid); const p = pos ? pos.p : 0;
    let v = u.token ? u.token[attr] : g(u.id)[attr];
    const cla = claDe(u);
    const op = 'buff' + attr;
    // equipamentos (Catacumbas do Clã Aron dobram o efeito nos personagens Aron)
    const dobra = fontesContinuas(S, p).some((e) => e.op === 'dobraEquip') && cla === 'aron' ? 2 : 1;
    (u.equip || []).forEach((it) => g(it.id).efeitos.forEach((e) => { if (e.op === op && (e.alvo === 'portador' || e.alvo === 'proprio')) v += e.n * dobra; }));
    if ((u.equip || []).length) fontesContinuas(S, p).forEach((e) => { if (e.op === 'bonusEquipados') v += e[attr] || 0; });
    // auras do próprio lado
    fontesContinuas(S, p).forEach((e) => {
      if (e.op !== op) return;
      if (e.alvo === 'proprio') { if (e.srcUid === u.uid) v += e.n; }
      else if (e.alvo === 'aliados') v += e.n;
      else if (e.alvo === 'cla') { if (!e.cla || e.cla === cla) v += e.n; }
    });
    // auras inimigas (perda de poder contínua)
    if (attr === 'P' && !imuneA(S, u)) fontesContinuas(S, outro(p)).forEach((e) => { if (e.op === 'debuffP' && e.alvo === 'inimigos') v -= e.n; });
    // bônus temporários/permanentes
    (u.buffs || []).forEach((b) => { if (b.attr === attr && (!semTemp || b.ate === null)) v += b.n; });
    if (attr === 'P' && S.M.turno_epico && S.turno >= S.M.turno_epico) v += 1;
    if (attr === 'P' && comLanca(u)) v += 2;
    if (attr === 'R') v -= u.dano || 0;
    return Math.max(attr === 'P' ? 0 : -99, v);
  }
  const P = (S, u, s) => atributo(S, u, 'P', s);
  const R = (S, u, s) => atributo(S, u, 'R', s);

  function imuneA(S, u) {
    if (u.imuneAte != null && u.imuneAte >= S.turno) return true;
    if ((u.equip || []).some((it) => g(it.id).efeitos.some((e) => e.op === 'imune'))) return true;
    const pos = acharUnidade(S, u.uid); if (!pos) return false;
    return fontesContinuas(S, pos.p).some((e) => e.op === 'imune' && (e.alvo === 'aliados' || (e.alvo === 'cla' && (!e.cla || e.cla === claDe(u))) || (e.alvo === 'proprio' && e.srcUid === u.uid)));
  }
  function passivo(S, u, op) {
    if (u.token) return 0;
    const doEquip = (u.equip || []).reduce((a, it) => a + g(it.id).efeitos.filter((e) => e.op === op && e.quando === 'equipar').reduce((b, e) => b + (e.n || 1), 0), 0);
    return doEquip + g(u.id).efeitos.filter((e) => e.op === op && e.quando === 'continuo' && e.alvo === 'proprio').reduce((a, e) => a + (e.n || 1), 0);
  }
  function comLanca(u) { return !u.token && g(u.id).efeitos.some((e) => e.op === 'comLanca') && (u.equip || []).some((it) => g(it.id).lanca); }
  function sagrado(u) { return !u.token && !!g(u.id).sagrado; }
  function podeAtacar(S, u) {
    if (!u.token && g(u.id).efeitos.some((e) => e.op === 'naoAtaca')) return false;
    if (S.turno <= (u.entrou || 0)) return false;
    if (u.atordoadoAte != null && u.atordoadoAte >= S.turno) return false;
    return (u.ataques || 0) < 1 + (u.extra || 0) + passivo(S, u, 'ataqueExtra');
  }
  function podeDireto(S, u) { return (u.diretoAte === S.turno) || passivo(S, u, 'ataqueDireto') > 0 || comLanca(u); }

  // ---------------------------------------------------------------- custos e limites
  function custo(S, J, id) {
    const c = g(id); let k = c.custo || 0;
    if (S.M.ul_desconto && UNICAS[info(id).raridade]) k = Math.max(0, k - S.M.ul_desconto);
    if (c.tipo === 'equipamento' && J && J.zona) g(J.zona.id).efeitos.forEach((e) => { if (e.op === 'descontoItem') k = Math.max(0, k - e.n); });
    return k;
  }
  function limiteDe(id) {
    const t = g(id).tipo;
    if (t === 'unidade') return 'invocacao';
    if (t === 'tecnica') return 'tecnica';
    if (t === 'equipamento') return 'item';
    if (t === 'campo') return 'campo';
    return null;
  }
  function eRitualRuna(id) { const k = info(id).categoria; return k === 'ritual' || k === 'runa'; }

  function podeJogar(S, p, inst) {
    const J = S.j[p], c = g(inst.id);
    if (!c || S.fim || S.vez !== p) return false;
    if (J.energia < custo(S, J, inst.id)) return false;
    const lim = limiteDe(inst.id);
    if (lim && J.usados[lim]) return false;
    if (S.M.limite_ritual_runa && eRitualRuna(inst.id) && J.partida.ritualRuna >= S.M.limite_ritual_runa) return false;
    if (c.tipo === 'campo' && S.M.limite_campos && J.partida.campos >= S.M.limite_campos) return false;
    if (c.tipo === 'unidade') {
      if (S.fase !== 'preparacao' || !J.campo.includes(null)) return false;
      if (c.sacrificio && J.mao.length < 2) return false;
      return true;
    }
    if (c.tipo === 'tecnica' && c.efeitos.some((e) => e.op === 'invocarDragao') && !J.mao.some((x) => x.uid !== inst.uid && g(x.id) && g(x.id).dragao)) return false;
    if (c.tipo === 'tecnica') return S.fase === 'preparacao' || S.fase === 'batalha';
    if (S.fase !== 'preparacao') return false;
    if (c.tipo === 'equipamento') return J.campo.some(Boolean);
    if (c.tipo === 'armadilha' || c.tipo === 'suporte') return J.suporte.includes(null);
    return true; // campo
  }

  // alvos exigidos por uma técnica
  function precisaAlvo(id) {
    const ef = g(id).efeitos.filter((e) => e.quando === 'ativar' || e.quando === 'ao_entrar');
    return {
      aliado: ef.some((e) => ['aliado'].includes(e.alvo) && e.op !== 'token'),
      inimigo: ef.some((e) => e.alvo === 'inimigo' || (e.op === 'destruir' && !e.menorR)),
    };
  }
  function alvosValidos(S, p, id) {
    const pa = precisaAlvo(id);
    const destr = g(id).efeitos.find((e) => e.op === 'destruir');
    const inimigos = unidades(S, outro(p)).filter((u) => !imuneA(S, u) && (!destr || destr.maxR == null || R(S, u) <= destr.maxR));
    return { aliados: pa.aliado ? unidades(S, p) : [null], inimigos: pa.inimigo ? inimigos : [null], pa };
  }

  // ---------------------------------------------------------------- ações legais
  function acoesLegais(S, p) {
    const out = [];
    if (S.fim || S.vez !== p) return out;
    const J = S.j[p];
    J.mao.forEach((inst) => {
      if (!podeJogar(S, p, inst)) return;
      const c = g(inst.id);
      if (c.tipo === 'unidade') {
        const slot = J.campo.indexOf(null);
        if (c.sacrificio) J.mao.filter((x) => x.uid !== inst.uid).forEach((s) => out.push({ t: 'invocar', uid: inst.uid, slot, sacrificio: s.uid }));
        else out.push({ t: 'invocar', uid: inst.uid, slot });
      } else if (c.tipo === 'tecnica') {
        const { aliados, inimigos, pa } = alvosValidos(S, p, inst.id);
        if (pa.inimigo && !inimigos.length) return;
        if (pa.aliado && !aliados.length) return;
        aliados.forEach((a) => inimigos.forEach((i) => out.push({ t: 'tecnica', uid: inst.uid, alvoA: a ? a.uid : null, alvoI: i ? i.uid : null })));
      } else if (c.tipo === 'equipamento') {
        unidades(S, p).forEach((u) => out.push({ t: 'equipar', uid: inst.uid, alvo: u.uid }));
      } else if (c.tipo === 'campo') {
        out.push({ t: 'campo', uid: inst.uid });
      } else {
        out.push({ t: 'posicionar', uid: inst.uid, slot: J.suporte.indexOf(null) });
      }
    });
    if (S.fase === 'batalha') {
      const inimigos = unidades(S, outro(p));
      unidades(S, p).forEach((u) => {
        if (!podeAtacar(S, u)) return;
        inimigos.forEach((d) => out.push({ t: 'atacar', uid: u.uid, alvo: d.uid }));
        if (!inimigos.length || podeDireto(S, u)) out.push({ t: 'atacar', uid: u.uid, alvo: 'direto' });
      });
    }
    out.push(S.fase === 'preparacao' ? { t: 'fase' } : { t: 'fim' });
    return out;
  }

  // ---------------------------------------------------------------- reações (armadilhas viradas)
  function gatilhoDe(S, p, a) {
    // devolve {evento, dono, candidatos:[slot]} para o oponente de p, se houver armadilha possível
    const q = outro(p), J = S.j[q];
    let evento = null;
    if (a.t === 'atacar') evento = 'reacao_ataque';
    else if (a.t === 'tecnica') evento = 'reacao_tecnica';
    else if (a.t === 'invocar') evento = 'reacao_invocacao';
    if (!evento) return null;
    const candidatos = [];
    J.suporte.forEach((s, i) => { if (s && s.virada && g(s.inst.id).efeitos.some((e) => e.quando === evento)) candidatos.push(i); });
    return candidatos.length ? { evento, dono: q, candidatos } : null;
  }

  // ---------------------------------------------------------------- resolução de efeitos
  function alvosDe(S, p, e, ctx) {
    const me = unidades(S, p), inim = unidades(S, outro(p));
    const un = (uid) => { const r = uid != null && acharUnidade(S, uid); return r ? [r.u] : []; };
    switch (e.alvo) {
      case 'aliado': return ctx.alvoA != null ? un(ctx.alvoA) : (ctx.auto ? me.slice().sort((x, y) => P(S, y) - P(S, x)).slice(0, 1) : []);
      case 'aliados': return me;
      case 'cla': { const cl = info(ctx.fonte).cla; return me.filter((u) => !cl || claDe(u) === cl); }
      case 'proprio': return un(ctx.self);
      case 'portador': return un(ctx.portador);
      case 'inimigo': {
        if (ctx.alvoI != null) return un(ctx.alvoI).filter((u) => !imuneA(S, u));
        if (ctx.atacante != null) return un(ctx.atacante).filter((u) => !imuneA(S, u));
        return ctx.auto ? inim.filter((u) => !imuneA(S, u)).sort((x, y) => R(S, x) - R(S, y)).slice(0, 1) : [];
      }
      case 'inimigos': return inim.filter((u) => !imuneA(S, u));
      case 'atacante': return un(ctx.atacante).filter((u) => !imuneA(S, u));
      default: return [];
    }
  }

  function destruir(S, u, motivo) {
    const pos = acharUnidade(S, u.uid); if (!pos) return;
    const J = S.j[pos.p];
    J.campo[J.campo.indexOf(u)] = null;
    const aoMorrer = [];
    if (!u.token) g(u.id).efeitos.filter((e) => e.quando === 'destruido').forEach((e) => aoMorrer.push([e, u.id]));
    (u.equip || []).forEach((it) => g(it.id).efeitos.filter((e) => e.quando === 'destruido').forEach((e) => aoMorrer.push([e, it.id])));
    if (!u.token) J.cemiterio.push({ uid: u.uid, id: u.id });
    (u.equip || []).forEach((it) => J.cemiterio.push(it));
    S.j[outro(pos.p)].stats.destruidos++;
    registrar(S, `${u.token ? u.token.nome : nomeCarta(u.id)} foi destruído${motivo ? ' (' + motivo + ')' : ''}.`, 'destruido');
    aoMorrer.forEach(([e, fonte]) => aplicarEfeito(S, pos.p, e, { fonte, auto: true }));
    // reação automática: "quando um aliado seu for destruído"
    if (!S.sim) {
      const i = J.suporte.findIndex((s) => s && s.virada && g(s.inst.id).efeitos.some((e) => e.quando === 'aliado_destruido'));
      if (i >= 0 && J.campo.some(Boolean)) {
        const s = J.suporte[i]; J.suporte[i] = null; J.cemiterio.push(s.inst);
        registrar(S, `${J.nome} ativa ${nomeCarta(s.inst.id)}!`, 'reacao');
        g(s.inst.id).efeitos.forEach((e) => aplicarEfeito(S, pos.p, e, { fonte: s.inst.id, auto: true }));
      }
    }
  }

  function limparMortos(S) {
    for (let p = 0; p < 2; p++) S.j[p].campo.slice().forEach((u) => { if (u && R(S, u) <= 0) destruir(S, u, 'Resistência esgotada'); });
  }

  function aplicarEfeito(S, p, e, ctx) {
    const J = S.j[p], O = S.j[outro(p)];
    const ate = e.dur === 'turno' ? S.turno : null;
    const alvos = () => alvosDe(S, p, e, ctx);
    switch (e.op) {
      case 'buffP': case 'buffR': if (e.seMinagaSagrado && !unidades(S, p).some((x) => !x.token && /^(asura|tessy)/.test(info(x.id).personagem || ''))) break; alvos().forEach((u) => { (u.buffs = u.buffs || []).push({ attr: e.op.slice(-1), n: e.n, ate }); }); break;
      case 'debuffP': alvos().forEach((u) => { (u.buffs = u.buffs || []).push({ attr: 'P', n: -e.n, ate: e.dur === 'turno' ? S.turno : null }); }); break;
      case 'ferir': alvos().forEach((u) => { u.dano = (u.dano || 0) + e.n; }); limparMortos(S); break;
      case 'danoPE': O.pe -= e.n; J.stats.dano += e.n; registrar(S, `${O.nome} perde ${e.n} PE.`, 'dano'); checarFim(S); break;
      case 'curaPE': J.pe = Math.min(J.peMax, J.pe + e.n); break;
      case 'curarR': alvos().forEach((u) => { u.dano = Math.max(0, (u.dano || 0) - e.n); }); break;
      case 'comprar': for (let i = 0; i < e.n; i++) { comprarCarta(S, J, true); const c = J.mao[J.mao.length - 1]; if (e.energiaSeMinaga && c && g(c.id) && g(c.id).tipo === 'unidade' && info(c.id).cla === 'minaga') J.energia = Math.min(MAX_ENERGIA, J.energia + e.energiaSeMinaga); } break;
      case 'descartar': for (let i = 0; i < e.n && O.mao.length; i++) { const k = Math.floor(rng(S) * O.mao.length); const [c] = O.mao.splice(k, 1); O.cemiterio.push(c); registrar(S, `${O.nome} descarta ${nomeCarta(c.id)}.`); } break;
      case 'recuperar': { const k = J.cemiterio.map((c, i) => [c, i]).filter(([c]) => c.uid !== ctx.fonteUid && (!e.soPersonagem || (g(c.id) && g(c.id).tipo === 'unidade')) && (!e.soItem || (g(c.id) && g(c.id).tipo === 'equipamento'))).pop(); if (k) { J.cemiterio.splice(k[1], 1); J.mao.push(k[0]); } break; }
      case 'destruir': {
        let lista = unidades(S, outro(p)).filter((u) => !imuneA(S, u) && (e.maxR == null || R(S, u) <= e.maxR));
        if (e.menorR) lista = lista.sort((x, y) => R(S, x) - R(S, y)).slice(0, 1);
        else lista = ctx.alvoI != null ? lista.filter((u) => u.uid === ctx.alvoI) : (ctx.atacante != null ? lista.filter((u) => u.uid === ctx.atacante) : lista.sort((x, y) => P(S, y) - P(S, x)).slice(0, 1));
        lista.filter((u) => e.maxR == null || R(S, u) <= e.maxR).forEach((u) => destruir(S, u, nomeCarta(ctx.fonte)));
        break;
      }
      case 'negar': ctx.negado = true; break;
      case 'atordoar': alvos().forEach((u) => { const dono = acharUnidade(S, u.uid).p; u.atordoadoAte = dono === S.vez ? S.turno + 2 : S.turno + 1; }); break;
      case 'ataqueExtra': alvos().forEach((u) => { u.extra = (u.extra || 0) + e.n; }); break;
      case 'ataqueDireto': alvos().forEach((u) => { u.diretoAte = S.turno; }); break;
      case 'token': for (let i = 0; i < e.n; i++) { const k = J.campo.indexOf(null); if (k < 0) break; J.campo[k] = { uid: S.uid++, token: { P: e.P, R: e.R, nome: 'Ficha de ' + (info(ctx.fonte).nome || 'Invocação') }, cla: info(ctx.fonte).cla, entrou: S.turno, buffs: [], dano: 0, equip: [] }; } break;
      case 'energia': J.energia = Math.min(MAX_ENERGIA, J.energia + e.n); break;
      case 'drenar': O.energia = Math.max(0, O.energia - e.n); break;
      case 'imune': alvos().forEach((u) => { u.imuneAte = S.turno + 1; }); break;
      case 'perderPE': J.pe -= e.n; registrar(S, `${J.nome} perde ${e.n} PE (${nomeCarta(ctx.fonte)}).`, 'dano'); checarFim(S); break;
      case 'custoFimTurno': alvos().forEach((u) => { u.danoFim = (u.danoFim || 0) + e.n; }); break;
      case 'invocarDragao': {
        const k = J.mao.findIndex((x) => g(x.id) && g(x.id).dragao); if (k < 0) break;
        const meus = unidades(S, p).filter((u) => u.token || !g(u.id).dragao).sort((a, b) => P(S, a) + R(S, a) - P(S, b) - R(S, b));
        if (meus.length) destruir(S, meus[0], 'sacrifício');
        const slot = J.campo.indexOf(null); if (slot < 0) break;
        const [d] = J.mao.splice(k, 1);
        J.campo[slot] = { uid: d.uid, id: d.id, entrou: S.turno, buffs: [], dano: 0, equip: [], ataques: 0, extra: 0 };
        registrar(S, `${J.nome} invoca ${nomeCarta(d.id)} sem custo!`, 'invoca');
        break;
      }
      default: break;
    }
  }

  function pagar(S, p, inst) {
    const J = S.j[p];
    J.energia -= custo(S, J, inst.id);
    J.mao = J.mao.filter((x) => x.uid !== inst.uid);
    const lim = limiteDe(inst.id); if (lim) J.usados[lim] = true;
    if (eRitualRuna(inst.id)) J.partida.ritualRuna++;
    J.stats.cartas++;
    const cl = info(inst.id).cla;
    if (S.M.penalidade_cla && J.cla && cl && cl !== J.cla) { J.pe -= S.M.penalidade_cla; registrar(S, `${J.nome} usa carta de outro clã e perde ${S.M.penalidade_cla} PE (Arena de Clãs).`, 'dano'); checarFim(S); }
  }

  // aplica a ação; reacao = índice do slot de armadilha escolhido pelo defensor (ou null)
  function aplicar(S, a, reacao) {
    if (S.fim) return S;
    const p = S.vez, J = S.j[p], O = S.j[outro(p)];
    let ctxReacao = null;
    const dispararReacao = (extra) => {
      if (reacao == null) return null;
      const s = O.suporte[reacao]; if (!s) return null;
      O.suporte[reacao] = null; O.cemiterio.push(s.inst);
      const ctx = { fonte: s.inst.id, fonteUid: s.inst.uid, auto: true, ...extra };
      registrar(S, `${O.nome} ativa ${nomeCarta(s.inst.id)}!`, 'reacao');
      g(s.inst.id).efeitos.filter((e) => e.quando.startsWith('reacao')).forEach((e) => aplicarEfeito(S, outro(p), e, ctx));
      limparMortos(S); checarFim(S);
      return ctx;
    };
    switch (a.t) {
      case 'fase': if (S.fase === 'preparacao') { S.fase = 'batalha'; registrar(S, 'Fase de Batalha.', 'fase'); } break;
      case 'fim': encerramento(S); break;
      case 'desistir': encerrar(S, outro(p), `${J.nome} desistiu.`); break;
      case 'invocar': {
        const inst = J.mao.find((x) => x.uid === a.uid); if (!inst) break;
        pagar(S, p, inst);
        if (a.sacrificio != null) { const s = J.mao.find((x) => x.uid === a.sacrificio); if (s) { J.mao = J.mao.filter((x) => x !== s); J.cemiterio.push(s); registrar(S, `${J.nome} sacrifica ${nomeCarta(s.id)}.`); } }
        const slot = J.campo[a.slot] == null ? a.slot : J.campo.indexOf(null);
        const u = { uid: inst.uid, id: inst.id, entrou: S.turno, buffs: [], dano: 0, equip: [], ataques: 0, extra: 0 };
        J.campo[slot] = u;
        registrar(S, `${J.nome} invoca ${nomeCarta(inst.id)} (P${P(S, u)}/R${R(S, u)}).`, 'invoca');
        ctxReacao = dispararReacao({ atacante: u.uid });
        if (ctxReacao && ctxReacao.negado) { if (acharUnidade(S, u.uid)) destruir(S, u, 'invocação anulada'); break; }
        if (!acharUnidade(S, u.uid)) break;
        g(inst.id).efeitos.filter((e) => e.quando === 'invocar').forEach((e) => aplicarEfeito(S, p, e, { fonte: inst.id, fonteUid: inst.uid, self: u.uid, auto: true }));
        limparMortos(S);
        break;
      }
      case 'tecnica': {
        const inst = J.mao.find((x) => x.uid === a.uid); if (!inst) break;
        pagar(S, p, inst);
        registrar(S, `${J.nome} usa ${nomeCarta(inst.id)}.`, 'tecnica');
        J.cemiterio.push(inst);
        ctxReacao = dispararReacao({ atacante: null });
        if (ctxReacao && ctxReacao.negado) { registrar(S, 'A técnica foi anulada.'); break; }
        const ctx = { fonte: inst.id, fonteUid: inst.uid, alvoA: a.alvoA, alvoI: a.alvoI, auto: true };
        g(inst.id).efeitos.filter((e) => e.quando === 'ativar' || e.quando === 'ao_entrar').forEach((e) => aplicarEfeito(S, p, e, ctx));
        limparMortos(S);
        break;
      }
      case 'equipar': {
        const inst = J.mao.find((x) => x.uid === a.uid); const r = acharUnidade(S, a.alvo); if (!inst || !r) break;
        pagar(S, p, inst);
        (r.u.equip = r.u.equip || []).push(inst);
        registrar(S, `${J.nome} equipa ${nomeCarta(inst.id)} em ${r.u.token ? r.u.token.nome : nomeCarta(r.u.id)}.`, 'equipa');
        fontesContinuas(S, p).forEach((e) => { if (e.op === 'compraAoEquipar') for (let i = 0; i < (e.n || 1); i++) comprarCarta(S, J, true); });
        g(inst.id).efeitos.filter((e) => e.quando === 'ao_entrar').forEach((e) => aplicarEfeito(S, p, e, { fonte: inst.id, portador: r.u.uid, auto: true }));
        break;
      }
      case 'campo': {
        const inst = J.mao.find((x) => x.uid === a.uid); if (!inst) break;
        pagar(S, p, inst);
        if (J.zona) J.cemiterio.push(J.zona);
        J.zona = inst; J.partida.campos++;
        registrar(S, `${J.nome} ativa o Campo ${nomeCarta(inst.id)}.`, 'campo');
        g(inst.id).efeitos.filter((e) => e.quando === 'ao_entrar').forEach((e) => aplicarEfeito(S, p, e, { fonte: inst.id, auto: true }));
        limparMortos(S);
        break;
      }
      case 'posicionar': {
        const inst = J.mao.find((x) => x.uid === a.uid); if (!inst) break;
        const slot = J.suporte[a.slot] == null ? a.slot : J.suporte.indexOf(null); if (slot < 0) break;
        pagar(S, p, inst);
        const virada = g(inst.id).tipo === 'armadilha';
        J.suporte[slot] = { inst, virada };
        registrar(S, virada ? `${J.nome} posiciona uma carta virada para baixo.` : `${J.nome} coloca ${nomeCarta(inst.id)} em jogo.`, 'suporte');
        if (!virada) g(inst.id).efeitos.filter((e) => e.quando === 'ao_entrar').forEach((e) => aplicarEfeito(S, p, e, { fonte: inst.id, auto: true }));
        limparMortos(S);
        break;
      }
      case 'atacar': {
        const ra = acharUnidade(S, a.uid); if (!ra || ra.p !== p) break;
        const at = ra.u; at.ataques = (at.ataques || 0) + 1;
        const nomeAt = at.token ? at.token.nome : nomeCarta(at.id);
        const def = a.alvo === 'direto' ? null : (acharUnidade(S, a.alvo) || {}).u;
        if (a.alvo !== 'direto' && !def) break;
        registrar(S, `${nomeAt} ataca ${def ? (def.token ? def.token.nome : nomeCarta(def.id)) : 'diretamente'}.`, 'ataque');
        ctxReacao = dispararReacao({ atacante: at.uid, alvoA: def ? def.uid : null });
        if (ctxReacao && ctxReacao.negado) { registrar(S, 'O ataque foi anulado.'); break; }
        if (!acharUnidade(S, at.uid)) break;
        g(at.id || '') && !at.token && g(at.id).efeitos.filter((e) => e.quando === 'ataque').forEach((e) => aplicarEfeito(S, p, e, { fonte: at.id, self: at.uid, auto: true }));
        const pa = P(S, at);
        if (!def) { O.pe -= pa; J.stats.dano += pa; registrar(S, `${O.nome} sofre ${pa} de dano direto (${Math.max(0, O.pe)} PE).`, 'dano'); checarFim(S); break; }
        if (!acharUnidade(S, def.uid)) break;
        const rd = R(S, def);
        if (pa >= rd) destruir(S, def, `P ${pa} ≥ R ${rd}`);
        else registrar(S, `Ataque bloqueado (P ${pa} < R ${rd}).`);
        break;
      }
      default: break;
    }
    return S;
  }

  function encerramento(S) {
    const p = S.vez, J = S.j[p];
    S.fase = 'encerramento';
    if (!S.M.sem_descarte) while (J.mao.length > MAX_MAO) {
      // descarta a carta de menor valor
      let pior = 0, pv = Infinity;
      J.mao.forEach((c, i) => { const v = valorCarta(c.id); if (v < pv) { pv = v; pior = i; } });
      const [c] = J.mao.splice(pior, 1); J.cemiterio.push(c);
      registrar(S, `${J.nome} descarta ${nomeCarta(c.id)} (limite de ${MAX_MAO} cartas na mão).`);
    }
    // fim dos efeitos "até o fim do turno"
    for (let q = 0; q < 2; q++) S.j[q].campo.forEach((u) => { if (u) { u.buffs = (u.buffs || []).filter((b) => b.ate === null || b.ate > S.turno); if (u.danoFim) { u.dano = (u.dano || 0) + u.danoFim; u.danoFim = 0; } } });
    limparMortos(S);
    if (S.turno >= LIMITE_TURNOS) {
      const [a, b] = S.j;
      encerrar(S, a.pe === b.pe ? -1 : (a.pe > b.pe ? 0 : 1), `Limite de ${LIMITE_TURNOS} turnos: vence quem tem mais PE.`);
      return;
    }
    S.vez = outro(p);
    iniciarTurno(S);
  }

  // ---------------------------------------------------------------- execução com reações (assíncrona)
  // escolherReacao(S, dono, evento, candidatos, acao) → Promise<slot|null>
  async function executar(S, a, escolherReacao) {
    const gat = (a.t === 'atacar' || a.t === 'tecnica' || a.t === 'invocar') ? gatilhoDe(S, S.vez, a) : null;
    let reacao = null;
    if (gat) reacao = await escolherReacao(S, gat.dono, gat.evento, gat.candidatos, a);
    aplicar(S, a, reacao);
    return S;
  }

  // ---------------------------------------------------------------- valor (IA e montagem)
  const PESO = { buffP: 0.8, buffR: 0.7, debuffP: 0.9, ferir: 1.3, danoPE: 1.6, curaPE: 1, curarR: 0.6, comprar: 2, descartar: 1.6, recuperar: 1.8, destruir: 5, negar: 4.2, atordoar: 2, ataqueExtra: 3, ataqueDireto: 2.6, token: 0, energia: 1.4, drenar: 1, imune: 1.2, perderPE: -1.4, comLanca: 1.5, naoAtaca: -2.5, custoFimTurno: -0.7, invocarDragao: 4, bonusEquipados: 2, descontoItem: 2, dobraEquip: 3, compraAoEquipar: 2.5 };
  function valorEfeito(e, perfil) {
    let v = (PESO[e.op] || 0) * (e.n || 1);
    if (e.op === 'token') v = (e.P + e.R) * 0.7 * (e.n || 1);
    if (e.op === 'destruir') v = e.maxR == null ? 7 : 3 + e.maxR * 0.6;
    if (e.dur === 'perm') v *= 1.8;
    if (e.quando === 'continuo') v *= (e.alvo === 'proprio' ? 1.6 : 2.4);
    if (e.quando === 'equipar') v *= 2.2;   // bônus de item dura enquanto o portador viver
    if (e.quando === 'destruido') v *= 0.4; // só acontece se a carta cair
    if (e.alvo === 'inimigos' || e.alvo === 'aliados' || e.alvo === 'cla') v *= 1.7;
    if (perfil) {
      if (e.op === 'negar' && e.quando === 'reacao_ataque' && perfil.mediaP >= 4.6) v += 2.5;
      if (e.op === 'negar' && e.quando === 'reacao_tecnica' && perfil.tecnicas >= 11) v += 3;
      if (e.op === 'negar' && e.quando === 'reacao_invocacao' && perfil.unidades >= 15) v += 2;
      if (e.op === 'destruir' && perfil.mediaR <= 3.5) v += 2;
      if (e.op === 'ferir' && e.alvo === 'inimigos' && perfil.unidades >= 14) v += 2.5;
      if ((e.op === 'ataqueDireto' || e.op === 'danoPE') && perfil.mediaR >= 5) v += 2;
      if (e.op === 'imune' && perfil.armadilhas >= 8) v += 1;
    }
    return v;
  }
  function valorCarta(id, perfil) {
    const c = g(id); if (!c) return 0;
    let v = c.efeitos.reduce((a, e) => a + valorEfeito(e, perfil), 0);
    if (c.tipo === 'unidade') {
      const kR = perfil && perfil.mediaP >= 5 ? 1.35 : 1, kP = perfil && perfil.mediaR >= 5 ? 1.35 : 1.1;
      v += c.P * kP + c.R * kR - (c.sacrificio ? 2.2 : 0);
      return v - c.custo * 1.25;
    }
    return v - c.custo * 0.9;
  }

  function avaliar(S, p, dif) {
    if (S.fim) return S.fim.vencedor === p ? 1e6 - S.turno : (S.fim.vencedor === -1 ? 0 : -1e6 + S.turno);
    const me = S.j[p], op = S.j[outro(p)];
    const vu = (u) => { const pp = P(S, u, true), rr = Math.max(0, R(S, u, true)); return pp * 1.25 + rr * 1.0 + 2.2 + (imuneA(S, u) ? 0.8 : 0) + passivo(S, u, 'ataqueExtra') * pp * 0.5 + (u.equip || []).length * 0.3; };
    let s = (me.pe - op.pe) * 4;
    if (dif === 'expert') s += (op.pe <= 6 ? (6 - op.pe) * 3 : 0) - (me.pe <= 6 ? (6 - me.pe) * 3 : 0);
    s += unidades(S, p).reduce((a, u) => a + vu(u), 0) - unidades(S, outro(p)).reduce((a, u) => a + vu(u), 0);
    s += me.mao.length * 0.9 - op.mao.length * 0.6;
    s += me.suporte.filter(Boolean).length * 2.2 - op.suporte.filter(Boolean).length * (dif === 'expert' ? 2.2 : 1.2);
    s += (me.zona ? 1.5 : 0) - (op.zona ? 1.5 : 0);
    s += me.energia * 0.12;
    if (!unidades(S, outro(p)).length && unidades(S, p).length) s += unidades(S, p).reduce((a, u) => a + P(S, u, true), 0) * 0.6;
    if (!unidades(S, p).length && unidades(S, outro(p)).length) s -= unidades(S, outro(p)).reduce((a, u) => a + P(S, u, true), 0) * (dif === 'expert' ? 0.8 : 0.4);
    if (me.deck.length < 4) s -= (4 - me.deck.length) * 3;
    if (dif === 'expert') s += ameaca(S, p, vu) * CFG.ameacaMe - ameaca(S, outro(p), vu) * CFG.ameacaOp;
    const temSelo = (J2) => J2.suporte.some((x) => x && !x.virada && g(x.inst.id).seloDestino);
    const selo = (J2) => (temSelo(J2) ? 3 : 0) + (temSelo(J2) && J2.campo.some((u) => u && sagrado(u)) ? 6 + (J2.selo || 0) * 8 : 0);
    s += selo(me) - selo(op) * (dif === 'facil' ? 0.3 : 1.2);
    return s;
  }

  // quanto o lado p consegue tirar do oponente no próximo ataque (atribuição gulosa)
  function ameaca(S, p, vu) {
    const q = outro(p), alvos = unidades(S, q).slice(), O = S.j[q];
    let total = 0;
    const atacantes = unidades(S, p).filter((u) => u.atordoadoAte == null || u.atordoadoAte < S.turno + 1).sort((a, b) => P(S, b, true) - P(S, a, true));
    atacantes.forEach((u) => {
      const pp = P(S, u, true);
      const mortos = alvos.filter((d) => R(S, d, true) <= pp).sort((a, b) => vu(b) - vu(a));
      if (mortos.length) { total += vu(mortos[0]); alvos.splice(alvos.indexOf(mortos[0]), 1); }
      else if (!alvos.length || passivo(S, u, 'ataqueDireto')) total += Math.min(pp, O.pe) * 4;
    });
    if (O.pe > 0 && total >= O.pe * 4 && !alvos.length) total += 30;
    return total;
  }

  // Expert: completa o próprio turno de forma gulosa antes de julgar a jogada
  function rollout(S, p, dif, passos) {
    let c = S;
    for (let k = 0; k < passos && !c.fim && c.vez === p; k++) {
      const legais = acoesLegais(c, p);
      const passo = legais.find((x) => x.t === 'fase' || x.t === 'fim');
      let melhor = passo, mv = avaliar(c, p, dif) + 0.05;
      legais.forEach((a) => { if (a === passo) return; const s2 = simular(c, a); const v = avaliar(s2, p, dif); if (v > mv) { mv = v; melhor = a; } });
      if (melhor === passo) { if (passo.t === 'fim') break; c = simular(c, passo); continue; }
      c = simular(c, melhor);
    }
    return avaliar(c, p, dif);
  }

  function simular(S, a) { const c = clonar(S); aplicar(c, a, null); return c; }

  function melhorAtaque(S, p, dif) {
    const c = clonar(S); c.fase = 'batalha';
    let best = -Infinity;
    acoesLegais(c, p).filter((x) => x.t === 'atacar').forEach((x) => { const v = avaliar(simular(c, x), p, dif); if (v > best) best = v; });
    return best;
  }

  // escolhe a próxima ação da IA
  function decidir(S, p, dif) {
    const legais = acoesLegais(S, p);
    const passo = legais.find((x) => x.t === 'fase' || x.t === 'fim');
    const jogaveis = legais.filter((x) => x !== passo);
    if (!jogaveis.length) return passo;
    if (dif === 'facil') {
      if (Math.random() < CFG.facilPassa) return passo;
      if (Math.random() < CFG.facilAleatorio) return jogaveis[Math.floor(Math.random() * jogaveis.length)];
    }
    if (dif === 'expert') {
      const base = rollout(S, p, dif, 0) ; // avaliação do estado atual
      let melhor = passo, mv = passo.t === 'fase' ? rollout(simular(S, passo), p, dif, CFG.passos) : base + 0.05;
      const temArmadilha = S.j[outro(p)].suporte.some((s) => s && s.virada);
      jogaveis.forEach((a) => {
        let v = rollout(simular(S, a), p, dif, CFG.passos);
        if (a.t === 'atacar' && temArmadilha) { const u = acharUnidade(S, a.uid); if (u) v -= P(S, u.u) * 0.1; }
        if (v > mv) { mv = v; melhor = a; }
      });
      return melhor;
    }
    const base = avaliar(S, p, dif);
    let melhor = null, mv = -Infinity;
    const ruido = dif === 'normal' ? 1.6 : dif === 'facil' ? 3 : 0;
    const temArmadilha = S.j[outro(p)].suporte.some((s) => s && s.virada);
    jogaveis.forEach((a) => {
      const s2 = simular(S, a);
      let v = avaliar(s2, p, dif);
      if (dif !== 'facil' && (a.t === 'tecnica' || a.t === 'equipar') && !s2.fim) v = Math.max(v, melhorAtaque(s2, p, dif) - 0.4);
      if (dif === 'expert' && a.t === 'atacar' && temArmadilha) { const u = acharUnidade(S, a.uid); if (u) v -= P(S, u.u) * 0.15; } // isca: ataca primeiro com o mais fraco
      if (a.t === 'atacar' && a.alvo === 'direto') v += 0.3;
      v += ruido ? (Math.random() - 0.5) * 2 * ruido : 0;
      if (v > mv) { mv = v; melhor = a; }
    });
    return mv > base + 0.05 ? melhor : passo;
  }

  // a IA decide se ativa armadilha
  function decidirReacao(S, dono, evento, candidatos, a, dif) {
    if (dif === 'facil' && Math.random() < 0.5) return null;
    const atk = S.j[S.vez];
    let ameaca = 1;
    if (evento === 'reacao_ataque') {
      const r = acharUnidade(S, a.uid); const pa = r ? P(S, r.u) : 0;
      if (a.alvo === 'direto') ameaca = pa >= (dif === 'expert' ? 3 : 1) ? 2 : 0;
      else { const d = acharUnidade(S, a.alvo); ameaca = d && pa >= R(S, d.u) ? 2 : 0; }
    } else if (evento === 'reacao_tecnica') {
      const inst = atk.mao.find((x) => x.uid === a.uid); const c = inst && g(inst.id);
      ameaca = !c ? 0 : (dif === 'expert' ? (c.efeitos.some((e) => ['destruir', 'ferir', 'danoPE', 'debuffP', 'atordoar', 'descartar'].includes(e.op)) || c.custo >= 3 ? 2 : 0) : 2);
    } else if (evento === 'reacao_invocacao') {
      const inst = atk.mao.find((x) => x.uid === a.uid); const c = inst && g(inst.id);
      ameaca = !c ? 0 : (dif === 'expert' ? (c.P + c.R >= 9 ? 2 : 0) : 2);
    }
    if (!ameaca) return null;
    // escolhe a armadilha de maior valor no evento
    let best = null, bv = -Infinity;
    candidatos.forEach((i) => { const v = valorCarta(S.j[dono].suporte[i].inst.id); if (v > bv) { bv = v; best = i; } });
    return best;
  }

  // ---------------------------------------------------------------- decks
  function jogaveis() { return Object.keys(CARTAS); }
  function maxCopias(id) { return UNICAS[info(id).raridade] ? 1 : 3; }

  function validarDeck(lista, modoId) {
    const M = G.modos[modoId] || G.modos.classico, erros = [];
    if (lista.length < M.deck_min) erros.push(`O deck tem ${lista.length} cartas; o mínimo do modo ${M.nome} é ${M.deck_min}.`);
    if (lista.length > M.deck_max) erros.push(`O deck tem ${lista.length} cartas; o máximo do modo ${M.nome} é ${M.deck_max}.`);
    const n = {}; lista.forEach((id) => { n[id] = (n[id] || 0) + 1; });
    Object.entries(n).forEach(([id, k]) => {
      if (!CARTAS[id]) erros.push(`${nomeCarta(id)} não pode ser usada em duelo.`);
      else if (k > maxCopias(id)) erros.push(`${nomeCarta(id)}: ${k} cópias (máximo ${maxCopias(id)}${UNICAS[info(id).raridade] ? ', carta UL/Única' : ''}).`);
    });
    if (!lista.some((id) => CARTAS[id] && CARTAS[id].tipo === 'unidade')) erros.push('O deck precisa de pelo menos 1 personagem.');
    return erros;
  }

  function claPrincipal(lista) {
    const n = {}; lista.forEach((id) => { const c = info(id).cla; if (c) n[c] = (n[c] || 0) + 1; });
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  }

  function deckPronto(deckId, modoId) {
    const M = G.modos[modoId] || G.modos.classico;
    const base = (G.decks[deckId] || []).slice();
    const lista = base.slice();
    // versão de duelo: cópias extras dos personagens do próprio deck (máx. 3; UL/Única 1) até 12 personagens,
    // retirando as cartas de menor valor que não são personagens para manter o tamanho
    const tam = Math.min(M.deck_max, Math.max(M.deck_min, base.length));
    const unid = base.filter((id) => g(id).tipo === 'unidade').sort((a, b) => valorCarta(b) - valorCarta(a));
    const nUn = () => lista.filter((id) => g(id).tipo === 'unidade').length;
    for (let rodada = 2; rodada <= 3 && nUn() < 12; rodada++) {
      for (const id of unid) { if (nUn() >= 12) break; if (lista.filter((x) => x === id).length < Math.min(rodada, maxCopias(id))) lista.push(id); }
    }
    while (lista.length > tam) {
      const ordem = lista.map((id, k) => [id, k]).filter(([id]) => g(id).tipo !== 'unidade').sort((a, b) => valorCarta(a[0]) - valorCarta(b[0]));
      if (!ordem.length) break;
      lista.splice(ordem[0][1], 1);
    }
    const reforco = base.filter((id) => !UNICAS[info(id).raridade]).sort((a, b) => g(a).custo - g(b).custo || valorCarta(b) - valorCarta(a));
    let i = 0;
    while (lista.length < M.deck_min && reforco.length) {
      const id = reforco[i % reforco.length]; i++;
      if (lista.filter((x) => x === id).length < maxCopias(id)) lista.push(id);
      if (i > 500) break;
    }
    while (lista.length > M.deck_max) {
      const ordem = lista.map((id, k) => [id, k]).sort((a, b) => valorCarta(a[0]) - valorCarta(b[0]));
      lista.splice(ordem[0][1], 1);
    }
    return lista;
  }

  // "Usar cartas recomendadas": monta o melhor deck possível só com as cartas da coleção do jogador
  // (colecao = { carta_id: qtd }). Prioriza o clã em que ele tem mais força, ~14 personagens e as cartas de maior valor.
  // Devolve { lista, cla, faltam } — faltam > 0 quando a coleção ainda não tem cartas suficientes para um deck.
  function deckRecomendado(colecao, modoId) {
    const M = G.modos[modoId] || G.modos.classico;
    const copias = [];
    Object.entries(colecao || {}).forEach(([id, qtd]) => {
      if (!CARTAS[id]) return;
      const k = Math.min(+qtd || 0, maxCopias(id));
      for (let i = 0; i < k; i++) copias.push({ id, i, v: valorCarta(id) - i * 0.35 });   // 2ª e 3ª cópia valem um pouco menos
    });
    if (copias.length < M.deck_min || !copias.some((c) => g(c.id).tipo === 'unidade')) {
      return { lista: copias.map((c) => c.id), cla: null, faltam: Math.max(1, M.deck_min - copias.length) };
    }
    const forca = {};
    copias.forEach((c) => { const cla = info(c.id).cla; if (cla && g(c.id).tipo === 'unidade') forca[cla] = (forca[cla] || 0) + c.v; });
    const cla = Object.entries(forca).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const nota = (c) => c.v + (cla && info(c.id).cla === cla ? 3 : !info(c.id).cla ? 1 : 0);
    copias.sort((a, b) => nota(b) - nota(a));
    const alvo = M.deck_min, escolha = [];
    const unid = copias.filter((c) => g(c.id).tipo === 'unidade'), resto = copias.filter((c) => g(c.id).tipo !== 'unidade');
    escolha.push(...unid.slice(0, Math.min(14, unid.length)));
    escolha.push(...resto.slice(0, Math.max(0, alvo - escolha.length)));
    const sobra = copias.filter((c) => !escolha.includes(c));
    while (escolha.length < alvo && sobra.length) escolha.push(sobra.shift());
    return { lista: escolha.map((c) => c.id), cla, faltam: 0 };
  }

  function perfilDeck(lista) {
    const un = lista.filter((id) => g(id) && g(id).tipo === 'unidade');
    const media = (k) => un.length ? un.reduce((a, id) => a + g(id)[k], 0) / un.length : 3;
    return {
      unidades: un.length, mediaP: media('P'), mediaR: media('R'),
      tecnicas: lista.filter((id) => g(id) && g(id).tipo === 'tecnica').length,
      armadilhas: lista.filter((id) => g(id) && g(id).tipo === 'armadilha').length,
      cla: claPrincipal(lista),
    };
  }

  // A IA não usa deck pronto: monta um a partir do deck do jogador e da dificuldade
  function montarDeckIA(modoId, dif, deckJogador) {
    const M = G.modos[modoId] || G.modos.classico;
    const perfil = perfilDeck(deckJogador);
    // faixa de força (percentis do valor de cada tipo de carta), composição e cópias por dificuldade
    const cfg = {
      facil: { proibidas: { UR: 1, UL: 1, U: 1 }, faixa: CFG.faixaFacil, ruido: 4, copias: 1, unidades: 13, armadilhas: 4, campos: 1, caras: 5 },
      normal: { proibidas: { UL: 1, U: 1 }, faixa: CFG.faixaNormal, ruido: 2.5, copias: 2, unidades: 14, armadilhas: 6, campos: 2, caras: 7 },
      expert: { proibidas: {}, faixa: [0, 1], ruido: 0.4, copias: 3, unidades: 15, armadilhas: 7, campos: 2, caras: 8 },
    }[dif] || {};
    let pool = jogaveis().filter((id) => !cfg.proibidas[info(id).raridade]);
    // corta a faixa de força: o Fácil só enxerga as cartas mais fracas de cada tipo
    const porTipo = {};
    pool.forEach((id) => { const t = g(id).tipo === 'unidade' ? 'u' : 'o'; (porTipo[t] = porTipo[t] || []).push(id); });
    pool = [].concat(...Object.values(porTipo).map((ids) => {
      const ord = ids.slice().sort((a, b) => valorCarta(a) - valorCarta(b));
      return ord.slice(Math.floor(cfg.faixa[0] * ord.length), Math.ceil(cfg.faixa[1] * ord.length));
    }));
    let cla = null;
    if (modoId === 'arena') {
      const porCla = {};
      pool.forEach((id) => { const c = info(id).cla; if (c) (porCla[c] = porCla[c] || []).push(valorCarta(id, perfil)); });
      const nota = Object.entries(porCla).filter(([, v]) => v.length >= 10).map(([c, v]) => [c, v.sort((a, b) => b - a).slice(0, 20).reduce((a, b) => a + b, 0) + (dif === 'facil' ? Math.random() * 40 : 0)]);
      cla = nota.sort((a, b) => b[1] - a[1])[0][0];
      pool = pool.filter((id) => !info(id).cla || info(id).cla === cla);
    }
    const nota = Object.fromEntries(pool.map((id) => [id, valorCarta(id, perfil) + Math.random() * cfg.ruido]));
    const ordenar = (arr) => arr.sort((a, b) => nota[b] - nota[a]);
    const tipo = (id) => g(id).tipo;
    const unid = ordenar(pool.filter((id) => tipo(id) === 'unidade'));
    const arm = ordenar(pool.filter((id) => tipo(id) === 'armadilha'));
    const camp = ordenar(pool.filter((id) => tipo(id) === 'campo'));
    const resto = ordenar(pool.filter((id) => !['unidade', 'armadilha', 'campo'].includes(tipo(id))));
    const alvo = M.deck_min;
    const deck = []; let caras = 0, ul = 0;
    const pode = (id, copias) => deck.filter((x) => x === id).length < Math.min(copias, maxCopias(id)) && (g(id).custo < 3 || caras < cfg.caras) && (!UNICAS[info(id).raridade] || ul < 3);
    const pegar = (lista, quantos, copias) => {
      let falta = quantos;
      for (let rodada = 1; rodada <= copias && falta > 0; rodada++) {
        for (const id of lista) {
          if (falta <= 0 || deck.length >= alvo) break;
          if (deck.filter((x) => x === id).length >= rodada || !pode(id, copias)) continue;
          deck.push(id); falta--;
          if (g(id).custo >= 3) caras++;
          if (UNICAS[info(id).raridade]) ul++;
        }
      }
    };
    pegar(unid, cfg.unidades, cfg.copias);
    pegar(arm, cfg.armadilhas, cfg.copias);
    pegar(camp, cfg.campos, 1);
    pegar(resto, alvo - deck.length, cfg.copias);
    for (let c = cfg.copias + 1; deck.length < alvo && c <= 3; c++) pegar(unid.concat(resto, arm), alvo - deck.length, c);
    if (deck.length < alvo) { cfg.caras = 99; pegar(unid.concat(resto, arm, camp), alvo - deck.length, 3); }
    return { deck, cla: cla || claPrincipal(deck), perfil };
  }

  window.DueloMotor = {
    CFG, G, INFO, criarPartida, acoesLegais, aplicar, executar, decidir, decidirReacao, avaliar, clonar,
    P, R, podeAtacar, podeDireto, sagrado, comLanca, podeJogar, custo, imuneA, alvosValidos, precisaAlvo, unidades, acharUnidade, nomeCarta, valorCarta,
    validarDeck, deckPronto, deckRecomendado, montarDeckIA, perfilDeck, claPrincipal, maxCopias, jogaveis, gatilhoDe, MAX_MAO, SLOTS,
  };
})();
