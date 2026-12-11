(function (V) {
  'use strict';
  // Clima visível e audível (SUPERPROMPT 05): chuva, neblina e vento decididos por V.vida.clima
  // (blocos de 5 horas do relógio do jogo, por cenário, determinístico). Só ao ar livre.
  //  - chuva: riscos inclinados pelo vento, presos ao mundo (paralaxe), respingos no chão, céu mais
  //    escuro e som de chuva por cima do ambiente; os moradores sem loja procuram abrigo (vão embora)
  //  - neblina: faixas baixas que derivam devagar e engolem o fundo
  //  - vento: poeira e folhas soltas cruzando a tela, vento mais forte no som
  // Entra e sai em fade (nada troca de um quadro para o outro). Sem filtros por quadro.
  const CV = (V.climaVisual = { k: { chuva: 0, neblina: 0, vento: 0, nuvem: 0, areia: 0, raio: 0 }, atual: 'limpo', flash: 0, proxRaio: 3 });
  // (estados do tempo vivo em src/tempo.js: limpo, nublado, garoa, chuva, tempestade, neblina, vento, areia)
  const W = () => V.W, H = () => V.H;
  const hash = (i) => { let h = (i * 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return (h % 10000) / 10000; };

  CV.update = function (dt, G) {
    const c = (G && G.climaAgora) || 'limpo', alvo = (V.tempo && V.tempo.EFEITO[c]) || (c === 'limpo' ? {} : { [c]: 1 });
    // trocou de sala: o tempo do lugar novo vale na hora (a chuva da rua não entra na casa nem na caverna)
    const sala = G && G.room ? G.room.id : null, troca = sala !== CV._sala; CV._sala = sala;
    if (troca) { CV.flash = 0; CV.trovao = 0; }
    for (const k of ['chuva', 'neblina', 'vento', 'nuvem', 'areia', 'raio']) { const a = alvo[k] || 0, v = CV.k[k]; CV.k[k] = troca ? a : v < a ? Math.min(a, v + dt / 4) : Math.max(a, v - dt / 3); }
    // raios: clarão na tela e trovão um pouco depois
    CV.flash = Math.max(0, CV.flash - dt * 2.5);
    if (CV.k.raio > 0.5 && G.room && G.room.theme !== 'interior') {
      CV.proxRaio -= dt;
      if (CV.proxRaio <= 0) { CV.proxRaio = 4 + Math.random() * 9; CV.flash = 0.75 + Math.random() * 0.25; CV.trovao = 0.3 + Math.random() * 1.2; CV.raioX = Math.random(); }
      if (CV.trovao > 0) { CV.trovao -= dt; if (CV.trovao <= 0) { if (V.audio) V.audio.play('land'); if (G.shake) G.shake(0.25); } }
    }
    const molha = c === 'chuva' || c === 'tempestade' || c === 'areia';
    if (c !== CV.atual) {
      CV.atual = c;
      // abrigo: na chuva, tempestade ou areia os moradores de passagem (abriga: true) vão embora; quem tem papel fica
      if (molha && G.ents) for (const e of G.ents) if (e.kind === 'pessoa' && e.abriga && !e.saindo && G.room && G.room.theme !== 'interior') {
        const s = G.ents.filter((x) => x.kind === 'exit' || x.kind === 'predio').sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
        if (s) { e.saindo = true; e.alvo = s.x; e.somir = true; e.pressa = 1.8; if (V.vida) V.vida.fala(G, e, c === 'areia' ? 'A areia! Para dentro!' : c === 'tempestade' ? 'Tempestade! Para dentro!' : 'Chuva! Para dentro!', 2); }
      }
      if (V.audio.som && (c === 'chuva' || c === 'tempestade' || c === 'garoa')) CV.somChuva = true;
    }
    // som: chuva por cima do ambiente da região
    if (V.audio && V.audio.camada) V.audio.camada('chuva', CV.k.chuva > 0.05 ? (CV.k.chuva > 1.1 ? 'amb/chuva_2' : 'amb/chuva_1') : null, Math.min(1, CV.k.chuva) * 0.8);
    if (V.audio && V.audio.setWind && (CV.k.vento > 0.05 || CV.k.areia > 0.05)) V.audio.setWind(Math.max((G.room && G.room.wind) || 0.1, Math.max(CV.k.vento, CV.k.areia) * 0.9));
  };

  CV.draw = function (ctx, cam, G) {
    if (!G.room || G.room.theme === 'interior') return;      // interior não tem tempo
    const GM = V.graficos ? V.graficos.mult() : 1;   // densidade conforme o modo gráfico
    const kc = CV.k.chuva, kn = CV.k.neblina, kv = CV.k.vento, ku = CV.k.nuvem, ka = CV.k.areia;
    if (kc < 0.01 && kn < 0.01 && kv < 0.01 && ku < 0.01 && ka < 0.01 && CV.flash <= 0) return;
    const t = (G.S && G.S.playtime) || G.time || 0, w = W(), h = H();
    if (ku > 0.01) {        // céu fechado: luz cinza e sem sol (src/ciclo.js também esconde o sol)
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; const m = Math.round(255 - 85 * ku), b = Math.round(255 - 70 * ku);
      ctx.fillStyle = 'rgb(' + m + ',' + m + ',' + b + ')'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, 'rgba(70,74,84,' + (0.35 * ku).toFixed(3) + ')'); g.addColorStop(1, 'rgba(70,74,84,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.5); ctx.restore();
    }
    if (ka > 0.01) {        // tempestade de areia: o ar fica laranja e a areia corre de lado
      ctx.save(); ctx.fillStyle = 'rgba(170,110,50,' + (0.32 * ka).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(225,180,120,' + (0.5 * ka).toFixed(3) + ')'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let i = 0; i < Math.floor(140 * ka * GM); i++) { const y = hash(i * 29) * h, x = ((hash(i * 31) * w * 2 + t * (700 + hash(i) * 400) - cam.x * 0.9) % (w + 120) + w + 120) % (w + 120) - 60; ctx.moveTo(x, y); ctx.lineTo(x - 26 - hash(i * 37) * 22, y + 2); }
      ctx.stroke(); ctx.restore();
    }
    const vento = ((G.room && G.room.wind) || 0.05) + kv * 0.6;
    if (kn > 0.01) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const y0 = h * (0.45 + i * 0.16), dx = ((t * (8 + i * 5) - cam.x * (0.2 + i * 0.15)) % (w * 2) + w * 2) % (w * 2) - w;
        const g = ctx.createLinearGradient(0, y0 - 90, 0, y0 + 90);
        g.addColorStop(0, 'rgba(150,150,160,0)'); g.addColorStop(0.5, 'rgba(150,150,160,' + (0.16 + i * 0.05) * kn + ')'); g.addColorStop(1, 'rgba(150,150,160,0)');
        ctx.fillStyle = g; ctx.fillRect(dx, y0 - 90, w * 2, 180); ctx.fillRect(dx - w * 2, y0 - 90, w * 2, 180);
      }
      ctx.restore();
    }
    if (kc > 0.01) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,18,30,' + 0.22 * kc + ')'; ctx.fillRect(0, 0, w, h);
      const n = Math.floor(170 * kc * GM), incl = 0.25 + vento * 0.8;
      ctx.strokeStyle = 'rgba(175,195,215,0.42)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const vel = 620 + hash(i * 3) * 260, par = 0.6 + hash(i * 7) * 0.5;
        const y = ((hash(i) * h + t * vel) % (h + 40)) - 20;
        const x = (((hash(i * 11) * (w + 200) - cam.x * par + y * incl) % (w + 200)) + w + 200) % (w + 200) - 100;
        const L = 10 + par * 9; ctx.moveTo(x, y); ctx.lineTo(x - incl * L, y - L);
      }
      ctx.stroke();
      // respingos no chão (linha do piso da sala)
      const chao = 10 * V.TILE - cam.y;
      ctx.fillStyle = 'rgba(190,205,220,0.5)';
      for (let i = 0; i < Math.floor(26 * kc * GM); i++) {
        const fase = (t * 2.3 + hash(i * 5)) % 1, x = ((hash(i * 13) * w * 3 - cam.x) % w + w) % w;
        if (fase < 0.25) { const r = fase * 18; ctx.fillRect(x - r, chao - 2 - fase * 6, 2, 2); ctx.fillRect(x + r, chao - 2 - fase * 6, 2, 2); }
      }
      ctx.restore();
    }
    if (kv > 0.01) {
      ctx.save(); ctx.strokeStyle = 'rgba(190,170,130,' + 0.35 * kv + ')'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < Math.floor(40 * kv * GM); i++) {
        const y = hash(i * 17) * h * 0.9 + Math.sin(t * 2 + i) * 6, x = ((hash(i * 19) * w * 2 + t * (380 + hash(i) * 200) - cam.x * 0.8) % (w + 100) + w + 100) % (w + 100) - 50;
        ctx.moveTo(x, y); ctx.lineTo(x - 14 - hash(i * 23) * 10, y + 1);
      }
      ctx.stroke(); ctx.restore();
    }
    if (CV.flash > 0) {     // clarão do raio
      const fm = V.imagem ? V.imagem.flashMul() : 1;   // Clarões reduzidos (aviso de epilepsia fotossensível)
      ctx.save(); ctx.fillStyle = 'rgba(235,240,255,' + (0.55 * CV.flash * CV.flash * fm).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
      if (CV.flash > 0.6 && fm === 1) { const x = (CV.raioX || 0.5) * w; ctx.strokeStyle = 'rgba(245,248,255,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); let y = 0, xx = x; ctx.moveTo(xx, y); while (y < h * 0.45) { y += 18 + hash(Math.floor(y)) * 22; xx += (hash(Math.floor(y * 3)) - 0.5) * 36; ctx.lineTo(xx, y); } ctx.stroke(); }
      ctx.restore();
    }
  };
})((window.V = window.V || {}));
