window.V = window.V || {};
// Chefes no estilo MVP do Ragnarok (estrutura de mob_skill_db no estudo; números nossos) e lutas mais
// difíceis, no rumo do Blasphemous: mais vida, mais dano, postura (o chefe não para a cada golpe), fases
// que aceleram, salto contra quem foge do alcance, reação a técnica e lacaios.
// Lido por src/chefes.js. Monstros comuns: modos do Ragnarok (ajudam os do mesmo tipo, pegam itens do chão,
// vêm atrás de quem usa técnica).
(function (V) {
  'use strict';
  V.MVP = {
    // multiplicadores por tipo de luta
    tipos: {
      chefe: { vida: 2.2, dano: 1.35, postura: 0.10 },      // chefe gigante: quebra a postura com 10% da vida em 3 s
      duelo: { vida: 1.6, dano: 1.25, postura: 0.14 },      // duelista do Coliseu
    },
    // fases: abaixo da % de vida, a luta muda (rugido, um instante sem levar dano, golpes mais rápidos)
    fases: [
      { abaixo: 0.6, ritmo: 0.85, recarga: 0.8, dano: 1.0, texto: 'A fera muda de ritmo.' },
      { abaixo: 0.3, ritmo: 0.72, recarga: 0.62, dano: 1.2, texto: 'Fúria! Ela ataca sem parar.' },
    ],
    rude: { seg: 3.5, distMin: 140 },         // fora do alcance por 3,5 s: o chefe salta até Zero
    sente: { raio: 520 },                      // técnica de Zero perto: o chefe encurta a espera do próximo golpe
    // lacaios: chamados ao entrar em cada fase, até 'max' vivos; somem quando o chefe cai; não dão ouro nem drop
    lacaios: {
      leviata: { kind: 'inseto_umido', n: 2, max: 3 },
      casca_roxa: { kind: 'rastejador_osso', n: 1, max: 2 },
      colosso: { kind: 'rastejador', n: 2, max: 3 },
      coletivo: { kind: 'mutante_lab', n: 1, max: 2 },
      fera_marcada: { kind: 'fera_deserto', n: 1, max: 2 },
    },
  };
  // público 16+: monstros comuns mais duros e menos cura (rede de segurança menor)
  V.DIFICULDADE = {
    comuns: { vida: 1.15, dano: 1.25 },    // todo monstro que não é chefe nem duelista
    comunsDesde: 41,                       // a partir do Capítulo II (o Capítulo I é o tutorial)
    comida: 0.8,                           // fome e sede que a comida e a água devolvem
    cura: 0.7,                             // vida dos itens e recompensas de cura (trapo, bálsamo...)
  };
  // tamanho do inimigo (Ragnarok, size_fix): % de dano de cada tipo de arma contra pequeno, médio e grande.
  // Divergência: as katanas contam como espada de uma mão (Zero luta com elas numa mão e apara); no Ragnarok,
  // katana é de duas mãos (75/75/100). Sem arma (soco, chute): 100% em tudo.
  V.TAMANHO = {
    nomes: { pequeno: 'pequeno', medio: 'médio', grande: 'grande' },
    armas: {
      adaga: [100, 75, 50], katar: [75, 100, 75], espada: [75, 100, 75], espada_curta: [75, 100, 75], katana: [75, 100, 75], katana_curta: [75, 100, 75],
      lanca: [75, 75, 100], machado: [50, 75, 100], porrete: [75, 100, 100], desarmado: [100, 100, 100],
    },
    kinds: { dagger: 'adaga', sword: 'espada', spear: 'lanca', axe: 'machado', improvised: 'adaga' },   // improvisada (Osso Afiado): corta como adaga
  };
  // monstros comuns
  V.MOB_MODOS = {
    ajuda: ['lobo_demonio', 'aranha_ossos', 'aranha_umida', 'inseto_umido', 'inseto_deserto', 'mutante_lab', 'rastejador', 'rastejador_osso', 'soldado_fozag', 'escudeiro_fozag'],
    coletor: ['rastejador', 'carniceiro', 'morcego_fungo'],
    sente: ['chorador', 'dama_aranha', 'tecela', 'construto_lab', 'aracnideo_fungo'],
    raioAjuda: 360,
  };
})(window.V);
