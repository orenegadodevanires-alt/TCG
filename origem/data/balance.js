window.V = window.V || {};
// Parâmetros de balanceamento. Tudo que afeta ritmo e dificuldade mora aqui,
// para ajustar sem mexer na engine. Alterações relevantes vão em docs/DECISOES.md.
V.BALANCE = {
  player: {
    baseHp: 100,
    hungerDecay: 0.14,      // por segundo (100 -> 0 em ~12 min)
    thirstDecay: 0.2,       // por segundo (100 -> 0 em ~8 min)
    starveDps: 0.8,         // dano por segundo com fome ou sede em zero
    invuln: 0.9,            // segundos de invulnerabilidade após dano
    slotsNoBag: 2,
    slotsBag: 6,
  },
  // Progressão: o nível representa condição física e experiência prática,
  // não aprendizado básico de armas (Zero já é treinado).
  xp: {
    maxLevel: 150,          // pedido do autor (12/11): sem teto prático, como no Ragnarok; a história pede só até 20 (Mercenário)
    curvaAlta: 30,          // até o nível 30 a curva é a de sempre; depois dele cada nível pesa cada vez mais
    base: 30,
    exp: 1.6,
    // multiplicador por diferença de nível (jogador - inimigo): inimigos fracos rendem menos
    diffStep: 0.22,
    minMul: 0.08,
    maxMul: 1.5,
    discoverRoom: 4,        // primeira visita a uma sala
    readDoc: 5,
    solvePuzzle: 10,
  },
  perLevel: {
    maxHp: 8,               // vigor
    dmgMul: 0.03,           // força (por nível acima de 1)
    guard: 0.006,           // redução de dano (por nível), limitada
    guardCap: 0.15,
  },
  storm: {
    delay: 7,               // segundos até a areia começar a ferir
    dps: 1.6,
    speedMul: 0.85,         // penalidade moderada de velocidade
  },
  spikes: { dmg: 12 },
  frenzy: { dmgMul: 2, takeMul: 0.5, speedMul: 1.25, drainHp: 2.5, drainEnergia: 40, exaustao: 15, exSpeed: 0.75, exTake: 1.25, autoAt: 0.3, autoSec: 18 },   // custo: HP e energia caem enquanto dura; depois, exaustão
  origami: { custo: 35, regen: 9, dash: 900, dashT: 0.2, invuln: 0.35, aura: 0.7 },   // Origami Sombra de Zero (Passo Sombrio)   // Frenesi: explosão descontrolada (etapa 38)
  // Defesa com a Katana Rubi. Segurar a guarda não pode ser um botão de vitória:
  // o aparo perfeito (logo após apertar) anula o golpe e desequilibra quem atacou;
  // a guarda segurada reduz menos, consome energia e cede quando a energia acaba.
  guard: { janela: 0.22, redParry: 1, redHold: 0.62, custoParry: 6, custoHit: 9, custoSeg: 10, desgaste: 2, quebra: 1.3 },
  poison: { dps: 1.2 },
  tocha: { dur: 200, max: 360, aviso: 20 },   // segundos de chama de uma tocha de mão
  rest: { hp: 0.5 },        // fração de vida recuperada ao descansar na fogueira
};

V.xpToNext = function (level) {
  const b = V.BALANCE.xp;
  const n = b.base * Math.pow(level, b.exp);
  // acima de 30: fator quadrático (nível 60 ≈ 2×, 90 ≈ 5×, 149 ≈ 16,7× a curva antiga), perto do 150 só caçando muito
  const k = level > b.curvaAlta ? 1 + Math.pow((level - b.curvaAlta) / 30, 2) : 1;
  return Math.round(n * k);
};
V.xpMul = function (playerLevel, enemyLevel) {
  const b = V.BALANCE.xp;
  return V.clamp(1 - b.diffStep * (playerLevel - enemyLevel), b.minMul, b.maxMul);
};
