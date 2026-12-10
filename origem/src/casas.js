window.V = window.V || {};
// As 40 casas compráveis (versão 2.8.0; dados em data/casas.js, pedido em docs/pedidos/2.8.0_casas.txt).
//
// O que reaproveita (nada paralelo):
//   - ouro: S.gold, o mesmo de lojas e Costureira;
//   - Arsenal e Depósito: V.economia.abreArsenal / abreArmazem — o MESMO armazenamento de fogueiras e armazéns
//     (S.arsenal e S.armazem são um só no save; as 40 casas abrem a mesma coisa, então nada duplica nem some);
//   - salvar: o menu de salvar de sempre (U.openSave('rest')); as fogueiras continuam iguais;
//   - descanso: V.mundo.descansa (o mesmo relógio do mundo) e a vida cheia;
//   - Treinador: o NPC 'treinador' (o Bruto da Guarda de roupa preta) com a loja 'habilidades' (src/loja_hab.js):
//     as mesmas regras de nível, classe, pré-requisito, preço e "já aprendida";
//   - Biblioteca: src/biblioteca.js (builds, Bestiário e poções com os dados reais);
//   - salas, portas e mobília: V.ROOMS, as peças do autor (V.CONSTRUCOES) e a mesma troca de sala.
//
// Propriedade: S.casas = { [id]: { dia, preco } }. Só a compra cria a entrada; nada é vendido nem perdido (morte,
// fogueira, carregar). Save antigo: S.casas começa vazio (nenhuma casa comprada, nenhum ouro mexido).
// Entrada: a porta só leva para dentro com a casa comprada; G.loadRoom também barra qualquer outro caminho (save
// editado, viagem, atalho): sem a casa, Zero aparece do lado de fora da porta.
// Segurança: o interior é sala de silêncio (sem diretor, sem susto, sem emboscada) e nenhum inimigo existe lá
// dentro (a cada quadro, qualquer criatura que aparecer é retirada). Ao sair, criatura colada na porta é afastada.
(function (V) {
  'use strict';
  const CS = (V.casas = { por: {}, lista: [], falhas: [] });
  const T = () => V.TILE || 48;
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const I = () => V.input, U = () => V.ui, TM = () => V.toqueMenus;
  const W = () => V.W, H = () => V.H;

  // ---------- propriedade ----------
  CS.garante = function (S) { if (S && (!S.casas || typeof S.casas !== 'object' || Array.isArray(S.casas))) S.casas = {}; };
  CS.dono = (S, id) => !!(S && S.casas && S.casas[id]);
  CS.compradas = (S) => CS.lista.filter((c) => CS.dono(S, c.id));
  CS.salaInterior = (id) => 'ci_' + id.replace(/^cs_/, '');
  CS.categoria = (c) => (V.CASAS_CAT[c.cat] || {}).nome || '';
  CS.regiao = function (c) {
    const R = V.ROOMS[c.salaFora || c.sala]; if (!R) return '';
    const nome = R.name || '', m = nome.match(/^(.*?): (.*)$/);
    if (m) return m[2] + ' · ' + m[1];                      // "Vila do Junco: Praça do Junco" -> "Praça do Junco · Vila do Junco"
    const reg = V.cartografia && V.cartografia.nomeRegiao ? V.cartografia.nomeRegiao(R.scenario) : '';
    return reg && reg !== nome ? nome + ' · ' + reg : nome;
  };

  // compra: operação única; confere de novo tudo antes de cobrar; qualquer falha não mexe em nada
  CS.compra = function (G, id) {
    const S = G.S, c = CS.por[id]; CS.garante(S);
    if (!c) return 'Essa casa não existe.';
    if (CS.dono(S, id)) return 'Essa casa já é sua.';
    if ((S.gold || 0) < c.preco) return 'Falta ouro: ' + c.preco + ' (você tem ' + (S.gold || 0) + ').';
    S.gold -= c.preco;
    S.casas[id] = { dia: S.dia || 1, preco: c.preco };
    if (V.estado) V.estado.emite(G, 'casa_comprada', { id });
    if (V.audio) V.audio.play('save');
    CS.salva(G);
    return null;
  };
  // salva no último espaço usado (o mesmo da Costureira): a compra não se perde se o jogo fechar
  CS.salva = function (G) {
    const slot = G.S.teste ? G.lastSlotTeste : G.lastSlot;
    if (slot && G.saveSlot) { try { const t = G.toast; G.toast = () => {}; G.saveSlot(slot); G.toast = t; } catch (e) { /* sem armazenamento */ } }
  };

  // ---------- mobília (peças do autor por tipo, sem as quebradas) ----------
  const VAR = {};
  CS.variantes = function (sub) {
    if (VAR[sub]) return VAR[sub];
    const C = V.CONSTRUCOES || {};
    return (VAR[sub] = Object.keys(C).filter((k) => C[k].tipo === 'mobilia' && C[k].sub === sub && C[k].estagio !== 'destruida' && !/quebrad|destru|ruina/.test(k)).sort());
  };
  const peca = (sub, s) => { const L = CS.variantes(sub); return L.length ? L[(s >>> 0) % L.length] : null; };
  const ALTO = 7;      // do chão (linha 10) ao teto (linha 3)
  // móvel posto no chão, na parede ou pendurado no teto, conforme a peça
  function movel(id, tx, h, extra) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!d) return null;
    h = h || d.hj; let sobe = 0;
    if (d.apoio === 'parede') sobe = 1.9 + Math.max(0, (110 - h) / 96);
    else if (d.apoio === 'teto') sobe = Math.max(0.5, ALTO - h / T() - 0.05);
    return Object.assign({ type: 'movel', peca: id, tx, ty: 10, h, sobe }, extra || {});
  }

  // ---------- os cinco serviços e a decoração por categoria ----------
  // larguras por categoria (casas maiores, salas maiores) e conjunto de cenário pintado do interior
  const LARG = [0, 34, 38, 42, 48, 54, 60, 66, 74, 84, 96];
  const TILES = [null, ['loja', 'residencia'], ['loja', 'residencia'], ['residencia', 'estalagem'], ['residencia', 'taverna'], ['taverna', 'estalagem'],
    ['fortaleza_casa', 'taverna'], ['nobre', 'fortaleza_casa'], ['nobre', 'mansao'], ['mansao', 'nobre'], ['mansao', 'biblioteca']];
  const ESCURO = [0, 0.24, 0.22, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1, 0.08, 0.06];

  const ZONAS = { sala: 'Sala', treino: 'Sala de treino', arsenal: 'Arsenal', deposito: 'Depósito', biblioteca: 'Biblioteca', quarto: 'Quarto' };
  // cada zona recebe [x0, largura] e devolve as entidades; s = semente da casa (variação por casa)
  function zona(tipo, x0, zw, c, s, ci) {
    const L = [], k = c.cat, rico = k >= 7, medio = k >= 4, mid = x0 + zw / 2;
    const p = (sub, j) => peca(sub, s + j * 7 + k);
    const add = (e) => { if (e) L.push(e); };
    const borda = (f) => x0 + Math.max(1, Math.min(zw - 1, f * zw));
    if (tipo === 'sala') {
      if (k >= 3) add(movel(k >= 8 ? 'fachada_parede_lareira_02' : 'fachada_parede_lareira_01', mid, k >= 8 ? 270 : 230));
      else add(movel(p('lareira', 0), mid, 90));
      add(movel(p(k >= 7 ? 'mesa_jantar' : 'mesa', 1), borda(0.28), k >= 7 ? 54 : 46));
      add(movel(p(k >= 6 ? 'poltrona' : 'cadeira', 2), borda(0.12), k >= 6 ? 62 : 54));
      if (medio) add(movel(p('quadro', 3), borda(0.78), 64));
      if (k >= 6) add(movel(p('lustre', 4), mid, 70 + k * 3));
      if (k >= 7) add(movel(p('relogio', 5), borda(0.9), 92));
      if (k >= 8) add(movel(p('estatua', 6), borda(0.05), 110));
      if (k >= 9) add(movel(p('tapecaria', 7), borda(0.62), 104));
      if (k <= 3) add(movel(p('janela', 8), borda(0.75), 70));
    } else if (tipo === 'quarto') {
      add(movel(p(k >= 8 ? 'penteadeira' : 'criado', 1), borda(0.15), k >= 8 ? 92 : 40));
      if (k >= 5) add(movel(p('candelabro', 2), borda(0.9), 64));
      else add(movel(p('castical_parede', 2), borda(0.88), 34));
      if (k >= 6) add(movel(p('espelho', 3), borda(0.12), 60));
      if (k >= 4) add(movel(p(rico ? 'vitral' : 'janela', 4), borda(0.55), rico ? 104 : 76));
      if (k >= 7) add(movel(p('comoda', 5), borda(0.82), 56));
      const cama = k >= 6 ? p('cama_dossel', 0) : p('cama', 0);
      L.push({ type: 'casa_servico', id: ci + '_cama', servico: 'cama', peca: cama, tx: borda(0.45), ty: 10, h: k >= 6 ? 128 : 58 });
    } else if (tipo === 'arsenal') {
      const n = Math.min(4, 1 + Math.floor(k / 3));
      for (let j = 0; j < n; j++) add(movel(p('cabide_armas', j + 1), x0 + (j + 0.7) * zw / (n + 0.4), 78));
      if (k >= 3) add(movel(p('escudo', 2), borda(0.25), 34));
      if (k >= 5) add(movel(p('armadura', 3), borda(0.9), 112));
      if (k >= 8) add(movel(p('escudo', 5), borda(0.7), 34));
      L.push({ type: 'casa_servico', id: ci + '_arsenal', servico: 'arsenal', peca: p('armario', 0), tx: borda(0.5), ty: 10, h: k >= 6 ? 128 : 110 });
    } else if (tipo === 'deposito') {
      const n = 1 + Math.floor(k / 3);
      for (let j = 0; j < n; j++) add(movel(p(['barris', 'caixa', 'sacos', 'barril'][j % 4], j + 1), x0 + 0.8 + j * Math.max(1.2, (zw - 2) / n), 50));
      if (k >= 4) add(movel(p('prateleira', 4), borda(0.82), 110));
      if (k >= 8) add(movel(p('adega', 5), borda(0.15), 100));
      L.push({ type: 'casa_servico', id: ci + '_deposito', servico: 'deposito', peca: p('bau', 0), tx: borda(0.55), ty: 10, h: 44 + k * 2 });
    } else if (tipo === 'biblioteca') {
      const n = Math.min(4, 1 + Math.floor(k / 3));
      for (let j = 0; j < n; j++) add(movel(p(j % 2 && k >= 5 ? 'estante_rolos' : 'estante', j + 1), x0 + (j + 0.6) * zw / (n + 0.2), 112));
      if (k >= 5) add(movel(p('atril', 3), borda(0.12), 54));
      if (k >= 7) add(movel(p('mesa_mapa', 4), borda(0.88), 48));
      if (k >= 9) add(movel(p('candelabro', 6), borda(0.95), 70));
      L.push({ type: 'casa_servico', id: ci + '_biblioteca', servico: 'biblioteca', peca: p('escrivaninha', 0), tx: borda(0.5), ty: 10, h: 52 + k });
    } else if (tipo === 'treino') {
      L.push({ type: 'boneco', id: ci + '_boneco', peca: p('manequim', 0), tx: borda(0.22), ty: 10, h: 100 });
      if (k >= 4) add(movel(p('alvo', 1), borda(0.08), 80));
      if (k >= 6) add(movel(p('armadura', 2), borda(0.94), 112));
      if (k >= 3) add(movel(p('tapecaria', 4), borda(0.5), 96));
      L.push({ type: 'pessoa', id: ci + '_treinador', npc: 'treinador', nome: (V.lojaHabUI && V.lojaHabUI.NOME) || 'Treinador da Guarda', loja: 'habilidades', tx: borda(0.68), ty: 10, face: -1 });
    }
    // placa da sala (o nome do cômodo na parede, para o jogador achar cada serviço)
    L.push({ type: 'casa_placa', id: ci + '_pl_' + tipo, tx: mid, ty: 10, texto: ZONAS[tipo] });
    return L;
  }
  // separação entre cômodos: coluna (casas ricas), viga com castiçal (médias), nada (as integradas)
  function divisa(tx, c, s) {
    if (c.cat >= 6) return movel(peca('coluna', s), tx, 150);
    if (c.cat >= 3) return movel(peca('castical_parede', s), tx, 34);
    return null;
  }

  function montaInterior(c, fora) {
    const R = V.ROOMS, id = CS.salaInterior(c.id), s = h32(c.id), w = LARG[c.cat] + (s % 3) * 2;
    const g = V.gradeSala(w, 12); V.preenche(g, 0, 10, w - 1, 11, 1); V.preenche(g, 0, 0, w - 1, 2, 1); V.preenche(g, 0, 0, 0, 11, 1); V.preenche(g, w - 1, 0, w - 1, 11, 1);
    const tiles = TILES[c.cat][s % 2];
    const ci = R[id] = { id, name: c.nome, scenario: fora.scenario, w, h: 12, grid: g, theme: 'interior', tileset: 'stone', tiles, noProps: true, wind: 0,
      dark: ESCURO[c.cat], audio: 'interiores', safe: true, seguro: true, semEmboscada: true, casa: c.id, spawns: { de_fora: { tx: 3, ty: 10, face: 1 } }, entities: [] };
    ci.entities.push({ type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: fora.id, spawn: 'de_' + c.id, label: 'Sair: ' + (fora.name || '').replace(/^.*?: /, '') });
    // ordem dos cômodos: a sala na entrada, o quarto no fundo; o meio varia por casa
    const meio = [['treino', 'arsenal', 'deposito', 'biblioteca'], ['arsenal', 'treino', 'biblioteca', 'deposito'], ['biblioteca', 'deposito', 'treino', 'arsenal'], ['deposito', 'arsenal', 'biblioteca', 'treino']][s % 4];
    const ordem = ['sala', ...meio, 'quarto'];
    const s0 = 6 + c.cat, resto = w - 2 - s0, zw = resto / 5;
    let x = 1;
    ordem.forEach((tipo, i) => {
      const larg = i === 0 ? s0 : zw;
      ci.entities.push(...zona(tipo, x, larg, c, s + i * 13, id));
      x += larg;
      if (i < ordem.length - 1) { const d = divisa(x, c, s + i); if (d) ci.entities.push(d); }
    });
    // janelas/vitrais de fundo e castiçais ao longo da casa (luz e identidade)
    for (let tx = 5; tx < w - 3; tx += 9 + (s % 4)) ci.entities.push(movel(peca(c.cat >= 7 ? 'castical_parede' : 'castical_parede', s + tx), tx + 0.5, 34));
    ci.entities = ci.entities.filter(Boolean);
    ci.zonas = ordem;
    return ci;
  }

  // ---------- onde cada casa fica (a fachada inteira cabe em chão plano e livre) ----------
  function topo(R, x) { const g = R.grid; for (let y = 1; y < g.length; y++) if (g[y][x] === 1 && g[y - 1][x] !== 1) return y; return -1; }
  function ocupacao(R) {
    const occ = new Array(R.w).fill(0), C = V.CONSTRUCOES || {};
    const marca = (a, b) => { for (let x = Math.max(0, Math.floor(a)); x <= Math.min(R.w - 1, Math.ceil(b)); x++) occ[x] = 1; };
    for (const e of R.entities) {
      if (e.tx == null) continue;
      if ((e.type === 'predio' || e.type === 'casa' || e.type === 'casa_venda') && C[e.fachada]) {
        const d = C[e.fachada], ww = d.w * (e.alt || d.hj) / d.h / T(), px = d.porta ? d.porta.x : 0.5; marca(e.tx - ww * px, e.tx + ww * (1 - px));
      } else if (e.type === 'movel' && C[e.peca]) { const d = C[e.peca], ww = d.w * (e.h || d.hj) / d.h / T(); marca(e.tx - ww / 2, e.tx + ww / 2); }
      else if (e.type === 'exit') marca(e.tx - 2, e.tx + 2);
      else if (e.type === 'predio' || e.type === 'casa') marca(e.tx - 3, e.tx + 3);
      else marca(e.tx - 1.5, e.tx + 1.5);
    }
    return occ;
  }
  function coloca(R, c) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[c.fachada]; if (!d || !R.grid) return null;
    const occ = ocupacao(R), px = d.porta ? d.porta.x : 0.5, pref = c.pref != null ? c.pref : Math.round(R.w / 2);
    if (c.fixo) return { tx: pref, ty: topo(R, pref), alt: c.alt };          // bairro novo: a rua foi desenhada para ela
    for (const esc of [1, 0.94, 0.88, 0.82, 0.76]) {
      const alt = Math.round(c.alt * esc), wt = d.w * alt / d.h / T(), esq = wt * px + 0.15, dir = wt * (1 - px) + 0.15;
      const pta = V.portasAdultas && V.portasAdultas.porta(c.fachada, alt); if (esc < 1 && pta && pta < 128) continue;   // não encolhe a porta abaixo de um adulto (19/11)
      for (let k = 0; k < R.w * 2; k++) {
        const tx = pref + (k % 2 ? -1 : 1) * Math.ceil(k / 2); if (tx < 3 || tx > R.w - 4) continue;
        const a = Math.floor(tx + 0.5 - esq), b = Math.floor(tx + 0.5 + dir - 0.001); if (a < 2 || b > R.w - 3) continue;
        const t0 = topo(R, tx); if (t0 < 4) continue;
        let ok = true; for (let x = a; x <= b && ok; x++) if (occ[x] || topo(R, x) !== t0) ok = false;
        if (ok) return { tx, ty: t0, alt };
      }
    }
    return null;
  }

  // a casa cresceu para a porta ter tamanho de adulto (19/11) e não coube na rua: a rua ganha o trecho que falta.
  // Abre colunas de chão liso num ponto livre perto do lugar preferido e empurra para a direita tudo o que vinha
  // depois (entidades, pontos de chegada, praça). Antes de qualquer sala ser carregada: nada no jogo guardou posição.
  function abreEspaco(R, c) {
    const d = V.CONSTRUCOES && V.CONSTRUCOES[c.fachada]; if (!d || !R.grid || c.fixo) return null;
    const occ = ocupacao(R), pref = c.pref != null ? c.pref : Math.round(R.w / 2), g = R.grid;
    const N = Math.ceil(d.w * c.alt / d.h / T()) + 2;
    const liso = (x) => { const t = topo(R, x); if (t < 4) return false; for (let y = Math.max(0, t - 7); y < g.length; y++) if ((y < t ? g[y][x] !== 0 : g[y][x] !== 1)) return false; return true; };
    let x0 = -1;
    for (let k = 0; k < R.w * 2 && x0 < 0; k++) {
      const tx = pref + (k % 2 ? -1 : 1) * Math.ceil(k / 2); if (tx < 6 || tx > R.w - 8) continue;
      if (!occ[tx] && !occ[tx - 1] && liso(tx) && liso(tx - 1) && liso(tx + 1) && topo(R, tx - 1) === topo(R, tx) && !(V.World.rampaY && (V.World.rampaY(R, tx * T()) != null || V.World.rampaY(R, (tx + 1) * T()) != null))) x0 = tx;
    }
    if (x0 < 0) return null;
    for (const linha of g) linha.splice(x0, 0, ...new Array(N).fill(linha[x0]));
    R.w += N;
    for (const e of R.entities) if (e.tx != null && e.tx >= x0) e.tx += N;
    for (const k in R.spawns) if (R.spawns[k].tx >= x0) R.spawns[k].tx += N;
    if (R.praca != null && R.praca >= x0) R.praca += N;
    CS.abertas = CS.abertas || []; CS.abertas.push(R.id + ':' + x0 + '+' + N);
    const px = d.porta ? d.porta.x : 0.5, wt = d.w * c.alt / d.h / T();
    return { tx: Math.round(x0 + 1 + wt * px - 0.5), ty: topo(R, x0), alt: c.alt };
  }

  // bairros novos: rua ao ar livre com as casas em fila, cerca e vasos entre elas
  function montaBairro(b) {
    const R = V.ROOMS, pai = R[b.de]; if (!pai) return null;
    const casas = V.CASAS.filter((c) => c.sala === b.id), C = V.CONSTRUCOES || {};
    let x = 10; const pos = [];
    for (const c of casas) {
      const d = C[c.fachada]; if (!d) continue;
      const wt = d.w * c.alt / d.h / T(), px = d.porta ? d.porta.x : 0.5;
      pos.push([c, Math.round(x + wt * px)]); x += wt + 5;
    }
    const w = Math.ceil(x + 6);
    const g = V.gradeSala(w, 12); V.preenche(g, 0, 10, w - 1, 11, 1); V.preenche(g, 0, 0, 0, 11, 1); V.preenche(g, w - 1, 0, w - 1, 11, 1);
    const sala = R[b.id] = { id: b.id, name: b.nome, scenario: b.cen, w, h: 12, grid: g, theme: 'dusk', tileset: 'stone', tiles: b.tiles, bg: b.bg, audio: b.audio, noProps: true,
      wind: 0.06, dark: 0.03, safe: true, semEmboscada: true, spawns: { inicio: { tx: 3, ty: 10, face: 1 } }, entities: [] };
    sala.entities.push({ type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: b.de, spawn: 'de_' + b.id, label: 'Voltar: ' + (pai.name || '').replace(/^.*?: /, '') }, { type: 'sign', tx: 5, ty: 10, text: b.placa });
    for (const [c, tx] of pos) { c.pref = tx; c.fixo = true; }
    // entre as casas: gradil, vaso e banco (a rua de quem tem dinheiro)
    for (let i = 0; i + 1 < pos.length; i++) {
      const meio = Math.round((pos[i][1] + pos[i + 1][1]) / 2) + 2, s = h32(b.id) + i;
      sala.entities.push(Object.assign(movel(peca('gradil', s), meio, 56) || {}, { fundo: true }));
    }
    sala.entities.push(movel(peca('estatua', h32(b.id)), w - 4, 120));
    sala.entities = sala.entities.filter((e) => e && e.type);
    // o arco na sala de origem
    pai.spawns['de_' + b.id] = { tx: b.porta, ty: 10, face: 1 };
    pai.entities.push({ type: 'predio', id: 'pv_' + b.id, tx: b.porta, ty: 10, to: b.id, spawn: 'inicio', label: b.nome.replace(/^.*?: /, ''), fachada: b.arco, alt: b.alt });
    return sala;
  }

  CS.monta = function () {
    if (CS._montou) return; CS._montou = true;
    for (const b of V.CASAS_BAIRROS || []) montaBairro(b);
    for (const c of V.CASAS) {
      const R = V.ROOMS[c.sala]; CS.por[c.id] = c; CS.lista.push(c);
      if (!R) { CS.falhas.push(c.id + ': sala ' + c.sala + ' não existe'); continue; }
      const p = coloca(R, c) || abreEspaco(R, c);
      if (!p) { CS.falhas.push(c.id + ': sem espaço em ' + c.sala); continue; }
      c.salaFora = R.id; c.tx = p.tx; c.ty = p.ty; c.altUsada = p.alt;
      R.entities.push({ type: 'casa_venda', id: 'cv_' + c.id, casa: c.id, tx: p.tx, ty: p.ty, fachada: c.fachada, alt: p.alt });
      R.spawns['de_' + c.id] = { tx: p.tx, ty: p.ty, face: 1 };
      c.interior = montaInterior(c, R).id;
    }
  };

  // ---------- marcadores (ícones do autor: casa vermelha à venda, casa verde sua) ----------
  const imgs = {};
  const img = (n) => { let i = imgs[n]; if (!i) { i = imgs[n] = new Image(); i.decoding = 'async'; i.src = 'assets/ui/marcadores/' + n + '.webp'; } return i.complete && i.naturalWidth ? i : null; };
  CS.desenhaMarcador = function (ctx, dono, x, y, s) {
    const i = img(dono ? 'casa_propria' : 'casa_venda');
    if (i) { const q = s / Math.max(i.naturalWidth, i.naturalHeight); ctx.drawImage(i, x - i.naturalWidth * q / 2, y - i.naturalHeight * q, i.naturalWidth * q, i.naturalHeight * q); return; }
    // reserva (antes da imagem chegar): casinha pintada
    ctx.save(); ctx.fillStyle = dono ? '#3fae4a' : '#c23a2e'; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.45, y - s * 0.55); ctx.lineTo(x + s * 0.35, y - s * 0.55); ctx.lineTo(x + s * 0.35, y - s * 0.1);
    ctx.lineTo(x - s * 0.35, y - s * 0.1); ctx.lineTo(x - s * 0.35, y - s * 0.55); ctx.lineTo(x - s * 0.45, y - s * 0.55); ctx.closePath(); ctx.fill(); ctx.restore();
  };

  // ---------- entidades ----------
  function instalaKinds() {
    const K = V.KINDS; if (!K || K.casa_venda) return;
    K.casa_venda = {
      make(d) { const c = CS.por[d.casa]; return { id: d.id, casa: d.casa, x: (d.tx + 0.5) * T(), y: d.ty * T(), fachada: d.fachada, alt: d.alt, t: (h32(d.id) % 100) / 10 }; },
      rect() { return { x: this.x - 34, y: this.y - 104, w: 68, h: 106 }; },
      prompt(G) { const c = CS.por[this.casa]; return CS.dono(G.S, this.casa) ? 'Entrar: ' + c.nome : 'Casa à venda: ' + c.nome + ' (' + c.preco + ' de ouro)'; },
      interact(G) {
        const c = CS.por[this.casa];
        if (CS.dono(G.S, this.casa)) { if (V.audio) V.audio.play('door'); G.changeRoom(c.interior, 'de_fora'); return; }
        CS.abreCompra(G, this.casa);
      },
      update(dt) { this.t += dt; },
      draw(ctx, cam, G) {
        const x = this.x - cam.x, y = this.y - cam.y;
        if (!(V.art.desenhaConstrucao && V.art.desenhaConstrucao(ctx, this.fachada, x, y, this.alt)) && V.KINDS.casa && V.KINDS.casa.draw) V.KINDS.casa.draw.call(this, ctx, cam, G);
        const dono = CS.dono(G.S, this.casa), b = Math.sin(this.t * 2.4) * 3;
        // marcador sobre a porta (vermelho: à venda e trancada; verde: sua)
        CS.desenhaMarcador(ctx, dono, x, y - 118 + b, 38);
        // placa de perto: preço ou "sua casa"
        const P = G.player; if (P && Math.abs(P.x + P.w / 2 - this.x) < 260) {
          const c = CS.por[this.casa], txt = dono ? 'SUA CASA' : 'À VENDA · ' + c.preco + ' de ouro';
          ctx.save(); ctx.font = 'bold 12px Georgia, serif'; const tw = ctx.measureText(txt).width + 14;
          ctx.fillStyle = 'rgba(14,10,7,0.82)'; ctx.fillRect(x - tw / 2, y - 168 + b, tw, 18);
          ctx.strokeStyle = dono ? '#4fbf5a' : '#d0483a'; ctx.lineWidth = 1.2; ctx.strokeRect(x - tw / 2 + 0.5, y - 168 + b + 0.5, tw - 1, 17);
          ctx.fillStyle = dono ? '#bfeec2' : '#ffd0c4'; ctx.textAlign = 'center'; ctx.fillText(txt, x, y - 155 + b); ctx.restore();
        }
      },
    };
    // serviços do interior: cama, Arsenal, Depósito, Biblioteca (a peça do móvel é o próprio ponto de uso)
    const PROMPT = { cama: 'Cama: descansar e salvar', arsenal: 'Arsenal (o mesmo de todas as casas)', deposito: 'Depósito (o mesmo de todas as casas)', biblioteca: 'Biblioteca' };
    K.casa_servico = {
      make(d) { const h = V.construcoes && V.construcoes.alturaMovel ? V.construcoes.alturaMovel(d.peca, d.h) : d.h; return { id: d.id, servico: d.servico, peca: d.peca, x: (d.tx + 0.5) * T(), y: d.ty * T(), h }; },
      rect() { return { x: this.x - 40, y: this.y - 96, w: 80, h: 98 }; },
      prompt() { return PROMPT[this.servico]; },
      interact(G) { CS.usa(G, this.servico, this); },
      update() {},
      draw(ctx, cam) { if (V.art.desenhaPeca) V.art.desenhaPeca(ctx, this.peca, this.x - cam.x, this.y - cam.y, this.h); },
    };
    // placa com o nome do cômodo, na parede de cima
    K.casa_placa = {
      make(d) { return { id: d.id, x: (d.tx + 0.5) * T(), y: d.ty * T(), texto: d.texto }; },
      update() {},
      draw(ctx, cam) {
        const x = this.x - cam.x, y = 4.15 * T() - cam.y; if (x < -120 || x > V.W + 120) return;
        ctx.save(); ctx.font = 'bold 12px Georgia, serif'; const tw = ctx.measureText(this.texto).width + 18;
        ctx.fillStyle = 'rgba(40,28,16,0.85)'; ctx.fillRect(x - tw / 2, y, tw, 20); ctx.strokeStyle = 'rgba(200,160,90,0.8)'; ctx.strokeRect(x - tw / 2 + 0.5, y + 0.5, tw - 1, 19);
        ctx.fillStyle = '#efdcae'; ctx.textAlign = 'center'; ctx.fillText(this.texto, x, y + 14); ctx.restore();
      },
    };
  }

  CS.usa = function (G, servico, e) {
    const EC = V.economia;
    if (servico === 'cama') { G.menu = { type: 'casa_cama', idx: 0, msg: null, at: e ? { x: e.x - G.player.w / 2, y: G.player.y, face: 1 } : null }; if (V.audio) V.audio.play('ui'); }
    else if (servico === 'arsenal' && EC) EC.abreArsenal(G);
    else if (servico === 'deposito' && EC) EC.abreArmazem(G);
    else if (servico === 'biblioteca') { if (V.biblioteca && V.biblioteca.abre) V.biblioteca.abre(G); else G.toast('Os livros ainda estão nas caixas.'); }
  };

  // ---------- menus ----------
  CS.abreCompra = function (G, id) { G.menu = { type: 'casa_compra', casa: id, sel: 0, conf: false, msg: null }; if (V.audio) V.audio.play('ui'); };
  function confirma(G, m) {
    if (m.trava && performance.now() < m.trava) return;           // toque duplo / clique repetido: uma cobrança só
    m.trava = performance.now() + 600;
    const err = CS.compra(G, m.casa); m.conf = false;
    if (err) { m.msg = err; if (V.audio) V.audio.play('land'); return; }
    G.menu = { type: 'casa_comprada', casa: m.casa, idx: 0, t: 0 };
    G.toast('Casa comprada: ' + CS.por[m.casa].nome + '.');
  }
  function pede(G, m) {
    const c = CS.por[m.casa];
    if (CS.dono(G.S, m.casa)) { m.msg = 'Essa casa já é sua.'; return; }
    if ((G.S.gold || 0) < c.preco) { m.msg = 'Falta ouro: faltam ' + (c.preco - (G.S.gold || 0)) + ' de ouro. Nada foi cobrado.'; if (V.audio) V.audio.play('land'); return; }
    m.conf = true; m.msg = null;
  }
  const cancela = (G) => { G.menu = null; G.toast('Compra cancelada. Nada foi cobrado.'); };

  function menus() {
    const UI = U(); if (!UI || UI.MENUS.casa_compra) return;
    const ok = () => { const In = I(), c = In.pressed('interact') || In.pressed('jump'); if (c) { In.consume('interact'); In.consume('jump'); } return c; };
    const sai = () => { const In = I(); if (In.pressed('pause')) { In.consume('pause'); return true; } return false; };
    UI.MENUS.casa_compra = {
      update(G, m) {
        const In = I();
        if (m.conf) {
          if (sai()) { m.conf = false; m.msg = 'Voltou. Nada foi cobrado.'; return; }
          if (ok()) confirma(G, m);
          return;
        }
        if (sai()) { cancela(G); return; }
        if (In.pressed('left') || In.pressed('right') || In.pressed('up') || In.pressed('down')) { ['left', 'right', 'up', 'down'].forEach((a) => In.consume(a)); m.sel = 1 - m.sel; if (V.audio) V.audio.play('ui'); }
        if (ok()) { if (m.sel === 0) pede(G, m); else cancela(G); }
      },
      draw(ctx, G, m, k) {
        const c = CS.por[m.casa], S = G.S, Wd = W(), Hd = H(), tem = S.gold || 0, falta = Math.max(0, c.preco - tem);
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, Wd, Hd);
        const x = 90, y = 46, w = Wd - 180, h = Hd - 92; k.panel(ctx, x, y, w, h, 0.97);
        // a fachada
        const bx = x + 24, by = y + 24, bw = 330, bh = 250;
        ctx.fillStyle = 'rgba(30,24,18,0.9)'; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = 'rgba(176,138,58,0.6)'; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        const d = V.CONSTRUCOES[c.fachada];
        if (d && V.art.desenhaPeca) { const esc = Math.min((bw - 30) / d.w, (bh - 40) / d.h); V.art.desenhaPeca(ctx, c.fachada, bx + bw / 2, by + bh - 16, d.h * esc); }
        CS.desenhaMarcador(ctx, CS.dono(S, c.id), bx + bw - 26, by + 48, 36);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.textAlign = 'left';
        for (const [i, l] of k.wrap(ctx, c.visual, bw).slice(0, 2).entries()) ctx.fillText(l, bx, by + bh + 18 + i * 15);
        // dados
        const tx = bx + bw + 26, tw = x + w - 24 - tx; let ty = by + 16;
        ctx.fillStyle = '#f0d9a0'; ctx.font = k.font(22, 'bold'); for (const l of k.wrap(ctx, c.nome, tw).slice(0, 2)) { ctx.fillText(l, tx, ty + 8); ty += 26; }
        ctx.fillStyle = '#d9a35a'; ctx.font = k.font(13, 'bold'); ctx.fillText(CS.dono(S, c.id) ? 'SUA PROPRIEDADE' : 'À VENDA', tx, ty + 8); ty += 26;
        const linha = (rot, val, cor) => { ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(13); ctx.fillText(rot, tx, ty); ctx.fillStyle = cor || '#e6d6b0'; ctx.font = k.font(14, 'bold'); ctx.fillText(val, tx + 92, ty, tw - 92); ty += 22; };
        linha('Local', CS.regiao(c)); linha('Categoria', CS.categoria(c)); linha('Preço', c.preco + ' de ouro', '#e0b84a'); linha('Seu ouro', tem + (falta ? '  (faltam ' + falta + ')' : ''), falta ? '#ff8a7a' : '#a8e0a0');
        ty += 6; ctx.fillStyle = '#c9b48a'; ctx.font = k.font(13, 'bold'); ctx.fillText('Por dentro', tx, ty); ty += 18;
        ctx.font = k.font(12); ctx.fillStyle = '#bfae88';
        for (const t of ['Quarto com cama: descansar e salvar o jogo', 'Arsenal e Depósito: os mesmos de todas as casas', 'Biblioteca: builds, Bestiário, poções e venenos', 'Sala de treino com o Treinador da Guarda', 'Lugar seguro: nenhuma criatura entra']) { ctx.fillText('· ' + t, tx, ty, tw); ty += 16; }
        if (m.msg) { ctx.fillStyle = '#ffb080'; ctx.font = k.font(13, 'bold'); ctx.textAlign = 'center'; ctx.fillText(m.msg, x + w / 2, y + h - 74, w - 40); ctx.textAlign = 'left'; }
        // botões
        const bY = y + h - 58, dono = CS.dono(S, c.id);
        k.botao(ctx, x + w / 2 - 230, bY, 210, 42, dono ? 'Já é sua' : 'Comprar (' + c.preco + ')', () => { if (m.sel !== 0) m.sel = 0; pede(G, m); }, { escolhido: m.sel === 0, desligado: dono || falta > 0, motivo: dono ? 'Essa casa já é sua.' : 'Faltam ' + falta + ' de ouro. Nada foi cobrado.' });
        k.botao(ctx, x + w / 2 + 20, bY, 210, 42, 'Cancelar', () => cancela(G), { escolhido: m.sel === 1 });
        if (!k.toque()) { ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(11); ctx.textAlign = 'center'; ctx.fillText('← → escolher · E confirmar · Esc cancelar', x + w / 2, y + h - 6); ctx.textAlign = 'left'; }
        if (m.conf) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, Wd, Hd);
          k.panel(ctx, Wd / 2 - 250, 170, 500, 200, 0.99);
          ctx.textAlign = 'center'; ctx.fillStyle = '#f0d9a0'; ctx.font = k.font(19, 'bold'); ctx.fillText('Comprar ' + c.nome + '?', Wd / 2, 210, 460);
          ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(14); ctx.fillText(c.preco + ' de ouro. Fica com ' + (tem - c.preco) + '.', Wd / 2, 240);
          ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('A casa é sua para sempre: a morte e as viagens não a tiram.', Wd / 2, 262);
          k.botao(ctx, Wd / 2 - 210, 296, 190, 46, 'Confirmar', () => confirma(G, m));
          k.botao(ctx, Wd / 2 + 20, 296, 190, 46, 'Voltar', () => { m.conf = false; m.msg = 'Voltou. Nada foi cobrado.'; });
          if (!k.toque()) { ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(11); ctx.fillText('E confirmar · Esc voltar', Wd / 2, 360); }
          ctx.textAlign = 'left';
        }
      },
    };
    // depois da compra: confirmação visual e "entrar agora"
    UI.MENUS.casa_comprada = {
      update(G, m, dt) {
        m.t += dt; const In = I(); U().kit.nav(m, 2);
        if (sai()) { G.menu = null; return; }
        if (ok()) { if (m.idx === 0) CS.entra(G, m.casa); else G.menu = null; }
      },
      draw(ctx, G, m, k) {
        const c = CS.por[m.casa], Wd = W(); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, Wd, H());
        k.panel(ctx, Wd / 2 - 260, 120, 520, 280, 0.98);
        const a = Math.min(1, m.t * 3); ctx.globalAlpha = a;
        CS.desenhaMarcador(ctx, true, Wd / 2, 210, 64 + 8 * Math.sin(m.t * 4));
        ctx.textAlign = 'center'; ctx.fillStyle = '#bfeec2'; ctx.font = k.font(24, 'bold'); ctx.fillText('A casa é sua!', Wd / 2, 246);
        ctx.fillStyle = '#e6d6b0'; ctx.font = k.font(15); ctx.fillText(c.nome, Wd / 2, 272, 480);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('O marcador ficou verde. O jogo foi salvo no último espaço usado.', Wd / 2, 294, 480);
        ctx.globalAlpha = 1;
        ['Entrar agora', 'Fechar'].forEach((t, i) => { const yy = 322 + i * 34, sel = m.idx === i; ctx.fillStyle = sel ? '#f0d9a0' : '#a89470'; ctx.font = k.font(sel ? 17 : 15, sel ? 'bold' : ''); ctx.fillText(t, Wd / 2, yy); k.linha(m, 'idx', i, Wd / 2 - 150, yy - 22, 300, 32); });
        ctx.textAlign = 'left';
      },
    };
    // a cama: descansar, salvar, cancelar
    UI.MENUS.casa_cama = {
      itens: ['Descansar', 'Salvar o jogo', 'Cancelar'],
      update(G, m) {
        U().kit.nav(m, 3);
        if (sai()) { G.menu = null; return; }
        if (!ok()) return;
        if (m.idx === 0) { CS.descansa(G); m.msg = 'Zero descansou. A vida está cheia.'; }
        else if (m.idx === 1) { G.restAt = m.at || { x: G.player.x, y: G.player.y, face: G.player.face }; U().openSave('rest'); }
        else G.menu = null;
      },
      draw(ctx, G, m, k) {
        const Wd = W(), Hd = H(); k.panel(ctx, Wd / 2 - 210, Hd / 2 - 120, 420, 240);
        ctx.textAlign = 'center'; ctx.fillStyle = '#e8c070'; ctx.font = k.font(22, 'bold'); ctx.fillText('CAMA', Wd / 2, Hd / 2 - 82);
        ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12); ctx.fillText('Casa segura. Nada entra aqui.', Wd / 2, Hd / 2 - 62);
        this.itens.forEach((t, i) => { const yy = Hd / 2 - 24 + i * 38, sel = m.idx === i; ctx.fillStyle = sel ? '#f0d9a0' : '#a89470'; ctx.font = k.font(sel ? 19 : 17, sel ? 'bold' : ''); ctx.fillText(t, Wd / 2, yy); k.linha(m, 'idx', i, Wd / 2 - 180, yy - 24, 360, 34); });
        if (m.msg) { ctx.fillStyle = '#a8e0a0'; ctx.font = k.font(13); ctx.fillText(m.msg, Wd / 2, Hd / 2 + 100); }
        ctx.fillStyle = '#7a6a50'; ctx.font = k.font(11); ctx.fillText(k.toque() ? k.DICA_TOQUE : '↑ ↓ escolher · E confirmar · Esc sair', Wd / 2, Hd / 2 + 114);
        ctx.textAlign = 'left';
      },
    };
  }
  // descanso na cama: o relógio do mundo anda (V.mundo.descansa) e a vida enche; a casa é segura, então é inteira
  CS.descansa = function (G) {
    const S = G.S;
    S.hp = S.maxHp;
    S.energia = 100; S.poison = 0;
    if (V.mundo && V.mundo.descansa) V.mundo.descansa(G);
    if (V.audio) V.audio.play('save');
    if (V.estado) V.estado.emite(G, 'descansou', { casa: G.room && G.room.casa });
  };
  CS.entra = function (G, id) {
    const c = CS.por[id]; if (!c || !CS.dono(G.S, id)) return false;
    G.menu = null; if (V.audio) V.audio.play('door'); G.changeRoom(c.interior, 'de_fora'); return true;
  };

  // ---------- segurança e controle de acesso ----------
  CS.hostil = (e) => !!e && !e.dead && ((V.Enemy && e instanceof V.Enemy) || e.hostil || e.inimigo || e.kind === 'enemy' || e.kind === 'chefe' || e.kind === 'gigante');
  CS.limpaHostis = function (G) { const n = G.ents.length; G.ents = G.ents.filter((e) => !CS.hostil(e)); if (G.ents.length !== n) { G.arenaFight = false; G.arenaFoe = null; } return n - G.ents.length; };

  function ganchos() {
    const G = V.game; if (!G || G._casas) return; G._casas = true;
    const lr = G.loadRoom;
    G.loadRoom = function (id, spawn, at) {
      const R = V.ROOMS[id];
      // ninguém entra numa casa que não é sua, por nenhum caminho
      if (R && R.casa && !CS.dono(G.S, R.casa)) { const c = CS.por[R.casa]; G.toast('Essa casa não é sua.'); return lr.call(this, c.salaFora, 'de_' + c.id, null); }
      const r = lr.apply(this, arguments);
      if (G.room && G.room.casa) CS.limpaHostis(G);
      // saindo de uma casa: criatura colada na porta é afastada (ninguém fica preso na entrada)
      if (typeof spawn === 'string' && /^de_cs_/.test(spawn) && G.player) {
        const px = G.player.x;
        for (const e of G.ents) if (CS.hostil(e) && Math.abs(e.x - px) < 5 * T()) { e.x = px + (e.x >= px ? 1 : -1) * 9 * T(); if (e.vx != null) e.vx = 0; }
      }
      return r;
    };
    const ng = G.newGame; if (ng) G.newGame = function () { const r = ng.apply(this, arguments); CS.garante(G.S); return r; };   // jogo novo: nenhuma casa
    // dentro de casa nem o medo sussurra: sem vulto no fundo, sem olhos, sem grave de tensão
    if (V.medo && V.medo.update) { const mu = V.medo.update; V.medo.update = function (dt, G2) { if (G2 && G2.room && G2.room.casa) { const M = V.medo; M.vulto = null; M.olhos.length = 0; M.nivel = 0; M.quieto(); return; } return mu.apply(this, arguments); }; }
    const up = G.update;
    G.update = function () { if (G.room && G.room.casa && G.ents.some(CS.hostil)) CS.limpaHostis(G); return up.apply(this, arguments); };
  }

  // ---------- mapa: ícones no minimapa e no mapa completo ----------
  CS.daSala = (id) => CS.lista.filter((c) => c.salaFora === id);
  CS.conhecida = (S, c) => CS.dono(S, c.id) || !!((S.visitas && S.visitas[c.salaFora]) || (S.visited && S.visited[c.salaFora]));
  CS.daRegiao = (S, cen) => CS.lista.filter((c) => { const R = V.ROOMS[c.salaFora]; return R && R.scenario === cen && CS.conhecida(S, c); });

  CS.instala = function () {
    if (CS._ok) return; CS._ok = true;
    if (!V.CASAS || !V.ROOMS) return;
    instalaKinds(); CS.monta(); menus(); ganchos();
    const mg = V.estado.migra; V.estado.migra = function (S) { const r = mg.apply(this, arguments); CS.garante(S); return r; };
    if (V.game && V.game.S) CS.garante(V.game.S);
    // presença: a porta da casa está sempre no mundo (o marcador muda sozinho); o interior não tem rotina
    if (V.cartografia) {
      const CT = V.cartografia;
      CT.extraMini = function (ctx, G, e, xx, yy) { if (e.type !== 'casa_venda') return false; CS.desenhaMarcador(ctx, CS.dono(G.S, e.casa), xx, yy + 2, 13); return true; };
      CT.extraNo = function (ctx, G, n, p) {
        const L = CS.daRegiao(G.S, n); if (!L.length) return;
        const minha = L.some((c) => CS.dono(G.S, c.id)), venda = L.some((c) => !CS.dono(G.S, c.id));
        if (venda) CS.desenhaMarcador(ctx, false, p.x - 13, p.y - 6, 12);
        if (minha) CS.desenhaMarcador(ctx, true, p.x + (venda ? 13 : -13), p.y - 6, 12);
      };
      CT.extraPainel = function (ctx, G, n, x, y, w, k) {
        const L = CS.daRegiao(G.S, n); if (!L.length) return y;
        ctx.font = k.font(12, 'bold'); ctx.fillStyle = 'rgba(240,230,200,0.85)'; ctx.fillText('Casas', x, y + 8); y += 16;
        ctx.font = k.font(11);
        for (const c of L.slice(0, 6)) { const d = CS.dono(G.S, c.id); CS.desenhaMarcador(ctx, d, x + 6, y + 10, 12); ctx.fillStyle = d ? '#a8e0a0' : '#ffb4a8'; ctx.fillText(c.nome + (d ? ' (sua)' : ' · ' + c.preco), x + 16, y + 8, w - 16); y += 15; }
        if (L.length > 6) { ctx.fillStyle = 'rgba(240,230,200,0.6)'; ctx.fillText('+' + (L.length - 6) + ' casas', x + 16, y + 8); y += 15; }
        return y + 4;
      };
    }
  };
})(window.V);
