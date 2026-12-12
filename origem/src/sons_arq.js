(function (V) {
  'use strict';
  // Áudio por arquivos (assets/audio, data/sons.js), por cima da síntese de src/audio.js.
  //
  //  - A.play(nome, op) toca o arquivo mapeado em V.SONS.eventos (com variações sorteadas sem repetir
  //    a última e voz do Zero com chance); sem arquivo, cai na síntese antiga (nada fica mudo).
  //  - música e ambiente por região (V.SONS.regioes) com troca em fade e laço pelos pontos de laço
  //    medidos (loopStart/loopEnd); só uma música e um ambiente de cada vez (os anteriores param).
  //  - elementos <audio> (funcionam em file:// no Electron e na WebView do Android, sem fetch);
  //    efeitos têm um pequeno grupo de cópias para sobrepor sem cortar.
  const A = V.audio, S = () => V.SONS;
  if (!A) return;
  const sintese = A.play;
  const vol = { musica: 0.55, amb: 0.5, sfx: 0.9 };
  A.volumes = vol;

  // ---------- arquivos ----------
  const pools = {};
  function caminho(ref) {      // 'zero/soco' -> { file, vol, ... }
    const [cat, nome] = ref.split('/'); const c = S() && S()[cat]; return c && c[nome] ? c[nome] : null;
  }
  // limite de players de áudio vivos: o navegador recusa criar mais que ~75 ('too many WebMediaPlayers');
  // os efeitos de som ficam em pools pequenas e a pool usada há mais tempo é solta quando o total passa do teto
  let vivosSfx = 0, relogio = 0; const TETO = 20;
  function despeja(menos) {
    let velho = null; for (const k in pools) { const q = pools[k]; if (q === menos || !q.els.length) continue; if (!velho || q.uso < velho.uso) velho = q; }
    if (!velho) return; for (const a of velho.els) solta(a); vivosSfx -= velho.els.length; velho.els = []; velho.i = 0;
  }
  function el(ref) {
    let p = pools[ref];
    if (!p) { const d = caminho(ref); if (!d) return null; p = pools[ref] = { d, els: [], i: 0, uso: 0 }; }
    p.uso = ++relogio;
    if (p.els.length < 3) { while (vivosSfx >= TETO) { const n = vivosSfx; despeja(p); if (vivosSfx === n) break; } const a = new Audio(p.d.file); a.preload = 'auto'; p.els.push(a); vivosSfx++; }
    const a = p.els[p.i++ % p.els.length];
    return { a, d: p.d };
  }
  // rate: velocidade/tom (1 = original; < 1 mais grave, > 1 mais agudo); corte: segundos até parar (arquivos longos)
  function toca(ref, v, rate, corte) {
    if (A.muted || !ref) return false;
    const x = el(ref); if (!x) return false;
    // canal: interface (ui/), voz (zero/, voz/) ou efeitos; os volumes vêm das configurações de som (src/trilha.js)
    const canal = /^ui\//.test(ref) ? (vol.ui == null ? vol.sfx : vol.ui) : /^(zero|voz)\//.test(ref) ? (vol.voz == null ? vol.sfx : vol.voz) : vol.sfx;
    try {
      const a = x.a; clearTimeout(a._corte);
      a.currentTime = 0; a.volume = V.clamp((x.d.vol || 1) * (v == null ? 1 : v) * canal, 0, 1);
      const r = V.clamp(rate || 1, 0.5, 2); a.preservesPitch = r === 1; a.mozPreservesPitch = a.webkitPreservesPitch = r === 1; a.playbackRate = r;
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      const c = corte || x.d.corte;
      if (c) { const v0 = a.volume; a._corte = setTimeout(() => { let k = 0; const f = setInterval(() => { k++; try { a.volume = Math.max(0, v0 * (1 - k / 6)); } catch (e) { /* */ } if (k >= 6) { clearInterval(f); try { a.pause(); } catch (e) { /* */ } } }, 30); }, Math.max(50, c * 1000 / r - 180)); }
    } catch (e) { return false; }
    return true;
  }
  const ultima = {};
  function sorteia(varNome) {
    const L = (S().variacoes || {})[varNome]; if (!L || !L.length) return null;
    let i = Math.floor(Math.random() * L.length); if (L.length > 1 && L[i] === ultima[varNome]) i = (i + 1) % L.length;
    ultima[varNome] = L[i]; return L[i];
  }
  function resolve(ev, op) {
    if (!ev) return null;
    if (ev.por_arma) return resolve(ev.por_arma[(op && op.arma) || 'nenhuma'] || ev.por_arma.nenhuma, op);
    if (ev.por_familia) { const f = ev.por_familia[(op && op.familia) || 'outros'] || ev.por_familia.outros || Object.values(ev.por_familia)[0]; return typeof f === 'string' ? { var: f } : f; }
    return ev;
  }
  A.play = function (nome, op) {
    A.played.push(nome); if (A.played.length > 100) A.played.shift();
    if (A.muted) return false;      // som desligado: nem arquivo nem a síntese de reserva (antes caía na síntese e tocava)
    const E = S() && S().eventos && resolve(S().eventos[nome], op);
    let ok = false;
    if (E) {
      const ref = E.som || (E.var && sorteia(E.var));
      ok = toca(ref, (E.vol || 1) * ((op && op.vol) || 1));
      if (ok && E.voz && Math.random() < (E.chance_voz || 0)) { const vz = caminho(E.voz); setTimeout(() => toca(E.voz, 0.85), Math.max(0, (op && op.atrasoVoz) || 40)); void vz; }
    }
    if (!ok) { try { sintese.call(A, nome); } catch (e) {} }
    return ok;
  };
  A.som = (ref, v, rate, corte) => toca(ref, v, rate, corte);       // toca um arquivo direto ('sfx/porta_1')
  A.pico = (ref) => { const d = caminho(ref); return d && d.pico ? d.pico : 0; };

  // ---------- música e ambiente ----------
  A._pos = {};     // ponto em que cada música parou (retomada)
  function solta(a) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} }
  const faixa = { musica: null, amb: null };
  A.tocando = () => ({ musica: faixa.musica && faixa.musica.ref, amb: faixa.amb && faixa.amb.ref });   // para testes e depuração
  function laco(tipo, ref, alvoVol) {
    const atual = faixa[tipo];
    if (atual && atual.ref === ref) { atual.alvo = alvoVol; return; }
    if (atual) { atual.alvo = 0; atual.morre = true; try { A._pos[atual.ref] = { t: atual.a.currentTime, quando: Date.now() }; } catch (e) { /* */ } }
    if (!ref) { faixa[tipo] = null; A._saindo = (A._saindo || []).concat(atual ? [atual] : []); while (A._saindo.length > 3) solta(A._saindo.shift().a); return; }
    const d = caminho(ref); if (!d) { faixa[tipo] = null; return; }
    const a = new Audio(d.file); a.preload = 'auto'; a.volume = 0; a.loop = !d.loopEnd;
    // volta da luta / do mapa: a música da região continua de onde parou (até 3 minutos depois), sem recomeçar
    const pos = A._pos[ref];
    if (pos && Date.now() - pos.quando < 180000 && pos.t > 1) a.addEventListener('loadedmetadata', () => { try { a.currentTime = Math.min(pos.t, (d.loopEnd || a.duration || pos.t) - 1); } catch (e) { /* */ } }, { once: true });
    const f = { ref, a, d, alvo: alvoVol, v: 0, mus: tipo === 'musica' || /^c_m_/.test(tipo) };   // camadas 'm_*' usam o volume da música
    try { const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    A._saindo = (A._saindo || []).concat(atual ? [atual] : []);
    // troca rápida de sala: no máximo 3 faixas sumindo ao mesmo tempo; as mais antigas são soltas na hora
    while (A._saindo.length > 3) solta(A._saindo.shift().a);
    faixa[tipo] = f;
  }
  // chamado a cada quadro (src/game.js): fades e laço pelos pontos medidos
  A.passo = function (dt) {
    const vivos = Object.values(faixa).filter(Boolean).concat(A._saindo || []);
    for (const f of vivos) {
      const base = f.mus ? vol.musica : vol.amb;
      f.v += (f.alvo - f.v) * Math.min(1, dt * 1.6);
      try {
        const fala = f.mus && A.abaixaMusica != null ? A.abaixaMusica : 1;     // voz falando: só a música abaixa
        f.a.volume = V.clamp(A.muted ? 0 : f.v * base * (f.d.vol || 1) * (A.abafado == null ? 1 : A.abafado) * fala, 0, 1);
        if (f.d.loopEnd && f.a.currentTime >= f.d.loopEnd - 0.03) f.a.currentTime = f.d.loopStart || 0;
        // o navegador recusa tocar antes do primeiro toque/tecla: tenta de novo a cada segundo
        if (f.a.paused && f.alvo > 0 && !f.morre && !A.muted) { f.tenta = (f.tenta || 0) - dt; if (f.tenta <= 0) { f.tenta = 1; const p = f.a.play(); if (p && p.catch) p.catch(() => {}); } }
      } catch (e) {}
    }
    // quem saiu: pausa e solta o arquivo (sem isso o player continua vivo e, numa sessão longa, o navegador
    // recusa criar outros: 'too many WebMediaPlayers' no fuzz de 240 salas e no Android depois de horas)
    if (A._saindo) A._saindo = A._saindo.filter((f) => { if (f.v > 0.01) return true; solta(f.a); return false; });
  };
  // região -> música e ambiente (V.SONS.regioes)
  A.regiao = function (nome, op) {
    const R = S() && S().regioes && S().regioes[nome]; if (!R && nome) return;
    const mus = typeof R === 'string' ? R : R && R.musica, amb = R && R.amb ? R.amb[(op && op.variante) || 0] || R.amb[0] : null;
    if (!(op && op.soAmb)) laco('musica', mus ? 'musica/' + mus : null, (op && op.vol) || 1);
    if (!(op && op.soMusica)) laco('amb', amb ? 'amb/' + amb : null, 1);
    A.regiaoAtual = nome;
  };
  A.paraTudo = function () { for (const k in faixa) laco(k, null); A.regiaoAtual = null; };   // a próxima chamada a regiao() volta a tocar
  // camada extra em laço por cima do ambiente (chuva, vento forte): A.camada('chuva', 'amb/chuva_1', volume)
  A.camada = function (nome, ref, v) {
    const k = 'c_' + nome, f = faixa[k];
    if (!ref) { if (f) laco(k, null); return; }
    if (f && f.ref === ref) { f.alvo = v; return; }
    laco(k, ref, v);
  };
  A.abafa = (v) => { A.abafado = v; };
  // posição da faixa de uma camada (trilha de chefe: troca de música quando a atual termina a volta)
  A.faixaInfo = (nome) => { const f = faixa['c_' + nome]; if (!f) return null; try { return { ref: f.ref, t: f.a.currentTime, fim: f.d.loopEnd || f.a.duration || f.d.dur || 0 }; } catch (e) { return null; } };

  // qual região de áudio cada sala usa (pelo cenário, conjunto e clima)
  A.regiaoDaSala = function (room, G) {
    if (!room) return null;
    const ts = (V.TILESET_POR_SALA && V.TILESET_POR_SALA[room.id]) || room.tiles || '';
    if (room.audio) return room.audio;
    if (room.arena) return 'coliseu_duelo';
    if (room.stormRoom && G && G.stormActive) return 'tempestade';
    if (/igreja|catedral/.test(ts)) return 'igreja';
    if (/ferraria/.test(ts) || room.id === 'forja') return 'forja';
    if (/sede_ordem/.test(ts)) return 'ordem_sicarios';
    if (/taverna|casa_cura|mansao|loja|residencia|biblioteca|armazem/.test(ts)) return 'interiores';
    if (/esgoto/.test(ts)) return 'galerias_esgoto';
    if (/^lab|laboratorio|subsolo/.test(ts)) return 'laboratorio';
    if (/caverna|masmorra/.test(ts)) return 'cavernas';
    if (/ruinas/.test(ts)) return 'ruinas';
    if (/fortaleza/.test(ts)) return 'fortaleza';
    const sc = room.scenario;
    if (sc === 14) return 'estrada_verde';
    if (sc === 15 || sc === 16) return 'valfendra';
    if (G && V.mundo && V.mundo.noite(G.S) && room.theme !== 'interior') return 'deserto_noite';
    return 'deserto';
  };
})((window.V = window.V || {}));
