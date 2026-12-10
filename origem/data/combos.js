window.V = window.V || {};
// Combos de Zero (Equipe B, Operações 05 e 06 — 12/11/2026). Motor em src/combos.js; desenho das skins em
// src/zero10p.js (Mercenário, 10 anos) e src/zero4.js (Aprendiz/Gatuno, criança).
//
// Comandos: P = soco (ação 'punch'), K = chute (ação 'kick'). Teclado, toque e controle chegam pelas mesmas
// ações. A sequência é contada desde o primeiro golpe da corrente; cada aperto dentro da janela executa a
// etapa seguinte. Sequência que não existe recomeça do primeiro golpe.
//
// TIRAS VIRTUAIS: pedaços das folhas do autor, como lista de quadros da folha (só quadros desenhados pelo
// autor, na ordem; alguns quadros repetidos de "segurar" foram pulados para caber no ritmo do jogo).
//   crianca: 'z4:<nome>' -> V.ATLAS6G (assets/zero6golpes, folhas org/zero6) e V.ATLAS4 (assets/zero4)
//   dez:     'z10:<nome>' -> V.ATLAS10P (assets/zero10p, "Zero com 10 Anos" + org/zero10)
// GOLPES: janelas = quadros de contato (relativos à tira virtual), medidos olhando a folha (o clarão branco
// desenhado marca o impacto); hh/oy = faixa vertical da caixa (px do jogo acima dos pés; a caixa final é
// a união com a do golpe antigo da mesma ação: tests/bugs_combate.js e o lobo do C01); mult = dano;
// final = golpe final (tremor curto, empurrão e brilho; dano maior); papel = antecipação/impacto/recuperação
// documentados na nota.
V.COMBOS_DATA = {
  virt: {
    // ---- criança (folhas org/zero6, mesma escala do zero4) ----
    c_jab: ['z4', 'g6_socos', [6, 7, 8, 9, 10, 11, 12]],                     // 8 antecipa, 9 jab (clarão), 10-12 volta
    c_direto: ['z4', 'g6_socos', [12, 13, 14, 15, 16, 17]],                  // 13 arma, 14 direto (clarão), 15-17 guarda
    c_alto: ['z4', 'g6_socos', [17, 18, 19, 20, 21, 22, 23, 24]],            // 18 gira, 19 sobe, 20 chute alto (clarão), 21-24 desce
    c_frontal: ['z4', 'g6_chutes', [1, 2, 3, 4, 5, 6]],                      // 2-3 recolhe, 4-5 chute frontal, 6 volta
    c_lateral: ['z4', 'g6_chutes', [6, 7, 8, 9, 10, 11]],                    // 7-8 entra, 9-10 chute lateral, 11 volta
    c_giro: ['z4', 'g6_chutes', [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]],   // 12-13 gira, 14 gancho no ar, 17-18 voadora, 19-24 pousa
    c_guarda: ['z4', 'g6_socos', [5, 6, 7]],
    // ---- Zero aos 10 anos (oficial) ----
    d_jab: ['z10', 'punch', [5, 6, 7, 8, 9, 16, 17, 18]],                    // 6 antecipa, 7-9 soco, 16-18 volta
    d_soco2: ['z10', 'socos', [4, 5, 6, 7, 8, 9]],                           // 5 antecipa, 6-7 jab, 8-9 volta
    d_direto: ['z10', 'socos', [9, 10, 11, 12, 13, 14, 15]],                 // 10 arma, 11 direto (clarão), 12-15 volta
    d_alto: ['z10', 'socos', [15, 16, 17, 18, 19, 20, 21, 22, 23, 24]],      // 16 gira, 17-19 chute alto, 20-24 desce
    d_chute: ['z10', 'kick', [4, 5, 6, 7, 8, 9, 10, 11, 15, 16, 17, 18]],    // 5-7 recolhe, 8-11 chute lateral, 15-18 volta
    d_lateral: ['z10', 'chutes', [4, 5, 6, 7, 8, 9]],                        // 5-6 recolhe, 7 impacto (rastro), 8, 9 volta
    d_giro: ['z10', 'chutes', [9, 10, 11, 12, 13]],                          // 10-11 gira, 12 chute de costas (rastro), 13
    d_voadora: ['z10', 'chutes', [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]],   // 14 salta, 17-18 voadora, 19 pousa
    d_guarda: ['z10', 'socos', [0, 1, 2, 3, 4]],
    e_rapido: ['z10', 'espada_rapido', [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19]],
    e_triplo_a: ['z10', 'espada_triplo', [2, 3, 4, 5, 6, 7, 8, 9, 10]],
    e_triplo_b: ['z10', 'espada_triplo', [11, 12, 13, 14, 15, 16, 18, 20, 22, 24]],
    e_crescente: ['z10', 'espada_crescente', [0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20]],
    a_dupla: ['z10', 'adaga_dupla', [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 17, 20]],
    a_bote: ['z10', 'adaga_bote', [0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19, 21, 24]],
    m_rapido: ['z10', 'machado_rapido', [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 17, 21]],
    m_furia_a: ['z10', 'machado_furia', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
    m_furia_b: ['z10', 'machado_furia', [10, 11, 12, 13, 14, 15, 17, 19, 21, 24]],
    l_rapido: ['z10', 'lanca_rapido', [0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 19, 21]],
    l_giro_a: ['z10', 'lanca_giro', [0, 2, 3, 4, 5, 6, 7, 8, 9]],
    l_giro_b: ['z10', 'lanca_giro', [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24]],
    l_giro: ['z10', 'lanca_giro', [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24]],
    l_carga: ['z10', 'lanca_rapido', [4]],
    // guardas (pose de espera com a arma: quadro 0 da folha da arma) e especiais
    g_espada: ['z10', 'espada_rapido', [0]], g_adaga: ['z10', 'adaga_dupla', [0]], g_machado: ['z10', 'machado_rapido', [0]],
    g_lanca: ['z10', 'lanca_rapido', [0]], g_arco: ['z10', 'arco_rapido', [0]], g_desarmado: ['z10', 'socos', [0, 1, 2, 3, 4]],
    frenesi_ini: ['z10', 'frenesi', [0, 1, 2, 3, 4]], frenesi_golpe: ['z10', 'frenesi', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]],
    mimetismo_uso: ['z10', 'mimetismo', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]], mimetismo_copia: ['z10', 'mimetismo', [15, 16, 17, 18, 19, 20, 21, 22, 23, 24]],
  },

  // golpes: anim (com prefixo), janelas, caixa, dano e papel
  golpes: {
    // corpo — criança
    c_jab: { anim: 'z4:c_jab', acao: 'punch', janelas: [[3, 4]], hh: 30, oy: 50, mult: 1, nome: 'Jab', nota: 'antecipa 2, impacto 3-4, volta 5-6' },
    c_direto: { anim: 'z4:c_direto', acao: 'punch', janelas: [[1, 2]], hh: 30, oy: 50, mult: 1.1, nome: 'Direto', nota: 'arma 0, impacto 1-2 (clarão no 2), volta 3-5' },
    c_pesado: { anim: 'z4:soco_golpe', acao: 'punch', janelas: [[3, 5]], hh: 40, oy: 34, mult: 1.5, final: 1, nome: 'Soco Pesado', nota: 'pasta "Soco" do zero4 (antecipa 0-2, impacto 3-5, volta 6-16)' },
    c_frontal: { anim: 'z4:c_frontal', acao: 'kick', janelas: [[3, 4]], hh: 40, oy: 30, mult: 1, nome: 'Chute Frontal', nota: 'recolhe 1-2, impacto 3-4, volta 5' },
    c_lateral: { anim: 'z4:c_lateral', acao: 'kick', janelas: [[3, 4]], hh: 40, oy: 30, mult: 1.1, nome: 'Chute Lateral', nota: 'entra 1-2, impacto 3-4, volta 5' },
    c_giro: { anim: 'z4:c_giro', acao: 'kick', janelas: [[3, 3], [6, 7]], hh: 70, oy: 20, mult: 1.5, final: 1, nome: 'Giro do Vento', nota: 'gira 1-2, gancho 3, voadora 6-7, pouso 8-13' },
    c_alto: { anim: 'z4:c_alto', acao: 'kick', janelas: [[2, 4]], hh: 44, oy: 56, mult: 1.4, final: 1, nome: 'Chute Alto', nota: 'gira 1, sobe 2, impacto 3 (clarão), desce 5-7' },
    // corpo — 10 anos
    d_jab: { anim: 'z10:d_jab', acao: 'punch', janelas: [[2, 4]], hh: 30, oy: 54, mult: 1, nome: 'Jab', nota: 'antecipa 1, impacto 2-4, volta 5-7' },
    d_soco2: { anim: 'z10:d_soco2', acao: 'punch', janelas: [[2, 3]], hh: 30, oy: 54, mult: 1.1, nome: 'Cruzado', nota: 'antecipa 1, impacto 2-3, volta 4-5' },
    d_direto: { anim: 'z10:d_direto', acao: 'punch', janelas: [[1, 3]], hh: 34, oy: 50, mult: 1.5, final: 1, nome: 'Direto Rubro', nota: 'arma 0, impacto 1-3 (clarão no 2), volta 4-6' },
    d_chute: { anim: 'z10:d_chute', acao: 'kick', janelas: [[4, 7]], hh: 40, oy: 34, mult: 1, nome: 'Chute Lateral', nota: 'recolhe 1-3, impacto 4-7, volta 8-11' },
    d_lateral: { anim: 'z10:d_lateral', acao: 'kick', janelas: [[3, 4]], hh: 40, oy: 34, mult: 1.05, nome: 'Chute Baixo', nota: 'recolhe 1-2, impacto 3-4, volta 5' },
    d_giro: { anim: 'z10:d_giro', acao: 'kick', janelas: [[3, 4]], hh: 44, oy: 30, mult: 1.15, nome: 'Chute de Costas', nota: 'gira 1-2, impacto 3-4' },
    d_voadora: { anim: 'z10:d_voadora', acao: 'kick', janelas: [[3, 4]], hh: 70, oy: 24, mult: 1.5, final: 1, nome: 'Voadora', nota: 'salta 0-2, impacto 3-4, pousa 5-10' },
    d_alto: { anim: 'z10:d_alto', acao: 'kick', janelas: [[2, 4]], hh: 44, oy: 58, mult: 1.4, final: 1, nome: 'Chute Alto', nota: 'gira 1, impacto 2-4, desce 5-9' },
    // armas — criança (folhas do zero4, janelas de src/zero4.js) e katar (zero3)
    k_rapido: { anim: 'z4:katana_rapido', janelas: [[8, 11]], hh: 56, oy: 14, mult: 1, rapido: 1, nome: 'Corte Rápido' },
    k_triplo_a: { anim: 'z4:katana_triplo_a', janelas: [[5, 5], [8, 9]], hh: 60, oy: 8, mult: 1.05, nome: 'Corte Duplo' },
    k_triplo_b: { anim: 'z4:katana_triplo_b', janelas: [[1, 3]], hh: 70, oy: 0, mult: 1.3, final: 1, nome: 'Corte Descendente' },
    k_crescente: { anim: 'z4:katana_crescente', janelas: [[5, 6], [7, 8]], hh: 90, oy: 0, mult: 1.2, final: 1, nome: 'Lua Crescente' },
    ad_rapido: { anim: 'z4:adaga_rapido', janelas: [[4, 4], [6, 9]], hh: 40, oy: 24, mult: 1, rapido: 1, nome: 'Estocada Dupla' },
    ad_rajada_a: { anim: 'z4:adaga_rajada_a', janelas: [[4, 5], [7, 9]], hh: 56, oy: 14, mult: 1.05, nome: 'Corte Duplo' },
    ad_rajada_a_fim: { anim: 'z4:adaga_rajada_a', janelas: [[4, 5], [7, 9]], hh: 56, oy: 14, mult: 1.2, final: 1, nome: 'Corte Duplo' },
    ad_rajada_b: { anim: 'z4:adaga_rajada_b', janelas: [[0, 1], [3, 5]], hh: 60, oy: 10, mult: 1.25, final: 1, nome: 'Rajada de Lâminas' },
    mc_rapido: { anim: 'z4:machado_rapido', janelas: [[6, 8]], hh: 60, oy: 0, mult: 1, rapido: 1, nome: 'Talho' },
    mc_furia: { anim: 'z4:machado_furia', janelas: [[5, 6], [10, 12]], hh: 64, oy: 0, mult: 1.2, final: 1, nome: 'Fúria Dupla' },
    lc_rapido: { anim: 'z4:lanca_rapido', janelas: [[6, 9]], hh: 24, oy: 46, mult: 1, rapido: 1, nome: 'Estocada' },
    t_1: { anim: 'z3:t_atk1', janelas: [[1, 2]], hh: 30, oy: 30, mult: 1, rapido: 1, nome: 'Soco de Katar' },
    t_2: { anim: 'z3:t_atk2', janelas: [[2, 2]], hh: 30, oy: 30, mult: 1.05, nome: 'Gancho de Katar' },
    t_3: { anim: 'z3:t_atk3', janelas: [[0, 1]], hh: 30, oy: 34, mult: 1.1, nome: 'Estocada de Katar' },
    t_cruz: { anim: 'z3:t_cross', janelas: [[1, 1]], hh: 46, oy: 30, mult: 1.3, final: 1, nome: 'Cruz de Katares' },
    // armas — 10 anos (folhas oficiais "Zero com 10 Anos")
    e_rapido: { anim: 'z10:e_rapido', janelas: [[5, 7]], hh: 64, oy: 10, mult: 1, rapido: 1, nome: 'Corte Rápido', nota: 'antecipa 0-4, impacto 5-7, volta 8-12' },
    e_triplo_a: { anim: 'z10:e_triplo_a', janelas: [[3, 4], [6, 7]], hh: 64, oy: 8, mult: 1.05, nome: 'Corte Duplo', nota: 'corte 3-4, corte 6-7' },
    e_triplo_b: { anim: 'z10:e_triplo_b', janelas: [[2, 4]], hh: 76, oy: 0, mult: 1.3, final: 1, nome: 'Corte Descendente', nota: 'arma 0-1, impacto 2-4, volta 5-9' },
    e_crescente: { anim: 'z10:e_crescente', janelas: [[5, 7]], hh: 100, oy: 0, mult: 1.25, final: 1, nome: 'Lua Crescente', nota: 'agacha 0-3, salta 4, crescente 5-7, pousa 9-15' },
    a_dupla: { anim: 'z10:a_dupla', janelas: [[3, 4], [5, 8]], hh: 44, oy: 26, mult: 1, rapido: 1, nome: 'Estocada Dupla', nota: 'antecipa 0-2, estocadas 3-4 e 5-6 (clarões), giro 7-8, volta 9-12' },
    a_bote: { anim: 'z10:a_bote', janelas: [[5, 6], [10, 10]], hh: 70, oy: 6, mult: 1.3, final: 1, nome: 'Bote da Víbora', nota: 'agacha 0-2, salta 3-4, bote 5-6, corte no ar 10, pousa 13-17' },
    a_dupla_fim: { anim: 'z10:a_dupla', janelas: [[3, 4], [5, 8]], hh: 44, oy: 26, mult: 1.2, final: 1, nome: 'Estocada Dupla' },
    m_rapido: { anim: 'z10:m_rapido', janelas: [[5, 7]], hh: 64, oy: 0, mult: 1, rapido: 1, nome: 'Talho', nota: 'ergue 0-4, impacto 5-7, volta 8-13' },
    m_furia_a: { anim: 'z10:m_furia_a', janelas: [[5, 7]], hh: 64, oy: 0, mult: 1.1, nome: 'Investida', nota: 'ergue 0-4, golpe 5-7, gira 8-9' },
    m_furia_b: { anim: 'z10:m_furia_b', janelas: [[2, 4]], hh: 70, oy: 0, mult: 1.35, final: 1, nome: 'Fúria Berserker', nota: 'gira 0-1, impacto 2-4, volta 5-9' },
    l_rapido: { anim: 'z10:l_rapido', janelas: [[6, 10]], hh: 26, oy: 44, mult: 1, rapido: 1, nome: 'Estocada', nota: 'recua 0-5, estocada 6-10, volta 11-15' },
    l_giro_a: { anim: 'z10:l_giro_a', janelas: [[4, 6]], hh: 80, oy: 0, mult: 1.1, nome: 'Redemoinho', nota: 'gira 1-3, corte 4-6' },
    l_giro_b: { anim: 'z10:l_giro_b', janelas: [[2, 4], [8, 9]], hh: 70, oy: 10, mult: 1.3, final: 1, nome: 'Redemoinho e Estocada', nota: 'estocada 2-4, corte 8-9, volta 10-12' },
    l_carregado: { anim: 'z10:l_giro', janelas: [[5, 7], [11, 13], [17, 18]], hh: 90, oy: 0, mult: 2.2, final: 1, area: true, invuln: [0, 6], nome: 'Redemoinho Carregado' },
  },

  // papéis do corpo -> golpe, por skin
  corpo: {
    crianca: { P1: 'c_jab', P2: 'c_direto', P3: 'c_pesado', K1: 'c_frontal', K1b: 'c_lateral', K2: 'c_lateral', K3: 'c_giro', KA: 'c_alto' },
    dez: { P1: 'd_jab', P2: 'd_soco2', P3: 'd_direto', K1: 'd_chute', K1b: 'd_lateral', K2: 'd_giro', K3: 'd_voadora', KA: 'd_alto' },
  },
  // combos corporais (Operação 05): os oito do prompt e os maiores. 'arvore' = prefixo -> papel.
  corpoArvore: { P: 'P1', K: 'K1', PP: 'P2', PK: 'K1b', KP: 'P2', KK: 'K2', PPP: 'P3', PPK: 'KA', PKP: 'P3', PKK: 'K3', KPP: 'P3', KPK: 'KA', KKP: 'P3', KKK: 'K3', PPPK: 'K3', KKPK: 'KA' },
  corpoCombos: [
    { seq: 'PPK', nome: 'Combo 01 — Punhos e Chute Alto' },
    { seq: 'PKP', nome: 'Combo 02 — Vaivém' },
    { seq: 'KKP', nome: 'Combo 03 — Passos e Punho' },
    { seq: 'KPK', nome: 'Combo 04 — Ponte' },
    { seq: 'PPP', nome: 'Combo 05 — Três Punhos' },
    { seq: 'KKK', nome: 'Combo 06 — Giro do Vento' },
    { seq: 'PKK', nome: 'Combo 07 — Soco e Voadora' },
    { seq: 'KPP', nome: 'Combo 08 — Chute e Punhos' },
    { seq: 'PPPK', nome: 'Tempestade Fozag' },
    { seq: 'KKPK', nome: 'Dança do Deserto' },
  ],

  // armas (Operação 06). Família por categoria e skin; 'leve' = permite chutes (híbridos) com a arma de
  // uma mão (maos !== 2). Cada árvore: prefixo -> golpe (ou papel do corpo: '@K1' etc.). 'combos' = listados.
  familia: {
    crianca: { adaga: 'adaga', katar: 'katar', katana: 'katana', katana_curta: 'katana', espada: 'katana', espada_curta: 'katana', espada2m: 'katana2m', machado: 'machado', lanca: 'lanca' },
    dez: { adaga: 'adaga', katar: 'adaga', hist_dagger: 'adaga', hist_improvised: 'adaga', katana: 'espada', katana_curta: 'espada', espada: 'espada', espada_curta: 'espada', hist_sword: 'espada', espada2m: 'espada2m', machado: 'machado', lanca: 'lanca' },
  },
  armas: {
    crianca: {
      katana: {
        vel: 1, leve: ['katana_curta', 'espada_curta', 'katana', 'espada'],
        arvore: { P: 'k_rapido', PP: 'k_triplo_a', PPP: 'k_triplo_b', PK: 'k_crescente' },
        hibrido: { K: '@K1', KP: 'k_rapido', KPK: 'k_crescente', PPK: '@KA' },
        combos: [['P', 'Corte Rápido'], ['PPP', 'Ataque Triplo'], ['PK', 'Lua Crescente'], ['KPK', 'Chute e Lua Crescente', 1], ['PPK', 'Cortes e Chute Alto', 1]],
      },
      katana2m: {
        vel: 0.85, arvore: { P: 'k_rapido', PP: 'k_triplo_a', PPP: 'k_triplo_b', PK: 'k_crescente' },
        combos: [['P', 'Corte Pesado'], ['PPP', 'Ataque Triplo'], ['PK', 'Lua Crescente']],
      },
      adaga: {
        vel: 1, leve: ['adaga'],
        arvore: { P: 'ad_rapido', PP: 'ad_rajada_a', PPP: 'ad_rajada_b' },
        hibrido: { K: '@K1', KP: 'ad_rapido', KPP: 'ad_rajada_a_fim', PK: '@K3' },
        combos: [['P', 'Estocada Dupla'], ['PPP', 'Especial Adaga'], ['KPP', 'Chute, Adaga e Corte Duplo', 1], ['PK', 'Estocada e Giro do Vento', 1]],
      },
      machado: {
        vel: 1, leve: ['machado'],
        arvore: { P: 'mc_rapido', PP: 'mc_furia' },
        hibrido: { K: '@K1', KP: 'mc_rapido', KPP: 'mc_furia', PK: '@KA' },
        combos: [['P', 'Talho'], ['PP', 'Fúria Dupla'], ['KPP', 'Chute e Fúria', 1], ['PK', 'Talho e Chute Alto', 1]],
      },
      lanca: {
        vel: 1, arvore: { P: 'lc_rapido' },
        combos: [['P', 'Estocada'], ['segurar P 3 s', 'Mergulho do Dragão']],
      },
      katar: {
        vel: 1, leve: ['katar'],
        arvore: { P: 't_1', PP: 't_2', PPP: 't_3', PPPP: 't_cruz' },
        hibrido: { K: '@K1', KP: 't_1', KPP: 't_cruz', PK: '@KA' },
        combos: [['PPPP', 'Quatro Garras'], ['KPP', 'Chute e Cruz de Katares', 1], ['PK', 'Garra e Chute Alto', 1]],
      },
    },
    dez: {
      espada: {
        vel: 1, leve: ['katana_curta', 'espada_curta', 'katana', 'espada', 'hist_sword'],
        arvore: { P: 'e_rapido', PP: 'e_triplo_a', PPP: 'e_triplo_b', PK: 'e_crescente' },
        hibrido: { K: '@K1', KP: 'e_rapido', KPK: 'e_crescente', PPK: '@KA' },
        combos: [['P', 'Corte Rápido'], ['PPP', 'Ataque Triplo'], ['PK', 'Lua Crescente'], ['KPK', 'Chute e Lua Crescente', 1], ['PPK', 'Cortes e Chute Alto', 1]],
      },
      espada2m: {
        vel: 0.85, arvore: { P: 'e_rapido', PP: 'e_triplo_a', PPP: 'e_triplo_b', PK: 'e_crescente' },
        combos: [['P', 'Corte Pesado'], ['PPP', 'Ataque Triplo'], ['PK', 'Lua Crescente']],
      },
      adaga: {
        vel: 1, leve: ['adaga', 'katar', 'hist_dagger', 'hist_improvised'],
        arvore: { P: 'a_dupla', PP: 'a_bote' },
        hibrido: { K: '@K1', KP: 'a_dupla', KPP: 'a_bote', PK: '@K1b', PKP: 'a_dupla_fim' },
        combos: [['P', 'Estocada Dupla'], ['PP', 'Bote da Víbora'], ['KPP', 'Chute, Adaga e Bote', 1], ['PKP', 'Estocada, Chute e Estocada', 1]],
      },
      machado: {
        vel: 1, leve: ['machado'],
        arvore: { P: 'm_rapido', PP: 'm_furia_a', PPP: 'm_furia_b' },
        hibrido: { K: '@K1', KP: 'm_rapido', KPP: 'm_furia_a', KPPP: 'm_furia_b', PK: '@KA' },
        combos: [['P', 'Talho'], ['PPP', 'Fúria Berserker'], ['KPPP', 'Chute e Fúria', 1], ['PK', 'Talho e Chute Alto', 1]],
      },
      lanca: {
        vel: 1, arvore: { P: 'l_rapido', PP: 'l_giro_a', PPP: 'l_giro_b' },
        combos: [['P', 'Estocada'], ['PPP', 'Redemoinho e Estocada'], ['segurar P 3 s', 'Redemoinho Carregado']],
      },
    },
  },
  // arco aos 10 (gancho da Equipe C: disparo/boca do golpe têm prioridade): quadro em que a folha oficial solta a
  // flecha e a mão do arco nesse quadro (px da tira, relativos à âncora), medidos em assets/zero10p
  arco10: { arco_rapido: { disparo: 6, boca: [34, -90] }, arco_ajoelhado: { disparo: 13, boca: [36, -69] } },
  // Frenesi Absoluto aos 10: a ignição da folha mostra a espada; nas outras armas a ignição é a guarda da arma
  frenesi10: { espada: 'frenesi_golpe', espada2m: 'frenesi_golpe', adaga: 'a_bote', machado: 'm_furia_b', lanca: 'l_giro_b', desarmado: 'd_voadora', arco: 'arco_ajoelhado' },
};
