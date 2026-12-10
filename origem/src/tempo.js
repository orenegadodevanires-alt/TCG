(function (V) {
  'use strict';
  // Tempo (clima) vivo: muda sozinho, de hora em hora, como o clima de verdade (pedido do autor).
  //  - estados: limpo, nublado, garoa, chuva, tempestade (raios e trovões), neblina, vento, tempestade de areia;
  //  - cada região tem o seu clima (deserto quase não chove e tem tempestade de areia; a serra tem neblina e
  //    chuva; Valfendra e a estrada, chuva e garoa; os oásis, neblina de manhã);
  //  - "inteligente": cadeia de Markov (o tempo de agora decide o que pode vir: nublado antes da chuva,
  //    chuva antes da tempestade, vento antes da tempestade de areia), duração de horas, neblina de madrugada
  //    e de manhã, tempestades mais à tarde;
  //  - determinístico pelo dia e pela hora (salvar e carregar dá o mesmo céu) e guardado por região.
  // Interiores não têm tempo. As salas de tempestade da história (stormRoom) continuam com a delas.
  const TP = (V.tempo = {});
  TP.NOMES = { limpo: 'céu limpo', nublado: 'nublado', garoa: 'garoa', chuva: 'chuva', tempestade: 'tempestade', neblina: 'neblina', vento: 'ventania', areia: 'tempestade de areia' };
  TP.ICONE = { limpo: '', nublado: '☁', garoa: '☂', chuva: '☂', tempestade: '⚡', neblina: '≋', vento: '≈', areia: '≈' };
  // o que cada região costuma ter (peso de cada estado)
  TP.REGIOES = {
    deserto: { limpo: 10, nublado: 2.2, vento: 3.5, areia: 1.4, garoa: 0.5, chuva: 0.35, tempestade: 0.25, neblina: 0.4 },
    oasis: { limpo: 8, nublado: 3, vento: 1.5, neblina: 2.2, garoa: 1, chuva: 0.9, tempestade: 0.4, areia: 0.3 },
    serra: { limpo: 5, nublado: 4, neblina: 3, garoa: 1.5, chuva: 2, tempestade: 1.1, vento: 1.5 },
    temperado: { limpo: 7, nublado: 4, garoa: 2, chuva: 2.2, tempestade: 1, neblina: 1.6, vento: 1.2 },
  };
  // o que pode vir depois de cada estado (o tempo não pula de céu limpo para tempestade)
  TP.SEGUE = {
    limpo: { limpo: 3, nublado: 2, vento: 1.5, neblina: 0.8, areia: 0.2 },
    nublado: { nublado: 2, limpo: 1.6, garoa: 1.4, chuva: 1, neblina: 0.6, vento: 0.6 },
    garoa: { garoa: 1.2, nublado: 1.5, chuva: 1.2, limpo: 0.6, neblina: 0.5 },
    chuva: { chuva: 1.4, garoa: 1.2, tempestade: 1, nublado: 1.2 },
    tempestade: { chuva: 2, tempestade: 0.5, nublado: 0.6 },
    neblina: { neblina: 1, limpo: 1.6, nublado: 1.2, garoa: 0.5 },
    vento: { vento: 1.2, limpo: 1.6, areia: 1, nublado: 0.8 },
    areia: { vento: 2, areia: 0.5, limpo: 0.6 },
  };
  TP.DURA = { limpo: [3, 8], nublado: [2, 6], garoa: [1, 4], chuva: [2, 5], tempestade: [1, 3], neblina: [2, 4], vento: [2, 5], areia: [1, 3] };

  TP.regiao = function (room) {
    if (!room) return 'deserto';
    if (room.regiaoClima) return room.regiaoClima;
    const s = room.scenario || 0;
    if (room.theme === 'verde' || (s >= 14 && s <= 16) || s >= 47) return 'temperado';
    if (s === 3 || s === 6) return 'oasis';
    if (s === 9 || s === 11 || s === 12 || (s >= 36 && s <= 46)) return 'serra';
    return 'deserto';
  };
  const hash = (a, b) => { let h = (Math.imul(a | 0, 2654435761) ^ Math.imul((b | 0) + 0x9e37, 40503)) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const SAL = { deserto: 11, oasis: 23, serra: 37, temperado: 53 };
  const sorteia = (pesos, r) => { const ks = Object.keys(pesos); let tot = 0; for (const k of ks) tot += pesos[k]; let x = r * tot; for (const k of ks) { x -= pesos[k]; if (x <= 0) return k; } return ks[ks.length - 1]; };
  // próximo estado: o que costuma seguir este × o clima da região × a hora do dia
  TP.proximo = function (atual, regiao, hora, r) {
    const R = TP.REGIOES[regiao], seg = TP.SEGUE[atual] || TP.SEGUE.limpo, p = {};
    for (const k in seg) {
      if (!R[k]) continue;
      let w = seg[k] * R[k];
      if (k === 'neblina') w *= hora >= 3 && hora < 9 ? 3 : hora >= 11 && hora < 18 ? 0.15 : 0.6;   // neblina é de madrugada e de manhã
      if (k === 'tempestade') w *= hora >= 13 && hora < 20 ? 1.9 : 0.6;                              // tempestade é de tarde
      if (k === 'areia') w *= hora >= 10 && hora < 18 ? 1.5 : 0.5;                                  // a areia sobe com o calor
      p[k] = w;
    }
    return sorteia(Object.keys(p).length ? p : { limpo: 1 }, r);
  };
  // anda o tempo da região até a hora atual (passo de uma hora; no máximo dois dias de uma vez)
  TP.estado = function (G, room) {
    const S = G.S; if (!S.mundo) return 'limpo';
    const reg = TP.regiao(room || G.room), M = (S.mundo.tempo = S.mundo.tempo || {});
    const horaAbs = Math.floor(((S.dia || 1) * 24 * 60 + (S.min || 0)) / 60);
    let t = M[reg];
    if (!t || t.h > horaAbs || horaAbs - t.h > 48) {      // começo (ou volta de muito tempo): começa num estado típico da região e da hora
      const r = hash(horaAbs, SAL[reg]); const st = r < 0.6 ? 'limpo' : sorteia(TP.REGIOES[reg], hash(horaAbs + 7, SAL[reg]));
      t = M[reg] = { e: st, h: horaAbs, ate: horaAbs + 2 + Math.floor(hash(horaAbs + 3, SAL[reg]) * 4) };
    }
    while (t.h < horaAbs) {
      t.h++;
      if (t.h >= t.ate) {
        const novo = TP.proximo(t.e, reg, t.h % 24, hash(t.h, SAL[reg])), d = TP.DURA[novo];
        t.e = novo; t.ate = t.h + d[0] + Math.floor(hash(t.h + 101, SAL[reg]) * (d[1] - d[0] + 1));
      }
    }
    return t.e;
  };
  TP.agora = function (G) {
    if (!G.room || G.room.theme === 'interior' || !G.S) return 'limpo';
    if (G.room.stormRoom) return 'limpo';     // a tempestade de areia da história já está na sala
    return TP.estado(G);
  };
  // o que cada estado mostra (alvos dos efeitos de src/clima_visual.js)
  TP.EFEITO = {
    limpo: {}, nublado: { nuvem: 0.7 }, garoa: { nuvem: 0.55, chuva: 0.4 }, chuva: { nuvem: 0.8, chuva: 1 },
    tempestade: { nuvem: 1, chuva: 1.4, vento: 0.8, raio: 1 }, neblina: { neblina: 1, nuvem: 0.3 }, vento: { vento: 1 }, areia: { areia: 1, vento: 1, nuvem: 0.3 },
  };

  TP.instala = function () {
    if (TP._ok) return; TP._ok = true;
    if (V.vida) V.vida.clima = (G) => TP.agora(G);
    V.estado.on('hora', (G) => {        // aviso quando o tempo vira (só ao ar livre)
      if (!G.room || G.room.theme === 'interior') return;
      const e = TP.agora(G); if (e === TP._ultimo) return; const antes = TP._ultimo; TP._ultimo = e; if (antes == null) return;
      const T = { nublado: 'O céu fecha.', garoa: 'Começa a garoar.', chuva: 'Começa a chover.', tempestade: 'Tempestade! Raios no horizonte.', neblina: 'A neblina sobe.', vento: 'O vento aperta.', areia: 'Tempestade de areia chegando!', limpo: antes === 'neblina' ? 'A neblina se desfaz.' : 'O céu abre.' };
      if (T[e]) G.toast(T[e]);
    });
  };
})((window.V = window.V || {}));
