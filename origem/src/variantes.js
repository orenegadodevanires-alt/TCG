(function (V) {
  'use strict';
  // Variantes de NPC: o mesmo sprite com outra pele, outro cabelo e outra roupa (pedidos do autor de 13/11):
  //  1. reaproveitar os NPCs mudando roupa, cabelo e pele para encher o mundo de gente;
  //  2. diversidade de FAMÍLIAS de cor, sem repetir entre NPCs próximos;
  //  3. qualidade alta, nada de cor estourada nem artificial;
  //  4. sem roupa cinza nem branca; cabelo só natural; roupa com a lógica de cores da original (não uma cor só).
  //
  // Como funciona:
  //  - A máscara de cada folha vem de tools/mascaras_npc.py (data/npc_mascaras.js e assets/npcs/<sprite>/<anim>_m.png).
  //    Ela marca pele, cabelo, peça principal da roupa e segunda peça; o resto (cinto, bolsa, ferramenta,
  //    jarra, chapéu, turbante, contorno) fica como está.
  //  - A troca é em Lab: cada pixel vai para a cor da família mantendo o desvio dele em relação à média da parte
  //    (luz, sombra, trama, bordado). Pele e cabelo usam contraste proporcional, para olho e boca não sumirem na
  //    pele escura.
  //  - A segunda peça muda em metade dos moradores (tons de apoio); na outra metade, fica a cor original.
  //  - Soldados e personagens da história não mudam.
  //  - Distribuição (VR.planeja): por região, cada morador recebe a família menos usada que ainda não está na sala.
  //    É fixa por sala e posição, então o mesmo morador volta igual.
  //  - Desempenho: cache de cor por folha; as folhas da sala são preparadas na entrada.
  const A = V.art; if (!A) return;
  const VR = (V.variantes = {});
  // [nome, matiz, saturação, luz]
  // Paletas em cor de tinta (pano tingido, não cor de tela). Pedidos do autor: sem cor estourada; sem roupa cinza
  // nem branca nem amarela (nem ocre na segunda peça); cabelo só em cores naturais.
  // [nome, cor de referência]
  VR.ROUPA = [['preto', '#2c2a2c'], ['vermelho', '#8a2e27'], ['azul', '#2f4c7e'], ['verde', '#3e6a3c'],
    ['roxo', '#5b3a72'], ['rosa', '#b8708a'], ['laranja', '#bf6a2c'], ['marrom', '#5c3e28'], ['bege', '#bda780']];
  // segunda peça (calça, colete, faixa): tons de apoio, para a roupa continuar com a lógica de duas cores
  VR.ROUPA2 = [['marrom', '#4f3624'], ['bege', '#b39e7a'], ['preto', '#2a2828'], ['vinho', '#5a2430'], ['azul-marinho', '#28344e'],
    ['oliva', '#555a2e'], ['ferrugem', '#7c3f22']];
  VR.CABELO = [['loiro', '#c4a062'], ['loiro platinado', '#dccfa8'], ['castanho', '#5a3a22'], ['preto', '#1d1815'], ['ruivo', '#963d1d'],
    ['cobre', '#a85f30'], ['castanho-escuro', '#3a271a'], ['grisalho', '#a9a49c']];
  VR.SO_ADULTO = [7];        // grisalho não vai em criança
  VR.PELE = [['muito clara', '#efd2bd'], ['clara', '#e0b693'], ['bege', '#d0a47c'], ['oliva', '#b49166'], ['bronzeada', '#bd875a'],
    ['morena clara', '#a5724a'], ['morena', '#8a5b39'], ['morena escura', '#6d4428'], ['castanha', '#5a371f'], ['negra', '#4a2e1c'],
    ['negra retinta', '#38231a']];

  VR.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  VR.regiao = (sala) => { const m = /^([a-z]+\d*)_/.exec(sala || ''); return m ? m[1] : sala || '?'; };

  // ---------- distribuição ----------
  // plano[sala][i] = { pele, cabelo, roupa } (índices; roupa -1 = farda). Calculado uma vez para o mundo inteiro.
  VR.plano = null;
  VR.planeja = function () {
    const F = V.FIGURANTES || { salas: {}, ocupacoes: {} }, P = {}, reg = {};
    const salas = Object.keys(F.salas).sort();
    for (const sala of salas) {
      const r = VR.regiao(sala), cont = (reg[r] = reg[r] || { roupa: {}, roupa2: {}, cabelo: {}, pele: {} });
      const naSala = { roupa: new Set(), roupa2: new Set(), cabelo: new Set(), pele: new Set() };
      P[sala] = F.salas[sala].gente.map((g, i) => {
        const oc = F.ocupacoes[g.o] || {}, farda = !!oc.soldado, crianca = g.o === 'crianca';
        const escolhe = (tipo, lista) => {
          let best = null, bv = 1e9;
          for (const k of lista) {
            const v = (cont[tipo][k] || 0) * 10 + (naSala[tipo].has(k) ? 1000 : 0) + (VR.hash(sala + ':' + i + ':' + tipo + ':' + k) % 10) / 10;
            if (v < bv) { bv = v; best = k; }
          }
          cont[tipo][best] = (cont[tipo][best] || 0) + 1; naSala[tipo].add(best); return best;
        };
        const idx = (L) => L.map((_, j) => j);
        const cab = idx(VR.CABELO).filter((j) => !(crianca && VR.SO_ADULTO.includes(j)));
        const roupa = farda ? -1 : escolhe('roupa', idx(VR.ROUPA));
        // segunda peça: metade dos moradores troca (a outra metade mantém a cor original dela)
        const r2 = farda || VR.hash(sala + ':' + i + ':r2') % 2 ? -1 : escolhe('roupa2', idx(VR.ROUPA2));
        return { pele: escolhe('pele', idx(VR.PELE)), cabelo: escolhe('cabelo', cab), roupa, roupa2: r2 };
      });
    }
    VR.plano = P; VR.contagem = reg; return P;
  };
  VR.atribui = function (sala, i) {
    if (!VR.plano) VR.planeja();
    const L = VR.plano[sala]; return L && L[i] ? L[i] : null;
  };
  VR.descreve = (sp) => sp && ('pele ' + VR.PELE[sp.pele][0] + ', cabelo ' + VR.CABELO[sp.cabelo][0] + ', roupa ' + (sp.roupa < 0 ? 'farda' : VR.ROUPA[sp.roupa][0] + (sp.roupa2 >= 0 ? ' e ' + VR.ROUPA2[sp.roupa2][0] : '')));

  // ---------- cor (Lab) ----------
  const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const lin = (c) => LIN[Math.round(c * 255)];
  const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const fl = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  function lab(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const X = fl(x), Y = fl(y), Z = fl(z); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  function rgbDe(L, a, b) {
    const Y = (L + 16) / 116, X = a / 500 + Y, Z = Y - b / 200;
    const x = fi(X) * 0.95047, y = fi(Y), z = fi(Z) * 1.08883;
    const r = 3.2406 * x - 1.5372 * y - 0.4986 * z, g = -0.9689 * x + 1.8758 * y + 0.0415 * z, bb = 0.0557 * x - 0.204 * y + 1.057 * z;
    return [gam(r), gam(g), gam(bb)].map((v) => Math.max(0, Math.min(255, Math.round(v * 255))));
  }
  const hex = (h) => lab(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
  VR.lab = lab; VR.rgbDe = rgbDe;
  const LAB = {}; const alvo = (h) => (LAB[h] = LAB[h] || hex(h));

  // pinta uma folha com a máscara dela (tools/mascaras_npc.py): pixel a pixel em Lab, a parte vai para a cor da
  // família MANTENDO o desvio do pixel em relação à média da parte (luz, sombra, trama, bordado). Nada chapado e
  // nada estourado: a cor nova nunca passa do croma da família mais o desvio original.
  VR.pinta = function (img, mimg, sp, info) {
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const cm = document.createElement('canvas'); cm.width = c.width; cm.height = c.height;
    const gm = cm.getContext('2d', { willReadFrequently: true }); gm.drawImage(mimg, 0, 0);
    let dados, mk; try { dados = g.getImageData(0, 0, c.width, c.height); mk = gm.getImageData(0, 0, c.width, c.height).data; } catch (e) { return img; }
    const px = dados.data, M = info.media || {};
    // [média da parte no sprite, alvo, fator do desvio de luz, fator do desvio de cor]
    const partes = {
      1: M.pele && [M.pele, alvo(VR.PELE[sp.pele][1]), 0.8, 0.8],
      2: M.cabelo && sp.cabelo != null && [M.cabelo, alvo(VR.CABELO[sp.cabelo][1]), 0.9, 0.6],
      3: M.roupa && sp.roupa >= 0 && [M.roupa, alvo(VR.ROUPA[sp.roupa][1]), 1, 0.7],
      4: M.roupa2 && sp.roupa2 >= 0 && [M.roupa2, alvo(VR.ROUPA2[sp.roupa2][1]), 1, 0.7],
    };
    const memo = new Map();       // a mesma cor na mesma parte dá o mesmo resultado (sprites repetem muito as cores)
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue;
      const v = Math.round(mk[i] / 50); const pt = partes[v]; if (!pt) continue;
      const chave = v * 16777216 + px[i] * 65536 + px[i + 1] * 256 + px[i + 2], ja = memo.get(chave);
      if (ja !== undefined) { px[i] = ja >> 16; px[i + 1] = (ja >> 8) & 255; px[i + 2] = ja & 255; continue; }
      const [m, t, kl, kc] = pt;
      const [L, a, b] = lab(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      let nL = t[0] + (L - m[0]) * kl;
      if (v === 1 || v === 2) nL = 0.5 * nL + 0.5 * L * t[0] / Math.max(1, m[0]);   // pele e cabelo: contraste proporcional (olhos e boca não somem na pele escura)
      else if (t[0] < 26) nL = t[0] + (L - m[0]) * 0.55;          // tecido escuro: sombra comprimida, sem buraco preto
      if (t[0] > 72) nL = t[0] + (L - m[0]) * 0.7;
      nL = Math.max(3, Math.min(95, nL));
      // perto do preto e do branco a cor some (como numa tinta de verdade); a pele guarda mais cor no escuro
      const ext = Math.max(0, Math.min(1, Math.min(nL, 100 - nL) / (v === 1 ? 6 : 12)));
      const na = (t[1] + (a - m[1]) * kc) * ext, nb = (t[2] + (b - m[2]) * kc) * ext;
      const [r, gg, bb] = rgbDe(nL, na, nb); memo.set(chave, (r << 16) | (gg << 8) | bb); px[i] = r; px[i + 1] = gg; px[i + 2] = bb;
    }
    g.putImageData(dados, 0, 0);
    c.complete = true; c.naturalWidth = c.width; c.naturalHeight = c.height;     // o desenho trata como imagem
    return c;
  };

  // ---------- chave nova em V.art.stat ----------
  const VAZIO = { naturalWidth: 0, complete: false };
  const mascaras = {};
  const mascara = (dir, file) => { const u = 'assets/' + dir + '/' + file; if (!mascaras[u]) { const im = new Image(); im.src = u; mascaras[u] = im; } return mascaras[u]; };
  VR.tem = (k) => !!(V.NPC_MASCARAS && V.NPC_MASCARAS[k] && A.stat[k] && A.stat[k].novo);
  // prepara de uma vez as folhas de uma variante que já chegaram (na entrada da sala, sob a tela de carga)
  VR.aquece = function (chave) { const st = A.stat[chave]; if (!st || !st.variante) return 0; let n = 0; for (const nome in st.an) { const im = st.an[nome].img; if (im && im.naturalWidth) n++; } return n; };
  A.variante = function (k, sp) {
    if (!sp || !VR.tem(k)) return k;
    const chave = k + '~' + [sp.pele, sp.cabelo, sp.roupa, sp.roupa2].join('.');
    if (A.stat[chave]) return chave;
    const s = A.stat[k], info = V.NPC_MASCARAS[k];
    for (const nome in info.pastas) mascara(info.dir, info.pastas[nome]);      // as máscaras já vão chegando
    const an = {};
    Object.defineProperty(an, '_pede', { value: () => s.an._pede && s.an._pede(), enumerable: false });
    for (const nome in s.an) {
      const base = s.an[nome], ent = { e: base.e, tint: null, _c: null };
      const pega = () => {
        if (ent._c) return ent._c;
        const im = base.img; if (!im || !im.naturalWidth) return VAZIO;
        const mf = info.pastas[nome]; if (!mf) { ent._c = im; return im; }
        const mi = mascara(info.dir, mf); if (!mi.naturalWidth) return mi.complete ? (ent._c = im) : VAZIO;
        ent._c = VR.pinta(im, mi, sp, info); return ent._c;
      };
      Object.defineProperty(ent, 'img', { get: pega, enumerable: true });
      Object.defineProperty(ent, '_img', { get() { return base._img && base._img.naturalWidth ? pega() : base._img; }, enumerable: false });
      an[nome] = ent;
    }
    A.stat[chave] = Object.assign({}, s, { an, variante: sp, base: k });
    return chave;
  };
})((window.V = window.V || {}));
