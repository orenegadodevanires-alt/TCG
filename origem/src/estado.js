(function (V) {
  'use strict';
  // Estado do mundo e barramento de eventos (fundação dos sistemas do mundo vivo).
  //
  // Um lugar só para o que o mundo lembra entre salas e sessões: o que já aconteceu (uma vez só),
  // obras e seus estágios, memória dos NPCs, rumores ouvidos, pistas do diário, estoques, armazém,
  // arsenal, atributos, missões secundárias, recordes e o relógio de reaparecimento dos monstros.
  // Tudo vive dentro de S (o mesmo objeto que vai para o salvamento): não há um segundo save, um
  // segundo relógio nem um segundo registro de missões.
  //
  // Relógio: o de V.mundo (S.min, S.dia; 1 hora do jogo = 90 s). Aqui só se acrescenta o tempo
  // absoluto em minutos do jogo (agora), que nunca volta atrás, para obras, respawn e eventos.
  //
  // Barramento: sistemas se inscrevem por nome (on) e o jogo emite (emite). Eventos que só podem
  // acontecer uma vez na partida usam uma(id): a marca vai para o salvamento, então recarregar,
  // trocar de sala ou emitir de novo nunca repete o efeito.
  const E = (V.estado = {});
  E.VERSAO = 2;

  E.vazio = () => ({
    feitos: {},          // id -> minuto em que aconteceu (eventos de uma vez só)
    obras: {},           // id -> { estagio, desde } (construções progressivas)
    memoria: {},         // npc -> { fatos: {fato: minuto}, confianca: n }
    rumores: {},         // id -> minuto em que Zero ouviu
    pistas: [],          // { id, texto, quando } (diário)
    estoque: {},         // loja -> { item: quantidade }  (+ _repoe: minuto da próxima reposição)
    eventos: {},         // id -> { ate: minuto, n: vezes } (acontecimentos do mundo)
    respawn: {},         // id do monstro -> minuto em que pode voltar
    clima: null,         // { tipo, ate } condição do tempo atual
  });

  // garante os campos (partida nova, salvamento antigo, campo que faltou)
  E.init = function (S) {
    if (!S) return S;
    if (!S.mundo) S.mundo = E.vazio();
    const z = E.vazio(); for (const k in z) if (S.mundo[k] == null) S.mundo[k] = z[k];
    if (!S.armazem) S.armazem = [];                       // [{ id, n }]
    if (!S.arsenal) S.arsenal = { armas: [], carregadas: [] };
    if (!S.attr) { S.attr = { forca: 0, agilidade: 0, vitalidade: 0, inteligencia: 0, destreza: 0, sorte: 0 }; if (!S.level || S.level <= 1) S.attrV = 2; }
    if (S.attrV !== 2 && V.economia && V.economia.migraAtributos) V.economia.migraAtributos(S);   // regras de atributo novas (Ragnarok)
    if (S.pontos == null) S.pontos = 0;
    if (!S.missoes) S.missoes = {};                       // id -> { estado: 'ativa'|'feita', prog: {...}, desde }
    if (!S.recordes) S.recordes = { maiorDano: 0 };
    if (S.bolsaExtra == null) S.bolsaExtra = 0;           // espaços comprados além dos seis (até doze)
    if (S.especial == null) S.especial = 0;               // barra especial (Frenesi/Mimetismo), 0..100
    if (S.mimetismo === undefined) S.mimetismo = null;    // técnica copiada (uma só)
    if (!S.equipado) S.equipado = {};                     // peças vestidas por espaço (src/equipamento.js)
    if (S.equip2 === undefined) S.equip2 = null;          // segunda arma
    return S;
  };

  // Migração de salvamentos: v1 (até a versão 0.73) não tinha estado do mundo nem pilhas.
  // Nada do que existia é apagado; só se acrescenta.
  E.migra = function (S) {
    if (!S) return S;
    const v = S.v || 1;
    // campos-base que faltem (salvamento muito antigo ou editado à mão): sem eles a sala nem carrega
    // (S.visited ausente quebrava G.loadRoom); nada que já exista é tocado
    if (V.game && V.game.newState) { const b = V.game.newState(); for (const k in b) if (S[k] == null) S[k] = b[k]; }
    if (!Array.isArray(S.inv)) S.inv = [];
    // uids únicos e contador adiante deles: uid repetido fazia equipar/largar/vender pegar o item errado
    const vistos = new Set(); let mx = 0;
    for (const it of S.inv) if (typeof it.uid === 'number') mx = Math.max(mx, it.uid);
    for (const it of S.inv) { if (typeof it.uid !== 'number' || vistos.has(it.uid)) { const velho = it.uid; it.uid = ++mx; if (velho != null && S.equip2 === velho && S.equip !== velho) S.equip2 = it.uid; } vistos.add(it.uid); }
    if (!(S.uid > mx)) S.uid = mx + 1;
    const armaDe = (u) => { const it = S.inv.find((i) => i.uid === u); return it && V.isWeapon && V.isWeapon(it.id); };   // equip só aponta para arma
    if (S.equip != null && !armaDe(S.equip)) S.equip = null;
    if (S.equip2 != null && (S.equip2 === S.equip || !armaDe(S.equip2))) S.equip2 = null;
    E.init(S);
    if (v < 2) {
      for (const it of S.inv || []) if (it.n == null) it.n = 1;   // pilhas: cada item antigo vale 1
      // quem já pagou pelo reparo da katana: o ferreiro lembra
      if (S.flags && S.flags.reparou_katana) E.lembra(S, 'ferreiro', 'reparo_katana');
    }
    S.v = E.VERSAO;
    return S;
  };

  // tempo absoluto do jogo, em minutos (dia 1, 00:00 = 0)
  E.agora = (S) => ((S && S.dia ? S.dia : 1) - 1) * 1440 + ((S && S.min) || 0);

  // ---------- eventos de uma vez só ----------
  E.feito = (S, id) => !!(S && S.mundo && S.mundo.feitos[id] != null);
  E.marca = (S, id) => { E.init(S); if (S.mundo.feitos[id] == null) { S.mundo.feitos[id] = E.agora(S); return true; } return false; };
  // executa fn uma única vez na partida (persistente). Devolve true se executou agora.
  E.uma = function (G, id, fn) { if (!E.marca(G.S, id)) return false; if (fn) fn(G); return true; };

  // ---------- barramento ----------
  const ouvintes = {};
  E.on = function (nome, fn) { (ouvintes[nome] = ouvintes[nome] || []).push(fn); return fn; };
  E.off = function (nome, fn) { const L = ouvintes[nome]; if (L) { const i = L.indexOf(fn); if (i >= 0) L.splice(i, 1); } };
  // Sem reentrância infinita: um evento emitido de dentro do próprio tratamento não volta para ele.
  let profundidade = 0;
  E.emite = function (G, nome, dados) {
    const L = ouvintes[nome]; if (!L || !L.length || profundidade > 6) return;
    profundidade++;
    try { for (const fn of L.slice()) { try { fn(G, dados || {}); } catch (err) { V.note('evento ' + nome + ': ' + err.message); } } }
    finally { profundidade--; }
  };
  E.ouvintes = (nome) => (ouvintes[nome] || []).length;

  // ---------- memória dos NPCs (fatos que cada um presenciou ou soube) ----------
  E.lembra = function (S, npc, fato) {
    E.init(S); const m = S.mundo.memoria[npc] || (S.mundo.memoria[npc] = { fatos: {}, confianca: 0 });
    if (m.fatos[fato] == null) { m.fatos[fato] = E.agora(S); return true; } return false;
  };
  E.sabe = (S, npc, fato) => !!(S && S.mundo && S.mundo.memoria[npc] && S.mundo.memoria[npc].fatos[fato] != null);
  E.confianca = function (S, npc, delta) {
    E.init(S); const m = S.mundo.memoria[npc] || (S.mundo.memoria[npc] = { fatos: {}, confianca: 0 });
    if (delta) m.confianca = V.clamp(m.confianca + delta, -10, 10);
    return m.confianca;
  };

  // ---------- diário de pistas ----------
  E.pista = function (G, id, texto) {
    const S = G.S; E.init(S);
    if (S.mundo.pistas.some((p) => p.id === id)) return false;
    S.mundo.pistas.push({ id, texto, quando: E.agora(S) });
    if (G.toast) G.toast('Anotado no diário.');
    E.emite(G, 'pista', { id });
    return true;
  };
  E.temPista = (S, id) => !!(S && S.mundo && S.mundo.pistas.some((p) => p.id === id));
})((window.V = window.V || {}));
