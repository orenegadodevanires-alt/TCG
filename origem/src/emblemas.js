(function (V) {
  'use strict';
  // Emblemas oficiais dos clãs (diretriz do autor, 13/11). Arte: assets/emblemas/<cla>_ouro|tinta.webp
  // (tools/emblemas.py, a partir dos logos enviados). Regras:
  //  - o emblema é a INSTITUIÇÃO (o clã, a linhagem, a autoridade): vai nos salões, gabinetes, tronos, no Conselho
  //    da Ordem e nas placas de guilda;
  //  - a Bandeira do Sol é o EXÉRCITO DO DESERTO FOZAG (soldados, academia, pátio, armaduras): fica como está.
  //    Nada aqui toca nas salas militares da Fortaleza (fort_*) nem nos estandartes/sprites que já usam o Sol;
  //  - Minaga só aparece como segredo (placa virada para a parede no Arquivo Koani);
  //  - Aron (Guilda O Olho de Ferro) aparece como placa de licença nas armarias.
  const T = V.TILE;
  const CLA = {
    vanires: { pano: '#2b2452', borda: '#c9a35a', nome: 'Clã Vanires' },
    fozag: { pano: '#3b0c10', borda: '#8c1c22', nome: 'Clã Fozag' },
    koani: { pano: '#15161d', borda: '#4a3f6e', nome: 'Clã Koani' },
    boamek: { pano: '#4a1511', borda: '#77706a', nome: 'Clã Boamek' },
    onsep: { pano: '#18291f', borda: '#5d7b52', nome: 'Clã Onsep' },
    vanberk: { pano: '#e6dfcb', borda: '#a88a4a', tinta: true, nome: 'Clã Vanberk' },
    aron: { pano: '#2a2a2f', borda: '#7a7a82', nome: 'Clã Aron' },
    minaga: { pano: '#3a2414', borda: '#6b4b26', nome: '' },
  };
  const EM = (V.emblemas = { CLA });
  const imgs = {};
  EM.img = function (cla, tinta) {
    const k = cla + (tinta ? '_tinta' : '_ouro');
    let i = imgs[k]; if (!i && typeof Image !== 'undefined') { i = imgs[k] = new Image(); i.decoding = 'async'; i.src = 'assets/emblemas/' + k + '.webp'; }
    return i;
  };
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  // o pano é pintado uma vez num canvas e depois desenhado em tiras (ondula como os estandartes)
  const cache = {};
  function pano(cla, h) {
    const k = cla + ':' + h; if (cache[k]) return cache[k];
    const C = CLA[cla], im = EM.img(cla, C.tinta); if (!ok(im) || typeof document === 'undefined') return null;
    const w = Math.round(h * 0.6), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const cauda = Math.round(h * 0.14);
    x.fillStyle = C.pano; x.beginPath(); x.moveTo(0, 4); x.lineTo(w, 4); x.lineTo(w, h); x.lineTo(w / 2, h - cauda); x.lineTo(0, h); x.closePath(); x.fill();
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.fillStyle = g; x.fill();
    x.strokeStyle = C.borda; x.lineWidth = Math.max(2, h / 55); x.stroke();
    x.fillStyle = '#3a2a1a'; x.fillRect(-2, 0, w + 4, 6); x.fillStyle = C.borda; x.fillRect(-2, 0, 5, 7); x.fillRect(w - 3, 0, 5, 7);
    const ew = w * 0.78, eh = ew * im.naturalHeight / im.naturalWidth; x.drawImage(im, (w - ew) / 2, h * 0.14, ew, eh);
    return (cache[k] = c);
  }
  const visivel = (e, cam) => e.x > cam.x - 300 && e.x < cam.x + V.W + 300;
  const K = V.KINDS;
  // emblema: modo 'pano' (estandarte pendurado), 'placa' (escudo na parede), 'piso' (mosaico no chão), 'virada'
  K.emblema = {
    make(d) { return { id: d.id, cla: d.cla, modo: d.modo || 'pano', x: (d.tx + 0.5) * T, y: d.ty * T - (d.sobe || 0) * T, h: d.h || 110, t: Math.random() * 6, w: 2, alfa: d.alfa == null ? 1 : d.alfa }; },
    rect() { return { x: this.x - 1, y: this.y - 1, w: 2, h: 2 }; },
    update(dt) { this.t += dt; },
    draw(ctx, cam) {
      if (!visivel(this, cam)) return;
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), h = this.h;
      ctx.save(); ctx.globalAlpha *= this.alfa;
      if (this.modo === 'pano') {
        const c = pano(this.cla, h); if (!c) { ctx.restore(); return; }
        const n = 7, ph = h / n;
        for (let k = 0; k < n; k++) { const off = k < 1 ? 0 : Math.sin(this.t * 1.5 + k * 0.7) * k * 0.5; ctx.drawImage(c, 0, k * ph, c.width, ph + 1, Math.round(x - c.width / 2 + off), Math.round(y - h + k * ph), c.width, ph + 1); }
      } else if (this.modo === 'placa') {
        const C = CLA[this.cla], im = EM.img(this.cla, false); const w = h * 0.86;
        ctx.fillStyle = '#1c130c'; ctx.strokeStyle = C.borda; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w / 2, y - h * 0.38); ctx.quadraticCurveTo(x + w / 2, y - h * 0.08, x, y); ctx.quadraticCurveTo(x - w / 2, y - h * 0.08, x - w / 2, y - h * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (ok(im)) { const ew = w * 0.7, eh = ew * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, x - ew / 2, y - h + h * 0.1, ew, Math.min(eh, h * 0.72)); }
        const b = 0.1 + Math.sin(this.t * 1.1) * 0.03; ctx.fillStyle = 'rgba(255,220,150,' + b + ')'; ctx.fillRect(x - w / 2, y - h, w, 3);
      } else if (this.modo === 'virada') {    // placa de bronze de costas para a sala: só a borda aparece
        ctx.fillStyle = '#3d2c18'; ctx.fillRect(x - h * 0.4, y - h, h * 0.8, h); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x - h * 0.4, y - h, h * 0.8, h * 0.15);
        ctx.strokeStyle = '#6b4b26'; ctx.lineWidth = 2; ctx.strokeRect(x - h * 0.4, y - h, h * 0.8, h);
      } else if (this.modo === 'piso') {      // os emblemas dos clãs em círculo, embutidos na pedra; Vanires ao centro
        const R = h, ry = h * 0.16;
        ctx.globalAlpha *= 0.55; ctx.strokeStyle = '#a8843e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - 2, R, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, y - 2, R * 0.62, ry * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        const anel = ['fozag', 'boamek', 'onsep', 'koani', 'vanberk'];
        anel.forEach((cl, i) => { const a = Math.PI * (0.15 + i * 0.175), im = EM.img(cl, false); if (!ok(im)) return; const ex = x + Math.cos(a) * R * 0.81 * (i % 2 ? 1 : 1), ey = y - 2 - Math.sin(a) * ry * 0.81 * -1;
          const s = R * 0.26; ctx.drawImage(im, ex - s / 2, ey - s * 0.18, s, s * 0.36); });
        const im = EM.img('vanires', false); if (ok(im)) { const s = R * 0.5; ctx.drawImage(im, x - s / 2, y - 2 - ry * 0.4, s, ry * 0.8); }
      }
      ctx.restore();
    },
  };

  // ---------- onde cada emblema fica (só contextos institucionais) ----------
  const R = V.ROOMS;
  const P = (sala, list) => { if (!R[sala]) return; list.forEach((d, i) => R[sala].entities.push(Object.assign({ type: 'emblema', id: 'em_' + sala + '_' + i, ty: 10 }, d))); };
  const pano2 = (cla, a, b, h, sobe) => [{ cla, tx: a, h: h || 120, sobe: sobe || 2.6 }, { cla, tx: b, h: h || 120, sobe: sobe || 2.6 }];
  P('fz_salao', pano2('fozag', 16, 56, 128));
  P('fz_gabinete', [{ cla: 'fozag', modo: 'placa', tx: 21, h: 64, sobe: 4.2 }]);
  P('bm_salao', pano2('boamek', 16, 52).concat([{ cla: 'boamek', modo: 'placa', tx: 34, h: 70, sobe: 4.6 }]));
  P('bm_patio', [{ cla: 'boamek', tx: 60, h: 150, sobe: 3 }]);
  P('on_salao', pano2('onsep', 15, 52));
  P('cv_salao', pano2('vanires', 24, 48, 136));
  P('cv_trono', pano2('vanires', 15, 39, 150, 3));
  P('cv_esplanada', pano2('vanires', 56, 76, 160, 3.4));
  P('ko_salao', pano2('koani', 8, 52).concat([{ cla: 'koani', modo: 'placa', tx: 30, h: 66, sobe: 4.6 }]));
  P('vb_adro', pano2('vanberk', 54, 67, 150, 3));
  P('vf_catedral', [{ cla: 'vanberk', modo: 'placa', tx: 54, h: 74, sobe: 4.8 }]);
  // Conselho da Ordem: os cinco Generais e a Igreja em volta, a Coroa no alto; no chão, o emblema que reúne os clãs
  P('or_conselho', [{ cla: 'fozag', tx: 20, h: 100, sobe: 3.2 }, { cla: 'boamek', tx: 26, h: 100, sobe: 3.2 }, { cla: 'vanires', modo: 'placa', tx: 36, h: 80, sobe: 5 },
    { cla: 'onsep', tx: 46, h: 100, sobe: 3.2 }, { cla: 'koani', tx: 52, h: 100, sobe: 3.2 }, { cla: 'vanberk', tx: 58, h: 100, sobe: 3.2 }, { cla: 'todos', modo: 'piso', tx: 36, h: 150 }]);
  const ponto = (sala, id, tx, label, linhas, extra) => { if (R[sala]) R[sala].entities.push(Object.assign({ type: 'ponto', id, tx, ty: 10, label, linhas }, extra || {})); };
  ponto('fz_salao', 'em_fz_estandarte', 16, 'Olhar o estandarte', ['Preto e carmesim, a máscara partida ao meio: o emblema da Casa Fozag. O clã, o nome, a linhagem.', 'No pátio, os soldados não usam esta máscara. Usam o Sol.']);
  ponto('or_conselho', 'em_or_piso', 40, 'Olhar o emblema no chão', ['Em pedra embutida no piso, os emblemas dos clãs em círculo, voltados para o centro. No meio, a coroa e a espada dos Vanires.', 'A pedra do centro é a única sem nenhum risco de bota. Ninguém pisa ali.']);
  ponto('bm_salao', 'em_bm_placa', 38, 'Olhar o escudo sobre o trono', ['O martelo em chamas sobre a montanha rachada: o emblema Boamek. A forja e a arena.', 'Embaixo, gravado: "A vitória só existe se o Reino permanecer."']);
  ponto('ko_salao', 'em_ko_placa', 34, 'Olhar o escudo sobre a cadeira', ['A figura encapuzada entre as chamas: o emblema Koani. Não tem rosto. É de propósito.']);
  ponto('on_salao', 'em_on_estandarte', 15, 'Olhar o estandarte', ['O olho fechado entre duas luas: o emblema Onsep. Dizem que ele se abre quando um selo se rompe.']);
  ponto('vb_adro', 'em_vb_estandarte', 54, 'Olhar o estandarte', ['A cruz rachada envolta em fumaça: o emblema Vanberk. A rachadura não é defeito: é o peso que a fé segura.']);
  ponto('cv_salao', 'em_cv_estandarte', 24, 'Olhar o estandarte', ['A coroa sobre a espada em chamas: o emblema Vanires, a Casa do Rei. É o único que aparece em todos os decretos.']);
  // Aron: a Guilda O Olho de Ferro licencia toda armaria do reino
  for (const id in R) {
    const r = R[id]; if (!r.entities.some((e) => e.type === 'pessoa' && /^r[we]_armeiro$/.test(e.id))) continue;
    const dono = r.entities.find((e) => /^r[we]_armeiro$/.test(e.id)), tx = Math.max(3, Math.min((r.w || 30) - 3, (dono.tx || 8) + 4));
    r.entities.push({ type: 'emblema', id: 'em_aron_' + id, cla: 'aron', modo: 'placa', tx, ty: 10, h: 54, sobe: 3.6 });
    r.entities.push({ type: 'ponto', id: 'em_aron_p_' + id, tx, ty: 10, label: 'Ler a placa de ferro', linhas: ['A bigorna em chamas entre duas lâminas: o emblema Aron. "Licença da Guilda O Olho de Ferro."', 'Embaixo, menor: "Toda lâmina vendida neste reino paga o seu dízimo à Guilda."'] });
  }
  // Minaga: segredo. A placa de bronze virada para a parede, atrás da última estante do Arquivo Koani
  if (R.ko_arquivo) {
    R.ko_arquivo.entities.push({ type: 'emblema', id: 'em_minaga_virada', cla: 'minaga', modo: 'virada', tx: 44, ty: 10, h: 38, sobe: 0.2, alfa: 0.9 });
    R.ko_arquivo.entities.push({ type: 'ponto', id: 'ovo_emblema_minaga', tx: 44, ty: 10, label: 'Virar a placa de bronze', uma: true, faz: { flag: 'ovo_emblema_minaga' },
      linhas: ['Atrás da última estante, uma placa de bronze virada para a parede. Do outro lado: um dragão atravessado por uma lança, gasto de tanto ser tocado.', 'Embaixo, o nome do clã foi raspado a faca. Sobrou o "M" e o fim: "...AGA".', 'Os Koani guardam tudo. Até o que ninguém mais pode dizer.'] });
    if (V.OVOS) V.OVOS.push('ovo_emblema_minaga');
  }
  // pré-carrega a arte (pequena) para o primeiro quadro já sair com o pano pintado
  if (typeof Image !== 'undefined') for (const k in CLA) { EM.img(k, false); if (CLA[k].tinta) EM.img(k, true); }
})((window.V = window.V || {}));
