(function (V) {
  'use strict';
  // Classes do Zero (Operações 02 e 04; docs/AUDITORIA_CLASSES.md). Dados em data/progressao.js (V.CLASSES,
  // V.TITULOS); provas e o Oficial da Guarda em data/provas_guarda.js; nível de classe e técnicas em src/tecnicas.js.
  //
  //  - três classes oficiais, uma por idade: Aprendiz (6), Gatuno (8), Mercenário (10). A classe muda SÓ pela
  //    prova com o Oficial da Guarda Fozag (CLS.promove). Nada de troca automática por etapa.
  //  - Zero começa como Aprendiz provisório: a Prova de Ingresso (Cap. I, Quartel da Aldeia) o registra.
  //  - Sicário é título (S.titulos), conquistado ao vencer Kael no Coliseu; a classe continua Mercenário.
  //  - registro permanente no salvamento: S.classe, S.provas[classe] = { feita, passo, nivel, dia },
  //    S.titulos, S.tituloEm[titulo], e as flags promo_<classe> / titulo_<id> (usadas pelas travas do roteiro).
  //
  // API pública para as outras equipes (sem depender delas):
  //   V.classeZero(G) -> 'aprendiz' | 'gatuno' | 'mercenario'
  //   V.titulos(G)    -> lista de títulos (['sicario'] quando conquistado)
  //   V.skinZero(G)   -> 'crianca' | 'crianca_mascara' | 'dez'  (pela classe; nunca a de idade superior)
  const CLS = (V.classes = {});
  const CL = () => V.CLASSES, TC = () => V.tecnicas;
  const ini = (S) => (TC() && TC().init ? TC().init(S) : S);

  // ---------- consulta ----------
  CLS.classe = (S) => { ini(S); return (S && CL()[S.classe]) ? S.classe : 'aprendiz'; };
  CLS.promovido = (S, c) => !!(S && S.provas && S.provas[c] && S.provas[c].feita);
  CLS.provisorio = (S) => CLS.classe(S) === 'aprendiz' && !CLS.promovido(S, 'aprendiz');
  CLS.titulos = (S) => (S && Array.isArray(S.titulos) ? S.titulos.slice() : []);
  CLS.temTitulo = (S, t) => CLS.titulos(S).includes(t);
  CLS.skin = (S) => (CL()[CLS.classe(S)] || {}).skin || 'crianca';
  CLS.nome = (c) => (CL()[c] ? CL()[c].nome : c);
  // "Aprendiz (provisório)", "Gatuno", "Mercenário · Sicário"
  CLS.rotulo = function (S) {
    const c = CLS.classe(S), t = CLS.titulos(S).map((k) => (V.TITULOS && V.TITULOS[k] ? V.TITULOS[k].nome : k));
    return CLS.nome(c) + (CLS.provisorio(S) ? ' (provisório)' : '') + (t.length ? ' · ' + t.join(' · ') : '');
  };
  V.classeZero = (G) => CLS.classe((G || V.game).S);
  V.titulos = (G) => CLS.titulos((G || V.game).S);
  V.skinZero = (G) => CLS.skin((G || V.game).S);

  // ---------- requisitos de uma promoção ----------
  // Devolve { ok, falta: [texto, ...] } com tudo o que falta, em ordem: classe anterior, capítulo (idade),
  // progressão narrativa e nível. As provas (data/provas_guarda.js) podem pôr uma condição narrativa (req.se).
  const CAP = { I: 'Capítulo I (6 anos)', III: 'Capítulo III (8 anos)', V: 'Capítulo V (10 anos)' };
  CLS.requisitos = function (G, c) {
    const S = G.S, d = CL()[c], falta = []; ini(S);
    if (!d) return { ok: false, falta: ['Classe desconhecida.'] };
    if (CLS.promovido(S, c)) return { ok: false, falta: ['Zero já é ' + d.nome + '.'], feita: true };
    const i = V.ORDEM_CLASSES.indexOf(c), atual = V.ORDEM_CLASSES.indexOf(CLS.classe(S));
    if (i > 0) {
      const ant = V.ORDEM_CLASSES[i - 1];
      if (atual < i - 1 || !CLS.promovido(S, ant)) falta.push('Primeiro a prova de ' + CLS.nome(ant) + '. Nenhuma classe se pula.');
    } else if (atual > 0) return { ok: false, falta: ['Zero já passou de ' + d.nome + '.'], feita: true };
    if ((S.step || 1) < d.passo) falta.push('Idade: só a partir do ' + (CAP[d.capitulo] || 'Capítulo ' + d.capitulo) + '.');
    const p = V.PROVAS_GUARDA && V.PROVAS_GUARDA[c];
    if (p && p.req && p.req.se && !V.cond(G, p.req.se)) falta.push(p.req.texto || 'Ainda não é a hora na história.');
    if ((S.level || 1) < d.nivel) falta.push('Nível ' + d.nivel + ' (Zero está no ' + (S.level || 1) + '; faltam ' + (d.nivel - (S.level || 1)) + ').');
    return { ok: !falta.length, falta };
  };

  // ---------- promoção ----------
  // CLS.promove(G, 'gatuno', { cena: true, quem: 'Oficial', fim }) — registra a prova, troca a classe (nível de
  // classe volta a 1; técnicas, atributos e pontos ficam) e toca a apresentação curta no motor de cena.
  CLS.promove = function (G, c, op) {
    op = op || {}; const S = G.S, d = CL()[c]; ini(S);
    if (!d) return false;
    const r = op.forca ? { ok: true } : CLS.requisitos(G, c);
    if (!r.ok) return false;
    const agora = V.estado && V.estado.agora ? V.estado.agora(S) : 0;
    S.provas[c] = { feita: true, passo: S.step || 1, nivel: S.level || 1, dia: S.dia || 1, em: agora };
    S.flags['promo_' + c] = true;
    if (c !== 'aprendiz' || S.classe !== 'aprendiz') TC().trocaClasse(G, c);
    else if (V.estado) V.estado.emite(G, 'classe', { classe: c, ingresso: true });
    if (V.estado) V.estado.emite(G, 'promocao', { classe: c });
    if (op.cena === false) { if (op.fim) op.fim(G); return true; }
    CLS.cenaPromocao(G, c, op);
    return true;
  };

  // ---------- títulos ----------
  CLS.daTitulo = function (G, t) {
    const S = G.S; ini(S);
    if (!V.TITULOS || !V.TITULOS[t] || S.titulos.includes(t)) return false;
    S.titulos.push(t); S.flags['titulo_' + t] = true;
    S.tituloEm = S.tituloEm || {}; S.tituloEm[t] = { passo: S.step || 1, nivel: S.level || 1, dia: S.dia || 1, classe: CLS.classe(S) };
    if (TC()) TC().confere(G);          // técnicas de história do título (Cruz Rubra)
    if (V.economia && V.economia.recalcVit) V.economia.recalcVit(S);
    if (V.estado) V.estado.emite(G, 'titulo', { id: t });
    return true;
  };

  // ---------- apresentações (motor de cena de src/aliados.js; sem ele, cartão e falas) ----------
  CLS.cena = function (G, beats, fim) {
    if (V.aliados && V.aliados.cena && G.scene === 'play') { V.aliados.cena(G, beats, fim); return; }
    const linhas = beats.filter((b) => b.txt).map((b) => (b.quem ? { who: b.quem, text: b.txt } : { text: b.txt }));
    for (const b of beats) { if (b.ini) b.ini(G, {}); if (b.upd) b.upd(G, {}, 0, 1); }
    G.say(linhas, () => { if (fim) fim(G); });
  };
  const brilho = (G, cor, n) => { const P = G.player; if (V.fx && P) for (let i = 0; i < (n || 14); i++) V.fx.emit('spark', P.x + P.w / 2 + Math.cos(i * 0.9) * 26, P.y + 20 + Math.sin(i * 1.3) * 40, { n: 2, c: cor }); };
  CLS.cenaPromocao = function (G, c, op) {
    const d = CL()[c], P = G.player, px = () => (P ? P.x + P.w / 2 : 0), quem = op.quem || 'Oficial';
    const p = (V.PROVAS_GUARDA && V.PROVAS_GUARDA[c]) || {}, falas = p.promocao || [];
    const beats = [
      { d: 1.4, camX: px, ini: (g) => { g.card((c === 'aprendiz' ? 'INGRESSO' : 'PROMOÇÃO') + ': ' + d.nome.toUpperCase(), 'Zero, ' + d.idade + ' · registro da Guarda Fozag'); if (V.audio) V.audio.play('save'); } },
    ];
    for (const f of falas) beats.push({ d: Math.max(2.2, Math.min(4.2, f.length * 0.05)), camX: px, quem, txt: f });
    beats.push({ d: 1.6, camX: px, ini: (g) => { brilho(g, c === 'mercenario' ? '220,40,60' : '240,210,140', 18); g.shake(0.2); g.levelFlash = 1.5; },
      txt: 'Classe: ' + d.nome + '. Nível de classe 1. Novas técnicas: Ficha (C) > Técnicas.' });
    if (p.zero) beats.push({ d: 2.4, camX: px, quem: 'Zero', txt: p.zero });
    CLS.cena(G, beats, (g) => { g.toast('Zero agora é ' + d.nome + ' (' + d.idade + ').'); if (op.fim) op.fim(g); });
  };
  // A cerimônia do Sicário (etapa 159, data/events.js: V.EVENTS.kael_baixa chama isto).
  CLS.cerimoniaSicario = function (G, fim) {
    const P = G.player, px = () => (P ? P.x + P.w / 2 : 0);
    CLS.daTitulo(G, 'sicario');
    const beats = [
      { d: 1.8, preto: true, txt: 'Coliseu de Valfendra. Naquela noite.' },
      { d: 2.0, camX: px, ini: (g) => { g.card('O SICÁRIO MAIS NOVO DE VANIRES', 'Zero Fozag, Capitão de Caça'); g.shake(0.3); if (V.audio) V.audio.play('save'); } },
      { d: 3.2, camX: px, quem: 'Juiz', txt: 'Pela Ordem dos Sicários: o vencedor recebe a máscara e o nome.' },
      { d: 2.0, camX: px, ini: (g) => { brilho(g, '220,40,60', 24); g.levelFlash = 2; }, txt: 'Título conquistado: SICÁRIO. A classe continua Mercenário.' },
      { d: 3.0, camX: px, txt: 'Dez anos. Nenhum Sicário foi tão novo. O nome fica no Livro da Ordem para sempre.' },
    ];
    CLS.cena(G, beats, (g) => { g.toast('Título: Sicário. Técnicas novas na Ficha (C) > Técnicas.'); if (fim) fim(g); });
  };

  // ---------- interface: ficha, HUD e pausa ----------
  CLS.instalaTela = function () {
    const U = V.ui; if (!U || CLS._tela) return; CLS._tela = true;
    const M = U.MENUS && U.MENUS.atributos;
    if (M) {          // ficha, aba Atributos: classe e títulos no canto (a aba Técnicas já mostra no título)
      const dr = M.draw; M.draw = function (ctx, G, m, k) {
        dr.apply(this, arguments);
        if (m.aba) return;
        const S = G.S; ctx.save(); ctx.textAlign = 'right'; ctx.fillStyle = '#d8b060'; ctx.font = k.font(14, 'bold');
        ctx.fillText(CLS.rotulo(S), V.W - 170, 122); ctx.restore();
      };
    }
    const dO = U.draw; U.draw = function (ctx, G) {
      dO.apply(this, arguments);
      const S = G.S; if (!S || G.scene !== 'play' || G.cena) return;
      const k = U.kit; ctx.save();
      if (!G.menu) {           // HUD: a classe ao lado do nível
        ctx.font = k.font(11, 'bold'); ctx.textAlign = 'left';
        const need = V.xpToNext(S.level), base = 'NÍVEL ' + S.level + ' · ' + S.xp + '/' + need + ' XP', w = ctx.measureText(base).width;
        ctx.fillStyle = CLS.temTitulo(S, 'sicario') ? '#e06070' : '#b8a070'; ctx.fillText(' · ' + CLS.rotulo(S), 178 + w, 88);
      } else if (G.menu.type === 'pause') {   // pausa: classe e títulos abaixo do painel
        ctx.textAlign = 'center'; ctx.font = k.font(15, 'bold'); ctx.fillStyle = '#d8b060';
        ctx.fillText('Zero Fozag · ' + CLS.rotulo(S) + ' · nível ' + S.level, V.W / 2, V.H / 2 + 192);
      }
      ctx.restore();
    };
  };

  CLS.instala = function () {
    if (CLS._ok) return; CLS._ok = true;
    CLS.instalaTela();
    if (V.game && V.game.S) ini(V.game.S);
  };
})((window.V = window.V || {}));
