(function (V) {
  'use strict';
  // Trilha dinâmica e configurações de som (11/12/2026), por cima de src/sons_arq.js (que faz o fade e o laço).
  //
  //  Estados musicais, decididos a cada passo:
  //    região   — a música do lugar (dia/noite, taverna, casas variam);
  //    perigo   — inimigo atento por perto: a música do lugar abaixa e o grave de tensão (src/medo.js) aparece;
  //    combate  — inimigo caçando ou atacando perto de Zero: entra a música de luta (com histerese: não pisca);
  //    chefe    — chefe na luta: tema de chefe (cada chefe sempre com o mesmo);
  //    fogueira — perto do fogo e sem ameaça: o refúgio, música calma;
  //    mapa     — mapa aberto: tema de navegação;
  //  Ao sair de um estado, a música anterior volta de onde parou (sons_arq.js guarda a posição).
  //  Vinhetas: fanfarra ao derrubar um chefe, eco sombrio quando Zero cai.
  //
  //  Volumes por canal (geral, música, ambiente, efeitos, vozes, interface), salvos no aparelho, e silêncio
  //  quando a janela perde o foco. Voz: TR.fala(ref) toca a fala no canal de voz e abaixa só a música.
  const A = V.audio; if (!A || !A.regiao) return;
  const TR = (V.trilha = {});
  const PAD = { geral: 1, musica: 0.8, amb: 0.8, sfx: 0.9, voz: 1, ui: 0.8, foco: true };
  TR.cfg = Object.assign({}, PAD);
  try { Object.assign(TR.cfg, JSON.parse(localStorage.getItem('vanires_som') || '{}')); } catch (e) { /* */ }
  let semFoco = false;
  TR.aplica = function () {
    const c = TR.cfg, g = semFoco && c.foco ? 0 : c.geral;
    // os números de base são os que o jogo já usava (sons_arq.js), agora multiplicados pela escolha do jogador
    A.volumes.musica = 0.69 * g * c.musica; A.volumes.amb = 0.62 * g * c.amb; A.volumes.sfx = g * c.sfx;
    A.volumes.voz = g * c.voz; A.volumes.ui = 1.1 * g * c.ui;
    A.baseGain = 0.5 * g * c.sfx;
    if (A.master && A.ctx && !A.muted) { try { A.master.gain.cancelScheduledValues(A.ctx.currentTime); A.master.gain.setValueAtTime(A.baseGain, A.ctx.currentTime); } catch (e) { /* */ } }
  };
  TR.guarda = function () { try { localStorage.setItem('vanires_som', JSON.stringify(TR.cfg)); } catch (e) { /* */ } };
  document.addEventListener('visibilitychange', () => { semFoco = document.hidden; TR.aplica(); });
  window.addEventListener('blur', () => { semFoco = true; TR.aplica(); });
  window.addEventListener('focus', () => { semFoco = false; TR.aplica(); });

  // ---------- região: variações por hora e por tipo de interior ----------
  const orig = A.regiaoDaSala;
  const hash = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  A.regiaoDaSala = function (room, G) {
    let r = orig.call(A, room, G);
    if (!room) return r;
    const noite = G && V.mundo && V.mundo.noite && G.S && V.mundo.noite(G.S);
    const ts = (V.TILESET_POR_SALA && V.TILESET_POR_SALA[room.id]) || room.tiles || '';
    if (r === 'valfendra' && noite && room.theme !== 'interior') r = 'valfendra_noite';
    else if (r === 'interiores') { if (/taverna/.test(ts) || /taverna|estalagem/.test(room.id)) r = 'taverna'; else if (hash(room.id) % 2) r = 'interiores_b'; }
    return r;
  };

  // ---------- leitura do perigo ----------
  const CACA = { chase: 1, windup: 1, strike: 1, esp: 1, sp_wind: 1, sp_strike: 1, notice: 0.5 };
  const ATACA = { windup: 1, strike: 1, sp_wind: 1, sp_strike: 1, esp: 1 };
  const ehChefe = (e) => V.chefes && V.chefes.tipo && V.chefes.tipo(e) === 'chefe';
  const dist = (e, P) => Math.abs(e.x - P.x) + Math.abs(e.y - P.y) * 0.5;
  function ameaca(G) {
    const P = G.player; if (!P || !G.ents) return { luta: 0, atento: 0, chefe: null };
    let luta = 0, atento = 0, chefe = null;
    for (const e of G.ents) {
      if (!e || e.dead || e.removed || !(V.Enemy && e instanceof V.Enemy)) continue;
      const d = dist(e, P), k = CACA[e.state] || 0;
      if (ehChefe(e)) { if (d < 1100 && (k || e.hp < (e.maxHp || e.def.hp || 1e9))) chefe = e; continue; }
      if (k >= 1 && d < 620) luta++;
      else if (k > 0 && d < 900) atento++;
    }
    return { luta, atento, chefe };
  }

  // ---------- luta de chefe ----------
  // Cada chefe tem uma sequência própria que alterna temas de chefe, música de luta e respiros de tensão; cada
  // faixa toca uma volta inteira e passa para a próxima com crossfade (nada de um trecho curto repetindo).
  // A música do chefe sobe quando Zero se aproxima e some quando ele se afasta; longe, volta a música do lugar.
  const TEMAS = ['chefe_dark_epic', 'chefe_to_the_death', 'chefe_epic_fight', 'chefe_1'];
  const RESPIRO = ['tensao_2', 'tensao_3', 'tensao_4'];
  const LUTA = ['combate_action_battle', 'combate_raw_combat'];
  function sequencia(chave) {
    const h = hash(chave), t = (i) => TEMAS[(h + i) % TEMAS.length], r = (i) => RESPIRO[(h + i) % RESPIRO.length], l = (i) => LUTA[(h + i) % LUTA.length];
    return [t(0), r(0), l(0), t(1), r(1), t(2), l(1), r(2)].filter((k) => V.SONS.musica[k]);
  }
  const CH = (TR.chefe = { e: null, sala: null, seq: [], i: 0, perto: 0, calmo: 0 });
  function chefeNaLuta(G, a) {
    const P = G.player;
    if (a.chefe && a.chefe !== CH.e) {
      CH.e = a.chefe; CH.sala = G.room.id; CH.calmo = 0; CH.perto = 0;
      CH.seq = sequencia((a.chefe.def && (a.chefe.def.id || a.chefe.def.nome)) || G.room.id); CH.i = 0;
    }
    const e = CH.e; if (!e) return false;
    if (e.dead || e.removed || G.room.id !== CH.sala || !P) return false;
    const d = dist(e, P);
    // chefe que perdeu Zero de vista e ficou longe por 12 s: a luta acabou
    CH.calmo = !CACA[e.state] && d > 1100 ? CH.calmo + 1 / 60 : 0;
    if (CH.calmo > 12) return false;
    let alvo = V.clamp((1300 - d) / (1300 - 380), 0, 1);
    if (ATACA[e.state] && d < 700) alvo = Math.min(1, alvo + 0.25);        // golpe vindo: a música aperta
    CH.perto += (alvo - CH.perto) * (alvo > CH.perto ? 0.08 : 0.025);         // chega rápido, some devagar
    return true;
  }
  function tocaChefe(G, mapa) {
    const info = A.faixaInfo('m_chefe');
    if (info && info.ref === 'musica/' + CH.seq[CH.i] && info.fim > 0 && info.t >= info.fim - 3) CH.i = (CH.i + 1) % CH.seq.length;
    const p = mapa ? 0 : CH.perto;
    A.camada('m_chefe', 'musica/' + CH.seq[CH.i], Math.max(0.001, p));
    // a música do lugar fica por baixo: cheia longe do chefe, calada colado nele
    if (TR.base) { A.regiao(TR.base, { soMusica: true, vol: Math.max(0.001, Math.pow(1 - p, 1.6)) }); A.regiaoAtual = TR.base; }
  }
  function soltaChefe(G) {
    if (CH.e && CH.e.dead) A.som('ui/vitoria_fanfarra', 0.9);
    A.camada('m_chefe', null); CH.e = null; CH.perto = 0;
  }

  // ---------- máquina de estados ----------
  TR.estado = 'regiao'; TR.base = null;
  let emLuta = 0, semLuta = 0, hpAntes = 1, regAplicada = null;
  const escolhe = (pre, n, chave) => pre + 'abc'[hash(chave) % n];
  function quer(G) {
    const a = ameaca(G);
    if (chefeNaLuta(G, a)) return G.menu && G.menu.type === 'mapa' ? 'chefe_mapa' : 'chefe';
    if (CH.e) soltaChefe(G);
    if (G.menu && G.menu.type === 'mapa') return 'mapa';
    if (a.luta) { emLuta += 1; semLuta = 0; } else { semLuta += 1; emLuta = Math.max(0, emLuta - 2); }
    const passo = 1 / 60;
    if (TR.estado === 'combate' && semLuta * passo < 3.5) return 'combate';     // a luta acaba com 3,5 s de calma
    if (emLuta * passo > 0.5) return 'combate';                                  // e começa depois de meio segundo de caça
    if (a.atento) return 'perigo';
    const P = G.player;
    if (P && G.ents.some((e) => (e.kind === 'fogueira' || e.kind === 'cooking') && Math.abs(e.x - P.x) < 240 && Math.abs(e.y - P.y) < 160)) return 'fogueira';
    return 'regiao';
  }
  function aplica(G, est) {
    const base = TR.base;
    if (est === 'chefe' || est === 'chefe_mapa') {
      if (est === 'chefe_mapa') { A.regiao('mapa', { soMusica: true }); A.regiaoAtual = base; }
      else if (regAplicada === 'mapa|1') regAplicada = null;
      tocaChefe(G, est === 'chefe_mapa'); if (est === 'chefe') regAplicada = 'chefe'; else regAplicada = 'mapa|1';
      return;
    }
    let reg = base, vol = 1;
    if (est === 'mapa') reg = 'mapa';
    else if (est === 'combate') reg = escolhe('combate_', 2, G.room ? G.room.id : 'x');
    else if (est === 'fogueira') reg = hash(G.room ? G.room.id : 'x') % 2 ? 'acampamento_fogueira' : 'fogueira_b';
    else if (est === 'perigo') vol = 0.55;
    if (!reg) return;
    const chave = reg + '|' + vol;
    if (chave === regAplicada) return;
    const saiDoFogo = /fogueira/.test(regAplicada || '');
    regAplicada = chave;
    // luta e mapa trocam só a música (o vento e a caverna continuam); a fogueira traz o crepitar,
    // e ao sair dela o ambiente do lugar volta
    A.regiao(reg, { soMusica: est !== 'fogueira' && !saiDoFogo, vol });
    A.regiaoAtual = base;      // a sala continua sendo a mesma para o resto do jogo
  }
  TR.passo = function () {
    const G = V.game; if (!G || !G.room) return;
    if (G.scene !== 'play') { regAplicada = null; if (CH.e) { A.camada('m_chefe', null); CH.e = null; } return; }
    if (G.dialog && G.dialog.cutscene) return;
    if (G.S && G.S.hp <= 0) { if (hpAntes > 0) { A.som('ui/derrota_eco', 0.9); A.regiao(null, { soMusica: true }); A.camada('m_chefe', null); CH.e = null; } hpAntes = 0; regAplicada = 'morto'; return; }
    hpAntes = G.S ? G.S.hp : 1;
    TR.base = A.regiaoDaSala(G.room, G);
    const est = quer(G);
    TR.estado = est;
    if (A.regiaoAtual !== TR.base || regAplicada === 'morto') regAplicada = null;   // sala nova (game.js já tocou a região) ou Zero voltou
    aplica(G, est);
  };
  const passoOrig = A.passo;
  A.passo = function (dt) { try { TR.passo(dt); } catch (e) { /* a trilha nunca derruba o jogo */ } return passoOrig.call(A, dt); };

  // ---------- voz (dublagem futura) ----------
  // TR.fala('voz/zero_n05_1', segundos?): toca no canal de voz e abaixa só a música para 35% enquanto fala
  let falaAte = 0;
  TR.fala = function (ref, dur) {
    const ok = A.som(ref, 1);
    const d = dur || (V.SONS && (() => { const [c, n] = ref.split('/'); const x = V.SONS[c] && V.SONS[c][n]; return x && x.dur; })()) || 3;
    falaAte = Math.max(falaAte, performance.now() + d * 1000);
    return ok;
  };
  setInterval(() => {
    const alvo = performance.now() < falaAte ? 0.35 : 1, at = A.abaixaMusica == null ? 1 : A.abaixaMusica;
    const n = at + (alvo - at) * (alvo < at ? 0.5 : 0.12);      // desce rápido, volta devagar
    A.abaixaMusica = Math.abs(n - 1) < 0.01 ? null : n;
  }, 100);

  // ---------- menu "Som" ----------
  const LINHAS = [['geral', 'Volume geral'], ['musica', 'Música'], ['amb', 'Ambiente'], ['sfx', 'Efeitos'], ['voz', 'Vozes'], ['ui', 'Interface'], ['mudo', 'Som'], ['foco', 'Silenciar fora da janela'], ['voltar', 'Voltar']];
  TR.abre = function (volta) { V.game.menu = { type: 'som', idx: 0, volta: volta || null }; if (A.play) A.play('ui'); };
  function fecha(G, m) { TR.guarda(); if (m.volta === 'pausa') V.ui.openPause(); else if (m.volta === 'titulo') V.ui.openTitle(); else G.menu = null; }
  function muda(m, d) {
    const k = LINHAS[m.idx][0];
    if (k === 'mudo') { A.muted = !A.muted; TR.aplica(); if (A.master) A.master.gain.value = A.muted ? 0 : A.baseGain; }
    else if (k === 'foco') TR.cfg.foco = !TR.cfg.foco;
    else if (k !== 'voltar') {
      const at = TR.cfg[k];
      TR.cfg[k] = d === 'ciclo' ? (at >= 0.999 ? 0 : Math.round(at * 10 + 1) / 10) : Math.min(1, Math.max(0, Math.round(at * 10 + d) / 10));
      TR.aplica();
    }
    if (k === 'ui' || k === 'sfx' || k === 'geral') A.play('ui');
  }
  function update(G, m) {
    const I = V.input;
    if (I.pressed('up')) { I.consume('up'); m.idx = (m.idx + LINHAS.length - 1) % LINHAS.length; A.play('ui'); }
    if (I.pressed('down')) { I.consume('down'); m.idx = (m.idx + 1) % LINHAS.length; A.play('ui'); }
    if (I.pressed('left')) { I.consume('left'); muda(m, -1); }
    if (I.pressed('right')) { I.consume('right'); muda(m, 1); }
    if (I.pressed('interact') || I.pressed('jump')) {
      I.consume('interact'); I.consume('jump');
      if (LINHAS[m.idx][0] === 'voltar') fecha(G, m); else muda(m, 'ciclo');     // toque/confirmar: +10%, e do 100% volta ao 0
    }
    if (I.pressed('pause')) { I.consume('pause'); fecha(G, m); }
  }
  function draw(ctx, G, m) {
    const W = V.W, H = V.H, K = V.ui.kit;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#d9c9a3'; ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('SOM E MÚSICA', W / 2, 70);
    const x0 = W / 2 - 240, y0 = 112, alt = 40;
    LINHAS.forEach(([k, nome], i) => {
      const y = y0 + i * alt, sel = m.idx === i;
      if (K && K.linha) K.linha(m, 'idx', i, x0, y - 26, 480, alt - 4);
      ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#f0d9a0' : '#a8987a'; ctx.font = (sel ? 'bold ' : '') + '19px Georgia, serif';
      ctx.fillText((sel ? '▸ ' : '') + nome, x0, y);
      ctx.textAlign = 'right';
      if (k === 'mudo') ctx.fillText(A.muted ? 'desligado' : 'ligado', x0 + 480, y);
      else if (k === 'foco') ctx.fillText(TR.cfg.foco ? 'sim' : 'não', x0 + 480, y);
      else if (k !== 'voltar') {
        const v = TR.cfg[k], bx = x0 + 230, bw = 190;
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx, y - 12, bw, 8);
        ctx.fillStyle = sel ? '#f0d9a0' : '#b08a3a'; ctx.fillRect(bx, y - 12, bw * v, 8);
        ctx.fillStyle = sel ? '#f0d9a0' : '#a8987a'; ctx.fillText(Math.round(v * 100) + '%', x0 + 480, y);
      }
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#6a5a40'; ctx.font = '12px sans-serif';
    ctx.fillText('↑ ↓ escolher · ← → ajustar · E aumenta 10% · Esc volta (fica salvo)', W / 2, H - 22);
  }
  TR.instala = function () {
    if (TR._ok) return true;
    if (!V.ui || !V.ui.MENUS) return false;
    TR._ok = true; V.ui.MENUS.som = { update, draw }; TR.aplica();
    return true;
  };
  (function tenta(n) { if (!TR.instala() && n < 200) setTimeout(() => tenta(n + 1), 100); })(0);
})((window.V = window.V || {}));
