// Guia da história (minimapa): etapa -> onde fica o gatilho que leva à etapa seguinte (sala e coluna).
// Gerado a partir dos gatilhos reais do roteiro (advance(n+1) em eventos, falas, zonas e mortes) na auditoria
// de 18/11/2026 (Operação Zero Defeitos). Usado por src/cartografia.js antes do palpite pelo cenário, que
// errava quando a etapa acontece fora do cenário dela (ex.: etapa 20 "Volte Vivo" é na ponta esquerda do Campo).
// Etapa ausente = o palpite antigo continua valendo.
V.GUIA_ETAPAS = {
  2: { sala: "campo", tx: 14 },
  4: { sala: "campo", tx: 61 },
  5: { sala: "campo", tx: 88 },
  6: { sala: "posto", tx: 3 },
  7: { sala: "posto", tx: 31 },
  8: { sala: "abrigo", tx: 3 },
  10: { sala: "garganta", tx: 48 },
  11: { sala: "garganta", tx: 62 },
  12: { sala: "garganta", tx: 70 },     // 18/11 (jornada): assar a carne na fogueira de Rayden; sem isto o guia apontava a Ponte, sem caminho
  13: { sala: "garganta", tx: 77 },     // 18/11 (jornada): três ossos e a bancada de Rayden
  14: { sala: "ponte", tx: 11 },
  15: { sala: "mirante", tx: 2 },
  16: { sala: "mirante", tx: 20 },
  17: { sala: "mirante", tx: 46 },
  18: { sala: "torre", tx: 16 },
  19: { sala: "torre", tx: 28 },
  20: { sala: "campo", tx: 2 },
  21: { sala: "aldeia", tx: 17 },     // 18/11 (jornada): gatilho real da etapa
  22: { sala: "aldeia", tx: 17, antes: [{ se: { semFlag: 'servico_feito' }, sala: "celeiro", tx: 24 }] },     // 18/11 (jornada): gatilho real da etapa
  23: { sala: "quartel", tx: 12 },
  24: { sala: "quartel", tx: 20 },
  25: { sala: "aldeia", tx: 31 },
  26: { sala: "aldeia", tx: 38 },     // 18/11 (jornada): gatilho real da etapa
  27: { sala: "aldeia", tx: 43 },
  28: { sala: "aldeia", tx: 56 },
  29: { sala: "aldeia", tx: 8,    // 18/11 (jornada): quem leu os papéis do quartel antes pulou o serviço do Oram (22–23), e sem ele Rayden não entrega o cachecol
    antes: [{ se: { semFlag: "servico_aceito" }, sala: "aldeia", tx: 17 }, { se: { semFlag: 'servico_feito' }, sala: "celeiro", tx: 24 },
      { se: { missao: "N07", estado: "ativa" }, sala: "c1_barracao", tx: 10 }, { se: { semFlag: "servico_pago" }, sala: "aldeia", tx: 17 }] },
  30: { sala: "quartel", tx: 33 },
  31: { sala: "trilha_leste", tx: 51 },
  32: { sala: "observatorio", tx: 6 },
  33: { sala: "observatorio", tx: 12 },
  34: { sala: "observatorio", tx: 44 },
  35: { sala: "posto_leste", tx: 24 },
  40: { sala: "acampamento", tx: 4 },
  41: { sala: "dunas_a", tx: 3 },
  42: { sala: "dunas_a", tx: 20 },     // 18/11 (jornada): gatilho real da etapa
  43: { sala: "dunas_b", tx: 103 },
  44: { sala: "dunas_c", tx: 10 },
  45: { sala: "caravana", tx: 24 },
  46: { sala: "caravana", tx: 40 },
  47: { sala: "campo", tx: 68 },
  48: { sala: "campo", tx: 82 },
  49: { sala: "campo", tx: 82 },
  50: { sala: "camara_campo", tx: 23 },
  51: { sala: "aldeia", tx: 24 },     // 18/11 (jornada): a etapa 52 nasce no poço da aldeia (as galerias só abrem depois)
  52: { sala: "galerias", tx: 34 },
  53: { sala: "galerias", tx: 34 },
  54: { sala: "cisterna", tx: 11 },
  55: { sala: "cisterna", tx: 24 },
  56: { sala: "aldeia", tx: 14 },
  57: { sala: "aldeia", tx: 14 },
  58: { sala: "aldeia", tx: 14 },
  59: { sala: "cofre_sino", tx: 6 },
  60: { sala: "caverna_a", tx: 3 },
  61: { sala: "caverna_a", tx: 32 },
  62: { sala: "caverna_b", tx: 56 },
  64: { sala: "caverna_b", tx: 101 },     // 18/11 (jornada): a Katana Rubi no fundo do ninho
  65: { sala: "caverna_c", tx: 14 },
  66: { sala: "caverna_c", tx: 52 },
  68: { sala: "forja", tx: 20 },     // 18/11 (jornada): gatilho real da etapa
  69: { sala: "forja", tx: 20 },     // 18/11 (jornada): gatilho real da etapa
  70: { sala: "forja", tx: 40 },
  71: { sala: "lab_a", tx: 9 },
  72: { sala: "lab_a", tx: 17 },     // 18/11 (jornada): gatilho real da etapa
  73: { sala: "lab_a", tx: 28 },
  74: { sala: "lab_a", tx: 44 },
  75: { sala: "lab_a", tx: 56 },
  76: { sala: "lab_a", tx: 72 },
  77: { sala: "lab_b", tx: 62 },
  78: { sala: "lab_c", tx: 72 },
  79: { sala: "lab_d", tx: 18 },
  80: { sala: "lab_d", tx: 99 },
  81: { sala: "ruinas_a", tx: 7 },     // 18/11 (jornada): a entrada das ruínas (sem isto o guia apontava ruinas_b, sem caminho)
  82: { sala: "ruinas_a", tx: 44 },
  83: { sala: "ruinas_b", tx: 26 },
  84: { sala: "ruinas_b", tx: 34 },
  85: { sala: "ruinas_b", tx: 48 },
  86: { sala: "ruinas_c", tx: 40, antes: [{ se: { semFlag: "ecos_passagem" }, sala: "ruinas_ecos", tx: 16 }] },     // 18/11 (jornada): a Arena só abre pela Sala dos Ecos (N31)
  87: { sala: "ruinas_d", tx: 18 },
  88: { sala: "ruinas_d", tx: 34 },
  89: { sala: "ruinas_d", tx: null },
  90: { sala: "campo_oculto", tx: 28 },
  91: { sala: "desf_a", tx: 20 },     // 18/11 (jornada): gatilho real da etapa
  92: { sala: "desf_a", tx: 62 },     // 18/11 (jornada): a emboscada (zona no meio do Desfiladeiro)
  93: { sala: "desf_b", tx: 40 },     // 18/11 (jornada): gatilho real da etapa
  94: { sala: "desf_c", tx: 4 },
  95: { sala: "desf_c", tx: 106 },
  96: { sala: "desf_d", tx: 18 },
  97: { sala: "desf_d", tx: 30 },
  98: { sala: "desf_d", tx: 46 },     // 18/11 (jornada): gatilho real da etapa
  99: { sala: "desf_d", tx: 46 },     // 18/11 (jornada): gatilho real da etapa
  100: { sala: "desf_d", tx: 86 },
  101: { sala: "fort_a", tx: 5 },     // 18/11 (jornada): gatilho real da etapa
  102: { sala: "fort_a", tx: 36 },     // 18/11 (jornada): gatilho real da etapa
  103: { sala: "fort_a", tx: 60 },
  104: { sala: "fort_a", tx: 76 },
  105: { sala: "fort_b", tx: 18 },
  107: { sala: "fort_c", tx: 14 },
  108: { sala: "fort_d", tx: 24 },     // 18/11 (jornada): gatilho real da etapa
  109: { sala: "fort_d", tx: 24 },
  110: { sala: "fort_d", tx: 46, antes: [{ se: { semFlag: "leu_ordem_ludo" }, sala: "fort_c", tx: 58 }] },     // 18/11 (jornada): o selo pede a Autorização do General (cai do Comandante)
  111: { sala: "sub_a", tx: 6 },
  112: { sala: "sub_a", tx: 24 },
  113: { sala: "sub_b", tx: 18 },
  114: { sala: "sub_b", tx: 42 },
  115: { sala: "sub_b", tx: 74 },
  117: { sala: "sub_c", tx: 96 },     // 18/11 (jornada): gatilho real da etapa
  118: { sala: "sub_d", tx: 88,     // 18/11 (jornada): as quatro provas da Avaliação Final, uma depois da outra
    antes: [{ se: { semFlag: "av_t1_ok" }, sala: "sub_d", tx: 18 }, { se: { semFlag: "av_t2_ok" }, sala: "sub_d", tx: 62 }, { se: { semFlag: "av_t3_ok" }, sala: "sub_d", tx: 68 }] },
  119: { sala: "sub_d", tx: 106 },
  121: { sala: "prov_a", tx: 6 },     // 18/11 (jornada): gatilho real da etapa
  122: { sala: "prov_a", tx: 114 },     // 18/11 (jornada): gatilho real da etapa
  123: { sala: "prov_b", tx: 74 },
  124: { sala: "prov_c", tx: 93 },     // 18/11 (jornada): gatilho real da etapa
  125: { sala: "prov_d", tx: 24 },     // 18/11 (jornada): Prova da Lâmina com o instrutor
  126: { sala: "prov_d", tx: 24 },     // 18/11 (jornada): Mãos Vazias com o instrutor
  127: { sala: "prov_e", tx: 134 },
  128: { sala: "prov_e", tx: 142 },
  129: { sala: "est_a", tx: 70 },
  130: { sala: "est_b", tx: 8 },     // 18/11 (jornada): gatilho real da etapa
  131: { sala: "est_b", tx: 40 },     // 18/11 (jornada): gatilho real da etapa
  132: { sala: "est_b", tx: 54 },
  133: { sala: "est_c", tx: 40, antes: [{ se: { semFlag: "koani1" }, sala: "est_c", tx: 28 }] },     // 18/11 (jornada): as duas conversas sobre os Koani
  134: { sala: "est_c", tx: 70 },     // 18/11 (jornada): gatilho real da etapa
  135: { sala: "est_d", tx: 24, antes: [{ se: { missao: "N60", estado: "feita", semFlag: "mis_MC2" }, sala: "ef_estalagem", tx: 7 }] },     // 18/11 (jornada): a caravana só segue depois do estábulo (MC2, Liam na estalagem)
  136: { sala: "est_d", tx: 74 },
  137: { sala: "val_a", tx: 22 },
  138: { sala: "val_b", tx: 30, antes: [{ se: { semFlag: "mis_MC3" }, sala: "vf_forjas", tx: 62 }] },     // 18/11 (jornada): a inscrição pede a plaqueta (MC3, Gareth na Rua das Forjas)
  139: { sala: "val_b", tx: 30 },
  140: { sala: "val_b", tx: 58 },     // 18/11 (jornada): a eliminatória é com o juiz (o palpite mandava para uma casa qualquer)
  141: { sala: "val_c", tx: 20 },
  142: { sala: "val_c", tx: 52, antes: [{ se: { semFlag: "mis_N82" }, sala: "vf_lab", tx: 18 }, { se: { semFlag: "lenda1" }, sala: "val_c", tx: 40 }] },     // 18/11 (jornada): as duas conversas sobre Kael     // 18/11 (jornada): gatilho real da etapa
  143: { sala: "val_d", tx: 44 },
  144: { sala: "val_d", tx: 70 },
  145: { sala: "val_e", tx: 40 },     // 18/11 (jornada): Última Noite: salvar na fogueira da estalagem
  146: { sala: "val_e", tx: 76 },     // 18/11 (jornada): gatilho real da etapa
  147: { sala: "col_a", tx: 44 },
  156: { sala: "col_c", tx: 14 },     // 18/11 (jornada): preparar e salvar na fogueira da sala de espera da final
};
