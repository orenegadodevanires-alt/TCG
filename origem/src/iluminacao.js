(function (V) {
  'use strict';
  // Iluminação da noite (pedido do autor, 14/11): "as cidades, vilarejos e casas estão muito escuros à noite".
  //  - POVOADOS (vilarejos, centros, cidades, pátios de fortaleza, aldeias, acampamentos): postes com tocha
  //    espalhados pela rua, acesos do pôr ao nascer do sol, e uma noite mais clara (as luzes da vila clareiam o
  //    céu): o véu de escuridão cai quase pela metade e a cena ganha um tom quente de lamparina.
  //  - CASAS, LOJAS, TAVERNAS E SALÕES: a luz própria de dentro (castiçais, candelabros e tochas) fica forte:
  //    a escuridão fixa desses interiores baixa para no máximo 0,14.
  //  - ÁREAS DE CAÇA E ERMOS: continuam escuros (dá medo, como o autor quer), mas com uma rocha luminosa de vez em
  //    quando, a cada 40 a 55 colunas, para o jogador se orientar.
  // Os postes e rochas nascem no carregamento da sala (semente fixa por sala: sempre no mesmo lugar) e não vão
  // para o salvamento.
  const IL = (V.iluminacao = {});
  const T = V.TILE || 48;
  const RE_POVO = /^(vf_|val_|col_|ef_|aldeia|or_|bm_|cv_|vb_|on_|ko_|fz_|fort_a|tp_acampamento|acampamento|caravana|posto_leste)/;
  const RE_CASA = /^(casa_|vf_(loja|selaria|arsenal|casa_|taverna|cura|residencia|hall|armazem|catedral|ordem|mercado)|ef_|or_|fz_|bm_|cv_|vb_|on_|ko_|rw_v\d_c|re_v\d_c|rw_centro_|re_centro_)/;
  IL.povoado = (R) => !!R && R.theme !== 'interior' && !R.torchMode && (!!(R.rota && /^(vila|centro)$/.test(R.rota.tipo)) || !!R.fortaleza || RE_POVO.test(R.id));
  IL.casa = (R) => !!R && R.theme === 'interior' && !R.torchMode && !R.arena && (!!(R.rota && /^(casa|loja)$/.test(R.rota.tipo)) || RE_CASA.test(R.id));
  IL.ermo = (R) => !!R && (R.theme !== 'interior' || !!(V.mapasGrandes && V.mapasGrandes.ehCaca(R))) && !R.torchMode && !IL.povoado(R) && R.w >= 30;   // cavernas de caça também
  // Instalação (casa, loja, salão, castelo, fortaleza, palácio, vila ou cidade): lugar de gente, onde monstro não
  // anda solto (pedido do autor, 14/11). Masmorra é a exceção: porão escuro, esgoto, cripta, mina, caverna,
  // laboratório, ruína e as áreas de caça.
  const RE_MASMORRA = /^(caverna_|campo_oculto|galerias|cisterna|sub_|lab_|ruinas_|vf_esgoto|c1_toca|c2_mina|c2_acampamento|om_nucleo|tc_r|camara_campo|fort_drenagem|fort_d|celeiro|re_espelho|mc_)/;
  IL.masmorra = (R) => !!R && (RE_MASMORRA.test(R.id) || /porao|cripta|masmorra|esgoto|mina|toca|fosso|jaula/.test(R.id) || !!(V.mapasGrandes && V.mapasGrandes.ehCaca(R)));
  // campo aberto (a lavoura da fazenda, a caravana destruída no deserto) não é instalação: é onde a história solta bicho
  IL.instalacao = (R) => !!R && !IL.masmorra(R) && !/^(caravana|ef_fazenda)$/.test(R.id) && (R.theme === 'interior' || IL.povoado(R) || /^(vf_|or_|fort_)/.test(R.id));
  V.instalacao = IL.instalacao;
  IL.noite = (G) => !!(V.ciclo && V.ciclo.estado && V.ciclo.estado(G.S).escuro > 0.06);

  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (seed) => { let s = seed || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  // ---------- poste com tocha (rua) ----------
  const KINDS = V.KINDS;
  KINDS.poste_tocha = {
    make(d) { return { id: d.id, x: (d.tx + 0.5) * T, y: d.ty * T, t: (d.tx * 1.7) % 6, alt: d.alt || 112, aceso: true }; },
    update(dt, G) { this.t += dt; this.aceso = IL.noite(G || V.game); },
    draw(ctx, cam) {
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), a = this.alt;
      ctx.fillStyle = '#1b130d'; ctx.fillRect(x - 7, y - 6, 14, 6);                  // base de pedra
      ctx.fillStyle = '#2c1f15'; ctx.fillRect(x - 3, y - a, 6, a - 4);               // haste
      ctx.fillStyle = 'rgba(255,220,170,0.08)'; ctx.fillRect(x - 3, y - a, 2, a - 4);
      ctx.fillStyle = '#18110c'; ctx.fillRect(x - 9, y - a - 2, 18, 5);              // braçadeira
      if (this.aceso) V.art.drawTorch(ctx, x, y - a + 6, this.t, 'poste');
      else { ctx.fillStyle = '#120d09'; ctx.fillRect(x - 4, y - a - 10, 8, 9); }      // de dia: a tocha apagada
    },
  };
  // ---------- rocha luminosa (ermos e áreas de caça) ----------
  KINDS.pedra_luz = {
    make(d) { return { id: d.id, x: (d.tx + 0.5) * T, y: d.ty * T, t: (d.tx * 2.3) % 9, cor: d.cor || '120,215,255', k: 1, larg: d.larg || 30 }; },
    update(dt) { this.t += dt; this.k = 0.82 + Math.sin(this.t * 1.3) * 0.12 + Math.sin(this.t * 3.7) * 0.04; },
    draw(ctx, cam) {
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), w = this.larg;
      ctx.fillStyle = '#1d1a1c'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.7, y - w * 0.7); ctx.lineTo(x - w * 0.2, y - w * 1.05); ctx.lineTo(x + w * 0.45, y - w * 0.85); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.moveTo(x - w * 0.7, y - w * 0.7); ctx.lineTo(x - w * 0.2, y - w * 1.05); ctx.lineTo(x - w * 0.1, y - w * 0.5); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const c = this.cor, k = this.k;
      ctx.strokeStyle = 'rgba(' + c + ',' + (0.9 * k).toFixed(3) + ')'; ctx.lineWidth = 3;   // veios que brilham
      ctx.beginPath(); ctx.moveTo(x - w * 0.55, y - 4); ctx.lineTo(x - w * 0.25, y - w * 0.6); ctx.lineTo(x + w * 0.05, y - w * 0.35); ctx.lineTo(x + w * 0.4, y - w * 0.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - w * 0.1, y - 2); ctx.lineTo(x + w * 0.15, y - w * 0.45); ctx.stroke();
      for (const [dx, dh] of [[-0.35, 0.55], [0.1, 0.75], [0.35, 0.5]]) { ctx.fillStyle = 'rgba(' + c + ',' + (0.55 * k).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(x + w * dx - 4, y - w * 0.3); ctx.lineTo(x + w * dx, y - w * (0.3 + dh)); ctx.lineTo(x + w * dx + 4, y - w * 0.3); ctx.closePath(); ctx.fill(); }   // cristais
      for (const [dx, dy, s] of [[-0.3, -0.75, 3.5], [0.2, -0.9, 3], [0.5, -0.4, 2.5]].map(([a, b, r]) => [a, b * w, r])) { ctx.fillStyle = 'rgba(' + c + ',' + (0.9 * k).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x + w * dx, y + dy, s, 0, 7); ctx.fill(); }
      ctx.restore();
    },
  };

  // ---------- onde cabem ----------
  const chaoLivre = (R, tx) => R.grid[10] && R.grid[10][tx] === 1 && [9, 8, 7, 6].every((y) => R.grid[y] && R.grid[y][tx] === 0);
  const ocupado = (G, R, tx, raio) => {
    for (const d of R.entities) { if (d.tx == null) continue; if (Math.abs(d.tx - tx) < raio && (d.to || /door|exit|predio|npc|shop|loja|fachada|fogueira|cooking|sign|placa|ponto|quadro/.test(d.type || ''))) return true; }
    for (const e of G.ents) if (e.x != null && (e.kind === 'tocha' || e.kind === 'fogueira' || e.kind === 'castical' || e.kind === 'poste_tocha' || e.kind === 'cooking') && Math.abs(e.x / T - tx) < 5) return true;
    return false;
  };
  IL.povoa = function (G) {
    const R = G.room; if (!R || !R.grid) return;
    if (IL.casa(R)) { if (R._dark0 == null) R._dark0 = R.dark || 0; R.dark = Math.min(R._dark0, 0.14); return; }
    const rand = rnd(h32('luz:' + R.id));
    if (IL.povoado(R)) {
      let n = 0;
      for (let tx = 5 + Math.floor(rand() * 4); tx < R.w - 4; tx += 9 + Math.floor(rand() * 4)) {
        let x = tx; for (let k = 0; k < 4 && (!chaoLivre(R, x) || ocupado(G, R, x, 2.5)); k++) x += k % 2 ? -k : k;
        if (!chaoLivre(R, x) || ocupado(G, R, x, 2.5)) continue;
        const e = V.makeEntity({ type: 'poste_tocha', id: 'pt_' + R.id + '_' + x, tx: x, ty: 10, alt: 104 + Math.floor(rand() * 16) }, G); if (e) { G.ents.push(e); n++; }
      }
      IL.ultimos = n; return;
    }
    if (IL.ermo(R)) {
      const deserto = /duna|desf|prov|campo|tp_|c1_|ruinas|caravana|areia/.test(R.id) || /deserto|areia/.test(R.theme || '');
      let n = 0;
      for (let tx = 18 + Math.floor(rand() * 14); tx < R.w - 6; tx += 40 + Math.floor(rand() * 16)) {
        let x = tx; for (let k = 0; k < 6 && (!chaoLivre(R, x) || ocupado(G, R, x, 3)); k++) x += k % 2 ? -k : k;
        if (!chaoLivre(R, x) || ocupado(G, R, x, 3)) continue;
        const e = V.makeEntity({ type: 'pedra_luz', id: 'pl_' + R.id + '_' + x, tx: x, ty: 10, cor: deserto ? '255,175,90' : '120,215,255', larg: 36 + Math.floor(rand() * 16) }, G); if (e) { G.ents.push(e); n++; }
      }
      // tochas de trilha (19/11, pedido do autor: "precisa ter tochas para a gente conseguir andar pelo mapa"): a cada
      // 20 a 27 colunas ao ar livre, acesas do pôr ao nascer do sol. Cavernas e salas de tocha continuam no escuro.
      if (R.theme !== 'interior') for (let tx = 9 + Math.floor(rand() * 8); tx < R.w - 5; tx += 20 + Math.floor(rand() * 8)) {
        let x = tx; for (let k = 0; k < 6 && (!chaoLivre(R, x) || ocupado(G, R, x, 2.5) || G.ents.some((q) => q.kind === 'pedra_luz' && Math.abs(q.x / T - x) < 6)); k++) x += k % 2 ? -k : k;
        if (!chaoLivre(R, x) || ocupado(G, R, x, 2.5) || G.ents.some((q) => q.kind === 'pedra_luz' && Math.abs(q.x / T - x) < 6)) continue;
        const e = V.makeEntity({ type: 'poste_tocha', id: 'ptr_' + R.id + '_' + x, tx: x, ty: 10, alt: 92 + Math.floor(rand() * 14), trilha: true }, G); if (e) { G.ents.push(e); n++; }
      }
      IL.ultimos = n;
    }
  };

  IL.instala = function () {
    const G = V.game; if (!G || IL._ok) return; IL._ok = true;
    const lr = G.loadRoom; G.loadRoom = function () { const r = lr.apply(this, arguments); try { IL.povoa(G); } catch (e) { console.error(e); } return r; };
    // as luzes novas entram no sistema de luz
    const ga = V.fx.gatherLights; V.fx.gatherLights = function (G2, cam) {
      const L = ga.apply(this, arguments);
      for (const e of G2.ents) {
        if (e.x < cam.x - 420 || e.x > cam.x + V.W + 420) continue;
        if (e.kind === 'poste_tocha' && e.aceso) L.push({ x: e.x, y: e.y - e.alt + 2, r: 330 * (1 + V.fx.flick * 1.1), s: 0.97, c: '255,168,72', fl: 1 });
        else if (e.kind === 'pedra_luz') L.push({ x: e.x, y: e.y - 24, r: 330 * e.k, s: 0.97 * e.k, c: e.cor, fl: 0 });
      }
      return L;
    };
    // a noite das vilas e cidades é mais clara: as luzes acesas clareiam o céu e as ruas
    const C = V.ciclo; if (C && C.escuro) {
      const es = C.escuro; C.escuro = function (G2) { const v = es.apply(this, arguments); return IL.povoado(G2 && G2.room) ? v * 0.4 - 0.06 : v; };
      const gr = C.grade; C.grade = function (ctx, cam, G2) {
        gr.apply(this, arguments);
        if (!IL.povoado(G2 && G2.room)) return;
        const e = C.estado(G2.S), k = Math.max(0, Math.min(1, (e.escuro - 0.05) / 0.25)); if (k <= 0) return;
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(130,104,76,' + (0.2 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, V.W, V.H); ctx.restore();
      };
    }
  };
})((window.V = window.V || {}));
