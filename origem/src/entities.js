(function (V) {
  'use strict';
  // Objetos de sala. Cada entidade tem update/draw e, se interativa, prompt + interact.
  // Convenção de posição: centro = (tx + 0.5) * TILE; chão em ty * TILE (itens, estacas, fogueira, NPCs, sinais).
  // zone/exit/spikes usam tx,ty como canto superior esquerdo e w,h em tiles.
  const T = V.TILE;
  const cx = (d) => (d.tx + 0.5) * T;

  V.NPCS = {
    blade_jovem: { actor: 'blade', ah: 78, name: 'Blade', h: 62, skin: '#d9b08c', hair: '#0a0a12', tunic: '#232634', pants: '#17171f', boots: '#0e0e12', belt: '#5a5a6a' },
    blade: { actor: 'blade', name: 'Blade', h: 100, skin: '#d9b08c', hair: '#0a0a12', tunic: '#232634', pants: '#17171f', boots: '#0e0e12', belt: '#5a5a6a' },
    soldado: { spr: 'recruta', name: 'Soldado Fozag', h: 98, skin: '#a98a72', hair: '#1a1410', tunic: '#3a3d48', pants: '#22242b', boots: '#14120f', belt: '#6a6a74' },
    comerciante: { spr: 'carroceiro', filtro: 'hue-rotate(-18deg) saturate(1.15) brightness(0.92)', esc: 1.04, name: 'Oram', h: 90, skin: '#c49a74', hair: '#5a4a3a', tunic: '#6a4a2a', pants: '#2f2a24', boots: '#1a1410', belt: '#8a6a3a' },
    cacadora: { spr: 'mulher_jarra', filtro: 'hue-rotate(55deg) saturate(0.7) brightness(0.85)', name: 'Marga', h: 88, skin: '#a8785a', hair: '#3a2a22', tunic: '#4a5a3a', pants: '#2a2c22', boots: '#1a1410', belt: '#6a5a3a' },
    civil: { spr: 'ferramenteiro', name: 'Ivo', h: 100, skin: '#c8a888', hair: '#6a6a6a', tunic: '#7a6a58', pants: '#3a342c', boots: '#1a1410', belt: '#5a4a3a' },
    oficial: { spr: 'lamina', name: 'Oficial Fozag', h: 100, skin: '#a98a72', hair: '#1a1410', tunic: '#4a2a2a', pants: '#22242b', boots: '#14120f', belt: '#9a8a5a' },
    mestre: { spr: 'comandante', name: 'Mestre Fozag', h: 112, skin: '#9a7a62', hair: '#101010', tunic: '#241818', pants: '#1a1a1e', boots: '#0e0c0a', belt: '#7a2a2a' },
    ferreiro: { spr: 'fazendeiro', filtro: 'sepia(0.45) brightness(0.72) contrast(1.1)', esc: 1.06, name: 'Ferreiro Qadir', h: 98, skin: '#9a6a48', hair: '#1a1410', tunic: '#3a2a22', pants: '#2a241e', boots: '#14100c', belt: '#6a4a2a' },
    fazendeiro: { spr: 'fazendeiro', name: 'Teodor', h: 100 },
    carroceiro: { spr: 'carroceiro', name: 'Bento', h: 90 },
    menina: { spr: 'menina', name: 'Lia', h: 80 },
    menino: { spr: 'menino', name: 'Joren', h: 86 },
    herbalista: { spr: 'herbalista', name: 'Velho Haddad', h: 98 },
    mulher_jarra: { spr: 'mulher_jarra', name: 'Nahla', h: 98 },
    elysia: { actor: 'elysia', name: 'Elysia Onsep', h: 90, skin: '#d8b896', hair: '#2a5a3a', tunic: '#2e5a3e', pants: '#1c2a22', boots: '#14120f', belt: '#9ad6a0' },
    liam: { actor: 'liam', name: 'Liam Vanires', h: 112, skin: '#d6b494', hair: '#6a5030', tunic: '#7a6a4a', pants: '#3a342c', boots: '#1a1410', belt: '#c8b070' },
    gareth: { actor: 'gareth', name: 'Gareth Aron', h: 108, skin: '#c49a74', hair: '#3a2a1a', tunic: '#5a4a2a', pants: '#2a241e', boots: '#14100c', belt: '#e8d040' },
    isis: { actor: 'isis', name: 'Isis Boamek', h: 92, skin: '#c8a888', hair: '#3a0a1a', tunic: '#5a1a2e', pants: '#241420', boots: '#120c10', belt: '#8a2040' },
    draven: { actor: 'draven', name: 'Draven Boamek', h: 106, skin: '#c8a888', hair: '#0a0a10', tunic: '#16141c', pants: '#0e0c12', boots: '#0a0810', belt: '#3a3446' },
    kael: { actor: 'kael', name: 'Kael', h: 98, ah: 104, skin: '#d6b494', hair: '#15101c', tunic: '#2a2038', pants: '#18141f', boots: '#0e0c12', belt: '#5a3a7a' },
    rayden: { actor: 'rayden', name: 'Rayden', h: 92, ah: 100, skin: '#b98a63', hair: '#2a1c14', tunic: '#5a3a2c', pants: '#2f2a24', boots: '#1a1410', belt: '#8a6a3a' },
  };

  // ícones da arte do autor por item (conjunto, nome)
  const ICONS = { pao: ['comida', 'pao'], carne: ['monstro', '01'], carne_assada: ['comida', 'espetinho'], cacto: ['ervas', 'planta'], agua: ['comida', 'marmita'],
    peixe_defumado: ['comida', 'peixe'], nozes: ['comida', 'nozes'], frutas_secas: ['comida', 'frutas'], raiz_assada: ['comida', 'raiz'],
    chave_fozag: ['chaves', 'mestra'], garra: ['monstro', '15'], engrenagem: ['chaves', 'mecanica'], osso: ['ingredientes', '02'] };
  V.ITEM_ICONS = ICONS;
  // ícone de qualquer item (usa os ícones existentes e desenha lâminas para armas)
  V.drawItem = function (ctx, id, x, y, s) {
    s = s || 30;
    const def = V.itemDef(id) || {};
    if (V.isWeapon(id)) {
      const w = V.WEAPONS[id];
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.7);
      const L = s * (w.kind === 'sword' ? 1.0 : 0.62);
      ctx.fillStyle = w.color; ctx.beginPath();
      if (w.kind === 'sword') { ctx.moveTo(-L / 2, -2.5); ctx.lineTo(L / 2 - 4, -2); ctx.lineTo(L / 2 + 4, 0); ctx.lineTo(L / 2 - 4, 2.5); ctx.lineTo(-L / 2, 2.5); }
      else { ctx.moveTo(-L / 2, -3); ctx.lineTo(L / 2 - 6, -2.5); ctx.lineTo(L / 2 + 4, 0); ctx.lineTo(L / 2 - 6, 2.5); ctx.lineTo(-L / 2, 3); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-L / 2 - 8, -3, 9, 6);
      if (w.kind === 'sword') { ctx.fillStyle = '#7a6a48'; ctx.fillRect(-L / 2 + 1, -6, 3, 12); }
      ctx.restore(); return;
    }
    if (id === 'bolsa') return V.art.drawIcon(ctx, 'bag', x, y, s);
    const ic = ICONS[id]; if (ic && V.art.propIcon(ctx, ic[0], ic[1], x, y, s * 1.15)) return;   // ícones pintados pelo autor
    if (id === 'pao') {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#9a6a38'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.26, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6a431f'; ctx.lineWidth = 2; for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(k - 2, -5); ctx.lineTo(k + 2, 5); ctx.stroke(); } ctx.restore(); return;
    }
    if (def.type === 'food') return V.art.drawIcon(ctx, 'meat', x, y, s);
    if (def.type === 'water') return V.art.drawIcon(ctx, 'water', x, y, s);
    if (def.type === 'key') return V.art.drawIcon(ctx, 'key', x, y, s);
    if (def.type === 'doc') return V.art.drawIcon(ctx, 'doc', x, y, s);
    V.art.drawIcon(ctx, 'doc', x, y, s);
  };

  const KINDS = {};
  V.KINDS = KINDS;      // outros módulos registram tipos novos (src/entidades2.js)

  // ---------- item ----------
  KINDS.item = {
    make(d, G) {
      return { def: d, id: d.id, item: d.item, label: d.label || (V.itemDef(d.item) || {}).name || d.item, doc: d.doc, step: d.step, onPick: d.onPick, story: d.story,
        x: cx(d), y: d.ty * T, w: 32, h: 32, bob: Math.random() * 6 };
    },
    rect() { return { x: this.x - 16, y: this.y - 34, w: 32, h: 34 }; },
    prompt(G) { return 'Pegar: ' + this.label; },
    interact(G) {
      // item solto por uma criatura é efêmero: não entra no salvamento (o id é aleatório)
      if (G.pickup(this.item, this)) { if (!this.drop) G.S.picked[this.id] = true; this.gone = true; if (this.onPick && V.EVENTS[this.onPick]) V.EVENTS[this.onPick](G, this); }
    },
    update(dt) { this.bob += dt * 3; },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y - 18 + Math.sin(this.bob) * 2;
      if (!V.art.drawGlow(ctx, x, y, 58, this.bob / 3)) {
        const g = ctx.createRadialGradient(x, y, 2, x, y, 26);
        g.addColorStop(0, 'rgba(255,220,140,0.28)'); g.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 28, y - 28, 56, 56);
      }
      V.drawItem(ctx, this.item, x, y, 30);
    },
  };

  // ---------- quebrável (vaso / caixote): um golpe quebra, solta o que guarda; o estado fica salvo ----------
  KINDS.quebravel = {
    make(d, G) {
      const broken = !!G.S.picked[d.id];
      return { id: d.id, prop: d.prop || 'vaso', loot: d.loot, x: cx(d), y: d.ty * T, h: d.h || (d.prop === 'caixote' ? 44 : 46), st: broken ? 2 : 0, bt: broken ? 9 : 0, t: Math.random() * 5, face: d.face || 1 };
    },
    rect() { return { x: this.x - this.h * 0.38, y: this.y - this.h, w: this.h * 0.76, h: this.h }; },
    hit(G) {
      if (this.st) return false;
      this.st = 1; this.bt = 0; G.S.picked[this.id] = true; V.audio.play(this.prop === 'caixote' ? 'land' : 'hit'); G.shake(0.08);
      V.fx.emit('dust', this.x, this.y - 10, { n: 8, spread: 22, c: this.prop === 'caixote' ? '110,80,50' : '150,110,80' });
      // o que estava dentro vai direto para Zero, com aviso claro; só cai no chão se a bolsa estiver cheia
      const nome = this.prop === 'caixote' ? 'No caixote' : 'No vaso';
      let loot = this.loot;
      if (!loot) { let h = 0; for (const c of this.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; loot = h % 3 ? 'ouro' : null; }
      if (loot === 'ouro') {
        let h = 7; for (const c of this.id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
        const n = 2 + (h % 7); G.S.gold = (G.S.gold || 0) + n; V.audio.play('pickup'); G.toast(nome + ': ' + n + ' moedas');
        V.fx.emit('spark', this.x, this.y - 20, { n: 6, c: '255,210,90' });
      } else if (loot) {
        const def = V.itemDef(loot), S = G.S, livres = G.slots() - S.inv.length;
        // a bolsa nunca enche de pão de vaso: com pouco espaço, Zero come ou bebe ali mesmo
        if (def && (def.type === 'food' || def.type === 'water') && livres < 2) {
          if (def.type === 'water') S.thirst = Math.min(100, S.thirst + (def.water || 35)); else S.hunger = Math.min(100, S.hunger + (def.food || 15));
          V.audio.play('pickup'); G.toast(nome + ': ' + def.name + ' (' + (def.type === 'water' ? 'bebeu' : 'comeu') + ' na hora)');
        } else if (def && G.giveItem(loot, true)) { V.audio.play('pickup'); G.toast(nome + ': ' + def.name); V.fx.emit('spark', this.x, this.y - 20, { n: 5, c: '255,220,150' }); }
        else { const it = V.makeEntity({ type: 'item', id: this.id + '_l', item: loot, tx: 0, ty: 0 }, G); it.x = this.x + 6; it.y = this.y; it.drop = true; G.ents.push(it); }
      } else G.toast(nome + ': só poeira e cacos.');
      return true;
    },
    update(dt) { this.t += dt; if (this.st === 1) { this.bt += dt; if (this.bt > 0.16) this.st = 2; } },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      if (!V.art.drawProp(ctx, this.prop, x, y, this.st === 2 ? this.h * 0.62 : this.h, { i: this.st, face: this.face })) { ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 16, y - this.h, 32, this.h); }
    },
  };

  // ---------- cenário: objeto desenhado (carroça, tenda, barril, cadáver...); 'loot' vira "Revistar" com brilho ----------
  KINDS.deco = {
    make(d, G) { return { id: d.id, prop: d.prop, x: cx(d) + (d.ox || 0), y: d.ty * T + (d.oy || 0), h: d.h || 80, face: d.face || 1, loot: d.loot && !G.S.picked[d.id] ? d.loot : null, t: Math.random() * 4, back: d.back !== false, alpha: d.alpha }; },
    rect() { return { x: this.x - 30, y: this.y - 40, w: 60, h: 44 }; },
    prompt() { return this.loot ? 'Revistar' : null; },
    interact(G) {
      if (!this.loot) return;
      if (G.giveItem(this.loot)) { G.S.picked[this.id] = true; G.toast('Encontrou: ' + V.itemDef(this.loot).name); this.loot = null; }
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      // corpo no chão (pedido do autor, 14/11): tamanho de adulto, recortado sem a areia do desenho, com sombra própria
      if (this.prop === 'cadaver' || this.prop === 'empalado') {
        const pd = V.PROPS && V.PROPS[this.prop], larg = pd && pd.w ? this.h * pd.w / pd.h : this.h;
        const sy = this.prop === 'cadaver' ? y + this.h * 0.2 : y - 2;
        const rx = this.prop === 'cadaver' ? larg * 0.5 : larg * 0.3, g = ctx.createRadialGradient(x, sy, 2, x, sy, rx);
        g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.7, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, sy, rx, 12, 0, 0, 7); ctx.fill(); ctx.restore();
      }
      if (this.prop === 'cadaver') {
        // 19/11 (relato do autor: "o soldado continua flutuando"): a arte é um corpo recostado, sem nada atrás. Agora
        // ele fica deitado por inteiro no chão: tomba as costas para trás e afunda na faixa do chão que aparece na
        // frente da linha de andar. É só desenho, sem colisão: Zero passa por cima.
        ctx.save(); ctx.translate(x, y + this.h * 0.24); ctx.rotate(this.face * 0.3);
        V.art.drawProp(ctx, this.prop, 0, 0, this.h, { face: this.face, alpha: this.alpha }); ctx.restore();
      } else V.art.drawProp(ctx, this.prop, x, y, this.h, { face: this.face, alpha: this.alpha });
      if (this.loot) V.art.drawGlow(ctx, x, y - this.h * 0.35, 54, this.t);
    },
  };

  // ---------- água ----------
  KINDS.water = {
    make(d) { return { id: d.id, label: d.label || 'Água', x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 50, y: this.y - 40, w: 100, h: 44 }; },
    prompt() { return 'Beber água'; },
    interact(G) {
      if (G.S.thirst >= 99) { G.toast('Sem sede.'); return; }
      G.S.thirst = 100; V.audio.play('pickup'); G.toast('Sede saciada.');
      if (!G.S.flags.bebeu) { G.S.flags.bebeu = true; G.advance(4); }
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) {
      const x = this.x - cam.x, y = this.y - cam.y;
      // a água tem a forma do que ela é: poço, barril, cisterna de pedra, bica na parede; só poça é poça
      const L = this.label || '';
      if (/^Poço/.test(L) && V.cenario && V.cenario.passagem(ctx, { forma: 'poco', x: this.x, y: this.y, t: this.t, to: true }, x, y, G)) return;
      if (/^Barril/.test(L)) { V.art.drawBarril(ctx, x, y, this.t); return; }
      if (/^(Cisterna|Bica)/.test(L) && V.cenario && V.cenario.bloco) {
        const w = 92, h = 34;
        V.cenario.bloco(ctx, this.x - w / 2, this.y - h, w, h, cam);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(Math.round(x - w / 2 + 8), Math.round(y - h + 2), w - 16, 6);
        ctx.fillStyle = 'rgba(70,100,110,' + (0.55 + Math.sin(this.t * 2) * 0.05) + ')'; ctx.fillRect(Math.round(x - w / 2 + 8), Math.round(y - h + 4), w - 16, 3);
        if (/^Bica/.test(L)) {      // cano saindo da parede, pingando
          ctx.fillStyle = '#2a2622'; ctx.fillRect(Math.round(x - 6), Math.round(y - h - 64), 10, 36); ctx.fillRect(Math.round(x - 6), Math.round(y - h - 34), 22, 8);
          const gy = ((this.t * 90) % 26); ctx.fillStyle = 'rgba(150,180,190,0.7)'; ctx.fillRect(Math.round(x + 12), Math.round(y - h - 26 + gy), 2, 4);
        }
        return;
      }
      // poça com a água animada das peças do autor: os quadros entram recortados na forma da poça
      const Q = V.TILESETS && V.TILESETS._comum && V.TILESETS._comum.agua;
      const q = Q && Q[Math.floor(this.t * 7) % Q.length];
      if (q && q.img && q.img.naturalWidth) {
        ctx.save();
        ctx.fillStyle = 'rgba(8,6,5,0.7)'; ctx.beginPath(); ctx.ellipse(x, y - 2, 52, 10, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, y - 3, 47, 8, 0, 0, 7); ctx.clip();
        ctx.drawImage(q.img, 0, 0, q.w, q.h * 0.5, x - 50, y - 12, 100, 18);
        ctx.fillStyle = 'rgba(150,190,210,' + (0.1 + Math.sin(this.t * 2) * 0.05) + ')'; ctx.fillRect(x - 50, y - 12, 100, 4);
        ctx.restore();
        return;
      }
      ctx.fillStyle = '#1d3340'; ctx.beginPath(); ctx.ellipse(x, y - 3, 46, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(120,170,200,0.35)'; ctx.beginPath(); ctx.ellipse(x - 6 + Math.sin(this.t * 2) * 4, y - 4, 20, 3, 0, 0, 7); ctx.fill();
    },
  };

  // ---------- pegadas (decoração) ----------
  KINDS.tracks = {
    make(d) { return { x: d.tx * T, y: d.ty * T, w: d.w * T }; },
    update() {},
    draw(ctx, cam) {
      ctx.fillStyle = 'rgba(20,12,6,0.55)';
      for (let i = 0; i < this.w / 28; i++) {
        const px = this.x - cam.x + i * 28 + 8, py = this.y - cam.y - 2 - (i % 2) * 5;
        ctx.beginPath(); ctx.ellipse(px, py, 9, 4, 0, 0, 7); ctx.fill();
        for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.ellipse(px + 11, py + k * 0.5, 3, 2, 0, 0, 7); ctx.fill(); }
      }
    },
  };

  // ---------- espinhos ----------
  KINDS.spikes = {
    make(d) { return { x: d.tx * T, y: d.ty * T, w: d.w * T }; },
    hit() { return { x: this.x + 8, y: this.y - 24, w: this.w - 16, h: 24 }; },
    update(dt, G) {
      const P = G.player;
      if (P.dead || G.frozen()) return;
      if (V.overlap(P.rect(), this.hit())) P.take(G, V.BALANCE.spikes.dmg, this.x + this.w / 2, { knock: 200, up: -360 });
    },
    draw(ctx, cam) { V.art.drawSpikes(ctx, this.x - cam.x, this.y - cam.y, this.w); },
  };

  // ---------- zona de evento ----------
  KINDS.zone = {
    make(d) { return { id: d.id, event: d.event, once: d.once, requires: d.requires, x: d.tx * T, y: d.ty * T, w: d.w * T, h: d.h * T }; },
    update(dt, G) {
      if (G.frozen() || G.player.dead) return;
      const key = 'ev_' + this.id;
      if (this.once && G.S.flags[key]) return;
      if (this.requires && !G.S.flags[this.requires]) return;
      const dentro = V.overlap(G.player.rect(), this.rect());
      if (dentro && !this.dentro && V.estado) V.estado.emite(G, 'zona', { id: this.id });   // missões: chegar a um lugar
      this.dentro = dentro;
      if (dentro && this.event) {
        G.S.flags[key] = true;
        const n0 = G.ents.length;
        if (V.EVENTS[this.event]) V.EVENTS[this.event](G, this);
        for (let i = n0; i < G.ents.length; i++) if (G.ents[i].type === 'enemy') G.ents[i]._zona = key;   // encontro desta zona
      }
    },
    draw() {},
  };

  // ---------- saída / transição ----------
  // ---------- passagem (saída da sala) ----------
  // Como em Resident Evil: o fim da sala é parede; para seguir, Zero entra na passagem (↑ ou E).
  // A passagem é desenhada como o que ela é no lugar: um portal de pedra, a boca de um túnel,
  // uma porta no fim do corredor. Ela diz para onde leva.
  KINDS.exit = {
    make(d, G) {
      const room = G && G.room;
      return { to: d.to, spawn: d.spawn, requires: d.requires, se: d.se, msg: d.msg || d.texto, event: d.event, label: d.label, lado: room && d.tx < room.w / 2 ? -1 : 1,
        x: d.tx * T - 10, y: d.ty * T, w: d.w * T + 20, h: d.h * T, cx: (d.tx + d.w / 2) * T, msgT: 0, t: 0 };
    },
    rect() { return { x: this.x - 24, y: this.y, w: this.w + 48, h: this.h }; },
    destino() { const R = V.ROOMS[this.to]; return this.label || (R ? R.name : this.to); },
    // fechada: falta a flag (requires) ou a condição de história (se: { passoMin, flag... }, como nas missões)
    fechada(G) { return (this.requires && !G.S.flags[this.requires]) || (this.se && V.cond && !V.cond(G, this.se)); },
    prompt(G) {
      if (this.event) return null;
      if (this.fechada(G)) return 'Seguir: ' + this.destino() + ' (ainda não)';
      return 'Seguir: ' + this.destino();
    },
    interact(G) {
      if (this.event) return;
      if (this.fechada(G)) { G.toast(this.msg || 'Ainda não. Há algo a descobrir aqui antes.'); return; }
      V.audio.play('step'); G.changeRoom(this.to, this.spawn);
    },
    update(dt, G) {
      this.t += dt; this.msgT = Math.max(0, this.msgT - dt);
      if (G.frozen() || G.player.dead) return;
      const encosta = V.overlap(G.player.rect(), { x: this.x, y: this.y, w: this.w, h: this.h });
      if (V.autoPassagem && !this.event && !(G.player.hurtT > 0) && V.overlap(G.player.rect(), this.rect())) {     // só nos testes: o robô entra ao chegar perto (não quando é jogado para trás por um golpe)
        if (this.fechada(G)) { if (encosta) G.player.vx = -G.player.face * 80; return; }
        G.changeRoom(this.to, this.spawn); return;
      }
      if (!encosta) return;
      if (this.event) {         // passagem com acontecimento: a história interrompe antes de sair
        if (this.msgT <= 0) { this.msgT = 3; G.player.vx = -150 * this.lado; V.EVENTS[this.event](G, this); }
        return;
      }
    },
    draw(ctx, cam, G) { if (!this.event && V.cenario && V.cenario.passagemBorda) V.cenario.passagemBorda(ctx, this, cam, G); },
  };

  // ---------- placa / ponto de interesse ----------
  // Uma "placa" nos dados é qualquer coisa que se examina. Ela só vira objeto quando o objeto existe
  // na história: uma alavanca, uma incubadora, uma inscrição na pedra, uma porta selada, um quadro de
  // avisos, uma placa presa na parede, um marco, uma tábua. O que é só o olhar de Zero sobre o lugar
  // ("Ossos e farrapos...") não tem objeto nenhum: vira um pensamento que passa quando ele chega perto.
  const FORMA_EVENTO = { alavanca_A: 'alavanca', alavanca_B: 'alavanca', alavanca_C: 'alavanca', incubadora_1: 'incubadora', incubadora_2: 'incubadora',
    voz_1: 'inscricao', voz_2: 'inscricao', voz_3: 'inscricao', simbolo_dourado: 'simbolo', porta_fechada: 'porta_sangue', sala_ludo: 'porta_dupla',
    subsolo_porta: 'selo', poco_amargo: 'nada', quadro_caca: 'quadro', quadro_apostas: 'quadro', vl_mercado: 'tabua', vl_fonte: 'tabua', vl_ponte: 'tabua' };
  function formaDaPlaca(d, interno) {
    if (d.forma) return d.forma;
    if (d.event && FORMA_EVENTO[d.event]) return FORMA_EVENTO[d.event];
    const t = d.text || '';
    if (/^Marco de pedra/.test(t)) return 'marco';
    if (/^(Pista na parede|Riscos fundos na rocha)/.test(t)) return 'inscricao';
    if (/^Ordem de caçada/.test(t)) return 'quadro';
    if (/^Tábua riscada/.test(t)) return 'tabua';
    if (/^([A-ZÇÃÉ0-9 ]{4,}[.—-]|Valfendra\.|Torneio de Valfendra)/.test(t)) return interno ? 'placa_parede' : 'tabua';
    return 'observar';
  }
  const ROTULO = { alavanca: 'Puxar a alavanca', incubadora: 'Examinar a incubadora', inscricao: 'Examinar a parede', simbolo: 'Examinar o símbolo', porta_sangue: 'Examinar a porta',
    porta_dupla: 'Examinar a porta', selo: 'Examinar o selo', quadro: 'Ler o quadro', placa_parede: 'Ler', tabua: 'Ler', marco: 'Ler o marco', observar: 'Observar', nada: 'Examinar o poço' };
  KINDS.sign = {
    make(d, G) {
      const forma = formaDaPlaca(d, G && G.room && G.room.theme === 'interior');
      return { text: d.text, ev: d.event, forma, letra: d.event && /^alavanca_/.test(d.event) ? d.event.slice(-1) : null, x: cx(d), y: d.ty * T, t: Math.random() * 5 };
    },
    rect() { return { x: this.x - 26, y: this.y - 70, w: 52, h: 70 }; },
    prompt() { return ROTULO[this.forma] + (this.letra ? ' ' + this.letra : ''); },
    interact(G) { this.visto = true; if (this.ev && V.EVENTS[this.ev]) V.EVENTS[this.ev](G, this); else G.say([{ text: this.text }]); },
    update(dt, G) {
      this.t += dt;
      // a observação chega sozinha, uma vez por visita, sem botão: é Zero reparando no lugar
      if (this.forma === 'observar' && !this.visto && this.text && !G.dialog && !G.frozen() && V.medo && V.medo.sussurrar) {
        const P = G.player; if (Math.abs(P.x + P.w / 2 - this.x) < 70 && Math.abs(P.y + P.h - this.y) < 60) { this.visto = true; V.medo.sussurrar(this.text); }
      }
    },
    draw(ctx, cam, G) { V.art.drawPonto(ctx, this, this.x - cam.x, this.y - cam.y, G, cam); },
  };

  // ---------- estaca ----------
  KINDS.stake = {
    make(d) { return { id: d.id, door: d.door, order: d.order, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 26, y: this.y - 90, w: 52, h: 92 }; },
    pressed(G) { return !!G.S.stakes[this.id]; },
    prompt(G) { return this.pressed(G) ? null : 'Pressionar a estaca contra o chão'; },
    interact(G) {
      if (this.pressed(G)) return;
      G.S.stakes[this.id] = true; V.audio.play('stake'); G.shake(0.2);
      const mates = G.ents.filter((e) => e.kind === 'stake' && e.door === this.door);
      const n = mates.filter((e) => e.pressed(G)).length;
      G.toast('Estaca ' + n + ' de ' + mates.length);
      if (n === mates.length) {
        G.S.doorsOpen[this.door] = true; V.audio.play('door'); G.shake(0.5);
        if (!G.S.flags['puz_' + this.door]) { G.S.flags['puz_' + this.door] = true; G.giveXp(V.BALANCE.xp.solvePuzzle, 'Enigma resolvido'); }
        G.toast('Algo se move ao fundo da sala.');
      }
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) { (V.brilho && V.brilho.estaca ? V.brilho.estaca : V.art.drawStake)(ctx, this.x - cam.x, this.y - cam.y, this.pressed(G), this.t); },
  };

  // ---------- porta ----------
  KINDS.door = {
    make(d, G) { if (d.startOpen && G.S.doorsOpen[d.id] === undefined) G.S.doorsOpen[d.id] = true; return { id: d.id, x: d.tx * T, y: (d.ty - d.h) * T, w: T, h: d.h * T, open: G.S.doorsOpen[d.id] ? 1 : 0 }; },
    isOpen(G) { return !!G.S.doorsOpen[this.id]; },
    // a porta afunda no chão ao abrir (é o que o desenho mostra): o que resta sólido é a parte de baixo.
    // Aberta, ela é uma passagem: o vão é parede para o corpo, e Zero atravessa com ↑ ou E.
    solid() { return this.open < 0.9 ? { x: this.x, y: this.y + this.h * this.open, w: this.w, h: this.h * (1 - this.open) } : { x: this.x, y: this.y, w: this.w, h: this.h }; },
    rect() { return { x: this.x - 34, y: this.y, w: this.w + 68, h: this.h }; },
    prompt(G) { return this.isOpen(G) && this.open > 0.9 ? 'Atravessar a porta' : 'Porta fechada'; },
    interact(G) {
      if (!this.isOpen(G) || this.open < 0.9) { V.audio.play('land'); G.toast('Fechada. Não cede.'); return; }
      this.atravessa(G);
    },
    atravessa(G) {
      if (G.fade.dir) return;
      const P = G.player, de = P.x + P.w / 2 < this.x + this.w / 2 ? 1 : -1, porta = this;
      V.audio.play('door');
      const passa = () => { P.x = de > 0 ? porta.x + porta.w + 18 : porta.x - 18 - P.w; P.face = de; };
      if (V.autoPassagem) { passa(); return; }       // robô de teste: sem escurecer (o laço dele para em transições de sala)
      G.fade = { a: 0, dir: 1, cb: () => { passa(); P.vx = 0; G.snapCam(); } };
    },
    // a parede acima da porta é sólida até o teto (ou até o céu): ninguém sobe na porta nem passa por cima dela
    parede(G) {
      if (this._parede === undefined) {
        const tx = Math.floor((this.x + this.w / 2) / T); let ty = Math.floor(this.y / T) - 1;
        while (ty >= 0 && V.World.tileAt(G.room, tx, ty) !== 1) ty--;
        const topo = ty >= 0 ? (ty + 1) * T : -600;
        this._parede = this.y - topo > 2 ? { x: this.x, y: topo, w: this.w, h: this.y - topo } : null;
      }
      return this._parede;
    },
    update(dt, G) {
      const target = this.isOpen(G) ? 1 : 0;
      this.open += V.sign(target - this.open) * Math.min(Math.abs(target - this.open), dt * 0.9);
      if (V.autoPassagem && this.open > 0.9 && !G.frozen()) {     // só nos testes: o robô atravessa ao encostar
        const P = G.player, r = { x: this.x - 6, y: this.y, w: this.w + 12, h: this.h };
        const lado = P.x + P.w / 2 < this.x + this.w / 2 ? 1 : -1, I = V.input;
        if (V.overlap(P.rect(), r) && P.face === lado && I.down(lado > 0 ? 'right' : 'left')) this.atravessa(G);
      }
    },
    draw(ctx, cam, G) { V.art.drawDoor(ctx, this.x - cam.x, this.y - cam.y, this.w, this.h, this.open, !this.isOpen(G)); },
  };

  // ---------- abrigo (zona protegida da tempestade) ----------
  KINDS.shelter = {
    make(d) { return { x: (d.tx + 0.5 - d.w / 2) * T, y: (d.ty - d.h) * T, w: d.w * T, h: d.h * T }; },
    update() {}, draw() {},
  };

  // ---------- sino ----------
  KINDS.bell = {
    make(d) { return { x: cx(d), y: d.ty * T, ring: 0, t: 0 }; },
    update(dt, G) { this.t += dt; this.ring = Math.max(0, this.ring - dt * 0.4); },
    draw(ctx, cam) { V.art.drawBell(ctx, this.x - cam.x, this.y - cam.y, this.t, this.ring); },
  };

  // ---------- fogueira ----------
  KINDS.fogueira = {
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 50, y: this.y - 60, w: 100, h: 64 }; },
    prompt() { return 'Descansar e salvar'; },
    interact(G) {
      if (!G.S.flags.fogueira) { G.S.flags.fogueira = true; G.avancaMundo(10); }
      G.rest(this);
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam) { V.art.drawFire(ctx, this.x - cam.x, this.y - cam.y, this.t, true); },
  };

  // ---------- NPC ----------
  KINDS.npc = {
    make(d) { return { id: d.id, npc: d.npc, x: cx(d), y: d.ty * T, face: d.face || -1, t: 0 }; },
    rect() { return { x: this.x - 36, y: this.y - 100, w: 72, h: 104 }; },
    prompt() { return 'Falar com ' + V.NPCS[this.npc].name; },
    interact(G) {
      if (this.npc === 'rayden') {
        if (!G.S.flags.rayden) V.EVENTS.rayden_encontro(G, this);
        else if (!G.S.flags.c02_start) V.EVENTS.rayden_c02_start(G);
        else V.EVENTS.rayden_dica(G);
      }
    },
    update(dt, G) { this.t += dt; const P = G.player; this.face = P.x + P.w / 2 < this.x ? -1 : 1; },
    draw(ctx, cam) { V.art.drawPuppet(ctx, V.NPCS[this.npc], this.x - cam.x, this.y - cam.y, this.face, false, this.t); },
  };

  // ---------- conversa genérica: V.TALK[talk](G, entidade) decide a fala conforme o progresso ----------
  KINDS.conversa = {
    make(d) { return { id: d.id, npc: d.npc, talk: d.talk, x: cx(d), y: d.ty * T, face: d.face || -1, t: 0 }; },
    rect() { return { x: this.x - 36, y: this.y - 100, w: 72, h: 104 }; },
    prompt() { return 'Falar com ' + V.NPCS[this.npc].name; },
    interact(G) {
      if (this.alvo != null && this.somir) { G.say([{ text: 'Já é tarde. Ele segue para casa sem parar.' }]); return; }
      if (V.TALK[this.talk]) V.TALK[this.talk](G, this);
    },
    update(dt, G) {
      this.t += dt;
      if (G.frozen()) return;
      if (V.mundo.anda(this, dt)) return;           // seguindo a rotina: anda olhando para onde vai
      const P = G.player; this.face = P.x + P.w / 2 < this.x ? -1 : 1;
    },
    draw(ctx, cam) {
      const n = V.NPCS[this.npc];
      if (n.filtro) { ctx.save(); ctx.filter = n.filtro; const ok = this.desenha(ctx, cam, n); ctx.restore(); if (ok) return; }
      else if (this.desenha(ctx, cam, n)) return;
      V.art.drawPuppet(ctx, n, this.x - cam.x, this.y - cam.y, this.face, false, this.t);
    },
    // sprite do autor (andando, ator animado ou parado); devolve false se não houver arte
    desenha(ctx, cam, n) {
      const x = this.x - cam.x, y = this.y - cam.y, k = n.esc || 1;
      if (n.spr && this.moving && V.art.drawStatic(n.spr, ctx, x, y, this.face, 'patrol', this.t, 0, 0, 0, null, k)) return true;
      if (n.actor && V.art.hasActor(n.actor)) { this.mem = this.mem || { ph: this.x % 7 }; if (V.art.drawActor(n.actor, ctx, x, y, this.face, { pose: 'idle', t: this.t, h: n.ah || n.h, mem: this.mem })) return true; }
      if (n.spr && V.art.drawStatic(n.spr, ctx, x, y, this.face, 'idle', this.t, 0, 0, 0, null, k)) return true;
      return false;
    },
  };

  // portas de verdade (pedido do autor, 13/11: nada de abertura acesa sem nexo): as portas de madeira do pacote de
  // objetos do autor (assets/construcoes, mobilia_porta_NN), escolhidas pela casa e assentadas no vão da fachada
  V.PORTAS_RUSTICAS = ['mobilia_porta_01', 'mobilia_porta_03', 'mobilia_porta_08', 'mobilia_porta_09', 'mobilia_porta_10', 'mobilia_porta_11', 'mobilia_porta_12', 'mobilia_porta_13', 'mobilia_porta_16', 'mobilia_porta_17'];
  V.PORTAS_FERRO = ['mobilia_porta_02', 'mobilia_porta_14', 'mobilia_porta_15'];
  V.portaDe = function (id, lista) { let h = 0; for (const c of String(id || 'p')) h = (h * 31 + c.charCodeAt(0)) >>> 0; const L = lista || V.PORTAS_RUSTICAS; return L[h % L.length]; };
  // desenha a porta com a base em (x, y) e altura h; devolve false se a imagem ainda não chegou
  V.desenhaPorta = function (ctx, peca, x, y, h, tom) {
    return !!(V.art && V.art.desenhaConstrucao && V.art.desenhaConstrucao(ctx, peca, x, y, h, tom ? { tom } : null));
  };
  // ---------- casa: fachada; pode ter porta de entrada (to/spawn) ou ficar trancada com um selo ----------
  KINDS.casa = {
    make(d) { return { id: d.id, forma: d.forma, w: (d.w || 5) * T, label: d.label, to: d.to, spawn: d.spawn, locked: d.locked, text: d.text, step: d.step, requires: d.requires, style: d.style || 0, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 34, y: this.y - 100, w: 68, h: 104 }; },
    prompt(G) {
      if (this.to) return 'Entrar: ' + (this.label || 'casa');
      return 'Bater na porta';           // toda casa tem porta; as que não abrem respondem com o medo de quem mora lá
    },
    interact(G) {
      if (this.to && (!this.requires || G.S.flags[this.requires])) { G.changeRoom(this.to, this.spawn); return; }
      if (this.to) { G.say([{ text: 'A porta está barrada.' }]); return; }
      if (!this.text && !this.locked) {
        const R = ['Trancada por dentro. Alguém para de se mexer do outro lado e prende a respiração.', 'Ninguém abre. Uma voz baixa, de mulher: "Vai embora. Os Fozag veem tudo."', 'A porta é escorada por dentro. Pela fresta, só escuro e o cheiro de comida que acabou faz tempo.'];
        let h = 0; for (const c of String(this.x)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        G.say([{ text: R[h % R.length] }]); return;
      }
      G.say([{ text: this.text || 'A porta está trancada. O selo não cede.' }]);
      if (this.id) G.S.flags['viu_' + this.id] = true;
      if (this.step) G.avancaMundo(this.step);
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam, G) {
      const x = this.x - cam.x, y = this.y - cam.y, w = this.w, h = 110;
      // passagens que não são casas: o poço, a entrada de ruína afundada, a cripta lacrada
      if (this.forma && V.cenario && V.cenario.passagem(ctx, this, x, y, G)) return;
      // fachada pintada: painéis de casa do autor lado a lado, a porta em arco no meio,
      // viga de madeira em cima (casa de vila do deserto, telhado plano)
      const C = V.TILESETS && V.TILESETS._comum, P = C && C.casa;
      if (P && P.every((q) => q.img && q.img.naturalWidth)) {
        const porta = P.find((q) => q.porta), lados = P.filter((q) => !q.porta);
        const ph = 150, pw = (q) => Math.round(q.w * ph / q.h);
        const seq = [], larg = Math.max(w, pw(porta) * 2.2);
        let n = 0, h0 = 0; for (const c of this.id || 'c') h0 = (h0 * 31 + c.charCodeAt(0)) >>> 0;
        const lista = []; let tot = pw(porta);
        while (tot < larg) { const q = lados[(h0 + n++) % lados.length]; lista.push(q); tot += pw(q); }
        const esq = lista.slice(0, Math.ceil(lista.length / 2)), dir = lista.slice(Math.ceil(lista.length / 2));
        seq.push(...esq, porta, ...dir);
        // a porta fica exatamente onde o jogador interage (centro da casa)
        const x0 = Math.round(x - pw(porta) / 2 - esq.reduce((a, q) => a + pw(q), 0));
        let px = x0;
        // a casa toma a luz do pôr do sol como o resto da aldeia, e assenta no chão com sombra
        ctx.save(); ctx.filter = 'sepia(0.4) saturate(1.05) brightness(0.72)';
        for (const q of seq) { ctx.drawImage(q.img, px, Math.round(y - ph), pw(q), ph); px += pw(q); }
        ctx.restore();
        const cs = ctx.createRadialGradient(x, y, 4, x, y, tot * 0.62); cs.addColorStop(0, 'rgba(0,0,0,0.5)'); cs.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.12); ctx.translate(-x, -y); ctx.fillStyle = cs; ctx.fillRect(x - tot, y - tot, tot * 2, tot * 2); ctx.restore();
        const viga = V.TILESETS.abrigo && V.TILESETS.abrigo.plat && V.TILESETS.abrigo.plat[(h0 >> 3) % V.TILESETS.abrigo.plat.length];
        if (viga && viga.img && viga.img.naturalWidth) { ctx.save(); ctx.filter = 'brightness(0.75)'; ctx.drawImage(viga.img, x0 - 10, Math.round(y - ph - 14), tot + 20, 22); ctx.restore(); }
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0, Math.round(y - ph + 8), tot, 10);
        const dx = x;
        // a porta no vão da fachada (o vão pintado tem ~84 px de altura nesta escala)
        V.desenhaPorta(ctx, V.portaDe(this.id || this.x, this.locked ? V.PORTAS_FERRO : null), dx, y + 1, 86, 'sepia(0.3) brightness(0.78)');
        if (this.locked) {
          ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, y - 52, 11, 0, 7); ctx.stroke();
          for (const k of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(dx - 7, y - 52 + k); ctx.lineTo(dx + 7, y - 52 + k); ctx.stroke(); }
        } else if (this.to) {      // casa habitada: só uma fresta de luz embaixo da porta
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,70,' + (0.28 + Math.sin(this.t * 2) * 0.05) + ')'; ctx.fillRect(dx - 16, y - 2, 32, 2); ctx.restore();
        }
        return;
      }
      const wall = ['#5a4733', '#4d4a44', '#5e3f33'][this.style % 3], roof = ['#2e2218', '#25231f', '#3a1f19'][this.style % 3];
      ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 5; i++) ctx.fillRect(x - w / 2, y - h + 14 + i * 20, w, 2);
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - w / 2 - 12, y - h); ctx.lineTo(x, y - h - 34); ctx.lineTo(x + w / 2 + 12, y - h); ctx.closePath(); ctx.fill();
      if (!V.desenhaPorta(ctx, V.portaDe(this.id || this.x, this.locked ? V.PORTAS_FERRO : null), x, y + 1, 80)) { ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 17, y - 78, 34, 78); }
      if (this.locked) {            // selo de três linhas sobre a porta trancada
        ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 52, 11, 0, 7); ctx.stroke();
        for (const k of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x - 7, y - 52 + k); ctx.lineTo(x + 7, y - 52 + k); ctx.stroke(); }
        ctx.fillStyle = '#6a5a3a'; ctx.fillRect(x + 8, y - 34, 6, 6);
      }
      ctx.fillStyle = '#2a2018'; ctx.fillRect(x - w / 2 + 12, y - 88, 20, 20); ctx.fillRect(x + w / 2 - 32, y - 88, 20, 20);
    },
  };

  // ---------- material de ofício ----------
  KINDS.material = {
    make(d) { return { id: d.id, mat: d.mat, onPick: d.onPick, label: d.label || V.MATS[d.mat].name, x: cx(d), y: d.ty * T, bob: Math.random() * 6 }; },
    rect() { return { x: this.x - 18, y: this.y - 34, w: 36, h: 34 }; },
    prompt() { return 'Coletar: ' + this.label; },
    interact(G) {
      const S = G.S; S.mats[this.mat] = (S.mats[this.mat] || 0) + 1; S.picked[this.id] = true; this.gone = true;
      V.audio.play('pickup'); G.toast(this.label + ' (' + S.mats[this.mat] + ')');
      if (this.onPick && V.EVENTS[this.onPick]) V.EVENTS[this.onPick](G, this);
    },
    update(dt) { this.bob += dt * 3; },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y - 12 + Math.sin(this.bob) * 1.5;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 24); g.addColorStop(0, 'rgba(255,220,140,0.25)'); g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52);
      ctx.save(); ctx.translate(x, y);
      if (this.mat === 'osso') {
        ctx.rotate(-0.4); ctx.fillStyle = '#d8d0bc'; ctx.fillRect(-13, -3, 26, 6);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 13, sy * 3.5, 3.6, 0, 7); ctx.fill(); }
      } else {
        ctx.fillStyle = '#8a8478'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 3.4, 0, 7); } ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2722'; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
      }
      ctx.restore();
    },
  };

  // ---------- fogueira de preparo (assar carne) ----------
  KINDS.cooking = {
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 50, y: this.y - 60, w: 100, h: 64 }; },
    prompt(G) { return G.S.inv.some((i) => i.id === 'carne') ? 'Assar a carne' : 'Fogueira de Rayden'; },
    interact(G) { V.EVENTS.assar(G); },
    update(dt) { this.t += dt; },
    draw(ctx, cam) { V.art.drawFire(ctx, this.x - cam.x, this.y - cam.y, this.t, true); },
  };

  // ---------- bancada (forja da Katana de Ossos) ----------
  KINDS.bancada = {
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T }; },
    rect() { return { x: this.x - 50, y: this.y - 70, w: 100, h: 74 }; },
    prompt(G) { return G.S.flags.katana_feita ? null : (G.S.mats.osso >= 3 ? 'Forjar a Katana de Ossos' : 'Bancada de Rayden (ossos ' + (G.S.mats.osso || 0) + '/3)'); },
    interact(G) { V.EVENTS.forjar(G); },
    update() {},
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      ctx.fillStyle = '#3b2a1b'; ctx.fillRect(x - 38, y - 40, 76, 8); ctx.fillRect(x - 34, y - 34, 6, 34); ctx.fillRect(x + 28, y - 34, 6, 34);
      ctx.fillStyle = '#d8d0bc'; ctx.fillRect(x - 24, y - 46, 30, 6); ctx.fillStyle = '#8a8478'; ctx.fillRect(x + 12, y - 46, 14, 6);
    },
  };

  // ---------- mecanismo (completo ou deliberadamente incompleto) ----------
  KINDS.mecanismo = {
    make(d, G) { return { id: d.id, count: d.count || 1, needs: d.needs, door: d.door, incomplete: d.incomplete, adv: d.adv, doneAdv: d.doneAdv, textMissing: d.textMissing, textDone: d.textDone, needsItem: d.needsItem, needsFlag: d.needsFlag, doneEvent: d.doneEvent, x: cx(d), y: d.ty * T, t: 0, spin: 0 }; },
    rect() { return { x: this.x - 44, y: this.y - 100, w: 88, h: 104 }; },
    isDone(G) { return !!G.S.flags['mec_' + this.id]; },
    prompt(G) { return this.isDone(G) ? null : 'Examinar o mecanismo'; },
    interact(G) {
      G.S.flags['seen_' + this.id] = true;
      if (this.adv) G.avancaMundo(this.adv);
      if (this.needsItem) {      // peça-chave que não se gasta (ex.: Artefato Fozag como credencial)
        if (this.incomplete || !G.S.inv.some((i) => i.id === this.needsItem) || (this.needsFlag && !G.S.flags[this.needsFlag])) { G.say([{ text: this.textMissing }]); return; }
        G.S.flags['mec_' + this.id] = true;
      } else {
        if (this.incomplete || !this.needs || !(G.S.mats[this.needs] >= this.count)) { G.say([{ text: this.textMissing }]); return; }
        G.S.mats[this.needs] -= this.count; G.S.flags['mec_' + this.id] = true;
      }
      if (this.door) { G.S.doorsOpen[this.door] = true; V.audio.play('door'); G.shake(0.5); }
      G.giveXp(V.BALANCE.xp.solvePuzzle, 'Mecanismo restaurado');
      if (this.doneAdv) G.avancaMundo(this.doneAdv);
      if (this.doneEvent && V.EVENTS[this.doneEvent]) V.EVENTS[this.doneEvent](G, this);
      G.say([{ text: this.textDone }]);
    },
    update(dt, G) { this.t += dt; if (this.isDone(G)) this.spin += dt * 2; },
    draw(ctx, cam, G) {
      const x = this.x - cam.x, y = this.y - cam.y, done = this.isDone(G);
      // bloco de pedra do próprio lugar, com um nicho escuro onde as engrenagens de bronze giram
      if (V.cenario && V.cenario.bloco(ctx, this.x - 34, this.y - 96, 68, 96, cam)) {
        const ng = ctx.createRadialGradient(x, y - 46, 4, x, y - 46, 34); ng.addColorStop(0, 'rgba(0,0,0,0.85)'); ng.addColorStop(1, 'rgba(0,0,0,0.25)');
        ctx.fillStyle = ng; ctx.beginPath(); ctx.ellipse(x, y - 46, 26, 34, 0, 0, 7); ctx.fill();
      } else { ctx.fillStyle = '#2f2a24'; ctx.fillRect(x - 30, y - 90, 60, 90); ctx.strokeStyle = '#14110e'; ctx.lineWidth = 2; ctx.strokeRect(x - 30, y - 90, 60, 90); }
      const gear = (gx, gy, r, a, on) => { ctx.save(); ctx.translate(gx, gy); ctx.rotate(a); ctx.fillStyle = on ? '#8a6a3e' : '#4a3a26'; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(r - 2, -3, 6, 6); } ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = '#14110e'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill(); ctx.restore(); };
      gear(x - 9, y - 62, 15, this.spin, true); gear(x + 14, y - 38, 11, -this.spin * 1.4, true);
      if (done) gear(x - 8, y - 20, 9, this.spin * 1.6, true);
      else { ctx.strokeStyle = '#6a5a3a'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x - 8, y - 20, 9, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    },
  };


  // ---------- incêndio (C08): frente de fogo que avança e queima quem está atrás dela ----------
  KINDS.incendio = {
    make(d) { return { id: d.id, x0: d.tx * T, front: d.tx * T, speed: d.speed || 70, endX: d.endX || 99999, y: d.ty * T, t: 0, off: false, gas: !!d.gas, offFlag: d.offFlag || 'c08_fim', dps: d.dps || 45 }; },
    rect() { return { x: this.x0, y: this.y - 300, w: Math.max(0, this.front - this.x0), h: 320 }; },
    update(dt, G) {
      this.t += dt; if (G.frozen() || this.off) return;
      if (G.S.flags[this.offFlag]) { this.off = true; return; }
      this.front = Math.min(this.endX, this.front + this.speed * dt);
      const P = G.player; if (P.dead) return;
      if (P.x + P.w / 2 < this.front) { G.S.hp = Math.max(0, G.S.hp - this.dps * dt); G.sandHurt = 0.2; if (G.S.hp <= 0) P.die(G); }
    },
    draw(ctx, cam, G) {
      if (this.front <= this.x0) return;
      const fx = this.front - cam.x, y = this.y - cam.y;
      const g = ctx.createLinearGradient(fx - 260, 0, fx + 20, 0); g.addColorStop(0, this.gas ? 'rgba(80,200,90,0.5)' : 'rgba(255,120,30,0.55)'); g.addColorStop(1, this.gas ? 'rgba(160,255,140,0.12)' : 'rgba(255,200,80,0.15)');
      ctx.fillStyle = g; ctx.fillRect(this.x0 - cam.x, y - 300, fx - (this.x0 - cam.x) + 20, 320);
      for (let i = 0; i < 14; i++) { const px = fx - ((i * 47 + this.t * 90) % 260), h = 30 + 26 * Math.abs(Math.sin(this.t * 6 + i)); ctx.fillStyle = this.gas ? (i % 2 ? 'rgba(120,230,110,0.5)' : 'rgba(60,170,80,0.5)') : (i % 2 ? 'rgba(255,160,40,0.8)' : 'rgba(255,90,20,0.8)'); ctx.fillRect(px, y - h, 10, h); }
    },
  };

  // ---------- grade (item visível e inacessível) ----------
  KINDS.grade = {
    make(d) { return { id: d.id, text: d.text, to: d.to, spawn: d.spawn, requires: d.requires, x: cx(d), y: d.ty * T, t: 0 }; },
    rect() { return { x: this.x - 44, y: this.y - 110, w: 88, h: 114 }; },
    prompt() { return 'Examinar a grade'; },
    interact(G) {
      if (this.to && this.requires && G.S.flags[this.requires]) { G.say([{ text: 'A chave gira. A grade cede com um gemido de ferro velho.' }], () => G.changeRoom(this.to, this.spawn)); return; }
      G.say([{ text: this.text }]); G.S.flags.grade_vista = true; G.avancaMundo(20);
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      ctx.fillStyle = '#0c0907'; ctx.fillRect(x - 36, y - 100, 72, 100);
      const g = ctx.createRadialGradient(x, y - 36, 2, x, y - 36, 34); g.addColorStop(0, 'rgba(255,190,90,' + (0.5 + Math.sin(this.t * 2) * 0.12) + ')'); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 36, y - 80, 72, 80);
      ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 9, y - 36); ctx.lineTo(x, y - 20); ctx.lineTo(x - 9, y - 36); ctx.closePath(); ctx.fill();
      const Gr = V.TILESETS && V.TILESETS._comum && V.TILESETS._comum.grade;   // grade de ferro pintada pelo autor
      if (Gr && Gr.img && Gr.img.naturalWidth) { const gw = Math.round(112 * Gr.w / Gr.h); ctx.drawImage(Gr.img, Math.round(x - gw / 2), Math.round(y - 108), gw, 112); return; }
      ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 4;
      for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(x - 36 + i * 12, y - 100); ctx.lineTo(x - 36 + i * 12, y); ctx.stroke(); }
      for (const yy of [-80, -50, -20]) { ctx.beginPath(); ctx.moveTo(x - 36, y + yy); ctx.lineTo(x + 36, y + yy); ctx.stroke(); }
    },
  };

  // ---------- patrulha distante (fundo animado) ----------
  KINDS.patrulha = {
    // Patrulha marchando ao longe, sobre a ponte alta do vale (vista distante da sala: src/vistas.js).
    // Antes de Zero ver Blade (etapa 17), ela está sempre lá, com ele. Depois, segue a vida:
    // passa em certas horas, nem sempre com Blade, às vezes nem passa.
    // Silhuetas prontas (sem ctx.filter no quadro: o filtro por peça travava o jogo sem GPU).
    make(d, G) {
      const S = G.S, f = S.flags;
      let marcha = true, blade = !!d.blade, n = 5;
      if (f.viu_blade && V.mundo) {
        const h = V.mundo.hora(S).h, sorte = V.mundo.sorte(G, 'patrulha_' + G.room.id);
        marcha = h >= 6 && h < 19 && sorte < 0.7; blade = blade && sorte < 0.3; n = 3 + Math.floor(sorte * 10) % 4;
      }
      return { x: d.tx * T, y: d.ty * T, len: d.w * T, t: Math.random() * 20, blade, marcha, n };
    },
    update(dt) { this.t += dt; },
    rect() { return { x: 0, y: 0, w: 0, h: 0 }; },
    // fila de silhuetas andando de um pico ao outro, sobre o tabuleiro (coordenadas da camada)
    marcha(ctx, ox, x0, x1, yPe, hSold) {
      const VS = V.vistas, sold = VS && VS.silhueta('recruta', hSold), bl = VS && (VS.silhueta('blade', Math.round(hSold * 0.72)) || sold);
      if (!sold) return;
      const len = x1 - x0, spd = 9, gap = hSold * 1.15;
      for (let i = 0; i < this.n; i++) {
        const child = this.blade && i === 2, q = child ? bl : sold;
        const u = (this.t * spd + i * gap) % (len + gap * this.n) - gap * 0.5;
        if (u < 0 || u > len) continue;
        const passo = Math.abs(Math.sin((this.t * spd + i * gap) * 0.55)) * 1.2;
        ctx.drawImage(q.c, Math.round(x0 + u + ox - q.w / 2), Math.round(yPe - q.h + 1 - passo));
      }
    },
    drawVista(ctx, cam, G, L) {
      if (!this.marcha || !L.deck) return;
      const ox = -cam.x * L.f, d = L.deck;
      this.marcha(ctx, ox, d.x0 + 6, d.x1 - 6, d.y, 22);
    },
    draw(ctx, cam, G) {
      if (!this.marcha || (V.vistas && V.vistas.camada(G))) return;     // com vista, a patrulha está na ponte distante
      const par = 0.6, dy = -84;     // sala sem vista: fila escura ao longe, no mesmo lugar de antes
      this.marcha(ctx, -cam.x * par, this.x, this.x + this.len, Math.round(this.y - cam.y * 0.85 + dy), 30);
    },
  };

  // ---------- companheiro (Rayden segue o rastro de Zero) ----------
  KINDS.companion = {
    make(d) { return { id: d.id, npc: d.npc || 'rayden', x: cx(d), y: d.ty * T, face: d.face || 1, t: 0, moving: false }; },
    rect() { return { x: this.x - 36, y: this.y - 100, w: 72, h: 104 }; },
    prompt(G) { return 'Falar com Rayden'; },
    interact(G) { V.EVENTS.rayden_dica(G); },
    update(dt, G) {
      this.t += dt; const tr = G.trail, P = G.player, lag = G.S.flags.rayden_ferido ? 70 : 40;
      if (this.parado) { this.moving = false; this.face = P.x + P.w / 2 < this.x ? -1 : 1; return; }   // ficou onde disse que ficaria
      if (tr.length >= lag) {
        const q = tr[tr.length - lag]; this.moving = Math.abs(q.x - this.x) > 0.6; if (this.moving) this.face = q.x > this.x ? 1 : -1;
        this.x = q.x; this.y = q.y;
        // pulou atrás de Zero: anima o salto (pedido do autor, 14/11); progresso pela velocidade vertical do rastro
        this.salto = q.ar ? V.clamp((q.vy + 640) / 1300, 0.08, 0.95) : null;
      } else { this.moving = false; this.salto = null; this.face = P.x + P.w / 2 < this.x ? -1 : 1; }
    },
    draw(ctx, cam, G) {
      const ferido = G && G.S.flags.rayden_ferido;
      ctx.save(); if (ferido) { ctx.translate(this.x - cam.x, this.y - cam.y); ctx.rotate(0.14 * this.face); ctx.translate(-(this.x - cam.x), -(this.y - cam.y)); }
      V.art.drawPuppet(ctx, V.NPCS[this.npc], this.x - cam.x, this.y - cam.y, this.face, this.moving, this.t, this.salto);
      if (ferido) { ctx.fillStyle = 'rgba(150,20,20,0.85)'; ctx.fillRect(this.x - cam.x - 7, this.y - cam.y - 50, 12, 9); }
      ctx.restore();
    },
  };

  // ---------- iniciado (C10): aliado com vida que acompanha Zero e ajuda de leve ----------
  KINDS.iniciado = {
    make(d) { return { id: d.id, npc: d.npc || 'soldado', flag: d.flag, lag: d.lag || 40, x: cx(d), y: d.ty * T, face: d.face || -1, t: 0, hp: 60, maxHp: 60, ally: true, flash: 0, moving: false, joined: false, chip: 0 }; },
    rect() { return { x: this.x - 22, y: this.y - 98, w: 44, h: 100 }; },
    hidden(G) { return (this.flag && !G.S.flags[this.flag]) || !!G.S.flags['ini_morto_' + this.id]; },
    prompt(G) { return this.hidden(G) || G.S.flags.grupo_formado ? null : 'Falar com o iniciado'; },
    interact(G) { if (V.EVENTS.iniciados_fala) V.EVENTS.iniciados_fala(G, this); },
    hit(G, dmg) {
      if (this.hp <= 0) return; this.hp = Math.max(0, this.hp - dmg * 0.45); this.flash = 0.5; V.audio.play('punch'); if (!G.S.flags.aviso_grupo || G.S.playtime - G.S.flags.aviso_grupo > 8) { G.S.flags.aviso_grupo = G.S.playtime || 1; G.toast('O grupo está sob ataque!'); }
      if (this.hp <= 0) { G.S.flags['ini_morto_' + this.id] = true; this.gone = true; if (V.EVENTS.iniciado_morreu) V.EVENTS.iniciado_morreu(G, this); }
    },
    update(dt, G) {
      if (this.hidden(G)) { this.gone = true; return; }
      this.t += dt; this.flash = Math.max(0, this.flash - dt * 2); const P = G.player, tr = G.trail;
      if (this.hp > 0 && this.hp < this.maxHp && !G.ents.some((e) => e.type === 'enemy' && !e.dead && e.state !== 'dormant')) this.hp = Math.min(this.maxHp, this.hp + 4 * dt);   // entre ondas o grupo recupera o fôlego
      if (G.S.flags.grupo_formado && tr.length >= this.lag) {
        const q = tr[tr.length - this.lag]; this.moving = Math.abs(q.x - this.x) > 0.6; if (this.moving) this.face = q.x > this.x ? 1 : -1; this.x = q.x; this.y = q.y;
        this.chip += dt; if (this.chip > 0.7) { this.chip = 0; for (const e of G.ents) if (e.type === 'enemy' && !e.dead && Math.abs(e.cx() - this.x) < 60 && Math.abs(e.feetY() - this.y) < 80) { e.hp -= 4; e.flash = 0.4; if (e.hp <= 0) e.die(G); break; } }
      } else { this.moving = false; this.face = P.x + P.w / 2 < this.x ? -1 : 1; }
    },
    draw(ctx, cam, G) {
      if (this.hidden(G)) return;
      const n = V.NPCS[this.npc], x = this.x - cam.x, y = this.y - cam.y;
      if (!(n.spr && V.art.drawStatic(n.spr, ctx, x, y, this.face, this.moving ? 'patrol' : 'idle', this.t, 0, 0, 0, null, 1))) V.art.drawPuppet(ctx, n, x, y, this.face, this.moving, this.t);
      if (this.flash > 0) { ctx.fillStyle = 'rgba(200,30,30,' + this.flash * 0.5 + ')'; ctx.fillRect(x - 22, y - 98, 44, 98); }
      ctx.fillStyle = '#14110e'; ctx.fillRect(x - 20, y - 112, 40, 6); ctx.fillStyle = this.hp / this.maxHp > 0.4 ? '#7aa84a' : '#c0402a'; ctx.fillRect(x - 19, y - 111, 38 * this.hp / this.maxHp, 4);
    },
  };

  // ---------- projétil (flecha): dispara o evento de veneno ao acertar Zero ----------
  KINDS.projetil = {
    make(d) { return { x: d.x, y: d.y, vx: d.vx, t: 0, event: d.event, done: false, force: d.force }; },
    rect() { return { x: this.x - 16, y: this.y - 4, w: 32, h: 8 }; },
    update(dt, G) {
      this.t += dt; this.x += this.vx * dt;
      if (!this.done && !G.player.dead && V.overlap(G.player.rect(), this.rect())) { this.done = true; this.gone = true; if (V.EVENTS[this.event]) V.EVENTS[this.event](G); }
      if (this.force && !this.done && this.t > 1.2) { this.done = true; this.gone = true; if (V.EVENTS[this.event]) V.EVENTS[this.event](G); }
      if (this.t > 6) this.gone = true;
    },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y, d = Math.sign(this.vx) || 1;
      ctx.strokeStyle = '#8a7a58'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 18 * d, y); ctx.lineTo(x + 16 * d, y); ctx.stroke();
      ctx.fillStyle = '#6fb04a'; ctx.beginPath(); ctx.moveTo(x + 16 * d, y); ctx.lineTo(x + 8 * d, y - 3); ctx.lineTo(x + 8 * d, y + 3); ctx.fill();
      ctx.strokeStyle = '#c8c0a8'; ctx.beginPath(); ctx.moveTo(x - 18 * d, y); ctx.lineTo(x - 24 * d, y - 4); ctx.moveTo(x - 18 * d, y); ctx.lineTo(x - 24 * d, y + 4); ctx.stroke();
    },
  };

  // ---------- projétil de Origami inimigo (runas, trevas, terra) ----------
  KINDS.bolt = {
    make(d) { return { x: d.x, y: d.y, vx: d.vx, dmg: d.dmg, aura: d.aura, low: !!d.low, poison: d.poison || 0, t: 0, hit: false, dono: d.dono || null }; },
    rect() { return this.low ? { x: this.x - 22, y: this.y - 26, w: 44, h: 26 } : { x: this.x - 16, y: this.y - 16, w: 32, h: 32 }; },
    update(dt, G) {
      this.t += dt; this.x += this.vx * dt;
      if (this.dono && this.dono.dead) { this.gone = true; return; }     // quem lançou caiu: o projétil se desfaz
      const P = G.player;
      if (!this.hit && !P.dead && V.overlap(P.rect(), this.rect())) { this.hit = true; this.gone = true; P.take(G, G.scaleDamage(this.dmg), this.x - Math.sign(this.vx) * 20, { knock: 260 }); if (this.poison) G.S.poison = Math.max(G.S.poison, this.poison); }
      if (V.World.tileAt(G.room, Math.floor(this.x / T), Math.floor((this.y - 8) / T)) === 1 || this.t > 3.5) this.gone = true;
    },
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y, a = V.art.AURAS[this.aura] || V.art.AURAS.sombra;
      // folhas de efeitos (assets/fx): onda de terra, orbe rúnico verde, cometa de trevas
      const ES = V.especiais, esq = this.vx < 0;
      if (ES && this.low && ES.desenha(ctx, 'terra_onda', 0, x, y - 20, { face: esq ? -1 : 1, escY: 1 + Math.sin(this.t * 22) * 0.06 })) return;
      if (ES && !this.low && this.aura === 'runas' && ES.desenha(ctx, 'arcano_orbe', ES.quadro('arcano_orbe', this.t), x, y, { face: esq ? -1 : 1, esc: 0.8, filtro: V.FX_TINTA && V.FX_TINTA.verde })) return;
      if (ES && !this.low && this.aura === 'trevas' && ES.desenha(ctx, 'void_cometa', ES.quadro('void_cometa', this.t), x, y, { face: esq ? -1 : 1, esc: 1.1 })) return;
      ctx.save(); ctx.translate(x, y);
      if (this.low) {
        ctx.fillStyle = 'rgba(214,180,118,0.9)'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-8, -26 - Math.sin(this.t * 20) * 4); ctx.lineTo(10, -18); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(120,90,50,0.7)'; ctx.fillRect(-18, -6, 36, 6);
      } else {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24); g.addColorStop(0, '#fff'); g.addColorStop(0.35, a.halo.replace(/[\d.]+\)$/, '1)')); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-26, -26, 52, 52);
      }
      ctx.restore();
    },
  };

  // ---------- tochas ----------
  KINDS.tocha = {     // tocha de parede (sempre acesa; ilumina de verdade)
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T, t: Math.random() * 6 }; },
    update(dt) { this.t += dt; },
    draw(ctx, cam) { V.art.drawTorch(ctx, this.x - cam.x, this.y - cam.y, this.t, 'wall'); },
  };
  KINDS.lampada = {   // lâmpada de gaiola do laboratório/subsolo: pende do teto por corrente, luz fria que falha
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T, top: d.top * T, t: Math.random() * 9, k: 1 }; },
    update(dt) {
      this.t += dt;
      const n = Math.sin(this.t * 7.3) * Math.sin(this.t * 2.1 + 1.3) * Math.sin(this.t * 0.37);
      this.k = n > 0.6 ? 0.25 + Math.random() * 0.3 : 0.92 + Math.sin(this.t * 31) * 0.04;     // falha de vez em quando
    },
    draw(ctx, cam) {
      const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), y0 = Math.round(this.top - cam.y);
      const bal = Math.sin(this.t * 0.9) * 2;
      ctx.strokeStyle = '#1c1714'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + bal, y - 12); ctx.stroke();
      ctx.fillStyle = '#16120f'; ctx.fillRect(x + bal - 9, y - 14, 18, 4);
      const g = ctx.createRadialGradient(x + bal, y - 2, 1, x + bal, y - 2, 9);
      g.addColorStop(0, 'rgba(220,255,210,' + this.k + ')'); g.addColorStop(1, 'rgba(90,150,110,' + this.k * 0.6 + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + bal, y - 2, 7, 9, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#100c0a'; ctx.lineWidth = 1.5;
      for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(x + bal + dx * 0.4, y - 10); ctx.lineTo(x + bal + dx, y + 2); ctx.lineTo(x + bal + dx * 0.4, y + 8); ctx.stroke(); }
    },
  };
  KINDS.tocha_item = {    // tocha que Zero pode pegar: a luz passa a segui-lo
    make(d) { return { id: d.id, x: cx(d), y: d.ty * T, t: Math.random() * 6 }; },
    rect() { return { x: this.x - 30, y: this.y - 60, w: 60, h: 64 }; },
    prompt(G) { return 'Pegar a tocha'; },
    interact(G) {
      G.S.picked[this.id] = true; this.gone = true; G.S.tocha = Math.min(V.BALANCE.tocha.max, (G.S.tocha || 0) + V.BALANCE.tocha.dur); G.S.tochaAviso = false;
      V.audio.play('pickup'); G.toast('Tocha acesa. A luz segue você, mas não dura para sempre.');
    },
    update(dt) { this.t += dt; },
    draw(ctx, cam) { V.art.drawTorch(ctx, this.x - cam.x, this.y - cam.y, this.t, 'ground'); },
  };

  // fábrica
  V.ENTITY_KINDS = KINDS;      // usado pela auditoria para validar os tipos usados nas salas
  V.makeEntity = function (d, G) {
    const k = KINDS[d.type];
    if (!k) { V.note('entidade desconhecida: ' + d.type); return null; }
    const e = Object.assign({ kind: d.type, def: d }, k.make(d, G));
    for (const key in k) if (key !== 'make') e[key] = k[key];
    if (!e.rect) { const { x, y, w, h } = e; e.rect = function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; }; }
    return e;
  };
})((window.V = window.V || {}));
