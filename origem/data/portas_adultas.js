window.V = window.V || {};
// Porta do tamanho de um adulto (pedido do autor, 19/11/2026: "a porta de entrada da Casa de Nahla está minúscula;
// precisa aumentar a construção por completo para a porta ter um tamanho proporcional a um adulto; todas as
// construções assim podem ser corrigidas dessa forma").
//
// Regra: toda construção com entrada cresce por inteiro (largura e altura juntas, a partir da base) até a porta
// pintada ter PORTA_ADULTA px (adultos do jogo: 120–138 px). O teto é ALT_TETO (a altura que cabe acima do chão
// na tela, a mesma das fachadas novas do autor). Nunca encolhe.
// Quando a arte tem a porta tão pequena que nem no teto ela chega a PORTA_MIN (sobrados de 3 andares, torres
// finas), a fachada troca por uma do mesmo estilo cuja porta cabe um adulto (FACHADA_TROCA).
// Altura da porta: as fachadas novas (n_*) já trazem porta.h; as antigas foram medidas na arte (PORTA_FRAC,
// fração da altura da imagem).
(function (V) {
  'use strict';
  const PA = (V.portasAdultas = {});
  PA.PORTA_ADULTA = 142; PA.PORTA_MIN = 112; PA.ALT_TETO = 470;
  // (as fachadas novas n_* de prédio também passam pelo mínimo por classe de src/casa_fozag.js: 140 comum, 150
  //  militar, 160 nobre; por isso as trocas preferem fachadas cuja porta já é alta na arte)
  PA.FRAC = {
    // casas
    casa_cabana_01: 0.35, casa_cabana_02: 0.33, casa_madeira_01: 0.40, casa_madeira_02: 0.14,
    casa_enxaimel_01: 0.20, casa_enxaimel_02: 0.25, casa_enxaimel_03: 0.15, casa_enxaimel_04: 0.22, casa_enxaimel_05: 0.25,
    casa_enxaimel_06: 0.20, casa_enxaimel_07: 0.20, casa_enxaimel_08: 0.25, casa_pedra_01: 0.25, casa_pedra_02: 0.18,
    // mansões, lojas, oficinas, igrejas, torres
    mansao_enxaimel_01: 0.15, mansao_estufa_01: 0.30, mansao_gotica_01: 0.18, mansao_gotica_02: 0.22, mansao_gotica_03: 0.22,
    mansao_gotica_04: 0.30, mansao_gotica_05: 0.18, mansao_torre_01: 0.30, mansao_industrial_01: 0.25, mansao_escura_01: 0.42,
    loja_estalagem_01: 0.25, oficina_laboratorio_01: 0.15, igreja_portal_01: 0.40, igreja_capela_03: 0.30,
    torre_vigia_02: 0.14, torre_escada_01: 0.13, torre_escada_03: 0.08,
    // portais e portões (vão de passagem)
    muralha_portao_01: 0.40, muralha_portao_03: 0.42, palicada_portao_01: 0.45,
    loja_01: 0.28, loja_utilidades_01: 0.25, loja_estalagem_02: 0.28, celeiro_estabulo_01: 0.35, celeiro_deposito_01: 0.55, celeiro_madeira_01: 0.45,
    fachada_portal_01: 0.68, fachada_portal_02: 0.80, fachada_portal_03: 0.33, fachada_portal_04: 0.27, fachada_portal_05: 0.70,
  };
  // porta pequena demais até no teto: a fachada do mesmo estilo que cabe um adulto
  PA.TROCA = {
    casa_madeira_02: 'n_casa_palha_chamine',      // sobrado de madeira → sobrado de palha e chaminé
    casa_enxaimel_01: 'n_casa_enxaimel_simples',
    casa_enxaimel_03: 'n_casa_tres_corpos',
    casa_enxaimel_04: 'n_casa_celeiro_dupla',     // casa com roda d'água → casa de dois corpos
    casa_enxaimel_06: 'n_casa_enxaimel_pedra',
    casa_enxaimel_07: 'n_casa_celeiro',
    casa_pedra_02: 'n_casa_baixa_armas',
    mansao_enxaimel_01: 'n_casarao_pedra',
    mansao_gotica_01: 'mansao_escura_01',         // palácio gótico → mansão gótica escura
    mansao_gotica_02: 'mansao_gotica_04',
    mansao_gotica_03: 'mansao_torre_01',
    mansao_gotica_05: 'mansao_escura_01',
    oficina_laboratorio_01: 'n_casarao_pedra',
    torre_vigia_02: 'n_torre_portao',             // torre de vigia → torre com portão no pé
    torre_escada_01: 'n_sobrado_loja',             // a escada para os telhados: sobrado com escada externa
    torre_escada_03: 'n_casa_sobrado_escada',
  };
  // reserva das casas compráveis (fachadas que nenhuma das 40 usava), por faixa: humilde, média, nobre
  PA.RESERVA = [['celeiro_deposito_01', 'celeiro_madeira_01', 'celeiro_estabulo_01'],
    ['loja_01', 'loja_utilidades_01', 'loja_estalagem_02', 'n_casa_baixa_armas', 'n_fortim', 'n_casa_escada_sino'],
    ['mansao_escura_01', 'igreja_capela_03', 'n_quartel_torre', 'n_casa_pedra_dupla', 'n_paco_sino']];
  // descrição da fachada nova (painel de compra) quando a casa troca de fachada
  PA.DESC = {
    n_casa_palha_chamine: 'Sobrado de enxaimel com telhado de palha e chaminé de tijolo',
    n_casa_enxaimel_simples: 'Enxaimel simples de telhado de telha, porta de tábuas largas',
    n_casa_tres_corpos: 'Três corpos de enxaimel, ardósia e palha lado a lado',
    n_casa_celeiro_dupla: 'Dois corpos, um de palha e outro de telha, com portão de carroça',
    n_casa_enxaimel_pedra: 'Enxaimel sobre base de pedra, porta funda e telhado escuro',
    n_sobrado_loja: 'Sobrado com escada externa e arco de pedra no térreo',
    n_casa_pedra_dupla: 'Casa de pedra cinzenta com duas portas em arco',
    n_sobrado_triplo: 'Sobrado comprido de três empenas, enxaimel claro',
    mansao_escura_01: 'Mansão de pedra escura com sacada de madeira e portão gradeado',
    mansao_gotica_04: 'Casarão gótico de pedra clara, portal em arco e lucarnas',
    mansao_torre_01: 'Torre de pedra com casa de enxaimel e arcada no térreo',
    n_casarao_pedra: 'Casarão de pedra e enxaimel, portão duplo em arco',
    n_casa_torre_pedra: 'Casa comprida de enxaimel com torre de pedra ameada',
    celeiro_deposito_01: 'Cabana de toras com porta larga e telhado de tábuas',
    celeiro_madeira_01: 'Casa-celeiro de tábuas, porta de correr e janela alta',
    celeiro_estabulo_01: 'Casa de enxaimel com estábulo e porta funda',
    loja_01: 'Casa de enxaimel com placa na fachada e base de pedra',
    loja_utilidades_01: 'Casa de enxaimel claro com oficina no térreo',
    loja_estalagem_02: 'Casa comprida de enxaimel sobre pedra, várias janelas',
    n_casa_escada_sino: 'Casa de enxaimel sobre pedra com escada externa e sininho no frontão',
    n_paco_sino: 'Paço de pedra com torre de sino e vitrais',
    n_casa_guarda: 'Torre estreita de enxaimel com escudo no frontão e anexo de pedra',
    n_casa_baixa_armas: 'Casa baixa de pedra e madeira com brasão na porta',
    n_fortim: 'Fortim de pedra com portão e ameias',
    igreja_capela_03: 'Antiga capela de pedra convertida em casa, telhado de cobre',
    n_quartel_torre: 'Antigo posto de guarda de pedra convertido em casa, torre ameada',
  };
  PA.frac = function (id) {
    const C = V.CONSTRUCOES && V.CONSTRUCOES[id]; if (!C || !C.porta) return null;
    return C.porta.h || PA.FRAC[id] || null;
  };
  // [fachada, alt] com a porta de adulto; sem porta na arte (ruína, móvel), devolve como veio
  PA.ajusta = function (fachada, alt) {
    const C = V.CONSTRUCOES && V.CONSTRUCOES[fachada]; if (!C || C.tipo === 'mobilia') return [fachada, alt];
    let f = fachada, h = alt || C.hj, fr = PA.frac(f); if (!fr) return [fachada, alt];
    if (fr * Math.max(h, PA.ALT_TETO) < PA.PORTA_MIN && PA.TROCA[f]) {
      if (V.CONSTRUCOES[PA.TROCA[f]]) { f = PA.TROCA[f]; fr = PA.frac(f); }
    }
    if (!fr) return [f, h];
    const precisa = Math.ceil(PA.PORTA_ADULTA / fr);
    h = Math.max(h, Math.min(precisa, PA.ALT_TETO));
    return [f, Math.round(h)];
  };
  // passa por todas as salas (as entradas de prédio de todos os arquivos) e pelas casas compráveis, antes de as
  // casas procurarem lugar (src/main.js instala antes de V.casas)
  PA.mudou = [];
  PA.instala = function () {
    if (PA._ok) return; PA._ok = true;
    const ENTRA = /^(predio|casa_venda|tc_porta)$/;
    for (const id in V.ROOMS || {}) {
      const R = V.ROOMS[id];
      for (const d of R.entities || []) {
        if (!ENTRA.test(d.type) || !d.fachada || d.forma) continue;
        const f0 = (V.fachadaLogica && V.fachadaLogica(d, R)) || [d.fachada, d.alt];
        const [f, h] = PA.ajusta(f0[0], f0[1] || d.alt);
        if (f !== d.fachada || h !== d.alt) { PA.mudou.push([id, d.id, d.fachada + '@' + d.alt, f + '@' + h]); d.fachada = f; d.alt = h; }
      }
    }
    // casas compráveis: cada uma continua com fachada própria (nenhuma repetida entre as 40). A troca que cair numa
    // fachada já usada por outra casa vai para a reserva da mesma faixa de riqueza; a descrição acompanha a fachada.
    const L = V.CASAS || [], usadas = new Set();
    for (const c of L) { const f = PA.ajusta(c.fachada, c.alt)[0]; if (f === c.fachada) usadas.add(f); }
    for (const c of L) {
      let [f, h] = PA.ajusta(c.fachada, c.alt);
      if (f !== c.fachada && usadas.has(f)) {
        const faixa = c.cat <= 3 ? PA.RESERVA[0] : c.cat <= 7 ? PA.RESERVA[1] : PA.RESERVA[2];
        const alt = faixa.concat(PA.RESERVA.flat()).find((x) => !usadas.has(x) && V.CONSTRUCOES[x]);
        if (alt) [f, h] = PA.ajusta(alt, c.alt);
      }
      usadas.add(f);
      if (f !== c.fachada || h !== c.alt) { PA.mudou.push(['casa', c.id, c.fachada + '@' + c.alt, f + '@' + h]); if (f !== c.fachada && PA.DESC[f]) c.visual = PA.DESC[f]; c.fachada = f; c.alt = h; }
    }
  };
  PA.porta = (fachada, alt) => { const fr = PA.frac(fachada); return fr ? Math.round(fr * alt) : null; };
  // largura / altura da arte (para dispor casas em fila)
  PA.razao = (id) => { const C = V.CONSTRUCOES && V.CONSTRUCOES[id]; return C ? C.w / C.h : null; };
})(window.V);
