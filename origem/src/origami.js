(function (V) {
  'use strict';
  // ORIGAMI, HABILIDADES, SP, POÇÕES E LEVEL UP (superprompt do autor de 18/11). Integra o que já existia:
  //  - técnicas e níveis: V.TECNICAS (data/progressao.js) e src/tecnicas.js (TC.usa, TC.aprende, recargas);
  //  - SP = a energia que já movia guarda e técnicas (S.energia, 0..100, regenera; custo próprio de cada técnica);
  //  - evolução: a Ficha que já existe (V.economia.abreAtributos, abas Atributos e Técnicas).
  // O que muda:
  //  1. ORIGAMI não é mais um golpe. Zero manifesta a aura do seu elemento (sombra, A.AURA_RGB.sombra) e abre o
  //     painel com os SEIS espaços equipados; escolher prepara a técnica (S.tecPreparada).
  //  2. TÉCNICA executa só a técnica preparada (src/tecnicas.js), conferindo SP, recarga, arma e situação.
  //  3. Bolsa > HABILIDADES: todas as técnicas de Zero (aprendidas e por aprender, com estado), detalhe e os seis
  //     espaços "Habilidades equipadas — Origami" (equipar, trocar, reordenar, esvaziar). Salvo em S.origami.
  //  4. O antigo Passo Sombrio (o "ataque" do botão Origami, etapa 148) virou a técnica 'passo_sombrio'.
  //  5. Poção Vermelha (vida) e Poção Azul (SP), achadas às vezes em vasos e caixotes, ao lado do ouro.
  //  6. Botão LEVEL UP! sempre que houver ponto de atributo ou técnica a aprender: abre a Ficha existente.
  const OG = (V.origami = {});
  const T = () => V.TECNICAS, TC = () => V.tecnicas, I = V.input, W = V.W, H = V.H;
  const SP_MAX = 100;
  OG.sp = (S) => (S.energia == null ? SP_MAX : S.energia);

  // ---------- técnica nova: Passo Sombrio (o antigo efeito do botão Origami) ----------
  const OR = () => V.BALANCE.origami;
  const custoPasso = (S) => Math.round(OR().custo * (V.economia ? V.economia.efeito(S).origami : 1));
  V.TECNICAS.passo_sombrio = {
    classe: 'aprendiz', nome: 'Passo Sombrio', max: 1, tipo: 'ativa', missao: 148, elemento: 'sombra',
    energia: () => custoPasso(V.game && V.game.S ? V.game.S : {}), recarga: () => 0.6,
    desc: () => 'Origami Sombra: Zero vira fumaça por um instante e atravessa alguns metros num avanço intocável. Não funciona sob o Selo da Ordem.',
  };

  // ---------- ícones das técnicas: medalhão com uma peça da arte do jogo dentro ----------
  const ART = {
    instinto: 'raiz_amarga', atadura: 'trapo', golpe_gemeo: 'adaga_descarte', passo_areia: 'pena_vento', mao_leve: 'bolsa_moedas',
    sumir_areia: 'po_ruina', ferrao: 'ferrao_vespa', raiz_limpa: 'raiz_amarga', recuo: 'pena_escarpa', areia_olhos: 'cinza_fosso', pedra: 'sal_pedra',
    mao_direita: 'katares_rayden', mao_esquerda: 'katares_rayden', mestria_katares: 'katares_rayden', oito_cortes: 'katares_rayden',
    veu_sombra: 'po_sombrio', dente_areia: 'chifre_topo', lamina_venenosa: 'frasco_mortal', resposta_venenosa: 'escama_lodo', nevoa_toxica: 'cha_raiz',
    semente_veneno: 'casco_duna', faca_arremessada: 'faca_deserto', katares_avancadas: 'katares_rayden', veneno_mortal: 'frasco_mortal',
    lamina_mortal: 'adaga_garra', corte_fantasma: 'katana_ossos', tempestade_laminas: 'espada_ferro', venenos_lamina: 'seiva_negra',
    passo_fantasma: 'cinza_viva', cruz_rubra: 'katana_rubi', passo_sombrio: 'cinza_viva',
  };
  const ANEL = { ativa: '#c9a35a', alternavel: '#8a6ac8', passiva: '#77706a' };
  OG.icone = function (ctx, id, x, y, r, apagado) {
    const t = T()[id]; if (!t) return;
    ctx.save();
    const g = ctx.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#3a2c22'); g.addColorStop(1, '#0d0907');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 2, 0, 7); ctx.clip();
    if (apagado) ctx.globalAlpha *= 0.35;
    const art = ART[id]; if (art) V.drawItem(ctx, art, x, y + 1, r * 1.35);
    ctx.restore();
    ctx.strokeStyle = apagado ? '#4a3f30' : ANEL[t.tipo] || ANEL.ativa; ctx.lineWidth = Math.max(2, r * 0.11); ctx.beginPath(); ctx.arc(x, y, r - 1, 0, 7); ctx.stroke();
    ctx.restore();
  };

  // ---------- estado ----------
  const init = (S) => (TC() ? TC().init(S) : S);
  OG.aprendida = (S, id) => !!(T()[id] && TC().nivel(S, id) > 0);
  OG.equipavel = (id) => !!(T()[id] && T()[id].tipo !== 'passiva');
  OG.temAtiva = (S) => !!S && Object.keys(T()).some((id) => OG.equipavel(id) && OG.aprendida(S, id));
  // todas as técnicas que Zero conhece ou pode vir a aprender na classe atual (com estado), aprendidas primeiro
  OG.lista = function (S) {
    init(S);
    const L = TC().lista(S).filter((id) => !T()[id].missao || OG.aprendida(S, id));
    for (const id in T()) if (OG.aprendida(S, id) && !L.includes(id)) L.push(id);
    return L.sort((a, b) => (OG.aprendida(S, b) - OG.aprendida(S, a)) || (OG.equipavel(b) - OG.equipavel(a)));
  };
  // põe a técnica no espaço i (0..5). Já equipada noutro espaço: troca os dois de lugar (nunca duplica).
  OG.equipa = function (S, id, i) {
    init(S);
    if (!T()[id]) return 'Técnica desconhecida.';
    if (!OG.aprendida(S, id)) return T()[id].nome + ' ainda está bloqueada: aprenda na Ficha.';
    if (!OG.equipavel(id)) return T()[id].nome + ' é passiva: já vale o tempo todo, não ocupa espaço.';
    if (!(i >= 0 && i < 6)) return 'O Origami tem seis espaços.';
    const j = S.origami.indexOf(id);
    if (j === i) return null;
    if (j >= 0) S.origami[j] = S.origami[i];
    S.origami[i] = id;
    return null;
  };
  OG.tira = function (S, i) { init(S); const id = S.origami[i]; S.origami[i] = null; if (id && S.tecPreparada === id) S.tecPreparada = null; return id; };
  OG.troca = function (S, i, j) { init(S); const a = S.origami[i]; S.origami[i] = S.origami[j]; S.origami[j] = a; };
  // situação da técnica agora (para o painel e o botão): null = pronta
  OG.situacao = function (G, id) {
    const S = G.S, t = T()[id]; if (!t) return 'vazio';
    const n = Math.max(1, TC().nivel(S, id));
    if (G.room && G.room.selo) return 'Selo da Ordem';
    const rc = TC().recarga(id); if (rc > 0) return 'recarga ' + rc.toFixed(1) + ' s';
    if (t.arma && !t.arma.includes(TC().cat(G))) return 'pede ' + (t.arma.includes('katar') ? 'katares' : t.arma.includes('dagger') ? 'adaga' : t.arma[0]);
    const c = t.energia ? t.energia(n) : 0; if (OG.sp(S) < c) return 'SP insuficiente';
    return null;
  };
  OG.custo = (S, id) => { const t = T()[id]; return t && t.energia ? t.energia(Math.max(1, TC().nivel(S, id))) : 0; };

  // ---------- pendências da evolução (botão LEVEL UP) ----------
  OG.pendencias = function (S) {
    if (!S || !TC()) return { n: 0 };
    const at = S.pontos || 0;
    const aprend = (S.pontosTec || 0) > 0 ? TC().lista(S).filter((id) => !TC().podeAprender(S, id)) : [];
    const novas = aprend.filter((id) => !TC().nivel(S, id));
    return { atributos: at, tecnicas: aprend.length ? S.pontosTec : 0, novas: novas.length, n: at + (aprend.length ? S.pontosTec : 0) };
  };
  // 178 de largura (era 158): "16 atributo · 9 técnica · C" não cabia e saía cortado; começa depois da linha de XP (termina ~x=400)
  const BTN_LV = { x: 410, y: 62, w: 178, h: 38 };     // no alto, no meio: longe dos avisos (esquerda), do objetivo e do minimapa (direita) e dos botões de toque
  OG.botaoLevel = () => BTN_LV;
  OG.abreEvolucao = function (G) {
    if (!V.economia || G.dialog) return;
    const p = OG.pendencias(G.S);
    V.economia.abreAtributos(G, null);
    if (G.menu) G.menu.aba = !(p.atributos > 0) && p.tecnicas > 0 ? 1 : 0;
    if (V.audio) V.audio.play('ui');
  };

  // ---------- painel do Origami ----------
  const PN = { w: 96, h: 100, gap: 8, y: H - 150 };
  const slotX = (i) => (W - (6 * PN.w + 5 * PN.gap)) / 2 + i * (PN.w + PN.gap);
  OG.abre = function (G) {
    const S = init(G.S);
    if (!OG.temAtiva(S)) { G.toast('Zero ainda não aprendeu nenhuma técnica para o Origami.'); return; }
    let i = S.origami.indexOf(S.tecPreparada); if (i < 0) i = Math.max(0, S.origami.findIndex(Boolean));
    G.menu = { type: 'origami', i, t: 0, msg: null };
    if (G.player) G.player.shadowT = 0.7;
    if (V.audio) V.audio.play('ui');
  };
  const prepara = function (G, i) {
    const S = G.S, id = S.origami[i];
    if (!id) return 'Espaço vazio: organize as técnicas em Bolsa > Habilidades.';
    S.tecPreparada = id; G.menu = null;
    if (G.player) G.player.shadowT = 0.7;
    G.toast('Preparada: ' + T()[id].nome + ' (' + OG.custo(S, id) + ' SP)');
    OG.atualizaBotao(G);
    return null;
  };
  V.ui.MENUS.origami = {
    update(G, m, dt) {
      m.t += dt || 1 / 60;
      if (G.player) G.player.shadowT = Math.max(G.player.shadowT || 0, 0.5);       // a aura fica acesa enquanto escolhe
      if (I.pressed('pause') || I.pressed('origami')) { I.consume('pause'); I.consume('origami'); G.menu = null; if (G.player) G.player.shadowT = 0.5; return; }
      if (I.pressed('inv')) { I.consume('inv'); OG.abreHabilidades(G, 'origami'); return; }
      const d = I.pressed('left') || I.pressed('up') ? -1 : I.pressed('right') || I.pressed('down') ? 1 : 0;
      if (d) { m.i = (m.i + d + 6) % 6; m.msg = null; V.audio.play('ui'); }
      for (let k = 0; k < 6; k++) if (I.pressed('tec' + (k + 1))) { I.consume('tec' + (k + 1)); m.i = k; m.msg = prepara(G, k); return; }
      if (I.pressed('interact') || I.pressed('jump') || I.pressed('punch') || I.pressed('tecnica')) { ['interact', 'jump', 'punch', 'tecnica'].forEach((a) => I.consume(a)); m.msg = prepara(G, m.i); }
    },
    draw(ctx, G, m, k) {
      const S = G.S, a = Math.min(1, (m.t || 0) * 6);
      ctx.save(); ctx.globalAlpha = a;
      const x0 = slotX(0) - 18, wT = 6 * PN.w + 5 * PN.gap + 36;
      ctx.fillStyle = 'rgba(8,5,12,0.78)'; ctx.fillRect(x0, PN.y - 34, wT, PN.h + 66);
      ctx.strokeStyle = 'rgba(' + V.art.AURA_RGB.sombra + ',0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, PN.y - 33, wT - 2, PN.h + 64);
      ctx.textAlign = 'left'; ctx.fillStyle = '#d9c9f0'; ctx.font = k.font(14, 'bold'); ctx.fillText('ORIGAMI', x0 + 14, PN.y - 12);
      ctx.fillStyle = '#9a8aa8'; ctx.font = k.font(12); ctx.fillText('SP ' + Math.floor(OG.sp(S)) + '/' + SP_MAX, x0 + 92, PN.y - 12);
      ctx.textAlign = 'right'; ctx.fillStyle = '#8a7a9a'; ctx.fillText('← → escolher · E preparar · Bolsa organizar · Esc fechar', x0 + wT - 14, PN.y - 12); ctx.textAlign = 'left';
      for (let i = 0; i < 6; i++) {
        const x = slotX(i), y = PN.y, id = S.origami[i], sel = i === m.i, prep = id && id === S.tecPreparada;
        ctx.fillStyle = sel ? 'rgba(90,50,140,0.45)' : 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, PN.w, PN.h);
        ctx.strokeStyle = sel ? '#e8d9ff' : 'rgba(140,110,180,0.45)'; ctx.lineWidth = sel ? 2.5 : 1; ctx.strokeRect(x + 0.5, y + 0.5, PN.w - 1, PN.h - 1);
        ctx.fillStyle = '#6a5a7a'; ctx.font = k.font(10, 'bold'); ctx.fillText(String(i + 1), x + 4, y + 12);
        if (!id) { ctx.fillStyle = 'rgba(160,140,180,0.35)'; ctx.font = k.font(11); ctx.textAlign = 'center'; ctx.fillText('vazio', x + PN.w / 2, y + 56); ctx.textAlign = 'left'; continue; }
        const sit = OG.situacao(G, id), t = T()[id];
        OG.icone(ctx, id, x + PN.w / 2, y + 34, 24, !!sit);
        ctx.textAlign = 'center'; ctx.fillStyle = sit ? '#8a7a6a' : '#efe4c8'; ctx.font = k.font(11, 'bold');
        ctx.fillText(t.nome.length > 15 ? t.nome.slice(0, 14) + '…' : t.nome, x + PN.w / 2, y + 72);
        ctx.font = k.font(10); ctx.fillStyle = OG.sp(S) < OG.custo(S, id) ? '#e0584a' : '#9fb8e8'; ctx.fillText(OG.custo(S, id) + ' SP', x + PN.w / 2, y + 85);
        ctx.fillStyle = sit ? '#e0a070' : '#7fcf7a'; ctx.fillText(sit || 'pronta', x + PN.w / 2, y + 96); ctx.textAlign = 'left';
        if (prep) { ctx.fillStyle = '#e8c040'; ctx.font = k.font(12, 'bold'); ctx.fillText('★', x + PN.w - 14, y + 13); }
      }
      if (!S.origami.some(Boolean)) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.textAlign = 'center'; ctx.fillText('Nenhuma técnica equipada. Abra a Bolsa > Habilidades e escolha até seis.', W / 2, PN.y + PN.h + 24); ctx.textAlign = 'left'; }
      else if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.textAlign = 'center'; ctx.fillText(m.msg, W / 2, PN.y + PN.h + 24); ctx.textAlign = 'left'; }
      ctx.restore();
    },
  };

  // ---------- Bolsa > Habilidades ----------
  const HB = { lx: 56, ly: 86, lw: 372, row: 34, vis: 7, px: 446, py: 70, pw: 474, ph: 250, sy: 380, sx: 56, sw: 64, sgap: 14 };
  const hSlotX = (i) => HB.sx + i * (HB.sw + HB.sgap);
  OG.abreHabilidades = function (G, prev) {
    init(G.S);
    G.menu = { type: 'habilidades', zona: 'lista', idx: 0, slot: 0, pega: null, msg: null, prev: prev || 'inv', ini: 0 };
    if (V.audio) V.audio.play('ui');
  };
  const volta = (G, m) => { if (m.prev === 'origami') OG.abre(G); else if (m.prev === 'inv' && V.ui.openInv) V.ui.openInv(); else G.menu = null; };
  const confirma = () => { const c = I.pressed('interact') || I.pressed('jump'); if (c) { I.consume('interact'); I.consume('jump'); } return c; };
  OG.acaoHab = function (G, m, acao, arg) {          // usado pelo teclado/controle e pelos toques
    const S = G.S, L = OG.lista(S);
    if (acao === 'lista') {           // escolher (ou pegar) uma técnica da lista
      m.zona = 'lista'; m.idx = arg; const id = L[arg]; if (!id) return;
      if (!OG.aprendida(S, id)) { m.msg = T()[id].nome + ': bloqueada. ' + (TC().podeAprender(S, id) || 'Aprenda na Ficha.'); m.pega = null; return; }
      if (!OG.equipavel(id)) { m.msg = T()[id].nome + ' é passiva: vale sempre, não ocupa espaço.'; m.pega = null; return; }
      m.pega = { id }; m.zona = 'slots'; const j = S.origami.indexOf(id); m.slot = j >= 0 ? j : Math.max(0, S.origami.indexOf(null));
      m.msg = 'Escolha o espaço do Origami para ' + T()[id].nome + ' (← → e E, ou toque no espaço).';
    } else if (acao === 'slot') {     // confirmar num espaço
      m.zona = 'slots'; m.slot = arg;
      if (m.pega && m.pega.id) { const r = OG.equipa(S, m.pega.id, arg); m.msg = r || T()[m.pega.id].nome + ' no espaço ' + (arg + 1) + '.'; m.pega = null; }
      else if (m.pega && m.pega.i != null) { OG.troca(S, m.pega.i, arg); m.msg = 'Espaços ' + (m.pega.i + 1) + ' e ' + (arg + 1) + ' trocados.'; m.pega = null; }
      else if (S.origami[arg]) { m.pega = { i: arg }; m.msg = 'Mover ' + T()[S.origami[arg]].nome + ': escolha outro espaço (Soco tira do Origami).'; }
    } else if (acao === 'tira') {
      const id = OG.tira(S, arg); m.pega = null; m.msg = id ? T()[id].nome + ' saiu do Origami.' : null;
    }
    if (V.audio) V.audio.play('ui');
  };
  V.ui.MENUS.habilidades = {
    update(G, m) {
      const S = G.S, L = OG.lista(S);
      if (I.pressed('pause') || I.pressed('inv')) { I.consume('pause'); I.consume('inv'); if (m.pega) { m.pega = null; m.msg = null; return; } volta(G, m); return; }
      if (I.pressed('ficha')) { I.consume('ficha'); V.economia.abreAtributos(G, null); if (G.menu) G.menu.aba = 1; return; }
      if (m.zona === 'lista') {
        if (I.pressed('up')) { m.idx = Math.max(0, m.idx - 1); m.msg = null; V.audio.play('ui'); }
        if (I.pressed('down')) { if (m.idx >= L.length - 1) { m.zona = 'slots'; } else m.idx++; m.msg = null; V.audio.play('ui'); }
        if (confirma()) OG.acaoHab(G, m, 'lista', m.idx);
      } else {
        if (I.pressed('left')) { m.slot = (m.slot + 5) % 6; V.audio.play('ui'); }
        if (I.pressed('right')) { m.slot = (m.slot + 1) % 6; V.audio.play('ui'); }
        if (I.pressed('up') && !m.pega) { m.zona = 'lista'; V.audio.play('ui'); }
        if (confirma()) OG.acaoHab(G, m, 'slot', m.slot);
        if (I.pressed('punch')) { I.consume('punch'); OG.acaoHab(G, m, 'tira', m.slot); }
      }
      for (let k = 0; k < 6; k++) if (I.pressed('tec' + (k + 1))) { I.consume('tec' + (k + 1)); const id = L[m.idx]; if (id) { m.pega = { id }; OG.acaoHab(G, m, 'slot', k); } }
      m.ini = Math.max(0, Math.min(m.idx - 3, L.length - HB.vis));
    },
    draw(ctx, G, m, k) {
      const S = G.S, L = OG.lista(S);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); k.panel(ctx, 20, 20, W - 40, H - 40, 0.96);
      ctx.textAlign = 'left'; ctx.fillStyle = '#6a5a40'; ctx.font = k.font(16); ctx.fillText('Bolsa', 56, 54);
      ctx.fillStyle = '#d9c9a3'; ctx.font = k.font(22, 'bold'); ctx.fillText('Habilidades', 112, 54);
      ctx.fillStyle = '#9fb8e8'; ctx.font = k.font(13, 'bold'); ctx.textAlign = 'right'; ctx.fillText('SP ' + Math.floor(OG.sp(S)) + '/' + SP_MAX + '   ·   pontos de técnica: ' + (S.pontosTec || 0), W - 56, 53); ctx.textAlign = 'left';
      // lista
      if (!L.length) { ctx.fillStyle = '#8a7a5a'; ctx.font = k.font(14); ctx.fillText('Zero ainda não conhece técnica nenhuma.', HB.lx, HB.ly + 24); }
      for (let i = m.ini || 0; i < Math.min(L.length, (m.ini || 0) + HB.vis); i++) {
        const id = L[i], t = T()[id], y = HB.ly + (i - (m.ini || 0)) * HB.row, sel = m.zona === 'lista' && i === m.idx, apr = OG.aprendida(S, id);
        ctx.fillStyle = sel ? 'rgba(176,138,58,0.25)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(HB.lx, y, HB.lw, HB.row - 4);
        if (m.pega && m.pega.id === id) { ctx.strokeStyle = '#e8c040'; ctx.lineWidth = 2; ctx.strokeRect(HB.lx + 1, y + 1, HB.lw - 2, HB.row - 6); }
        OG.icone(ctx, id, HB.lx + 16, y + 15, 13, !apr);
        ctx.fillStyle = apr ? (sel ? '#f0d9a0' : '#e0d2b2') : '#7a6a50'; ctx.font = k.font(14, sel ? 'bold' : ''); ctx.fillText(t.nome, HB.lx + 36, y + 20);
        ctx.font = k.font(11); ctx.textAlign = 'right';
        const eq = S.origami.indexOf(id);
        ctx.fillStyle = !apr ? '#8a6a5a' : t.tipo === 'passiva' ? '#8a8a8a' : '#9fb8e8';
        ctx.fillText(!apr ? 'bloqueada' : t.tipo === 'passiva' ? 'passiva' : OG.custo(S, id) + ' SP' + (eq >= 0 ? '  · [' + (eq + 1) + ']' : ''), HB.lx + HB.lw - 8, y + 20);
        ctx.textAlign = 'left';
      }
      if (L.length > HB.vis) { ctx.fillStyle = '#6a5a40'; ctx.font = k.font(11); ctx.fillText((m.ini + 1) + '–' + Math.min(L.length, m.ini + HB.vis) + ' de ' + L.length, HB.lx, HB.ly + HB.vis * HB.row + 8); }
      // detalhe
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(HB.px, HB.py, HB.pw, HB.ph);
      const did = m.zona === 'slots' ? S.origami[m.slot] || (m.pega && m.pega.id) : L[m.idx];
      if (did) {
        const t = T()[did], n = TC().nivel(S, did), x = HB.px + 16; let y = HB.py + 30;
        OG.icone(ctx, did, x + 22, y, 22, !OG.aprendida(S, did));
        ctx.fillStyle = '#efe4c8'; ctx.font = k.font(18, 'bold'); ctx.fillText(t.nome, x + 54, y - 4);
        const cl = V.CLASSES[t.classe]; ctx.fillStyle = '#9a8a6c'; ctx.font = k.font(12);
        ctx.fillText((t.titulo && V.TITULOS && V.TITULOS[t.titulo] ? V.TITULOS[t.titulo].nome : cl ? cl.nome : '') + ' · ' + (t.missao ? 'história' : t.tipo) + ' · nível ' + n + '/' + t.max, x + 54, y + 14);
        y += 44; ctx.font = k.font(13); ctx.fillStyle = '#b8a98a';
        for (const l of k.wrap(ctx, t.desc(Math.max(1, n)), HB.pw - 32).slice(0, 5)) { ctx.fillText(l, x, y); y += 18; }
        y += 6;
        if (t.tipo !== 'passiva') { ctx.fillStyle = '#9fb8e8'; ctx.fillText('Custo ' + OG.custo(S, did) + ' SP · recarga ' + (t.recarga ? t.recarga(Math.max(1, n)) : 0) + ' s' + (t.arma ? ' · arma: ' + t.arma.join('/') : ''), x, y); y += 18; }
        const st = !OG.aprendida(S, did) ? (TC().podeAprender(S, did) ? 'Bloqueada: ' + TC().podeAprender(S, did) : 'Disponível para aprender na Ficha (C).') : t.tipo === 'passiva' ? 'Desbloqueada · passiva, sempre ativa.' : S.origami.includes(did) ? 'Equipada no espaço ' + (S.origami.indexOf(did) + 1) + (S.tecPreparada === did ? ' · preparada (★)' : '') + '.' : 'Desbloqueada · fora do Origami.';
        ctx.fillStyle = !OG.aprendida(S, did) ? '#e0a070' : '#7fcf7a';
        for (const l of k.wrap(ctx, st, HB.pw - 32).slice(0, 2)) { ctx.fillText(l, x, y); y += 18; }
      }
      // os seis espaços
      ctx.fillStyle = '#c9b88a'; ctx.font = k.font(12, 'bold'); ctx.fillText('HABILIDADES EQUIPADAS — ORIGAMI', HB.sx, HB.sy - 10);
      for (let i = 0; i < 6; i++) {
        const x = hSlotX(i), y = HB.sy, id = S.origami[i], sel = m.zona === 'slots' && i === m.slot;
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x, y, HB.sw, HB.sw);
        ctx.strokeStyle = sel ? '#f0d9a0' : 'rgba(140,110,180,0.45)'; ctx.lineWidth = sel ? 2.5 : 1; ctx.strokeRect(x + 0.5, y + 0.5, HB.sw - 1, HB.sw - 1);
        if (m.pega && m.pega.i === i) { ctx.strokeStyle = '#e8c040'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, HB.sw + 6, HB.sw + 6); }
        ctx.fillStyle = '#6a5a7a'; ctx.font = k.font(10, 'bold'); ctx.fillText(String(i + 1), x + 4, y + 12);
        if (id) { OG.icone(ctx, id, x + HB.sw / 2, y + HB.sw / 2 - 2, 22); ctx.fillStyle = '#cbbd9c'; ctx.font = k.font(9); ctx.textAlign = 'center'; ctx.fillText(T()[id].nome.split(' ')[0], x + HB.sw / 2, y + HB.sw + 12); ctx.textAlign = 'left'; if (id === S.tecPreparada) { ctx.fillStyle = '#e8c040'; ctx.font = k.font(11, 'bold'); ctx.fillText('★', x + HB.sw - 13, y + 13); } }
      }
      if (m.msg) { ctx.fillStyle = '#e0b070'; ctx.font = k.font(13); ctx.fillText(m.msg, 540, HB.sy + 22, W - 600); }
      // tirar do Origami era só o Soco, que some no toque com o menu aberto: botão que dá o mesmo aperto
      if (m.zona === 'slots' && S.origami[m.slot] && k.botao) k.botao(ctx, 540, HB.sy + 34, 190, 32, 'Tirar do Origami', () => k.pulso('punch'), { fonte: 13 });
      ctx.fillStyle = '#7a6a4c'; ctx.font = k.font(12);
      if (k.toque && k.toque()) ctx.fillText(m.pega ? 'Toque no espaço do Origami para pôr · ☰ cancela' : 'Toque na técnica e depois no espaço · toque num espaço para mover · ☰ volta', 56, H - 38);
      else ctx.fillText(m.pega ? '← → espaço · E confirmar · Esc cancelar' : m.zona === 'lista' ? '↑ ↓ escolher · E equipar · ↓ no fim: espaços · C Ficha · Esc voltar' : '← → espaço · E mover · Soco tirar · ↑ lista · Esc voltar', 56, H - 38);
    },
  };
  // toques e cliques dentro do painel do Origami e das Habilidades (coordenadas do jogo, 960x540)
  OG.toqueMenu = function (G, x, y) {
    const m = G.menu; if (!m) return false;
    const den = (ax, ay, w, h) => x >= ax && x <= ax + w && y >= ay && y <= ay + h;
    if (m.type === 'origami') {
      for (let i = 0; i < 6; i++) if (den(slotX(i), PN.y, PN.w, PN.h)) { m.i = i; m.msg = prepara(G, i); return true; }
      G.menu = null; return true;                     // tocou fora: fecha
    }
    if (m.type === 'habilidades') {
      const L = OG.lista(G.S);
      for (let i = m.ini || 0; i < Math.min(L.length, (m.ini || 0) + HB.vis); i++) if (den(HB.lx, HB.ly + (i - (m.ini || 0)) * HB.row, HB.lw, HB.row - 4)) { OG.acaoHab(G, m, 'lista', i); return true; }
      for (let i = 0; i < 6; i++) if (den(hSlotX(i), HB.sy, HB.sw, HB.sw)) { OG.acaoHab(G, m, 'slot', i); return true; }
      if (den(40, 30, 60, 34)) { volta(G, m); return true; }
      return false;
    }
    const A = OG._aba || ABA;            // o lugar em que a aba foi desenhada no último quadro
    if (m.type === 'inv' && !m.escolha && den(A.x, A.y, A.w, A.h)) { OG.abreHabilidades(G, 'inv'); return true; }
    return false;
  };
  const ABA = { x: W - 300, y: 34, w: 150, h: 28 };
  // a aba "HABILIDADES ▸" fica no alto da Bolsa; no toque ela caía embaixo dos botões do topo (☰ no 16:9) e não
  // recebia o dedo. Com a camada de toque, fica no primeiro lugar livre: sem botão da camada por cima e sem área
  // que a própria Bolsa já registrou neste quadro (os botões dela no rodapé).
  const ABA_LUGARES = [ABA, { x: 640, y: H - 78, w: 160, h: 32 }, { x: 640, y: H - 116, w: 160, h: 32 }, { x: W - 56 - 160, y: H - 116, w: 160, h: 32 }];
  OG.aba = function () {
    if (!(V.toque && V.toque.ativo)) return ABA;
    const Z = (V.toque.zonas ? V.toque.zonas() : []).concat((V.toqueMenus && V.toqueMenus.lista) || []);
    const bate = (A) => Z.some((b) => b.x < A.x + A.w && b.x + b.w > A.x && b.y < A.y + A.h && b.y + b.h > A.y);
    return ABA_LUGARES.find((A) => !bate(A)) || ABA_LUGARES[2];
  };

  // ---------- botão Técnica: ícone da técnica preparada ----------
  const icCache = {};
  OG.atualizaBotao = function (G) {
    const tq = V.toque; if (!tq || !tq.botao) return;
    const b = tq.botao('tecnica'); if (!b) return;
    const S = G.S, id = S && S.tecPreparada;
    if (b._id === id) return; b._id = id;
    if (!id) { b.style.backgroundImage = ''; b.textContent = 'Técnica'; return; }
    let url = icCache[id];
    if (!url) { const c = document.createElement('canvas'); c.width = c.height = 96; OG.icone(c.getContext('2d'), id, 48, 48, 44); url = icCache[id] = c.toDataURL(); }
    b.style.backgroundImage = 'url(' + url + ')'; b.style.backgroundSize = '82%'; b.style.backgroundRepeat = 'no-repeat'; b.style.backgroundPosition = 'center 30%';
    b.textContent = ''; const s = document.createElement('span'); s.textContent = T()[id].nome.split(' ')[0]; s.style.cssText = 'position:absolute;bottom:4%;font-size:1.7vh'; b.appendChild(s);
  };

  // ---------- poções ----------
  Object.assign(V.ITEMS, {
    pocao_vermelha: { name: 'Poção Vermelha', type: 'consumivel', valor: 14, usa: { cura: 50 }, desc: 'Frasco de sangue de erva rubra, amargo e quente. Recupera vida na hora.' },
    pocao_azul: { name: 'Poção Azul', type: 'consumivel', valor: 14, usa: { energia: 40 }, desc: 'Água de cisterna com pó de pedra azul. Devolve 40 de SP (energia das técnicas e do Origami).' },
  });
  if (V.iconesItens && V.iconesItens.ARQ) Object.assign(V.iconesItens.ARQ, { pocao_vermelha: 'pocao_vermelha', pocao_azul: 'pocao_azul' });
  // chance de achar poção num vaso ou caixote (determinística pelo id do recipiente: quebrar de novo não muda nada).
  // O ouro continua o achado mais comum; a chance cresce um pouco com a etapa da história.
  OG.lootPocao = function (id, step) {
    let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const r = (h % 1000) / 1000, k = 1 + Math.min(1, (step || 1) / 160) * 0.5;
    return r < 0.08 * k ? 'pocao_vermelha' : r < 0.14 * k ? 'pocao_azul' : null;
  };

  OG.instala = function () {
    if (OG._ok) return; OG._ok = true;
    const G = V.game, U = V.ui, P0 = V.Player.prototype;
    if (!I.map.levelup) { I.map.levelup = []; if (!I.actions.includes('levelup')) I.actions.push('levelup'); }
    // Passo Sombrio aprendido junto com o Origami Sombra (etapa 148 e salvamentos de depois)
    const confere = (S) => { if (S && S.flags && S.flags.origami_sombra && !(S.tec && S.tec.passo_sombrio)) { init(S); S.tec.passo_sombrio = 1; } };
    // TC.usa: o Passo Sombrio é a técnica do antigo botão
    const usa0 = TC().usa;
    TC().usa = function (G2, id) {
      if (id !== 'passo_sombrio') return usa0.apply(this, arguments);
      const S = init(G2.S), P = G2.player;
      if (!TC().nivel(S, id) || P.dead || G2.menu || G2.dialog) return 'Não agora.';
      if (G2.room && G2.room.selo) return 'O Selo da Ordem: aqui dentro a fumaça não responde.';
      if (G2.frenzy > 0 || G2.exaust > 0) return 'Zero está sem fôlego para virar fumaça.';
      if (TC().recarga(id) > 0) return 'Passo Sombrio: espere ' + TC().recarga(id).toFixed(1) + ' s.';
      const c = custoPasso(S); if (OG.sp(S) < c) return 'SP insuficiente para Passo Sombrio (' + Math.floor(OG.sp(S)) + '/' + c + ').';
      if (P.dashT > 0) return 'Não agora.';
      S.energia = OG.sp(S) - c; (S.tecCd = S.tecCd || {})[id] = (S.playtime || 0) + 0.6;
      P.dashT = OR().dashT; P.shadowT = OR().aura; P.invuln = Math.max(P.invuln, OR().invuln); if (V.audio) V.audio.play('jump'); G2.shake(0.15);
      return null;
    };
    // vasos e caixotes: às vezes uma poção no lugar do ouro (ou do nada)
    const QB = V.KINDS.quebravel;
    if (QB && !QB._pocao) {
      QB._pocao = true; const h0 = QB.hit;
      QB.hit = function (G2) { if (!this.st && (this.loot == null || this.loot === 'ouro')) { const p = OG.lootPocao(this.id, G2.S && G2.S.step); if (p) this.loot = p; } return h0.apply(this, arguments); };
    }
    // botão Origami: abre o painel (o jogo para enquanto Zero escolhe; a aura fica acesa)
    const pup = P0.update;
    P0.update = function (dt, G2) {
      const S = G2.S; confere(S);
      if (S && !G2.frozen() && !this.dead && I.pressed('origami')) { I.consume('origami'); if (G2.room && G2.room.selo && OG.temAtiva(S)) G2.toast('O Selo da Ordem: aqui dentro o Origami não responde.'); else OG.abre(G2); }
      return pup.apply(this, arguments);
    };
    // LEVEL UP: tecla da Ficha (C), botão no toque (data-a="levelup") ou clique no botão desenhado
    const up0 = G.update;
    G.update = function (dt) {
      const r = up0.apply(this, arguments);
      if (G.scene === 'play' && !G.menu && !G.dialog && I.pressed('levelup')) { I.consume('levelup'); if (OG.pendencias(G.S).n > 0) OG.abreEvolucao(G); }
      return r;
    };
    // Bolsa: aba Habilidades (Q ou o botão Técnica abrem; toque no rótulo também)
    const inv = U.MENUS.inv;
    if (inv && !inv._hab) {
      inv._hab = true;
      const iu = inv.update, id0 = inv.draw;
      inv.update = function (G2, m) {
        if (!m.escolha && (I.pressed('trocaTec') || I.pressed('tecnica'))) { I.consume('trocaTec'); I.consume('tecnica'); OG.abreHabilidades(G2, 'inv'); return; }
        return iu.apply(this, arguments);
      };
      inv.draw = function (ctx, G2, m, k) {
        id0.apply(this, arguments);
        const A = (OG._aba = OG.aba()), tq = V.toque && V.toque.ativo;
        ctx.fillStyle = 'rgba(90,50,140,0.35)'; ctx.fillRect(A.x, A.y, A.w, A.h); ctx.strokeStyle = 'rgba(200,170,240,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1);
        ctx.fillStyle = '#e8d9ff'; ctx.font = k.font(13, 'bold'); ctx.textAlign = 'center'; ctx.fillText(tq ? 'HABILIDADES ▸' : 'HABILIDADES (Q) ▸', A.x + A.w / 2, A.y + A.h / 2 + 5); ctx.textAlign = 'left';
      };
    }
    // HUD: barra de SP, técnica preparada (teclado) e botão LEVEL UP
    const dr0 = U.draw;
    U.draw = function (ctx, G2) {
      dr0.apply(this, arguments);
      const S = G2.S; if (G2.scene !== 'play' || G2.menu || !S || !G2.player) return;
      const toque = V.toque && V.toque.ativo;
      const id = S.tecPreparada && S.origami && S.origami.includes(S.tecPreparada) ? S.tecPreparada : null;
      if (id && !toque) {
        const x = 20, y = H - 112, sit = OG.situacao(G2, id);   // acima da barra de itens mesmo com 12 espaços
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, 170, 44); ctx.strokeStyle = 'rgba(140,110,180,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 169, 43);
        OG.icone(ctx, id, x + 22, y + 22, 17, !!sit);
        ctx.textAlign = 'left'; ctx.fillStyle = sit ? '#8a7a6a' : '#efe4c8'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(T()[id].nome, x + 46, y + 18);
        ctx.font = '11px sans-serif'; ctx.fillStyle = sit ? '#e0a070' : '#9fb8e8'; ctx.fillText((sit || OG.custo(S, id) + ' SP') + ' · H usa · U Origami', x + 46, y + 34);
      }
      const p = OG.pendencias(S);
      if (p.n > 0 && !toque) {
        const b = BTN_LV, t = G2.time || 0, pul = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.save();
        ctx.shadowColor = 'rgba(240,200,90,' + (0.5 + 0.4 * pul) + ')'; ctx.shadowBlur = 8 + 8 * pul;
        const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, '#6a4a1a'); g.addColorStop(1, '#2a1a08');
        ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,220,120,' + (0.7 + 0.3 * pul) + ')'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        ctx.fillStyle = '#ffe9a0'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('LEVEL UP!', b.x + 10, b.y + 18);
        ctx.font = '11px sans-serif'; ctx.fillStyle = '#f0d9a0';
        ctx.fillText([p.atributos ? p.atributos + ' atributo' : null, p.tecnicas ? p.tecnicas + ' técnica' : null].filter(Boolean).join(' · ') + ' · C', b.x + 10, b.y + 32, b.w - 20);
        ctx.beginPath(); ctx.arc(b.x + b.w - 14, b.y + 14, 10, 0, 7); ctx.fillStyle = '#c0281c'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(p.n), b.x + b.w - 14, b.y + 18);
        // "NOVA" ao lado do título (antes ficava na 2ª linha, por cima do texto)
        if (p.novas) { ctx.fillStyle = '#9fe08a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('NOVA', b.x + 92, b.y + 17); }
        ctx.restore();
      }
    };
    // clique do mouse no canvas: botão LEVEL UP e painéis
    const cv = document.getElementById('game');
    if (cv) cv.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'touch') return;                        // toque passa pela camada de toque (src/toque.js)
      const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
      if (G.scene !== 'play') return;
      if (G.menu) { OG.toqueMenu(G, x, y); return; }
      const b = BTN_LV; if (!G.dialog && OG.pendencias(G.S).n > 0 && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) OG.abreEvolucao(G);
    });
    // camada de toque: botão LEVEL UP de verdade, Origami visível com técnicas, ícone do botão Técnica
    const tq = V.toque;
    if (tq && tq.adicionaBotao) {
      tq.adicionaBotao('levelup', 'LEVEL UP!', 'lv');
      const tu = tq.update;
      tq.update = function (G2) {
        tu.apply(this, arguments);
        if (!tq.ativo || !G2) return;
        const jogo = G2.scene === 'play' && G2.S;
        const o = tq.botao('origami'); if (o) o.classList.toggle('fora', !(jogo && (OG.temAtiva(G2.S) || G2.S.flags.origami_sombra)));
        const lv = tq.botao('levelup'), p = jogo ? OG.pendencias(G2.S) : { n: 0 };
        if (lv) {
          lv.classList.toggle('fora', !(p.n > 0) || !!G2.menu);
          const cvr = document.getElementById('game').getBoundingClientRect(), k = cvr.width / W;
          lv.style.left = (cvr.left + BTN_LV.x * k) + 'px'; lv.style.top = (cvr.top + BTN_LV.y * k) + 'px'; lv.style.width = BTN_LV.w * k + 'px'; lv.style.height = BTN_LV.h * k + 'px';
          lv.dataset.n = p.n; lv.textContent = 'LEVEL UP! ' + p.n;
        }
        if (jogo) OG.atualizaBotao(G2);
      };
    }
  };
})((window.V = window.V || {}));
