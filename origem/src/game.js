(function (V) {
  'use strict';
  // Estado do jogo, salas, combate, XP, inventário, salvamento e laço principal.
  const T = V.TILE, W = V.W, H = V.H;
  const G = (V.game = {
    scene: 'boot', S: null, room: null, ents: [], player: null, cam: { x: 0, y: 0 }, time: 0,
    dialog: null, menu: null, toasts: [], cardT: 0, card_: null, shakeT: 0, shakeA: 0,
    fade: { a: 0, dir: 0, cb: null }, parts: [], bg: [], speedMul: 1, stormT: 0, deathShown: false,
    prompt: null, lastSlot: null, started: false,
  });

  // ---------- pisada dos corpos ----------
  if (V.PISA == null) V.PISA = 8;     // px que gente e monstros descem no desenho (o pé no meio da faixa de chão)
  const GENTE_PISA = { npc: 1, conversa: 1, companion: 1, iniciado: 1, pessoa: 1, vigia: 1 };
  // as funções de corpo de V.art avisam que desenharam (uma entidade que as usa é um corpo que pisa)
  function instalaCorpo() {
    const A = V.art; if (!A || A._pisa) return; A._pisa = true;
    for (const k of ['drawSheetSprite', 'drawLoboSprite', 'drawActor', 'drawStatic', 'drawZero', 'drawZero2', 'drawZero3', 'drawPuppet', 'drawWolf']) {
      const o = A[k]; if (typeof o !== 'function') continue;
      A[k] = function () { V._corpo = true; return o.apply(this, arguments); };
    }
  }

  // ---------- estado ----------
  G.newState = function () {
    const B = V.BALANCE.player;
    return {
      v: V.estado ? V.estado.VERSAO : 1, hp: B.baseHp, maxHp: B.baseHp, energia: 100, tocha: 0, hunger: 100, thirst: 100, level: 1, xp: 0, gold: 0,
      inv: [], uid: 1, equip: null, hasBag: false, docs: [], flags: {}, picked: {}, killed: {},
      poison: 0, stakes: {}, doorsOpen: {}, mats: {}, visited: {}, step: 1, room: 'campo', at: null, playtime: 0,
    };
  };
  G.slots = () => (G.S && G.S.hasBag ? V.BALANCE.player.slotsBag : V.BALANCE.player.slotsNoBag);

  G.newGame = function () {
    G.S = G.newState(); if (V.estado) V.estado.init(G.S); G.player = new V.Player(); G.menu = null; G.dialog = null; G.deathShown = false;
    if (V.sangue) V.sangue.limpa();      // outra partida: as manchas da anterior não ficam nas salas
    G.scene = 'play'; G.loadRoom('campo', 'start');
    V.EVENTS.inicio(G);
  };

  // ---------- salas ----------
  G.loadRoom = function (id, spawn, at) {
    const room = V.ROOMS[id];
    G.room = room; G.S.room = id;
    G.restAt = null;   // o ponto da fogueira/cama vale só para a sala dela: trocar de sala o esquece (senão um save automático gravava a sala nova com a posição da fogueira antiga)
    G.ents = []; G.parts = []; G.stormT = 0; G.trail = [];
    // estado de luta e de Frenesi não atravessa uma troca de sala nem um recarregamento
    G.arenaFight = false; G.arenaFoe = null; G.arenaFrenzyUsed = false; G.frenzy = 0; G.exaust = 0;
    V.director.reset(); V.medo.reset(); V.scare.cancelar(G);
    V.fx.hitStop = 0; G.prompt = null; G.interBuf = 0;
    if (G.card_ && G.card_.sala && G.card_.sala !== id) { G.cardT = 0; G.card_ = null; }   // o nome da sala anterior não fica por cima da nova
    const P = G.player;
    V.mundo.init(G.S); V.mundo.visita(G, id); if (V.estado) V.estado.init(G.S); if (V.economia) V.economia.revive(G);
    for (const d of room.entities) {
      if ((d.type === 'item' || d.type === 'material') && G.S.picked[d.id]) continue;
      if (d.type !== 'enemy' && !V.mundo.presente(d, room, G)) continue;      // quem não está ali agora (história ou rotina)
      if (d.type === 'enemy' && G.S.killed[d.id]) continue;
      if (d.type === 'enemy' && d.se && V.cond && !V.cond(G, d.se)) continue;   // criatura de missão (Dossiê): só com a missão ativa
      if (d.type === 'enemy') {
        const e = new V.Enemy(d, G), g = room.grid, T0 = V.TILE;
        // nascer dentro de um bloco (pilar, morro): o corpo INTEIRO tem de caber. Procura, de meio em meio bloco,
        // a faixa livre mais perto com chão embaixo (antes só o centro dos pés era testado e um corpo de 60 px
        // ia parar numa fresta de 48 entre dois pilares, preso)
        if (!(e.def.voa || e.def.fly)) {
          const W0 = V.World, sem = room._semColisao || (W0.rampas(room), room._semColisao);
          const ocupa = (x, y, w, h) => { for (let ty = Math.floor(y / T0); ty <= Math.floor((y + h - 1) / T0); ty++) for (let tx = Math.floor(x / T0); tx <= Math.floor((x + w - 1) / T0); tx++) if (W0.tileAt(room, tx, ty) === 1 && !sem.has(tx * 1000 + ty)) return true; return false; };
          if (ocupa(e.x, e.y, e.w, e.h)) {
            let ok = false;
            for (let k = 1; k < 40 && !ok; k++) for (const s of [1, -1]) {
              const nx = e.x + s * k * T0 / 2; if (nx < T0 || nx + e.w > room.w * T0 - T0) continue;
              // mesma altura, ou em cima do que estiver ali (morro): sobe até o corpo caber
              for (let up = 0; up <= 4 && !ok; up++) {
                const ny = e.y - up * T0;
                if (!ocupa(nx, ny, e.w, e.h) && W0.groundAt(room, nx + e.w / 2, ny + e.h + 2) && W0.groundAt(room, nx + 6, ny + e.h + 2) && W0.groundAt(room, nx + e.w - 6, ny + e.h + 2)) { e.x = nx; e.y = ny; ok = true; }
              }
              if (ok) break;
            }
          }
        }
        G.ents.push(e); continue;
      }
      const e = V.makeEntity(d, G); if (e) { V.mundo.posiciona(e, G); G.ents.push(e); }
    }
    for (const e of G.ents) e._sala = true;      // veio dos dados da sala (o resto foi trazido por eventos)
    G.aoEntrar(id);
    if (V.estado) V.estado.emite(G, 'entrou', { id, room });
    if (V.audio.regiao && V.audio.regiaoDaSala) V.audio.regiao(V.audio.regiaoDaSala(room, G));   // música e ambiente por região (assets/audio)
    if (at) { P.place(0, 0, at.face); P.x = at.x; P.y = at.y; P.vx = P.vy = 0; }
    else { const s = room.spawns[spawn] || room.spawns.start; P.place(s.tx, s.ty, s.face); }
    G.bg = V.art.background(room.theme, room.w, room.h, room);
    if (room.arena) G.bg.push(V.art.arenaStands(room.w));
    V.fx.setupRoom(G, room); if (room.torchMode) G.addTorches(room); else G.addLuzes(room); G.addProps(room); G.addVestigios(room); if (V.cenario) V.cenario.preparar(G);
    G.snapCam();
    if (!G.S.visited[id]) { G.S.visited[id] = true; if (id !== 'campo') G.giveXp(V.BALANCE.xp.discoverRoom, null); }
    if (room.darkFlag) room.dark = (G.S.flags[room.darkFlag] && !G.S.flags[room.darkOffFlag]) ? room.darkOn : room.darkOff;   // apagão: depende do progresso
    if (room.stormRoom && !G.S.flags[room.stormFlag || 'tempestade_ok']) { G.stormActive = true; } else G.stormActive = false;
    V.audio.setWind(room.stormRoom && G.stormActive ? 1 : room.wind || 0.1); V.audio.setDrone(!!room.torchMode);
    if (id === 'abrigo' && G.S.flags.tempestade_start) { G.S.flags.tempestade_ok = true; G.toast(V.TEXT.tempestade_fim); }
    G.speedMul = 1;
  };

  // tochas de parede nos pontos de passagem e a intervalos, com trechos deixados no escuro de propósito
  // Salas internas com luz ambiente (sem modo tocha): fontes de luz de verdade. Pedra: tochas de parede.
  // Laboratório e subsolo: lâmpadas de gaiola penduradas, de luz fria que falha. A sala fica escura
  // entre uma luz e outra, e a parede ganha volume.
  G.addLuzes = function (room) {
    if (room.theme !== 'interior' || room.torchMode) return;
    const ts = V.World.tilesetOf(room) || (V.cenario && V.cenario.querido ? V.cenario.querido(room) : '') || '';   // o conjunto pode estar chegando (sob demanda)
    const frio = /^(lab|subsolo)$/.test(ts);
    let h = 11; for (const ch of room.id) h = (h * 37 + ch.charCodeAt(0)) >>> 0;
    const rng = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    let lid = 0; for (let ty = 0; ty < room.h; ty++) { if (room.grid[ty].filter((t) => t === 1).length >= room.w * 0.9) lid = ty + 1; else break; }
    const perto = (tx) => G.ents.some((e) => (e.kind === 'tocha' || e.kind === 'fogueira' || e.kind === 'lampada') && Math.abs(e.x / T - tx) < 8);
    for (let tx = 5 + Math.floor(rng() * 5); tx < room.w - 4; tx += (frio ? 8 : 11) + Math.floor(rng() * 6)) {
      if (perto(tx)) continue;
      const d = frio ? { type: 'lampada', id: 'lp_' + room.id + '_' + tx, tx, ty: lid + 2.6, top: lid } : { type: 'tocha', id: 'tc_' + room.id + '_' + tx, tx, ty: 7 };
      const e = V.makeEntity(d, G); if (e) G.ents.push(e);
    }
  };

  G.addTorches = function (room) {
    let h = 7; for (const ch of room.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rng = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const hasLight = (tx) => G.ents.some((e) => (e.kind === 'tocha' || e.kind === 'fogueira' || e.kind === 'cooking') && Math.abs(e.x / T - tx) < 7);
    const put = (tx) => { tx = Math.max(2, Math.min(room.w - 3, Math.round(tx))); if (hasLight(tx)) return; const e = V.makeEntity({ type: 'tocha', id: 'tc_' + room.id + '_' + tx, tx, ty: 7 }, G); if (e) G.ents.push(e); };
    for (const k in room.spawns) put(room.spawns[k].tx + (room.spawns[k].face || 1) * 3);
    for (const d of room.entities) if (d.type === 'exit') put(d.tx + (d.tx < room.w / 2 ? 3 : -3));
    for (let tx = 14; tx < room.w - 6; tx += 17 + Math.floor(rng() * 8)) if (rng() < 0.72) put(tx);
    const s0 = room.spawns.start || room.spawns[Object.keys(room.spawns)[0]];
    if (s0 && (G.S.tocha || 0) < 60) { const id = 'tcp_' + room.id; if (!G.S.picked[id]) G.ents.push(V.makeEntity({ type: 'tocha_item', id, tx: s0.tx + (s0.face || 1) * 2, ty: 10 }, G)); }
  };

  // objetos do autor espalhados pelas salas (semente fixa por sala): vasos e caixotes quebráveis com
  // comida ou água; restos de quem não sobreviveu ao deserto, alguns com algo para revistar
  G.addProps = function (room) {
    if (room.noProps || room.arena) return;
    let h = 11; for (const ch of room.id) h = (h * 37 + ch.charCodeAt(0)) >>> 0;
    const rng = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const solid = (tx, ty) => { const v = V.World.tileAt(room, tx, ty); return v === 1; };
    const ground0 = (tx) => { for (let ty = 3; ty < room.h; ty++) if (solid(tx, ty)) return solid(tx, ty - 1) || solid(tx, ty - 2) ? -1 : ty; return -1; };
    // 19/11: só em chão plano (a coluna e as vizinhas na mesma altura, fora de escadaria/monte): antes um soldado
    // caído ia parar no meio de um monte de areia e ficava pendurado no ar
    const ground = (tx) => { const t = ground0(tx); if (t < 0 || ground0(tx - 1) !== t || ground0(tx + 1) !== t) return -1;
      for (const dx of [-0.5, 0.5, 1.5]) if (V.World.rampaY(room, (tx + dx) * T) != null) return -1; return t; };
    const usados = [];     // 18/11: o sorteio repetia a mesma coluna e empilhava dois vasos com o mesmo id
    const busyD = (tx) => room.entities.some((d) => d.tx != null && Math.abs(d.tx + (d.w || 1) / 2 - tx) < 4) || Object.values(room.spawns).some((sp) => Math.abs(sp.tx - tx) < 5);
    const busy = (tx) => usados.some((u) => Math.abs(u - tx) < 3) || room.entities.some((d) => d.tx != null && Math.abs(d.tx + (d.w || 1) / 2 - tx) < 4) || Object.values(room.spawns).some((sp) => Math.abs(sp.tx - tx) < 5);
    const put = (d) => { const e = V.makeEntity(d, G); if (e) { G.ents.push(e); usados.push(d.tx); } };
    const LOOT = ['pao', 'nozes', 'frutas_secas', 'peixe_defumado', 'raiz_assada', 'agua', 'agua', 'ouro', 'ouro', 'ouro'];
    const n = room.theme === 'interior' ? 3 : room.tileset === 'sand' ? 1 : 2;
    let placed = 0;
    for (let k = 0; k < 30 && placed < n; k++) {
      const tx = 6 + Math.floor(rng() * (room.w - 12)), ty = ground(tx); if (ty < 0 || busy(tx)) continue;
      const prop = room.tileset === 'sand' || rng() < 0.5 ? 'vaso' : 'caixote';
      put({ type: 'quebravel', id: 'qb_' + room.id + '_' + tx, prop, tx, ty, loot: LOOT[Math.floor(rng() * LOOT.length)], face: rng() < 0.5 ? -1 : 1 }); placed++;
      if (rng() < 0.45 && !busyD(tx + 1) && ground(tx + 1) === ty) put({ type: 'quebravel', id: 'qb_' + room.id + '_' + tx + 'b', prop, tx: tx + 1, ty, loot: null, h: 38 });
    }
    if (room.tileset === 'sand' && rng() < 0.55) {   // restos no caminho
      for (let k = 0; k < 20; k++) {
        const tx = 8 + Math.floor(rng() * (room.w - 16)), ty = ground(tx); if (ty < 0 || busy(tx)) continue;
        const emp = rng() < 0.35;
        put({ type: 'deco', id: 'dc_' + room.id + '_' + tx, prop: emp ? 'empalado' : 'cadaver', tx, ty, h: emp ? 118 : 100, oy: emp ? 4 : 3, face: rng() < 0.5 ? -1 : 1, loot: !emp && rng() < 0.6 ? LOOT[Math.floor(rng() * 6)] : null });
        break;
      }
    }
  };

  // Quem volta a um lugar encontra sinais de que a vida (e a morte) seguiu sem ele: um corpo novo,
  // pegadas frescas, uma fogueira que alguém apagou. Muda a cada visita e com a hora.
  G.addVestigios = function (room) {
    const S = G.S, vis = (S.visitas && S.visitas[room.id]) || 0;
    if (vis < 2 || room.arena || /^(col_|val_e|est_c)/.test(room.id)) return;
    if (V.autoPassagem && !V.vestigiosNoTeste) return;      // nos testes de roteiro, como o diretor: aleatório tem teste próprio
    const sorte = V.mundo.sorte(G, 'vest_' + room.id); if (sorte > 0.75) return;
    let h = Math.floor(sorte * 1e6) + vis * 77; const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const ground0 = (tx) => { if (tx < 1 || tx >= room.w - 1) return -1; for (let ty = 2; ty < room.h; ty++) if (room.grid[ty][tx] === 1 && !room.grid[ty - 1][tx]) return ty; return -1; };
    const ground = (tx) => { const t = ground0(tx); if (t < 0 || ground0(tx - 1) !== t || ground0(tx + 1) !== t) return -1;
      for (const dx of [-0.5, 0.5, 1.5]) if (V.World.rampaY(room, (tx + dx) * T) != null) return -1; return t; };
    const livre = (tx) => !room.entities.some((d) => d.tx != null && Math.abs(d.tx - tx) < 4) && !Object.values(room.spawns).some((sp) => Math.abs(sp.tx - tx) < 5);
    for (let k = 0; k < 20; k++) {
      const tx = 6 + Math.floor(rnd() * (room.w - 12)), ty = ground(tx); if (ty < 0 || !livre(tx)) continue;
      const tipo = rnd();
      const id = 'vest_' + room.id + '_' + vis;
      if (tipo < 0.4 && !S.picked[id]) {         // alguém que não teve a mesma sorte de Zero
        const e = V.makeEntity({ type: 'deco', id, prop: 'cadaver', tx, ty, h: 100, oy: 3, face: rnd() < 0.5 ? -1 : 1, loot: rnd() < 0.7 ? ['pao', 'agua', 'nozes', 'raiz_assada'][Math.floor(rnd() * 4)] : null }, G);
        if (e) G.ents.push(e);
      } else if (tipo < 0.75) {                  // pegadas frescas cruzando o caminho
        const e = V.makeEntity({ type: 'tracks', tx, ty, w: 4 + Math.floor(rnd() * 5) }, G); if (e) G.ents.push(e);
      } else if (room.theme !== 'interior') {     // fogueira de alguém, já fria
        const e = V.makeEntity({ type: 'deco', id: id + '_f', prop: 'fogueira_apagada', tx, ty, h: 30 }, G); if (e && V.art.hasProp && V.art.hasProp('fogueira_apagada')) G.ents.push(e);
        else { const t2 = V.makeEntity({ type: 'tracks', tx, ty, w: 3 }, G); if (t2) G.ents.push(t2); }
      }
      break;
    }
  };

  G.changeRoom = function (to, spawn) {
    if (G.fade.dir) return;
    G.fade = { a: 0, dir: 1, cb: () => { G.saindo(); G.loadRoom(to, spawn); } };
  };
  // Continuidade ao sair de uma sala:
  //  - inimigo trazido por um encontro (zona) e ainda vivo: o encontro recomeça quando Zero voltar
  //    (sem isso, a emboscada, as provas e o "Apague Isso" ficavam sem inimigos e sem fim);
  //  - item de história que só apareceu na cena (katares, ordem do General) e não foi pego: fica no chão.
  G.saindo = function () {
    const S = G.S, room = G.room; if (!room || !G.ents) return;
    S.pendente = S.pendente || {};
    for (const e of G.ents) if (e.type === 'enemy' && e._zona && !e.dead && !e.removed) delete S.flags[e._zona];
    const soltos = G.ents.filter((e) => e.kind === 'item' && !e._sala && !e.gone && e.def && (e.def.story || e.def.doc) && !S.picked[e.def.id]);
    if (soltos.length) S.pendente[room.id] = soltos.map((e) => e.def); else delete S.pendente[room.id];
  };
  G.aoEntrar = function (id) {
    const S = G.S, f = S.flags;
    for (const d of (S.pendente && S.pendente[id]) || []) if (!S.picked[d.id] && !G.ents.some((e) => e.id === d.id)) { const e = V.makeEntity(d, G); if (e) G.ents.push(e); }
    if (S.pendente) delete S.pendente[id];
    if (V.EVENTS.ao_entrar) V.EVENTS.ao_entrar(G, id);
  };

  G.solids = function () {
    const out = [];
    for (const e of G.ents) if (e.kind === 'door') { const s = e.solid(); if (s) out.push(s); const p = e.parede(G); if (p) out.push(p); }
    return out;
  };
  G.frozen = () => !!(G.dialog || G.menu || G.fade.dir === 1 || G.scene !== 'play' || V.scare.freeze);
  G.inShelter = function () {
    const r = G.player.rect();
    return G.ents.some((e) => e.kind === 'shelter' && V.overlap(r, e.rect()));
  };

  // ---------- mensagens ----------
  G.toast = function (text) { G.toasts.push({ text, t: 3 }); if (G.toasts.length > 4) G.toasts.shift(); };
  // Diálogo. Linhas sem texto são descartadas: uma fala inválida nunca pode travar o jogo.
  G.say = function (lines, cb) {
    const ok = (lines || []).filter((l) => l && typeof l.text === 'string' && l.text.length);
    if (!ok.length) { if (cb) cb(); return; }
    G.dialog = { lines: ok, i: 0, c: 0, cb: cb || null }; V.audio.play('ui');
  };
  G.card = function (title, sub, sala) { G.card_ = { title, sub, sala: sala || null }; G.cardT = 4; };
  G.shake = function (a) { G.shakeT = 0.35; G.shakeA = a * 10; };
  G.advance = function (n) { if (n > G.S.step) G.S.step = n; };
  // Avanço vindo do mundo (examinar, pegar, descansar, bater numa porta): nunca pula para o futuro.
  // O mesmo objeto pode estar num lugar visitado muito antes da hora (o portão do Campo só importa no
  // Cenário 05): examiná-lo cedo não pode mudar o objetivo. Vale o próximo passo ou o mesmo cenário.
  const cenDe = (k) => { const s = V.ROTEIRO && V.ROTEIRO.steps[k - 1]; return s ? s.scenario : 0; };
  G.avancaMundo = function (n) { if (n <= G.S.step + 1 || cenDe(n) === cenDe(G.S.step)) G.advance(n); };
  G.wakeEnemies = function (id) {
    for (const e of G.ents) if (e.type === 'enemy' && e.id === id && e.state === 'dormant') { e.state = 'notice'; e.st = 0; V.audio.play('growl', { ent: e }); }
  };

  // ---------- XP, níveis, dano ----------
  G.giveXp = function (n, why) {
    const S = G.S; if (n <= 0) return;
    S.xp += n; G.toast('+' + n + ' XP' + (why ? ' · ' + why : ''));
    const B = V.BALANCE;
    while (S.level < B.xp.maxLevel && S.xp >= V.xpToNext(S.level)) {
      S.xp -= V.xpToNext(S.level); S.level++;
      S.maxHp += B.perLevel.maxHp; S.hp = Math.min(S.maxHp, S.hp + 20);
      G.toast('NÍVEL ' + S.level + ' · vida máxima ' + S.maxHp); V.audio.play('save'); G.levelFlash = 1.5;
    }
    if (S.level >= B.xp.maxLevel) S.xp = 0;
  };
  G.dmgMul = () => (1 + V.BALANCE.perLevel.dmgMul * (G.S.level - 1)) * (G.frenzy > 0 ? V.BALANCE.frenzy.dmgMul : 1);
  G.frenzy = 0; G.exaust = 0;
  G.startFrenzy = function (sec) {
    if (G.room && G.room.selo) { G.toast('O Selo da Ordem apaga o Frenesi antes de ele acender.'); return; } G.frenzy = sec; G.frenzyMax = sec; V.audio.play('growl'); G.shake(0.6); G.toast('FRENESI'); };
  G.scaleDamage = function (base) {
    const B = V.BALANCE.perLevel, g = Math.min(B.guardCap, B.guard * (G.S.level - 1));
    return Math.max(1, Math.round(base * (1 - g)));
  };

  G.addGold = function (n) { if (n > 0) { G.S.gold = (G.S.gold || 0) + n; G.toast('+' + n + ' ouro'); } };
  G.wearWeapon = function (n) {
    const w = G.weapon(); if (!w || w.dur == null) return;
    w.dur -= w.id === 'katana_rubi' ? n * 0.5 : n;          // a lâmina rubra aguenta o dobro
    if (w.dur <= 0) G.quebraArma(w);
  };
  // arma chegou a 0: a Katana Rubi vira a lâmina partida (um ferreiro refaz); a Adaga de Garra é do clã
  // e não parte (fica gasta em 1); as outras quebram e somem
  G.quebraArma = function (w) {
    if (w.id === 'adaga_garra') { w.dur = 1; if (!w.gasta) { w.gasta = true; G.toast('A Adaga de Garra está gasta, mas não parte.'); } return; }
    G.toast(V.itemDef(w.id).name + ' quebrou.');
    if (w.id === 'katana_rubi') { G.removeItem(w.uid); G.giveItem('katana_rubi_quebrada', true, true); }
    else G.removeItem(w.uid);
  };
  G.onKill = function (e) {
    const S = G.S, d = e.def;
    if (d.xp >= 30 && !e.noGold) G.addGold(Math.max(1, Math.round(d.xp / 6)));
    // só criaturas que moram na sala entram no registro: as de emboscada têm id único e
    // encheriam o salvamento para sempre sem nenhum efeito no jogo
    if (e.id && !e.emboscada) S.killed[e.id] = true;
    const xp = Math.max(1, Math.round(d.xp * V.xpMul(S.level, e.level)));
    G.giveXp(xp, d.name);
    if (e.defeatStep) G.advance(e.defeatStep);
    if (e.onKillEvent && V.EVENTS[e.onKillEvent]) V.EVENTS[e.onKillEvent](G, e);
    if (V.estado) V.estado.emite(G, 'matou', { e, kind: e.kind, id: e.id });
    for (const dr of e.dropsOv || d.drops || []) {
      if (Math.random() < dr.chance * (V.economia ? V.economia.sorteDrop(S) : 1)) {
        const it = V.makeEntity({ type: 'item', id: 'drop_' + Math.random().toString(36).slice(2, 7), item: dr.item, tx: Math.floor(e.cx() / T), ty: Math.floor(e.feetY() / T) }, G);
        it.x = e.cx(); it.y = e.feetY(); it.drop = true; G.ents.push(it);
      }
    }
  };

  // ---------- inventário e equipamento ----------
  G.find = (uid) => G.S.inv.find((i) => i.uid === uid);
  G.weapon = function () { return G.S.equip ? G.find(G.S.equip) : null; };

  // item de história (peça, chave, artefato, lâmina quebrada): nunca fica para trás nem se larga
  const DE_HISTORIA = (id) => { const t = (V.itemDef(id) || {}).type; return t === 'quest' || t === 'key'; };
  G.deHistoria = DE_HISTORIA;
  G.ARMAS_DA_HISTORIA = ['katana_rubi', 'adaga_garra'];   // as armas do clã nunca são largadas para abrir espaço
  G.giveItem = function (id, silent, force) {
    const S = G.S, def = V.itemDef(id);
    if (DE_HISTORIA(id)) force = true;
    if (id === 'bolsa') { S.hasBag = true; return true; }
    if (force && S.inv.length >= G.slots()) {     // item de história nunca fica para trás: Zero larga o que menos importa
      const livre = (i) => i.uid !== S.equip && i.uid !== S.equip2 && !DE_HISTORIA(i.id) && !G.ARMAS_DA_HISTORIA.includes(i.id),   // nunca as armas equipadas
         comida = (i) => livre(i) && (V.itemDef(i.id) || {}).type === 'food';
      const v = S.inv.find((i) => comida(i) && (i.n || 1) === 1) || S.inv.find(comida) || S.inv.find((i) => livre(i) && (i.n || 1) === 1) || S.inv.find(livre);
      if (v) {   // a pilha inteira sai (vai para o armazém quando houver); largar só uma unidade não abriria espaço
        const n = v.n || 1, nome = V.itemDef(v.id).name + (n > 1 ? ' ×' + n : '');
        const EC = V.economia, guardou = EC && EC.temArmazem(G) && EC.guardaNoArmazem && EC.guardaNoArmazem(G, v.id, n);
        G.removeItem(v.uid); G.toast((guardou ? 'Foi para o armazém: ' : 'Largou: ') + nome);
      }
    }
    if (S.inv.length >= G.slots() && force) G.toast('A bolsa pesa: ' + def.name + ' vai junto, acima do limite.');   // item de história (ou presente da história) nunca se perde, nem com a bolsa só de itens de história
    else if (S.inv.length >= G.slots()) {
      if (def.type === 'food') { S.hunger = Math.min(100, S.hunger + def.food); G.toast('Sem espaço: Zero come na hora.'); return true; }
      G.toast(V.TEXT.sem_espaco); if (V.EVENTS.bolsa_cheia) V.EVENTS.bolsa_cheia(G); return false;
    }
    S.inv.push({ uid: S.uid++, id, dur: def.dur || null });
    if (!silent) V.audio.play('pickup');
    return true;
  };

  G.pickup = function (id, ent) {
    const S = G.S, def = V.itemDef(id);
    if (ent && ent.doc) {
      if (!S.docs.includes(id)) S.docs.push(id);
      S.flags['leu_' + ent.id] = true; V.audio.play('pickup');
      if (!S.flags['xpdoc_' + id]) { S.flags['xpdoc_' + id] = true; G.giveXp(V.BALANCE.xp.readDoc, 'Documento'); }
      if (V.estado) V.estado.emite(G, 'doc', { id });
      if (ent.step) G.avancaMundo(ent.step + 1);
      V.ui.openDoc(id); return true;
    }
    if (!G.giveItem(id, false, !!(ent && ent.story))) return false;
    if (id === 'bolsa') { G.toast('Bolsa de Couro: agora são seis espaços.'); }
    else G.toast('Pegou: ' + def.name + (V.isWeapon(id) && V.WEAPONS[id].minLevel > S.level ? ' (' + V.TEXT.nivel(V.WEAPONS[id].minLevel) + ')' : ''));
    if (ent && ent.step) G.avancaMundo(ent.step + 1);
    return true;
  };

  G.canEquip = (id) => V.isWeapon(id) && G.S.level >= V.WEAPONS[id].minLevel;
  G.equip = function (uid) {
    const it = G.find(uid); if (!it) return;
    if (G.S.equip === uid) { G.S.equip = null; G.toast('Mãos livres.'); return; }
    if (!V.isWeapon(it.id)) return;
    if (!G.canEquip(it.id)) { G.toast(V.itemDef(it.id).name + ': ' + V.TEXT.nivel(V.WEAPONS[it.id].minLevel)); V.audio.play('ui'); return; }
    G.S.equip = uid; G.toast('Equipado: ' + V.WEAPONS[it.id].name); V.audio.play('ui');
  };
  G.useItem = function (uid) {
    const S = G.S, it = G.find(uid); if (!it) return;
    const def = V.itemDef(it.id);
    if (def.type === 'food') { S.hunger = Math.min(100, S.hunger + def.food); if (def.water || def.thirst) S.thirst = V.clamp(S.thirst + (def.water || 0) + (def.thirst || 0), 0, 100); G.removeItem(uid); G.toast('Fome: +' + def.food); V.audio.play('pickup'); }
    else if (def.type === 'water') { S.thirst = Math.min(100, S.thirst + def.water); G.removeItem(uid); G.toast('Sede: +' + def.water); V.audio.play('pickup'); }
    else if (V.isWeapon(it.id)) G.equip(uid);
  };
  G.removeItem = function (uid) {
    const S = G.S; S.inv = S.inv.filter((i) => i.uid !== uid); if (S.equip === uid) S.equip = null;
  };
  G.dropItem = function (uid) {
    const it = G.find(uid); if (!it) return;
    if (DE_HISTORIA(it.id) || G.ARMAS_DA_HISTORIA.includes(it.id)) { G.toast('Zero não larga isso. Vai precisar dele.'); return; }
    G.removeItem(uid); G.toast('Largou: ' + V.itemDef(it.id).name);
  };

  // Definição de ataque efetiva (arma equipada substitui o soco; o chute é sempre desarmado)
  // Zero aos 10 anos: cada arma tem seu combo (alterna golpes; a 3ª da espada é uma estocada que avança);
  // no Frenesi, a espada gira com rastro de fogo. 'air' = golpe no ar (espada/porrete).
  const COMBOS = { sword: ['s_atk1', 's_atk2', 's_stoca'], dagger: ['k_atk1', 'k_atk2'], improvised: ['c_atk1', 'c_atk2'] };
  const AIR = { sword: 's_air', improvised: 'c_air' };
  G.attackDef = function (kind, P) {
    const base = V.Player.ATTACKS[kind], ten = P && P.uses10 && P.uses10(G), n = P ? (P.comboT > 0 ? (P.combo || 0) + 1 : 0) : 0;
    const w = G.weapon(), armed = w && G.canEquip(w.id), d = armed ? V.WEAPONS[w.id] : null;
    if (kind === 'air') {
      if (!ten || !d || !AIR[d.kind]) return null;
      return { anim: AIR[d.kind], fps: d.fps, from: 3, to: 6, dmg: Math.round(d.dmg * 1.1), reach: d.reach, hh: d.hh + 20, oy: 20, push: d.push, stun: d.stun, weapon: w.uid, air: true };
    }
    if (kind !== 'punch') {
      const k = Object.assign({}, base);
      if (ten && n % 2 === 1) { k.anim = 'kick_alto'; k.oy = 46; k.hh = 44; }
      return k;
    }
    if (!armed) return Object.assign({}, base);
    const out = { anim: 'punch', fps: d.fps, from: 3, to: 5, dmg: d.dmg, reach: d.reach, hh: d.hh, oy: 34, push: d.push, stun: d.stun, weapon: w.uid };
    if (ten && COMBOS[d.kind]) {
      const list = COMBOS[d.kind], i = n % list.length; out.anim = list[i];
      if (d.kind === 'sword' && G.frenzy > 0) { out.anim = i % 2 ? 's_combo' : 's_atk3'; out.reach += 18; out.from = 2; out.to = 6; }
      else if (out.anim === 's_stoca') { out.from = 4; out.to = 6; out.dmg = Math.round(d.dmg * 1.3); out.push = d.push * 1.4; out.reach += 14; out.lunge = 260; }
      else if (i === list.length - 1) { out.dmg = Math.round(d.dmg * 1.15); out.push = d.push * 1.2; }
    }
    return out;
  };

  G.resolveCombat = function () {
    const P = G.player, hb = P.hitbox();
    if (!hb) return;
    for (const e of G.ents) if ((e.kind === 'quebravel' && !e.st || e.kind === 'boneco') && !hb.atk.hit.has(e) && V.overlap(hb, e.rect())) { hb.atk.hit.add(e); e.hit(G, hb); }
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.surgindo > 0 || hb.atk.hit.has(e)) continue;   // emergindo do portal: ainda não é atacável (enemy.js)
      if (!V.overlap(hb, e.rect())) continue;
      hb.atk.hit.add(e);
      let dmg = Math.max(1, Math.round(hb.def.dmg * G.dmgMul()));
      if (V.economia) { const g = V.economia.golpe(G, dmg); dmg = g.d; if (g.certeiro) V.fx.hitStop = Math.max(V.fx.hitStop, 0.05); }   // destreza e recorde de dano
      e.take(G, dmg, P.x + P.w / 2, hb.atk);
      if (V.estado) V.estado.emite(G, 'acertou', { e, dmg, arma: hb.def.weapon, especial: !!hb.def.especial });
      G.shake(0.12);
      if (hb.def.weapon) {
        const w = G.find(hb.def.weapon);
        if (w && w.dur != null && w.uid === (G.weapon() || {}).uid) G.wearWeapon(1);   // desgaste por golpe: mesma regra (Katana Rubi gasta metade e vira a lâmina partida)
        else if (w && w.dur != null) { w.dur -= w.id === 'katana_rubi' ? 0.5 : 1; if (w.dur <= 0) G.quebraArma(w); }
      }
    }
  };

  // ---------- descanso e salvamento ----------
  // fogueira: abre o menu do acampamento (salvar é sempre uma escolha explícita)
  G.rest = function (fire) {
    if (V.ui.MENUS && V.ui.MENUS.fogueira) { V.ui.MENUS.fogueira.abre(G, fire); return; }
    G.descansaFogueira(fire);
  };
  G.descansaFogueira = function (fire) {
    const S = G.S;
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * V.BALANCE.rest.hp));
    V.audio.play('save');
    G.restAt = { x: G.player.x, y: G.player.y, face: G.player.face };
    V.mundo.descansa(G);
    V.ui.openSave('rest');
  };

  // save automático (Loja, compra de casa, Costureira): grava o progresso, mas o lugar continua o do último save que o
  // jogador fez de verdade (fogueira ou cama). Antes ele gravava onde Zero estivesse e o jogo voltava de outro ponto.
  G.salvaSilencioso = function (i) {
    if (!i || !G.saveSlot) return false;
    const antes = G.readSlot(i, G.S.teste), t = G.toast; G.toast = () => {};
    let ok = false;
    try {
      ok = G.saveSlot(i);
      const novo = G.readSlot(i, G.S.teste);
      if (ok && novo && antes && antes.S && antes.room && V.ROOMS[antes.room]) {
        novo.room = antes.room; novo.S.room = antes.room; novo.S.at = antes.S.at || null;
        if (novo.summary && antes.summary) novo.summary.room = antes.summary.room;
        ok = V.storage.set(G.chaveSlot(i, G.S.teste), novo);
      }
    } catch (e) { /* sem armazenamento: fica na memória */ }
    G.toast = t;
    return ok;
  };
  G.saveSlot = function (i) {
    const S = G.S, P = G.player;
    if (G.room && G.room.id === 'val_e' && S.flags.kael_silencio && !S.flags.noite_ok && (S.flags.nome_livro || !(V.MISSOES && V.MISSOES.N90))) { S.flags.noite_ok = true; G.advance(146); }
    if (G.room && G.room.id === 'col_c' && S.flags.semi_ok && !S.flags.prep_ok) { S.flags.prep_ok = true; G.advance(157); }   // Kael Koani: preparação para a final   // Última Noite: salvar antes do Coliseu
    S.at = G.restAt || { x: P.x, y: P.y, face: P.face };
    const data = { v: S.v || 1, S: V.deepCopy(S), room: G.room.id, at: Date.now(), summary: { level: S.level, room: G.room.name, step: S.step, playtime: Math.round(S.playtime) } };
    const ok = V.storage.set(G.chaveSlot(i, S.teste), data);
    if (S.teste) G.lastSlotTeste = i; else { G.lastSlot = i; V.storage.set('meta', { lastSlot: i }); }   // slot de teste não vira o 'último' do jogo real
    G.toast(ok ? 'Salvo no slot ' + i + '.' : 'Salvo apenas na memória (sem armazenamento).');
    V.audio.play('save');
    return ok;
  };
  // partidas das Fogueiras de Teste salvam em slots próprios: nunca sobrescrevem o jogo de verdade
  G.chaveSlot = (i, teste) => (teste ? 'teste_slot' : 'slot') + i;
  G.readSlot = (i, teste) => V.storage.get(G.chaveSlot(i, teste));
  G.loadSlot = function (i, teste) {
    const d = G.readSlot(i, teste); if (!d) return false;
    if (V.sangue) V.sangue.limpa();
    G.S = V.deepCopy(d.S); G.S.mats = G.S.mats || {}; if (V.estado) V.estado.migra(G.S); V.mundo.repara(G.S); G.player = new V.Player(); G.menu = null; G.dialog = null; G.deathShown = false; G.scene = 'play';
    if (teste) G.lastSlotTeste = i; else G.lastSlot = i;
    G.loadRoom(G.S.room, null, G.S.at);
    G.fade = { a: 1, dir: -1, cb: null };
    return true;
  };

  // ---------- atualização ----------
  G.update = function (dt) {
    const I = V.input;
    G.time += dt;
    for (const t of G.toasts) t.t -= dt;
    G.toasts = G.toasts.filter((t) => t.t > 0);
    G.cardT = Math.max(0, G.cardT - dt); G.shakeT = Math.max(0, G.shakeT - dt); G.levelFlash = Math.max(0, (G.levelFlash || 0) - dt);
    // fade
    const F = G.fade;
    if (F.dir === 1) { F.a += dt * 3.5; if (F.a >= 1) { F.a = 1; F.dir = -1; if (F.cb) F.cb(); F.cb = null; } }
    else if (F.dir === -1) { F.a -= dt * 3.5; if (F.a <= 0) { F.a = 0; F.dir = 0; } }

    if (G.scene === 'credits') { G.credT += dt; if (G.credT > 4 && (V.input.pressed('interact') || V.input.pressed('pause'))) { V.input.consume('interact'); V.input.consume('pause'); G.scene = 'title'; V.ui.openTitle(); } return; }
    if (V.abertura && V.abertura.update(G)) return;   // abertura Alien Gang Games
    if (V.cutscene && V.cutscene.update(G, dt)) return;   // cutscenes
    if (V.imagem && V.imagem.update(G, dt)) return;   // aviso de saúde
    if (V.carregando && V.carregando.bloqueia()) return;   // a sala nova ainda espera imagens (sem espera artificial)
    if (G.scene !== 'play') { V.medo.quieto(); V.ui.update(G, dt); return; }
    if (V.fx.hitStop > 0 && !G.dialog && !G.menu) { V.fx.hitStop = Math.max(0, V.fx.hitStop - dt); G._congelado = true; return; }    // congela o quadro no impacto (a entrada fica guardada: V.input.segura)
    if (V.toque) V.toque.update(G);      // antes dos menus: no diálogo a camada de toque já esconde os botões de luta
    if (V.ui.update(G, dt)) { if (G.menu) V.medo.quieto(); return; }     // menus e diálogos consomem o quadro

    const S = G.S, P = G.player;
    S.playtime += dt; V.mundo.update(dt, G); if (V.vida) V.vida.update(dt, G); if (V.combate) V.combate.update(dt, G); if (V.climaVisual) V.climaVisual.update(dt, G);
    if (F.dir === 1) return;

    // sobrevivência
    if (!P.dead) {
      const B = V.BALANCE.player;
      S.hunger = Math.max(0, S.hunger - B.hungerDecay * dt);
      S.thirst = Math.max(0, S.thirst - B.thirstDecay * dt);
      if ((S.hunger <= 0 || S.thirst <= 0)) { S.hp = Math.max(0, S.hp - B.starveDps * dt); if (S.hp <= 0) P.die(G); }
    }
    // tempestade
    G.speedMul = 1;
    if (S.energia == null) S.energia = 100;
    const FZ = V.BALANCE.frenzy;
    if (G.frenzy > 0) {
      G.frenzy = Math.max(0, G.frenzy - dt); G.speedMul *= FZ.speedMul;
      if (!P.dead) { S.hp = Math.max(1, S.hp - FZ.drainHp * dt); S.energia = Math.max(0, S.energia - FZ.drainEnergia * dt); }   // o custo do Frenesi: vida e energia
      if (G.frenzy <= 0) { G.exaust = FZ.exaustao; G.toast('Exaustão: o Frenesi cobrou o preço.'); }
    } else if (G.exaust > 0) { G.exaust = Math.max(0, G.exaust - dt); G.speedMul *= FZ.exSpeed; }
    if (G.frenzy <= 0 && !P.dead && !P.guarding && !P.escondido) S.energia = Math.min(100, S.energia + V.BALANCE.origami.regen * (V.economia ? V.economia.energiaRegen(S) : 1) * (G.exaust > 0 ? 0.5 : 1) * (P.guardBreak > 0 ? 0.4 : 1) * dt);
    if (G.room.arena && !G.frenzy && !G.exaust && !G.arenaFrenzyUsed && !P.dead && G.arenaFight && S.hp / S.maxHp < FZ.autoAt) { G.arenaFrenzyUsed = true; G.startFrenzy(FZ.autoSec); }   // estado raro de espírito: só uma vez por luta
    if (S.poison > 0 && !P.dead) { S.poison = Math.max(0, S.poison - dt); S.hp = Math.max(Math.min(S.hp, Math.ceil(S.maxHp * 0.25)), S.hp - V.BALANCE.poison.dps * dt);   /* regra do Ragnarok: veneno não desce de 25% da vida */ G.speedMul *= 0.9; }
    if (G.room.stormRoom && G.stormActive && !P.dead) {
      if (G.stormT === 0) { const b = G.ents.find((e) => e.kind === 'bell'); if (b) { b.ring = 1; V.audio.play('bell'); } G.toast(V.TEXT.tempestade); S.flags.tempestade_start = true; G.advance(8); }
      G.stormT += dt;
      if (!G.inShelter()) {
        G.speedMul = V.BALANCE.storm.speedMul;
        if (G.stormT > V.BALANCE.storm.delay) {
          S.hp = Math.max(0, S.hp - V.BALANCE.storm.dps * (G.room.stormMul || 1) * dt); G.sandHurt = 0.2;
          if (S.hp <= 0) P.die(G);
        }
      }
    }
    G.sandHurt = Math.max(0, (G.sandHurt || 0) - dt);

    P.update(dt, G);
    // o rastro só anda quando Zero anda: parado, quem segue (Rayden, iniciados) fica a uma passada de distância
    // em vez de alcançar Zero e ficar em cima dele (e roubar o [E] dos itens)
    { const ul = G.trail[G.trail.length - 1], px = P.x + P.w / 2, py = P.y + P.h;
      if (!ul || Math.abs(ul.x - px) > 0.5 || Math.abs(ul.y - py) > 0.5) { G.trail.push({ x: px, y: py, ar: !P.onGround, vy: P.vy }); if (G.trail.length > 120) G.trail.shift(); } }
    for (const e of G.ents) e.update && e.update(dt, G);
    G.ents = G.ents.filter((e) => !e.gone && !e.removed);
    G.resolveCombat();

    // interação
    G.prompt = null; G.alvoE = null;
    if (I.pressed('interact') && !G.dialog && !G.menu) G.interBuf = 0.3;     // aperto durante um golpe não se perde
    G.interBuf = Math.max(0, (G.interBuf || 0) - dt);
    if (!P.dead && !P.atk && P.hurtT <= 0) {
      const r = P.rect(); r.x -= 16; r.w += 32;
      let best = null, bd = 1e9; const segue = (e) => e.kind === 'companion' || (e.kind === 'aliado' && e.modo === 'segue') || (e.kind === 'iniciado' && !e.esperando);   // quem anda colado em Zero (quem está parado esperando conversa não)
      for (const e of G.ents) {
        if (!e.interact) continue;
        const pr = e.prompt ? e.prompt(G) : null; if (!pr) continue;
        if (!V.overlap(r, e.rect())) continue;
        const d = Math.abs((e.x || 0) - (P.x + P.w / 2)) - (e.kind === 'item' ? 40 : 0) + (e.kind === 'item' && e.drop ? 30 : 0) + (V.mundo.ROTINA[e.id] ? 60 : 0) + (segue(e) ? 140 : 0);   // quem anda colado em Zero (Rayden, iniciados, aliados) só leva o [E] quando não há mais nada ali   // saque caído (de chefe, largado) cede ao que já estava na sala   // itens no chão têm prioridade; quem só passa pela rua cede o [E] ao que é da história
        if (d < bd) { bd = d; best = e; }
      }
      if (best) {
        G.prompt = best.prompt(G); G.alvoE = best;
        const passagem = best.kind === 'exit' || best.kind === 'door' || (best.kind === 'casa' && best.to) || (best.kind === 'grade' && best.to);
        if (I.pressed('interact') || G.interBuf > 0 || (passagem && I.pressed('up'))) { I.consume('interact'); G.interBuf = 0; best.interact(G); }
      }
    }

    // câmera
    G.updateCam(dt);
    // partículas de areia
    G.updateParticles(dt);
    V.fx.update(dt, G); V.scare.update(dt, G); V.scare.ambient(dt, G); V.director.update(dt, G); V.medo.update(dt, G);
    if ((G.room.torchMode || (G.room.theme !== 'interior' && V.ciclo && V.ciclo.externa(G) && V.ciclo.estado(G.S).escuro > 0.06)) && S.tocha > 0) { S.tocha = Math.max(0, S.tocha - dt); if (S.tocha < V.BALANCE.tocha.aviso && !S.tochaAviso) { S.tochaAviso = true; G.toast('A tocha está acabando.'); } if (S.tocha <= 0) G.toast('A tocha apagou.'); }

    // morte
    if (P.dead && P.deadT > 1.8 && !G.deathShown) { G.deathShown = true; V.ui.openDeath(); }
    if (I.pressed('pause') && !P.dead) V.ui.openPause();
    else if (I.pressed('inv') && !P.dead) V.ui.openInv();
    else if (I.pressed('docs') && !P.dead) V.ui.openDocs();
    else if (I.pressed('ficha') && !P.dead && V.economia) { I.consume('ficha'); V.economia.abreAtributos(G, null); if (V.audio) V.audio.play('ui'); }   // ficha: atributos e técnicas
    else if (I.pressed('mapa') && !P.dead && V.mapa) { I.consume('mapa'); V.mapa.abre(G); }   // mapa de Rayden
  };

  G.snapCam = function () { G.camLead = 0; G.updateCam(1, true); };
  // Câmera com zona livre (pedido 21/12: "o cenário corre demais", dava tontura): Zero anda à vontade
  // no meio da tela e o cenário só avança quando ele chega perto da borda — aí acompanha exatamente
  // a velocidade dele (nada de a tela correr na frente nem dar tranco ao virar de lado).
  const ZONA = 0.18;        // meia largura da zona livre (fração da tela): Zero fica entre 32% e 68%
  G.updateCam = function (dt, snap) {
    const P = G.player, R = G.room;
    const queda = V.clamp((P.vy - 300) / 600, 0, 1) * 54;        // olha para onde vai cair
    const subida = V.clamp((-P.vy - 260) / 500, 0, 1) * -26;
    const px = P.x + P.w / 2, z = W * ZONA, maxX = Math.max(0, R.w * T - W);
    let tx = snap ? px - W / 2 : G.cam.x;
    if (px > tx + W / 2 + z) tx = px - W / 2 - z;
    else if (px < tx + W / 2 - z) tx = px - W / 2 + z;
    tx = V.clamp(tx, 0, maxX);
    const ty = V.clamp(P.y + P.h / 2 - H / 2 + queda + subida, 0, Math.max(0, R.h * T - H));
    // se a câmera estiver longe (porta, teleporte, fim de cutscene), chega suave; perto, cola na borda da zona
    const longe = Math.abs(tx - G.cam.x) > 24;
    const k = snap ? 1 : longe ? 1 - Math.pow(0.002, dt) : 1;
    const ky = snap ? 1 : 1 - Math.pow(0.004, dt);               // vertical um pouco mais lenta
    G.camLead = 0;
    G.cam.x = V.lerp(G.cam.x, tx, k); G.cam.y = V.lerp(G.cam.y, ty, ky);
    // respiração da câmera: com medo, a tela nunca fica completamente parada
    const medo = (V.medo && V.medo.nivel) || 0;
    if (!snap && medo > 0.12) {
      const t = G.time;
      G.camSway = { x: Math.sin(t * 1.7) * medo * 3.4 + Math.sin(t * 0.63) * medo * 2.2, y: Math.sin(t * 2.3 + 1) * medo * 2.6 };
    } else G.camSway = null;
  };

  G.updateParticles = function (dt) {
    const wind = G.room.wind || 0;
    const storm = G.room.stormRoom && G.stormActive;
    const n = (storm ? 14 : 0) * dt * 60 * 0.5 * (V.graficos ? V.graficos.mult() : 1);
    for (let i = 0; i < n; i++) {
      if (G.parts.length > 260) break;
      G.parts.push({ x: Math.random() * (W + 200), y: Math.random() * H, vx: -(80 + wind * 160 + (storm ? 520 : 0)) * (0.6 + Math.random() * 0.8), vy: 12 + Math.random() * 30, life: 1.2 + Math.random(), l: 4 + Math.random() * (storm ? 22 : 8) });
    }
    for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    G.parts = G.parts.filter((p) => p.life > 0 && p.x > -60);
  };

  // ---------- desenho ----------
  let darkCv = null;
  G.draw = function (ctx) {
    ctx.clearRect(0, 0, W, H);
    if (G.scene === 'boot') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }
    if (V.abertura && V.abertura.draw(ctx, G)) return;
    if (V.cutscene && V.cutscene.draw(ctx, G)) return;
    if (V.imagem && V.imagem.draw(ctx, G)) return;
    if (G.scene === 'title') { V.ui.draw(ctx, G); V.ui.drawTopo(ctx, G); return; }
    if (G.scene === 'credits') { V.ui.drawCredits(ctx, G); return; }
    const sw = G.camSway;
    const cam = { x: Math.round(G.cam.x + (sw ? sw.x : 0)), y: Math.round(G.cam.y + (sw ? sw.y : 0)) };
    if (G.shakeT > 0) { cam.x += (Math.random() - 0.5) * G.shakeA; cam.y += (Math.random() - 0.5) * G.shakeA; }
    for (const L of G.bg) {
      if (L.fixed) ctx.drawImage(L.canvas, 0, 0);
      else if (!(V.graficos && V.graficos.camada(ctx, L, cam, G))) { const ox = -cam.x * L.f; ctx.drawImage(L.canvas, Math.round(ox), 0); }   // camada viva conforme o modo gráfico (src/graficos.js)
      if (L === G.bg[0] && V.ciclo) V.ciclo.ceu(ctx, cam, G);      // estrelas, sol e lua atrás das camadas da frente
      if (L.vista) {                 // o que vive na vista distante: tochas e a patrulha sobre a ponte
        V.vistas.depois(L, ctx, cam, G);
        for (const e of G.ents) if (e.drawVista) e.drawVista(ctx, cam, G, L);
      }
    }
    if (V.graficos) V.graficos.fundo(ctx, cam, G);   // vida do fundo: brasas, gotas, cristais, bichos, fumaça, feixes
    V.fx.drawFog(ctx, cam, G, false);
    if (V.cenario) V.cenario.fundo(ctx, cam, G);
    V.World.drawTiles(ctx, G.room, cam);
    if (V.cenario) V.cenario.atmosfera(ctx, cam, G, G.time);
    // Pisada: a linha de colisão é a borda de trás da faixa de chão pintada; gente e monstros são
    // desenhados V.PISA px mais baixo (só o desenho, com a sombra junto) para o pé pousar no meio do piso.
    instalaCorpo();
    const camA = { x: cam.x, y: cam.y - (V.PISA || 0) };
    const ator = (e) => e.type === 'enemy' || e._ator || GENTE_PISA[e.kind];
    if (V.sombras && V.sombras.ativo) V.sombras.desenha(ctx, cam, G, camA, ator);   // sombras de verdade: contato + silhueta do quadro projetada (src/sombras.js)
    else {          // reserva: contato + alongada longe da luz
      for (const e of G.ents) {
        if (e.type === 'enemy') { if (!e.dead || e.deadT < 0.4) V.fx.shadow(ctx, e.cx(), e.feetY(), e.w, camA, G); }
        else if (e.kind === 'npc' || e.kind === 'conversa' || e.kind === 'companion' || e.kind === 'iniciado') V.fx.shadow(ctx, e.x, e.y, 36, camA, G);
      }
      if (!G.player.dead) V.fx.shadow(ctx, G.player.x + G.player.w / 2, G.player.y + G.player.h, G.player.w, camA, G);
    }
    if (V.sangue) V.sangue.drawChao(ctx, cam, G);   // manchas e poças de sangue
    for (const e of G.ents) if (e.draw && e.type !== 'enemy') {
      const a = ator(e); V._corpo = false;
      e.draw(ctx, a ? camA : cam, G);
      if (V._corpo && !a) e._ator = true;           // desenhou um corpo de sprite: do próximo quadro em diante pisa junto
    }
    if (V.brilho) V.brilho.desenha(ctx, cam, G);      // halo no que é interativo (src/brilho.js)
    for (const e of G.ents) if (e.type === 'enemy') e.draw(ctx, camA);
    G.player.draw(ctx, camA);
    G.drawWeapon(ctx, camA);
    if (V.vida) V.vida.drawBaloes(ctx, camA, G);
    if (G.room.torchMode && G.S.tocha > 0 && !G.player.dead) { const f = G.player.feet(); V.art.drawTorch(ctx, f.x - camA.x + G.player.face * 20, f.y - camA.y - 40, G.time * 1.3, 'held'); }
    V.fx.drawParts(ctx, cam, false); V.fx.drawParts(ctx, cam, true);
    if (V.sangue) V.sangue.drawAr(ctx, cam);         // jatos e pedaços
    V.fx.drawFog(ctx, cam, G, true);
    if (V.graficos) V.graficos.frente(ctx, cam, G);   // areia rente ao chão e folhas perto da câmera
    if (V.climaVisual) V.climaVisual.draw(ctx, cam, G);      // chuva, neblina e vento do relógio do mundo
    // areia
    if (G.parts.length) {
      ctx.strokeStyle = G.room.stormRoom ? 'rgba(210,160,90,0.55)' : 'rgba(180,140,90,0.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); for (const p of G.parts) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l, p.y - 1); } ctx.stroke();
    }
    if (G.room.stormRoom && G.stormActive) {
      const a = Math.min(0.35, G.stormT / 6 * 0.35);
      ctx.fillStyle = 'rgba(120,70,25,' + a + ')'; ctx.fillRect(0, 0, W, H);
      if (G.sandHurt > 0) { ctx.fillStyle = 'rgba(160,30,20,' + G.sandHurt * 0.25 + ')'; ctx.fillRect(0, 0, W, H); }
    }
    if (G.frenzy > 0) {          // Frenesi: moldura vermelha pulsante
      const a = Math.min(1, G.frenzy / 2) * (0.35 + Math.sin(performance.now() / 90) * 0.08);
      const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, 'rgba(150,10,10,' + a + ')');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (G.S.poison > 0) { ctx.fillStyle = 'rgba(40,110,40,0.12)'; ctx.fillRect(0, 0, W, H); }
    V.fx.frente(ctx, cam, G);
    V.fx.grade(ctx, G);
    if (V.ciclo) V.ciclo.grade(ctx, cam, G);     // cor da hora do dia (áreas externas)
    V.fx.drawLighting(ctx, cam, G);
    if (V.ciclo) V.ciclo.ceuNoite(ctx, cam, G);  // estrelas e lua por cima do véu da noite
    V.medo.draw(ctx, G, cam);
    if (V.sangue) V.sangue.drawTela(ctx);           // respingos na tela
    V.ui.draw(ctx, G);
    V.ui.drawTopo(ctx, G);
    V.scare.draw(ctx, G);
  };

  G.drawWeapon = function (ctx, cam) {
    const P = G.player, a = P.atk;
    if (!a || !a.def.weapon || (P.uses10 && P.uses10(G))) return;   // aos 10 anos a arma faz parte do sprite
    const w = G.find(a.def.weapon); if (!w) return;
    const wd = V.WEAPONS[w.id], f = a.t * a.def.fps;
    if (f < 1 || f > 7) return;
    const p = V.clamp((f - 1) / 5, 0, 1), ang = V.lerp(-1.3, 0.55, p);
    const feet = P.feet();
    ctx.save(); ctx.translate(feet.x - cam.x + P.face * 14, feet.y - cam.y - 54); ctx.scale(P.face, 1); ctx.rotate(ang);
    ctx.globalAlpha = 0.28; ctx.strokeStyle = wd.color; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, wd.len + 6, -1.3 - ang, 0.2); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-6, -3, 10, 6);
    ctx.fillStyle = wd.color; ctx.beginPath(); ctx.moveTo(4, -2.5); ctx.lineTo(wd.len, -1.5); ctx.lineTo(wd.len + 6, 0); ctx.lineTo(wd.len, 1.5); ctx.lineTo(4, 2.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  G.drawDark = function (ctx, cam) {
    const room = G.room, dark = room.dark || 0; if (dark <= 0.02) return;
    if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = W; darkCv.height = H; }
    const g = darkCv.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(2,2,4,' + Math.min(0.92, dark + 0.12) + ')'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    const P = G.player, light = (x, y, r, s) => {
      const gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,' + s + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    light(P.x + P.w / 2 - cam.x, P.y + 40 - cam.y, room.theme === 'interior' ? 190 : 260, 0.85);
    for (const e of G.ents) if (e.kind === 'fogueira' || e.kind === 'cooking') light(e.x - cam.x, e.y - 30 - cam.y, 300, 0.95);
    ctx.drawImage(darkCv, 0, 0);
  };

  // ---------- laço ----------
  G.frame = function (dt) {
    V.input.poll();
    G._congelado = false;
    G.update(dt);
    if (G._congelado) V.input.segura(); else V.input.endFrame();
  };
  // Para testes: avança n quadros sem desenhar
  V.tick = function (n, dt) { for (let i = 0; i < n; i++) G.frame(dt || 1 / 60); };
})((window.V = window.V || {}));
